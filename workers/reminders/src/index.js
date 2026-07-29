/**
 * Lunara reminder relay.
 *
 * Stores only { subscription, timeZone, sendTimes, unsubToken } per
 * subscriber — never anything about the user's cycle. Every push payload is
 * generic ("you have a reminder"); the app decides locally what it means.
 * Send times are user-chosen fixed clock times in the subscriber's own
 * timezone, never cycle-timed, so timing leaks nothing. One-click
 * unsubscribe deletes the row.
 */
import webpush from 'web-push'
import { pushPayloadFor } from './templates.js'

export default {
  async fetch(request, env) {
    const origin = request.headers.get('Origin') ?? ''
    const cors = corsHeaders(origin, env)
    if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers: cors })

    const url = new URL(request.url)

    // One-click unsubscribe (GET so it works straight from a link).
    if (url.pathname === '/v1/unsubscribe') {
      const id = url.searchParams.get('id')
      const token = url.searchParams.get('t')
      if (id) {
        const raw = await env.SUBS.get(id)
        if (raw && JSON.parse(raw).unsubToken === token) await env.SUBS.delete(id)
      }
      return new Response('You have been unsubscribed.', { status: 200 })
    }

    if (url.pathname === '/v1/subscribe' && (request.method === 'POST' || request.method === 'PUT')) {
      const { subscription, sendTimes, timeZone } = await request.json().catch(() => ({}))
      if (!isSubscription(subscription) || !isSendTimes(sendTimes) || !isTimeZone(timeZone)) {
        return json({ error: 'bad_request' }, 400, cors)
      }

      if (request.method === 'PUT') {
        const id = url.searchParams.get('id')
        const raw = id ? await env.SUBS.get(id) : null
        if (!id || !raw) return json({ error: 'not_found' }, 404, cors)
        const unsubToken = JSON.parse(raw).unsubToken
        await env.SUBS.put(id, JSON.stringify({ subscription, sendTimes, timeZone, unsubToken }))
        return json({ ok: true, id, unsubToken }, 200, cors)
      }

      const id = crypto.randomUUID()
      const unsubToken = crypto.randomUUID()
      await env.SUBS.put(id, JSON.stringify({ subscription, sendTimes, timeZone, unsubToken }))
      return json({ ok: true, id, unsubToken }, 200, cors)
    }

    if (url.pathname === '/v1/subscribe' && request.method === 'DELETE') {
      const id = url.searchParams.get('id')
      if (id) await env.SUBS.delete(id)
      return json({ ok: true }, 200, cors)
    }

    return json({ error: 'not_found' }, 404, cors)
  },

  // Hourly cron: push to everyone whose chosen local hour matches now.
  async scheduled(_event, env, ctx) {
    ctx.waitUntil(sendDueReminders(env))
  },
}

/**
 * True when any of the subscriber's fixed local clock times fall in the
 * current hour, evaluated in their own timezone (not the server's), so
 * delivery stays correct across DST transitions without needing to
 * re-derive stored times.
 */
export function isReminderDue(sendTimes, timeZone, now = new Date()) {
  let hourStr
  try {
    hourStr = new Intl.DateTimeFormat('en-GB', {
      timeZone,
      hour: '2-digit',
      hour12: false,
    }).format(now)
  } catch {
    return false
  }
  const hour = hourStr === '24' ? '00' : hourStr.padStart(2, '0')
  return sendTimes.some((t) => t.split(':')[0] === hour)
}

async function sendDueReminders(env) {
  webpush.setVapidDetails(env.VAPID_SUBJECT, env.VAPID_PUBLIC_KEY, env.VAPID_PRIVATE_KEY)
  const now = new Date()
  let cursor
  do {
    const page = await env.SUBS.list({ cursor })
    cursor = page.list_complete ? undefined : page.cursor
    for (const key of page.keys) {
      const raw = await env.SUBS.get(key.name)
      if (!raw) continue
      const sub = JSON.parse(raw)
      if (!isReminderDue(sub.sendTimes, sub.timeZone, now)) continue
      await sendPush(env, key.name, sub)
    }
  } while (cursor)
}

async function sendPush(env, id, sub) {
  const payload = JSON.stringify(pushPayloadFor(env.APP_NAME))
  let details
  try {
    details = webpush.generateRequestDetails(sub.subscription, payload)
  } catch {
    return
  }
  const res = await fetch(details.endpoint, {
    method: details.method,
    headers: details.headers,
    body: details.body,
  }).catch(() => null)
  // Gone/expired subscription — stop trying and drop the row.
  if (res && (res.status === 404 || res.status === 410)) {
    await env.SUBS.delete(id)
  }
}

function isSubscription(s) {
  return Boolean(
    s &&
      typeof s.endpoint === 'string' &&
      s.keys &&
      typeof s.keys.p256dh === 'string' &&
      typeof s.keys.auth === 'string',
  )
}
function isSendTimes(arr) {
  return Array.isArray(arr) && arr.length > 0 && arr.every(isTime)
}
function isTime(s) {
  return typeof s === 'string' && /^([01]\d|2[0-3]):[0-5]\d$/.test(s)
}
function isTimeZone(tz) {
  if (typeof tz !== 'string' || !tz) return false
  try {
    new Intl.DateTimeFormat('en-US', { timeZone: tz })
    return true
  } catch {
    return false
  }
}
function corsHeaders(origin, env) {
  const allowed = (env.ALLOWED_ORIGINS ?? '').split(',').map((o) => o.trim())
  const allow = allowed.includes(origin) ? origin : allowed[0] ?? '*'
  return {
    'Access-Control-Allow-Origin': allow,
    'Access-Control-Allow-Methods': 'POST, PUT, DELETE, OPTIONS',
    'Access-Control-Allow-Headers': 'content-type',
  }
}
function json(obj, status, cors) {
  return new Response(JSON.stringify(obj), {
    status,
    headers: { ...cors, 'content-type': 'application/json' },
  })
}

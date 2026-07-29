import type { ReminderPlan } from '../engine/reminders'

/**
 * Web Push reminders relay client (webpreview only). Mirrors the shape of
 * lib/backup.ts: the worker URL is a user-editable setting, not baked in.
 * Only local send times + timezone ever leave the device — never a plan's
 * `kind`, id, or route, which would reveal what a reminder is about.
 */

export interface PushSubscriptionRecord {
  id: string
  unsubToken: string
}

export function isWebPushSupported(): boolean {
  return (
    typeof window !== 'undefined' &&
    'serviceWorker' in navigator &&
    'PushManager' in window &&
    typeof Notification !== 'undefined'
  )
}

export async function requestWebNotificationPermission(): Promise<NotificationPermission> {
  if (typeof Notification === 'undefined') return 'denied'
  if (Notification.permission !== 'default') return Notification.permission
  return Notification.requestPermission()
}

/** Deduped, sorted local `HH:MM` times for every enabled plan. */
export function deriveSendTimes(plans: Pick<ReminderPlan, 'enabled' | 'localTime'>[]): string[] {
  const times = plans.filter((plan) => plan.enabled).map((plan) => plan.localTime)
  return Array.from(new Set(times)).sort()
}

function urlBase64ToUint8Array(base64: string): Uint8Array<ArrayBuffer> {
  const padding = '='.repeat((4 - (base64.length % 4)) % 4)
  const normalized = (base64 + padding).replace(/-/g, '+').replace(/_/g, '/')
  const raw = atob(normalized)
  const output = new Uint8Array(new ArrayBuffer(raw.length))
  for (let i = 0; i < raw.length; i += 1) output[i] = raw.charCodeAt(i)
  return output
}

export async function syncReminderPush(
  endpoint: string,
  vapidPublicKey: string,
  plans: Pick<ReminderPlan, 'enabled' | 'localTime'>[],
  existing: PushSubscriptionRecord | null,
): Promise<PushSubscriptionRecord> {
  const sendTimes = deriveSendTimes(plans)
  if (sendTimes.length === 0) throw new Error('No enabled reminders to schedule.')

  const registration = await navigator.serviceWorker.ready
  const subscription =
    (await registration.pushManager.getSubscription()) ??
    (await registration.pushManager.subscribe({
      userVisibleOnly: true,
      applicationServerKey: urlBase64ToUint8Array(vapidPublicKey),
    }))

  const base = endpoint.replace(/\/$/, '')
  const body = JSON.stringify({
    subscription: subscription.toJSON(),
    sendTimes,
    timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone,
  })
  const headers = { 'content-type': 'application/json' }

  let res = existing
    ? await fetch(`${base}/v1/subscribe?id=${existing.id}`, { method: 'PUT', headers, body })
    : await fetch(`${base}/v1/subscribe`, { method: 'POST', headers, body })

  // The stored id may point at a row the server no longer has — fall back to
  // creating a fresh subscription rather than leaving reminders unscheduled.
  if (existing && res.status === 404) {
    res = await fetch(`${base}/v1/subscribe`, { method: 'POST', headers, body })
  }
  if (!res.ok) throw new Error(`Reminder push subscription failed (${res.status})`)

  const result = (await res.json()) as { id: string; unsubToken: string }
  return { id: result.id, unsubToken: result.unsubToken }
}

export async function unsubscribeReminderPush(
  endpoint: string,
  existing: PushSubscriptionRecord | null,
): Promise<void> {
  if (isWebPushSupported()) {
    const registration = await navigator.serviceWorker.ready.catch(() => undefined)
    const subscription = await registration?.pushManager.getSubscription().catch(() => undefined)
    await subscription?.unsubscribe().catch(() => undefined)
  }
  if (existing) {
    const base = endpoint.replace(/\/$/, '')
    await fetch(`${base}/v1/subscribe?id=${existing.id}`, { method: 'DELETE' }).catch(
      () => undefined,
    )
  }
}

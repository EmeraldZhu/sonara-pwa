# Lunara reminder push relay

Opt-in, hardened: stores only `{subscription, timeZone, sendTimes, unsubToken}`
per subscriber. Every push payload is generic — "You have a reminder waiting
in Lunara" — with **no health terms, ever** (enforced by a test over
`templates.js`). Send times are fixed user-chosen clock times in the
subscriber's own timezone, never cycle-timed, so timing correlates with
nothing. One-click unsubscribe deletes the row.

Cloudflare Worker cron + [Web Push](https://web.dev/articles/push-notifications-overview)
(VAPID), delivered through each browser's push service — Apple's push service
for installed iOS home-screen web apps, no APNs account or Apple developer
programme required.

## Setup

1. Generate a VAPID keypair:

   ```sh
   npx web-push generate-vapid-keys
   ```

2. Put the public key in `wrangler.toml` under `[vars].VAPID_PUBLIC_KEY` — it
   is not secret, and must match the app build's `VITE_VAPID_PUBLIC_KEY`.
3. Set the private key and a contact as secrets:

   ```sh
   wrangler secret put VAPID_PRIVATE_KEY
   wrangler secret put VAPID_SUBJECT   # a mailto: or https: contact URL
   ```

4. Create the KV namespace and fill in its id in `wrangler.toml`:

   ```sh
   wrangler kv namespace create SUBS
   ```

## API

- `POST /v1/subscribe` `{subscription, sendTimes, timeZone}` — creates a
  subscriber, returns `{id, unsubToken}`.
- `PUT /v1/subscribe?id=...` same body — updates an existing subscriber (the
  app calls this whenever reminder plans change, instead of creating a new
  row per edit).
- `DELETE /v1/subscribe?id=...` — removes a subscriber.
- `GET /v1/unsubscribe?id=...&t=...` — one-click token-based removal.

The hourly cron pushes to every subscriber whose local hour (computed from
their stored `timeZone`, not the server's) matches one of their `sendTimes`.
Subscriptions that the push service reports as gone (404/410) are deleted.

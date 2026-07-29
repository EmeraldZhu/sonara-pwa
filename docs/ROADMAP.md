# PWA parity roadmap

Updated: 2026-07-29

Scope: the `webpreview` build only, and within it the iOS install target.
Android already ships an APK and needs none of this, so the work lives on the
`ios-pwa` branch rather than `webpreview-pwa`. Native iOS/Android behaviour is
unchanged by everything below. For the native architecture see
[`NATIVE_ARCHITECTURE.md`](NATIVE_ARCHITECTURE.md); for the broader product
status see [`CURRENT_PROGRESS_AND_ROADMAP.md`](CURRENT_PROGRESS_AND_ROADMAP.md).

## Bottom line

Every native capability in the app is gated behind `isNative`
(`Capacitor.isNativePlatform()`), which is false in the PWA. Those features are
not degraded in the web build — they are silent no-ops. Android already ships
an APK, so the work below is effectively an iOS parity effort.

Four of the gaps have workarounds that are known to work on installed iOS web
apps. Three have none and should be labelled as native-only rather than left as
dead controls. The highest-priority item is not a feature at all: browser
storage durability, which for a health tracker outranks everything else.

## Findings

### Capability matrix

| Capability | PWA status | Evidence |
|---|---|---|
| Local reminders | Dead — every entry point returns early | [`notifications.ts`](../app/src/native/notifications.ts) |
| Biometric unlock | Dead — returns `WEB_UNSUPPORTED` | [`biometrics.ts:57`](../app/src/native/biometrics.ts:57) |
| Keychain/Keystore vault | Dead — in-memory `Map`, lost on reload | [`secureVault.ts:32`](../app/src/native/secureVault.ts:32) |
| HealthKit / Health Connect | Dead | [`healthImport.ts:308`](../app/src/native/healthImport.ts:308) |
| Home-screen widgets | Dead, no web equivalent | [`widgets.ts`](../app/src/native/widgets.ts) |
| Background refresh | Dead, no web equivalent | — |
| Re-lock on backgrounding | Dead — PIN gates cold start only | [`App.tsx:100`](../app/src/App.tsx:100) |
| Haptics, status bar, splash, back button | No-ops | [`runtime.ts:25`](../app/src/native/runtime.ts:25) |
| Report print | Fragile — `window.print()` in standalone | [`reportExport.ts:33`](../app/src/native/reportExport.ts:33) |
| Local Ollama provider | Blocked by mixed content | [`providerFetch.ts:14`](../app/src/lib/providerFetch.ts:14) |
| BYOK cloud AI (Anthropic/OpenAI) | Works | [`assistant.ts:138`](../app/src/lib/assistant.ts:138) |

### Why each one fails

- **Reminders.** The web has no local scheduled-notification API on any
  platform. Notification Triggers (`TimestampTrigger`) never shipped past a
  Chromium origin trial. On iOS, `PushManager` exists only for home-screen web
  apps (16.4+) and always requires a push service, i.e. a server.
- **Biometrics and the secret vault.** No web API exposes Keychain or
  Keystore. WebAuthn is the only route to a Face ID prompt, and only the PRF
  extension turns that prompt into usable key material.
- **Health import.** No browser API reads HealthKit or Health Connect. The
  only supported extraction path is the user-initiated Health app export.
- **Widgets and background refresh.** iOS exposes no web API for WidgetKit,
  and Safari implements none of Background Sync, Periodic Background Sync, or
  Background Fetch, with no announced timeline.
- **Ollama.** An `https://` PWA cannot fetch `http://<lan-ip>:11434`; this is
  mixed-content blocking, not CORS. Native avoids it through `CapacitorHttp`.
- **Storage durability.** iOS evicts IndexedDB under storage pressure, and
  Safari's seven-day script-writable cap applies to browsing. Apple states
  home-screen web apps keep their own use counter, but deleting or offloading
  the icon still destroys the data outright.

### Two facts the README currently gets wrong

- Third-party iOS browsers have had share-sheet access since iOS 17; Chrome
  and Edge can add to the home screen. As of iOS 26 every home-screen addition
  opens as a web app by default, via an "Open as Web App" toggle.
- Apple reversed the threatened EU removal of home-screen web apps before
  iOS 17.4 shipped. EU users are unaffected.

### Out of scope — no workaround exists

State these as native-only in the UI rather than shipping dead controls.

- **Widgets.** The Badging API number is the entire ceiling on iOS.
- **Background refresh.** Only reminders and widgets depend on it; the
  forecast engines compute at render, so predictions are unaffected.
- **Haptics on iOS.** Safari has no Vibration API. Android PWAs get
  `navigator.vibrate`.

---

## Phase 1 — Data durability and lock integrity

**Goal:** stop the PWA from being able to lose a user's health record, and
close the lock bypass that exists today. Nothing here needs new
infrastructure; it is the smallest, highest-value phase.

Tasks:

- [x] Call `navigator.storage.persist()` on first run and record the result.
      WebKit grants it on heuristics that include being installed to the home
      screen. Currently absent from the codebase entirely.
- [x] Surface the grant state in Settings next to the existing web-preview
      notice, so a user can see whether their data is protected.
- [x] Default the zero-knowledge backup ([`workers/backup`](../workers/backup))
      to on in the `webpreview` build. It is optional on native; on the web it
      is the only thing between a user and total loss.
- [x] Prompt for a recovery code during onboarding in the PWA rather than
      leaving backup buried in Settings.
- [x] Re-lock on `visibilitychange` / `pagehide` when a PIN is set. The
      existing listener at [`App.tsx:100`](../app/src/App.tsx:100) is gated on
      `isNative`, so a PIN user's data currently stays on screen through every
      app switch.
- [x] Move installation ahead of any logging in onboarding. Data logged in the
      Safari tab does not carry into the installed icon — separate storage
      buckets — so a user who tracks for a week and then installs opens an
      empty app.
- [x] Add an install-instruction sheet. iOS has no `beforeinstallprompt`, so
      the prompt must be authored; detect standalone mode to suppress it.

**Done when:** a fresh install reports persisted storage, holds a recovery
code, and re-locks on background; and no onboarding path lets a user log data
before installing.

**Risks:** `persist()` can be denied and there is no appeal; the backup default
must not be presented as making the browser store trustworthy on its own.

---

## Phase 2 — Reminders over a Web Push relay

**Goal:** restore the most-missed feature by reviving
[`workers/reminders`](../workers/reminders) as a Web Push relay instead of an
email relay.

That Worker was retired in favour of native alarms, but its privacy design is
exactly what is needed here: a KV row of `{destination, sendTimes[]}`, generic
copy with a test enforcing zero health terms, fixed user-chosen clock times
that are never cycle-timed, and one-click delete. Keep all of it; replace the
Resend call with VAPID web push. Standard VAPID reaches Apple's push service —
no APNs account and no Apple developer programme.

Tasks:

- [ ] Swap the Resend transport for VAPID web push; keep the hourly cron, the
      KV shape, the unsubscribe token, and the templates test.
- [ ] Store push subscriptions in place of email addresses; keep the row to
      subscription plus send times and nothing else.
- [ ] Add a `push` handler to [`sw.ts`](../app/src/sw.ts). It must remain true
      that the worker never intercepts cross-origin requests.
- [ ] Wire the PWA branch of `saveReminderPreferences`
      ([`Settings.tsx:550`](../app/src/screens/Settings.tsx:550)) to subscribe
      and sync, replacing the "the native shells deliver them" copy.
- [ ] Request notification permission from an explicit user gesture, and only
      when the app is installed — there is no push from a Safari tab.
- [ ] Record the notification decision in the existing consent ledger, as the
      native path already does.
- [ ] Add `navigator.setAppBadge()` for cycle day. This works on installed iOS
      web apps (16.4+) with no server involvement at all.
- [ ] Consider Declarative Web Push (Safari 18.4+) as a later simplification;
      the server requirement is identical, so ship plain Web Push first.

**Done when:** an installed iOS web app receives a reminder at a user-chosen
clock time, with no health term in the payload, and unsubscribe deletes the
row.

**Risks:** a server now observes reminder *timing*. The existing rule — fixed
clock times, never cycle-derived — is what keeps that timing uncorrelated, and
must not be relaxed later for "smarter" reminders.

---

## Phase 3 — Passkey unlock and secret persistence

**Goal:** a Face ID unlock that is real encryption rather than a UI gate, and
an AI credential that survives a reload.

`navigator.credentials.get()` with a platform authenticator triggers Face ID in
an installed iOS web app, which alone replaces the current dead toggle. The
stronger version requests the **PRF extension** and uses the derived secret as
an AES key over the stored payload.

Tasks:

- [ ] Implement a web branch in
      [`biometrics.ts`](../app/src/native/biometrics.ts) backed by WebAuthn
      platform-authenticator availability, replacing the `WEB_UNSUPPORTED`
      return.
- [ ] Register a passkey during PIN setup and gate unlock on it.
- [ ] Feature-detect PRF; where present, derive an AES key and encrypt at
      rest. Where absent, fall back to the existing PIN + PBKDF2 path.
- [ ] Replace the `browserSecrets` `Map` in
      [`secureVault.ts:32`](../app/src/native/secureVault.ts:32) with
      IndexedDB storage encrypted under the PIN- or PRF-derived key, unlocked
      into memory per session.
- [ ] Update the `secureVaultStatus` web response and the "Session memory"
      label to describe what is actually happening. Do not imply hardware
      backing: the derived secret passes through JS even when the key material
      never leaves the Secure Enclave.

**Done when:** the AI key survives a reload, unlock uses Face ID where
available, and Settings describes the storage accurately.

**Risks:** iOS does not pass PRF to roaming authenticators, and cross-device QR
flows drop it. Both paths must degrade to the PIN rather than lock a user out.

---

## Phase 4 — Apple Health import from `export.zip`

**Goal:** the largest iOS parity win. Settings → Health → profile → **Export
All Health Data** produces `export.zip` containing `export.xml`, which holds
`HKCategoryTypeIdentifierMenstrualFlow`, `BasalBodyTemperature`,
`OvulationTestResult`, weight, sleep and steps — the whole `HealthSample`
union.

The import pipeline already exists. Parsing to `HealthSample[]` and calling
`applyHealthSamples(samples, 'apple-health')` inherits provenance, the
never-overwrite-user-entered-values rule, and idempotent re-import for free.

Tasks:

- [ ] Build a streaming unzip plus XML parser in a Web Worker. `export.xml`
      routinely runs to hundreds of megabytes, so it must never be read into
      memory whole.
- [ ] Map `Record` elements onto the existing `HealthSample` type, preserving
      sample UUIDs so `stableSampleKey` deduplication keeps working.
- [ ] Add a PWA import entry point in Settings alongside the native-only
      health section.
- [ ] Show progress and a per-field summary reusing the existing
      `HealthImportApplyResult` shape.
- [ ] Test re-import of the same archive as a no-op, and confirm
      user-entered values are never replaced.

**Done when:** importing a real `export.zip` on an iPhone populates cycle
history with correct provenance, and a second import changes nothing.

**Deliberately excluded:** ongoing sync via an iOS Shortcut. It works, but
unlike reminder timing it would route actual health values through a server,
and the Shortcut cannot encrypt them client-side. One-shot import only.

---

## Phase 5 — Honest surfaces and remaining polish

**Goal:** no dead controls, no misleading copy, and the remaining small fixes.

Tasks:

- [ ] Replace `window.print()` in
      [`reportExport.ts:33`](../app/src/native/reportExport.ts:33) with a Blob
      routed through the existing
      [`shareOrDownload`](../app/src/db/transfer.ts:50). Printing from an iOS
      standalone web app is unreliable.
- [ ] Label widgets and background refresh as native-only rather than leaving
      inert controls in the PWA.
- [ ] Document the Ollama path for web: HTTPS via a Cloudflare Tunnel plus
      `OLLAMA_ORIGINS` set to the PWA origin. The blocker is mixed content,
      not CORS.
- [ ] Verify the `claude setup-token` OAuth path from a browser — the custom
      `anthropic-beta` header adds a CORS preflight that the native
      `CapacitorHttp` path never exercised.
- [ ] Correct the README's iOS install claims per the findings above.
- [ ] Refresh the web-preview notice in
      [`Settings.tsx:664`](../app/src/screens/Settings.tsx:664) once Phases 1–4
      land; it currently lists reminders and biometric lock as unavailable.

**Done when:** every control visible in the PWA does something, and every
"unavailable" message matches what is actually unavailable.

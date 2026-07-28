# Sonara PWA

> This is a fork of [Sonara](https://github.com/EmeraldZhu/sonara) by
> [EmeraldZhu](https://github.com/EmeraldZhu), which is itself a fork of
> [Lunara](https://github.com/Blueturboguy07/lunara) by
> [Blueturboguy07](https://github.com/Blueturboguy07). All credit for the
> original app and its native-first architecture goes to those upstream
> projects.
>
> **This repo's specific purpose** is a scoped-down, installable **web**
> build (`webpreview` mode) alongside the same product code, for trying
> Sonara/Lunara with zero install step. See
> [Branches & upstream workflow](#branches--upstream-workflow) below — the
> full native iOS/Android app is still developed upstream.

> **⚠️ Unfinished — this is a work in progress.**
> Not on the App Store or Google Play. Features are landing continuously and
> things will break. Do not rely on it as your only record of your health
> data — and the web-preview build in particular is not where you should
> keep real data long-term (see [Web preview](#web-preview-pwa) below).

**An open-source, local-first cycle, fertility, pregnancy, and perimenopause companion.**

Sonara ships two ways from this codebase:

- **Native** — iOS and Android shells powered by Capacitor, with HealthKit /
  Health Connect import, Keychain / Keystore-backed secret storage, biometric
  lock, native reminders, and widgets. This is the primary, full-capability
  target and matches upstream Sonara/Lunara.
- **Web preview** — an installable PWA with core tracking, predictions,
  reports, and BYOK AI, for anyone who wants to try it without installing
  anything. It deliberately omits everything above that needs a real device
  API. See [`docs/NATIVE_ARCHITECTURE.md`](docs/NATIVE_ARCHITECTURE.md) for
  why the native build depends on those platform services.

Core tracking works without an account or a hosted user database in either
build. Optional backup and AI features transmit data only after you enable
them; their scope and security boundaries are documented in the repository.

Sonara is an open-source alternative to Flo®. It is not affiliated with, endorsed by, or connected to Flo Health Inc.

## Why

- **No subscription gate.** Tracking, pattern insights, reports, pregnancy
  guidance, and perimenopause tools are part of the open-source app.
- **Local first by architecture.** Core logs live in the app's local storage.
  Optional backup stores a client-encrypted blob; optional AI shares only the
  categories you select for that request.
- **No 54-screen onboarding funnel. No paywall gauntlet. No nagging.**

---

## Branches & upstream workflow

This repo tracks two remotes and keeps active development separate from the
upstream mirror, so upstream changes can be pulled in cleanly later instead
of fighting merge conflicts against this fork's own history:

| Branch | Purpose |
|---|---|
| `webpreview-pwa` (default) | Active development for this fork, including the web-preview PWA build. Open PRs against this branch. |
| `main` | An untouched mirror of upstream `sonara`'s `main`. Never commit directly here — only fast-forward it from `upstream`. |

| Remote | Points to |
|---|---|
| `origin` | This repo, [EmeraldZhu/sonara-pwa](https://github.com/EmeraldZhu/sonara-pwa) |
| `upstream` | [EmeraldZhu/sonara](https://github.com/EmeraldZhu/sonara) — itself a manual fork (not a GitHub-native fork relationship) of [Blueturboguy07/lunara](https://github.com/Blueturboguy07/lunara); pull from there directly if you need something further up the chain |

To pull newer features from `sonara` (or, by extension, `lunara`) into this
fork:

```sh
git fetch upstream
git checkout main
git merge upstream/main        # fast-forward, keeps main a clean mirror
git checkout webpreview-pwa
git merge main                 # bring upstream changes into active development
```

## Structure

- `app/` — React/Vite product layer plus Capacitor iOS and Android projects
  - `app/src/sw.ts`, `app/public/manifest.webmanifest` — web-preview-only PWA
    service worker and manifest (see below)
- `workers/backup/` — stateless zero-knowledge backup relay (Cloudflare Worker + R2)
- `workers/reminders/` — opt-in generic email reminders (no health terms, ever)
- `docs/NATIVE_ARCHITECTURE.md` — current runtime and platform design
- `docs/FEATURE_PARITY.md` — honest implementation and release-readiness map

## Develop

```sh
pnpm install
pnpm dev      # run the app in a browser
pnpm test     # engine unit tests
pnpm --filter @lunara/app native:sync
```

The cycle engine is covered by a seeded fuzz audit
(`app/src/engine/estimateAudit.test.ts`) that exercises every user-facing
estimate across 360 generated histories. It must stay at zero violations —
run `pnpm test` before touching any prediction math.

The product package is still named `@lunara/app` internally (as is the
Capacitor app ID, `app.lunara.mobile`) to keep merges from upstream
low-friction — it isn't a rebrand miss.

## Web preview (PWA)

```sh
pnpm --filter @lunara/app build:webpreview     # tsc + vite build --mode webpreview
pnpm --filter @lunara/app preview:webpreview   # serve the built output locally
```

This is a distinct Vite mode from the default `pnpm dev`/`pnpm build` and
from `--mode native` — only `webpreview` registers a service worker
(`app/src/sw.ts`, offline app-shell caching, no push messaging) and ships an
installable manifest. Everything else builds exactly as it does upstream.

Unavailable in this build, and labeled as such in Settings: HealthKit /
Health Connect import, biometric lock, hardware-backed secret storage, and
native reminders. Browser storage (IndexedDB) also isn't the hardware-backed
vault the native apps use and can be evicted by the browser — treat a
web-preview install as a way to try Sonara, not to keep your real health
records.

## Native builds

```sh
pnpm --filter @lunara/app native:sync    # build + cap sync
pnpm --filter @lunara/app native:ios     # open the Xcode project
pnpm --filter @lunara/app native:android # open the Android Studio project
```

Native development remains the full-capability target; see
[`docs/NATIVE_ARCHITECTURE.md`](docs/NATIVE_ARCHITECTURE.md) and
[`docs/LOCAL_CAPABILITY_BOUNDARY.md`](docs/LOCAL_CAPABILITY_BOUNDARY.md) for
what does and doesn't work without a real device.

## The AI companion is optional and bring-your-own-key

Sonara ships no shared API key and works fully without AI. If you enable it, you
supply your own credential:

- **Anthropic** — an API key, or a token from `claude setup-token` to bill
  answers to a Claude subscription instead of API credits.
- **OpenAI** — a project API key.

In native builds, credentials are stored in the iOS Keychain / Android
Keystore, never in the cycle database and never in a backup. In the web
preview, they're kept in memory for the session only (no persistent storage).
Nothing from your tracker is sent unless you tick the specific categories for
that message.

## Disclaimer

Sonara is not a medical device and does not diagnose, treat, cure, or prevent any condition. Predictions are estimates for informational purposes only and must not be used to prevent pregnancy.

## License

AGPL-3.0 — see [LICENSE](LICENSE).

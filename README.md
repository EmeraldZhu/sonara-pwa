# Sonara PWA

An open-source, local-first cycle, fertility, pregnancy, and perimenopause
companion — not a medical device, not affiliated with Flo Health Inc.
Predictions are estimates only and must not be used to prevent pregnancy.

Fork chain: [Lunara](https://github.com/Blueturboguy07/lunara) →
[Sonara](https://github.com/EmeraldZhu/sonara) (GitHub-native fork) →
**this repo** (manual fork, PWA-focused). All credit for the original app
goes to those upstream projects.

> **⚠️ Work in progress.** Things will break — don't rely on this as your
> only record of health data. The web preview below is especially not for
> that: it uses browser storage, not the hardware-backed vault the native
> apps use.

## Install the web preview

**Live:** https://sonara-pwa.pages.dev — auto-deployed from `ios-pwa` on every push.

### iOS (Safari only — Chrome/Firefox on iOS can't install PWAs)

1. Open the link above in **Safari**.
2. Tap the **Share** icon in the toolbar.
3. Scroll down and tap **Add to Home Screen**, then **Add**.
4. Sonara now launches full-screen from your home screen.

### Android (Chrome)

1. Open the link above in **Chrome**.
2. Tap the **⋮** menu → **Install app** (or tap **Install** if Chrome offers a banner automatically).
3. Confirm — Sonara installs and appears in your app drawer.

Unavailable in this build: HealthKit / Health Connect import, biometric
lock, hardware-backed secret storage, and native reminders — those need the
native iOS/Android app (see
[`docs/NATIVE_ARCHITECTURE.md`](docs/NATIVE_ARCHITECTURE.md)).

## Branches & upstream

| Branch | Purpose |
|---|---|
| `ios-pwa` (default) | Active development. Closes the iOS PWA capability gaps — see [`docs/ROADMAP.md`](docs/ROADMAP.md). Deploys to the live URL above. |
| `webpreview-pwa` | The original PWA build, before the iOS-specific work. Still deploys, to a preview URL. |
| `main` | Untouched mirror of upstream `sonara`'s `main` — only fast-forwarded, never committed to directly. |

Android already ships a release APK from the `sonara` repo and needs none of
the iOS workarounds, so that work is deliberately kept off `webpreview-pwa`.

```sh
git fetch upstream && git checkout main && git merge upstream/main
git checkout ios-pwa && git merge main
```

`upstream` → [EmeraldZhu/sonara](https://github.com/EmeraldZhu/sonara), a
GitHub-native fork of [Blueturboguy07/lunara](https://github.com/Blueturboguy07/lunara)
— go there directly for anything further up the chain.

## Develop

```sh
pnpm install
pnpm dev                                       # browser dev server
pnpm test                                       # engine unit tests
pnpm --filter @lunara/app build:webpreview      # build the PWA
pnpm --filter @lunara/app preview:webpreview    # serve the build locally
pnpm --filter @lunara/app native:ios            # open the Xcode project
pnpm --filter @lunara/app native:android        # open the Android Studio project
```

The package name (`@lunara/app`) and Capacitor app ID (`app.lunara.mobile`)
are unchanged from upstream to keep merges low-friction.

The cycle engine's estimate fuzz audit
(`app/src/engine/estimateAudit.test.ts`) must stay at zero violations — run
`pnpm test` before touching prediction math.

## License

AGPL-3.0 — see [LICENSE](LICENSE).

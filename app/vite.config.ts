import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'
import { VitePWA } from 'vite-plugin-pwa'

// `webpreview` is a distinct, opt-in mode for a scoped-down installable web
// build (see docs). The default `pnpm dev` / `pnpm build` and the
// `--mode native` Capacitor build never include the PWA plugin, so they stay
// free of a manifest-driven service worker.
export default defineConfig(({ mode }) => ({
  plugins: [
    react(),
    mode === 'webpreview' &&
      VitePWA({
        strategies: 'injectManifest',
        srcDir: 'src',
        filename: 'sw.ts',
        manifest: false,
        injectRegister: false,
        injectManifest: {
          globPatterns: ['**/*.{js,css,html,svg,png,woff2}'],
        },
        devOptions: { enabled: false },
      }),
  ].filter(Boolean),
  test: {
    environment: 'node',
    include: ['src/**/*.test.ts'],
  },
}))

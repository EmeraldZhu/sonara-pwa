import React from 'react'
import ReactDOM from 'react-dom/client'
import App from './App'
import { StartupErrorBoundary } from './components/StartupErrorBoundary'
import { initializeNativeRuntime, isWebPreview } from './native/runtime'
import { Onboarding } from './screens/Onboarding'
import './styles/base.css'
import './styles/app.css'
import './styles/health-import.css'

// Lunara's shipping targets (native Capacitor apps, the plain web dev/build)
// don't register a PWA or depend on service-worker caching, and actively
// retire any left behind by pre-native development builds. Only the opt-in
// `webpreview` build (see docs) registers one, for offline app-shell caching.
if ('serviceWorker' in navigator) {
  if (isWebPreview) {
    void navigator.serviceWorker.register('/sw.js').catch(() => undefined)
  } else {
    void navigator.serviceWorker
      .getRegistrations()
      .then((registrations) => Promise.all(registrations.map((registration) => registration.unregister())))
      .catch(() => undefined)
  }
}

void initializeNativeRuntime()

const onboardingPreview =
  import.meta.env.DEV &&
  new URLSearchParams(window.location.search).get('preview') === 'onboarding'

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <StartupErrorBoundary>
      {onboardingPreview ? (
        <Onboarding
          onDone={() => {
            window.location.assign('/')
          }}
        />
      ) : (
        <App />
      )}
    </StartupErrorBoundary>
  </React.StrictMode>,
)

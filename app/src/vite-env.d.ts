/// <reference types="vite/client" />

interface ImportMetaEnv {
  /** Optional default zero-knowledge backup relay URL for the `webpreview` build. */
  readonly VITE_BACKUP_ENDPOINT?: string
  /** Optional default reminders push relay URL for the `webpreview` build. */
  readonly VITE_REMINDERS_ENDPOINT?: string
  /** VAPID public key for Web Push reminders; must match the relay's VAPID_PUBLIC_KEY. */
  readonly VITE_VAPID_PUBLIC_KEY?: string
}

interface ImportMeta {
  readonly env: ImportMetaEnv
}

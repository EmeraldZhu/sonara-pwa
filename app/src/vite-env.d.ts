/// <reference types="vite/client" />

interface ImportMetaEnv {
  /** Optional default zero-knowledge backup relay URL for the `webpreview` build. */
  readonly VITE_BACKUP_ENDPOINT?: string
}

interface ImportMeta {
  readonly env: ImportMetaEnv
}

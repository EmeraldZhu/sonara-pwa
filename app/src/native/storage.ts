import { getSetting, setSetting, SK } from '../db/schema'
import { isNative } from './runtime'

export type StoragePersistState = 'granted' | 'denied' | 'unsupported'

/**
 * WebKit grants `persist()` on heuristics that include being installed to the
 * home screen, so this is worth re-checking every launch rather than only
 * once — a user who installs later can pick up the grant on their next open.
 */
export async function ensureStoragePersisted(): Promise<StoragePersistState> {
  if (isNative || !navigator.storage?.persist) {
    await setSetting(SK.storagePersisted, 'unsupported')
    return 'unsupported'
  }
  const already = await navigator.storage.persisted().catch(() => false)
  const granted = already || (await navigator.storage.persist().catch(() => false))
  const state: StoragePersistState = granted ? 'granted' : 'denied'
  await setSetting(SK.storagePersisted, state)
  return state
}

export async function getStoragePersistedState(): Promise<StoragePersistState | undefined> {
  const value = await getSetting(SK.storagePersisted)
  if (value === 'granted' || value === 'denied' || value === 'unsupported') return value
  return undefined
}

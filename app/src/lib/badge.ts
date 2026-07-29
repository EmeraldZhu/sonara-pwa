/**
 * Home-screen app badge (installed iOS/Android web apps, no server involved).
 * Best-effort only: the Badge API is unsupported in most browsers.
 */

export function isBadgeSupported(): boolean {
  return typeof navigator !== 'undefined' && 'setAppBadge' in navigator
}

export async function setCycleBadge(day: number | null): Promise<void> {
  if (!isBadgeSupported()) return
  try {
    if (day == null) await navigator.clearAppBadge()
    else await navigator.setAppBadge(Math.max(0, Math.trunc(day)))
  } catch {
    // Best-effort — never surface a badge failure to the user.
  }
}

export async function clearCycleBadge(): Promise<void> {
  await setCycleBadge(null)
}

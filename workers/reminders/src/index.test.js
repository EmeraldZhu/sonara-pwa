import { describe, expect, it } from 'vitest'
import { isReminderDue } from './index.js'

describe('isReminderDue', () => {
  it('matches when a send time falls in the current local hour', () => {
    // 2026-07-29T11:30:00Z is 07:30 in America/New_York (EDT, UTC-4).
    const now = new Date('2026-07-29T11:30:00Z')
    expect(isReminderDue(['07:00'], 'America/New_York', now)).toBe(true)
  })

  it('does not match a different hour', () => {
    const now = new Date('2026-07-29T11:30:00Z')
    expect(isReminderDue(['08:00'], 'America/New_York', now)).toBe(false)
  })

  it('re-derives the local hour across a DST boundary instead of using a fixed UTC offset', () => {
    // Same UTC hour (11:xx), but one date is in EDT (UTC-4) and one is in
    // EST (UTC-5) — a stored local time of 07:00 must match only the date
    // where 11:xx UTC actually is 07:xx local.
    const duringDst = new Date('2026-07-29T11:15:00Z') // 07:15 EDT
    const outsideDst = new Date('2026-01-15T11:15:00Z') // 06:15 EST
    expect(isReminderDue(['07:00'], 'America/New_York', duringDst)).toBe(true)
    expect(isReminderDue(['07:00'], 'America/New_York', outsideDst)).toBe(false)
  })

  it('matches any of several send times', () => {
    const now = new Date('2026-07-29T20:05:00Z') // 16:05 EDT
    expect(isReminderDue(['07:00', '16:00', '21:00'], 'America/New_York', now)).toBe(true)
  })

  it('returns false for an invalid timezone rather than throwing', () => {
    const now = new Date('2026-07-29T11:30:00Z')
    expect(isReminderDue(['07:00'], 'Not/AZone', now)).toBe(false)
  })
})

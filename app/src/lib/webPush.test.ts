import { describe, expect, it } from 'vitest'
import { deriveSendTimes } from './webPush'

describe('deriveSendTimes', () => {
  it('includes only enabled plans, deduped and sorted', () => {
    expect(
      deriveSendTimes([
        { enabled: true, localTime: '20:30' },
        { enabled: false, localTime: '09:00' },
        { enabled: true, localTime: '09:00' },
        { enabled: true, localTime: '09:00' },
      ]),
    ).toEqual(['09:00', '20:30'])
  })

  it('returns an empty array when nothing is enabled', () => {
    expect(deriveSendTimes([{ enabled: false, localTime: '09:00' }])).toEqual([])
  })

  it('never carries any field beyond enabled/localTime', () => {
    const times = deriveSendTimes([
      { enabled: true, localTime: '07:00', kind: 'contraception-pill' } as never,
    ])
    expect(times).toEqual(['07:00'])
  })
})

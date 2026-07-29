import { describe, expect, it } from 'vitest'
import { FORBIDDEN_TERMS, pushPayloadFor } from './templates.js'

const APP = 'Lunara'

describe('reminder push payload leaks no health information', () => {
  const payload = pushPayloadFor(APP)
  const surfaces = [payload.title.toLowerCase(), payload.body.toLowerCase()]

  it.each(FORBIDDEN_TERMS)('contains no reference to "%s"', (term) => {
    for (const surface of surfaces) {
      expect(surface).not.toContain(term)
    }
  })

  it('still includes the app name', () => {
    expect(payload.title).toContain(APP)
    expect(payload.body).toContain(APP)
  })
})

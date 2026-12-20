import { describe, expect, it } from 'vitest'
import { EVENT_RETENTION_DAYS, isEventExpired } from './events'

const DAY_MS = 86_400_000
const now = 1_800_000_000_000

describe('isEventExpired', () => {
  it('expires an event older than the retention period', () => {
    expect(isEventExpired({ toMillis: () => now - (EVENT_RETENTION_DAYS + 1) * DAY_MS }, now)).toBe(true)
  })

  it('keeps an event younger than the retention period', () => {
    expect(isEventExpired({ toMillis: () => now - (EVENT_RETENTION_DAYS - 1) * DAY_MS }, now)).toBe(false)
  })

  it.each([null, undefined, 0])('keeps a missing or zero timestamp (%s)', (createdAt) => {
    expect(isEventExpired(createdAt, now)).toBe(false)
  })
})

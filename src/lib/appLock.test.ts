import { describe, expect, it } from 'vitest'
import { RELOCK_AFTER_MS, relockDue, unlock } from './appLock'

describe('app lock (Q4)', () => {
  it('locks again only after a minute away', () => {
    expect(relockDue(null, 1_000_000)).toBe(false)
    expect(relockDue(1_000_000, 1_000_000 + RELOCK_AFTER_MS - 1)).toBe(false)
    expect(relockDue(1_000_000, 1_000_000 + RELOCK_AFTER_MS)).toBe(true)
  })
  it('a clock set back locks (never a way around it)', () => {
    expect(relockDue(2_000_000, 1_000_000)).toBe(true)
  })
  it('on the web there is no lock to ask, so it never traps anyone', async () => {
    expect(await unlock()).toBe('no-lock')
  })
})

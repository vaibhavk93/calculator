import { describe, expect, it } from 'vitest'
import { sanitizeSettings } from './persistence'

describe('privacy settings (Q4)', () => {
  it('both choices are off by default and kept when saved', () => {
    expect(sanitizeSettings({})).toMatchObject({ appLock: false, blankInRecents: false })
    expect(sanitizeSettings({ appLock: true, blankInRecents: true })).toMatchObject({ appLock: true, blankInRecents: true })
    expect(sanitizeSettings({ appLock: 'yes' })).toMatchObject({ appLock: false })
  })
})

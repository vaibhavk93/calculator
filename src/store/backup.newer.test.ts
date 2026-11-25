import { describe, expect, it } from 'vitest'
import { backupTooLarge, buildBackup, parseBackup } from './backup'
import { CURRENT_SCHEMA, sanitizeSettings } from './persistence'
import { DEFAULT_SETTINGS } from './types'

describe('restoring a backup from a newer Calc (Q10)', () => {
  const base = JSON.parse(buildBackup({ schemaVersion: CURRENT_SCHEMA } as never))
  it('this version\'s own backup is not "newer"', () => {
    const r = parseBackup(JSON.stringify(base))
    expect(r.ok && r.newer).toBe(false)
  })
  it('a newer schema still restores, flagged so the screen can warn first', () => {
    const r = parseBackup(JSON.stringify({ ...base, schemaVersion: CURRENT_SCHEMA + 1 }))
    expect(r.ok).toBe(true)
    expect(r.ok && r.newer).toBe(true)
  })
  it('size is checked from the file size, before reading', () => {
    expect(backupTooLarge(25 * 1024 * 1024)).toBe(false)
    expect(backupTooLarge(25 * 1024 * 1024 + 1)).toBe(true)
  })
})

describe('automatic backup settings (Q2)', () => {
  it('on by default, kept when saved, junk falls back', () => {
    expect(DEFAULT_SETTINGS.autoBackup).toBe(true)
    expect(sanitizeSettings({}).autoBackup).toBe(true)
    expect(sanitizeSettings({ autoBackup: false, lastAutoBackupAt: 1_700_000_000_000 })).toMatchObject({ autoBackup: false, lastAutoBackupAt: 1_700_000_000_000 })
    expect(sanitizeSettings({ autoBackup: 'no', lastAutoBackupAt: 'x' })).toMatchObject({ autoBackup: true, lastAutoBackupAt: null })
  })
})

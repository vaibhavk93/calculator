import { describe, expect, it } from 'vitest'
import { AUTO_EVERY_MS, autoBackupDue, autoBackupFilename, autoBackupWords } from './autoBackup'

const NOW = Date.UTC(2026, 10, 25, 6, 0)
const DAY = 86_400_000

describe('weekly automatic backup (Q2)', () => {
  it('is due with data and no copy yet, not when off or empty', () => {
    expect(autoBackupDue({ on: true, items: 5, lastAt: null, now: NOW })).toBe(true)
    expect(autoBackupDue({ on: false, items: 5, lastAt: null, now: NOW })).toBe(false)
    expect(autoBackupDue({ on: true, items: 0, lastAt: null, now: NOW })).toBe(false)
  })
  it('waits a full week between copies', () => {
    expect(autoBackupDue({ on: true, items: 5, lastAt: NOW - AUTO_EVERY_MS + 1, now: NOW })).toBe(false)
    expect(autoBackupDue({ on: true, items: 5, lastAt: NOW - AUTO_EVERY_MS, now: NOW })).toBe(true)
  })
  it('a clock set back never stops backups for good', () => {
    expect(autoBackupDue({ on: true, items: 5, lastAt: NOW + 30 * DAY, now: NOW })).toBe(true)
  })
  it('names the file by local date, so name order is age order', () => {
    expect(autoBackupFilename(new Date(2026, 0, 5, 23, 59))).toBe('vkcalc-auto-backup-2026-01-05.json')
  })
  it('says when the last copy was made in words', () => {
    expect(autoBackupWords(null, NOW)).toBe('No copy saved yet')
    expect(autoBackupWords(NOW - 1000, NOW)).toBe('Last saved today')
    expect(autoBackupWords(NOW - DAY, NOW)).toBe('Last saved yesterday')
    expect(autoBackupWords(NOW - 6 * DAY, NOW)).toBe('Last saved 6 days ago')
  })
})

import { describe, expect, it } from 'vitest'
import { isLockedBackup, LOCKED_KIND, lockBackup, passphraseProblem, unlockBackup } from './backupCrypto'

// Low rounds keep the suite fast; the real export uses 600,000 (checked below by reading a real locked file's header).
const R = 1000
const PLAIN = JSON.stringify({ kind: 'vkcalc-backup', schemaVersion: 3, data: { note: 'ಕನ್ನಡ ₹1,23,456.78 😀' } })

describe('locked backups (Q3)', () => {
  it('round-trips with the right passphrase, unicode and all', async () => {
    const locked = await lockBackup(PLAIN, 'correct horse battery', R)
    expect(isLockedBackup(locked)).toBe(true)
    expect(locked).not.toContain('1,23,456')
    expect(await unlockBackup(locked, 'correct horse battery')).toEqual({ ok: true, text: PLAIN })
  })

  it('the same text locks differently each time (fresh salt and IV)', async () => {
    const a = JSON.parse(await lockBackup(PLAIN, 'pass phrase 1', R))
    const b = JSON.parse(await lockBackup(PLAIN, 'pass phrase 1', R))
    expect(a.salt).not.toBe(b.salt)
    expect(a.iv).not.toBe(b.iv)
    expect(a.data).not.toBe(b.data)
  })

  it('a wrong passphrase says so in words and gives no data', async () => {
    const locked = await lockBackup(PLAIN, 'correct horse battery', R)
    const r = await unlockBackup(locked, 'correct horse batterY')
    expect(r.ok).toBe(false)
    if (!r.ok) expect(r.message).toMatch(/passphrase doesn't open/)
  })

  it('a changed byte is caught (GCM tag), never wrong data', async () => {
    const j = JSON.parse(await lockBackup(PLAIN, 'correct horse battery', R))
    const bytes = Uint8Array.from(atob(j.data), (c) => c.charCodeAt(0))
    bytes[3] = (bytes[3] ?? 0) ^ 1
    let s = ''
    for (const c of bytes) s += String.fromCharCode(c)
    expect((await unlockBackup(JSON.stringify({ ...j, data: btoa(s) }), 'correct horse battery')).ok).toBe(false)
  })

  it('damaged headers are refused before any work', async () => {
    expect(await unlockBackup('{', 'x')).toEqual({ ok: false, message: "That file isn't a Calc backup." })
    expect(await unlockBackup(JSON.stringify({ kind: LOCKED_KIND, v: 1, rounds: 1e12, salt: '', iv: '', data: '' }), 'x')).toEqual({ ok: false, message: 'That backup is damaged.' })
    expect(await unlockBackup(JSON.stringify({ kind: LOCKED_KIND, v: 2 }), 'x')).toEqual({ ok: false, message: 'That backup is damaged.' })
  })

  it('the real export uses 600,000 PBKDF2 rounds', async () => {
    const j = JSON.parse(await lockBackup('x', 'pass phrase 1'))
    expect(j).toMatchObject({ kind: LOCKED_KIND, v: 1, kdf: 'PBKDF2-SHA256', rounds: 600_000 })
  }, 20_000)

  it('an ordinary backup is not taken for a locked one', () => {
    expect(isLockedBackup(PLAIN)).toBe(false)
    expect(isLockedBackup('not json')).toBe(false)
  })

  it('short passphrases are refused in words', () => {
    expect(passphraseProblem('1234567')).toBe('Use at least 8 characters.')
    expect(passphraseProblem('       12')).toBe('Use at least 8 characters.')
    expect(passphraseProblem('12345678')).toBeNull()
  })
})

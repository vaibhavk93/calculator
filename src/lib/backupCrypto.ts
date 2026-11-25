/**
 * Optional passphrase on a backup file (EVOLUTION-PLAN Q3). WebCrypto only, no dependency: AES-256-GCM with a key from
 * PBKDF2-SHA256 (600,000 rounds, the OWASP 2023 figure for that hash), a fresh 16-byte salt and 12-byte IV per file.
 *
 * The locked file is JSON, so restore can tell it apart before asking for anything:
 *   { kind: 'vkcalc-backup-locked', v: 1, kdf: 'PBKDF2-SHA256', rounds, salt, iv, data }   (salt/iv/data base64)
 * `data` decrypts to the ordinary backup text. GCM's tag means a wrong passphrase and a damaged file both fail to open;
 * neither ever yields wrong data. There is no way back from a forgotten passphrase, by design.
 */
export const LOCKED_KIND = 'vkcalc-backup-locked'
const ROUNDS = 600_000

type Locked = { kind: typeof LOCKED_KIND; v: 1; kdf: 'PBKDF2-SHA256'; rounds: number; salt: string; iv: string; data: string }

const b64 = (u: Uint8Array) => {
  let s = ''
  for (const c of u) s += String.fromCharCode(c)
  return btoa(s)
}
const unb64 = (s: string) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0))

async function keyFor(passphrase: string, salt: Uint8Array, rounds: number): Promise<CryptoKey> {
  const base = await crypto.subtle.importKey('raw', new TextEncoder().encode(passphrase.normalize('NFC')), 'PBKDF2', false, ['deriveKey'])
  return crypto.subtle.deriveKey({ name: 'PBKDF2', hash: 'SHA-256', salt, iterations: rounds }, base, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt'])
}

/** A passphrase this short is refused: say why in words (null when it is fine). */
export function passphraseProblem(p: string): string | null {
  if (p.trim().length < 8) return 'Use at least 8 characters.'
  return null
}

export async function lockBackup(text: string, passphrase: string, rounds = ROUNDS): Promise<string> {
  const salt = crypto.getRandomValues(new Uint8Array(16))
  const iv = crypto.getRandomValues(new Uint8Array(12))
  const key = await keyFor(passphrase, salt, rounds)
  const data = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, new TextEncoder().encode(text)))
  const out: Locked = { kind: LOCKED_KIND, v: 1, kdf: 'PBKDF2-SHA256', rounds, salt: b64(salt), iv: b64(iv), data: b64(data) }
  return JSON.stringify(out)
}

/** True when the text is a locked backup (cheap: the kind is near the start; the full parse happens on unlock). */
export function isLockedBackup(text: string): boolean {
  try {
    const j = JSON.parse(text) as { kind?: unknown }
    return typeof j === 'object' && j !== null && j.kind === LOCKED_KIND
  } catch {
    return false
  }
}

export type Unlocked = { ok: true; text: string } | { ok: false; message: string }

export async function unlockBackup(text: string, passphrase: string): Promise<Unlocked> {
  let j: Partial<Locked>
  try {
    j = JSON.parse(text) as Partial<Locked>
  } catch {
    return { ok: false, message: "That file isn't a Calc backup." }
  }
  if (j.kind !== LOCKED_KIND || j.v !== 1 || typeof j.salt !== 'string' || typeof j.iv !== 'string' || typeof j.data !== 'string') {
    return { ok: false, message: 'That backup is damaged.' }
  }
  const rounds = typeof j.rounds === 'number' && Number.isInteger(j.rounds) && j.rounds >= 1000 && j.rounds <= 10_000_000 ? j.rounds : null
  if (rounds === null) return { ok: false, message: 'That backup is damaged.' }
  try {
    const key = await keyFor(passphrase, unb64(j.salt), rounds)
    const plain = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: unb64(j.iv) }, key, unb64(j.data))
    return { ok: true, text: new TextDecoder().decode(plain) }
  } catch {
    return { ok: false, message: "That passphrase doesn't open this backup. Check it and try again." }
  }
}

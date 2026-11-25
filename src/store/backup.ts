import { CURRENT_SCHEMA, migrate } from './persistence'
import type { PersistedData } from './types'

export const BACKUP_KIND = 'vkcalc-backup'
// 20,000 entries are about 3.6 MB compact; the old limit (5 MB) rejected the app's own pretty-printed backups (B-03).
const MAX_BACKUP_BYTES = 25 * 1024 * 1024

export function buildBackup(data: PersistedData, now: Date = new Date()): string {
  return JSON.stringify(
    {
      kind: BACKUP_KIND,
      schemaVersion: CURRENT_SCHEMA,
      exportedAt: now.toISOString(),
      app: 'Calc',
      data,
    },
  )
}

export function backupFilename(now: Date = new Date()): string {
  const y = now.getFullYear()
  const m = String(now.getMonth() + 1).padStart(2, '0')
  const d = String(now.getDate()).padStart(2, '0')
  return `vkcalc-backup-${y}-${m}-${d}.json`
}

/** `newer`: the file was written by a newer Calc. It still restores (something beats nothing on an old app), but what this
 * version does not know is left out, and the person is told so first (EVOLUTION-PLAN Q10). */
export type ParsedBackup = { ok: true; data: PersistedData; exportedAt: string | null; newer: boolean } | { ok: false; message: string }

/** Checked before a chosen file is read at all, so a huge wrong file is never loaded into memory. */
export const backupTooLarge = (bytes: number) => bytes > MAX_BACKUP_BYTES
export const TOO_LARGE = 'That file is too large to be a Calc backup.'

export function parseBackup(text: string): ParsedBackup {
  if (text.length > MAX_BACKUP_BYTES) return { ok: false, message: TOO_LARGE }

  let json: unknown
  try {
    json = JSON.parse(text)
  } catch {
    return { ok: false, message: "That file isn't a Calc backup." }
  }

  if (typeof json !== 'object' || json === null || (json as { kind?: unknown }).kind !== BACKUP_KIND) {
    return { ok: false, message: "That file isn't a Calc backup." }
  }

  const { data, exportedAt } = json as { data?: unknown; exportedAt?: unknown }
  if (typeof data !== 'object' || data === null) return { ok: false, message: 'That backup is damaged.' }

  const version = (json as { schemaVersion?: unknown }).schemaVersion
  return {
    ok: true,
    data: migrate({ ...(data as object), schemaVersion: version }),
    exportedAt: typeof exportedAt === 'string' ? exportedAt : null,
    newer: typeof version === 'number' && version > CURRENT_SCHEMA,
  }
}

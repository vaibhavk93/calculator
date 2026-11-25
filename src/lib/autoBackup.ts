/**
 * Weekly automatic backup (EVOLUTION-PLAN Q2): when the app opens or comes back, and the last automatic copy is a week
 * old, a backup file is saved to Download/Calc on the phone and only the newest 3 are kept. No permission is needed
 * (Android 10+ MediaStore). It guards against a damaged app store, an uninstall or "Clear data"; it does not guard
 * against losing the phone, which is why the reminder to keep a copy elsewhere is unchanged.
 */
export const AUTO_PREFIX = 'vkcalc-auto-backup-'
export const AUTO_KEEP = 3
export const AUTO_EVERY_MS = 7 * 86_400_000

/** Due when on, there is something worth keeping, and the last automatic copy is at least a week old (or there is none).
 * A clock set back (last copy "in the future") counts as due, so a wrong date never stops backups for good. */
export function autoBackupDue(o: { on: boolean; items: number; lastAt: number | null; now: number }): boolean {
  if (!o.on || o.items === 0) return false
  if (o.lastAt === null) return true
  const age = o.now - o.lastAt
  return age < 0 || age >= AUTO_EVERY_MS
}

export function autoBackupFilename(now: Date): string {
  const y = now.getFullYear()
  const m = String(now.getMonth() + 1).padStart(2, '0')
  const d = String(now.getDate()).padStart(2, '0')
  return `${AUTO_PREFIX}${y}-${m}-${d}.json`
}

/** "Last saved today" / "Last saved 3 days ago" / "None yet", for the Settings row. */
export function autoBackupWords(lastAt: number | null, now: number): string {
  if (lastAt === null) return 'No copy saved yet'
  const days = Math.floor((now - lastAt) / 86_400_000)
  if (days <= 0) return 'Last saved today'
  return days === 1 ? 'Last saved yesterday' : `Last saved ${days} days ago`
}

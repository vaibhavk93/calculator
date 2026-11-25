import { Capacitor, registerPlugin } from '@capacitor/core'

/**
 * App lock and "hide in recent apps" (EVOLUTION-PLAN Q4), through the local AppLock plugin
 * (android/.../AppLockPlugin.java): the system fingerprint/face/screen-lock prompt. Calc never sees the fingerprint or PIN.
 * Phone only. On the web there is nothing to check against, so `unlock` reports `no-lock` and the app opens.
 */
interface AppLockPlugin {
  status(): Promise<{ secure: boolean }>
  authenticate(o: { title: string }): Promise<{ ok: boolean; reason?: 'no-lock' | 'cancelled' | 'error' }>
  setHidden(o: { on: boolean }): Promise<void>
}
const plugin = registerPlugin<AppLockPlugin>('AppLock')

/** Privacy settings are shown only on a phone. */
export const onPhone = () => Capacitor.isNativePlatform()

/** Locks again only after this long in the background, so a quick look at a message does not mean unlocking again. */
export const RELOCK_AFTER_MS = 60_000

export const relockDue = (hiddenAt: number | null, now: number) => hiddenAt !== null && (now - hiddenAt >= RELOCK_AFTER_MS || now < hiddenAt)

/** True on a phone that has a screen lock (fingerprint, face, PIN, pattern or password). */
export async function lockAvailable(): Promise<boolean> {
  if (!Capacitor.isNativePlatform()) return false
  try {
    return (await plugin.status()).secure
  } catch {
    return false
  }
}

/** 'error': the phone's prompt could not be shown at all (not the same as the person cancelling it). */
export type UnlockResult = 'ok' | 'cancelled' | 'no-lock' | 'error'

export async function unlock(): Promise<UnlockResult> {
  if (!Capacitor.isNativePlatform()) return 'no-lock'
  try {
    const r = await plugin.authenticate({ title: 'Unlock Calc' })
    if (r.ok) return 'ok'
    return r.reason === 'no-lock' ? 'no-lock' : r.reason === 'error' ? 'error' : 'cancelled'
  } catch {
    return 'error'
  }
}

/** FLAG_SECURE: a blank card in the app switcher, and no screenshots. Remembered natively so it applies from the first frame. */
export async function setBlankInRecents(on: boolean): Promise<void> {
  if (!Capacitor.isNativePlatform()) return
  try {
    await plugin.setHidden({ on })
  } catch {
    // the setting stays as chosen; it applies on the next launch through MainActivity
  }
}

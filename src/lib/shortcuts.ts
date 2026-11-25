import { App } from '@capacitor/app'
import { Capacitor } from '@capacitor/core'

/**
 * Launcher shortcuts (EVOLUTION-PLAN Q9): long-press the Calc icon for Add expense, New note or Due. MainActivity registers
 * them; each opens vkcalc://shortcut/<name>. Read here both when it started the app and when the app was already open.
 */
export type Shortcut = 'add-expense' | 'new-note' | 'due'

export function shortcutFromUrl(url: string | null | undefined): Shortcut | null {
  const m = /^vkcalc:\/\/shortcut\/(add-expense|new-note|due)\/?$/.exec(url ?? '')
  return m ? (m[1] as Shortcut) : null
}

/** Calls `cb` for the shortcut that started the app (once) and for every one tapped while it runs. Returns a stop function. */
export async function onShortcut(cb: (s: Shortcut) => void): Promise<() => void> {
  if (!Capacitor.isNativePlatform()) return () => {}
  const handle = await App.addListener('appUrlOpen', (e) => {
    const s = shortcutFromUrl(e.url)
    if (s) cb(s)
  })
  try {
    const first = shortcutFromUrl((await App.getLaunchUrl())?.url)
    if (first) cb(first)
  } catch {
    // no launch URL
  }
  return () => void handle.remove()
}

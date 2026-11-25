import { Capacitor } from '@capacitor/core'
import { Preferences } from '@capacitor/preferences'

/**
 * Async on purpose. Browser localStorage is synchronous, but on Android the
 * WebView's copy can be evicted under storage pressure, so the Android build
 * swaps in Capacitor Preferences, which is async. Keeping the interface async
 * now makes that a one-file change.
 */
export interface KeyValueStorage {
  get(key: string): Promise<string | null>
  set(key: string, value: string): Promise<void>
  remove(key: string): Promise<void>
}

export function createMemoryStorage(initial: Record<string, string> = {}): KeyValueStorage & { dump(): Record<string, string> } {
  const map = new Map(Object.entries(initial))
  return {
    async get(key) {
      return map.get(key) ?? null
    },
    async set(key, value) {
      map.set(key, value)
    },
    async remove(key) {
      map.delete(key)
    },
    dump: () => Object.fromEntries(map),
  }
}

/**
 * localStorage, guarded. It can throw or be absent (private windows, blocked
 * site data), and the app must still run, just without remembering anything.
 * Reads that fail give nothing. A write that cannot be kept THROWS: it used to land in
 * memory instead, so a full browser store lost every change on reload with no word.
 * The caller decides what to say (store/boot.ts shows StorageBanner).
 */
export function createLocalStorage(): KeyValueStorage {
  const ls = (): Storage | null => {
    try {
      return globalThis.localStorage ?? null
    } catch {
      return null
    }
  }
  return {
    async get(key) {
      try {
        return ls()?.getItem(key) ?? null
      } catch {
        return null
      }
    },
    async set(key, value) {
      const s = ls()
      if (!s) throw new Error('This browser is not keeping data for Calc')
      s.setItem(key, value)
    },
    async remove(key) {
      try {
        ls()?.removeItem(key)
      } catch {
        /* nothing to do */
      }
    },
  }
}

/** Capacitor Preferences: Android's own key-value store, which the system does not evict like the WebView's localStorage. */
export function createNativeStorage(): KeyValueStorage {
  return {
    async get(key) {
      return (await Preferences.get({ key })).value
    },
    async set(key, value) {
      await Preferences.set({ key, value })
    },
    async remove(key) {
      await Preferences.remove({ key })
    },
  }
}

/** The right store for where the app is running. */
export const createStorage = (): KeyValueStorage => (Capacitor.isNativePlatform() ? createNativeStorage() : createLocalStorage())

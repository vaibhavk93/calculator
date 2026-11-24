import { describe, expect, it, vi } from 'vitest'
import { createMemoryStorage } from '../lib/storage'
import { bootStore } from './boot'
import { parseBackup } from './backup'
import { STORAGE_KEY, defaultPersisted } from './persistence'

describe('bootStore', () => {
  it('first run starts from defaults', async () => {
    const { store } = await bootStore(createMemoryStorage())
    expect(store.getState().settings).toEqual(defaultPersisted().settings)
    expect(store.getState().history).toEqual([])
  })

  it('writes persisted changes after a short delay', async () => {
    vi.useFakeTimers()
    try {
      const storage = createMemoryStorage()
      const { store } = await bootStore(storage)
      store.getState().press('1')
      store.getState().press('+')
      store.getState().press('1')
      store.getState().press('=')

      expect(storage.dump()[STORAGE_KEY]).toBeUndefined() // debounced, not written yet
      await vi.advanceTimersByTimeAsync(300)

      const written = JSON.parse(storage.dump()[STORAGE_KEY]!)
      expect(written.history[0]).toMatchObject({ expression: '1+1', result: '2' })
      expect(written.input).toEqual({ expr: '2', fresh: true })
    } finally {
      vi.useRealTimers()
    }
  })

  it('many quick presses cause one write, not one per key', async () => {
    vi.useFakeTimers()
    try {
      const storage = createMemoryStorage()
      const setSpy = vi.spyOn(storage, 'set')
      const { store } = await bootStore(storage)
      for (const k of ['1', '2', '3', '4', '5'] as const) store.getState().press(k)
      await vi.advanceTimersByTimeAsync(300)
      expect(setSpy).toHaveBeenCalledTimes(1)
    } finally {
      vi.useRealTimers()
    }
  })

  it('transient UI state never causes a write', async () => {
    vi.useFakeTimers()
    try {
      const storage = createMemoryStorage()
      const setSpy = vi.spyOn(storage, 'set')
      const { store } = await bootStore(storage)
      store.getState().setPanel('scientific')
      store.getState().setOverlay('history')
      store.getState().setTab('tools')
      store.getState().showNotice('hello')
      await vi.advanceTimersByTimeAsync(1000)
      expect(setSpy).not.toHaveBeenCalled()
    } finally {
      vi.useRealTimers()
    }
  })

  it('flush writes immediately', async () => {
    const storage = createMemoryStorage()
    const { store, flush } = await bootStore(storage)
    store.getState().press('9')
    await flush()
    expect(JSON.parse(storage.dump()[STORAGE_KEY]!).input.expr).toBe('9')
  })

  it('a restart restores what was there', async () => {
    const storage = createMemoryStorage()
    const first = await bootStore(storage)
    first.store.getState().press('4')
    first.store.getState().press('*')
    first.store.getState().press('5')
    first.store.getState().press('=')
    first.store.getState().updateSettings({ theme: 'light', decimals: 2 })
    await first.flush()

    const second = await bootStore(storage)
    expect(second.store.getState().history[0]).toMatchObject({ expression: '4*5', result: '20' })
    expect(second.store.getState().settings).toMatchObject({ theme: 'light', decimals: 2 })
    expect(second.store.getState().input).toEqual({ expr: '20', fresh: true })
  })
})

// Never silent (2026-11-24): a load or save that went wrong is put on the store for components/StorageBanner to show.
describe('bootStore tells the person when storage fails', () => {
  it('storage that throws on read: unreadable, shown at once', async () => {
    const storage = createMemoryStorage()
    vi.spyOn(storage, 'get').mockRejectedValue(new Error('locked'))
    const { store } = await bootStore(storage)
    expect(store.getState().storageProblem).toBe('unreadable')
  })

  it('saved text that is not valid: damaged, shown at once', async () => {
    const { store } = await bootStore(createMemoryStorage({ [STORAGE_KEY]: '{not json' }))
    expect(store.getState().storageProblem).toBe('damaged')
  })

  it('a good load: nothing shown', async () => {
    const { store } = await bootStore(createMemoryStorage({ [STORAGE_KEY]: JSON.stringify(defaultPersisted()) }))
    expect(store.getState().storageProblem).toBeNull()
  })

  it('a refused write is shown, and cleared by the next write that works', async () => {
    vi.useFakeTimers()
    try {
      const storage = createMemoryStorage()
      const set = vi.spyOn(storage, 'set').mockRejectedValueOnce(new Error('QuotaExceededError'))
      const { store } = await bootStore(storage)
      store.getState().press('7')
      await vi.advanceTimersByTimeAsync(300)
      expect(store.getState().storageProblem).toBe('save-failed')
      store.getState().press('8')
      await vi.advanceTimersByTimeAsync(300)
      expect(set).toHaveBeenCalledTimes(2)
      expect(store.getState().storageProblem).toBeNull()
    } finally {
      vi.useRealTimers()
    }
  })

  it('a damaged notice is not cleared by a later good write (the damaged copy is still worth knowing about)', async () => {
    vi.useFakeTimers()
    try {
      const { store } = await bootStore(createMemoryStorage({ [STORAGE_KEY]: '{not json' }))
      store.getState().press('7')
      await vi.advanceTimersByTimeAsync(300)
      expect(store.getState().storageProblem).toBe('damaged')
    } finally {
      vi.useRealTimers()
    }
  })
})

// EVOLUTION-PLAN D6 (2026-11-24): data on this phone written by a NEWER app version. This version keeps only what it knows,
// so its next save would quietly drop the rest. It is shown, and never written back.
describe('data from a newer version of the app', () => {
  const newer = { ...defaultPersisted(), schemaVersion: 99, history: [{ id: 'h1', expression: '1+1', result: '2', at: 1 }], futureThing: { keep: 'me' } }
  it('loads, says so, and never writes', async () => {
    vi.useFakeTimers()
    try {
      const raw = JSON.stringify(newer)
      const storage = createMemoryStorage({ [STORAGE_KEY]: raw })
      const set = vi.spyOn(storage, 'set')
      const { store, persist } = await bootStore(storage)
      expect(store.getState().storageProblem).toBe('newer')
      expect(store.getState().history).toHaveLength(1)
      store.getState().press('7')
      await vi.advanceTimersByTimeAsync(400)
      expect(await persist()).toBe(false)
      expect(set).not.toHaveBeenCalled()
      expect(storage.dump()[STORAGE_KEY]).toBe(raw)
    } finally {
      vi.useRealTimers()
    }
  })
  // Restoring a newer BACKUP stays allowed (a deliberate choice, QA-D2 / N-173: something beats nothing on an older app);
  // whether to warn or refuse there is an owner decision (EVOLUTION-PLAN Q10).
  it('a backup from a newer version still restores what this version understands', () => {
    const r = parseBackup(JSON.stringify({ kind: 'vkcalc-backup', schemaVersion: 99, data: newer }))
    expect(r.ok).toBe(true)
  })
})

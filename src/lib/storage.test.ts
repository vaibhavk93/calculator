import { afterEach, describe, expect, it, vi } from 'vitest'
import { createLocalStorage } from './storage'

// A write the browser refuses must reach the caller, so the app can say "couldn't save" (StorageBanner). Before 2026-11-24
// it was kept in memory instead: the app looked fine and every change was gone on the next start.
describe('createLocalStorage', () => {
  afterEach(() => vi.unstubAllGlobals())

  const fakeLocalStorage = (setItem: (k: string, v: string) => void) => {
    const map = new Map<string, string>()
    return { getItem: (k: string) => map.get(k) ?? null, setItem, removeItem: (k: string) => void map.delete(k), _map: map }
  }

  it('reads back what it wrote', async () => {
    const fake = fakeLocalStorage((k, v) => void fake._map.set(k, v))
    vi.stubGlobal('localStorage', fake)
    const s = createLocalStorage()
    await s.set('a', '1')
    expect(await s.get('a')).toBe('1')
  })

  it('a refused write (storage full) throws instead of pretending', async () => {
    vi.stubGlobal('localStorage', fakeLocalStorage(() => { throw new DOMException('full', 'QuotaExceededError') }))
    await expect(createLocalStorage().set('a', '1')).rejects.toThrow()
  })

  it('no localStorage at all: reads give nothing, writes throw', async () => {
    vi.stubGlobal('localStorage', undefined)
    const s = createLocalStorage()
    expect(await s.get('a')).toBeNull()
    await expect(s.set('a', '1')).rejects.toThrow()
  })
})

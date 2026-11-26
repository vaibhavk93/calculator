// @vitest-environment jsdom
import { describe, expect, it, vi } from 'vitest'
import { createMemoryStorage } from '../lib/storage'
import { bootStore } from './boot'
import { STORAGE_KEY } from './persistence'

const hide = () => {
  Object.defineProperty(document, 'visibilityState', { value: 'hidden', configurable: true })
  document.dispatchEvent(new Event('visibilitychange'))
}
const show = () => Object.defineProperty(document, 'visibilityState', { value: 'visible', configurable: true })

// Two browser windows of the app: one changes a setting, the other is reloaded or closed. The other one used to write
// its old copy on the way out (pagehide / hidden), so the change was lost (e2e SH-R03, 2026-11-26).
describe('bootStore: leaving the app', () => {
  it('writes a change that is still waiting', async () => {
    show()
    const storage = createMemoryStorage()
    const { store } = await bootStore(storage)
    store.getState().press('7')
    hide()
    await vi.waitFor(() => expect(JSON.parse(storage.dump()[STORAGE_KEY]!).input.expr).toBe('7'))
    show()
  })

  it('writes nothing when nothing changed, so it cannot overwrite what another window saved', async () => {
    show()
    const storage = createMemoryStorage()
    await bootStore(storage)
    // Another window saves while this one sits idle.
    await storage.set(STORAGE_KEY, '{"other":"window"}')
    hide()
    window.dispatchEvent(new Event('pagehide'))
    await new Promise((r) => setTimeout(r, 20))
    expect(storage.dump()[STORAGE_KEY]).toBe('{"other":"window"}')
    show()
  })
})

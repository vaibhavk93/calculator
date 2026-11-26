// @vitest-environment jsdom
import { act } from 'react'
import { createRoot } from 'react-dom/client'
import { afterEach, describe, expect, it } from 'vitest'
import { themeNoteText } from '../lib/theme'
import { createAppStore, type AppState } from '../store/app'
import { defaultPersisted } from '../store/persistence'
import { DEFAULT_SETTINGS } from '../store/types'
import { StorageBanner } from './StorageBanner'
import { StoreProvider } from './StoreProvider'

;(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true

let root: ReturnType<typeof createRoot> | null = null
let host: HTMLElement | null = null
afterEach(() => {
  act(() => root?.unmount())
  host?.remove()
  root = null
})

/** A store as App.tsx's useThemeNote leaves it after a migration from the Citron accent, then `state` on top. */
function mount(state: Partial<AppState>) {
  const store = createAppStore({ ...defaultPersisted(), settings: { ...DEFAULT_SETTINGS, colorTheme: 'graphite', themeNote: 'citron' } })
  store.setState({ launchNotice: themeNoteText('citron'), ...state })
  host = document.createElement('div')
  document.body.append(host)
  root = createRoot(host)
  act(() => root!.render(<StoreProvider store={store}><StorageBanner /></StoreProvider>))
  return store
}

/**
 * The one-time theme note is used up (settings.themeNote -> null, which is saved) only once it is really on screen.
 * Settings (an opaque full screen over the banner) and the lock screen both hide it, so neither may use it up.
 */
describe('StorageBanner: the one-time theme note', () => {
  it('is not used up while Settings covers it', () => {
    const store = mount({ tab: 'calculate', overlay: 'settings' })
    expect(store.getState().settings.themeNote).toBe('citron')
    expect(store.getState().launchNotice).toBe(themeNoteText('citron'))
  })

  it('is not used up behind the lock screen', () => {
    const store = mount({ tab: 'tools', overlay: 'none', locked: true })
    expect(store.getState().settings.themeNote).toBe('citron')
  })

  it('is not used up behind the History sheet opened from the calculator', () => {
    const store = mount({ tab: 'calculate', overlay: 'history' })
    expect(store.getState().settings.themeNote).toBe('citron')
  })

  it('waits on the calculator, then shows and is used up on another tab with nothing over it', () => {
    const store = mount({ tab: 'calculate', overlay: 'none' })
    expect(host!.querySelector('.storage-banner')).toBeNull()
    expect(store.getState().settings.themeNote).toBe('citron')
    act(() => store.setState({ tab: 'tools' }))
    expect(host!.querySelector('.storage-banner')?.textContent).toContain(themeNoteText('citron'))
    expect(store.getState().settings.themeNote).toBeNull()
  })

  it('shows once Settings closes and the lock screen goes, and only then is used up', () => {
    const store = mount({ tab: 'tools', overlay: 'settings', locked: true })
    expect(store.getState().settings.themeNote).toBe('citron')
    act(() => store.setState({ locked: false }))
    expect(store.getState().settings.themeNote).toBe('citron')
    act(() => store.setState({ overlay: 'none' }))
    expect(host!.querySelector('.storage-banner')).not.toBeNull()
    expect(store.getState().settings.themeNote).toBeNull()
  })
})

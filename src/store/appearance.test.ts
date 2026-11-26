import { describe, expect, it } from 'vitest'
import { createAppStore } from './app'
import { defaultPersisted, migrate } from './persistence'

const make = (settings?: Record<string, unknown>) => {
  let n = 0
  const data = settings ? migrate({ ...defaultPersisted(), settings }) : defaultPersisted()
  return createAppStore(data, { now: () => 1_765_000_000_000, newId: () => `id${++n}` })
}

describe('Settings > Appearance (setAppearance)', () => {
  it('a fresh install starts in Aurora, dark', () => {
    const s = make().getState().settings
    expect(s.colorTheme).toBe('aurora')
    expect(s.theme).toBe('dark')
  })

  it('choosing a theme applies at once and offers Undo, which puts the old theme back', () => {
    const store = make()
    store.getState().setAppearance({ colorTheme: 'marigold' })
    expect(store.getState().settings.colorTheme).toBe('marigold')
    expect(store.getState().snack).toMatchObject({ canUndo: true, text: 'Theme: Marigold, dark' })
    store.getState().undoRemoval()
    expect(store.getState().settings.colorTheme).toBe('aurora')
    expect(store.getState().snack).toBeNull()
  })

  it('Dark / Light / Follow phone also offers Undo, and Undo restores both choices as they were', () => {
    const store = make()
    store.getState().setAppearance({ colorTheme: 'graphite' })
    store.getState().setAppearance({ theme: 'system' })
    expect(store.getState().snack?.text).toBe('Theme: Graphite, following the phone')
    store.getState().undoRemoval()
    expect(store.getState().settings).toMatchObject({ colorTheme: 'graphite', theme: 'dark' })
  })

  it('choosing what is already chosen changes nothing and shows no snackbar', () => {
    const store = make()
    store.getState().setAppearance({ colorTheme: 'aurora', theme: 'dark' })
    expect(store.getState().snack).toBeNull()
  })

  it('someone who had an old accent: choosing a theme also retires the one-time note', () => {
    const store = make({ accent: 'amber' })
    expect(store.getState().settings).toMatchObject({ colorTheme: 'marigold', themeNote: 'amber' })
    store.getState().setAppearance({ colorTheme: 'aurora' })
    expect(store.getState().settings.themeNote).toBeNull()
    // Undo puts the theme back, not the note.
    store.getState().undoRemoval()
    expect(store.getState().settings).toMatchObject({ colorTheme: 'marigold', themeNote: null })
  })
})

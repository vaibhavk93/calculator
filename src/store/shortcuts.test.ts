import { describe, expect, it } from 'vitest'
import { createAppStore } from './app'
import { defaultPersisted } from './persistence'
import { starterBudget } from './types'

const make = (modules = { budget: true, notes: true }, appLock = false) => {
  const d = defaultPersisted()
  return createAppStore({ ...d, budget: starterBudget(), settings: { ...d.settings, modules, appLock } })
}

describe('launcher shortcuts (Q9) and the lock at start (Q4)', () => {
  it('Add expense opens Budget and asks it for the add sheet', () => {
    const s = make()
    s.getState().runShortcut('add-expense')
    expect(s.getState()).toMatchObject({ tab: 'budget', overlay: 'none', launchAction: 'add-expense' })
  })
  it('New note opens Notes; Due opens Due with nothing to hand over', () => {
    const s = make()
    s.getState().runShortcut('new-note')
    expect(s.getState()).toMatchObject({ tab: 'saved', launchAction: 'new-note' })
    s.getState().runShortcut('due')
    expect(s.getState()).toMatchObject({ tab: 'due', launchAction: null })
  })
  it('a shortcut to a hidden area opens Calculate and says why', () => {
    const s = make({ budget: false, notes: true })
    s.getState().runShortcut('add-expense')
    expect(s.getState()).toMatchObject({ tab: 'calculate', launchAction: null })
    expect(s.getState().snack?.text).toMatch(/Budget is turned off/)
  })
  it('the app starts locked when Lock Calc is on, and not otherwise', () => {
    expect(make(undefined, true).getState().locked).toBe(true)
    expect(make().getState().locked).toBe(false)
  })
})

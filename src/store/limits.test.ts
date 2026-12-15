import { describe, expect, it } from 'vitest'
import { createAppStore } from './app'
import { defaultPersisted } from './persistence'
import { starterBudget } from './types'

/** R1-8 store side: applyLimitSuggestion ("Set ₹2,000", F5-1 / F5-2). Design: docs/budget/r1-phase3-limits-notifications-design.md. */

function setup() {
  let n = 0
  const store = createAppStore({ ...defaultPersisted(), budget: starterBudget() }, { now: () => new Date(2026, 11, 15).getTime(), newId: () => `id${++n}` })
  const get = store.getState
  let changes = 0
  store.subscribe(() => changes++)
  const cat = (id: string) => get().budget.categories.find((c) => c.id === id)!
  return { store, get, cat, changes: () => changes, reset: () => (changes = 0) }
}
const TR = 'starter-transport'

describe('applyLimitSuggestion', () => {
  it('sets the every-month limit in one state change, says so, and Undo puts the old value back (test 18)', () => {
    const { get, cat, changes, reset } = setup()
    get().setCategoryLimit(TR, '1500')
    reset()
    expect(get().applyLimitSuggestion(TR, '2000', '2026-12')).toBe(true)
    expect(changes()).toBe(1)
    expect(cat(TR).limit).toBe('2000')
    expect(get().snack).toMatchObject({ text: 'Limit set: Transport ₹2,000', canUndo: true })
    get().undoRemoval()
    expect(cat(TR).limit).toBe('1500')
  })

  it('removes this month\'s override (even "no limit this month") and keeps the others; Undo puts it back (test 19)', () => {
    const { get, cat } = setup()
    get().setCategoryLimit(TR, null, { kind: 'month', month: '2026-12' })
    get().setCategoryLimit(TR, '900', { kind: 'month', month: '2027-01' })
    expect(cat(TR).limitByMonth).toEqual({ '2026-12': null, '2027-01': '900' })
    expect(get().applyLimitSuggestion(TR, '2000', '2026-12')).toBe(true)
    expect(cat(TR)).toMatchObject({ limit: '2000', limitByMonth: { '2027-01': '900' } })
    get().undoRemoval()
    expect(cat(TR)).toMatchObject({ limit: null, limitByMonth: { '2026-12': null, '2027-01': '900' } })
  })

  it('a category whose only override is removed loses the map entirely', () => {
    const { get, cat } = setup()
    get().setCategoryLimit(TR, '700', { kind: 'month', month: '2026-12' })
    get().applyLimitSuggestion(TR, '2000', '2026-12')
    expect('limitByMonth' in cat(TR)).toBe(false)
  })

  it('overall sets `overall` and clears `overallByMonth[month]` the same way (test 20)', () => {
    const { get } = setup()
    get().setOverallLimit('40000')
    get().setOverallLimit('30000', { kind: 'month', month: '2026-12' })
    expect(get().applyLimitSuggestion('overall', '52500', '2026-12')).toBe(true)
    expect(get().budget.overall).toBe('52500')
    expect(get().budget.overallByMonth).toBeUndefined()
    expect(get().snack?.text).toBe('Monthly limit set: ₹52,500')
    get().undoRemoval()
    expect(get().budget.overall).toBe('40000')
    expect(get().budget.overallByMonth).toEqual({ '2026-12': '30000' })
  })

  it('refuses a deleted or unknown category, a bad amount, over ₹10 crore and a bad month, changing nothing (test 21)', () => {
    const { get } = setup()
    get().deleteCategory('starter-food')
    const before = get().budget
    const cases: [string, string, string, string][] = [
      ['starter-food', '2000', '2026-12', 'This category was removed'],
      ['nope', '2000', '2026-12', 'This category was removed'],
      [TR, '0', '2026-12', 'Enter a limit above zero, or leave it empty'],
      [TR, 'abc', '2026-12', 'Enter a limit above zero, or leave it empty'],
      [TR, '', '2026-12', 'Enter a limit above zero'],
      [TR, '100000000.01', '2026-12', "A limit can't be more than ₹10 crore"],
      [TR, '2000', '2026-13', 'Pick a real month'],
      ['overall', '2000', 'Dec', 'Pick a real month'],
    ]
    for (const [target, amount, month, words] of cases) {
      expect(get().applyLimitSuggestion(target, amount, month)).toBe(false)
      expect(get().notice?.text).toBe(words)
    }
    expect(get().budget).toBe(before)
  })

  it('Undo after another change to the same limit does nothing (test 22)', () => {
    const { get, cat } = setup()
    get().applyLimitSuggestion(TR, '2000', '2026-12')
    get().setCategoryLimit(TR, '2500')
    get().undoRemoval()
    expect(cat(TR).limit).toBe('2500')
    get().applyLimitSuggestion('overall', '50000', '2026-12')
    get().setOverallLimit('60000')
    get().undoRemoval()
    expect(get().budget.overall).toBe('60000')
  })
})

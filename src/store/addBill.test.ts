import { describe, expect, it } from 'vitest'
import { createAppStore } from './app'
import { defaultPersisted } from './persistence'
import { starterBudget } from './types'

const at = (y: number, m: number, d: number, h = 9) => new Date(y, m - 1, d, h).getTime()
const NOW = at(2026, 12, 13)

function setup() {
  let n = 0
  const store = createAppStore({ ...defaultPersisted(), budget: starterBudget() }, { now: () => NOW, newId: () => `id${++n}` })
  return { store, get: store.getState }
}
const bill = { title: 'Netflix', amount: '649', repeat: 'monthly' as const, date: '2026-12-28', remaining: null, categoryId: 'starter-bills', mode: null, instrumentId: null }

describe('Step 5.1 addBill', () => {
  it('makes a running bill with its reminder on the date and no entry yet', () => {
    const { get } = setup()
    expect(get().addBill(bill)).toBe(true)
    const b = get().budget.recurring![0]!
    expect(b).toMatchObject({ kind: 'bill', title: 'Netflix', amount: '649', repeat: 'monthly', categoryId: 'starter-bills' })
    expect(b.remaining).toBeUndefined()
    const r = get().reminders.find((x) => x.cardId === b.cardId)!
    expect(new Date(r.dueAt).getDate()).toBe(28)
    expect(r.anchorDay).toBe(28)
    expect(get().budget.expenses).toHaveLength(0)
  })
  it('keeps the count, a custom rhythm, varies and autopay', () => {
    const { get } = setup()
    expect(get().addBill({ ...bill, repeat: { n: 10, unit: 'day' }, remaining: 12, varies: true, autopay: true })).toBe(true)
    expect(get().budget.recurring![0]).toMatchObject({ repeat: 'custom', every: { n: 10, unit: 'day' }, remaining: 12, varies: true, autopay: true })
  })
  it('refuses a missing name, a past date, a zero amount and a bad count in plain words, and adds nothing', () => {
    const { get } = setup()
    expect(get().addBill({ ...bill, title: ' ' })).toBe(false)
    expect(get().notice?.text).toBe('Give it a name')
    expect(get().addBill({ ...bill, date: '2026-12-12' })).toBe(false)
    expect(get().addBill({ ...bill, amount: '0' })).toBe(false)
    expect(get().addBill({ ...bill, remaining: 0 })).toBe(false)
    expect(get().budget.recurring ?? []).toHaveLength(0)
  })
  it('refuses a card that does not fit the mode', () => {
    const { get } = setup()
    expect(get().addBill({ ...bill, mode: 'credit', instrumentId: 'nope' })).toBe(false)
  })
  it('updateBill can move a bill to another category and payment method', () => {
    const { get } = setup()
    get().addBill(bill)
    const id = get().budget.recurring![0]!.id
    expect(get().updateBill(id, { categoryId: 'starter-rent', mode: 'cash', instrumentId: null })).toBe(true)
    expect(get().budget.recurring![0]).toMatchObject({ categoryId: 'starter-rent', mode: 'cash', instrumentId: null })
    expect(get().updateBill(id, { mode: 'credit', instrumentId: 'gone' })).toBe(false)
  })
  it('stop and Undo bring the bill and its reminder back', () => {
    const { get } = setup()
    get().addBill(bill)
    const id = get().budget.recurring![0]!.id
    get().stopBill(id)
    expect(get().reminders).toHaveLength(0)
    get().undoRemoval()
    expect(get().budget.recurring![0]!.deletedAt).toBeNull()
    expect(get().reminders).toHaveLength(1)
  })
  it('an autopay bill due today adds exactly one entry for today, and counts it once (review fix)', () => {
    const { get } = setup()
    expect(get().addBill({ ...bill, date: '2026-12-13', remaining: 3, autopay: true })).toBe(true)
    get().addDueBills()
    const b = get().budget.recurring![0]!
    const mine = get().budget.expenses.filter((e) => e.recurringId === b.id)
    expect(mine.map((e) => e.date)).toEqual(['2026-12-13'])
    expect(b.remaining).toBe(2)
    get().addDueBills()
    expect(get().budget.expenses.filter((e) => e.recurringId === b.id)).toHaveLength(1)
    expect(get().budget.recurring![0]!.remaining).toBe(2)
  })
  it('an autopay bill due today that ends after 1 payment still leaves its one entry (review fix)', () => {
    const { get } = setup()
    expect(get().addBill({ ...bill, date: '2026-12-13', remaining: 1, autopay: true })).toBe(true)
    const id = get().budget.recurring![0]!.id
    get().addDueBills()
    expect(get().budget.expenses.filter((e) => e.recurringId === id).map((e) => e.date)).toEqual(['2026-12-13'])
  })
})

import { describe, expect, it } from 'vitest'
import { createAppStore } from './app'
import { buildBackup, parseBackup } from './backup'
import { defaultPersisted, sanitizeBudget, sanitizeReminders } from './persistence'
import { starterBudget } from './types'
import type { ExpenseDraft } from '../lib/budget'
import type { SavedCard } from '../lib/memory'

const at = (y: number, m: number, d: number, h = 9) => new Date(y, m - 1, d, h).getTime()

function setup(now = at(2026, 12, 10)) {
  let t = now
  let n = 0
  const store = createAppStore({ ...defaultPersisted(), budget: starterBudget() }, { now: () => t, newId: () => `id${++n}` })
  return { store, get: store.getState, setNow: (ms: number) => (t = ms) }
}
const draft = (o: Partial<ExpenseDraft> = {}): ExpenseDraft => ({ amount: '500', categoryId: 'starter-bills', date: '2026-12-10', note: 'Maid', ...o })
const live = (s: ReturnType<typeof setup>) => s.get().budget.expenses.filter((e) => e.deletedAt === null)
const bill = (s: ReturnType<typeof setup>) => s.get().budget.recurring![0]!
const rem = (s: ReturnType<typeof setup>) => s.get().reminders.find((r) => r.cardId === bill(s).cardId)!

describe('R1-4 a weekly or custom bill', () => {
  it('a weekly bill from an entry: reminder every week, Mark paid moves it 7 days', () => {
    const s = setup()
    expect(s.get().addExpense(draft(), 'weekly')).toBe(true)
    expect(bill(s)).toMatchObject({ repeat: 'weekly', addedThrough: '2026-12-10' })
    expect(bill(s)).not.toHaveProperty('every')
    expect(rem(s)).toMatchObject({ dueAt: at(2026, 12, 17), repeat: 'monthly', every: { n: 1, unit: 'week' }, leadDays: 1 })
    expect(s.get().cards.find((c) => c.id === bill(s).cardId)!.summary).toBe('Due 17 Dec 2026 · weekly')
    s.setNow(at(2026, 12, 17, 10))
    s.get().markPaid(rem(s).id)
    expect(rem(s).dueAt).toBe(at(2026, 12, 24))
    expect(live(s)).toHaveLength(2)
  })
  it('every 10 days from addExpense is stored as custom', () => {
    const s = setup()
    s.get().addExpense(draft(), { n: 10, unit: 'day' })
    expect(bill(s)).toMatchObject({ repeat: 'custom', every: { n: 10, unit: 'day' } })
    expect(rem(s).dueAt).toBe(at(2026, 12, 20))
  })
  it('a monthly bill stores its reminder exactly as before (no every)', () => {
    const s = setup()
    s.get().addExpense(draft(), 'monthly')
    expect(rem(s)).not.toHaveProperty('every')
    expect(rem(s).repeat).toBe('monthly')
  })
  it('changing to every 6 months re-arms the reminder and keeps the chosen lead', () => {
    const s = setup()
    s.get().addExpense(draft(), 'monthly')
    s.get().updateCard(bill(s).cardId!, {}, { dueAt: rem(s).dueAt, repeat: 'monthly', leadDays: 5 })
    expect(s.get().updateBill(bill(s).id, { repeat: 'halfYearly' })).toBe(true)
    expect(bill(s).repeat).toBe('halfYearly')
    expect(rem(s)).toMatchObject({ every: { n: 6, unit: 'month' }, leadDays: 5, dueAt: at(2027, 1, 10) })
    // The task form knows nothing of `every`: saving it with the same repeat keeps the rhythm.
    s.get().updateCard(bill(s).cardId!, {}, { dueAt: rem(s).dueAt, repeat: 'monthly', leadDays: 2 })
    expect(rem(s)).toMatchObject({ every: { n: 6, unit: 'month' }, leadDays: 2 })
    s.get().updateBill(bill(s).id, { repeat: 'monthly' })
    expect(rem(s)).not.toHaveProperty('every')
    s.get().updateBill(bill(s).id, { repeat: 'quarterly' })
    expect(rem(s)).not.toHaveProperty('every')
    expect(bill(s)).not.toHaveProperty('every')
  })
})

describe('R1-5 automatic entries on the due day (gap 5)', () => {
  it('not on autopay (review 2026-12-15): nothing is added on the due day; the reminder stays until Mark paid, dated the day paid', () => {
    const s = setup()
    s.get().addExpense(draft(), 'weekly')
    s.setNow(at(2026, 12, 17, 10))
    expect(s.get().addDueBills()).toEqual([])
    expect(live(s)).toHaveLength(1)
    expect(bill(s).addedThrough).toBe('2026-12-17')
    expect(rem(s).dueAt).toBe(at(2026, 12, 17))
    s.setNow(at(2026, 12, 19, 10)) // paid two days late
    s.get().markPaid(rem(s).id)
    expect(live(s)[0]).toMatchObject({ date: '2026-12-19', amount: '500', recurringId: bill(s).id })
    expect(live(s)).toHaveLength(2)
    expect(rem(s).dueAt).toBe(at(2026, 12, 24))
  })
  it('an entry added by the old rule stays (it can be deleted)', () => {
    const s = setup()
    s.get().addExpense(draft(), 'weekly')
    const old = { ...live(s)[0]!, id: 'old-auto', date: '2026-12-17' }
    s.store.setState({ budget: { ...s.get().budget, expenses: [old, ...s.get().budget.expenses] } })
    s.setNow(at(2026, 12, 18, 10))
    expect(s.get().addDueBills()).toEqual([])
    expect(live(s).map((e) => e.id)).toContain('old-auto')
  })
  it('not on autopay: two overdue periods paid on the same day give two entries and count down twice', () => {
    const s = setup()
    s.get().addExpense(draft(), 'weekly', 10)
    s.setNow(at(2026, 12, 26, 10)) // 17 and 24 Dec both overdue
    expect(s.get().markPaid(rem(s).id)).toBe(true)
    expect(rem(s).dueAt).toBe(at(2026, 12, 24))
    expect(s.get().markPaid(rem(s).id)).toBe(true)
    expect(rem(s).dueAt).toBe(at(2026, 12, 31))
    expect(live(s).filter((e) => e.date === '2026-12-26')).toHaveLength(2)
    expect(bill(s).remaining).toBe(7)
  })
  it('not on autopay: two overdue periods paid on the later due day still give two entries', () => {
    const s = setup()
    s.get().addExpense(draft(), 'weekly')
    s.setNow(at(2026, 12, 24, 10)) // 17 Dec overdue, 24 Dec due today
    s.get().markPaid(rem(s).id)
    s.get().markPaid(rem(s).id)
    expect(live(s).filter((e) => e.date === '2026-12-24')).toHaveLength(2)
  })
  it('an entry the old rule added on the due day counts as that period: Mark paid later adds no second one', () => {
    const s = setup()
    s.get().addExpense(draft(), 'weekly')
    const old = { ...live(s)[0]!, id: 'old-auto', date: '2026-12-17' }
    s.store.setState({ budget: { ...s.get().budget, expenses: [old, ...s.get().budget.expenses] } })
    s.setNow(at(2026, 12, 19, 10))
    expect(s.get().markPaid(rem(s).id)).toBe(true)
    expect(live(s).filter((e) => e.recurringId === bill(s).id)).toHaveLength(2) // the first entry and the old automatic one
    expect(rem(s).dueAt).toBe(at(2026, 12, 24))
    s.get().undoRemoval()
    expect(live(s).map((e) => e.id)).toContain('old-auto') // Undo never takes the old entry
    expect(rem(s).dueAt).toBe(at(2026, 12, 17))
  })
  it('a deleted automatic entry never comes back (autopay)', () => {
    const s = setup()
    s.get().addExpense(draft(), 'weekly')
    s.get().updateBill(bill(s).id, { autopay: true })
    s.setNow(at(2026, 12, 17, 10))
    const [id] = s.get().addDueBills()
    s.get().deleteExpense(id!)
    s.setNow(at(2026, 12, 18, 10))
    expect(s.get().addDueBills()).toEqual([])
  })
  it('autopay after a missed run: every missed week is added and the reminder moves on, counting payments left', () => {
    const s = setup()
    s.get().addExpense(draft(), 'weekly', 10)
    s.get().updateBill(bill(s).id, { autopay: true })
    s.setNow(at(2026, 12, 31, 10))
    expect(s.get().addDueBills()).toHaveLength(3) // 17, 24, 31 Dec
    expect(rem(s).dueAt).toBe(at(2027, 1, 7))
    expect(bill(s).remaining).toBe(6)
  })
  it('autopay on the last payment ends the bill and keeps the entry', () => {
    const s = setup()
    s.get().addExpense(draft(), 'weekly', 2)
    s.get().updateBill(bill(s).id, { autopay: true })
    s.setNow(at(2026, 12, 17, 10))
    s.get().addDueBills()
    expect(bill(s).deletedAt).not.toBeNull()
    expect(live(s)).toHaveLength(2)
    expect(s.get().reminders).toEqual([])
  })
  it('a paused bill adds nothing, and Resume does not back-fill the paused weeks', () => {
    const s = setup()
    s.get().addExpense(draft(), 'weekly')
    s.get().pauseBill(bill(s).id)
    s.setNow(at(2026, 12, 31, 10))
    expect(s.get().addDueBills()).toEqual([])
    s.get().resumeBill(bill(s).id)
    expect(bill(s).addedThrough).toBe('2026-12-30')
    expect(s.get().addDueBills()).toEqual([]) // not on autopay: waits for Mark paid
    s.get().updateBill(bill(s).id, { autopay: true })
    expect(s.get().addDueBills()).toHaveLength(1) // on autopay: its due day, 31 Dec, and only that
  })
})

describe('R1-5 a bill whose amount varies (gap 6)', () => {
  it('gets no automatic entry; Mark paid needs the amount: without one nothing changes (review 2026-12-15: never an estimate)', () => {
    const s = setup()
    s.get().addExpense(draft({ amount: '1900', note: 'Electricity' }), 'monthly')
    s.get().updateBill(bill(s).id, { varies: true })
    expect(bill(s).varies).toBe(true)
    s.setNow(at(2027, 1, 10, 10))
    expect(s.get().addDueBills()).toEqual([])
    expect(s.get().markPaid(rem(s).id, '4200')).toBe(true)
    expect(live(s)[0]).toMatchObject({ amount: '4200', date: '2027-01-10' })
    s.setNow(at(2027, 2, 10, 10))
    const due = rem(s).dueAt
    expect(s.get().markPaid(rem(s).id)).toBe(false)
    expect(s.get().markPaid(rem(s).id, 'abc')).toBe(false)
    expect(s.get().notice?.text).toBe('Enter the amount you paid')
    expect(live(s)).toHaveLength(2)
    expect(rem(s).dueAt).toBe(due)
    s.get().updateBill(bill(s).id, { varies: false })
    expect(bill(s)).not.toHaveProperty('varies')
    expect(s.get().markPaid(rem(s).id)).toBe(true) // a fixed amount needs nothing typed
  })
  it('a tick in To-do on a varying bill opens the amount page on Due instead of paying', () => {
    const s = setup()
    s.get().addExpense(draft({ amount: '1900', note: 'Electricity' }), 'monthly')
    s.get().updateBill(bill(s).id, { varies: true })
    expect(s.get().setTaskDone(bill(s).cardId!, true)).toBe(false)
    expect(s.get().payAsk).toBe(rem(s).id)
    expect(s.get().tab).toBe('due')
    expect(live(s)).toHaveLength(1)
    s.get().askPaidAmount(null)
    expect(s.get().payAsk).toBeNull()
  })
})

describe('R1-4 and R1-5 in storage and backups', () => {
  it('the new fields survive a backup round trip', () => {
    const s = setup()
    s.get().addExpense(draft(), { n: 2, unit: 'week' })
    s.get().updateBill(bill(s).id, { autopay: true, varies: true })
    const back = parseBackup(buildBackup(s.get().snapshot()))
    if (!back.ok) throw new Error(back.message)
    expect(back.data.budget.recurring![0]).toEqual(bill(s))
    expect(back.data.reminders[0]).toEqual(rem(s))
  })
  it('damaged fields are dropped; a custom bill without a rhythm carries on monthly; an old bill loads unchanged', () => {
    const base = { id: 'b1', kind: 'bill', title: 'Rent', amount: '1000', categoryId: null, mode: null, instrumentId: null, cardId: 'c1', deletedAt: null }
    const out = sanitizeBudget({ ...starterBudget(), recurring: [
      { ...base, repeat: 'custom', every: { n: 0, unit: 'day' }, varies: 'yes', autopay: 1, addedThrough: 'soon' },
      { ...base, id: 'b2', repeat: 'custom', every: { n: 9, unit: 'week' } },
      { ...base, id: 'b3', repeat: 'monthly' },
      { ...base, id: 'b4', repeat: 'fortnightly' },
    ] }).recurring!
    expect(out[0]).toEqual({ ...base, repeat: 'monthly' })
    expect(out[1]).toMatchObject({ repeat: 'custom', every: { n: 9, unit: 'week' } })
    expect(out[2]).toEqual({ ...base, id: 'b3', repeat: 'monthly' })
    expect(out).toHaveLength(3)
    const card: SavedCard = { id: 'c1', title: 'Rent', kind: 'task', toolId: null, inputs: null, summary: '', amount: null, lines: [], note: '', tags: [], pinned: false, createdAt: 1, updatedAt: 1, deletedAt: null }
    const rems = sanitizeReminders([
      { id: 'r1', cardId: 'c1', dueAt: at(2026, 12, 17), repeat: 'none', anchorDay: 17, leadDays: 1, every: { n: 1, unit: 'week' }, done: false, history: [] },
      { id: 'r2', cardId: 'c1', dueAt: at(2026, 12, 17), repeat: 'monthly', anchorDay: 17, leadDays: 1, every: { n: 400, unit: 'day' }, done: false, history: [] },
    ], [card])
    expect(rems[0]).toMatchObject({ repeat: 'monthly', every: { n: 1, unit: 'week' } })
    expect(rems[1]).not.toHaveProperty('every')
  })
})


describe('R1-5 review fixes', () => {
  it('Skip moves the reminder on and touches no entry (a payment recorded that day stays); Undo puts the date back', () => {
    const s = setup()
    s.get().addExpense(draft(), 'weekly')
    s.setNow(at(2026, 12, 17, 10))
    s.get().markPaid(rem(s).id) // pays the 17 Dec period today
    s.setNow(at(2026, 12, 24, 10))
    expect(s.get().skipOccurrence(rem(s).id)).toBe(true)
    expect(live(s).map((e) => e.date)).toEqual(['2026-12-17', '2026-12-10'])
    expect(rem(s).dueAt).toBe(at(2026, 12, 31))
    s.get().undoRemoval()
    expect(rem(s).dueAt).toBe(at(2026, 12, 24))
    expect(live(s)).toHaveLength(2)
  })
  it('Mark paid on a varying bill records the amount given; no estimate is ever recorded, and an old marker still loads', () => {
    const s = setup()
    s.get().addExpense(draft({ amount: '1900', note: 'Electricity' }), 'monthly')
    s.get().updateBill(bill(s).id, { varies: true })
    s.setNow(at(2027, 1, 10, 10))
    s.get().markPaid(rem(s).id, '4200')
    expect(rem(s).history.at(-1)).toEqual({ paidAt: at(2027, 1, 10, 10), amount: '4200' })
    // A history row marked as an estimate by an older build survives storage.
    const old = s.get().reminders.map((r) => (r.id === rem(s).id ? { ...r, history: [...r.history, { paidAt: 1, amount: '3050', estimate: true }] } : r))
    expect(sanitizeReminders(JSON.parse(JSON.stringify(old)), s.get().cards).find((r) => r.id === rem(s).id)!.history.at(-1)).toMatchObject({ estimate: true })
  })
  it('switching varies off does not back-fill the days it was off', () => {
    const s = setup()
    s.get().addExpense(draft({ amount: '1900', note: 'Electricity' }), 'weekly')
    s.get().updateBill(bill(s).id, { varies: true })
    s.setNow(at(2026, 12, 31, 10))
    s.get().updateBill(bill(s).id, { varies: false, autopay: true })
    expect(bill(s).addedThrough).toBe('2026-12-30')
    expect(live(s).length).toBe(1)
    expect(s.get().addDueBills()).toHaveLength(1) // only 31 Dec: the overdue 17 and 24 Dec are not added
    expect(live(s)[0]!.date).toBe('2026-12-31')
  })
})

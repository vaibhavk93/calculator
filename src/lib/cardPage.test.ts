import { describe, expect, it } from 'vitest'
import { type BudgetData, type BudgetExpense, type PayInstrument, type RecurringItem } from './budget'
import { cardKeyPoints, cardPageFigures } from './cardPage'

const card = (o: Partial<PayInstrument> = {}): PayInstrument => ({ id: 'cc', name: 'Regalia', kind: 'credit', network: 'visa', bank: 'HDFC', last4: '4412', rewardNote: '', deletedAt: null, statementDay: 18, dueDay: 5, creditLimit: '150000', ...o })
let n = 0
const charge = (date: string, amount: string, o: Partial<BudgetExpense> = {}): BudgetExpense => ({ id: `c${++n}`, date, amount, categoryId: 'shop', mode: 'credit', instrumentId: 'cc', note: '', deletedAt: null, ...o })
const pay = (date: string, amount: string): BudgetExpense => ({ id: `p${++n}`, date, amount, categoryId: null, mode: null, instrumentId: 'cc', note: '', deletedAt: null, settlement: 'cardBill' })
const make = (expenses: BudgetExpense[], c = card(), extra: Partial<BudgetData> = {}): BudgetData => ({
  overall: null,
  categories: [{ id: 'shop', name: 'Shopping', parentId: null, limit: null, deletedAt: null } as BudgetData['categories'][number]],
  instruments: [c],
  expenses,
  ...extra,
})
const T = '2026-12-20'

describe('cardPageFigures', () => {
  it('owed is all-time; the bill due is the closed statement due date; credit used and free come from the limit', () => {
    const f = cardPageFigures(make([charge('2026-12-02', '6000'), charge('2026-12-15', '3000')]), card(), T)
    expect(f.owed!.toFixed()).toBe('9000')
    expect(f.due).toEqual({ on: '2027-01-05', days: 16, overdue: false })
    expect(f.limit!.used.toFixed()).toBe('9000')
    expect(f.limit!.free.toFixed()).toBe('141000')
    expect(f.entries).toBe(2)
  })
  it('charges not yet on a statement point at the next statement\'s due date', () => {
    const f = cardPageFigures(make([charge('2026-12-19', '4000')]), card(), T)
    expect(f.due).toEqual({ on: '2027-02-05', days: 47, overdue: false })
  })
  it('part paid keeps the due date; paid in full says nothing is due', () => {
    expect(cardPageFigures(make([charge('2026-12-02', '9000'), pay('2026-12-19', '4000')]), card(), T).due?.on).toBe('2027-01-05')
    const paid = cardPageFigures(make([charge('2026-12-02', '9000'), pay('2026-12-19', '9000')]), card(), T)
    expect(paid.due).toBeNull()
    expect(paid.dueNote).toBe('Paid in full')
    expect(paid.owed!.isZero()).toBe(true)
  })
  it('overpaying shows credit and no negative use of the limit', () => {
    const f = cardPageFigures(make([charge('2026-12-02', '1000'), pay('2026-12-19', '1500')]), card(), T)
    expect(f.credit.toFixed()).toBe('500')
    expect(f.limit!.used.toFixed()).toBe('0')
  })
  it('a past due date with something owed is overdue and counts days since', () => {
    const f = cardPageFigures(make([charge('2026-11-02', '5000')]), card(), '2026-12-10')
    expect(f.due).toEqual({ on: '2026-12-05', days: 5, overdue: true })
  })
  it('no limit, no usage line; a non-credit card has no owed', () => {
    expect(cardPageFigures(make([charge('2026-12-02', '10')], card({ creditLimit: null })), card({ creditLimit: null }), T).limit).toBeNull()
    const d = card({ id: 'cc', kind: 'debit' })
    expect(cardPageFigures(make([charge('2026-12-02', '10')], d), d, T).owed).toBeNull()
  })
})

describe('cardKeyPoints', () => {
  it('spent this cycle, last payment, recurring bill and most spent on', () => {
    const bill: RecurringItem = { id: 'r1', kind: 'bill', title: 'Netflix', amount: '649', repeat: 'monthly', categoryId: null, mode: null, instrumentId: 'cc', cardId: 'k1', deletedAt: null }
    const b = make([charge('2026-12-02', '9000'), pay('2026-12-19', '5000'), charge('2026-12-19', '300')], card(), { recurring: [bill] })
    const k = cardKeyPoints(b, card(), [{ cardId: 'k1', dueAt: 123 }], T)
    expect(k.cycle!.closesOn).toBe('2027-01-18')
    expect(k.cycle!.spent.toFixed()).toBe('300')
    expect(k.lastPayment).toMatchObject({ date: '2026-12-19', note: 'part' })
    expect(k.recurring).toMatchObject({ title: 'Netflix', repeat: 'monthly', amount: '649', nextDue: 123, more: 0 })
    expect(k.mostSpent!.name).toBe('Shopping')
  })
  it('rows without data are null', () => {
    const c = card({ statementDay: null })
    const k = cardKeyPoints(make([], c), c, [], T)
    expect(k).toEqual({ cycle: null, lastPayment: null, recurring: null, mostSpent: null })
  })
})

describe('Phase 4 review fixes', () => {
  it('last payment is judged from the bill it paid: a full payment then new charges is still "paid in full"', () => {
    const full = cardKeyPoints(make([charge('2026-12-02', '9000'), pay('2026-12-19', '9000'), charge('2026-12-20', '300')]), card(), [], T)
    expect(full.lastPayment!.note).toBe('full')
    const part = cardKeyPoints(make([charge('2026-12-02', '9000'), pay('2026-12-19', '4000')]), card(), [], T)
    expect(part.lastPayment!.note).toBe('part')
    const ahead = cardKeyPoints(make([charge('2026-12-02', '9000'), pay('2026-12-19', '9500'), charge('2026-12-20', '300')]), card(), [], T)
    expect(ahead.lastPayment!.note).toBe('ahead')
    // A payment on an earlier bill, and a new bill not paid yet: that payment paid its own bill in full.
    const older = cardKeyPoints(make([charge('2026-11-02', '500'), pay('2026-11-25', '500'), charge('2026-12-02', '700')]), card(), [], T)
    expect(older.lastPayment!.note).toBe('full')
  })
  it('the entries count is this month\'s list, settlements included, the list "See entries" opens', () => {
    const f = cardPageFigures(make([charge('2026-11-02', '500'), charge('2026-12-02', '700'), pay('2026-12-19', '500')]), card(), T)
    expect(f.entries).toBe(2)
  })
})

import { describe, expect, it } from 'vitest'
import type { BudgetData, BudgetExpense, PayInstrument, RecurringItem } from './budget'
import { MAX_NUDGED, bellList, homeBillNudge, isRealDay, sanitizeBillNudged, withNudged, type BellBill } from './bell'
import type { InboxItem } from './inbox'
import type { Reminder, SavedCard } from './memory'

/**
 * R1-9 (design: docs/budget/r1-phase3-limits-notifications-design.md). Fixture: card "Regalia" statement 18, due 5, charges 6,000 on
 * 2 Dec and 3,000 on 15 Dec, so the bill is 9,000 due 2027-01-05.
 */

const inst = (id: string, o: Partial<PayInstrument> = {}): PayInstrument => ({
  id, name: id === 'cc' ? 'Regalia' : id, kind: 'credit', network: 'visa', bank: 'HDFC Bank', last4: '', rewardNote: '', deletedAt: null, statementDay: 18, dueDay: 5, ...o,
})
let n = 0
const ex = (o: Partial<BudgetExpense>): BudgetExpense => ({ id: `e${++n}`, date: '2026-12-02', amount: '100', categoryId: null, mode: null, instrumentId: null, note: '', deletedAt: null, ...o })
const charge = (instrumentId: string, date: string, amount: string) => ex({ instrumentId, date, amount, mode: 'credit', categoryId: 'shop' })
const pay = (instrumentId: string, date: string, amount: string) => ex({ instrumentId, date, amount, settlement: 'cardBill' })

function fixture(o: Partial<BudgetData> = {}): BudgetData {
  return {
    overall: null,
    categories: [{ id: 'shop', name: 'Shopping', limit: null, parentId: null, deletedAt: null }],
    instruments: [inst('cc')],
    expenses: [charge('cc', '2026-12-02', '6000'), charge('cc', '2026-12-15', '3000')],
    ...o,
  }
}
const at = (day: string, h = 9) => new Date(Number(day.slice(0, 4)), Number(day.slice(5, 7)) - 1, Number(day.slice(8, 10)), h).getTime()
const list = (budget: BudgetData, today: string, extra: { reminders?: Reminder[]; cards?: SavedCard[] } = {}) => bellList({ budget, reminders: extra.reminders ?? [], cards: extra.cards ?? [], today })
const cardRow = (b: BellBill[]) => b.find((x) => x.kind === 'card')
const s = (v: { toFixed: () => string } | null | undefined) => v?.toFixed() ?? null

describe('card bills in the list and on Home (D6)', () => {
  it('5 days ahead: nothing; 3 days: listed and on Home, not counted; on the due day: still on Home (test 1)', () => {
    const b = fixture()
    expect(list(b, '2026-12-31').bills).toEqual([])
    expect(homeBillNudge(b, '2026-12-31')).toBeNull()
    const l = list(b, '2027-01-02')
    const row = cardRow(l.bills)!
    expect(row).toMatchObject({ kind: 'card', instrumentId: 'cc', dueOn: '2027-01-05', daysLeft: 3, state: 'upcoming', pastDue: false, onHome: true })
    expect(s(row.amount)).toBe('9000')
    expect(l.count).toBe(0)
    expect(homeBillNudge(b, '2027-01-02')!.bills.map((x) => x.instrumentId)).toEqual(['cc'])
    expect(cardRow(list(b, '2027-01-05').bills)).toMatchObject({ daysLeft: 0, onHome: true })
  })

  it('the day after, unpaid: off Home, listed as past due and counted (test 2)', () => {
    const l = list(fixture(), '2027-01-06')
    expect(cardRow(l.bills)).toMatchObject({ daysLeft: -1, pastDue: true, onHome: false })
    expect(l.count).toBe(1)
    expect(homeBillNudge(fixture(), '2027-01-06')).toBeNull()
  })

  it('dismissed: listed, not on Home, counted (test 3)', () => {
    const b = fixture({ billNudged: [{ instrumentId: 'cc', dueOn: '2027-01-05' }] })
    const l = list(b, '2027-01-02')
    expect(cardRow(l.bills)).toMatchObject({ onHome: false })
    expect(l.count).toBe(1)
    expect(homeBillNudge(b, '2027-01-02')).toBeNull()
  })

  it('part paid: listed with the rest, never on Home; paid in full: gone (test 4)', () => {
    const part = fixture()
    part.expenses.push(pay('cc', '2027-01-02', '4000'))
    const row = cardRow(list(part, '2027-01-03').bills)!
    expect(row).toMatchObject({ state: 'partPaid', onHome: false })
    expect(s(row.amount)).toBe('5000')
    expect(homeBillNudge(part, '2027-01-03')).toBeNull()
    const full = fixture()
    full.expenses.push(pay('cc', '2027-01-02', '9000'))
    expect(list(full, '2027-01-03').bills).toEqual([])
    expect(homeBillNudge(full, '2027-01-03')).toBeNull()
  })

  it('two cards due within 3 days: Home returns both, soonest first (test 5)', () => {
    const b = fixture({ instruments: [inst('cc'), inst('amex', { name: 'Amex', dueDay: 4 })] })
    b.expenses.push(charge('amex', '2026-12-10', '2000'))
    expect(homeBillNudge(b, '2027-01-02')!.bills.map((x) => [x.instrumentId, x.dueOn])).toEqual([['amex', '2027-01-04'], ['cc', '2027-01-05']])
  })

  it('one dismissed, one not: only the other on Home, the dismissed one counts', () => {
    const b = fixture({ instruments: [inst('cc'), inst('amex', { name: 'Amex', dueDay: 4 })], billNudged: [{ instrumentId: 'amex', dueOn: '2027-01-04' }] })
    b.expenses.push(charge('amex', '2026-12-10', '2000'))
    expect(homeBillNudge(b, '2027-01-02')!.bills.map((x) => x.instrumentId)).toEqual(['cc'])
    expect(list(b, '2027-01-02').count).toBe(1)
  })

  it('no statement day: owed shows from 3 days before the next due day (gap 3); owed 0 is not listed (test 6)', () => {
    const b = fixture({ instruments: [inst('cc', { statementDay: null, dueDay: 10 })], expenses: [charge('cc', '2027-01-01', '4000')] })
    const row = cardRow(list(b, '2027-01-07').bills)!
    expect(row).toMatchObject({ state: 'noCycle', dueOn: '2027-01-10', daysLeft: 3, onHome: true })
    expect(s(row.amount)).toBe('4000')
    b.expenses.push(pay('cc', '2027-01-07', '4000'))
    expect(list(b, '2027-01-07').bills).toEqual([])
  })

  it('a credit or nothing billed, a debit card, a deleted card with closedOwed: not listed (test 7)', () => {
    const credit = fixture()
    credit.expenses.push(pay('cc', '2026-12-16', '10000'))
    expect(list(credit, '2027-01-02').bills).toEqual([])
    expect(list(fixture({ expenses: [] }), '2027-01-02').bills).toEqual([])
    expect(list(fixture({ instruments: [inst('cc', { kind: 'debit' })] }), '2027-01-02').bills).toEqual([])
    expect(list(fixture({ instruments: [inst('cc', { deletedAt: 1, closedOwed: '9000' })], expenses: [] }), '2027-01-02').bills).toEqual([])
  })

  it('a card with a statement day and no due day: no due date, not listed', () => {
    expect(list(fixture({ instruments: [inst('cc', { dueDay: null })] }), '2027-01-02').bills).toEqual([])
  })

  it('a new cycle is a new bill: a dismissal for 5 Jan does not hide the 5 Feb bill (test 8)', () => {
    const b = fixture({ billNudged: [{ instrumentId: 'cc', dueOn: '2027-01-05' }] })
    b.expenses.push(pay('cc', '2027-01-04', '9000'), charge('cc', '2027-01-10', '1500'))
    expect(cardRow(list(b, '2027-02-03').bills)).toMatchObject({ dueOn: '2027-02-05', onHome: true })
  })
})

const bill = (o: Partial<RecurringItem> = {}): RecurringItem => ({ id: 'r1', kind: 'bill', title: 'Netflix', amount: '649', repeat: 'monthly', categoryId: null, mode: null, instrumentId: null, cardId: 'k1', deletedAt: null, ...o })
const rem = (o: Partial<Reminder> = {}): Reminder => ({ id: 'rem1', cardId: 'k1', dueAt: at('2027-01-04'), repeat: 'monthly', anchorDay: 4, leadDays: 1, done: false, history: [], ...o })
const savedCard = (o: Partial<SavedCard> = {}): SavedCard => ({ id: 'k1', title: 'Netflix', kind: 'task', toolId: null, inputs: null, summary: '', amount: null, lines: [], note: '', tags: [], createdAt: 0, updatedAt: 0, pinned: false, deletedAt: null, ...o }) as SavedCard

describe('recurring bills', () => {
  it('listed when the reminder is within 3 days, never on Home; paused, done or a card bill reminder item: not listed (test 9)', () => {
    const b = fixture({ expenses: [], recurring: [bill()] })
    const l = list(b, '2027-01-02', { reminders: [rem()], cards: [savedCard()] })
    expect(l.bills).toHaveLength(1)
    expect(l.bills[0]).toMatchObject({ kind: 'recurring', recurringId: 'r1', reminderId: 'rem1', dueOn: '2027-01-04', daysLeft: 2, repeat: 'monthly', onHome: false, pastDue: false })
    expect(s((l.bills[0] as Extract<BellBill, { kind: 'recurring' }>).amount)).toBe('649')
    expect(l.count).toBe(1)
    expect(list(fixture({ expenses: [], recurring: [bill({ paused: true })] }), '2027-01-02', { reminders: [rem()] }).bills).toEqual([])
    expect(list(b, '2027-01-02', { reminders: [rem({ done: true })] }).bills).toEqual([])
    expect(list(b, '2027-01-02', { reminders: [rem()], cards: [savedCard({ deletedAt: 5 })] }).bills).toEqual([])
    expect(list(fixture({ expenses: [], recurring: [bill({ kind: 'cardBill', amount: null, instrumentId: 'cc' })] }), '2027-01-02', { reminders: [rem()] }).bills).toEqual([])
    // A snooze past the window: not listed until it comes within 3 days.
    expect(list(b, '2027-01-02', { reminders: [rem({ dueAt: at('2027-01-09') })] }).bills).toEqual([])
    expect(list(b, '2027-01-06', { reminders: [rem({ dueAt: at('2027-01-09') })] }).bills).toHaveLength(1)
  })

  it('order: overdue recurring (−2), overdue card (−1), card today, recurring today (test 10)', () => {
    const b = fixture({
      instruments: [inst('cc'), inst('amex', { name: 'Amex', dueDay: 5 })],
      recurring: [bill({ id: 'old', title: 'Rent', cardId: 'k-old' }), bill({ id: 'now', title: 'Gym', cardId: 'k-now' })],
    })
    b.expenses.push(charge('amex', '2026-12-10', '2000'))
    const reminders = [rem({ id: 'ro', cardId: 'k-old', dueAt: at('2027-01-04') }), rem({ id: 'rn', cardId: 'k-now', dueAt: at('2027-01-06') })]
    // 6 Jan: Rent was due 4 Jan (−2); Amex and Regalia were due 5 Jan (−1, by name); Gym is due today.
    const l = list(b, '2027-01-06', { reminders })
    expect(l.bills.map((x) => (x.kind === 'card' ? x.instrumentId : x.recurringId))).toEqual(['old', 'amex', 'cc', 'now'])
    // Same day: card before recurring.
    const today = list(b, '2027-01-05', { reminders: [rem({ id: 'rn', cardId: 'k-now', dueAt: at('2027-01-05') })] })
    expect(today.bills.map((x) => x.kind)).toEqual(['card', 'card', 'recurring'])
  })
})

describe('limits and messages', () => {
  it('overall at 80% first, then Food over and Shopping close, a subcategory by its full name (test 11)', () => {
    const b: BudgetData = {
      overall: '10000',
      categories: [
        { id: 'food', name: 'Food', limit: '3000', parentId: null, deletedAt: null },
        { id: 'del', name: 'Delivery', limit: '500', parentId: 'food', deletedAt: null },
        { id: 'shop', name: 'Shopping', limit: '5000', parentId: null, deletedAt: null },
      ],
      instruments: [],
      expenses: [ex({ categoryId: 'food', amount: '2500' }), ex({ categoryId: 'del', amount: '600' }), ex({ categoryId: 'shop', amount: '4900' })],
    }
    const l = list(b, '2026-12-20')
    expect(l.limits.map((x) => [x.id, x.name, x.state])).toEqual([['overall', 'Monthly limit', 'close'], ['del', 'Food › Delivery', 'over'], ['food', 'Food', 'over'], ['shop', 'Shopping', 'close']])
    expect(s(l.limits[0]!.left)).toBe('2000')
    expect(list({ ...b, overall: null, categories: b.categories.map((c) => ({ ...c, limit: null })) }, '2026-12-20').limits).toEqual([])
  })

  it('toReview counts pending only; count = limits + bills off Home + 1 when messages wait (test 12, F3-7: 2 + 3 + 1 = 6)', () => {
    const msg = (id: string, status: InboxItem['status']): InboxItem => ({ id, date: '2027-01-05', amount: '10', merchant: '', kind: 'spend', mode: null, instrumentId: null, last4: '', bank: '', categoryId: null, why: '', person: false, status, at: 0 } as InboxItem)
    const b = fixture({
      overall: null,
      categories: [{ id: 'shop', name: 'Shopping', limit: '1000', parentId: null, deletedAt: null }, { id: 'food', name: 'Food', limit: '100', parentId: null, deletedAt: null }],
      instruments: [inst('cc'), inst('amex', { name: 'Amex' })],
      inbox: [msg('a', 'pending'), msg('b', 'pending'), msg('c', 'pending'), msg('d', 'approved'), msg('e', 'rejected')],
      recurring: [bill()],
    })
    b.expenses.push(charge('amex', '2026-12-10', '2000'), ex({ categoryId: 'food', date: '2027-01-03', amount: '150' }), ex({ categoryId: 'shop', date: '2027-01-03', amount: '900' }))
    const l = list(b, '2027-01-06', { reminders: [rem()] })
    expect(l.toReview).toBe(3)
    expect(l.limits).toHaveLength(2)
    expect(l.bills).toHaveLength(3)
    expect(l.count).toBe(6)
  })
})

describe('shown-once flags', () => {
  it('withNudged deduplicates, drops entries 45 days old, keeps the 80 newest (test 13)', () => {
    const one = withNudged(undefined, { instrumentId: 'cc', dueOn: '2027-01-05' }, '2027-01-02')
    expect(one).toEqual([{ instrumentId: 'cc', dueOn: '2027-01-05' }])
    expect(withNudged(one, { instrumentId: 'cc', dueOn: '2027-01-05' }, '2027-01-02')).toEqual(one)
    const aged = withNudged([{ instrumentId: 'a', dueOn: '2026-11-18' }, { instrumentId: 'b', dueOn: '2026-11-17' }], { instrumentId: 'cc', dueOn: '2027-01-05' }, '2027-01-02')
    // 18 Nov is exactly 45 days before 2 Jan: kept; 17 Nov is 46: dropped.
    expect(aged.map((x) => x.instrumentId)).toEqual(['cc', 'a'])
    const many = Array.from({ length: 100 }, (_, i) => ({ instrumentId: `c${i}`, dueOn: '2027-01-01' }))
    const capped = withNudged(many, { instrumentId: 'new', dueOn: '2027-01-10' }, '2027-01-02')
    expect(capped).toHaveLength(MAX_NUDGED)
    expect(capped[0]).toEqual({ instrumentId: 'new', dueOn: '2027-01-10' })
  })

  it('sanitizeBillNudged keeps good entries and drops the rest (test 14)', () => {
    const ids = new Set(['cc', 'amex'])
    expect(sanitizeBillNudged([{ instrumentId: 'cc', dueOn: '2027-01-05' }, { instrumentId: 'x', dueOn: '2027-01-05' }, { instrumentId: 'cc', dueOn: '2026-02-30' }, { instrumentId: 'cc', dueOn: 'abc' }, 'cc', null, [1], { instrumentId: 'cc', dueOn: '2027-01-05' }, { instrumentId: 'amex', dueOn: '2028-02-29' }], ids))
      .toEqual([{ instrumentId: 'cc', dueOn: '2027-01-05' }, { instrumentId: 'amex', dueOn: '2028-02-29' }])
    expect(sanitizeBillNudged([], ids)).toBeUndefined()
    expect(sanitizeBillNudged('nope', ids)).toBeUndefined()
    expect(sanitizeBillNudged({ instrumentId: 'cc', dueOn: '2027-01-05' }, ids)).toBeUndefined()
    expect(sanitizeBillNudged(Array.from({ length: 200 }, (_, i) => ({ instrumentId: 'cc', dueOn: `2027-01-${String((i % 28) + 1).padStart(2, '0')}` })).concat(Array.from({ length: 200 }, (_, i) => ({ instrumentId: 'amex', dueOn: `2027-02-${String((i % 28) + 1).padStart(2, '0')}` }))), ids)).toHaveLength(56)
    expect(isRealDay('2026-02-29')).toBe(false)
    expect(isRealDay('2028-02-29')).toBe(true)
  })
})

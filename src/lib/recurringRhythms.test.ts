import { describe, expect, it } from 'vitest'
import { D } from '../engine'
import type { BudgetExpense, RecurringItem } from './budget'
import { advance } from './reminders'
import { autoAddDates, billEstimate, billPerMonth, lastPaidAmount, needsPaidAmount, billPerYear, billWords, cadenceFields, firstDue, lastPaymentAt, monthPlan, paymentWords, reminderRhythm, repeatWord, rhythmOf, rollForward } from './recurring'
import { taskSummary } from './tasks'

const money = (v: InstanceType<typeof D>) => `₹${v.toFixed(2).replace(/\.00$/, '')}`
const item = (o: Partial<RecurringItem> = {}): RecurringItem => ({ id: 'r1', kind: 'bill', title: 'Rent', amount: '1000', repeat: 'monthly', categoryId: null, mode: null, instrumentId: null, cardId: 'c1', deletedAt: null, ...o })
const at = (y: number, m: number, d: number, h = 9) => new Date(y, m - 1, d, h).getTime()
const ymd = (ts: number) => { const d = new Date(ts); return [d.getFullYear(), d.getMonth() + 1, d.getDate(), d.getHours()] }
const entry = (date: string, amount: string, o: Partial<BudgetExpense> = {}): BudgetExpense => ({ id: `e-${date}-${amount}`, date, amount, categoryId: null, mode: null, instrumentId: null, note: 'Rent', deletedAt: null, recurringId: 'r1', ...o })

describe('R1-4 rhythms: next dates', () => {
  it('weekly is 7 calendar days later at the same time', () => {
    expect(ymd(firstDue('2026-12-10', 'weekly', at(2026, 12, 10), '09:00').dueAt)).toEqual([2026, 12, 17, 9])
  })
  it('every 6 months from 31 Aug clamps to February and comes back to the 31st', () => {
    const { dueAt, anchorDay } = firstDue('2026-08-31', 'halfYearly', at(2026, 9, 1), '09:00')
    expect(ymd(dueAt)).toEqual([2027, 2, 28, 9])
    expect(ymd(advance({ dueAt, repeat: 'monthly', anchorDay, every: rhythmOf('halfYearly') })!)).toEqual([2027, 8, 31, 9])
    expect(ymd(firstDue('2027-08-31', 'halfYearly', at(2027, 9, 1), '09:00').dueAt)).toEqual([2028, 2, 29, 9]) // leap year
  })
  it('monthly from the 31st clamps to the 29th in a leap year, then back to the 31st', () => {
    const { dueAt } = firstDue('2028-01-31', 'monthly', at(2028, 1, 31), '09:00')
    expect(ymd(dueAt)).toEqual([2028, 2, 29, 9])
    expect(ymd(rollForward(dueAt + 1, 'monthly', 31, at(2028, 3, 1)))).toEqual([2028, 3, 31, 9])
  })
  it('a leap-day yearly bill is 28 Feb in other years and 29 Feb again in a leap year', () => {
    const first = firstDue('2028-02-29', 'yearly', at(2028, 3, 1), '09:00').dueAt
    expect(ymd(first)).toEqual([2029, 2, 28, 9])
    expect(ymd(lastPaymentAt(first, 'yearly', 29, 4))).toEqual([2032, 2, 29, 9])
  })
  it('every N days and weeks cross the year end on plain calendar days', () => {
    expect(ymd(firstDue('2026-12-28', { n: 10, unit: 'day' }, at(2026, 12, 28), '09:00').dueAt)).toEqual([2027, 1, 7, 9])
    expect(ymd(firstDue('2026-12-28', { n: 2, unit: 'week' }, at(2026, 12, 28), '09:00').dueAt)).toEqual([2027, 1, 11, 9])
    expect(ymd(lastPaymentAt(at(2026, 12, 28), 'weekly', 28, 3))).toEqual([2027, 1, 11, 9])
  })
  it('an old payment rolls forward in whole periods of its rhythm', () => {
    expect(ymd(firstDue('2026-11-01', 'weekly', at(2026, 12, 15), '09:00').dueAt)).toEqual([2026, 12, 20, 9])
  })
})

describe('R1-4 rhythms: names, storage, reminders', () => {
  it('folds an Every that matches a named rhythm into its name; anything else is custom', () => {
    expect(cadenceFields({ n: 1, unit: 'week' })).toEqual({ repeat: 'weekly' })
    expect(cadenceFields({ n: 6, unit: 'month' })).toEqual({ repeat: 'halfYearly' })
    expect(cadenceFields('monthly')).toEqual({ repeat: 'monthly' })
    expect(cadenceFields({ n: 10, unit: 'day' })).toEqual({ repeat: 'custom', every: { n: 10, unit: 'day' } })
  })
  it('a custom bill without a rhythm is monthly', () => expect(rhythmOf(item({ repeat: 'custom' }))).toEqual({ n: 1, unit: 'month' }))
  it('monthly, quarterly and yearly reminders are stored exactly as before; others carry every', () => {
    expect(reminderRhythm('monthly')).toEqual({ repeat: 'monthly' })
    expect(reminderRhythm('quarterly')).toEqual({ repeat: 'quarterly' })
    expect(reminderRhythm('yearly')).toEqual({ repeat: 'yearly' })
    expect(reminderRhythm('weekly')).toEqual({ repeat: 'monthly', every: { n: 1, unit: 'week' } })
  })
  it('words', () => {
    expect(repeatWord('weekly')).toBe('weekly')
    expect(repeatWord('halfYearly')).toBe('every 6 months')
    expect(repeatWord(item({ repeat: 'custom', every: { n: 10, unit: 'day' } }))).toBe('every 10 days')
    expect(taskSummary(at(2026, 12, 20), 'monthly', null, { n: 2, unit: 'week' })).toBe('Due 20 Dec 2026 · every 2 weeks')
  })
  it('cost per year and the sentence for each rhythm', () => {
    expect(billPerYear('500', 'weekly').toFixed(2)).toBe('26000.00')
    expect(billWords(item({ amount: '500', repeat: 'weekly' }), money)).toBe('₹500 a week = ₹26000 a year')
    expect(billPerYear('3000', 'halfYearly').toFixed(2)).toBe('6000.00')
    expect(billWords(item({ amount: '3000', repeat: 'halfYearly' }), money)).toBe('₹3000 every 6 months = ₹6000 a year')
    expect(billPerYear('100', { n: 10, unit: 'day' }).toFixed(2)).toBe('3650.00')
    expect(billWords(item({ amount: '100', repeat: 'custom', every: { n: 10, unit: 'day' } }), money)).toBe('₹100 every 10 days = ₹3650 a year')
    expect(billWords(item({ amount: '2400', repeat: 'custom', every: { n: 24, unit: 'month' } }), money)).toBe('₹2400 every 24 months, about ₹100 a month')
    expect(billPerMonth('999', 'yearly').toFixed(2)).toBe('83.25')
  })
})

describe('R1-5 the estimate of a bill whose amount varies (gap 6)', () => {
  it('averages the last three entries, with their low and high', () => {
    const expenses = [entry('2026-09-05', '1000'), entry('2026-12-05', '4200'), entry('2026-10-05', '1900'), entry('2026-11-05', '3000'), entry('2026-08-05', '9', { recurringId: 'other' })]
    const e = billEstimate({ expenses }, item())!
    expect(e.amount.toFixed(2)).toBe('3033.33')
    expect([e.low.toFixed(0), e.high.toFixed(0), e.count]).toEqual(['1900', '4200', 3])
  })
  it('with fewer entries uses what there is; with none, no figure at all (review 2026-12-15: not the typed amount)', () => {
    expect(billEstimate({ expenses: [entry('2026-12-05', '1500')] }, item())!.amount.toFixed(2)).toBe('1500.00')
    expect(billEstimate({ expenses: [entry('2026-12-05', '1500', { deletedAt: 1 })] }, item({ amount: '800' }))).toBeNull()
  })
  it('the amount page starts with the last amount actually paid: never an estimate', () => {
    const expenses = [entry('2026-11-05', '1900'), entry('2026-12-05', '3050')]
    // History holds real amounts: the newest real one wins over the entries.
    expect(lastPaidAmount({ expenses }, item(), [{ amount: '4200' }, { amount: '3050', estimate: true }])).toBe('4200')
    // An estimate was recorded once and no real amount since: entries could be estimates, so nothing is offered.
    expect(lastPaidAmount({ expenses }, item(), [{ amount: '3050', estimate: true }])).toBeNull()
    // No estimate ever: the newest entry is a real payment.
    expect(lastPaidAmount({ expenses }, item(), [])).toBe('3050')
    expect(lastPaidAmount({ expenses: [] }, item(), [])).toBeNull()
  })
  it('only a running bill whose amount varies needs an amount typed', () => {
    const s = (o: Partial<RecurringItem>) => ({ budget: { recurring: [item(o)] }, reminders: [{ id: 'm1', cardId: 'c1' }] })
    expect(needsPaidAmount(s({ varies: true }), 'm1')).toBe(true)
    expect(needsPaidAmount(s({}), 'm1')).toBe(false)
    expect(needsPaidAmount(s({ varies: true, paused: true }), 'm1')).toBe(false)
    expect(needsPaidAmount(s({ varies: true }), 'nope')).toBe(false)
  })
})

describe('R1-5 automatic entries (gap 5)', () => {
  const rem = (dueAt: number, anchorDay = new Date(dueAt).getDate()) => ({ dueAt, anchorDay })
  it('a bill not on autopay adds nothing, even on its due day; only the looked-at day moves on (review 2026-12-15)', () => {
    const r = autoAddDates(item({ addedThrough: '2026-12-14' }), rem(at(2026, 12, 15)), [], at(2026, 12, 15, 10))!
    expect(r.add).toEqual([])
    expect([r.steps, r.next, r.through]).toEqual([0, null, '2026-12-15'])
    expect(autoAddDates(item({ addedThrough: '2026-11-30' }), rem(at(2026, 12, 1)), [], at(2026, 12, 15))!.add).toEqual([])
  })
  it('an autopay bill due today gets one entry, and its reminder moves on', () => {
    const r = autoAddDates(item({ autopay: true, addedThrough: '2026-12-14' }), rem(at(2026, 12, 15)), [], at(2026, 12, 15, 10))!
    expect(r.add).toEqual([at(2026, 12, 15)])
    expect([r.steps, r.next]).toEqual([1, at(2027, 1, 15)])
  })
  it('not due yet, already looked at, already added, paused, varying or a card bill: nothing', () => {
    expect(autoAddDates(item({ addedThrough: '2026-12-14' }), rem(at(2026, 12, 16)), [], at(2026, 12, 15))!.add).toEqual([])
    expect(autoAddDates(item({ addedThrough: '2026-12-15' }), rem(at(2026, 12, 15)), [], at(2026, 12, 15))!.add).toEqual([])
    expect(autoAddDates(item({ addedThrough: '2026-12-01' }), rem(at(2026, 12, 15)), [entry('2026-12-15', '1000')], at(2026, 12, 15))!.add).toEqual([])
    expect(autoAddDates(item({ paused: true }), rem(at(2026, 12, 15)), [], at(2026, 12, 15))).toBeNull()
    expect(autoAddDates(item({ varies: true }), rem(at(2026, 12, 15)), [], at(2026, 12, 15))).toBeNull()
    expect(autoAddDates(item({ kind: 'cardBill', amount: null }), rem(at(2026, 12, 15)), [], at(2026, 12, 15))).toBeNull()
  })
  it('an old autopay bill (no marker) is not back-filled: only today counts', () => {
    expect(autoAddDates(item({ autopay: true }), rem(at(2026, 12, 1)), [], at(2026, 12, 15))!.add).toEqual([])
    expect(autoAddDates(item({ autopay: true }), rem(at(2026, 12, 15)), [], at(2026, 12, 15))!.add).toEqual([at(2026, 12, 15)])
  })
  it('autopay after a missed run adds every missed week and moves the reminder past today', () => {
    const r = autoAddDates(item({ repeat: 'weekly', autopay: true, addedThrough: '2026-11-30' }), rem(at(2026, 12, 1)), [], at(2026, 12, 15, 10))!
    expect(r.add).toEqual([at(2026, 12, 1), at(2026, 12, 8), at(2026, 12, 15)])
    expect([r.steps, r.next, r.ends]).toEqual([3, at(2026, 12, 22), false])
  })
  it('autopay never goes past the payments left, and says when the last one ends the bill', () => {
    const r = autoAddDates(item({ repeat: 'weekly', autopay: true, remaining: 2, addedThrough: '2026-11-30' }), rem(at(2026, 12, 1)), [], at(2026, 12, 15))!
    expect(r.add).toHaveLength(2)
    expect(r.ends).toBe(true)
  })
})

describe('R1-5 the month: planned, added, still to come', () => {
  const NOW = at(2026, 12, 15, 10)
  const budget = (recurring: RecurringItem[], expenses: BudgetExpense[] = []) => ({ recurring, expenses })
  it('adds this month’s bill entries and the payments still to come', () => {
    const b = budget(
      [item(), item({ id: 'r2', cardId: 'c2', title: 'Gym', amount: '200', repeat: 'weekly' })],
      [entry('2026-12-01', '1000', { id: 'x' }), entry('2026-11-01', '1000', { id: 'y' }), entry('2026-12-02', '50', { id: 'z', recurringId: undefined })],
    )
    const p = monthPlan(b, [{ cardId: 'c1', dueAt: at(2027, 1, 1), anchorDay: 1 }, { cardId: 'c2', dueAt: at(2026, 12, 17), anchorDay: 17 }], '2026-12', NOW)
    expect(p.added.toFixed(0)).toBe('1000')
    expect(p.coming.map((r) => ymd(r.dueAt)[2])).toEqual([17, 24, 31])
    expect(p.toCome.toFixed(0)).toBe('600')
    expect(p.planned.toFixed(0)).toBe('1600')
    expect(p.addedEntries.map((e) => e.id)).toEqual(['x'])
  })
  it('an overdue payment counts this month; one already added on that day is not counted twice', () => {
    const rems = [{ cardId: 'c1', dueAt: at(2026, 11, 28), anchorDay: 28 }]
    expect(monthPlan(budget([item()]), rems, '2026-12', NOW).toCome.toFixed(0)).toBe('2000') // 28 Nov overdue + 28 Dec
    expect(monthPlan(budget([item()], [entry('2026-11-28', '1000')]), rems, '2026-12', NOW).toCome.toFixed(0)).toBe('1000')
  })
  it('a later month counts only its own payments; a past month has none still to come', () => {
    const rems = [{ cardId: 'c1', dueAt: at(2026, 11, 28), anchorDay: 28 }]
    expect(monthPlan(budget([item()]), rems, '2027-01', NOW).coming.map((r) => ymd(r.dueAt).slice(0, 3))).toEqual([[2027, 1, 28]])
    expect(monthPlan(budget([item()]), rems, '2026-11', NOW).coming).toEqual([])
  })
  it('paused, stopped and card bills are left out; payments left cap it; a varying bill uses its estimate', () => {
    const rems = [{ cardId: 'c1', dueAt: at(2026, 12, 17), anchorDay: 17 }]
    expect(monthPlan(budget([item({ paused: true })]), rems, '2026-12', NOW).coming).toEqual([])
    expect(monthPlan(budget([item({ deletedAt: 1 })]), rems, '2026-12', NOW).coming).toEqual([])
    expect(monthPlan(budget([item({ kind: 'cardBill', amount: null })]), rems, '2026-12', NOW).coming).toEqual([])
    expect(monthPlan(budget([item({ repeat: 'weekly', remaining: 1 })]), rems, '2026-12', NOW).coming).toHaveLength(1)
    const v = monthPlan(budget([item({ varies: true })], [entry('2026-10-17', '1900'), entry('2026-11-17', '4200')]), rems, '2026-12', NOW)
    expect(v.coming[0]).toMatchObject({ estimate: true })
    expect(v.toCome.toFixed(0)).toBe('3050')
  })
  it('a varying bill with no history shows with no figure and is not in Planned (gap 6, review 2026-12-15)', () => {
    const rems = [{ cardId: 'c1', dueAt: at(2026, 12, 17), anchorDay: 17 }, { cardId: 'c2', dueAt: at(2026, 12, 20), anchorDay: 20 }]
    const p = monthPlan(budget([item({ varies: true, amount: '800' }), item({ id: 'r2', cardId: 'c2', title: 'Gym', amount: '200' })]), rems, '2026-12', NOW)
    expect(p.coming.map((r) => [r.title, r.amount?.toFixed() ?? null, r.estimate])).toEqual([['Rent', null, true], ['Gym', '200', false]])
    expect(p.toCome.toFixed(0)).toBe('200')
    expect(p.planned.toFixed(0)).toBe('200')
    expect(p.estimated).toBe(true)
  })
})

describe('R1-5 review fixes', () => {
  it('autopay past the step cap carries on next run from the last step, not today', () => {
    const r = autoAddDates(item({ repeat: 'custom', every: { n: 1, unit: 'day' }, autopay: true, addedThrough: '2026-09-30' }), { dueAt: at(2026, 10, 1), anchorDay: 1 }, [], at(2026, 12, 15, 10))!
    expect(r.add).toHaveLength(60)
    expect(r.through).toBe('2026-11-29')
    expect(r.next).toBe(at(2026, 11, 30))
  })
  it('the month says when its totals rest on an estimate', () => {
    const now = at(2026, 12, 1, 10)
    const rems = [{ cardId: 'c1', dueAt: at(2026, 12, 15), anchorDay: 15 }]
    expect(monthPlan({ expenses: [], recurring: [item()] }, rems, '2026-12', now).estimated).toBe(false)
    expect(monthPlan({ expenses: [], recurring: [item({ varies: true })] }, rems, '2026-12', now).estimated).toBe(true)
  })
  it('a rhythm needs a named preset, an Every or an item: the bare word custom does not type-check', () => {
    // @ts-expect-error 'custom' alone carries no rhythm (at run time, damaged data still falls back to monthly)
    expect(rhythmOf('custom')).toEqual({ n: 1, unit: 'month' })
    expect(repeatWord(item({ repeat: 'custom', every: { n: 10, unit: 'day' } }))).toBe('every 10 days')
  })
  it('the payment words beside a bill name its own rhythm', () => {
    expect(paymentWords(item(), money)).toBe('')
    expect(paymentWords(item({ repeat: 'weekly' }), money)).toBe('₹1000 a week')
    expect(paymentWords(item({ repeat: 'quarterly' }), money)).toBe('₹1000 every 3 months')
    expect(paymentWords(item({ repeat: 'halfYearly' }), money)).toBe('₹1000 every 6 months')
    expect(paymentWords(item({ repeat: 'yearly' }), money)).toBe('₹1000 a year')
    expect(paymentWords(item({ repeat: 'custom', every: { n: 10, unit: 'day' } }), money)).toBe('₹1000 every 10 days')
  })
})

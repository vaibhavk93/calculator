import { describe, expect, it } from 'vitest'
import { PAID_FROM_CASH, cardMove, cardOutstanding, type BudgetData, type BudgetExpense, type PayInstrument } from './budget'
import {
  CARD_BILL_LEADS,
  TWIN_DAYS,
  cardBill,
  cardBillPayments,
  cardBillReminderDay,
  cardBillReminderWanted,
  cardBills,
  dueAfter,
  dueOnOrAfter,
  findCardBillMessage,
  findCardBillTwin,
  lastCloseOn,
  movedCardBillReminder,
  sanitizePaidFrom,
  validateCardBillPayment,
  type CardBill,
} from './cardBill'
import type { InboxItem } from './inbox'

/**
 * R1-2 card bill maths and the R1-3 payment rules. Section numbers: docs/budget/r1-phase2-card-bills-design.md section 7.
 * Fixture for the D2 rows: "Regalia" ••4321, statement day 18, due day 5; charges 6,000 on 2 Dec and 3,000 on 15 Dec; today 20 Dec 2026.
 */
const card = (o: Partial<PayInstrument> = {}): PayInstrument => ({ id: 'cc', name: 'Regalia', kind: 'credit', network: 'visa', bank: 'HDFC', last4: '4321', rewardNote: '', deletedAt: null, statementDay: 18, dueDay: 5, ...o })
const acct = (id: string, kind: PayInstrument['kind'], o: Partial<PayInstrument> = {}): PayInstrument => ({ id, name: id, kind, network: null, bank: '', last4: '', rewardNote: '', deletedAt: null, ...o })
let n = 0
const charge = (date: string, amount: string, o: Partial<BudgetExpense> = {}): BudgetExpense => ({ id: `c${++n}`, date, amount, categoryId: null, mode: 'credit', instrumentId: 'cc', note: '', deletedAt: null, ...o })
const pay = (date: string, amount: string, o: Partial<BudgetExpense> = {}): BudgetExpense => ({ id: `p${++n}`, date, amount, categoryId: null, mode: null, instrumentId: 'cc', note: '', deletedAt: null, settlement: 'cardBill', ...o })
type B = Pick<BudgetData, 'expenses' | 'instruments'>
const budget = (expenses: BudgetExpense[], instruments: PayInstrument[] = [card()]): B => ({ expenses, instruments })
const base = () => [charge('2026-12-02', '6000'), charge('2026-12-15', '3000')]
const T = '2026-12-20'
const bill = (b: B, today = T, id = 'cc'): CardBill => cardBill(b, id, today)!
const f = (d: { toFixed: () => string }) => d.toFixed()

/** The identity every bill keeps, and that `owed` is exactly cardOutstanding. */
const identity = (b: B, today = T) => {
  const x = bill(b, today)
  expect(x.owed.eq(cardOutstanding(b, 'cc'))).toBe(true)
  if (x.state !== 'noCycle') expect(x.bill.minus(x.paidSince).plus(x.soFar).eq(x.owed)).toBe(true)
}

describe('D2 rows (17-card-bill-flow.md section 8), lib side', () => {
  it('the fixture: closed 18 Dec, due 5 Jan, bill 9,000, upcoming', () => {
    const x = bill(budget(base()))
    expect(x).toMatchObject({ state: 'upcoming', closedOn: '2026-12-18', cycleFrom: '2026-11-19', dueOn: '2027-01-05', openFrom: '2026-12-19', nextCloseOn: '2027-01-18', nextDueOn: '2027-02-05', pastDue: false })
    expect(f(x.bill)).toBe('9000')
    expect(f(x.cycleCharges)).toBe('9000')
    expect(cardBillReminderDay(x)).toBe('2027-01-05')
  })
  it('1 paid in one go: paid, nothing still owed, owed 0, the payment listed', () => {
    const p = pay(T, '9000')
    const x = bill(budget([...base(), p]))
    expect(x.state).toBe('paid')
    expect([f(x.stillOwed), f(x.extra), f(x.owed)]).toEqual(['0', '0', '0'])
    expect(x.payments.map((y) => y.id)).toEqual([p.id])
    expect(cardBillReminderDay(x)).toBe('2027-02-05')
    identity(budget([...base(), p]))
  })
  it('2 part payment: part paid, 5,000 still owed, reminder still 5 Jan', () => {
    const x = bill(budget([...base(), pay(T, '4000')]))
    expect(x.state).toBe('partPaid')
    expect(f(x.stillOwed)).toBe('5000')
    expect(cardBillReminderDay(x)).toBe('2027-01-05')
    expect(cardBillReminderWanted(x)).toBe(true)
  })
  it('3 paid in two payments: paid, payments newest first', () => {
    const a = pay('2026-12-20', '4000')
    const b2 = pay('2026-12-28', '5000')
    const x = bill(budget([...base(), a, b2]), '2026-12-28')
    expect(x.state).toBe('paid')
    expect(x.payments.map((y) => y.id)).toEqual([b2.id, a.id])
    expect(f(x.paidSince)).toBe('9000')
  })
  it('4 more than the bill: 500 extra and credit; the next bill takes it off', () => {
    const b1 = budget([...base(), pay(T, '9500')])
    const x = bill(b1)
    expect(x.state).toBe('paid')
    expect([f(x.extra), f(x.credit), f(x.owed)]).toEqual(['500', '500', '-500'])
    const later = budget([...b1.expenses, charge('2026-12-22', '2000')])
    const y = bill(later, '2027-01-20')
    expect(y.closedOn).toBe('2027-01-18')
    // The 9,500 is dated inside the new cycle (19 Dec to 18 Jan), so it is in cyclePaid; the bill is what the bank shows: 9,000 + 2,000 − 9,500.
    expect([f(y.carried), f(y.cycleCharges), f(y.cyclePaid)]).toEqual(['9000', '2000', '9500'])
    expect(f(y.bill)).toBe('1500')
    expect(y.state).toBe('upcoming')
    identity(later, '2027-01-20')
  })
  it('5 paid before the cycle closes: dated the day paid, lowers the next statement', () => {
    const early = [charge('2026-12-02', '5000')]
    expect(bill(budget(early), '2026-12-10').state).toBe('noBill')
    const paid = [...early, pay('2026-12-10', '5000')]
    const x = bill(budget(paid), '2026-12-10')
    expect(f(x.owed)).toBe('0')
    expect(f(x.extra)).toBe('5000')
    expect(x.state).toBe('noBill')
    const later = [...paid, charge('2026-12-15', '2000')]
    const y = bill(budget(later), '2026-12-20')
    expect(f(y.bill)).toBe('2000')
    expect(y.state).toBe('upcoming')
  })
  it('6 paid from cash or another account: same state as row 1; the payment says where from', () => {
    for (const from of [PAID_FROM_CASH, 'bank1', 'debit1']) {
      const x = bill(budget([...base(), pay(T, '9000', { paidFrom: from })]))
      expect(x.state).toBe('paid')
      expect(x.payments[0]!.paidFrom).toBe(from)
    }
    expect(bill(budget([...base(), pay(T, '9000')])).payments[0]!.paidFrom).toBeNull()
  })
  it('7 mistake: the back rule moves the reminder back only when the change made the bill unpaid again, while the due date is ahead', () => {
    const wasPaid = bill(budget([...base(), pay(T, '9000')]))
    const unpaid = bill(budget(base()))
    expect(movedCardBillReminder(wasPaid, unpaid, '2027-02-05', '2026-12-20')).toBe('2027-01-05')
    expect(movedCardBillReminder(bill(budget([...base(), pay(T, '9000')]), '2027-01-06'), bill(budget(base()), '2027-01-06'), '2027-02-05', '2027-01-06')).toBeNull()
    // Unpaid before and after (Due's Mark paid moved it on, then a part payment): nothing moves (section 4.5 (3)).
    expect(movedCardBillReminder(unpaid, bill(budget([...base(), pay(T, '100')])), '2027-02-05', T)).toBeNull()
    expect(movedCardBillReminder(null, unpaid, '2027-02-05', T)).toBeNull()
  })
  it('8 tapped twice: twins within 3 days of the same card and amount', () => {
    const p = pay('2026-12-20', '9000')
    const b = budget([...base(), p, pay('2026-12-20', '9000', { instrumentId: 'other' }), pay('2026-12-20', '9000', { deletedAt: 1 })])
    expect(findCardBillTwin(b, { instrumentId: 'cc', amount: '9000', date: '2026-12-20' })?.id).toBe(p.id)
    expect(findCardBillTwin(b, { instrumentId: 'cc', amount: '9000.00', date: '2026-12-23' })?.id).toBe(p.id)
    expect(findCardBillTwin(b, { instrumentId: 'cc', amount: '9000', date: '2026-12-24' })).toBeNull()
    expect(findCardBillTwin(b, { instrumentId: 'cc', amount: '9001', date: '2026-12-20' })).toBeNull()
    expect(findCardBillTwin(b, { instrumentId: 'other2', amount: '9000', date: '2026-12-20' })).toBeNull()
    expect(findCardBillTwin(b, { instrumentId: 'cc', amount: '9000', date: '2026-12-20' }, p.id)).toBeNull()
    expect(TWIN_DAYS).toBe(3)
  })
  it('8 the closest twin wins', () => {
    const far = pay('2026-12-17', '9000')
    const near = pay('2026-12-21', '9000')
    expect(findCardBillTwin(budget([far, near]), { instrumentId: 'cc', amount: '9000', date: '2026-12-20' })?.id).toBe(near.id)
  })
  it('9 card has no due day: no due dates, no past due, state still computed; no statement day either: noCycle', () => {
    const x = bill(budget(base(), [card({ dueDay: null })]))
    expect([x.dueOn, x.nextDueOn, x.pastDue, x.state]).toEqual([null, null, false, 'upcoming'])
    expect(cardBillReminderDay(x)).toBeNull()
    const y = bill(budget(base(), [card({ dueDay: null, statementDay: null })]))
    expect(y.state).toBe('noCycle')
    expect(f(y.owed)).toBe('9000')
    expect([y.closedOn, y.dueOn, y.nextDueOn, f(y.bill)]).toEqual([null, null, null, '0'])
  })
})

describe('cycle maths and edges (B2)', () => {
  it('11 lastCloseOn: after S this month; on S last month; 1 Jan rolls back a year', () => {
    expect(lastCloseOn(18, '2026-12-19')).toBe('2026-12-18')
    expect(lastCloseOn(18, '2026-12-18')).toBe('2026-11-18')
    expect(lastCloseOn(18, '2027-01-01')).toBe('2026-12-18')
  })
  it('12 dueAfter: U > S same month; U < S and U = S next month; December rolls into January', () => {
    expect(dueAfter('2026-12-05', 25)).toBe('2026-12-25')
    expect(dueAfter('2026-12-18', 5)).toBe('2027-01-05')
    expect(dueAfter('2026-11-18', 18)).toBe('2026-12-18')
    expect(dueAfter('2026-12-28', 28)).toBe('2027-01-28')
  })
  it('13 clamp to short months, leap years included', () => {
    expect(dueAfter('2027-01-31', 31)).toBe('2027-02-28')
    expect(dueAfter('2028-01-31', 31)).toBe('2028-02-29')
    expect(dueOnOrAfter(30, '2027-02-10')).toBe('2027-02-28')
    expect(dueOnOrAfter(5, '2027-02-05')).toBe('2027-02-05')
    expect(dueOnOrAfter(5, '2027-02-06')).toBe('2027-03-05')
    expect(lastCloseOn(31, '2027-03-01')).toBe('2027-02-28')
    const x = bill(budget([charge('2027-02-10', '100')], [card({ statementDay: 28, dueDay: 28 })]), '2027-03-01')
    expect([x.closedOn, x.dueOn, x.nextCloseOn, x.nextDueOn]).toEqual(['2027-02-28', '2027-03-28', '2027-03-28', '2027-04-28'])
  })
  it('14 a charge on the statement day is in the closed cycle; the day after is in the open one', () => {
    const x = bill(budget([charge('2026-12-18', '100'), charge('2026-12-19', '7')]))
    expect(f(x.cycleCharges)).toBe('100')
    expect(f(x.soFar)).toBe('7')
  })
  it('15 statement day 28: 29 to 31 Jan are in the cycle closing 28 Feb; the next cycle starts on 1 March', () => {
    const cc = [card({ statementDay: 28 })]
    const ex = [charge('2027-01-29', '1'), charge('2027-01-30', '2'), charge('2027-01-31', '4'), charge('2027-01-28', '8')]
    const x = bill(budget(ex, cc), '2027-03-01')
    expect(x.cycleFrom).toBe('2027-01-29')
    expect(f(x.cycleCharges)).toBe('7')
    expect(f(x.carried)).toBe('8')
    expect(bill(budget(ex, cc), '2027-03-29').cycleFrom).toBe('2027-03-01')
  })
  it('15 statement days 30 and 31 (allowed since 2026-12-15): the cycle starts the day after the previous clamped close', () => {
    const ex = [charge('2026-12-30', '1'), charge('2026-12-31', '2'), charge('2027-01-30', '4')]
    const x = bill(budget(ex, [card({ statementDay: 30 })]), '2027-01-31')
    expect([x.closedOn, x.cycleFrom, f(x.carried), f(x.cycleCharges)]).toEqual(['2027-01-30', '2026-12-31', '1', '6'])
    const y = bill(budget([charge('2027-01-31', '8'), charge('2027-02-01', '16')], [card({ statementDay: 31 })]), '2027-03-01')
    expect([y.closedOn, y.cycleFrom, f(y.carried), f(y.cycleCharges)]).toEqual(['2027-02-28', '2027-02-01', '8', '16'])
  })
  it('15b days 29 to 31 in February and in 30-day months: close and due fall on the last day (review 2026-12-15)', () => {
    // Statement 31, due 31: January's bill closes 31 Jan, due 28 Feb; February's closes 28 Feb, due 31 Mar.
    const cc = [card({ statementDay: 31, dueDay: 31 })]
    const ex = [charge('2027-01-20', '100'), charge('2027-02-28', '40'), charge('2027-03-01', '7')]
    const feb = bill(budget(ex, cc), '2027-02-15')
    expect([feb.closedOn, feb.cycleFrom, feb.dueOn, feb.nextCloseOn, feb.nextDueOn, f(feb.bill)]).toEqual(['2027-01-31', '2027-01-01', '2027-02-28', '2027-02-28', '2027-03-31', '100'])
    expect(feb.pastDue).toBe(false)
    // On 28 Feb (statement day, still open) January's bill is due that day, not yet past due.
    expect([bill(budget(ex, cc), '2027-02-28').closedOn, bill(budget(ex, cc), '2027-02-28').pastDue]).toEqual(['2027-01-31', false])
    const mar = bill(budget(ex, cc), '2027-03-02')
    expect([mar.closedOn, mar.cycleFrom, f(mar.cycleCharges), mar.dueOn]).toEqual(['2027-02-28', '2027-02-01', '40', '2027-03-31'])
    // Leap year: day 29 and 30 close on 29 Feb.
    expect(bill(budget([], [card({ statementDay: 30, dueDay: 29 })]), '2028-03-01').closedOn).toBe('2028-02-29')
    expect(bill(budget([], [card({ statementDay: 29, dueDay: 29 })]), '2028-03-01').dueOn).toBe('2028-03-29')
    // A 30-day month: day 31 closes on 30 Nov, and the next cycle starts on 1 Dec.
    const nov = bill(budget([charge('2026-11-30', '9'), charge('2026-12-01', '3')], [card({ statementDay: 31, dueDay: 31 })]), '2026-12-05')
    expect([nov.closedOn, f(nov.cycleCharges), nov.openFrom, f(nov.soFar), nov.dueOn]).toEqual(['2026-11-30', '9', '2026-12-01', '3', '2026-12-31'])
    expect(dueOnOrAfter(31, '2026-11-10')).toBe('2026-11-30')
    expect(dueOnOrAfter(29, '2027-02-10')).toBe('2027-02-28')
  })
  it('15c gap 1: entries on or before the day the amount owed was saved are inside it, so the bill does not count them again', () => {
    const cc = [card({ openingOwed: '5000', openingOwedOn: '2026-12-10' })]
    // A bank message imported later for 2 Dec (inside the 5,000) and a charge after the typed day. A payment on the typed day is
    // paid off the 5,000, so it counts (Phase 4 review); one before that day (8 Dec) is inside the 5,000.
    const ex = [charge('2026-12-02', '6000'), charge('2026-12-15', '3000'), pay('2026-12-10', '500'), pay('2026-12-08', '700')]
    const x = bill(budget(ex, cc))
    expect([f(x.bill), f(x.owed), f(x.cycleCharges), f(x.cyclePaid)]).toEqual(['7500', '7500', '3000', '500'])
    expect(f(cardOutstanding(budget(ex, cc), 'cc'))).toBe('7500')
    // No date (older data): today's behaviour, every entry counts.
    expect(f(bill(budget(ex, [card({ openingOwed: '5000' })])).owed)).toBe('12800')
  })
  it('16 refunds lower the bill; refunds above charges give credit, or noBill when charges since make owed positive', () => {
    const x = bill(budget([...base(), charge('2026-12-16', '1000', { refund: true })]))
    expect(f(x.cycleCharges)).toBe('8000')
    const y = bill(budget([charge('2026-12-02', '100'), charge('2026-12-03', '300', { refund: true })]))
    expect([f(y.bill), y.state, f(y.credit)]).toEqual(['-200', 'credit', '200'])
    const z = bill(budget([charge('2026-12-02', '100'), charge('2026-12-03', '300', { refund: true }), charge('2026-12-19', '500')]))
    expect([f(z.bill), z.state, f(z.owed)]).toEqual(['-200', 'noBill', '300'])
  })
  it('17 an opening amount is billed at once', () => {
    const x = bill(budget([], [card({ openingOwed: '25000' })]))
    expect([f(x.carried), f(x.bill), x.state]).toEqual(['25000', '25000', 'upcoming'])
  })
  it('18 a part-paid bill carries into the next one', () => {
    const ex = [...base(), pay('2026-12-20', '4000'), charge('2026-12-25', '1000')]
    const x = bill(budget(ex), '2027-01-19')
    expect([f(x.carried), f(x.cyclePaid), f(x.cycleCharges), f(x.bill)]).toEqual(['9000', '4000', '1000', '6000'])
  })
  it('19 identity owed = bill − paidSince + soFar, and owed = cardOutstanding, on 200 generated sets', () => {
    let seed = 42
    const rnd = () => {
      seed = (seed * 1103515245 + 12345) % 2147483648
      return seed / 2147483648
    }
    const dates = ['2026-10-30', '2026-11-18', '2026-11-19', '2026-12-01', '2026-12-18', '2026-12-19', '2026-12-20', '2027-01-04', '2027-03-01']
    for (let k = 0; k < 200; k++) {
      const ex: BudgetExpense[] = []
      const count = Math.floor(rnd() * 12)
      for (let j = 0; j < count; j++) {
        const date = dates[Math.floor(rnd() * dates.length)]!
        const amount = (Math.floor(rnd() * 1_000_000) / 100).toFixed(2)
        const r = rnd()
        if (r < 0.5) ex.push(charge(date, amount, { mode: rnd() < 0.5 ? 'credit' : 'upi' }))
        else if (r < 0.6) ex.push(charge(date, amount, { refund: true }))
        else if (r < 0.85) ex.push(pay(date, amount))
        else if (r < 0.9) ex.push(charge(date, amount, { deletedAt: 1 }))
        else ex.push(charge(date, amount, { mode: 'cash', instrumentId: null }))
      }
      const opening = rnd() < 0.3 ? (Math.floor(rnd() * 100000) / 100).toFixed(2) : null
      identity(budget(ex, [card({ openingOwed: opening !== null && Number(opening) > 0 ? opening : null, statementDay: 1 + Math.floor(rnd() * 28) })]))
    }
  })
  it('20 crore amounts stay exact', () => {
    const ex = [charge('2026-12-02', '19999999.99'), pay('2026-12-19', '9999999.99'), pay('2026-12-20', '10000000')]
    const x = bill(budget(ex))
    expect(f(x.bill)).toBe('19999999.99')
    expect(x.state).toBe('paid')
    expect(f(x.owed)).toBe('0')
  })
  it('21 UPI on a credit card is a charge; transfers, money in, cash, another card and deleted entries change nothing', () => {
    const noise = [
      charge('2026-12-02', '1', { settlement: 'transfer', instrumentId: null, mode: null }),
      charge('2026-12-02', '2', { income: true, mode: null }),
      charge('2026-12-02', '4', { mode: 'cash' }),
      charge('2026-12-02', '8', { instrumentId: 'other' }),
      charge('2026-12-02', '16', { deletedAt: 1 }),
    ]
    const x = bill(budget([charge('2026-12-02', '100', { mode: 'upi' }), ...noise]))
    expect(f(x.bill)).toBe('100')
  })
  it('22 null for a missing id, a deleted card and a debit card; cardBills lists live credit cards, soonest due first', () => {
    const ins = [card(), card({ id: 'gone', deletedAt: 1 }), acct('debit1', 'debit'), card({ id: 'late', dueDay: 25 }), card({ id: 'nodue', dueDay: null }), card({ id: 'soon', statementDay: 5, dueDay: 20 })]
    const b = budget([], ins)
    expect(cardBill(b, 'nope', T)).toBeNull()
    expect(cardBill(b, 'gone', T)).toBeNull()
    expect(cardBill(b, 'debit1', T)).toBeNull()
    // Nothing owed anywhere: each points at its next due. soon: closes 5 Jan, due 20 Jan. late: closes 18 Jan, due 25 Jan. cc: 5 Feb.
    expect(cardBills(b, T).map((x) => x.instrumentId)).toEqual(['soon', 'late', 'cc', 'nodue'])
  })
  it('23 pastDue: unpaid and due before today; not when paid, part paid with nothing left, or due today', () => {
    expect(bill(budget(base()), '2027-01-06').pastDue).toBe(true)
    expect(bill(budget(base()), '2027-01-05').pastDue).toBe(false)
    expect(bill(budget([...base(), pay('2026-12-20', '9000')]), '2027-01-06').pastDue).toBe(false)
    expect(bill(budget([...base(), pay('2026-12-20', '4000')]), '2027-01-06').pastDue).toBe(true)
  })
  it('24 a payment back-dated on or before the last statement day lowers that bill, not paidSince', () => {
    const x = bill(budget([...base(), pay('2026-12-18', '9000')]))
    expect([f(x.bill), f(x.cyclePaid), f(x.paidSince), x.state]).toEqual(['0', '9000', '0', 'noBill'])
  })
  it('25 reminder day and wanted, for each state', () => {
    const cases: [BudgetExpense[], PayInstrument, string, string | null, boolean][] = [
      [base(), card(), 'upcoming', '2027-01-05', true],
      [[...base(), pay(T, '1')], card(), 'partPaid', '2027-01-05', true],
      [[...base(), pay(T, '9000')], card(), 'paid', '2027-02-05', false],
      [[pay('2026-12-02', '10')], card(), 'credit', '2027-02-05', false],
      [[], card(), 'noBill', '2027-02-05', false],
      [base(), card({ statementDay: null }), 'noCycle', '2027-01-05', true],
      [[], card({ statementDay: null }), 'noCycle', '2027-02-05', false],
      [[], card({ statementDay: null, dueDay: null }), 'noCycle', null, false],
    ]
    for (const [ex, c, state, day, wanted] of cases) {
      const x = bill(budget(ex, [c]))
      expect([x.state, cardBillReminderDay(x), cardBillReminderWanted(x)]).toEqual([state, day, wanted])
    }
  })
  it('26 forward moves: an old overdue occurrence goes to dueOn; a snooze past the due goes on once paid; a second call is null', () => {
    const unpaid = bill(budget(base()))
    expect(movedCardBillReminder(unpaid, unpaid, '2026-12-05', T)).toBe('2027-01-05')
    const paid = bill(budget([...base(), pay(T, '9000')]))
    expect(movedCardBillReminder(unpaid, paid, '2027-01-08', T)).toBe('2027-02-05')
    expect(movedCardBillReminder(paid, paid, '2027-02-05', T)).toBeNull()
    // A snooze inside the current period is never undone.
    expect(movedCardBillReminder(unpaid, unpaid, '2027-01-07', T)).toBeNull()
    expect(movedCardBillReminder(paid, unpaid, '2027-01-07', T)).toBeNull()
  })
  it('26 no statement day: owed again after being moved on a month moves back; cleared moves to the due after the reminder\'s own', () => {
    const nc = [card({ statementDay: null })]
    const owing = (today = T) => bill(budget(base(), nc), today)
    const clear = (today = T) => bill(budget([...base(), pay(T, '9000')], nc), today)
    expect(movedCardBillReminder(clear(), owing(), '2027-02-05', T)).toBe('2027-01-05')
    expect(movedCardBillReminder(owing(), clear(), '2027-01-05', T)).toBe('2027-02-05')
    expect(movedCardBillReminder(owing(), clear(), '2027-01-08', T)).toBe('2027-02-05') // snoozed past the due
    expect(movedCardBillReminder(owing(), clear(), '2027-02-05', T)).toBeNull() // already a period ahead (Due's Mark paid)
    expect(movedCardBillReminder(clear(), clear(), '2027-01-05', T)).toBeNull() // nothing changed
    // After the due date: still owing never moves forward; cleared goes to the next due, not the one after.
    const late = '2027-01-06'
    expect(movedCardBillReminder(owing(late), owing(late), '2027-01-05', late)).toBeNull()
    expect(movedCardBillReminder(owing(late), clear(late), '2027-01-05', late)).toBe('2027-02-05')
    expect(movedCardBillReminder(owing(late), clear(late), '2026-11-05', late)).toBe('2027-02-05')
    expect(movedCardBillReminder(clear(late), owing(late), '2027-02-05', late)).toBeNull() // 5 Jan has passed: no move back
  })
  it('27 validateCardBillPayment says what is wrong, in words', () => {
    const ins = [card(), card({ id: 'gone', deletedAt: 1 }), acct('debit1', 'debit'), acct('bank1', 'bank'), acct('wallet1', 'wallet'), acct('bankgone', 'bank', { deletedAt: 1 }), card({ id: 'cc2', name: 'Other' })]
    const b = { instruments: ins }
    const today = new Date(2026, 11, 20)
    const ok = { instrumentId: 'cc', amount: '9000', date: '2026-12-20', paidFrom: null }
    expect(validateCardBillPayment(ok, b, today)).toEqual({})
    expect(validateCardBillPayment({ ...ok, amount: '0' }, b, today).amount).toBe('Enter an amount above zero')
    expect(validateCardBillPayment({ ...ok, amount: 'abc' }, b, today).amount).toBe('Enter an amount above zero')
    expect(validateCardBillPayment({ ...ok, amount: '1.005' }, b, today).amount).toBe('Use up to 2 decimal places')
    expect(validateCardBillPayment({ ...ok, amount: '100000001' }, b, today).amount).toBe("Amount can't be more than ₹10 crore")
    expect(validateCardBillPayment({ ...ok, date: '2026-12-21' }, b, today).date).toBe("A payment can't be dated in the future")
    expect(validateCardBillPayment({ ...ok, date: '2026-02-30' }, b, today).date).toBe('Pick a date')
    expect(validateCardBillPayment({ ...ok, date: '1999-12-31' }, b, today).date).toBe('Pick a date from the year 2000 onward')
    expect(validateCardBillPayment({ ...ok, instrumentId: 'gone' }, b, today).card).toBe('This card was removed')
    expect(validateCardBillPayment({ ...ok, instrumentId: 'nope' }, b, today).card).toBe('This card was removed')
    expect(validateCardBillPayment({ ...ok, instrumentId: 'debit1' }, b, today).card).toBe('Pick the credit card this bill is for')
    for (const from of [PAID_FROM_CASH, 'debit1', 'bank1', 'wallet1']) expect(validateCardBillPayment({ ...ok, paidFrom: from }, b, today)).toEqual({})
    expect(validateCardBillPayment({ ...ok, paidFrom: 'bankgone' }, b, today).paidFrom).toBe('That account was removed')
    expect(validateCardBillPayment({ ...ok, paidFrom: 'nope' }, b, today).paidFrom).toBe('That account was removed')
    expect(validateCardBillPayment({ ...ok, paidFrom: 'cc2' }, b, today).paidFrom).toBe('Pick a bank account, debit card, wallet or Cash')
  })
  it('28 cardMove: the rule cardOutstanding uses', () => {
    expect(f(cardMove(charge('2026-12-01', '10'), 'cc')!)).toBe('10')
    expect(f(cardMove(charge('2026-12-01', '10', { refund: true }), 'cc')!)).toBe('-10')
    expect(f(cardMove(pay('2026-12-01', '10'), 'cc')!)).toBe('-10')
    expect(cardMove(charge('2026-12-01', '10'), 'other')).toBeNull()
    expect(cardMove(charge('2026-12-01', '10', { mode: 'netbanking' }), 'cc')).toBeNull()
    expect(cardMove(charge('2026-12-01', '10', { deletedAt: 5 }), 'cc')).toBeNull()
  })
})

describe('card bill payments list, Paid from, and the matching bank message', () => {
  it('cardBillPayments lists every live payment of the card, newest first', () => {
    const a = pay('2026-10-01', '1')
    const b2 = pay('2026-12-01', '2', { paidFrom: 'bank1' })
    const ex = [a, b2, pay('2026-11-01', '3', { deletedAt: 1 }), pay('2026-11-01', '4', { instrumentId: 'x' }), charge('2026-11-01', '5')]
    expect(cardBillPayments({ expenses: ex }, 'cc').map((p) => [p.id, f(p.amount), p.paidFrom])).toEqual([[b2.id, '2', 'bank1'], [a.id, '1', null]])
  })
  it('sanitizePaidFrom keeps cash and a live bank, debit or wallet; drops anything else', () => {
    const m = new Map<string, PayInstrument>([['b', acct('b', 'bank')], ['d', acct('d', 'debit')], ['w', acct('w', 'wallet')], ['c', card({ id: 'c' })], ['g', acct('g', 'bank', { deletedAt: 1 })]])
    expect(['cash', 'b', 'd', 'w'].map((v) => sanitizePaidFrom(v, m))).toEqual(['cash', 'b', 'd', 'w'])
    expect(['c', 'g', 'nope', 5, null, {}, 'CASH'].map((v) => sanitizePaidFrom(v, m))).toEqual([undefined, undefined, undefined, undefined, undefined, undefined, undefined])
  })
  const msg = (o: Partial<InboxItem> = {}): InboxItem => ({ id: 'm1', date: '2026-12-21', amount: '9000', merchant: '', kind: 'cardBill', mode: null, instrumentId: null, last4: '4321', bank: 'HDFC', categoryId: null, why: '', person: false, status: 'pending', at: 0, ...o })
  const p = { instrumentId: 'cc', amount: '9000', date: '2026-12-20', paidFrom: 'bank1' }
  const ins = [card(), acct('bank1', 'bank')]
  it('findCardBillMessage finds the same payment by the card, the account, or its last four digits', () => {
    expect(findCardBillMessage({ instruments: ins, inbox: [msg()] }, p)?.id).toBe('m1')
    expect(findCardBillMessage({ instruments: ins, inbox: [msg({ last4: null, instrumentId: 'cc' })] }, p)?.id).toBe('m1')
    expect(findCardBillMessage({ instruments: ins, inbox: [msg({ last4: '9999', instrumentId: 'bank1', kind: 'spend', ownKind: 'cardBill' })] }, p)?.id).toBe('m1')
    expect(findCardBillMessage({ instruments: ins, inbox: [msg({ kind: 'spend', txn: 'cardBill' })] }, p)?.id).toBe('m1')
  })
  it('findCardBillMessage skips other amounts, far dates, done items, other kinds and other cards', () => {
    const none = (m: InboxItem) => expect(findCardBillMessage({ instruments: ins, inbox: [m] }, p)).toBeNull()
    none(msg({ amount: '9001' }))
    none(msg({ date: '2026-12-24' }))
    none(msg({ status: 'approved' }))
    none(msg({ kind: 'spend' }))
    none(msg({ last4: '1111' }))
  })
  it('findCardBillMessage never takes a message whose last four digits name another card, even from the same account', () => {
    const two = [...ins, card({ id: 'ccB', name: 'Other', last4: '9999' })]
    expect(findCardBillMessage({ instruments: two, inbox: [msg({ last4: '9999', instrumentId: 'bank1' })] }, p)).toBeNull()
    // The account's own last four digits still name the payment.
    const named = [card(), acct('bank1', 'bank', { last4: '5555' }), card({ id: 'ccB', name: 'Other', last4: '9999' })]
    expect(findCardBillMessage({ instruments: named, inbox: [msg({ last4: '5555', instrumentId: 'bank1' })] }, p)?.id).toBe('m1')
  })
  it('a message naming nothing matches only when there is one credit card', () => {
    const bare = msg({ last4: null, instrumentId: null })
    expect(findCardBillMessage({ instruments: ins, inbox: [bare] }, p)?.id).toBe('m1')
    expect(findCardBillMessage({ instruments: [...ins, card({ id: 'cc2', last4: '1111' })], inbox: [bare] }, p)).toBeNull()
  })
  it('the closest message wins', () => {
    const inbox = [msg({ id: 'far', date: '2026-12-23' }), msg({ id: 'near', date: '2026-12-20' })]
    expect(findCardBillMessage({ instruments: ins, inbox }, p)?.id).toBe('near')
  })
  it('lead choices are on the day, 1, 3, 5 and 7 days', () => {
    expect([...CARD_BILL_LEADS]).toEqual([0, 1, 3, 5, 7])
  })
})

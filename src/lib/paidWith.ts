import { D, type Dec } from '../engine'
import { summarise, type BudgetData, type PayInstrument } from './budget'
import { daysBetween, type CardBill } from './cardBill'
import { dueWords } from './cardPage'

/**
 * The "Paid with" page (boards F6-1, F6-1b, F6-4, F6-2): what paid for the month, grouped by the kind of thing that paid, and one row
 * per credit card bill. Everything is worked out from summarise (spending) and cardBill (bills): no second copy of either maths.
 * Debit cards sit with the bank accounts and UPI is not its own group (Q49, Q50): UPI shows under the account that paid it.
 */

export type PaidGroupId = 'credit' | 'bank' | 'wallet' | 'cash'

export interface PaidRow {
  id: string
  /** The card or account; null for UPI with no account picked and for cash. */
  instrument: PayInstrument | null
  label: string
  spent: Dec
  count: number
  /** Share of the month's spending, 0 to 100 (whole number). */
  pct: number
}

export interface PaidGroup {
  id: PaidGroupId
  title: string
  rows: PaidRow[]
  total: Dec
}

export interface PaidWith {
  /** Everything paid in the month (the Summary's own figure). */
  total: Dec
  groups: PaidGroup[]
  /** Entries in the month with no card or account: cash, default UPI, no way set. */
  noInstrumentCount: number
  noInstrumentSpent: Dec
}

const sumOf = (rows: PaidRow[]): Dec => rows.reduce((t, r) => t.plus(r.spent), new D(0))

export function paidWith(budget: BudgetData, month: string, labelOf: (i: PayInstrument) => string, upiLabel: string): PaidWith {
  const s = summarise(budget, month)
  const total = s.spent
  const used = new Map(s.byInstrument.map((r) => [r.instrument.id, r]))
  const pct = (v: Dec) => (total.gt(0) ? Math.max(0, Math.min(100, Math.round(v.div(total).times(100).toNumber()))) : 0)
  const row = (i: PayInstrument): PaidRow => {
    const u = used.get(i.id)
    const spent = u?.spent ?? new D(0)
    return { id: i.id, instrument: i, label: labelOf(i), spent, count: u?.count ?? 0, pct: pct(spent) }
  }
  const live = budget.instruments.filter((i) => i.deletedAt === null)
  const bySpent = (a: PaidRow, b: PaidRow) => b.spent.comparedTo(a.spent)
  const groups: PaidGroup[] = []
  const credit = live.filter((i) => i.kind === 'credit').map(row).sort(bySpent)
  if (credit.length > 0) groups.push({ id: 'credit', title: 'Credit cards', rows: credit, total: sumOf(credit) })
  const bank = live.filter((i) => i.kind === 'bank' || i.kind === 'debit').map(row)
  if (s.upiDefault.count > 0) bank.push({ id: 'upi-default', instrument: null, label: upiLabel, spent: s.upiDefault.spent, count: s.upiDefault.count, pct: pct(s.upiDefault.spent) })
  bank.sort(bySpent)
  if (bank.length > 0) groups.push({ id: 'bank', title: 'Bank account and UPI', rows: bank, total: sumOf(bank) })
  // A wallet is a group only once it has been used this month.
  const wallet = live.filter((i) => i.kind === 'wallet').map(row).filter((r) => r.count > 0).sort(bySpent)
  if (wallet.length > 0) groups.push({ id: 'wallet', title: 'Wallets', rows: wallet, total: sumOf(wallet) })
  // Default UPI is already in the bank group; what is left of "no card or account" is cash (and entries with no way set).
  const cashCount = s.noInstrument.count - s.upiDefault.count
  const cashSpent = s.noInstrument.spent.minus(s.upiDefault.spent)
  if (cashCount > 0) groups.push({ id: 'cash', title: 'Cash', rows: [{ id: 'cash', instrument: null, label: 'Cash', spent: cashSpent, count: cashCount, pct: pct(cashSpent) }], total: cashSpent })
  return { total, groups, noInstrumentCount: cashCount, noInstrumentSpent: cashSpent }
}

/** One row of the "Card bills" section (F6-1, F6-1b): what it says under the name, and the figure at the right (null: none). */
export interface BillRow {
  hint: string
  amount: Dec | null
}

/**
 * The words for one card's bill: Upcoming ("Due 5 Jan · in 23 days · reminder 2 Jan"), Part paid ("Part paid · ₹5,000 of ₹9,000 · due 5 Jan"),
 * Paid ("Paid 3 Jan · next due 20 Feb"). `reminderDay` is the day of the card's pending reminder, or null when there is none.
 * `day` writes a YYYY-MM-DD as "5 Jan".
 */
export function billRow(b: CardBill, today: string, reminderDay: string | null, day: (key: string) => string, money: (v: Dec) => string): BillRow {
  const late = b.pastDue && b.dueOn !== null
  const dueText = b.dueOn === null ? '' : `due ${day(b.dueOn)}${late ? ` · ${dueWords(Math.abs(daysBetween(today, b.dueOn)), true)}` : ''}`
  const rem = reminderDay ? ` · reminder ${day(reminderDay)}` : ''
  switch (b.state) {
    case 'upcoming': {
      if (b.dueOn === null) return { hint: 'No due day set', amount: b.stillOwed }
      const n = Math.abs(daysBetween(today, b.dueOn))
      return { hint: `Due ${day(b.dueOn)} · ${dueWords(n, late)}${late ? '' : rem}`, amount: b.stillOwed }
    }
    case 'partPaid':
      return { hint: `Part paid · ${money(b.paidSince)} of ${money(b.bill)}${dueText ? ` · ${dueText}` : ''}`, amount: b.stillOwed }
    case 'paid': {
      const last = b.payments[0]?.date
      const next = b.nextDueOn ? `next due ${day(b.nextDueOn)}` : ''
      return { hint: [last ? `Paid ${day(last)}` : 'Paid', next].filter(Boolean).join(' · '), amount: b.nextBillSoFar }
    }
    case 'credit':
      return { hint: `Paid ahead · ${money(b.credit)} credit`, amount: null }
    case 'noBill':
      return { hint: b.nextDueOn ? `Nothing to pay · next due ${day(b.nextDueOn)}` : 'Nothing to pay', amount: null }
    case 'noCycle':
      if (b.owed.gt(0)) return { hint: b.nextDueOn ? `Due ${day(b.nextDueOn)} · ${dueWords(daysBetween(today, b.nextDueOn), false)} · add the statement day for each bill` : 'Add the statement day to see each bill', amount: b.owed }
      return { hint: 'Add the statement day to see each bill', amount: null }
  }
}

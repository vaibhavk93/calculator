import type { Candidate } from './smsParse'
import { isGenericPayee } from './importGroups'

/**
 * How "Add from messages" sorts what it found (R1 board F7-5). A view only: nothing here is saved.
 *  - recognised: a named payee with a category from your own history or rule. Safe to add in one go.
 *  - look: needs a person to decide (UPI to a person, no payee name, no category or only a guess).
 *  - notExpense: money that is not spending (card bills, your own transfers, ATM cash, refunds, deposits).
 */
export type MsgClass = 'recognised' | 'look' | 'notExpense'
export type MsgFilter = 'all' | MsgClass

export const MSG_FILTERS: readonly { id: MsgFilter; label: string }[] = [
  { id: 'all', label: 'All' },
  { id: 'look', label: 'Needs a look' },
  { id: 'recognised', label: 'Recognised' },
  { id: 'notExpense', label: 'Not an expense' },
]

/** Days to read: the scan range stays 7, 30 or 90. */
export const RANGE_DAYS = [7, 30, 90] as const
export const rangeLabel = (days: number): string => `Last ${days} days`

const NOT_SPENDING = new Set(['atm', 'refund', 'selfTransfer', 'deposit', 'income', 'cardBill'])

export function classify(c: Pick<Candidate, 'kind' | 'nature' | 'txn' | 'merchant' | 'bank' | 'unnamed'>, pick: { categoryId: string | null; guess: boolean }, person: boolean): MsgClass {
  if (c.nature === 'ownMoney' || c.kind === 'cardBill' || (c.txn !== undefined && NOT_SPENDING.has(c.txn))) return 'notExpense'
  if (person || c.unnamed || isGenericPayee(c.merchant, c.bank) || pick.categoryId === null || pick.guess) return 'look'
  return 'recognised'
}

export interface MsgCounts { all: number; look: number; recognised: number; notExpense: number }

export function countsOf(classes: readonly MsgClass[]): MsgCounts {
  const n = (k: MsgClass) => classes.filter((c) => c === k).length
  const look = n('look')
  const recognised = n('recognised')
  return { all: look + recognised, look, recognised, notExpense: n('notExpense') }
}

/** Which classes a filter shows. "All" is what you can act on: it leaves out what is not an expense. */
export const showsClass = (f: MsgFilter, c: MsgClass): boolean => (f === 'all' ? c !== 'notExpense' : f === c)

/** "just now", "2 min ago", "1 hr ago", else the day count. */
export function agoText(from: number, now: number): string {
  const min = Math.floor(Math.max(0, now - from) / 60_000)
  if (min < 1) return 'just now'
  if (min < 60) return `${min} min ago`
  const hr = Math.floor(min / 60)
  if (hr < 24) return `${hr} hr ago`
  const d = Math.floor(hr / 24)
  return `${d} ${d === 1 ? 'day' : 'days'} ago`
}

/** One row of the Not an expense list (R1 board F7-5e): what it is in words, and the one thing the button does. */
/** `leave`: only left out ("Not a spend"); money that came in from your own account is never saved as spending. */
export type NotExpenseAct = 'markPaid' | 'addRefund' | 'addIncome' | 'add' | 'leave'
export interface NotExpenseView { title: string; act: NotExpenseAct; actLabel: string; icon: 'card' | 'swap' | 'receipt' | 'down' }

const bankWord = (bank: string | null | undefined): string => (bank ?? '').replace(/\s+bank$/i, '').trim()

export function notExpenseView(c: Pick<Candidate, 'kind' | 'nature' | 'txn' | 'merchant' | 'bank' | 'direction' | 'ownKind'>): NotExpenseView {
  const named = (c.merchant ?? '').trim()
  if (c.kind === 'cardBill' || c.txn === 'cardBill') return { title: `${bankWord(c.bank) || 'Credit'} card bill`, act: 'markPaid', actLabel: 'Mark paid', icon: 'card' }
  if (c.txn === 'refund') return { title: named ? `Refund · ${named}` : 'Refund', act: 'addRefund', actLabel: 'Add refund', icon: 'swap' }
  if (c.direction === 'in' && c.txn !== 'selfTransfer' && c.ownKind !== 'selfTransfer') return { title: named || (c.txn === 'deposit' ? 'Deposit' : 'Money in'), act: 'addIncome', actLabel: 'Add income', icon: 'down' }
  if (c.direction === 'in') return { title: 'Self transfer', act: 'leave', actLabel: 'Not a spend', icon: 'swap' }
  if (c.txn === 'atm') return { title: 'ATM withdrawal', act: 'add', actLabel: 'Add', icon: 'receipt' }
  if (c.txn === 'selfTransfer' || c.ownKind === 'selfTransfer') return { title: 'Self transfer', act: 'add', actLabel: 'Add', icon: 'swap' }
  return { title: named || (c.txn === 'deposit' ? 'Deposit' : 'Your own money'), act: 'add', actLabel: 'Add', icon: 'swap' }
}

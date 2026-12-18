import { D, type Dec } from '../engine'
import type { Candidate } from './smsParse'
import type { MsgClass } from './messageList'

/**
 * Review payments (Step 5.3, R1 boards F7-3, F7-3b, F7-3c, F7-3d, F7-5c): the payments from "Add from messages" that need a person,
 * looked at one by one. A view only: nothing here is saved.
 *  - payment: money that went out and needs a name or a category.
 *  - moneyIn: a refund, income, your own transfer. Offered, never added by itself.
 *  - cardBill: a payment to a credit card. It opens Mark paid on that card.
 */
export type ReviewKind = 'payment' | 'moneyIn' | 'cardBill'

export const reviewKindOf = (c: Pick<Candidate, 'kind' | 'direction'>): ReviewKind => (c.kind === 'cardBill' ? 'cardBill' : c.direction === 'in' ? 'moneyIn' : 'payment')

/** The queue, in the order of the boards: payments that need a look, then money in, then card bills. Everything else needs no answer. */
export function reviewQueue(items: readonly { c: Candidate; cls: MsgClass }[]): Candidate[] {
  const by = (k: ReviewKind) => items.filter((i) => reviewKindOf(i.c) === k && (k === 'payment' ? i.cls === 'look' : true)).map((i) => i.c)
  return [...by('payment'), ...by('moneyIn'), ...by('cardBill')]
}

/** What money that came in most likely is, from what the message said. The person can change it; nothing is added until they tap. */
export type MoneyKind = 'refund' | 'income' | 'own' | 'other'
export const MONEY_KINDS: readonly { id: MoneyKind; label: string; action: string }[] = [
  { id: 'refund', label: 'Refund', action: 'Add refund' },
  { id: 'income', label: 'Income', action: 'Add income' },
  { id: 'own', label: 'Own account transfer', action: 'Own transfer' },
  { id: 'other', label: 'Other', action: 'Leave it out' },
]
export function moneyKindOf(c: Pick<Candidate, 'txn' | 'nature'>): MoneyKind {
  if (c.txn === 'refund') return 'refund'
  if (c.txn === 'income') return 'income'
  if (c.nature === 'ownMoney' || c.txn === 'selfTransfer' || c.txn === 'deposit') return 'own'
  return 'other'
}

export type WhoKind = 'shop' | 'person' | 'bill' | 'own'
export const WHO_KINDS: readonly { id: WhoKind; label: string }[] = [
  { id: 'shop', label: 'Shop' },
  { id: 'person', label: 'Person' },
  { id: 'bill', label: 'Bill or service' },
  { id: 'own', label: 'My own account' },
]

export type OutcomeKind = 'added' | 'notExpense' | 'billPaid' | 'skipped'
/** `entryId`: the payment a card bill was marked paid with, so an Undo of that payment takes the outcome back too. */
export interface Outcome { id: string; kind: OutcomeKind; amount?: string; entryId?: string }

/** The Done page: how many of each, and what the added ones came to. */
export function summarise(outcomes: readonly Outcome[]): { total: number; added: number; addedTotal: Dec; notExpense: number; billPaid: number; skipped: number } {
  const n = (k: OutcomeKind) => outcomes.filter((o) => o.kind === k).length
  const addedTotal = outcomes.filter((o) => o.kind === 'added').reduce((t, o) => t.plus(new D(o.amount ?? '0')), new D(0))
  return { total: outcomes.length, added: n('added'), addedTotal, notExpense: n('notExpense'), billPaid: n('billPaid'), skipped: n('skipped') }
}

/** The credit cards a card bill message could be about: the card it was matched to, else the ones whose last digits match, else none (the person picks). */
export function billCards<I extends { id: string; kind: string; last4?: string; deletedAt: number | null }>(c: Pick<Candidate, 'instrumentId' | 'last4'>, instruments: readonly I[]): I[] {
  const credit = instruments.filter((i) => i.deletedAt === null && i.kind === 'credit')
  const byId = credit.filter((i) => i.id === c.instrumentId)
  if (byId.length > 0) return byId
  const tail = c.last4 ?? ''
  const byDigits = tail ? credit.filter((i) => !!i.last4 && (i.last4 === tail || i.last4.endsWith(tail) || tail.endsWith(i.last4))) : []
  return byDigits
}

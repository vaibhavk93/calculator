import { D, type Dec } from '../engine'
import {
  NO_FUTURE_PAYMENT,
  PAID_FROM_CASH,
  cardMove,
  cardOutstanding,
  dayKey,
  daysInMonth,
  owedCountsAfter,
  sanitizeOpeningOwed,
  shiftMonth,
  validateAmount,
  validateDate,
  type BudgetData,
  type BudgetExpense,
  type PayInstrument,
} from './budget'
import type { InboxItem } from './inbox'

/**
 * Card bill maths (R1-2) and the rules a card bill payment follows (R1-3). Pure: everything is derived from the entries and
 * the card's statement and due days, never stored. Design: docs/budget/r1-phase2-card-bills-design.md.
 * Dates are "YYYY-MM-DD" strings compared as text, so time zones play no part. `today` is always passed in.
 */

export type CardBillState = 'noCycle' | 'noBill' | 'upcoming' | 'partPaid' | 'paid' | 'credit'

export interface CardBillPayment {
  id: string
  date: string
  amount: Dec
  /** PAID_FROM_CASH, an account id, or null when not said. */
  paidFrom: string | null
}

export interface CardBill {
  instrumentId: string
  state: CardBillState
  /** cardOutstanding: all time. The card page's "Owed". */
  owed: Dec
  /** The last closed statement day (strictly before today). Null (and every Dec below 0) when state is 'noCycle'. */
  closedOn: string | null
  /** First day of that cycle: the day after the statement before it. */
  cycleFrom: string | null
  /** The card's due day (1 to 31); null when not set. */
  dueDay: number | null
  /** Its due date; null when the card has no due day. */
  dueOn: string | null
  /** dueOn is before today and something is still owed on that bill. */
  pastDue: boolean
  /** Owed before cycleFrom, opening amount included (negative = credit carried in). */
  carried: Dec
  /** Net charges dated cycleFrom..closedOn (refunds lower it). */
  cycleCharges: Dec
  /** Bill payments dated cycleFrom..closedOn. */
  cyclePaid: Dec
  /** carried + cycleCharges − cyclePaid: what was owed at the end of closedOn. */
  bill: Dec
  /** Bill payments dated after closedOn. */
  paidSince: Dec
  /** max(0, bill − paidSince). */
  stillOwed: Dec
  /** max(0, paidSince − max(bill, 0)): paid beyond the bill, taken off the next bill. */
  extra: Dec
  /** max(0, −owed): money the card holds right now. */
  credit: Dec
  /** Payments dated after closedOn, newest first. */
  payments: CardBillPayment[]
  /** The open cycle: the day after closedOn. */
  openFrom: string | null
  nextCloseOn: string | null
  /** Due date of the statement closing on nextCloseOn; for 'noCycle' the next due day on or after today. */
  nextDueOn: string | null
  /** Net charges dated after closedOn (future-dated entries included). */
  soFar: Dec
  /** max(0, owed): what the next statement shows if nothing else happens. */
  nextBillSoFar: Dec
}

const ZERO = () => new D(0)
const pad2 = (n: number) => String(n).padStart(2, '0')
const maxD = (a: Dec, b: Dec): Dec => (a.gte(b) ? a : b)
/** Day `day` of `month`, clamped to the month's length (31 in February is the 28th or 29th). */
const onDay = (month: string, day: number): string => `${month}-${pad2(Math.min(day, daysInMonth(month)))}`
const dayNum = (key: string): number => Math.round(Date.UTC(Number(key.slice(0, 4)), Number(key.slice(5, 7)) - 1, Number(key.slice(8, 10))) / 86_400_000)
const fromDayNum = (n: number): string => new Date(n * 86_400_000).toISOString().slice(0, 10)
const nextDay = (key: string): string => fromDayNum(dayNum(key) + 1)
/** Whole days from `from` to `to` (both YYYY-MM-DD); negative when `to` is earlier. String maths, so time zones play no part. */
export const daysBetween = (from: string, to: string): number => dayNum(to) - dayNum(from)
const goodDay = (v: number | null | undefined): v is number => typeof v === 'number' && Number.isInteger(v) && v >= 1 && v <= 31

/** The last statement day strictly before `today`, clamped to the month's length. On the statement day itself the cycle is still open. */
export function lastCloseOn(statementDay: number, today: string): string {
  const month = today.slice(0, 7)
  const thisMonth = onDay(month, statementDay)
  return today > thisMonth ? thisMonth : onDay(shiftMonth(month, -1), statementDay)
}

/** The first date after `day` that falls on `dueDay` (clamped to a short month): the due date of a statement closed on `day`. */
export function dueAfter(day: string, dueDay: number): string {
  const month = day.slice(0, 7)
  const same = onDay(month, dueDay)
  return same > day ? same : onDay(shiftMonth(month, 1), dueDay)
}

/** The first date on or after `today` that falls on `dueDay` (clamped). */
export function dueOnOrAfter(dueDay: number, today: string): string {
  const month = today.slice(0, 7)
  const same = onDay(month, dueDay)
  return same >= today ? same : onDay(shiftMonth(month, 1), dueDay)
}

const paymentOf = (e: BudgetExpense, amount: Dec): CardBillPayment => ({ id: e.id, date: e.date, amount, paidFrom: e.paidFrom ?? null })
const newestFirst = (a: CardBillPayment, b: CardBillPayment) => (a.date === b.date ? 0 : a.date < b.date ? 1 : -1)

/** The bill of one live credit card on `today` (YYYY-MM-DD). Null for a missing, deleted or non-credit instrument. */
export function cardBill(budget: Pick<BudgetData, 'expenses' | 'instruments'>, instrumentId: string, today: string): CardBill | null {
  const card = budget.instruments.find((i) => i.id === instrumentId)
  if (!card || card.deletedAt !== null || card.kind !== 'credit') return null
  const owed = cardOutstanding(budget, instrumentId)
  const due = goodDay(card.dueDay) ? card.dueDay : null
  const credit = maxD(owed.neg(), ZERO())
  const nextBillSoFar = maxD(owed, ZERO())
  if (!goodDay(card.statementDay)) {
    return {
      instrumentId, state: 'noCycle', owed, closedOn: null, cycleFrom: null, dueDay: due, dueOn: null, pastDue: false,
      carried: ZERO(), cycleCharges: ZERO(), cyclePaid: ZERO(), bill: ZERO(), paidSince: ZERO(), stillOwed: ZERO(), extra: ZERO(),
      credit, payments: [], openFrom: null, nextCloseOn: null, nextDueOn: due === null ? null : dueOnOrAfter(due, today), soFar: ZERO(), nextBillSoFar,
    }
  }
  const S = card.statementDay
  const closedOn = lastCloseOn(S, today)
  // The day after the previous close, clamped the same way (statement day 30: 30 Jan's cycle starts on 31 Dec; day 31: 28 Feb's starts on 1 Feb).
  const cycleFrom = nextDay(lastCloseOn(S, closedOn))
  const opening = sanitizeOpeningOwed(card.kind, card.openingOwed)
  // Gap 1: entries dated on or before the day the opening amount was saved are inside it already.
  const after = owedCountsAfter(card)
  let carried = opening === undefined ? ZERO() : new D(opening)
  let cycleCharges = ZERO()
  let cyclePaid = ZERO()
  let paidSince = ZERO()
  let soFar = ZERO()
  const payments: CardBillPayment[] = []
  for (const e of budget.expenses) {
    const move = cardMove(e, instrumentId, after)
    if (!move) continue
    const isPayment = e.settlement === 'cardBill'
    if (e.date < cycleFrom) carried = carried.plus(move)
    else if (e.date <= closedOn) {
      if (isPayment) cyclePaid = cyclePaid.minus(move)
      else cycleCharges = cycleCharges.plus(move)
    } else if (isPayment) {
      paidSince = paidSince.minus(move)
      payments.push(paymentOf(e, move.neg()))
    } else soFar = soFar.plus(move)
  }
  const bill = carried.plus(cycleCharges).minus(cyclePaid)
  const stillOwed = maxD(bill.minus(paidSince), ZERO())
  const extra = maxD(paidSince.minus(maxD(bill, ZERO())), ZERO())
  const state: CardBillState = bill.gt(0)
    ? paidSince.isZero() ? 'upcoming' : paidSince.lt(bill) ? 'partPaid' : 'paid'
    : owed.lt(0) ? 'credit' : 'noBill'
  const dueOn = due === null ? null : dueAfter(closedOn, due)
  const nextCloseOn = onDay(shiftMonth(closedOn.slice(0, 7), 1), S)
  return {
    instrumentId, state, owed, closedOn, cycleFrom, dueDay: due, dueOn,
    pastDue: dueOn !== null && dueOn < today && stillOwed.gt(0),
    carried, cycleCharges, cyclePaid, bill, paidSince, stillOwed, extra, credit,
    payments: payments.sort(newestFirst),
    openFrom: nextDay(closedOn), nextCloseOn, nextDueOn: due === null ? null : dueAfter(nextCloseOn, due), soFar, nextBillSoFar,
  }
}

/** Every live credit card's bill, soonest due first (no due date last). For Paid with (R4-1) and notifications (R1-9). */
export function cardBills(budget: Pick<BudgetData, 'expenses' | 'instruments'>, today: string): CardBill[] {
  const out: CardBill[] = []
  for (const i of budget.instruments) {
    const b = i.kind === 'credit' && i.deletedAt === null ? cardBill(budget, i.id, today) : null
    if (b) out.push(b)
  }
  const key = cardBillReminderDay
  return out.sort((a, b) => {
    const x = key(a)
    const y = key(b)
    if (x === y) return 0
    if (x === null) return 1
    if (y === null) return -1
    return x < y ? -1 : 1
  })
}

/** Every live card bill payment for this card, newest first: the "Paid bills" list (computed, never stored). */
export function cardBillPayments(budget: Pick<BudgetData, 'expenses'>, instrumentId: string): CardBillPayment[] {
  const out: CardBillPayment[] = []
  for (const e of budget.expenses) {
    if (e.settlement !== 'cardBill') continue
    const move = cardMove(e, instrumentId)
    if (move) out.push(paymentOf(e, move.neg()))
  }
  return out.sort(newestFirst)
}

/** For a card with no statement day: the due date a month after `nextDueOn`. */
const monthAfterDue = (nextDueOn: string, dueDay: number): string => dueAfter(nextDueOn, dueDay)

/**
 * The due date the card's bill reminder should point at: the closed bill's while something is owed on it (even when past),
 * else the next one. For a card with no statement day: the next due day on or after today while something is owed, else the
 * one a month after it. Null without a due day. (Where a reminder that already exists moves is movedCardBillReminder.)
 */
export function cardBillReminderDay(b: CardBill): string | null {
  if (b.state === 'noCycle') return b.nextDueOn === null || b.dueDay === null ? null : b.owed.gt(0) ? b.nextDueOn : monthAfterDue(b.nextDueOn, b.dueDay)
  if (b.dueOn === null) return null
  return b.state === 'upcoming' || b.state === 'partPaid' ? b.dueOn : b.nextDueOn
}

/** Whether a reminder for this bill is worth ringing: upcoming or part paid; for 'noCycle', owed above 0. */
export function cardBillReminderWanted(b: CardBill): boolean {
  return b.state === 'noCycle' ? b.owed.gt(0) : b.state === 'upcoming' || b.state === 'partPaid'
}

/** Nothing left to pay on the bill the reminder is about (paid, nothing billed, a credit; for 'noCycle', nothing owed). */
const covered = (b: CardBill): boolean => !cardBillReminderWanted(b)

/**
 * Where the bill reminder (now on `remDay`) should move after one change to the card's entries, or null to leave it (section 4.5).
 * `before` is the bill just before that change (null when unknown); `b` the bill after it.
 *
 * - Forward, with a statement day: to the target (cardBillReminderDay) when it is later. A part payment keeps the target on the
 *   closed bill's due date, so the reminder carries on for the rest, overdue or not.
 * - Forward, without a statement day: only when this change cleared what was owed. To the due date after the one the reminder is on,
 *   and never before the next due on or after today; a reminder already a period ahead (Due's Mark paid) stays. While anything is
 *   owed it never moves forward: the bill it rings for is not paid.
 * - Back: only when this change made a covered bill owing again (a payment removed or lowered, a charge added), the reminder had been
 *   moved on a period, and the bill's due date is today or later. So it never undoes a snooze inside the current period, and if Due's
 *   Mark paid moved the reminder on first, a payment afterwards changes nothing.
 *
 * Idempotent: a second call with nothing changed returns null.
 */
export function movedCardBillReminder(before: CardBill | null, b: CardBill, remDay: string, today: string): string | null {
  const madeOwing = before !== null && covered(before) && !covered(b)
  if (b.state === 'noCycle') {
    if (b.nextDueOn === null || b.dueDay === null) return null
    const after = monthAfterDue(b.nextDueOn, b.dueDay)
    if (covered(b)) {
      if (before === null || covered(before)) return null
      if (remDay < b.nextDueOn) return b.nextDueOn
      return remDay < after ? after : null
    }
    return madeOwing && remDay >= after && b.nextDueOn >= today ? b.nextDueOn : null
  }
  const target = cardBillReminderDay(b)
  if (target === null) return null
  if (remDay < target) return target
  if (madeOwing && b.dueOn !== null && b.nextDueOn !== null && remDay >= b.nextDueOn && b.dueOn >= today) return b.dueOn
  return null
}

/** Two payments this close together with the same amount are probably one payment recorded twice. */
export const TWIN_DAYS = 3

const amountOf = (text: string): Dec | null => {
  try {
    const v = new D(text)
    return v.isFinite() ? v : null
  } catch {
    return null
  }
}

/** A live card bill payment for this card with the same amount within TWIN_DAYS of `date`, closest date first. Null if none. */
export function findCardBillTwin(budget: Pick<BudgetData, 'expenses'>, p: { instrumentId: string; amount: string; date: string }, excludeId?: string): BudgetExpense | null {
  const amount = amountOf(p.amount)
  if (!amount) return null
  const day = dayNum(p.date)
  let best: { e: BudgetExpense; gap: number } | null = null
  for (const e of budget.expenses) {
    if (e.id === excludeId || e.deletedAt !== null || e.settlement !== 'cardBill' || e.instrumentId !== p.instrumentId) continue
    const a = amountOf(e.amount)
    if (!a || !a.eq(amount)) continue
    const gap = Math.abs(dayNum(e.date) - day)
    if (gap <= TWIN_DAYS && (!best || gap < best.gap)) best = { e, gap }
  }
  return best?.e ?? null
}

/** Two last-four-digit strings that name the same account: equal, or one the tail of the other (the way smsParse matches them). Empty never matches. */
const sameTail = (a: string | undefined, b: string): boolean => !!a && !!b && (a === b || a.endsWith(b) || b.endsWith(a))

const isCardBillMessage = (i: InboxItem): boolean => i.kind === 'cardBill' || i.ownKind === 'cardBill' || i.txn === 'cardBill'

/**
 * A pending bank message that is this same payment, closest date first. Null if none. Same amount, within TWIN_DAYS, a card bill
 * message (the bank's debit or the card's "payment received"), naming this card or the Paid from account (by id, or the card's last
 * four digits), or naming nothing when the person has exactly one live credit card.
 */
export function findCardBillMessage(budget: Pick<BudgetData, 'inbox' | 'instruments'>, p: { instrumentId: string; amount: string; date: string; paidFrom: string | null }): InboxItem | null {
  const amount = amountOf(p.amount)
  if (!amount) return null
  const card = budget.instruments.find((i) => i.id === p.instrumentId)
  const from = p.paidFrom !== null && p.paidFrom !== PAID_FROM_CASH ? budget.instruments.find((i) => i.id === p.paidFrom) : undefined
  const onlyCard = budget.instruments.filter((i) => i.kind === 'credit' && i.deletedAt === null).length === 1
  const day = dayNum(p.date)
  let best: { i: InboxItem; gap: number } | null = null
  for (const i of budget.inbox ?? []) {
    if (i.status !== 'pending' || !isCardBillMessage(i)) continue
    const a = amountOf(i.amount)
    if (!a || !a.eq(amount)) continue
    const gap = Math.abs(dayNum(i.date) - day)
    if (gap > TWIN_DAYS) continue
    const byId = i.instrumentId === p.instrumentId || (!!from && i.instrumentId === from.id)
    // Last four digits are the strongest sign: when the message has them they must be this card's or the Paid from account's.
    // Digits that name another of the person's instruments (another card paid from the same account) never match; digits that
    // name nothing known fall back to the instrument the message was matched to.
    const tail = i.last4 || ''
    const names = !tail
      ? byId
      : sameTail(card?.last4, tail) || sameTail(from?.last4, tail) || (byId && !budget.instruments.some((x) => x.deletedAt === null && sameTail(x.last4, tail)))
    const namesNothing = i.instrumentId === null && !i.last4
    if (!names && !(namesNothing && onlyCard)) continue
    if (!best || gap < best.gap) best = { i, gap }
  }
  return best?.i ?? null
}

export interface CardBillPaymentErrors {
  card?: string
  amount?: string
  date?: string
  paidFrom?: string
}

const PAYS_BILLS = new Set(['bank', 'debit', 'wallet'])

/**
 * The first day a bill payment on this card can be dated: the day its "Owed on this card now" amount was typed (a payment that day
 * is paid off it; an earlier one is already inside it). Null when every day counts.
 */
export function firstPaymentDay(card: Pick<PayInstrument, 'kind' | 'openingOwed' | 'openingOwedOn'> | undefined): string | null {
  return owedCountsAfter(card)
}

/** Every problem with a card bill payment before it is saved. Empty = can be saved. Used by payCardBill and the Mark paid sheet (R4-4). */
export function validateCardBillPayment(
  d: { instrumentId: string; amount: string; date: string; paidFrom: string | null },
  budget: Pick<BudgetData, 'instruments'>,
  today: Date,
  money: (v: Dec) => string = (v) => `₹${v.toFixed()}`,
): CardBillPaymentErrors {
  const out: CardBillPaymentErrors = {}
  const card = budget.instruments.find((i) => i.id === d.instrumentId)
  if (!card || card.deletedAt !== null) out.card = 'This card was removed'
  else if (card.kind !== 'credit') out.card = 'Pick the credit card this bill is for'
  const amount = validateAmount(d.amount)
  if (amount) out.amount = amount
  const first = card && card.deletedAt === null ? firstPaymentDay(card) : null
  const date =
    validateDate(d.date, today) ??
    (d.date > dayKey(today) ? NO_FUTURE_PAYMENT : first !== null && d.date < first ? `This day is already inside the ${money(new D(sanitizeOpeningOwed(card!.kind, card!.openingOwed)!))} you typed on ${billDayWords(first)}` : null)
  if (date) out.date = date
  if (d.paidFrom !== null && d.paidFrom !== PAID_FROM_CASH) {
    const from = budget.instruments.find((i) => i.id === d.paidFrom)
    if (!from || from.deletedAt !== null) out.paidFrom = 'That account was removed'
    else if (!PAYS_BILLS.has(from.kind)) out.paidFrom = 'Pick a bank account, debit card, wallet or Cash'
  }
  return out
}

/** A stored `paidFrom` when valid (PAID_FROM_CASH, or a live bank, debit or wallet id), else undefined. */
export function sanitizePaidFrom(v: unknown, instById: ReadonlyMap<string, PayInstrument>): string | undefined {
  if (v === PAID_FROM_CASH) return v
  if (typeof v !== 'string') return undefined
  const i = instById.get(v)
  return i && i.deletedAt === null && PAYS_BILLS.has(i.kind) ? i.id : undefined
}

/** B1, D2: a card bill reminder rings 3 days before the due date unless the person picks another lead. */
export const CARD_BILL_LEAD_DAYS = 3
/** Gap 9: recurring bills (rent, EMIs, subscriptions) stay 1 day before. */
export const BILL_LEAD_DAYS = 1
/** The "Remind me" choices on the card's bill page (F6-5): on the day, 1, 3, 5, 7 days before. */
export const CARD_BILL_LEADS = [0, 1, 3, 5, 7] as const
export type CardBillLead = (typeof CARD_BILL_LEADS)[number]
export const isCardBillLead = (v: unknown): v is CardBillLead => (CARD_BILL_LEADS as readonly unknown[]).includes(v)

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
/** "5 Feb" for "2027-02-05". Fixed words, so it reads the same on every phone. */
export const billDayWords = (key: string): string => `${Number(key.slice(8, 10))} ${MONTHS[Number(key.slice(5, 7)) - 1] ?? ''}`

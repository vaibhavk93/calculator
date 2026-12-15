import { D, type Dec } from '../engine'
import { dayKey, limitState, needsAttention, summarise, type BillNudge, type BillRepeat, type BudgetData } from './budget'
import { cardBillReminderDay, cardBillReminderWanted, cardBills, daysBetween } from './cardBill'
import { pendingItems } from './inbox'
import type { Reminder, SavedCard } from './memory'
import { liveBills } from './recurring'

export type { BillNudge } from './budget'

/**
 * The in-app notifications list (the bell page, F3-7) and the Home card bill row (D6, P3-4 data). R1-9.
 * Pure: everything is derived from the budget, the reminders and `today`, except the shown-once flags (BudgetData.billNudged).
 * lib/notifications.ts is the PHONE notification planner and is not touched by this file.
 * Design: docs/budget/r1-phase3-limits-notifications-design.md, R1-9.
 */

/** R1-9: a bill is listed when due within this many days, or overdue. */
export const BILL_SOON_DAYS = 3
/** D6: the Home row shows from 3 days before the due date up to the due date. */
export const HOME_NUDGE_DAYS = 3
/** Kept dismissals: due dates older than this are dropped when a new one is saved. */
export const NUDGE_KEEP_DAYS = 45
export const MAX_NUDGED = 80

export interface BellLimit {
  /** Category id, or 'overall'. */
  id: string
  /** "Food" or "Food › Delivery"; 'Monthly limit' for overall. */
  name: string
  spent: Dec
  limit: Dec
  left: Dec
  state: 'close' | 'reached' | 'over'
}

export type BellBill =
  | {
      kind: 'card'
      instrumentId: string
      /** YYYY-MM-DD */
      dueOn: string
      /** Negative when overdue. */
      daysLeft: number
      state: 'upcoming' | 'partPaid' | 'noCycle'
      /** stillOwed; for noCycle the all-time owed (gap 3). */
      amount: Dec
      pastDue: boolean
      /** Shown on Home now (then not in the bell count). */
      onHome: boolean
    }
  | {
      kind: 'recurring'
      recurringId: string
      reminderId: string
      dueOn: string
      daysLeft: number
      amount: Dec | null
      repeat: BillRepeat
      pastDue: boolean
      onHome: false
    }

export type CardBellBill = Extract<BellBill, { kind: 'card' }>

export interface BellList {
  /** Overall first (when 75% or more), then needsAttention(lines, Infinity). */
  limits: BellLimit[]
  /** Overdue first (most overdue first), then soonest; card before recurring on the same day; then name. */
  bills: BellBill[]
  /** pendingItems(budget).length */
  toReview: number
  /** The bell badge: limits + bills not on Home + (toReview > 0 ? 1 : 0). Matches the section counts on F3-7. */
  count: number
}

export interface BellInput {
  budget: BudgetData
  reminders: readonly Reminder[]
  cards: readonly SavedCard[]
  /** dayKey(new Date(now)) */
  today: string
}

const DAY_KEY = /^\d{4}-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/

/** A real calendar day as YYYY-MM-DD ("2026-02-30" is not). */
export function isRealDay(v: unknown): v is string {
  if (typeof v !== 'string' || !DAY_KEY.test(v)) return false
  const [y, m, d] = [Number(v.slice(0, 4)), Number(v.slice(5, 7)), Number(v.slice(8, 10))]
  const t = new Date(Date.UTC(y, m - 1, d))
  return t.getUTCFullYear() === y && t.getUTCMonth() === m - 1 && t.getUTCDate() === d
}

export const isNudged = (budget: Pick<BudgetData, 'billNudged'>, instrumentId: string, dueOn: string): boolean =>
  (budget.billNudged ?? []).some((x) => x.instrumentId === instrumentId && x.dueOn === dueOn)

/** Card bills worth a look on `today`: wanted (upcoming, part paid, or no statement day with something owed), with a due date within BILL_SOON_DAYS or past. */
function cardBellBills(budget: BudgetData, today: string): CardBellBill[] {
  const out: CardBellBill[] = []
  for (const b of cardBills(budget, today)) {
    if (!cardBillReminderWanted(b)) continue
    const dueOn = cardBillReminderDay(b)
    if (dueOn === null) continue
    const daysLeft = daysBetween(today, dueOn)
    if (daysLeft > BILL_SOON_DAYS) continue
    const state = b.state === 'noCycle' ? 'noCycle' : b.state === 'partPaid' ? 'partPaid' : 'upcoming'
    out.push({
      kind: 'card',
      instrumentId: b.instrumentId,
      dueOn,
      daysLeft,
      state,
      amount: state === 'noCycle' ? b.owed : b.stillOwed,
      pastDue: daysLeft < 0,
      // D6: on Home from 3 days before up to the due day itself (C7), unpaid, not dismissed. Part paid and overdue bills never are.
      onHome: daysLeft >= 0 && daysLeft <= HOME_NUDGE_DAYS && state !== 'partPaid' && !isNudged(budget, b.instrumentId, dueOn),
    })
  }
  return out
}

/** The name a bill sorts by after its day and kind. */
function billName(budget: BudgetData, b: BellBill): string {
  if (b.kind === 'card') return budget.instruments.find((i) => i.id === b.instrumentId)?.name ?? ''
  return (budget.recurring ?? []).find((i) => i.id === b.recurringId)?.title ?? ''
}

export function bellList(input: BellInput): BellList {
  const { budget, reminders, cards, today } = input
  const bills: BellBill[] = [...cardBellBills(budget, today)]
  for (const item of liveBills(budget)) {
    if (item.kind !== 'bill' || item.paused || item.cardId === null) continue
    const card = cards.find((c) => c.id === item.cardId)
    if (card && card.deletedAt !== null) continue
    const rem = reminders.find((r) => r.cardId === item.cardId && !r.done)
    if (!rem) continue
    // A snooze moves the reminder, and with it the day the bill is listed for. The phone's local day, as Due shows it.
    const dueOn = dayKey(new Date(rem.dueAt))
    const daysLeft = daysBetween(today, dueOn)
    if (daysLeft > BILL_SOON_DAYS) continue
    bills.push({ kind: 'recurring', recurringId: item.id, reminderId: rem.id, dueOn, daysLeft, amount: item.amount === null ? null : new D(item.amount), repeat: item.repeat, pastDue: daysLeft < 0, onHome: false })
  }
  bills.sort((a, b) => a.daysLeft - b.daysLeft || (a.kind === b.kind ? 0 : a.kind === 'card' ? -1 : 1) || billName(budget, a).localeCompare(billName(budget, b)))

  const s = summarise(budget, today.slice(0, 7))
  const limits: BellLimit[] = []
  if (s.overall) {
    const state = limitState(s.spent, s.overall.limit)
    if (state !== 'fine') limits.push({ id: 'overall', name: 'Monthly limit', spent: s.spent, limit: s.overall.limit, left: s.overall.limit.minus(s.spent), state })
  }
  limits.push(...needsAttention(s.lines, Number.POSITIVE_INFINITY))

  const toReview = pendingItems(budget).length
  return { limits, bills, toReview, count: limits.length + bills.filter((b) => !b.onHome).length + (toReview > 0 ? 1 : 0) }
}

/** D6: the Home row. Null when nothing is due on Home. One bill: that bill; several: all of them ("2 bills due in 3 days" opens the bell). Soonest first. */
export function homeBillNudge(budget: BudgetData, today: string): { bills: CardBellBill[] } | null {
  const bills = cardBellBills(budget, today).filter((b) => b.onHome)
  return bills.length > 0 ? { bills: bills.sort((a, b) => a.daysLeft - b.daysLeft) } : null
}

/** Newest due date first, then card id: the stored order. */
const newestFirst = (a: BillNudge, b: BillNudge) => (a.dueOn === b.dueOn ? (a.instrumentId < b.instrumentId ? -1 : a.instrumentId > b.instrumentId ? 1 : 0) : a.dueOn < b.dueOn ? 1 : -1)

/** The list with this bill added (deduplicated) and entries older than NUDGE_KEEP_DAYS before `today` dropped. At most MAX_NUDGED, newest due dates kept. */
export function withNudged(list: readonly BillNudge[] | undefined, n: BillNudge, today: string): BillNudge[] {
  const out: BillNudge[] = [{ instrumentId: n.instrumentId, dueOn: n.dueOn }]
  for (const x of list ?? []) {
    if (out.some((y) => y.instrumentId === x.instrumentId && y.dueOn === x.dueOn)) continue
    if (daysBetween(x.dueOn, today) > NUDGE_KEEP_DAYS) continue
    out.push({ instrumentId: x.instrumentId, dueOn: x.dueOn })
  }
  return out.sort(newestFirst).slice(0, MAX_NUDGED)
}

/** Stored dismissals that are well formed: object, instrumentId a known instrument id, dueOn a real YYYY-MM-DD; deduplicated; at most MAX_NUDGED. */
export function sanitizeBillNudged(raw: unknown, instIds: ReadonlySet<string>): BillNudge[] | undefined {
  if (!Array.isArray(raw)) return undefined
  const out: BillNudge[] = []
  for (const x of raw) {
    if (typeof x !== 'object' || x === null || Array.isArray(x)) continue
    const { instrumentId, dueOn } = x as Record<string, unknown>
    if (typeof instrumentId !== 'string' || !instIds.has(instrumentId) || !isRealDay(dueOn)) continue
    if (out.some((y) => y.instrumentId === instrumentId && y.dueOn === dueOn)) continue
    out.push({ instrumentId, dueOn })
    if (out.length >= MAX_NUDGED) break
  }
  return out.length > 0 ? out : undefined
}

import { D, type Dec } from '../engine'
import { BILL_REPEATS, countsAsSpend, dayKey, monthKey, validateAmount, validateDate, type BillRepeat, type BudgetData, type PresetRepeat, type BudgetExpense, type PayInstrument, type PaymentModeId, type RecurringItem } from './budget'
import { MAX_TASK_TITLE, type Every, type Reminder, type Repeat } from './memory'
import { parseNum } from './tool'
import { ordinalDay } from './format'
import { addEvery, atTime, rhythmWord, startOfDay } from './reminders'

/**
 * Bills and subscriptions, as plain maths. The record itself (RecurringItem) is in budget.ts; the store keeps it in step with
 * its Due reminder. The next due date is never stored here: it lives on the reminder, so there is one source of truth.
 */

/**
 * A rhythm as the store and screens pass it: a named one, an `Every`, or a bill (whose 'custom' rhythm is in `every`). The bare
 * word 'custom' is not one: it carries no rhythm, so pass the bill itself.
 */
export type Cadence = PresetRepeat | Every | Pick<RecurringItem, 'repeat' | 'every'>

const MONTHLY: Every = { n: 1, unit: 'month' }
const sameEvery = (a: Every, b: Every) => a.n === b.n && a.unit === b.unit

/** The calendar step of a rhythm. A 'custom' bill without a usable `every` (damaged data) is monthly. */
export function rhythmOf(c: Cadence): Every {
  if (typeof c === 'string') { const p = BILL_REPEATS.find((r) => r.id === c); return p ? { ...p.every } : MONTHLY }
  if ('unit' in c) return { n: c.n, unit: c.unit }
  return c.repeat === 'custom' ? (c.every ? { ...c.every } : MONTHLY) : rhythmOf(c.repeat)
}

/** What a bill stores for a rhythm: a named one when it matches (every 1 week is 'weekly'), else 'custom' with `every`. */
export function cadenceFields(c: PresetRepeat | Every): { repeat: BillRepeat; every?: Every } {
  const e = rhythmOf(c)
  const preset = BILL_REPEATS.find((r) => sameEvery(r.every, e))
  return preset ? { repeat: preset.id } : { repeat: 'custom', every: e }
}

/** What a bill's Due reminder stores: monthly, quarterly and yearly as before; any other rhythm as `every` (with 'monthly' under it). */
export function reminderRhythm(c: Cadence): { repeat: Repeat; every?: Every } {
  const e = rhythmOf(c)
  if (e.unit === 'month' && (e.n === 1 || e.n === 3 || e.n === 12)) return { repeat: e.n === 1 ? 'monthly' : e.n === 3 ? 'quarterly' : 'yearly' }
  return { repeat: 'monthly', every: e }
}

const dateParts = (key: string): [number, number, number] => {
  const [y = 1970, m = 1, d = 1] = key.split('-').map(Number)
  return [y, m, d]
}

/** Moves `ts` forward in whole periods until it is today or later. */
export function rollForward(ts: number, cadence: Cadence, anchorDay: number, now: number): number {
  const today = startOfDay(now)
  const e = rhythmOf(cadence)
  let next = ts
  for (let i = 0; next < today && i < 5000; i++) next = addEvery(next, e, anchorDay)
  return next
}

/**
 * When a bill last paid on `dateKey` ("YYYY-MM-DD") is next due: one period later, moved on in whole periods if that is already
 * past (so logging an old payment never shows a bill as overdue). `anchorDay` is the day of the month it aims for.
 */
export function firstDue(dateKey: string, cadence: Cadence, now: number, time: string): { dueAt: number; anchorDay: number } {
  const [y, m, d] = dateParts(dateKey)
  const paid = atTime(new Date(y, m - 1, d).getTime(), time)
  return { dueAt: rollForward(addEvery(paid, rhythmOf(cadence), d), cadence, d, now), anchorDay: d }
}

/** When the last payment falls, for a bill next due at `nextDue` with `remaining` payments left (the next one included). */
export const lastPaymentAt = (nextDue: number, cadence: Cadence, anchorDay: number, remaining: number): number => addEvery(nextDue, rhythmOf(cadence), anchorDay, remaining - 1)

/** "1 payment left", "5 payments left". */
export const paymentsLeftText = (n: number): string => `${n} ${n === 1 ? 'payment' : 'payments'} left`

/** The next time a card bill is due, on `dueDay` (1 to 31; a short month uses its last day) at `time`: this month's if it is today or later, else next month's. */
export function cardBillDue(dueDay: number, now: number, time: string): number {
  const n = new Date(now)
  // Day 0 of the next month is this month's last day: day 31 in a 30-day month (or February) falls on the last day, never the 1st after.
  const on = (y: number, m: number) => atTime(new Date(y, m, Math.min(dueDay, new Date(y, m + 1, 0).getDate())).getTime(), time)
  const thisMonth = on(n.getFullYear(), n.getMonth())
  return thisMonth >= startOfDay(now) ? thisMonth : on(n.getFullYear(), n.getMonth() + 1)
}

/** Payments in a year: 12 / n for months, 52 / n for weeks, 365 / n for days. */
const perYearCount = (e: Every): Dec => new D(e.unit === 'month' ? 12 : e.unit === 'week' ? 52 : 365).div(e.n)

export const billPerYear = (amount: string, cadence: Cadence): Dec => new D(amount).times(perYearCount(rhythmOf(cadence)))
export const billPerMonth = (amount: string, cadence: Cadence): Dec => billPerYear(amount, cadence).div(12)

/** A bill that is still running: not stopped, not paused, with an amount. Card bills have none and are never counted. */
export const isCounted = (i: RecurringItem): boolean => i.kind === 'bill' && i.deletedAt === null && !i.paused && i.amount !== null

/** What all running bills cost. The yearly figure is exact; the monthly one is a twelfth of it. */
export function billTotals(items: RecurringItem[]): { perMonth: Dec; perYear: Dec; count: number } {
  let perYear = new D(0)
  let count = 0
  for (const i of items) {
    if (!isCounted(i)) continue
    perYear = perYear.plus(billPerYear(i.amount!, i))
    count += 1
  }
  return { perMonth: perYear.div(12), perYear, count }
}

/** "₹199 a month = ₹2,388 a year". `money` formats an amount. */
export function billWords(i: Pick<RecurringItem, 'amount' | 'repeat' | 'every'>, money: (v: Dec) => string): string {
  if (i.amount === null) return ''
  const a = new D(i.amount)
  const e = rhythmOf(i)
  const year = money(billPerYear(i.amount, i))
  if (e.unit === 'month' && e.n === 1) return `${money(a)} a month = ${year} a year`
  if (e.unit === 'week' && e.n === 1) return `${money(a)} a week = ${year} a year`
  if (e.unit === 'month' && e.n >= 12) return `${money(a)} ${e.n === 12 ? 'a year' : rhythmWord(e)}, about ${money(billPerMonth(i.amount, i))} a month`
  return `${money(a)} ${e.unit === 'month' && e.n === 3 ? 'every 3 months' : rhythmWord(e)} = ${year} a year`
}

/** One payment and its rhythm, beside a bill whose monthly figure is shown: "" for monthly, "₹500 a week", "₹1,200 every 3 months", "₹999 a year". */
export function paymentWords(i: Pick<RecurringItem, 'amount' | 'repeat' | 'every'>, money: (v: Dec) => string): string {
  if (i.amount === null) return ''
  const e = rhythmOf(i)
  if (e.unit === 'month' && e.n === 1) return ''
  const word = e.n === 1 ? `a ${e.unit}` : e.unit === 'month' && e.n === 12 ? 'a year' : `every ${e.n} ${e.unit}s`
  return `${money(new D(i.amount))} ${word}`
}

/** "monthly", "weekly", "every 6 months", "every 10 days". */
export const repeatWord = (c: Cadence): string => rhythmWord(rhythmOf(c))

/** The live recurring items, newest first as stored. */
export const liveBills = (b: Pick<BudgetData, 'recurring'>): RecurringItem[] => (b.recurring ?? []).filter((i) => i.deletedAt === null)

/** The running card-bill reminder for a card, if any. */
export const cardBillFor = (b: Pick<BudgetData, 'recurring'>, instrumentId: string): RecurringItem | undefined =>
  liveBills(b).find((i) => i.kind === 'cardBill' && i.instrumentId === instrumentId)

/** The recurring item that owns a Due card, if any. */
export const billForCard = (b: Pick<BudgetData, 'recurring'>, cardId: string): RecurringItem | undefined => liveBills(b).find((i) => i.cardId === cardId)

const DAY_MS = 86_400_000
const dayNumber = (key: string): number => { const [y = 1970, m = 1, d = 1] = dateParts(key); return Math.round(Date.UTC(y, m - 1, d) / DAY_MS) }

/**
 * Does this note look like a monthly bill? True when at least 3 entries (the saved ones with the same note, plus the one being
 * typed) are about a month apart (25 to 35 days between each neighbour) and the amounts are within 10% of each other.
 * Never when the note already names a running bill, or the entries already belong to one. It is only ever a suggestion.
 * `selfId` is the entry being edited, so it is not counted twice. ponytail: monthly only; a yearly or quarterly guess needs
 * longer history than most people have.
 */
export function looksMonthly(
  budget: Pick<BudgetData, 'expenses' | 'recurring'>,
  draft: { note: string; amount: string; date: string },
  selfId: string | null = null,
): { count: number } | null {
  const key = draft.note.trim().toLowerCase()
  if (!key || liveBills(budget).some((b) => b.title.trim().toLowerCase() === key)) return null
  const rows: { day: number; amount: Dec }[] = []
  for (const e of budget.expenses) {
    if (e.deletedAt !== null || e.id === selfId || !countsAsSpend(e) || e.refund || e.recurringId || e.note.trim().toLowerCase() !== key) continue
    rows.push({ day: dayNumber(e.date), amount: new D(e.amount) })
  }
  const amount = parseNum(draft.amount)
  if (amount !== null && amount.gt(0) && !validateDate(draft.date)) rows.push({ day: dayNumber(draft.date), amount })
  if (rows.length < 3) return null
  rows.sort((a, b) => a.day - b.day)
  // The latest 4 are enough: an old habit that stopped should not count.
  const recent = rows.slice(-4)
  for (let i = 1; i < recent.length; i++) {
    const gap = recent[i]!.day - recent[i - 1]!.day
    if (gap < 25 || gap > 35) return null
  }
  const lo = recent.reduce((m, r) => (r.amount.lt(m) ? r.amount : m), recent[0]!.amount)
  const hi = recent.reduce((m, r) => (r.amount.gt(m) ? r.amount : m), recent[0]!.amount)
  if (lo.lte(0) || hi.gt(lo.times('1.1'))) return null
  return { count: recent.length }
}

export interface BillErrors {
  title?: string
  amount?: string
  date?: string
}

/** Every problem with a bill being added or edited. `date` is "YYYY-MM-DD" or null when the date is not asked. */
export function validateBill(d: { title: string; amount: string; date: string | null }, today: Date = new Date()): BillErrors {
  const out: BillErrors = {}
  const title = d.title.trim()
  if (!title) out.title = 'Give it a name'
  else if (title.length > MAX_TASK_TITLE) out.title = `Name can't be more than ${MAX_TASK_TITLE} characters`
  const amount = validateAmount(d.amount)
  if (amount) out.amount = amount
  if (d.date !== null) {
    const date = validateDate(d.date, today)
    if (date) out.date = date
  }
  return out
}

// ------------------------------------------------------------------ R1-5: estimates, automatic entries, the month's totals

/** A bill's entries, newest first (by date; the stored order breaks ties, newest first as stored). */
const entriesOf = (expenses: BudgetExpense[], id: string): BudgetExpense[] =>
  expenses.filter((e) => e.deletedAt === null && e.recurringId === id && countsAsSpend(e) && !e.refund).sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : 0))

/**
 * Gap 6: what a bill whose amount varies is expected to cost: the average of its last three entries (2 decimals), with the low
 * and high of those three. `count` is how many entries the figure rests on. Null with no entries yet: an estimate needs history
 * (the typed amount of a varying bill is not a figure to count on, review 2026-12-15). Totals only: it is never saved as an entry.
 */
export function billEstimate(budget: Pick<BudgetData, 'expenses'>, item: Pick<RecurringItem, 'id'>): { amount: Dec; low: Dec; high: Dec; count: number } | null {
  const last = entriesOf(budget.expenses, item.id).slice(0, 3).map((e) => new D(e.amount))
  if (last.length === 0) return null
  const sum = last.reduce((s, v) => s.plus(v), new D(0))
  const low = last.reduce((m, v) => (v.lt(m) ? v : m), last[0]!)
  const high = last.reduce((m, v) => (v.gt(m) ? v : m), last[0]!)
  return { amount: sum.div(last.length).toDecimalPlaces(2), low, high, count: last.length }
}

/** What one payment of a bill is expected to be: its amount, or the estimate when it varies (null: it varies and has no history). */
export const expectedAmount = (budget: Pick<BudgetData, 'expenses'>, item: RecurringItem): Dec | null => (item.varies ? (billEstimate(budget, item)?.amount ?? null) : new D(item.amount ?? 0))

/**
 * Gap 6: what the "Paid" amount page starts with for a bill whose amount varies: the last amount actually paid. That is the newest
 * paid amount in the reminder's history that is not an estimate; when the history holds no estimate at all, the bill's newest entry
 * also counts (old entries could be estimates only if one was ever recorded). Null: nothing known, so the field starts empty.
 */
export function lastPaidAmount(budget: Pick<BudgetData, 'expenses'>, item: Pick<RecurringItem, 'id'>, history: readonly { amount: string | null; estimate?: true }[]): string | null {
  for (let i = history.length - 1; i >= 0; i--) {
    const h = history[i]!
    if (h.amount !== null && !h.estimate && new D(h.amount).gt(0)) return h.amount
  }
  if (history.some((h) => h.estimate)) return null
  return entriesOf(budget.expenses, item.id)[0]?.amount ?? null
}

/** Gap 6: paying this reminder needs an amount typed (a running bill whose amount varies), so callers open the amount page. */
export function needsPaidAmount(s: { budget: Pick<BudgetData, 'recurring'>; reminders: readonly Pick<Reminder, 'id' | 'cardId'>[] }, reminderId: string): boolean {
  const r = s.reminders.find((x) => x.id === reminderId)
  const item = r ? billForCard(s.budget, r.cardId) : undefined
  return !!item && item.kind === 'bill' && !item.paused && item.deletedAt === null && !!item.varies
}

/** The most occurrences one automatic-entry run adds for one bill (a weekly bill left for a year is 52). */
export const MAX_AUTO_STEPS = 60
const DAY = 86_400_000

/**
 * Gap 5 (review 2026-12-15): what the automatic-entry run does for one bill. Only an autopay bill adds itself: `add` are the due
 * times that get an entry (dated that day), the reminder moves on past every due day up to today (`steps` of them, `next` is its
 * new date, `ends` when that used the last payment). A bill not on autopay adds nothing: it stays in "Still to come" until Mark
 * paid, which dates the entry the day it is paid; only `through` moves on. Days up to `addedThrough` were looked at before and are
 * never added again. Null: nothing to do (paused, stopped, a card bill, or the amount varies).
 */
export function autoAddDates(
  item: RecurringItem,
  rem: Pick<Reminder, 'dueAt' | 'anchorDay'>,
  expenses: BudgetExpense[],
  now: number,
): { add: number[]; steps: number; next: number | null; ends: boolean; through: string } | null {
  if (!isCounted(item) || item.varies) return null
  const today = dayKey(new Date(now))
  const seenUpTo = item.addedThrough ?? dayKey(new Date(startOfDay(now) - DAY / 2))
  const has = new Set(entriesOf(expenses, item.id).map((e) => e.date))
  const fresh = (t: number) => { const k = dayKey(new Date(t)); return k > seenUpTo && !has.has(k) }
  if (!item.autopay) return { add: [], steps: 0, next: null, ends: false, through: today }
  const e = rhythmOf(item)
  const cap = Math.min(MAX_AUTO_STEPS, item.remaining ?? Infinity)
  const add: number[] = []
  let t = rem.dueAt
  let last = t
  let steps = 0
  while (steps < cap && dayKey(new Date(t)) <= today) {
    if (fresh(t)) add.push(t)
    steps += 1
    last = t
    t = addEvery(t, e, rem.anchorDay)
  }
  const ends = item.remaining !== undefined && steps >= item.remaining
  // Stopped by the cap with due days still behind today: the next run carries on from the last day taken, so none is lost.
  const capped = !ends && steps >= MAX_AUTO_STEPS && dayKey(new Date(t)) <= today
  return { add, steps, next: steps > 0 ? t : null, ends, through: capped ? dayKey(new Date(last)) : today }
}

export interface PlanRow {
  itemId: string
  title: string
  dueAt: number
  /** Null: the amount varies and there is no history yet ("Amount varies", no figure, not in the totals; gap 6). */
  amount: Dec | null
  /** True when the amount is the estimate of a bill whose amount varies (or has no figure at all). */
  estimate: boolean
}

export interface MonthPlan {
  /** Added + still to come. */
  planned: Dec
  added: Dec
  toCome: Dec
  /** True when a payment still to come is an estimate (a bill whose amount varies), so the totals say "about". */
  estimated: boolean
  /** "Coming up": the payments still to come, soonest first (an overdue one first of all). */
  coming: PlanRow[]
  /** "Already added": this month's entries that came from a recurring bill, newest first. */
  addedEntries: BudgetExpense[]
}

/**
 * R1-5: the Recurring page's totals for `month` ("YYYY-MM"). Added: this month's entries from any recurring bill. Still to come:
 * each running bill's payments from its reminder's date to the month's end (in the current month an overdue one counts; a later
 * month counts only its own; a past month has none), never past its payments left, and never one already added on that day.
 */
export function monthPlan(
  budget: Pick<BudgetData, 'expenses' | 'recurring'>,
  reminders: Pick<Reminder, 'cardId' | 'dueAt' | 'anchorDay'>[],
  month: string,
  now: number,
): MonthPlan {
  const [y, m] = dateParts(`${month}-01`)
  const start = new Date(y, m - 1, 1).getTime()
  const end = new Date(y, m, 1).getTime()
  const current = monthKey(new Date(now))
  const addedEntries = budget.expenses.filter((e) => e.deletedAt === null && e.recurringId && countsAsSpend(e) && e.date.startsWith(`${month}-`))
  const added = addedEntries.reduce((s, e) => (e.refund ? s.minus(e.amount) : s.plus(e.amount)), new D(0))
  const coming: PlanRow[] = []
  if (month >= current) {
    for (const item of liveBills(budget)) {
      if (!isCounted(item) || !item.cardId) continue
      const rem = reminders.find((r) => r.cardId === item.cardId)
      if (!rem) continue
      const e = rhythmOf(item)
      const has = new Set(entriesOf(budget.expenses, item.id).map((x) => x.date))
      const amount = expectedAmount(budget, item)
      let t = rem.dueAt
      for (let n = 0, left = item.remaining ?? Infinity; t < end && left > 0 && n < 400; n++, left--) {
        if ((t >= start || month === current) && !has.has(dayKey(new Date(t)))) coming.push({ itemId: item.id, title: item.title, dueAt: t, amount, estimate: !!item.varies })
        t = addEvery(t, e, rem.anchorDay)
      }
    }
  }
  coming.sort((a, b) => a.dueAt - b.dueAt)
  const toCome = coming.reduce((s, r) => (r.amount === null ? s : s.plus(r.amount)), new D(0))
  return { planned: added.plus(toCome), added, toCome, estimated: coming.some((r) => r.estimate), coming, addedEntries }
}

// ------------------------------------------------------------------ Step 5.1: the Recurring page's words

/** The payment mode an account or card implies, so "Paid from" is one choice: a bank account is net banking, the rest are their own. */
export const modeForInstrument = (i: Pick<PayInstrument, 'kind'>): PaymentModeId => (i.kind === 'credit' ? 'credit' : i.kind === 'debit' ? 'debit' : i.kind === 'wallet' ? 'wallet' : 'netbanking')

const WEEKDAY = new Intl.DateTimeFormat('en-IN', { weekday: 'long' })
const DAY_MONTH = new Intl.DateTimeFormat('en-IN', { day: 'numeric', month: 'short' })

/** "28 Dec". */
export const dayMonth = (ts: number): string => DAY_MONTH.format(ts)

/** "Every month on the 28th", "Every week on Monday", "Every 3 months on the 28th", "Every year on 28 Dec", "Every 10 days". */
export function rhythmOnWords(c: Cadence, dueAt: number, anchorDay: number): string {
  const e = rhythmOf(c)
  if (e.unit === 'day') return e.n === 1 ? 'Every day' : `Every ${e.n} days`
  if (e.unit === 'week') return `${e.n === 1 ? 'Every week' : `Every ${e.n} weeks`} on ${WEEKDAY.format(dueAt)}`
  if (e.n % 12 === 0) return `${e.n === 12 ? 'Every year' : `Every ${e.n / 12} years`} on ${DAY_MONTH.format(dueAt)}`
  return `${e.n === 1 ? 'Every month' : `Every ${e.n} months`} on the ${ordinalDay(anchorDay)}`
}

/** What paid a bill, in one short phrase: "HDFC autopay", "Amazon Pay card", "Cash". Empty when nothing is recorded. */
export function paidFromWords(budget: Pick<BudgetData, 'instruments'>, item: Pick<RecurringItem, 'mode' | 'instrumentId' | 'autopay'>): string {
  const i = item.instrumentId ? budget.instruments.find((x) => x.id === item.instrumentId && x.deletedAt === null) : undefined
  if (i) return item.autopay ? `${i.name} autopay` : i.kind === 'credit' || i.kind === 'debit' ? `${i.name} card` : i.name
  if (item.mode === 'cash') return 'Cash'
  return item.autopay ? 'Autopay' : ''
}

/** "Varies, ₹1,900 to ₹4,200" for a bill whose amount changes; "Amount varies" with no history yet; otherwise what paid it. */
export function billSubline(budget: Pick<BudgetData, 'expenses' | 'instruments'>, item: RecurringItem, money: (v: Dec) => string): string {
  if (item.varies) {
    const est = billEstimate(budget, item)
    return est ? (est.low.eq(est.high) ? `Varies, about ${money(est.amount)}` : `Varies, ${money(est.low)} to ${money(est.high)}`) : 'Amount varies'
  }
  return paidFromWords(budget, item)
}

/** The month plan split the way the page shows it: the firm total, and what is only an estimate ("Plus about ..."). */
export function planSplit(plan: MonthPlan): { firm: Dec; estimate: Dec; firmToCome: Dec } {
  const estimate = plan.coming.reduce((s, r) => (r.estimate && r.amount !== null ? s.plus(r.amount) : s), new D(0))
  const firmToCome = plan.toCome.minus(estimate)
  return { firm: plan.added.plus(firmToCome), estimate, firmToCome }
}

/** The next due date of a bill being added: a real date, today or later (a bill that is already past due is added by its next date). */
export function validateDueDate(date: string, today: Date = new Date()): string | null {
  return validateDate(date, today) ?? (date < dayKey(today) ? 'Choose today or a later date' : null)
}

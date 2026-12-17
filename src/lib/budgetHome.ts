import { D, type Dec } from '../engine'
import { DATE_LOCALE } from './dateLocale'
import { countsAsSpend, dayKey, daysInMonth, limitState, monthKey, type BudgetExpense, type CategoryLine } from './budget'

/**
 * What Budget Home needs that is not a figure of its own: the month by day (boards F3-1, F3-4, F3-5), the quiet-days
 * rows after a gap (F3-5) and the strip of days (F3-8). The money maths stays in budget.ts; this only groups and counts.
 */

export interface DayGroup {
  date: string
  entries: BudgetExpense[]
  /** What was spent that day: plain spending only. A refund or money in has its own row with a plus and is not netted off. */
  spent: Dec
  /** True when the day has at least one plain spending entry. A day of only money in or refunds shows no spent figure. */
  spends: boolean
  /** The plain sum of the day's amounts, whatever their kind: the day figure of a list filtered to money in, card bills or transfers. */
  sum: Dec
}

/**
 * `entries` newest day first (entriesIn / summarise already sort them). Groups keep that order and the order within a day.
 * `upTo` stops once that many entries are grouped, at the end of a day: a month of thousands is not worked out to draw its first screens.
 */
export function dayGroups(entries: readonly BudgetExpense[], upTo = Infinity): DayGroup[] {
  const out: DayGroup[] = []
  let n = 0
  for (const e of entries) {
    const last = out[out.length - 1]
    if (n >= upTo && !(last && last.date === e.date)) break
    n++
    const spend = countsAsSpend(e) && e.refund !== true
    const add = spend ? new D(e.amount) : new D(0)
    if (last && last.date === e.date) {
      last.entries.push(e)
      last.spent = last.spent.plus(add)
      last.spends ||= spend
      last.sum = last.sum.plus(e.amount)
    } else out.push({ date: e.date, entries: [e], spent: add, spends: spend, sum: new D(e.amount) })
  }
  return out
}

const SHORT = new Intl.DateTimeFormat(DATE_LOCALE, { day: 'numeric', month: 'short' })
/** "Today", "Yesterday", "Tomorrow" (the Add page's day chips make a next-day entry one tap away), then "15 Dec". */
export function dayLabel(date: string, now: Date): string {
  if (date === dayKey(now)) return 'Today'
  if (date === dayKey(new Date(now.getFullYear(), now.getMonth(), now.getDate() - 1))) return 'Yesterday'
  if (date === dayKey(new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1))) return 'Tomorrow'
  const [y = 1970, m = 1, d = 1] = date.split('-').map(Number)
  return SHORT.format(new Date(y, m - 1, d))
}

const dateOf = (key: string): Date => {
  const [y = 1970, m = 1, d = 1] = key.split('-').map(Number)
  return new Date(y, m - 1, d)
}
const addDays = (key: string, n: number): string => {
  const d = dateOf(key)
  return dayKey(new Date(d.getFullYear(), d.getMonth(), d.getDate() + n))
}
const MS_DAY = 86_400_000
const daysBetween = (from: string, to: string): number => Math.round((Date.UTC(...ymd(to)) - Date.UTC(...ymd(from))) / MS_DAY)
function ymd(key: string): [number, number, number] {
  const [y = 1970, m = 1, d = 1] = key.split('-').map(Number)
  return [y, m - 1, d]
}

export interface HomeGap {
  /** The most recent quiet days, today first (at most 3). Each gets "Add manually" and "Find from messages". */
  quiet: string[]
  /** Quiet days beyond those, and the first of them, for the "10 more days from 6 Dec" row. */
  more: number
  moreFrom: string | null
  /** Days of this month that have an entry, and days gone by (today counts). */
  daysWithEntries: number
  gone: number
}

export const GAP_DAYS = 3

/**
 * F3-5: this month, entries exist, and none of the last three days has one. Null otherwise (also for any other month).
 * `entries` is the month's list, newest first.
 */
export function homeGap(entries: readonly BudgetExpense[], month: string, now: Date): HomeGap | null {
  if (month !== monthKey(now) || entries.length === 0) return null
  const today = dayKey(now)
  // The latest entry on or before today: an entry dated tomorrow says nothing about the days already gone.
  const latest = entries.find((e) => e.date <= today)?.date
  if (latest === undefined) return null
  const quietDays = daysBetween(latest, today)
  if (quietDays < GAP_DAYS) return null
  const quiet = Array.from({ length: GAP_DAYS }, (_, i) => addDays(today, -i))
  const more = quietDays - GAP_DAYS
  return {
    quiet,
    more,
    moreFrom: more > 0 ? addDays(latest, 1) : null,
    daysWithEntries: new Set(entries.filter((e) => e.date <= today).map((e) => e.date)).size,
    gone: now.getDate(),
  }
}

export type StripDay = 'future' | 'quiet' | 'spent' | 'today'
/** F3-8: one cell for each day of the month. Today is its own cell whether or not anything was spent on it. */
export function monthStrip(entries: readonly BudgetExpense[], month: string, now: Date): StripDay[] {
  const spentOn = new Set(entries.filter((e) => countsAsSpend(e)).map((e) => e.date))
  const current = month === monthKey(now)
  const past = month < monthKey(now)
  return Array.from({ length: daysInMonth(month) }, (_, i) => {
    const day = i + 1
    const key = `${month}-${String(day).padStart(2, '0')}`
    if (current && day === now.getDate()) return 'today'
    if (!past && (!current || day > now.getDate())) return 'future'
    return spentOn.has(key) ? 'spent' : 'quiet'
  })
}

export interface HomeFigures {
  label: string
  sub: string
  over: boolean
  /** "18 of 31": day of the month against its length; null outside the current month. */
  progress: string | null
}

export interface HomeInput {
  month: string
  now: Date
  spent: Dec
  limit: Dec | null
  left: Dec | null
  entryCount: number
  gap: HomeGap | null
  money: (v: Dec) => string
}

/**
 * The words on the top figure for every state of F3-1 to F3-10. Spent / limit is drawn by the screen itself.
 * The "a day" figure comes from paceLeft's rule (today counts as a day still to spend in): `perDay` and `days` are its answer.
 */
export function homeFigures(i: HomeInput, pace: { perDay: Dec; days: number } | null): HomeFigures {
  const current = i.month === monthKey(i.now)
  const progress = current ? `${i.now.getDate()} of ${daysInMonth(i.month)}` : null
  const over = i.left !== null && i.left.isNegative()
  const toGo = current ? daysInMonth(i.month) - i.now.getDate() : 0
  if (i.limit === null || i.left === null) {
    return { label: 'Spent so far', sub: 'No limit set', over: false, progress }
  }
  if (over) {
    return { label: `Over the limit by ${i.money(i.left.abs())}`, sub: `Nothing left to spend${toGo > 0 ? ` · ${toGo} ${toGo === 1 ? 'day' : 'days'} to go` : ''}`, over: true, progress }
  }
  const label = 'Spent of limit'
  if (i.left.isZero()) return { label, sub: `Limit reached${toGo > 0 ? ` · ${toGo} ${toGo === 1 ? 'day' : 'days'} to go` : ''}`, over: false, progress }
  if (!current || !pace) return { label, sub: `${i.money(i.left)} left`, over: false, progress }
  const perDay = pace.perDay.floor().gt(0) ? pace.perDay.floor() : pace.perDay
  if (i.gap) return { label, sub: `Across ${i.gap.daysWithEntries} ${i.gap.daysWithEntries === 1 ? 'day' : 'days'} of the ${i.gap.gone} gone by`, over: false, progress }
  if (i.entryCount === 0) return { label, sub: `${i.money(perDay)} a day if you spread it evenly`, over: false, progress }
  if (pace.days === 1) return { label, sub: `${i.money(i.left)} left, last day of the month`, over: false, progress }
  return { label, sub: `${i.money(i.left)} left, ${i.money(perDay)} a day for the ${pace.days} days left`, over: false, progress }
}

/** The Month menu's "Limits" line: how many limits are over, else how many are close, else whether any are set. */
export function limitsSummary(lines: readonly CategoryLine[], overall: { spent: Dec; limit: Dec } | null): string {
  const all = lines.flatMap((l) => [l, ...l.children])
  const states = all.filter((l) => l.limit !== null).map((l) => limitState(l.spent, l.limit!))
  if (overall) states.push(limitState(overall.spent, overall.limit))
  const over = states.filter((s) => s === 'over').length
  if (over > 0) return over === 1 ? '1 over its limit' : `${over} over their limit`
  const close = states.filter((s) => s === 'close' || s === 'reached').length
  if (close > 0) return close === 1 ? '1 close to its limit' : `${close} close to their limit`
  return states.length === 0 ? 'None set' : states.length === 1 ? '1 limit, within it' : `${states.length} limits, all within`
}

import { D, type Dec } from '../engine'
import {
  CLOSE_AT,
  MAX_AMOUNT,
  categoryMonths,
  categoryUsable,
  countsAsSpend,
  shiftMonth,
  spentIn,
  summarise,
  validateLimit,
  type BudgetData,
  type CategoryLine,
} from './budget'
import { parseNum } from './tool'

/**
 * Limits page maths (R1-8): "what you usually spend" and the "Set ₹X" suggestion (gap 16), the quarter band counts (D1, F5-1),
 * and the "limit below what is already spent" check (F5-3). Pure and derived: nothing here is stored.
 * Design: docs/budget/r1-phase3-limits-notifications-design.md, R1-8.
 */

/** Gap 16: three full months before the month being viewed. */
export const USUAL_MONTHS = 3
/** Gap 16: "Set ₹X" is the average rounded up to the next ₹500. */
export const SUGGEST_STEP = 500
/** The "usually ₹1,900 a month" words round up to ₹100 (boards F5-1, F5-2, F1-2b: 1,833.33 shows as 1,900, sets 2,000). */
export const USUAL_SHOWN_STEP = 100
/** Bar marks (D1): four equal quarters. The 0.75 mark is CLOSE_AT. */
export const LIMIT_MARKS = [0.25, 0.5, CLOSE_AT, 1] as const
export const HALF_AT = 0.5

const ZERO = () => new D(0)
const atLeastZero = (v: Dec): Dec => (v.isNegative() ? ZERO() : v)

/** Rounds a positive amount UP to a multiple of `step` (a multiple stays as it is). 0 or less gives 0. Exact Dec maths. */
export function roundUpTo(v: Dec, step: number): Dec {
  if (!v.gt(0)) return ZERO()
  return v.div(step).ceil().times(step)
}

export interface UsualSpend {
  /** The USUAL_MONTHS full months before `month`, oldest first, with what was spent (net of refunds, never below 0). */
  months: { month: string; spent: Dec; counted: boolean }[]
  /** How many of them count (see rules). 1 to 3. */
  counted: number
  /** Exact average over the counted months. */
  average: Dec
  /** roundUpTo(average, USUAL_SHOWN_STEP): the figure in "usually ₹X a month". */
  shown: Dec
  /** roundUpTo(average, SUGGEST_STEP): the "Set ₹X" amount. Null when it would be over MAX_AMOUNT. */
  suggested: Dec | null
}

/** The USUAL_MONTHS months before `month`, oldest first. */
const windowBefore = (month: string): string[] => Array.from({ length: USUAL_MONTHS }, (_, i) => shiftMonth(month, i - USUAL_MONTHS))

/**
 * One target's usual spend from its spend per window month, the first month it ever had spending (before `month`), and, for a
 * category limited to some months, those months. Null when no month counts or the average is 0 (never "Set ₹0").
 */
function usualFrom(window: readonly string[], spend: readonly Dec[], first: string | undefined, activeMonths: readonly string[] | null): UsualSpend | null {
  if (first === undefined) return null
  let counted = 0
  let total = ZERO()
  const months = window.map((m, i) => {
    const spent = atLeastZero(spend[i] ?? ZERO())
    const inactive = activeMonths !== null && !activeMonths.includes(m) && spent.isZero()
    const counts = m >= first && !inactive
    if (counts) {
      counted++
      total = total.plus(spent)
    }
    return { month: m, spent, counted: counts }
  })
  if (counted === 0) return null
  const average = total.div(counted)
  if (!average.gt(0)) return null
  const suggestion = roundUpTo(average, SUGGEST_STEP)
  return { months, counted, average, shown: roundUpTo(average, USUAL_SHOWN_STEP), suggested: suggestion.gt(MAX_AMOUNT) ? null : suggestion }
}

/** Usual spend for every live category and subcategory, keyed by id, for `month`. Three summarise() calls and one pass over entries. */
export function usualSpendByCategory(budget: BudgetData, month: string): Map<string, UsualSpend> {
  const window = windowBefore(month)
  const start = `${month}-01`
  const parentOf = new Map(budget.categories.map((c) => [c.id, c.parentId]))
  // The first month each category (a top-level one counting its subcategories) had a live spending entry before `month`.
  const first = new Map<string, string>()
  const note = (id: string, m: string) => {
    const cur = first.get(id)
    if (cur === undefined || m < cur) first.set(id, m)
  }
  for (const e of budget.expenses) {
    if (e.deletedAt !== null || e.categoryId === null || !countsAsSpend(e) || e.date >= start) continue
    // Only entries summarise() counts under a category: one on a deleted subcategory (or a deleted parent's) is Uncategorised.
    if (!categoryUsable(budget, e.categoryId)) continue
    const m = e.date.slice(0, 7)
    note(e.categoryId, m)
    const p = parentOf.get(e.categoryId)
    if (p) note(p, m)
  }
  const spentBy = window.map((m) => {
    const by = new Map<string, Dec>()
    for (const l of summarise(budget, m).lines) {
      by.set(l.id, l.spent)
      for (const k of l.children) by.set(k.id, k.spent)
    }
    return by
  })
  const out = new Map<string, UsualSpend>()
  for (const c of budget.categories) {
    if (c.deletedAt !== null || !categoryUsable(budget, c.id)) continue
    const u = usualFrom(window, spentBy.map((by) => by.get(c.id) ?? ZERO()), first.get(c.id), categoryMonths(budget, c))
    if (u) out.set(c.id, u)
  }
  return out
}

/** Usual spend for the whole month (no category): the overall limit's "Set" on F5-1. */
export function usualSpendOverall(budget: BudgetData, month: string): UsualSpend | null {
  const window = windowBefore(month)
  const start = `${month}-01`
  let first: string | undefined
  for (const e of budget.expenses) {
    if (e.deletedAt !== null || !countsAsSpend(e) || e.date >= start) continue
    const m = e.date.slice(0, 7)
    if (first === undefined || m < first) first = m
  }
  return usualFrom(window, window.map((m) => spentIn(budget, m)), first, null)
}

/** F5-2 "Set ₹55,000 for the month · Based on last month: you spent ₹52,400". Null when last month had no spending. */
export function lastMonthSuggestion(budget: BudgetData, month: string): { lastMonth: string; spent: Dec; suggested: Dec } | null {
  const lastMonth = shiftMonth(month, -1)
  const spent = atLeastZero(spentIn(budget, lastMonth))
  if (!spent.gt(0)) return null
  const suggested = roundUpTo(spent, SUGGEST_STEP)
  return suggested.gt(MAX_AMOUNT) ? null : { lastMonth, spent, suggested }
}

/** F1-2b "Or start from what it costs you": min, usual (shown) and max of the three months, each rounded up to ₹100, distinct, ascending, zeros left out. */
export function categoryLimitChips(u: UsualSpend): Dec[] {
  const spent = u.months.filter((m) => m.counted && m.spent.gt(0)).map((m) => m.spent)
  if (spent.length === 0) return []
  const min = spent.reduce((a, b) => (b.lt(a) ? b : a))
  const max = spent.reduce((a, b) => (b.gt(a) ? b : a))
  const chips = [roundUpTo(min, USUAL_SHOWN_STEP), u.shown, roundUpTo(max, USUAL_SHOWN_STEP)].filter((v) => v.gt(0))
  return chips.sort((a, b) => a.comparedTo(b)).filter((v, i, all) => i === 0 || !v.eq(all[i - 1]!))
}

/** Quarter bands. 'close' is 75% up to and including 100% (limitState 'close' or 'reached'). */
export type LimitBand = 'over' | 'close' | 'half' | 'low'
export function limitBand(spent: Dec, limit: Dec): LimitBand {
  if (spent.gt(limit)) return 'over'
  if (spent.gte(limit.times(CLOSE_AT))) return 'close'
  return spent.gte(limit.times(HALF_AT)) ? 'half' : 'low'
}

export interface LimitCounts {
  /** Top-level lines on the page (summarise().lines). */
  all: number
  withLimit: number
  noLimit: number
  /** spent > limit */
  over: number
  /** over + close (the board's "75% used or more" includes over) */
  atLeast75: number
  /** over + close + half */
  atLeast50: number
  /** low */
  under50: number
  /** Exclusive counts, for the bar or a filter. */
  bands: Record<LimitBand, number>
}

/** F5-1 counts. Top-level lines only (a subcategory's own limit is shown on its category page, F4-3). */
export function limitCounts(lines: readonly CategoryLine[]): LimitCounts {
  const bands: Record<LimitBand, number> = { over: 0, close: 0, half: 0, low: 0 }
  let withLimit = 0
  for (const l of lines) {
    if (!l.limit) continue
    withLimit++
    bands[limitBand(l.spent, l.limit)]++
  }
  return {
    all: lines.length,
    withLimit,
    noLimit: lines.length - withLimit,
    over: bands.over,
    atLeast75: bands.over + bands.close,
    atLeast50: bands.over + bands.close + bands.half,
    under50: bands.low,
    bands,
  }
}

/** How much of the limit is used, for sorting. A limit of 0 (old or hand-edited data only) is fully used, or endlessly when anything is spent. */
const used = (l: CategoryLine): Dec => (l.limit!.isZero() ? new D(l.spent.gt(0) ? Infinity : 1) : l.spent.div(l.limit!))
const byName = (a: CategoryLine, b: CategoryLine) => a.name.localeCompare(b.name)

/** "Categories with a limit", most used first (spent ÷ limit, ties by name). */
export function sortByLimitUse(lines: readonly CategoryLine[]): CategoryLine[] {
  return lines.filter((l) => l.limit !== null).sort((a, b) => used(b).comparedTo(used(a)) || byName(a, b))
}

/** "Categories with no limit", most spent so far first (ties by name). */
export function sortNoLimit(lines: readonly CategoryLine[]): CategoryLine[] {
  return lines.filter((l) => l.limit === null).sort((a, b) => b.spent.comparedTo(a.spent) || byName(a, b))
}

/**
 * F5-3: the limit typed is at or below what is already spent in `month` for `target` ('overall' or a category id).
 * Null when it is not (or the text is not a valid limit, or nothing is spent). `blocking` is true for a this-month-only limit.
 */
export interface BelowSpent {
  spent: Dec
  blocking: boolean
  words: string
}

/** What the Limits page shows as spent for `target` in `month`: the same summarise() figure (0 when the line is not shown). */
function spentShown(budget: BudgetData, month: string, target: string): Dec {
  const sm = summarise(budget, month)
  if (target === 'overall') return sm.spent
  for (const l of sm.lines) {
    if (l.id === target) return l.spent
    const k = l.children.find((c) => c.id === target)
    if (k) return k.spent
  }
  return ZERO()
}

export function limitBelowSpent(
  budget: BudgetData,
  target: string,
  limitText: string,
  scope: 'always' | 'month',
  month: string,
  money: (v: Dec) => string,
): BelowSpent | null {
  if (limitText.trim() === '' || validateLimit(limitText) !== null) return null
  const limit = parseNum(limitText)
  if (!limit) return null
  const spent = atLeastZero(spentShown(budget, month, target))
  if (!spent.gt(0) || limit.gt(spent)) return null
  const blocking = scope === 'month'
  return {
    spent,
    blocking,
    words: blocking ? `Enter a limit above the ${money(spent)} already spent.` : `${money(spent)} is already spent this month.`,
  }
}

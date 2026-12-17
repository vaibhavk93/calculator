import { D, type Dec } from '../engine'
import { categoryName, countsAsSpend, dayKey, entryMatches, instrumentLabel, isSettlement, searchEntries, signedAmount, type BudgetData, type BudgetExpense, type PaymentModeId } from './budget'

/**
 * The Budget Search page (boards F4-7 to F4-10): one box and four filters over every entry, all months by default.
 * Pure: it reads the entries and gives back the list, its total and the "paid with" breakdown. Nothing is stored.
 */

export type EntryType = 'spend' | 'refund' | 'income' | 'cardBill' | 'transfer'
export const ENTRY_TYPES: readonly { id: EntryType; label: string }[] = [
  { id: 'spend', label: 'Spending' },
  { id: 'refund', label: 'Refund' },
  { id: 'income', label: 'Money in' },
  { id: 'cardBill', label: 'Card bill' },
  { id: 'transfer', label: 'Transfer' },
]

/** 'any', 'today', 'week' (Monday to today), 'month' (this calendar month), or one date "YYYY-MM-DD". */
export type DayChoice = 'any' | 'today' | 'week' | 'month' | (string & {})
export type SortId = 'new' | 'old' | 'high' | 'low'
export const SORTS: readonly { id: SortId; label: string }[] = [
  { id: 'new', label: 'Newest first' },
  { id: 'old', label: 'Oldest first' },
  { id: 'high', label: 'Largest first' },
  { id: 'low', label: 'Smallest first' },
]
/** The category value that means "no category". */
export const NO_CATEGORY = '-'

export interface SearchFilters {
  /** A category id (a top-level one includes its subcategories), NO_CATEGORY, or null for any. */
  category: string | null
  mode: PaymentModeId | null
  type: EntryType | null
  day: DayChoice
  sort: SortId
}
export const NO_FILTERS: SearchFilters = { category: null, mode: null, type: null, day: 'any', sort: 'new' }

/** How many of the four filters narrow the list (the sort never does). */
export const activeCount = (f: SearchFilters): number => (f.category !== null ? 1 : 0) + (f.mode !== null ? 1 : 0) + (f.type !== null ? 1 : 0) + (f.day !== 'any' ? 1 : 0)

const typeOf = (e: BudgetExpense, t: EntryType): boolean =>
  t === 'spend' ? countsAsSpend(e) && e.refund !== true : t === 'refund' ? e.refund === true : t === 'income' ? !countsAsSpend(e) && !isSettlement(e.settlement) : e.settlement === t

/** The Monday on or before `now`, as a date key. */
export function weekStart(now: Date): string {
  const back = (now.getDay() + 6) % 7
  return dayKey(new Date(now.getFullYear(), now.getMonth(), now.getDate() - back))
}

const inDay = (date: string, day: DayChoice, now: Date): boolean => {
  if (day === 'any') return true
  const today = dayKey(now)
  if (day === 'today') return date === today
  if (day === 'week') return date >= weekStart(now) && date <= today
  if (day === 'month') return date.slice(0, 7) === today.slice(0, 7)
  return date === day
}

export interface BreakdownRow {
  key: string
  label: string
  amount: Dec
  /** Whole percent of the shown total. */
  percent: number
}

export interface SearchResult {
  entries: BudgetExpense[]
  /** Spending net of refunds; or, when the type filter is money in, card bill or transfer, the plain sum of those. */
  total: Dec
  /** Present only while a "paid with" filter is on: by card for a credit or debit card, otherwise by category. At most 3 rows plus one "and N more". */
  breakdown: BreakdownRow[] | null
}

const ranked = (e: BudgetExpense): Dec => new D(e.amount)

export function searchBudget(budget: BudgetData, query: string, f: SearchFilters, now: Date): SearchResult {
  let pool = budget.expenses.filter((e) => e.deletedAt === null)
  if (f.mode !== null) pool = pool.filter((e) => entryMatches(budget, e, { modeId: f.mode! }))
  if (f.category === NO_CATEGORY) pool = pool.filter((e) => countsAsSpend(e) && categoryName(budget, e.categoryId) === 'Uncategorised')
  else if (f.category !== null) pool = pool.filter((e) => entryMatches(budget, e, { categoryId: f.category! }))
  if (f.type !== null) pool = pool.filter((e) => typeOf(e, f.type!))
  if (f.day !== 'any') pool = pool.filter((e) => inDay(e.date, f.day, now))
  const found = searchEntries(budget, pool, query)
  // The store keeps the newest entry first; a stable sort by date keeps entries of one day in that order.
  const byDate = (a: BudgetExpense, b: BudgetExpense) => (a.date === b.date ? 0 : a.date < b.date ? 1 : -1)
  const entries =
    f.sort === 'old' ? [...found].sort((a, b) => -byDate(a, b))
    : f.sort === 'high' ? [...found].sort((a, b) => ranked(b).cmp(ranked(a)))
    : f.sort === 'low' ? [...found].sort((a, b) => ranked(a).cmp(ranked(b)))
    : [...found].sort(byDate)

  const plainSum = f.type === 'income' || f.type === 'cardBill' || f.type === 'transfer'
  const total = (plainSum ? entries : entries.filter(countsAsSpend)).reduce((t, e) => t.plus(plainSum ? new D(e.amount) : signedAmount(e)), new D(0))
  return { entries, total, breakdown: f.mode === null ? null : breakdownOf(budget, entries.filter(countsAsSpend), f.mode === 'credit' || f.mode === 'debit') }
}

function breakdownOf(budget: BudgetData, spend: BudgetExpense[], byCard: boolean): BreakdownRow[] | null {
  const sums = new Map<string, { label: string; amount: Dec }>()
  for (const e of spend) {
    let key: string
    let label: string
    if (byCard) {
      const inst = e.instrumentId === null ? undefined : budget.instruments.find((i) => i.id === e.instrumentId)
      key = inst?.id ?? '-'
      label = inst ? instrumentLabel(inst) : 'No card'
    } else {
      key = e.categoryId ?? '-'
      label = categoryName(budget, e.categoryId)
    }
    const row = sums.get(key)
    sums.set(key, { label, amount: (row?.amount ?? new D(0)).plus(signedAmount(e)) })
  }
  const rows = [...sums.entries()].map(([key, v]) => ({ key, ...v })).filter((r) => r.amount.gt(0)).sort((a, b) => b.amount.cmp(a.amount))
  const sum = rows.reduce((t, r) => t.plus(r.amount), new D(0))
  if (rows.length === 0 || !sum.gt(0)) return null
  const pct = (a: Dec) => Math.round(a.div(sum).times(100).toNumber())
  // Three rows, then the rest folded into one: "Transport and 2 more" (a single left over is shown as itself).
  const shown = rows.length === 4 ? rows : rows.slice(0, 3)
  const rest = rows.length === 4 ? [] : rows.slice(3)
  const out = shown.map((r) => ({ key: r.key, label: r.label, amount: r.amount, percent: pct(r.amount) }))
  if (rest.length === 0) return out
  const restSum = rest.reduce((t, r) => t.plus(r.amount), new D(0))
  return [...out, { key: '…', label: `${rest[0]!.label} and ${rest.length - 1} more`, amount: restSum, percent: pct(restSum) }]
}

import { describe, expect, it } from 'vitest'
import type { BudgetData, BudgetExpense } from './budget'
import { NO_CATEGORY, NO_FILTERS, activeCount, searchBudget, weekStart, type SearchFilters } from './budgetSearch'

const NOW = new Date(2026, 11, 18) // Fri 18 Dec 2026
let n = 0
const e = (date: string, amount: string, extra: Partial<BudgetExpense> = {}): BudgetExpense =>
  ({ id: `e${n++}`, date, amount, categoryId: null, mode: null, instrumentId: null, note: '', deletedAt: null, ...extra }) as BudgetExpense
const inst = (id: string, name: string, kind: string, last4 = '') => ({ id, name, kind, network: null, bank: '', last4, rewardNote: '', deletedAt: null })
const cat = (id: string, name: string, parentId: string | null = null) => ({ id, name, parentId, deletedAt: null })
const budget = {
  categories: [cat('food', 'Food'), cat('groc', 'Groceries'), cat('trans', 'Transport'), cat('shop', 'Shopping'), cat('fast', 'Fast food', 'food')],
  instruments: [inst('hdfc', 'HDFC', 'debit', '4412'), inst('tata', 'Tata Neo', 'credit'), inst('axis', 'Axis', 'credit')],
  expenses: [
    e('2026-12-18', '640', { note: 'Swiggy', categoryId: 'food', mode: 'upi', instrumentId: 'hdfc' }),
    e('2026-12-18', '1200', { note: 'Blinkit', categoryId: 'groc', mode: 'upi', instrumentId: 'hdfc' }),
    e('2026-12-12', '2000', { note: 'Zomato', categoryId: 'food', mode: 'credit', instrumentId: 'axis' }),
    e('2026-12-02', '520', { note: 'Swiggy', categoryId: 'fast', mode: 'credit', instrumentId: 'tata' }),
    e('2026-11-28', '410', { note: 'Swiggy', categoryId: 'food', mode: 'upi' }),
    e('2026-12-17', '300', { note: 'Returned', categoryId: 'food', mode: 'upi', refund: true }),
    e('2026-12-01', '45000', { note: 'Salary', income: true }),
    e('2026-12-05', '8000', { settlement: 'cardBill', instrumentId: 'tata' }),
    e('2026-12-10', '99', { note: 'Gone', categoryId: 'food', deletedAt: 5 }),
    e('2026-12-09', '75', { note: 'Chai' }),
  ],
} as unknown as BudgetData
const f = (x: Partial<SearchFilters>): SearchFilters => ({ ...NO_FILTERS, ...x })
const run = (q: string, x: Partial<SearchFilters> = {}) => searchBudget(budget, q, f(x), NOW)

describe('searchBudget', () => {
  it('searches every month by default, newest first, and ignores deleted entries', () => {
    const r = run('')
    expect(r.entries).toHaveLength(9)
    expect(r.entries.map((x) => x.date)).toEqual([...r.entries.map((x) => x.date)].sort().reverse())
    expect(r.entries.some((x) => x.note === 'Gone')).toBe(false)
  })
  it('a word and a category narrow together (board F4-7: 3 Swiggy entries)', () => {
    const r = run('swiggy', { category: 'food' })
    expect(r.entries).toHaveLength(3)
    expect(r.total.toFixed()).toBe('1570')
  })
  it('a top-level category includes its subcategories', () => expect(run('', { category: 'food', type: 'spend' }).entries.map((x) => x.note).sort()).toEqual(['Swiggy', 'Swiggy', 'Swiggy', 'Zomato']))
  it('Uncategorised finds spending with no category and never money in', () => expect(run('', { category: NO_CATEGORY }).entries.map((x) => x.note)).toEqual(['Chai']))
  it('paid with UPI lists by category, biggest first, with whole percents', () => {
    const r = run('', { mode: 'upi', type: 'spend' })
    expect(r.entries).toHaveLength(3)
    expect(r.breakdown!.map((b) => [b.label, b.percent])).toEqual([['Groceries', 53], ['Food', 47]])
  })
  it('paid with a credit card lists by card (board F4-7c)', () => {
    const r = run('', { mode: 'credit' })
    expect(r.breakdown!.map((b) => [b.label, b.percent])).toEqual([['Axis', 79], ['Tata Neo', 21]])
    expect(r.total.toFixed()).toBe('2520')
  })
  it('folds the fourth row onward into "X and N more"', () => {
    const b = { ...budget, expenses: ['food', 'groc', 'trans', 'shop', 'fast'].map((c, i) => e('2026-12-18', String(1000 - i * 100), { categoryId: c, mode: 'upi' })) } as BudgetData
    const rows = searchBudget(b, '', f({ mode: 'upi' }), NOW).breakdown!
    expect(rows).toHaveLength(4)
    expect(rows[3]!.label).toBe('Shopping and 1 more')
  })
  it('no breakdown without a paid-with filter', () => expect(run('').breakdown).toBeNull())
  it('type filters tell spending, refund, money in and settlements apart', () => {
    expect(run('', { type: 'refund' }).entries.map((x) => x.note)).toEqual(['Returned'])
    expect(run('', { type: 'income' }).entries.map((x) => x.note)).toEqual(['Salary'])
    expect(run('', { type: 'income' }).total.toFixed()).toBe('45000')
    expect(run('', { type: 'cardBill' }).entries).toHaveLength(1)
    expect(run('', { type: 'transfer' }).entries).toHaveLength(0)
    expect(run('', { type: 'spend' }).entries.every((x) => !x.refund && !x.income && !x.settlement)).toBe(true)
  })
  it('day filters: today, this week (Monday on), this month, one date', () => {
    expect(weekStart(NOW)).toBe('2026-12-14')
    expect(run('', { day: 'today' }).entries).toHaveLength(2)
    expect(run('', { day: 'week' }).entries).toHaveLength(3)
    expect(run('', { day: 'month' }).entries.every((x) => x.date.startsWith('2026-12'))).toBe(true)
    expect(run('', { day: '2026-11-28' }).entries).toHaveLength(1)
  })
  it('sorts: oldest, largest, smallest', () => {
    expect(run('', { sort: 'old' }).entries[0]!.date).toBe('2026-11-28')
    expect(run('', { sort: 'high' }).entries[0]!.note).toBe('Salary')
    expect(run('', { sort: 'low' }).entries[0]!.note).toBe('Chai')
  })
  it('says nothing found as an empty list', () => expect(run('pizza', { category: 'food' }).entries).toEqual([]))
  it('counts the narrowing filters but not the sort', () => {
    expect(activeCount(NO_FILTERS)).toBe(0)
    expect(activeCount(f({ category: 'food', day: 'month', sort: 'old' }))).toBe(2)
  })
})

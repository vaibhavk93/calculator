import { describe, expect, it } from 'vitest'
import { D } from '../engine'
import type { BudgetData, BudgetExpense } from './budget'
import { dayNames, entryMoves, fairShare, limitTrack, topDays } from './summaryView'

const e = (id: string, date: string, amount: string, o: Partial<BudgetExpense> = {}): BudgetExpense =>
  ({ id, date, amount, categoryId: null, mode: null, instrumentId: null, note: '', deletedAt: null, ...o }) as BudgetExpense
const cat = (id: string, name: string, limit: string | null = null) => ({ id, name, parentId: null, limit, deletedAt: null, createdAt: 0 }) as unknown as BudgetData['categories'][number]
const B = (expenses: BudgetExpense[], categories: BudgetData['categories'] = []): BudgetData =>
  ({ overall: null, categories, instruments: [{ id: 'hdfc', name: 'HDFC', kind: 'credit', network: null, bank: '', last4: '4412', rewardNote: '', statementDay: 18, dueDay: 5, deletedAt: null }], expenses }) as unknown as BudgetData
const f = { money: (v: { toFixed: () => string }) => `₹${v.toFixed()}`, date: (k: string) => k, month: (k: string) => k }

describe('topDays', () => {
  it('ranks days by what they cost and names the two biggest entries', () => {
    const d = topDays(B([]), [e('a', '2026-12-18', '9000', { note: 'Nykaa' }), e('b', '2026-12-18', '1200', { note: 'Blinkit' }), e('c', '2026-12-18', '5'), e('d', '2026-12-12', '4300', { note: 'Rent' })], 3)
    expect(d.map((x) => [x.date, x.total.toFixed(), x.count])).toEqual([['2026-12-18', '10205', 3], ['2026-12-12', '4300', 1]])
    expect(d[0]!.names).toEqual(['Nykaa', 'Blinkit'])
    expect(dayNames(d[0]!)).toBe('Nykaa and 2 more')
    expect(dayNames(d[1]!)).toBe('Rent')
  })
  it('leaves out money in and card bills, and lets a refund lower its day', () => {
    const d = topDays(B([]), [e('a', '2026-12-18', '500', { income: true }), e('b', '2026-12-18', '900', { settlement: 'cardBill' }), e('c', '2026-12-17', '300'), e('d', '2026-12-17', '100', { refund: true })], 5)
    expect(d.map((x) => [x.date, x.total.toFixed()])).toEqual([['2026-12-17', '200']])
  })
})

describe('fairShare', () => {
  it('is the limit spread evenly up to today, for this month only', () => {
    expect(fairShare(new D(31000), '2026-12', new Date(2026, 11, 18))?.toFixed()).toBe('18000')
    expect(fairShare(new D(31000), '2026-11', new Date(2026, 11, 18))).toBeNull()
    expect(fairShare(null, '2026-12', new Date(2026, 11, 18))).toBeNull()
  })
})

describe('limitTrack', () => {
  it('ends a quarter past the limit, so the tick sits at 80%', () => {
    const t = limitTrack(new D(8100), new D(8000))
    expect(t.ceiling.toFixed()).toBe('10000')
    expect(t.tickPct).toBe(80)
    expect(t.fillPct).toBe(81)
  })
  it('stretches to the spend when that is past the quarter', () => {
    const t = limitTrack(new D(20000), new D(8000))
    expect(t.ceiling.toFixed()).toBe('20000')
    expect(t.fillPct).toBe(100)
  })
})

describe('entryMoves', () => {
  it('says what a card purchase adds to and how its category stands', () => {
    const food = cat('food', 'Food', '8000')
    const x = e('x', '2026-12-10', '9000', { categoryId: 'food', mode: 'credit', instrumentId: 'hdfc' })
    const m = entryMoves(B([x], [food]), x, '2026-12-18', f)
    expect(m.lines[0]).toBe('Counts ₹9000 in 2026-12 and in Food')
    expect(m.lines[1]).toContain('over its limit')
    expect(m.lines[2]).toMatch(/bill/)
    expect(m.ifDeleted).toContain('go down by ₹9000')
  })
  it('names the right bill for a card charge in the open cycle, the cycle that closed last, and an older one', () => {
    // Statement day 18, today 18 Dec (the bill closes at the end of the 18th): the last bill covers 19 Oct to 18 Nov.
    const card = (id: string, date: string) => e(id, date, '100', { mode: 'credit', instrumentId: 'hdfc' })
    const open = card('o', '2026-12-01')
    const last = card('l', '2026-11-01')
    const old = card('d', '2026-09-02')
    const data = B([open, last, old])
    expect(entryMoves(data, open, '2026-12-18', f).lines.at(-1)).toMatch(/^Adds to the next bill of /)
    expect(entryMoves(data, last, '2026-12-18', f).lines.at(-1)).toMatch(/^Is part of the bill of .* that closed 2026-11-18, due 2026-12-05$/)
    expect(entryMoves(data, old, '2026-12-18', f).lines.at(-1)).toMatch(/^Was on an earlier bill of /)
  })
  it('says a card bill payment and money in are not spending', () => {
    const p = e('p', '2026-12-10', '5000', { settlement: 'cardBill', instrumentId: 'hdfc' })
    expect(entryMoves(B([p]), p, '2026-12-18', f).lines).toContain('Not counted as spending')
    const i = e('i', '2026-12-10', '5000', { income: true })
    expect(entryMoves(B([i]), i, '2026-12-18', f).lines[0]).toContain('not counted as spending')
  })
})

import { describe, expect, it } from 'vitest'
import { D } from '../engine'
import type { BudgetExpense } from './budget'
import { dayGroups, dayLabel, homeFigures, homeGap, limitsSummary, monthStrip } from './budgetHome'

const e = (date: string, amount: string, extra: Partial<BudgetExpense> = {}): BudgetExpense =>
  ({ id: `${date}-${amount}-${extra.note ?? ''}`, date, amount, categoryId: null, mode: null, instrumentId: null, note: '', deletedAt: null, ...extra }) as BudgetExpense
const NOW = new Date(2026, 11, 18)
const money = (v: { toFixed: () => string }) => `₹${v.toFixed()}`

describe('dayGroups', () => {
  it('groups by day, keeps order, totals plain spending only', () => {
    const g = dayGroups([e('2026-12-18', '640'), e('2026-12-18', '1200', { refund: true }), e('2026-12-17', '45000', { income: true }), e('2026-12-17', '28000')])
    expect(g.map((x) => [x.date, x.entries.length, x.spent.toFixed()])).toEqual([['2026-12-18', 2, '640'], ['2026-12-17', 2, '28000']])
  })
  it('stops after `upTo` entries, at the end of a day', () => {
    const g = dayGroups([e('2026-12-18', '1'), e('2026-12-18', '2', { note: 'b' }), e('2026-12-17', '3'), e('2026-12-16', '4')], 2)
    expect(g.map((x) => x.date)).toEqual(['2026-12-18'])
    expect(dayGroups([e('2026-12-18', '1'), e('2026-12-17', '3')], 1)).toHaveLength(1)
  })
  it('is empty for no entries', () => expect(dayGroups([])).toEqual([]))
  it('says whether a day has spending, and keeps the plain sum of every kind for a filtered list', () => {
    const g = dayGroups([e('2026-12-18', '45000', { income: true }), e('2026-12-17', '300', { refund: true }), e('2026-12-16', '5000', { settlement: 'cardBill' }), e('2026-12-16', '2000', { settlement: 'cardBill', note: 'b' }), e('2026-12-15', '90')])
    expect(g.map((x) => [x.date, x.spends, x.sum.toFixed()])).toEqual([['2026-12-18', false, '45000'], ['2026-12-17', false, '300'], ['2026-12-16', false, '7000'], ['2026-12-15', true, '90']])
  })
})

describe('dayLabel', () => {
  it('says Today, Yesterday, then the day and month', () => {
    expect(dayLabel('2026-12-18', NOW)).toBe('Today')
    expect(dayLabel('2026-12-17', NOW)).toBe('Yesterday')
    expect(dayLabel('2026-12-15', NOW)).toMatch(/15/)
    expect(dayLabel('2026-12-15', NOW)).toMatch(/Dec/)
  })
  it('knows yesterday across a month edge', () => expect(dayLabel('2026-11-30', new Date(2026, 11, 1))).toBe('Yesterday'))
  it('says Tomorrow for the next day, also across a month edge', () => {
    expect(dayLabel('2026-12-19', NOW)).toBe('Tomorrow')
    expect(dayLabel('2027-01-01', new Date(2026, 11, 31))).toBe('Tomorrow')
  })
})

describe('homeGap (F3-5)', () => {
  it('matches the board: last entry 5 Dec, today 18 Dec', () => {
    const g = homeGap([e('2026-12-05', '2000'), e('2026-12-04', '1300'), e('2026-12-03', '3100')], '2026-12', NOW)!
    expect(g.quiet).toEqual(['2026-12-18', '2026-12-17', '2026-12-16'])
    expect(g.more).toBe(10)
    expect(g.moreFrom).toBe('2026-12-06')
    expect(g.daysWithEntries).toBe(3)
    expect(g.gone).toBe(18)
  })
  it('is null with an entry in the last three days, in another month, or with no entries', () => {
    expect(homeGap([e('2026-12-16', '5')], '2026-12', NOW)).toBeNull()
    expect(homeGap([e('2026-11-01', '5')], '2026-11', NOW)).toBeNull()
    expect(homeGap([], '2026-12', NOW)).toBeNull()
  })
  it('ignores an entry dated tomorrow: the quiet days still show, counted from the latest entry up to today', () => {
    const g = homeGap([e('2026-12-19', '500'), e('2026-12-05', '2000')], '2026-12', NOW)!
    expect(g.quiet).toEqual(['2026-12-18', '2026-12-17', '2026-12-16'])
    expect(g.moreFrom).toBe('2026-12-06')
    expect(g.daysWithEntries).toBe(1)
    expect(homeGap([e('2026-12-19', '500')], '2026-12', NOW)).toBeNull()
  })
  it('three quiet days exactly: no "more" row', () => {
    const g = homeGap([e('2026-12-15', '5')], '2026-12', NOW)!
    expect(g.more).toBe(0)
    expect(g.moreFrom).toBeNull()
  })
})

describe('monthStrip (F3-8)', () => {
  it('marks spent days, quiet days, today and the days to come', () => {
    const s = monthStrip([e('2026-12-02', '5'), e('2026-12-18', '7')], '2026-12', NOW)
    expect(s).toHaveLength(31)
    expect(s[0]).toBe('quiet')
    expect(s[1]).toBe('spent')
    expect(s[17]).toBe('today')
    expect(s[18]).toBe('future')
  })
  it('a past month has no today and no future; a later month is all to come', () => {
    expect(monthStrip([], '2026-11', NOW).every((d) => d === 'quiet')).toBe(true)
    expect(monthStrip([], '2027-01', NOW).every((d) => d === 'future')).toBe(true)
  })
})

describe('homeFigures', () => {
  const base = { month: '2026-12', now: NOW, entryCount: 4, gap: null, money }
  const pace = (left: number, days = 14) => ({ perDay: new D(left).div(days), days })
  it('settled', () => {
    const f = homeFigures({ ...base, spent: new D(20100), limit: new D(60000), left: new D(39900) }, pace(39900))
    expect(f.label).toBe('Spent of limit')
    expect(f.progress).toBe('18 of 31')
    expect(f.sub).toBe('₹39900 left, ₹2850 a day for the 14 days left')
  })
  it('over the limit', () => {
    const f = homeFigures({ ...base, spent: new D(63400), limit: new D(60000), left: new D(-3400) }, null)
    expect(f.over).toBe(true)
    expect(f.label).toBe('Over the limit by ₹3400')
    expect(f.sub).toBe('Nothing left to spend · 13 days to go')
  })
  it('no limit', () => {
    const f = homeFigures({ ...base, spent: new D(20100), limit: null, left: null }, null)
    expect(f).toMatchObject({ label: 'Spent so far', sub: 'No limit set', over: false })
  })
  it('nothing yet spreads the limit evenly', () => {
    const f = homeFigures({ ...base, now: new Date(2026, 11, 1), entryCount: 0, spent: new D(0), limit: new D(60000), left: new D(60000) }, pace(60000, 31))
    expect(f.sub).toBe('₹1935 a day if you spread it evenly')
    expect(f.progress).toBe('1 of 31')
  })
  it('last day says so', () => {
    const f = homeFigures({ ...base, now: new Date(2026, 11, 31), spent: new D(55800), limit: new D(60000), left: new D(4200) }, pace(4200, 1))
    expect(f.sub).toBe('₹4200 left, last day of the month')
  })
  it('after a gap counts days', () => {
    const gap = { quiet: [], more: 10, moreFrom: '2026-12-06', daysWithEntries: 3, gone: 18 }
    const f = homeFigures({ ...base, gap, spent: new D(6400), limit: new D(60000), left: new D(53600) }, pace(53600))
    expect(f.sub).toBe('Across 3 days of the 18 gone by')
  })
  it('a past month has no day count and no pace', () => {
    const f = homeFigures({ ...base, month: '2026-11', spent: new D(100), limit: new D(500), left: new D(400) }, null)
    expect(f.progress).toBeNull()
    expect(f.sub).toBe('₹400 left')
  })
})

describe('limitsSummary', () => {
  const line = (spent: number, limit: number | null) => ({ spent: new D(spent), limit: limit === null ? null : new D(limit), children: [] }) as never
  it('counts over first, then close, then within', () => {
    expect(limitsSummary([line(8100, 8000), line(100, 500)], null)).toBe('1 over its limit')
    expect(limitsSummary([line(9000, 10000)], null)).toBe('1 close to its limit')
    expect(limitsSummary([line(100, 500), line(5, 50)], null)).toBe('2 limits, all within')
    expect(limitsSummary([line(100, null)], null)).toBe('None set')
  })
})

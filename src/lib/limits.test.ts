import { describe, expect, it } from 'vitest'
import { D } from '../engine'
import { limitState, needsAttention, summarise, type BudgetCategory, type BudgetData, type BudgetExpense, type CategoryLine } from './budget'
import {
  LIMIT_MARKS,
  categoryLimitChips,
  lastMonthSuggestion,
  limitBand,
  limitBelowSpent,
  limitCounts,
  roundUpTo,
  sortByLimitUse,
  sortNoLimit,
  usualSpendByCategory,
  usualSpendOverall,
} from './limits'

/** R1-8 (design: docs/budget/r1-phase3-limits-notifications-design.md). Numbers are the boards' (F1-2b, F5-1, F5-2, F5-3). */

const cat = (id: string, name: string, o: Partial<BudgetCategory> = {}): BudgetCategory => ({ id, name, limit: null, parentId: null, deletedAt: null, ...o })
let n = 0
const ex = (categoryId: string | null, date: string, amount: string, o: Partial<BudgetExpense> = {}): BudgetExpense => ({
  id: `e${++n}`, date, amount, categoryId, mode: null, instrumentId: null, note: '', deletedAt: null, ...o,
})
const budget = (categories: BudgetCategory[], expenses: BudgetExpense[], o: Partial<BudgetData> = {}): BudgetData => ({ overall: null, categories, instruments: [], expenses, ...o })
const s = (v: { toFixed: () => string } | null | undefined) => v?.toFixed() ?? null
const money = (v: { toFixed: (n?: number) => string }) => `₹${v.toFixed()}`

/** Board F1-2b and F5-1: Transport Sep 1,700, Oct 2,400, Nov 1,400; December so far 1,100. */
const transport = () =>
  budget([cat('tr', 'Transport')], [ex('tr', '2026-09-10', '1700'), ex('tr', '2026-10-10', '2400'), ex('tr', '2026-11-10', '1400'), ex('tr', '2026-12-03', '1100')])

describe('roundUpTo', () => {
  it('rounds up to the step, keeps a multiple, gives 0 for 0 or less (test 1)', () => {
    expect(s(roundUpTo(new D('1833.33'), 500))).toBe('2000')
    expect(s(roundUpTo(new D('1500'), 500))).toBe('1500')
    expect(s(roundUpTo(new D('0.01'), 500))).toBe('500')
    expect(s(roundUpTo(new D(0), 500))).toBe('0')
    expect(s(roundUpTo(new D(-5), 500))).toBe('0')
    expect(s(roundUpTo(new D('99999999.99'), 500))).toBe('100000000')
    expect(s(roundUpTo(new D('1833.33'), 100))).toBe('1900')
    // Exact: 0.1 + 0.2 in floats is 0.30000000000000004; here it stays 0.3 and rounds to one step.
    expect(s(roundUpTo(new D('0.1').plus('0.2'), 100))).toBe('100')
    expect(s(roundUpTo(new D('1000.000000000001'), 500))).toBe('1500')
  })
  it('the bar marks are four equal quarters', () => {
    expect([...LIMIT_MARKS]).toEqual([0.25, 0.5, 0.75, 1])
  })
})

describe('usual spend (gap 16)', () => {
  it('board F1-2b / F5-1 Transport: average 1,833.33, shows 1,900, sets 2,000, chips 1,400 / 1,900 / 2,400 (test 2)', () => {
    const u = usualSpendByCategory(transport(), '2026-12').get('tr')!
    expect(u.counted).toBe(3)
    expect(u.months.map((m) => [m.month, s(m.spent), m.counted])).toEqual([['2026-09', '1700', true], ['2026-10', '2400', true], ['2026-11', '1400', true]])
    expect(u.average.toFixed(2)).toBe('1833.33')
    expect(s(u.shown)).toBe('1900')
    expect(s(u.suggested)).toBe('2000')
    expect(categoryLimitChips(u).map(s)).toEqual(['1400', '1900', '2400'])
  })

  it('boards F5-1 Bills and F5-2 Food and Shopping (test 3)', () => {
    const b = budget(
      [cat('bills', 'Bills'), cat('food', 'Food'), cat('shop', 'Shopping')],
      [
        ex('bills', '2026-09-05', '3000'), ex('bills', '2026-10-05', '3350'), ex('bills', '2026-11-05', '3700'),
        ex('food', '2026-09-05', '7400'), ex('food', '2026-10-05', '7400'), ex('food', '2026-11-05', '7400'),
        ex('shop', '2026-09-05', '9100'), ex('shop', '2026-10-05', '9100'), ex('shop', '2026-11-05', '9100'),
      ],
    )
    const u = usualSpendByCategory(b, '2026-12')
    expect([s(u.get('bills')!.average), s(u.get('bills')!.shown), s(u.get('bills')!.suggested)]).toEqual(['3350', '3400', '3500'])
    expect(s(u.get('food')!.suggested)).toBe('7500')
    expect(s(u.get('shop')!.suggested)).toBe('9500')
  })

  it('the viewed month never counts; viewing November uses August to October (test 4)', () => {
    const b = transport()
    const before = usualSpendByCategory(b, '2026-12').get('tr')!
    b.expenses.push(ex('tr', '2026-12-20', '50000'))
    expect(s(usualSpendByCategory(b, '2026-12').get('tr')!.average)).toBe(s(before.average))
    const nov = usualSpendByCategory(b, '2026-11').get('tr')!
    expect(nov.months.map((m) => m.month)).toEqual(['2026-08', '2026-09', '2026-10'])
    // August is before the first entry (September), so it does not count.
    expect(nov.counted).toBe(2)
    expect(s(nov.average)).toBe('2050')
  })

  it('a new category averages only from its first month; one started in September counts zeros (test 5)', () => {
    const late = usualSpendByCategory(budget([cat('a', 'A')], [ex('a', '2026-11-02', '900')]), '2026-12').get('a')!
    expect(late.counted).toBe(1)
    expect(s(late.average)).toBe('900')
    expect(late.months.map((m) => m.counted)).toEqual([false, false, true])
    const early = usualSpendByCategory(budget([cat('a', 'A')], [ex('a', '2026-09-02', '900')]), '2026-12').get('a')!
    expect(early.counted).toBe(3)
    expect(s(early.average)).toBe('300')
    expect(s(early.suggested)).toBe('500')
  })

  it('no spending gives no suggestion; a counted month that nets to 0 gives none either (test 6)', () => {
    expect(usualSpendByCategory(budget([cat('a', 'A')], []), '2026-12').has('a')).toBe(false)
    expect(usualSpendOverall(budget([cat('a', 'A')], []), '2026-12')).toBeNull()
    const netZero = budget([cat('a', 'A')], [ex('a', '2026-11-02', '900'), ex('a', '2026-11-05', '900', { refund: true })])
    expect(usualSpendByCategory(netZero, '2026-12').has('a')).toBe(false)
    expect(usualSpendOverall(netZero, '2026-12')).toBeNull()
  })

  it('a month of refunds only is clamped to 0 and still counted', () => {
    const b = budget([cat('a', 'A')], [ex('a', '2026-09-02', '900'), ex('a', '2026-10-02', '300', { refund: true }), ex('a', '2026-11-02', '600')])
    const u = usualSpendByCategory(b, '2026-12').get('a')!
    expect(u.months.map((m) => s(m.spent))).toEqual(['900', '0', '600'])
    expect(s(u.average)).toBe('500')
  })

  it('subcategories roll into the parent and have their own; deleted entries, card bills, transfers and money in change nothing (test 7)', () => {
    const cats = [cat('food', 'Food'), cat('del', 'Delivery', { parentId: 'food' })]
    const base = [ex('food', '2026-11-02', '1000'), ex('del', '2026-11-03', '500')]
    const noise = [
      ex('food', '2026-11-04', '7000', { deletedAt: 1 }),
      ex(null, '2026-11-05', '9000', { settlement: 'cardBill' }),
      ex(null, '2026-11-06', '9000', { settlement: 'transfer' }),
      ex(null, '2026-11-07', '9000', { income: true }),
      ex('food', '2026-09-01', '7000', { deletedAt: 1 }),
    ]
    const clean = usualSpendByCategory(budget(cats, base), '2026-12')
    const noisy = usualSpendByCategory(budget(cats, [...base, ...noise]), '2026-12')
    expect(s(clean.get('food')!.average)).toBe('1500')
    expect(s(clean.get('del')!.average)).toBe('500')
    expect(s(noisy.get('food')!.average)).toBe('1500')
    expect(noisy.get('food')!.counted).toBe(1)
    expect(s(noisy.get('del')!.average)).toBe('500')
    expect(s(usualSpendOverall(budget(cats, [...base, ...noise]), '2026-12')!.average)).toBe('1500')
  })

  it('a category limited to some months skips the months it was not used in (test 8)', () => {
    const b = budget([cat('fest', 'Festival', { months: ['2026-10', '2026-11'] })], [ex('fest', '2026-10-05', '4000'), ex('fest', '2026-11-05', '2000'), ex(null, '2026-08-01', '10')])
    const u = usualSpendByCategory(b, '2026-12').get('fest')!
    expect(u.months.map((m) => m.counted)).toEqual([false, true, true])
    expect(s(u.average)).toBe('3000')
    const nov = usualSpendByCategory(b, '2026-11').get('fest')!
    // Viewing November: September is inactive with no spend, October counts.
    expect(nov.counted).toBe(1)
  })

  it('over ₹10 crore the suggestion is null (test 9)', () => {
    const b = budget([cat('a', 'A')], ['09', '10', '11'].flatMap((m) => [ex('a', `2026-${m}-02`, '100000000'), ex('a', `2026-${m}-03`, '500')]))
    const u = usualSpendByCategory(b, '2026-12').get('a')!
    expect(s(u.average)).toBe('100000500')
    expect(u.suggested).toBeNull()
    expect(usualSpendOverall(b, '2026-12')!.suggested).toBeNull()
  })

  it('crore amounts average and round exactly (test 17)', () => {
    const b = budget([cat('a', 'A')], ['09', '10', '11'].map((m) => ex('a', `2026-${m}-02`, '19999999.99')))
    const u = usualSpendByCategory(b, '2026-12').get('a')!
    expect(s(u.average)).toBe('19999999.99')
    expect(s(u.shown)).toBe('20000000')
    expect(s(u.suggested)).toBe('20000000')
  })

  it('renamed keeps history; a deleted category is left out; moved entries follow their category', () => {
    const b = budget([cat('a', 'Renamed'), cat('old', 'Old', { deletedAt: 1 }), cat('new', 'Old')], [ex('a', '2026-11-02', '900'), ex('old', '2026-11-02', '700')])
    const u = usualSpendByCategory(b, '2026-12')
    expect(s(u.get('a')!.average)).toBe('900')
    expect(u.has('old')).toBe(false)
    expect(u.has('new')).toBe(false)
  })
})

describe('review fixes: entries on a deleted subcategory', () => {
  it('do not set the parent\'s first month (they count as Uncategorised, not under the parent)', () => {
    const b = budget(
      [cat('food', 'Food'), cat('dlv', 'Delivery', { parentId: 'food', deletedAt: 1 })],
      [ex('dlv', '2026-09-10', '900'), ex('food', '2026-11-10', '3000')],
    )
    const u = usualSpendByCategory(b, '2026-12').get('food')!
    expect(u.counted).toBe(1)
    expect(s(u.average)).toBe('3000')
    expect(s(u.suggested)).toBe('3000')
    expect(usualSpendByCategory(b, '2026-12').has('dlv')).toBe(false)
  })
  it('a live subcategory still sets its parent\'s first month', () => {
    const b = budget([cat('food', 'Food'), cat('dlv', 'Delivery', { parentId: 'food' })], [ex('dlv', '2026-09-10', '900'), ex('food', '2026-11-10', '3000')])
    const u = usualSpendByCategory(b, '2026-12').get('food')!
    expect(u.counted).toBe(3)
    expect(s(u.average)).toBe('1300')
  })
  it('limitBelowSpent uses the spent figure the Limits page shows (summarise), not the deleted subcategory\'s', () => {
    const b = budget(
      [cat('food', 'Food'), cat('dlv', 'Delivery', { parentId: 'food', deletedAt: 1 })],
      [ex('food', '2026-12-02', '100'), ex('dlv', '2026-12-03', '500')],
    )
    expect(summarise(b, '2026-12').lines.find((l) => l.id === 'food')!.spent.toFixed()).toBe('100')
    expect(limitBelowSpent(b, 'food', '550', 'month', '2026-12', money)).toBeNull()
    expect(limitBelowSpent(b, 'food', '100', 'month', '2026-12', money)?.spent.toFixed()).toBe('100')
    expect(limitBelowSpent(b, 'overall', '600', 'month', '2026-12', money)?.spent.toFixed()).toBe('600')
  })
})

describe('lastMonthSuggestion (F5-2, C1)', () => {
  it('November ₹52,400 suggests ₹52,500; nothing last month gives null (test 10)', () => {
    const b = budget([cat('a', 'A')], [ex('a', '2026-11-02', '52400'), ex('a', '2026-10-02', '99999')])
    expect(lastMonthSuggestion(b, '2026-12')).toEqual({ lastMonth: '2026-11', spent: new D('52400'), suggested: new D('52500') })
    expect(lastMonthSuggestion(b, '2027-01')).toBeNull()
  })
})

describe('categoryLimitChips', () => {
  it('equal months give one chip; a zero month is left out; ascending and distinct (test 11)', () => {
    const eq = usualSpendByCategory(budget([cat('a', 'A')], ['09', '10', '11'].map((m) => ex('a', `2026-${m}-02`, '1200'))), '2026-12').get('a')!
    expect(categoryLimitChips(eq).map(s)).toEqual(['1200'])
    const gap = usualSpendByCategory(budget([cat('a', 'A')], [ex('a', '2026-09-02', '1000'), ex('a', '2026-11-02', '2950')]), '2026-12').get('a')!
    // Average 1,316.67 -> 1,400; min 1,000 (October's 0 left out); max 2,950 -> 3,000.
    expect(categoryLimitChips(gap).map(s)).toEqual(['1000', '1400', '3000'])
  })
})

describe('limitBand', () => {
  const pairs: [string, string][] = [
    ['4999.99', '10000'], ['5000', '10000'], ['7499.99', '10000'], ['7500', '10000'], ['10000', '10000'], ['10000.01', '10000'],
    ['0', '10000'], ['0', '0'], ['0.01', '0'], ['74.99', '100'], ['75', '100'],
  ]
  it('boundaries at 49.99%, 50%, 74.99%, 75%, 100%, 100.01% (test 12)', () => {
    expect(pairs.slice(0, 6).map(([a, b]) => limitBand(new D(a), new D(b)))).toEqual(['low', 'half', 'half', 'close', 'close', 'over'])
  })
  it('agrees with limitState everywhere', () => {
    for (const [a, b] of pairs) {
      const band = limitBand(new D(a), new D(b))
      const state = limitState(new D(a), new D(b))
      if (state === 'over') expect(band).toBe('over')
      else if (state === 'close' || state === 'reached') expect(band).toBe('close')
      else expect(['half', 'low']).toContain(band)
    }
    // A stored limit of "0": nothing spent is close (limitState says reached), anything spent is over.
    expect(limitBand(new D(0), new D(0))).toBe('close')
    expect(limitBand(new D('0.01'), new D(0))).toBe('over')
  })
})

/** Board F5-1: Food 8,100 of 8,000, Shopping 9,000 of 10,000, Groceries 1,200 of 6,000, four categories with no limit. */
const f51 = () =>
  budget(
    [
      cat('food', 'Food', { limit: '8000' }), cat('shop', 'Shopping', { limit: '10000' }), cat('groc', 'Groceries', { limit: '6000' }),
      cat('tr', 'Transport'), cat('bills', 'Bills'), cat('health', 'Health'), cat('travel', 'Travel'),
      cat('del', 'Delivery', { parentId: 'food', limit: '100' }),
    ],
    [ex('food', '2026-12-02', '8100'), ex('shop', '2026-12-02', '9000'), ex('groc', '2026-12-02', '1200'), ex('tr', '2026-12-02', '1100'), ex('bills', '2026-12-02', '700'), ex('del', '2026-12-03', '150')],
  )

describe('limitCounts and sorting (F5-1)', () => {
  it('the F5-1 fixture (test 13)', () => {
    const lines = summarise(f51(), '2026-12').lines
    const c = limitCounts(lines)
    expect(c).toEqual({ all: 7, withLimit: 3, noLimit: 4, over: 1, atLeast75: 2, atLeast50: 2, under50: 1, bands: { over: 1, close: 1, half: 0, low: 1 } })
  })

  it('ignores subcategory limits, counts an inactive category shown because it has spend, and stored "0" limits (test 14)', () => {
    const b = f51()
    b.categories.push(cat('fest', 'Festival', { months: ['2026-10'], limit: '1000' }), cat('zero', 'Zero', { limit: '0' }), cat('zero2', 'Zero spent', { limit: '0' }))
    b.expenses.push(ex('fest', '2026-12-05', '600'), ex('zero2', '2026-12-05', '1'))
    const lines = summarise(b, '2026-12').lines
    expect(lines.some((l) => l.id === 'fest')).toBe(true)
    const c = limitCounts(lines)
    // Delivery (a subcategory over its own limit) is not counted; Festival 60% is half; Zero with nothing spent is close; Zero spent is over.
    expect(c.all).toBe(10)
    expect(c.withLimit).toBe(6)
    expect(c.bands).toEqual({ over: 2, close: 2, half: 1, low: 1 })
    expect(c.atLeast75).toBe(4)
    expect(c.atLeast50).toBe(5)
  })

  it('sortByLimitUse and sortNoLimit (test 15)', () => {
    const lines = summarise(f51(), '2026-12').lines
    expect(sortByLimitUse(lines).map((l) => l.name)).toEqual(['Food', 'Shopping', 'Groceries'])
    expect(sortNoLimit(lines).map((l) => l.name)).toEqual(['Transport', 'Bills', 'Health', 'Travel'])
  })

  it('ties by name; a "0" limit sorts as most used', () => {
    const mk = (name: string, spent: string, limit: string | null): CategoryLine => ({
      id: name, name, parentId: null, spent: new D(spent), direct: new D(spent), limit: limit === null ? null : new D(limit), left: null, pct: null, children: [], count: 0, limitScope: 'always', note: null,
    })
    const lines = [mk('B', '50', '100'), mk('A', '50', '100'), mk('Z', '1', '0'), mk('C', '0', null), mk('D', '0', null)]
    expect(sortByLimitUse(lines).map((l) => l.name)).toEqual(['Z', 'A', 'B'])
    expect(sortNoLimit(lines).map((l) => l.name)).toEqual(['C', 'D'])
  })
})

describe('limitBelowSpent (F5-3, C13)', () => {
  const b = () =>
    budget([cat('food', 'Food'), cat('del', 'Delivery', { parentId: 'food' }), cat('shop', 'Shopping')], [ex('food', '2026-12-02', '20000'), ex('del', '2026-12-03', '100'), ex('shop', '2026-11-03', '500'), ex('shop', '2026-12-03', '200'), ex('shop', '2026-12-04', '300', { refund: true })])

  it('blocks a this-month limit with the board words, warns for an every-month one (test 16)', () => {
    expect(limitBelowSpent(b(), 'food', '15000', 'month', '2026-12', money)).toEqual({ spent: new D('20100'), blocking: true, words: 'Enter a limit above the ₹20100 already spent.' })
    expect(limitBelowSpent(b(), 'food', '15000', 'always', '2026-12', money)).toEqual({ spent: new D('20100'), blocking: false, words: '₹20100 is already spent this month.' })
    expect(limitBelowSpent(b(), 'food', '20100', 'month', '2026-12', money)?.blocking).toBe(true)
    expect(limitBelowSpent(b(), 'food', '20,100', 'month', '2026-12', money)?.blocking).toBe(true)
    expect(limitBelowSpent(b(), 'food', '20100.01', 'month', '2026-12', money)).toBeNull()
    for (const t of ['', '  ', 'abc', '0']) expect(limitBelowSpent(b(), 'food', t, 'month', '2026-12', money)).toBeNull()
    expect(limitBelowSpent(b(), 'food', '100', 'month', '2027-01', money)).toBeNull()
    // Shopping: 200 spent, 300 refunded: nets below 0, so nothing is spent.
    expect(limitBelowSpent(b(), 'shop', '1', 'month', '2026-12', money)).toBeNull()
    // A subcategory uses only its own spend.
    expect(limitBelowSpent(b(), 'del', '150', 'month', '2026-12', money)).toBeNull()
    expect(limitBelowSpent(b(), 'del', '100', 'month', '2026-12', money)?.spent.toFixed()).toBe('100')
    // Overall: everything in the month.
    expect(limitBelowSpent(b(), 'overall', '19000', 'month', '2026-12', money)?.spent.toFixed()).toBe('20000')
  })
})

describe('regression: summarise and needsAttention unchanged (test 23)', () => {
  it('the F5-1 fixture reads the same as before', () => {
    const sm = summarise(f51(), '2026-12')
    expect(needsAttention(sm.lines, 3).map((a) => [a.name, a.state])).toEqual([['Food › Delivery', 'over'], ['Food', 'over'], ['Shopping', 'close']])
  })
})

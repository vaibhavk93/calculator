import { describe, expect, it } from 'vitest'
import { D } from '../decimal'
import {
  ASSET_KINDS,
  HOLDING_KINDS,
  LIABILITY_KINDS,
  NEW_OWE_KINDS,
  OWE_KINDS,
  OWE_TYPES,
  OWN_TYPES,
  changeSinceLastUpdate,
  isHoldingKind,
  isTypedCardDue,
  netWorthParts,
  oweGroupOf,
  sideOf,
  splitForNetWorth,
  withCorrectedValue,
  withoutValue,
  countedHoldings,
  daysBetween,
  isAmount,
  isDay,
  isLiability,
  latestValue,
  monthlySeries,
  netWorth,
  oldestAsOf,
  splitByKind,
  staleCount,
  valueOn,
  withValue,
  type Holding,
  type HoldingKind,
} from './portfolio'

const h = (id: string, kind: HoldingKind, values: [string, string][], deletedAt: number | null = null): Holding => ({
  id,
  name: id,
  kind,
  deletedAt,
  values: values.map(([date, amount]) => ({ date, amount })),
})

const TODAY = '2026-11-06'

// The owner's sample: savings 3,25,000; FD 5,00,000; mutual funds 8,40,000 (41 days old); gold 1,20,000; EPF 6,10,000; home loan 38,00,000.
const sample: Holding[] = [
  h('hdfc', 'bank', [['2026-11-05', '325000']]),
  h('fd', 'fd_rd', [['2026-11-01', '500000']]),
  h('mf', 'stocks_mf', [['2026-09-26', '840000']]),
  h('gold', 'gold', [['2026-10-20', '120000']]),
  h('epf', 'retirement', [['2026-11-02', '610000']]),
  h('loan', 'loan', [['2026-11-03', '3800000']]),
]

describe('dates and amounts', () => {
  it('isDay accepts real days only', () => {
    expect(isDay('2026-02-28')).toBe(true)
    expect(isDay('2024-02-29')).toBe(true)
    expect(isDay('2026-02-29')).toBe(false)
    expect(isDay('2026-13-01')).toBe(false)
    expect(isDay('2026-1-1')).toBe(false)
    expect(isDay(20261106)).toBe(false)
  })
  it('daysBetween counts whole days, across months and a leap day', () => {
    expect(daysBetween('2026-09-26', '2026-11-06')).toBe(41)
    expect(daysBetween('2026-11-06', '2026-11-06')).toBe(0)
    expect(daysBetween('2024-02-28', '2024-03-01')).toBe(2)
    expect(daysBetween('2026-11-06', '2026-11-05')).toBe(-1)
  })
  it('isAmount: positive plain numbers only', () => {
    for (const ok of ['1', '0.5', '325000', '12.34']) expect(isAmount(ok)).toBe(true)
    for (const bad of ['0', '0.00', '-5', '1e5', '1,000', ' 5', '', 'abc', '5.', '.5', 5, null]) expect(isAmount(bad)).toBe(false)
  })
  it('liabilities come from the kind', () => {
    expect(isLiability('loan')).toBe(true)
    expect(isLiability('card_debt')).toBe(true)
    expect(isLiability('bank')).toBe(false)
  })
})

describe('netWorth', () => {
  it('is assets minus liabilities, each at its latest value', () => {
    // 325000 + 500000 + 840000 + 120000 + 610000 = 2395000; minus 3800000
    expect(netWorth(sample).toFixed()).toBe('-1405000')
  })
  it('uses the newest value, not the last one in the list', () => {
    const x = h('a', 'bank', [['2026-11-01', '999'], ['2026-10-01', '1']])
    expect(netWorth([x]).toFixed()).toBe('999')
    expect(latestValue(x)?.amount).toBe('999')
  })
  it('is exact in decimal (0.1 + 0.2 is 0.3), and a liability can cancel an asset exactly', () => {
    expect(netWorth([h('a', 'bank', [['2026-11-01', '0.1']]), h('b', 'gold', [['2026-11-01', '0.2']])]).toFixed()).toBe('0.3')
    expect(netWorth([h('a', 'bank', [['2026-11-01', '100.10']]), h('b', 'loan', [['2026-11-01', '100.1']])]).toFixed()).toBe('0')
  })
  it('ignores deleted holdings and holdings with no value', () => {
    const all = [...sample, h('gone', 'bank', [['2026-11-01', '1000000']], 5), h('empty', 'bank', [])]
    expect(netWorth(all).toFixed()).toBe('-1405000')
  })
  it('is zero for nothing', () => {
    expect(netWorth([]).toFixed()).toBe('0')
  })
})

describe('staleness', () => {
  it('counts values older than 30 days, and names the oldest date', () => {
    expect(staleCount(sample, TODAY)).toBe(1)
    expect(countedHoldings(sample)).toBe(6)
    expect(oldestAsOf(sample)).toBe('2026-09-26')
  })
  it('exactly 30 days old is not yet old; 31 is', () => {
    expect(staleCount([h('a', 'bank', [['2026-10-07', '1']])], TODAY)).toBe(0)
    expect(staleCount([h('a', 'bank', [['2026-10-06', '1']])], TODAY)).toBe(1)
  })
  it('judges a holding by its newest value, not an old one in its history', () => {
    expect(staleCount([h('a', 'bank', [['2026-01-01', '1'], ['2026-11-05', '2']])], TODAY)).toBe(0)
  })
  it('skips deleted holdings; empty gives zero and no date', () => {
    expect(staleCount([h('a', 'bank', [['2020-01-01', '1']], 9)], TODAY)).toBe(0)
    expect(oldestAsOf([])).toBeNull()
    expect(staleCount([], TODAY)).toBe(0)
  })
})

describe('splitByKind', () => {
  it('sums per kind; assets first, then what you owe, biggest first', () => {
    const rows = splitByKind([...sample, h('sav2', 'bank', [['2026-11-01', '100000']]), h('card', 'card_debt', [['2026-11-01', '20000']])])
    expect(rows.map((r) => r.kind)).toEqual(['stocks_mf', 'retirement', 'fd_rd', 'bank', 'gold', 'loan', 'card_debt'])
    const bank = rows.find((r) => r.kind === 'bank')!
    expect(bank.total.toFixed()).toBe('425000')
    expect(bank.count).toBe(2)
    expect(bank.liability).toBe(false)
    expect(rows.find((r) => r.kind === 'loan')!.liability).toBe(true)
    expect(rows.find((r) => r.kind === 'loan')!.total.toFixed()).toBe('3800000')
  })
  it('leaves out empty kinds, deleted holdings and holdings with no value', () => {
    expect(splitByKind([h('a', 'bank', [['2026-11-01', '5']]), h('b', 'gold', [], null), h('c', 'fd_rd', [['2026-11-01', '5']], 1)]).map((r) => r.kind)).toEqual(['bank'])
    expect(splitByKind([])).toEqual([])
  })
})

describe('withValue', () => {
  it('a value on the same day REPLACES that day (never two on one date)', () => {
    const v = withValue([{ date: '2026-11-01', amount: '10' }], { date: '2026-11-01', amount: '12' })
    expect(v).toEqual([{ date: '2026-11-01', amount: '12' }])
  })
  it('keeps the list in date order, and does not change its input', () => {
    const before = [{ date: '2026-11-03', amount: '3' }, { date: '2026-11-01', amount: '1' }]
    const v = withValue(before, { date: '2026-11-02', amount: '2' })
    expect(v.map((x) => x.date)).toEqual(['2026-11-01', '2026-11-02', '2026-11-03'])
    expect(before).toHaveLength(2)
  })
  it('past the cap, the oldest values go first', () => {
    const day = (i: number) => new Date(Date.UTC(2020, 0, 1 + i)).toISOString().slice(0, 10)
    const full = Array.from({ length: 120 }, (_, i) => ({ date: day(i), amount: '1' }))
    const v = withValue(full, { date: day(120), amount: '2' })
    expect(v).toHaveLength(120)
    expect(v[0]!.date).toBe(day(1))
    expect(v[119]).toEqual({ date: day(120), amount: '2' })
    // replacing a day on a full list drops nothing
    expect(withValue(full, { date: day(5), amount: '9' })).toHaveLength(120)
  })
})

describe('valueOn', () => {
  it('is the last value on or before the day, null before the first', () => {
    const x = h('a', 'bank', [['2026-06-10', '1'], ['2026-08-15', '2']])
    expect(valueOn(x, '2026-06-09')).toBeNull()
    expect(valueOn(x, '2026-06-10')?.amount).toBe('1')
    expect(valueOn(x, '2026-08-14')?.amount).toBe('1')
    expect(valueOn(x, '2026-12-31')?.amount).toBe('2')
  })
})

describe('monthlySeries', () => {
  it('has the last 6 months, oldest first, ending with this month', () => {
    const s = monthlySeries([], '2026-11-06')
    expect(s.map((m) => m.month)).toEqual(['2026-06', '2026-07', '2026-08', '2026-09', '2026-10', '2026-11'])
  })
  it('crosses a year end', () => {
    expect(monthlySeries([], '2026-02-10', 4).map((m) => m.month)).toEqual(['2025-11', '2025-12', '2026-01', '2026-02'])
  })
  it('carries each holding\'s last value forward (a stale value stays, never dropped)', () => {
    const a = h('a', 'bank', [['2026-06-10', '100'], ['2026-09-05', '150']])
    const s = monthlySeries([a], TODAY)
    expect(s.map((m) => m.total.toFixed())).toEqual(['100', '100', '100', '150', '150', '150'])
    expect(s.every((m) => m.excluded.length === 0)).toBe(true)
  })
  it('a holding with NO value yet is excluded and flagged, so a new holding does not look like a jump', () => {
    const a = h('a', 'bank', [['2026-06-10', '1000']])
    const added = h('b', 'gold', [['2026-10-12', '500']])
    const s = monthlySeries([a, added], TODAY)
    expect(s.map((m) => m.total.toFixed())).toEqual(['1000', '1000', '1000', '1000', '1500', '1500'])
    expect(s.map((m) => m.excluded)).toEqual([['b'], ['b'], ['b'], ['b'], [], []])
    expect(s.map((m) => m.included)).toEqual([1, 1, 1, 1, 2, 2])
  })
  it('liabilities subtract in every month', () => {
    const s = monthlySeries([h('a', 'bank', [['2026-06-01', '1000']]), h('l', 'loan', [['2026-08-01', '400']])], TODAY)
    expect(s.map((m) => m.total.toFixed())).toEqual(['1000', '1000', '600', '600', '600', '600'])
  })
  it('a value on the last day of a month counts for that month; the next day does not', () => {
    const a = h('a', 'bank', [['2026-09-30', '10'], ['2026-10-01', '20']])
    const s = monthlySeries([a], TODAY, 3)
    expect(s.map((m) => [m.month, m.total.toFixed()])).toEqual([['2026-09', '10'], ['2026-10', '20'], ['2026-11', '20']])
  })
  it('a short month ends on its real last day (Feb)', () => {
    const a = h('a', 'bank', [['2026-02-28', '5'], ['2026-03-01', '9']])
    const s = monthlySeries([a], '2026-03-15', 2)
    expect(s.map((m) => m.total.toFixed())).toEqual(['5', '9'])
  })
  it('ignores deleted holdings; empty gives zeros', () => {
    const s = monthlySeries([h('a', 'bank', [['2026-06-01', '9']], 3)], TODAY)
    expect(s.every((m) => m.total.isZero() && m.included === 0 && m.excluded.length === 0)).toBe(true)
  })
  it('stays exact in decimal', () => {
    const s = monthlySeries([h('a', 'bank', [['2026-01-01', '0.1']]), h('b', 'gold', [['2026-01-01', '0.2']])], TODAY, 1)
    expect(s[0]!.total.toFixed()).toBe('0.3')
  })
})

describe('R1-6 types: side and group come from the type alone', () => {
  const OWN = ['bank', 'fd_rd', 'stocks', 'mutual_funds', 'reits', 'bonds', 'sgb', 'gold', 'property', 'nps', 'epf', 'ppf', 'other', 'stocks_mf', 'retirement'] as const
  const LOANS = ['home_loan', 'car_loan', 'personal_loan', 'education_loan', 'gold_loan', 'owed_person', 'loan'] as const

  it('every own id is own with no owe group; every loan id is owe and rolls up as Loans; card_debt is a typed card due', () => {
    for (const k of OWN) {
      expect(sideOf(k), k).toBe('own')
      expect(isLiability(k), k).toBe(false)
      expect(oweGroupOf(k), k).toBeNull()
      expect(isTypedCardDue(k), k).toBe(false)
    }
    for (const k of LOANS) {
      expect(sideOf(k), k).toBe('owe')
      expect(isLiability(k), k).toBe(true)
      expect(oweGroupOf(k), k).toBe('loans')
      expect(isTypedCardDue(k), k).toBe(false)
    }
    expect(sideOf('card_debt')).toBe('owe')
    expect(oweGroupOf('card_debt')).toBe('card_bills')
    expect(isTypedCardDue('card_debt')).toBe(true)
  })

  it('old ids are pinned (saved data stores them): 17 old kinds still valid, P1 lists unchanged, 13 own and 7 owe types offered', () => {
    const OLD = [...OWN, 'loan', 'card_debt']
    for (const k of OLD) expect(isHoldingKind(k), k).toBe(true)
    expect(HOLDING_KINDS.slice(0, 17)).toEqual(['bank', 'fd_rd', 'stocks', 'mutual_funds', 'reits', 'bonds', 'sgb', 'gold', 'property', 'nps', 'epf', 'ppf', 'other', 'stocks_mf', 'retirement', 'loan', 'card_debt'])
    expect(HOLDING_KINDS).toHaveLength(23)
    expect([...LIABILITY_KINDS]).toEqual(['loan', 'card_debt'])
    expect([...ASSET_KINDS]).toEqual([...OWN])
    expect(OWN_TYPES).toHaveLength(13)
    expect(OWE_TYPES).toEqual(['home_loan', 'car_loan', 'personal_loan', 'education_loan', 'gold_loan', 'owed_person', 'loan'])
    expect([...OWE_KINDS].sort()).toEqual([...NEW_OWE_KINDS, ...LIABILITY_KINDS].sort())
  })

  it('netWorth subtracts every new owe type', () => {
    expect(netWorth([h('a', 'bank', [['2026-11-01', '5000000']]), h('l', 'home_loan', [['2026-11-01', '3800000']])]).toFixed()).toBe('1200000')
    for (const k of NEW_OWE_KINDS) expect(netWorth([h('l', k, [['2026-11-01', '10']])]).toFixed(), k).toBe('-10')
  })
})

describe('netWorthParts (holdings plus derived card bills)', () => {
  const list = [
    h('own', 'property', [['2026-11-01', '5000000']]),
    h('home', 'home_loan', [['2026-11-01', '4000000']]),
    h('pers', 'personal_loan', [['2026-11-01', '1200000']]),
    h('typed', 'card_debt', [['2026-11-01', '30000']]),
    h('gone', 'gold_loan', [['2026-11-01', '999']], 5),
  ]

  it('a negative net worth: every part exact, and netWorth alone still counts holdings only', () => {
    const p = netWorthParts(list, [new D('45000.50')])
    expect(p.own.toFixed()).toBe('5000000')
    expect(p.loans.toFixed()).toBe('5200000')
    expect(p.typedCardDues.toFixed()).toBe('30000')
    expect(p.cardBills.toFixed()).toBe('45000.5')
    expect(p.owe.toFixed()).toBe('5275000.5')
    expect(p.total.toFixed()).toBe('-275000.5')
    expect(netWorth(list).toFixed()).toBe('-230000')
  })

  it('a card paid ahead (owed at or below zero) adds nothing', () => {
    expect(netWorthParts(list, [new D('-2000'), new D(0)]).cardBills.toFixed()).toBe('0')
    expect(netWorthParts([], []).total.toFixed()).toBe('0')
  })

  it('crore amounts stay exact', () => {
    const p = netWorthParts([h('a', 'stocks', [['2026-11-01', '2500000000.75']]), h('l', 'home_loan', [['2026-11-01', '1999999999.25']])], [])
    expect(p.total.toFixed()).toBe('500000001.5')
  })
})

describe('splitForNetWorth', () => {
  it('own rows biggest first; one Loans roll-up with children; typed card dues apart; deleted and empty types left out', () => {
    const s = splitForNetWorth([
      h('b', 'bank', [['2026-11-01', '100']]),
      h('g', 'gold', [['2026-11-01', '300']]),
      h('hl', 'home_loan', [['2026-11-01', '1000']]),
      h('hl2', 'home_loan', [['2026-11-01', '500']]),
      h('o', 'loan', [['2026-11-01', '50']]),
      h('c', 'card_debt', [['2026-11-01', '70']]),
      h('x', 'car_loan', [['2026-11-01', '9999']], 1),
    ])
    expect(s.own.map((r) => [r.kind, r.total.toFixed()])).toEqual([['gold', '300'], ['bank', '100']])
    expect(s.loans.total.toFixed()).toBe('1550')
    expect(s.loans.count).toBe(3)
    expect(s.loans.byKind.map((r) => [r.kind, r.total.toFixed(), r.count])).toEqual([['home_loan', '1500', 2], ['loan', '50', 1]])
    expect(s.typedCardDues).toMatchObject({ count: 1 })
    expect(s.typedCardDues.total.toFixed()).toBe('70')
  })
  it('nothing gives empty groups', () => {
    const s = splitForNetWorth([])
    expect(s.own).toEqual([])
    expect(s.loans.count).toBe(0)
    expect(s.loans.total.toFixed()).toBe('0')
    expect(s.typedCardDues.count).toBe(0)
  })
})

describe('changeSinceLastUpdate (gap 13)', () => {
  it('holdings updated on different days: now against the total just before the most recent update day', () => {
    const c = changeSinceLastUpdate([
      h('bank', 'bank', [['2026-10-01', '1000'], ['2026-12-12', '1500']]),
      h('fd', 'fd_rd', [['2026-11-20', '5000']]),
      h('loan', 'home_loan', [['2026-09-01', '3000'], ['2026-11-01', '2800']]),
    ])!
    expect(c.lastUpdate).toBe('2026-12-12')
    expect(c.before.toFixed()).toBe('3200') // 1000 + 5000 - 2800
    expect(c.now.toFixed()).toBe('3700') // 1500 + 5000 - 2800
    expect(c.change.toFixed()).toBe('500')
  })
  it('a same-day replace counts once: only the day before the last update is compared', () => {
    const vals = withValue([{ date: '2026-12-01', amount: '100' }, { date: '2026-12-12', amount: '120' }], { date: '2026-12-12', amount: '150' })
    const c = changeSinceLastUpdate([h('a', 'bank', vals.map((v) => [v.date, v.amount]))])!
    expect(c.change.toFixed()).toBe('50')
  })
  it('null with no holdings, one value only, or every value on one single day', () => {
    expect(changeSinceLastUpdate([])).toBeNull()
    expect(changeSinceLastUpdate([h('a', 'bank', [])])).toBeNull()
    expect(changeSinceLastUpdate([h('a', 'bank', [['2026-12-01', '5']])])).toBeNull()
    expect(changeSinceLastUpdate([h('a', 'bank', [['2026-12-01', '5']]), h('b', 'loan', [['2026-12-01', '3']])])).toBeNull()
  })
  it('a holding first added on the update day is in neither side (review 2026-12-15); deleted holdings are ignored', () => {
    const c = changeSinceLastUpdate([
      h('a', 'bank', [['2026-11-01', '1000']]),
      h('new', 'gold', [['2026-12-12', '400']]),
      h('gone', 'bank', [['2026-11-01', '99999'], ['2026-12-20', '1']], 7),
    ])!
    expect(c.lastUpdate).toBe('2026-12-12')
    expect(c.before.toFixed()).toBe('1000')
    expect(c.now.toFixed()).toBe('1000')
    expect(c.change.toFixed()).toBe('0')
  })
  it('a new ₹5 lakh FD added on the update day is not a gain; the old holdings\' move still shows', () => {
    const c = changeSinceLastUpdate([
      h('bank', 'bank', [['2026-11-01', '100000'], ['2026-12-12', '90000']]),
      h('fd', 'fd_rd', [['2026-12-12', '500000']]),
    ])!
    expect([c.before.toFixed(), c.now.toFixed(), c.change.toFixed()]).toEqual(['100000', '90000', '-10000'])
  })
  it('a fall gives a negative change; no movement gives 0, not null', () => {
    expect(changeSinceLastUpdate([h('a', 'bank', [['2026-11-01', '1000'], ['2026-12-01', '700']])])!.change.toFixed()).toBe('-300')
    expect(changeSinceLastUpdate([h('a', 'bank', [['2026-11-01', '1000'], ['2026-12-01', '1000']])])!.change.toFixed()).toBe('0')
    // A new loan taken on the update day is new: it is in neither side, so the change says nothing about it.
    expect(changeSinceLastUpdate([h('a', 'bank', [['2026-11-01', '1000']]), h('l', 'car_loan', [['2026-12-01', '400']])])!.change.toFixed()).toBe('0')
  })
})

describe('withCorrectedValue and withoutValue', () => {
  const vals = [{ date: '2026-10-01', amount: '100' }, { date: '2026-11-01', amount: '200' }]
  it('withCorrectedValue changes only the amount on that date, keeps order, does not change the input', () => {
    expect(withCorrectedValue(vals, '2026-10-01', '150')).toEqual([{ date: '2026-10-01', amount: '150' }, { date: '2026-11-01', amount: '200' }])
    expect(vals[0]!.amount).toBe('100')
    expect(withCorrectedValue(vals, '2026-10-02', '150')).toBeNull()
  })
  it('withoutValue removes one; refuses a missing date and the only value', () => {
    expect(withoutValue(vals, '2026-11-01')).toEqual([{ date: '2026-10-01', amount: '100' }])
    expect(vals).toHaveLength(2)
    expect(withoutValue(vals, '2026-12-01')).toBeNull()
    expect(withoutValue([vals[0]!], '2026-10-01')).toBeNull()
  })
})

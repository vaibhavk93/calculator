import { describe, expect, it } from 'vitest'
import { HOLDING_KINDS, withValue, type Holding } from '../engine/investments/portfolio'
import { KIND_LABEL, KIND_ONE, MAX_VALUES, OWE_GROUP_LABEL, OWE_TYPES, OWN_TYPES, TYPED_BY_YOU, TYPE_NAME, applyValueUpdates, sanitizePortfolio, typeChip } from './portfolio'

const TODAY = '2026-12-15'
const h = (id: string, values: [string, string][], extra: Partial<Holding> = {}): Holding => ({
  id,
  name: id,
  kind: 'bank',
  deletedAt: null,
  values: values.map(([date, amount]) => ({ date, amount })),
  ...extra,
})

describe('R1-6 words', () => {
  it('every kind has a label, a picker word and a type name', () => {
    for (const k of HOLDING_KINDS) {
      expect(KIND_LABEL[k], k).toBeTruthy()
      expect(KIND_ONE[k], k).toBeTruthy()
      expect(TYPE_NAME[k], k).toBeTruthy()
    }
  })
  it('the P1 words the current screen shows are unchanged', () => {
    expect(KIND_LABEL.loan).toBe('Loans')
    expect(KIND_LABEL.card_debt).toBe('Card dues')
    expect(KIND_ONE.loan).toBe('Loan (I owe this)')
    expect(KIND_ONE.card_debt).toBe('Card due (I owe this)')
    expect(KIND_ONE.bank).toBe('Bank account')
  })
  it('the R1 names: 13 own, 7 owe, "Other loan" for the old loan id, and "Other" on both chips', () => {
    expect(OWN_TYPES.map((k) => TYPE_NAME[k])).toEqual(['Bank account', 'Fixed or recurring deposit', 'Stocks', 'Mutual funds', 'REITs and InvITs', 'Bonds', 'Sovereign gold bonds', 'Gold', 'Property', 'NPS', 'EPF', 'PPF', 'Other'])
    expect(OWE_TYPES.map(typeChip)).toEqual(['Home loan', 'Car loan', 'Personal loan', 'Education loan', 'Gold loan', 'Owed to a person', 'Other'])
    expect(TYPE_NAME.loan).toBe('Other loan')
    expect(typeChip('other')).toBe('Other')
    expect(TYPE_NAME.card_debt).toBe('Card due')
    expect(OWE_GROUP_LABEL).toEqual({ loans: 'Loans', card_bills: 'Card bills' })
    expect(TYPED_BY_YOU).toBe('typed by you')
  })
})

describe('applyValueUpdates (Update N values, all or nothing)', () => {
  it('refuses a day before a listed holding\'s latest value: that would invent a past value', () => {
    const r = applyValueUpdates([h('a', [['2026-11-01', '100']]), h('b', [['2026-12-01', '200']])], [{ id: 'a', amount: '1' }, { id: 'b', amount: '2' }], '2026-11-20', TODAY)
    expect(r.ok).toBe(false)
    if (!r.ok) expect(r.id).toBe('b')
  })
  const base = [h('a', [['2026-11-01', '100']]), h('b', [['2026-12-01', '200']], { kind: 'home_loan' }), h('gone', [['2026-11-01', '5']], { deletedAt: 1 })]

  it('every listed holding gets a value on the day; an unchanged amount is re-dated; others are untouched', () => {
    const r = applyValueUpdates(base, [{ id: 'a', amount: '1,50,000' }, { id: 'b', amount: '200' }], TODAY, TODAY)
    if (!r.ok) throw new Error(r.error)
    expect(r.portfolio[0]!.values).toEqual([{ date: '2026-11-01', amount: '100' }, { date: TODAY, amount: '150000' }])
    expect(r.portfolio[1]!.values).toEqual([{ date: '2026-12-01', amount: '200' }, { date: TODAY, amount: '200' }])
    expect(r.portfolio[2]).toBe(base[2])
    expect(base[0]!.values).toHaveLength(1)
  })

  it.each([
    ['a bad amount', [{ id: 'a', amount: '120' }, { id: 'b', amount: '-5' }], TODAY, 'b', /above zero/],
    ['too many decimals', [{ id: 'a', amount: '1.234' }], TODAY, 'a', /decimal/],
    ['a repeated id', [{ id: 'a', amount: '1' }, { id: 'a', amount: '2' }], TODAY, 'a', /once/],
    ['a deleted holding', [{ id: 'a', amount: '1' }, { id: 'gone', amount: '2' }], TODAY, 'gone', /no longer/],
    ['an unknown id', [{ id: 'zzz', amount: '2' }], TODAY, 'zzz', /no longer/],
    ['an empty list', [], TODAY, null, /Nothing/],
    ['a future date', [{ id: 'a', amount: '2' }], '2026-12-16', null, /future/],
    ['a bad date', [{ id: 'a', amount: '2' }], '2026-02-31', null, /date/],
  ])('fails on %s, and names the holding at fault', (_name, updates, date, id, msg) => {
    const r = applyValueUpdates(base, updates, date, TODAY)
    expect(r.ok).toBe(false)
    if (!r.ok) {
      expect(r.id).toBe(id)
      expect(r.error).toMatch(msg)
    }
  })

  it('a same-day save replaces the value on that day', () => {
    const r = applyValueUpdates([h('a', [['2026-11-01', '100'], [TODAY, '120']])], [{ id: 'a', amount: '130' }], TODAY, TODAY)
    expect(r.ok && r.portfolio[0]!.values).toEqual([{ date: '2026-11-01', amount: '100' }, { date: TODAY, amount: '130' }])
  })

  it(`at ${MAX_VALUES} values the oldest goes; a same-day save at the cap loses nothing`, () => {
    let vals = [] as Holding['values']
    for (let i = 0; i < MAX_VALUES; i++) vals = withValue(vals, { date: `20${String(10 + Math.floor(i / 12)).padStart(2, '0')}-${String((i % 12) + 1).padStart(2, '0')}-01`, amount: String(i + 1) })
    expect(vals).toHaveLength(MAX_VALUES)
    const full = [h('a', vals.map((v) => [v.date, v.amount]))]
    const r = applyValueUpdates(full, [{ id: 'a', amount: '999' }], TODAY, TODAY)
    expect(r.ok && r.portfolio[0]!.values).toHaveLength(MAX_VALUES)
    expect(r.ok && r.portfolio[0]!.values[0]!.date).toBe(vals[1]!.date)
    const lastDay = vals[vals.length - 1]!.date
    const same = applyValueUpdates(full, [{ id: 'a', amount: '999' }], lastDay, TODAY)
    expect(same.ok && same.portfolio[0]!.values[0]).toEqual(vals[0])
    expect(same.ok && same.portfolio[0]!.values).toHaveLength(MAX_VALUES)
  })
})

describe('sanitizePortfolio with R1-6 types', () => {
  it('keeps every new owe type, and loads old loan and card_debt holdings unchanged', () => {
    const raw = [...OWE_TYPES, 'card_debt' as const].map((kind, i) => h(`h${i}`, [['2026-11-01', String(i + 1)]], { kind }))
    expect(sanitizePortfolio(raw, TODAY)).toEqual(raw)
  })
  it('still drops an unknown kind', () => {
    expect(sanitizePortfolio([h('x', [['2026-11-01', '1']], { kind: 'mortgage' as never })], TODAY)).toEqual([])
  })
})

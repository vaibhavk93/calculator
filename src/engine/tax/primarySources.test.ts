import { describe, expect, it } from 'vitest'
import { D, type Dec } from '../decimal'
import { advanceTax } from './advanceTax'
import { capitalGains } from './capitalGains'
import { incomeTax, presumptive, type TaxInput } from './incomeTax'
import { RULES_FY2026_27 } from './rules.FY2026-27'

/**
 * Checks against PRIMARY sources, read 2026-11-24. Each block names the source and the exact text it pins.
 *
 * ACT  = Income-tax Act, 2025 (No. 30 of 2025), Gazette of India Extraordinary Part II s.1 No. 35, 21 Aug 2025:
 *        https://egazette.gov.in/WriteReadData/2025/265620.pdf
 * FA26 = Finance Act, 2026 (No. 4 of 2026), Gazette CG-DL-E-31032026-271439, 30 Mar 2026:
 *        https://egazette.gov.in/WriteReadData/2026/271439.pdf
 * CII  = CBDT Notification No. 85/2026, S.O. 3889(E), 15 Jul 2026, Gazette CG-DL-E-15072026-274522:
 *        https://egazette.gov.in/WriteReadData/2026/274522.pdf
 * RULES= Income-tax Rules, 2026, G.S.R. 198(E), 20 Mar 2026 (Gazette copy):
 *        https://www.staffnews.in/wp-content/uploads/2026/03/Income-Tax-Rules-2026.pdf
 *
 * The CBDT FAQ worked example (Rs 12,10,000 -> tax Rs 10,000) on incometaxindia.gov.in could NOT be opened
 * (HTTP 403 to automated fetches); the numbers below are pinned to the STATUTE TEXT, not to that FAQ.
 */

const d = (v: string | number) => new D(v)
const onIncome = (regime: 'new' | 'old', income: number, age: TaxInput['age'] = 'below60') =>
  incomeTax({ regime, age, salary: d(0), otherIncome: d(income) })
/** Income-tax after rebate, before surcharge and cess. */
const taxAfterRebate = (regime: 'new' | 'old', income: number) => {
  const r = onIncome(regime, income)
  return r.slabTax.minus(r.rebate)
}

describe('ACT s.156 rebate (old s.87A), text matched', () => {
  // ACT s.156(2), Gazette p.186: "(a) the income does not exceed twelve lakh rupees, 100% of the income-tax
  // payable or Rs 60000, whichever is less; (b) the total income exceeds twelve lakh rupees and the income-tax
  // payable on such total income exceeds the amount by which the total income is in excess of twelve lakh
  // rupees, an amount equal to the amount by which the income-tax payable ... is in excess of [that amount]."
  // So tax after rebate = min(slab tax, income - 12,00,000) above 12 lakh. FA26 does not amend s.156.
  it.each([
    // income, slab tax under s.202(1), tax after rebate
    [1200000, '60000', '0'], // (a): full rebate, capped at 60,000
    [1210000, '61500', '10000'], // (b): 61,500 > 10,000 -> pays 10,000 (also the CBDT FAQ figure, unopened)
    [1250000, '67500', '50000'],
    [1270000, '70500', '70000'],
    [1275000, '71250', '71250'], // 71,250 < 75,000: (b) gives nothing
  ])('new regime, total income %i: slab tax %s, after s.156(2) %s', (income, slab, after) => {
    expect(onIncome('new', income).slabTax.toFixed()).toBe(slab)
    expect(taxAfterRebate('new', income).toFixed()).toBe(after)
  })

  // ACT s.156(1): "100% of income-tax payable or Rs 12500, whichever is less ... if such total income does not
  // exceed Rs 500000." No marginal-relief clause in (1).
  it('old regime: full rebate to 5 lakh, none above, no marginal relief', () => {
    expect(taxAfterRebate('old', 500000).toFixed()).toBe('0')
    expect(taxAfterRebate('old', 500010).toFixed()).toBe('12502')
  })
})

describe('FA26 surcharge and marginal relief, text matched', () => {
  // New regime (income under s.202): FA26 s.3(4)(b) Table Sl.10, Gazette p.13-14: 10% above Rs 50,00,000,
  // 15% above Rs 1,00,00,000, 25% above Rs 2,00,00,000. There is NO 37% row for s.202.
  // Relief: FA26 s.3(5), Gazette p.15, "Tn = Rn + Sn": tax + surcharge may not exceed the tax + surcharge on
  // the column-C amount plus (total income - that amount); Table Sl.6 thresholds 50L, 1Cr, 2Cr.
  // Old regime: FA26 First Schedule Part I-B Para F Table 1 Sl.1 (10/15/25/37%), Gazette p.86-87, and the
  // "Wn = Un + Vn" relief with Table 2 thresholds 50L, 1Cr, 2Cr, 5Cr, Gazette p.88.
  it('new regime just above 2 crore: Tn = Rn + Sn', () => {
    // Rn: tax on 2,00,00,000 = 3,00,000 + 30% x 1,76,00,000 = 55,80,000; + 15% = 64,17,000.
    // At 2,00,10,000: tax 55,83,000; 25% would be 13,95,750; Tn = 64,17,000 + 10,000 = 64,27,000.
    const r = onIncome('new', 20010000)
    expect(r.slabTax.toFixed()).toBe('5583000')
    expect(r.surcharge.toFixed()).toBe('844000') // 64,27,000 - 55,83,000
  })
  it('new regime above 5 crore stays at 25% (no 37% row in Sl.10)', () => {
    const r = onIncome('new', 50010000)
    expect(r.surcharge.toFixed()).toBe(r.slabTax.times('0.25').toFixed())
  })
  it('old regime just above 5 crore: Wn = Un + Vn against the 25% level', () => {
    // Un: tax on 5,00,00,000 = 1,12,500 + 30% x 4,90,00,000 = 1,48,12,500; + 25% = 1,85,15,625.
    // At 5,00,10,000: tax 1,48,15,500; 37% would be 54,81,735; Wn = 1,85,25,625.
    const r = onIncome('old', 50010000)
    expect(r.slabTax.toFixed()).toBe('14815500')
    expect(r.surcharge.toFixed()).toBe('3710125') // 1,85,25,625 - 1,48,15,500
  })
})

describe('ACT ss.403, 404, 408, 424, 425: advance tax, text matched (with r.269(c) rounding)', () => {
  const zero: [Dec, Dec, Dec, Dec] = [d(0), d(0), d(0), d(0)]
  const base = { tds: d(0), presumptive: false, seniorNoBusiness: false, monthsAfterYear: 4, paid: zero }
  // s.404: "payable ... where the amount of such tax payable during that year ... is Rs 10000 or more."
  it('s.404: due at exactly Rs 10,000, not at 9,999', () => {
    expect(advanceTax({ ...base, tax: d(10000) })).toMatchObject({ required: true })
    expect(advanceTax({ ...base, tax: d(9999) })).toMatchObject({ required: false, reason: 'below' })
  })
  // s.425(1) Table: 15% / 45% / 75% / 100% of tax due on returned income; interest 3% / 3% / 3% / 1% of the
  // shortfall. s.424(1): 1% for every month or part, on the assessed tax where none was paid.
  // Amounts here are multiples of Rs 100 so RULES r.269(c) rounding does not bite.
  it('nothing paid on Rs 2,00,000: s.425 and s.424 by the Act tables', () => {
    const r = advanceTax({ ...base, tax: d(200000) })!
    if (!r.required) throw new Error('expected required')
    // 30,000 x 3% + 90,000 x 3% + 1,50,000 x 3% + 2,00,000 x 1% = 900 + 2,700 + 4,500 + 2,000
    expect(r.rows.map((x) => x.interest.toFixed())).toEqual(['900', '2700', '4500', '2000'])
    expect(r.interest424.toFixed()).toBe('8000') // 2,00,000 x 1% x 4
  })
  // s.425(2): no interest if paid by 15 June is "12% or more", by 15 Sep "36% or more".
  // s.424(1)(b): interest only if advance tax paid "is less than 90% of the assessed tax".
  it('s.425(2) 12% / 36% and s.424 "less than 90%" are inclusive at the boundary', () => {
    const r = advanceTax({ ...base, tax: d(200000), paid: [d(24000), d(48000), d(78000), d(30000)] })!
    if (!r.required) throw new Error('expected required')
    expect(r.rows[0]!.interest.toFixed()).toBe('0') // 24,000 = 12%
    expect(r.rows[1]!.interest.toFixed()).toBe('0') // 72,000 = 36%
    expect(r.interest424.toFixed()).toBe('0') // 1,80,000 = 90%, not less
  })
  // s.408(2) + s.425(3): a s.58(2) Sl.1 or 3 assessee pays all by 15 March; 1% on the shortfall.
  it('s.425(3): presumptive pays 1% on the 15 March shortfall only', () => {
    const r = advanceTax({ ...base, tax: d(200000), presumptive: true, paid: [d(0), d(0), d(0), d(150000)] })!
    if (!r.required) throw new Error('expected required')
    expect(r.rows.map((x) => x.interest.toFixed())).toEqual(['0', '0', '0', '500'])
  })
  // RULES r.269(c), Gazette p.1769: "the amount of tax ... in respect of which such interest is to be calculated, shall be
  // rounded off to the nearest multiple of Rs 100 rupees and for this purpose any fraction of Rs 100 shall be ignored".
  // Net tax 1,50,050 (2,00,050 less TDS 50,000), nothing paid, balance paid 4 months after the year:
  // s.425 on 22,500 / 67,500 / 1,12,500 / 1,50,000 = 675 + 2,025 + 3,375 + 1,500 = 7,575; s.424 on 1,50,000 x 1% x 4 = 6,000.
  // Before 2026-11-24 the engine charged 7,577.525 and 6,002 (no rounding).
  it('r.269(c): s.424 / s.425 interest is on the shortfall rounded DOWN to a multiple of Rs 100', () => {
    const r = advanceTax({ ...base, tax: d(200050), tds: d(50000), paid: [d(0), d(0), d(0), d(0)], monthsAfterYear: 4 })!
    if (!r.required) throw new Error('expected required')
    expect(r.rows.map((x) => x.interest.toFixed())).toEqual(['675', '2025', '3375', '1500'])
    expect(r.interest425.toFixed()).toBe('7575')
    expect(r.interest424.toFixed()).toBe('6000')
  })
})

describe('capital gains, text matched', () => {
  // CII: S.O. 3889(E) Table Sl.1 "2026-27 384", applying to "the tax year 2026-27 ... and subsequent tax years".
  it('CII for FY 2026-27 is 384', () => {
    expect(RULES_FY2026_27.capitalGains.cii[2026]).toBe(384)
  })
  // ACT s.72(8)(b): indexed cost = cost x CII(year of transfer) / CII(first year held, or 2001-02 if later).
  // ACT s.197(3): for land/building acquired before 23 Jul 2024, the excess of the 12.5% tax over the tax at 20%
  // on the indexed gain is ignored. Bought FY 2024-25 (CII 363, not re-read here) on 1 Jun 2024, sold FY 2026-27.
  it('s.72(8)(b) + s.197(3) use the transfer year\'s CII 384', () => {
    const r = capitalGains({
      asset: 'property', buyDate: '2024-06-01', sellDate: '2026-06-02',
      buyPrice: d(3630000), sellPrice: d(4000000), expenses: d(0), slabPct: d(30), exemptionUsed: d(0),
    })
    if ('error' in r) throw new Error(r.error)
    expect(r.indexed!.ciiSell).toBe(384)
    expect(r.indexed!.indexedCost.toFixed()).toBe('3840000') // 36,30,000 x 384 / 363
    expect(r.indexed!.tax.toFixed()).toBe('32000') // (40,00,000 - 38,40,000) x 20%
    expect(r.indexed!.flatTax.toFixed()).toBe('46250') // 3,70,000 x 12.5%
    expect(r.tax.toFixed()).toBe('32000')
  })
  // ACT s.198(2)(a): "income-tax calculated on such long-term capital gains exceeding Rs 125000 at the rate of
  // 12.5%". s.196(1)(i): STCG on STT-paid equity "at the rate of 20%". s.2(101)(a)-(b): short-term if held "not
  // more than" 24 months, 12 for listed securities and equity-fund units.
  it('s.198 / s.196 / s.2(101) on a listed share', () => {
    const base = { asset: 'equity' as const, buyPrice: d(100000), sellPrice: d(325000), expenses: d(0), slabPct: d(30), exemptionUsed: d(0) }
    const lt = capitalGains({ ...base, buyDate: '2025-06-01', sellDate: '2026-06-02' })
    const st = capitalGains({ ...base, buyDate: '2025-06-01', sellDate: '2026-06-01' })
    if ('error' in lt || 'error' in st) throw new Error('unexpected error')
    expect(lt).toMatchObject({ term: 'long' })
    expect(lt.tax.toFixed()).toBe('12500') // (2,25,000 - 1,25,000) x 12.5%
    expect(st).toMatchObject({ term: 'short' })
    expect(st.tax.toFixed()).toBe('45000') // 2,25,000 x 20%
  })
})

describe('ACT s.58(2) Table Sl.3 (old 44ADA), text matched', () => {
  // Column D: receipts "(a) does not exceed fifty lakh rupees; or (b) does not exceed seventy-five lakh rupees,
  // where the amount or aggregate of amounts received in cash does not exceed 5% of the gross receipts."
  // Column E: "50% of the gross receipts or profit claimed to have been actually earned, whichever is higher."
  // s.58(3): claiming lower profit with total income above the exemption limit needs books (s.62) and audit (s.63).
  // FA26 s.40 amends only s.58(11)(a)(i) ("eligible assessee", Sl.1), not Sl.3 or the "specified assessee".
  const base = { expenses: d(0), otherIncome: d(0), regime: 'new' as const, age: 'below60' as const }
  it('limits: 50 lakh, or 75 lakh when cash is at most 5%', () => {
    expect(presumptive({ ...base, receipts: d(5000000), cashPct: d(6) })!.eligible).toBe(true)
    expect(presumptive({ ...base, receipts: d(5000001), cashPct: d(6) })!.eligible).toBe(false)
    expect(presumptive({ ...base, receipts: d(7500000), cashPct: d(5) })!.eligible).toBe(true)
    expect(presumptive({ ...base, receipts: d(7500001), cashPct: d(5) })!.eligible).toBe(false)
  })
  it('deemed profit is 50% of gross receipts; s.58(3) audit only above the exemption limit', () => {
    const r = presumptive({ ...base, receipts: d(4000000), cashPct: d(0), expenses: d(2500000) })!
    if (!r.eligible) throw new Error('expected eligible')
    expect(r.presumptiveIncome.toFixed()).toBe('2000000')
    expect(r.actualNeedsAudit).toBe(true) // claims 15,00,000 < 20,00,000, income > 4,00,000
    const low = presumptive({ ...base, receipts: d(700000), cashPct: d(0), expenses: d(400000) })!
    if (!low.eligible) throw new Error('expected eligible')
    expect(low.actualNeedsAudit).toBe(false) // claims 3,00,000: not above the Rs 4,00,000 nil slab
  })
})

// ACT s.196(2), s.197(2), s.198(3) (EVOLUTION-PLAN C3, 2026-11-24): for a resident whose total income less these gains is
// below the basic exemption limit, the gain is reduced by the shortfall. Before this, a student or retiree with Rs 3 lakh of
// short-term equity gains and no other income was shown Rs 62,400 of tax; the law gives 0. Numbers hand-worked from the rule.
describe('capital gains: the unused basic exemption comes off the gain', () => {
  const cg = (o: Partial<Parameters<typeof capitalGains>[0]>) => {
    const r = capitalGains({ asset: 'equity', buyDate: '2026-04-10', sellDate: '2026-09-10', buyPrice: d(500000), sellPrice: d(800000), expenses: d(0), slabPct: d(30), exemptionUsed: d(0), ...o })
    if ('error' in r) throw new Error(r.error)
    return r
  }
  it('STCG 3,00,000, no other income, new-regime limit 4,00,000: no tax', () => {
    const r = cg({ otherIncome: d(0), basicExemption: d(400000) })
    expect(r.taxableGain.toFixed()).toBe('0')
    expect(r.total.toFixed()).toBe('0')
    expect(r.shortfallUsed.toFixed()).toBe('300000')
  })
  it('STCG 3,00,000, other income 2,00,000: 1,00,000 taxable at 20% = 20,000 + cess 800', () => {
    const r = cg({ otherIncome: d(200000), basicExemption: d(400000) })
    expect(r.taxableGain.toFixed()).toBe('100000')
    expect(r.total.toFixed()).toBe('20800')
  })
  it('LTCG equity 6,00,000, other income 1,00,000: 6L - 3L unused - 1.25L = 1.75L at 12.5% = 21,875', () => {
    const r = cg({ buyDate: '2024-01-10', sellPrice: d(1100000), otherIncome: d(100000), basicExemption: d(400000) })
    expect(r.term).toBe('long')
    expect(r.taxableGain.toFixed()).toBe('175000')
    expect(r.tax.toFixed()).toBe('21875')
  })
  it('other income above the limit, or not given: exactly as before', () => {
    expect(cg({ otherIncome: d(900000), basicExemption: d(400000) }).total.toFixed()).toBe('62400')
    expect(cg({}).total.toFixed()).toBe('62400')
    expect(cg({}).shortfallUsed.toFixed()).toBe('0')
  })
  it('property with indexation: both methods are reduced, the lower tax still wins', () => {
    const r = cg({ asset: 'property', buyDate: '2024-06-01', sellDate: '2026-06-02', buyPrice: d(3630000), sellPrice: d(4000000), otherIncome: d(0), basicExemption: d(300000) })
    expect(r.indexed!.gain.toFixed()).toBe('0') // 1,60,000 indexed gain, all inside the 3,00,000 unused limit
    expect(r.tax.toFixed()).toBe('0')
  })
})

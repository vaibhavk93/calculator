import { D, type Dec } from '../decimal'
import { RULES_FY2026_27, type TaxRules } from './rules.FY2026-27'

/**
 * equity: listed shares / equity-fund units with STT paid (ss.196, 198).
 * debtFund: units of a fund with more than 65% in debt (s.76 "specified mutual fund").
 * property: land or building (s.197, with the s.197(3) indexation option).
 * gold: physical gold or jewellery (an "other" asset, 24 months).
 */
export type Asset = 'equity' | 'debtFund' | 'property' | 'gold'

export interface CgInput {
  asset: Asset
  /** YYYY-MM-DD */
  buyDate: string
  sellDate: string
  buyPrice: Dec
  sellPrice: Dec
  /** Brokerage, stamp duty on sale, agent fees: costs of the sale itself. */
  expenses: Dec
  /** Your slab rate, for gains taxed at slab rates. */
  slabPct: Dec
  /** Equity only: how much of the Rs 1.25 lakh LTCG exemption other sales this year already used. */
  exemptionUsed: Dec
  /**
   * Residents only, optional. Other taxable income this year (after deductions) and the basic exemption limit for the
   * person's regime and age. When other income is below the limit, the unused part reduces the gain first: Income-tax Act
   * 2025 s.196(2), s.197(2), s.198(3) (matched against the Gazette text, EVOLUTION-PLAN C3). Absent = assume the limit is
   * already used up by other income, which is what this calculator did before.
   */
  otherIncome?: Dec
  basicExemption?: Dec
}

export interface CgResult {
  term: 'short' | 'long'
  monthsHeld: number
  gain: Dec
  /** Gain after the equity LTCG exemption. */
  taxableGain: Dec
  ratePct: Dec
  /** 'slab' when taxed at the user's slab rate. */
  rateKind: 'flat' | 'slab'
  tax: Dec
  cess: Dec
  total: Dec
  /** The part of the basic exemption limit other income left unused, taken off the gain (0 when not given or none left). */
  shortfallUsed: Dec
  /** Property bought before 23 Jul 2024: both computations, the lower one used. */
  indexed?: { ciiBuy: number; ciiSell: number; indexedCost: Dec; gain: Dec; tax: Dec; flatTax: Dec; chosen: 'indexed' | 'flat' }
}

const DATE = /^(\d{4})-(\d{2})-(\d{2})$/
const parts = (s: string) => {
  const m = DATE.exec(s)
  return m ? { y: +m[1]!, m: +m[2]!, d: +m[3]! } : null
}
const iso = (y: number, m: number, d: number) => `${y}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`

/** Same day N months later, clamped to the month's last day. */
export function addMonths(date: string, n: number): string {
  const p = parts(date)!
  const total = p.y * 12 + (p.m - 1) + n
  const y = Math.floor(total / 12)
  const m = (total % 12) + 1
  const last = new Date(Date.UTC(y, m, 0)).getUTCDate()
  return iso(y, m, Math.min(p.d, last))
}

/** Whole months from a to b. */
export function wholeMonths(a: string, b: string): number {
  let n = 0
  while (addMonths(a, n + 1) <= b) n++
  return n
}

/** FY start year of a date: Jan-Mar belong to the previous year's FY. */
const fyOf = (date: string) => {
  const p = parts(date)!
  return p.m >= 4 ? p.y : p.y - 1
}

export function capitalGains(i: CgInput, r: TaxRules = RULES_FY2026_27): CgResult | { error: string } {
  const c = r.capitalGains
  const b = parts(i.buyDate)
  const s = parts(i.sellDate)
  if (!b || !s || isNaN(Date.UTC(b.y, b.m - 1, b.d)) || isNaN(Date.UTC(s.y, s.m - 1, s.d))) return { error: 'Enter both dates' }
  if (i.sellDate < i.buyDate) return { error: 'The sale date is before the purchase date' }
  if (i.sellDate < r.fyStart || i.sellDate > r.fyEnd) return { error: `These rules are for sales from ${r.fyStart} to ${r.fyEnd}` }
  if (i.buyPrice.isNegative() || i.sellPrice.isNegative() || i.expenses.isNegative() || i.exemptionUsed.isNegative() || i.otherIncome?.isNegative() || i.basicExemption?.isNegative()) return { error: 'Amounts cannot be negative' }
  if (i.asset === 'equity' && i.buyDate < c.equityGrandfatherBefore)
    return { error: 'Not supported yet: shares bought before 1 Feb 2018 need the 31 Jan 2018 price rule' }
  if (i.asset === 'property' && i.buyDate < c.ciiBaseFrom)
    return { error: 'Not supported yet: property bought before 1 Apr 2001 needs its value on that date' }

  const months = i.asset === 'equity' ? c.listedLongTermAfterMonths : c.otherLongTermAfterMonths
  const alwaysShort = i.asset === 'debtFund' && i.buyDate >= c.debtFundAlwaysShortFrom
  const term = !alwaysShort && i.sellDate > addMonths(i.buyDate, months) ? 'long' : 'short'
  const gain = i.sellPrice.minus(i.buyPrice).minus(i.expenses)
  // The unused basic exemption (s.196(2), s.197(2), s.198(3)): what other income leaves below the limit comes off the gain.
  const shortfall = i.otherIncome !== undefined && i.basicExemption !== undefined ? D.max(0, i.basicExemption.minus(i.otherIncome)) : new D(0)
  let shortfallUsed = new D(0)
  /** The gain after the unused exemption, remembering how much of it was used (never more than the gain). */
  const lessShortfall = (g: Dec) => {
    const used = D.min(shortfall, D.max(0, g))
    if (used.gt(shortfallUsed)) shortfallUsed = used
    return D.max(0, g.minus(used))
  }
  const cessOf = (t: Dec) => t.times(r.cessPct).div(100)
  const out = (taxableGain: Dec, ratePct: Dec, rateKind: 'flat' | 'slab', tax: Dec, indexed?: CgResult['indexed']): CgResult => ({
    term,
    monthsHeld: wholeMonths(i.buyDate, i.sellDate),
    gain,
    taxableGain,
    ratePct,
    rateKind,
    tax,
    cess: cessOf(tax),
    total: tax.plus(cessOf(tax)),
    shortfallUsed,
    indexed,
  })

  const zero = new D(0)
  if (gain.lte(0)) return out(zero, zero, 'flat', zero)

  if (term === 'short') {
    const g = lessShortfall(gain)
    if (i.asset === 'equity') {
      const rate = new D(c.equityStcgPct)
      return out(g, rate, 'flat', g.times(rate).div(100))
    }
    // At slab rates the income below the limit is untaxed anyway; taking the unused part off keeps the flat slab estimate honest.
    return out(g, i.slabPct, 'slab', g.times(i.slabPct).div(100))
  }

  const lt = new D(c.ltcgPct)
  if (i.asset === 'equity') {
    // s.198(3): the gain is first reduced by the unused limit, then tax is on what exceeds Rs 1.25 lakh.
    const left = D.max(0, new D(c.equityLtcgExemption).minus(i.exemptionUsed))
    const taxable = D.max(0, lessShortfall(gain).minus(left))
    return out(taxable, lt, 'flat', taxable.times(lt).div(100))
  }
  const flatGain = lessShortfall(gain)
  const flatTax = flatGain.times(lt).div(100)
  if (i.asset !== 'property' || i.buyDate >= c.propertyIndexationBoughtBefore) return out(flatGain, lt, 'flat', flatTax)

  // s.197(3): the excess of the 12.5% tax over 20%-with-indexation is ignored, so the lower one applies.
  const ciiBuy = c.cii[fyOf(i.buyDate)]
  const ciiSell = c.cii[fyOf(i.sellDate)]
  if (!ciiBuy || !ciiSell) return { error: 'No Cost Inflation Index for one of these years' }
  const indexedCost = i.buyPrice.times(ciiSell).div(ciiBuy)
  const indexedGain = lessShortfall(D.max(0, i.sellPrice.minus(indexedCost).minus(i.expenses)))
  const ip = new D(c.propertyIndexedPct)
  const indexedTax = indexedGain.times(ip).div(100)
  const chosen = indexedTax.lt(flatTax) ? 'indexed' : 'flat'
  const detail = { ciiBuy, ciiSell, indexedCost, gain: indexedGain, tax: indexedTax, flatTax, chosen } as const
  return chosen === 'indexed' ? out(indexedGain, ip, 'flat', indexedTax, detail) : out(flatGain, lt, 'flat', flatTax, detail)
}

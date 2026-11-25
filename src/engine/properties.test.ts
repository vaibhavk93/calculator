/**
 * Phase 3 of the evaluation (docs/evaluation/COVERAGE-MATRIX.md): rules every money calculation must obey, checked across many
 * inputs instead of one hand-picked value. Three kinds:
 * - independent oracle: a closed-form formula written here, not the engine's code;
 * - property: something that must always hold (more years never gives less);
 * - metamorphic: change the input in a known way, the output must change in a known way (double the deposit, double the value).
 * Inputs come from a seeded generator, so every run checks the same cases and a failure can be reproduced.
 */
import { describe, expect, it, vi } from 'vitest'
import { D, type Dec } from './decimal'
import { annualInvestment, lumpsum, rd, sip, swp } from './investments/invest'
import { goalSipMonths } from './investments/invest'
import { goalSipByMonths } from './investments/goalSip'
import { amortise, emi } from './loans/loan'

// Hundreds of seeded cases per property: 6-10 s each on a loaded machine, over vitest's 5 s default.
vi.setConfig({ testTimeout: 60_000 })

/** Small seeded generator (mulberry32): the same 60 cases every run. */
function rng(seed: number) {
  let a = seed >>> 0
  return () => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = a
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}
const CASES = 60
function cases<T>(seed: number, make: (r: () => number) => T): T[] {
  const r = rng(seed)
  return Array.from({ length: CASES }, () => make(r))
}
const money = (r: () => number) => new D(Math.round(500 + r() * 200_000))
const rate = (r: () => number) => new D((Math.round(r() * 2000) / 100).toFixed(2)) // 0.00% to 20.00%
const years = (r: () => number) => 1 + Math.floor(r() * 30)
const last = <T>(rows: T[]) => rows[rows.length - 1]!
/** Equal to 1 paisa per ₹1 crore: tight enough to catch a formula slip, loose enough for 40-digit rounding. */
const close = (a: Dec, b: Dec) => expect(a.minus(b).abs().lte(b.abs().times('1e-9').plus('0.01'))).toBe(true)

describe('independent oracles (closed-form formulas written here)', () => {
  it('yearly deposits at the start of each year: FV = P × ((1+r)^n − 1) ÷ r × (1+r)', () => {
    for (const { p, i, n } of cases(1, (r) => ({ p: money(r), i: rate(r), n: years(r) }))) {
      const rr = i.div(100)
      const fv = rr.isZero() ? p.times(n) : p.times(rr.plus(1).pow(n).minus(1)).div(rr).times(rr.plus(1))
      close(last(annualInvestment(p, i, n)).value, fv)
    }
  })

  it('monthly SIP at the start of each month: FV = P × ((1+i)^m − 1) ÷ i × (1+i), i = rate ÷ 1200', () => {
    for (const { p, i, n } of cases(2, (r) => ({ p: money(r), i: rate(r), n: years(r) }))) {
      const ii = i.div(1200)
      const m = n * 12
      const fv = ii.isZero() ? p.times(m) : p.times(ii.plus(1).pow(m).minus(1)).div(ii).times(ii.plus(1))
      close(last(sip(p, i, n)).value, fv)
    }
  })

  it('lump sum compounded yearly: A = P × (1 + r)^n', () => {
    for (const { p, i, n } of cases(3, (r) => ({ p: money(r), i: rate(r), n: years(r) }))) {
      close(last(lumpsum(p, i, n)).value, p.times(i.div(100).plus(1).pow(n)))
    }
  })

  it('EMI: P × i × (1+i)^n ÷ ((1+i)^n − 1), and P ÷ n at 0%', () => {
    for (const { p, i, n } of cases(4, (r) => ({ p: money(r).times(50), i: rate(r), n: 12 * years(r) }))) {
      const ii = i.div(1200)
      const want = ii.isZero() ? p.div(n) : p.times(ii).times(ii.plus(1).pow(n)).div(ii.plus(1).pow(n).minus(1))
      close(emi(p, i, n), want)
    }
  })
})

describe('properties (must always hold)', () => {
  it('growth: at a return of 0 or more, value is never below what was put in, and at 0% it equals it', () => {
    for (const { p, i, n } of cases(5, (r) => ({ p: money(r), i: rate(r), n: years(r) }))) {
      for (const rows of [sip(p, i, n), annualInvestment(p, i, n), lumpsum(p, i, n)]) {
        const end = last(rows)
        expect(end.value.gte(end.invested.minus('0.01'))).toBe(true)
      }
      close(last(sip(p, new D(0), n)).value, p.times(n * 12))
    }
  })

  it('more years, a higher rate or a bigger deposit never gives less', () => {
    for (const { p, i, n } of cases(6, (r) => ({ p: money(r), i: rate(r), n: years(r) }))) {
      for (const f of [sip, annualInvestment, lumpsum] as const) {
        const base = last(f(p, i, n)).value
        expect(last(f(p, i, n + 1)).value.gte(base)).toBe(true)
        expect(last(f(p, i.plus(1), n)).value.gte(base)).toBe(true)
        expect(last(f(p.plus(100), i, n)).value.gte(base)).toBe(true)
      }
      expect(rd(p, i.plus(1), n * 12).gte(rd(p, i, n * 12))).toBe(true)
    }
  })

  it('a loan schedule paid at its own EMI ends at zero, and total paid is at least the loan', () => {
    for (const { p, i, n } of cases(7, (r) => ({ p: money(r).times(50), i: rate(r), n: 12 * Math.min(years(r), 25) }))) {
      const pay = emi(p, i, n)
      const rows = amortise(p, i, pay)
      expect(rows).not.toBeNull()
      expect(rows!.length).toBe(n)
      expect(last(rows!).balance.abs().lte('0.01')).toBe(true)
      expect(pay.times(n).gte(p.minus('0.01'))).toBe(true)
    }
  })
})

describe('metamorphic (change the input in a known way)', () => {
  it('doubling every deposit doubles the value (SIP, yearly, lump sum, RD) and doubles the EMI', () => {
    for (const { p, i, n } of cases(8, (r) => ({ p: money(r), i: rate(r), n: years(r) }))) {
      for (const f of [sip, annualInvestment, lumpsum] as const) close(last(f(p.times(2), i, n)).value, last(f(p, i, n)).value.times(2))
      close(rd(p.times(2), i, n * 12), rd(p, i, n * 12).times(2))
      close(emi(p.times(2), i, n * 12), emi(p, i, n * 12).times(2))
    }
  })

  it('round trip: the SIP a goal calculator asks for, invested, reaches the goal', () => {
    for (const { t, i, n } of cases(9, (r) => ({ t: money(r).times(100), i: rate(r), n: years(r) }))) {
      const need = goalSipMonths(t, i, n * 12, new D(0))
      expect(need).not.toBeNull()
      close(last(sip(need!, i, n)).value, t)
    }
  })

  it('the two goal-SIP calculators agree when nothing is saved yet', () => {
    for (const { t, i, n } of cases(10, (r) => ({ t: money(r).times(100), i: rate(r), n: years(r) }))) {
      const a = goalSipMonths(t, i, n * 12, new D(0))
      const b = goalSipByMonths(t, i, n * 12, new D(0))
      expect(a).not.toBeNull()
      expect(b).not.toBeNull()
      close(a!, b!.sip)
    }
  })

  it('SWP: doubling the money and the withdrawal leaves how long it lasts unchanged', () => {
    for (const { c, i } of cases(11, (r) => ({ c: money(r).times(100), i: rate(r) }))) {
      const w = c.div(120).toDecimalPlaces(2)
      expect(swp(c.times(2), w.times(2), i).months).toBe(swp(c, w, i).months)
    }
  })
})

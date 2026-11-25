import { describe, expect, it } from 'vitest'
import { D, type Dec } from './decimal'
import { emi, prepay, schedule, sum } from './loans/loan'
import { extraEmiPlan } from './loans/extraEmi'
import { epf, fd, rd, swp } from './investments/invest'
import { fdMaturity } from './investments/fdMaturity'
import { gratuity } from './tax/gratuity'
import { inHandSalary } from './tax/incomeTax'
import { RULES_FY2026_27 } from './tax/rules.FY2026-27'

/**
 * EVOLUTION-PLAN C9: calculators that had never been compared with an outside source. Every figure below is
 * copied from the named document, read 2026-11-25. Where a source prints a rounded figure, the engine's
 * full-precision value is rounded the same way before comparing. Grades are in docs/VERIFICATION.md.
 */

const d = (v: string | number) => new D(v)

// ---- Loan prepayment -------------------------------------------------------------------------------------
// ICICI Bank, "What is Home Loan Prepayment and How it Works", read 2026-11-25:
// https://www.icici.bank.in/blogs/loan/what-is-loan-prepayment-and-how-it-works
// Loan 20,00,000 at 9% for 20 years: EMI 17,995; total interest 23,18,687. Start of year 11: opening principal
// 14,20,518. Example 1, prepay all of it: "Interest amount saved 7,38,825", "about 119 months" sooner.
// Example 2, pay 5,000 more every month from year 11 (EMI 22,995): interest saved 2,44,067, tenure 36 months less.
describe('Loan prepayment: ICICI Bank worked example', () => {
  const p = d(2000000)
  const base = schedule(p, d(9), 240)
  const after120 = base[119]!.balance

  it('EMI 17,995 and the opening principal of year 11, 14,20,518', () => {
    expect(emi(p, d(9), 240).toFixed(0)).toBe('17995')
    expect(after120.toFixed(0)).toBe('1420518')
  })

  it('total interest within Rs 5 of the bank\'s 23,18,687 (the bank rounds the EMI; we do not)', () => {
    // Engine: 23,18,684.59. ICICI's total is 240 rounded EMIs less the loan; loan.ts says a bank table can
    // differ by a few rupees for exactly this reason.
    expect(sum(base, 'interest').minus(2318687).abs().lt(5)).toBe(true)
  })

  it('prepaying the whole year-11 balance saves 7,38,825 of interest and 119 months', () => {
    // The whole balance (14,20,517.80) is 'clears' in the engine. Paying the bank's printed figure less Re 1
    // leaves Rs 0.80, paid as one more EMI: 119 months saved, interest saved within Re 1 of the bank's.
    expect(prepay(p, d(9), 240, d(1420518), 120, 'reduceTenure')).toBe('clears')
    const r = prepay(p, d(9), 240, d(1420517), 120, 'reduceTenure')
    if (r === null || r === 'clears') throw new Error('expected a schedule')
    expect(r.monthsSaved).toBe(119)
    expect(r.interestSaved.minus(738825).abs().lt(1)).toBe(true)
    // Interest in EMIs 121-240 of the plain schedule: 7,38,824.50 here, 7,38,825 in the bank's rounded table.
    expect(sum(base.slice(120), 'interest').minus(738825).abs().lt(1)).toBe(true)
  })

  it('5,000 extra every month from year 11 saves 2,44,067 and 36 months', () => {
    const x = extraEmiPlan(after120, d(9), 120, d(5000), d(0))!
    expect(x.emi.toFixed(0)).toBe('17995')
    expect(x.monthsSaved).toBe(36)
    expect(x.interestSaved.toFixed(0)).toBe('244067')
  })
})

// ---- Fixed deposit -----------------------------------------------------------------------------------------
// ICICI Bank FD calculator page, read 2026-11-25: https://www.icici.bank.in/calculators/fd-calculator.html
// "A = P (1 + r/n)^(n*t)"; "invests Rs 1,00,000 in an FD at an interest rate of 6.60% per annum for 3 years ...
// compounded quarterly, they get a total amount of ~Rs 1,21,699 at maturity".
// HDFC Bank FD calculator page, read 2026-11-25: https://www.hdfc.bank.in/fixed-deposit/fd-calculator
// "Rs 1,00,000 ... for 5 years at an interest rate of 7% per annum, compounded quarterly ... approximately Rs 1,41,000".
describe('FD: bank calculator worked examples', () => {
  it('ICICI: 1,00,000 at 6.60% quarterly for 3 years = 1,21,699', () => {
    expect(fd(d(100000), d('6.6'), d(3), 4).toFixed(0)).toBe('121699')
    const r = fdMaturity(d(100000), d('6.6'), d(3), 'years', new Date(2026, 0, 1), 'quarterly')!
    expect(r.amount.toFixed(0)).toBe('121699')
  })
  it('HDFC: 1,00,000 at 7% quarterly for 5 years is "approximately 1,41,000" (engine 1,41,477.82)', () => {
    const v = fd(d(100000), d(7), d(5), 4)
    expect(v.gte(141000) && v.lt(142000)).toBe(true)
  })
})

// ---- Recurring deposit -------------------------------------------------------------------------------------
// India Post, savings schemes e-book, version 2.0, "Date: 07.10.2024", rates "applicable from 01.04.2024 to
// 31.12.2024", read 2026-11-25:
// https://www.indiapost.gov.in/api/documents/file/103pg0i2m4g701grd3jv2e3da860fhn10sjr80fiob3ennq01gju3mn7q07234
// p.6: "Rate of interest is 6.7% per annum". p.7: "For a deposit of Rs.1500/- for 60 months, there is a
// possibility to receive Rs.107,049/-". The e-book does not state the compounding; the figure matches quarterly.
describe('RD: India Post e-book example', () => {
  it('1,500 a month for 60 months at 6.7% = 1,07,049', () => {
    expect(rd(d(1500), d('6.7'), 60).toFixed(0)).toBe('107049') // engine 1,07,048.74
  })
})

// ---- SWP ---------------------------------------------------------------------------------------------------
// Motilal Oswal Mutual Fund, SWP calculator page, "What Is the SWP calculator Formula?", read 2026-11-25:
// https://www.motilaloswalmf.com/calculators/swp-calculator
// "Month 1: Investment amount= Rs 12,00,000. Monthly return = Rs 10,000. Withdrawal = Rs 20,000. Remaining corpus =
// Rs 11,90,000." "Corpus = Rs 11,90,000. Monthly return = Rs 9,916. Withdrawal = Rs 20,000. Remaining = Rs 11,79,916."
// 10,000 on 12,00,000 is 10% ÷ 12: the month's return is added, then the withdrawal is taken. The page drops paise.
describe('SWP: fund house month-by-month example', () => {
  const step = (bal: Dec) => {
    const ret = bal.times(d(10).div(1200))
    return { ret, next: bal.plus(ret).minus(20000) }
  }
  it('the page\'s two months, by the page\'s rule', () => {
    const m1 = step(d(1200000))
    expect(m1.ret.toFixed(0)).toBe('10000')
    expect(m1.next.toFixed()).toBe('1190000')
    const m2 = step(m1.next)
    expect(m2.ret.floor().toFixed()).toBe('9916')
    expect(m2.next.floor().toFixed()).toBe('1179916')
  })
  it('swp() follows that rule: its first year-end equals 12 of those steps', () => {
    let bal = d(1200000)
    for (let m = 0; m < 12; m++) bal = step(bal).next
    expect(swp(d(1200000), d(20000), d(10)).yearEnd[0]!.minus(bal).abs().lt('1e-9')).toBe(true)
  })
})

// ---- EPF interest ------------------------------------------------------------------------------------------
// Employees' Provident Funds Scheme, 2026, G.S.R. 525(E), 29 Jun 2026 (supersedes the 1952 Scheme), Gazette
// CG-DL-E-01072026-273957, read 2026-11-25: https://egazette.gov.in/WriteReadData/2026/273957.pdf
// Para 42(1)(a): "interest shall be credited to the member's account on monthly running balance basis ...
// (i) on the amount at the credit of a member on the last day of the preceding year ... interest for twelve
// months; ... (iii) on all the sums credited to the member's account after the last day of the preceding year,
// interest from the 1st day of the month succeeding the month of credit to the end of the current year;
// (iv) the total amount of interest shall be rounded to the nearest rupee (fifty paise or more to be counted as
// the next higher rupee)." The 1952 Scheme para 60(2)(a) had the same words.
// So in a 12-month year a credit in month k earns 12 - k months: April's earns 11, March's none.
// ASSUMPTION (ours, not the Scheme's): each month's contribution is credited in that same month.
describe('EPF: Scheme 2026 para 42 interest method', () => {
  // 1,000 a month (10% of a 10,000 basic, nothing from the employer, no pension part).
  const run = (ratePct: string, years: number) =>
    epf({ basic: d(10000), employeePct: d(10), employerPct: d(0), growthPct: d(0), years, ratePct: d(ratePct), epsSharePct: d(0), wageCeiling: d(0) })

  it('year 1 at 12%: credits earn 11 + 10 + ... + 0 = 66 months: 1,000 x 66 x 1% = 660', () => {
    const [y1] = run('12', 1)
    expect(y1!.invested.toFixed()).toBe('12000')
    expect(y1!.value.toFixed()).toBe('12660') // the old method (interest from the month of credit) gave 12,780
  })
  it('year 2: the opening 12,660 earns 12 months; total 2,179.20 rounds to 2,179 (iv)', () => {
    const rows = run('12', 2)
    expect(rows[1]!.value.toFixed()).toBe('26839') // 12,660 + 12,000 + 1,519.20 + 660 = 26,839.20 -> 26,839
  })
  it('fifty paise or more rounds up: 1,000 x 66 x 8.25% / 12 = 453.75 -> 454', () => {
    expect(run('8.25', 1)[0]!.value.toFixed()).toBe('12454')
  })
})

// ---- Gratuity ----------------------------------------------------------------------------------------------
// Code on Social Security, 2020 (No. 36 of 2020), Gazette CG-DL-E-29092020-222111, read 2026-11-25:
// https://egazette.gov.in/WriteReadData/2020/222111.pdf
//  s.53(1) p.41: payable after "continuous service for not less than five years".
//  s.53(2) p.41-42: "For every completed year of service or part thereof in excess of six months ... fifteen
//    days' wages ... based on the rate of wages last drawn".
//  s.53(3) p.42: "shall not exceed such amount as may be notified by the Central Government."
//  s.53 Explanation 3, p.42: "in the case of a monthly rated employee, the fifteen days' wages shall be calculated
//    by dividing the monthly rate of wages last drawn by him by twenty-six and multiplying the quotient by fifteen."
//  s.164(2)(a): any "notification ... made" under a repealed enactment "shall be deemed to have been done ... under
//    the corresponding provisions of this Code ... till they are repealed".
// S.O. 1420(E), 29 Mar 2018, Ministry of Labour, under s.4(3) of the Payment of Gratuity Act 1972, Gazette p.2:
//   "the amount of gratuity payable to an employee under the said Act shall not exceed twenty lakh rupees."
//   https://egazette.gov.in/WriteReadData/2018/184299.pdf . No later s.53(3) notification was found (a Rs 25 lakh
//   figure in the press is the central government's own CCS rules, a different law), so Rs 20 lakh carries over.
// S.O. 1213(E), 8 Mar 2019, CBDT Notification 16/2019, under s.10(10)(iii) of the 1961 Act: "twenty lakh rupees as
//   the limit" for employees not covered: https://egazette.gov.in/WriteReadData/2019/199504.pdf
describe('Gratuity: Code on Social Security s.53 and the Rs 20 lakh notifications', () => {
  const g = (wage: number, years: number, months: number, covered = true, received: number | null = null) =>
    gratuity({ wage: d(wage), years, months, covered, received: received === null ? null : d(received) })!

  it('the rule pack holds the statute\'s numbers', () => {
    const k = RULES_FY2026_27.gratuity
    expect([k.coveredDays, k.coveredDivisor, k.ceiling, k.exemptLimit, k.minYears, k.roundUpAfterMonths]).toEqual(['15', '26', '2000000', '2000000', 5, 6])
  })
  it('15/26 of the last monthly wage per year; 7 extra months count as a year, 6 do not', () => {
    expect(g(50000, 10, 7).formula.toFixed(2)).toBe('317307.69') // 50,000 / 26 x 15 x 11
    expect(g(50000, 10, 6).formula.toFixed(2)).toBe('288461.54') // 50,000 / 26 x 15 x 10
  })
  it('covered: capped at Rs 20,00,000 (S.O. 1420(E), carried by s.164(2)(a))', () => {
    const r = g(200000, 30, 0) // formula 34,61,538.46
    expect(r.payable.toFixed()).toBe('2000000')
  })
  it('not covered: tax-free part limited to Rs 20,00,000 (S.O. 1213(E))', () => {
    const r = g(200000, 25, 0, false, 2500000) // half-month formula 25,00,000, received 25,00,000
    expect(r.exempt.toFixed()).toBe('2000000')
    expect(r.taxable.toFixed()).toBe('500000')
  })
})

// ---- In-hand salary ----------------------------------------------------------------------------------------
// No outside worked example of a whole payslip was found. Each step is pinned to its own primary source instead:
//  PF 12%: Code s.16(1)(a) p.24-25: "ten per cent. of the wages", with "twelve per cent." substituted for notified
//    establishments (the screen's 12% default; it stays an input).
//  Gratuity set aside in the CTC: s.53 Explanation 3 above, 15/26 of a month's basic for each year.
//  Standard deduction Rs 75,000, new-regime slabs and the s.156(2) rebate: Income-tax Act 2025, pinned in
//    tax/primarySources.test.ts. Professional tax is the user's own figure (a state levy).
describe('In-hand salary: each step from its statute', () => {
  it('CTC 12,00,000, basic 50%, PF 12% both sides, gratuity in CTC, PT 200 a month', () => {
    const s = inHandSalary({
      ctc: d(1200000), basicPct: d(50), pfPct: d(12), employerPfInCtc: true, gratuityInCtc: true,
      professionalTaxMonthly: d(200), hraExempt: d(0), age: 'below60',
    })!
    expect(s.basic.toFixed()).toBe('600000')
    expect(s.employerPf.toFixed()).toBe('72000') // 12% of 6,00,000
    expect(s.gratuity.toFixed(2)).toBe('28846.15') // 50,000 / 26 x 15
    expect(s.grossSalary.toFixed(2)).toBe('1099153.85')
    // New regime: 10,99,153.85 - 75,000 = 10,24,153.85 (rounded to 10,24,150); tax 20,000 + 22,415 = 42,415, all
    // rebated under s.156(2)(a) because income is under 12 lakh. So no income tax.
    expect(s.regime).toBe('new')
    expect(s.incomeTax.toFixed()).toBe('0')
    expect(s.annualInHand.toFixed(2)).toBe('1024753.85') // 10,99,153.85 - 72,000 - 2,400
    expect(s.monthlyInHand.toFixed(2)).toBe('85396.15')
  })
})

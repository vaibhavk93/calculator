/**
 * Every investment rate, limit and rule that can change. Checked 2026-11-06.
 * Full reading, with the host named for every document: `docs/history/RESEARCH-BLOCKED-2026-11-06.md` section 1.
 *
 * CONFIRMED from a primary source:
 * - PPF deposit limits, 15-year term, 5-year extension blocks: Public Provident Fund Scheme, 2019
 *   (Gazette notification G.S.R. 915(E), 12 Dec 2019), paras 4, 11, 12.
 *   https://www.indiapost.gov.in/documents/offerings/schemesandservices/posb/PublicProvidentFundScheme2019English.pdf
 *   Para 4: "not less than five hundred rupees and not more than one lakh fifty thousand rupees ... in a year".
 * - **PPF 7.1% (upgraded from "example only" on 2026-11-06.)** Two primary documents together:
 *   (1) Office Memorandum F.No.1/4/2019-NS, 30.09.2026, Ministry of Finance, DEA (Budget Division):
 *   the Oct-Dec 2026 rates "shall remain unchanged from those notified for the second quarter". The OM
 *   carries rates forward but contains no table. dea.gov.in refuses automated fetches; the scan read was
 *   https://www.staffnews.in/wp-content/uploads/2026/10/ECE_15533.pdf (a staff-news host, not dea.gov.in).
 *   (2) The number itself from the National Savings Institute rate page (nsiindia.gov.in,
 *   InternalPage.aspx?Id_Pk=178): PPF 7.1%, in force since 01.04.2020.
 *   **Still reset every quarter** — see `RATES_AS_OF.until`. Jan-Mar 2027 is not announced (due ~30 Dec 2026).
 * - EPS wage ceiling Rs 25,000 a month from 17 Sep 2026: S.O. 5109(E), Ministry of Labour, for the
 *   purposes of Chapter III of the Code on Social Security, replacing S.O. 2702(E) (Rs 15,000).
 *   https://www.labour.gov.in/static/uploads/2026/09/2b0f1dbbd3769fc388416186ec145328.pdf
 *   Still an editable input: it is the statutory ceiling, not necessarily what a given payslip uses.
 * - EPF interest METHOD (not the rate), read 2026-11-25: Employees' Provident Funds Scheme, 2026,
 *   G.S.R. 525(E), 29 Jun 2026, para 42(1)(a): opening balance earns 12 months, a credit earns from the month
 *   after it, the year's total rounded to the rupee. https://egazette.gov.in/WriteReadData/2026/273957.pdf
 *   Used by `epf()` in invest.ts; tests in src/engine/outsideSources.test.ts.
 * - EPF and EPS contribution limits, read 2026-11-25: Code on Social Security s.16(1)(a), Gazette p.24-25,
 *   employer "ten per cent. of the wages", "twelve per cent." for notified establishments; s.16(1)(b)(i), the
 *   pension part "not exceeding eight and one-third per cent. of the wages". 8.33% is that upper limit; the
 *   Pension Scheme's own paragraph was not read.
 *   https://egazette.gov.in/WriteReadData/2020/222111.pdf
 *
 * NOT CONFIRMED from a primary source, so the app shows these only as example defaults, labelled
 * "example rate, enter your own":
 * - EPF interest 8.25%: a Central Board of Trustees *recommendation* for FY 2025-26 only, still awaiting
 *   Government notification; the FY 2026-27 rate is not declared at all. The EPFO circular URL 404s.
 * - EPS share 8.33% of wages: the Code's upper limit (above); the Pension Scheme text itself not read.
 * - NPS minimum annuity share and annuity rate: PFRDA exit rules have been revised; not checked.
 *
 * STILL BLOCKED, deliberately not built (a missing calculator is recoverable, a wrong number is not):
 * - Post Office RD: no rule text stating quarterly compounding could be found. The scheme rules
 *   (nsiindia.gov.in Id_Pk=165) give the Rs 100 minimum and 5-year term but no compounding wording.
 * - VPF: depends on the unnotified EPF rate above.
 */

/** Small-savings rates are reset every quarter: this pack is stale from 1 Jan 2027. */
export const RATES_AS_OF = { asOf: '2026-11-06', until: '2027-01-01' } as const

export const PPF = {
  minYearly: '500',
  maxYearly: '150000',
  termYears: 15,
  extensionBlockYears: 5,
  confirmed: '2026-11-06',
  /** Primary-confirmed (see the header). Still quarterly-reset, so the screen keeps it editable. */
  rate: '7.1',
  rateSource: 'OM F.No.1/4/2019-NS, 30.09.2026',
} as const

/** Example defaults only. Never present these as the official rate. */
export const EXAMPLE = {
  /** @deprecated Use `PPF.rate` — this is now primary-confirmed, not an example. Kept so old imports compile. */
  ppfRate: PPF.rate,
  epfRate: '8.25',
  epsShare: '8.33',
  /** Statutory ceiling, S.O. 5109(E) from 17 Sep 2026 (was 15000). Still editable: payslips vary. */
  epsWageCeiling: '25000',
  npsAnnuityShare: '40',
  npsAnnuityRate: '6',
} as const

/**
 * Deposit insurance (DICGC), read 2026-11-06 from https://www.dicgc.org.in/guide-to-deposit-insurance and
 * https://www.dicgc.org.in/FAQs. Rs 5,00,000 per depositor per bank "in the same right and capacity", principal
 * and interest together. All individual-capacity accounts at one bank (all branches, all types) share one limit;
 * joint, partner, guardian and trustee accounts insure separately; different banks insure separately.
 * Press talks of Rs 7.5 lakh (secondary): no notification found, so it is NOT used. No start date is printed:
 * a primary date for when Rs 5 lakh began was not found.
 */
export const DICGC = {
  cover: '500000',
  source: 'DICGC, Guide to Deposit Insurance and FAQs',
  confirmed: '2026-11-06',
} as const

/**
 * Small-savings pack, read 2026-11-06 (`docs/history/RESEARCH-BLOCKED-2026-11-06.md` section 1).
 * RATES: the Oct-Dec 2026 quarter is "unchanged from those notified for the second quarter"
 * (OM F.No.1/4/2019-NS, 30.09.2026, DEA Budget Division; read from the scan at
 * https://www.staffnews.in/wp-content/uploads/2026/10/ECE_15533.pdf, a staff-news host). The OM carries
 * rates forward and has no table, so each number comes from the National Savings Institute rate page
 * `https://www.nsiindia.gov.in/InternalPage.aspx?Id_Pk=<rateId>`, whose last row ends 30.09.2026.
 * RULES (limits, term, payout) come from the scheme rule text at `Id_Pk=<ruleId>`. A rate is NEVER copied from
 * a rule text: those still carry 2020 rates (SCSS 7.4%, MIS 6.6%, TD 5.5/6.7%, NSC table 6.8%).
 * Jan-Mar 2027 is not announced (due ~30 Dec 2026): every screen says "official to 31 Dec 2026".
 *
 * STILL BLOCKED, not built: Post Office RD (no compounding wording in the rule text), VPF/EPF (rate unnotified).
 */
export const SMALL_SAVINGS_SOURCE = 'OM F.No.1/4/2019-NS, 30.09.2026'
export const OFFICIAL_TO = '31 Dec 2026'

/** Sukanya Samriddhi: rate Id_Pk 179 (8.2% since 01.01.2024), rules 171 / 89. */
export const SSY = {
  rate: '8.2',
  minYearly: '250',
  maxYearly: '150000',
  /** Account may be opened until the girl is this old. */
  openUntilAge: 10,
  /** Deposits for 15 years from opening; the account matures 21 years from opening. */
  depositYears: 15,
  termYears: 21,
} as const

/** National Savings Certificate: rate 182 (7.70% since 01-04-2023), rules 167 / 90. Interest compounds yearly, "deemed reinvested". */
export const NSC = { rate: '7.7', min: '1000', years: 5 } as const

/** Senior Citizens Savings Scheme: rate 181 (8.20% since 1.04.2023), rules 168 / 62. Interest paid quarterly; unclaimed interest earns nothing. */
export const SCSS = { rate: '8.2', min: '1000', max: '3000000', multiple: '1000', years: 5, minAge: 60 } as const

/** Kisan Vikas Patra: rate 180 (7.5%, matures in 115 months), rules 170 / 56. "Deposit ... shall double on maturity." */
export const KVP = { rate: '7.5', months: 115, min: '1000' } as const

/** Monthly Income Scheme: rate 183 (7.4%), rules 166 / 57. Interest paid monthly. */
export const MIS = { rate: '7.4', min: '1000', maxSingle: '900000', maxJoint: '1500000', years: 5 } as const

/**
 * Post Office Time Deposit: rates 185 (1/2/3/5 years: 6.90 / 7.00 / 7.10 / 7.50%), rules 164 / 58.
 * The rule text says "compounded on quarterly basis and payable ... at the end of each year", and the rate on the
 * opening date holds to maturity. **ASSUMPTION:** the text does not say whether the yearly interest is paid out to
 * you or stays in the deposit, so the screen offers both and defaults to "paid out" (the rule's wording).
 */
export const TD = { rates: { 1: '6.9', 2: '7', 3: '7.1', 5: '7.5' } as Record<number, string> } as const


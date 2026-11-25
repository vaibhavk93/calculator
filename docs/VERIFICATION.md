# Verification ledger

How each calculator was actually checked, as of **2026-11-02** (rows dated 2026-11-25 were re-checked that day, EVOLUTION-PLAN C9). Source: the build workers' own reports
and the test comments. Update a row when you check something; never upgrade a row on a hunch.

**Status key**

| Mark | Meaning |
|---|---|
| **A** | Matches an outside source (law text, regulator, published table, Excel/R documentation) |
| **B** | Outside source recalled from memory or a secondary site, plus a second-method recomputation |
| **C** | Recomputed a second way only. No outside source |
| **D** | Hand-worked numbers only (plain arithmetic or calendar rules) |

A wrong number that looks right is the worst failure here, so rows marked **C** or **D** that handle
**money you might act on** are the ones to cross-check first (last column).

## What the app shows

A result carries a quiet "Checked against <source>" line only for tools rated **A** here: unit converter, GST (preset rates), EMI, home loan tax (rules), card EMI (GST rate), investment return (XIRR), PPF (limit and term), income tax (slabs), A/B sample size. It is the `verified` field on the tool spec. Rows rated B, C or D show nothing, because "recomputed only" is not a claim worth printing. When a row is upgraded to A, add `verified` to that spec.

## Everyday

| Calculator | Status | Basis | Next cross-check |
|---|---|---|---|
| Unit converter | A | NIST SP 811 exact factors | — |
| GST | A for presets, D for arithmetic | PIB release, 3 Sep 2025 (5 / 18 / 40%) | — |
| Currency | A for rates, D for cross rates | ECB via Frankfurter, dated 2026-10-30. Bundled snapshot, **not live** | Live refresh (not built) |
| Fuel efficiency | B | mpg conversions recalled from memory | — |
| Discount, tip, unit price, number base, fuel cost, grade average | D | Plain arithmetic | — |
| Split allocation (Tip and split shares) | D | Largest-remainder method. Tests check the shares always add to the total exactly (100/3, 0.01/3, 1/7, weights, zero, negative). No outside source needed: it is integer arithmetic | — |
| Date calculator, world time | D | Calendar and time-zone rules | — |
| Body metrics (BMI, BMR, ideal weight, body fat) | D | Published coefficients, not compared with another calculator | Low priority |
| Ovulation | D | Rule given in the brief, **no clinical source** | Low priority. Not contraception |

## Loans

| Calculator | Status | Basis | Next cross-check |
|---|---|---|---|
| EMI | **A** | Bajaj Finserv tables, Excel PMT | — |
| Amortisation schedule | A | Property test: balance ends at 0, principal sums to loan | — |
| Prepayment (reduce tenure) and extra EMI | **A** (2026-11-25) | ICICI Bank article "What is Home Loan Prepayment and How it Works": 20,00,000 at 9% for 20 years, EMI 17,995, year-11 opening principal 14,20,518 (all match after rounding); prepaying it saves 7,38,825 and "about 119 months" (engine 7,38,824.50, 119); 5,000 extra a month from year 11 saves 2,44,067 and 36 months (engine 2,44,067.19, 36). Total interest 23,18,684.59 vs the bank's 23,18,687 (the bank rounds the EMI). `outsideSources.test.ts` | — |
| Prepayment (reduce EMI), rate change, reverse EMI | **C** | Second method (NPER, inverse EMI). No outside example found for the reduce-EMI mode | A bank's reduce-EMI illustration |
| Balance transfer, credit card EMI | **D** | Hand check | **Yes**: one real card statement |
| Compare loan offers: rate with fee | **D**, one property pinned | Shown as the NOMINAL yearly rate (monthly IRR × 12), the form the offers are typed in; a fee-free offer returns its own rate exactly (8.5% for 240 months, `loan.test.ts`). Until 2026-11-24 it showed the effective rate ((1+m)^12 − 1), so a fee-free 8.5% offer read 8.84%. The tools1 browser case recomputes it independently (8.5275% for its offer 1) | A bank's APR disclosure for a loan with a fee |
| Pay off several loans (C13) | **C** | Month-by-month plan (each EMI first, the rest to the first open loan, cleared EMIs roll on, last instalment is only what is left). Hand-worked one loan (₹1,000 at 12%, EMI 600: 2 months, ₹14.10 interest) and the first month of a two-loan case. Reference totals for two- and three-loan cases (months, interest, order, avalanche vs snowball) come from a separate exact-fraction re-run of the same method in Python, written for this check, **not an outside calculator**. No lender or bank tool was compared | **Yes**: a debt-payoff calculator or a lender statement, for avalanche vs snowball on the same loans |
| Money runway (C12) | **D** | Hand-worked: ₹7,00,000 at ₹85,000 a month = 8 months, 7 days, rounded down (20,000 ÷ 85,000 × 30 = 7.06). Part-pay interest saved hand-checked on ₹1,000 at 12%, EMI 600, ₹500 paid (₹9.10, one month sooner). Month = 30 days for the leftover days, by our choice. Uses the same loan maths as prepayment | Low: plain division. The part-pay figure (**C**) should be compared with a bank's prepayment calculator |
| Loan term box ("18 months", "20 years") | **D** | Parsing only, no new maths: 1.5 years = 18 months, a bare number is years, anything not a whole number of months is refused. Old saved cards (number plus years/months pick) are migrated and give identical results, tested | — |
| Home loan tax benefit | A for rules, D for results | Income-tax Act 2025 gazette sections read directly | An official worked example, if one exists |
| Card EMI GST (18%) | A | CBIC notifications 11/2017 and 12/2017 | — |
| Simple vs compound interest | B | NCERT examples, recalled | — |
| Typical loan rates | n/a | SBI only. Education, gold and car shown without rates | Add only with a dated source |

## Investments

| Calculator | Status | Basis | Next cross-check |
|---|---|---|---|
| XIRR / CAGR | A for XIRR, C for CAGR | Excel XIRR documentation example, matched to 8 places | — |
| PPF yearly limit, term, extensions | A | PPF Scheme 2019 gazette | — |
| PPF maturity figure | B | Published calculator figure, recalled | The official India Post calculator |
| SIP | B | ₹5,000 at 12% for 10 years = ₹11,61,695, recalled, plus month-by-month recomputation | A fund house SIP calculator |
| RD | **A** (2026-11-25) | India Post savings e-book v2.0, 07.10.2024 (indiapost.gov.in), p.6-7: 6.7%, "Rs.1500/- for 60 months ... Rs.107,049/-". Engine 1,07,048.74. The e-book does not state the compounding; quarterly matches. `outsideSources.test.ts` | — |
| Lumpsum | B | Standard compound interest | — |
| FD (quarterly compounding) | **A** (2026-11-25) | ICICI Bank FD calculator page: 1,00,000 at 6.60% quarterly for 3 years "~Rs 1,21,699"; engine 1,21,699.44 (`fd` and `fdMaturity`). HDFC Bank page: 7% for 5 years "approximately Rs 1,41,000"; engine 1,41,477.82. Part periods and odd days still unproven (below) | — |
| SWP | **A** for the monthly convention (2026-11-25) | Motilal Oswal MF SWP page prints two months: 12,00,000 at 10%, 20,000 a month: 11,90,000 then 11,79,916 (return 9,916). Same rule as `swp()` (rate ÷ 12, return then withdrawal); the year-end equals 12 of those steps. Run-out month count is the same loop, not separately sourced | — |
| EPF interest method | **A** (2026-11-25), **engine fixed** | EPF Scheme 2026, G.S.R. 525(E), 29 Jun 2026, para 42(1)(a): a credit earns "from the 1st day of the month succeeding the month of credit", total rounded to the rupee. **The engine gave every contribution one month too many and did not round** (1,000 a month at 12%: 780 instead of 660). Fixed in `invest.ts`; three tests in `outsideSources.test.ts` fail on the old code. Assumption: a contribution is credited in its own wage month. The rate itself is still an example (below) | Real EPF passbook |
| Goal SIP, step-up SIP | **C** | Second method only | A fund house calculator |
| FD after-tax value | **C, and simplified** | Slab rate on all interest. Ignores cess, surcharge, TDS | Label as rough, or model properly |
| Emergency fund, debt-to-income, savings rate | D | Plain arithmetic, hand-worked in `planning.test.ts`. Not externally verified. The DTI bands (36% / 50%) are common lender rules of thumb, **not checked against any lender or regulator**; they are editable. The months-by-situation guide (6 / 3-4 / 9-12 / 12) is a rule of thumb from competitor research, recomputed only | A lender's FOIR rule |
| Inflation, general and medical rates | D | Same formula as before, run twice with two rates. The 10% medical default is an example, not a sourced figure | A dated source for medical inflation |
| SWP, separate saving-years growth phase | C | Recomputed only: 1.01^12 = 1.12682503 gives 11,26,825.03 for 10,00,000 at 12% for 12 months; the withdrawal phase is the old, unchanged simulation | A fund house SWP calculator |
| **Rates**: PPF 7.1%, EPF 8.25%, NPS annuity share and rate | **Not checked** | Press reports or nothing. Shown as editable "example rate" | Quarterly: finmin notification, EPFO circular, PFRDA |

## Tax (FY2026-27, AY 2027-28)

| Calculator | Status | Basis | Next cross-check |
|---|---|---|---|
| Income tax: slabs, both regimes | **A** | Budget Speech annexure table, incometax.gov.in table | — |
| 87A rebate and its marginal relief (new regime) | **A** (law text) | Act 2025 s.156(2)(a)-(b), Gazette p.186, read 2026-11-24 from https://egazette.gov.in/WriteReadData/2025/265620.pdf: above Rs 12 lakh the rebate is the excess of tax over (income - 12 lakh), so tax = min(slab tax, income - 12 lakh). s.156(1) old regime Rs 12,500 to Rs 5 lakh, no relief. Finance Act 2026 does not amend s.156. Pinned in `primarySources.test.ts`: 12,10,000 -> 10,000; 12,50,000 -> 50,000; 12,70,000 -> 70,000; 12,75,000 -> 71,250 (no relief). The CBDT FAQ (incometaxindia.gov.in) with the 12,10,000 -> 10,000 example could not be opened (HTTP 403, archive.org blocked by the proxy); that figure is seen only in press reports of it | The CBDT FAQ itself |
| Surcharge and its marginal relief, 25% new-regime cap | **A** (law text) | Finance Act 2026 (Gazette CG-DL-E-31032026-271439, https://egazette.gov.in/WriteReadData/2026/271439.pdf), read 2026-11-24. New regime: s.3(4)(b) Table Sl.10 (p.13-14) 10/15/25%, **no 37% row**, and s.3(5) "Tn = Rn + Sn" relief at 50L / 1Cr / 2Cr (p.15). Old regime: First Schedule Part I-B Para F Table 1 (p.86-87) 10/15/25/37% and "Wn = Un + Vn" relief at 50L / 1Cr / 2Cr / 5Cr (p.88). Pinned: new 2,00,10,000 -> surcharge 8,44,000; new above 5Cr stays 25%; old 5,00,10,000 -> 37,10,125. No official numeric example found | An official numeric example |
| Capital gains | **A** for the rules (law text), **C** for results | Act 2025 read 2026-11-24: s.196(1)(i) 20% STCG on STT-paid equity; s.198(2)(a) 12.5% on LTCG "exceeding Rs 125000"; s.197(1)(b) 12.5%; s.197(3) lower-of with 20% on indexed gain for land/building bought before 23 Jul 2024; s.2(101) not more than 24 / 12 months; s.72(8)(b) indexed cost uses the transfer year's CII; CII 384 (row below). Pinned in `primarySources.test.ts`. No official worked example found. **Unused basic exemption modelled 2026-11-24:** s.196(2), s.197(2), s.198(3) reduce the gain by any unused basic exemption when other income is below it. Optional field "Your other taxable income this year" (+ regime, + age for the old regime); blank keeps the old answer. STCG 3,00,000 with no other income: was 62,400 with cess, now 0. Hand-worked cases in `primarySources.test.ts` and `capitalGainsSpec.test.ts` (fail without the fix). Also no surcharge, no loss set-off, one sale at a time | An AMC or broker capital-gains statement |
| Advance tax and 234B / 234C | **A for the rules (law text), C for results** | Act 2025 read 2026-11-24 and matched in text: s.403(3) senior, s.404 Rs 10,000 or more, s.408 15/45/75/100% and s.408(2) presumptive by 15 Mar, s.424(1) 1% a month or part if paid "less than 90%", s.425(1) 3/3/3/1%, s.425(2) 12%/36% safe harbour, s.425(3). Finance Act 2026 ss.94-95 change only the credits list in s.424(2)(f), s.425(5)(f). **Rounding fixed 2026-11-24:** Income-tax Rules 2026 r.269(c) (G.S.R. 198(E), Gazette p.1769, https://www.staffnews.in/wp-content/uploads/2026/03/Income-Tax-Rules-2026.pdf) rounds the amount on which interest is charged DOWN to a multiple of Rs 100; the engine did not until 2026-11-24 (`down100` in `advanceTax.ts`). Case: tax 2,00,050, TDS 50,000, nothing paid, 4 months: law s.425 = 675 + 2,025 + 3,375 + 1,500 = 7,575 and s.424 = 1,50,000 x 1% x 4 = 6,000; the engine gave 7,577.525 and 6,002 before the fix and gives 7,575 and 6,000 now, pinned in `primarySources.test.ts` (fails without the fix). No official worked example could be opened (incometaxindia.gov.in returns 403) | An official worked example |
| Gratuity | **A** for rules and limits (2026-11-25), D for results | Code on Social Security s.53(1)-(3) and **Explanation 3, Gazette p.42: monthly wage ÷ 26 × 15** (an earlier note here said the Code had no divisor; it does). ₹20 lakh cap: S.O. 1420(E), 29 Mar 2018, carried into the Code by s.164(2)(a); no later s.53(3) notification found, the ₹25 lakh in the press is central government staff rules. Not-covered tax limit ₹20 lakh: CBDT S.O. 1213(E), 8 Mar 2019. All three gazette texts read. `outsideSources.test.ts` | An official worked example |
| Freelancer 44ADA | **A** for the rules (law text), C for results | Act 2025 s.58(2) Table Sl.3 (Gazette p.89-90), read 2026-11-24: 50% of gross receipts; limit Rs 50 lakh, Rs 75 lakh if cash is at most 5%; s.58(3) books and audit when claiming less with income above the exemption limit. Finance Act 2026 s.40 amends only s.58(11)(a)(i) (Sl.1 business), not Sl.3. Pinned in `primarySources.test.ts`. Note: column E says "50% ... or profit claimed to have been actually earned, whichever is higher"; the engine shows the 50% figure as the presumptive option even when actual profit is higher (a declaration choice, not a computed error) | — |
| In-hand salary | **A** per step, no whole-payslip source (2026-11-25) | One case (CTC 12 lakh, basic 50%, PF 12%) with each step from its statute: PF 10%/12% Code s.16(1)(a); gratuity set-aside 15/26 Code s.53 Expl.3; standard deduction, slabs, s.156(2) rebate from the Income-tax Act (`primarySources.test.ts`). No outside worked example of a whole payslip was found. Professional tax is a user input | Real payslip |
| **CII 384** | **A** | CBDT Notification 85/2026, S.O. 3889(E), 15 Jul 2026, s.72(8)(a), Gazette CG-DL-E-15072026-274522 (https://egazette.gov.in/WriteReadData/2026/274522.pdf), read 2026-11-24: Table Sl.1 "2026-27 384", applies to tax year 2026-27 and later. Earlier years (2001-02 to 2025-26) were not re-read | — |
| **Finance Act 2026 as finally passed** | **Read for the parts used** | Gazette copy https://egazette.gov.in/WriteReadData/2026/271439.pdf (Act 4 of 2026, 30 Mar 2026) read 2026-11-24 for surcharge (s.3(4)-(5), Part I-B Para F) and for amendments to ss.58, 156, 424, 425; earlier reading of a secondary-hosted copy is in `rules.FY2026-27.ts` source 2b | Re-check before the next FY |
| **HRA exemption** | **A** | Income-tax Rules 2026 Rule 279 (G.S.R. 198(E)) read from a Gazette copy; worked example from `docs/history/RESEARCH-BLOCKED-2026-11-06.md` section 2 reproduced in `hra.test.ts` | — |

## Product metrics

| Calculator | Status | Basis |
|---|---|---|
| A/B sample size | **A** | R `power.prop.test` documentation (two examples) and inverse-normal values |
| CAC/LTV, payback, funnel, ARR/MRR, retention, Rule of 40 | D | Standard definitions, hand-worked numbers |
| Markup and margin | B | Textbook example recalled, not fetched live: cost 80, price 100 gives markup 25% (on cost) and margin 20% (on price); second method margin = markup ÷ (1 + markup), so 50% markup = 33.33% margin. Both tested in `markup.test.ts` |

## Calculators from the 2026-11-06 research (`docs/history/RESEARCH-BLOCKED-2026-11-06.md`)

| Calculator | Status | Basis | Next cross-check |
|---|---|---|---|
| FD ladder | **A** for the two limits, **D** for the maths | DICGC cover Rs 5,00,000 per depositor per bank, principal and interest together (dicgc.org.in guide and FAQs). TDS limits Rs 50,000 / Rs 1,00,000 at 10%: Act s.393(1) Table Sl.5(ii), Finance Act 2026. Compounding: 1,00,000 at 7% quarterly for 5 years = 1,00,000 × 1.0175^20 = 1,41,478 (hand-worked). **Assumptions on screen:** one bank name = one depositor in one capacity; the "first year's interest" is each FD's first 12 months, not a tax-year tally. The no-PAN TDS rate is not modelled (not read). Tested in `fdLadder.test.ts` | A bank's own interest certificate |
| LTCG harvesting | **A** for the rules, **D** for the numbers | Act text read from the Gazette PDF: s.198(2)(a) 12.5% above Rs 1,25,000, s.2(101) long-term = more than 12 months, s.90(7)-(8) grandfathering (research section 5). Hand-worked: holdings gaining 60,000 and 1,00,000 fill the 1,25,000 room (60,000 + 65,000); 12.5% of 1,25,000 = 15,625, with 4% cess 16,250. Grandfathering cases (cost used 1,50,000 / 1,40,000 / 1,60,000) and the exact-12-months edge are in `harvest.test.ts`. **Not modelled, said on screen:** s.198(3) low-income reduction, surcharge, brokerage; no anti-wash-sale rule was read, so none is assumed. The 31 Jan 2018 value is an input and a pre-2018 holding without it is refused | An AMC capital-gains statement |
| Small-savings pack: SSY, NSC, SCSS, KVP, MIS, Post Office TD | **A** for limits and terms, **D** for the maths | Rates: Oct-Dec 2026 "unchanged" per OM F.No.1/4/2019-NS 30.09.2026, numbers from the NSI rate pages (SSY 8.2, NSC 7.7, SCSS 8.2, KVP 7.5, MIS 7.4, TD 6.9/7.0/7.1/7.5); official to 31 Dec 2026, Jan-Mar 2027 not announced. Limits and terms from the NSI scheme rule texts. Hand-worked: NSC 1,000 at 7.7% for 5 years = 1,449.03 (the research doc's own 1.077^5); SCSS Rs 30 lakh at 8.2% = 61,500 a quarter; MIS Rs 9 lakh at 7.4% = 5,550 a month; KVP doubles, and doubling in 115 months is 7.5% a year (2^(12/115) − 1); SSY against its closed form (1,50,000 × 1.082 × (1.082^15 − 1) ÷ 0.082 × 1.082^6 = 71,82,119). Tested in `smallSavings.test.ts`. **Assumptions flagged on screen and in `rates.ts`:** SSY one deposit a year by 5 April and a constant rate; **Time Deposit: the rule text does not say whether the yearly interest is paid out or stays in, so both readings are offered (default: paid out)**; SCSS first part-quarter payout not modelled; the TDS line is a prompt, the post office decides how it counts the limit. Post Office RD and VPF/EPF stay blocked | Post office passbook, or the India Post calculator |
| Gold jewellery bill | **A** for the rate and the base, **D** for the maths | 3% = CGST 1.5% + SGST 1.5%: Notification 9/2025-Central Tax (Rate), Schedule IV serial 10, heading 7113. **Schedule IV untouched by the 30 Apr 2026 amendment: confirmed 2026-11-06 from the signed text of Notification 01/2026-Central Tax (Rate)** (and its IGST twin), which amends only Schedule I S. No. 150, 151 and Schedule III S. No. 2, 3 (heading 2202 drinks) from 1 May 2026. Residual: the footnote names 19/2025-Central Tax (Rate), 31 Dec 2025, as the last earlier amendment; its text could not be opened and a secondary summary says it only adds biris to Schedule II. Base: GST Council jewellery FAQ Q7, 3% of gold + making + stones (guidance, not a notification). Worked example from that FAQ: Rs 28,000 gold + Rs 2,000 making = GST 900, in `gold.test.ts`. **Assumptions flagged on screen:** inter-state IGST taken as 3% (the IGST rate notification was not read for heading 7113); 22K/18K/14K price = 24K rate × karat ÷ 24 (editable by typing the shop's own rate); the 24K rate is an example. Old-gold exchange and lab-grown stones not modelled | A real jeweller's invoice |

## Pure-maths calculators, Block H (2026-11-11)

No outside rule text is needed for these; each is a standard formula. Rows are added one per calculator.

| Calculator | Grade | How it was checked |
|---|---|---|
| Extra EMI planner (`extra-emi`) | **D**, with a **B**-style formula cross-check | With no extra the schedule equals `schedule()` row for row, every field (4 loans, same Decimal values). Hand-worked: 12,000 at 0% over 12 months with 1,000 extra a month ends in 6 months; 1,200 / 24 months with a 600 yearly lump ends at EMI 12 (the lump is not taken from a loan already repaid); 1,000 at 12% over 2 months with 1,000 extra ends in 1 month, interest 10.00 against 15.0249 (EMI 10.201 / 0.0201 = 507.5124). Cross-check against the standard NPER formula n = ln(pay / (pay - P r)) / ln(1 + r): 50 lakh at 8.5%, 20 years, +10,000 gives the same number of months (rounded up). Property tests: principal sums to the loan, balance never rises, interest saved grows with the extra. **Conventions flagged on screen:** the EMI stays, the loan ends sooner; the monthly extra starts with EMI 1; a yearly lump is paid right after EMI 12, 24, ...; no prepayment charge; end date counts one EMI per calendar month from the first EMI date, month-end safe (31 Jan, 28 Feb). No lender calculator was compared. Tested in `extraEmi.test.ts`, `extraEmiSpec.test.ts` |
| Goal SIP by date (`goal-sip-date`) | **D**, plus exact-fraction re-run | Hand-worked: 1 month at 12% to reach 1,010 needs 1,000 (1,000 grows 1%); 12 months at 12% for 1,00,000 needs 7,806.81 (factor 12.682503 x 1.01 = 12.80933); 20,000 already saved grows monthly to 22,536.50 and the SIP drops to 6,047.43; 0% return with a 10% step-up: 25,200 over 24 months starts at 1,000 and ends at 1,100 (12 x 1,000 + 12 x 1,100). The 12-month, 10-lakh-in-5-years (12,123.2155) and 12%/10%-step-up figures were also re-run in exact fractions in Python, written for this check, not an outside calculator. The SIP run through an independent month loop plus the saved money grown hits the target to 1e-12; the closed form `sipFutureValue` agrees. Date to months: a part month counts as a full month, month-end safe (31 Jan to 28 Feb = 1 month). **Convention, stated on screen and asserted in the tests:** everything compounds monthly at rate / 12 and each SIP goes in at the start of the month. **Open question (owner to decide):** the older "SIP for a goal" tool grows already-saved money once a year (12.00%) while this one grows it monthly (12.68%), so with savings the older tool asks for a bigger SIP; neither was changed in the other, both screens say so. Tested in `goalSip.test.ts`, `goalSipDateSpec.test.ts` |
| FD maturity date and value (`fd-maturity`) | **D**, with a formula cross-check | Hand-worked: 1,00,000 at 7% quarterly for 5 years = 1,00,000 x 1.0175^20 = 1,41,477.82 (the FD ladder's own figure); 12% monthly for a year = 1.01^12 = 1,12,682.50; 10% yearly for 2 years = 1,21,000; simple interest at maturity, 7.5% for 18 months = 1,11,250; 90 days at 7% quarterly = 1,01,725.82. Cross-checked against the existing `fd()` engine and an independent exp/log float calculation for monthly, quarterly and yearly (agree to 1e-6); effective yield equals (1 + r/n)^n - 1 (7.1859%); more frequent compounding never pays less. **Dates (calendar, tested):** 31 Jan + 1 month = 28 Feb, 31 Jan 2028 + 1 month = 29 Feb, 29 Feb 2028 + 12 months = 28 Feb 2029, 11 Nov 2026 + 90 days = 9 Feb 2027, 1 Mar 2027 + 365 days = 29 Feb 2028, 5 years from 11 Nov 2026 = 11 Nov 2031 (1,826 days). **Conventions flagged on screen:** months / 12 and days / 365 for the interest (leap years ignored), the date follows the calendar and does not change the value; a part month (0.7 years) becomes whole days half up; "at maturity" means simple interest; the start day is day 0. **Unproven:** a part compounding period is compounded fractionally, a bank may pay simple interest for it (same caveat as the `fd` tool). TDS not deducted. No bank calculator was compared. Tested in `fdMaturity.test.ts`, `fdMaturitySpec.test.ts` |
| Break-even (`break-even`) | **D**, with an identity cross-check | Standard cost-volume-profit, no outside rule text. Hand-worked: fixed 5,00,000, price 1,000, variable 600 gives 400 a unit, 5,00,000 / 400 = 1,250 units and 12,50,000 of sales (1,250 x 1,000). A part unit rounds up: 1,00,000 / (50 - 20) = 3,333.33, so 3,334 units and 1,66,700 sales; cross-check by the contribution-margin-ratio form, 1,00,000 / (30 / 50) = 1,66,666.67 before rounding up. Property over five cases: profit at the rounded-up units is not below zero and at one unit fewer is below zero. Margin of safety: 2,000 planned against 1,250 = 750 units = 37.5%; identity profit = margin-of-safety units x profit per unit (750 x 400 = 3,00,000) equals 2,000 x 400 - 5,00,000. A planned volume below break-even shows "short by" and a loss, never a negative percentage. **Errors:** price at or below the variable cost says "Each unit loses money ... you never break even"; zero or negative fixed costs, price, planned units are refused. **On screen:** the price and variable cost per unit are constant, fixed costs do not change, everything made is sold, one period for costs and units, GST left out. Tested in `breakEven.test.ts`, `breakEvenSpec.test.ts` |

## Things that go stale

Each rule pack has one `RATES_AS_OF = { asOf, until }` (`src/engine/tax/rules.FY2026-27.ts`, `loans/rules.ts`, `investments/rates.ts`, `convert/gstRates.ts`). The calculators that use it print "Rates as of <month year>" and, from `until`, "These rates may have changed since <date>. Check the official source." **When you re-check a pack against its source, move `asOf` to today and `until` to the next boundary.** `until` is a judgement: 1 Apr 2027 for tax, 1 Jan 2027 for loan market rates and small savings (quarterly), 31 Mar 2027 for GST (no schedule). Tests: `src/lib/ratesFresh.test.ts`, `src/features/tools/rates.test.ts`.

| What | Changes | Check |
|---|---|---|
| Tax slabs, deductions, surcharge | Every Budget (Feb) | Before 1 April |
| Small-savings rates (PPF, etc.) | Every quarter | First week of Jan, Apr, Jul, Oct |
| EPF rate | Yearly | After the EPFO announcement |
| GST slabs | No schedule | When the Council meets |
| Currency snapshot | Daily | Live refresh not built, so the snapshot ages |
| CII | Yearly | With the Budget |

## Duration units: loans, unit converter, capital gains (2026-11-05)

| What | Grade | How it was checked |
|---|---|---|
| Balance transfer: months or years left | D | 15 years gives the same result as 180 months. A saved card with no unit reads as months and gives the engine's figure. Whole-month rule and 1 to 600 limit tested in `loanDurationUnits.test.ts` |
| Simple vs compound: years, months or days | D | P 100000 at 12% simple for 90 days: 100000 × 12 × 90 ÷ 365 ÷ 100 = 2958.9041 (hand-worked, matches). 3 months compounded monthly = 100000 × 1.01^3 − 100000 = 3030.10 exactly. 12 months, 365 days and 1 year give the same numbers. Old saved card gives the same four rows as before |
| Part of a compounding period | **Unproven** | Compounding a part period fractionally is one convention. Some lenders charge plain simple interest for the part period. The result says so; no lender document was checked |
| Unit converter: Month (1/12 of a 365-day year) | D | 1 year = 12 months, 1 month = 2,628,000 s = 30.4167 days. Other time units unchanged |
| Capital gains: "held 38 months, 3 years 2 months" | D | Display only. Months held comes from the same function as before; the tax rules were not touched |

## Duration units: savings calculators (2026-11-05)

| What | Grade | How it was checked |
|---|---|---|
| SIP in months: 5000 a month, 12%, 18 months | D | Hand loop, month by month, payment at the start of the month: 99,054.48 (float loop 99054.4752, closed form P × ((1+i)^n − 1) ÷ i × (1+i) with 1.01^18 = 1.196147 gives the same). 120 months gives 11,61,695, equal to 10 years (the audit figure was right). Step-up starts at month 13: 13 months with 10% invests 65,500. Tested in `savingsDuration.test.ts` |
| SIP for a goal in months | D | Whole years equal the old `goalSip` to the last digit. 18 months: the SIP asked for, run through an independent loop, plus the savings grown by 1.12^1.5, hits the target to 1e-9. "Already saved" still grows once a year; the note now says so (the monthly SIP part grows every month) |
| Lump sum in months and days | D | Whole years equal the old `lumpsum()`. 90 days at 12% on 1,00,000: 1,00,000 × 1.12^(90 ÷ 365) = 1,02,833.82. 365 days = 1 year exactly. A 365-day year is used; leap years are ignored (stated in the note) |
| Fixed deposit in days, months, years | D | 90 days, 7% compounded quarterly: 1,00,000 × 1.0175^(4 × 90 ÷ 365) = 1,01,725.82. 6 months equals 0.5 years |
| Effective yearly yield | D | (1 + 0.07 ÷ 4)^4 = 1.0175^4 = 1.0718590, so 7.1859% (the audit's 7.1859% and 1.07186 were right). Yearly compounding gives the rate itself; 12% monthly gives 12.6825% |
| Odd days in a deposit | **Unproven** | A part of a compounding period is compounded fractionally here. A bank may pay plain simple interest for that part instead. The result says so; no bank document was checked |
| Recurring deposit in months | D | 18 months equals 1.5 years; the table now ends with a "Month 18" row (it used to drop the part year); that row equals the headline maturity. Part months give "Time must come to whole months" |
| Inflation and CAGR in months | D | 18 months equals 1.5 years, 24 months equals 2 years. CAGR has no days option (1% in one day would read as 1.01^365 = 37.8 times a year) |
| Input limits | D | Return or rate 0 to 100 on sip, step-up, goal-sip, lump sum, swp, fd, rd, inflation; rates of 1e6, 100.01 and -1 are refused. Months 1 to 720 (sip family, rd); lumpsum at most 60 years; fd at most 50; inflation at most 100. Huge years in any unit give a plain error, never NaN or Infinity |
| Old saved cards | D | `savingsGolden.json` holds what the code gave before this change for the default and two samples of each of the nine tools. A card with no unit key must give the same rows, table, chart, formula and note. Only additions are allowed: the fd "Effective yearly yield" row and formula line, the rd part-year table row, the goal-sip cautious-side sentence |

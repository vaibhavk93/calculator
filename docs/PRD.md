# PRD — Personal Calculator Suite ("VK Calc")

**Owner:** Vaibhav Kumawat
**Status:** Draft v1.0 — awaiting approval to build
**Date:** 2026-11-02

---

## 1. Executive Summary

A single personal calculator app that replaces ClevCalc and the five India-finance
websites currently used alongside it. Full parity with ClevCalc's everyday
utilities, plus a deep loan/EMI engine, an India-specific investment and tax
layer, and a product-metrics pack — with no ads, no paywall, and no cloud
dependency for anything except currency rates.

**Target platform:** Android first (Play Store), iOS second, from one codebase.

---

## 2. Problem

| Today | Pain |
|---|---|
| ClevCalc handles everyday math well | Ads on every screen; cloud backup is paywalled |
| Its loan calculator exists | Gives only the EMI number — no amortisation, no prepayment, no comparison |
| No India tax/investment support | Forces a jump to 4–6 different websites (ClearTax, Groww, HDFC) per question |
| No PM/business metrics anywhere | Spreadsheet every time for CAC, LTV, payback |
| Calculations are disposable | History is a flat log; can't name, save or compare a scenario a week later |

**Core insight:** the gap is not *more calculators*. It's (a) depth on loans,
(b) India-specific finance, and (c) **scenario persistence** — the ability to
name, save and compare a calculation instead of re-entering it.

## 3. Goals & Non-Goals

### Goals
1. Replace ClevCalc entirely for day-to-day use within one week of install.
2. Answer any personal-finance question (loan, investment, tax) without leaving the app.
3. Every result shows the formula and inputs used — trustworthy, auditable math.
4. Turn a stateless calculator into something that remembers: notes and reminders on any calculation.
5. Fully offline except currency rates.
6. Zero ads, zero paywall, zero account.
7. Stay correct as rates and tax rules change, without shipping a release each time.

### Non-Goals
- Monetisation, subscriptions, ads.
- Multi-user / sharing / collaboration.
- Live stock, crypto or mutual-fund NAV data.
- Breadth-for-breadth's-sake (CalcKit's electronics/geometry/algebra packs).
- Being a tax-filing tool. Outputs are estimates, labelled as such.

## 4. Success Metrics

| Metric | Target | How measured |
|---|---|---|
| ClevCalc uninstalled | Within 14 days of V1 | Self-reported |
| Daily active use | ≥ 5 days/week | Local usage counter (on-device only) |
| Website fallbacks for finance questions | 0 after V2 | Self-reported |
| Cold start to first keystroke | < 800 ms | Measured on device |
| Formula correctness | 100% of calculators covered by unit tests | CI test suite |

## 5. Users & Use Cases

**Primary (and only) user:** Vaibhav — Senior PM, India-based, financially
active, comfortable with dense information.

| Use case | Frequency | Today's workaround |
|---|---|---|
| Split a bill, apply a discount, GST on an invoice | Daily | ClevCalc |
| "Should I prepay my home loan or invest the surplus?" | Monthly | Spreadsheet |
| "Old regime or new regime this year?" | Annual, high stakes | ClearTax website |
| "What does ₹X/month SIP become in 15 years?" | Weekly | Groww calculator |
| "What's our CAC payback on this segment?" | Weekly, at work | Spreadsheet |
| Unit conversion, currency, dates | Daily | ClevCalc |

## 6. Scope — Phased

Everything in sections A–F is in scope (approved). Build order is sequenced by
dependency and risk, not by cutting features.

| Phase | Contents | Rationale |
|---|---|---|
| **P1 — Foundation** | Core calculator engine, history, settings, navigation shell, theming, Indian number format | Everything else renders inside this shell |
| **P1.1 — History power-ups** | Row menu, lock, memo, edit entry, share entry (A16–A20) | Found better in the reference app; small; and the seed of the memory layer (see below) |
| **P2 — Everyday** | All converters & utilities (Section B), plus Use-result-in and per-calculator drafts (A22–A23) | Highest daily-use frequency; ClevCalc parity achieved here |
| **P3 — Loans** | Full EMI/loan suite (Section C), including runway, multi-loan portfolio, card payoff and annual-fee verdict (C12–C15) | The primary stated gap |
| **P4 — Investments** | SIP/FD/PPF/NPS/EPF suite (Section D), plus net worth, debt-to-income, emergency fund and savings rate (D14–D17) | Pure math, no external data, low risk |
| **P5 — Tax & Salary** | Income tax, HRA, capital gains, salary, exit settlement (Section E) | Highest maintenance risk — isolated behind a rules config |
| **P6 — Memory layer + PM pack** | Notes, reminders, tapes, spend categories and payment modes, settlement lines, scenarios, NL input, export, product metrics (Sections F & G) | The differentiator. Depends on P1–P5 existing. |
| **P7 — Platform & native** | Rules packs, delivery reliability, widgets (native Kotlin), tile, share intake, app lock (Section H) | Makes the differentiator actually work on real Indian phones |

---

## 7. Feature Specification

Each calculator below lists **required inputs → outputs**. This is the contract
the engine and UI are built against.

### A. Core Calculator Engine (P1)

| # | Feature | Inputs | Outputs |
|---|---|---|---|
| A1 | Expression calculator | Expression string with `+ − × ÷ ( ) % ^` | Evaluated result |
| A2 | Live preview | Partial expression | Running result, updated per keystroke |
| A3 | Scientific functions | Expression incl. sin/cos/tan/asin/log/ln/√/x!/π/e, deg\|rad mode | Result |
| A4 | History | — | Last 200 expressions + results; tap to reuse, swipe to delete, clear all |
| A5 | Number format | Toggle: Indian (12,34,567.89) \| International (1,234,567.89) | Formatted display |
| A6 | Decimal places | Integer 0–10 | Rounded display (full precision retained internally) |
| A7 | Memory | M+ / M− / MR / MC | Stored value |
| A8 | Keyboard input | Physical keyboard | Full expression entry, Enter = evaluate |
| A9 | Copy/paste | — | Result to clipboard; number from clipboard |
| A10 | Themes | Colour theme (Graphite \| Marigold \| Aurora, default Aurora) + Dark \| Light \| Follow phone | Applied theme |
| A11 | Favourites | Reorderable calculator list | Pinned list on home |
| A12 | Startup screen | Calculator choice | Opens on launch |
| A13 | Backup / restore | JSON file | Export/import history, scenarios, settings |
| A14 | Formula transparency | — | Every result screen shows formula + substituted values |
| A15 | Haptics & keep-screen-on | Toggles | Vibration on key press; screen stays awake |
| A16 | History row menu *(P1.1)* | ⋮ on each history row | Menu: Copy · Share · Edit · Lock/Unlock · Delete. Row tap still reuses the expression/result. |
| A17 | Lock entry *(P1.1)* | Lock/Unlock on a row | Lock icon on the row. Locked rows survive **Clear all** and the 200-entry cap. Delete is unavailable until unlocked. Max 100 locked; at the limit: "Unlock one to lock another." |
| A18 | Memo *(P1.1)* | Short text (≤ 80 chars) per entry | Shown above the expression in history; searchable once P6 search exists |
| A19 | Edit entry *(P1.1)* | Memo, expression, date-time | Expression re-evaluated by the engine on save; invalid input blocks save with plain words ("Can't divide by zero"). Result is never typed by hand. |
| A20 | Share entry *(P1.1)* | A history row | Plain text `expression = result` through the system share sheet. No promotional footer. |
| A21 | **Landscape layout** *(built, P1 shell)* | Phone rotated, height ≤ 520px | Tab bar becomes a left rail; display + utilities in the middle pane; keypad full-height on the right; history opens as a right-hand side panel; Undo bar sits under it. Rotating keeps the expression and result. Tablets and desktop keep the single column. |
| A22 | **Use result in…** *(P2)* | A result on the keypad | A "Use in…" action lists calculator fields that take an amount; one tap inserts the value at full precision. Works from the keypad into any calculator, so a quick sum never gets retyped. |
| A23 | **Resume per calculator** *(P2)* | Any calculator form | Reopening a calculator restores its unsaved inputs, also after the app is closed (built 2026-11-03; the focused field is not restored). "Reset" clears it. Drafts are separate from Saved cards (G1). |

**Reference-app review (ClevCalc, 5 screenshots, 2 Nov 2026).** A16–A20 come from its history
screens. Reviewed and **not** adopted:

| ClevCalc behaviour | Decision | Why |
|---|---|---|
| Banner ad pinned under the keypad | Never | Ads are the category's #1 complaint; zero ads is the positioning (`GTM-STRATEGY.md`) |
| "ClevCalc + link" appended to every share | Never | A shared result should be the result, not our advertising |
| Share confirmation dialog before the share sheet | Skip | The system sheet already previews and cancels; an extra dialog is an extra tap |
| Teal operators and brackets inside the typed expression | Skip | Accent means "you can act on this" (`DESIGN-SYSTEM.md`); operators are not actionable. Use weight or `ink-2`, not a hue. |
| Teal-on-white Material look | Skip | The design system rejects the category-reflex palette |
| Hamburger drawer navigation | Skip | We use a tab bar; a drawer hides Saved and Due, the two screens that bring users back |
| Expression wrapping onto several lines | Already done | `.display__expr` wraps and scrolls to the cursor |
| `00` key, single smart `( )` key | Already done | In the P1 keypad |

### B. Everyday Converters & Utilities (P2)

| # | Calculator | Inputs | Outputs |
|---|---|---|---|
| B1 | Unit converter | Category, from-unit, to-unit, value | Converted value + all sibling units |
| B2 | Currency converter | From, to, amount | Converted amount, rate, last-updated timestamp |
| B3 | Percentage | Mode (X% of Y / X is what % of Y / % change), two values | Result + working |
| B4 | Discount | MRP, discount %(s), optional flat-off | Final price, amount saved, effective % |
| B5 | GST | Amount, rate (0/5/12/18/28/custom), add-or-remove, intra/inter-state | Base, GST amount, CGST+SGST or IGST, total |
| B6 | Tip | Bill, tip %, number of people | Tip amount, total, per-person |
| B7 | Unit price compare | 2–5 rows of (price, quantity, unit) | Cost per standard unit, cheapest highlighted |
| B8 | Date calculator | Mode (difference / add-subtract / age), date(s), N days | Days between, resulting date, or Y-M-D age. **29 February birthday** (owner decision 2026-11-26): in a year without 29 Feb the birthday counts on 28 Feb, the same month-end rule as "31 Jan + 1 month = 28 Feb", so age and "Next birthday in" follow it. The working says so for a 29 Feb date of birth only (`dateSpec.test.ts`) |
| B9 | World time | Home city, list of cities | Current time in each, offset |
| B10 | Number base | Value, from-base, to-base (2/8/10/16) | Converted value + AND/OR/XOR/NOT/shift ops |
| B11 | Fuel cost | Distance, mileage (km/l), fuel price | Fuel needed, trip cost, cost per km |
| B12 | Fuel efficiency | Value + unit (km/l, mpg-US, mpg-UK, l/100km) | All equivalents |
| B13 | Body metrics | Height, weight, age, sex, activity level | BMI + category, BMR, TDEE, ideal weight range, body-fat estimate |
| B14 | Grade average | Rows of (subject, marks/grade, credits) | Weighted average, GPA, percentage |
| B15 | Ovulation | Last period date, cycle length | Fertile window, ovulation date, next period |

### C. Loans & EMI (P3)

| # | Calculator | Inputs | Outputs |
|---|---|---|---|
| C1 | EMI | Principal, annual rate %, tenure (months\|years) | Monthly EMI, total interest, total payable, principal-vs-interest split |
| C2 | Amortisation schedule | (from C1) | Month-by-month table: EMI, principal, interest, closing balance; yearly roll-up. **Closes in exactly N instalments:** the rounding residue goes into the final instalment, never an extra one (a naive schedule shows a 241st instalment on a 240-month loan). |
| C3 | Prepayment impact | Loan inputs + prepayment amount, month, mode (reduce EMI \| reduce tenure) | New tenure/EMI, interest saved, months saved, revised schedule |
| C4 | Reverse EMI (affordability) | Affordable EMI, rate, tenure | Maximum loan eligible |
| C5 | Rate change simulator | Loan inputs, rate delta, effective month | New EMI or new tenure, cost delta |
| C6 | Loan comparison | 2–3 offers (principal, rate, tenure, processing fee) | Side-by-side EMI, total interest, total cost, winner |
| C7 | Home loan tax benefit | Loan inputs, tax slab %, self-occupied\|let-out | Yearly 24(b) interest + 80C principal deduction, tax saved, effective interest rate |
| C8 | Balance transfer | Existing loan state, new rate, fees | Breakeven month, net saving, verdict |
| C9 | Simple vs compound interest | Principal, rate, time, compounding frequency | SI, CI, difference, growth table |
| C10 | Credit card EMI | Purchase amount, rate, tenure, processing fee | True EMI incl. 18% GST on interest + fee, effective annual cost |
| C11 | Loan presets | Type (home/car/personal/education/gold) | Pre-filled typical rate & tenure ranges |
| C12 | **Runway** | Net payout (typed, or from E8), liquid savings, monthly living cost, optional new monthly income, loans from C13 | Months the money lasts (whole months, rounded **down**, plus remaining days), net monthly burn, months the EMIs alone would last, "indefinite" when income covers the burn, and which loan is best to part-pay from the payout |
| C13 | **Multi-loan portfolio** | 2 or more loans (outstanding, rate, remaining tenure or EMI) | Total EMI, total interest remaining, debt-free date; payoff order under **avalanche** (highest rate first) vs **snowball** (smallest balance first), with the interest difference for a given extra monthly amount |
| C14 | **Credit-card payoff / minimum-due trap** | Statement balance, minimum due, monthly rate (user-entered, never assumed), planned payment | Months to clear and total interest when paying only the minimum, vs paying a fixed amount or the full balance. The interest model is stated on the screen. |
| C15 | **Card annual fee: worth it?** | Annual fee, waiver spend threshold, spend on the card, rewards earned and your value per point | Net benefit and a verdict: worth it · not worth it · **cannot say** (shown when no point value is entered; a figure is never invented) |

### D. Investments & Savings (P4)

| # | Calculator | Inputs | Outputs |
|---|---|---|---|
| D1 | SIP | Monthly amount, expected return %, years | Corpus, invested, gains, year-wise table + chart |
| D2 | Step-up SIP | SIP inputs + annual step-up % | Corpus, total invested, gains vs flat SIP |
| D3 | Lumpsum | Amount, return %, years | Maturity value, gains |
| D4 | Goal SIP (reverse) | Target corpus, return %, years, existing corpus | Required monthly SIP |
| D5 | SWP | Corpus, monthly withdrawal, return % | Months the corpus lasts, balance curve, depletion date |
| D6 | FD | Principal, rate, tenure, compounding (M/Q/H/Y) | Maturity, interest earned, post-tax value |
| D7 | RD | Monthly deposit, rate, tenure | Maturity, interest earned |
| D8 | PPF | Yearly contribution, rate, years (15 + extensions) | Maturity, year-wise balance, tax-free gain |
| D9 | NPS | Monthly contribution, return %, age now, retire age, annuity % & rate | Corpus at 60, lumpsum, annuity purchase, monthly pension |
| D10 | EPF | Basic salary, employee %, employer %, growth %, years | Retirement corpus, year-wise balance |
| D11 | Inflation / real return | Amount, inflation %, years | Future value of today's money, today's value of future money |
| D12 | CAGR / XIRR | Start value, end value, years — or dated cashflow list | CAGR % / XIRR % |
| D13 | Growth visualiser | (shared component) | Stacked chart: invested vs returns over time |
| D14 | **Net worth** | List of assets (name, value, as-of date) and liabilities | Net worth, totals, and each value's age; a value older than its set staleness limit is labelled stale, not hidden |
| D15 | **Debt-to-income** | Monthly gross income, monthly EMIs and obligations | DTI %, with the band thresholds shown and editable |
| D16 | **Emergency fund** | Monthly essential expenses, target months (editable), liquid savings | Target amount, shortfall or surplus, months currently covered |
| D17 | **Savings rate** | Monthly income and monthly spend (or savings) | Savings rate %, annualised amount |

### E. Tax & Salary — India (P5)

> ⚠️ **All rates, slabs and limits live in `src/config/tax-rules.<FY>.json`, never in code.**
> A Budget change is a config edit, not a release. Every output carries the
> assessment year used and an "estimate — verify with a CA" disclaimer.

| # | Calculator | Inputs | Outputs |
|---|---|---|---|
| E1 | Income tax | Gross income, age bracket, deductions (80C/80D/NPS/home-loan interest), regime | Tax under old regime, tax under new regime, cheaper option, effective rate, slab-wise breakdown |
| E2 | In-hand salary | CTC, basic %, HRA %, PF opt-in, city type, other allowances | Monthly take-home, annual, deduction breakdown (PF, tax, gratuity, professional tax) |
| E3 | HRA exemption | Basic salary, HRA received, rent paid, metro\|non-metro | Exempt amount (least of 3 rules shown), taxable HRA |
| E4 | Capital gains | Asset type (equity/debt/property/gold), buy & sell date + value, expenses | Holding period, STCG/LTCG classification, indexation (where applicable), tax payable |
| E5 | Advance tax | Estimated annual income & tax, TDS already paid | Quarterly instalment amounts and due dates, shortfall interest (234B/C) |
| E6 | Gratuity | Last basic+DA, years of service, covered\|not covered under Act | Gratuity payable, tax-exempt portion |
| E7 | Freelancer / 44ADA | Gross receipts, actual expenses, other income | Presumptive vs actual-books comparison, tax under each, recommendation |
| E8 | **Exit settlement (full and final)** | Basic, DA, retaining allowance, other allowances, joining and last working date, leave balance, notice shortfall, per-day divisor (26 / 30 / actual), leave-encashment base (basic / basic+DA / gross), recoveries | Revised wage base (including the add-back when basic+DA+retaining is under half of pay), gratuity with eligibility shown, leave encashment, notice recovery, gross settlement, exempt vs taxable portions, estimated TDS, net settlement. Every figure shows its formula and the assumption behind it; divisors and bases are editable defaults, not constants. |

### F. Personalisation & Product Metrics (P6)

| # | Feature | Inputs | Outputs |
|---|---|---|---|
| F1 | Named scenarios | Any calculator state + a name | Saved scenario, reopenable with inputs intact |
| F2 | Scenario compare | 2–3 saved scenarios of the same type | Side-by-side table with deltas highlighted |
| F3 | Natural language input | Free text ("18% gst on 45000", "emi 50L 8.5% 20y") | Routed to correct calculator with fields pre-filled |
| F4 | Share as image | A result screen | PNG result card to clipboard / share sheet |
| F5 | PDF export | Amortisation schedule, tax comparison, SIP table | Formatted PDF to device storage |
| F6 | Labelled expressions | Expression with inline labels (`rent 25000 + emi 48000`) | Readable history entries |
| **Product Metrics pack** | | | |
| F7 | CAC & LTV | Marketing spend, new customers, ARPU, gross margin %, churn % | CAC, LTV, LTV:CAC ratio, verdict vs 3:1 benchmark |
| F8 | CAC payback | CAC, monthly ARPU, gross margin % | Payback period in months |
| F9 | Funnel conversion | Stage-wise counts | Step conversion %, overall conversion, biggest drop-off |
| F10 | ARR / MRR run-rate | MRR, growth %, churn %, months | Projected ARR, net revenue retention, growth curve |
| F11 | A/B test sample size | Baseline rate, MDE, power, significance | Required sample per variant, test duration at given traffic |
| F12 | Retention / cohort | Cohort size, period-wise retained counts | Retention curve, average lifetime |
| F13 | Rule of 40 / burn multiple | Growth %, profit margin %, net burn, net new ARR | Rule-of-40 score, burn multiple, health verdict |

---

### G. Memory Layer — Notes, Reminders & Tapes (P6)

> **This is the competitive differentiator.** Verified: no calculator app on
> either store combines notes, reminders and labelled calculations.
> Full specification in [`MEMORY-LAYER.md`](MEMORY-LAYER.md).

| # | Feature | Inputs | Outputs |
|---|---|---|---|
| G1 | Save any result | Title, optional note, tag, reminder | A Saved Card holding the live inputs, re-openable and editable |
| G2 | Tape mode | Labelled line items (`Flights 24000`) | Running total; each line editable and deletable |
| G3 | Notes | Free text, optional photo (receipt/bill) | Searchable note on any card |
| G4 | Reminders | Due date, repeat rule, lead days | Local notification with Mark paid · Snooze · Open |
| G5 | Mark paid | — | Recurring reminder auto-advances to next cycle, payment logged to card history |
| G6 | Reminders tab | — | Overdue → This week → Later, with total due in next 30 days |
| G7 | Smart suggestions | What was just calculated | One dismissible chip offering the relevant reminder or save |
| G8 | Tags & pinning | — | Pre-made tags (Credit Card, Loan, Rent, Tax, Travel), up to 5 pinned cards |
| G9 | Search | Query string | Matches titles, notes, tags and amounts |
| G10 | Trash & undo | — | 7-day recoverable Trash; Undo snackbar on every delete |
| G11 | Home-screen widgets | — | Quick calculator (4×2), Next due (2×2), Tape total (2×2) |
| G12 | Export | A card or tape | Text, PNG result card, or PDF |
| G13 | Category → subcategory | On any tape line: pick a category, then optionally a subcategory (two levels, never deeper). Example: ₹500 → Food › Eating out, or Food › Groceries | Seeded list (`config/categories.json`); add, rename, hide your own. Stable ids, so a rename never breaks old entries. |
| G14 | Payment method (mode → instrument) | A mode (seeded: Cash · UPI · Credit card · Debit card · Net banking · Wallet, or one you add) and optionally an instrument under it ("HDFC Regalia", "SBI debit") | Lines on a credit-card instrument roll up into that card's total, which becomes the amount on its bill reminder (use case A1) |
| G15 | Two-tap spend entry | Amount + label, then optional category and mode chips | Chips pre-fill from the last entry with the same label ("Swiggy" → Food › Delivery · UPI). Both are skippable; "Uncategorised" is a valid answer. |
| G16 | Spend breakdown | Period: this month · last month · custom | Totals by category, tap through to subcategory; totals by payment mode. Hairline tables, no pie charts. Exact decimal sums. |
| G17 | Category budgets *(not V1)* | Monthly limit per category | "₹X left" / "₹X over", stated in words and sign, not colour |
| G18 | Manage your lists | Settings → Categories & payment methods: add, rename, hide/unhide a category, subcategory, payment mode or instrument | Changes appear in every picker immediately. Nothing is ever hard-deleted. "Restore defaults" re-adds seeded items without touching yours. |
| G19 | Pick, don't type | Tap a field on a tape line (Category, Subcategory, Payment method, Instrument) | A picker lists recents first, then everything; typing only filters the list. A final "Add \"…\"" row creates the item in place and selects it, without leaving the entry. Entries store ids, so there are no typos or near-duplicates. |
| G20 | **Settlement lines** | Mark a tape line as a card-bill payment or a transfer between your own accounts | Left out of every category and payment-mode total; a bill payment against a credit-card instrument reduces that card's outstanding. Never counted as spend. |

**Design rule:** saving must take **two taps**. If saving a calculation is more
effort than redoing it, nobody saves anything and the entire differentiator
fails.

---

### H. Platform, Freshness & Reliability (P5–P7)

> Added after research. Several of these **correct earlier assumptions** —
> see `RESEARCH-FINDINGS.md`. Full design in `DATA-FRESHNESS.md`.

| # | Feature | Inputs | Outputs |
|---|---|---|---|
| H1 | **Rules packs** | Signed JSON pack fetched weekly from a CDN | Tax slabs, GST rates, small-savings rates, CII kept current with no app release. Bundled → cached → downloaded resolution. |
| H2 | **Freshness disclosure** | Pack date, current date | "Rates as of Oct 2026" on every affected result; escalating banner past a Budget or quarter boundary |
| H3 | **Rate override** | User-entered rate | Any config rate can be overridden by hand. The pack is a convenience, never a lock-in. |
| H4 | **Currency rate cache** | Frankfurter fetch, 6h TTL | Converted amount + rate age. Bundled snapshot ships in the APK so day-one offline works. |
| H5 | **Exact reminders when allowed** | Due date, lead days | Uses exact alarms if the user switches on "Alarms & reminders" for Calc (Settings, Reminders has the button), otherwise inexact, which can be minutes late. The permission is declared (reversed 2026-11-02 at the owner's request: with it removed, Android showed no switch). Play restricts `SCHEDULE_EXACT_ALARM` to clock/calendar apps: revisit before a Play release. |
| H6 | **Delivery verification** | Fire log per reminder | Detects silently-dropped notifications and surfaces a fix. Counters aggressive OEM battery killers. |
| H7 | **Guided OEM setup** | Detected manufacturer | Deep-link to that brand's autostart/battery page with specific instructions |
| H8 | **Notification permission flow** | — | Asked *after* the first reminder is set, never at launch. Graceful denied path. |
| H9 | **Home-screen widgets** | — | Next due, tape total, quick calculator. **Native Kotlin (Jetpack Glance) + storage bridge — Capacitor cannot render widgets.** Also the fallback channel when notifications are blocked. |
| H10 | **Boot & timezone rescheduling** | System broadcasts | All reminders rescheduled on reboot and on timezone change |
| H11 | **Quick Settings tile** | — | One-tap calculator from the notification shade |
| H12 | **Share-sheet intake** | Selected text/number from any app | Opens with the number pre-filled |
| H13 | **Biometric app lock** | — | Optional fingerprint/face lock. The app holds a map of your financial life. |
| H14 | **Schema migration** | Stored data at version N | Migrated to N+1, each migration unit-tested against fixtures |

**Corrections to the earlier plan:**

1. Rule freshness is **quarterly, not annual** — small-savings rates reset every
   quarter and GST changes on no schedule. The mechanism handles 4–8 updates/year.
2. Widgets are **native work**, not a web task. Previously mis-scoped.
3. Reminders must **not** use exact alarms — a Play policy risk that would have
   surfaced at review.
4. A static JSON file on a CDN gives us remote config **without** becoming a backend.

### Additions imported from the earlier finance repos (2 Nov 2026)

A22–A23, C12–C15, D14–D17, E8 and G20 come from reading `EMI-Calculator`, `financial-planner` and
`credit-card-optimiser`. Tax and labour-law figures in those repos are **their research, not
verified here**. Per the project rule, a calculator that depends on an unchecked rule does not ship.

| Item | Source and its state there | Before it ships |
|---|---|---|
| C2 rounding rule, C13, C12 | `EMI-Calculator` `core-calc`: built in Kotlin, 73 tests. Reference check there: ₹80L at 8% for 240 months gives an EMI of ₹66,915. | Re-implement in TypeScript on `decimal.js`; reproduce that figure and the 240-row schedule as tests |
| E8 | `EMI-Calculator` `core-calc/fnf`: built in Kotlin. Rests on the Labour Codes in force from 21 Nov 2025, whose rules were still being notified. | Every rule value goes in the rules config with a primary-source link. Verify the wage-base, gratuity and exemption rules against the Ministry of Labour and the Income Tax Act before building. |
| C14, C15, D14–D17 | `financial-planner` catalogue and engine: specified, partly built | Plain arithmetic; thresholds and rates are inputs the user can edit |
| A22, A23 | `EMI-Calculator` plan | UI behaviour; no external rule |
| G20 | `financial-planner` handoff: a single-entry total overstated spending by ₹9,270 (51%) by counting a card bill payment on top of the purchases | Test: ₹10,000 of card purchases plus a ₹10,000 bill payment shows spend of ₹10,000 |

Test data: `financial-planner/product-planning/27-financial-golden-test-cases.csv` has 74 cases, status
"Specified". Treat expected values as claims to verify, not as ground truth.

Not adopted (see the backlog discussion): SMS, email and statement capture, the double-entry ledger,
ESOP/RSU tax, and the card-routing engine. Capture breaks the "no account, almost no permissions"
promise; the others are separate products or later work.

---

## 8. Architecture

### Stack

| Layer | Choice | Why |
|---|---|---|
| UI | React 18 + TypeScript | Type-safe formula layer; vast component ecosystem |
| Styling | Tailwind CSS | Fast, consistent, trivial theming |
| Build | Vite | Instant HMR, small bundles |
| Native shell | **Capacitor 6** | One codebase → real Android APK now, real iOS app later |
| State | Zustand | Minimal; no boilerplate for a single-user app |
| Storage | Capacitor Preferences + IndexedDB | Offline-first; survives app updates |
| Math | `decimal.js` | Floating-point errors are unacceptable in a finance tool |
| Charts | Recharts | Declarative, small, good mobile touch behaviour |
| Tests | Vitest | Every formula unit-tested against known-good values |

### Why Capacitor over Flutter / React Native

| | Capacitor | Flutter | React Native |
|---|---|---|---|
| Android + iOS from one codebase | ✅ | ✅ | ✅ |
| Verifiable in this build environment | ✅ runs headless, screenshot-testable | ❌ no emulator available | ❌ no emulator |
| Native look & feel for forms/tables/math | Adequate — indistinguishable in practice | Best | Good |
| Toolchain weight | Light (Node only) | ~2 GB SDK | Heavy |
| Time to first working APK | Hours | Days | Days |

**Decision: Capacitor.** For an app that is forms + math + tables, the WebView
penalty is negligible, and the ability to fully test the formula layer and every
screen before shipping outweighs native rendering purity. *Reversible:* the
formula layer is pure TypeScript with zero UI coupling — if we later move to
Flutter, the math ports as a spec, and the UI is a rewrite of presentation only.

### Module structure

```
src/
├── engine/           # Pure TS. Zero UI imports. 100% unit-tested.
│   ├── expression/   # Tokenizer, parser, evaluator (decimal.js)
│   ├── loans/        # EMI, amortisation, prepayment, comparison
│   ├── investments/  # SIP, FD, PPF, NPS, XIRR
│   ├── tax/          # Reads tax-rules.json — no hardcoded rates
│   ├── convert/      # Units, currency, bases
│   └── metrics/      # CAC, LTV, funnel, sample size
├── config/
│   ├── tax-rules.FY2026-27.json
│   ├── units.json
│   └── presets.json
├── features/         # One folder per calculator: screen + form + result
├── components/       # Shared: Keypad, ResultCard, DataTable, GrowthChart
├── store/            # Settings, history, scenarios
└── lib/              # Formatting (Indian digits), persistence, export
```

**Hard rule:** `engine/` never imports from `features/` or `components/`. This
is what makes the math portable and testable, and what makes a future Flutter
or web version cheap.

### Data & network

| Data | Source | Offline behaviour |
|---|---|---|
| Currency rates | Frankfurter API (free, no key, ECB-backed) | Cache last successful fetch; show rate age; never block the UI |
| Tax rules | Bundled JSON per FY | Always offline |
| Units, presets | Bundled JSON | Always offline |
| History, scenarios, settings | On-device only | Always offline |

**No analytics. No telemetry. No account. Nothing leaves the device except the currency rate request.**

---

## 9. Key Risks

| Risk | Impact | Likelihood | Mitigation |
|---|---|---|---|
| **Tax rules go stale after a Budget** | High — wrong answers on the highest-stakes calculator | Certain (annual) | Rules in versioned JSON; AY stamped on every output; disclaimer on every tax screen |
| **Floating-point errors in finance math** | High — loses trust permanently | High if unmanaged | `decimal.js` throughout `engine/`; unit tests against published bank/CA figures |
| **Currency API rate-limits or dies** | Medium | Medium | Cache aggressively, show rate age, degrade to last-known; API choice isolated behind one adapter |
| **Scope: 70 features is a lot of surface** | Medium — half-finished app | Medium | Phased build; each phase is independently shippable and usable |
| **Cannot test on a real Android device from here** | Medium | Certain | Full headless browser verification + unit tests here; you do a device smoke test per phase before I proceed |
| **OEM battery killers drop reminders** (Xiaomi, Vivo, Oppo, Realme — dominant in India) | **Critical** | High | Four-layer defence: guided autostart, delivery verification, widget fallback, in-app agenda. See `DATA-FRESHNESS.md` §4. |
| **Play rejects the app over alarm permissions** | High | Low (now) | Designed out — we use inexact scheduling and request no restricted permission |
| **Up to half of users never grant notification permission** | High | Medium | Contextual ask after first reminder; widget + in-app badge fallback |
| **Rates/slabs go stale and give wrong answers** | High | Certain without a mechanism | Signed rules packs from a CDN, freshness disclosed on every result, user override always available |
| **Capital gains / indexation rules are genuinely complex** | Medium — subtle wrong answers | Medium | Explicitly scope to common cases; flag unsupported edge cases in-app rather than guessing |
| **WebView feel disappoints vs native** | Low | Low | Native-feeling keypad with haptics; if it disappoints, engine ports to Flutter unchanged |

## 10. Definition of Done

**Per phase:**
- [ ] Every calculator in the phase has unit tests covering normal, boundary and invalid inputs
- [ ] Every formula validated against at least one published external source (bank EMI table, CA-verified tax figure, official scheme calculator)
- [ ] All screens render correctly at 360 px width, light and dark theme
- [ ] Headless browser run captures a screenshot of every screen
- [ ] No console errors; no unhandled promise rejections
- [ ] Offline mode verified (airplane-mode equivalent)
- [ ] Committed and pushed to `claude/personalized-calculator-research-dl43uk`

**Overall V1:**
- [ ] Debug APK builds successfully and is installable
- [ ] Cold start < 800 ms on device
- [ ] Backup export → wipe → restore round-trips without data loss
- [ ] All 111 features (sections A–G) and 14 platform items (section H) present and functional

## 11. Open Questions

| # | Question | Blocking? | Default if unanswered |
|---|---|---|---|
| 1 | Flutter instead of Capacitor? | No — reversible | Proceed with Capacitor |
| 2 | Do you want a Play Store listing, or sideload the APK? | No | Sideload; store listing is a later decision |
| 3 | Any calculators you want added that aren't listed? | No | Build as specified |
| 4 | Should tax default to FY2026-27? | No | Yes, with a year picker |

## 12. Build Sequence

| Phase | Deliverable | Verification |
|---|---|---|
| P1 | Working app shell + core calculator, runs in browser | Screenshots + engine unit tests. **DONE**: 395 unit tests, 42 real-browser checks, see README |
| P1.1 | History power-ups A16–A20. Adds `memo?` and `locked?` to `HistoryEntry`; bumps `CURRENT_SCHEMA` with a migration and fixture test. The 200-cap must evict unlocked entries only (today it is `.slice(0, MAX_HISTORY)`, which would drop locked rows). | Unit tests: lock survives clear-all and the cap, locked row cannot be deleted, edit re-evaluates, invalid edit rejected, backup round-trip, v-previous fixture migrates. `e2e/smoke.mjs` extended; screenshots at 360×640 and 200% font size. |
| P2 | All 15 everyday calculators, plus Use-result-in and per-calculator drafts (A22–A23) | Unit tests + screenshots; a keypad result lands in a calculator field at full precision; closing and reopening a calculator restores its unsaved inputs |
| P3 | Full loan suite with amortisation tables, plus runway, multi-loan portfolio, card payoff and annual-fee verdict (C12–C15) | Tests validated against a bank EMI table. ₹80L at 8% over 240 months gives ₹66,915 with exactly 240 rows and a zero closing balance. Runway rounds months down, never up. Card payoff states its interest model and never assumes a rate. |
| P4 | Investment suite with charts, plus net worth, debt-to-income, emergency fund and savings rate (D14–D17) | Tests validated against official scheme calculators. Net worth shows each value's as-of date. |
| P5 | Tax & salary with FY2026-27 rules, plus exit settlement (E8) | Tests validated against published slab examples. Settlement: every figure shows its formula and assumption; rule values come from the rules config with a primary-source link; the calculator does not ship until those sources are checked. |
| P6 | Memory layer (notes, reminders, tapes), **spend categories + payment methods, user-managed lists and pickers, settlement lines (G13–G16, G18–G20)**, scenarios, NL input, export, PM pack | Tests + screenshots + reminder fires on a real device. Categories: a credit-card tape totals match the sum of its lines to the paisa; renaming or hiding a subcategory never orphans an entry; entry stays at amount + label + at most 2 taps. |
| P7 | Rules packs, OEM reliability layer, native widgets, tile, app lock | Reminder verified firing on a Xiaomi/Realme device, not just Pixel |
| P8 | Capacitor Android build → installable APK | Gradle build succeeds; you install and smoke-test |
| Later | iOS target | Requires a Mac — your machine or a CI runner |

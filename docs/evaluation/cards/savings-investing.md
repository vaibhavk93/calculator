# Use-case cards: Savings and investing (J01 to J17)

Run date 2026-11-24, headless Chrome at 360x790, dark theme, fresh storage, branch `eval/evaluate-and-evolve`.
Scripts and screenshots: `/private/tmp/claude-502/-Users-vaibhavkumawat-Desktop-Personal-Cowork-Calculator/aa789a94-d4d6-41d8-acbc-9c9baff06f7d/scratchpad/eval/invest`. Expected answers computed in python3 `decimal` (`oracle.py` in that folder). Rule figures
(PPF 7.1%, SSY 8.2%, SCSS 8.2%, MIS 7.4%, KVP 7.5%/115 months) are the app's own and could not be checked independently here: "oracle not independent" for the rates, but the arithmetic on them was recomputed.

## Summary

| Job | Outcome | Gap types |
|---|---|---|
| J01 | solved with a workaround | hard to find, vocabulary mismatch, hidden assumption, missing capability, cross-feature break |
| J02 | solved | hard to find, input friction, hidden assumption, error or dead end |
| J03 | solved with a workaround | hidden assumption, trust, hard to find |
| J04 | solved with a workaround | missing capability, vocabulary mismatch, missing output |
| J05 | solved with a workaround | hidden assumption, missing output, cross-feature break, input friction |
| J06 | solved with a workaround | vocabulary mismatch, missing capability |
| J07 | solved | vocabulary mismatch, hard to find |
| J08 | solved | input friction (first tap on picker lost), hard to find |
| J09 | solved | vocabulary mismatch, trust |
| J10 | solved with a workaround | input friction, missing capability |
| J11 | wrong or misleading (off by one month at the end, minor) | hidden assumption, missing output, trust |
| J12 | solved | hard to find, vocabulary mismatch |
| J13 | solved with a workaround | missing capability, hidden assumption, cross-feature break, hard to find |
| J14 | solved | hard to find (two bank-style words), missing output |
| J15 | solved with a workaround | missing capability, hidden assumption, trust |
| J16 | solved | hidden assumption, missing output |
| J17 | solved | missing output |

Counts: solved 8, solved with a workaround 8, wrong or misleading 1, could not be done 0.
Solved = J02, J07, J08, J09, J12, J14, J16, J17 (8); workaround = J01, J03, J04, J05, J06, J10, J13, J15 (8); wrong or misleading = J11 (1).

Search finding that affects every job: Tools search needs **every word** to match a calculator's keywords. Full sentences, and even
short phrases ("1 lakh every year", "10k per month sip", "senior citizen scheme", "post office monthly income", "mutual fund return",
"rent inflation", "how long will it last", "lumpsum") return "No calculator matches". Single words work ("sip", "scss", "fd", "ppf", "xirr",
"kvp", "double", "sukanya", "swp", "withdraw", "inflation", "nps", "mis", "mutual fund"). Screenshot: `tools.png`.

---

### J01 (persona V): "if I put 1 lakh every year for 10 years at 12% xirr how much will it become"
- **Expected answer:** ₹19,65,458 if each deposit is made at the start of the year; ₹17,54,874 at the end of each year. In today's money at 6% inflation: ₹10,97,502 (start-of-year) / ₹9,79,912 (end-of-year). Method: python decimal, sum of 1,00,000 x 1.12^k.
- **Path:** searched "1 lakh every year for 10 years at 12% xirr how much will it become" → "No calculator matches". Tried "1 lakh every year" → none. "xirr" → only "Investment return" (CAGR/XIRR, wrong tool). "sip" → 4 SIP tools. Opened "SIP: regular investing" → tapped "Yearly" → typed 1,00,000 → 12 → 10 (about 7 taps). The "Yearly" switch is easy to miss: the page opens on Monthly.
- **App's answer:** "Value at the end ₹19,65,458.33", total invested ₹10,00,000, gains ₹9,65,458.33. Note under it: "Assumes each deposit goes in at the start of the year and earns the full yearly return."
- **Outcome:** solved with a workaround (the first number is right for start-of-year; the assumption is stated in a small note, not chosen by the user).
- **Gap types:** hard to find · vocabulary mismatch ("xirr" lands on a different tool; "every year" is not a keyword) · hidden assumption (start-of-year deposit is the only option, no "end of year" switch, shown only as a grey note below the result) · missing capability (timing choice) · cross-feature break (today's money is a separate tool)
- **Evidence:** `J01-yearly.png`, `J01-usein.png`, `J01-usein2.png`, `J01-infl2.png`; no console errors.
- **The next question:** "and if I start at the year end?" Could not be answered: there is no deposit-timing option. A user would have to know that dividing by 1.12 gives the end-of-year figure. "And in today's money?" Answerable: More > Use in another tool > Inflation > pick the Amount box > Open Inflation, type 6 and 10. App shows "Future amount, in today's money ₹10,97,501.67" (correct). About 8 taps, through a 55-row list that includes unrelated tools (Discount, GST, Fuel). The label "Future amount, in today's money" is hard to read as "this is what it is worth today".
- **Fix idea:** add a "Deposit at: start of year / end of year" two-way switch on the Yearly and Monthly SIP (also serves J02, J04, J15). Add keywords "every year", "yearly", "annual", "xirr", "recurring" to the SIP tool. Add an "in today's money at __% inflation" line under any long-horizon result (serves J02, J03, J08, J15, J16).
- **Confidence:** observed

### J02 (persona R): "10k per month sip for 15 years how much" (expects ~12%) → "what if I increase it 10% every year"
- **Expected answer:** ₹50,45,760 (SIP at start of month, 1% a month, 180 months; invested ₹18,00,000). End of month: ₹49,95,802. Step-up 10% a year: ₹86,83,849.43, invested ₹38,12,697.80.
- **Path:** searched "10k per month sip" → none; "sip" → 4 tools → "SIP: regular investing" → typed "10k" in the amount box → box kept the text "10k" with a red line and the message "Enter investment amount" (no hint that the letters are the problem) → typed 10000 and 15 years. Step-up: back, "Step-up SIP", 10000, 15, 10 (about 12 taps total).
- **App's answer:** ₹50,45,760, invested ₹18,00,000, gains ₹32,45,760. Step-up: ₹86,83,849.43 with "Without step-up ₹50,45,760" and "Extra from step-up ₹36,38,089.44".
- **Outcome:** solved (both numbers match the oracle to the paisa).
- **Gap types:** hard to find · input friction ("10k" and "1L" are not understood; the error says "Enter investment amount" which is not what is wrong; on a real phone the number pad may block letters, not tested) · hidden assumption (12% is treated as 1% a month, so the real yearly return is 12.68%; a note explains it, in small grey text) · error or dead end (the error line)
- **Evidence:** `J02-10k.png`, `J02-sip.png`, `J02-stepup.png`; no console errors.
- **The next question:** answered by the Step-up SIP tool; it keeps no link to the plain SIP, so the user retypes everything. Step-up tool does show the without-step-up number, which is good.
- **Fix idea:** accept "10k", "1L", "1.5 lakh", "2cr" in amount boxes (the "1 lakh" hint under the box shows the app already reads lakh in the other direction); make the error say "Type digits only, like 10000". Put the Step-up switch inside the SIP tool ("increase every year by __%"). Serves J03, J15, J04.
- **Confidence:** observed

### J03 (persona R): "how much sip do I need for 1 crore in 20 years" → "I already have 2 lakh saved"
- **Expected answer:** ₹10,008.53 a month at 12% (start of month, monthly compounding). With 2 lakh saved: ₹7,828.16 if saved money grows monthly like the SIP (Goal SIP by date), or ₹8,077.62 if saved money grows once a year at 12% (SIP for a goal).
- **Path:** searched "how much sip do I need" and "1 crore in 20 years" → none. "goal" → "SIP for a goal" and "Goal SIP by date". Opened "SIP for a goal": typed 1 crore, 20 years (about 6 taps). For "2 lakh saved" the field "Already saved" sits **under "More options"** (closed); opened it, typed.
- **App's answer:** "Monthly SIP needed ₹10,008.53". With 2 lakh saved: ₹8,077.62, plus the sentence "Saved money grows once a year while the monthly SIP grows every month, so the answer is on the cautious side." The other tool, "Goal SIP by date", gives ₹7,828.16 for the same inputs, and its own note says the two tools disagree ("Open question: the older 'SIP for a goal' tool...").
- **Outcome:** solved with a workaround (right answer for the first question; for the second the user gets two different answers from two tools, and one tool tells them it is unsure which is closer).
- **Gap types:** hidden assumption · trust (two tools, two answers, one note says "open question") · hard to find ("Already saved" hidden under More options, in the tool where it matters most; two near-identical tools in the list)
- **Evidence:** `J03-a.png`, `J03-a2.png`, `J03-b.png`; no console errors.
- **The next question:** answerable, with the conflict above.
- **Fix idea:** retire "SIP for a goal" or make it the same engine as "Goal SIP by date" (same monthly convention as the SIP tool); show "Already saved" as a visible optional field. Serves J04, J15.
- **Confidence:** observed

### J04 (persona V): "when will I reach 1 crore if I invest 25k a month" (has ₹8 lakh already, 12%) → the date, not the SIP amount
- **Expected answer:** 134 months (11 years 2 months) of ₹25,000 at the start of each month, 1% a month, from ₹8 lakh; balance passes 1 crore in month 134.
- **Path:** searched "when will I reach 1 crore" → none. No keyword search finds it ("reach", "target date"). Browsed Savings and investing (24 rows). No tool answers "when". Workaround: "Goal SIP by date", target 1 crore, saved 8 lakh, "In some years or months", tried 10, 11, 12 years (SIP needed ₹31,676, ₹25,581, ₹20,628), then switched to months: 134 gives ₹24,684 (under 25k), 133 gives ₹25,129 (over). About 20 taps.
- **App's answer:** never gives a date. A user who bisects reaches "11 years 2 months". Numbers match the oracle (132 months = ₹25,580.68 exactly).
- **Outcome:** solved with a workaround (by trial and error; most people would stop at 12 years and guess).
- **Gap types:** missing capability ("time to reach a goal") · vocabulary mismatch · missing output (the calendar date, e.g. "Jan 2038") · hard to find
- **Evidence:** `J04-0.png`, `J04-134.png`; no console errors.
- **The next question:** it is the job. Not answered directly.
- **Fix idea:** a "How long to reach my goal" mode on Goal SIP by date: inputs target, monthly SIP, already saved, return; outputs "11 years 2 months, around January 2038". Use the engine's existing month loop (SWP already does the same loop). Serves J11 (same idea backwards), J15.
- **Confidence:** observed

### J05 (persona M): "FD of 5 lakh for 3 years at 7.25% quarterly, what at maturity and how much tax" (30% slab) → "what date does it mature, I start on 1 Dec"
- **Expected answer:** maturity ₹6,20,273.50, interest ₹1,20,273.50. Tax at 30%: ₹36,082.05; with 4% cess ₹37,525.33. Maturity date 1 Dec 2029 (a Saturday).
- **Path:** searched "fd" → 4 tools; opened "Fixed deposit"; typed 5 lakh, 7.25, 3 (about 6 taps). Quarterly compounding and the tax slab sit in More options (default Quarterly and 30). For the date: opened "FD maturity date", typed again, set start date by the date box, period 3 years.
- **App's answer:** FD tool: "Maturity value ₹6,20,273.50", "Tax on interest ₹36,082.05", "Value after tax ₹5,84,191.45". Note: "cess, surcharge and TDS timing are not included" and "Uses example values for your tax slab. Check them under More options." The tax is ₹1,443 lower than a real 30% slab with cess. Date tool: "Matures on Sat 1 Dec 2029", same maturity amount, 1,096 days, but **no tax line** there.
- **Outcome:** solved with a workaround (two tools, inputs typed twice; correct figures, tax understated by the cess).
- **Gap types:** hidden assumption (compounding frequency and slab are under More options; the main screen never says "quarterly") · missing output (tax in the date tool; cess) · cross-feature break (the two FD tools do not share inputs) · input friction (date box)
- **Evidence:** `J05-more.png`, `J05-date.png`; no console errors.
- **The next question:** answered by "FD maturity date", but without tax.
- **Fix idea:** merge the two FD tools: add optional "Start date" to Fixed deposit and show "Matures on"; add "TDS may apply above ₹40,000/₹50,000 for seniors" line; add cess to the tax line or say "tax shown before cess". Serves J06, J13.
- **Confidence:** observed

### J06 (persona M): "senior citizen scheme 15 lakh, how much every quarter" → "is this better than FD"
- **Expected answer:** ₹30,750 a quarter at 8.2% (15,00,000 x 8.2% / 4). Oracle not independent for the 8.2% rate.
- **Path:** searched "senior citizen scheme" → none. Tried "scss" → "Senior Citizens Savings Scheme" (a retired bank clerk knows "SCSS", the persona list says so). Typed 15 lakh (3 taps).
- **App's answer:** "Interest every quarter ₹30,750"; year ₹1,23,000; 5 years ₹6,15,000; money back ₹15,00,000. Long note with the official order number and a TDS warning ("above the ₹1,00,000 limit, so TDS at 10% may be deducted").
- **Outcome:** solved with a workaround (the answer needs the user to type "scss"; the full words fail).
- **Gap types:** vocabulary mismatch ("senior citizen scheme" does not match "Senior Citizens Savings Scheme": word-for-word, "citizen" vs "citizens") · missing capability (no comparison)
- **Evidence:** `J06.png`; no console errors.
- **The next question:** "is this better than FD" cannot be answered in one place. SCSS pays out every quarter and does not compound, FD tool compounds and pays at the end; running FD for 15 lakh at 7.5% for 5 years gives ₹21,74,922 maturity, which is not the same shape as SCSS's ₹6,15,000 interest + ₹15 lakh back. The user has to compare interest earned by hand: FD ₹6,74,922 vs SCSS ₹6,15,000 (but SCSS is paid out and spendable).
- **Fix idea:** matching on word stems ("citizen" matches "citizens") and on full names; a "Compare with a bank FD" row on SCSS/MIS/NSC/KVP using the same amount and period. Serves J07, J13, J17.
- **Confidence:** observed

### J07 (persona M): "post office monthly income 9 lakh joint, monthly interest" (wants joint limit)
- **Expected answer:** ₹5,550 a month at 7.4% on 9 lakh (limit for joint ₹15 lakh).
- **Path:** searched "post office monthly income" → none. "mis" → "Monthly Income Scheme (MIS)" (and "Debt-to-income ratio", an irrelevant hit). Typed 9 lakh, tapped "Two or three people (up to ₹15,00,000)" (5 taps).
- **App's answer:** "Interest every month ₹5,550". Joint 15 lakh gives ₹9,250 a month; 15 lakh as one person shows "A single MIS account allows at most ₹9,00,000". The joint limit is on the screen in the button label. TDS note above ₹50,000.
- **Outcome:** solved.
- **Gap types:** vocabulary mismatch ("post office monthly income" does not match; "mis" does) · hard to find
- **Evidence:** `J07-a.png`, `J07-joint15.png`, `J07-single15.png`; no console errors.
- **The next question:** none given; joint share per holder is not shown (₹4,625 each for two).
- **Fix idea:** keywords "post office", "monthly income", "senior citizen" on all post-office schemes (today the phrase "post office" alone lists 8 tools, which is fine). Serves J06, J17.
- **Confidence:** observed

### J08 (persona R): "ppf 1.5 lakh every year, what after 15 years" → "if I extend 5 more years"
- **Expected answer:** ₹40,68,209.22 after 15 years; ₹66,58,288.17 after 20 years (7.1%, deposit by 5 April each year, annual compounding).
- **Path:** searched "ppf" → "Public Provident Fund"; the tool opens already on 1.5 lakh and 15 years (full term). So the first answer appears with 2 taps. For 20 years: tap "Total years" → pick "20 years (1 extension)".
- **App's answer:** ₹40,68,209.22 then ₹66,58,288.17 (both match the oracle).
- **Outcome:** solved.
- **Gap types:** input friction. **App bug:** after typing in the Yearly deposit box, the first tap on the "Total years" picker does nothing. Cause seen: when the box loses focus the "1.5 lakh" hint under it disappears and the picker moves up by 22 px, so the tap lands on empty space. Reproduced with Playwright click (needs a second tap). A real finger may behave the same; not tested on a phone.
- **Evidence:** `J08-opts3.png`, `J08-20.png`; no console errors.
- **The next question:** answered with the picker. Note: extension years assume 1.5 lakh keeps being deposited, which is the PPF rule only if the account is extended "with contribution"; no word on that.
- **Fix idea:** keep the hint line's space reserved (no layout shift on blur). Serves every tool with an amount box followed by a picker (FD "Compounded", MIS "Account held by", Capital gains).
- **Confidence:** observed

### J09 (persona V): "my mutual fund went from 3 lakh to 5.2 lakh in 4 years, what's the return"
- **Expected answer:** 14.74% a year (CAGR), total growth 73.33%.
- **Path:** searched "mutual fund return" → none; "return" → Inflation, Investment return; "cagr" → Investment return. Opened it, typed 3 lakh, 5.2 lakh, 4 years (about 5 taps).
- **App's answer:** "Yearly growth (CAGR) 14.74%", "Total growth 73.33%".
- **Outcome:** solved.
- **Gap types:** vocabulary mismatch ("mutual fund return" fails as a phrase) · trust (the footer says "Checked against Excel XIRR documentation example (XIRR only)" on the two-value screen, where there is no XIRR; confusing)
- **Evidence:** `J09.png`; no console errors.
- **The next question:** none given.
- **Fix idea:** make the "checked against" line appear only on the mode it is about. Add "mutual fund return", "growth" keywords.
- **Confidence:** observed

### J10 (persona V): "xirr for these sips and one redemption" (dated cash flows)
- **Expected answer:** for 12 monthly SIPs of ₹10,000 on the 5th (Jan to Dec 2025) and ₹1,35,000 redeemed on 5 Jan 2026: XIRR 23.75% (python bisection, actual days / 365).
- **Path:** searched "xirr" → "Investment return" → "Many dates" → typed 13 rows: "Add row" ten times, and a date and amount in each (about 38 actions). Dates were entered as ISO in the date box.
- **App's answer:** "Annual return (XIRR) 23.75%". Matches.
- **Outcome:** solved with a workaround (correct, but it takes about 38 taps/fields for a one-year SIP history, and a three-year SIP would take 40+ rows).
- **Gap types:** input friction (no paste of a statement, no "monthly series" shortcut, no copy from the portfolio feature) · missing capability
- **Evidence:** `J10-filled.png`, `J10-more.png`; no console errors.
- **The next question:** none given.
- **Fix idea:** a "repeat monthly" row ("₹10,000 on the 5th from Jan 2025 to Dec 2025") and a paste box for "date amount" lines. Serves J04, J02 (compare a real history to a plan).
- **Confidence:** observed

### J11 (persona M): "I have 40 lakh, I take 30k per month, how long will it last at 7%"
- **Expected answer:** 259 months (21 years 7 months): 258 full withdrawals of ₹30,000 at month end after the month's return, then a last part-payment. Python: after 258 withdrawals the balance is still positive.
- **Path:** searched "how long will it last" → none; "withdraw" → "SWP: monthly withdrawals" (the word "SWP" would mean nothing to this persona; it surfaced only because "withdraw" is in the keywords). Typed 40 lakh, 30000, 7 (about 6 taps).
- **App's answer:** "Months it lasts 258", "21 years 6 months", "Runs out around May 2048", "Total withdrawn ₹77,57,815.52". The total is 258 x ₹30,000 + ₹17,815.52, so a 259th (partial) withdrawal is paid. "Lasts 258" and "21 years 6 months" therefore understate by one month, and the date "May 2048" is one month early.
- **Outcome:** wrong or misleading (minor: one month; the explanation "the last one is whatever is left" is in the note).
- **Gap types:** hidden assumption (withdrawal at month end, monthly return = 7%/12) · missing output (no "at today's prices" or tax) · trust (the numbers inside the screen do not agree with each other)
- **Evidence:** `J11.png`; no console errors.
- **The next question:** none given; but "does my 30k need to rise with inflation" is the natural one for this persona and cannot be answered (no withdrawal step-up).
- **Fix idea:** count the part month ("259 months, the last one part-paid") or say "258 full withdrawals". Add "withdrawal rises __% a year". Serves J04 and J16.
- **Confidence:** observed

### J12 (persona R): "what will 50,000 rent be in 10 years with inflation"
- **Expected answer:** ₹89,542.38 at 6%; ₹81,444.73 at 5%; ₹98,357.57 at 7%.
- **Path:** searched "rent inflation" → none; "inflation" → "Inflation". Typed 50000, 10 (4 taps). The inflation rate was already 6 on screen and had to be noticed, or the user takes it silently.
- **App's answer:** "Future cost of the same thing ₹89,542.38". Other lines: "Future amount, in today's money ₹27,919.74", "Future cost if it is medical ₹1,29,687.12".
- **Outcome:** solved.
- **Gap types:** vocabulary mismatch (phrase) · hidden assumption (6% default, visible only in the box) · the label "Future amount, in today's money" next to "Future cost of the same thing" is hard to tell apart for a new user
- **Evidence:** `J12.png`; no console errors.
- **The next question:** none given.
- **Fix idea:** label the result "Rent would be ₹89,542 (at 6% a year)". Serves J01, J11.
- **Confidence:** observed

### J13 (persona V): "is 8% FD after tax better than 12% equity after 12.5% LTCG over 5 years" (compare)
- **Expected answer:** for ₹1 lakh over 5 years: FD at 8% quarterly, 30% slab, tax at the end: ₹1,34,016 (the app's own number; slightly lower with cess). Equity at 12% yearly: ₹1,76,234 before tax; the gain of ₹76,234 is below the ₹1.25 lakh yearly LTCG exemption, so **tax is zero** and the answer is ₹1,76,234. For ₹20 lakh, equity gain 15.2 lakh, tax about ₹1.7 lakh after the exemption (not computed in the app in one step).
- **Path:** searched "8% fd vs 12% equity", "which is better", "fd vs" → none. "compare" → only pack prices and loan offers. Then three tools: "Fixed deposit" (with tax, 5 taps), "Lump sum investment" (5 taps), "Capital gains tax" (buy 1 lakh, sell 1.76 lakh; 6 taps). About 20 taps, with a mental comparison at the end.
- **App's answer:** FD "Value after tax ₹1,34,016.32"; equity lump sum "₹1,76,234.17"; Capital gains: "Tax on this gain ₹0, Taxable gain ₹0" (exemption applied correctly).
- **Outcome:** solved with a workaround.
- **Gap types:** missing capability (no side by side) · hidden assumption (LTCG exemption of ₹1.25 lakh quietly makes the tax zero; compounding different in the two tools: FD quarterly, lump sum yearly) · cross-feature break · hard to find
- **Evidence:** `J13-cg.png`, `J13-cg0.png`; no console errors.
- **The next question:** none given. A natural one: "at what amount does equity tax start to matter".
- **Fix idea:** a "Compare two investments" screen (amount, years, rate, tax type for each: FD slab / equity LTCG / tax-free) showing after-tax values side by side. Serves J06, J05, J15.
- **Confidence:** observed

### J14 (persona H): "sukanya account for my daughter, 6 years old, 1 lakh a year"
- **Expected answer:** ₹47,88,079.45 at 8.2% (deposits by 5 April for 15 years, interest to year 21); she is 27 at maturity.
- **Path:** searched "sukanya" → "Sukanya Samriddhi (SSY)"; typed 1 lakh and 6 (4 taps).
- **App's answer:** "Maturity value ₹47,88,079.45", "Total deposited ₹15,00,000", "Interest earned ₹32,88,079.45", "Matures when she is 27 years old". Matches the oracle.
- **Outcome:** solved.
- **Gap types:** missing output (the calendar year of maturity is not shown; "the age" is) · none otherwise
- **Evidence:** `J14.png`; no console errors.
- **The next question:** none given.
- **Fix idea:** add "Matures in 2047" line. Serves J08.
- **Confidence:** observed

### J15 (persona R): "lump sum 2 lakh for 8 years at 12%" → "what if I also add 5k a month"
- **Expected answer:** lump sum alone ₹4,95,192.64 (yearly compounding) or ₹5,19,854.59 if compounded monthly. With ₹5,000 a month: SIP ₹8,07,632.83, together ₹13,02,825.46 (lump sum yearly) or ₹13,27,487.41 (monthly).
- **Path:** searched "lump sum" → "Lump sum investment" (typing "lumpsum", one word, finds nothing). Typed 2 lakh and 8 years. For the next question, no tool takes both: the SIP tool has no starting amount.
- **App's answer:** "Final value ₹4,95,192.64", note "Compounded once a year". SIP separately ₹8,07,632.83. The user adds them: ₹13,02,825 (mixing yearly and monthly compounding).
- **Outcome:** solved with a workaround (add two results by hand; the two tools use different compounding, a one-line note on each says so).
- **Gap types:** missing capability (SIP with a starting amount) · hidden assumption (lump sum compounds yearly, SIP monthly: the same 12% means two different returns, 12% and 12.68%) · trust
- **Evidence:** `J15.png`; no console errors.
- **The next question:** not answerable in one place.
- **Fix idea:** an optional "Already invested / lump sum today" field on the SIP tool, with the same convention. Serves J03, J04.
- **Confidence:** observed

### J16 (persona V): "NPS 10k a month from 35 to 60, what pension"
- **Expected answer:** fund at 60: ₹1,33,78,903.48 at 10% (start of month, monthly compounding). With the app's assumed 40% annuity at 6%: pension ₹26,757.81 a month; lump sum 60% ₹80,27,342.09. Oracle for the 40% and 6% is not independent (the app's own example values).
- **Path:** searched "nps" → "NPS pension" (and "Income tax" for 80CCD). Typed 10000, 35, 60 (about 6 taps). Share put into annuity and annuity rate are under More options.
- **App's answer:** "Monthly pension ₹26,757.81", "Fund at age 60 ₹1,33,78,903.48", lump sum ₹80,27,342.09, "Total you invest ₹30,00,000". Note: "Example annuity share and rate, not official figures..." and "Uses example values for share put into annuity, yearly annuity rate. Check them under More options."
- **Outcome:** solved.
- **Gap types:** hidden assumption (the 10% return and 6% annuity are defaults; the note says so; no result in today's money: ₹26,758 a month in 2051 is about ₹6,200 a month in today's money at 6%, which is the number he would act on) · missing output (today's-money line)
- **Evidence:** `J16.png`, `J16-more.png`; no console errors.
- **The next question:** none given.
- **Fix idea:** "In today's money" line (see J01). Serves J02, J03, J08.
- **Confidence:** observed

### J17 (persona M): "kvp 1 lakh, when does it double"
- **Expected answer:** 115 months (9 years 7 months) at 7.5%; ₹2,00,000. Oracle for the 115 months is not independent; check: (1.075)^9.583 = 2.0 (python 1.99985).
- **Path:** searched "kvp" → "Kisan Vikas Patra (KVP)" (also "double" finds it). Typed 1 lakh (3 taps).
- **App's answer:** "Maturity value ₹2,00,000", "Matures after 9 years 7 months (115 months)", "Official yearly rate 7.50%".
- **Outcome:** solved.
- **Gap types:** missing output (no calendar date if bought today)
- **Evidence:** `J17.png`; no console errors.
- **The next question:** none given.
- **Fix idea:** "If bought today: matures June 2036". Serves J14.
- **Confidence:** observed

---

## Not tested
- 200% font size and the 64-year-old's reading of long notes (J05, J06, J07, J11, J17) was not run; the long grey notes on SCSS, MIS and SSY are 6 or more lines at normal size.
- Real phone keyboard: Playwright `fill` ignores the number pad, so "10k" may be impossible to type on a real phone (the box may use a decimal keypad); noted for J02.
- Saving results, reminders and Budget links for these jobs (J05 and the like) belong to the memory-layer agent.

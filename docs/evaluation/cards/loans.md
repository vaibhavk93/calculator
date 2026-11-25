# Use-case cards: Loans and EMI (J20 to J30)

Tested in a real browser at 360x790, dark theme, fresh data, through `e2e/lib.mjs`. No console or page errors on any run.
Every number was checked against an independent python3 `decimal` model (standard reducing-balance EMI, r = annual/1200). The model files are in the scratchpad (`o.py`, `o2.py`, `o3.py`, `o22.py`).

## Summary

| Job | Outcome | Gap types |
|---|---|---|
| J20 | solved | hard to find, input friction |
| J21 | solved with a workaround | hidden assumption, missing output |
| J22 | could not be done (headline use case) | missing capability, cross-feature break, hard to find |
| J23 | solved | hard to find, vocabulary mismatch |
| J24 | solved | vocabulary mismatch, hidden assumption |
| J25 | solved | hidden assumption, missing output |
| J26 | solved | hidden assumption |
| J27 | solved | hidden assumption, input friction |
| J28 | solved with a workaround | hidden assumption, input friction, vocabulary mismatch |
| J29 | solved | none (minor: only SBI) |
| J30 | wrong or misleading (mildly) | hidden assumption, trust |

Math result: every EMI, interest, months-saved, schedule, balance-transfer, avalanche and card-EMI figure matched the independent model to the paisa (J28 differed by 3 paise because I typed a rounded lump sum). The tools are right. The gaps are in finding them, the defaults that sit in the fields, and one missing question (J22).

## Cross-cutting findings (all jobs)

1. **Search is one literal phrase, not words.** "home loan emi", "interest rate", "EMI calculator", "mortgage", "what loan can I take", "which loan to close first", "prepay or invest", "invest the surplus", "surplus", "better", "closing" all return nothing. "emi", "home loan", "prepay", "affordable", "several loans", "pay off" work. Two-word queries die if the words are not an adjacent phrase in a title or tag. (J20, J22, J23, J27)
2. **Amount fields do not take "50L", "50 lakh", "1cr".** The field shows a hint "50 lakh" under a typed number, but typing `50L` gives a red "Enter loan amount" with no hint of what is accepted. Plain digits and commas work. Riya types "1L" (J23-type jobs). (J20, J21 and all amount fields)
3. **Pre-filled sample values stay in fields the user did not touch.** Extra EMI planner opens with "Extra paid with every EMI" = 5,000. Someone who fills only the yearly lump sum (J28) gets numbers that include a hidden 5,000 a month. Pay off several loans opens with three sample loans and extra 5,000. Home loan tax benefit has "80C already used" = 0.
4. **"More options" hides the choice the job is about.** Lower EMI vs shorter loan (J21) and same EMI vs same term (J25) are one tap down in a collapsed row, and each shows only one side at a time.
5. **"Use in another tool" exists** (More menu): the EMI result can carry the loan amount into Prepayment, Extra EMI, Schedule, Tax benefit. That is good and was not needed to find the tools, but the list is the whole app (about 50 rows), long on a phone.

---

### J20 (persona V): "home loan 50 lakh 8.5% 20 years emi"
- **Expected answer:** EMI ₹43,391.16; total interest ₹54,13,878.80; total paid ₹1,04,13,878.80. Method: python decimal, P*r*(1+r)^n/((1+r)^n-1).
- **Path:** Tools → searched "home loan emi" → nothing. Tried "emi" → Loan EMI first → opened. The form already holds 50 lakh, 8.5, 20 years, so nothing to type for this exact case. Typed `50L` → red "Enter loan amount". Typed `5000000` → fine. Year by year: searched "year by year" → Repayment schedule; the EMI screen has only a bar chart (no numbers) of principal and interest per year (taps to answer EMI: 4).
- **App's answer:** "Monthly EMI ₹43,391.16", "Total interest ₹54,13,878.80", "Total you pay ₹1,04,13,878.80", "Interest as share of total 51.99%". Note says it is at full precision and banks round to the rupee.
- **Outcome:** solved
- **Gap types:** hard to find (the natural phrase "home loan emi" finds nothing) · input friction ("50L" rejected, hint is only "Enter loan amount")
- **Evidence:** `scratchpad/eval/loans/open.png`, `j20-50L.png`, `j20-bottom.png`. No console errors.
- **The next question:** "total interest" is on the page. "Year by year" is a different tool (Repayment schedule, has yearly and monthly toggle, ends with Balance 0 at year 20, values match the model); the EMI page's per-year chart has no figures and no link to the schedule except the generic "Use in another tool" sheet.
- **Fix idea:** make search match any-order words ("home loan emi" → Loan EMI) and accept L / lakh / cr in amount fields. A "See year by year" row under the EMI result would serve J20, J21, J28. Also serves J23, J30.
- **Confidence:** observed

### J21 (persona V): "should I prepay 5 lakh after 3 years or keep the emi"
- **Expected answer:** after EMI 36 the balance is ₹46,74,300.42. Prepaying ₹5,00,000 and keeping the EMI: loan ends after 199 months (16 y 7 m), 41 months saved, interest saved ₹13,19,638.61. Prepaying and lowering the EMI over the remaining 204 months: new EMI ₹38,749.70 (down ₹4,641.46), interest saved ₹4,46,857.95. Method: python decimal, month by month.
- **Path:** searched "prepay" → Loan prepayment and Extra EMI planner (right tool, 2 results). Opened Loan prepayment, set "Prepay after EMI number" = 36 (the user must convert "3 years" to 36 months). Result shows shorter loan. "Lower EMI" is under "More options" → opened it → toggled (taps: about 6).
- **App's answer:** shorter loan: "Interest saved ₹13,19,638.61, Months saved 41, New loan term 16 y 7 m, EMI before ₹43,391.16". Lower EMI: "Interest saved ₹4,46,857.95, New EMI ₹38,749.70, New loan term 20 y 0 m". Both match the model.
- **Outcome:** solved with a workaround (the user runs it twice and compares by hand; "keep the EMI" is the shorter-loan mode, not named that way)
- **Gap types:** hidden assumption (prepayment is made right after EMI 36; no prepayment charge; stated only as "Assumes no prepayment charge") · missing output (no side by side of the two modes) · input friction (3 years must be typed as 36 months)
- **Evidence:** `j21-shorter.png`, `j21-lower.png`.
- **The next question:** "reduce tenure or emi, which saves more" — the app answers each mode but never compares. A reader has to note ₹13.2 lakh vs ₹4.5 lakh themselves.
- **Fix idea:** show both modes in one result ("Shorter loan: saves ₹13.2L, 41 months. Lower EMI: saves ₹4.5L, EMI ₹38,750"). Also serves J25 (same EMI vs same term), J28.
- **Confidence:** observed

### J22 (persona V): "prepay or invest the surplus 20k a month" (loan 8.5% vs 12% expected) — the brief's own use case
- **Expected answer:** Loan ₹50 lakh, 8.5%, 20 years, EMI ₹43,391.16, extra ₹20,000 a month for 240 months either way (same cash out each month).
  - Prepay: loan ends in 116 months (9 y 8 m), interest saved ₹30,67,120.26, interest paid ₹23,46,758.54. Then put EMI + ₹20,000 into the fund for the remaining 124 months at 12%: pot at month 240 about ₹1,54,31,918.
  - Invest: pay the EMI for 240 months, put ₹20,000 a month in at 12% (start of month): pot at month 240 about ₹1,99,82,958 (end-of-month convention ₹1,97,85,107). So investing leads by about ₹45 lakh before tax at these two rates. After 12.5% LTCG above ₹1.25 lakh (no loan tax benefit counted): about ₹1.79 crore vs ₹1.45 crore, investing still ahead by about ₹34 lakh. Break-even return is somewhere between 8.5% and 12%, and it moves with tax, risk, and the home-loan deduction lost on the prepaid interest.
  - Method: python decimal, two-path simulation to a common 240-month horizon (`o22.py`). This comparison is my own model, no outside table, so the framing of "equal cash out" is my assumption.
- **Path:** searched "prepay or invest", "invest the surplus", "surplus", "loan or invest", "invest or repay", "extra money", "better" → nothing. "prepay" → Loan prepayment and Extra EMI planner. Opened Extra EMI planner, cleared the pre-filled 5,000, typed 20000 in "Extra paid with every EMI". Then opened "SIP: regular investing" (found via "sip"), typed 20000 monthly, 20 years, 12% (taps: about 14 across the two tools).
- **App's answer:**
  - Extra EMI planner: "Interest saved ₹30,67,120.26, Months saved 124, New loan term 9 years 8 months, Interest with extra ₹23,46,758.54, Extra you pay in all ₹23,13,383.79" (matches model).
  - SIP: "Value at the end ₹1,99,82,958.38, Total invested ₹48,00,000, Gains ₹1,51,82,958.38" (matches model, start-of-month convention is stated).
  - Nothing joins them. No screen compares prepaying with investing, and neither tool mentions the other.
- **Outcome:** could not be done by any calculator. Needs two calculators and a manual comparison that is easy to get wrong.
- **Gap types:** missing capability · cross-feature break · hard to find (no search word reaches it) · hidden assumption (if the user compares "interest saved ₹30.7 lakh" to "SIP gains ₹1.52 crore" they compare different horizons: the interest is saved over 9.7 years, the SIP grows over 20, and the freed EMI after payoff is ignored) · missing output (no after-tax view, no loan-tax-benefit effect)
- **Evidence:** `j22-extra.png`, `j22-sip.png`, `j22-menu.png`. The More menu offers "Use in another tool" and lists SIP: regular investing, which passes a number, but not a comparison.
- **The next question** ("what if the loan rate were 9.5%, or the fund 10%?"): the user must redo both tools by hand.
- **Fix idea:** one calculator, "Prepay or invest" with inputs loan amount, rate, term, extra per month, expected fund return, optional tax rate on gains; output a wealth number at the loan end date for both paths, the winner in words, and the break-even return. Reuses the existing extra-EMI and SIP engines. Also serves J04 and J13 (compare), J21.
- **Confidence:** observed (tools run and checked); the "invest ahead by about ₹45 lakh" figure is my model, not the app's.

### J23 (persona R): "what loan can I take if I can pay 25k emi" (9%, 5 years)
- **Expected answer:** ₹12,04,334.34. Method: python decimal, P = EMI*((1+r)^n-1)/(r*(1+r)^n).
- **Path:** searched "what loan can I take" → nothing. Next try "how much loan" → Affordable loan. (Also "eligibility" finds it.) Opened it, typed 25000, 9, 5 years (taps: about 6).
- **App's answer:** "Maximum loan ₹12,04,334.34, Total you repay ₹15,00,000, Total interest ₹2,95,665.66". Note: lenders also cap the EMI at a share of income and check credit score.
- **Outcome:** solved
- **Gap types:** hard to find (the tool is called "Affordable loan", Riya says "what loan can I take") · vocabulary mismatch
- **Evidence:** `j23.png`.
- **The next question:** "so what does the bank actually give me at 50% FOIR" — not answerable; the note only says lenders cap it. Debt-to-income ratio exists under Savings and investing but is not linked from here.
- **Fix idea:** add search words "how much loan", "loan eligibility", "what loan can I take" as tags on Affordable loan. Also serves J20 (word-order search).
- **Confidence:** observed

### J24 (persona S): "credit card emi 60k for 6 months at 15% plus processing fee, real cost"
- **Expected answer:** with a ₹1,000 fee (the job gives no fee, so I chose it): EMI ₹10,442.03; interest ₹2,652.17; GST 18% on interest ₹477.39; fee plus GST ₹1,180; extra over the price ₹4,309.56; total ₹64,309.56; effective yearly cost about 27.75% (monthly IRR 2.062%, compounded). Nominal 12x monthly is 24.75%. Method: python decimal, IRR by bisection with cash in = price minus fee including GST.
- **Path:** searched "credit card emi" → Credit card EMI cost (one result). Typed 60000, 15, 6, 1000 (taps: about 6).
- **App's answer:** "Extra you pay over the price ₹4,309.56, EMI (before GST) ₹10,442.03, First month payment, with GST ₹10,577.03, Interest ₹2,652.17, GST on interest (18%) ₹477.39, Fee + GST ₹1,180, Total you pay ₹64,309.56, Real yearly rate (with GST and fee) 27.75%". All match. The "how this is worked out" text names the IRR method.
- **Outcome:** solved
- **Gap types:** vocabulary mismatch ("15%" is a nominal rate, "27.75%" is an effective rate, so the two are not like for like; the screen does not say "compounded" in the headline) · hidden assumption (fee is charged at the start, GST on fee; a fee waiver or fee as a percent of purchase is not offered)
- **Evidence:** `j24.png`.
- **The next question:** "what is the 'flat rate' the shop quotes" — not shown. Shops say "0% EMI" or "1% a month flat"; the user cannot enter that.
- **Fix idea:** add an "equivalent flat rate" line and allow the fee as "% of purchase". Also serves J26 (fees in transfers).
- **Confidence:** observed

### J25 (persona V): "my rate went up by 0.5%, what happens to emi or tenure"
- **Expected answer:** Using the defaults (50 lakh, 8.5%, 20 years, rise applies from EMI 13): bank keeps the EMI, so the loan runs to 264 months (22 y 0 m), 24 months longer, extra interest ₹10,09,904.72. Bank keeps the term, so EMI rises ₹1,541.26 to ₹44,932.42 and extra interest is ₹3,51,407.23. Method: python decimal, balance after 12 EMIs ₹49,00,488.54, then new rate 9.00%.
- **Path:** searched "rate went up" → nothing. Tried "floating" → Floating rate change. Opened; "Change in rate" already 0.5 and "applies from EMI" 13. "Bank keeps: Same EMI / Same term" is under "More options" (taps: about 5).
- **App's answer:** Same EMI: "New loan term 22 y 0 m, Term change (months) 24, Extra interest ₹10,09,904.72, New rate 9.00%". Same term: "New EMI ₹44,932.42, EMI change ₹1,541.26, Extra interest ₹3,51,407.23, New rate 9.00%". Both match.
- **Outcome:** solved
- **Gap types:** hidden assumption (the default "applies from EMI 13" means one year in; the user has to supply their own EMI count) · missing output (one choice at a time; "emi or tenure" is the question and the two are never shown together)
- **Evidence:** `j25.png`, `j25-sameterm.png`.
- **The next question:** "which does my bank do" — can't say; the app only shows both separately.
- **Fix idea:** show both outcomes in one result (same as J21). Also serves J21.
- **Confidence:** observed

### J26 (persona V): "is moving my home loan to another bank worth it" (balance 38 lakh, 8.9% to 8.4%, fees 15k, 180 months left)
- **Expected answer:** EMI now ₹38,316.40, EMI after ₹37,197.69, saving ₹1,118.71 a month, net saving over 180 months ₹1,86,368.13, break-even 13.41 months (so month 14). Method: python decimal.
- **Path:** searched "balance transfer" → Loan balance transfer (one result, good). Typed 3800000, 8.9, 8.4, 180 months, 15000 (taps: about 7).
- **App's answer:** "Net saving ₹1,86,368.13, Breaks even after 14 months, EMI now ₹38,316.40, EMI after transfer ₹37,197.69, Saving each month ₹1,118.71", note "Worth it if you stay the full term. Same tenure assumed; savings are not discounted." All match.
- **Outcome:** solved
- **Gap types:** hidden assumption (same tenure; savings not discounted; "Switching costs" label hint says "Fee, legal and stamp duty", but GST on the fee and any prepayment charge on the old loan are the user's job; a fixed 15k is entered as one number)
- **Evidence:** `j26.png`.
- **The next question:** "what if I only stay 5 years" — not answered; the break-even month is shown, but the saving at month 60 is not.
- **Fix idea:** add "if I repay early after __ months" input or a second line "saving if you move again or close at year 5". Also serves J21.
- **Confidence:** observed

### J27 (persona H): "we have 3 loans, which to close first"
- **Expected answer (defaults: home 30 lakh 8.5% EMI 30,000; personal 4 lakh 14% EMI 12,000; car 2.5 lakh 9.5% EMI 8,000; extra 5,000):** close the 14% personal loan first (highest rate). Debt-free in 91 months (7 y 7 m); interest with avalanche ₹13,53,927.71; snowball 92 months, ₹13,66,157.96; difference ₹12,230.25; as-is interest ₹23,84,835.27, 175 months. Method: python decimal, month-by-month with the cleared EMI rolling to the next loan.
- **Path:** searched "which loan to close first" → nothing. "several loans" and "pay off" → Pay off several loans. Opened: three sample loans are already filled in (taps: 3 to see result; about 10 to enter the user's own).
- **App's answer:** "Debt-free (avalanche) 7 y 7 m (Jun 2034), Total EMI each month ₹50,000, Interest with avalanche ₹13,53,927.71, Interest with snowball ₹13,66,157.96, Avalanche saves over snowball ₹12,230.25". The "Order each loan is cleared" list (Personal loan, Car loan, Home loan) is at the bottom. All match. I also overwrote the home loan row to check it recomputes: it did (debt-free 6 y 8 m).
- **Outcome:** solved
- **Gap types:** hidden assumption (the sample loans and the extra ₹5,000 are already in the form and a user can read someone else's numbers as their own; "Total EMI each month ₹50,000" is the sum of EMIs plus the extra) · input friction (each loan needs 4 fields) · hard to find ("which to close first" finds nothing)
- **Evidence:** `j27.png`, `j27b.png`.
- **The next question:** "is closing a 14% loan with a savings FD worth it" — not answerable here.
- **Fix idea:** put the order ("Close first: Personal loan, then Car loan, then Home loan") in the headline answer. Search tag "which loan first". Also serves J22.
- **Confidence:** observed

### J28 (persona V): "pay one extra emi every year, how much earlier do I finish"
- **Expected answer:** 50 lakh, 8.5%, 20 years, one extra EMI (₹43,391.16) after EMI 12, 24, 36 ... : the loan ends after 201 months (16 y 9 m), 39 months earlier; interest saved ₹10,29,139.17; interest paid ₹43,84,739.63. Method: python decimal, month by month.
- **Path:** searched "extra emi" → Extra EMI planner. Opened. The user types the EMI value into "Extra lump sum once a year" (found by reading the EMI on this same page or on Loan EMI). First attempt, typing only the lump sum 43391: result was "Interest saved ₹19,53,481.58, Months saved 76", wrong for this job. Reason: "Extra paid with every EMI" was pre-filled with 5,000 and I had not touched it. Cleared it → right answer (taps: about 8).
- **App's answer (after clearing the pre-filled 5,000):** "Interest saved ₹10,29,139.14, Months saved 39, New loan term 16 years 9 months, Loan now ends Sat 1 Aug 2043, Loan would have ended Thu 1 Nov 2046, Extra you pay in all ₹6,94,258.56". Matches (3 paise from my rounded 43,391.16).
- **Outcome:** solved with a workaround (the hidden 5,000 is a trap; the EMI amount must be typed in by hand)
- **Gap types:** hidden assumption (pre-filled 5,000 monthly extra silently adds to the answer) · input friction (no "one extra EMI a year" shortcut; the user copies the EMI) · vocabulary mismatch ("extra lump sum once a year" is the same thing as "one extra EMI a year")
- **Evidence:** `j28.png` (contaminated run), `j28b.png` (clean run).
- **The next question:** "or is it better to pay 13 EMIs" same thing; "how much earlier if I pay 1/12th more each month" would be the monthly extra field.
- **Fix idea:** start both "extra" fields empty, or add a one-tap "Pay one extra EMI a year" chip that fills the lump with the computed EMI. Also serves J21 and J22.
- **Confidence:** observed

### J29 (persona R): "car loan 8 lakh, what rate is normal"
- **Expected answer:** The app's own source gives the rates; independent oracle for the rate is not available offline, so the rate itself is "oracle not independent". The example EMI at 8.55% for 5 years on ₹8,00,000 is ₹16,432.51 by my model.
- **Path:** searched "car loan rate" → Typical loan rates. Opened; "Loan type" is a picker with Home, Car, Personal, Education, Gold loan. Picked Car loan, typed 800000 (taps: about 6).
- **App's answer:** "Typical rate 8.55% to 9.50% a year (new car, by credit score), Usual loan term: Rate card has bands for 3 to 5 years and over 5 years; maximum not checked, Example EMI at 8.55% for 5 y 0 m ₹16,432.51, Source: SBI auto loan rate page, updated 15 Oct 2026". Example EMI matches the model. "Rates as of Nov 2026" and a "Typical, not an offer" note are shown.
- **Outcome:** solved
- **Gap types:** none significant. Minor: one lender only (SBI); "Usual loan term" text for the car loan is a note about gaps in the source, not an answer ("maximum not checked").
- **Evidence:** `j29-a.png`, `j29.png`.
- **The next question:** "so what is my EMI at 9%" — the page shows the EMI only at the low end of the range; the user must go to Loan EMI by hand.
- **Fix idea:** show the EMI at both ends of the range, with a "Use in Loan EMI" button. Also serves J23.
- **Confidence:** observed (the rate itself unverified)

### J30 (persona T): "home loan tax benefit, 45 lakh at 8.6%, self occupied, old regime"
- **Expected answer:** EMI ₹39,337.32; year 1 interest ₹3,83,566.31 (capped at ₹2,00,000 for a self-occupied house); year 1 principal ₹88,481.58 (counts under the 80C limit of ₹1.5 lakh together with other 80C items). Tax saved in year 1: ₹86,544.47 at a flat 30%, or ₹90,006.25 with 4% cess (31.2%). Method: python decimal for the interest and principal split; the limits and the cess are standard and not from the app, but I did not have the Act text, so the legal limits are "oracle not fully independent".
- **Path:** searched "home loan tax benefit" → Home loan tax benefit (exact). Typed 4500000 and 8.6; slab already 30%, old regime default, term 20 (the job gives no term, so I took the default) (taps: about 5). Checked "More options": House is Self-use / Rented out; "Section 80C limit already used (old regime)" = 0. Toggled New regime for contrast.
- **App's answer:** "Tax saved in year 1 ₹86,544.47, Interest deduction, year 1 ₹2,00,000, Principal deduction, year 1 ₹88,481.58, Tax saved over the loan ₹18,56,551.74, Loan rate after tax saving, year 1 7.25%". Interest and principal figures match; the tax is exactly 30% of ₹2,88,481.58 with no 4% cess. New regime: "Tax saved ₹0" for self-use (correct that the deduction is not allowed).
- **Outcome:** wrong or misleading (mildly): understated by about 4% for the missing cess, and overstated if the person has already used their 80C (most salaried people have: PF, LIC, tuition), because "80C already used" defaults to 0 and sits in the collapsed More options. Neither is said in the answer text. The ₹18.56 lakh "over the loan" figure carries both errors for 20 years.
- **Gap types:** hidden assumption (no cess; 80C used = 0) · trust (a figure to the paisa that is not what Form 16 will show) · missing output (no line for "what the loan costs after tax each month")
- **Evidence:** `j30.png`, `j30-more.png`.
- **The next question:** "so old regime or new regime for me" — not answered here; the new-regime result is zero, but the regime comparison is in Income tax: old vs new and does not take the loan interest from this screen.
- **Fix idea:** add 4% cess to the tax-saved figure (or label the slab "including cess"), pull "80C already used" out of More options with a hint ("PF, LIC, tuition count"), and link to the old-vs-new regime tool carrying the interest deduction across. Also serves J40.
- **Confidence:** observed

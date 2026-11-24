# Use-case cards: Tax and salary (J40 to J47, plus J30)

Tested 24 Nov 2026 in a 360 x 790 phone viewport (port 4813), date fixed to 24 Nov 2026, IST. Scripts and screenshots:
`/private/tmp/claude-502/-Users-vaibhavkumawat-Desktop-Personal-Cowork-Calculator/aa789a94-d4d6-41d8-acbc-9c9baff06f7d/scratchpad/eval/tax/`
(called SCRATCH below). No console errors in any run.

## Summary

| Job | Outcome | Gap types |
|---|---|---|
| J40 old vs new, 18 L, 80C, 80D | solved with a workaround | hard to find, hidden assumption (pre-filled example values count as input), trust |
| J41 CTC 12 L in hand | solved (after 2 failed searches) | hard to find, vocabulary mismatch, hidden assumption |
| J42 HRA, Bengaluru | solved | hidden assumption (city list never shown), cross-feature break |
| J43 shares 2022, 4 L to 7 L | solved | hard to find, input friction (exact dates needed) |
| J44 advance tax instalments, 1.2 L | solved with a workaround | vocabulary mismatch (spelling), hidden assumption (pre-filled TDS ₹50,000, 4 late months), missing output (amount per instalment), trust (headline is interest) |
| J45 gratuity 7 y 4 m, 80k | solved | none |
| J46 freelancer 25 L, 44ADA or actual | solved | hard to find, hidden assumption (pre-filled ₹8 lakh expenses) |
| J47 LTCG before March | solved | hard to find, input friction (must delete two sample rows) |
| J30 home loan tax benefit 45 L 8.6% | solved with a workaround | hidden assumption (no 4% cess, 80C room assumed free, 20 years assumed), trust |

Counts: solved 5, solved with a workaround 3 (J40, J44, J30), wrong or misleading 0 if the person clears the example values. If they do not clear them, J40, J44 and J46 give wrong answers. Could not be done: 0.

### Oracle sources (independent of the app)

- **Slabs, surcharge, old-regime slabs, tax year 2026-27:** Memorandum explaining the Finance Bill 2026, indiabudget.gov.in/doc/memo.pdf
  (s.202 new-regime table 0/5/10/15/20/25/30 at 4/8/12/16/20/24 lakh; Part I-B old-regime 2.5/5/10 lakh; surcharge 10/15/25/37, 25% cap
  under s.202; "no change proposed in tax rates"). Primary.
- **Income-tax Act, 2025 gazette text** (egazette.gov.in/WriteReadData/2025/265620.pdf), read directly: s.19 Table Sl.2 standard deduction
  ₹75,000 (s.202) / ₹50,000 (other); s.156 rebate ₹12,500 up to ₹5 lakh (old), ₹60,000 up to ₹12 lakh plus marginal relief (s.202); s.123
  (old 80C) ₹1,50,000; s.126 (old 80D) ₹25,000 self, ₹25,000 parents (₹50,000 if senior); s.23(2) (old 24b) ₹2,00,000 self-occupied;
  s.198 LTCG 12.5% above ₹1,25,000; s.408 advance tax 15/45/75/100% by 15 Jun/Sep/Dec/Mar, presumptive filers all by 15 Mar; s.202(1)
  excludes s.19 Table Sl.1 (professional tax) in the new regime. Primary.
- **The website incometaxindia.gov.in refused every request (HTTP 403)**, so it was not used.
- **HRA city list (Rule 279, Income-tax Rules 2026):** news reports only (Business Today, Moneylife, Deccan Chronicle, 20 Mar 2026).
  I could not reach the gazette text of the Rules. Partly independent.
- **Gratuity formula** (15/26 x last wage x completed years, over 6 months rounds up): Payment of Gratuity Act, from known statute, not
  re-fetched. **Take-home salary**: no statute; payroll convention (employer PF 12% of basic, gratuity 15/26/12 of basic). Written out by hand.
- All sums in `SCRATCH/oracle.py` (python `decimal`, tax and taxable income rounded to ₹10).

### Can Tanvi tell which field is which?

Mostly yes. The income tax screen uses the **old** section names she knows: "Section 80C (old regime)", "Section 80D (old regime)",
"Home loan interest (old regime)" (no "24b", but the plain words are clearer), "HRA exemption (old regime)". The "(old regime)" tag tells
her which fields the new regime ignores. Searching "80c" and "80d" finds the tool. Three things would trip her:
1. Nothing says that 80C is now s.123 and 80D is s.126. Her Form 16 for tax year 2026-27 is issued under the new Act and may print the new
   numbers, so she may not be able to match a Form 16 line to a field.
2. "Section 80D (old regime)" does not say "for you, spouse and children". Parents' cover is a separate field under More options, which she
   may never open.
3. Field hints show only while a box has focus. The hint on the salary box ("Before standard deduction. Include employer NPS.") only appeared
   when she tapped it.

---

### J40 (persona T): "old or new regime for 18 lakh salary with 1.5 lakh 80c and 25k health insurance" → "how much tax exactly"
- **Expected answer:** New regime ₹1,50,800 (taxable 17,25,000; slab tax 1,45,000 + 4% cess). Old regime ₹2,96,400 (taxable 15,75,000 =
  18 L − 50k − 1.5 L − 25k; slab tax 2,85,000 + cess). New saves **₹1,45,600**. If she also enters ₹2,400 professional tax: old ₹2,95,650,
  saves ₹1,44,850. Method: python decimal from the primary slab tables above. Oracle independent.
- **Path:** searched "old or new regime" → "No calculator matches". Tried "regime" → "Income tax: old vs new" → opened. Screen opens with
  example numbers already in the boxes: salary 15,00,000, 80C 1,50,000, 80D 25,000, **home loan interest 2,00,000**, and under More options
  basic 6,00,000 and professional tax 2,400. Typed 1800000 into salary (the phone shows a number keypad, so she types digits). 80C and 80D
  already matched her numbers. (taps: about 6)
- **App's answer:** with home loan left at 2,00,000: "New regime is cheaper, you save ₹82,450", Tax, new regime ₹1,50,800, Tax, old regime
  ₹2,33,250. After clearing the home loan box: "you save ₹1,44,850", old ₹2,95,650 (includes the hidden ₹2,400 professional tax). After also
  clearing professional tax: "you save ₹1,45,600", old ₹2,96,400, new ₹1,50,800. All three match the oracle for the inputs used.
- **Outcome:** solved with a workaround. The maths is exact. But the ₹2 lakh home loan interest is example data that looks like her own
  input (same ink, same weight; see `SCRATCH/J40-open.png`). If she misses it, the savings figure is wrong by ₹62,400 (82,450 vs 1,44,850).
  It still picks the right regime here, but for a salary nearer the break-even it could pick the wrong one.
- **Gap types:** hard to find (her first words fail), hidden assumption (examples count as input), trust.
- **Evidence:** `SCRATCH/J40-search.png`, `SCRATCH/J40-open.png`, `SCRATCH/J40a-defaults-left.png`, `SCRATCH/J40b-homeloan-cleared.png`.
- **The next question:** "how much tax exactly" is answered in the breakdown (₹1,50,800), with a slab-by-slab table and the line
  "slab tax − rebate + surcharge + cess". Good. The headline shows the saving, not the tax, so she has to read the second row.
- **Fix idea:** open every calculator with empty boxes and show the example as placeholder text (grey) or under a "Try an example" link;
  or at least never pre-fill optional deductions. This also fixes J44 (TDS ₹50,000), J46 (expenses ₹8 lakh), J47 (two sample holdings).
  Search: match each word on its own (see the search note at the end), so "old or new regime" finds it.
- **Confidence:** observed.

### J41 (persona R): "CTC 12 lakh, how much in hand per month"
- **Expected answer:** with basic 50% of CTC, employer PF 12% of basic and gratuity (4.81% of basic) inside CTC, PF on full basic,
  professional tax ₹200 a month, new regime: gross 10,99,153.85; taxable 10,24,153.85 is under ₹12 lakh, so tax is nil after the s.156
  rebate; take-home 10,24,753.85 a year = **₹85,396.15 a month**. If her employer caps PF at ₹1,800 a month and gratuity is not in CTC:
  about ₹96,200. Method: written out by hand (payroll convention, not statute). Oracle independent for the tax part; the CTC split is a
  convention.
- **Path:** searched "CTC 12 lakh in hand" → no match; "in hand salary" → no match. A third try "salary" or "CTC" or "in hand" finds
  "Take-home salary". (The brief allows one or two rephrasings, so Riya would probably browse the "Tax and salary" group next, where the
  tool is.) Typed 1200000. (taps: about 5)
- **App's answer:** "Take-home a month ₹85,396.15", with "Where the CTC goes, per year" (employer PF ₹72,000, gratuity ₹28,846.15,
  gross ₹10,99,153.85, your PF ₹72,000, professional tax ₹2,400, income tax ₹0). Matches the oracle.
- **Outcome:** solved. The assumptions (basic 50%, PF on full basic, gratuity in CTC) are on screen and editable, and the note explains
  the PF wage ceiling.
- **Gap types:** hard to find, vocabulary mismatch ("in hand salary" fails even though "in hand" and "salary" are both keywords), hidden
  assumption (Riya will not know her basic % or whether gratuity is in her CTC).
- **Evidence:** `SCRATCH/J41-search.png`, `SCRATCH/J41b-search.png`, `SCRATCH/J41.png`.
- **The next question:** none given. It does say which regime it used ("new regime, the cheaper one").
- **Fix idea:** word-by-word search. Rounding the headline to whole rupees (₹85,396) would read better for a salary.
- **Confidence:** observed.

### J42 (persona T): "HRA exemption, basic 60k, HRA 30k, rent 25k, Bengaluru"
- **Expected answer:** yearly salary 7,20,000; HRA 3,60,000; rent − 10% of salary = 3,00,000 − 72,000 = 2,28,000; 50% of salary
  3,60,000. Least = **₹2,28,000 tax-free**, ₹1,32,000 taxable. (Same at 40%, so the Bengaluru rule does not change this case.)
  Method: hand formula. Oracle partly independent (the 8-city list is from news reports of Rule 279, not the gazette).
- **Path:** searched "HRA exemption" → "HRA exemption" → opened. Typed 60000, 30000, 25000. "Where you rent" was already "One of the 8 cities
  (50%)", "Tax regime" already "Old regime". (taps: about 5)
- **App's answer:** "Tax-free HRA ₹2,28,000", Taxable HRA ₹1,32,000, with the three limits listed and a note that rent over ₹1 lakh a year
  needs the landlord's PAN (Form 124). Matches.
- **Outcome:** solved.
- **Gap types:** hidden assumption: the screen says "One of the 8 cities (50%)" but never names them. The hint that lists the cities is in the
  page but is not visible, even after tapping the option (checked: "Mumbai" is in the DOM, not visible). Tanvi cannot tell whether Bengaluru
  counts; most people still think it is a 40% city. Cross-feature break: the result does not carry over to the "HRA exemption (old regime)"
  box in the income tax tool; she must remember ₹2,28,000 and retype it.
- **Evidence:** `SCRATCH/J42-old.png`, `SCRATCH/J42-city-hint.png`.
- **The next question (implied):** "so how much tax do I save?" Not answered here; she has to go to the income tax tool.
- **Fix idea:** show the city names right under the choice ("Mumbai, Delhi, Kolkata, Chennai, Bengaluru, Hyderabad, Pune, Ahmedabad").
  Make hints on choice controls visible (app-wide: the same hidden-hint pattern hides "add 4% cess" in J30). Add "Use in income tax" from
  the HRA result.
- **Confidence:** observed.

### J43 (persona V): "I sold shares bought in 2022 for 4 lakh, sold for 7 lakh, how much tax"
- **Expected answer:** long-term (over 12 months), gain 3,00,000, exempt 1,25,000, taxable 1,75,000 x 12.5% = 21,875 + 4% cess =
  **₹22,750** (if no other LTCG this year and no surcharge). Method: python decimal, s.198 of the Act. Oracle independent.
- **Path:** searched "sold shares tax" → no match; "shares" → "Capital gains tax" (also "Tip and split" and "LTCG harvesting"). Opened.
  Asset type already "Shares or equity fund". Had to pick an exact buy date (he only knows "2022"; I used 1 Jun 2022) and a sell date
  (today). Typed 400000, 700000. (taps: about 8)
- **App's answer:** "Tax on this gain, with cess ₹22,750", "Long-term (held 53 months, 4 years 5 months)", taxable gain ₹1,75,000, rate 12.50%.
  Matches.
- **Outcome:** solved.
- **Gap types:** hard to find, input friction (a full date when any 2022 date gives the same answer; a "more than 12 months ago" shortcut
  would do).
- **Evidence:** `SCRATCH/J43-search.png`, `SCRATCH/J43.png`.
- **The next question:** "can I avoid it?" The note does not point to LTCG harvesting, which is the natural next step.
- **Fix idea:** word-by-word search; link "Plan tax-free selling (LTCG harvesting)" from the result.
- **Confidence:** observed.

### J44 (persona T): "advance tax installments, I owe 1.2 lakh this year"
- **Expected answer:** cumulative 15% / 45% / 75% / 100%: by 15 Jun ₹18,000, by 15 Sep ₹54,000, by 15 Dec ₹90,000, by 15 Mar ₹1,20,000;
  so the instalments are **₹18,000, ₹36,000, ₹36,000, ₹30,000**. Today is 24 Nov: June and September are already missed. If she pays
  ₹90,000 by 15 Dec and the rest by 15 Mar, interest (234C) is 1% x 3 x 18,000 + 1% x 3 x 54,000 = **₹2,160**. Method: s.408 of the Act, hand
  sums. Oracle independent (the interest section text of the new Act was not checked; rate 1% a month taken from the 1961 Act).
- **Path:** searched "advance tax installments" → no match (the app's keyword is the Indian spelling "instalment"). "advance tax" → found.
  Opened with example values: total tax 2,00,000, **TDS already deducted 50,000**, and under More options "Months after 31 Mar 2027: 4".
  Typed 120000. (taps: about 5)
- **App's answer:** with the example TDS left in: "Interest if paid as entered ₹6,335", "Advance tax due for the year ₹70,000"; the
  instalment rows show due so far ₹10,500 / 31,500 / 52,500 / 70,000. All wrong for her, because she has no TDS. After clearing TDS:
  "Interest if paid as entered ₹10,860", due ₹1,20,000, rows "2026-06-15 Due so far ₹18,000 … 2026-09-15 ₹54,000 … 2026-12-15 ₹90,000 …
  2027-03-15 ₹1,20,000". The cumulative amounts match. The interest assumes she never pays anything and pays the whole lot 4 months late.
- **Outcome:** solved with a workaround. The numbers she needs are there once TDS is cleared, but the headline is a scary interest figure
  for a plan she does not have, and the amounts are "due so far", not "pay this much now".
- **Gap types:** vocabulary mismatch (installment vs instalment), hidden assumption (pre-filled TDS ₹50,000, 4 months late), missing
  output (the amount of each instalment; "pay ₹90,000 by 15 Dec to stop more interest"), trust (headline ₹10,860 instead of ₹2,160).
  Dates are shown as "2026-06-15", not "15 Jun 2026".
- **Evidence:** `SCRATCH/J44-search.png`, `SCRATCH/J44.png`.
- **The next question:** "what if I pay it all now?" It can be done by typing amounts into the four period boxes, but the screen does not
  know today's date or suggest a catch-up amount.
- **Fix idea:** headline "Pay ₹90,000 by 15 Dec 2026" (next due date from today) with per-instalment amounts; show interest as a second
  line. Empty TDS box. Format dates like the rest of the app. Add "installment" as a keyword. Also the "Add all four due dates" button is a
  good bridge to reminders.
- **Confidence:** observed.

### J45 (persona V): "gratuity after 7 years 4 months, last basic 80k"
- **Expected answer:** 4 months is under 6, so 7 years count. 80,000 x 15/26 x 7 = **₹3,23,076.92**, all tax-free (under ₹20 lakh).
  At 7 years 7 months it would be 8 years: ₹3,69,230.77. Method: hand formula (Payment of Gratuity Act; not re-fetched).
- **Path:** searched "gratuity" → "Gratuity" (also "Take-home salary"). Typed 80000, 7, 4. "Covered by gratuity law" already "Covered".
  (taps: about 5)
- **App's answer:** "Gratuity payable ₹3,23,076.92", Tax-free ₹3,23,076.92, "Years counted 7". With 7 months: ₹3,69,230.77, 8 years.
  Matches.
- **Outcome:** solved.
- **Gap types:** none. (Small: the paise on a gratuity figure add noise.)
- **Evidence:** `SCRATCH/J45.png`.
- **The next question:** "what if I wait 2 more months?" He can type 6 or 7 months and see the jump to 8 years. A line like "Stay until
  … to count 8 years (+₹46,154)" would answer it directly.
- **Fix idea:** add that "next step up" line.
- **Confidence:** observed.

### J46 (persona P): "freelancer 25 lakh receipts, 44ada or actual"
- **Expected answer:** with actual expenses of ₹4 lakh (my assumption; the job gives none), new regime: 44ADA profit 12,50,000 → slab tax
  67,500, s.156 marginal relief cuts it to 50,000, + cess = **₹52,000**; actual profit 21,00,000 → 2,25,000 + cess = **₹2,34,000**; 44ADA saves
  **₹1,82,000**. Old regime: ₹1,95,000 vs ₹4,60,200. Method: python decimal. Oracle independent.
- **Path:** searched "freelancer 44ada" → no match; "44ada" or "freelancer" → "Freelancer tax (44ADA)". Opened with example values
  (receipts 30 lakh, **expenses 8 lakh**). Typed 2500000. With the example 8 lakh expenses still in: "Presumptive saves ₹93,600". Typed
  400000 for expenses. (taps: about 5)
- **App's answer:** "Presumptive saves ₹1,82,000"; presumptive ₹52,000, actual books ₹2,34,000. Old regime: ₹1,95,000 vs ₹4,60,200.
  Notes "Presumptive filers pay all advance tax by 15 March" (correct per s.408(2)). Matches.
- **Outcome:** solved.
- **Gap types:** hard to find (two-word query fails), hidden assumption (if she does not know her expenses she may leave the example
  ₹8 lakh in and read ₹93,600).
- **Evidence:** `SCRATCH/J46-search.png`, `SCRATCH/J46.png`.
- **The next question (implied):** "at what expense level does actual win?" (break-even is 50% of receipts). Not stated.
- **Fix idea:** empty boxes (as J40); one line "Actual books win only if expenses are over ₹12,50,000 (half your receipts)".
- **Confidence:** observed (expense figure assumed).

### J47 (persona V): "book LTCG before march, how much can I sell tax free"
- **Expected answer:** up to **₹1,25,000 of long-term gain** this tax year (by 31 Mar 2027), less any already booked. For one fund bought
  1 Mar 2023 at ₹5 lakh, now ₹8 lakh, with ₹20,000 already booked: room ₹1,05,000; the gain is 3/8 of value, so sell **₹2,80,000** worth;
  tax avoided later 1,05,000 x 12.5% x 1.04 = ₹13,650. Method: hand sums, s.198. Oracle independent.
- **Path:** searched "LTCG tax free" → no match; "LTCG" → "Capital gains tax" and "LTCG harvesting". Opened "LTCG harvesting": two sample
  holdings already filled (Index fund, Flexi-cap fund) and the headline already says ₹1,25,000. Removed one row, typed over the other,
  entered ₹20,000 already booked. (taps: about 12)
- **App's answer:** "Gain you can book tax-free now ₹1,05,000", "Nifty fund … Book now ₹1,05,000, Sell worth ₹2,80,000", "Tax you avoid
  later (12.5% + cess) ₹13,650". Matches. Clear note about buying back and that the limit is per person.
- **Outcome:** solved.
- **Gap types:** hard to find, input friction (sample rows to delete).
- **Evidence:** `SCRATCH/J47-search.png`, `SCRATCH/J47-open.png`, `SCRATCH/J47b.png`.
- **The next question:** "by when exactly?" The "Sell on" hint says the date must fall in FY 2026-27, but nothing says "sell by the last
  trading day of March". Small.
- **Fix idea:** start with one empty row; add "tax free" and "sell" style phrases via word-by-word search.
- **Confidence:** observed.

### J30 (persona T): "home loan tax benefit, 45 lakh at 8.6%, self occupied, old regime"
- **Expected answer:** tenure not given; the app's default 20 years used. EMI ₹39,337.32; year-1 interest ₹3,83,566.31 (capped at
  ₹2,00,000, s.23(2)), principal ₹88,481.58 (s.123, inside ₹1.5 lakh). At the 30% slab **with 4% cess**: (2,00,000 + 88,481.58) x 31.2% =
  **₹90,006.25** in year 1. If her ₹1.5 lakh 80C is already used by EPF/PPF (typical for a salaried person): 2,00,000 x 31.2% = **₹62,400**.
  New regime: nil for a self-occupied house. Method: python decimal amortisation. Oracle independent.
- **Path:** searched "home loan tax benefit" → found (in Loans and EMI; "24b" and "80c" also find it). Typed 4500000, 8.6; tenure already 20;
  slab already 30; picked "Old regime"; house is "Self-use" by default. (taps: about 6)
- **App's answer:** "Tax saved in year 1 ₹86,544.47" (interest ₹2,00,000 + principal ₹88,481.58, times 30%). With "Section 80C limit already
  used" = 1,50,000: ₹60,000. New regime: ₹0. Year-by-year table for 20 years.
- **Outcome:** solved with a workaround. The deductions are right, but the tax saved leaves out the 4% cess, so it is about 3.8% low
  (₹86,544 vs ₹90,006; ₹60,000 vs ₹62,400). The only clue is a hint "Optional: add 4% cess, so 30% becomes 31.2%" that shows only when the
  slab box has focus. Also "80C already used" defaults to 0, which overstates the benefit for most salaried people, and is under More options.
- **Gap types:** hidden assumption (cess left out, 80C room assumed free, 20-year term assumed), trust (every other tax tool in the app
  includes cess, this one does not).
- **Evidence:** `SCRATCH/J30-search.png`, `SCRATCH/J30.png`.
- **The next question (implied):** "is old regime with this loan better than new?" Not answered here; she must put ₹2 lakh into the income
  tax tool's home loan box by hand (cross-feature).
- **Fix idea:** add cess inside the tool (pick slab 0/5/20/30 and add 4% cess, like the FD tool's slab picker); ask "How much of your
  ₹1.5 lakh 80C is already used?" on the main form; link "Compare regimes with this loan" into the income tax tool.
- **Confidence:** observed.

---

## Notes that cut across jobs

1. **Search matches the whole phrase only.** `ToolsScreen.tsx` checks `title | blurb | keyword .includes(query)`. So "in hand salary",
   "new regime", "old or new regime", "sold shares tax", "advance tax installments", "freelancer 44ada", "LTCG tax free" and
   "health insurance" all return nothing, while each single word works. 7 of the 9 jobs here failed on the persona's first words. Fix:
   split the query into words and require every word (or most words) to match somewhere; add common spellings (installment) and synonyms
   (in-hand, health insurance → 80D). This would help every area, not only tax.
2. **Example values are real inputs.** Five of the nine tax tools open with example numbers that compute a result and look exactly like
   typed values (income tax, advance tax, freelancer, LTCG harvesting, home loan benefit). In J40 and J44 leaving them in gives a wrong
   answer for the person. A wrong tax figure is the costliest error in the app; this is the most likely way to get one.
3. **Hints are invisible until a box is focused**, and hints on choice controls are never visible (J42 city list, J30 cess note).
4. **Typing words into a money box** (possible with a hardware keyboard; the phone keypad is numeric) like "18 lakh" or "1.5L" is
   accepted as text, the result disappears and the error says "Enter gross salary", which is misleading because she did enter it.
   Minor, seen on desktop only (`SCRATCH/J40a-fail.png`).
5. **No hand-offs between tax tools:** HRA → income tax, home loan benefit → income tax, capital gains → LTCG harvesting, take-home →
   income tax. Each needs a retype.

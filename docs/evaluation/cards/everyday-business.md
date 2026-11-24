# Use-case cards: Everyday (calculator, money and shopping, units, dates) and Business metrics

Jobs J60 to J73 and J95 to J98. Tried in a real browser (Chrome, 360 x 790 phone size, dark theme) on 24 Nov 2026 against the build of the `eval/evaluate-and-evolve` worktree. Scripts and screenshots: `/private/tmp/claude-502/-Users-vaibhavkumawat-Desktop-Personal-Cowork-Calculator/aa789a94-d4d6-41d8-acbc-9c9baff06f7d/scratchpad/eval/everyday/`.

Oracles were worked out in python (`decimal`, `datetime`, `statistics.NormalDist`) before reading the app's answer. Exception: J68 (no independent exchange rate offline) and J72's GPA (university rules differ).

## Summary

| Job | Outcome | Gap types |
|---|---|---|
| J60 GST included in 5,900 | solved | none (200% font: only the tab label is cut) |
| J61 MRP 1,499, 20% then 10% | solved with a workaround | hard to find (second discount hidden under More options); 200% font: title breaks mid-word |
| J62 dinner split, I paid | solved with a workaround | missing output (who owes me what) |
| J63 1 kg for 240 vs 750 g for 175 | solved with a workaround | hidden assumption (units default to g then kg), trust, input friction |
| J64 gold necklace | wrong or misleading (if the rate is typed where it looks natural) | hidden assumption, vocabulary mismatch |
| J65 days 15 Aug to 26 Jan | solved with a workaround | vocabulary mismatch (search), input friction (year, date picker), hidden assumption (prefilled dates) |
| J66 age on 1 April 2027 | solved with a workaround | missing capability (Age mode is "today" only), hidden assumption |
| J67 5 feet 9 inches in cm | solved with a workaround | hard to find, vocabulary mismatch, input friction (no feet+inches input) |
| J68 100 USD in rupees, no network | solved | trust (number shows 10 decimals; rate 25 days old) |
| J69 petrol 420 km at 15 kmpl, Rs 104 | solved | none |
| J70 1,25,000 x 12 + 18% on keypad, then copy | solved | hidden assumption ("+ 18%" is "plus 18% of the left side"), input friction (copy takes a menu) |
| J71 25% of 3,640; 3,640 is what % of 12,000 | solved | input friction (carried-over numbers) |
| J72 marks to percentage and GPA | wrong or misleading (silent) | hidden assumption, trust |
| J73 4 pm IST in San Francisco | solved with a workaround | vocabulary mismatch (no San Francisco), hard to find |
| J95 CAC 4,000, ARPU 600, 70% margin | solved | none |
| J96 A/B test, 3% base, 10% lift, 5,000 a day | wrong or misleading (default) | hidden assumption (Absolute lift is the default), vocabulary mismatch |
| J97 cost 400, 25% margin, price | solved with a workaround | hidden assumption (a wrong mode gives a plausible loss), vocabulary mismatch |
| J98 rent 60k, sells 500, costs 320, break even | solved | none |

Counts: **solved 7** (J60, J68, J69, J70, J71, J95, J98), **solved with a workaround 8** (J61, J62, J63, J65, J66, J67, J73, J97), **wrong or misleading 3** (J64, J72, J96), **could not be done 0**. Total 18.

## Cross-cutting findings

1. **Search is word-exact and misses the person's words.** No result for: "gst included", "base price", "date difference", "what percent", "percentage marks", "feet", "inch", "cm", "height", "centimetre", "trip cost", "san francisco", "rupees". "age" matches nine unrelated tools (substring of "percentage", "mileage"). "unit", "length" and "convert" find the Unit converter; the words people use for the job do not.
2. **Sample values are pre-filled in many tools, and some of them silently stay.** Date calculator opens on 1 Jan 2026 to 2 Nov 2026. Marks and GPA opens with three subjects with credits 4, 3, 2. A/B test opens with 20% / 5. Fuel cost, EMI and others the same. Typing over a field is fine; a field you do not know to clear is not (J72).
3. **Quiet defaults that change the answer by a large factor**: A/B "Absolute" lift (J96, 460x), pack units g then kg (J63), gold rate is the 24K rate (J64), Marks credits (J72).
4. **200% font**: the Tools screens hold up well (no sideways overflow in J60 or J61, results readable), but the title "Discount" breaks as "Discoun / t", and the tab label "Calculate" is cut to "Calc...".

---

### J60 (persona S): "18% gst included in 5,900, what's the base price"
- **Expected answer:** Base price Rs 5,000. GST Rs 900 (CGST 450 + SGST 450). Method: 5900 / 1.18 in python.
- **Path:** Tools tab → typed "gst included" in the search box → "No calculator matches". Typed "gst" (the next word he would try) → GST at the top → opened → typed 5900 in Amount → tapped "With GST" (the rate was already 18%). Taps: about 5 (Tools, search box, GST row, Amount, With GST) plus "gst" and four digits.
- **App's answer:** Headline "Price before GST ₹5,000"; breakdown "Total with GST ₹5,900, GST amount ₹900, CGST (9%) ₹450, SGST (9%) ₹450".
- **Outcome:** solved
- **Gap types:** vocabulary mismatch (first search "gst included" finds nothing; "gst" works), hidden assumption (the result changes its headline from "Total with GST" to "Price before GST" depending on the toggle; this is good, but the default toggle is "Without GST", so a person who types 5,900 and does not tap gets Rs 6,962 as the answer; the label "The amount is" does say it)
- **Evidence:** `J60-font100.png`, `J60-font200.png`, `J60-font200-bottom.png`. No console errors. At 200% font nothing overflows sideways; result headline and breakdown are all readable after one scroll; the only cut-off is the bottom tab label "Calc...". The headline result is below the fold on a 790px phone at 200% (the input card fills the screen).
- **The next question:** "what is the GST alone, and the split?" Answered in the same screen (900, 450 + 450). "Now what do I sell it at with 20% margin?" Not linked: would need the Markup tool and retyping.
- **Fix idea:** Add "included", "inclusive", "base price", "exclusive" and "before tax" as search words for GST; remember the last toggle ("With GST") for a shopkeeper who always starts from a bill. Also serves J64, J97.
- **Confidence:** observed

### J61 (persona S): "MRP 1,499, 20% off then extra 10%"
- **Expected answer:** Final price Rs 1,079.28; saving Rs 419.72; combined discount 28%. Method: 1499 x 0.8 x 0.9.
- **Path:** search "20% off then extra 10%" → no match. "discount" → Discount → typed 1499 and 20 → result Rs 1,199.20. The "extra 10%" box is not on the screen; it is under "More options" (tap) → "Second discount" → typed 10. Taps: about 6 plus 7 digits.
- **App's answer:** "Final price ₹1,079.28. You save ₹419.72 (in your favour). Combined discount 28.00%". The hint under Second discount says "Applied after the first, not added to it".
- **Outcome:** solved with a workaround (the person has to know to open More options; a shopkeeper with a customer waiting would first read 1,199.20 and may stop there)
- **Gap types:** hard to find (second discount is hidden), none on the maths
- **Evidence:** `J61-font100-more.png`, `J61-font200-final.png`, `J61-font200-final-bottom.png`. At 200% font the screen title wraps as "Discoun / t" (cut mid-word); the docked result bar covers the hint "Applied after the first..." while you type; the headline number scrolls under the title when you scroll (looks clipped but is just scrolling). Nothing overflows sideways.
- **The next question:** "what if the shop says 28% off in one go?" Same answer; "which is better, 20+10 or 30 flat?" not answered.
- **Fix idea:** Show "Second discount" as a visible field (not under More options) when the first discount is filled, or show an "+ add another discount" row. Make the title wrap on word boundaries or shrink at large font. Also serves J71, J24.
- **Confidence:** observed

### J62 (persona K): "dinner 3,480, 10% tip, split 5 ways, but I paid"
- **Expected answer:** Total Rs 3,828; each share Rs 765.60; I paid it all, so the other 4 owe me Rs 3,062.40.
- **Path:** search "tip" → Tip and split → typed 3480 in Bill amount, 10 in Tip, 5 in Number of people. Taps: about 6 plus digits. Tried "Exact amounts / By shares" in the Split picker, which gives other ways to split but no "who paid".
- **App's answer:** "Each person pays ₹765.60; Tip ₹348; Total with tip ₹3,828". There is a "Save my share to Budget" button.
- **Outcome:** solved with a workaround (the person must work out 4 x 765.60 = 3,062.40 himself)
- **Gap types:** missing output (no "others owe the payer" line)
- **Evidence:** `J62.png`, `J62-split-picker.png`. No console errors.
- **The next question:** "who owes me what, and can I remind them?" Not answered. "Rounded to the rupee so UPI requests are clean" is also not offered (Rs 765.60 is not what you send on UPI).
- **Fix idea:** An optional "I paid" switch that shows "The others owe you ₹3,062.40 (₹765.60 each)" and rounds each share up to the rupee on request. Serves J85 (not counted twice) and any trip-split job.
- **Confidence:** observed

### J63 (persona H): "which is cheaper, 1kg for 240 or 750g for 175"
- **Expected answer:** 750 g pack is cheaper: Rs 233.33 per kg against Rs 240 per kg (2.86% dearer). Method: 175 / 0.75.
- **Path:** search "cheaper" → Compare pack prices. The sheet opens with two sample rows already filled (Rs 45 for 500 g, Rs 85 for 1 kg), and the unit of row 1 is "g" and of row 2 is "kg". Typed 240 / 1 and 175 / 750 as they would say them. That gives "Cheapest pack: Item 2, ₹0.23 per kg" and Item 1 "Dearer by 10,28,57,042.86%" (units g for the 1 and kg for the 750). Then changed the unit pickers (row 1 to kg, row 2 to g): correct answer. Taps: about 12 (6 fields/pickers, each picker 2 taps).
- **App's answer, after fixing units:** "Cheapest pack: Item 2. Its price per kg ₹233.33. Item 1: ₹240 per kg, dearer by 2.86%."
- **Outcome:** solved with a workaround. The first answer is silently wrong by a factor of a million, and plausible enough ("Item 2 is cheapest" is even the right winner by luck).
- **Gap types:** hidden assumption (row 1 unit "g", row 2 unit "kg" by default, never explained), trust (the absurd percentage does not make the person suspicious enough), input friction (picker per row; no way to type "750g")
- **Evidence:** `J63-naive.png`, `J63-unitpicker.png`, `J63-final.png`.
- **The next question:** "by how much do I save per month if I buy this brand?" Not answered. "Add a third pack" works (Add row).
- **Fix idea:** Start both rows on the same unit; one shared unit for the whole list; warn when the two rows use different units. Accept "750g" typed in the quantity box. Serves J29 and any pack comparison.
- **Confidence:** observed

### J64 (persona H): "gold necklace 12 grams 22 carat, making 12%, today's rate 7,200 per gram"
- **Expected answer:** If Rs 7,200 is the 22-carat rate (the way a jeweller quotes it): gold Rs 86,400 + making Rs 10,368 = Rs 96,768; GST 3% Rs 2,903.04; **total Rs 99,671.04**. If Rs 7,200 is the 24-carat rate: Rs 91,365.12. Method: python.
- **Path:** search "gold" → Gold jewellery bill → typed 12 in Weight, 7200 in the rate box (the box is labelled "24K gold rate per gram"; Purity already "22K"; making already 12%). A person who types the jeweller's 22K rate there gets Rs 91,365.12 (the app divides 7,200 down to 6,600 for 22K) and is Rs 8,306 short of the shop's bill. Under More options is "The shop's rate per gram for this purity": typing 7,200 there gives ₹99,671.04, which matches. Taps: about 5 for the first answer; about 7 for the right one.
- **App's answer:** first: "Total to pay ₹91,365.12 (Gold 12 g at ₹6,600 a gram ₹79,200; Making ₹9,504; GST 1.5% + 1.5%)". Second, with the shop-rate box: "₹99,671.04".
- **Outcome:** wrong or misleading. The app does say "Gold (12 g at ₹6,600 a gram)" in the breakdown, so it is visible if read, but the number she is comparing with the shop's bill will not match.
- **Gap types:** vocabulary mismatch (shops quote the 22K rate; the box asks for 24K), hidden assumption (22K = 24K x 22 / 24; shops may price differently, noted only in the long footnote), hard to find (the right box is under More options)
- **Evidence:** `J64.png`, `J64-22k.png`, `J64-more.png`. GST at 3% matches the footnote cited (Notification 9/2025); oracle for the GST rate is the app's own note, so "oracle not independent" for the 3%.
- **The next question:** "what will the shop charge if they bill 5% on making?" The footnote answers it (+₹190 on the 24K case).
- **Fix idea:** Put the "shop's rate for this purity" box first and the 24K rate under More options, or label the first box "Today's rate for the purity you chose". Serves any gold-loan or gold-return job.
- **Confidence:** observed

### J65 (persona K): "how many days between 15 Aug and 26 Jan"
- **Expected answer:** 164 days if 15 Aug 2026 to 26 Jan 2027 (the next 26 Jan). 201 days if he means 26 Jan 2026 to 15 Aug 2026 the other way. Method: python datetime.
- **Path:** search "days between" → Date calculator ("What to find: Days apart" is already selected). Typed "date difference" first: no match. The Start and End boxes come pre-filled with 1 Jan 2026 and 2 Nov 2026 and are date pickers; on a phone, this means the native calendar. In the browser I typed the full dates. There is no way to say "15 Aug" without a year.
- **App's answer:** "Days apart 164; 23 weeks, 3 days; 0 years, 5 months, 11 days; Sat 15 Aug 2026; Tue 26 Jan 2027".
- **Outcome:** solved with a workaround (the year has to be chosen; if the student picks the wrong year, he gets 201 or 568 days with no hint that the date is in the past)
- **Gap types:** vocabulary mismatch ("date difference" fails), input friction (native date picker: year scroll, two dates), hidden assumption (the pre-filled dates look like real entries)
- **Evidence:** `J65-open.png`, `J65.png`. The weekday shown for each date is helpful for catching a wrong year.
- **The next question:** "how many working days?" Not offered.
- **Fix idea:** Blank the two dates, or start the End date at today; add "difference", "between", "gap" and "countdown" as search words. Serves J66, J05 (maturity date).
- **Confidence:** observed

### J66 (persona R): "age on 1 April 2027 if born 3 Sep 1999"
- **Expected answer:** 27 years, 6 months, 29 days (10,072 days). Method: python.
- **Path:** search "birth" → Date calculator → tapped "Age" → only one box, "Date of birth". The result is as of today (24 Nov 2026), so 3 Sep 1999 gives "27 years, 2 months, 21 days" (days lived 9,944; next birthday in 283). There is no "as on" date. Workaround: go back to "Days apart" and enter 3 Sep 1999 to 1 Apr 2027, which gives "27 years, 6 months, 29 days; 10,072 days", correct.
- **App's answer:** "Age 27 years, 2 months, 21 days" (wrong for her question, correct for today).
- **Outcome:** solved with a workaround. The first answer is a plausible number for a different date, with nothing on the screen saying "as of today".
- **Gap types:** missing capability (no "age on this date"), hidden assumption (result silently as of today), hard to find (the workaround is another mode)
- **Evidence:** `J66-age-open.png`, `J66.png`, `J66-daysapart.png`.
- **The next question:** "will I be 28 by then / eligible for the exam?" Not answered; the person compares by eye.
- **Fix idea:** In Age mode add an optional "As on" date, default today, and print "as on 24 Nov 2026" in the result. Serves eligibility questions (exam age, scheme age limit for SCSS, PPF maturity).
- **Confidence:** observed

### J67 (persona K): "5 feet 9 inches in cm"
- **Expected answer:** 175.26 cm. Method: 69 in x 2.54.
- **Path:** search "feet inches to cm" → "No calculator matches". Tried "feet", "inch", "foot", "cm", "height", "centimetre": all nothing. Tried "unit": the Unit converter shows (also "length" and "convert" work). Opened → Length is the default → picked From "Foot" (2 taps) and To "Centimetre" (2 taps) → typed 5.75 (he has to work out 5 ft 9 in = 5.75 ft himself, or 69 and choose Inch). Taps: about 9.
- **App's answer:** "Foot to Centimetre: 175.26 Centimetre", with a table of every length unit (69 Inch in the table).
- **Outcome:** solved with a workaround (needs a mental step, and the search fails on every word a person would actually use)
- **Gap types:** hard to find (none of feet, inch, cm, centimetre match), vocabulary mismatch ("Foot", "Centimetre" are spelled the British way and "cm" is not a search word), input friction (no feet-and-inches input)
- **Evidence:** `J67.png`. The "in every unit" table is a good touch: it shows 69 inches, which is how he can check his own conversion.
- **The next question:** "and 70 kg in pounds?" Same tool, Mass (not tried).
- **Fix idea:** Search should match unit names and short forms (cm, ft, in, kg, lb) to the Unit converter; accept "5 ft 9 in" in two boxes for height. Serves J63, J69, BMI.
- **Confidence:** observed

### J68 (persona V): "100 USD in rupees" (no network)
- **Expected answer:** Cannot be checked: there is no independent rate source offline. "Oracle not independent": I only checked that the answer is rate x 100 and that the date shown matches the stored rate.
- **Path:** Network blocked for everything except the local app (every outside request aborted from page load, plus a second run with `context.setOffline(true)` after the app had already loaded online). Tools → searched "dollar" → Currency converter. The defaults are INR to USD. Changed From to USD (tap, search box in the sheet, tap) and To to INR (same), typed 100. Taps: about 10.
- **What the person sees, clean offline:** the converter opens straight away with a number (no spinner, no error). Under the result: "Rates as of 2026-10-30 (ECB reference rates via Frankfurter), saved with the app -- a live refresh has not reached this device yet. Banks and cards add their own margin." For 100 USD it shows "Amount in INR 9,494.8727687049" and "1 USD in INR 94.948727687, Rates as of 2026-10-30". No ₹ sign on the headline. When the app had already loaded online and was then switched off, it still shows the live rate and "refreshed on this device within the last 6 hours" (9,291.953168556 at 92.92); that wording is true at the time the rate was fetched but not "now".
- **Outcome:** solved. The offline message is clear and honest: it says the rate is saved with the app and gives a date, so the person can judge that 25 days is old.
- **Gap types:** trust (the headline number has 10 decimals for money: "9,494.8727687049"; a currency answer should be 9,494.87; the rate is 25 days old and the only hint is the date), none else
- **Evidence:** `J68-offline-open.png`, `J68-offline-result.png`, `J68-online-result.png`. Console: the failed network calls show as console errors (`net::ERR_INTERNET_DISCONNECTED`, ten of them in the first run), which is the browser logging the blocked fetches.
- **The next question:** "what will my bank charge on top?" The footnote says banks add a margin but gives no number.
- **Fix idea:** Round money results to 2 decimals (keep full precision in the table); add a "x days old" in plain words when the rate is older than a week. Serves J12 and any amount-in-foreign-currency job.
- **Confidence:** observed

### J69 (persona K): "petrol for 420 km at 15 kmpl, 104 per litre"
- **Expected answer:** 28 litres, Rs 2,912, Rs 6.93 a km. Method: python.
- **Path:** search "petrol" → Fuel cost → typed 420, 15, 104. Taps: about 6 plus digits. The price box says "Example price. Enter today's price."
- **App's answer:** "Trip cost ₹2,912; Fuel needed (litres) 28; Cost per km ₹6.93".
- **Outcome:** solved
- **Gap types:** none
- **Evidence:** `J69.png`
- **The next question:** "split it among four friends" would need the Tip and split tool by hand (cross-feature break: the result cannot be sent into Split).
- **Fix idea:** A "Split this" button on result cards that opens Tip and split with the amount filled in. Serves J62 and trip jobs.
- **Confidence:** observed

### J70 (persona V): quick sum "1,25,000 × 12 + 18%" on the calculator, then copy the result
- **Expected answer:** The meaning depends on the person. If "+ 18%" means "plus 18% of the running total": 15,00,000 + 18% = **17,70,000**. If the person means 18 added as a plain number or 18% as 0.18: 15,00,000.18 (no one would want that).
- **Path:** Calculate tab. Keys by accessible name: 1, 2, 5, 0, 0, 0, Multiply, 1, 2, Add, 1, 8, Percent, Equals. 14 taps. The display shows the commas in Indian grouping as you type ("1,25,000") and a live preview before "=" ("17,70,000 / 17.7 lakh"). Tapped Copy: a sheet "Copy as" opens with "With commas 17,70,000" and "Without commas 1770000" and a switch "Use this choice every time". Chose one: 2 more taps. Total about 16 taps.
- **App's answer:** "17,70,000, 17.7 lakh", history line "1,25,000 × 12 + 18% =". Copied "1770000" when I chose "Without commas".
- **How "+ 18%" is read, tested on other sums:** 100 + 10% = 110; 200 − 10% = 180; 500 × 10% = 50 (the percent of 500); 50 ÷ 10% = 500; 10% alone = 0.1. So "+ n%" and "− n%" mean "plus or minus n% of the number to the left", the same as a shop calculator and a phone calculator. This is what Suresh and the owner would expect for adding GST (5000 + 18% = 5,900).
- **Where it surprises:** "5900 − 18%" gives 4,838, not 5,000. A shopkeeper who thinks "18% included, take it off" gets Rs 162 wrong. (He must divide by 1.18: 5900 ÷ 1.18 = 5,000, 10 taps, correct; the GST tool does it in about 5.) And "3480 + 10% ÷ 5" gives 3,480.02 because the percent is read as 0.1, then divided by 5; with brackets "(3480 + 10%) ÷ 5" gives 765.6 (13 taps).
- **Outcome:** solved
- **Gap types:** hidden assumption ("− 18%" does not remove an included tax; a percent before ÷ or × is read as a small number), input friction (copy needs a menu on first use; "Use this choice every time" removes it)
- **Evidence:** `J70-before-eq.png`, `J70-after-eq.png`, `J70-copy-menu.png`, `J70-copied2.png`. No console errors. The clipboard test needed the browser's clipboard permission, granted in the test.
- **The next question:** "now divide by 12 for a month" works on the same line (press ÷ 1 2 =).
- **Fix idea:** After a "− n%" result, show a small line "to take n% off an amount that already includes it, divide by 1.18" or a GST shortcut key; show the percent as its meaning in the live preview ("+ 18% of 15,00,000 = 2,70,000"). Serves J60 and J61.
- **Confidence:** observed

### J71 (persona S): "25% of 3,640" and "3,640 is what % of 12,000"
- **Expected answer:** 910; 30.33%. Method: python.
- **Path:** search "percentage" → Percentage → "X% of Y" is the default, typed 25 and 3640 → "25% of 3640 = 910". Tapped "What %": the two boxes stay at 25 and 3,640 (now Part and Whole), so the screen immediately says "25 as a percent of 3640 = 0.69%". Typed 3640 and 12000 over them. Taps: about 5 for the first, about 4 more for the second. "what percent" in search finds nothing; "percentage" works.
- **App's answer:** "25% of 3640 = 910"; "3640 as a percent of 12000 = 30.33%".
- **Outcome:** solved
- **Gap types:** vocabulary mismatch ("what percent" finds nothing), input friction (the numbers from the first sum carry into the second and give a misleading 0.69% for a moment)
- **Evidence:** `J71a.png`, `J71b.png`. No ₹ or units on the answer (fine).
- **The next question:** "what is it with GST added?" Not linked.
- **Fix idea:** When the mode changes, clear the boxes or show a hint "now enter the part and the whole". Serves J72 and J61.
- **Confidence:** observed

### J72 (persona K): "marks 78, 85, 91, 66, 72 out of 100 each, percentage and GPA"
- **Expected answer:** Percentage 78.40% (392 / 500). GPA 7.84 if GPA is percentage / 10 (the app's rule); universities using percentage / 9.5 would give 8.25. Method: python.
- **Path:** search "marks" → Marks and GPA. It opens with three sample subjects: Maths 78 (out of 100, 4 credits), Physics 65 (3 credits), English 82 (2 credits). Tapped "Add row" twice, overwrote the five Marks boxes with 78, 85, 91, 66, 72. "Out of" was already 100 in rows 1-3 and blank in the new rows (blank counts as 100). Credits were left at 4, 3, 2, blank, blank.
- **App's answer, before clearing the sample credits:** "Overall percentage **80.64%**, GPA (out of 10) 8.06, Total credits 11". The correct answer from the marks alone is 78.40%. After clearing the three credit boxes: "78.40%, GPA 7.84, Total credits 5".
- **Outcome:** wrong or misleading. The answer is wrong by 2.24 points and nothing says so on screen except "Total credits 11", which the student never typed.
- **Gap types:** hidden assumption (sample credits stay and weight the percentage), trust (a plausible number with no sign that sample data has been used), vocabulary mismatch (the footnote says the GPA is percentage / 10 and "your university may use its own table", which is honest but unhelpful for CBSE/VTU style rules)
- **Evidence:** `J72-open.png`, `J72-marks-only.png`, `J72-final.png`. No console errors.
- **The next question:** "what do I need in the last subject to get 80%?" Not answered.
- **Fix idea:** Open the tool with blank rows (or sample values greyed as placeholders) and compute the percentage as a plain average when no credits are typed by the user. Serves the same pre-filled-sample problem in J65 and J96.
- **Confidence:** observed

### J73 (persona V): "what time is 4 pm IST in San Francisco"
- **Expected answer:** 2:30 am on the same day, Tue 24 Nov 2026 (US Pacific time is UTC-8 in November; in summer 3:30 am). Method: python zoneinfo logic by hand, UTC 10:30.
- **Path:** search "san francisco" → no match. Tried "time zone" → World time. The home city is already Mumbai / Kolkata. The list of cities has no San Francisco, but "Los Angeles" is at the bottom of 24 cities (same time zone). Tapped "A time I choose" → typed 16:00 → scrolled to Los Angeles. Taps: about 5 plus a long scroll.
- **App's answer:** "Los Angeles: Time 02:30, Day Tue 24 Nov, Offset UTC-08:00, From home -13h 30m". Note under the result: "Daylight saving is applied for the day you chose."
- **Outcome:** solved with a workaround (the person must know that San Francisco = Los Angeles)
- **Gap types:** vocabulary mismatch (no "San Francisco", "Pacific", "PST", "US"), hard to find (24 cities in a plain list, no search box inside the tool)
- **Evidence:** `J73-open.png`, `J73-choose.png`, `J73-result.png`.
- **The next question:** "when is a good call time for both?" Not answered.
- **Fix idea:** Show the city's region next to it ("Los Angeles / San Francisco, Pacific time"), add a city search, and let the person pin the two or three cities they use. Serves any call-scheduling job.
- **Confidence:** observed

### J95 (persona P): "CAC 4,000, ARPU 600 a month, 70% margin, how many months to pay back"
- **Expected answer:** 4,000 / (600 x 0.70) = 9.52 months. Method: python.
- **Path:** search "cac" → two results (Customer cost and value; Customer payback time) → "payback" is the one. Sample values were pre-filled (2,000 / 500 / 70). Typed 4000, 600, 70. Taps: about 6 plus digits.
- **App's answer:** "Payback period (months) 9.5238095238; Profit per customer a month ₹420; Under 12 months is commonly seen as healthy (a rule of thumb...)".
- **Outcome:** solved
- **Gap types:** none (the headline shows 10 decimals for months; "9.5" would read better)
- **Evidence:** `J95.png`
- **The next question:** "what is the LTV and LTV to CAC?" Answered in the sibling tool (Customer cost and value), but the numbers have to be retyped (cross-feature break).
- **Fix idea:** Round months to one decimal; a "go to LTV with these numbers" link. Serves J96 and other business metrics.
- **Confidence:** observed

### J96 (persona P): "A/B test, 3% conversion, want to detect 10% lift, 5,000 visitors a day, how many days"
- **Expected answer:** Relative 10% lift means 3.0% to 3.3%. At 5% significance (two-sided) and 80% power: about 53,210 visitors per variant, 1,06,420 in total, **22 days** at 5,000 a day (21.3 rounded up). Method: python NormalDist, the standard two-proportion formula. The app agreed within one visitor when set to Relative (53,211).
- **Path:** search "a/b" → A/B test sample size. Fields: Current conversion rate, Lift is measured as (Absolute / **Relative**), Smallest lift to detect, Daily visitors. Typed 3, 10, 5000 and left the toggle where it opened ("Absolute").
- **App's answer, default Absolute:** "Visitors needed per variant 115; total 230; Test duration 1 day; New rate you need to see 13.00%". Wrong for his question by a factor of 460. With "Relative" tapped: "53,211 per variant; 1,06,422 in total; 22 days; New rate you need to see 3.30%".
- **Outcome:** wrong or misleading by default; right after one tap he has to know to make. The line "New rate you need to see 13.00%" is the only sign.
- **Gap types:** hidden assumption (Absolute is the default and "10" means ten percentage points), vocabulary mismatch ("10% lift" means relative to nearly every product person), trust ("1 day" would let a team stop a test far too early)
- **Evidence:** `J96-open.png`, `J96-absolute.png`, `J96-relative.png`. The tool does warn "Run it for at least a full week" and "Do not stop early".
- **The next question:** "what if I only get 2,000 visitors a day?" Change one box; works.
- **Fix idea:** Default to Relative; echo the plain sentence "Detects 3.00% to 3.30%". Serves any rate-lift job (J97 shares the "which basis" problem).
- **Confidence:** observed

### J97 (persona S): "cost 400, I want 25% margin, what price" (margin vs markup)
- **Expected answer:** Price Rs 533.33 (margin 25% of price). A 25% markup would give Rs 500, so the two are Rs 33 apart. Method: 400 / 0.75.
- **Path:** search "selling price" (also "margin", "markup") → Markup and margin. It opens on "I know the: Selling price" with the Cost price box and a Selling price box. Typing 25 in the second box as the shopkeeper would gives "Loss per unit ₹375, Markup −93.75%, Margin −1,500.00%": a confusing answer, and it is the screen's own fault (25 was read as a price). Tapped "Margin %": the second box becomes "Margin %", pre-set to 20; typed 25 → "Selling price ₹533.33; Markup 33.33%; Margin 25.00%; Profit per unit ₹133.33". Tapped "Markup %" (the value stays at 25) → ₹500 / margin 20%. Taps: about 6.
- **App's answer:** ₹533.33 in margin mode, matching the expected. The footnote "Markup and margin are not the same ... A 50% markup is only a 33.33% margin" explains the confusion well.
- **Outcome:** solved with a workaround (one tap on the right "I know the" choice, but the opening mode is "Selling price")
- **Gap types:** hidden assumption (the default mode treats the second number as a selling price), vocabulary mismatch ("I want 25% margin, what price" is Margin % mode)
- **Evidence:** `J97-open.png`, `J97-a.png`, `J97-margin.png`
- **The next question:** "add 18% GST on top" — not linked to GST (retype 533.33 there). "What if the customer asks for 10% off?" — not linked to Discount.
- **Fix idea:** Open on "Margin %" with a sentence like "I want a margin of ___ on cost ___"; link result to GST and Discount. Serves J60, J61.
- **Confidence:** observed

### J98 (persona S): "rent 60k, each item sells 500 costs 320, how many to break even"
- **Expected answer:** 60,000 / (500 − 320) = 333.33, so **334 items**; break-even sales Rs 1,67,000. Method: python.
- **Path:** search "break even" → Break-even → typed 60000, 500, 320; left "Units you plan to sell" empty (the sample had 2,000). Taps: about 6 plus digits.
- **App's answer:** "Break-even units 334; Break-even sales ₹1,67,000; Profit on each unit ₹180; Profit as a share of the price 36.00%", then a profit-or-loss table at different volumes, then assumptions (same period for rent and units; GST left out).
- **Outcome:** solved
- **Gap types:** none (a hardware-shop owner would say "rent" not "fixed costs"; the search "rent" was not tried; "break even" found it; the assumptions say to enter prices without GST, which is something a shopkeeper would not know he must do)
- **Evidence:** `J98-open.png`, `J98.png`
- **The next question:** "how many do I need to sell to earn 40,000 a month for myself?" Not asked in the tool (there is a "Units you plan to sell" box and a profit result, but no "target profit" box).
- **Fix idea:** Add "Profit I want" as an optional box. Serves J97.
- **Confidence:** observed

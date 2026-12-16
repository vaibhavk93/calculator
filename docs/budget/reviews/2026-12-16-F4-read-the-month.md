# Review: Flow 4, Read the month (Design R1 canvas, live)

Run id: **A-2026-12-16-F4** · Prompt A (read-only) · live canvas boards `F4-0` to `F4-10` (dark and light), flow map `W20-Map-Flow4`. No board, comment or app code was touched.

Research: shared brief `docs/budget/reviews/2026-12-16-research.md` (not redone). It has no Search, filter or Summary-layout evidence, so no app comparison is made for this flow. Cited from it: section 3 Charts (Apple HIG), section 2 Home pains (Copilot "Other" bucket), section 4 dark-pattern checklist. Box sizes marked "est." come from the board CSS, not a browser measurement.

## Since last review

First review of Flow 4. `2026-12-14-F11-net-worth.md` and `2026-12-15-spec-gap-defaults.md` hold no Flow 4 finding. Every F4 board is `v1` (no snapshot exists; the first Prompt B run records v1).

**Section names.** None of the 24 F4 boards has `data-sec`. Prompt B adds them first:
- F4-0: `header`, `annotation`, `entry-list`, `footer`
- F4-1: `header`, `hero`, `jump-tabs`, `category`, `day`, `paid-with`, `biggest`, `footer`
- F4-2: `header`, `total`, `entry-list`, `actions`
- F4-3: `header`, `hero`, `limit-track`, `tiles`, `sub-list`
- F4-4: `header`, `amount`, `details`, `actions`
- F4-5: `header`, `search-field`, `chips`, `summary`, `list`
- F4-7, 7b, 7c: `header`, `search-field`, `filter-chips`, `breakdown` (7b, 7c), `result-bar`, `results`
- F4-8: `header`, `form-category`, `form-paid-with`, `form-type`, `form-day`, `form-sort`, `footer`
- F4-9, F4-10: `header`, `search-field` (F4-10), `chips` (F4-10), `empty-state`, `actions`, `quick-fill` (F4-9)

Cost is shown as words, lines and taps (+ added, − removed). Sample data is wrong in many places; the proof is under F4#X1, so board lines say "see X1" instead of repeating it.

## Screens

**F4-0 v1 · Fix** (Home, the way in)
- F4-0#1 [header] Issue: "5 of 31" reads as a count; it is the day of the month.
  Do: "Day 18 of 31", and "Spent of limit" becomes "Spent". Same on F3-1. (−1 word)
- F4-0#2 [annotation] Issue: dark board has a yellow Summary callout; the light twin has none.
  Do: show it on both themes or neither. (0)

**F4-1 v1 · Fix** (Summary)
- F4-1#1 [hero] Issue: no rule for no limit set, or spend over the total limit.
  Do: spec: no limit hides limit, bar, left, fair share; over shows "₹X over". (+1 doc line)
- F4-1#2 [category] Issue: Food shows 101% of limit among share percents; bar 100% against 81% on F4-3.
  Do: show the 40% share like the rest, bar 81% with the limit tick; keep the over-limit line. (0)
- F4-1#3 [category] Issue: "Transport and 2 more" has no destination, and the group grows with categories.
  Do: tap expands the three inline, no new screen. (0) Decide.
- F4-1#4 [category, paid-with] Issue: Shopping and Groceries rows open Food; the Cash row opens a "swiggy" search.
  Do: draw the targets, or mark them as shared samples. (Decide, see D8)
- F4-1#5 [day] Issue: heatmap draws 32 day cells for 31 days; the darkest cell is the 19th.
  Do: remove one cell, darkest on the 18th, recount "days with no entry". (0)
- F4-1#6 [day] Issue: days with small spend are not tappable, though the hint says tap a day.
  Do: link every day that has entries. (0)
- F4-1#7 [day] Issue: day rows sort by amount under "Day", so 18, 12, 16 looks misordered.
  Do: hint "Heaviest three; tap a day". (−1 word)

**F4-2 v1 · Fix** (One day, bottom sheet)
- F4-2#1 [header] Issue: "Thursday 18 December" is wrong; 18 Dec 2026 is a Friday, as F4-1 says.
  Do: "Friday 18 December". (0)
- F4-2#2 [actions] Issue: "See the week" opens Every entry for "nykaa", not a week.
  Do: remove the button; Add to this day stays. (−3 words, −1 path) Decide.

**F4-3 v1 · Fix** (One category)
- F4-3#1 [header, sub-list] Issue: "Edit limit" and the four sub-category rows go nowhere.
  Do: Edit limit to F1-2b; each row to Every entry for that sub-category. (0)
- F4-3#2 [tiles] Issue: "Last month, 18 days" does not say which days are compared.
  Do: "Nov 1 to 18". (0)
- F4-3#3 [tiles] Issue: no way to the 18 entries behind ₹8,100.
  Do: make the Entries tile a link to Every entry for Food, with a chevron. (0)
- F4-3#4 [sub-list] Issue: donut centre repeats ₹8,100; "4 sub-categories" repeats the four rows.
  Do: remove both. (−2 words, −1 repeat)
- F4-3#5 [page] Issue: Shopping, the biggest category, has no limit and no sub-category; undrawn.
  Do: draw F4-3b for Shopping, both themes. (+1 board) Decide.

**F4-4 v1 · Fix** (One entry, bottom sheet)
- F4-4#1 [details] Issue: "Paid how: Card · Credit" is a third name for Paid with.
  Do: "Paid with: Credit card". (−1 word)
- F4-4#2 [details] Issue: "Thursday 18 December" should be Friday.
  Do: "Friday 18 December". (0)
- F4-4#3 [page] Issue: Refund, Money in, Card bill and Transfer entries are reachable by filter but undrawn.
  Do: draw one money-in view with its own rows. (+1 board) Decide.

**F4-5 v1 · Fix** (Every entry)
- F4-5#1 [header] Issue: "Filter" button is about 40 by 40 px (est.), under 44 in both directions.
  Do: min height 44 and 10px side padding. (0)
- F4-5#2 [chips] Issue: chip "nykaa" repeats the text in the search field above it.
  Do: drop the chip; the field is the filter. (−1 chip)
- F4-5#3 [chips] Issue: "Narrowed by" also holds unapplied chips: Any category, Any card, Over ₹5,000.
  Do: list applied filters only. (−3 chips)
- F4-5#4 [summary] Issue: "an order" fits shops only; a rhythm from two entries means little.
  Do: "an entry"; show "one every N weeks" from 3 entries. (0)
- F4-5#5 [page] Issue: Every entry and Search are two layouts for one job.
  Do: fold F4-5 into F4-7; Summary and Day link to Search. (−1 screen) Decide.

**F4-7 v1 · Fix** (Search)
- F4-7#1 [search-field] Issue: clear ✕ is a 16px glyph in a span, not a 44px button.
  Do: wrap it in a 44px button with a label. (0)
- F4-7#2 [filter-chips] Issue: applied chip "Food" has no ✕; F4-5 and F4-10 chips do.
  Do: add ✕ to applied chips; one tap clears. (+1 glyph, −2 taps)
- F4-7#3 [search-field] Issue: default scope differs: F4-7 all months, F4-10 "Dec 2026", F4-5 "Last 6 months".
  Do: all time by default; chips only for filters the user set. (0) Decide.
- F4-7#4 [results] Issue: result rows are not tappable; no way to the entry.
  Do: link rows to F4-4, with a chevron as on F4-5. (0)
- F4-7#5 [results] Issue: day headings omit the year; "2 Dec" is ambiguous across 2 years.
  Do: add the year when it is not this year. (0)

**F4-7b v1 · Decide** (Search, paid with UPI)
- F4-7b#1 [breakdown] Issue: UPI splits by category, credit card by card (F4-7c); the rule is not stated.
  Do: split both by account or card; category stays on Summary. (0) Decide.

**F4-7c v1 · OK** (Search, credit card). Data: see X1. Grouping: see F4-7b#1.

**F4-8 v1 · Decide** (Filter and sort)
- F4-8#1 [page] Issue: Filter and sort is a bottom sheet; forms are full pages.
  Do: full page: Back top-left, Clear and Apply in the footer, no ✕. (0) Decide, see D1.
- F4-8#2 [form-category, form-paid-with, form-day] Issue: no Card or account, Amount or date range; F4-5 and F4-7c imply them.
  Do: add Card or account and a date range; drop "Over ₹5,000". (+2 groups) Decide.
- F4-8#3 [form-category] Issue: chips do not say if several can be picked, or how groups combine.
  Do: spec: inside a group OR, between groups AND; Day and Sort pick one. (+1 doc line)

**F4-9 v1 · Fix** (Nothing in the month)
- F4-9#1 [empty-state] Issue: the paragraph repeats the heading and the button.
  Do: delete it. (−19 words)
- F4-9#2 [quick-fill] Issue: "Read bank messages" opens Summary, not Add from messages.
  Do: link to F7-5. (0)

**F4-10 v1 · Fix** (Search, nothing found)
- F4-10#1 [empty-state] Issue: second sentence repeats the "Narrowed by" chips and the first button.
  Do: keep "Try a shorter word"; delete the second sentence. (−12 words)

## Dark-pattern and trust check

No pre-ticked choice, false urgency, shaming or hidden cost on any F4 board. Over-limit wording is plain ("Over its ₹8,000 limit by ₹100", words plus colour). Delete on F4-4 is as easy as Edit. The only nudge is the dashed "Read bank messages" chip on F4-9: optional, secondary, "Back to December" is as visible; once linked to F7-5 (F4-9#2) it carries that screen's privacy line. No F4 screen shows a card as owed or paid, so the CRED "credited" trap (brief section 1) does not arise here. No "Other" bucket: "Uncategorised" is named (brief section 2, Copilot).

## Keep (strengths)

Fair-share mark on the spend bar; heatmap with a full spoken summary; sticky jump tabs; "Narrowed by" chips and the two ways out on F4-10 (widen, or add the word as an expense); card bill cycle line on F4-4; plain over-limit wording; Back on every page; light and dark text identical on 11 of 12 pairs (only F4-0 differs).

## Merge or shorten

- F4-5 into F4-7: −1 screen, one chip and field vocabulary (F4-5#5).
- Delete the F4-9 paragraph and half of the F4-10 paragraph: −31 words (F4-9#1, F4-10#1).
- Drop "See the week" (F4-2#2): −1 tap path.
- Drop four donuts (X5): −4 charts, about 110 px of height each on F4-1, F4-3, F4-7b, F4-7c.

## Gaps across the flow

- **F4#X1 (fix) One sample data set.** Boards disagree. Source of truth: F3-1 (Home, day 18) and F6-1 (Paid with).
  - F4-0 shows day 5, ₹7,900; F3-1, F4-1, F2-2 show day 18, ₹20,100.
  - Paid with: F4-1 UPI ₹11,300, credit card ₹6,800, cash ₹2,000 (1 entry). F6-1: credit cards ₹11,800 (Tata Neo ₹9,000, Amazon Pay ₹2,800), bank and UPI ₹6,300, cash ₹2,000 (6 entries). F4-7c uses Tata Neo ₹4,800 and Axis; F4-4 puts Nykaa ₹9,000 on Tata Neo.
  - Entries: F4-1 "6 entries"; its Paid with rows add to 12; Food alone is 18 on F4-3, and its sub-rows imply 28.
  - F4-1 Biggest and Day omit F3-1's Zomato ₹3,000 (15 Dec) and Swiggy ₹2,600 (17 Dec), and list Swiggy ₹1,540 (16 Dec), which F3-1 lacks.
  - F4-2 rows add to ₹10,260 (Chai ₹60) against a ₹10,200 total and F4-1's "Nykaa, Blinkit". F4-7c shows Croma ₹4,800 on 18 Dec, missing from F4-2.
  - F4-7b: UPI Shopping ₹4,200 cannot fit inside a Summary Shopping total of ₹9,000 that is Nykaa alone.
  - F4-9 says November is empty; F4-3 gives November Food ₹12,000, F4-5 has 2 Nov, F4-7 has 28 Nov.
  - Do: rebuild F4 data from F3-1 and F6-1; pick an empty month for F4-9 (for example Jul 2026). Boards: F4-0, 1, 2, 3, 4, 5, 7, 7b, 7c, 9 (+ light twins). (0 words)
- **F4#X2 (fix) Back goes to the wrong place.** F4-2, 4, 5, 9, 10 go to Home (F3-1) though labelled "Summary" or reached from Summary or Search; F4-7, 7b, 7c go to the First-week Home (F3-4). Do: Back returns to the opener: F4-1 for F4-2/4/5/7b/7c/9, Home F3-1 for F4-7, F4-7 for F4-10. (0)
- **F4#X3 (fix) Three names for one field:** "Paid with" (F4-1, F4-8, F6-1), "Paid how" (F4-4), "How was it paid" (F2-2, Flow 2). Do: "Paid with" everywhere. (−2 words on F2-2, which is Flow 2: ask before touching.)
- **F4#X4 (decide) "a day" means two things:** allowance left on Home (₹3,069 a day for 13 days left), average spent on Summary and F4-3 (₹1,117, ₹450). Do: "₹1,117 a day so far". (+2 words)
- **F4#X5 (decide) Donuts repeat the rows beside them** on F4-1 (Paid with), F4-3, F4-7b, F4-7c. Light slice colours measure 2.0:1 and 2.9:1 on the page (below 3:1); donut labels give no values (Apple HIG charting data, brief section 3); the 3% sliver is unreadable. Do: drop all four; bars and rows stay. (−4 charts)
- **F4#X6 (decide) Hero block:** Home has the coloured block; Summary hero is plain, though `25-design-vs-app.md` (Flow 3 table) lists F4-1 for the coloured block. Do: give F4-1 the F3-1 block. (0 words)
- **F4#X7 (fix) Flow map:** `W20-Map-Flow4` has no F4-9 or F4-10. Do: add two nodes, both themes. (+2 rows)
- **F4#X8 (fix) Search field drawn three ways:** plain input (F4-5), icon with accent border and a span ✕ (F4-7), plain text input (F4-10). Do: the F4-7 field with a 44px clear button on all three. (0)

## Decisions for me

1. **D1 Sheets or pages?** F4-2, F4-4, F4-8 are bottom sheets; your rule is full pages for tasks and forms. F4-2 and F4-4 are read views with actions, F4-8 is a picker with Apply. All three clip at 200% font (overflow hidden, no scroll). Rec: full pages for all three. Cost: redraw 3 boards, both themes; 0 taps. If sheets stay: body scrolls, actions pinned in a footer.
2. **D2 Merge Every entry into Search?** Rec: yes. Cost: redraw F4-7 to hold chips, count and the average line; −1 screen; re-link Summary "All entries" and the Day sheet.
3. **D3 Default search scope.** Rec: all time; chips only for filters the user set. Cost: F4-10 loses its "Dec 2026" chip.
4. **D4 Filter groups.** Rec: add Card or account and a date range; drop "Over ₹5,000" and "Last 6 months" suggestion chips. Cost: +2 groups on F4-8.
5. **D5 Breakdown on UPI and card searches.** Rec: by account or card for both. Cost: redraw F4-7b donut and rows.
6. **D6 "See the week".** Rec: remove. Cost: −1 button. The design has no week screen; the app has none either (`25-design-vs-app.md`).
7. **D7 Donuts (X5).** Rec: drop. Cost: −4 charts, no new words.
8. **D8 Undrawn states and link targets.** Rec: draw F4-3b (Shopping, no limit, no sub-category) and one money-in entry view; mark the Cash and Groceries links as shared samples; "and 2 more" expands inline. Cost: +2 boards, both themes.
9. **D9 "a day" wording (X4).** Rec: "a day so far" on Summary and F4-3. Cost: +2 words.
10. **D10 Summary header block (X6).** Rec: same block as Home. Cost: 0 words.
11. **D11 App-only Summary features** (statement cycle view, last 6 months, compare with last month) are not drawn. Rec: keep in the app, add one line to `25-design-vs-app.md`, draw nothing now. Cost: 0.

Research against a locked decision: none found.

## Top 5 by impact

1. F4#X1 one data set (medium: ten boards, twenty files).
2. D2 merge Every entry into Search, with F4-7#3 and F4-8#2 (medium).
3. D1 sheets to pages (medium).
4. F4#X2 Back links and F4-7#4 tappable result rows (small).
5. Summary fixes F4-1#2, #5, #6 and the Friday fixes F4-2#1, F4-4#2 (small).

## Comments

None posted.

Which finding ids do you want done?

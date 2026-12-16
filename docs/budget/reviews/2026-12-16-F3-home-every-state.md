Run id: **A-2026-12-16-F3** · Prompt A (read-only) · Flow 3, Home, every state · live canvas `GWvWg6RgAd6h8wxdhCWvUd` (version 1797436642-8ad1) · research: `2026-12-16-research.md` (not redone)

Boards read (dark, light twin diffed): F3-0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 15, 16. F3-14 does not exist (id never used). All boards are v1. No board has `data-sec` yet; names needed are given per finding. Light twins match dark in structure and words; only link targets differ (`F2-2L`), so no parity finding. Checked: day numbers, totals and per-day figures on F3-1, 3, 4, 5, 6, 10 add up.

## Since last review
No earlier review of Flow 3. Nothing to list.

## Sections to name (before Prompt B)
`header`, `summary`, `nudge`, `day-list`, `empty-state`, `chart`, `alert`, `toast`, `fab`, `month`, `also-in`, `bills`, `needs-look`, `messages`, `teaser`.

## Per screen

F3-0 Home first run v1 · Decide
- F3-0#1 [teaser] Issue: four boxed tiles repeat the two buttons; two are greyed chips that do nothing.
  Do: drop the tile grid, keep both buttons. (−about 45 words, 0 taps)

F3-1 Home settled v1 · Fix, Decide
- F3-1#1 [summary] Issue: "left" appears twice in "₹39,900 left, ₹3,069 a day for the 13 days left".
  Do: "₹39,900 left · ₹3,069 a day for 13 days". (−2 words)
- F3-1#2 [needs-look] Issue: D7 keeps a Home panel for limits that need a look; no Home state draws it.
  Do: owner confirms bell only (amend D7), or draw one slim row. (see Decisions)

F3-2 Home loading v1 · Fix (header, see F3#X1)

F3-3 Home nothing logged v1 · Fix
- F3-3#1 [empty-state] Issue: "Add an expense" button and its sentence repeat the heading and the floating button.
  Do: delete button and sentence; keep heading, floating buttons, two chips. (−13 words, −1 control)
- F3-3#2 [empty-state] Issue: "Read bank messages" opens Summary, not the opt-in explainer. Seen in Needle, Exp Tracker (optional SMS).
  Do: link to F7-6, where on-phone handling is stated. (0 words, 0 taps)

F3-4 Home first week v1 · OK
Figures add up (₹7,900; ₹52,100 / 26 = ₹2,004).

F3-5 Home after a gap v1 · Fix, Decide
- F3-5#1 [day-list] Issue: three empty days each repeat "Add manually | Find from messages" (six links).
  Do: one row once: "Nothing added since 5 Dec" plus the two links. (−4 links)
- F3-5#2 [day-list] Issue: "10 more days from 6 Dec" links to Add expense instead of opening the days.
  Do: make it expand the empty days. (0 words)
- F3-5#3 [summary] Issue: no "left" figure; "Across 3 days of the 18 gone by" reads as a scold.
  Do: "₹53,600 left · logged on 3 of 18 days". (+0 words)

F3-6 Home over the limit v1 · OK
Icon + words + red band follows DESIGN-SYSTEM line 115. No shaming copy.

F3-7 Notifications v1 · Fix, Decide
- F3-7#1 [bills] Issue: "Bill due in 3 days · 5 Jan" cannot be true on 18 Dec; list is not in due order. CRED users complain of moving dates.
  Do: due 21 Dec; sort bills by due date. (0 words)
- F3-7#2 [header] Issue: bell says "2 need a look", page lists 6 rows, F3-16 shows a "3" badge; dot elsewhere.
  Do: pick one count rule and one style, dot or number. (see Decisions)
- F3-7#3 [needs-look] Issue: no state for nothing to review.
  Do: add one board: page with one line, bell without dot. (+1 board)

F3-8 Home no limit v1 · Fix
- F3-8#1 [chart] Issue: brightest bar is day 16; list shows today (18) biggest, day 15 and 17 smaller, 16 empty.
  Do: redraw bars from the list; "Today" under day 18. (0 words)
- F3-8#2 [chart] Issue: screen-reader label gives no values; intensity alone carries meaning. Apple HIG charting data.
  Do: label "Biggest day 18 Dec, ₹10,200; 8 days with spend". (+0 visible words)

F3-9 Home could not be read v1 · Decide
- F3-9#1 [fab] Issue: Add expense stays while the alert says new entries "would not be kept".
  Do: disable it until Try again succeeds. (0 words)
- F3-9#2 [alert] Issue: dead end; only Try again, though Backup and restore exists (F10-10).
  Do: add a "Restore from backup" text link. (+3 words, +1 link)

F3-10 Home last day v1 · Fix
- F3-10#1 [summary] Issue: "₹4,200 left, Last day of the month" has a comma splice and stray capital.
  Do: "₹4,200 left · last day of the month". (0 words)

F3-11 Home refund and money in v1 · Fix, Decide
- F3-11#1 [day-list] Issue: green on "+₹" amounts and "Refund"; money in is a plain fact, not good or bad.
  Do: keep "+" and the word, drop the green. (0 words)
- F3-11#2 [summary] Issue: top ₹20,100 matches F3-1 though today's entries differ; refund netting unstated.
  Do: recompute top figure net of the ₹1,200 refund on this board. (0 words)

F3-12 Home long names v1 · Fix, Decide
- F3-12#1 [summary] Issue: ₹4,75,500 / ₹6,00,000 nearly fills 354 px; a crore-sized figure is not drawn.
  Do: draw ₹1,25,00,000 case; let "/ limit" wrap below the figure. (0 words)
- F3-12#2 [header] Issue: at 200% font, title, four 44 px icons and the month chip do not fit 390 px (D9 says check).
  Do: draw one 200% Home header; let month chip take its own row. (+1 board)

F3-13 Month menu v1 · Fix
- F3-13#1 [also-in] Issue: two boxed 112 px tiles for two links; owner rule is hairlines, not boxes.
  Do: two hairline rows, icon left, count right. (0 words, −60 px)
- F3-13#2 [month] Issue: Next year arrow is live and Jan to Nov chips are all pressable; nothing exists after Dec 2026.
  Do: disable Next year and months after this one. (0 words)

F3-15 Home bill nudge v1 · Fix
- F3-15#1 [nudge] Issue: "due in 3 days" with "due 5 Jan" on 18 Dec; breaks D6 timing.
  Do: show "due 21 Dec". (0 words)

F3-16 Home nudge moved v1 · Fix
- F3-16#1 [toast] Issue: Undo toast sits inside the screen for 6 s; owner rule puts Undo in the bottom bar with the floating buttons rising.
  Do: bottom Undo bar, 6 s bar, both buttons lift with it. NN/g: always offer undo. (0 words)

## Lenses with no finding
UI tokens, 44 px targets, 12 px around the nudge and toast (margin 12/12), hairlines in the day list: pass. Development: Home reads one figure set; nothing stored that is not already planned. Future: 2 years of data is reached through the month menu; month list is the only scroll.

## Dark patterns and trust
No pre-ticked choices, no false urgency (the nudge shows once and dismisses to the bell with Undo), no shaming on over-limit, no hidden cost. Nothing found. Trust: Home never says what stays on the phone; the only moment it matters is the bank-message entry (F3-3#2, F3-5), which should land on the explainer. "Seen in" notes above: Needle and Exp Tracker (optional SMS), CRED complaints (moving dates), NN/g (undo), Apple HIG (chart values).

## Keep (strengths)
Four-icon header with month menu; one top figure with a plain sub-line; day-grouped list with daily totals and hairlines; D6 nudge: once, dismissible to the bell with Undo; over-limit band with icon and words, no scolding; honest error text ("Nothing has been changed"); skeleton on load; dark and light twins in step.

## Merge or shorten
- F3-3 and F3-0: drop the repeating button, sentence and tile grid (about −58 words).
- F3-5: six links to one row. F3-1 and all limit states: remove the second "left".

## Gaps across screens
- F3#X1 [header] Issue: Net worth icon missing on F3-0, 2, 8, 9 (D9: every Home state); bell dot lit on F3-0, 2, 3, 9 with nothing known or reviewable.
  Do: one header, four icons always; dot only when data is read and count above zero. (0 words)
- F3#X2 [summary] Issue: "Spent of limit … 18 of 31" has no unit on F3-1, 3, 4, 5, 6, 8, 10, 11, 12, 15, 16.
  Do: label "Spent", right side "Day 18 of 31". (0 net words)
- F3#X3 [messages] Issue: one feature, four names: "Read bank messages", "Find from messages", "Add from messages", "Bank messages".
  Do: one noun, "Bank messages", one verb, "Add from messages". (see Decisions)
- F3#X4 [fab] Issue: floating "Limit" is the monthly total (F1-2); menu "Limits" is per category (F5-1).
  Do: name the second "Category limits". (+1 word, see Decisions)
- F3#X5 [states] Issue: not drawn: close to limit (75%, D1), a past month, 200% font, nothing to review.
  Do: add boards for 75% and past month first. (see Decisions)
- F3#X6 [also-in] Issue: from Home, Recurring and Bank messages have no way in except an empty-state chip or a bell row.
  Do: two more hairline rows in the month menu. (+2 rows, +4 words; see Decisions)

## Decisions for me
1. D7 (Home panel for limits that need a look): not drawn in any state, Food is over its limit on F3-1. Recommend: bell only, amend D7; F3-15 already covers urgent bills. Cost: a missed limit shows only as a dot. Alternative: one slim row, +1 row, repeats the bell.
2. Bell count and style (F3-7#2): recommend a dot only, with the screen-reader text "N need a look" where N = rows on the page. Alternative: a number, which adds a second style.
3. F3-0 tiles (F3-0#1): recommend drop. Alternative: keep one line naming limit and cards.
4. Add expense during a failed read (F3-9#1): recommend disable. Alternative: allow, but hold entries and warn again. Cost: a blocked user cannot log.
5. "Restore from backup" link on F3-9 (+3 words): recommend yes; only exit besides retry.
6. Green on money in and refund (F3-11#1): recommend drop; the "+" and the word carry it. Touches the red and green rule.
7. Names (F3#X3, X4): recommend "Bank messages" and "Category limits". Cost: two words.
8. New boards (F3-7#3, F3-12#2, F3#X5): recommend 75% Home and past-month Home now; the 200% header as a check board. Cost: three to four boards, dark and light.
9. Month menu as the only hub (F3#X6): recommend adding Recurring and Bank messages rows. Alternative: put them in Settings and keep the menu light.

## Top 5 by impact
1. F3#X1 header same on every state (small)
2. F3-7#1 and F3-15#1 bill dates (small)
3. F3-9#1 and F3-9#2 data-loss and dead end (small)
4. F3#X2 and F3-1#1 top-figure wording (small)
5. D7 and F3#X5 missing states (medium)

Which finding ids do you want done?

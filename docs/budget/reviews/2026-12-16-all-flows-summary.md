Run id: A-2026-12-16-all

# All flows: summary of the eleven Prompt A reviews (2026-12-16)

Read-only. Inputs: the eleven files `docs/budget/reviews/2026-12-16-F1…F11-*.md`. Board checks were made against the R1 mirror `docs/budget/canvas/` (read only). The changelog shows nothing published after publish 21 (R1), so the mirror matches the live boards; Prompt B still re-reads each live board first. No board has `data-sec` names yet, so Prompt B adds the section names before it changes a board.

## 1. Per flow

| Flow | Fix | Decide | Total |
|---|---|---|---|
| F1 Start | 11 | 8 | 19 |
| F2 Add an expense | 16 | 9 | 25 |
| F3 Home, every state | 17 | 13 | 30 |
| F4 Read the month | 31 | 13 | 44 |
| F5 Limits | 17 | 11 | 28 |
| F6 Cards and accounts | 16 | 13 | 29 |
| F7 What the app enters for you | 22 | 13 | 35 |
| F8 Repair | 11 | 9 | 20 |
| F9 Themes | 14 | 10 | 24 |
| F10 Settings | 17 | 12 | 29 |
| F11 Net worth | 29 | 13 | 42 |
| **All** | **201** | **124** | **325** |

### Checked and dropped or demoted

| Id | Result | Why |
|---|---|---|
| F2-12#1 | Dropped | The toast and its bar run 6 s (3% to 78% of an 8 s loop). The 8 s is only the demo loop. |
| F2#X3 | Dropped | `#045E8C` and `#056190` are two Aurora light tokens (`accent`, `accentFill` in `theme.ts`), not two primaries. |
| F4-5#2 | Dropped | F4-5 has no search field, so the "nykaa" chip is the only place the filter shows. |
| F5#X8 | Dropped | F3-7 does not show the ₹8,000 limit anywhere else, so "Over its ₹8,000 limit" repeats nothing there. |
| F8-2#2 | Dropped | ₹1,260 matches F4-2's three entries (9,000 + 1,200 + 60). What is wrong is the day-18 total of ₹10,200 (see X18). |
| F7-2#3 | Corrected, not applied | 12 payments from 28 Dec 2026 end in **Nov** 2027, not Dec. Left for the next run. |
| F3-7#1, F3-15#1 | To Decide (D-X4) | The due date depends on which card is which in the sample data (X4). |
| F8-2#1 | To Decide (D8-1, D8-3) | The Trash wording depends on F8#X2. F8-2 may go away (option A). |
| F4-3#1 | To Decide (D5-4) | Where Edit limit goes depends on F5-1#10 (F5-4 or F1-2b). |
| F6-6#1 | Not in the apply list | Its reviewer marked it as touching a locked decision. It is the same fix as AP1, so approve it there if wanted (D-X1). |
| F1-1b#2 | Held | F1-1b may be dropped (F1#X2), and its tiles may go (F3-0#1). |
| F2-3#2 (second half) | Trimmed | "Mark it paid in Due" depends on gap 5 / F7 Decision 1. Apply only "Next: 18 Jan." |
| F3-5#2 | Covered by F3-5#1 | The empty-days row goes away with F3-5#1. |
| F6-4#1 | Held | The true entry count for ₹20,100 is not fixed anywhere in the sample data. |
| Doc-only fixes (F1-1b#3, F4-1#1, F4-8#3, F5-1#5, F5-1#11, F8-4#7, F9#X1, F11-2#2, F11-3d#1, F11-5#3, F11#X4, F11-4#4) | Not for Prompt B | These go into `19-empty-states.md`, `25-design-vs-app.md`, `27-net-worth-flow.md` §8 and `10-handoff-and-plan.md`, not onto the canvas. |
| F11-2#3 | Not for Prompt B | An app code change (`src/lib/portfolio.ts` labels). |
| F4#X7, F5#X7, F5#X5 | Not for Prompt B now | Flow-map rows and `data-sec` names. Prompt B adds the section names anyway. |

Found while checking, not yet in any review: **X18** (day-18 data) and **X19** (F8-4's header reads "Dec 2026" on day 1 of the new month; it should read Jan 2027).

## 2. Gaps across flows (the same thing named or drawn two ways)

| Id | Gap | Smallest fix |
|---|---|---|
| X1 | Task forms are drawn as sheets with ✕ and a scrim: F1-2, F1-2b, F2-2 family (F2-3, F2-9, F2-11, F2-15), F2-13, F2-8, F4-2, F4-4, F4-8, F5-3, F6-6, F8-2. | Full page: Back top left, footer pinned. Only pickers stay as sheets (gap 12). Apply list AP1; the rest go to D-X1. |
| X2 | The overall limit has five names: "Set a monthly limit", "A limit for this month", "Monthly overall", "Edit the monthly limit", "Everything this month", plus "Spent of limit". | One name: "Monthly limit" for the job and "Everything" for the scope chip (D-X2). |
| X3 | Payment fields: "How was it paid", "+ Way", "Paid how", "Paid with", "From which account or card", "Paid from". | "Paid with" for the way, "Paid from" for the account, "+ Method" (D-X3). AP21 fixes F4-4 now. |
| X4 | The instruments clash. ••4412 is the HDFC account, Tata Neo and HDFC Regalia. Tata Neo's bill is ₹9,000 (F6, F8-4), ₹12,400 (F7-3c, F7-5e) and −₹38,000 (F11-3). HDFC Regalia owes ₹9,000 due 5 Jan (F3-7, F3-15). | One fixture: each instrument gets its own last 4, plus one Tata Neo figure (D-X4). |
| X5 | Home header: the Net worth icon is missing on F3-0, 2, 8, 9 and F1-1b. The bell dot is lit when nothing is known. The bell is a dot on Home but a "3" badge on F3-16. | Four icons always (AP4). Dot or number (D3-2). |
| X6 | "a day" means the allowance left on Home but the average spent on Summary and F4-3. | "a day so far" on Summary and F4-3 (D4-9). |
| X7 | Bank messages has four names, and "Read bank messages" on F3-3 and F4-9 opens Summary. | Call it "Bank messages" and "Add from messages" (D3-7). Link the chips to F7-6 (AP8). |
| X8 | Recurring is called "Every month", "Recurring" and "recurring bills". | "Recurring" (D7-9). |
| X9 | Undo: F8-2 and F1-4 say "ten seconds, then thirty days". F7-3e and F7-5f have no countdown bar. F3-16's Undo sits inside the screen. | 6 s bottom Undo with a bar (AP12). Trash wording is D8-3. |
| X10 | Repeat end: F2-3 offers "No end / 6 / 12 months / A date"; F7-2 offers "Never / After N payments" (D3, gap 8). | Use F7-2's choices on F2-3 (AP20). |
| X11 | Reminder chips: four on Add card (locked), five (with 7 days) on F6-5, F6-6, F6-7. | Four on the bill page too (D6-11). |
| X12 | "18 of 31" with no unit, on about 20 Home-header boards. | "Day 18 of 31", and the label "Spent" (AP3). |
| X13 | Gap 16 figures: Transport shows "usually ₹1,900 · Set ₹2,000" (F1-2b, F5-1, F5-2), but the rule gives ₹1,700. F5-2 suggests ₹55,000 from last month, but the rule gives ₹53,000. | Transport at ₹1,700 (AP5). F5-2's overall figure and copy are D5-3. |
| X14 | Category counts: F1-2b says "6 have none", F5-1 says "No limit 4" and draws 2 rows, and F2-2 lists 9 categories. | One category fixture for F1-2b and F5-1 (D-X4). |
| X15 | The search field is drawn three ways (F4-5, F4-7, F4-10), and the default scope three ways (all months, Dec 2026, last 6 months). | F4-7's field on all three; all time by default (D4-3). |
| X16 | Ways in: Budget never links to Settings, Bank messages or Export. Backup's Export row is dead. | Export row to F8-5 (AP8). A Settings row in the month menu is D10-10. |
| X17 | Errors: a clock icon (F11-4b), a 1 px border (F11-2b), a border only (F9-6) and the right pattern (F2-9). | The warning icon and words under the field everywhere (AP23 fixes F11-4b; F9-6 is D9-6). |
| X18 | Day 18: F3-1 shows ₹10,200 (two entries), F4-2 shows three entries that add to ₹10,260 under a ₹10,200 header, and F8-2 follows F4-2. | Drop Chai from F4-2, or make the day ₹10,260 everywhere (part of D-X4). |
| X19 | F8-4 (new month, day 1) has a header that reads Dec 2026. | Jan 2027 (next review). |
| X20 | Deleting one thing is drawn three ways: a sheet (F8-2), a page (F10-8f), and a delete at once with Undo (rule). | D8-1. |

## 3. Decisions for the owner

Each line gives the question, my recommendation, the cost of yes and the cost of no. Ids follow the flow (D<flow>-<n>); the D-X ids cover several flows.

**Across flows**
- **D-X1. Turn every remaining sheet into a page (F4-2, F4-4, F4-8, F6-6, F8-2, F2-8 retired)?** Yes. Yes: 5 boards redrawn, 0 taps. No: they clip at 200% font and break gap 12.
- **D-X2. One name for the overall limit?** Yes: "Monthly limit" for the job, "Everything" for the chip. Yes: 0 words on 6 boards. No: four names stay.
- **D-X3. Payment rows: "Paid with" (way), "Paid from" (account), "+ Method"?** Yes. Yes: 0 words on 3 boards. No: users see five labels.
- **D-X4. One sample dataset (each instrument its own last 4, one Tata Neo figure, the day-18 total, category counts, today's date)?** Yes, ₹9,000 for Tata Neo unless gap 1's opening owed explains ₹38,000. Yes: about 30 boards relabelled, 0 words. No: QA keeps finding false contradictions.

**F1 Start**
- **D1-1. Edit state of the limit page?** Save, plus Remove limit with Undo. Yes: +1 board. No: "Skip" stays ambiguous for anyone who already has a limit.
- **D1-2. Where do Set and Skip return?** To where you came from; only first run goes on to Add expense. Yes: +1 doc line. No: Set always lands in Add expense.
- **D1-3. First-run category limit with no history?** A variant with no chart and fixed round chips. Yes: +1 board. No: a chart is drawn from data that does not exist.
- **D1-4. Keep F3-0 and drop F1-1b?** Yes, and drop F3-0's tile grid (F3-0#1). Yes: −1 board, −45 words. No: two identical boards.
- **D1-5. A limit for this month only?** Leave it to Limits and the month menu. Yes: 0. No: +3 words and +1 control on F1-2.

**F2 Add an expense**
- **D2-1. Drop the Tomorrow chip?** Yes. Yes: −1 chip. No: needs a rule for whether it counts in today.
- **D2-2. Hide the account row for Cash, and have a credit card set the way to Card?** Yes. Yes: +1 drawn state. No: rows that contradict each other.
- **D2-3. Draw Refund in F2-15?** Yes. Yes: +1 state, 0 screens. No: developers guess the fields.
- **D2-4. Repeat on Add expense: rhythm and end only; autopay and due date on F7-2?** Yes. Yes: 0. No: two forms ask different things.
- **D2-5. Keep the save-failed message until the next tap?** Yes. Yes: 0. No: it is easy to miss after 6 s.
- **D2-6. Error for an unfinished sum?** Yes. Yes: +1 state, +6 words. No: "1,250 +" is silently ambiguous.
- **D2-7. Quick category form: drop "Where it sits" and the limit?** Yes. Yes: −2 rows. No: a slower create.
- **D2-8. Card from Add expense: (A) open F6-3, or (B) a small form?** A. A: −1 screen, but the "Already exists" list is lost. B: +1 form.

**F3 Home**
- **D3-1. D7: the Home panel for limits that need a look?** Bell only, and amend D7. This reverses part of D7, so it is your call. Yes: a missed limit shows only as a dot. No: +1 row to draw.
- **D3-2. Bell: a dot or a number?** A dot, with "N need a look" for screen readers. Yes: 0. No: a second style.
- **D3-3. Add expense while the data cannot be read (F3-9)?** Disable it. Yes: 0. No: entries must be held somewhere.
- **D3-4. "Restore from backup" link on F3-9?** Yes. Yes: +3 words. No: Try again is the only way out.
- **D3-5. Green on money in and refund?** Drop the green; keep "+" and the word. This touches the red/green rule. Yes: 0. No: colour stays on a plain fact.
- **D3-6. New Home boards?** Draw 75% and past month now; 200% header as a check. Yes: +3 to 4 boards. No: D1 and D9 stay unproven.
- **D3-7. Names: "Bank messages" and "Category limits"?** Yes. Yes: +1 word. No: four names.
- **D3-8. Recurring and Bank messages rows in the month menu?** Yes. Yes: +2 rows. No: no way in from Home.
- **D3-9. F3-5 after a gap: "₹53,600 left · logged on 3 of 18 days"?** Yes. Yes: 0 words. No: a line that reads as a scold.

**F4 Read the month**
- **D4-1. Merge Every entry (F4-5) into Search (F4-7)?** Yes. Yes: −1 screen. No: two layouts for one job.
- **D4-2. Drop the four donuts?** Yes. Yes: −4 charts. No: light slices fail 3:1 and repeat the rows.
- **D4-3. Default search scope?** All time; chips only for filters you set. Yes: F4-10 loses one chip. No: three scopes.
- **D4-4. Filter groups?** Add Card or account and a date range; drop "Over ₹5,000". Yes: +2 groups. No: F4-5's filters have no home.
- **D4-5. Breakdown on UPI and card searches?** By account or card for both. Yes: redraw F4-7b. No: the rule is unstated.
- **D4-6. Remove "See the week"?** Yes. Yes: −1 button. No: a dead link.
- **D4-7. Draw F4-3b (Shopping, no limit) and one money-in entry view?** Yes. Yes: +2 boards. No: two undrawn states.
- **D4-8. Summary hero uses the Home block?** Yes. Yes: 0 words. No: two hero styles.
- **D4-9. "a day so far" on Summary and F4-3?** Yes. Yes: +2 words. No: "a day" means two things.
- **D4-10. Expand "Transport and 2 more" inline?** Yes. Yes: 0. No: no destination.

**F5 Limits**
- **D5-1. Does Set ₹X save at once with Undo (open inside D1)?** Yes, the chip only, 6 s Undo. Yes: +1 board. No: an extra form step.
- **D5-2. A limit below what is already spent: block or warn?** Warn and allow. Yes: 0. No: the user cannot set a strict limit late in the month.
- **D5-3. F5-2's suggestion: gap 16 (₹53,000) or last month (₹55,000)?** Gap 16, with evidence above the button. Yes: copy change. No: two rules.
- **D5-4. Limit rows open F5-4 (edit), with a "No limit" chip and Delete category?** Yes; F4-3's Edit limit goes there too. Yes: +1 chip, +1 text button. No: turning a limit off is harder than turning it on.
- **D5-5. Drop the "With a limit" and "No limit" filter chips?** Yes. Yes: −2 chips. No: they repeat the sections.
- **D5-6. "Every month / This month only" on edit only?** Yes. Yes: 0. No: create forms grow.
- **D5-7. Empty-filter board; past month hides Set?** Yes. Yes: +1 board. No: an undefined state.

**F6 Cards and accounts**
- **D6-1. Debit cards inside their account row; wallets get a group only when used?** Yes. Yes: +1 meta line. No: debit entries appear nowhere.
- **D6-2. Merge UPI into its account; Pinned means default Paid from?** Yes. Yes: −1 section. No: Pinned stays undefined.
- **D6-3. Add "Owed on this card now" and the statement-day note (gaps 1 and 3)?** Yes; this implements locked defaults. Yes: +1 field. No: the locked defaults are not drawn.
- **D6-4. A privacy line on Add card, paid for by AP17's cuts?** Yes. Yes: net −15 words. No: no trust line on the card form.
- **D6-5. Bank account name: bank only, no type field?** Yes. Yes: −1 sub-label. No: +1 field.
- **D6-6. Empty Paid with: keep the four chips and drop the button and caption?** Yes. Yes: −1 control. No: two paths to one form.
- **D6-7. Mark paid early: prefill the last closed statement?** Yes. Yes: the field is empty before the first statement. No: it prefills the open cycle (₹9,000), which is wrong.
- **D6-8. Part-paid reminder: once on the due day?** Yes. Yes: 0. No: "carries on" stays undefined.
- **D6-9. Naming rule "Name · last 4", with the bank only when the name lacks it?** Yes. Yes: +7 characters on bill rows. No: four names per card.
- **D6-10. Three new boards: Add card errors, Mark paid error, overdue bill?** Yes. Yes: +3 boards. No: the errors are guessed.
- **D6-11. Four reminder chips on the bill page?** Yes. Yes: users lose the 7-day option there. No: four chips on one page, five on the next.
- **D6-12. One card bill page layout, with the card name as title?** Yes. Yes: rework F6-5 and F6-7. No: two layouts.

**F7 What the app enters**
- **D7-1. Autopay chip "Debits itself" on Add recurring, and Mark paid on non-autopay rows?** Yes. Yes: +1 chip, +1 button. No: gap 5 has no control.
- **D7-2. 37 rows pre-ticked in bulk add?** Keep them ticked, with Select none and Undo. Yes: 0. No: 37 taps.
- **D7-3. Money in and refunds from messages, though the parser ignores money in?** Keep the screens; build refunds as an offer only. Yes: 0. No: drop F7-3b.
- **D7-4. Ignore a sender: label the chip "All HDFC messages", payee-only by default?** Yes. Yes: +2 words. No: a hidden cost.
- **D7-5. Merge F7-5c into F7-3?** Yes. Yes: −1 screen. No: duplicate boards.
- **D7-6. Boards for Another rhythm and Amount varies now; Skip this month and payee edits later?** Yes. Yes: +2 boards now. No: gaps 6 and 7 are not drawn.
- **D7-7. "Add transfer" and "Add cash" instead of a bare "Add"?** Yes. Yes: +2 words. No: unclear what gets added.
- **D7-8. Not-an-expense items stay out of the review count; Waiting counts them?** Yes. Yes: 0. No: the counts contradict each other.
- **D7-9. "Recurring" everywhere (D6 wording)?** Yes. Yes: 0 words. No: three names.
- **D7-10. F10-11 shows counts; F7 pages hold the full lists?** Yes. Yes: 0. No: two owners for one list.

**F8 Repair**
- **D8-1. Deleting one entry: (A) delete at once with a 6 s Undo, or (B) a full page?** A. A: −1 screen, −1 tap. B: +1 tap per delete.
- **D8-2. Card bill row on the month-turned-over page (an exception to D6)?** Keep it on this page only and hide it once paid. Yes: +1 rule line. No: the open bill is invisible on day 1.
- **D8-3. Trash wording until entries have a Trash list?** "Undo for 6 seconds" only; Trash stays 7 days. Yes: −4 words. No: a promise with no restore screen.
- **D8-4. Edit gets day, account and Notes like Add?** Yes. Yes: +2 rows. No: Edit cannot fix a wrong day.
- **D8-5. Export result states and a way in from Backup and Summary?** Yes. Yes: +1 board pair, +2 rows. No: a dead end.
- **D8-6. Drop "or dismissed" from gap 18?** Yes. Yes: −3 words. No: a control that is never drawn.
- **D8-7. Merge "Last month ₹2,700 under" with Look back, and add a second failed-undo copy?** Yes to both. Yes: −1 row, +1 doc line. No: a repeat stays.

**F9 Themes**
- **D9-1. Theme sample bodies use F3-1's list?** Yes. Yes: rebuild 5 boards. No: Summary content sits under the Home header.
- **D9-2. Move F9-7 to the design-notes lane?** Yes. Yes: 0. No: a design board stays in the user flow.
- **D9-3. Each theme keeps its own default header; remove "Chosen"?** Yes. Yes: −1 word. No: Ink blue everywhere.
- **D9-4. Header colours: Theme default, Ink blue, Slate blue, Indigo, Charcoal, shown as chips?** Yes. Yes: P1-1b goes from 7 colours to 4. No: two green choices sit in the band the system avoids.
- **D9-5. Close-to-limit colour in light themes (1.2:1)?** Leave it; the quarters and words carry it. Yes: 0. No: a new token.
- **D9-6. F9-6 as a light-only reference, with the error line added?** Yes. Yes: +1 line. No: a dark twin to draw.
- **D9-7. Undo after a theme change: one doc line, no board?** Yes. Yes: 0 boards. No: +1 board.

**F10 Settings**
- **D10-1. Draw the Numbers page?** Yes. Yes: +1 board. No: a dead row.
- **D10-2. Add a Privacy row?** Yes. Yes: +1 row. No: an app feature with no design.
- **D10-3. Plain backup by default, passphrase optional?** Yes. Yes: whoever holds the file can read it. No: two required fields on every save.
- **D10-4. Restore keeps a safety copy with 7-day Undo?** Yes. Yes: +1 line. No: an undoable-delete gap.
- **D10-5. Deleting captured messages: a 6 s Undo, then erase?** Yes. Yes: +1 board. No: breaks "every delete undoable".
- **D10-6. Phone settings as a full page with a test reminder?** Yes. Yes: +1 board. No: a sheet, against the rule.
- **D10-7. A payee page to change or forget a payee?** Yes. Yes: +1 board. No: a wrong payee cannot be fixed.
- **D10-8. Draw the Auto-add states?** Yes. Yes: +2 boards. No: an undrawn mode.
- **D10-9. Weekly backup screen says whether the file is locked, and to copy it elsewhere?** Yes. Yes: +6 words. No: a false sense of safety.
- **D10-10. A Settings row in the Budget month menu?** Yes. Yes: +1 row, −3 taps. No: Settings only from Calculate.

**F11 Net worth**
- **D11-1. Where does Add live while values are old?** A text button under Update. Yes: +1 line. No: no Add.
- **D11-2. Show F11-1 when only card bills exist?** Yes. Yes: +1 rule. No: an empty-looking page.
- **D11-3. Open with amounts shown, never saved?** Yes. Yes: 0. No: an extra tap every visit.
- **D11-4. ₹0 on Update for a paid-off loan?** Yes, on Update only. Yes: 0. No: the loan cannot be closed.
- **D11-5. Owe types: a loanType field rather than new kind ids?** Yes. Yes: no backup version bump. No: a backup migration.
- **D11-6. The change line: "in holdings since the last update"?** Yes. Yes: +2 words on 6 boards. No: the line contradicts the total.
- **D11-7. F11-3e: "at the last update"?** Yes. Yes: 0 words. No: it reads "since today".
- **D11-8. Total in neutral ink, colour only on the change?** Yes. Yes: 0. No: green on a plain fact.
- **D11-9. Owe hint on focus, a "Pick a type" error, and the bad row marked on F11-4b?** Yes. Yes: about +3 lines. No: errors are guessed.
- **D11-10. Past values read only; one bar per month?** Yes. Yes: −1 line. No: a tap that goes nowhere.

## 4. Top 5 by impact

1. **Every task form a full page** (AP1 now, then D-X1). It is the owner's rule, gap 12 and 200% font. Effort: large.
2. **One sample dataset across flows** (D-X4, X4, X13, X14, X18, AP5). Most "numbers don't add up" findings come from this. Effort: medium to large.
3. **One Home header** (AP3, AP4, AP7): label and day unit, the sub-line, four icons, the dot rule, themed colours. It is on about 25 boards. Effort: medium.
4. **Trust and dark-pattern copy** (AP2, D7-4, D10-3/5/9): confirmshaming, the overclaim, the false "each one needs a tap". Effort: small.
5. **A prototype that can be walked** (AP8, AP10): wrong Back targets, light boards that open dark ones, dead buttons. Effort: medium.

## 5. Apply list for Prompt B

Only verified kind=fix findings with touchesLocked=false. Each item names the sections (`data-sec`) to add and change, dark and light alike. Ranked by value. None of them adds a screen or a step. The few that add an element (the Net worth icon under D9, the countdown bars, the ₹ prefix) carry out a locked rule.

| # | Findings | Boards | Change | Section |
|---|---|---|---|---|
| AP1 | F1-2#1, F1-2b#1, F2-2#1, F2-13#1 (page only), F5#X1, F2#X1 | F1-2, F1-2b, F5-3, F2-2 (same form: F2-3, F2-9, F2-11, F2-15; list them and ask), F2-13 | Sheet to full page: Back top left, no ✕ or scrim, the footer button pinned over a scrolling body; the stale Home backdrop goes | header, footer |
| AP2 | F7-6#1, F7-6#2, F10#X3 | F7-6 | "Not now, I will type them" becomes "Not now"; "Only bank senders" becomes "Bank-style senders only"; the tile "You decide / Each one needs a tap" becomes "You choose / Review each one first" | actions, promises |
| AP3 | F3#X2, F4-0#1, F3-1#1, F3-10#1 | F1-4, F2-12, F3-1, F3-3, F3-4, F3-5, F3-6, F3-8, F3-10, F3-11, F3-12, F3-15, F3-16, F4-0, F8-3, F8-4, F9-1…F9-5, F10-1e | Label "Spent of limit" becomes "Spent"; "N of 31" becomes "Day N of 31"; "₹X left, ₹Y a day for the N days left" becomes "₹X left · ₹Y a day for N days"; F3-10 reads "₹4,200 left · last day of the month" | summary |
| AP4 | F1-1b#1, F3#X1 | F3-0, F3-2, F3-8, F3-9, F1-1b | Add the Net worth icon as on F3-1, so all four icons always show. The bell dot only shows when data was read and the count is above zero, so remove it on F3-0, F3-2, F3-3 and F3-9 | header |
| AP5 | F1-2b#2, F1-2b#4, F5-1#7, F1#X1, F5#X4 (chip matches field) | F1-2b, F5-1, F5-2 | Gap 16: Transport prefill and middle chip ₹1,700 (keep ₹1,400 and ₹2,400), with the selected chip equal to the field; heading "Transport by month", bar "Dec so far ₹1,100"; F5-1 and F5-2 read "usually ₹1,700 · Set ₹1,700" | history, amount, chips, no-list, categories |
| AP6 | F9-8#1…#5 (F9 review), F9-8#1…#4 (F10 review) | F9-8 | Back to F10-9a (light to light); "Follow phone" selected on both twins; light swatches on the light twin; "Theme default" selected; note becomes "Top of Home and Summary."; delete "White text stays readable…" and "A change applies at once. Undo is offered."; remove the Done footer | header, mode, header-colour, note, footer |
| AP7 | F9-1#1, F9#X2, F9-2#1, F9-1#3 | F9-1, F9-2, F9-3, F9-4 (F9-5 figure only) | Copy F9-5's themed header kit (icons, month chip, Limit chip, dot, "/ limit" colour) into F9-1 to F9-4; ₹2,850 becomes ₹3,069 on all five | header, summary |
| AP8 | F4#X2, F4-7#4, F4-3#3, F3-3#2, F4-9#2, F8-4#3, F8-5#1, F10-10#3, F10-11#2, F9-1#2, F9-2#2, F9-7#1 | F4-2, F4-4, F4-5, F4-7, F4-7b, F4-7c, F4-9, F4-10, F4-3, F3-3, F8-4, F8-5, F10-10, F10-11, F9-1…F9-5, F9-7 | Back to the opener: F4-1 for F4-2/4/5/7b/7c/9, F3-1 for F4-7, F4-7 for F4-10. F4-7 result rows go to F4-4; F4-3's Entries tile goes to F4-5. "Read bank messages" chips go to F7-6. The Tata Neo row on F8-4 goes to F6-5. F8-5 Back goes to F10-10. The Export row goes to F8-5. "6 need a look" goes to F7-5. The month chip goes to F3-13. Light boards link to light twins. The F9-7 light Back is fixed | header, results, tiles, empty-state, open, export, summary |
| AP9 | F11#X1, F11#X2, F11-1#1, F11-6#1 | F11-3, F11-3b, F11-3c, F11-3d, F11-3e, F11-3f, F11-5, F11-1, F11-6 | Add on 3c/3e goes to F11-2; Remove on F11-5 goes to F11-3d; the eye toggles between 3 and 3b; light rows go to F11-5-Light; starter chips go to F11-2 with the type picked; Save on F11-6 goes to F11-5 | footer, actions, own-list, owe-list, header |
| AP10 | F11-3#1, F11#X6 | F11-3, F11-3d, F11-3e, F11-3f (radius only on F11-3c) | Bars start at ₹0, scaled to the 6-month peak, with one history; top corners 4 px (was 3 px) | chart |
| AP11 | F7-3e#2, F7-5f#1, F3-16#1 | F7-3e, F7-5f, F3-16 | A 6 s countdown bar on the Undo toast's lower border; F3-16's Undo moves into the bottom bar, and both floating buttons lift with it | toast |
| AP12 | F3-3#1, F3-5#1 (covers F3-5#2), F4-3#4, F4-9#1, F4-10#1 | F3-3, F3-5, F4-3, F4-9, F4-10 | Delete the empty-state Add button and sentence on F3-3; replace three empty days on F3-5 with one row "Nothing added since 5 Dec" and its two links; delete the donut centre ₹8,100 and "4 sub-categories" on F4-3; delete the F4-9 paragraph and the second sentence on F4-10 | empty-state, day-list, sub-list |
| AP13 | F7-2#1, F7-2#2, F7-3c#2, F7-5#4, F7-5d#1, F7-5e#1, F7-7#1, F7-7b#1 | F7-2, F7-3c, F7-5, F7-5b, F7-5f, F7-5d, F7-5e, F7-7, F7-7b | Delete: the "Next entry" row, "It repeats from this date", "Counted as" row, "Added payments leave this list.", "Up to date" and "Nothing to review 0" (keep "all caught up" and the numbers), "Not in your spending", the "Message says / Calc picks" strip, and the first sentence on F7-7 and F7-7b | preview, next-due, counted-as, footer, summary, header, demo |
| AP14 | F10-9#1, F10-9#2, F10-10#1, F10-10#2, F10-11#1, F10-11#3, F10-9z#2, F10#X1, F10-9a#3 | F10-9, F10-10, F10-11, F10-9z, F10-9a | Delete: "Quiet 22:00 to 07:00", both bar captions, "Change it any time", "Kept on this phone" and "Weekly backup is on" in the summary, the sub-line and "· 37 recognised", the three payee bars, the board caption on F10-9z, and the empty 28 px footer band on all five; Backup row reads meta "Last 8 Dec", value "Weekly" | summary, time, payees, note, footer, list |
| AP15 | F5-1#2, F5-1#3, F5-1#4, F5-1#8 | F5-1 | Food row meta becomes "Over by ₹100"; remove the 80% tick; add screen-reader text "close to the limit" on Shopping; note becomes "Set rounds up what you usually spend." | with-list, set-note |
| AP16 | F6-1#1, F6-3#1, F6-7c#1, F6-2b#1, F6-3d#1 | F6-1, F6-3, F6-7c, F6-2b, F6-3d | Drop the due date from the card row meta (it stays in Card bills); delete three hints ("Choose your bank", "Cards from this bank…", "Filled in for you…"); Still owed shows ₹0 only; closed cards become hairline rows without the Closed chip; Wallet gets *, and "Name it" stays blank until a chip is picked | cards-list, form-hints, still-owed, closed-list, form-wallet |
| AP17 | F2-2#2, F2-2#3, F2-9#1, F2-11#1, F2-13#2, F2-13#3 | F2-2 (and the same form on F2-3, F2-9, F2-11, F2-15), F2-13 | ₹ prefix, with aria "Amount in rupees"; the "7 more…" and "Another rhythm…" chips get an ink-3 border; "above 0" becomes "above zero"; "Couldn't save. Try again." only; "You already have:"; remove "Use existing" | amount, paid-from, error, similar, footer |
| AP18 | F2-3#1, F2-3#2 (first half) | F2-3 | End choices become "Never" and "After N payments" (gap 8, D3); the note becomes "Next: 18 Jan." | repeat-end, repeat-note |
| AP19 | F4-2#1, F4-4#2, F4-4#1 | F4-2, F4-4 | "Thursday 18 December" becomes "Friday 18 December"; "Paid how: Card · Credit" becomes "Paid with: Credit card" | header, details |
| AP20 | F6-6b#1, F6-6c#1 (colour only) | F6-6b, F6-7b, F6-6c | Still owed ₹4,000 in ink, not warn; the ₹500 credit in ink, not accent | after-payment, still-owed |
| AP21 | F4-5#1, F4-7#1, F7-5#3 | F4-5, F4-7, F7-5 | Filter button at least 44 px high; the search clear ✕ becomes a 44 px button labelled "Clear"; the whole Recognised row toggles at 44 px (tick stays inside) | header, search-field, recognised |
| AP22 | F11-2#1, F11-7#1, F11-7#2, F11-3b#1, F11-4b#1, F11-1#2, F11#X5 | F11-2, F11-7, F11-3b, F11-4b, F11-1, board titles of F11-2-Light, F11-2b, F11-4, F11-4b, F11-6-Light | "Value today" becomes "Value"; delete the chart caption; "Current value · Up ₹20,000" becomes "Up ₹20,000"; eye-off icon and "Show amounts" with aria-pressed on 3b; warning icon in place of the clock; the hero badge loses its 50% circle; titles use "Add to net worth", "Update values" and "type" | form-fields, chart, value-list, header, alert, hero |
| AP23 | F7-1#1, F7-5#1 | F7-1, F7-5, F7-5d, F7-5e, F7-5f | "₹36,749 · 5 bills" becomes "4 bills"; "41 messages checked" becomes 43 | summary, status |
| AP24 | F8-4#1, F8-4#2 | F8-4 | "Waiting on the 1st" becomes "Waiting to be added"; the line under the Tata Neo bill reads "Spent in December" | waiting, open |
| AP25 | F6-5#1 | F6-5, F6-6 | Paid bills are labelled by statement month: ₹8,250 is November, ₹7,100 is October (as on F6-7) | paid-bills |

Next in line, if there is room in a later run (these fixes were not checked here): F5-3#2/#3, F3-8#1/#2, F3-11#2, F3-13#1, F4-1#2/#5/#6/#7, F4-3#2, F4-5#3/#4, F4-7#2/#5, F4#X8, F2-1b#1/#2, F6-1b#1, F6-2#1, F6-3b#1, F6-3g#1, F7-1#2, F7-2#3 (Nov 2027), F7-5b#1, F7#X4, F8-1#2, F8-3#1/#3, F10-9z#1, F11-1#4, F11-3#3/#4/#5, F11-3f#1, F11-4#1/#3, F11#X3.

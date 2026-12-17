# Decisions for the owner, and what Prompt B changed (17 Dec 2026)

Read only. Source: the 16 Dec reviews (`docs/budget/reviews/2026-12-16-*`), the summary, the changelog and the live canvas (read 17 Dec). Machine copy: `2026-12-17-decisions.json`.

How to read a question: **Screens** are board ids on the canvas (each has a dark and a light twin). **Yes** means you accept my recommendation. **Dropped section** says whether an older design of the same thing already exists on the canvas, and how to bring it back.

**110 questions.** 15 have a full older design in the Paused or Dropped zones, 35 have a partial one, 24 touch a locked decision or an owner rule.

## Start here: the 10 that matter most

1. **Q1** (D-X1, Across all flows): Put these forms back as pop-up sheets (instead of full pages)? My pick: Yes: pop-up sheets again, as you asked on 17 Dec.
2. **Q4** (D-X4, Across all flows): Fix one sample dataset for every board: each card and account gets its own last 4 digits, one Tata Neo bill figure, one day-18 total, one category list, one "today"? My pick: Yes.
3. **Q21** (D3-1, Flow 3: Home, every state): Drop the Home panel and keep the bell only? This changes your decision D7. My pick: Yes, bell only, and amend D7.
4. **Q25** (D3-5, Flow 3: Home, every state): Drop the green and keep the "+" and the word? My pick: Yes.
5. **Q71** (D8-1, Flow 8: Repair): A: delete at once with a 6-second Undo toast naming the entry. B: keep the preview, as a full page. My pick: A.
6. **Q61** (D7-3, Flow 7: What the app enters for you): Keep the screens, but build refunds as an offer only, never added by itself? My pick: Yes.
7. **Q62** (D7-2, Flow 7: What the app enters for you): Keep them ticked with "Select none" and a 6-second Undo? My pick: Yes.
8. **Q48** (D6-3, Flow 6: Cards and accounts): Add an optional "Owed on this card now" field plus the statement-day note? My pick: Yes.
9. **Q85** (D10-3, Flow 10: Settings): Plain backup in one tap by default, passphrase optional? My pick: Yes.
10. **Q41** (D5-2, Flow 5: Limits): Warn and allow ("₹20,100 already spent, so this starts over the limit") instead of blocking? My pick: Yes, warn and allow.

## Where the old designs live on the canvas

The canvas has zones. Boards placed below the marker board belong to that zone.

- **Paused zone** (below the Z-PAUSED marker, "Flow S, a simpler way", paused 13 Dec): S1-Spending, S1b-Plan, S1c-Insights, S2-Add-Expense, S2b-Add-Expense-Wallet, S3-Add-Bill, S4-Settings, S4a-Cards, S4b-Add-Card, S4c-Bank-Messages, S4d-Categories, S4e-Backup, S5-Click-Paths (each with a light twin).
- **Dropped zone** (below the Z-DROPPED marker): the first Ledger design (A1-Ledger-Home, A2-Ledger-Summary, L2 to L24 states, Home, Add, Saved, Summary, Limit, Cards, Light-Home, Light-Summary), the wireframes W1 to W10, the Stage 1 review, the three directions (D-Directions), the status and understand boards (V1, U1 to U9, X-A/B/C), the evidence boards (Evidence, Infographics, Strategy, Hooks, Lab, Built), and the flow maps W20-Map-Flow1 to 9. Full list: JSON `zones`.

## Across all flows

### Q1 · D-X1 · START HERE #1
- **Screens:** F1-2 · A limit for the month (dark and light); F1-2b · A limit for one category (dark and light); F2-2 · 1 Add expense, everything on one page (dark and light); F2-3 · 2 It repeats (dark and light); F2-9 · 1 Caught on the way in (dark and light); F2-11 · 2 The save failed (dark and light); F2-13 · Add · suggestions, category (dark only); F2-15 · Money in chosen: the same page with fewer fields (dark and light); F2-8 · A new category · its own sheet (dark and light); F4-2 · One day (dark and light); F4-4 · One entry (dark and light); F4-8 · Filter and sort (dark only); F5-3 · Below what is spent (dark and light); F6-6 · Mark bill as paid (dark and light); F8-2 · Delete an entry (dark and light)
- **What it shows today:** Forms for adding or changing something are drawn two ways. Some slide up over the old screen as a pop-up with a cross (sheet). Others fill the screen with a Back arrow (full page). On 16 Dec five of them became full pages (change AP1). You asked on 17 Dec to revert that.
- **Question:** Put these forms back as pop-up sheets (instead of full pages)?
- **My recommendation:** Yes: pop-up sheets again, as you asked on 17 Dec. Change your 13 Dec rule ("tasks and forms are full pages") in the docs at the same time. Keep full pages only for long forms such as Add card. If the rule and the boards disagree, the canvas, the docs and the app each say something different and developers guess.
- **If you say yes:** Put back 5 boards, 10 with light twins (F1-2, F1-2b, F2-2, F2-13, F5-3) from their v1 versions. Draw F4-2, F4-4, F4-8, F6-6 and F8-2 as sheets too, or leave them. Rewrite the sheet rule in FORMS-AND-SHEETS.md. A sheet must scroll and pin its main button so it does not clip at 200% font. 0 taps.
- **If you say no:** Keep pages: redraw F4-2, F4-4, F4-8, F6-6, F8-2 (5 boards, 10 with light twins) as pages. 0 taps. But it goes against what you asked on 17 Dec.
- **Touches a locked decision:** Owner rule of 13 Dec: tasks and forms are full pages, not bottom sheets (and the form rules in docs/FORMS-AND-SHEETS.md)
- **Already drawn in the Dropped section:** Yes. Boards: Add, L5-Add, L6-Add-Invalid, L7-Add-Duplicate, L15-Save-Failed, L21-Limit-Below-Spend (Dropped zone). How to bring it back: These Ledger boards already draw Add expense, its errors and the limit form as bottom sheets with a cross. Copy the sheet markup (scrim, cross at top right, pinned button) and re-theme it to the current colours. The five changed boards also have v1 copies in the Older versions lane.

### Q2 · D-X2
- **Screens:** F1-1b · Budget · first run (dark and light); F1-2 · A limit for the month (dark and light); F1-4 · One entry in (dark and light); F5-1 · All of them (dark and light); F5-2 · Limits · none set yet (dark and light); F5-3 · Below what is spent (dark and light); F4-1 · Summary (dark and light)
- **What it shows today:** The overall monthly limit has five names today: "Set a monthly limit", "A limit for this month", "Monthly overall", "Edit the monthly limit" and "Everything this month". The Summary header also says "Spent of limit" on some boards.
- **Question:** Use one name: "Monthly limit" for the job, and "Everything" for the scope chip?
- **My recommendation:** Yes. Four names for one thing confuse a person who opens Limits after Home.
- **If you say yes:** 0 net words on about 6 boards (a rename).
- **If you say no:** The four names stay, and a user sees a different word on each screen.
- **Touches a locked decision:** No
- **Already drawn in the Dropped section:** Partly. Boards: S1b-Plan (Paused zone). How to bring it back: The paused Plan screen uses "Monthly overall" and "Change the monthly limit". It is the origin of two of the five names. Nothing there to bring back.

### Q3 · D-X3
- **Screens:** F2-2 · 1 Add expense, everything on one page (dark and light); F2-14 · Add · suggestions, card or account (dark only); F4-4 · One entry (dark and light); F4-7b · Search, paid with UPI (dark and light); F4-8 · Filter and sort (dark only); F6-1 · What paid for the month (dark and light)
- **What it shows today:** The way you paid is named six ways: "How was it paid", "+ Way", "Paid how", "Paid with", "From which account or card" and "Paid from".
- **Question:** Use "Paid with" for the way (UPI, card, cash), "Paid from" for the account or card, and "+ Method" for adding a way?
- **My recommendation:** Yes. It matches the "Paid with" screen and "Manage methods".
- **If you say yes:** 0 net words on about 3 boards. F4-4 was already fixed (change AP19).
- **If you say no:** A user sees five labels for one idea.
- **Touches a locked decision:** No
- **Already drawn in the Dropped section:** No older design found.

### Q4 · D-X4 · START HERE #2
- **Screens:** F3-1 · Home · settled month (dark only); F3-7 · Notifications (dark only); F3-15 · Home, a bill due in 3 days (dark and light); F4-2 · One day (dark and light); F5-1 · All of them (dark and light); F1-2b · A limit for one category (dark and light); F6-5 · A card's bill (dark and light); F7-3c · Review: card bill (dark and light); F7-5e · Not an expense filter (dark and light); F8-2 · Delete an entry (dark and light); F8-4 · The month turned over (dark and light); F11-3 · Net worth (dark and light)
- **What it shows today:** The sample data disagrees with itself. Card ending 4412 is the HDFC account, the Tata Neo card and HDFC Regalia on different boards. The Tata Neo bill is ₹9,000 on some boards, ₹12,400 on others and −₹38,000 on Net worth. Day 18 totals ₹10,200 on Home but its three entries add to ₹10,260 on the day page. One screen says 6 categories have no limit, another says 4.
- **Question:** Fix one sample dataset for every board: each card and account gets its own last 4 digits, one Tata Neo bill figure, one day-18 total, one category list, one "today"?
- **My recommendation:** Yes. Use ₹9,000 for the Tata Neo bill unless the opening balance explains ₹38,000. Most "the numbers do not add up" findings in the reviews come from this one cause.
- **If you say yes:** About 30 boards get relabelled. 0 new words, 0 taps.
- **If you say no:** Testers keep finding false contradictions and each one costs a review.
- **Touches a locked decision:** Owner rule: pre-filled sample values are intended (this is about consistency, not changing the defaults)
- **Already drawn in the Dropped section:** No older design found.

## Flow 1: Start

### Q5 · D1-1
- **Screens:** F1-2 · A limit for the month (dark and light); F1-4 · One entry in (dark and light)
- **What it shows today:** F1-2 is the limit page. It always offers "Set" and "Skip, no limit for now". F1-4 (a day with one entry) has a Limit button that opens the same page even when a limit already exists.
- **Question:** When a limit already exists, should the page offer Save, and "Remove limit" with Undo, instead of Skip?
- **My recommendation:** Yes. "Skip" is unclear for someone who already has a limit, and removing a limit should be as easy as setting one.
- **If you say yes:** 1 new board (edit state), 2 words.
- **If you say no:** "Skip" stays ambiguous and a wrong tap can leave the limit as it was.
- **Touches a locked decision:** No
- **Already drawn in the Dropped section:** Partly. Boards: L21-Limit-Below-Spend, Limit (Dropped zone). How to bring it back: The Ledger limit sheet shows a Save button and a note that the change can be undone. There is no "Remove limit" button on any older board, so that part is new.

### Q6 · D1-2
- **Screens:** F1-2 · A limit for the month (dark and light); F1-4 · One entry in (dark and light); F5-1 · All of them (dark and light); F2-2 · 1 Add expense, everything on one page (dark and light)
- **What it shows today:** After you press Set or Skip on the limit page, the boards always open Add expense. That suits first run but not someone changing a limit from Home or Limits.
- **Question:** After Set or Skip, go back to where the person came from, and only go on to Add expense on first run?
- **My recommendation:** Yes. Someone editing a limit on Home should not land in an expense form.
- **If you say yes:** 1 line in the docs, 0 boards.
- **If you say no:** Set always lands in Add expense, even when you only wanted to change a number.
- **Touches a locked decision:** No
- **Already drawn in the Dropped section:** No older design found.

### Q7 · D1-3
- **Screens:** F1-2b · A limit for one category (dark and light)
- **What it shows today:** F1-2b sets a limit for one category (Transport). It shows a chart of the last months and a suggested amount. On the very first run there are no past months.
- **Question:** Draw a first-run version with no chart and fixed round-number chips?
- **My recommendation:** Yes. The current board draws a chart from data that does not exist yet.
- **If you say yes:** 1 new board pair.
- **If you say no:** A developer has to guess what first run looks like, or a chart is invented.
- **Touches a locked decision:** No
- **Already drawn in the Dropped section:** Partly. Boards: L10-No-Limit (Dropped zone). How to bring it back: This Ledger board shows a category screen with no limit set. It is the closest design, but it has three months of history.

### Q8 · D1-4
- **Screens:** F1-1b · Budget · first run (dark and light); F3-0 · Home · first run (dark only)
- **What it shows today:** F1-1b and F3-0 are the same first-run Home drawn twice. Both show four boxed tiles (Set a limit, Add a card and others), which break the rule "hairlines, not boxes". F3-0 is the one linked from Flow 3.
- **Question:** Keep F3-0 only, delete F1-1b, and turn the tiles into plain rows?
- **My recommendation:** Yes. Two identical boards drift apart, and the tiles repeat the main button.
- **If you say yes:** 1 board pair fewer, about 45 fewer words, 1 chip fewer. Flow 1 link changes.
- **If you say no:** Two identical boards to keep in step, and boxed tiles remain.
- **Touches a locked decision:** Owner rule: grouping is by hairline, not boxes
- **Already drawn in the Dropped section:** Yes. Boards: Home-Empty, L3-Nothing-Yet (Dropped zone). How to bring it back: The older first-run Home already uses two plain rows ("Catch bank payments automatically", "Set a monthly limit") with a note that nothing leaves the phone. Reuse that layout.

### Q9 · D1-5
- **Screens:** F1-2 · A limit for the month (dark and light)
- **What it shows today:** The app can store a limit for one month only, but F1-2 has no way to choose it.
- **Question:** Leave "this month only" to the Limits screen and the month menu, and keep F1-2 simple?
- **My recommendation:** Yes. First run should stay short. Most people want the same limit every month.
- **If you say yes:** 0 changes.
- **If you say no:** A toggle on F1-2 (+3 words, +1 control) on the first screen a new user sees.
- **Touches a locked decision:** No
- **Already drawn in the Dropped section:** Yes. Boards: Limit, L9-Over-Ceiling, L21-Limit-Below-Spend (Dropped zone). How to bring it back: These Ledger boards already draw a "this month only" choice that says exactly which one you are changing (this month, or every month from now on). Reuse it on the Limits edit page.

### Q10 · F1-2#5
- **Screens:** F1-2 · A limit for the month (dark and light)
- **What it shows today:** No error is drawn for an empty, zero or very large limit amount.
- **Question:** Draw one error board with the warning icon and words under the field?
- **My recommendation:** Yes. It is a reachable state and the rule for errors is already fixed (warning icon plus words).
- **If you say yes:** 1 new board pair, about 6 words.
- **If you say no:** A developer invents the wording.
- **Touches a locked decision:** No
- **Already drawn in the Dropped section:** Partly. Boards: L6-Add-Invalid, L24-Light-Components (Dropped zone). How to bring it back: Both show the same error pattern (warning colour, triangle, plain words) for the Add amount. Copy it under the limit field.

### Q11 · F1-2b#6
- **Screens:** F1-2b · A limit for one category (dark and light); F2-2 · 1 Add expense, everything on one page (dark and light)
- **What it shows today:** The category chips on F1-2b show five. With nine or more categories they wrap and push the amount field off the screen.
- **Question:** Show five chips plus "More" that opens the category picker?
- **My recommendation:** Yes. It keeps the amount field in view on a short phone.
- **If you say yes:** +1 chip, +1 tap if the category is past the fifth.
- **If you say no:** The page scrolls, and the amount may be out of sight.
- **Touches a locked decision:** No
- **Already drawn in the Dropped section:** No older design found.

### Q12 · F1#X4
- **Screens:** F2-2 · 1 Add expense, everything on one page (dark and light); F1-4 · One entry in (dark and light)
- **What it shows today:** On first run, the screen behind the add-expense form already shows ₹20,100 spent, as if you had used the app for weeks.
- **Question:** On first run, make the background read "₹0 spent of ₹60,000"?
- **My recommendation:** Yes. It is a first-run board, so it should look like first run.
- **If you say yes:** 1 sample-data change, 0 words.
- **If you say no:** A first-run user sees someone else's month.
- **Touches a locked decision:** Owner rule: pre-filled values are intended (this changes sample figures only)
- **Already drawn in the Dropped section:** No older design found.

## Flow 2: Add an expense

### Q13 · D2-1
- **Screens:** F2-2 · 1 Add expense, everything on one page (dark and light)
- **What it shows today:** Add expense offers date chips: Today, Yesterday, Tomorrow and "A date…".
- **Question:** Remove the Tomorrow chip?
- **My recommendation:** Yes. "A date…" covers it and planned bills belong in Due.
- **If you say yes:** 1 chip fewer.
- **If you say no:** You need a rule for whether a future entry counts in "spent so far".
- **Touches a locked decision:** No
- **Already drawn in the Dropped section:** Yes. Boards: Add, L5-Add (Dropped zone). How to bring it back: The Ledger Add boards show only Today, Yesterday and "A date…" (no Tomorrow). Copy that chip row.

### Q14 · D2-2
- **Screens:** F2-2 · 1 Add expense, everything on one page (dark and light); F2-14 · Add · suggestions, card or account (dark only)
- **What it shows today:** On Add expense you choose how you paid (UPI, card, cash), then "Paid from" the account or card. Today cash can still show an account row, and a credit card account does not set the way to Card.
- **Question:** Hide the account row for Cash, and let a credit card account set the way to Card?
- **My recommendation:** Yes. It stops rows that contradict each other.
- **If you say yes:** 1 more state to draw, 1 row fewer for cash users.
- **If you say no:** A user can pick Cash and an account at the same time.
- **Touches a locked decision:** No
- **Already drawn in the Dropped section:** Partly. Boards: S2-Add-Expense, S2b-Add-Expense-Wallet (Paused zone). How to bring it back: The paused Add page shows "Which card" only under the way chips. Use it as the pattern for the reveal.

### Q15 · D2-3
- **Screens:** F2-15 · Money in chosen: the same page with fewer fields (dark and light)
- **What it shows today:** F2-15 shows "Money in chosen" with fewer fields. The Refund type is not drawn.
- **Question:** Draw Refund in the same cross-fade, with the category kept?
- **My recommendation:** Yes. Without it a developer guesses the fields.
- **If you say yes:** 1 more state, 0 screens.
- **If you say no:** Refund fields are guessed.
- **Touches a locked decision:** No
- **Already drawn in the Dropped section:** No older design found.

### Q16 · D2-4
- **Screens:** F2-3 · 2 It repeats (dark and light); F7-2 · Add a recurring bill (dark and light)
- **What it shows today:** Both Add expense (F2-3) and Add recurring bill (F7-2) can make something repeat. They ask different things.
- **Question:** On Add expense ask only the rhythm and the end; keep autopay and due date on the recurring bill form?
- **My recommendation:** Yes. Two forms for one idea drift apart.
- **If you say yes:** 0 cost.
- **If you say no:** Two forms ask different questions for the same thing.
- **Touches a locked decision:** Locked D3: recurring has no "every week" or end date; it ends after N payments or never (later extended to every N days, weeks or months)
- **Already drawn in the Dropped section:** Partly. Boards: S2-Add-Expense (Paused zone). How to bring it back: The paused Add page has a "Repeats: once / every week / every month / every year" row. Older design; the repeat end choices are not drawn there.

### Q17 · D2-5
- **Screens:** F2-11 · 2 The save failed (dark and light)
- **What it shows today:** F2-11 shows "Couldn't save. Try again." It is drawn as a message that goes away after 6 seconds.
- **Question:** Keep the message until the next tap or edit?
- **My recommendation:** Yes. A save failure is easy to miss after 6 seconds, and the typed data is still on screen.
- **If you say yes:** 0 cost.
- **If you say no:** Easy to miss, and the person may think it saved.
- **Touches a locked decision:** No
- **Already drawn in the Dropped section:** Yes. Boards: L15-Save-Failed, W4-Add-Failed (Dropped zone). How to bring it back: These boards draw it as a message that stays ("Everything you typed is still here", Try again, Copy the details) and the sheet never closes. Reuse that.

### Q18 · D2-6
- **Screens:** F2-1b · 1 The amount is a sum (dark and light); F2-9 · 1 Caught on the way in (dark and light)
- **What it shows today:** F2-1b shows the amount as a sum (like 1,250 + 300). If you leave it unfinished ("1,250 +"), nothing says it is incomplete.
- **Question:** Show the error "Finish the sum. It ends with +."?
- **My recommendation:** Yes. Otherwise "1,250 +" is silently ambiguous.
- **If you say yes:** 1 more state, about 6 words.
- **If you say no:** The unfinished sum may be saved as 1,250.
- **Touches a locked decision:** No
- **Already drawn in the Dropped section:** Partly. Boards: L6-Add-Invalid (Dropped zone). How to bring it back: It draws the error pattern for a missing amount, not for an unfinished sum. Reuse the pattern, write the new line.

### Q19 · D2-7
- **Screens:** F2-13 · Add · suggestions, category (dark only); F2-2 · 1 Add expense, everything on one page (dark and light)
- **What it shows today:** The quick "New category" form asks "Where it sits" and a limit.
- **Question:** Drop those two rows? Edit them later on the category page (F5-4).
- **My recommendation:** Yes. Creating a category in the middle of adding an expense should be fast.
- **If you say yes:** 2 rows fewer, 0 taps.
- **If you say no:** A slower create, with fields the user did not need yet.
- **Touches a locked decision:** No
- **Already drawn in the Dropped section:** Partly. Boards: S4d-Categories (Paused zone). How to bring it back: The paused Categories page adds a category with a name only. The same short idea.

### Q20 · D2-8
- **Screens:** F2-14 · Add · suggestions, card or account (dark only); F6-3 · Add a card · credit card (dark and light)
- **What it shows today:** Adding a card from inside Add expense (F2-14) opens a small form. The full Add card page is F6-3.
- **Question:** A: open the full Add card page (Back returns with the card chosen). B: keep a small form with type chips and a name?
- **My recommendation:** A. One form to build and keep right. The "four lead chips" already work.
- **If you say yes:** A: one screen fewer, but the "You already have" list is lost unless F6-3 gets it. B: one more form to keep in step.
- **If you say no:** (B) a second form that can drift.
- **Touches a locked decision:** No
- **Already drawn in the Dropped section:** Partly. Boards: S4b-Add-Card (Paused zone). How to bring it back: The paused Add card page is a full page with the same type choices. It shows how the full page would read.

## Flow 3: Home, every state

### Q21 · D3-1 · START HERE #3
- **Screens:** F3-1 · Home · settled month (dark only); F3-7 · Notifications (dark only); F3-15 · Home, a bill due in 3 days (dark and light)
- **What it shows today:** Decision D7 said Home keeps a panel for limits that need a look, and also the bell page. Today the panel is drawn on no board. Food is over its limit on F3-1, and only the bell shows it.
- **Question:** Drop the Home panel and keep the bell only? This changes your decision D7.
- **My recommendation:** Yes, bell only, and amend D7. Urgent card bills already show on Home (F3-15). One signal is easier to learn than two. But it reverses part of D7, so it is your call.
- **If you say yes:** A missed limit shows only as a dot on the bell. D7 text is changed.
- **If you say no:** One more row to draw on Home (and it repeats the bell).
- **Touches a locked decision:** Locked D7: keep both the Home panel and the notification page
- **Already drawn in the Dropped section:** Yes. Boards: A1-Ledger-Home (Dropped zone). How to bring it back: The older Home draws exactly this panel: "Needs a look, 2 of 6" with Food over (₹100) and Shopping close (₹1,000 left), each with a bar. To keep D7, copy that block under the hero on F3-1.

### Q22 · D3-2
- **Screens:** F3-7 · Notifications (dark only); F3-16 · Home, moved to notifications (dark and light); F3-1 · Home · settled month (dark only)
- **What it shows today:** The bell shows a dot on Home but a "3" badge on F3-16.
- **Question:** Use a dot only, and let a screen reader say "3 need a look"?
- **My recommendation:** Yes, a dot. One style, less to read.
- **If you say yes:** 0 cost.
- **If you say no:** Two styles for one bell.
- **Touches a locked decision:** No
- **Already drawn in the Dropped section:** No older design found.

### Q23 · D3-3
- **Screens:** F3-9 · Home · could not be read (dark only)
- **What it shows today:** F3-9 is Home when the data cannot be read. The Add expense button is still active.
- **Question:** Disable Add expense while the data cannot be read?
- **My recommendation:** Yes. Entries have nowhere safe to be saved, and nothing should be lost silently.
- **If you say yes:** 0 cost.
- **If you say no:** The app must hold entries somewhere and warn again.
- **Touches a locked decision:** No
- **Already drawn in the Dropped section:** Partly. Boards: W5-First-Paint, L2-First-Paint (Dropped zone). How to bring it back: Both draw Home while the month is still loading, and keep Add expense live. That is for loading, not for a failed read, so it argues the other way for that state.

### Q24 · D3-4
- **Screens:** F3-9 · Home · could not be read (dark only)
- **What it shows today:** F3-9 offers only "Try again".
- **Question:** Add a "Restore from backup" link?
- **My recommendation:** Yes. It is the only other way out.
- **If you say yes:** +3 words.
- **If you say no:** If retry keeps failing, the person is stuck.
- **Touches a locked decision:** No
- **Already drawn in the Dropped section:** No older design found.

### Q25 · D3-5 · START HERE #4
- **Screens:** F3-11 · Home · refund and money in (dark only)
- **What it shows today:** F3-11 (a refund and money in) shows these amounts in green.
- **Question:** Drop the green and keep the "+" and the word?
- **My recommendation:** Yes. Your rule: red and green only where good or bad is clear. Money in is a plain fact here.
- **If you say yes:** 0 cost.
- **If you say no:** Colour stays on a plain fact, against your rule.
- **Touches a locked decision:** Owner rule: positive/negative colours only where good and bad are unambiguous
- **Already drawn in the Dropped section:** No older design found.

### Q26 · D3-6
- **Screens:** F3-1 · Home · settled month (dark only); F3-6 · Home · over the limit (dark only); F3-12 · Home · long names and big amounts (dark only); F3-13 · Select month (dark only)
- **What it shows today:** There is no board for Home at 75% of the limit (Close to the limit), none for a past month, and none that checks the header at 200% font.
- **Question:** Draw Home at 75% and Home for a past month now, and the 200% header as a check board?
- **My recommendation:** Yes. Without them the 75% rule (D1) and the header icons (D9) are unproven.
- **If you say yes:** 3 to 4 boards, dark and light.
- **If you say no:** D1 and D9 stay unproven on Home.
- **Touches a locked decision:** Locked D1 (75% is close to the limit) and D9 (net worth icon in the header)
- **Already drawn in the Dropped section:** No older design found.

### Q27 · D3-7
- **Screens:** F3-3 · Home · nothing logged yet (dark only); F4-9 · A month with nothing in it (dark and light); F3-7 · Notifications (dark only)
- **What it shows today:** Bank messages has four names ("Read bank messages", "Add from messages", "Bank messages"...), and limits are sometimes "Category limits".
- **Question:** Use "Bank messages" and "Category limits"?
- **My recommendation:** Yes. Four names for one feature.
- **If you say yes:** +1 word.
- **If you say no:** The four names stay.
- **Touches a locked decision:** No
- **Already drawn in the Dropped section:** No older design found.

### Q28 · D3-8
- **Screens:** F3-13 · Select month (dark only)
- **What it shows today:** The month menu is the only hub on Home. Recurring and Bank messages have no way in from Home.
- **Question:** Add Recurring and Bank messages rows to the month menu?
- **My recommendation:** Yes. Otherwise they are only reachable from Settings.
- **If you say yes:** 2 rows.
- **If you say no:** No way in from Home.
- **Touches a locked decision:** No
- **Already drawn in the Dropped section:** Partly. Boards: A1-Ledger-Home, Home-AfterGap, S5-Click-Paths (Dropped zone). How to bring it back: The Ledger Home has a "More in Budget" row that holds the rest, and S5 maps where each feature went. Use them as the model for the menu rows.

### Q29 · D3-9
- **Screens:** F3-5 · Home · after a gap (dark only)
- **What it shows today:** After a gap in logging, F3-5 now says "Nothing added since 5 Dec". It could also show how much you have logged.
- **Question:** Add the line "₹53,600 left · logged on 3 of 18 days"?
- **My recommendation:** Yes. It states a fact without scolding.
- **If you say yes:** 0 new words (reuses the figures).
- **If you say no:** A plainer line that can read as a scold.
- **Touches a locked decision:** No
- **Already drawn in the Dropped section:** Yes. Boards: Home-AfterGap, L4-After-Gap, W8-After-Gap-Fixed, L18-Summary-Gap (Dropped zone). How to bring it back: These draw the gap state: "Last entry 19 days ago", the limit and pace switched off, and "A gap, not a cheap month". Copy the wording for the new line.

## Flow 4: Read the month

### Q30 · D4-1
- **Screens:** F4-5 · Search everything (dark and light); F4-7 · Search (dark only); F4-1 · Summary (dark and light); F4-2 · One day (dark and light)
- **What it shows today:** "Every entry" (F4-5) and "Search" (F4-7) show the same list in two layouts.
- **Question:** Merge F4-5 into Search, and link Summary and the day page to Search?
- **My recommendation:** Yes. One layout for one job.
- **If you say yes:** 1 screen fewer. Redraw F4-7 with chips, count and average line.
- **If you say no:** Two layouts to maintain.
- **Touches a locked decision:** No
- **Already drawn in the Dropped section:** No older design found.

### Q31 · D4-2
- **Screens:** F4-1 · Summary (dark and light); F4-3 · One category (dark and light); F4-7b · Search, paid with UPI (dark and light); F4-7c · Search, paid with credit card (dark and light)
- **What it shows today:** Four boards show a donut chart that repeats the rows beside it. In light, two slice colours measure 2.0:1 and 2.9:1, below the 3:1 minimum.
- **Question:** Drop all four donuts?
- **My recommendation:** Yes. They fail contrast and repeat the list.
- **If you say yes:** 4 charts fewer, 0 new words.
- **If you say no:** Light slices stay below the contrast rule.
- **Touches a locked decision:** No
- **Already drawn in the Dropped section:** No older design found.

### Q32 · D4-3
- **Screens:** F4-7 · Search (dark only); F4-10 · Search · nothing found (dark and light); F4-5 · Search everything (dark and light)
- **What it shows today:** Search uses three scopes: all months, December only, and the last 6 months.
- **Question:** Search all time by default, and show chips only for filters you set?
- **My recommendation:** Yes. One scope is simpler to understand.
- **If you say yes:** F4-10 loses one chip.
- **If you say no:** Three different scopes remain.
- **Touches a locked decision:** No
- **Already drawn in the Dropped section:** No older design found.

### Q33 · D4-4
- **Screens:** F4-8 · Filter and sort (dark only); F4-5 · Search everything (dark and light)
- **What it shows today:** The filter page has Category, Paid with and more. F4-5's filters have no home on it.
- **Question:** Add "Card or account" and a date range; drop "Over ₹5,000" and "Last 6 months"?
- **My recommendation:** Yes. It covers what people ask, and drops two odd shortcuts.
- **If you say yes:** +2 groups on F4-8.
- **If you say no:** F4-5's filters have nowhere to go.
- **Touches a locked decision:** No
- **Already drawn in the Dropped section:** No older design found.

### Q34 · D4-5
- **Screens:** F4-7b · Search, paid with UPI (dark and light); F4-7c · Search, paid with credit card (dark and light)
- **What it shows today:** Searching by UPI or by credit card shows a breakdown, but the rule for what it splits by is not written.
- **Question:** Break both down by account or card?
- **My recommendation:** Yes. It answers "which card was it" in both.
- **If you say yes:** Redraw F4-7b.
- **If you say no:** The rule stays unstated.
- **Touches a locked decision:** No
- **Already drawn in the Dropped section:** Partly. Boards: L22-Cards (Dropped zone). How to bring it back: The Ledger "Paid with" screen splits spending by card, bank, cash and UPI. Reuse its row layout for the breakdown.

### Q35 · D4-6
- **Screens:** F4-2 · One day (dark and light); F4-1 · Summary (dark and light)
- **What it shows today:** A "See the week" button appears, but no week screen exists in the design or the app.
- **Question:** Remove the button?
- **My recommendation:** Yes. It leads nowhere.
- **If you say yes:** 1 button fewer, 3 words fewer.
- **If you say no:** A dead link.
- **Touches a locked decision:** No
- **Already drawn in the Dropped section:** No older design found.

### Q36 · D4-7
- **Screens:** F4-3 · One category (dark and light); F4-4 · One entry (dark and light)
- **What it shows today:** Two screens are not drawn: a category with no limit and no sub-category (Shopping), and one money-in entry.
- **Question:** Draw F4-3b (Shopping, no limit) and one money-in entry view?
- **My recommendation:** Yes. Both can happen on day one.
- **If you say yes:** 2 boards, dark and light.
- **If you say no:** Developers guess two states.
- **Touches a locked decision:** No
- **Already drawn in the Dropped section:** Partly. Boards: L10-No-Limit (Dropped zone). How to bring it back: It draws a category with no limit (Bills): "No limit is set", three months of history, the four entries and "Set a limit for Bills". Copy it for Shopping. The money-in entry has no older design.

### Q37 · D4-8
- **Screens:** F4-1 · Summary (dark and light); F3-1 · Home · settled month (dark only)
- **What it shows today:** The Summary header (F4-1) is plain, while Home has the coloured block. Some links on Summary (Cash, Groceries) point to boards that do not exist.
- **Question:** Give Summary the same coloured block as Home, and mark the Cash and Groceries links as shared samples?
- **My recommendation:** Yes. One header style.
- **If you say yes:** 0 words.
- **If you say no:** Two hero styles.
- **Touches a locked decision:** No
- **Already drawn in the Dropped section:** Partly. Boards: A1-Ledger-Home, A2-Ledger-Summary (Dropped zone). How to bring it back: A1 has the coloured hero; A2 has a plain header. The pair shows both options side by side.

### Q38 · D4-9
- **Screens:** F4-1 · Summary (dark and light); F4-3 · One category (dark and light); F3-1 · Home · settled month (dark only)
- **What it shows today:** "₹3,069 a day" on Home means the allowance left. "₹1,117 a day" on Summary means the average you spent.
- **Question:** Write "a day so far" on Summary and F4-3?
- **My recommendation:** Yes. One phrase should not mean two things.
- **If you say yes:** +2 words.
- **If you say no:** "A day" means two things.
- **Touches a locked decision:** No
- **Already drawn in the Dropped section:** Yes. Boards: L20-Just-Over (Dropped zone). How to bring it back: It already reads "A day, so far ₹450". Copy that wording.

### Q39 · D4-10
- **Screens:** F4-1 · Summary (dark and light)
- **What it shows today:** The row "Transport and 2 more" has no destination.
- **Question:** Tapping it should open the three rows inline?
- **My recommendation:** Yes. No new screen needed.
- **If you say yes:** 0 cost.
- **If you say no:** A tap that goes nowhere.
- **Touches a locked decision:** No
- **Already drawn in the Dropped section:** No older design found.

### Q40 · D4-11
- **Screens:** F4-1 · Summary (dark and light)
- **What it shows today:** The app has Summary features not drawn on the canvas: a statement-cycle view, the last 6 months, and compare with last month.
- **Question:** Keep them in the app, add one line to the design-vs-app doc, and draw nothing now?
- **My recommendation:** Yes. They are secondary and the app already has them.
- **If you say yes:** 1 doc line.
- **If you say no:** 3 more boards to draw before release.
- **Touches a locked decision:** No
- **Already drawn in the Dropped section:** Partly. Boards: Cards (Dropped zone). How to bring it back: The Ledger Cards board draws the statement-cycle view (calendar month versus statement cycle). Use it if you want to draw that part.

## Flow 5: Limits

### Q41 · D5-2 · START HERE #10
- **Screens:** F5-3 · Below what is spent (dark and light)
- **What it shows today:** F5-3 blocks you with an error ("Enter a limit above ₹20,100") if you set a limit lower than what you already spent.
- **Question:** Warn and allow ("₹20,100 already spent, so this starts over the limit") instead of blocking?
- **My recommendation:** Yes, warn and allow. A limit set late in the month is still useful.
- **If you say yes:** 0 cost.
- **If you say no:** A person cannot set a strict limit late in the month.
- **Touches a locked decision:** No
- **Already drawn in the Dropped section:** Yes. Boards: L21-Limit-Below-Spend, W7-Limit-Below-Spend (Dropped zone). How to bring it back: Both draw it: "A warning, not a refusal", with a choice to apply from this month or from next. Copy the wording and the two options.

### Q42 · D5-1
- **Screens:** F5-1 · All of them (dark and light); F5-2 · Limits · none set yet (dark and light)
- **What it shows today:** On Limits, the row "Transport · usually ₹1,700 · Set ₹1,700" is a button. Today the whole row is the button, and there is no saved state.
- **Question:** Make only the chip save, at once, with a 6-second Undo? (Open inside decision D1.)
- **My recommendation:** Yes. One tap, and Undo covers a mistake.
- **If you say yes:** 1 new board.
- **If you say no:** An extra form step.
- **Touches a locked decision:** Locked D1 (open point: does Set save at once with Undo?)
- **Already drawn in the Dropped section:** Partly. Boards: S1b-Plan (Paused zone). How to bring it back: The paused Plan row shows "Transport · Set ₹2,000" as a one-tap chip. No saved state is drawn.

### Q43 · D5-3
- **Screens:** F5-2 · Limits · none set yet (dark and light)
- **What it shows today:** F5-2 suggests ₹55,000 "last month" for the overall limit. The usual-spend rule (median of the last three months, rounded to ₹1,000) gives ₹53,000.
- **Question:** Use the rule (₹53,000) with the evidence above the button?
- **My recommendation:** Yes. One rule, not two.
- **If you say yes:** Copy change on F5-2.
- **If you say no:** Two rules for the same suggestion.
- **Touches a locked decision:** No
- **Already drawn in the Dropped section:** Partly. Boards: L21-Limit-Below-Spend (Dropped zone). How to bring it back: It offers "Use ₹8,500, your three-month average" with the three months shown, and says it is offered, never pre-filled.

### Q44 · D5-4
- **Screens:** F5-1 · All of them (dark and light); F5-4 · Edit a category (dark and light); F4-3 · One category (dark and light)
- **What it shows today:** Tapping a limit row on Limits opens the create form (F1-2b). F5-4 (edit a category) is not linked, and there is no way to switch a limit off.
- **Question:** Open F5-4 from the rows, with a "No limit" chip and a Delete category text button? F4-3's Edit limit goes there too.
- **My recommendation:** Yes. Turning a limit off should be as easy as turning it on.
- **If you say yes:** +1 chip, +1 text button.
- **If you say no:** Switching a limit off is harder than switching it on.
- **Touches a locked decision:** No
- **Already drawn in the Dropped section:** Partly. Boards: Limit, L9-Over-Ceiling (Dropped zone). How to bring it back: They offer "Raise the limit for this month only" on the category page. The remove path is new.

### Q45 · D5-5
- **Screens:** F5-1 · All of them (dark and light)
- **What it shows today:** F5-1 has seven filter chips, including "With a limit" and "No limit", which repeat the two sections.
- **Question:** Drop those two chips?
- **My recommendation:** Yes. The sections already split the list.
- **If you say yes:** 2 chips fewer.
- **If you say no:** They repeat the sections.
- **Touches a locked decision:** No
- **Already drawn in the Dropped section:** No older design found.

### Q46 · D5-6
- **Screens:** F5-4 · Edit a category (dark and light); F1-2 · A limit for the month (dark and light)
- **What it shows today:** "Every month / This month only" is a choice on the edit form.
- **Question:** Show it on edit only, and make create forms default to every month?
- **My recommendation:** Yes. Create forms stay short.
- **If you say yes:** 0 cost.
- **If you say no:** Create forms grow.
- **Touches a locked decision:** No
- **Already drawn in the Dropped section:** Yes. Boards: Limit, L21-Limit-Below-Spend (Dropped zone). How to bring it back: The Ledger limit boards already say which of the two you are about to change. Reuse that on edit.

### Q47 · D5-7
- **Screens:** F5-1 · All of them (dark and light)
- **What it shows today:** No board shows Limits with a filter that finds nothing, or Limits for a past month.
- **Question:** Draw the empty filter, and have a past month hide the Set button?
- **My recommendation:** Yes. An undefined state otherwise.
- **If you say yes:** 1 board.
- **If you say no:** Undefined state.
- **Touches a locked decision:** No
- **Already drawn in the Dropped section:** No older design found.

## Flow 6: Cards and accounts

### Q48 · D6-3 · START HERE #8
- **Screens:** F6-3 · Add a card · credit card (dark and light); F6-3i · Add a credit card, the whole page (dark and light)
- **What it shows today:** Add card asks for the bill date and limit but not what you owe on it right now.
- **Question:** Add an optional "Owed on this card now" field plus the statement-day note?
- **My recommendation:** Yes. This is the locked default for gaps 1 and 3. Without it the first bill is wrong until it is corrected.
- **If you say yes:** +1 optional field.
- **If you say no:** The locked defaults are not drawn.
- **Touches a locked decision:** Locked defaults for spec gaps 1 and 3 (opening owed, statement day)
- **Already drawn in the Dropped section:** Partly. Boards: Cards (Dropped zone). How to bring it back: The Ledger card page shows "owes ₹17,000" on a row. The field on the form is not drawn.

### Q49 · D6-1
- **Screens:** F6-1 · What paid for the month (dark and light); F6-2 · Manage them (dark and light)
- **What it shows today:** Debit cards and wallets have no home on the "Paid with" screen.
- **Question:** Roll a debit card into its account row, and show wallets as a group only when used?
- **My recommendation:** Yes. Debit entries must appear somewhere.
- **If you say yes:** +1 meta line.
- **If you say no:** Debit entries appear nowhere.
- **Touches a locked decision:** No
- **Already drawn in the Dropped section:** Yes. Boards: L22-Cards, Cards (Dropped zone). How to bring it back: They show "HDFC Salary · Debit · 4 entries" and "Bank account · UPI and net banking" as one row. Copy the layout.

### Q50 · D6-2
- **Screens:** F6-1 · What paid for the month (dark and light); F6-2 · Manage them (dark and light)
- **What it shows today:** UPI is its own section and "Pinned" has no meaning.
- **Question:** Merge UPI into its account row, and make Pinned mean the default "Paid from", set on Edit card?
- **My recommendation:** Yes. Pinned needs a meaning or should go.
- **If you say yes:** 1 section fewer, +1 line on Edit card.
- **If you say no:** Pinned stays undefined.
- **Touches a locked decision:** No
- **Already drawn in the Dropped section:** Yes. Boards: Cards (Dropped zone). How to bring it back: The Ledger card list shows UPI inside the bank account row. Copy it.

### Q51 · D6-4
- **Screens:** F6-3 · Add a card · credit card (dark and light)
- **What it shows today:** Add card has no line about privacy (no card number or login).
- **Question:** Add one privacy line, paid for by cutting three hints elsewhere on the page?
- **My recommendation:** Yes. It builds trust at the moment you enter card details.
- **If you say yes:** Net −15 words.
- **If you say no:** No trust line on the card form.
- **Touches a locked decision:** No
- **Already drawn in the Dropped section:** Partly. Boards: Home-Empty (Dropped zone). How to bring it back: It already says "Nothing here leaves this phone. There is no account and no sign-in." Reuse the sentence.

### Q52 · D6-5
- **Screens:** F6-3c · Add a bank account (dark and light)
- **What it shows today:** The Add bank account form could ask for a type (Savings, Current).
- **Question:** Use the bank name only and no type field?
- **My recommendation:** Yes. Fewer fields.
- **If you say yes:** 1 sub-label fewer.
- **If you say no:** +1 field.
- **Touches a locked decision:** No
- **Already drawn in the Dropped section:** Partly. Boards: S4a-Cards, S4b-Add-Card (Paused zone). How to bring it back: The paused page lists an account as "HDFC 4412 · Bank account", with a bank and name only.

### Q53 · D6-6
- **Screens:** F6-4 · None added yet (dark and light); F2-2 · 1 Add expense, everything on one page (dark and light)
- **What it shows today:** The empty "Paid with" page has four chips and also a button and a caption that open the same form.
- **Question:** Keep the four chips and drop the button and caption?
- **My recommendation:** Yes. Two paths to one form.
- **If you say yes:** 1 control fewer.
- **If you say no:** Two paths.
- **Touches a locked decision:** No
- **Already drawn in the Dropped section:** Yes. Boards: L23-Cards-None (Dropped zone). How to bring it back: It draws the empty "Paid with" with all entries under "Not assigned" and one optional Add button. Compare.

### Q54 · D6-7
- **Screens:** F6-6 · Mark bill as paid (dark and light); F6-6b · Mark paid, part payment (dark and light)
- **What it shows today:** Mark bill as paid early: which amount should the box start with?
- **Question:** Prefill the last closed statement's balance (empty if zero)?
- **My recommendation:** Yes. Prefilling the open cycle (₹9,000) is wrong, since that bill is not issued yet.
- **If you say yes:** The field is empty before the first statement.
- **If you say no:** It prefills the open cycle, which is wrong.
- **Touches a locked decision:** Locked D2: entry dated the day paid; early payment allowed
- **Already drawn in the Dropped section:** No older design found.

### Q55 · D6-8
- **Screens:** F6-7b · Bill part paid (dark and light)
- **What it shows today:** A part-paid bill: when should the reminder ring again?
- **Question:** Ring once on the due day, and show that date?
- **My recommendation:** Yes. No nagging.
- **If you say yes:** 1 line fewer.
- **If you say no:** "Carries on" stays undefined.
- **Touches a locked decision:** Locked D2: one reminder 3 days before; part payment keeps the rest owed
- **Already drawn in the Dropped section:** No older design found.

### Q56 · D6-9
- **Screens:** F6-1 · What paid for the month (dark and light); F6-5 · A card's bill (dark and light); F6-2 · Manage them (dark and light)
- **What it shows today:** One card is named four ways: "Tata Neo", "Tata Neo · HDFC · 4412", "HDFC Regalia" and "Amazon Pay" (both a card and a wallet).
- **Question:** Always write "Name · last 4", and add the bank only when the name lacks it?
- **My recommendation:** Yes. People tell cards apart by the last 4 digits.
- **If you say yes:** +7 characters on bill rows.
- **If you say no:** Four names per card.
- **Touches a locked decision:** No
- **Already drawn in the Dropped section:** Partly. Boards: L22-Cards, Cards (Dropped zone). How to bring it back: They write "Tata Neo card ···· 4417". Same idea, different digits.

### Q57 · D6-10
- **Screens:** F6-3 · Add a card · credit card (dark and light); F6-6 · Mark bill as paid (dark and light); F6-5 · A card's bill (dark and light)
- **What it shows today:** Three states are not drawn: Add card errors (last 4, duplicate, day 1 to 31), a Mark paid amount error, and an overdue bill.
- **Question:** Draw three new boards?
- **My recommendation:** Yes. The errors are guessed otherwise.
- **If you say yes:** 3 boards.
- **If you say no:** Errors are guessed.
- **Touches a locked decision:** No
- **Already drawn in the Dropped section:** Partly. Boards: L6-Add-Invalid, L24-Light-Components (Dropped zone). How to bring it back: The error pattern for a field is drawn. The three states themselves are new.

### Q58 · D6-11
- **Screens:** F6-5 · A card's bill (dark and light); F6-6 · Mark bill as paid (dark and light); F6-7 · Bill paid (dark and light)
- **What it shows today:** Reminder chips: four on Add card (locked), five (with 7 days) on the bill page.
- **Question:** Use four on the bill page too?
- **My recommendation:** Yes. One set of choices.
- **If you say yes:** Users lose the 7-day option on the bill page.
- **If you say no:** Four chips on one page, five on the next.
- **Touches a locked decision:** Locked D2: one reminder 3 days before the due date
- **Already drawn in the Dropped section:** Partly. Boards: S1b-Plan (Paused zone). How to bring it back: The paused Plan draws the five-chip version (On the day, 1, 3, 5, 7 days). That is where the fifth chip came from.

### Q59 · D6-12
- **Screens:** F6-5 · A card's bill (dark and light); F6-7 · Bill paid (dark and light); F6-7b · Bill part paid (dark and light); F6-7c · Bill paid in two payments (dark and light)
- **What it shows today:** The card bill page has two layouts: F6-5 and F6-7 (card name as title, Paid bills) against F6-7b and F6-7c (title "Card bill", Still owed, Payments).
- **Question:** Use one layout with the card name as the title?
- **My recommendation:** Yes. One page to build.
- **If you say yes:** Rework F6-5 and F6-7.
- **If you say no:** Two layouts.
- **Touches a locked decision:** No
- **Already drawn in the Dropped section:** Partly. Boards: Cards (Dropped zone). How to bring it back: The Ledger card page is a third layout (statement cycle). It can serve as the reference for the cycle part.

### Q60 · F6#11
- **Screens:** F6-1 · What paid for the month (dark and light)
- **What it shows today:** F6-1 is headed "Paid this month" but card charges are not paid until the bill is.
- **Question:** Keep the heading? (F6-6 already says bill payments are not spending.)
- **My recommendation:** Yes, keep it. Card charges are spending.
- **If you say yes:** No change.
- **If you say no:** A rename that confuses, since F6-6 explains it.
- **Touches a locked decision:** No
- **Already drawn in the Dropped section:** No older design found.

## Flow 7: What the app enters for you

### Q61 · D7-3 · START HERE #6
- **Screens:** F7-3b · Review: money in (dark and light); F7-3 · From bank messages (dark and light)
- **What it shows today:** The design shows money-in and refunds found in messages (F7-3b). The code that reads messages ignores money in.
- **Question:** Keep the screens, but build refunds as an offer only, never added by itself?
- **My recommendation:** Yes. A refund wrongly added would be a silent error in your totals.
- **If you say yes:** 0 cost.
- **If you say no:** Drop F7-3b and the "Add refund" row for now.
- **Touches a locked decision:** No
- **Already drawn in the Dropped section:** No older design found.

### Q62 · D7-2 · START HERE #7
- **Screens:** F7-5 · Add from messages (dark and light)
- **What it shows today:** In the bulk "Add from messages" list, 37 recognised payments are ticked already.
- **Question:** Keep them ticked with "Select none" and a 6-second Undo?
- **My recommendation:** Yes. 37 taps would defeat the feature. Undo and Select none cover a mistake.
- **If you say yes:** 0 cost.
- **If you say no:** 37 taps to add 37 payments.
- **Touches a locked decision:** No
- **Already drawn in the Dropped section:** Partly. Boards: S4c-Bank-Messages (Paused zone). How to bring it back: The paused page asks Add or Skip on every single message ("Nothing is added until you tap Add"). It is the opposite choice, one tap each.

### Q63 · D7-1
- **Screens:** F7-1 · Recurring, the list (dark and light); F7-2 · Add a recurring bill (dark and light)
- **What it shows today:** Recurring bills that debit themselves (autopay) do not need Mark paid. Others do. The Add recurring form has no way to say which.
- **Question:** Add a "Debits itself" chip, and a Mark paid button on rows that do not?
- **My recommendation:** Yes. Without it the app cannot tell which bills need your attention.
- **If you say yes:** +1 chip, +1 button.
- **If you say no:** No control for autopay.
- **Touches a locked decision:** No
- **Already drawn in the Dropped section:** Partly. Boards: S1b-Plan, S3-Add-Bill (Paused zone). How to bring it back: S1b shows "HDFC autopay" as text on a row. S3 is a bare form with name and amount.

### Q64 · D7-4
- **Screens:** F7-3e · Not an expense, then ignore (dark and light); F7-5e · Not an expense filter (dark and light)
- **What it shows today:** "Ignore this sender" is a chip that names a code, not what happens.
- **Question:** Label it "All HDFC messages" next to "This payee only", keeping payee-only selected?
- **My recommendation:** Yes. It says what the choice costs.
- **If you say yes:** +2 words.
- **If you say no:** A hidden cost.
- **Touches a locked decision:** No
- **Already drawn in the Dropped section:** No older design found.

### Q65 · D7-5
- **Screens:** F7-5c · Review one payment (dark and light); F7-3 · From bank messages (dark and light)
- **What it shows today:** F7-5c (review one payment) repeats F7-3.
- **Question:** Merge F7-5c into F7-3, showing "1 of 6"?
- **My recommendation:** Yes. Duplicate boards.
- **If you say yes:** 1 screen fewer.
- **If you say no:** Duplicate boards.
- **Touches a locked decision:** No
- **Already drawn in the Dropped section:** No older design found.

### Q66 · D7-6
- **Screens:** F7-1 · Recurring, the list (dark and light); F7-2 · Add a recurring bill (dark and light); F7-7 · Merchant rules (dark and light)
- **What it shows today:** Boards are missing for: Another rhythm, Amount varies, Skip this month, change or forget a payee, add a shop rule.
- **Question:** Draw Another rhythm and Amount varies now; the rest later?
- **My recommendation:** Yes. Each closes a gap in the written spec.
- **If you say yes:** +2 boards now, +3 later.
- **If you say no:** Spec gaps 6 and 7 stay undrawn.
- **Touches a locked decision:** No
- **Already drawn in the Dropped section:** No older design found.

### Q67 · D7-7
- **Screens:** F7-5e · Not an expense filter (dark and light)
- **What it shows today:** The Not-an-expense filter has a bare "Add" button for transfers and ATM cash.
- **Question:** Label them "Add transfer" and "Add cash"?
- **My recommendation:** Yes. It says what is being added.
- **If you say yes:** +2 words.
- **If you say no:** Unclear action.
- **Touches a locked decision:** No
- **Already drawn in the Dropped section:** No older design found.

### Q68 · D7-8
- **Screens:** F7-5 · Add from messages (dark and light); F7-5e · Not an expense filter (dark and light); F10-11 · 4 Bank messages (dark and light)
- **What it shows today:** Four "Not an expense" items sit in the review. The counts disagree (6 need a look).
- **Question:** Keep those four out of the "6 need a look" count, and count them under "Waiting for you"?
- **My recommendation:** Yes. The counts then agree.
- **If you say yes:** 0 cost.
- **If you say no:** Counts contradict each other.
- **Touches a locked decision:** No
- **Already drawn in the Dropped section:** No older design found.

### Q69 · D7-9
- **Screens:** F7-1 · Recurring, the list (dark and light); F6-1 · What paid for the month (dark and light); F7-0b · Way in 2: Paid with (dark and light)
- **What it shows today:** Recurring bills are called "Every month", "Recurring" and "recurring bills".
- **Question:** Call them "Recurring" everywhere?
- **My recommendation:** Yes. One name.
- **If you say yes:** 0 words (a rename).
- **If you say no:** Three names.
- **Touches a locked decision:** Locked D6 wording: the door stays "Paid with"
- **Already drawn in the Dropped section:** Partly. Boards: S1b-Plan (Paused zone). How to bring it back: Uses "Every month" as the heading. It is the origin of that name.

### Q70 · D7-10
- **Screens:** F10-11 · 4 Bank messages (dark and light); F7-5e · Not an expense filter (dark and light); F7-7 · Merchant rules (dark and light)
- **What it shows today:** Ignored senders and learned payees are listed in Settings and on F7 pages.
- **Question:** Settings shows counts; the F7 pages hold the full lists?
- **My recommendation:** Yes. One owner for each list.
- **If you say yes:** 0 cost.
- **If you say no:** Two owners.
- **Touches a locked decision:** No
- **Already drawn in the Dropped section:** No older design found.

## Flow 8: Repair

### Q71 · D8-1 · START HERE #5
- **Screens:** F8-2 · Delete an entry (dark and light); F4-4 · One entry (dark and light); F10-8f · 6 Delete a card, confirm (dark and light)
- **What it shows today:** Deleting one entry opens a confirm (a sheet on F8-2). Card delete uses a page (F10-8f). The entry can already be undone twice.
- **Question:** A: delete at once with a 6-second Undo toast naming the entry. B: keep the preview, as a full page.
- **My recommendation:** A. Undo beats a confirm (and it is what the app does).
- **If you say yes:** A: 1 screen fewer, 1 tap fewer. B: 1 more tap on every delete, and F8-2 becomes a page.
- **If you say no:** (B) as left.
- **Touches a locked decision:** Owner rule: every delete is undoable; toast 6 seconds
- **Already drawn in the Dropped section:** Partly. Boards: Saved, L8-Saved (Dropped zone). How to bring it back: They draw the Undo bar after an action. A delete version of it is new.

### Q72 · D8-2
- **Screens:** F8-4 · The month turned over (dark and light); F3-15 · Home, a bill due in 3 days (dark and light)
- **What it shows today:** On the first day of a new month, F8-4 shows last month's card bill row. D6 says a bill shows on Home only 3 days before it is due.
- **Question:** Keep that row on this page only, and hide it once paid?
- **My recommendation:** Yes. Add the exception to the D6 text. It goes away at the first entry, and last month's card total would otherwise be hidden on the day it closes.
- **If you say yes:** +1 rule line.
- **If you say no:** The open bill is invisible on day 1.
- **Touches a locked decision:** Locked D6: a bill shows on Home only 3 days before due, once
- **Already drawn in the Dropped section:** No older design found.

### Q73 · D8-3
- **Screens:** F8-2 · Delete an entry (dark and light); F8-5 · Export expenses (dark and light)
- **What it shows today:** The delete boards promise "7 days in Trash". There is no Trash list for entries, only for notes and cards.
- **Question:** Say only "Undo for 6 seconds" until a Trash list exists?
- **My recommendation:** Yes. Do not promise a restore screen that does not exist.
- **If you say yes:** 4 words fewer. Trash stays 7 days.
- **If you say no:** A promise with no restore screen.
- **Touches a locked decision:** No
- **Already drawn in the Dropped section:** No older design found.

### Q74 · D8-4
- **Screens:** F8-1 · Edit an entry (dark and light); F4-4 · One entry (dark and light)
- **What it shows today:** Edit an entry has no day, account or notes. Add and the entry page have them.
- **Question:** Give Edit the same Day, Paid from and Notes as Add?
- **My recommendation:** Yes. Edit cannot fix a wrong day otherwise.
- **If you say yes:** +2 rows.
- **If you say no:** Edit cannot fix a wrong day.
- **Touches a locked decision:** No
- **Already drawn in the Dropped section:** Partly. Boards: Add (Dropped zone). How to bring it back: The Ledger Add sheet shows the day and card chips in one place. Same fields.

### Q75 · D8-5
- **Screens:** F8-5 · Export expenses (dark and light); F10-10 · 3 Backup and export (dark and light); F4-1 · Summary (dark and light)
- **What it shows today:** Export CSV links nowhere, has no done or failed state, and nothing opens it.
- **Question:** Draw the results (saved, failed, no entries) and add a way in from Backup and Summary?
- **My recommendation:** Yes. It is a dead end today.
- **If you say yes:** 1 board pair, 2 rows elsewhere.
- **If you say no:** A dead end.
- **Touches a locked decision:** No
- **Already drawn in the Dropped section:** Yes. Boards: S4e-Backup (Paused zone). How to bring it back: It already draws "Export a spreadsheet (CSV)" as a row on the Backup page. Copy the row; draw the results.

### Q76 · D8-6
- **Screens:** F8-4 · The month turned over (dark and light)
- **What it shows today:** The spec says the "Waiting" note shows until the first entry "or dismissed". No dismiss exists.
- **Question:** Drop "or dismissed"?
- **My recommendation:** Yes. A control nobody drew.
- **If you say yes:** 3 words fewer.
- **If you say no:** A control that is never drawn.
- **Touches a locked decision:** No
- **Already drawn in the Dropped section:** No older design found.

### Q77 · D8-7
- **Screens:** F8-4 · The month turned over (dark and light); F8-3 · The undo failed (dark and light)
- **What it shows today:** F8-4 shows "Last month ₹2,700 under its limit" and a separate "Look back at last month" row. F8-3 only draws a failed Add undo.
- **Question:** Merge those two lines (the first becomes the link), and add a second failed-undo message ("Couldn't bring Nykaa back.")?
- **My recommendation:** Yes to both. Less repetition; the second failure needs words.
- **If you say yes:** 1 row fewer, 1 doc line.
- **If you say no:** A repeat stays; the second failure is unwritten.
- **Touches a locked decision:** No
- **Already drawn in the Dropped section:** Partly. Boards: L16-Undo-Failed (Dropped zone). How to bring it back: It draws the failed-undo message for an Add ("Could not undo it. The entry is still there", Try again). Copy its wording for a delete.

## Flow 9: Themes

### Q78 · D9-1
- **Screens:** F9-1 · Graphite dark (dark only); F9-2 · Graphite light (dark only); F9-3 · Marigold dark (dark only); F9-4 · Marigold light (dark only); F9-5 · Aurora light (dark only); F3-1 · Home · settled month (dark only)
- **What it shows today:** The five theme boards show the Summary body (tiles, Jump to chips) under the Home header. No other board draws that screen.
- **Question:** Show F3-1's entry list under the same header in every theme?
- **My recommendation:** Yes. Judge themes on the real Home.
- **If you say yes:** Rebuild 5 boards.
- **If you say no:** Summary content sits under Home's header.
- **Touches a locked decision:** No
- **Already drawn in the Dropped section:** Partly. Boards: Light-Home, L11-Light-Home (Dropped zone). How to bring it back: Aurora light Home is already drawn with the entries list.

### Q79 · D9-2
- **Screens:** F9-7 · Colour options (dark and light)
- **What it shows today:** F9-7 is a design-notes board ("Retire", "Avoid", "The one you disliked") sitting in the user flow.
- **Question:** Move it to the design-notes lane and remove its Back arrow?
- **My recommendation:** Yes. F9-8 is the only app screen.
- **If you say yes:** 0 cost.
- **If you say no:** A design board in the user flow.
- **Touches a locked decision:** No
- **Already drawn in the Dropped section:** No older design found.

### Q80 · D9-3
- **Screens:** F9-7 · Colour options (dark and light); F9-8 · Settings, Appearance with header colour (dark and light)
- **What it shows today:** F9-7 tags Ink blue "Chosen". F9-8 lists "Theme default" first.
- **Question:** Each theme keeps its own header colour, and remove "Chosen"?
- **My recommendation:** Yes. Otherwise Marigold's brown header disappears.
- **If you say yes:** 1 word fewer.
- **If you say no:** Ink blue everywhere.
- **Touches a locked decision:** No
- **Already drawn in the Dropped section:** No older design found.

### Q81 · D9-4
- **Screens:** F9-7 · Colour options (dark and light); F9-8 · Settings, Appearance with header colour (dark and light)
- **What it shows today:** Header colours include Pine green and Emerald (inside the green the system avoids), and four close navies, shown as boxed tiles.
- **Question:** Offer Theme default, Ink blue, Slate blue, Indigo and Charcoal as chips?
- **My recommendation:** Yes. Fewer, clearly different choices. Green is kept for good/bad.
- **If you say yes:** P1-1b goes from 7 colours to 4.
- **If you say no:** Two greens stay in the band the system avoids.
- **Touches a locked decision:** Owner rule: positive/negative colours are the only green/red meaning
- **Already drawn in the Dropped section:** No older design found.

### Q82 · D9-5
- **Screens:** F3-1 · Home · settled month (dark only); F9-3 · Marigold dark (dark only)
- **What it shows today:** In light themes the "Close to the limit" bar colour is hard to tell from the normal one (1.2:1).
- **Question:** Leave it? The four quarters and the words already show it.
- **My recommendation:** Yes, leave it. A new colour is not needed.
- **If you say yes:** 0 cost.
- **If you say no:** A new colour token.
- **Touches a locked decision:** Locked D1: bars are four equal quarters, close from 75%
- **Already drawn in the Dropped section:** No older design found.

### Q83 · D9-6
- **Screens:** F9-6 · The parts, in light (dark only)
- **What it shows today:** F9-6 "Every component" has no error line under the invalid amount, and no dark twin.
- **Question:** Keep it light only, and add the warning icon and one line?
- **My recommendation:** Yes. The dark values are in code and tests.
- **If you say yes:** +1 line.
- **If you say no:** A dark twin to draw.
- **Touches a locked decision:** No
- **Already drawn in the Dropped section:** Yes. Boards: L24-Light-Components (Dropped zone). How to bring it back: It already shows a field caught wrong, with the words "Please enter an amount more than 0." Copy the pattern.

### Q84 · D9-7
- **Screens:** F9-8 · Settings, Appearance with header colour (dark and light)
- **What it shows today:** The Undo toast after changing a theme or header colour is drawn nowhere.
- **Question:** Add one doc line and no board?
- **My recommendation:** Yes. The toast pattern is fixed.
- **If you say yes:** 1 doc line.
- **If you say no:** +1 board.
- **Touches a locked decision:** No
- **Already drawn in the Dropped section:** No older design found.

## Flow 10: Settings

### Q85 · D10-3 · START HERE #9
- **Screens:** F10-10 · 3 Backup and export (dark and light)
- **What it shows today:** Backup asks for two passphrase fields on every save. The app can also make a plain file.
- **Question:** Plain backup in one tap by default, passphrase optional?
- **My recommendation:** Yes. Two required fields on every save would be skipped.
- **If you say yes:** A plain file can be read by anyone holding it.
- **If you say no:** Two required fields on every save.
- **Touches a locked decision:** No
- **Already drawn in the Dropped section:** Partly. Boards: S4e-Backup (Paused zone). How to bring it back: It draws Back up now with no passphrase fields. Same one-tap idea.

### Q86 · D10-1
- **Screens:** F10-9a · 1 Settings (dark and light)
- **What it shows today:** Settings lists a Numbers row (Indian or International grouping). It is not a link and has no board.
- **Question:** Draw the Numbers page?
- **My recommendation:** Yes. The app has the page.
- **If you say yes:** 1 board.
- **If you say no:** A dead row, or drop it.
- **Touches a locked decision:** No
- **Already drawn in the Dropped section:** No older design found.

### Q87 · D10-2
- **Screens:** F10-9a · 1 Settings (dark and light)
- **What it shows today:** Settings has no Privacy row (Lock Calc, hide in recent apps). The app has it.
- **Question:** Add a Privacy row?
- **My recommendation:** Yes. It answers who can open Calc.
- **If you say yes:** 1 row.
- **If you say no:** An app feature with no design.
- **Touches a locked decision:** No
- **Already drawn in the Dropped section:** No older design found.

### Q88 · D10-4
- **Screens:** F10-10 · 3 Backup and export (dark and light)
- **What it shows today:** Restore replaces what is on the phone and has no Undo.
- **Question:** Make a safety copy first and offer Undo for 7 days?
- **My recommendation:** Yes. Every delete should be undoable.
- **If you say yes:** 1 line, a bit of storage.
- **If you say no:** A gap in "every delete is undoable".
- **Touches a locked decision:** Owner rule: every delete is undoable
- **Already drawn in the Dropped section:** No older design found.

### Q89 · D10-5
- **Screens:** F10-11 · 4 Bank messages (dark and light)
- **What it shows today:** Deleting captured messages says "cannot be undone".
- **Question:** Show a 6-second Undo, then erase?
- **My recommendation:** Yes. It fits the rule.
- **If you say yes:** 1 board.
- **If you say no:** Breaks the rule.
- **Touches a locked decision:** Owner rule: every delete is undoable
- **Already drawn in the Dropped section:** No older design found.

### Q90 · D10-6
- **Screens:** F10-9 · 2 Reminders (dark and light)
- **What it shows today:** The reminder settings open as a sheet in the app, and "Not checked" cannot be cleared.
- **Question:** Make it a full page with the four settings and a test reminder?
- **My recommendation:** Yes. It follows your page rule and proves reminders work.
- **If you say yes:** 1 board.
- **If you say no:** A sheet, against the rule.
- **Touches a locked decision:** Owner rule of 13 Dec: tasks and forms are full pages, not bottom sheets
- **Already drawn in the Dropped section:** Partly. Boards: S4-Settings (Paused zone). How to bring it back: It draws a simple Reminders-at row (8:00, 9:00, 10:00). The four settings and the test are new.

### Q91 · D10-7
- **Screens:** F10-11 · 4 Bank messages (dark and light)
- **What it shows today:** Learned payees have no tap target. A wrongly learned category cannot be changed.
- **Question:** Add a payee page to change the category or forget it?
- **My recommendation:** Yes. A wrong guess otherwise repeats forever.
- **If you say yes:** 1 board.
- **If you say no:** A wrong payee cannot be fixed.
- **Touches a locked decision:** No
- **Already drawn in the Dropped section:** No older design found.

### Q92 · D10-8
- **Screens:** F10-11 · 4 Bank messages (dark and light)
- **What it shows today:** Auto-add is selected nowhere on the boards, and its "switched itself off after 2 of 10 undone" notice is not drawn.
- **Question:** Draw the Auto-add states?
- **My recommendation:** Yes. Auto-add must show its Undo and its auto-off rule before anyone picks it.
- **If you say yes:** 2 boards.
- **If you say no:** An undrawn mode.
- **Touches a locked decision:** No
- **Already drawn in the Dropped section:** No older design found.

### Q93 · D10-9
- **Screens:** F10-10 · 3 Backup and export (dark and light)
- **What it shows today:** Weekly backup is on by default. The screen does not say the file is unlocked or lives on the phone.
- **Question:** Say "not locked" and "copy it elsewhere too"?
- **My recommendation:** Yes. It stops a false sense of safety.
- **If you say yes:** +6 words.
- **If you say no:** False sense of safety.
- **Touches a locked decision:** No
- **Already drawn in the Dropped section:** No older design found.

### Q94 · D10-10
- **Screens:** F10-9z · 0 Way in: the gear on Calculate (dark and light); F3-13 · Select month (dark only); F10-9a · 1 Settings (dark and light)
- **What it shows today:** Settings opens only from the Calculate gear. Budget never links to it.
- **Question:** Add a Settings row to the Budget month menu?
- **My recommendation:** Yes. It saves 3 taps.
- **If you say yes:** +1 row.
- **If you say no:** Settings only from Calculate.
- **Touches a locked decision:** No
- **Already drawn in the Dropped section:** Partly. Boards: A1-Ledger-Home, Home-AfterGap, S5-Click-Paths (Dropped zone). How to bring it back: The Ledger "More in Budget" row is the model; S5 shows the click paths.

### Q95 · F10-9#3
- **Screens:** F10-9 · 2 Reminders (dark and light)
- **What it shows today:** Reminders: the quiet-hours switch off state, and the note "09:00 is inside quiet hours", are not drawn.
- **Question:** Draw both?
- **My recommendation:** Yes. The app has the note.
- **If you say yes:** 2 boards.
- **If you say no:** Two undrawn states.
- **Touches a locked decision:** No
- **Already drawn in the Dropped section:** No older design found.

### Q96 · F10-10#7
- **Screens:** F10-10 · 3 Backup and export (dark and light)
- **What it shows today:** Backup: first use ("Never"), weekly off, wrong passphrase, restore done and failed are not drawn.
- **Question:** Draw first use and wrong passphrase; keep the others as notes?
- **My recommendation:** Yes. Those two are reachable on day one.
- **If you say yes:** 2 boards.
- **If you say no:** Undrawn states.
- **Touches a locked decision:** No
- **Already drawn in the Dropped section:** No older design found.

## Flow 11: Net worth

### Q97 · D11-1
- **Screens:** F11-3 · Net worth (dark and light); F11-3b · Net worth, amounts hidden (dark and light); F11-3d · Net worth, after Remove (Undo) (dark and light); F11-3f · Net worth, went down (dark and light)
- **What it shows today:** While values are old, Net worth shows Update. There is no Add.
- **Question:** Put "Add to net worth" as a text button under Update?
- **My recommendation:** Yes. A header + would add an icon.
- **If you say yes:** +1 line.
- **If you say no:** No Add.
- **Touches a locked decision:** Locked D9: Net worth opens from a small trend icon in the Budget header
- **Already drawn in the Dropped section:** No older design found.

### Q98 · D11-2
- **Screens:** F11-1 · Net worth, first visit (dark and light); F11-3 · Net worth (dark and light)
- **What it shows today:** If you only have automatic card bills, Net worth shows an almost empty page.
- **Question:** Show F11-1 (first visit) until the first hand-added item?
- **My recommendation:** Yes. It guides the first add.
- **If you say yes:** +1 rule.
- **If you say no:** An empty-looking page.
- **Touches a locked decision:** No
- **Already drawn in the Dropped section:** No older design found.

### Q99 · D11-3
- **Screens:** F11-3 · Net worth (dark and light); F11-3b · Net worth, amounts hidden (dark and light)
- **What it shows today:** Net worth can hide amounts with an eye toggle.
- **Question:** Open with amounts shown, and never save the hidden choice?
- **My recommendation:** Yes. Hidden by default costs a tap every visit.
- **If you say yes:** 0 cost.
- **If you say no:** An extra tap each visit.
- **Touches a locked decision:** No
- **Already drawn in the Dropped section:** No older design found.

### Q100 · D11-4
- **Screens:** F11-4 · Update values (dark and light); F11-2 · Add to net worth (dark and light)
- **What it shows today:** A paid-off loan cannot be set to ₹0.
- **Question:** Allow ₹0 on Update only (Add stays above ₹0)?
- **My recommendation:** Yes. The loan can then be closed.
- **If you say yes:** 0 cost.
- **If you say no:** The loan cannot be closed except by Remove.
- **Touches a locked decision:** No
- **Already drawn in the Dropped section:** No older design found.

### Q101 · D11-5
- **Screens:** F11-2 · Add to net worth (dark and light); F11-6 · Edit name or type (dark and light)
- **What it shows today:** Owe types (home loan, car loan...).
- **Question:** Store them as a loanType field, not new kinds?
- **My recommendation:** Yes. No backup change.
- **If you say yes:** No version bump.
- **If you say no:** A backup migration.
- **Touches a locked decision:** No
- **Already drawn in the Dropped section:** No older design found.

### Q102 · D11-6
- **Screens:** F11-3 · Net worth (dark and light); F11-3b · Net worth, amounts hidden (dark and light); F11-3c · Net worth, owing more than owning (dark and light); F11-3d · Net worth, after Remove (Undo) (dark and light); F11-3e · Net worth, after saving values (dark and light); F11-3f · Net worth, went down (dark and light)
- **What it shows today:** The change line under the total ignores card bills but sits under a total that includes them.
- **Question:** Say "+₹62,000 in holdings since the last update, 12 Dec"?
- **My recommendation:** Yes. The line then matches what it measures.
- **If you say yes:** +2 words on 6 boards.
- **If you say no:** The line contradicts the total.
- **Touches a locked decision:** No
- **Already drawn in the Dropped section:** No older design found.

### Q103 · D11-7
- **Screens:** F11-3e · Net worth, after saving values (dark and light)
- **What it shows today:** F11-3e reads "since" after you save.
- **Question:** Say "at the last update"?
- **My recommendation:** Yes. It would read "since today" otherwise.
- **If you say yes:** 0 words (one word swapped).
- **If you say no:** Reads "since today".
- **Touches a locked decision:** No
- **Already drawn in the Dropped section:** No older design found.

### Q104 · D11-8
- **Screens:** F11-3 · Net worth (dark and light); F11-3e · Net worth, after saving values (dark and light); F11-3f · Net worth, went down (dark and light)
- **What it shows today:** The net worth total is green when above zero while the change can be red.
- **Question:** Show the total in plain ink and colour only the change?
- **My recommendation:** Yes. Your rule: red/green only for clear good or bad. A level is neither.
- **If you say yes:** One colour token on 6 boards.
- **If you say no:** Green on a plain fact.
- **Touches a locked decision:** Owner rule: positive/negative colours only where good and bad are unambiguous
- **Already drawn in the Dropped section:** No older design found.

### Q105 · D11-9
- **Screens:** F11-2b · Add to net worth, errors (dark and light); F11-4b · Update values, could not save (dark and light)
- **What it shows today:** The type picker has no hint on focus, no "Pick a type" error, and the bad row is not marked on F11-4b.
- **Question:** Add those three?
- **My recommendation:** Yes. Errors are otherwise guessed.
- **If you say yes:** About 3 lines.
- **If you say no:** Guessed errors.
- **Touches a locked decision:** No
- **Already drawn in the Dropped section:** No older design found.

### Q106 · D11-10
- **Screens:** F11-7 · Past values (dark and light)
- **What it shows today:** Past values show "Tap a value to correct it" and chevrons, but no edit page exists.
- **Question:** Make past values read only (one bar per month)?
- **My recommendation:** Yes. No tap that goes nowhere.
- **If you say yes:** 1 line fewer.
- **If you say no:** A tap that goes nowhere.
- **Touches a locked decision:** No
- **Already drawn in the Dropped section:** No older design found.

### Q107 · F11-4#date
- **Screens:** F11-4 · Update values (dark and light)
- **What it shows today:** After picking a past date on Update values, the intro line could mention that date.
- **Question:** Let the intro take the date?
- **My recommendation:** Yes. It is free.
- **If you say yes:** 0 lines.
- **If you say no:** An intro that no longer matches.
- **Touches a locked decision:** No
- **Already drawn in the Dropped section:** No older design found.

### Q108 · F11#old
- **Screens:** F11-3 · Net worth (dark and light); F11-4 · Update values (dark and light)
- **What it shows today:** A value is called "old" after one month, the same for every type.
- **Question:** Keep one rule for all types and revisit after real use?
- **My recommendation:** Yes. Simplest to explain.
- **If you say yes:** 0 cost.
- **If you say no:** Per-type rules cost more.
- **Touches a locked decision:** No
- **Already drawn in the Dropped section:** No older design found.

### Q109 · F11-3#7
- **Screens:** F11-3 · Net worth (dark and light)
- **What it shows today:** A card bill you typed yourself ("Card due") has no row on F11-3.
- **Question:** Draw one variant row, marked "typed by you" with the double-count note?
- **My recommendation:** Yes. Otherwise the same bill may be counted twice.
- **If you say yes:** +1 row.
- **If you say no:** A silent double count.
- **Touches a locked decision:** No
- **Already drawn in the Dropped section:** No older design found.

### Q110 · F11#9
- **Screens:** F11-4 · Update values (dark and light)
- **What it shows today:** When you save, unchanged rows become "checked today", so old values lose "old" without a look. (Raised once, no change proposed.)
- **Question:** Leave as is?
- **My recommendation:** Yes, leave it. You marked it as a question only.
- **If you say yes:** 0 cost.
- **If you say no:** Per-row confirmation costs taps.
- **Touches a locked decision:** Locked: question only, raised once
- **Already drawn in the Dropped section:** No older design found.

## What Prompt B changed on 16 Dec

Run B-2026-12-16-1 applied 25 items (AP1 to AP25) in canvas publish 34. A second run (B-2026-12-16-2) put the board id at the start of every title and a ● in front of the 169 boards that the first run changed. To find a change, look for the ● in the board title, then the section named under "Where to look".

Each board below has a dark and a light twin and both were changed.

### 1. Pop-up forms became full pages (AP1)
- **Boards:** F1-2, F1-2b, F5-3, F2-2, F2-13 (dark and light)
- **Before:** These five forms slid up over the old screen as a sheet, with a cross at top right, a dimmed screen behind, and a button floating at the bottom.
- **Now:** Each is now a full page: Back at top left, no cross, no dimmed screen behind, the main button fixed at the bottom while the body scrolls. F2-3, F2-9, F2-11 and F2-15 share the F2-2 form and were listed for you to confirm.
- **Where to look:** Flow 1 (F1-2, F1-2b), Flow 5 (F5-3), Flow 2 (F2-2, F2-13). Look for ● in the title.
- **How to undo:** Copy each board's @v1 version from the Older versions lane (F1-2-Set-Limit-Light@v1, F1-2b-Limit-One-Category-Light@v1, F5-3-Limit-Below-Spend-Light@v1, F2-2-One-Page@v1, F2-13-Suggest-Category-Light@v1, and their dark twins).
- **Status:** REVERT IN PROGRESS. You asked on 17 Dec to revert it. The changelog has no C-2026-12-17-1 line yet, so the revert is not published. Until it is, the canvas still shows the pages.

### 2. Three promise lines on the bank-message explainer (AP2)
- **Boards:** F7-6 (dark and light)
- **Before:** "Not now, I will type them", "Only bank senders", and a tile "You decide / Each one needs a tap".
- **Now:** "Not now", "Bank-style senders only", and the tile "You choose / Review each one first".
- **Where to look:** Flow 7, F7-6 (Capture bank messages: explainer).
- **How to undo:** Repo copy docs/budget/canvas-versions/F7-6-Capture-Explainer-Light@v1.dc.html and its dark twin.
- **Status:** Applied on 16 Dec (run B-2026-12-16-1, canvas publish 34). Look for the ● in the board title.

### 3. Home header wording: "Spent" and "Day N of 31" (AP3)
- **Boards:** F1-4, F2-12, F3-1, F3-3, F3-4, F3-5, F3-6, F3-8, F3-10, F3-11, F3-12, F3-15, F3-16, F4-0, F8-3, F8-4, F9-1, F9-2, F9-3, F9-4, F9-5, F10-1e (dark and light)
- **Before:** The label said "Spent of limit", the day counter said "18 of 31" with no unit, and the sub-line said "₹X left, ₹Y a day for the N days left".
- **Now:** The label says "Spent", the counter says "Day 18 of 31", and the sub-line says "₹X left · ₹Y a day for N days". F3-10 now reads "₹4,200 left · last day of the month".
- **Where to look:** The coloured block at the top of every Home state (about 22 board pairs).
- **How to undo:** Open the Older versions lane on the canvas and copy the board's @v1 version back, or use the repo copy in docs/budget/canvas-versions/ (name ends @v1.dc.html). The whole run can be undone by going back to canvas publish 33.
- **Status:** Applied on 16 Dec (run B-2026-12-16-1, canvas publish 34). Look for the ● in the board title.

### 4. Four header icons on every Home, and no fake bell dot (AP4)
- **Boards:** F3-0, F3-2, F3-8, F3-9, F1-1b, F3-3 (dark and light)
- **Before:** Some Home states had no Net worth icon, and the bell showed a dot even when nothing had been read.
- **Now:** All four header icons show on those states, including Net worth. The bell dot is gone on F3-0, F3-2, F3-3 and F3-9, where no data was read.
- **Where to look:** The top-right of the header on those Home boards.
- **How to undo:** Open the Older versions lane on the canvas and copy the board's @v1 version back, or use the repo copy in docs/budget/canvas-versions/ (name ends @v1.dc.html). The whole run can be undone by going back to canvas publish 33.
- **Status:** Applied on 16 Dec (run B-2026-12-16-1, canvas publish 34). Look for the ● in the board title.

### 5. One "usually" figure for Transport (₹1,700) (AP5)
- **Boards:** F1-2b, F5-1, F5-2 (dark and light)
- **Before:** Transport said "usually ₹1,900" and offered "Set ₹2,000". The usual-spend rule gives ₹1,700.
- **Now:** "usually ₹1,700" and "Set ₹1,700"; the prefilled amount on F1-2b is ₹1,700 and the middle chip matches it. The chart heading is "Transport by month" and the bar reads "Dec so far ₹1,100".
- **Where to look:** F1-2b history and amount; F5-1 and F5-2 "No limit yet" rows.
- **How to undo:** Open the Older versions lane on the canvas and copy the board's @v1 version back, or use the repo copy in docs/budget/canvas-versions/ (name ends @v1.dc.html). The whole run can be undone by going back to canvas publish 33.
- **Status:** Applied on 16 Dec (run B-2026-12-16-1, canvas publish 34). Look for the ● in the board title.

### 6. Appearance page cleaned up (AP6)
- **Boards:** F9-8 (dark and light)
- **Before:** Back went to a design-notes board, "Ink blue" was selected, the light twin showed dark swatches, there were two repeated sentences, and a Done button that went nowhere.
- **Now:** Back goes to Settings (F10-9a), "Follow phone" and "Theme default" are selected on both twins, the light twin shows light swatches, the note reads "Top of Home and Summary.", and the Done button is gone.
- **Where to look:** Flow 9, F9-8 (Settings, Appearance with header colour).
- **How to undo:** Open the Older versions lane on the canvas and copy the board's @v1 version back, or use the repo copy in docs/budget/canvas-versions/ (name ends @v1.dc.html). The whole run can be undone by going back to canvas publish 33.
- **Status:** Applied on 16 Dec (run B-2026-12-16-1, canvas publish 34). Look for the ● in the board title.

### 7. Theme boards use the real themed header (AP7)
- **Boards:** F9-1, F9-2, F9-3, F9-4, F9-5 (dark and light)
- **Before:** Four of the five theme boards had a generic header, and the daily figure read ₹2,850 (wrong for the data).
- **Now:** All five use the themed header kit (icons, month chip, Limit chip, dot) and read ₹3,069 a day (₹39,900 over 13 days).
- **Where to look:** Flow 9, F9-1 to F9-5.
- **How to undo:** Open the Older versions lane on the canvas and copy the board's @v1 version back, or use the repo copy in docs/budget/canvas-versions/ (name ends @v1.dc.html). The whole run can be undone by going back to canvas publish 33.
- **Status:** Applied on 16 Dec (run B-2026-12-16-1, canvas publish 34). Look for the ● in the board title.

### 8. Back buttons and links that lead to the right place (AP8)
- **Boards:** F4-2, F4-4, F4-5, F4-7, F4-7b, F4-7c, F4-9, F4-10, F4-3, F3-3, F8-4, F8-5, F10-10, F10-11, F9-1, F9-2, F9-3, F9-4, F9-5, F9-7 (dark and light)
- **Before:** Several Back arrows went to the wrong board, some light boards linked to dark ones, and some buttons went nowhere (Export row, "Read bank messages", Net worth chip).
- **Now:** Back goes to where you came from (F4-1 for most, F3-1 for Search, F4-7 for no-match). Search results open the entry (F4-4). F4-3's Entries tile opens F4-5. "Read bank messages" opens F7-6. The Tata Neo row on F8-4 opens F6-5. Export row opens F8-5, and F8-5 Back goes to F10-10. "6 need a look" opens F7-5. Month chips open F3-13. Light boards link to light twins.
- **Where to look:** The header and link areas of those boards. Open the prototype and click through.
- **How to undo:** Open the Older versions lane on the canvas and copy the board's @v1 version back, or use the repo copy in docs/budget/canvas-versions/ (name ends @v1.dc.html). The whole run can be undone by going back to canvas publish 33.
- **Status:** Applied on 16 Dec (run B-2026-12-16-1, canvas publish 34). Look for the ● in the board title.

### 9. Net worth buttons that did nothing now go somewhere (AP9)
- **Boards:** F11-3, F11-3b, F11-3c, F11-3d, F11-3e, F11-3f, F11-5, F11-1, F11-6 (dark and light)
- **Before:** Add to net worth, Remove, Save and the starter chips went to nowhere, the eye toggle did not change the page, and light rows opened dark boards.
- **Now:** Add goes to F11-2. Remove goes to F11-3d. The eye switches between F11-3 and F11-3b. Light rows open light boards. Starter chips open F11-2 with the type picked. Save on F11-6 goes to F11-5.
- **Where to look:** Flow 11 footers, headers and starter chips.
- **How to undo:** Open the Older versions lane on the canvas and copy the board's @v1 version back, or use the repo copy in docs/budget/canvas-versions/ (name ends @v1.dc.html). The whole run can be undone by going back to canvas publish 33.
- **Status:** Applied on 16 Dec (run B-2026-12-16-1, canvas publish 34). Look for the ● in the board title.

### 10. Net worth chart drawn honestly (AP10)
- **Boards:** F11-3, F11-3d, F11-3e, F11-3f, F11-3c (dark and light)
- **Before:** Bars started above zero, different boards showed different histories, and the corner radius was 3 px.
- **Now:** Bars start at ₹0 and are scaled to the 6-month peak, with one Jul to Oct history on all boards; top corners are 4 px. F11-3d now reads "Down ₹1,48,000 since July".
- **Where to look:** The bar chart on each F11-3 board.
- **How to undo:** Open the Older versions lane on the canvas and copy the board's @v1 version back, or use the repo copy in docs/budget/canvas-versions/ (name ends @v1.dc.html). The whole run can be undone by going back to canvas publish 33.
- **Status:** Applied on 16 Dec (run B-2026-12-16-1, canvas publish 34). Look for the ● in the board title.

### 11. Undo toast gets its 6-second countdown bar (AP11)
- **Boards:** F7-3e, F7-5f, F3-16 (dark and light)
- **Before:** Some Undo toasts had no countdown bar, and F3-16's Undo sat inside the screen.
- **Now:** Each has a 6-second countdown bar on its lower border. On F3-16 the Undo moves into the bottom bar and both floating buttons lift with it.
- **Where to look:** The toast at the bottom of F7-3e, F7-5f and F3-16.
- **How to undo:** Open the Older versions lane on the canvas and copy the board's @v1 version back, or use the repo copy in docs/budget/canvas-versions/ (name ends @v1.dc.html). The whole run can be undone by going back to canvas publish 33.
- **Status:** Applied on 16 Dec (run B-2026-12-16-1, canvas publish 34). Look for the ● in the board title.

### 12. Empty-state clutter removed (AP12)
- **Boards:** F3-3, F3-5, F4-3, F4-9, F4-10 (dark and light)
- **Before:** F3-3 had an extra Add expense button and sentence, F3-5 listed three empty days and "10 more days", F4-3 showed a donut centre figure and "4 sub-categories", F4-9 and F4-10 had extra sentences.
- **Now:** F3-3 keeps only the floating button. F3-5 has one row "Nothing added since 5 Dec" with two links. The F4-3 extras and the F4-9 and F4-10 sentences are deleted.
- **Where to look:** The empty-state area of those boards.
- **How to undo:** Open the Older versions lane on the canvas and copy the board's @v1 version back, or use the repo copy in docs/budget/canvas-versions/ (name ends @v1.dc.html). The whole run can be undone by going back to canvas publish 33.
- **Status:** Applied on 16 Dec (run B-2026-12-16-1, canvas publish 34). Look for the ● in the board title.

### 13. Recurring and message screens lose repeated lines (AP13)
- **Boards:** F7-2, F7-3c, F7-5, F7-5b, F7-5d, F7-5e, F7-5f, F7-7, F7-7b (dark and light)
- **Before:** Extra lines repeated what the screen already showed ("Next entry", "Counted as", "Added payments leave this list.", "Up to date", "Message says / Calc picks").
- **Now:** Those lines and the strip are deleted; "all caught up" and the numbers stay.
- **Where to look:** Flow 7 boards F7-2, F7-3c, F7-5 family, F7-7, F7-7b.
- **How to undo:** Open the Older versions lane on the canvas and copy the board's @v1 version back, or use the repo copy in docs/budget/canvas-versions/ (name ends @v1.dc.html). The whole run can be undone by going back to canvas publish 33.
- **Status:** Applied on 16 Dec (run B-2026-12-16-1, canvas publish 34). Look for the ● in the board title.

### 14. Settings pages lose repeated lines and an empty band (AP14)
- **Boards:** F10-9, F10-9a, F10-9z, F10-10, F10-11 (dark and light)
- **Before:** "Quiet 22:00 to 07:00", bar captions, "Change it any time", "Kept on this phone", "Weekly backup is on", payee bars, a board caption and an empty 28 px footer band.
- **Now:** All deleted. The Backup row on F10-9a shows "Last 8 Dec" and "Weekly".
- **Where to look:** Flow 10 boards F10-9z, F10-9a, F10-9, F10-10, F10-11.
- **How to undo:** Open the Older versions lane on the canvas and copy the board's @v1 version back, or use the repo copy in docs/budget/canvas-versions/ (name ends @v1.dc.html). The whole run can be undone by going back to canvas publish 33.
- **Status:** Applied on 16 Dec (run B-2026-12-16-1, canvas publish 34). Look for the ● in the board title.

### 15. Limits list: simpler Food row and note (AP15)
- **Boards:** F5-1 (dark and light)
- **Before:** Food said "Over its ₹8,000 limit by ₹100 · 13 days" with an old 80% tick, Shopping's amber had no words, and the note was 15 words.
- **Now:** Food says "Over by ₹100", the 80% tick is gone, Shopping gets hidden text "close to the limit" for screen readers, and the note reads "Set rounds up what you usually spend."
- **Where to look:** F5-1 (All of them).
- **How to undo:** Open the Older versions lane on the canvas and copy the board's @v1 version back, or use the repo copy in docs/budget/canvas-versions/ (name ends @v1.dc.html). The whole run can be undone by going back to canvas publish 33.
- **Status:** Applied on 16 Dec (run B-2026-12-16-1, canvas publish 34). Look for the ● in the board title.

### 16. Cards and accounts: fewer hints, cleaner closed list (AP16)
- **Boards:** F6-1, F6-3, F6-7c, F6-2b, F6-3d (dark and light)
- **Before:** The card row showed the due date, three helper hints on Add card, "Nothing" in Still owed, a "Closed" chip on each closed card, and an unclear Wallet label.
- **Now:** The due date stays in Card bills only, the three hints are gone, Still owed shows ₹0, closed cards are plain rows, and Wallet has * and a name that fills in from the chip.
- **Where to look:** Flow 6 boards F6-1, F6-3, F6-3d, F6-2b, F6-7c.
- **How to undo:** Open the Older versions lane on the canvas and copy the board's @v1 version back, or use the repo copy in docs/budget/canvas-versions/ (name ends @v1.dc.html). The whole run can be undone by going back to canvas publish 33.
- **Status:** Applied on 16 Dec (run B-2026-12-16-1, canvas publish 34). Look for the ● in the board title.

### 17. Add expense details (AP17)
- **Boards:** F2-2, F2-9, F2-11, F2-13 (dark and light)
- **Before:** No ₹ sign on the amount, "7 more…" and "Another rhythm…" chips had a faint border, the error said "above 0", the save error had two sentences, F2-13 said "Already exists…" and had a "Use existing" button.
- **Now:** ₹ shown before the amount; stronger chip borders; "above zero"; "Couldn't save. Try again." only; "You already have:"; "Use existing" removed.
- **Where to look:** Flow 2 boards F2-2, F2-9, F2-11, F2-13.
- **How to undo:** Open the Older versions lane on the canvas and copy the board's @v1 version back, or use the repo copy in docs/budget/canvas-versions/ (name ends @v1.dc.html). The whole run can be undone by going back to canvas publish 33.
- **Status:** Applied on 16 Dec (run B-2026-12-16-1, canvas publish 34). Look for the ● in the board title.

### 18. Repeat end choices (AP18)
- **Boards:** F2-3 (dark and light)
- **Before:** End choices were "No end / 6 months / 12 months / A date" and the note explained a lot.
- **Now:** "Never" and "After N payments", and the note reads "Next: 18 Jan."
- **Where to look:** F2-3 (It repeats).
- **How to undo:** Open the Older versions lane on the canvas and copy the board's @v1 version back, or use the repo copy in docs/budget/canvas-versions/ (name ends @v1.dc.html). The whole run can be undone by going back to canvas publish 33.
- **Status:** Applied on 16 Dec (run B-2026-12-16-1, canvas publish 34). Look for the ● in the board title.

### 19. Wrong weekday and old label (AP19)
- **Boards:** F4-2, F4-4 (dark and light)
- **Before:** "Thursday 18 December" (18 Dec 2026 is a Friday) and "Paid how: Card · Credit".
- **Now:** "Friday 18 December" and "Paid with: Credit card".
- **Where to look:** Header of F4-2 and details of F4-4.
- **How to undo:** Open the Older versions lane on the canvas and copy the board's @v1 version back, or use the repo copy in docs/budget/canvas-versions/ (name ends @v1.dc.html). The whole run can be undone by going back to canvas publish 33.
- **Status:** Applied on 16 Dec (run B-2026-12-16-1, canvas publish 34). Look for the ● in the board title.

### 20. Card bill colours (AP20)
- **Boards:** F6-6b, F6-7b, F6-6c (dark and light)
- **Before:** "Still owed ₹4,000" was in the warning colour and the ₹500 credit was in the accent colour.
- **Now:** Both are plain ink.
- **Where to look:** Still-owed rows on F6-6b, F6-7b and F6-6c.
- **How to undo:** Open the Older versions lane on the canvas and copy the board's @v1 version back, or use the repo copy in docs/budget/canvas-versions/ (name ends @v1.dc.html). The whole run can be undone by going back to canvas publish 33.
- **Status:** Applied on 16 Dec (run B-2026-12-16-1, canvas publish 34). Look for the ● in the board title.

### 21. Bigger tap targets (AP21)
- **Boards:** F4-5, F4-7, F7-5 (dark and light)
- **Before:** The Filter button was 40 px high, the search clear cross was a tiny glyph, and the Recognised row only toggled by its tick.
- **Now:** Filter is 44 px high, Clear is a 44 px button, and the whole Recognised row is one toggle.
- **Where to look:** F4-5 header, F4-7 search field, F7-5 Recognised row.
- **How to undo:** Open the Older versions lane on the canvas and copy the board's @v1 version back, or use the repo copy in docs/budget/canvas-versions/ (name ends @v1.dc.html). The whole run can be undone by going back to canvas publish 33.
- **Status:** Applied on 16 Dec (run B-2026-12-16-1, canvas publish 34). Look for the ● in the board title.

### 22. Net worth wording and small fixes (AP22)
- **Boards:** F11-2, F11-7, F11-3b, F11-4b, F11-1, F11-2b, F11-4, F11-6 (dark and light)
- **Before:** "Value today", a chart caption, "Current value · Up ₹20,000", a clock icon on an error, a round badge, and board titles "Add to portfolio" and "Update old values".
- **Now:** "Value", no caption, "Up ₹20,000", the shared warning icon, no round badge, titles "Add to net worth", "Update values" and "Edit name or type".
- **Where to look:** Flow 11 boards and their titles.
- **How to undo:** Open the Older versions lane on the canvas and copy the board's @v1 version back, or use the repo copy in docs/budget/canvas-versions/ (name ends @v1.dc.html). The whole run can be undone by going back to canvas publish 33.
- **Status:** Applied on 16 Dec (run B-2026-12-16-1, canvas publish 34). Look for the ● in the board title.

### 23. Two figures corrected on bank-message boards (AP23)
- **Boards:** F7-1, F7-5, F7-5d, F7-5e, F7-5f (dark and light)
- **Before:** "₹36,749 · 5 bills" and "41 messages checked".
- **Now:** "4 bills" and "43 messages checked".
- **Where to look:** F7-1 summary and the F7-5 family status line.
- **How to undo:** Open the Older versions lane on the canvas and copy the board's @v1 version back, or use the repo copy in docs/budget/canvas-versions/ (name ends @v1.dc.html). The whole run can be undone by going back to canvas publish 33.
- **Status:** Applied on 16 Dec (run B-2026-12-16-1, canvas publish 34). Look for the ● in the board title.

### 24. Month-turned-over page wording (AP24)
- **Boards:** F8-4 (dark and light)
- **Before:** "Waiting on the 1st" and "Spent in December · due 5 January".
- **Now:** "Waiting to be added" and "Spent in December".
- **Where to look:** F8-4 (The month turned over).
- **How to undo:** Open the Older versions lane on the canvas and copy the board's @v1 version back, or use the repo copy in docs/budget/canvas-versions/ (name ends @v1.dc.html). The whole run can be undone by going back to canvas publish 33.
- **Status:** Applied on 16 Dec (run B-2026-12-16-1, canvas publish 34). Look for the ● in the board title.

### 25. Paid bills labelled by the right month (AP25)
- **Boards:** F6-5, F6-6 (dark and light)
- **Before:** Paid bills showed December and November.
- **Now:** They show November (₹8,250) and October (₹7,100), as on F6-7.
- **Where to look:** Paid bills list on F6-5 and F6-6.
- **How to undo:** Open the Older versions lane on the canvas and copy the board's @v1 version back, or use the repo copy in docs/budget/canvas-versions/ (name ends @v1.dc.html). The whole run can be undone by going back to canvas publish 33.
- **Status:** Applied on 16 Dec (run B-2026-12-16-1, canvas publish 34). Look for the ● in the board title.

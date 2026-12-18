# App follow-ups from the 17 Dec owner answers

Written by the canvas apply run B-2026-12-17-1 (batch 1: across all flows, Flows 1 to 3). One line per question that changes app behaviour or docs and needs no canvas change.

- Q1 (D-X1): short forms and confirms (Add expense, limit, new category, Mark paid, filter and sort, delete confirm) are bottom sheets that scroll and pin their main button so nothing clips at 200% font; long forms (Add card and the like) stay full pages. The five boards F1-2, F1-2b, F2-2, F2-13 and F5-3 are already sheets (C-2026-12-17-1); F4-2, F4-4, F4-8, F6-6 and F8-2 are left as drawn. The app's existing forms are still pages: moving each short form back to a sheet is a separate step.
- Q5 (D1-1): no change. The owner disagreed: the limit page keeps Set and Skip as drawn, no Remove limit button and no edit state.
- Q6 (D1-2): after Set or Skip on the limit sheet, return to where the person came from (Home, Limits, month menu); go on to Add expense only on first run. The boards show the first-run path (F1-2 to F2-2) and F1-2b goes back to Limits (F5-1).
- Q9 (D1-5): no 'this month only' choice on the limit sheet. It lives on the Limits edit page and the month menu; F1-2 stays short.
- Q14 (D2-2, also): on Add expense, choosing a credit card account must set the way to Card. Cash hides the account row (drawn in F2-17); the card to Card rule is not drawn.
- Q16 (D2-4): Add expense asks only the rhythm and the end (F2-3 already does); autopay and due date stay on the recurring bill form (F7-2).
- Q17 (D2-5): the save-failed message on Add expense stays until the next tap or edit; it has no 6 second timer. Nothing typed is lost.
- Q20 (D2-8): '+ Card' inside Add expense opens the full Add card page (F6-3) and Back returns to Add expense with the new card chosen. F2-14 is dropped. The 'You already have' duplicate list from F2-14 must be on the Add card page.
- Q21 (D3-1) CHANGED 18 Dec: the owner keeps the Home panel and wants it redesigned better in R2 (not removed). Old text: drop the Home panel for limits that need a look and keep the bell with a dot; amend decision D7 in docs/budget/26-build-plan.md. A card bill still shows on Home (F3-15). The panel was drawn on no board, so no board changed.
- Q22 (D3-2, also): the bell shows a dot only; the screen reader says 'Notifications, N need a look' with the real count.
- Q4 (D-X4, also): sample data is one set: 4412 HDFC account, 9007 ICICI account, Tata Neo card 7731 with a ₹9,000 bill, Amazon Pay card 3380, HDFC Regalia 5528, today Fri 18 Dec, day 18 total ₹10,200, nine categories (three with a limit, six without). Test fixtures and seed data should match.

## Batch 2 (run B-2026-12-17-2: Flows 4, 5 and 6)

- Q47 (D5-7): on Limits for a past month, hide every "Set ₹…" chip and the Add expense button (drawn in F5-1c); an empty filter shows "Nothing went over its limit" with a Show all button.
- Q43 (D5-3): the overall limit suggestion is the median of the last three months rounded to the nearest ₹1,000 (₹53,000 in the sample), shown with the three months above the button; offered, never pre-filled.
- Q42 (D5-1, also F5-2): the per-category "Set ₹…" chips on the no-limits page should save at once with the same 6-second Undo; no board is drawn for it (F5-1b shows the Limits page).
- Q41 (D5-2): setting a limit below what is already spent warns ("₹20,100 already spent, so this starts over the limit") and saves; it never blocks. The from-this-month/from-next-month choice of the dropped boards is not added (Q9: no month choice on the create sheet).
- Q44 (D5-4): Delete category removes it at once and returns to Limits with a 6-second Undo toast (its entries move to Uncategorised); no confirm board is drawn. "No limit" on the edit page switches the limit off; the category moves to the no-limit list.
- Q46 (D5-6): "Every month / This month only" appears on the Limits edit page only; create sheets (F1-2, F1-2b) save for every month. Already how the boards are drawn, no canvas change.
- Q50 (D6-2): "Default" on a bank account or card means the one Add expense starts on under Paid from; it is set on Edit card (add one line there; F10-8-Edit-Card is not on a Flow 6 board and was not changed). Replaces "Pinned".
- Q49 (D6-1): a debit card is shown inside its account row (meta line names the card); wallets are listed as their own group on Paid with only after one has been used.
- Q48 (D6-3): Add card has an optional "Owed on this card now" (opening owed, default 0) and the statement-day note; the first bill uses it. Same field to be added to the debit/bank/wallet forms: not applicable (credit only).
- Q51 (D6-4): one privacy line on the card forms: "Nothing leaves this phone. No card number, no login." F6-3 and F6-3i have it; F6-3b, F6-3c, F6-3d (debit, bank, wallet forms) do not yet, ask if they should.
- Q58 (D6-11): the reminder choices are On the day, 1, 3 and 5 days everywhere (Add card, card bill page). The 7-day option is gone.
- Q54 (D6-7): Mark bill as paid prefills the balance of the last closed statement and leaves the field empty when that is zero (sample: November is paid, so empty). Never prefill the open cycle.
- Q59 (D6-12): every card bill page (upcoming, paid, part paid, paid in two) is titled with the card name, "Name · bank · last 4". The section layouts of F6-5 and F6-7 (Reminder, Paid bills) are kept; F6-7b and F6-7c use Still owed, Payments on this bill, Reminder. Owner to say if those two sets should be merged into one section order.
- Q55 (D6-8): after a part payment the reminder rings once, on the due day, and the page shows that date.
- Q56 (D6-9): a card is always written "Name · last 4", with the bank added only when the name lacks it (Tata Neo · HDFC · 7731, HDFC Regalia · 5528). Entry rows elsewhere still say "Tata Neo" or "Credit card · Tata Neo" (F4-0, F4-7, F4-7c entry rows, F4-4 "Tata Neo card"): to align in the app, not redrawn here.
- Q57 (D6-10): Add card errors (name already used, last 4 not 4 digits, due day not 1 to 31), a Mark paid amount of 0 or empty, and an overdue bill (due date passed, status "Overdue · N days", warning colour) are drawn in F6-3j, F6-6d and F6-5b.
- Q39 (D4-10): in the app, tapping the Summary row "Transport and 2 more" opens the three rows inline (Transport, Bills, Health), each opening its category page; no new screen. Not drawn; F4-1 keeps a sample link to a category page.
- Q40 (D4-11): the statement-cycle view, last 6 months and compare with last month stay in the app and are not drawn; one line added to docs/budget/25-design-vs-app.md.
- Q30 (D4-1), also: the app has one search list (Search and "Every entry" are the same page); Summary "All entries", the category Entries tile and the day page open it. Scope is all months by default; a chip shows only for a filter that was set (Q32). F4-5 is retitled "Merged into F4-7".
- Q31 (D4-2), also: no donut charts on Summary, a category page or a search by account or card; rows with amounts and bars only.
- Q33 (D4-4), also: the filter page has a "Card or account" group and a date range ("A date range…"); the shortcuts "Over ₹5,000" and "Last 6 months" are not built.
- Q34 (D4-5), also: a search by UPI is broken down "By account", by credit card "By card"; each row opens the search for that account or card.
- Q37, Q38 (D4-8, D4-9), also: Summary uses the same coloured header block as Home; "₹1,117 a day so far" on Summary and on the category page ("A day so far").
- Q60 (F6#11): keep the heading "Paid this month" on Paid with. No change.

## Batch 3 (run B-2026-12-17-3: Flows 7, 8 and 9)

- Q61 (D7-3): money in and refunds found in bank messages are only ever offered ("Add refund", "Mark paid", "Add transfer", "Add cash" in the Not an expense list); the reader never adds them by itself. The reader code today ignores money in; build the offer, not an automatic add.
- Q62 (D7-2): no change. The recognised payments in "Add from messages" stay ticked, with "Select none" and the 6-second Undo after Add (F7-5, F7-5f).
- Q63 (D7-1): a recurring bill has an "Autopay" flag ("Debits itself" chip on the Add recurring form, off unless chosen). Bills that debit themselves show "debits itself" on their row and need no Mark paid; every other bill in Coming up shows a Mark paid button.
- Q64 (D7-4): the "also ignore" choice on a message reads "All HDFC messages" (the sender behind it, e.g. HDFCBK, is stored but never shown) next to "This payee only", which stays selected. The ignored list names the same way.
- Q65 (D7-5): the one-by-one review is one screen (F7-3) with "1 of 6" progress; F7-5c is dropped as a duplicate. Back from it returns to Add from messages.
- Q66 (D7-6): Another rhythm is a sheet (every N days, weeks, months or years) and Amount varies is a chip on the recurring form (usual amount, lowest, highest; shown as an Estimate until marked paid). Skip this month, change or forget a payee and add a shop rule are still to be drawn.
- Q67 (D7-7): the Not an expense list says "Add transfer" and "Add cash", "Add refund" for refunds, "Mark paid" for card bills.
- Q68 (D7-8): "Needs a look" counts only payments that need a decision (6). The four Not an expense items are counted separately; All = Needs a look + Recognised + Not an expense (47 in the sample, was 43). On the "nothing new" summary the four are counted under "Waiting for you" (4). Settings shows 47 read, 37 recognised, 6 need a look, 4 not an expense.
- Q69 (D7-9): one name, "Recurring", for the door on Paid with, the list and its screen title. "Every month" stays only as a rhythm choice and in a row's own line ("Every month on the 28th"). The door on Paid with stays "Paid with".
- Q70 (D7-10): Settings > Bank messages shows counts only (Learned payees 4, Ignored senders 1); the full lists live on the F7 pages (F7-7 Merchant rules, F7-5e Not an expense and ignored senders). Each count row opens its list.
- Q71 (D8-1): deleting an entry acts at once: no confirm. A 6-second Undo toast names the entry ("Deleted Nykaa, ₹9,000") with the countdown bar, and Add expense and Limit rise with it and drop back with it (transform only). If Undo fails: "Couldn't bring Nykaa back. It is still deleted. Try again." Card delete (F10-8f) keeps its page.
- Q72 (D8-2): add this exception to the D6 text in docs/budget/26-build-plan.md: on the first day of a new month Home's month page shows last month's open card bill under "Still open from last month"; it is on that page only, and goes once the bill is paid. The 3-days-before rule for the Home bill nudge is unchanged.
- Q73 (D8-3): the delete copy says only "Undo" for 6 seconds. Remove "Undo for ten seconds, then thirty days" and any "7 days in Trash" wording for entries until an entry Trash list exists. Trash still keeps notes and cards for 7 days.
- Q74 (D8-4): Edit an entry has Which day, From which account or card and Notes, the same as Add (Today, Yesterday, A date…). Paid how stays.
- Q75 (D8-5): Export a spreadsheet (CSV) is reachable from Backup and export (row) and from Summary (row under All entries). The export has three results: saved (file name, entries, folder, Done), failed ("Couldn't save the file. Check there is room on the phone, then try again", Try again) and no entries (warning line, Export CSV off).
- Q76 (D8-6): drop "or dismissed" from the Waiting note's spec in docs/budget/ (no dismiss control exists). The note goes at the first entry.
- Q77 (D8-7): on the new-month page "Last month ₹2,700 under its limit" is itself the link to last month (the separate "Look back" row is gone). Add one line to the Undo spec: failed undo of a delete says "Couldn't bring <name> back."
- Q78 (D9-1): the theme boards show the real Home (entry list) under the Home header; judge new themes on that.
- Q79 (D9-2): F9-7 Colour options is a design-notes board (moved to the Understand lane, no Back arrow). F9-8 is the only Appearance screen in the flow.
- Q80, Q81 (D9-3, D9-4): header colour choices are chips: Theme default (each theme keeps its own header colour), Ink blue, Slate blue, Indigo and Charcoal (was Graphite grey). Midnight, Pine green and Emerald are retired. P1-1b goes from 7 colours to 4 plus the theme default.
- Q82 (D9-5): no change. In light themes "Close to the limit" keeps the normal bar colour; the four quarters and the words show it (D1).
- Q83 (D9-6): F9-6 stays light only; its invalid amount has the warning icon and "Please enter an amount more than 0."
- Q84 (D9-7): add one line to docs/budget/DESIGN-SYSTEM.md or the build plan: after changing a theme or header colour the screen shows the standard Undo toast (6 seconds, countdown bar); no board.

## Batch 4 (run B-2026-12-17-4: Flows 10 and 11)

- Q85 (D10-3): Backup saves a plain file in one tap by default; the passphrase is an optional switch ("Lock it with a passphrase", two fields when on). Weekly backups are always plain: say "Not locked. Kept on this phone only, so copy it elsewhere too".
- Q86, Q87 (D10-1, D10-2): Settings opens a Numbers page (Indian or International grouping, Decimal places, Copying numbers) and a Privacy page (Lock Calc, Hide Calc in recent apps) from their rows.
- Q88 (D10-4): before a restore replaces the data, Calc keeps a safety copy for 7 days and offers Undo restore. Not built.
- Q89 (D10-5): "Delete captured messages" acts at once with a 6-second Undo toast ("Deleted 47 messages"), then erases. Remove the "cannot be undone" wording.
- Q90, Q95 (D10-6, F10-9#3): Settings > Reminders is a full page with the four settings (Notifications, Alarms and reminders, Battery, Autostart) and "Send a test reminder". When the ring time falls inside quiet hours it says "09:00 is inside quiet hours. It rings at 10:00."
- Q91 (D10-7): a learned payee opens a page to change its category or forget it. Forget acts at once with a 6-second Undo toast on Learned payees.
- Q92 (D10-8): Auto-add is selectable; its note says Undo lasts 6 seconds; after 2 undone of the last 10 it switches itself off and shows "Auto-add switched itself off".
- Q94 (D10-10): the Budget month menu has a Settings row (opens Settings; Back returns to Budget). The same row is not yet on the other month menu (F10-8-0a): ask before copying.
- Q96 (F10-10#7): first use shows "Never" and no progress; a wrong backup passphrase says "That passphrase doesn't open this file. Check it and try again."
- Q97 (D11-1): while values are old, Net worth shows Update and, under it, an "Add to net worth" text button.
- Q98 (D11-2): show the Net worth first-visit page (F11-1) until the first holding added by hand, even if card bills already show.
- Q99 (D11-3): Net worth always opens with amounts shown; the hide choice is never saved.
- Q100 (D11-4): Update values accepts ₹0 (a paid-off loan or a sold holding); Add to net worth still needs an amount above ₹0.
- Q101 (D11-5): owe types (home loan, car loan and so on) are stored as a `loanType` field on a Loan; no new kinds, no backup version bump.
- Q102, Q103, Q104 (D11-6, D11-7, D11-8): the line under the total reads "+₹62,000 in holdings since the last update, 12 Dec" ("at the last update" on the page you land on after saving); the total is plain ink (also when negative); only the change is green or red.
- Q105 (D11-9): Add to net worth shows a hint under Type and "Pick a type" when none is picked (no pre-picked type); a value that failed to save is marked in its row.
- Q106 (D11-10): Past values is read only (one bar per month, no tap, no chevron).
- Q107 (F11-4#date): after a past date is picked on Update values, the intro line names that date.
- Q109 (F11-3#7): a Card due typed by the user for a card that Budget already counts shows as "Typed by you" and is not counted twice (decision made in the design: Budget's figure counts, the typed row is greyed with that note).

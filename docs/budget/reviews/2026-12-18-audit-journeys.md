# Audit lens 4: end-to-end journeys (2026-12-18)

Read-only audit of the committed state, `bb92248` (Step 5.4) on `r1/phase1-data`, read in a clean worktree. No tests or builds were run: "proved by" means a committed test asserts the step, not that it passed today. `docs/SESSION-STATE.md` lists about 13 e2e suites as known red (qa-budget-new, smsinbox IN19, import, rules, onboarding and others).

## The 14 journeys

| # | Journey | Verdict | Proved by / where it breaks |
|---|---|---|---|
| 1 | First run: set a limit, add the first expense | Works end to end | `firstRun.test.tsx` (24 cases), e2e `budget.test.mjs` FR cases |
| 2 | Daily add: a sum, a refund, money in | Works. Refund and money in are proved at store level only | Sums: `addKit.test.ts`. Money in: `income.test.ts`. Refund and money in typed on the Add page: only in the old `qa-budget-new`/`qa-cross`. Gap: no "Into which account" (spec gap 11), JOU-13 |
| 3 | Edit and delete an entry, Undo | Works. An edit has no Undo, only the edit trail | e2e `budget.test.mjs` (Delete this expense, then Undo), `income.test.ts` "delete then Undo" |
| 4 | Add a credit card with an amount owed, spend on it | Works, with one trap | `instrumentFormCards.test.tsx`, e2e `cardpage` "owed is all-time". Trap: a charge dated the same day as the typed amount is ignored, JOU-9 |
| 5 | Card bill: open, part payment, full, overpay with fees, reminder moves on | Works from the bill page. **Broken from Home, the bell and Due** | `cardBill.test.ts` rows 1-10, e2e `cardbill`. Home nudge and bell open Recurring, a dead end (JOU-2). Due/notification Mark paid records nothing (JOU-1). Undo last payment leaves the fee in the typed amount (JOU-7) |
| 6 | Recurring bill: autopay vs manual, Mark paid, pause, stop | Add, pause, resume, edit and stop+Undo work. **Mark paid is missing in Budget** | e2e `recurring.test.mjs`, `recurringPage.test.tsx`. Mark paid exists only in Due (JOU-3). Misleading empty-page copy (JOU-5). Deleting a paid entry loses the period (JOU-6) |
| 7 | Varying bill: estimate, Mark paid with the amount | Estimate works. Mark paid only in Due. Varying + autopay does nothing | `recurring.test.ts` (store), `recurringPage.test.tsx` "Estimate". JOU-3, JOU-4 |
| 8 | Bank messages: turn on, review, add, ignore sender, card bill to Mark paid | Works in the browser; capture itself is phone-only | e2e `review-payments`, `messages-list`, `learnedAndCapture.test.tsx`. Stop ignoring does not bring back the dropped payments (JOU-11). No refund or income messages (JOU-15) |
| 9 | Limits: set, near 75%, over, notification, change | Works in the app (bell, Home red, Needs attention). No phone notification. Change or clear has no Undo | `limits.test.ts`, `bell.test.ts`, e2e `notifications`. JOU-12. The Limits pages (Step 7.1) are not built |
| 10 | Search, filter, open an entry | Works end to end | e2e `search.test.mjs` |
| 11 | Net worth: holdings, update values, card bills inside | Add, update and remove+Undo work on the old screen. **Card bills, change since last update, Update N values and Past values are missing** | `portfolio.test.mjs`, `store/portfolio.test.ts`. JOU-10 |
| 12 | Backup, then restore on a clean install | Works on the web. The phone is untested (permissions, re-armed notifications) | `backupRoundTrip.test.ts` "every field is in the fixture", `restore.test.ts`, e2e `backup-lock` |
| 13 | Delete a card, then Undo | Works end to end | `cardPage.test.tsx` "Delete opens a sheet ... Undo brings it back", `app.test.ts` deleteInstrument cases |
| 14 | Month change and the Home states | The states work. **A month change while the app stays open is not followed** | `firstRun.test.tsx`, `budgetHome.test.ts`. JOU-8. "Month turned over" (Step 7.2) is not built |

**Back and Undo sweep:** every page reached in these journeys has a visible Back (ScreenHeader or FormPage), and every sheet has an X. No missing Back was found. Undo is missing on four actions: clearing or changing a limit (JOU-12), editing an entry (the edit trail only), Stop ignoring after the 6 seconds (JOU-11), and Undo last payment with fees (JOU-7, it undoes only part).

## Findings

- **JOU-1 (high).** A card bill reminder's "Mark paid" in Due, or on the phone notification, moves the reminder on but records no payment. `settleBill` returns null for `cardBill` (`src/store/app.ts:737`; `App.tsx:183`; test "Due's Mark paid adds no entry"). The card still shows owed, and the next reminder is a month away. Fix: send it to the card's Mark paid (payCardBill), filled in with what is still owed.
- **JOU-2 (high).** The Home bill row and the bell's card bill rows open Recurring (`BudgetScreen.tsx:269,416`), which has no Mark paid and no link to the bill (`BillsScreen.tsx:194-223`). `BillNudge.tsx` says it opens the bill. Fix: pass the card id and open `CardBillPage`. No test covers this.
- **JOU-3 (high).** A recurring bill not on autopay can be marked paid only in Due (`BillsScreen.tsx:158-166` has Pause, Edit, Stop). With Notes off, `askPaidAmount` does nothing (`app.ts:2247`), so a varying bill can never be recorded. Fix: add Mark paid and Skip to the bill row and the Coming up rows, with the amount page inside Budget.
- **JOU-4 (medium).** Varying + "Paid on the due day by itself" (a power bill on auto-debit) adds nothing and leaves the reminder overdue, with no message. `autoAddDates` returns null for varies (`recurring.ts:257`), but the form offers both switches (`RecurringForm.tsx:246-255`). Fix: say "Calc asks the amount on the due day", or hide autopay while varies is on.
- **JOU-5 (medium).** The empty Recurring page says bills "add themselves each period" (`BillsScreen.tsx:233`). Since gap 5, only autopay bills do. Someone who believes it never records rent. Fix: correct the copy.
- **JOU-6 (medium).** Deleting a recurring bill's entry after Mark paid or autopay leaves the reminder moved on. That period drops out of Planned and Still to come (`app.ts:1640-1656`, `recurring.ts:319-334`). Fix: as for card bills, move the reminder back while that period has no payment.
- **JOU-7 (medium).** "Undo last payment" (`app.ts:1390-1410`) leaves in place the fees that payCardBill added to "Owed on this card now" (`app.ts:1331-1335`). The card then owes the fee for good. Test 557 covers only the snackbar Undo. Fix: save the raise on the payment and reverse it in `undoCardPayment` and `deleteExpense`.
- **JOU-8 (medium).** Home's month is set when the screen opens (`BudgetScreen.tsx:76`) and moves only on a tab tap. If the app stays open across a month end, Home stays on last month, and a new entry seems to vanish. Fix: when the app comes back (visibilitychange), move to the new current month if the old one was current.
- **JOU-9 (low).** A charge dated the same day as "Owed on this card now" is left out of what is owed (`budget.ts` `cardMove`, `e.date <= countsAfter`). The first add gives no hint (`InstrumentForm.tsx:260`, the hint shows only on a re-date). Fix: save a time and count entries added after it, or show the hint on the first add.
- **JOU-10 (medium).** Net worth is the old screen. Card owed from Budget is never counted (`netWorthCardBills` has no caller in the screens). `changeSinceLastUpdate` and the Past values actions have no screen. Someone owing ₹40,000 on cards sees a total ₹40,000 too high. Fix: build Phase 6 (P6-6 to P6-11), and meanwhile say that card bills are not counted yet.
- **JOU-11 (low).** Ignoring a sender deletes their pending payments from the inbox (`app.ts:1599-1601`). Stop ignoring (`app.ts:1610`) does not bring them back; only the 6-second Undo does. Fix: keep them as rejected with an ignored flag and restore them on Stop ignoring.
- **JOU-12 (low).** Changing a limit, or emptying the box to clear it, has no Undo and no confirm (`app.ts:1709-1725`, `limits.tsx:105`). Fix: wrap the save in `undoable` (Step 7.2).
- **JOU-13 (low).** Money in has no "Into which account" (spec gap 11, answered yes). `chooseKind` clears the account (`sheets.tsx:244-248`). Fix: add an optional account picker.
- **JOU-14 (medium).** The proof is thin. About 13 e2e suites are known red, and no suite walks a journey across screens: the card bill, review and recurring suites start from seeded data. Fix: one `journeys` e2e suite with real taps for journeys 1, 4, 5, 6, 8 and 13, plus fixing or retiring the stale suites.
- **JOU-15 (low).** The message scan offers no refund or income messages (Step 5.3 note), so a refund to a card never lowers what it owes unless typed. Fix: treat a credit to a card as a refund candidate.

## Solid

- Card bill maths and payCardBill: one save, the twin guard, the bank message linked, and Undo puts the reminder back exactly (`cardBill.test.ts`, e2e `cardbill`).
- Review one by one, including a card bill message to Mark paid with no double entry (e2e `review-payments`).
- Adding from the messages list: Undo removes exactly what was added (e2e `messages-list`).
- Delete a card: Undo brings back the card, its reminder, its entries' link and Paid from (`cardPage.test.tsx`, `app.test.ts`).
- Recurring add, pause, resume, edit, and stop with Undo (e2e `recurring`).
- Backup keeps every field (`backupRoundTrip.test.ts`).
- Autopay catch-up is capped (`MAX_AUTO_STEPS`) and never fills in days missed while paused or changed.
- Every page in these journeys has a visible Back, and every sheet an X.

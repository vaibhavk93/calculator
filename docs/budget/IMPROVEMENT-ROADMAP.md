# Calc Budget: improvement roadmap

Written 2026-12-18 from six read-only audits of commit `bb92248` (Step 5.4) on `r1/phase1-data`: money, data safety, reminders and bank messages, end-to-end journeys, tests, and privacy and scale. The detailed notes are in `docs/budget/reviews/2026-12-18-audit-*.md`; the same list as data for a roadmap page is `docs/budget/reviews/2026-12-18-audit-summary.json`.

This file sits beside the build plan (`26-build-plan.md`). The build plan says what to build next from Design R1; this file says what to fix and harden in what is already built. Nothing here changes the design: R2 and the 110 review answers stay parked. Ids in brackets (REM-1, JOU-2 and so on) are the audit's own ids, so each line can be traced to its evidence.

Sizes: **S** under half a day, **M** about a day, **L** several days.

## 1. Where the app stands

1. **Built:** Phases 1 to 4 and Steps 5.1 to 5.4 (the audited commit). **Not built:** Phase 6 (Net worth screens) and Phase 7 (limits pages, repair, settings pages).
2. **Machine checks on that commit:** `npm run check` green (217 files, 5,117 tests), `npm run build` green, `e2e/smoke.mjs` 82 of 82.
3. **Browser suites:** 26 of 39 clean. The 13 that fail are 9 stale tests, 1 mixed, 1 harness, 1 missing package and 1 small real bug (section 6).
4. **Journeys, walked through the code and its tests:** 9 of 14 work in the browser (1, 2, 3, 4, 8, 9, 10, 12, 13); 5 break at one step (5 card bill, 6 recurring, 7 varying bill, 11 Net worth, 14 month change). Journeys 8, 9 and 12 still need the phone to be proved.
5. **The maths underneath is sound:** money is exact decimal end to end, card owed is one function, the bill identity holds. Most problems sit in the links between screens and in edge cases.
6. **The biggest gap:** paying a bill from anywhere except the bill page. Home, the bell, Due and the phone notification either dead-end or move the reminder on without recording a payment.
7. **Phone:** nothing from Phases 1 to 5 has run on a phone yet (newest QA APK is 29 Nov). Reminders and bank-message capture can only be proved there.
8. **Findings:** 83 from six audits, merged into 76: **20 before the phone test** (about 13 days), **37 before release** (about 28 days, Phase 6 included), **19 later** (about 11.5 days).

**What is solid** (one line each, merged from all six audits):

- Every spend total goes through one rule (countsAsSpend, signedAmount), guarded by the architecture test; money is never a JS number.
- Card owed is one function shared by the bill, card page, Net worth and Delete card; carried + charges − payments = bill holds in tests.
- Dates are local text (no UTC), month-end and leap days clamp and come back, statement days clamp the same way everywhere.
- payCardBill: one entry, a twin check, the bank message settled, Undo puts everything back; Delete card and its Undo restore links exactly.
- Autopay never adds a day twice, never back-fills a pause, and each run is capped at 60 steps; a varying bill is never saved with an estimate.
- Every load goes through sanitize; migrate never throws; damaged data is kept and never overwritten silently; newer-build data is read-only.
- Writes are atomic, wait 250 ms, retry after a failure, and flush when the app is hidden.
- The SMS drain saves before it acks; fingerprints make a second drain harmless; twin messages merge by reference or within 30 minutes.
- Capture is off by default, the receiver is disabled while off, the queue is Keystore-encrypted in the no-backup folder, message text is never stored, nothing is logged.
- Auto mode never adds people, own money, card bills or money in, and turns itself off after 2 corrections in 10.
- Backups keep every field (round-trip test), locked backups use AES-256-GCM with PBKDF2 at 600k rounds; `allowBackup=false`.
- Quiet hours and alarm scheduling are careful: replace first, keep old alarms on failure, re-arm after reboot, flag missed alarms.
- No analytics or tracking; FLAG_SECURE and the biometric lock work; CSV export guards against formula injection.
- Every page in the 14 journeys has a visible Back and every sheet an X; long lists draw 60 rows at a time.

## 2. Before the phone test (must fix)

Ordered by how much harm each one does to a real person. Items 1 to 4 are one piece of work (Step 8.1).

| Id | What goes wrong | Where | Size | Fix | Risk if left |
|---|---|---|---|---|---|
| **P-1** (REM-1, JOU-1) | Mark paid on a card bill reminder (Due tab or phone notification) moves the reminder a month on and records no payment. The card still shows owed and the phone stays quiet until next month. | Due, notifications: `store/app.ts` settleBill ~737, markPaid ~2210; `App.tsx:179-189` | M | Send every card-bill Mark paid and notification tap to the card's Mark paid page (payCardBill), filled with what is still owed. Never move the reminder without a payment. | A missed card payment: late fee and interest. |
| **P-2** (JOU-2) | The Home bill row and the bell's card bill rows open Recurring, which has no Mark paid and no link to the bill. | Home, bell: `BudgetScreen.tsx:269, 416`; `BillsScreen.tsx:194-223` | S | Pass the card id and open the card's bill page (CardBillPage). | Dead end on the main path to paying a card bill. |
| **P-3** (JOU-3, REM-9) | A recurring bill not on autopay can be marked paid only in Due. With Notes and reminders off, a varying bill can never be recorded, and tapping a bill notification opens Calculate. | Recurring, notifications: `BillsScreen.tsx:158-166`; `app.ts:2247` askPaidAmount; `App.tsx:182-187` | M | Add Mark paid (with an amount page inside Budget for varying bills) and Skip to the bill panel and the Coming up rows. Route bill notifications to Budget pages, not Due. | Budget-only users cannot record rent or a power bill. |
| **P-4** (REM-2) | An old notification still in the shade pays the next period: a normal bill gets a second entry; for autopay, a month is skipped and its entry never appears. | Notifications: `notifications.ts:132`; `app.ts` markPaid ~2210, addBillEntry ~761 | S | Put dueAt in the notification extra and ignore an action whose due date no longer matches. Clear delivered notifications when a reminder is paid, snoozed or skipped. | Bills counted twice, or a month's bill missing. |
| **P-5** (MON-1) | A refund after the statement clears the card. The card page says nothing owed, but the bill still shows ₹5,000 to pay, the reminder rings and Mark paid suggests ₹5,000. | Card bill: `src/lib/cardBill.ts:158-162` | S | Still owed = the smaller of (bill minus paid since) and owed now; the state follows it, so it can show Paid. Add a row to the section 8 test table. | The person pays money they do not owe. |
| **P-6** (MON-2) | A card added today with ₹20,000 owed (last bill already paid) shows at once as '5 days overdue' on the bill page, Home and notifications. | Card bill, Add card: `src/lib/cardBill.ts:138, 163, 167` | S | While the opening day is after the last statement, count the opening amount in this cycle and never mark it past due. | A false overdue alarm on the first day of use. |
| **P-7** (MON-3) | On Not an expense, 'Add' on a self transfer saves it as ordinary spending. A transfer that came in is also added as money spent. | Not an expense: `ImportScreen.tsx:346-349`; `src/lib/messageList.ts:66-68` | S | Save self transfers and own money as a transfer (settlement 'transfer', no category) and label it 'Add as transfer'. ATM cash: see decision D-1. | Month total, limits and card owed inflated by transfers. |
| **P-8** (REM-5) | A second identical payment (two ₹120 coffees at one café) is dropped silently once the first one is an entry. | Bank messages: `inbox.ts:370`; `smsParse.ts:733` alreadyAdded | S | Do not treat a message with a different reference, or more than 30 minutes apart, as already added. When unsure, keep it pending as 'Looks like one you have'. | Spending goes missing with no trace. |
| **P-9** (REM-3) | Snooze moves the due date itself. Due shows the wrong date, the next ring says 'due in 3 days' with 2 left, and weekly bills drift a day for good with each snooze. | Due, notifications: `store/app.ts:2251`; `reminders.ts:30`; `recurring.ts:266` | M | Keep dueAt unchanged. Store a separate snoozedUntil that moves only the next ring. | A late payment after a snooze. |
| **P-10** (DAT-1, REM-7) | After a restore, the phone's capture switch and the app's setting disagree: the page says 'Off. Calc reads no messages' while bank texts keep queuing, or On while nothing is caught. | Bank messages, Restore: `app.ts:2429`; `BankMessages.tsx:85`; `SmsCapture.java` | S | At start and after a restore, read captureEnabled() and the permission and make them match. Show capture status from the phone, not the stored setting. | The privacy promise on screen is false, or payments never arrive. |
| **P-11** (SCA-2, DAT-8) | One message drain can push entries past 20,000 (the check uses the count from before the batch). The next launch silently drops the oldest entries. | Bank messages, load: `inbox.ts:203, 402`; `persistence.ts:506` | S | Count planned entries against the cap in planDrain. On load never drop entries: keep them and show a notice. | Old entries lost without a word. |
| **P-12** (JOU-8) | If the app stays open across a month end, Home stays on last month and today's new entry seems to vanish. | Home: `BudgetScreen.tsx:76, 98-110` | S | When the app comes back (visibilitychange), move to the new month if the shown month was the current one. | 'My expense disappeared' on the 1st of the month. |
| **P-13** (JOU-5) | The empty Recurring page says bills 'add themselves each period'. Only autopay bills do. | Recurring: `BillsScreen.tsx:233` | S | Say: 'Calc reminds you before each one; bills on autopay add themselves.' | The person never records rent. |
| **P-14** (REM-14) | What Mark paid, Snooze or a tap does on a notification is untested code inside a component. | `App.tsx:178-190` | S | Move routing into one store action (reminderId, action, dueAt) with a unit test per kind: task, bill, varying, autopay, card bill, stale notification. | Items 1 to 4 and 9 come back unseen. |
| **P-15** (JOU-14) | No browser test walks a journey across screens (the card bill, review and recurring suites start from seeded data), which is why items 1 to 3 went unseen. | `e2e/` | M | Add an e2e journeys suite with real taps for journeys 1, 4, 5, 6, 8 and 13. | Broken links between screens reach the phone. |
| **P-16** (QUA-1) | 13 of 39 browser suites fail or crash on the committed code; all but one (CALC-056) are stale tests, not broken behaviour. | `e2e/*.test.mjs` (list in section 6) | M | One cleanup pass: seed one expense, new tile names ('Add from messages', 'Limits'), SIP title, `--warn`. Then keep run-all green. | A real break hides among old reds. |
| **P-17** (QUA-2) | The only 44px, overlap, clipping and 200% font check aborts at its first Budget case, so no Phase 1-5 page has been checked at large font. | `e2e/layout-contract.test.mjs:106` | S | Seed entries in the current month for the Day case, rerun, and fix any real overflow it finds. | Clipped text on phones with large system font. |
| **P-18** (QUA-4) | smoke.mjs reaches Budget only as the empty first-run page, so 'smoke passes' says nothing about Budget in use. | `e2e/smoke.mjs` | M | Add one seeded-Budget block: Home, add an expense, Summary, Day view, Add from messages; no console errors. | The project's 'UI change is done' rule proves nothing for Budget. |
| **P-19** (QUA-13) | The Due heads-up editor may save the wrong lead days ([30,14,7,0] instead of [14,7,0]). Reproduces alone; not yet diagnosed. | Due: e2e `qa-notes-due` N-030, N-080, N-093 | S | Reproduce by hand (toggle 30/14/7 days and On the day, save, reopen); fix the pill logic or the test. | Reminders ring on days the person turned off. |
| **P-20** (QUA-12) | The newest QA APK is from 29 Nov, before Phases 1-5, and the build script builds from the main checkout, which can hold another agent's unfinished edits. | `scripts/build-android.sh`; `docs/BUILD-ANDROID.md` | S | Build from a clean commit in a worktree, then `scripts/build-android.sh qa install`. Fix the JDK folder name in the doc (+2, not +9). | The phone test runs old or half-built code. |

## 3. Before release

| Id | What goes wrong | Where | Size | Fix | Risk if left |
|---|---|---|---|---|---|
| **R-1** (DAT-2) | After a damaged load, the kept copy is never offered and the banner can be closed. Weekly auto-backup then runs and within about 2 weeks replaces all 3 good copies with near-empty data. | Storage banner, Backup: `persistence.ts:751-763`; `App.tsx:225-247`; `autoBackup.ts` | M | Add 'Save the damaged copy' to the banner and Backup page. Skip auto-backup while the damaged copy exists and nothing was restored. | Total loss of the person's data after one bad load. |
| **R-2** (DAT-4, SCA-1) | Every change, even a pause while typing on the keypad, rewrites the whole data file (3.6 MB at 20,000 entries) through the bridge into one Android preferences file. | Saving: `boot.ts:33, 45`; `persistence.ts:774`; Preferences.java:43 | M | Save input, drafts, settings, budget and inbox under separate keys and write only what changed. Add a timed one-write test at 20,000 entries. See decision D-5. | Lag, and 'app not responding' on slow phones after a year or two. |
| **R-3** (DAT-5, SCA-4) | Captured messages are removed from the phone queue once data reaches memory, not disk (Android apply()). A kill or power cut in that window loses them. | Bank messages: `inbox.ts:461`; Preferences.java:43 | M | Ack on the next launch once the items are confirmed loaded, or add a native write that uses commit() for the drain. | Rare, silent loss of captured payments. |
| **R-4** (DAT-3) | On load, stopped bills count toward the 100-bill cap (the store counts only live ones). Past 100, the next launch silently drops the oldest bill, which can be rent. Confirmed with a scratch test. | Load: `persistence.ts:670`; `app.ts:718, 1269, 1285` | S | Count only live bills in the load cap, with a high hard stop for damaged files. Purge old stopped bills. Add the test. | A live bill stops being tracked without a word. |
| **R-5** (DAT-6) | Restore replaces everything with no way back, and the confirm shows only the backup's counts. Days used on a new phone before restoring vanish. | Backup: `BackupScreen.tsx:94-97, 127-130`; `app.ts:2429` | S | Show 'N entries added after <backup date> will be removed'. Keep a pre-restore snapshot and offer 'Undo restore'. | Recent entries and captured payments lost. |
| **R-6** (REM-6) | An autopay bill adds its entry on the due day and the bank debit message is added too, so it is counted twice unless the names match ('Electricity' vs 'BESCOM' does not). | Recurring, Bank messages: `recurring.ts:260`; `inbox.ts:370` | M | Count a same-amount entry within a day on the bill's account as that period's payment and tag it. In planDrain, match messages against autopay bills due within a day. | Bills counted twice in the month and the limits. |
| **R-7** (REM-8) | 'Also ignore future messages from HDFCBK' hides every message from that bank. The 'This payee only' chip makes no rule at all. | Review payments: `ReviewPaymentsPage.tsx:103-107, 161-166`; `smsIgnore.ts:55` | M | Add a payee rule (payeeKey) and make it the default. Say plainly that a sender rule hides all of that bank's payments. | Every future payment from one bank silently dropped. |
| **R-8** (JOU-10) | Net worth is still the old screen: card owed from Budget is never counted. Someone owing ₹40,000 on cards sees a total ₹40,000 too high. | Net worth: `PortfolioScreen.tsx:82`; `budget.ts:1071` netWorthCardBills (no caller) | L | Build Phase 6 (P6-6 to P6-11). Use netWorthCardBills only, never also a typed 'Card due' holding for the same card. Until then say card bills are not counted. | A wrong net worth figure. |
| **R-9** (JOU-6) | Deleting a recurring bill's entry after Mark paid or autopay leaves the reminder moved on, so that period drops out of Planned and Still to come and nothing reminds. | Entry delete: `app.ts:1640-1656`; `recurring.ts:319-334` | M | As for card bills: when the deleted entry was that period's only payment, move the reminder back (and again on Undo). | An unpaid bill forgotten. |
| **R-10** (JOU-7) | 'Undo last payment' on the bill page leaves the fees that were added to 'Owed on this card now', so the card owes that fee for good. | Card bill: `app.ts:1331-1335, 1390-1410` | S | Save the raise on the payment entry and reverse it in undoCardPayment and deleteExpense; add a test. | What the card owes is overstated. |
| **R-11** (REM-4) | Card bill phone reminders ring for a ₹0 bill, a credit or a bill already paid. The bell, which reads the bill, shows nothing while the phone rings. | Notifications: `app.ts` cardBillReminderPatch ~822; `notifications.ts:37`; `bell.ts:101` | M | Use cardBillReminderWanted and cardBillReminderDay when planning, on Resume and on turn-on. | People learn to ignore reminders. |
| **R-12** (JOU-4) | A varying bill on autopay (a power bill on auto-debit) adds nothing and stays overdue with no message. The form offers both switches. | Recurring form: `recurring.ts:257`; `RecurringForm.tsx:246-255` | S | See decision D-4. Default: allow it, and have Calc ask the amount on the due day. | The bill is never recorded. |
| **R-13** (MON-5) | A weekly ₹500 bill not on autopay, left unticked since 1 Sep, shows December planned as ₹9,000 across 18 payments. | Recurring totals: `recurring.ts:331-332` | S | Show overdue payments from earlier months on their own line, outside Planned (decision D-3). | A planned figure several times too high. |
| **R-14** (MON-4) | After a subcategory is deleted (Food › Swiggy), the Food page says ₹400 spent but its list holds ₹1,400; all time and Search say ₹1,400. | Category page, Search: `budget.ts:900, 1492`; `CategoryPage.tsx:45, 57-59` | S | Resolve the category in entryMatches the way summarise does (live parent and child only), or move entries to the parent on delete. | Two different totals for one category. |
| **R-15** (MON-7) | After a ₹1,000 payment and a ₹500 refund, the review Done page reads 'Added 2 · ₹1,500': money in is added to the spent total. | Review payments: `messageReview.ts:51`; `ReviewPaymentsPage.tsx:80, 145-146` | S | Store the entry kind with each outcome; total spending only, refunds and income on their own line. | A wrong summary right after reviewing. |
| **R-16** (MON-6) | Someone starting on 28 Oct (₹2,000 in 4 days) who then spends ₹30,000 in Nov is told 'usually ₹16,000', about half a real month. | Limits suggestion: `limits.ts:94, 148-153` | S | Skip the first tracked month when its first entry falls after about day 7, or scale it by days tracked. | A limit set far too low, then constant 'over' alerts. |
| **R-17** (MON-8) | Spending marked 'Credit card' with no card picked shows under Cash. After a card is deleted, all its charges this month move to Cash. | Paid with: `paidWith.ts:66-68` | S | Split the rest by mode: Cash, then 'Credit card, no card named' and so on. | Card spending labelled as cash. |
| **R-18** (MON-9) | A charge dated in February counts in 'owed now' today: card page, credit used and Net worth all include it. | Card owed: `budget.ts:1026-1045` | S | Count only entries on or before today in owed and Net worth; show later ones as scheduled. | Owed overstated. |
| **R-19** (SCA-3) | The 20,000 entry cap is a dead end after about 2 years 2 months at 25 entries a day; then manual adds fail and automatic adds stop with no message. | Entries: `budget.ts:743`; `app.ts:737, 763` | M | Warn at 90%. Raise the cap once storage is split, or archive closed years (decision D-6). | The app quietly stops recording. |
| **R-20** (SCA-5, DAT-10) | The weekly automatic backup is plain JSON in Download/Calc even with Lock Calc on: every entry, card last 4 digits, UPI ids, payees, notes, net worth. | Backup: `App.tsx:236`; `backupFile.ts:69` | M | When Lock Calc is on, lock automatic copies (decision D-7). Until then, say beside the switch that the copy is not locked. | Anyone with the phone's files or a USB cable reads all finances. |
| **R-21** (SCA-6) | Reminder notifications show the bill amount on the lock screen, even with Lock Calc on. | Notifications: `notifications.ts:57` | S | When Lock Calc is on, use a private-visibility channel or leave the amount out. | Amounts visible to anyone near the phone. |
| **R-22** (SCA-11) | There is no store build without the SMS permissions, and the privacy policy, Play declaration and listing are not done. | Android: `android/app/build.gradle:45-64`; `docs/PLAY-SMS-POLICY.md` | M | Add a store build type that removes the SMS permissions and receiver; write the privacy policy; lead the listing with budgeting (decision D-8). | Play Store rejection. |
| **R-23** (QUA-3) | Nothing enforces the browser tests: no CI, the pre-commit hook runs only `npm run check`, and smoke is not in `npm run e2e`. That is how the SIP rename went unnoticed for a month. | Quality gate: `scripts/githooks/pre-commit`; `e2e/run-all` | M | Put smoke plus a short Budget set (budget, cardbill, recurring, review-payments, messages-list) in e2e:fast and run it in a pre-push hook or CI. Add 'renamed a UI string: grep e2e' to the build checklist. | Suites go stale again. |
| **R-24** (QUA-11) | No working large-data check: perf.mjs asserts nothing, the 3,000-row case B-114 is dead, nothing exercises 20,000 entries. | `e2e/perf.mjs`; `qa-budget-new` B-114 | M | Revive B-114 and add a 20,000-entry run with time limits (open Budget, search, Summary) under 4x CPU throttle. | Slowness on real phones goes unseen. |
| **R-25** (SCA-7) | Every launch reads, parses and checks the whole 3-5 MB data file before first paint (32 ms on a Mac, an estimated 150-250 ms on a phone). | Start: `main.tsx:42`; `persistence.ts:746-756` | M | Measure on the QA phone with a 20,000-entry seed. Run the full check only after an upgrade or a restore. | Slow start for long-time users. |
| **R-26** (QUA-5) | 39 stale cases in qa-budget-new hide real coverage: statement CSV, Repeats and bills, refund, Paid with. | `e2e/qa-budget-new` | M | Repoint to the new text ('Needs a look', 'Review N payments'), read the whole page, seed one expense. | Those features have no working browser test. |
| **R-27** (REM-13) | Entries auto-added from messages skip the card-bill reminder update that every other route does. | Bank messages: `store/app.ts:1454` commitDrain | S | Call syncCardsMoved(before, plan.entries) in commitDrain. | Card bill reminder on the wrong day after auto-adds. |
| **R-28** (REM-11) | A card bill notification shows no amount; a varying bill shows its typed amount instead of the estimate or 'Amount varies'. | Notifications, bell: `notifications.ts:57`; `bell.ts:141` | S | Pass an amount resolver: still owed for card bills, billEstimate for varying bills. | A less useful, sometimes wrong reminder. |
| **R-29** (REM-10) | Every notification offers 'Mark paid' and 'Snooze 1 day', even to-dos, a SIP note and autopay bills that pay themselves. | Notifications: `notifications.ts:121-123` | S | Register two action types (payment and task); no Mark paid on autopay rings. | Confusing; Mark paid on autopay risks a double entry. |
| **R-30** (DAT-7) | Deleting a category and removing a plain reminder cannot be undone, against the rule 'every delete is undoable'. | Category edit, Due: `CategoryEditSheet.tsx:165`; `app.ts:1856, 2270` | S | Wrap both in undoable(); the category is already soft-deleted, so Undo only clears deletedAt. | A mis-tap loses a category's limits or a reminder's history. |
| **R-31** (JOU-11) | Ignoring a sender deletes their pending payments from the inbox; 'Stop ignoring' does not bring them back (only the 6-second Undo does). | Ignored senders: `app.ts:1599-1601, 1610` | S | Keep them as rejected with an ignoredBy key and restore them on Stop ignoring. | Payments lost after a wrong ignore. |
| **R-32** (JOU-9) | A charge dated the same day as 'Owed on this card now' is left out of what is owed, and the first add gives no hint. | Add card: `budget.ts` cardMove; `InstrumentForm.tsx:260` | S | Show the hint on the first add too, or save a time and count entries added after it. | Owed understated by that day's charges. |
| **R-33** (JOU-12) | Changing a limit, or emptying the box to clear it, has no confirm and no Undo. | Limits: `app.ts:1709-1725`; `limits.tsx:105` | S | Wrap the save in undoable with words naming the old limit (Step 7.2). | A limit lost by one tap. |
| **R-34** (SCA-12) | The live currency rates fetch shows the phone's IP and time of use to frankfurter.dev, so 'nothing leaves the phone' is not strictly true. | Currency tool: `currencyRates.ts:28` | S | Name the call in the privacy policy and Data safety form; optionally a 'Live rates' switch. | Policy text that does not match the app. |
| **R-35** (QUA-10) | The same page is 'Add from messages' in the menu and title but 'Add from bank messages' in the empty-state action and the tour. | `BudgetScreen.tsx:332`; `tours.ts:55-57` | S | Use 'Add from messages' everywhere; update the tests that search the old name. | People and tests look for two names. |
| **R-36** (QUA-6) | The notes-todo browser suite cannot start on a clean install (it imports esbuild, which is no longer installed). | `e2e/notes-todo.test.mjs` | S | Add esbuild as a dev dependency (`npx npm@11 install -D esbuild`) or drop the import. | To-do has no browser coverage on a fresh clone or in CI. |
| **R-37** (QUA-14) | docs/TESTING.md still says 3,508 tests (now 5,117); its phone checklists were never run on a Phase 1-5 build; Android JVM tests are in no gate. | `docs/TESTING.md`; `SmsQueueStoreTest` | S | Update the counts to point at SESSION-STATE, run `gradlew testDebugUnitTest` with each QA build, tick the phone checklist. | False confidence from old numbers. |

## 4. Later

| Id | What goes wrong | Where | Size | Fix | Risk if left |
|---|---|---|---|---|---|
| **L-1** (MON-13) | At 20,000 entries an autopay run adds no entry but the reminder still moves on, so the bill disappears without a word. | Recurring: `app.ts:763, 1240-1253` | S | Do not move the reminder when the entry could not be added; say 'Entries full'. | A bill vanishes (only at the cap). |
| **L-2** (REM-12) | Pause deletes the reminder and Resume makes a new one, so paid history and an unpaid overdue period are lost. The pause toast has no Undo. | Recurring: `store/app.ts` pauseBill, resumeBill | M | Keep the reminder with a paused flag; keep an unpaid overdue period on resume; add Undo. | Lost history; an overdue period forgotten. |
| **L-3** (REM-15) | 'Already recorded' links a message to any entry: a refund to an expense, or two messages to one entry. | Bank messages: `store/app.ts:1412` linkInboxToEntry | S | Require the same direction, a close amount and date, and an entry not already linked. | Wrong links, a payment never counted. |
| **L-4** (JOU-15) | The message scan offers no refund or income messages, so a refund to a card never lowers what it owes unless typed. | Add from messages (Step 5.3 note) | M | Offer a credit to a known card as a refund, a credit to an account as money in. | Owed overstated after refunds. |
| **L-5** (MON-11) | Refunds net off in the month total and limits but not in Home's day totals; a refund on the 1st makes Spent negative and 'left' bigger than the limit. | Home: `budgetHome.ts:32-33`; `budget.ts:1385` | S | One rule everywhere (decision D-2); at least clamp at ₹0 and say '₹X refunded'. | Confusing negative spend. |
| **L-6** (MON-12) | 'Paid bills' and 'Last payment' list a payment dated before the opening-owed day, which the maths ignores; Edit lets a payment move there silently. | Card bill: `cardBill.ts:193-201`; `CardBillPage.tsx:322` | S | Pass owedCountsAfter into cardBillPayments; give Edit the same date rule as Mark paid. | A listed payment that does not count. |
| **L-7** (DAT-11) | Deleted entries are kept 7 days (counted in the cap and backups) but there is no way back once the Undo bar is gone. | Budget: `app.ts:551`; `memory.ts:103` | M | Add a 'Recently deleted' list for entries (decision D-9). | A wrong delete noticed late is final. |
| **L-8** (DAT-9) | Exporting a backup while the data came from a newer build (read-only) writes a file that silently leaves out the newer data. | Backup: `BackupScreen.tsx:48`; `boot.ts:42` | S | Warn before export in the newer or damaged state, or export the stored text unchanged. | A 'safe copy' that is incomplete. |
| **L-9** (JOU-13) | Money in cannot say which account it went into (spec gap 11 answered yes). | Add expense: `sheets.tsx:244-248` | S | Add an optional 'Into which account' picker, saved and backed up. | Missing detail the owner asked for. |
| **L-10** (MON-10) | Search with Type = Refund shows '3 entries · −₹1,500' while each day row shows '+₹500'. | Search: `budgetSearch.ts:95-96`; `SearchScreen.tsx:167` | S | For the refund type, show the plain sum with '+', like the day rows. | Confusing sign. |
| **L-11** (MON-14) | 'A day' means what you can still spend on Home but what you spent on average on the category page. | Category page: `CategoryPage.tsx:97` | S | Rename the category tile 'Average a day'. | Misread figure. |
| **L-12** (SCA-8) | Each saved entry recomputes card bills over all entries per card (about 100 ms on a phone with 15 cards); some card figures recompute on every render or keystroke. | `cardBill.ts:120, 144`; `BudgetScreen.tsx:138`; `PaidWithPage.tsx:232`; `InstrumentForm.tsx:322` | S | One pass grouping entries by card, cached on the expenses array. | Small lag for heavy users. |
| **L-13** (SCA-9) | Search sorted by amount builds a new Decimal in every comparison: about 250 ms per keystroke on a phone at 20,000 entries. | Search: `budgetSearch.ts:77, 91`; `SearchScreen.tsx:158` | S | Convert amounts once, then sort; useDeferredValue on the words. | Laggy search box. |
| **L-14** (SCA-10) | 'Show all' on Home draws the whole month at once (about 750 rows for a heavy user). | Home: `BudgetScreen.tsx:193` | S | Use the 60-rows-at-a-time list Search and Category already use. | A brief freeze on tap. |
| **L-15** (SCA-13) | The local plugins exist only on Android; on iOS a manual backup fails and the weekly copy reports failed forever. | `backupFile.ts:43-50, 69-80` | M | Check the platform before calling them; on iOS use the share sheet and file storage. | Blocks the iOS port. |
| **L-16** (SCA-14) | The 'never touches the browser' test covers only engine, but the money logic lives in lib (budget, cardBill, limits). | `architecture.test.ts:93-101` | S | Apply the purity test to a named list of pure lib files, or move them into engine. | A browser import creeps into money logic unseen. |
| **L-17** (QUA-7) | The calculator accepts 600 typed characters; the 500 limit is checked only on '='. | Calculator: `tokenizer.ts:17` | S | Stop accepting characters past 500 at entry and on paste, with a short message. | A pasted line fails only at the end. |
| **L-18** (QUA-8) | A 40-digit number on a notes list line is accepted and the total shows '₹1E+40'. | Notes lists (qa-notes-due N-051) | S | Refuse amounts above a sane cap in plain words, or format with grouping. | Money in exponent form. |
| **L-19** (QUA-9) | Test-only: N-104 measures the 22px tick box, not its 48px wrapper; N-024, N-031, N-038 hang on a tick that moves the row. | e2e `qa-notes-due` | S | Measure the wrapper; use click() instead of check(). | False reds. |

## 5. Decisions needed from you

Only real choices; everything else above has one sensible fix. If you say nothing, I would go with the recommendation.

- **D-1. 'Add' on an ATM cash withdrawal from Not an expense: is that spending? (P-7)**
  My recommendation: No. Save it as a move to cash (a transfer). Cash you then spend is added as you spend it; counting the withdrawal too would count it twice.
- **D-2. Refunds: net them off on Home's day totals too, or only in the month total? (L-5)**
  My recommendation: Net them off everywhere, so every figure agrees, and clamp Spent at ₹0 with a line '₹X refunded'.
- **D-3. Overdue recurring payments from earlier months: inside this month's Planned, or on their own line? (R-13)**
  My recommendation: Their own 'Overdue' line above Planned. Planned then means this month only.
- **D-4. A varying bill on autopay (power bill on auto-debit): allow it or hide autopay? (R-12)**
  My recommendation: Allow it. On the due day Calc asks the amount (notification and Home row) and adds the entry when you answer.
- **D-5. Storage: split the one data file into separate keys now, or move Budget to its own file split by year? (R-2)**
  My recommendation: Split keys before release (about a day, low risk). Move Budget to files later, together with raising the entry cap (D-6).
- **D-6. The 20,000 entry cap: raise it, or archive closed years? (R-19)**
  My recommendation: Warn at 90% now. After the storage split, archive each closed year to its own file and keep the cap for the live years.
- **D-7. Automatic backups while Lock Calc is on: lock them (passphrase set once) or only warn? (R-20)**
  My recommendation: Lock them with a passphrase set once, so a copy still restores on a new phone. A phone-only key would make the copy useless if the phone is lost.
- **D-8. First Play Store release: ship a build without SMS reading, or go through the SMS declaration first? (R-22)**
  My recommendation: Ship the no-SMS store build first; submit the SMS version once the privacy policy and declaration are done. Bank messages stay in the QA build meanwhile.
- **D-9. Deleted entries: add a 'Recently deleted' list, or remove them at once? (L-7)**
  My recommendation: Add the list (7 days, like notes). It matches 'every delete is undoable' and costs little.

## 6. Test plan

### 6.1 The 14 journeys

"Works" means a committed test proves each step; it does not mean the step has run on a phone.

| # | Journey | State | Proof or gap |
|---|---|---|---|
| 1 | First run: set a limit, add the first expense | Works | firstRun.test.tsx (24 cases), e2e budget FR cases |
| 2 | Daily add: a sum, a refund, money in | Works, thin proof | Sums: addKit.test.ts; money in: income.test.ts. Refund and money in typed on the Add page only in stale qa-budget-new. No 'Into which account' (L-9) |
| 3 | Edit and delete an entry, Undo | Works | e2e budget (Delete, then Undo); income.test.ts. An edit has no Undo, only the edit trail |
| 4 | Add a credit card with an amount owed, spend on it | Works, one trap | instrumentFormCards.test.tsx, e2e cardpage. Same-day charge left out of owed (R-32); new card shows overdue (P-6) |
| 5 | Card bill: open, part, full, overpay with fees, reminder moves on | Broken from Home, bell and Due | Works from the bill page (cardBill.test.ts rows 1-10, e2e cardbill). Home and bell open Recurring (P-2); Due and notification Mark paid record nothing (P-1); Undo leaves the fee (R-10) |
| 6 | Recurring bill: autopay vs manual, Mark paid, pause, stop | Broken: no Mark paid in Budget | Add, pause, resume, edit, stop and Undo: e2e recurring, recurringPage.test.tsx. Mark paid only in Due (P-3); wrong empty copy (P-13); deleting a paid entry loses the period (R-9) |
| 7 | Varying bill: estimate, Mark paid with the amount | Broken in part | Estimate: recurring.test.ts, recurringPage.test.tsx. Mark paid only in Due (P-3); varying plus autopay does nothing (R-12) |
| 8 | Bank messages: turn on, review, add, ignore sender, card bill to Mark paid | Works in the browser; phone untested | e2e review-payments, messages-list, learnedAndCapture.test.tsx. Capture itself is phone-only. Duplicates dropped (P-8), switch out of sync (P-10), Stop ignoring (R-31) |
| 9 | Limits: set, near 75%, over, notification, change | Works in the app | limits.test.ts, bell.test.ts, e2e notifications. No phone notification for limits; change has no Undo (R-33); Limits pages are Step 7.1 |
| 10 | Search, filter, open an entry | Works | e2e search |
| 11 | Net worth: holdings, update values, card bills inside | Broken: card bills missing | Old screen works (portfolio.test.mjs, store/portfolio.test.ts). Card bills, change since last update, Update N values, Past values: Phase 6 (R-8) |
| 12 | Backup, then restore on a clean install | Works on the web; phone untested | backupRoundTrip.test.ts, restore.test.ts, e2e backup-lock. Phone: permissions, re-armed alarms, capture switch (P-10) |
| 13 | Delete a card, then Undo | Works | cardPage.test.tsx, app.test.ts deleteInstrument |
| 14 | Month change and the Home states | Broken: month end while open | States: firstRun.test.tsx, budgetHome.test.ts. Month change while open not followed (P-12); 'Month turned over' is Step 7.2 |

**Undo sweep:** missing on changing or clearing a limit (R-33), editing an entry (edit trail only), Stop ignoring after 6 seconds (R-31), deleting a category or a plain reminder (R-30), and Undo last payment with fees, which undoes only part (R-10).

**New suite to write (P-15):** `e2e/journeys` with real taps, no seeded shortcuts, for journeys 1, 4, 5, 6, 8 and 13. Journey 5 must start from the Home bill row and from Due; journey 6 must record Mark paid from the Recurring page.

### 6.2 Failing browser suites on the committed code

| Suite | Pass / fail | Class | What to do |
|---|---|---|---|
| qa-budget-new | 75 / 39 | Stale | Rewrite (R-26): seed one expense, new list text, read the whole page; B-114 becomes the 3,000-row gate |
| qa-notes-due | 64 / 13 | Mixed | N-010, N-002, N-051, N-052, N-055 stale copy; N-024, N-031, N-038 harness (`check()` on a moving row); N-104 measures the wrong box; **N-030, N-080, N-093 undiagnosed (P-19)** |
| shell | 283 / 4 | Stale | SH-A09, SH-A15, SH-R07 expect "No spending yet"; SH-Y-EDGE-settings expects a border the design removed |
| onboarding | 4 / 6 | Stale | Budget tour row is hidden on first run on purpose |
| smsinbox | 30 / 1 | Stale | IN19 looks for the capture button on the empty Budget page |
| phase2 | 16 / 1 + crash | Stale | `--alert` is now `--warn`; SIP title is "SIP: regular investing" |
| tools2 | 200 / 8 | Stale | Same SIP rename |
| import | crash | Stale | Looks for "Add from bank messages" |
| rules | crash | Stale | Looks for the "Categories and cards" tile, now "Limits" |
| layout-contract | crash | Stale | Day case clicks a row the seed no longer shows; no checks ran (P-17) |
| tools1 | 461 / 2 | Harness | Currency offline cases; not Budget |
| calculator | 281 / 1 | **Real (low)** | CALC-056, 600 characters accepted (L-17) |
| notes-todo | not started | Environment | esbuild missing on a clean install (R-36) |

**To rewrite in the cleanup pass (P-16):** qa-budget-new, shell (4 cases), onboarding, smsinbox IN19, phase2, tools2, import, rules, layout-contract, and the stale qa-notes-due cases. Then add smoke and a short Budget set to a gate that runs before every push (R-23), so renamed buttons are caught the same day.

### 6.3 Phone checklist (Calc QA, built from a clean commit, P-20)

From `docs/TESTING.md` section 3 (items 1 to 18) and section 4 (reminders at 9:00, reboot, force-stop, battery saver, Mark paid and Snooze on the notification), plus these cases from this audit:

| Case | Expect | Item |
|---|---|---|
| Card bill notification: tap Mark paid | Opens the card's Mark paid page, filled with what is still owed; the payment is recorded | P-1 |
| Home bill row and bell card-bill row | Open the card's bill page | P-2 |
| Notes and reminders off: tap a varying bill's notification | Opens Budget and asks the amount | P-3 |
| Pay a bill in the app, then tap the old notification's Mark paid | Nothing is added twice; the app just opens | P-4 |
| Snooze a card bill heads-up | Due date unchanged; only the next ring moves | P-9 |
| Two identical bank messages an hour apart (fake messages, `PHONE-TESTING-GUIDE.md`) | Both reach the app | P-8 |
| Restore a backup with capture off while it is on; restore 'on' on a fresh install | The page shows what the phone really does | P-10 |
| Leave the app open across midnight on the last day of a month | Home moves to the new month | P-12 |
| 200% font at 360 px on Budget pages | No clipped text or overlaps | P-17 |
| 20,000-entry seed: launch, type on the keypad, open Budget, search | Times written in SESSION-STATE; no "not responding" | R-2, R-25 |
| Lock Calc on: a bill reminder on the lock screen | No amount shown | R-21 |
| `gradlew testDebugUnitTest` with the QA build | Green | R-37 |

Write each result in `docs/VERIFICATION.md` under its heading, and the counts in `docs/SESSION-STATE.md`.

## 7. How these map to the build plan

Step 5.4 is already built (it is the audited commit). The fixes go into a new **Phase 8: Hardening**, split in two: **8A runs now, before Phase 6**, because the phone test needs it; **8B runs after Phase 7**, before release. A few items belong to steps that are not built yet and go there instead.

**Into existing steps**

| Step | Takes |
|---|---|
| Phase 6 (P6-6 to P6-11) | R-8 card bills in Net worth. Use `netWorthCardBills` only; never also a typed 'Card due' holding for the same card |
| Step 7.1 Limits page | R-16 limit suggestion skips a partial first month |
| Step 7.2 Edit, delete confirm, month turned over | R-33 limit Undo, R-30 Undo for category delete and reminder remove |
| Step 7.3 Settings pages | The Bank messages page shows capture status read from the phone (the display half of P-10) |
| Later (build plan) | L-4 refund and income messages, L-9 Money in account, L-15 iOS plugins |

**Phase 8A: before the phone test (about 10 to 13 days)**

| Step | What | Items | Size |
|---|---|---|---|
| 8.1 | Bill payment routing: one store action for Mark paid, Snooze and tap, tested per kind; card bills go to payCardBill; Home and bell open the bill; Mark paid and Skip in Recurring; old notifications ignored | P-1, P-2, P-3, P-4, P-14 | L |
| 8.2 | Snooze keeps the due date (snoozedUntil) | P-9 | M |
| 8.3 | Card bill maths: refund after statement, new card with owed, and while there Undo with fees and the same-day charge | P-5, P-6, R-10, R-32 | M |
| 8.4 | Bank messages correctness: transfers, identical payments, capture switch sync, cap in the drain, card reminder sync | P-7, P-8, P-10, P-11, R-27 | M |
| 8.5 | Month change while open, Recurring empty copy, one name for Add from messages | P-12, P-13, R-35 | S |
| 8.6 | Test gate: notification tests, journeys suite, stale suites, layout-contract, seeded smoke, Due lead pills, esbuild | P-14 tests, P-15 to P-19, R-36 | L |
| 8.7 | QA build from a clean commit and the phone checklist (6.3) | P-20 | M |
| 8.8 | Backup logic (no screens): sections, file format with a sections list, restore only ticked sections, safety copy and Undo, steps after a restore (backup steps B.1 to B.5, section 8) | B-1, B-3 | M |

**Phase 8B: before release (after Phase 7, about 4 weeks)**

| Step | What | Items | Size |
|---|---|---|---|
| 8.9 | Storage: separate keys, durable SMS ack, faster start, cap warning | R-2, R-3, R-25, R-19 | L |
| 8.10 | Data safety: damaged-load copy and auto-backup pause, live bills kept on load, Undo restore | R-1, R-4, R-5 | L |
| 8.11 | Money figures agree: autopay vs messages, deleted bill entries, overdue line, subcategory totals, review total, Paid with, future charges, varying autopay | R-6, R-9, R-12, R-13, R-14, R-15, R-17, R-18 | L |
| 8.12 | Reminders polish: no rings for paid card bills, amounts in notifications, two action types | R-11, R-28, R-29 | M |
| 8.13 | Bank message rules: payee rule by default, Stop ignoring brings payments back | R-7, R-31 | M |
| 8.14 | Privacy and store: locked auto-backup, lock-screen amounts, no-SMS store build and policy, currency call disclosed | R-20, R-21, R-22, R-34 | L |
| 8.15 | Release gate: pre-push or CI, large-data run, qa-budget-new revived, TESTING.md and JVM tests | R-23, R-24, R-26, R-37 | L |
| 8.16 | Backup by section pages: Backup page with five ticks, Restore page; canvas drawing first (backup steps B.6 to B.9, section 8) | B-2, B-4 | L |

The 19 later items wait until after release, unless one comes up while its screen is open anyway (for example L-5 with D-2, or L-12 to L-14 if the 20,000-entry run in 8.14 shows lag).

## 8. Backup by section: Notes, reminders, Calculator and Budget (added 2026-12-18)

The owner asked (18 Dec) that data safety covers every part of the app, not only Budget, and that the person can choose which sections to back up and restore. The study is `docs/budget/reviews/2026-12-18-backup-all-modules.md`. In plain words:

**What happens today.** One backup file holds everything: Calculator and Tools, Notes and To-do, Due reminders, Budget and Settings. Restore replaces everything on the phone. It makes no safety copy first and has no Undo. A file that is missing a section wipes that area (test K16).

**The three biggest gaps**

| Id | What goes wrong | Size | Fix |
|---|---|---|---|
| **B-1** | Restore is all or nothing, with no safety copy and no Undo. | M | Before any restore, save an automatic copy of the current data. Show an Undo (and a "Put back" row for 7 days). |
| **B-2** | A bill lives in three places: the Budget bill, a Notes task card and a reminder. Splitting a backup naively would break bills and card-bill reminders. | M | Budget carries its own bill cards and their reminders. Say so on the Backup page ("Budget includes its bills and bill reminders"). |
| **B-3** | Phone state is copied blindly from the file: the bank-message capture switch, backup dates and the weekly auto-backup switch, without checking permissions. | S | Keep device fields on the phone. After a restore, read the real permission and make the switch match (this also closes P-10). |

**The feature: choose what to back up and restore** (new step, size L overall)

- **Five sections:** Calculator and Tools, Notes and To-do, Reminders (Due), Budget, Settings. All ticked by default.
- **Backup page:** a tick per section with its count and size, a line for what depends on what, "Save backup", the passphrase as today.
- **Restore page:** shows what the file holds, lets the person tick which sections to restore, says for each "Replaces your N notes", warns about links, then "Restore N sections". An old backup file still opens and counts as "everything".
- **Rules for a partial restore:** each section replaces only itself; links that point at something not in the file are handled explicitly (the study lists each one); the current data is saved first.
- **Needs a design first:** the section ticks and the Restore page are not on the R1 boards (F10-10-Backup). Step B.6 draws them on the canvas so you can look before the build.

| Step | What | Size |
|---|---|---|
| B.1 | Which section owns each piece of data, counts and sizes, with a test that no field is left out | S |
| B.2 | Backup file format 2 (a list of sections inside the file); old files load as everything | S |
| B.3 | Restore only the ticked sections, with all the link rules, and tests for every combination | M |
| B.4 | Safety copy before a restore, Undo toast, "Put back" row for 7 days | S |
| B.5 | After a restore: re-add due bills, clean the trash, sync the capture switch, remind about reliable reminders | S |
| B.6 | Draw the ticks on the Backup board and the Restore page on the canvas | S |
| B.7 | Backup page with the five ticks (built on the Step 7.3 Settings pages) | M |
| B.8 | Restore page | M |
| B.9 | Browser tests and screenshots, docs, phone checklist: restore on a second phone, reminders still ring | S |
| Later | Merge mode for Notes and Budget entries (restore without replacing) | M |

**Order and place in the plan.** B.1 to B.5 (the logic, no screens) can start now and belong in Phase 8A, because the phone test includes "restore on a clean install" and B-1 and B-3 matter there. B.6 can be drawn in parallel. B.7 and B.8 come after Step 7.3 (the Settings pages). B.9 last. The logic is **Step 8.8** in Phase 8A; the pages are **Step 8.16** in Phase 8B. (Section 7's old steps 8.8 to 8.14 are now 8.9 to 8.15.)

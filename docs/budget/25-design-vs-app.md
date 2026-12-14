# Design against the app: what matches, what does not

Written 2026-12-13, on the owner's instruction: Flows 1 to 9 are final (the simple flow "Flow S" is paused and left out); now find what the app has that the design lacks, and what the design has that the app lacks, so the two stay in sync.

Updated 2026-12-14: board ids below follow the canvas as it stands (Net worth is Flow 11; Settings is Flow 10 in the final zone; Money in is part of Add expense). Current status is in `28-handoff-2026-12-14.md`.

Labels: ✅ read in code (file named) · ⚠️ inferred, not opened in code · ❌ not in the app. The app was read from `src/features/budget`, `src/features/settings`, `src/lib/budget.ts`, `recurring.ts`, `inbox.ts`, `captureStatus.ts`, `portfolio.ts`. Nothing in the app was changed.

Status codes used below: **Match** (design and app agree), **Design ahead** (designed, not built: goes into the build plan, `26-build-plan.md`), **App ahead** (built, not designed: now drawn in Flow 10 on the canvas, highlighted for review), **Differs** (both exist, but they disagree: needs a decision).

## 1. One-line verdict

| Flow | Verdict |
|---|---|
| 1 First run | **Match** ✅ `FirstRun.tsx`, `settings.budgetStart`; built 2026-12-09 (see `SESSION-STATE.md`) |
| 2 Add expense | **Differs** in form: the app is a sheet; the design is a full page (owner's rule, no bottom sheets for tasks). Fields and suggestions match ✅ `sheets.tsx`, `suggestFor` |
| 3 Home | **Mostly match** ✅ `BudgetScreen.tsx`. Differs: design bell page vs app "Needs attention" panel; design month grid vs app prev/next arrows. **App ahead**: Spending / Net worth switch |
| 4 Entries and search | **Match** ✅ `SpendSummary.tsx`, `DayView.tsx`, `FilterSheet.tsx`, `PaidWithTree.tsx` |
| 5 Limits | **Design ahead**: counts on pills, 25/50/75 marks, "Set ₹X" chips, add-category button. Category edit **Match** ✅ `CategoryEditSheet.tsx` |
| 6 Paid with, cards | Cards and types **Match** ✅ (`INSTRUMENT_KINDS`: credit, debit, bank, wallet). Card bill flow **Design ahead**. "Closed" card **Design ahead**, the app can only delete |
| 7 Every month, messages | **Design ahead**: the whole messages flow (list, card, off page, learned payees first). Repeating bill form **Differs** (section 3) |
| 8 Repair | Edit, delete with Undo, Export **Match** ✅ (`ExportSheet.tsx`, Undo snackbars). Undo failed, month rollover ⚠️ not opened |
| 9 Themes | **Match** ✅ Graphite, Marigold, Aurora (default). **Design ahead**: calmer header colour (`F9-7`) |

## 2. App ahead: built, not designed (now drawn as Flow 10, highlighted)

| App feature | Where in the app | New boards |
|---|---|---|
| Net worth: what you own and owe, split by kind, last 6 months, holdings | `BudgetScreen.tsx` switch, `PortfolioScreen.tsx`, `lib/portfolio.ts` | `F10-1e` (the way in) and `F11-1` to `F11-7` (first visit, add, net worth and its states, update old values, one holding, edit, past values). See `27-net-worth-flow.md` |
| Pause, Resume, Stop a recurring bill; edit (name, amount, how often, next date) | `BillsScreen.tsx`, `BillSheet` | `F10-6*` and `F10-7*` (empty, errors, after add, edit, paused, resumed, stop, after stop) |
| Edit a card or account; "Delete card or account" with a warning | `InstrumentForm.tsx` | `F10-8` (Edit details), card page `F10-8d`/`F10-8e`, delete confirm `F10-8f`/`F10-8g` |
| Reminder time, quiet hours, reliable reminders | `SettingsScreen.tsx`, `ReliableRemindersSheet.tsx`, `lib/quietHours.ts` | `F10-9a` (Settings) and `F10-9` (final) |
| Backup (passphrase, file), restore, weekly automatic backup, export | `BackupScreen.tsx`, `lib/backupCrypto.ts`, `autoBackup.ts` | `F10-10` (final) |
| Bank messages settings: capture on or off, **Review first or Auto-add the confident ones** (switches itself off if 2 of the last 10 auto-adds were undone), ignored cards and senders, delete captured messages | `settings/BankMessages.tsx`, `lib/captureStatus.ts` | `F10-11` |
| Entry kinds: spending, refund, money in, card bill payment, transfer between own accounts | `sheets.tsx` (`chooseKind`), `lib/budget.ts` (`SETTLEMENT_LABEL`) | Money in and Refund: a kind row on the Add expense page and the state `F2-15`. Card bill payment: from the card page. Transfer: not drawn |

Found while reading, not yet drawn: duplicate "twin message" merging (`lib/dupes.ts`, one payment sends two messages); "Auto-added" marker with Undo on an entry; the Inbox "To review" list (`InboxScreen.tsx`) beside "Add from messages"; scan range 7, 30, 90 days (`ImportScreen.tsx`).

Correction: an earlier note (`23-design-status-and-delta.md`) said the category screen can hide or merge categories. It cannot. It can add, rename, set a limit, choose months available, add subcategories and **delete** (entries stay as Uncategorised) ✅ `CategoryEditSheet.tsx`.

## 3. Design ahead, or differs: needs work in the app (or a design change)

| Design | App today | Gap and recommendation |
|---|---|---|
| Add expense as a full page (`F2-*`) | Sheet with a "More options" accordion ✅ | Rebuild as a page. Build item P1-2 |
| (D3 decided 2026-12-13: design now follows the app.) Repeating bill form `F7-2`: was "Every week", day chips, Ends "On a date" | Repeat is monthly, quarterly or yearly only; the next due date is a date; the end is "N payments left" ✅ `BILL_REPEATS`, `RecurringItem.remaining` | **Differs.** Recommend aligning the design to the app: drop "Every week", drop "On a date", keep "After N payments". Day chips are a nicer way to set the next date and can stay as a shortcut |
| Card bill: cycle timeline, Mark paid, Bill paid, reminder 3 days before, partial payment | Card has `statementDay`, `dueDay`; a card-bill reminder rings 1 day before; marking it done records no payment ✅ (`store/app.ts`, `17-card-bill-flow.md`) | Backlog B1 to B14 already written in `17-card-bill-flow.md`. Build item P3 |
| "Closed" card, Reopen | Only Delete ✅ `InstrumentForm.tsx` | ❌ Decided 2026-12-13 (D4): build later (P6), not in the first release. Drawn as the Close a card flow (`F10-8a` to `F10-8g`, `F6-2b`); rules in `26-build-plan.md` section 9 |
| Limits page: pills with counts, 25/50/75% marks, "Set ₹X" chips, "Add category" | Limits list in Manage; alert at 80% (`CLOSE_AT`) ✅ | Design ahead. Decision pending: pill at 75% or 80%. Build item P4 |
| Messages list with status line, filters with counts, bulk "Add N recognised", Undo toast | `ImportScreen.tsx`: Scan with 7, 30, 90 days, payee groups ("clubs") with a sheet, add or skip each ✅ | Design ahead. Rebuild the screen around the new list. The scan engine (`smsParse`, `dupes`, `inbox`) stays. Build item P2 |
| Decision card, one payment at a time; money in; card bill; Not an expense; ignore sender | `ReviewKit.tsx` rows with a main and outline buttons; `IgnoreSheet.tsx` ✅ | Design ahead. Build item P2 |
| Messages off page with explainer, full page | `CaptureExplainer.tsx`, a sheet ✅ | Rebuild as a page. Text corrected to the app's facts (encrypted on the phone, bank senders only). P2 |
| Learned payees first, "Picks for you / Asks you" | `RulesScreen.tsx` has a learned list under the rule form ✅; Auto after 2 confirmations (`AUTO_AFTER`) ✅ | Re-order the screen and add the status words. Small. P2 |
| Scan range "Pick dates" and "All messages" | 7, 30, 90 only; needs a native Android plugin change | Plugin change. P5, optional |
| Status line "Up to date · Check again" and check on opening | Scan only when the user taps | Small. P2 |
| Home bell page `F3-7` | "Needs attention" panel on Home ✅ | **Differs.** Decide one. Recommend keeping the panel (less to build) |
| Month grid sheet `F3-13` | Prev and next arrows ✅ `SpendSummary.tsx` | Design ahead, low value. Recommend dropping or P6 |
| Empty states `F3-3`, `F4-9`, `F4-10`, `F6-4`, `F5-2` | `EmptyState` component exists ✅ | Copy and shortcuts per `19-empty-states.md`. P4 |
| Calmer header colour (`F9-7`) | Token set in `lib/theme.ts` ✅ | Change two tokens per theme. P1-1 |
| Input style (boxed, underline, filled, floating), `V3` | Underline (PickerSelect) ✅ | Owner decision pending (recommendation A, boxed). Large if chosen. P1-3 |

## 4. Not checked in code (do before building)

Undo failed (`F8-3`) and month rollover (`F8-4`); the maths keys on the amount field (`F2-1b`); the duplicate warning on manual entry (`F2-10`); whether `chooseKind` forms for transfer and card bill payment need From and To accounts. Each needs a short read before its board is called final.

## 5. Where Net worth starts (decided D9, 2026-12-14)

Built today: the second view of the Budget tab's first screen (a Spending / Net worth switch, `BudgetScreen.tsx`). **Decided:** it shows only when the user wants it. A small trend icon in the Budget header, beside search and the bell, opens Net worth as its own page with Back and the hide-amounts eye (`PortfolioScreen.tsx` becomes a pushed screen; the switch and its unsaved view state go). From it: "Add to portfolio" opens Add; tapping a holding opens Update value; both return to Net worth. Boards `F10-1e` (the way in), `F10-1`, `F10-4`; the icon is drawn on every Home board. Check that the header fits at 200% font.

## 6. Bill nudge (2026-12-13, D6)

New, not in the app: a one-row bill nudge on Home 3 days before due, and a Bills section on a notification page. The app has only the Home "Needs attention" panel, which shows limits, not bills. Rules: `17-card-bill-flow.md` section 9; build item P3-4.

## 7. The delta list for the build (2026-12-14): what the app must change to match the final designs

Read with `26-build-plan.md` (phases and case matrix). "Files" are where the change goes in the app today.

| Design | App today | Change | Files | Phase |
|---|---|---|---|---|
| Calmer header colours, header colour choice | Graphite and Marigold headers are strong | Change two tokens per theme; a `headerColor` setting | `src/lib/theme.ts`, `src/features/settings/Appearance.tsx`, `designSystem` tests | P1-1, P1-1b |
| "Close to limit" at 75%, quarter marks | `CLOSE_AT = 0.8` | Change to 0.75; comments and tests | `src/lib/budget.ts`, `budget.test.ts`, `limits.tsx` | P4 (D1) |
| Add expense as a page with the Expense / Money in / Refund row | Sheet with "More options" and a `chooseKind` step | Full page; kind row; fewer fields for Money in and Refund | `sheets.tsx`, `formKit.tsx` | P1-2, P2 |
| Boxed inputs on every form | Underline style (`PickerSelect`, `FormField`) | One boxed look | `formKit.tsx`, `pick.tsx`, `global.css` | P1-3 (D5) |
| Toast with countdown bar and collapse; Undo toast 6 s | `SnackBar.tsx` bottom bar, 8 s, no bar | New `Toast`; fix 6 vs 8 s | `src/components/SnackBar.tsx` | P1-5 |
| Net worth: header icon, own page with Back, monthly "Update old values", one list by kind, change since last month | A Spending / Net worth switch on Budget | Pushed page; remove the switch; batch update action | `BudgetScreen.tsx`, `PortfolioScreen.tsx`, `lib/portfolio.ts`, store | P6-5 to P6-10 |
| Bank messages as a list with decision cards, learned payees first | `ImportScreen.tsx` scan with clubs and sheets | Rebuild around the new list | `ImportScreen.tsx`, `ReviewKit.tsx`, `RulesScreen.tsx`, `InboxScreen.tsx` | P2 |
| Card page (owed, bill due, credit used, key points), Close a card (only at ₹0), delete with what you lose and Undo | Edit form; delete with a warning | Card page, `closedAt`, shared "not closed" filter | `InstrumentForm.tsx`, `ManageScreen.tsx`, store | P6-4 (D4, later) |
| Add card: bank then card dropdowns, More details in place | Bank chips, sheet | Bundled bank and card list (verified), full page | `InstrumentForm.tsx`, new data file | P6-11 |
| Recurring: name, empty state, edit, pause, resume, stop with Undo | `BillsScreen.tsx` "Bills" with sheet actions | Rename, page forms, toasts | `BillsScreen.tsx`, `recurring.ts` | P3 |
| Card bills: mark paid, part paid, reminder 3 days before, bill nudge on Home | Reminder 1 day before; marking done records no payment | New card-bill screen and nudge | `store/app.ts`, `BudgetScreen.tsx`, new `CardBillScreen` | P3 (D2, D6) |
| Settings pages in the Summary style, new toggle | Existing Settings sections | Restyle; hero rows; switch component | `SettingsScreen.tsx`, `BackupScreen.tsx`, `BankMessages.tsx`, `global.css` | P6 |
| Names: Recurring, Card bills, Added | "Bills", "Upcoming", "Landed" | Rename in the UI strings | several | P3 |

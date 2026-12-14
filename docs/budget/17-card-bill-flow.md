# Card bill flow: bill due, reminder 3 days before, mark as paid

Written 2026-12-13 from the owner's canvas comment on "Paid with". Design boards: canvas Flow 6 (Cards),
`F6-5-Card-Bill`, `F6-6-Mark-Paid`, `F6-7-Bill-Paid` (dark and light), plus the changed `F6-1-Paid-With`.
Boards were never rendered in a browser. Nothing here is built in the app yet.

Grounding: ✅ read in code or docs (cited) · ⚠️ inferred · ❓ owner to decide.

## 1. What the owner asked

1. Paid with showed card bills twice (credit card rows, then "What is owed, and when"). The second copy was not needed unless it does something.
2. If a bill is shown, the user must be able to **mark it paid**.
3. A **reminder 3 days before the due date for each card**. Once marked paid it must **not come again** for that bill.
4. Check every screen for places where this was missed, keep the same look, and write it down with a backlog compared with the last build.

## 2. What the app already has (the last build) ✅

| Thing | Where |
|---|---|
| Card has `billDay` and `dueDay` | `docs/BUDGET-PLAN.md` section A, `BudgetData.instruments[]` |
| "Remind me about this card's bill": a `cardBill` recurring record, monthly, on the due day, no amount, never adds an entry | `src/store/app.ts:969`, `src/lib/recurring.ts` (`cardBillFor`, `cardBillDue`), `BUDGET-PLAN.md` section J |
| A reminder can have several lead times (`leadDays`, `leads`), labelled "On the day", "3 days before" | `src/lib/reminders.ts` (`leadsOf`, `leadFields`, `leadLabel`) |
| Marking a reminder done moves a monthly one to next month (`advance`) | `src/lib/reminders.ts:28` |
| "Card bill payment" entry type (`settlement: 'cardBill'`), left out of spending totals | `src/lib/budget.ts:574`, `src/lib/paymentTree.ts:21` |
| Card outstanding (charges minus payments) | `BUDGET-PLAN.md` P5, G20 test |
| Statement cycle by `billDay` | `cycleRange`, `entriesIn(budget, month, cycleDay)` |

## 3. What is missing (the gap) ⚠️

| # | Gap | Evidence |
|---|---|---|
| G1 | The card-bill reminder rings **1 day before** only, not 3 | `src/store/app.ts:539` uses `leadDays: 1`; `cardBill` is armed at `:969` |
| G2 | No "Mark bill as paid" on a card. Marking a `cardBill` reminder done in Due only moves it on; it records no payment | `BUDGET-PLAN.md` J: `cardBill` "never adds an entry" |
| G3 | No screen for one card's bill (so far, due date, reminder, paid history) | Not in the canvas before F6-5 |
| G4 | Paid with listed what is owed but could not act on it | F6-1 before this change |
| G5 | The user cannot choose how early the card reminder rings | No lead-time control on the card form |
| G6 | A bill paid early or in part has no rule | New |
| G7 | After "paid", a reminder for the same bill must not ring again | New |

## 4. The flow

1. **Paid with** lists "Card bills" (one row per credit card: name, "Due 5 Jan · in 23 days · reminder 2 Jan", the amount so far). A row opens the card's bill.
2. **A card's bill** (`F6-5`): amount so far this cycle, due date, a "Remind me" group (On the day, 1, 3, 5, 7 days; 3 is the default), the next reminder date in words, and the list of **Paid bills**. Footer: "Mark bill as paid".
3. **Mark bill as paid** sheet (`F6-6`): Amount paid (prefilled with the amount so far, editable, because the bank's bill can differ), Paid on (Today, Yesterday, Pick a date), Paid from (an account or Cash). Note: "This is a bill payment, not spending". Button: "Mark as paid".
4. **Bill paid** (`F6-7`): the top shows the paid amount and date, "next bill closes 18 January, due 5 February". A snackbar offers **Undo**. The footer becomes "Undo, mark as not paid". The Reminder group says this bill's reminder is cleared and gives the next one's date.

## 5. Rules

- Reminder: monthly, per card, **default 3 days before the due date**, at the user's reminder time (default 9:00), with quiet hours as today. The user can pick another lead on the card's bill screen. A card can keep more than one lead (the reminder code already supports it) ❓ whether to expose a second one.
- **Mark paid does three things, in one step:** (1) adds one "Card bill payment" entry (`settlement: 'cardBill'`) for the amount, date and account chosen; (2) completes this cycle's reminder so it stops ringing; (3) arms the next cycle's reminder (next due date, same lead). It does not repeat for the paid bill.
- A payment is **not spending**: category cleared, month total unchanged, card outstanding goes down.
- **Undo** (snackbar, and "Undo, mark as not paid" afterwards) removes that entry and re-arms the reminder if its time has not passed. Every delete or change is undoable (design rule).
- Double tap does not double the entry: one payment per card per cycle date, as bills already work (`BUDGET-PLAN.md` J).
- Paid early (before the cycle closes): allowed. The amount is whatever the user types. The entry date is the date paid, not the due date ❓ (bills use the due day; for card payments the real date matters more for the outstanding figure).
- Partial payment: allowed. If the amount paid is lower than the bill, the card's outstanding keeps the rest and the next reminder still comes for the remainder ❓ confirm.
- A card without a due day cannot have a bill screen reminder: the form says "Add the due day to get reminders".
- The notification carries two actions, **Mark paid** and **Snooze** ⚠️ (Android only; unproven on phones that kill background apps, see `docs/TESTING.md`).

## 6. Where it fits in the app (the "check all screens" pass) ⚠️

| Place | Change |
|---|---|
| Paid with (`F6-1`) | "What is owed, and when" becomes "Card bills": rows open the card's bill. Done on the canvas |
| Cards and accounts (`F6-2`) | Card rows already show "Bills 18th · due 5th". Add "Bill due in N days" on the row when within 7 days ❓ |
| Add a card (`F6-3`) | "Bills on" and "Due on" stay. Add a "Remind me" choice (3 days default) once a due day is entered. Show Bills on and Due on only for credit cards (gap found earlier) |
| Due tab (existing) | A card bill is a monthly reminder. Marking it done there should open the same "Mark bill as paid" sheet, not just move it on |
| Home | A "Bill due" note when a bill is due within the reminder window ❓ not designed |
| Summary, Paid with donut | No change. Payments are not spending |
| Automatic (`F7`) | Bills and SMS capture: a bank SMS that says "payment received" on a card could offer to mark the bill paid ❓ later |
| Settings | The reminder time and quiet hours apply. No new setting |
| Backup, export | Payments are already in the export marked as "Card bill payment" |

## 7. Architecture (no new tables) ✅/⚠️

- Data: reuse `budget.recurring[]` (`kind: 'cardBill'`), the entry's `settlement: 'cardBill'` and `instrumentId`. Paid-bill history is **computed** from settlement entries of that card, not stored (rule: a derived total is never stored).
- Store: one new action `payCardBill({ instrumentId, amount, date, fromInstrumentId })`: adds the entry, calls the reminder `advance`, returns an undo token. One inverse action for Undo.
- Lib: `cardBillSoFar(budget, card, now)` (charges in the current cycle minus payments), `cardBillDueDate`, a lead default constant (3). Pure, in `src/lib`, with tests first.
- Engine: money stays `Dec`. No engine change.
- UI: `CardBillScreen`, `MarkBillPaidSheet` in `src/features/budget/`, using `PickerSelect`, `FormField`, `useBackHandler`, the pill groups and the snackbar already in the design system (`docs/FORMS-AND-SHEETS.md`, `DESIGN-SYSTEM.md` section 15).
- Layering: engine ← lib ← store ← components ← features is unchanged.

## 8. Backlog compared with the last build

Size: S under half a day, M about a day, L several days.

| # | Item | Size | Depends on |
|---|---|---|---|
| B1 | Change the `cardBill` default lead from 1 to 3 days; migration leaves existing reminders as they are unless the user changes them | S | none |
| B2 | `cardBillSoFar` and the cycle maths, with unit tests (cycle edges, partial payment, paid early, refunds, 31st) | M | none |
| B3 | `payCardBill` store action, undo, one-payment-per-cycle guard, reminder `advance`; tests incl. "no second ring after paid" | M | B2 |
| B4 | `MarkBillPaidSheet` (Amount, Paid on, Paid from) with validation (amount greater than zero, date not in the future) | M | B3 |
| B5 | `CardBillScreen`: amount so far, due date, "Remind me" pills, next reminder in words, Paid bills list | M | B2, B3 |
| B6 | Paid with: "Card bills" rows open `CardBillScreen` | S | B5 |
| B7 | Add a card form: "Remind me" choice; Bills on and Due on only for credit cards | S | B1 |
| B8 | Due tab: marking a card-bill reminder done opens the Mark paid sheet | S | B4 |
| B9 | Notification actions (Mark paid, Snooze) | M | B3; phone proof |
| B10 | Home "Bill due" note | S | ❓ design |
| B11 | Phone pass: reminder rings 3 days before on Calc QA, does not ring after paid, survives a killed app | M | B3 |
| B12 | e2e: pay a bill, undo, partial payment, 360 px and 200% font, light theme | M | B4, B5 |
| B13 | SMS "payment received" suggests marking paid | L | SMS capture |
| B14 | Docs: `BUDGET-PLAN.md` section J update, `SESSION-STATE.md`, screen map for Flow 6 | S | after build |

Still open from earlier (not part of this flow): the two date-dependent `savingsDurationUnits` tests that fail on HEAD and block the commit hook; Add-card form per type (account type, "pays from" for UPI and debit, no starting balance); "Narrowed by" chips; Flow 3 and Flow 4 map regeneration.

## 9. Questions for the owner

1. Entry date for a bill payment: the date paid (suggested) or the due date?
2. Partial payment: keep the remainder as outstanding and keep reminding (suggested), or treat any payment as "paid"?
3. One lead time per card (3 days) or allow two (for example 3 days and on the day)?
4. Should Home show a "Bill due" note?

## 10. Not verified

The four boards were not rendered or clicked. The notification actions and the 3-day reminder are not proven on a phone. The code references above were read, not run.


## 8. Decision D2, 2026-12-13: owner chose A, and every payment case is covered

**Rules (decided):** the entry is dated the day the user paid; a part payment keeps the rest owed and the reminder carries on for it; one reminder, 3 days before the due date (the user can pick another lead).

| Case | What happens | Board |
|---|---|---|
| Paid in one go, full amount | One "Card bill payment" entry; bill shows Paid; no reminder left | `F6-6`, `F6-7` |
| Part payment | Entry for the amount typed; the page shows Bill, This payment, **Still owed**; the card shows "Part paid"; reminder carries on for the rest; "Pay the rest" button | `F6-6b`, `F6-7b` |
| Paid in two (or more) payments | Each is its own entry and its own Undo; when the sum reaches the bill it becomes Paid and the reminder stops | `F6-7c` |
| More than the bill | The extra is a credit on the card, taken off the next bill; the page says so | `F6-6c` |
| Paid before the cycle closes | Allowed. Entry dated the day paid; what is still owed is the charges so far minus payments; later charges join the next bill | rule only |
| Paid from cash or another account | Chosen in "Paid from"; same rules | `F6-6` |
| Mistake | "Undo this payment" or "Undo last payment" removes that one entry and re-arms the reminder if its time has not passed | `F6-7b`, `F6-7c` |
| Tapped twice | One entry per tap-confirm; a second identical tap within the Undo window is ignored | rule only |
| Card has no due day | No bill page reminder; the form says "Add the due day to get reminders" | rule only |
| Reminder falls in quiet hours | Waits until they end (existing rule) | rule only |

Build items B1 to B14 above stay; add: still owed is computed as charges in the cycle minus bill payments (not stored), and a test for each row of this table.

Consistency pass after D2 (2026-12-13): every place that shows a card bill follows the same states, Upcoming, Part paid (still owed, due date), Paid. Done: card bill page (`F6-5`, `F6-7`, `F6-7b`, `F6-7c`), the Mark paid page (`F6-6`, `F6-6b`, `F6-6c`), and the "Card bills" rows on Paid with (`F6-1b` shows a part-paid and a paid row; `F6-1` shows upcoming). Cards and accounts (`F6-2`) lists only card name, bill day and due day, so it needs no bill state. The Closed card row waits for decision D4. The review-status board is out of date for these screens; the Decisions board is the live record.


## 9. Decision D6, 2026-12-13: when a bill shows on Home (owner), and where Mark paid lives

**Rules (decided).** Home stays quiet. A bill is shown on Home only when it is **3 days from its due date and unpaid**, as one slim row under the header (`F3-15`): "HDFC Regalia bill due in 3 days, ₹9,000 · due 5 Jan", a chevron and a dismiss. Otherwise bills live in the notification page (the bell, `F3-7`, section Bills).

| Case | What happens |
|---|---|
| 3 days before due, unpaid | One row on Home. Several bills at once: one row, "2 bills due in 3 days", opening the notification page |
| User taps the row | Opens the bill page (`F6-5`), where Mark bill as paid lives |
| User dismisses (x) | The row animates into the bell (about 300 ms, ease-out; reduced motion: a crossfade), a toast says "Bill reminder moved to notifications" with Undo, the bell count goes up (`F3-16`). It never returns to Home |
| Marked paid (fully) | The row leaves Home and notifications; nothing pops up again for that bill |
| Part paid | Not "paid": the bill stays in notifications with "Part paid · ₹X owed"; Home does not show it again (it was already shown once); the reminder carries on |
| Not dismissed and not paid | Stays on Home until the due date; then it moves to notifications by itself |
| Quiet hours, snooze | As today for the phone notification; the Home row is not a notification |

**Mark paid and part paid: where.** Chosen: the bill page, a **separate full page** reached by tapping the row or the notification. Not a long-press sheet and not buttons on Home. Reasons: a long press cannot be discovered or used with a screen reader; the owner's rule is full pages for tasks, not bottom sheets; and it keeps Home free of inputs. The Home row has exactly two touch targets, the row (open) and the dismiss.

**Challenge.** The 3-day rule and the reminder lead (default 3 days, user can change) are separate: if the user picks a 5-day reminder, the phone notification rings at 5 days but Home still shows the row at 3. Remember "shown once" per bill and per due date (a new cycle is a new bill).

**Motion for the nudge (D6, 2026-12-13).** After the dismiss the row flies to the bell (about 300 ms); the toast "Bill reminder moved to notifications" shows for 3 seconds with a progress bar on its lower border; then it collapses and the Today band and everything below slide up smoothly (no jump). The reminder is moved, not deleted, so 3 seconds is enough for Undo; afterwards it is found in notifications. Full rule: `DESIGN-SYSTEM.md` amendment on toast motion. Reduced motion: no movement.


Naming (2026-12-14): the Paid with section is called **Card bills** so that "bills" does not also mean the Recurring screen (rent, EMIs, subscriptions).

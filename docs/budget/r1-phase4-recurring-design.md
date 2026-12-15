# R1-4 and R1-5: recurring rhythms and recurring totals (design note)

Data and store only. No screen or CSS changes; the Recurring page (F7-1) will read what is described here.
Schema stays 4: every new field is optional, `sanitize*` drops anything damaged, and an older backup loads unchanged.

## Types

`src/lib/memory.ts`
- `Every = { n: number; unit: 'day' | 'week' | 'month' }`, `n` a whole number 1 to 365 (`isEvery`, `MAX_EVERY`).
- `Reminder.every?: Every`: a calendar rhythm that wins over `repeat`. Only bills set it, and only for rhythms the old
  `Repeat` cannot say. `repeat` is then `'monthly'` so every "does it repeat" check (`canSkip`, Due grouping) still holds.
  Monthly, quarterly and yearly bills keep `repeat` alone, exactly as today (golden).

`src/lib/budget.ts`
- `BILL_REPEATS` gains `weekly` (1 week) and `halfYearly` ("Every 6 months", 6 months); each preset carries its `Every`.
  Order: Weekly, Monthly, Quarterly, Every 6 months, Yearly. Ids never change; old ids load as before.
- `BillRepeat` = preset ids | `'custom'`. `RecurringItem.every?: Every` only with `'custom'` ("Another rhythm", gap 7).
- `RecurringItem.varies?: true` (gap 6), `autopay?: true` (gap 5), `addedThrough?: string` ("YYYY-MM-DD": the last day
  the auto-add run has looked at, so a deleted or undone auto entry never comes back).

## Files

| File | Change |
|---|---|
| `lib/reminders.ts` | `addEvery(ts, every, anchorDay, times)`, `rhythmWord(every)`; `advance` follows `every` |
| `lib/tasks.ts` | `taskSummary` takes an optional `every` for the word |
| `lib/recurring.ts` | `rhythmOf`, `cadenceFields`, `reminderRhythm`; rhythm-aware `rollForward`, `firstDue`, `lastPaymentAt`, `billPerYear`, `billWords`, `repeatWord`; new `billEstimate`, `autoAddDates`, `monthPlan` |
| `store/app.ts` | `armBill` passes `every`; `ReminderDraft.every`; `addExpense`/`updateBill` accept a preset or an `Every`; `updateBill` takes `varies`, `autopay`; `markPaid(id, amount?)`; new `addDueBills()` |
| `store/persistence.ts` | sanitize `Reminder.every` and the new `RecurringItem` fields |
| `App.tsx` | one effect: `addDueBills()` on open and when the app comes back to the front |

## Defaults chosen (docs/budget/25-design-vs-app.md section 5; owner: defaults for all 20 gaps)

- **Gap 5**: a fixed-amount bill adds its entry by itself on the due day (dated the due day, `recurringId` set).
  Autopay bills: the reminder then moves on, the payments-left count goes down, and the last payment ends the bill.
  Other bills: the reminder stays until Mark paid; Mark paid then finds the entry and adds no second one.
  Undo = deleting the entry (already undoable); `addedThrough` keeps it from coming back.
- **Gap 6**: a bill whose amount varies gets no automatic entry. Its estimate is the average of its last three entries
  (2 decimals), with the low and high of those three for "Varies, X to Y"; with no entries yet, its typed amount.
  Mark paid takes the amount asked for; without one (today's Due screen) it uses the estimate.
- **Gap 7**: "Another rhythm" is every N days, weeks or months, N from 1 to 365. An `Every` that equals a preset is
  stored as that preset (every 1 week is `weekly`).
- Gap 9 (unchanged): recurring bills keep a 1-day lead; re-arming keeps the person's lead.

## Totals for a month (`monthPlan(budget, reminders, 'YYYY-MM', now)`)

- **Added**: entries in the month with a `recurringId` (any bill, even one stopped since), not deleted, counted as spend.
- **Still to come**: for each running bill (not paused, not stopped, has a reminder): occurrences from the reminder's
  date, stepping by its rhythm, before the month ends. In the current month an overdue occurrence counts; a later
  month counts only its own; a past month has none. Capped by payments left. An occurrence that already has an entry
  on that day (auto-added, reminder still standing) is not counted twice. Amount: fixed, or the estimate (flagged).
- **Planned** = added + still to come. Rows are returned for "Coming up" and "Already added".
- Card bills never count (no amount).

## Edge cases

- 31st: monthly from 31 Jan is 28 Feb (29 in a leap year), then 31 Mar: `anchorDay` keeps aiming at 31.
- Leap day: yearly from 29 Feb 2028 is 28 Feb 2029, back to 29 Feb 2032. Every 12 months the same.
- Every 6 months from 31 Aug: 28 Feb (29 in leap years), then 31 Aug again.
- Every N days or weeks across the year end: plain calendar days (`addDaysAt`), so 28 Dec + 7 days is 4 Jan, and a
  daylight-saving change cannot move the time of day. `anchorDay` is unused for days and weeks.
- Paused: no reminder, no auto-add, not in Still to come; Resume sets `addedThrough` to yesterday so it starts clean.
- A missed run (app closed for weeks): autopay adds every missed occurrence up to today (at most 60 per bill per run,
  never past payments left), moving the reminder on each time. Other bills add only the occurrence the reminder stands
  on; later ones get their entry from Mark paid.
- First run after upgrading: a bill with no `addedThrough` starts from yesterday, so old overdue bills are not
  back-filled; only today's dues are added.
- `'custom'` with a damaged `every` loads as monthly; a reminder's damaged `every` is dropped.
- Older build reading a newer backup: it drops the unknown fields; a weekly reminder would repeat monthly there.

## Tests (first)

- `lib/recurring.test.ts`: weekly, half-yearly, every N days/weeks/months next dates; 31st and leap-day clamps; every 6
  months from 31 Aug; every 10 days across the year end; per-year cost for each rhythm and the words; `cadenceFields`
  folding presets; `lastPaymentAt` for weeks; estimate (3, fewer, none); `autoAddDates` autopay vs not, missed runs,
  remaining cap, `addedThrough`; `monthPlan` added / to come / planned, overdue, past and future months, paused,
  varies, no double count.
- `store/recurring.test.ts`: weekly bill from an entry (reminder `every`, Due advance by 7 days); custom rhythm via
  `addExpense`; `updateBill` to half-yearly re-arms with lead kept; `addDueBills` for autopay (moves on, counts down,
  ends on last) and non-autopay (reminder stays, Mark paid adds no second entry); deleted auto entry not re-added;
  varies bill gets no auto entry and Mark paid uses the amount given or the estimate.
- `store/persistence.test.ts` or `backupRoundTrip`: new fields survive a round trip; damaged ones are dropped; an old
  bill without them loads unchanged.

## Left for the screens (F7-1)

- Pickers in `sheets.tsx` and `BillsScreen.tsx` now list Weekly and Every 6 months (data-driven); "Another rhythm" needs
  its N + unit input, then passes an `Every` to `addExpense` / `updateBill`.
- `DueScreen` line text and `TodoScreen` show `reminder.repeat` ("monthly") for a weekly bill: use `rhythmWord(every)`.
- The task form keeps `every` while its repeat is unchanged (store guard), but cannot show it.
- Recurring page: `monthPlan` for the three totals and the two lists; `billEstimate` for "Varies, X to Y · Estimate";
  Mark paid for a varying bill asks for the amount (`markPaid(id, amount)`); `updateBill` takes `varies` and `autopay`.

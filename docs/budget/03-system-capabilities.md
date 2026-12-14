# What Budget Tracker really does today

> **Update 2026-12-13 (owner decision D1):** the "close to limit" line is **75%**, and limit bars are four equal quarters (25, 50, 75, 100). Wherever this file says 80%, read 75%. The app's `CLOSE_AT` (0.8) changes with build item P4-1 in `26-build-plan.md`. The design boards already show the quarters and "75% used or more".


The evidence base for the gap analysis. Every row is read from the code or from a dated doc, with the
file and line where it matters. ✅ read · ⚠️ inferred · ❓ not found.

The code is the authority here: several planning docs are older than the build
(`02-requirement-end-to-end.md` → Conflicts).

## Architecture, in words

```
src/engine/        pure decimal maths. Knows no UI, no browser, no budget.
   ^
src/lib/budget.ts  the budget rules: ~90 pure functions over one BudgetData object.
src/lib/recurring.ts  bills: next due, totals, "looks monthly".
src/lib/inbox.ts   bank-message planning, learning and the auto-add gate. Pure.
   ^
src/store/app.ts   the actions (addExpense, markPaid, approveInbox …) + Undo.
src/store/persistence.ts  sanitizeBudget: every load is scrubbed before it is trusted.
   ^
src/features/budget/*  the screens. 23 files, one lazy tab.
```

**What it reads:** its own stored `BudgetData`, and (only with permission) letter-style bank SMS.
**What it writes:** `BudgetData`, local CSV exports, local JSON backups, Android alarms for bill
reminders.
**What it does not do:** no server, no sync, no account, no network call inside Budget, no AI, no
bank connection, no price or rate lookup ✅.

**One rule worth naming.** Totals are never stored. Every figure on every screen is computed from the
entries on demand, and one function — `countsAsSpend` — decides what counts; `architecture.test.ts`
fails the build if a second such test appears anywhere else ✅ `src/lib/budget.ts:826`.

---

## Area 1 — Capture and validation

| Capability | How it works | Config | Limits | Source | Conf. |
|---|---|---|---|---|---|
| Add an expense | One sheet; amount auto-focused; date defaults to today; category, mode and card optional | — | 20,000 entries including soft-deleted | `store/app.ts:859`, `features/budget/sheets.tsx` | ✅ |
| Validation | Amount > 0, ≤ 2 decimals, ≤ ₹10 crore; date a real day 2000-01-01 to +1 year; note 200 chars | — | The date input has **no `max`**, so only validation stops a far-future date | `lib/budget.ts:202-266` | ✅ |
| Errors | Shown on press or after a changed field is left; the submit button is never disabled; focus moves to the first bad field | — | — | `sheets.tsx:149-165`, `FORMS-AND-SHEETS` 3 | ✅ |
| Pre-fill from a note | Typing a note copies category, mode and card from the most recent entry with the same note (case-insensitive exact match), until the user picks for themselves | — | Exact note match only; no fuzzy match | `suggestFor`, `lib/budget.ts:948` | ✅ |
| Kinds | Spending / Refund / Money in / Card bill / Transfer, mutually exclusive, enforced on load | — | — | `persistence.ts:458-486` | ✅ |
| Edit trail | Last 10 changes per entry (amount, date, category), values truncated to 64 chars | — | 10, and only those three fields | `lib/budget.ts:520-567` | ✅ |
| Repeat on save | Saving with a repeat also creates the bill, and this entry is its first payment | monthly / quarterly / yearly | 2–600 payments | `store/app.ts:859` | ✅ |
| Launcher shortcut | "Add expense" from the Android launcher opens the sheet | — | — | `BudgetScreen.tsx:96`, `EVOLUTION-PLAN` Q9 | ✅ |
| Success feedback | **None** for a manual add. Inbox approve and Import add both toast | — | — | read in `sheets.tsx` (no toast call) | ⚠️ inconsistency |
| Over-limit at save | **Not built.** `BUDGET-PLAN` F asks for a one-line snack once per crossing per month | — | — | plan vs code | ❓ |

## Area 2 — Categories and auto-categorisation

| Capability | How it works | Config | Limits | Source | Conf. |
|---|---|---|---|---|---|
| Two-level categories | `parentId` must be top level; an entry may sit on the parent | 10 starter categories, ids `starter-<slug>` | 60 live, 12 children per parent, names 40 chars, unique per sibling, "Uncategorised" reserved | `lib/budget.ts:350`, `:687` | ✅ |
| Month availability | `months` limits a category to chosen months; a child inherits its parent's; a category outside its months is hidden unless it has entries, then it carries an "only for …" note | per category | 240 month keys on load | `categoryMonths`, `summarise` | ✅ |
| Per-month limits | `limitByMonth[month]` wins over the standing limit; an explicit null means "no limit this month" | per category and overall | 240 keys on load | `effectiveLimit`, `effectiveOverall` | ✅ |
| Merchant rules | Whole-word, case-insensitive, Unicode-aware, matched with `indexOf` not a regex; newest matching rule wins; a rule never creates a category | user-written | 100 rules, match text 3–40 chars | `ruleMatches`, `ruleFor` | ✅ |
| Learned payees | Counting only. Same category again → count + 1 (cap 99); a different category resets to 1 | — | 200 payees | `inbox.ts:114` | ✅ |
| Suggestion order | your rule → learned payee → your last entry with the same note → a guess from the name; a person payee gets no guess | — | — | `inbox.ts:157` | ✅ |
| Bulk recategorise | Select entries, change category, one Undo; skips settlements, income, and entries in months the target category is not active in | — | — | `store/app.ts:1183` | ✅ |
| Delete a category | Soft (`deletedAt`); children are deleted too; **no Undo**, a "This can't be undone" confirm instead | — | Deleted categories are never purged | `store/app.ts:1303`, `CategoryEditSheet.tsx:166` | ✅ deviation |
| Rename | `renameCategory` does **not** check for a duplicate name; only the sheet does, through `validateCategoryName` | — | — | `store/app.ts:1296` | ⚠️ |

## Area 3 — Payment modes, instruments, settlements

| Capability | How it works | Config | Limits | Source | Conf. |
|---|---|---|---|---|---|
| Six fixed modes | cash, UPI, credit, debit, net banking, wallet | not user-editable | 6 | `PAYMENT_MODES`, `lib/budget.ts:25` | ✅ |
| Fit rules | UPI accepts bank, debit, wallet, or a credit card only if RuPay; cash accepts no instrument | — | — | `instrumentFitsMode:117` | ✅ |
| UPI default | UPI with no instrument is reported as "Bank account (default)" and counted under UPI | — | — | `UPI_DEFAULT_LABEL` | ✅ |
| Instrument record | name, kind, network, bank, last 4, reward note, variant, holder, statement day, due day, credit limit, annual fee, UPI handle, account type | per card | 40 live; name/variant/holder/UPI/bank 40 chars; reward note 200; statement and due day 1–28 | `lib/budget.ts:58-107` | ✅ |
| Card-number safety | 5+ digits in "last 4" refused ("Calc never keeps a full card number"); a 13+ digit run in a reward note refused | — | — | `validateInstrumentFields` | ✅ |
| Settlements | A card bill or own-account transfer is in no total; a card bill keeps only a credit card | — | — | `countsAsSpend`, `persistence.ts` | ✅ |
| Card outstanding | Credit + UPI charges on that card, all time, minus card-bill settlements, refunds netted; negative = paid ahead | — | All-time only; no per-cycle outstanding | `cardOutstanding:932` | ✅ |
| Utilisation and cost | Utilisation needs a credit limit, else shows nothing; "what this card cost you" = annual fee + entries whose category name matches `/interest|fee|charge/i` | category names | Name-matching is a heuristic | `utilisationWords`, `cardCostIn:1285` | ✅ |
| Statement cycle | Ends on the statement day; day 28 starts on the 1st; the entry's own date decides the cycle | per card 1–28 | Calendar-month figures (money in, kept) never use the cycle | `cycleRange:799` | ✅ |
| Update a card | Changing a card so the mode no longer fits detaches it from those entries | — | — | `updateInstrument` | ✅ |
| Delete a card | Soft delete, but **permanently strips `instrumentId` from every past entry**, so Undo cannot restore it; also stops that card's bill reminder | — | — | `store/app.ts:1436-1447` | ✅ data loss |

## Area 4 — Summaries and screens

| Capability | How it works | Config | Limits | Source | Conf. |
|---|---|---|---|---|---|
| `summarise(month, filter)` | One call returns spent, overall limit state, category lines with children, uncategorised, by mode, by instrument, by network, UPI default, no-instrument, and the raw entries | scope filter | A parent's total includes its children; a deleted parent's children count as uncategorised | `lib/budget.ts:842` | ✅ |
| Scope filter | All accounts / how paid (mode) / card type (network) / my accounts (instrument); groups overlap on purpose, nothing is double-counted within a view | — | — | `entryMatches`, `FilterSheet.tsx` | ✅ |
| Daily average | Current month ÷ today's day of month; a past month ÷ all its days; a future month → nothing | — | Never "days with entries" | `dailyAverage:1085` | ✅ |
| Versus last month | Current month compares day 1→today against the same days last month, capped at that month's length | — | `pct` is null when last month was 0 | `compareLastMonth:1109` | ✅ |
| 6-month trend | Plain `div` bars with exact amounts, scaled to the peak; empty months other than the current one are omitted | 6 | No chart library | `trend:1071`, `SpendSummary.tsx:515` | ✅ |
| Day heatmap | Month grid, Monday first; five levels scaled to the biggest day; each cell's label carries date, amount and count; future days are plain; hidden in cycle mode | — | One hue only, never good/bad | `Heatmap.tsx`, `dailyTotals:1235` | ✅ |
| Day view | Tap a day: hero, per-route subtotals, a money-in line, every entry, "Add a note", and Add expense pre-dated to that day | — | Prev/Next skip to the nearest day with entries | `DayView.tsx` | ✅ |
| Search | All words must match across note, category, mode, card, kind or amount; ₹ and commas stripped | — | 200 rows shown | `searchEntries:1310`, `SpendSummary.tsx:308` | ✅ |
| Windowing | Long entry lists page via `MoreRows`; select mode went 254 ms → 29 ms at 20,000 entries | — | — | `EVOLUTION-PLAN` E1/E2 | ✅ |
| Net worth | A segment of the Budget tab: bare number, split bars with a named legend, six monthly columns never interpolated, staleness in words, amounts hidden by default | 100 holdings, 120 values each | Hide-amounts applies here only | `PortfolioScreen.tsx`, `THE-PLAN` Portfolio P1 | ✅ |
| Bars and accessibility | Every bar is `aria-hidden` with its numbers in text beside it; rows carry state in their labels ("Over by …") | — | — | `SpendSummary.tsx:100` | ✅ |

## Area 5 — Limits and alerts

| Capability | How it works | Limits | Source | Conf. |
|---|---|---|---|---|
| States | over / reached / close (≥80%) / fine | `CLOSE_AT = 0.8`, which the code itself calls an unproven guess | `limitState:1136` | ✅ |
| Needs attention | Categories and subcategories with a limit, not fine, worst ratio first, **max 3**; the overall limit is not included | 3 | `needsAttention:1153` | ✅ |
| Pace | Money left ÷ days remaining (today included); current month only, and only while something is left | Not offered when over, and not in other months, with no explanation on screen | `paceLeft:1166` | ✅ |
| Rollover / carryover | **Does not exist.** No code anywhere moves unspent budget between months | — | searched `lib/`, `store/` | ✅ |
| Notifications for limits | **None.** Bill reminders do fire; limit crossings do not | — | `BUDGET-PLAN` F, `THE-PLAN` D2 | ✅ |
| Over-limit bar colour | Open defect: the bar stays grey while the words say over | — | `EVOLUTION-PLAN` V7 | ✅ open |

## Area 6 — Bills and reminders

| Capability | How it works | Limits | Source | Conf. |
|---|---|---|---|---|
| One record owns everything | `recurring[]` holds the Due card, the reminder and the entries via `recurringId`; the next due date lives only on the Reminder | 100 live bills | `BUDGET-PLAN` J, `lib/budget.ts:602` | ✅ |
| Mark paid | Adds one entry per bill per date, with Undo; dated the due day, or today if paid early; decrements payments left; ends the bill at the last one, and Undo reverses both | Does nothing while paused or at the entry cap | `store/app.ts:1585`, `settleBill` | ✅ |
| Next due | One period after the last payment, rolled forward if already past — so a back-dated payment never makes a bill look overdue | monthly / quarterly / yearly | `recurring.ts` `firstDue`, `rollForward` | ✅ |
| Totals | Per-month and per-year count running bills only, never card bills | — | `billTotals` | ✅ |
| Card bill reminder | A monthly `cardBill` record with no amount that never adds an entry | needs a live credit card | `setCardBillReminder` | ✅ |
| "Looks monthly" | 3+ entries with the same note, the latest 4 each 25–35 days apart, amounts within 10%, no running bill with that title | **monthly only** | `recurring.ts:87-120` | ✅ |
| Reminder delivery | Fires at the time set in Settings with quiet hours; **unproven on a phone that kills background apps** | — | `TESTING` 4, `SESSION-STATE` Round 44 | ✅ unproven |

## Area 7 — Bank-message capture

| Capability | How it works | Limits | Source | Conf. |
|---|---|---|---|---|
| Receiver | Off until the user turns capture on; letter-style senders only; phone numbers never read | — | `SMS-CAPTURE` | ✅ |
| Queue | AES-256-GCM, Keystore, app-private, excluded from backups, deleted after save + ack | 500 messages / 30 days | `SMS-CAPTURE` | ✅ |
| `planDrain` | Pure. Per message: not a payment → dropped; ignored card or sender → dropped first; known fingerprint or twice in a batch → skipped; already added → skipped; a twin for the same payment merges; own money flagged; **inbox full → not acked, stays queued** | 300 inbox items, merge ≤ 20 | `inbox.ts:325` | ✅ |
| `autoAddCheck` | Needs all of: a spend, not a person, learned count ≥ 2 with the same category, no rule disagrees, not a duplicate, exactly one instrument matched, mode known, amount > 0, under the entry cap, `validateExpense` passes | Counts `expenses.length`, which **excludes items already in the same plan**, and `applyPlan` does not cap — one batch can exceed 20,000 | `inbox.ts:195-203`, `:414` | ⚠️ hole |
| Circuit breaker | 2 bad of the last 10 auto-added switches back to review-first | window 10 | `driftTripped`, `tripIfDrifting` | ✅ |
| Persist order | Save first, then acknowledge; fingerprints make a repeat drain harmless | 5000 fingerprints | `drainQueue` | ✅ |
| Own money | FD/RD open or break, sweep, self transfer, card bill are "not a spend" and never auto-added; a penalty, fee or TDS on a deposit stays a spend; unsure = spend | — | `SMS-CAPTURE`, `ownMoney.ts` | ✅ |
| Ignore rules | By card (same last digits **and** bank, when the rule names one) or by sender; stored in settings, not in `BudgetData` | 50 | `smsIgnore.ts` | ✅ |
| Review inbox | Category sections ("Not sure" first), repeat payees clubbed, own money and card bills separate, "Approve all suggested", per-item Undo for auto-added, a masked reader log | resolved items pruned after 14 days | `InboxScreen.tsx` | ✅ |
| Real-world proof | **Never confirmed with a real bank message end to end.** All FD, deposit and self-transfer wording is synthetic | — | `RESUME-HERE` s5, `PROJECT-STATUS` s8 | ❓ |

## Area 8 — Storage, data safety, performance

| Capability | How it works | Limits | Source | Conf. |
|---|---|---|---|---|
| Sanitise on load | Every read goes through `sanitizeBudget`: a bad parent becomes top level, a child of a deleted parent is deleted, flags are made mutually exclusive, limits must be plain non-negative number strings | hard stops at 480 categories / 480 instruments while loading a damaged file | `persistence.ts:392-489` | ✅ |
| Async storage | `KeyValueStorage`, so Capacitor Preferences can replace localStorage in one file | — | `CLAUDE.md` | ✅ |
| Trash | Soft-deleted **expenses**, notes and holdings are hard-deleted after 7 days | Deleted categories, instruments and bills are **never purged** and stay in the arrays for ever | `store/app.ts:437`, `lib/memory.ts:82` | ✅ |
| Backup | JSON holds budget, categories, instruments, portfolio, notes, reminders, history, settings; weekly local backup keeps the last 3; optional passphrase; a newer-schema file restores with a notice | plain JSON unless a passphrase is set | `EVOLUTION-PLAN` Q2, Q3, Q10 | ✅ |
| CSV export | BOM, RFC 4180 quoting, formula-injection guard; ranges this month / last 3 months / this year / all; refunds export negative with type "refund"; saved to Download/Calc | **phone-unproven** | `FEATURES` 33f | ✅ |
| Performance | A 20,000-entry save measured 9 ms on the Mac (26–29 ms with the CPU slowed), which closed the storage-split question | measured on a Mac, not a phone | `EVOLUTION-PLAN` Q5 | ✅ |

---

## Hard limits worth remembering

- 20,000 entries; 60 categories; 12 subcategories per parent; 40 instruments; 100 bills; 100 rules;
  300 inbox items; 200 learned payees; 5,000 SMS fingerprints; 50 ignore rules; 100 holdings with 120
  values each; 10 edits per entry; 240 month keys per limit map.
- Trash is 7 days and covers expenses only.
- Resolved inbox items are pruned after 14 days; pending ones never.
- No rollover, no carryover, no envelopes.
- No notification for a limit; bill reminders only.
- Hide-amounts covers net worth only.
- `MonthNav` has no upper bound, so a user can walk into empty future months with nothing marking
  them as future.
- There is no concept of offline anywhere in Budget — a grep for `offline` and `onLine` in
  `src/features/budget/` finds nothing, because the whole app is local ✅.

## Found but not read

`src/lib/smsParse*.ts`, `ownMoney.ts`, `dupes.ts`, `categoryGuess.ts`, `csv.ts`, `statementParse.ts`,
`smsLegacy.ts`, and the Android receiver code under `android/`. Their behaviour here is taken from
`SMS-CAPTURE` and from their tests' names, not from reading them ⚠️.

## Questions for engineering

Each one is a question only testing or the owner can close.

| # | Question | Who |
|---|---|---|
| Q1 | Is known bug **B-23** (typing `-500` in the amount box saving as `+500`) closed or open? `BUDGET-PLAN` J and `TEST-REPORT-budget` say open; later rounds record `cleanMoney` fixes but never say it is closed. | a test run |
| Q2 | Is **ST10 / B-04** (editing a credit card's holder name detaches its bill payment, changing the owed amount) still live? | a test run |
| Q3 | `EVOLUTION-PLAN` **V7**: the over-limit bar stays grey while the words say over. Fix the bar to `negative`, or drop the bar when over? | owner |
| Q4 | Can a bank **credit** become a "money in" entry? `SMS-CAPTURE` says real credits are not offered; `PROJECT-STATUS` s7 says FD interest can be counted as income. | owner |
| Q5 | Should `deleteInstrument` stop stripping `instrumentId` from past entries, so Undo actually restores the card? | owner |
| Q6 | Do bill reminders survive a killed process on the owner's phone? Still unproven after four rounds. | a phone test |
| Q7 | Does the auto-add batch need its own entry-cap check, or is "one batch over 20,000" acceptable? | owner |

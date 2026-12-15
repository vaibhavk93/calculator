# R1 phase 3 design note: R1-8 limits, R1-9 notifications data, R1-10 bank and card list, R1-11 header colour and Undo time

Date: 2026-12-15, checked against the code on branch `r1/phase1-data` at `603c069` (schema 4, `cardBill.ts` and `payCardBill` built).
Spec: `26-build-plan.md` Phase 1 rows R1-8 to R1-11 (with P1-1b, P3-4, P4-1, P6-13 and section 11), `17-card-bill-flow.md` section 9 (D6),
`25-design-vs-app.md` section 5. **The owner chose the suggested default for all 20 spec gaps (2026-12-15)**; each default this note relies on
is cited by gap number. Boards read as text: `F1-2`, `F1-2b`, `F3-7`, `F3-15`, `F3-16`, `F5-1`, `F5-2`, `F5-3`, `F6-3` to `F6-3g`, `F9-7`, `F9-8`.
Design only: no code is written by this note.

Ground rules (unchanged from phases 1 and 2): no screen or CSS change, except the one constant in `SnackBar.tsx` (R1-11); every existing
screen keeps working with no edit; layering `engine <- lib <- store`; money is `Dec` or a plain decimal string, never a JS number;
everything read from storage goes through `sanitize*`; ids never change (new field ids are only added); old backups load; closed (deleted)
card debt keeps counting where phase 1 put it (Net worth via `closedOwed`); reuse `summarise`, `spentIn`, `limitState`, `needsAttention`,
`cardBills`, `cardBillReminderDay`, `cardBillReminderWanted`, `pendingItems`, `liveBills` instead of new maths.

---

## 0. Summary of stored changes

| Item | New stored field | Where | Sanitiser | Schema |
|---|---|---|---|---|
| R1-8 | none (suggestions, counts and checks are derived) | | | |
| R1-9 | `billNudged?: { instrumentId: string; dueOn: string }[]` (the shown-once flag per card bill and due date) | `BudgetData` | `sanitizeBillNudged` (lib/bell.ts), called from `sanitizeBudget` | no bump |
| R1-10 | none (bundled data file; the form keeps writing `bank`, `variant`, `name`, `network` as today) | | | |
| R1-11 | `headerColor: HeaderColor` (default `'theme'`) | `Settings` | `oneOf` in `sanitizeSettings` | no bump |

**Schema stays 4.** Both new fields are optional or defaulted and additive; an older build that drops them loses only cosmetic state (the
header goes back to the theme default; a dismissed Home bill row can show once more). Extend the `MIGRATIONS[3]` comment in
`src/store/persistence.ts` to name `billNudged` and `headerColor`. Unlike `paidFrom` in phase 2, no money figure depends on them, so no bump is
needed even if a schema 4 build has reached the QA phone.

---

## R1-8 Limits: "usually spend", rounding, counts per quarter band, limit below spent

### Defaults used

- **Gap 16 (changed 2026-12-15, review `reviews/2026-12-15-spec-gap-defaults.md`):** "what you usually spend" = the median of the counted months among the last three full months (the mean when exactly two count); months with no Budget entries at all are skipped. "Set ₹X" rounds it up by `suggestStep`: ₹100 under ₹2,000, ₹500 up to ₹20,000, ₹1,000 above. One rule for overall and categories: `lastMonthSuggestion` takes its amount from `usualSpendOverall`. The code below is the first version (average, `SUGGEST_STEP` 500); `src/lib/limits.ts` is the current one.
- **D1 (decided):** close to the limit at 75% (`CLOSE_AT`, already 0.75); bars are four equal quarters.
- **Build plan section 11:** "Set ₹2,000" saves at once with Undo, as an every-month limit (`limitByMonth` stays the override).
- **Gap 12:** the limit form is a full page (screen item R7-1; no data effect).

### New file `src/lib/limits.ts` (pure; imports `../engine`, `./budget`)

```ts
/** Gap 16: three full months before the month being viewed. */
export const USUAL_MONTHS = 3
/** Gap 16: "Set ₹X" is the average rounded up to the next ₹500. */
export const SUGGEST_STEP = 500
/** The "usually ₹1,900 a month" words round up to ₹100 (boards F5-1, F5-2, F1-2b: 1,833.33 shows as 1,900, sets 2,000). */
export const USUAL_SHOWN_STEP = 100
/** Bar marks (D1): four equal quarters. The 0.75 mark is CLOSE_AT. */
export const LIMIT_MARKS = [0.25, 0.5, CLOSE_AT, 1] as const
export const HALF_AT = 0.5

/** Rounds a positive amount UP to a multiple of `step` (a multiple stays as it is). 0 or less gives 0. Exact Dec maths. */
export function roundUpTo(v: Dec, step: number): Dec

export interface UsualSpend {
  /** The USUAL_MONTHS full months before `month`, oldest first, with what was spent (net of refunds, never below 0). */
  months: { month: string; spent: Dec; counted: boolean }[]
  /** How many of them count (see rules). 1 to 3. */
  counted: number
  /** Exact average over the counted months. */
  average: Dec
  /** roundUpTo(average, USUAL_SHOWN_STEP): the figure in "usually ₹X a month". */
  shown: Dec
  /** roundUpTo(average, SUGGEST_STEP): the "Set ₹X" amount. Null when it would be over MAX_AMOUNT. */
  suggested: Dec | null
}

/** Usual spend for every live category and subcategory, keyed by id, for `month`. Three summarise() calls and one pass over entries. */
export function usualSpendByCategory(budget: BudgetData, month: string): Map<string, UsualSpend>
/** Usual spend for the whole month (no category): the overall limit's "Set" on F5-1. */
export function usualSpendOverall(budget: BudgetData, month: string): UsualSpend | null

/** F5-2 "Set ₹55,000 for the month · Based on last month: you spent ₹52,400". Null when last month had no spending. */
export function lastMonthSuggestion(budget: BudgetData, month: string): { lastMonth: string; spent: Dec; suggested: Dec } | null

/** F1-2b "Or start from what it costs you": min, usual (shown) and max of the three months, each rounded up to ₹100, distinct, ascending, zeros left out. */
export function categoryLimitChips(u: UsualSpend): Dec[]

/** Quarter bands. 'close' is 75% up to and including 100% (limitState 'close' or 'reached'). */
export type LimitBand = 'over' | 'close' | 'half' | 'low'
export function limitBand(spent: Dec, limit: Dec): LimitBand

export interface LimitCounts {
  all: number          // top-level lines on the page (summarise().lines)
  withLimit: number
  noLimit: number
  over: number         // spent > limit
  atLeast75: number    // over + close (the board's "75% used or more" includes over)
  atLeast50: number    // over + close + half
  under50: number      // low
  bands: Record<LimitBand, number>   // exclusive counts, for the bar or a filter
}
/** F5-1 counts. Top-level lines only (a subcategory's own limit is shown on its category page, F4-3). */
export function limitCounts(lines: readonly CategoryLine[]): LimitCounts
/** "Categories with a limit", most used first (spent ÷ limit, ties by name); "Categories with no limit", most spent so far first. */
export function sortByLimitUse(lines: readonly CategoryLine[]): CategoryLine[]
export function sortNoLimit(lines: readonly CategoryLine[]): CategoryLine[]

/**
 * F5-3: the limit typed is at or below what is already spent in `month` for `target` ('overall' or a category id).
 * Null when it is not (or the text is not a valid limit, or nothing is spent). `blocking` is true for a this-month-only limit.
 */
export interface BelowSpent { spent: Dec; blocking: boolean; words: string }
export function limitBelowSpent(
  budget: BudgetData, target: string, limitText: string, scope: 'always' | 'month', month: string, money: (v: Dec) => string,
): BelowSpent | null
```

### Rules

**Which months count (usual spend).** The three calendar months before `month` (viewing December: September, October, November). The month
being viewed is never in it (it is not full). A month counts unless it is (a) before the first month that target ever had a live spending
entry (`countsAsSpend`, any date before `month`), or (b) for a category limited to some months (`months`), a month the category was not
active in and had no spending. So a category created in November averages over November only, and a new user is not averaged over months
before they started. No counted month: `null` (no suggestion, the row shows only "₹X so far"). Each month's spend is `summarise` net of
refunds, clamped at 0 before averaging. A top-level category includes its subcategories (as on every screen). Transfers, card bill payments
and money in never count (`countsAsSpend`). Deleted entries never count.

**Rounding.** `roundUpTo(1833.33, 500)` = 2,000; `roundUpTo(1500, 500)` = 1,500 (a multiple stays); `roundUpTo(0.01, 500)` = 500. An average
of 0 gives `null` (never "Set ₹0"). Over ₹10 crore (`MAX_AMOUNT`): `suggested` null (the limit box would refuse it).

**Overall suggestion.** Two different boards: F5-1 shows the overall limit already set; F5-2 (no limits yet) offers "Set ₹X for the month,
based on last month". `lastMonthSuggestion` follows F5-2's words (last month only) with gap 16's rounding (next ₹500). `usualSpendOverall`
exists for a later "Set" on the overall row; it uses the three-month rule. See conflict C1.

**Counts.** From `summarise(budget, month).lines` (top-level, active, or with spending). `limitBand`: `spent > limit` over; `spent >=
limit × 0.75` close (includes exactly 100%); `spent >= limit × 0.5` half; else low. Comparisons are `Dec` (`limit.times(CLOSE_AT)` as
`limitState` does). A stored limit of `"0"` (only from old or hand-edited data; `validateLimit` refuses 0) with nothing spent is 'close'
(`limitState` says 'reached'); with anything spent it is 'over'. The board's numbers are cumulative ("75% used or more" counts the over one
too), so `atLeast75`/`atLeast50` are cumulative and `bands` exclusive.

**Below spent.** `spent = spentIn(budget, month, target === 'overall' ? {} : { categoryId: target })`, clamped at 0 (a subcategory id
matches only itself; a top-level id includes its subcategories, as `entryMatches` does). Fires when `validateLimit(limitText)` is null,
the text is not empty, `spent > 0` and `limit <= spent`. Words: blocking "Enter a limit above the ₹20,100 already spent." (F5-3, exact);
not blocking (an every-month limit, which also covers later months) "₹20,100 is already spent this month." The store's
`setCategoryLimit`/`setOverallLimit` are **not** changed: the check is the form's (R7-1), so editing a limit downward elsewhere still works.

### Store (`src/store/app.ts`)

```ts
/**
 * "Set ₹2,000" (F5-1, F5-2): sets the every-month limit of `target` ('overall' or a category id) and, when `month` has its own override
 * (including "no limit this month only"), removes that override so the new limit applies now. One state change; Undo puts back both.
 */
applyLimitSuggestion: (target: string, amount: string, month: string) => boolean
```

Checks in order: target exists and is live ("This category was removed"); `amount` passes `cleanLimit` (same words as today); `month` is a
month key. Snackbar: "Limit set: Transport ₹2,000" (overall: "Monthly limit set: ₹55,000") with Undo. Undo restores the previous `limit`
and `limitByMonth` (or `overall`/`overallByMonth`) only if they are still the values this action wrote (reference check, as
`restoreValues`); otherwise it does nothing.

### Edge cases

| Case | Result |
|---|---|
| First month of use | No counted months: no suggestion |
| Category renamed | Same id: history kept |
| Category deleted then a new one with the same name | New id: no history (ids never reused) |
| Entries moved to another category (`moveEntries`) | Follows the entries' current `categoryId` |
| A month of refunds only | Spend clamped to 0 for that month, still counted |
| Category limited to Oct and Nov, viewing Dec | Not active in Dec: not on the page; its suggestion is never shown |
| Future-dated entries in the viewed month | In "so far" (as `summarise`), never in the three months |
| Exactly 75% / exactly 100% | 'close' (counts in "75% used or more", not in "Over") |
| Overall limit | Not in `limitCounts` (categories only); the overall row has its own figures |

### Tests

`src/lib/limits.test.ts`:
1. `roundUpTo`: 1,833.33 → 2,000; 1,500 → 1,500; 0.01 → 500; 0 and −5 → 0; ₹9,99,99,999.99 at step 500 → ₹10,00,00,000; step 100: 1,833.33 → 1,900; exact `Dec`, no float.
2. Board F1-2b and F5-1: Transport Sep 1,700, Oct 2,400, Nov 1,400 (Dec so far 1,100) → average 1,833.33…, `shown` 1,900, `suggested` 2,000; chips [1,400, 1,900, 2,400].
3. Board F5-1 Bills: three months averaging 3,350 → shown 3,400, Set 3,500. Board F5-2: Food 7,400 → 7,500; Shopping 9,100 → 9,500.
4. The viewed month never counts: an entry dated in December does not change December's suggestion; viewing November uses Aug–Oct.
5. New category, first entry in November: `counted` 1, average = November; first entry in September: all three counted with zeros.
6. No spending in the window or before it: `null`; spending only in a counted month that nets to 0 (refund equal to purchase): `null`.
7. Subcategory spend rolls into the parent; the subcategory has its own `UsualSpend`; deleted entries, card bill payments, transfers and money in change nothing.
8. Category with `months: ['2026-10','2026-11']`, viewed in November: September (inactive, no spend) not counted.
9. Over the cap: three months of ₹10 crore each (`suggested` null).
10. `lastMonthSuggestion`: November ₹52,400 → suggested ₹52,500 (gap 16 rounding; board shows ₹55,000, see C1); November with nothing → null.
11. `categoryLimitChips`: equal months give one chip; a zero month left out; ascending and distinct.
12. `limitBand` and `limitState` agree: every `limitState` 'over' is band 'over', 'close'/'reached' are 'close', 'fine' is 'half' or 'low'; boundaries 49.99%, 50%, 74.99%, 75%, 100%, 100.01% with paise.
13. `limitCounts` on the F5-1 fixture (Food 8,100/8,000, Shopping 9,000/10,000, Groceries 1,200/6,000, four with no limit) → all 7, withLimit 3, noLimit 4, over 1, atLeast75 2, atLeast50 2, under50 1, bands {over 1, close 1, half 0, low 1}.
14. `limitCounts` ignores subcategory limits; counts an inactive category shown because it has spend; stored limit "0" cases.
15. `sortByLimitUse` (Food, Shopping, Groceries) and `sortNoLimit` (Transport 1,100 before Bills 700).
16. `limitBelowSpent`: ₹20,100 spent, limit "15000" month scope → blocking with the F5-3 words; same with scope always → not blocking; limit "20100" → fires (at spent); "20100.01" → null; "", "abc", "0" → null; nothing spent → null; refunds above spending → null; subcategory target uses only its own spend.
17. Crore amounts: three months of ₹1,99,99,999.99 average exactly, round exactly.

`src/store/limits.test.ts` (new):
18. `applyLimitSuggestion('cat', '2000', '2026-12')` sets `limit` "2000" with one state change; snackbar text and Undo restore the old value.
19. Month override "no limit for Dec only" (`limitByMonth['2026-12'] = null`) is removed so the limit applies in December; other months' overrides stay; Undo puts the override back.
20. Overall target sets `overall` and clears `overallByMonth[month]` the same way.
21. Refused: deleted category, unknown id, "0", "abc", over ₹10 crore, a bad month key; nothing changes and the notice says why.
22. Undo after another limit change to the same target does nothing.
23. `summarise` and `needsAttention` give the same results before and after this change on the existing fixtures (regression; `budget.test.ts` unchanged).

---

## R1-9 Notifications list data and the Home bill row (P3-4 data)

### Defaults and decisions used

- **D6 (decided):** a card bill shows on Home only when 3 days from its due date and unpaid, once, dismissible; dismiss moves it to the bell
  (count goes up), with Undo; part paid stays in notifications, never back on Home; not dismissed and not paid stays on Home until the due
  date, then moves to notifications by itself; "shown once" per bill and per due date (a new cycle is a new bill); the 3-day Home rule is
  separate from the reminder lead.
- **D7 (decided B):** keep the Home panel (limits that need a look) and the bell page (Bills, limits, bank messages).
- **Gap 2:** the bill amount is the closed cycle's balance; a row shows `stillOwed` (`cardBill`, phase 2).
- **Gap 3:** a card with no statement day shows owed only (a row says the owed amount, no bill page).
- **Gap 5:** recurring bills add themselves on the due day and the reminder stays for bills not on autopay (R1-5, not built yet). This list
  reads the reminder, so it keeps working before and after R1-5.
- **Gap 9:** reminders ring 1 day before (recurring) and 3 days before (card bills); the bell window below is the same 3 days for both.

### New file `src/lib/bell.ts` (pure; imports `../engine`, `./budget`, `./cardBill`, `./inbox`, `./recurring`, types from `./memory`)

`lib/notifications.ts` is the phone notification planner (Capacitor); the in-app page gets its own file so the planner stays untouched.

```ts
/** R1-9: a bill is listed when due within this many days, or overdue. */
export const BILL_SOON_DAYS = 3
/** D6: the Home row shows from 3 days before the due date up to the due date. */
export const HOME_NUDGE_DAYS = 3
/** Kept dismissals: due dates older than this are dropped when a new one is saved. */
export const NUDGE_KEEP_DAYS = 45
export const MAX_NUDGED = 80

export interface BillNudge { instrumentId: string; dueOn: string }   // stored shape (BudgetData.billNudged)

export interface BellLimit {
  id: string                 // category id, or 'overall'
  name: string               // "Food" or "Food › Delivery"; 'Monthly limit' for overall
  spent: Dec; limit: Dec; left: Dec
  state: 'close' | 'reached' | 'over'
}

export type BellBill =
  | {
      kind: 'card'
      instrumentId: string
      dueOn: string                    // YYYY-MM-DD
      daysLeft: number                 // negative when overdue
      state: 'upcoming' | 'partPaid' | 'noCycle'
      amount: Dec                      // stillOwed; for noCycle the all-time owed (gap 3)
      pastDue: boolean
      onHome: boolean                  // shown on Home now (then not in the bell count)
    }
  | {
      kind: 'recurring'
      recurringId: string
      reminderId: string
      dueOn: string
      daysLeft: number
      amount: Dec | null
      repeat: BillRepeat
      pastDue: boolean
      onHome: false
    }

export interface BellList {
  limits: BellLimit[]        // overall first (when 75% or more), then needsAttention(lines, Infinity)
  bills: BellBill[]          // overdue first (most overdue first), then soonest; card before recurring on the same day; then name
  toReview: number           // pendingItems(budget).length
  /** The bell badge: limits + bills not on Home + (toReview > 0 ? 1 : 0). Matches the section counts on F3-7. */
  count: number
}

export interface BellInput {
  budget: BudgetData
  reminders: readonly Reminder[]
  cards: readonly SavedCard[]
  today: string              // dayKey(new Date(now))
}
export function bellList(input: BellInput): BellList

/** D6: the Home row. Null when nothing is due on Home. One bill: that bill; several: all of them ("2 bills due in 3 days" opens the bell). */
export function homeBillNudge(budget: BudgetData, today: string): { bills: Extract<BellBill, { kind: 'card' }>[] } | null

export const isNudged = (budget: Pick<BudgetData, 'billNudged'>, instrumentId: string, dueOn: string): boolean
/** The list with this bill added (deduplicated) and entries older than NUDGE_KEEP_DAYS before `today` dropped. */
export function withNudged(list: readonly BillNudge[] | undefined, n: BillNudge, today: string): BillNudge[]
/** Stored dismissals that are well formed: object, instrumentId a known instrument id, dueOn a real YYYY-MM-DD; deduplicated; at most MAX_NUDGED. */
export function sanitizeBillNudged(raw: unknown, instIds: ReadonlySet<string>): BillNudge[] | undefined
```

### Rules

**Card bills.** For each `b` of `cardBills(budget, today)` (live credit cards only): skip unless `cardBillReminderWanted(b)` (upcoming, part
paid, or no statement day with owed above 0). `dueOn = cardBillReminderDay(b)`; skip when null (no due day). `daysLeft` = whole days from
`today` to `dueOn` (string day numbers, as `cardBill.ts` does). Listed when `daysLeft <= BILL_SOON_DAYS` (overdue included).
`onHome` when all of: `0 <= daysLeft <= HOME_NUDGE_DAYS`; state `upcoming` or `noCycle`; not `isNudged(instrumentId, dueOn)`. A part paid
bill is never on Home (D6). An overdue bill is never on Home (it "moved to notifications by itself"). Listed whether or not the card's
reminder is on: the in-app page is not a phone notification.

**Recurring bills.** For each `liveBills(budget)` item with `kind === 'bill'`, not paused: its reminder is the one whose `cardId` is the
item's `cardId`, not `done`. `dueOn = dayKey(new Date(rem.dueAt))` (a snooze moves it). Listed when `daysLeft <= BILL_SOON_DAYS`.
`amount` is the item's amount (or null). Card bill reminders (`kind: 'cardBill'`) are not listed here: their bill comes from `cardBills`, so
a card is never listed twice.

**Limits.** `summarise(budget, monthKey of today)` once. Overall first when set and `limitState(spent, limit) !== 'fine'`, then
`needsAttention(s.lines, Number.POSITIVE_INFINITY)` (categories and subcategories, worst first). The Home panel keeps calling
`needsAttention(s.lines, 3)` until R3-2; it does not show overall there because the Home header already does (see C6).

**Bank messages.** `toReview = pendingItems(budget).length`, whatever the capture setting (imported messages wait too).

**Shown once.** The stored flag is per card and due date. A due day edit gives a new due date, so a dismissed row can come back once for
the new date (that is a different bill). Fully paying removes the row from Home and the list (state is no longer wanted). Undo of a
payment brings it back where the rules put it. Closed cards: a deleted card has no bill (`cardBill` is null), so it is not listed; its
debt still counts in Net worth (phase 1). When Close and Reopen (P6-4, `closedAt`) is built, a closed card that still owes keeps its bill and
must keep appearing here (build plan section 9); `cardBills` will need to include it then.

### Store (`src/store/app.ts`, `src/store/persistence.ts`)

```ts
/** D6: the Home bill row was dismissed. Saves the shown-once flag for this card and due date. No snackbar: the in-screen toast (R2-3) offers Undo. */
dismissBillNudge: (instrumentId: string, dueOn: string) => boolean
/** The toast's Undo: removes that flag, so the row is back on Home if the rules still put it there. */
restoreBillNudge: (instrumentId: string, dueOn: string) => boolean
```

- `dismissBillNudge`: false if the instrument is not a live credit card or `dueOn` is not a real day; otherwise one `set` with
  `billNudged: withNudged(...)` (today from `deps.now()`); true. A second call for the same bill returns true and changes nothing.
- `restoreBillNudge`: removes the matching entry; false when it is not there.
- `deleteInstrument` drops that card's `billNudged` entries (no stale ids; Undo of the delete puts them back with the rest of the budget).
- Sanitise in `sanitizeBudget`: `...ifSet({ billNudged: sanitizeBillNudged(raw.billNudged, new Set(instruments.map((i) => i.id))) })`;
  left out when empty, so the stored file does not change for anyone who never dismisses.
- Backups: travels inside `budget`; an old backup has none.

### Edge cases

| Case | Result |
|---|---|
| Two cards due in 3 days | `homeBillNudge` returns both: one row "2 bills due in 3 days" (D6) |
| One dismissed, one not | Only the other on Home; the dismissed one counts in the bell |
| Due today, unpaid | On Home (`daysLeft` 0) and listed |
| Due yesterday, unpaid | Not on Home; listed with `pastDue` true, `daysLeft` −1 |
| Part paid 2 days before due | Not on Home; listed as part paid with the rest owed |
| Paid in full | Gone from both |
| Card lead 5 days | Phone rings at 5 days (planner); Home row still only from 3 days (D6 challenge) |
| Card with statement day, no due day | No due date: not listed (phase 2: no reminder either) |
| Card with due day, no statement day, owed ₹4,000 | Listed and on Home from 3 days before the next due day, amount ₹4,000 (gap 3) |
| Recurring bill paused | Not listed |
| Recurring reminder snoozed to after the window | Not listed until the snoozed day is within 3 days |
| Limits in a month with no limits | `limits` empty |
| 200 pending messages | `toReview` 200, one row, adds 1 to the count |
| Date passed in as `today` near midnight | All day maths on strings; reminders converted with the phone's local day, as Due does |

### Tests

`src/lib/bell.test.ts` (fixture: card "Regalia" statement 18, due 5, charges 6,000 on 2 Dec and 3,000 on 15 Dec; so `dueOn` 2027-01-05):
1. Today 2026-12-31 (5 days): not listed, not on Home. 2027-01-02 (3 days): listed, `onHome` true, amount 9,000, count excludes it. 2027-01-05: still on Home, `daysLeft` 0.
2. 2027-01-06 unpaid: not on Home, listed, `pastDue`, `daysLeft` −1, counted.
3. Dismissed (billNudged has the card and 2027-01-05): listed, `onHome` false, counted; `homeBillNudge` null.
4. Part paid 4,000 on 2 Jan: listed as `partPaid`, amount 5,000, not on Home; full payment: not listed.
5. Two cards due within 3 days: `homeBillNudge` returns both, soonest first.
6. No statement day, due day 10, owed 4,000, today the 7th: listed and on Home as `noCycle` with amount 4,000; owed 0: not listed.
7. Credit balance or `noBill` card: not listed. Debit card, deleted credit card (with `closedOwed`): not listed.
8. A new cycle is a new bill: dismissal for 2027-01-05 does not hide the 2027-02-05 bill.
9. Recurring bill (Netflix ₹649, reminder due in 2 days): listed as `recurring`, never on Home; paused: not listed; reminder `done`: not listed; a card bill reminder item is never listed as recurring.
10. Order: overdue recurring (−2) before overdue card (−1) before card due today before recurring due today; same day card before recurring.
11. Limits: overall at 80% comes first, then Food over and Shopping close in `needsAttention` order; a subcategory over its own limit is listed as "Food › Delivery"; no limits gives none.
12. `toReview` counts only `pending` items; `count` = limits + bills not on Home + 1 when anything waits (F3-7 fixture: 2 limits, 3 bills, 3 messages → 6).
13. `withNudged`: deduplicates; drops entries older than 45 days before today; keeps at most 80, newest due dates kept.
14. `sanitizeBillNudged`: keeps good entries; drops unknown instrument ids, a bad date ("2026-02-30", "abc"), non-objects, duplicates; returns undefined for an empty or non-array value.

`src/store/bell.test.ts` (new):
15. `dismissBillNudge` saves one entry in one state change; repeat call changes nothing; a debit card, unknown id or bad day returns false.
16. `restoreBillNudge` removes it and the row is back in `homeBillNudge`; false when absent.
17. `deleteInstrument` removes the card's entries; its Undo puts them back.
18. `payCardBill` of the full bill removes the card from `bellList` and `homeBillNudge`; Undo of the payment brings it back (on Home only if not dismissed).

`src/store/persistence.test.ts` and `backupRoundTrip.test.ts`:
19. `billNudged` survives migrate and a backup round trip; an old backup with none loads with none and the field is left out of the data.
20. `schemaVersion` still `CURRENT_SCHEMA` (4).

---

## R1-10 Bank and card list data file with search (P6-13 data)

### Defaults used

- **Gap 20:** the list is bundled in the app (offline, no network call); each card name is checked on the bank's own page before shipping; an
  unlisted card is typed by hand ("My card isn't listed").
- **Gap 12:** the bank and card pickers stay bottom sheets (only pickers); no data effect.
- **Gap 19:** the extra card fields stay on Edit card only; no data effect.
- **R0-2 (owner, not done):** card names unchecked. **This note invents no card names.** The only names in the starter list are the six drawn on
  board `F6-3f` (HDFC: Regalia, Millennia, Swiggy HDFC Bank, Tata Neo, Infinia, Pixel) and the five wallet chips on `F6-3d` (Paytm, PhonePe,
  Amazon Pay, Mobikwik, Freecharge). All are marked unchecked, and **an unchecked name is never shown to a user** (rule below). The bank list is
  the app's current `KNOWN_BANKS` (already shipping), with the spellings to check listed in C9.

### New file `src/lib/cardCatalog.ts` (pure data and search; imports only types from `./budget`)

```ts
/** When the list was last reviewed as a whole. Shown nowhere; for the refresh checklist. */
export const CATALOG_REVIEWED = '2026-12-15'

/** A check on the issuer's own page. A name without one is never offered. */
export interface SourceCheck { on: string /* YYYY-MM-DD */; url: string /* https, on one of the bank's domains */ }

export interface CatalogBank {
  id: string                       // stable, never changed: 'hdfc', 'icici', 'sbi'...
  name: string                     // as the bank writes it; this is what is saved in PayInstrument.bank
  short: string                    // used in a filled-in card name: "HDFC" + "Regalia"
  aliases: readonly string[]       // search words and old spellings: 'SBI', 'State Bank'; every KNOWN_BANKS string maps somewhere
  domains: readonly string[]       // the bank's own sites, for checking card sources: 'hdfcbank.com'
  kinds: readonly ('credit' | 'debit' | 'bank')[]   // which "What are you adding?" choices list it
}

export interface CatalogCard {
  id: string                       // stable: 'hdfc-regalia'
  bankId: string
  name: string                     // product name as on the bank's page; saved in PayInstrument.variant
  networks: readonly NetworkId[]   // empty = unknown (the form asks)
  checked: SourceCheck | null      // null = starter, unchecked: never offered
}

export interface CatalogWallet { id: string; name: string; aliases: readonly string[]; checked: SourceCheck | null }

export const CATALOG_BANKS: readonly CatalogBank[]
export const CATALOG_CARDS: readonly CatalogCard[]
export const CATALOG_WALLETS: readonly CatalogWallet[]
/** Strings in KNOWN_BANKS that are not banks (kept so old saved values still read as typed): 'Tata Neu' (a card brand). */
export const NOT_BANKS: readonly string[]

/** Lower case, accents and punctuation removed, "&" as "and", spaces collapsed, at most 40 characters. */
export function searchKey(text: string): string

/** Banks for one kind, in list order (the drawn order: HDFC, ICICI, SBI, Axis, Kotak, IDFC FIRST, Yes, IndusInd, RBL, Federal, then the rest). */
export function banksFor(kind: 'credit' | 'debit' | 'bank'): CatalogBank[]
/** Search: empty query gives banksFor(kind). Otherwise matches name, short and aliases; ranked: whole-name prefix, word start, anywhere; ties in list order. */
export function searchBanks(kind: 'credit' | 'debit' | 'bank', query: string): CatalogBank[]
/** The catalog bank a saved `bank` string means (exact searchKey match on name or alias), or null (typed by hand, or a NOT_BANKS value). */
export function bankFor(saved: string): CatalogBank | null

/** Checked cards of one bank, list order. `includeUnchecked` is for tests and the refresh checklist only; screens never pass it. */
export function cardsForBank(bankId: string, opts?: { includeUnchecked?: boolean }): CatalogCard[]
export function searchCards(bankId: string, query: string): CatalogCard[]
/** The catalog card a saved instrument means (its bank and variant), or null. Used by Edit card to show the picked card. */
export function cardFor(bank: string, variant: string | undefined): CatalogCard | null
/** What picking a card fills in: name ("HDFC Regalia"; the card name alone when it already holds the bank's short name), variant, and network when the card has exactly one. */
export function fillFromCard(bank: CatalogBank, card: CatalogCard): { name: string; variant: string; network: NetworkId | null }
export function walletsListed(): CatalogWallet[]
```

### Rules

- **Nothing new is stored.** Picking a bank writes `PayInstrument.bank` (the catalog name); picking a card writes `variant` and pre-fills `name`
  and `network`, which the person can change; "My card isn't listed" leaves `variant` typed by hand. No catalog id is saved, so the list can be
  edited, renamed or emptied without touching anyone's data, and a card that leaves the list still shows exactly as saved.
- **Checked or not offered.** `cardsForBank`, `searchCards` and `walletsListed` drop every entry whose `checked` is null. R0-2 fills `checked`
  (date and the bank's own URL) one card at a time; until then the card picker offers only "My card isn't listed", which already works. An old
  list therefore means "not listed", never a wrong name (P6-13).
- **Banks.** The bank list ships as today (these names already ship in `KNOWN_BANKS`). Debit cards and bank accounts use the bank list only
  (board `F6-3b`, `F6-3c` have no card picker); the card list is for credit cards.
- **Search.** `searchKey` both sides; "sbi" finds State Bank of India (alias); "idfc first" and "IDFC First Bank" both find IDFC FIRST Bank;
  "hdfc reg" in the card search matches "Regalia" by word start after the bank short name is removed from the query. A query that matches
  nothing gives an empty list (the screen shows "My bank isn't listed"). At most 40 characters are read.
- `KNOWN_BANKS` and `InstrumentForm.tsx` are not changed in this phase (screen rule). R4-2 moves the form to the catalog and then removes
  `KNOWN_BANKS`; a test pins that every `KNOWN_BANKS` string is a catalog name, an alias, or in `NOT_BANKS`, so nothing saved becomes unreadable.

### Starter content (to be checked by R0-2, not shipped as offered names until then)

| Bank id | Name (as in `KNOWN_BANKS` today) | Cards in the starter list |
|---|---|---|
| hdfc | HDFC Bank | Regalia, Millennia, Swiggy HDFC Bank, Tata Neo, Infinia, Pixel (all from `F6-3f`, `checked: null`; "Tata Neo" vs "Tata Neu" is C9) |
| every other bank in `KNOWN_BANKS` | as listed | none |

Wallets (from `F6-3d`, `checked: null`): Paytm, PhonePe, Amazon Pay, Mobikwik, Freecharge.

### Tests (`src/lib/cardCatalog.test.ts`)

1. Every id (bank, card, wallet) is unique, lower-case kebab; every card's `bankId` exists; every bank has a non-empty `name`, `short`, `domains`.
2. Every `KNOWN_BANKS` string is a catalog bank `name`, an alias, or in `NOT_BANKS` (so R4-2 cannot strand saved values).
3. Every entry with `checked` has a real date not after today and an `https://` URL whose host is one of its bank's `domains` (or ends in one); a wallet's URL is on its own domain.
4. No card is offered unchecked: with today's starter data `cardsForBank('hdfc')` is empty and `cardsForBank('hdfc', { includeUnchecked: true })` has the six drawn names; `walletsListed()` is empty.
5. With a checked card fixture (injected through a test-only list parameter or a `vi.mock` of the data module): it is offered, searchable, and `fillFromCard` gives name "HDFC Regalia", variant "Regalia", network filled only when one network is listed.
6. `fillFromCard` does not repeat the bank: "Swiggy HDFC Bank" stays "Swiggy HDFC Bank".
7. `searchBanks`: empty query = `banksFor(kind)` in the drawn order; "sbi", "SBI", "state bank" find SBI first; "bank" lists word-start matches before inside-word matches; "zzz" gives []; a 200-character query does not throw.
8. `searchKey`: case, accents, punctuation, "&", extra spaces; 40-character cut.
9. `bankFor`: exact name, alias, old spelling, and different case match; "Tata Neu", "" and a typed bank give null.
10. `cardFor('HDFC Bank', 'Regalia')` finds the card only when it is checked; unknown variant gives null.
11. `banksFor('debit')` and `banksFor('bank')` exclude issuers that only issue credit cards (American Express); `banksFor('credit')` includes them.
12. Architecture gate: `cardCatalog.ts` imports only types from `./budget`; no network code; no raw colours.

---

## R1-11 Header colour setting with a contrast test (P1-1b data); Undo time 6 seconds

### Defaults used

- **Gap 17:** Undo stays 6 seconds on screen (then the entry sits in Trash; see C4 about "30 days").
- **P1-1b and boards F9-7, F9-8:** "Theme default" plus seven colours (Ink blue, Midnight, Slate blue, Graphite grey, Indigo, Pine green,
  Emerald); Plum and Burgundy are not offered; applies at once with Undo like the theme rows; the label colour is derived and white text must
  be 4.5:1 or better on every choice.

### `src/lib/theme.ts` (the only file with raw colours)

```ts
export const HEADER_COLORS = {
  inkBlue:      { label: 'Ink blue',      fill: '#0F3D66' },
  midnight:     { label: 'Midnight',      fill: '#0B2A4A' },
  slateBlue:    { label: 'Slate blue',    fill: '#34495E' },
  graphiteGrey: { label: 'Graphite grey', fill: '#1E2A3B' },
  indigo:       { label: 'Indigo',        fill: '#2B3480' },
  pineGreen:    { label: 'Pine green',    fill: '#14473F' },
  emerald:      { label: 'Emerald',       fill: '#0B6B5E' },
} as const
export type HeaderColorId = keyof typeof HEADER_COLORS
export type HeaderColor = 'theme' | HeaderColorId
/** Order of the tiles on F9-8: Theme default first. */
export const HEADER_CHOICES: readonly HeaderColor[] = ['theme', 'inkBlue', 'midnight', 'slateBlue', 'graphiteGrey', 'indigo', 'pineGreen', 'emerald']
export const DEFAULT_HEADER_COLOR: HeaderColor = 'theme'
export const isHeaderColor = (v: unknown): v is HeaderColor

/** "Theme default" per theme and mode. Graphite and Marigold: P1-1's calmer pair. Aurora: what the boards draw (F3-1 dark, F3-1 light). */
export const HEADER_DEFAULT: Record<ThemeName, Record<ResolvedTheme, string>> = {
  graphite: { dark: '#0F3D66', light: '#14395F' },
  marigold: { dark: '#4E2F12', light: '#4A2D12' },
  aurora:   { dark: '#10596A', light: '#056190' },
}

/** The header block's fill for this mode, theme and choice. A chosen colour is the same in dark and light (F9-8 shows one swatch). */
export function headerFill(mode: ResolvedTheme, theme: ThemeName, choice: HeaderColor): string
/** The quieter label under the white figure: the fill mixed 80% toward white (the boards' rule). */
export function headerLabel(fill: string): string
/** Text on the header is always white. */
export const HEADER_INK = '#FFFFFF'
/** CSS variables for the header block. Not applied by applyTheme in this phase (R2-5 wires them); no stylesheet reads them yet. */
export function headerVars(mode: ResolvedTheme, theme: ThemeName, choice: HeaderColor): { '--header': string; '--header-ink': string; '--header-ink-2': string }
```

Computed now (WCAG, `contrastRatio`): white on every fill and the derived label on its fill.

| Fill | White | Label (80% to white) |
|---|---|---|
| Ink blue `#0F3D66` | 11.2:1 | 7.7:1 |
| Midnight `#0B2A4A` | 14.5:1 | 9.7:1 |
| Slate blue `#34495E` | 9.3:1 | 6.7:1 |
| Graphite grey `#1E2A3B` | 14.5:1 | 9.8:1 |
| Indigo `#2B3480` | 11.0:1 | 7.7:1 |
| Pine green `#14473F` | 10.5:1 | 7.4:1 |
| Emerald `#0B6B5E` | 6.4:1 | 4.7:1 (the lowest; F9-7 says "4.7:1 or better") |
| Graphite default dark / light | 11.2 / 11.8:1 | 7.7 / 8.1:1 |
| Marigold default dark / light | 12.1 / 12.5:1 | 8.3 / 8.6:1 |
| Aurora default dark `#10596A` / light `#056190` | 7.9 / 6.7:1 | 5.7 / 4.9:1 |

### Settings, sanitise, store

- `src/store/types.ts`: `Settings.headerColor: HeaderColor` (doc comment: "Header colour on Home and Summary; 'theme' follows the colour
  theme. Colours only."); `DEFAULT_SETTINGS.headerColor = DEFAULT_HEADER_COLOR`.
- `src/store/persistence.ts` `sanitizeSettings`: `headerColor: isHeaderColor(r.headerColor) ? r.headerColor : d.headerColor`. Junk, a
  removed id (for example `'plum'`), a number: `'theme'`. Old settings and backups have none: `'theme'`.
- `src/store/app.ts`:

```ts
/** Settings > Appearance > Header colour (F9-8). Applies at once; the snackbar offers Undo. Same value: nothing happens. */
setHeaderColor: (choice: HeaderColor) => void
```

  Snackbar "Header colour: Ink blue" (or "Header colour: theme default") with Undo, which puts the previous choice back. `setAppearance` is
  not changed (its snackbar names the theme), and changing the colour theme keeps the header choice.
- `FIRST_PAINT_KEY` and `index.html`: unchanged in this phase (the header is not on the first frame; R2-5 decides whether it should be).

### Undo time

- `src/components/SnackBar.tsx`: `const VISIBLE_MS = 8000` becomes `6000`. Nothing else in the file changes (its comment already says six
  seconds). This applies to every snackbar in the app (deletes, task ticks, payments, theme changes, link snacks): one rule, as
  `UX-GUIDELINES.md` says ("Undo … for 6 seconds on every delete").
- The store's Undo slot is already "valid only while its snackbar is showing" (`taskUndo.snackId`), so the shorter time needs no store change.

### Edge cases

| Case | Result |
|---|---|
| Light mode with a chosen colour | Same fill as dark (F9-8 has one swatch per choice); white text still passes |
| Theme changed after picking Emerald | Header stays Emerald; "Theme default" follows the new theme |
| A future build removes a colour | Its id sanitises to `'theme'` |
| Two snackbars in a row | The newer replaces the older and gets a fresh 6 seconds (unchanged behaviour) |
| Reduced motion | No change (the snackbar has no motion today; the countdown bar is R2-3) |

### Tests

`src/lib/theme.test.ts`:
1. `HEADER_CHOICES` is exactly 'theme' plus the seven ids in F9-8 order; no Plum (`#4A2C5E`), Burgundy (`#6A1F32`), old teal or old olive (`#515908`) among the chosen fills.
2. White on every `headerFill` for all 3 themes × 2 modes × 8 choices is 4.5:1 or better (48 pairs).
3. `headerLabel(fill)` on its fill is 4.5:1 or better for the same 48 pairs; `headerLabel('#0B6B5E')` = `#CEE1DF`.
4. `headerFill(mode, theme, 'theme')` equals `HEADER_DEFAULT[theme][mode]`; a chosen id gives the same fill in dark and light.
5. `headerVars` returns exactly the three variables; `buildCssVars` output is unchanged (regression: no new variable leaks into `applyTheme` this phase).
6. Every fill is a 6-digit `#RRGGBB` (so `contrastRatio` reads it).

`src/store/persistence.test.ts` and `src/store/appearance.test.ts`:
7. `sanitizeSettings` keeps each of the 8 choices; turns 'plum', 'burgundy', '', 3, null, {} into 'theme'; missing gives 'theme'.
8. A backup with `headerColor: 'emerald'` round-trips; an old backup without it restores as 'theme'.
9. `setHeaderColor('inkBlue')` saves and shows "Header colour: Ink blue" with Undo; Undo restores the previous choice; the same value twice does nothing (no snackbar).
10. `setAppearance({ colorTheme: 'marigold' })` keeps `headerColor`.

Undo time:
11. `src/components/SnackBar.test.tsx` (new, jsdom, fake timers, inside `StoreProvider`): a snackbar is still shown at 5,999 ms and gone at 6,000 ms; a second snackbar at 3,000 ms restarts the 6 seconds.
12. `e2e/shell.test.mjs` T03 changes to "snackbar hides by itself after 6 seconds (not before)": still there at about 4.5 s, gone by about 7 s.
13. Re-run the e2e files that act on a snackbar (`budget`, `import`, `portfolio`, `reminders-lists`, `qa-budget-new`, `qa-cross`, `phase3b`, `calculator`, `qa-tools`, `smoke`): any step that clicks Undo more than 6 seconds after the action must move earlier.
14. Architecture gate green: raw colours only in `theme.ts`; `SnackBar.tsx` diff is the one number.

---

## Conflicts and gaps found in the docs (flagged; the choice made here in brackets)

| # | Where | Conflict | Chosen here |
|---|---|---|---|
| C1 | `F5-2` vs gap 16 | The board's month suggestion "Set ₹55,000 … based on last month: you spent ₹52,400" rounds to ₹5,000, not ₹500; and F5-2 says "last month", gap 16 says "average of the last three full months" | Month suggestion uses last month (F5-2's words); rounding is gap 16's ₹500, so the example becomes ₹52,500. Category "Set" follows gap 16 exactly |
| C2 | `F5-1` vs build plan R1-8 / P4-1 | "Counts per quarter band" reads as exclusive bands; the board's numbers are cumulative ("75% used or more" 2 includes the one over) | Both: cumulative fields for the drawn counts, exclusive `bands` for anything else |
| C3 | `F3-7` vs R1-9 | The board lists bills due 10 to 33 days ahead (Netflix 28 Dec, Amazon Pay 20 Jan on 18 Dec) and a row says "due in 3 days · 5 Jan" (18 days away); R1-9 says "bills due in 3 days" | The R1-9 rule: due within 3 days or overdue. The board's dates are sample text |
| C4 | Gap 17 default vs code | "6 seconds on screen, then 30 days in Trash (as the app keeps deleted entries)"; the app keeps Trash `TRASH_DAYS = 7` (`src/lib/memory.ts:82`, used for entries, notes and holdings) | 6 seconds built; Trash left at 7 days. The owner should say whether Trash becomes 30 days (one constant, but it changes when entries are purged and the 20,000-entry room) |
| C5 | D6 vs R1-9 scope | D6 is written for card bills; P3-4 says "bill nudge on Home" without saying card | Home row for card bills only; recurring bills (rent, Netflix) go to the bell only. With gap 5 they add themselves anyway |
| C6 | D7 Home panel vs bell | The existing Home panel (`needsAttention(s.lines, 3)`) leaves out the overall limit; the bell page draws only categories | The bell lists the overall limit first when at 75% or more (the month being over is the first thing worth a look); the Home panel is unchanged until R3-2 |
| C7 | D6 "until the due date" | Inclusive or not | Inclusive: the row is on Home on the due day itself |
| C8 | Sub-category limits | `needsAttention` (Home, bell) includes subcategories; F5-1 counts and lists only top-level categories | Counts top-level only; bell keeps subcategories |
| C9 | Bank and card names | `KNOWN_BANKS` has "Tata Neu" (a card brand, not a bank), "IDFC First Bank" (the board writes "IDFC FIRST Bank"), "Paytm Payments Bank" (restricted by the RBI in 2024; check whether it should stay); board F6-3f says "Tata Neo" while `KNOWN_BANKS` says "Tata Neu"; "Regalia" may have been replaced by newer variants. All need R0-2 | Nothing shipped as an offered card name until checked; old spellings kept as aliases |
| C10 | P1-1 vs F9-7 | P1-1 says "Aurora unchanged"; F9-7 marks the teal `#10596A` "Retire, harsh with Graphite" and Aurora has no header token in code | Aurora keeps the boards' fills (`#10596A` dark, `#056190` light); the retire note is about Graphite |
| C11 | `F6-3` lead chips vs phase 2 | The add-card board offers On the day, 1, 3, 5 days; `CARD_BILL_LEADS` (from F6-5) also has 7 | Not changed here; the R4-2 form shows the board's four or the five, owner's call |
| C12 | `DESIGN-SYSTEM.md` amendment | Says `SnackBar.tsx` "today is a bottom bar of 8 seconds" | Update that sentence when R1-11 lands |
| C13 | F5-3 limit below spent | The board's words are an error ("Enter a limit above …"), but an every-month limit also covers later months | Blocking only for a this-month-only limit; a warning for an every-month one. Store unchanged |
| C14 | F1-2 round-number chips | ₹30,000, ₹50,000, ₹60,000 are drawn with no rule | Not part of R1-8; R7-1 keeps them as a fixed list unless the owner gives a rule |

## Found while reading, not changed here

1. The phone notification planner (`planNotifications`, called from `App.tsx`) still rings a card bill reminder when the bill has nothing to
   pay (phase 2 finding 3). Fix in R3-3: pass the planner the reminder ids whose `cardBillReminderWanted` is false.
2. "Fair share so far" (F5-1, F4-1: ₹60,000 × 18/31 = ₹34,839) has no function yet; it is one line (`limit × day ÷ days in month`) for R3-5/R7-1.
3. `sanitizeBudget` keeps a stored category limit of `"0"` (`isPlainNumber`), which `validateLimit` never allows; harmless (tested in R1-8 test 14), could be dropped as "no limit" later.
4. The month turned over screen (gap 18, until the first entry of the new month or dismissed) needs a stored "dismissed for month" flag; not part of R1-9, belongs to R7-2.

## Risks

1. **Snackbar 6 seconds** touches every e2e test that clicks Undo late; slow CI steps may now miss it (test 13).
2. **Usual spend** depends on the "first month with spending" rule: someone who imported old bank messages gets an earlier first month (correct), someone whose entries were all deleted and re-added gets none (no suggestion, safe).
3. **Bell count** excludes the bill on Home, so the badge can go from 0 to 1 when the person dismisses the row; that is D6's "the bell count goes up", but say so in the R3-3 screen copy.
4. **Card names**: until R0-2 stamps names, the card picker shows only "My card isn't listed". That is the safe default, not a bug; the build plan should not mark P6-13 done for users until at least one bank is checked.
5. **Header colour** is stored and tested but not visible until R2-5 wires `headerVars`; a person cannot set it from the app before then.

## Owner's decisions on the open conflicts (2026-12-15)

| Conflict | Decision |
|---|---|
| C4 Trash time | Stays at 7 days. |
| C9 Card names | Option 1: names are checked against each bank's own page under R0-2 and reviewed by the owner. Until then the picker offers only "My card isn't listed". |
| C11 Lead chips | Option A: four chips on the add-card form (On the day, 1, 3, 5 days); 7 days stays on the edit-reminder screen. Default 3 days. |
| C14 Round-number chips | Option A: a fixed list (₹30,000, ₹50,000, ₹60,000). A rule from the person's own data can come later. |

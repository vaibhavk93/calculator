# R1 phase 2 design note: R1-2 card bill maths, R1-3 payCardBill (data and logic only)

Date: 2026-12-15, checked against the code on branch `r1/phase1-data` at `73153eb` (schema 4, `cardOutstanding` with `openingOwed` and `closedOwed`).
Spec: `26-build-plan.md` R1-2 and R1-3 (B1, B2, B3), `17-card-bill-flow.md` sections 5, 8 (decision D2) and 9 (D6), `25-design-vs-app.md` section 5 gaps 2, 3, 4, 9.
Design only: no code is written by this note.

Ground rules (unchanged from phase 1): no screen or CSS change; the existing card form, Cards and accounts, Summary and Due keep working with no edit; layering `engine <- lib <- store`; money is `Dec` or a plain decimal string, never a JS number; everything read from storage goes through `sanitize*`; ids never change (new field ids are only added); every payment is undoable; old backups load.

Where this note and an older doc disagree: D2 (section 8 of `17`) wins over the older backlog line B3 "one payment per cycle guard". D2 allows several payments per bill; the guard becomes the "twin" check in section 4.4.

---

## 1. What exists today (read in code)

| Thing | Where |
|---|---|
| Card fields `statementDay`, `dueDay` (both 1 to 28 at the time; 1 to 31 since 2026-12-15, validated by `dayProblem`, sanitised by `day31`, clamped to the month's length) | `src/lib/budget.ts` `PayInstrument`; `src/store/persistence.ts:383` |
| Owed, all time: `openingOwed` (or `closedOwed` once deleted) + charges (mode `credit` or `upi`, `countsAsSpend`, refunds negative) − `settlement: 'cardBill'` entries | `cardOutstanding`, `src/lib/budget.ts:961` |
| Statement cycle that ends on day S of a month | `cycleRange(S, month)`, `src/lib/budget.ts:814` |
| Card bill reminder: `RecurringItem` `kind: 'cardBill'`, monthly, on `dueDay`, no amount, never adds an entry | `src/lib/recurring.ts` `cardBillFor`, `cardBillDue`; `src/store/app.ts` `setCardBillReminder`, `syncCardBill` |
| Every bill reminder is armed with `leadDays: 1`, and re-arming (due day change, resume, edit) resets it to 1 | `armBill`, `src/store/app.ts:556` |
| A card bill payment entry: no category, no mode, `instrumentId` = the credit card paid off; the sanitiser keeps the card only while it is live | `checkedExpense` `src/store/app.ts:507`; `persistence.ts:477` |
| Undo: one slot (`undoable`), snackbar | `src/store/app.ts:532` |
| Bank messages: an `InboxItem` of `kind: 'cardBill'` (or `ownKind`/`txn` `'cardBill'`) cannot be approved in one tap; the full sheet adds the entry, then `markInboxDone` links the newest entry | `src/lib/inbox.ts:176`, `src/store/app.ts:1018` |
| Notifications: one per lead still ahead, moved out of quiet hours, never at or after the due time | `planNotifications`, `src/lib/notifications.ts:43` |

---

## 2. New and changed types

### 2.1 `src/lib/budget.ts` (changed)

```ts
export interface BudgetExpense {
  // ...unchanged fields...
  /**
   * Card bill payments only (`settlement: 'cardBill'`): what the bill was paid from. 'cash', or the id of a live
   * bank account, debit card or wallet. Absent = not said. Field id `paidFrom` (new, never renamed).
   */
  paidFrom?: string
}

/** The value of `paidFrom` for a bill paid in cash. */
export const PAID_FROM_CASH = 'cash'

/**
 * How one entry moves what a credit card owes: a charge is positive, a refund on the card or a bill payment is negative,
 * null when the entry does not touch this card (deleted, another card, a transfer, money in, cash...).
 * The one rule that cardOutstanding and the card bill maths share.
 */
export function cardMove(e: BudgetExpense, instrumentId: string): Dec | null
```

`cardOutstanding` is rewritten to loop over `cardMove` (same results: its existing tests are the regression guard). `cardMove` stays in `budget.ts` because it reads `.settlement` and `countsAsSpend` (the architecture gate allows `e.settlement === 'cardBill'` anywhere but `!e.settlement` only in this file).

### 2.2 `src/lib/cardBill.ts` (new, pure; imports `../engine` and `./budget`, type-only `./inbox`)

```ts
export type CardBillState = 'noCycle' | 'noBill' | 'upcoming' | 'partPaid' | 'paid' | 'credit'

export interface CardBillPayment { id: string; date: string; amount: Dec; paidFrom: string | null }

export interface CardBill {
  instrumentId: string
  state: CardBillState
  /** cardOutstanding: all time. The card page's "Owed". */
  owed: Dec
  /** The last closed statement. Null (and every Dec below 0) when state is 'noCycle'. */
  closedOn: string | null        // YYYY-MM-DD, the statement day strictly before today
  cycleFrom: string | null       // first day of that cycle (cycleRange)
  dueOn: string | null           // its due date; null when the card has no due day
  pastDue: boolean               // dueOn < today and stillOwed > 0
  carried: Dec                   // owed before cycleFrom, opening amount included (negative = credit carried in)
  cycleCharges: Dec              // net charges dated cycleFrom..closedOn (refunds lower it)
  cyclePaid: Dec                 // bill payments dated cycleFrom..closedOn
  bill: Dec                      // carried + cycleCharges − cyclePaid = owed at the end of closedOn
  paidSince: Dec                 // bill payments dated after closedOn
  stillOwed: Dec                 // max(0, bill − paidSince)
  extra: Dec                     // max(0, paidSince − max(bill, 0)): paid beyond the bill, taken off the next bill
  credit: Dec                    // max(0, −owed): money the card holds right now
  payments: CardBillPayment[]    // payments dated after closedOn, newest first
  /** The open cycle. */
  openFrom: string | null        // day after closedOn
  nextCloseOn: string | null
  nextDueOn: string | null       // due date of the statement closing on nextCloseOn; for 'noCycle' the next due day on or after today
  soFar: Dec                     // net charges dated after closedOn (future-dated entries included)
  nextBillSoFar: Dec             // max(0, owed): what the next statement shows if nothing else happens
}

/** The bill of one live credit card on `today` (YYYY-MM-DD). Null for a missing, deleted or non-credit instrument. */
export function cardBill(budget: Pick<BudgetData, 'expenses' | 'instruments'>, instrumentId: string, today: string): CardBill | null

/** Every live credit card's bill, soonest due first (no due date last). For Paid with (R4-1) and notifications (R1-9). */
export function cardBills(budget: Pick<BudgetData, 'expenses' | 'instruments'>, today: string): CardBill[]

/** Every live card bill payment for this card, newest first: the "Paid bills" list (computed, never stored). */
export function cardBillPayments(budget: Pick<BudgetData, 'expenses'>, instrumentId: string): CardBillPayment[]

/** The last statement day strictly before `today`, clamped to the month's length. */
export function lastCloseOn(statementDay: number, today: string): string
/** The first date after `day` that falls on `dueDay` (clamped to a short month): the due date of a statement closed on `day`. */
export function dueAfter(day: string, dueDay: number): string
/** The first date on or after `today` that falls on `dueDay` (clamped). */
export function dueOnOrAfter(dueDay: number, today: string): string

/** The due date the card's bill reminder should point at: the closed bill's while something is owed on it, else the next one. Null without a due day. */
export function cardBillReminderDay(b: CardBill): string | null
/** Whether a reminder for this bill is worth ringing (upcoming or part paid; for 'noCycle', owed above 0). R1-9 and the notification planner use it later. */
export function cardBillReminderWanted(b: CardBill): boolean
/** Where the bill reminder (now on `remDay`) should move after the card's payments changed, or null to leave it. See section 4.5. */
export function movedCardBillReminder(b: CardBill, remDay: string, today: string): string | null

export const TWIN_DAYS = 3
/** A live card bill payment for this card with the same amount within TWIN_DAYS of `date`, closest date first. Null if none. */
export function findCardBillTwin(budget: Pick<BudgetData, 'expenses'>, p: { instrumentId: string; amount: string; date: string }, excludeId?: string): BudgetExpense | null
/** A pending bank message that is this same payment (section 4.4), closest date first. Null if none. */
export function findCardBillMessage(budget: Pick<BudgetData, 'inbox' | 'instruments'>, p: { instrumentId: string; amount: string; date: string; paidFrom: string | null }): InboxItem | null

export interface CardBillPaymentErrors { card?: string; amount?: string; date?: string; paidFrom?: string }
/** Every problem with a payment before it is saved. Empty = can be saved. Used by payCardBill and later by the Mark paid page (R4-4). */
export function validateCardBillPayment(
  d: { instrumentId: string; amount: string; date: string; paidFrom: string | null },
  budget: Pick<BudgetData, 'instruments'>,
  today: Date,
): CardBillPaymentErrors
/** A stored `paidFrom` when valid (PAID_FROM_CASH, or a live bank, debit or wallet id), else undefined. */
export function sanitizePaidFrom(v: unknown, instById: ReadonlyMap<string, PayInstrument>): string | undefined

export const CARD_BILL_LEAD_DAYS = 3          // B1, D2: card bills ring 3 days before
export const BILL_LEAD_DAYS = 1               // gap 9: recurring bills stay 1 day before
export const CARD_BILL_LEADS = [0, 1, 3, 5, 7] as const   // the "Remind me" choices on F6-5 (On the day, 1, 3, 5, 7 days)
export type CardBillLead = (typeof CARD_BILL_LEADS)[number]
```

Error words (plain, no "Please"): card missing or deleted "This card was removed"; not a credit card "Pick the credit card this bill is for" (the existing `validateExpense` words); amount: `validateAmount`'s words ("Enter an amount above zero", "Use up to 2 decimal places", "Amount can't be more than ₹10 crore"); date: `validateDate`'s words, plus "A payment can't be dated in the future"; paidFrom: deleted "That account was removed", wrong kind "Pick a bank account, debit card, wallet or Cash".

### 2.3 `src/store/app.ts` (`AppState` additions and changes)

```ts
export interface CardBillPaymentDraft {
  instrumentId: string
  amount: string
  date: string                 // YYYY-MM-DD, the day paid (D2)
  paidFrom?: string | null     // PAID_FROM_CASH, an account id, or null/absent = not said
  note?: string
  /** The person confirmed "Add anyway" after a twin was found. */
  allowTwin?: boolean
}
export type PayCardBillResult = { ok: true; entryId: string } | { ok: false; error: string; twinId?: string }

/** Records one card bill payment (section 4). One state change, one Undo. */
payCardBill: (d: CardBillPaymentDraft) => PayCardBillResult
/** Sets the heads-up time of a card's bill reminder (one of CARD_BILL_LEADS). False with a notice when there is no running reminder. */
setCardBillLead: (instrumentId: string, lead: number) => boolean
/** Changed: optional lead when turning the reminder on (default CARD_BILL_LEAD_DAYS). Existing callers pass two arguments and are unchanged. */
setCardBillReminder: (instrumentId: string, on: boolean, lead?: number) => boolean
/** A bank message about a payment that is already recorded: mark it approved and link that entry, adding nothing. One Undo. */
linkInboxToEntry: (itemId: string, entryId: string) => boolean
```

No other new action. "Undo this payment" after the snackbar is gone (F6-7b, F6-7c) calls the existing `deleteExpense(entryId)`, which gains the card bill reminder sync (section 4.6).

---

## 3. Card bill maths (R1-2, B2)

### 3.1 Dates

- **Cycle close.** A cycle includes its statement day (`cycleRange`), so it closes at the end of that day. `closedOn = lastCloseOn(S, today)`: this month's day S if today's day is after S, else last month's day S. On the statement day itself the cycle is still open.
- **Statement day vs due day.** `dueOn = dueAfter(closedOn, U)`: the first day U strictly after the close. U greater than S: same month as the close (S 5, U 25: closes 5 Dec, due 25 Dec). U less than or equal to S: next month (S 18, U 5: closes 18 Dec, due 5 Jan). U equal to S: next month (a bill cannot be due on the day it closes).
- **Clamp at month end.** Both days are 1 to 28 everywhere today (validation and `day28`), so every month has them. The three date functions still clamp to the month's length (`min(day, daysInMonth)`) so they are safe if that rule is ever widened, and a test passes 31 directly.
- `cycleFrom` = the day after the previous clamped close, `nextDay(lastCloseOn(S, closedOn))` (same as `cycleRange` for S 1 to 28, so S 28 after February starts on the 1st; also right for 30 and 31 if ever allowed: S 30 closing 30 Jan starts 31 Dec). `openFrom` = the day after `closedOn`. `nextCloseOn` = day S of the month after `closedOn`. `nextDueOn = dueAfter(nextCloseOn, U)`.
- All comparisons are on `YYYY-MM-DD` strings, so the partitions below are exact and time zones play no part. `today` is passed in (the store passes `dayKey(new Date(deps.now()))`).

### 3.2 Amounts (all `Dec`, from `cardMove`)

Split every live entry of the card by date:

| Part | Entries |
|---|---|
| `carried` | opening amount + moves dated before `cycleFrom` |
| `cycleCharges`, `cyclePaid` | moves dated `cycleFrom` to `closedOn`: charges (refunds negative) and payments separately |
| `paidSince` | payments dated after `closedOn` |
| `soFar` | charges dated after `closedOn` (refunds negative, future-dated included) |

`bill = carried + cycleCharges − cyclePaid`. Identity, tested: `owed = bill − paidSince + soFar` (exact, for every fixture).

**Why the bill is the balance at the close, not only this cycle's charges.** Gap 2's default reads "the last closed cycle's charges minus payments since it closed". Two D2 rows need more: a part payment "keeps the rest owed and the reminder carries on for it", and paying more than the bill gives a credit "taken off the next bill". Both only work if the unpaid rest and the credit carry into the next statement, which is what a bank statement does. So the bill is everything owed at the end of the statement day; `carried` and `cycleCharges` let a screen show "₹2,000 from the last bill + ₹7,000 this cycle". Owner can override (assumption A1).

### 3.3 State

| Condition (in order) | State |
|---|---|
| Card has no statement day | `noCycle`: only `owed` and `nextDueOn` (from the due day alone) are meaningful; the bill page is not offered (gap 3: "Add the statement day to see each bill") |
| `bill > 0`, `paidSince = 0` | `upcoming` |
| `bill > 0`, `0 < paidSince < bill` | `partPaid` (`stillOwed` is the rest) |
| `bill > 0`, `paidSince >= bill` | `paid` (`extra` is any overpayment; `credit` is above 0 only if the extra is more than the charges so far) |
| `bill <= 0`, `owed < 0` | `credit`: nothing to pay; the card holds money |
| otherwise | `noBill`: nothing billed (new card, nothing spent before the close, or the statement was paid ahead) |

`pastDue` is a flag, not a state, so the four designed states stay the four words on screen (Upcoming, Part paid, Paid, credit). The design has no overdue word yet (assumption A5).

### 3.4 Edge cases

| Case | Rule |
|---|---|
| No bill yet (card added after the last close, nothing owed) | `noBill`, `bill` 0; `soFar` shows this cycle |
| Card added with "Already owed" | The opening amount is in `carried`, so it is billed at once: `upcoming` for that amount (assumption A2) |
| Overpay | `paid`, `extra` = paid − bill. If nothing else is owed, `credit` = the same and `owed` is negative; the next statement starts from it (`carried` negative). Net worth leaves a credit out (gap 4, already true in `netWorthCardBills`) |
| Credit balance at the close (paid ahead, or refunds larger than charges) | `bill <= 0`; `credit` when `owed < 0`, else `noBill` |
| Multiple payments | Each is its own entry; `paidSince` sums them; the state turns `paid` when the sum reaches the bill; `payments` lists them newest first |
| Paid early (before the cycle closes) | Dated the day paid. It sits in `paidSince` while the earlier bill is the "closed" one, and it lowers the next statement when that closes: charges 5,000, paid 5,000 on day 10, 2,000 more on day 15, close on day 18 gives a bill of 2,000 |
| Payment back-dated to on or before the last statement day | It lowers that statement's bill (as the bank's statement would), not `paidSince` (assumption A14) |
| Refund on the card | Lowers `cycleCharges` or `soFar` (negative move) |
| UPI on a RuPay credit card | A charge, as in `cardOutstanding` |
| Transfers, money in, cash, other cards, deleted entries | Ignored (`cardMove` returns null) |
| Deleted card | `cardBill` returns null: no bill page. Its debt stays in Net worth through `closedOwed` (phase 1) |
| Statement or due day edited later | Everything is derived, so the bill is recomputed from the entries; nothing stored goes stale |
| Card has a statement day but no due day | Bill and state are computed; `dueOn`, `nextDueOn` null; `pastDue` false; no reminder |
| Card has a due day but no statement day | `noCycle` (above) |

---

## 4. `payCardBill` (R1-3, B3)

### 4.1 Checks (in order; the first failure returns `{ ok: false, error }` and sets the notice, as `fail` does)

1. `validateCardBillPayment` (card live and credit; amount; date valid and not after today; `paidFrom` valid).
2. `budget.expenses.length < MAX_EXPENSES`, else "You can keep up to 20000 entries."
3. The draft goes through `checkedExpense({ amount, date, categoryId: null, mode: null, instrumentId, note, settlement: 'cardBill' })`, the same final guard and the same amount cleaning (`toPlain(parseNum(...))`, decimal comma, ₹ and commas) as `addExpense`.
4. Twin check (4.4) unless `allowTwin`: a twin returns `{ ok: false, twinId, error: 'Already recorded: ₹9,000 on 3 Jan' }` and sets no notice (the page asks "Add anyway?").

Paying a deleted card fails at step 1 ("This card was removed") and changes nothing.

### 4.2 What it writes (one `set`, so one save)

- **One entry**, prepended to `expenses`: `{ id: newId(), date, amount, categoryId: null, mode: null, instrumentId: card.id, note: note?.trim().slice(0, 200) ?? '', deletedAt: null, settlement: 'cardBill', paidFrom? }`. It is not spending (`countsAsSpend` is false): month totals, categories, limits and Spend Summary do not change; `owed` goes down by the amount. List rows already label it "Card bill payment" (`SETTLEMENT_LABEL`), so an empty note is fine.
- **The matching bank message**, if `findCardBillMessage` finds one: `status: 'approved'`, `entryId` = the new entry, `resolvedAt: now`. Its fingerprint is already in `smsSeen`, so a later scan does not offer it again.
- **The reminder**, if the card has a running (not paused) `cardBill` item with a reminder that is not done: recompute `cardBill(...)` with the new entry; `day = movedCardBillReminder(bill, dayKey(rem.dueAt), today)`. If not null: the reminder gets `dueAt` = that day at the reminder's own clock time (hours and minutes of the old `dueAt`), its `leads`/`leadDays` and `anchorDay` unchanged, and a history line `{ paidAt: now, amount }`; the helper card's `summary` becomes `taskSummary(newDueAt, 'monthly')`.

### 4.3 Undo (snackbar, one slot)

Text by the state after the payment: paid "Bill paid. Next due 5 Feb" (no date without a due day); paid with `extra` "Bill paid. ₹500 taken off the next bill"; part paid "Part paid. ₹5,000 still owed"; otherwise "Payment added". The Undo:

1. Removes the entry by id (`dropExpense`: undoing an add is not a delete of the person's data).
2. Puts the linked bank message back to `pending` (drops `entryId`, `resolvedAt`) only if it still points at this entry.
3. Restores the reminder object and the helper card exactly as they were, only if each is still the object this action wrote (reference check, as `restoreValues` does in phase 1). If something changed it meanwhile (a snooze), it runs the sync in 4.6 instead, so a later change is never overwritten.

An overdue reminder that is restored stays overdue in Due; the planner never rings for a time already past, which is D2's "re-arms the reminder if its time has not passed".

### 4.4 No double entry

- **Twin entry.** `findCardBillTwin`: a live entry with `settlement: 'cardBill'`, the same `instrumentId`, an amount equal as `Dec`, and a date within `TWIN_DAYS` (3) of the chosen date. This catches a double tap (D2 "Tapped twice"), a payment already added from a bank message through the sheet, and one added by hand through Add expense's "Card bill" kind. Two real equal payments in three days need "Add anyway" (`allowTwin: true`).
- **Pending bank message.** `findCardBillMessage`: an inbox item with `status: 'pending'`; `kind === 'cardBill'` or `ownKind === 'cardBill'` or `txn === 'cardBill'` (either direction: the bank's debit message and the card's "payment received" message); the same amount; a date within 3 days; and it names this payment's card or account, or it names nothing and the person has exactly one live credit card. When the message has last four digits they decide: they must be the card's or the Paid from account's; digits naming another of the person's instruments (another card paid from the same account) never match; only digits naming nothing known fall back to the message's `instrumentId` (review fix). Found: it is resolved by the new entry (4.2), so approving it later cannot add a second entry.
- **The other way round** (the message is reviewed after the bill was marked paid): the review page (R5-3) calls `findCardBillTwin` before adding and offers "Already recorded on 3 Jan", which calls `linkInboxToEntry(itemId, twinId)`. `linkInboxToEntry` checks the item is pending and the entry is live, approves and links in one `set`, and its Undo puts the item back to pending. `addExpense` itself is not changed (blocking it would also block real equal payments).
- **Bank side and card side** messages for one payment are merged by `dupes.ts` already (rule 6), before either reaches here.

### 4.5 The reminder moves on (`movedCardBillReminder`)

`target = cardBillReminderDay(b)`:

- cycle: `dueOn` while the state is `upcoming` or `partPaid` (even when past: overdue), else `nextDueOn`;
- `noCycle`: the next due day on or after today when `owed > 0`, else the one a month after it;
- null without a due day (then nothing moves).

Then, with `remDay` = the reminder's current day, and the bill computed both just before the change (`before`) and after it (review fix, 2026-12-15: the rule now looks at what the change did, not only at the result):

1. **Forward**: `remDay < target` returns `target`. A full payment moves the reminder to the next statement's due date and it does not ring again for the paid bill. A part payment leaves `target` at `dueOn`, so the reminder carries on (D2). A reminder snoozed past the due day still moves on once the bill is paid.
   For `noCycle` the forward move is different: only when this change cleared what was owed (`before.owed > 0`, now `<= 0`), to the due date after the one the reminder is on and never before the next due on or after today (reminder on 5 Jan, paid on 6 Jan: 5 Feb, not 5 Mar); a reminder already a period ahead stays. While anything is owed it never moves forward (a part payment after the due keeps the overdue reminder).
2. **Back**: only when this change made a covered bill owing again (`before` paid, noBill or credit, now `upcoming` or `partPaid`), the reminder sits on or after the next statement's due (`remDay >= nextDueOn`, so it had been moved on), and `dueOn >= today` returns `dueOn`. For `noCycle`: owed went from 0 or less to above 0, `remDay` on or after the month after the next due, and that due on or after today. This never undoes a snooze inside the current period, and a payment after Due's Mark paid moved the reminder on cannot pull it back.
3. Otherwise null. It is idempotent: a second call with nothing changed returns null. If Due's "Mark paid" moved the reminder on first, a payment afterwards changes nothing.

### 4.6 Same rule wherever a card bill payment changes (app-level pattern)

A private store helper `syncCardBillReminder(instrumentId)` applies 4.5 (reminder, history line only on a forward move, helper card summary). It runs after:

| Action | When |
|---|---|
| `payCardBill` | inside its single `set` (4.2) |
| `addExpense` (and so the bank message routes) | the saved entry moves a card's balance (`cardMove` not null): a payment, a charge or a refund. A charge typed late into the closed cycle after the bill was paid brings the reminder back |
| `updateExpense` | the old or the new entry moves a card's balance; for both card ids when the card changed |
| `deleteExpense` and its Undo | the entry moves a card's balance. Snackbar text for a payment: "Payment removed" |
| A recurring bill paid by credit card (Due's Mark paid, the To-do tick) and its Undo; the Undo of a batch of approved bank messages; Undo of an auto-added entry | the entries they add or take back |
| `updateInstrument` | the statement day changed, or entries were detached (a due day change alone still re-arms at the next due day) |

A history line is written only when the change recorded or edited a payment (review fix: a charge or refund never writes one).
| `linkInboxToEntry` | never (it adds no money) |

Not changed in this phase (found, listed in section 8): turning a reminder on, resuming it and editing the due day still start at `cardBillDue` (the next due day on or after today), whatever the bill state; Due's "Mark paid" and the notification's "Mark paid" action still only move a card bill reminder on (B8, B9).

### 4.7 Paid from

`paidFrom` is kept only on a card bill payment. `updateExpense` keeps it while the saved entry is still `settlement: 'cardBill'` and drops it otherwise (the old sheet has no Paid from, so editing there keeps it). `deleteInstrument` also removes `paidFrom` from entries that name the deleted account; `updateInstrument` removes it when the account's kind changes to credit card. No balance is kept for accounts, so Paid from is a label only (bill page, Paid bills list, filters later).

---

## 5. Reminder lead (B1)

- `armBill` takes the lead from the reminder it replaces (`leadFields(leadsOf(existing))`) and uses the default only when there is none: `CARD_BILL_LEAD_DAYS` (3) for `kind: 'cardBill'`, `BILL_LEAD_DAYS` (1) for `kind: 'bill'` (gap 9). Today every re-arm resets the lead to 1; after this, a person's lead survives a due day change, a resume or a bill edit (this also fixes the same reset for recurring bills; noted as a behaviour change).
- No data migration: an existing card bill reminder at 1 day stays at 1 until the person changes it (B1). Only new ones get 3. A bill paused by an older build has no `pausedLeads`; it resumes at 1 day, the lead every older build armed it with.
- `setCardBillReminder(instrumentId, true, lead?)`: `lead` must be one of `CARD_BILL_LEADS`, default 3.
- `setCardBillLead(instrumentId, lead)`: refuses a lead outside `CARD_BILL_LEADS` ("Pick one of the reminder choices"), a card with no running reminder, or a paused one ("Turn the bill reminder on first"); otherwise sets `leadDays: lead` and removes `leads` on that reminder. No snackbar: tapping the old choice puts it back. The Home row stays at 3 days whatever the lead (D6 "Challenge"); that is R1-9.

---

## 6. Schema and sanitise

- **New stored field:** `BudgetExpense.paidFrom` only. Bill state, still owed, payments and the Paid bills list are derived and never stored. The lead lives in the reminder's existing `leadDays`/`leads`. No new setting.
- **Sanitise** (`src/store/persistence.ts`, expenses loop): `...(settlement === 'cardBill' ? ifSet({ paidFrom: sanitizePaidFrom(e.paidFrom, instById) }) : {})`. Kept: exactly `'cash'`, or the id of a known, live instrument of kind bank, debit or wallet. Dropped: anything else (a credit card id, a deleted or unknown id, a number, an object), and the field on any entry that is not a card bill payment.
- **Schema: no bump**, provided no build with schema 4 has been installed anywhere (phase 1's schema 4 is on this unmerged branch). The field is optional and additive; extend the `MIGRATIONS[3]` comment to name `paidFrom`. If a schema 4 build reached any device (the QA copy included) before this lands, bump `CURRENT_SCHEMA` to 5 with `MIGRATIONS[4] = (data) => data` instead, so that build reads newer files as `newer` rather than dropping `paidFrom`.
- **Backups:** `snapshot()` exports `budget` whole and restore runs `migrate` then `sanitizeBudget`, so `paidFrom` travels with no backup code change. Old backups have no `paidFrom`: their payments read as "not said". Old card bill payments made through the sheet are ordinary `settlement: 'cardBill'` entries and count in every new figure.
- **CSV export:** unchanged in this phase (Paid from is not exported; assumption A9).

---

## 7. Tests

### 7.1 One test per row of `17-card-bill-flow.md` section 8 (decision D2)

Fixture for every row unless stated: credit card "Regalia" ••4321, statement day 18, due day 5, card bill reminder on (lead 3, time 09:00); charges 6,000 on 2 Dec and 3,000 on 15 Dec (cycle 19 Nov to 18 Dec); today 20 Dec 2026. So `closedOn` 2026-12-18, `dueOn` 2027-01-05, `bill` 9,000, `upcoming`, reminder on 5 Jan.

| # | D2 row | Lib test (`src/lib/cardBill.test.ts`) | Store test (`src/store/cardBill.test.ts`) |
|---|---|---|---|
| 1 | Paid in one go, full amount | A 9,000 payment dated 20 Dec: `paid`, `stillOwed` 0, `extra` 0, `owed` 0, `payments` has it | `payCardBill` 9,000: exactly one new entry `{ settlement: 'cardBill', instrumentId: card, categoryId: null, mode: null, date: '2026-12-20', amount: '9000' }`; `summarise` for December identical before and after; reminder now 5 Feb 2027 09:00 with lead 3 kept and one history line; snackbar "Bill paid. Next due 5 Feb" |
| 2 | Part payment | 4,000: `partPaid`, `stillOwed` 5,000, `cardBillReminderDay` still 5 Jan | Reminder stays on 5 Jan; `planNotifications` still plans 2 Jan 09:00; snackbar "Part paid. ₹5,000 still owed" |
| 3 | Paid in two payments | 4,000 on 20 Dec then 5,000 on 28 Dec: `paid`, `payments` newest first (28 then 20) | First call leaves the reminder; second moves it to 5 Feb; Undo of the second gives `partPaid` and the reminder back on 5 Jan exactly; each payment is its own entry |
| 4 | More than the bill | 9,500: `paid`, `extra` 500, `credit` 500, `owed` −500; then 2,000 charged on 22 Dec and a close on 18 Jan: next `bill` 1,500, `carried` −500 | `netWorthCardBills` leaves the card out after the 9,500 payment; snackbar "Bill paid. ₹500 taken off the next bill" |
| 5 | Paid before the cycle closes | Card with no charges before 18 Nov; charges 5,000 on 2 Dec; today 10 Dec: `noBill`; pay 5,000 dated 10 Dec: `owed` 0, `extra` 5,000; add 2,000 on 15 Dec, today 20 Dec: `bill` 2,000, `upcoming` | Entry dated 10 Dec (the day paid), not the due day; reminder (armed on 10 Dec, so on 5 Jan) is not moved by the early payment: 5 Jan is the due date of the bill closing 18 Dec, which the later 2,000 makes unpaid |
| 6 | Paid from cash or another account | Same state as row 1 with `paidFrom` 'cash', a bank id, a debit card id | Saved `paidFrom` values are kept; a credit card id, a deleted account and an unknown id are refused with their words and add nothing |
| 7 | Mistake (Undo) | `movedCardBillReminder` back rule: unpaid again, `remDay` 5 Feb, today 20 Dec gives 5 Jan; today 6 Jan (due passed) gives null | Snackbar Undo drops the entry, puts the linked message back to pending, restores the reminder and helper card exactly; Undo after a snooze runs the sync instead; later `deleteExpense` on the payment ("Payment removed") moves the reminder back to 5 Jan, and its Undo moves it on again; with today after the due day the reminder is not moved back |
| 8 | Tapped twice | `findCardBillTwin`: same card and amount at 0 and 3 days found, 4 days not, another card not, a deleted entry not, `excludeId` skips itself | Two identical `payCardBill` calls: one entry, the second returns `twinId` and no notice; `allowTwin: true` adds the second; a pending bank message (`kind: 'cardBill'`, same amount, date 21 Dec, `last4` 4321) is approved and linked, not duplicated, and Undo puts it back to pending; an entry already added from a message is a twin; `linkInboxToEntry` approves a message against a twin with one Undo |
| 9 | Card has no due day | `dueOn` and `nextDueOn` null, `pastDue` false, state still computed; with no statement day either: `noCycle`, `owed` only | `payCardBill` adds the entry and creates or moves no reminder; `setCardBillReminder` still fails with "Add this card's due day first" |
| 10 | Reminder falls in quiet hours | (none) | Reminder time 22:30, quiet hours 22:00 to 07:00: after the full payment `planNotifications` plans nothing for 5 Jan and plans the 5 Feb heads-up on 2 Feb at 07:00 (moved out of quiet hours, still before the due) |

### 7.2 Cycle maths and edges (B2), `src/lib/cardBill.test.ts`

11. `lastCloseOn`: day after S gives this month; the statement day itself gives last month; 1 January with S 18 gives 18 December of the year before.
12. `dueAfter`: U greater than S same month; U less than S next month; U equal to S next month; December close rolls into January of the next year.
13. Clamp: `dueAfter('2027-01-31', 31)` gives 2027-02-28, `dueAfter('2028-01-31', 31)` gives 2028-02-29 (leap), `dueOnOrAfter(30, '2027-02-10')` gives 2027-02-28; statement 28 and due 28 in February works.
14. A charge dated on the statement day is in `cycleCharges`; one dated the day after is in `soFar`.
15. Statement day 28: charges on 29, 30, 31 January are in the cycle that closes 28 February; the cycle after February starts on 1 March.
16. Refunds: a refund in the cycle lowers `cycleCharges`; refunds above charges give `bill < 0` and `credit` (or `noBill` when `soFar` makes `owed` positive).
17. Opening amount 25,000 with no entries: `carried` 25,000, `bill` 25,000, `upcoming`.
18. A part-paid bill carries: 9,000 bill, 4,000 paid, next close with 1,000 new charges gives `carried` 5,000 and `bill` 6,000.
19. Identity `owed = bill − paidSince + soFar` and `owed` equals `cardOutstanding` for every fixture in this file, plus 200 generated entry sets (seeded, amounts with paise, refunds, payments, future dates).
20. Crore amounts stay exact (bill 1,99,99,999.99 paid in two parts).
21. UPI on a RuPay credit card is a charge; transfers, money in, cash, another card's entries and deleted entries change nothing.
22. `cardBill` is null for a missing id, a deleted card and a debit card; `cardBills` lists live credit cards only, soonest due first, no due date last.
23. `pastDue`: unpaid bill with `dueOn` before today is true; paid or part paid with nothing left is false; due today is false.
24. Back-dated payment on or before `closedOn` lowers `bill`, not `paidSince`.
25. `cardBillReminderDay` and `cardBillReminderWanted` for each state, including `noCycle` with owed above and at 0.
26. `movedCardBillReminder` forward: overdue older occurrence moves to `dueOn`; snoozed past the due moves to `nextDueOn` once paid; idempotent second call gives null.
27. `validateCardBillPayment`: amount 0, "abc", 3 decimals, over ₹10 crore; date tomorrow ("A payment can't be dated in the future"), bad date, before 2000; deleted card; debit card; every `paidFrom` case.
28. `cardMove` and the rewritten `cardOutstanding` give the same figures as before on every existing `cardOutstanding` test (those tests stay unchanged).

### 7.3 Lead (B1), `src/store/cardBill.test.ts` and `src/store/recurring.test.ts`

29. A new card bill reminder has `leadDays` 3; a new recurring bill reminder still has 1.
30. An existing card bill reminder with `leadDays` 1 keeps 1 after a due day change, a pause and resume, and a rename; a bill reminder with leads [7, 1] keeps them after `updateBill`.
31. `setCardBillReminder(id, true, 5)` arms with 5; a lead of 2 is refused.
32. `setCardBillLead`: 0, 1, 3, 5, 7 accepted; 2 and 60 refused; refused with no reminder and when paused.
33. The existing card bill tests in `src/store/recurring.test.ts` (due day, turn off, delete card, Due's Mark paid adds no entry) pass unchanged.

### 7.4 Store and persistence

34. `payCardBill` refuses a deleted card ("This card was removed") and a future date; nothing changes (expenses, inbox, reminders identical).
35. `payCardBill` writes in one state change (subscriber called once).
36. `addExpense` of a card bill payment that covers the bill moves the reminder on; `updateExpense` lowering it to a part payment moves it back (due still ahead); changing the entry to another card syncs both cards.
37. `updateExpense` keeps `paidFrom` on a card bill payment and drops it when the entry becomes spending; `deleteInstrument` of the account removes `paidFrom` from its entries.
38. `src/store/persistence.test.ts`: `paidFrom` kept for 'cash' and a live bank, debit or wallet id; dropped for a credit card id, a deleted or unknown id, a number, and on a non card bill entry.
39. `src/store/backupRoundTrip.test.ts`: a payment with `paidFrom` survives build, parse and migrate; an old backup (schema 3, no `paidFrom`) restores and its card bill payments count in `cardBill`.
40. Schema: `CURRENT_SCHEMA` still 4 (or 5 with the identity step, if section 6's condition applies); a schema 3 file migrates with its data unchanged.
41. Architecture gate green: `src/lib/cardBill.ts` imports only `../engine`, `./budget` and types from `./inbox`; no `!x.settlement` outside `lib/budget.ts`; no screen or CSS file changed.

---

## 8. Assumptions where the docs are silent (default chosen)

| # | Question | Default |
|---|---|---|
| A1 | What is "the bill" (gap 2) | The balance at the end of the statement day (carried rest or credit + this cycle's charges − payments in the cycle), so D2's "rest stays owed" and "credit taken off the next bill" hold. Breakdown fields let a screen show both parts |
| A2 | Does "Already owed when added" count as billed | Yes, in `carried`, so it is due on the next due date |
| A3 | When does a cycle close | At the end of the statement day; a payment or charge dated that day is in that statement |
| A4 | Due day less than or equal to the statement day | Due the next month; equal also next month |
| A5 | A bill past its due date | A `pastDue` flag, no new state; wording and colour are a screen decision (R4-4) |
| A6 | How "Paid from" is stored | `paidFrom`: 'cash' or a live bank, debit or wallet id; optional; label only (no account balances) |
| A7 | What counts as the same payment twice | Same card, same amount, dates within 3 days; "Add anyway" overrides |
| A8 | Can a payment be dated ahead | No (B4: "date not in the future"), unlike other entries (up to a year ahead). One rule on every route: `validateExpense` refuses a `cardBill` entry dated after today with the same words as `validateCardBillPayment` (the sheet shows it), and the store judges it on its own clock |
| A9 | Note and export | Note empty unless typed (rows say "Card bill payment"); CSV gets no Paid from column in this phase |
| A10 | Lead choices and old reminders | 0, 1, 3, 5, 7 days; new card bill reminders 3; existing ones keep their lead; re-arming keeps a person's lead for both bill kinds |
| A11 | Turning a reminder on for a bill already paid | Still starts at the next due day (unchanged); a reminder for a bill with nothing to pay is filtered later through `cardBillReminderWanted` (R1-9) |
| A12 | Schema | Stays 4 while no schema 4 build is installed anywhere; else 5 |
| A13 | Undo versus later removal | Snackbar Undo restores the reminder exactly; a later removal moves it back only when the due date is today or later (D2 wording) |
| A14 | A payment dated on or before the last statement day | Lowers that statement's bill, as the bank's statement would |
| A15 | Which bank message is the same payment | Pending, card bill kind, same amount, within 3 days, naming the card or the Paid from account, or naming nothing when there is only one credit card. **Not checked in code:** which instrument a card bill message's `instrumentId`/`last4` points at (the card or the debited account); `smsParse.ts` `sourceOf`/`matchInstrument` should be read before building |
| A16 | "Undo this payment" after the snackbar | `deleteExpense` (soft delete, 30 days in Trash, own Undo) plus the reminder sync; no new action |
| A17 | Which bill a payment pays | Every payment dated after the last close goes to the closed bill first, then to the next one (`extra`) |
| A18 | Due's and the notification's "Mark paid" on a card bill reminder | Unchanged in this phase (they only move the reminder on); B8 and B9 send them to the bill page later |

## 9. Found while reading, not changed here

1. `armBill` reset every bill reminder's lead to 1 on each re-arm (fixed by section 5, for both kinds).
2. The notification action "Mark paid" and Due's Mark paid on a card bill reminder move it on without recording a payment (B8, B9).
3. A card bill reminder can ring for a bill with nothing to pay (paid ahead, nothing spent): needs `cardBillReminderWanted` in the planner or R1-9.
4. `markInboxDone` links the newest entry (`expenses[0]`), not a named one; `linkInboxToEntry` names it. The sheet path should move to the named form when R5-3 is built.
5. The snackbar stays 8 seconds, not 6 (R1-11).
6. CSV export has no Paid from column.
7. A screen that lists card bills must call `cardBill`/`cardBills` and `cardOutstanding` only (the owner's one-rule decision); Paid with's current "What is owed" card in Summary is a candidate for R4-1.

## 10. Risks

1. **Bill definition (A1)** differs from gap 2's literal words. If the owner wants cycle-only bills, `bill` becomes `cycleCharges − cyclePaid` and the carry rules in D2 need another home; the tests in rows 4 and 18 would change.
2. **Reminder sync in existing actions** (`addExpense`, `updateExpense`, `deleteExpense` for card bill payments) is a behaviour change: the reminder now moves when the bill is covered by any route. It is the owner's rule ("once marked paid it must not come again"), but e2e tests that add a card bill payment and then read Due may need new expectations.
3. **Twin false positives**: two genuine equal payments within 3 days need "Add anyway"; the Mark paid page must offer it (R4-4).
4. **Bank message matching (A15)** may miss a message whose card cannot be resolved; the fallback is the review page's twin check (R5-3).
5. **Single Undo slot**: deleting the card or any other undoable action right after a payment replaces the payment's Undo; the payment then needs `deleteExpense`.
6. **Schema**: if a schema 4 build was installed before this lands and the bump is skipped, that build drops `paidFrom` silently on its next save (label only; no money figure changes).

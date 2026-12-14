# R1 phase 1 design note: R1-1, R1-6, R1-7 (data and logic only)

Date: 2026-12-15 (checked against the code on this date). Branch `r1/phase1-data`. Spec: `26-build-plan.md` "Roadmap from Design R1", `27-net-worth-flow.md` section 8, `25-design-vs-app.md` section 5 gaps 1, 13, 14, 15 (suggested defaults built).

Ground rules for this phase: no screen or CSS changes; the existing Net worth screen, Cards and accounts and the card form compile and behave exactly as today. Old ids never change, new ids are only added, old backups load, money is `Dec`/decimal strings, everything from storage goes through `sanitize*`, layering `engine <- lib <- store <- components <- features`.

---

## R1-1 "Already owed when added" on credit cards

### Type changes (`src/lib/budget.ts`)

- `PayInstrument` gains `openingOwed?: string | null` — plain decimal string, credit cards only, above 0. Absent means none. Field id `openingOwed` (new, never renamed).
- `InstrumentDraft` gains `openingOwed?: string | null` (blank, null, undefined mean "not set").
- `InstrumentErrors` gains `openingOwed?: string`.

### Validation and cleaning (`src/lib/budget.ts`)

- `validateInstrumentFields`: if not blank, `kind !== 'credit'` gives "Only credit cards have an amount already owed"; otherwise `optionalMoney(d.openingOwed, 'the amount owed', true)` (zero allowed in the box, up to 2 decimals, at most `MAX_AMOUNT` = ₹10 crore).
- `cleanInstrument`: `openingOwed: d.kind === 'credit' ? positiveOrUndef(plainMoney(d.openingOwed)) : undefined`, where zero becomes `undefined` (zero owed is the same as none). Add `bad.openingOwed` to the `first` error list.
- `dropInapplicable`: `if (d.kind !== 'credit') out.openingOwed = null`.

### The owed rule (one function)

```ts
// src/lib/budget.ts
export function cardOutstanding(
  budget: Pick<BudgetData, 'expenses'> & { instruments?: readonly PayInstrument[] },
  instrumentId: string,
): Dec
```

owed = `openingOwed` (only when that instrument is `kind === 'credit'`) + charges − Card bill payments. The existing loop is unchanged; the opening amount is added first. `instruments` is optional so existing calls that pass only `{ expenses }` (tests) still compile and give today's figure. Negative still means paid ahead. The opening amount is never an expense, so it can never reach a month total, a category, a limit or Spend Summary (nothing in those paths reads instruments' money fields).

### Store (`src/store/app.ts`)

- `addInstrument` / `updateInstrument`: no code change; they go through `cleanInstrument`. The edit form builds a patch without `openingOwed`, so `{ ...cur, ...patch }` keeps the saved value; a credit to debit change clears it through `dropInapplicable`.
- `deleteInstrument`: also sets `openingOwed: undefined` on the deleted card (see R1-7 and risk 2: delete already detaches every entry, so a kept opening amount would be a figure with no history behind it).

### Sanitise (rule in `src/lib/budget.ts`, called from `src/store/persistence.ts`)

`persistence.ts` imports no `D` today, so the check lives in lib (which may use `D` and `MAX_AMOUNT`) and is unit-tested there:

```ts
// src/lib/budget.ts
/** A stored opening amount, or undefined. Credit cards only; a plain decimal above 0, up to 2 decimals, at most MAX_AMOUNT. */
export function sanitizeOpeningOwed(kind: unknown, v: unknown): string | undefined
// src/store/persistence.ts, in the instruments loop's ifSet block:
openingOwed: sanitizeOpeningOwed(i.kind, i.openingOwed),
```

Not a credit card, not a string, junk, exponent form, negative, zero, more than 2 decimals, over ₹10 crore: dropped (field left out). Deleted cards are not stripped by the sanitiser (a later build may keep links on delete); only the delete action clears it.

### Backup round trip

`snapshot()` exports `budget` whole, restore runs `migrate` → `sanitizeBudget`, so the field travels with no backup code change. Old backups have no field and load with none.

---

## R1-6 Net worth types, change since the last update, save N values, correct or remove one value

### Type changes (`src/engine/investments/portfolio.ts`)

```ts
export const LEGACY_KINDS = ['stocks_mf', 'retirement'] as const                   // unchanged
export const ASSET_KINDS = [ ...unchanged 13 + legacy ] as const                     // unchanged
/** The owe kinds the P1 screen's picker offers. Kept so that screen is unchanged; new code uses OWE_KINDS. */
export const LIABILITY_KINDS = ['loan', 'card_debt'] as const                       // unchanged
export const NEW_OWE_KINDS = ['home_loan', 'car_loan', 'personal_loan', 'education_loan', 'gold_loan', 'owed_person'] as const
export const OWE_KINDS = [...LIABILITY_KINDS, ...NEW_OWE_KINDS] as const
export const HOLDING_KINDS = [...ASSET_KINDS, ...OWE_KINDS] as const               // HoldingKind widens
export const isLiability = (k: HoldingKind) => (OWE_KINDS as readonly string[]).includes(k)   // was LIABILITY_KINDS

export type HoldingSide = 'own' | 'owe'
export const sideOf = (k: HoldingKind): HoldingSide => (isLiability(k) ? 'owe' : 'own')
/** The R1 add form's chips, in order. 'loan' is the owe side's "Other". 'card_debt' and the legacy groups are not offered. */
export const OWN_TYPES = ['bank', 'fd_rd', 'stocks', 'mutual_funds', 'reits', 'bonds', 'sgb', 'gold', 'property', 'nps', 'epf', 'ppf', 'other'] as const
export const OWE_TYPES = ['home_loan', 'car_loan', 'personal_loan', 'education_loan', 'gold_loan', 'owed_person', 'loan'] as const
export type OweGroup = 'loans' | 'card_bills'
/** Every owe type rolls up as Loans, except an old typed 'card_debt', which shows under Card bills marked "typed by you". Null for own. */
export const oweGroupOf = (k: HoldingKind): OweGroup | null => (!isLiability(k) ? null : k === 'card_debt' ? 'card_bills' : 'loans')
export const isTypedCardDue = (k: HoldingKind): boolean => k === 'card_debt'
```

The side is derived from the type; nothing new is stored on a holding. `Holding` and `HoldingValue` are unchanged.

### Migration of old data

None needed in the data: `'loan'` and `'card_debt'` stay valid ids. `'loan'` is now the owe side's "Other" (named "Other loan" in R1 words); `'card_debt'` holdings keep their id and are flagged by `isTypedCardDue`. `sanitizePortfolio` needs no code change (it accepts any `isHoldingKind`).

Schema: bump `CURRENT_SCHEMA` 3 → 4 with `MIGRATIONS[3] = (data) => data`. Reason: an older build reading data or a backup with a new owe type or `openingOwed` would silently drop them; with the bump it loads as `newer` (shown, never written back) and a restore warns first (Q10). Update the one test that asserts the number (`src/store/inbox.test.ts:231`, `expect(d.schemaVersion).toBe(3)` for an old file) to `CURRENT_SCHEMA`; every other test already uses `CURRENT_SCHEMA`, and `backup.newer.test.ts` uses `CURRENT_SCHEMA + 1`.

### New engine functions (`src/engine/investments/portfolio.ts`, pure, `Dec` only)

```ts
/** Totals for the R1 header and groups. cardBills: positive owed figures from Budget (R1-7). */
export interface NetWorthParts { own: Dec; loans: Dec; typedCardDues: Dec; cardBills: Dec; owe: Dec; total: Dec }
export function netWorthParts(holdings: readonly Holding[], cardBills: readonly Dec[]): NetWorthParts
// owe = loans + typedCardDues + cardBills; total = own − owe. netWorth(holdings) is unchanged (holdings only).

/** Own rows per type (as splitByKind), plus one Loans row with its per-type children, plus typed card dues. */
export interface NetWorthSplit { own: KindTotal[]; loans: { total: Dec; count: number; byKind: KindTotal[] }; typedCardDues: { total: Dec; count: number } }
export function splitForNetWorth(holdings: readonly Holding[]): NetWorthSplit

/** Gap 13. lastUpdate = the newest value date over live holdings. before = each live holding's last value dated
 *  strictly before lastUpdate (a holding with none counts 0). now = netWorth(holdings). change = now − before.
 *  Null when there is no value, or no holding had a value before lastUpdate (the first day: nothing to compare). Holdings only. */
export interface ChangeSince { change: Dec; lastUpdate: string; before: Dec; now: Dec }
export function changeSinceLastUpdate(holdings: readonly Holding[]): ChangeSince | null

/** The values with the one on `date` given a new amount. Null when there is no value on that date. Input unchanged. */
export function withCorrectedValue(values: readonly HoldingValue[], date: string, amount: string): HoldingValue[] | null
/** The values without the one on `date`. Null when there is none on that date, or it is the only value. */
export function withoutValue(values: readonly HoldingValue[], date: string): HoldingValue[] | null
```

`netWorth`, `splitByKind`, `monthlySeries`, `staleCount`, `withValue` keep their exact behaviour (the P1 screen calls them).

### Lib (`src/lib/portfolio.ts`)

- Re-export the new constants, `HoldingSide`, `OweGroup`, the new functions' types.
- `KIND_LABEL` and `KIND_ONE` (`Record<HoldingKind, string>`, so they must cover the new ids): add the six new ids; old strings unchanged in this phase so the P1 screen reads the same.
- `TYPE_NAME: Record<HoldingKind, string>` — R1 words ("type", not "kind") for the new screens: own 13 as listed in the spec, `home_loan` Home loan, `car_loan` Car loan, `personal_loan` Personal loan, `education_loan` Education loan, `gold_loan` Gold loan, `owed_person` Owed to a person, `loan` Other loan, `card_debt` Card due, legacy groups as `KIND_ONE`.
- `typeChip(k)`: the chip text inside the own/owe toggle ("Other" for both `other` and `loan`, else `TYPE_NAME`).
- `OWE_GROUP_LABEL = { loans: 'Loans', card_bills: 'Card bills' }`, `TYPED_BY_YOU = 'typed by you'`.
- Batch check, pure:

```ts
export type ValueUpdate = { id: string; amount: string }
/** Checks every row before anything is saved. Ok gives the whole new portfolio (each listed holding gets `withValue`
 *  on `date`, unchanged amounts included, so they are re-dated); a failure names the first bad row and changes nothing. */
export function applyValueUpdates(portfolio: readonly Holding[], updates: readonly ValueUpdate[], date: string, today: string):
  { ok: true; portfolio: Holding[] } | { ok: false; id: string | null; error: string }
```

Fails on: empty list ("Nothing to save"), bad day (`validateValueDay`), a repeated id, an id that is missing or deleted ("This holding was removed"), a bad amount (`validateHoldingAmount`). Unlisted holdings are untouched. `MAX_VALUES` is kept by `withValue`.

### Store (`src/store/app.ts`, `AppState` additions; existing actions unchanged)

```ts
/** Saves several values on one day in one write. All or nothing: false with a notice, and nothing saved, if any row is not right. */
updateHoldingValues: (updates: { id: string; amount: string }[], date: string) => boolean
/** Changes the amount of the value on `date`. Undo puts the old amount back. */
correctHoldingValue: (id: string, date: string, amount: string) => boolean
/** Removes the value on `date` (never the only one). Undo puts it back. */
removeHoldingValue: (id: string, date: string) => boolean
```

- `updateHoldingValues`: `applyValueUpdates(...)` then one `set({ portfolio, notice: null })` — one state change, one save.
- `correctHoldingValue`: live holding, `validateHoldingAmount`, `withCorrectedValue(..., cleanHoldingAmount(amount))`; null → fail "That value is not there any more".
- `removeHoldingValue`: `withoutValue`; null because it is the only value → fail "A holding needs one value. Remove the holding instead".
- Both use `undoable(...)`; Undo restores the previous `values` only if the holding is still live and its `values` is still the array this action wrote (reference check), so a later edit is never overwritten.
- `setHoldingKind`: no code change; the same-side rule works for the new ids through `isLiability`. Moving between own and owe stays refused (R1 "Edit" lock).

---

## R1-7 Net worth card bills (derived, never stored)

```ts
// src/lib/budget.ts, next to cardOutstanding (lib may import engine and lib; lib/portfolio stays independent of budget)
export interface CardBillLine { instrumentId: string; name: string; last4: string; closed: boolean; owed: Dec }
/** Gap 14: every credit card, live or deleted, whose cardOutstanding is above ₹0. Live first, then biggest owed first. */
export function netWorthCardBills(budget: Pick<BudgetData, 'expenses' | 'instruments'>): CardBillLine[]
export const cardBillsTotal = (lines: readonly CardBillLine[]): Dec
```

Feeds `netWorthParts(holdings, lines.map((l) => l.owed))`. Nothing is written to storage or backups. Typed `card_debt` holdings are counted separately (`typedCardDues`), so both appear; the gap 15 double-count note is a screen item for a later phase.

Deleted cards: the rule includes them, but today `deleteInstrument` unlinks every entry from the card, so its charges and payments no longer reach `cardOutstanding`. Clearing `openingOwed` on delete (R1-1) makes such a card owe ₹0, so it is left out instead of showing an amount with nothing behind it. Once R4-5 keeps entries linked to a closed card, the same function counts it with no change.

---

## How the existing UI keeps working unchanged

- `PortfolioScreen.tsx`: its picker is built from `ASSET_KINDS` and `LIABILITY_KINDS`, both unchanged, so it offers the same 15 choices with the same `KIND_ONE` words; headings use `KIND_LABEL` (old strings unchanged); the header calls `netWorth` (unchanged, holdings only). No edit to the file.
- `ManageScreen.tsx`, `InstrumentForm.tsx`: they pass the whole `budget` to `cardOutstanding`; no card has `openingOwed` until R4-2 adds the box, so every figure is the same. No edit.
- No CSS touched. Architecture gate: engine imports only `../decimal`; new lib code imports engine and lib; store imports lib.

---

## Tests (numbered)

Engine, `src/engine/investments/portfolio.test.ts`:
1. Every id in `NEW_OWE_KINDS` is a `HoldingKind`, `isLiability`, `sideOf` = 'owe', `oweGroupOf` = 'loans'; `loan` → 'loans'; `card_debt` → 'card_bills' and `isTypedCardDue`; every own id → side 'own', group null.
2. `HOLDING_KINDS` still contains every old id (pinned list of the 17 old ids); `LIABILITY_KINDS` is still exactly `['loan', 'card_debt']`; `OWN_TYPES` has 13, `OWE_TYPES` has 7, `card_debt` and legacy ids in neither.
3. `netWorth` with a home loan subtracts it (new owe ids are negative).
4. `netWorthParts`: own ₹50,00,000, home loan ₹40,00,000, personal loan ₹12,00,000, typed card due ₹30,000, card bills [₹45,000.50] → loans ₹52,00,000, owe ₹52,75,000.50, total −₹2,75,000.50 (negative net worth); `netWorth` alone unchanged (−₹2,30,000).
5. Crore amounts stay exact: property ₹2,50,00,00,000.75 minus home loan ₹1,99,99,99,999.25 = ₹50,00,00,001.50 with no float drift.
6. `splitForNetWorth`: all loan types in one Loans row with per-type children, own rows biggest first, deleted holdings ignored, types with no value left out.
7. `changeSinceLastUpdate`: two holdings updated on different days → compares with values strictly before the newest day; holding updated twice on the same day (same-day replace) → `before` unchanged, change uses the replacing value.
8. `changeSinceLastUpdate` is null for no holdings, for one holding with one value only, and when every value is on the same single day.
9. A holding first added on the last update day counts 0 in `before`; a deleted holding is ignored on both sides; a negative change (went down) is negative; a zero change returns `change` = 0, not null.
10. `withCorrectedValue` replaces only that date, keeps order, null for a missing date, input not mutated.
11. `withoutValue` removes that date; null for the only value and for a missing date.

Lib, `src/lib/portfolio.test.ts` (new) or `src/portfolio-rules.test.ts`:
12. `KIND_LABEL`, `KIND_ONE`, `TYPE_NAME` cover every `HoldingKind`; old `KIND_LABEL`/`KIND_ONE` strings unchanged; `TYPE_NAME.loan` = 'Other loan'; `typeChip('loan')` = 'Other'.
13. `applyValueUpdates`: three rows on one date, one unchanged amount → all three get a value on that date (re-dated), others untouched.
14. `applyValueUpdates` all-or-nothing: one bad amount (0, "abc", 3 decimals, over the cap) → `ok: false` with that id, input portfolio unchanged; also fails for a repeated id, a deleted id, an unknown id, an empty list, a future date.
15. `applyValueUpdates` on a day that already has a value replaces it (still one value on that date).
16. `MAX_VALUES` cap: a holding with 120 values gets a 121st date → still 120, oldest gone; a same-day save at 120 stays 120 and loses nothing.
17. `sanitizePortfolio` keeps each new owe id; still drops an unknown kind; a backup holding with `kind: 'loan'` and one with `'card_debt'` load unchanged.

Budget, `src/lib/budget.test.ts`:
18. `cardOutstanding` with no `openingOwed` equals today's figure (regression), including calls passing only `{ expenses }`.
19. Opening ₹25,000 + charges ₹10,000 − payments ₹5,000 = ₹30,000.
20. Opening ₹5,000, charges ₹1,000, payments ₹8,000 → −₹2,000 (paid ahead); `netWorthCardBills` leaves it out.
21. Opening on a card later changed to debit is cleared (`dropInapplicable`/`updateInstrument`) and not counted; `openingOwed` on a non-credit instrument in raw data is never counted.
22. Opening ₹9,99,99,999.99 (just under ₹10 crore) is accepted and exact; ₹10,00,00,000.01 is refused by validation; '0' is accepted in the box and cleaned to none; '-5', '1.234', 'abc' refused.
23. The opening amount is in no month total: Spend Summary, category totals, limits and income for a month are identical with and without it.
24. `netWorthCardBills`: two live cards (₹0 and ₹12,000) and a debit card → one line ₹12,000; order live first, biggest first; `cardBillsTotal` sums exactly.
25. Deleted card: after `deleteInstrument` on a card with opening ₹5,000 and charges, `openingOwed` is cleared, its entries are unlinked, and it is not in `netWorthCardBills`; a deleted credit card in raw data whose entries still link to it (constructed) with owed > 0 is included with `closed: true`.

Store and persistence:
26. `src/store/portfolio.test.ts`: `updateHoldingValues` saves all rows in one state change (subscriber called once); on failure returns false, sets the notice, portfolio identical.
27. `correctHoldingValue` changes one past amount; Undo restores it; Undo after another edit to that holding does nothing.
28. `removeHoldingValue` refuses the only value; removes a past value otherwise; Undo puts it back in date order.
29. `setHoldingKind` allows loan → home_loan and car_loan → owed_person, refuses home_loan → bank and bank → home_loan.
30. `sanitizeOpeningOwed` (lib) and `src/store/persistence.test.ts` (through `migrate`): keeps a valid `openingOwed` on a credit card, live or deleted; drops it on debit, bank and wallet; drops '0', '-1', '1e5', 'abc', '1.234', a number type, and over ₹10 crore.
31. `migrate` of a schema 3 file with no `openingOwed` and only old kinds gives schema 4 with the same data; a schema 5 file loads as `newer`.
32. `src/store/backupRoundTrip.test.ts`: a credit card with `openingOwed` and one holding of every new owe type survive build → parse → migrate unchanged; an old backup (schema 3, no portfolio, no `openingOwed`) restores with no portfolio and no opening amounts.
33. `src/store/trashPurge.test.ts`: purge still keeps holdings of new types until `TRASH_DAYS`.
34. Architecture gate stays green (`src/architecture.test.ts`, run by `npm run check`).

---

## Risks

1. Double counting: a typed `card_debt` and the derived card bill for the same card both subtract. Phase 1 keeps both (user-typed data is never dropped); the one-time note from gap 15 is a screen item.
2. Deleted cards (gap 14 "closed ones too"): `deleteInstrument` unlinks every entry, so a closed card's owed cannot be derived today. Phase 1 clears its opening amount on delete so it shows nothing rather than a wrong figure. Honouring closed cards needs R4-5 to keep entries linked; owner to confirm.
3. "Last update" uses value dates, not save times: a value backdated to an older day does not move the last update day, and the sanitiser allows one day ahead for time zones, so the last update can be tomorrow's date for a few hours.
4. The change line is holdings only; card bills have no history, so the change can differ from the movement of the total that includes card bills. The screen's words must say "since the last update" of values.
5. A holding added on the last update day counts its whole value as change (it was not in the total before). That is the literal gap 13 default; the alternative (leave new holdings out of both sides) is an owner choice.
6. Downgrades: an older build drops unknown types and `openingOwed`. The schema bump to 4 makes older builds with Q10 handling treat such data as newer (read-only, warning on restore). The owner's real Calc runs an old build that may not have Q10; restoring a new backup there would lose those fields.
7. The P1 edit form cannot show a new owe type (not in its picker). Only reachable by restoring data from a later build; cosmetic, fixed by the R1 screens.
8. `cardOutstanding` now reads instruments: every caller (card form, Cards and accounts, future card bill screens) gets the opening amount, which is the owner's one-rule decision. With no opening set the figures are identical (test 18).
9. Schema bump touches one existing assertion (`inbox.test.ts:231`); any test hard-coding 3 as the *output* version must move to `CURRENT_SCHEMA`.

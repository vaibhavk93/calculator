# Budget Tracker, end to end

> **Update 2026-12-13 (owner decision D1):** the "close to limit" line is **75%**, and limit bars are four equal quarters (25, 50, 75, 100). Wherever this file says 80%, read 75%. The app's `CLOSE_AT` (0.8) changes with build item P4-1 in `26-build-plan.md`. The design boards already show the quarters and "75% used or more".


What each block is, why it exists, its rules, how it behaves on a good day and a bad day, and what is
still open. Rules are taken from the code where the code is the authority, because several docs are
older than the build (see Conflicts at the end).

Labels: ✅ read in a named source · ⚠️ inferred · ❓ not found.

---

## 1 Capture — adding an expense

**What it is.** One sheet: amount, date, category chips, payment chips, "what is this", note, and a
collapsed "More options" holding repeats.

**Why it exists.** Every other block is empty without it, and the research is blunt about the cost:
in a survey of past self-trackers, 57.1% of those who had tracked finances stopped because collecting
and integrating the data was too much work — the top reason by a wide margin ✅ Epstein et al., CHI 2016
(`06-design-research.md` R1). So the requirement is a tap budget, not a feature list: **amount + label
+ at most 2 taps** ✅ `PRD` P6.

| Rule | Value | Source |
|---|---|---|
| Required | amount, date | ✅ `validateExpense`, `src/lib/budget.ts:250` |
| Amount | above 0, at most 2 decimals, at most ₹10 crore | ✅ `moneyProblem` |
| Date | a real day, 2000-01-01 to one year ahead; defaults to today | ✅ `validateDate` |
| Category | optional; shown as "Uncategorised until you pick one" | ✅ `sheets.tsx` |
| Payment | mode optional; an instrument must fit the mode | ✅ `paymentFitsMode`, `paymentError` |
| Note | 200 characters; typing a note pre-fills category, mode and card from the last entry with the same note, until the user picks for themselves | ✅ `suggestFor`, `sheets.tsx:179` |
| Kind | Spending / Refund / Money in / Card bill / Transfer, mutually exclusive | ✅ `sanitizeBudget` enforces exclusivity |
| Submit | the Add button is **never disabled**; errors appear on press and focus the first bad field | ✅ `FORMS-AND-SHEETS` 3; `sheets.tsx:162` |
| Cap | 20,000 entries, soft-deleted rows included | ✅ `MAX_EXPENSES` |

**Happy path.** Tab Budget → Add expense (amount is auto-focused) → type 1200 → the note "Groceries"
pre-fills Food and the card used last time → Add. Two taps beyond the amount, inside the gate.

**Failure path.** Amount "-500": the minus is kept so validation can refuse it, and a hint says the
minus sign is not used here. **Known bug B-23 says a "-500" entry once saved as +500** ✅
`BUDGET-PLAN` J "Known"; `history/TEST-REPORT-budget.md` AM06/07/10. Later rounds record fixes to
`cleanMoney` and comma decimals, but no line records B-23 closed for the amount box ❓ — so this is
question Q1 for engineering.

**Edge case.** A category that is only available in chosen months, used on a date outside them, is
refused with words. An edit keeps the entry's old category so an old entry never becomes unsaveable
✅ `validateExpense` `keepCategoryId`.

**Open.** No success feedback on a manual add (the row simply appears), while Inbox approve and
Import add both toast ⚠️ inconsistency found in the code. No over-limit warning at save time, though
`BUDGET-PLAN` F asks for a one-line snack once per crossing per month ✅ — **not built** ❓.

---

## 2 Categorise

**What it is.** Two levels. `categoryId` is the leaf the user picked; there is no second field.

**Why it exists.** "Where did it go" needs buckets, and buckets must be the user's own words. A rule
never creates a category, so the taxonomy stays the user's ✅ `SMS-CAPTURE`.

| Rule | Value |
|---|---|
| Depth | exactly two; a `parentId` must be top level; an entry may sit on the parent ("no subcategory") ✅ `BUDGET-PLAN` D3 |
| Names | unique among siblings, case-insensitive; "Uncategorised" reserved; 40 characters ✅ `validateCategoryName` |
| Caps | 60 live categories, 12 subcategories per parent ✅ |
| Availability | `months` limits a category to chosen months; a child inherits its parent's ✅ `categoryMonths` |
| Delete | means **hide** (`deletedAt`), and entries keep pointing at it; the summary shows a deleted parent's children as uncategorised ✅ `summarise` |
| Suggestion order | your rule → learned payee → your last entry with the same note → a guess from the name | ✅ `inbox.ts:157` |
| Rules | whole-word, case-insensitive, 3–40 characters, max 100, newest wins; "ola" matches "OLA CABS" but not "Cola" ✅ `ruleMatches` |

**Open.** `BUDGET-PLAN` D7 asks whether "delete becomes hide and keep the name" is right, and offers
two alternatives (move the entries, or make them Uncategorised). **No answer is recorded** ❓ — owner
decision D1 in `04-decisions-and-open-questions.md`. `deleteCategory` has no Undo, only a
"This can't be undone" confirm, which deviates from the project rule that every delete is undoable ✅
`CLAUDE.md` vs `src/store/app.ts:1303`.

---

## 3 Payment identity — mode and instrument

**What it is.** Mode is the route the money took. Instrument is the account or card it came from.

**Why it exists.** The worked example in the plan is the whole reason: a UPI payment from the Tata Neo
RuPay credit card counts under **mode UPI**, not under mode Credit card, and under **instrument Tata
Neo** ✅ `BUDGET-PLAN` D4. One field could not say both.

| Rule | Value |
|---|---|
| Modes | fixed six: cash, UPI, credit, debit, net banking, wallet ✅ |
| Fit | credit→credit card, debit→debit card, net banking→bank, wallet→wallet; **UPI** accepts bank, debit, wallet, or a credit card only if RuPay; cash accepts none ✅ `instrumentFitsMode` |
| UPI with no instrument | counted as "Bank account (default)" ✅ `UPI_DEFAULT_LABEL` |
| Instrument fields | name, kind, network, bank, last 4 **only**, reward note, statement day and due day 1–28, credit limit (credit only), annual fee, UPI handle, account type ✅ |
| Card safety | 5 or more digits in "last 4" is refused with "Calc never keeps a full card number"; a 13+ digit run in a reward note is refused ✅ |
| Caps | 40 live instruments ✅ |
| Changing a mode | that no longer fits drops the card and says which card was taken off and why ✅ `sheets.tsx`, asserted in `e2e/budget.test.mjs:640` |
| Settlements | a card bill or own-account transfer is never spending; test: ₹10,000 of purchases plus a ₹10,000 bill payment reads ₹10,000 ✅ `PRD` G20 |
| Card outstanding | all-time credit and UPI charges on that card, minus card-bill settlements, refunds netted; negative means paid ahead ✅ `cardOutstanding` |

**Edge case.** Deleting a card **permanently strips `instrumentId` from its past entries**, so Undo
does not restore the link, and it stops that card's bill reminder ✅ `src/store/app.ts:1436`. That is
silent data loss in a feature whose rule is "every delete is undoable" ⚠️ — gap G-S4.

---

## 4 Summarise

**What it is.** Spend Summary, with a Summary tab and an Entries tab, a scope filter, and for one
credit card a calendar-month / statement-cycle switch.

**Why it exists.** A month total alone cannot answer "where did it go", and the project refuses pies,
so the answer is ranked rows with their numbers in text ✅ `PRD` G16.

| Rule | Value |
|---|---|
| Spend gate | one function decides every total: not a settlement, not money in ✅ `countsAsSpend`; `architecture.test.ts` fails a second such check elsewhere |
| Refunds | stored positive with a `refund` flag; every total subtracts them; "Biggest spends" ignores them ✅ `signedAmount`, `topEntries` |
| Daily average | current month divides by **today's day of month**, never by "days with entries"; a past month by all its days; a future month shows nothing ✅ `dailyAverage` |
| Versus last month | the current month compares day 1 to today against the **same days** last month, capped at that month's length; a past month compares whole to whole; zero last month says "Nothing to compare" ✅ `compareLastMonth` |
| Trend | 6 months, plain `div` bars with exact amounts, no chart library ✅ `trend` |
| By category | parent total includes its children; rows under 1% still listed; Uncategorised never hidden, always last ✅ `summarise` |
| Statement cycle | the day after last month's statement day through this month's; day 28 starts on the 1st because the 29th may not exist; the **entry's own date** decides the cycle ✅ `cycleRange` |
| Heatmap | one hue, five levels scaled to the month's biggest day, each cell's label carries date, amount and count; hidden in cycle mode ✅ `Heatmap.tsx`, `dailyTotals` |
| Accessibility | every bar has its numbers in text; bars are `aria-hidden`; amounts never break mid-number ✅ `BUDGET-PLAN` C, `SpendSummary.tsx:100` |

**Edge case.** Refunds larger than spending give a negative total, and the screen says "Refunds are
more than what you spent" rather than showing a bare minus ✅.

---

## 5 Limits and alerts

| Rule | Value |
|---|---|
| Scope | one overall limit, plus a limit per category and per subcategory; the overall limit is **not** the sum of category limits ✅ |
| Per month | a `limitByMonth` entry wins over the standing limit, and an explicit null means "no limit this month" ✅ `effectiveLimit` |
| Child sums | children may add up to more than the parent: allowed with a note, never blocked ✅ `BUDGET-PLAN` F |
| States | over (spent > limit), reached (=), close (≥80%), fine ✅ `limitState` |
| Words | "Close to the limit: ₹800 left of ₹15,000", "Limit reached", "Over by ₹400" ✅ `BUDGET-PLAN` F |
| Pace | "₹620 a day for the next 20 days" — current month only, and only while something is left ✅ `paceLeft` |
| Needs attention | categories and subcategories at 80% or more, worst first, **at most 3**; the overall limit is not in this list ✅ `needsAttention` |
| Rollover | **none anywhere**. Unspent budget never moves between months; there is no code for it ✅ (searched) |
| Notifications | none in v1 ✅ `BUDGET-PLAN` F |

**Not built, though the plan asks for it** ❓: the one-line snack after saving an entry that crosses
80% or 100%, once per crossing per month ✅ `BUDGET-PLAN` F. Also open: `EVOLUTION-PLAN` V7, the
over-limit bar stays grey while the words say over — colour and words disagree ✅.

---

## 6 Bills and recurring

| Rule | Value |
|---|---|
| One record | `budget.recurring[]` owns the Due task card, the reminder and the entries (`recurringId`) ✅ `BUDGET-PLAN` J |
| Next due | lives only on the Reminder, never in the record ✅ |
| Repeats | monthly, quarterly, yearly; payments left 1–600; max 100 live bills ✅ |
| Mark paid | adds the entry automatically, with Undo; one entry per bill per date; dated the due day, or today if paid early ✅ `markPaid`, `settleBill` |
| Pause / Resume / Stop | pause removes the reminder and stops entries; stop removes reminder and card, Undo restores both; past entries always stay ✅ |
| Card bill reminder | a monthly `cardBill` record with no amount that never adds an entry ✅ |
| Totals | per-month and per-year figures count running bills only, never card bills ✅ `billTotals` |
| Monthly-bill guess | 3+ entries with the same note, the latest 4 each 25–35 days apart, amounts within 10%, and no running bill with that title ✅ `looksMonthly` |

**Edge case.** Logging an old payment rolls the next due date forward, so a bill never shows as
overdue because of back-dated data ✅ `firstDue`.

**Open.** "Not now" on the monthly-bill guess is remembered in a module-level `Set`, so it is
forgotten on reload ⚠️ `sheets.tsx:74` — small, real, gap G-C3.

---

## 7 Bank-message capture

**What it is.** Optional reading of letter-style bank SMS, into a review inbox.

**Why it exists.** It is the only way to cut capture cost without a bank connection, and the owner
overrode the earlier "ruled out" on 2026-11-03 ✅ `SMS-CAPTURE`.

| Rule | Value |
|---|---|
| Off by default | the receiver does nothing until capture is turned on ✅ |
| Senders | letter-style only; phone numbers (people) are never read ✅ |
| Queue | AES-256-GCM, Keystore, app-private, excluded from backups, 500 messages / 30 days, deleted after the app saves and acknowledges ✅ |
| Parser | **fails closed**: an unclear amount or direction is not offered ✅ |
| No logging | a test greps the source for `Log.*`; `allowBackup=false` ✅ |
| Modes | review-first (default) or auto-add the confident ones ✅ |
| Auto-add needs all of | auto on; exactly one matching card; amount and direction clear; not a duplicate; the payee confirmed twice identically; not a person; never the first time; under the entry cap; `validateExpense` passes ✅ `autoAddCheck` |
| Circuit breaker | 2 of the last 10 auto-added undone or edited switches back to review-first ✅ `driftTripped` |
| Learning | counting, no AI, no network: one confirmation suggests, two identical make it auto-eligible, any change resets to 1 ✅ |
| Own money | FD/RD open or break, sweep, self transfer, card bill are "not a spend" and never auto-added; a penalty, fee or TDS on a deposit stays a spend; **unsure = spend** ✅ |
| Inbox | 300 items; resolved items dropped after 14 days, pending never; fingerprints stay, so a second drain is harmless ✅ `pruneInbox`, `planDrain` |
| Reader log | masked, up to 200 entries, not in backups ✅ |

**Known hole.** `autoAddCheck` counts `budget.expenses.length`, which excludes entries already in the
same plan, and `applyPlan` does not cap — so one batch can push past 20,000 entries ⚠️ `inbox.ts:203`.
Small, bounded by one batch.

---

## 8 Net worth

Holdings with kind-derived sign and an **append-only** value history; net worth as a bare number; a
split list with thin bars; six monthly totals, never interpolated; "N of M values older than 30 days"
in words; amounts hidden by default ✅ `THE-PLAN` Portfolio P1. Caps: 100 holdings, 120 values each.
Hide-amounts applies only here, not to the spending hero ⚠️ found in the code.

## 9 Get the data out

CSV export with a BOM, RFC 4180 quoting and a formula-injection guard; ranges this month / last 3
months / this year / all; saved to Download/Calc; a refund exports as a negative amount with type
"refund" ✅ `FEATURES` 33f. JSON backup holds budget, categories, instruments, portfolio, notes,
reminders, history and settings; old backups load through `sanitizeBudget`; a newer-schema backup
restores with a notice ✅. Weekly local backup (last 3) and an optional passphrase are built ✅
`EVOLUTION-PLAN` Q2, Q3. CSV statement import is built; PDF is deferred ✅.

---

## Conflicts between sources

Newest wins, and the code wins over a plan when they describe the same thing.

| Source A | Source B | Newer / authoritative | Status |
|---|---|---|---|
| `BUDGET-PLAN` header: "A plan, not code. Nothing here is built" (2026-11-02) | `FEATURES`, `PROJECT-STATUS`, `THE-PLAN` s2 and the code: built | The code | **Stale.** Fix the header; the P0–P5 phase table reads as plans for work now done. |
| `BUDGET-PLAN` I and `PRD`: reading SMS breaks the privacy promise, "not adopted" | `SMS-CAPTURE`: owner override 2026-11-03, built | The override | **Stale in two docs.** `MEMORY-LAYER` 4.6b still says "Do not build a budget app". |
| `BUDGET-PLAN` F: "no rollover or per-month overrides" | `FEATURES` 21: limits for "every month" or "this month only" | `FEATURES` + code (`limitByMonth` exists; rollover does not) | **Half stale.** Per-month overrides exist; rollover genuinely does not. |
| `BUDGET-PLAN` H P4: limit alerts are a future phase | `FEATURES` 7e: limit alerts at 80% shipped | The code (in-app words shipped; the crossing snack and push did not) | **Partly stale.** Separate "in-app" from "notification" in both docs. |
| `PORTFOLIO-PLAN`: "Status: Planned. Nothing built", with `invested`, `snapshots`, categories | `THE-PLAN` Portfolio P1 built with `values[]`, no `invested` | `THE-PLAN` + code | **Stale**, and `design/money.md` now asks whether to add `invested` back. |
| `PRD` G13–G20: categories and instruments as properties of Notes tape lines | The real feature: a separate Budget store | The code | **Stale model** in the PRD. |
| `CLAUDE.md`: the owner's real Calc cannot be updated until there is a signing key; `PHONE-TEST-2026-11-24`: "ever" | `SESSION-STATE` Round 43: release 0.1.0-P1 installed 2026-11-25 | `SESSION-STATE` | **Stale in CLAUDE.md.** |
| Test counts: `TEST-REPORT-budget` 99/117; `FEATURES` 109/117; `RESUME-HERE` lists failures; `SESSION-STATE` Round 44 "budget 121/121" | — | `SESSION-STATE` | Counts belong in `SESSION-STATE` only ✅ `CLAUDE.md` says so; three other docs break that rule. |
| `EVOLUTION-PLAN` s15: "Q4 App lock: defer until after Play release" | the same doc's paragraph above, and `SESSION-STATE` 42b: built and phone-tested | `SESSION-STATE` | **Self-contradictory doc.** |
| `SMS-CAPTURE`: "A privacy policy — not written yet" | `PRIVACY-POLICY-DRAFT` (2026-11-11) exists | the draft | **Stale**, and the draft still carries `[OWNER]` and `[UNVERIFIED]` marks. |
| `SMS-CAPTURE`: real credits are not offered | `PROJECT-STATUS` s7: the user can count FD interest as income | unresolved ❓ | **Open.** Whether bank credits become income entries is unclear — question Q4. |

## Glossary

| Term | Means |
|---|---|
| **Mode** | the route money took: cash, UPI, credit card, debit card, net banking, wallet. |
| **Instrument** | the actual card, bank account or wallet the money came from. |
| **Settlement** | a card-bill payment or a transfer between your own accounts. Never spending. |
| **Refund** | money returned to you for an earlier expense. Stored positive, subtracted from totals. |
| **Own money** | a bank message that moves your own money (FD, RD, sweep, self transfer). Not a spend. |
| **Statement cycle** | the window a card bills on, ending on its statement day, not a calendar month. |
| **Pace** | how much a day is left if you want to stay inside the limit. |
| **Needs attention** | the at-most-three categories nearest or past their limit. |
| **Learned payee** | a merchant name Calc has seen you categorise, with a count. |
| **Circuit breaker** | the rule that switches auto-add back to review-first after two bad auto-adds in ten. |
| **CSV** | comma-separated values, a spreadsheet file. |
| **SMS** | the phone's text messages. |
| **UPI** | Unified Payments Interface, India's instant bank-to-bank payment system. |
| **RuPay** | an Indian card network; the only credit-card network that can pay by UPI. |
| **FD / RD / TD** | fixed, recurring and term deposit. |
| **TDS** | tax deducted at source. |
| **WCAG** | the Web Content Accessibility Guidelines. |
| **CCPA (India)** | the Central Consumer Protection Authority, which issued the 2023 dark-pattern guidelines. Not California's privacy act. |

## Dependencies

| Needs | What |
|---|---|
| **Data** | nothing external. Everything is on the phone; the only network call in the app is currency rates, outside Budget ✅ `EVOLUTION-PLAN` s10. |
| **Android platform** | SMS receive and read permissions; reliable background alarms for bill reminders (**still unproven on a phone that kills background apps** ✅ `TESTING` 4). |
| **Front end** | all of it. Every gap in `05-gap-analysis.md` is a client change; there is no backend to wait for. |
| **Legal / store** | Google Play allows READ_SMS and RECEIVE_SMS only under the temporary "SMS-based money management" exception, subject to review; plan B is a store build with no receiver ✅ `PLAY-SMS-POLICY`. A hosted privacy policy is required and is a draft. India's CCPA 2023 dark-pattern guidelines apply to reminder and prompt copy ✅ `06-design-research.md` R4. |
| **Owner** | every item in `04-decisions-and-open-questions.md` section B. |

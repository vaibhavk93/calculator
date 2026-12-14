# Budget Tracker, simplified

> **Update 2026-12-13 (owner decision D1):** the "close to limit" line is **75%**, and limit bars are four equal quarters (25, 50, 75, 100). Wherever this file says 80%, read 75%. The app's `CLOSE_AT` (0.8) changes with build item P4-1 in `26-build-plan.md`. The design boards already show the quarters and "75% used or more".


One page. Read this, then `02-requirement-end-to-end.md`.
Labels: ✅ read in a named source · ⚠️ inferred by this run · ❓ not found in any source.

## The goal in one line

**Budget home answers "how am I doing this month?" and Spend Summary answers "where did it go?"** —
for one person, entirely on their own phone, with no bank connection and no account
✅ `docs/BUDGET-PLAN.md` B; `docs/SMS-CAPTURE.md`.

There is no stated north-star metric for Budget ❓. Proposed, because a design cannot be judged
without one ⚠️:

| Lever | Metric | Why this one |
|---|---|---|
| Capture | Entries logged per active week | A budget with no entries shows nothing. The docs' own gate is tap cost ✅ `PRD` P6. |
| Intent | Share of months with at least one limit set | A limit is what turns a ledger into a budget. |
| Return | Days from install to the first entry, then to the fifth | The research says effort, not interest, is what ends tracking ✅ `06-design-research.md` R1. |

Deliberately **not** a metric: total amount spent. A budgeting app that rewards spending more is
working against its user ⚠️.

## The building blocks

| # | Block | Who it is for, what it does, why |
|---|---|---|
| 1 | **Capture** | Anyone adding an expense. Amount plus note is the whole requirement; date defaults to today; category and payment are optional. Because entry cost is what kills manual trackers ✅ `BUDGET-PLAN` bottom line, `PRD` P6. |
| 2 | **Categorise** | Two levels, "pick, don't type": recents first, typing only filters. Merchant rules and learned payees fill it in for you. Because typing a category every time is the tap cost in block 1 ✅ `BUDGET-PLAN` D3, D5; `PRD` G19. |
| 3 | **Payment identity** | Mode (the route: cash, UPI, credit, debit, net banking, wallet) and instrument (the account or card). Two fields, because a UPI payment from a RuPay credit card is both ✅ `BUDGET-PLAN` D1, D4. |
| 4 | **Summarise** | Spend Summary: total, daily average, versus last month, 6-month trend, by category, biggest five, paid with, limits, a day heatmap, a statement-cycle view. Hairline tables and flat bars; no pie ✅ `BUDGET-PLAN` C; `PRD` G16. |
| 5 | **Limits and alerts** | Overall and per-category limits, in words: fine / close / reached / over, plus a pace line. In-app only ✅ `BUDGET-PLAN` F. |
| 6 | **Bills and recurring** | One record owns the Due task card, the reminder and the entries. Marking paid adds the entry with Undo ✅ `BUDGET-PLAN` J. |
| 7 | **Bank-message capture** | Optional. Review-first by default; auto-add only after two identical confirmations, with Undo and a circuit breaker ✅ `SMS-INBOX-PLAN` s2, s6. |
| 8 | **Net worth** | Holdings with an append-only value history, inside the Budget tab as a second segment. Amounts hidden by default ✅ `THE-PLAN` Portfolio P1. |
| 9 | **Get the data out** | CSV export of entries, JSON backup of everything, CSV statement import ✅ `FEATURES` 33f; `SMS-CAPTURE`. |

## In v1, and deferred

**In, and built** ✅ `FEATURES`, `PROJECT-STATUS-2026-11-11`, confirmed in code: blocks 1–9 above,
including subcategories, per-month limits, refunds, settlements, statement cycles, the heatmap, day
view, merchant rules, bills, SMS capture with review inbox, net worth, CSV export and import.

**Deferred, with the reason stated** ✅ `THE-PLAN` D2–D7, `BUDGET-PLAN` I:

| Deferred | Reason given |
|---|---|
| Push notification when a limit is crossed | Reminder delivery is still unproven on a phone |
| Month-end summary | Not started; needs no decision |
| Tags; splitting one expense across categories; an "owed back" list | Each "needs a critic first" |
| Rewards helper from the user's own card rates | Starts only after the owner has typed two cards' rates by hand |
| Bank linking, cloud sync, accounts, YNAB envelopes and rollover | Breaks "nothing leaves the phone", or known to be abandoned in week two |
| Pie, treemap, Sankey | No chart library; a pie hides small slices, which is what budget categories are |
| A built-in card-rate database | Terms change often; a wrong answer is worse than none |
| AI categorisation | Breaks offline and privacy; the cheap version (copy the last entry with the same note) is built |

## Numbers that matter

| Number | Value | Source |
|---|---|---|
| Entry cost gate | amount + label + at most 2 taps | ✅ `PRD` P6 |
| Limit "close" threshold | 80% of the limit | ✅ `BUDGET-PLAN` F; `src/lib/budget.ts` `CLOSE_AT = 0.8`, which the code itself calls an unproven guess |
| "Needs attention" rows | at most 3, worst first | ✅ `src/lib/budget.ts` `needsAttention` |
| Max entries | 20,000 (a 20,000-entry save measured 9 ms) | ✅ `src/lib/budget.ts` `MAX_EXPENSES`; `EVOLUTION-PLAN` Q5 |
| Max amount | ₹10 crore, 2 decimals | ✅ `src/lib/budget.ts` `MAX_AMOUNT` |
| Date range accepted | 2000-01-01 to one year ahead | ✅ `validateDate` |
| Categories / subcategories / instruments / bills / rules | 60 live / 12 per parent / 40 live / 100 / 100 | ✅ `src/lib/budget.ts` |
| Auto-add needs | 2 identical confirmations in a row; trips off at 2 bad of the last 10 | ✅ `src/lib/inbox.ts` `AUTO_AFTER`, `DRIFT_BAD` |
| Encrypted SMS queue | AES-256-GCM, 500 messages / 30 days, excluded from backups | ✅ `SMS-CAPTURE` |
| Trash retention | 7 days, expenses only | ✅ `src/lib/memory.ts` `TRASH_DAYS` |

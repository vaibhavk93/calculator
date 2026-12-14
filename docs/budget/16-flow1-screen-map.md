# Flow 1, "Start once, ever": screen map

Stable IDs for the first-run path of Budget. IDs never change; add new ones at the end.
Design boards are in `docs/budget/canvas/` (codes F1-1b, F1-2, F2-2, F1-4).

| ID | Screen | Board | Component / route | User goal | What it does | Verified by |
|---|---|---|---|---|---|---|
| F1-S01 | First-run Budget, "Getting started" | F1-1b | `FirstRun` in `src/features/budget/FirstRun.tsx`, shown by `BudgetScreen` when this month has no entries, no limit and `settings.budgetStart` is unset | Understand what Budget needs and choose a way in | Two actions: "Set a monthly limit", "Just add an expense". No figures shown. Outlined section, current step bold and `aria-current="step"` | e2e FR01, FR07-FR10; jsdom first-run tests |
| F1-S02 | Optional monthly limit | F1-2 | `OverallLimitSheet` (opened from F1-S01) | Set what to spend this month, or leave it | Valid limit is saved; zero or negative is refused with a message and nothing is stored. Closing the sheet returns to F1-S01 unchanged | FR05 |
| F1-S03 | Add first expense | F2-2 | `ExpenseSheet` (opens after S02 saves, or from B01) | Record one expense | Amount required and above zero; category, payment and note stay optional (existing data contract). Invalid input keeps the form and explains at the field. Saved exactly once (double tap guarded) | FR02, FR04; jsdom tests |
| F1-S04 | Budget home after the first expense | F1-4 | `BudgetScreen` normal state | See where things stand | With a limit: "left" figure. Without one: no "left to spend" and no pace. First run never returns | FR02, FR03 |
| F1-B01 | Skip the limit | F1-1b | "Just add an expense" button | Start without a limit | Records `budgetStart: 'skipped'`, opens F1-S03. Later limit stays available from the Budget menu | FR03, FR06 |

## State rules

- Loading: the store loads before the first render (`bootStore`), so first-run is never drawn from half-loaded data.
- Loaded-empty: Getting started (F1-S01), once. After a choice, ordinary "No spending yet".
- Read failure (`unreadable` / `damaged`): "Your budget could not be read" with Try again or Open Settings. It is never shown as empty.
- `settings.budgetStart`: absent = not yet seen; `'limit'` = a limit was saved; `'skipped'` = chose to add without one. It is sanitised on load and included in backups.

## Product rules needing the owner

1. Description/note stays optional (existing contract); the spec asked to require it, not applied.
2. Empty-state copy "It all stays on this phone" is kept but not checked against network use (currency rates).
3. Saves reach the in-memory store first and persist asynchronously; a failed write shows the save-failed banner rather than blocking the form.
4. Pace is a per-day allowance (limit over days left), shown on request only.
5. The design's 2x2 "what it can tell you" cards are not built.
6. Duplicate-check option A vs B is undecided.
7. At 200% font on a small phone the first-run card may need a scroll; both buttons stay reachable (checked).

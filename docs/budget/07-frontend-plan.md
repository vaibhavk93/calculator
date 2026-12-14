# Front-end plan

How the Budget Tracker work gets built and reviewed, before anybody draws a polished screen.

## 1. Fidelity ladder

| Rung | What it is | What it proves | Where it lives |
|---|---|---|---|
| 1 — Logic | The month engine, with no styling decisions in play | That the rules are right, and that a reader can see *why* a number moved | `08-month-simulator.html` (built) |
| 2 — Variants | 50 small artboards, one idea each, deliberately unpolished | That there is more than one way to do each step, and that the differences are structural, not cosmetic | `build/explore.html`, `build/variants.json` |
| 3 — Flows | 10 end-to-end walks, one variant per step | That the chosen pieces fit together, including back and close | `build/explore.html` → Flows |
| 4 — Final | The recommended screens in Aurora dark and light, real tokens, real copy | That it can be built, and reviewed against `DESIGN-SYSTEM.md` | `final/*.html` |

Rung 4 is last on purpose. Reviewers shown a polished screen argue about colour; reviewers shown a
grey wireframe argue about the logic, which is the argument worth having.

## 2. Delivery variants

The source prompt's fork was "native widgets vs a new H5 page". Calc has no such fork — it is one
React app. The real fork is where the work lands:

| | **A — Inside the existing Budget tab** | **B — A new screen reached from Budget home** |
|---|---|---|
| What it means | Change `BudgetScreen.tsx` and `SpendSummary.tsx` in place, reusing `.group`, `.row`, `.navrow`, `FitHero`, `Bar`, `Sheet`, `PickerSelect` | Add a page to the existing `page` state, like `summary` and `manage` already are |
| Entry point to test | The Budget tab itself, and the launcher "Add expense" shortcut | A `navrow` inside the "More in Budget" sheet |
| Cost | Low. No new routes, no new back handling | Medium. One more `useBackHandler`, one more reset path in the `tabTap` effect |
| Risk | Every change is visible to the owner immediately, on a screen they use daily | A new screen nobody visits is wasted work |
| **Use it for** | The four usage states, the limit words, the over-limit bar, success feedback — all of doc 05's IMPROVE rows | A month-end summary, and the infographic set, which are destinations rather than glances |
| Constraint | No native `<select>`; every sheet has an X at the top right and its one action in the footer; the system back button is never required ✅ `FORMS-AND-SHEETS` | Same, plus it must register its own back handler |

**Recommendation: A for everything in the next release.** The whole of doc 05's improve list is
in-place work on two files. B is for the month-end summary only, and only after decision D3.

## 3. State matrix

Rows are the four usage states (presentation only, never labelled on screen, derived on read).
Columns are situations. `—` means the situation cannot arise in that state.

| | **Normal** | **First use** | **Two limits qualify for attention** | **Over the limit** | **Nothing eligible** | **Loading** | **Error** | **Offline** | **Pending / on hold** |
|---|---|---|---|---|---|---|---|---|---|
| **Empty**<br>no entries | One action: Add expense. Two quiet routes (bank messages, a limit). Nothing else | Same screen; this *is* first use | — | — | "No spending yet", which is the truth, not an error | The lazy tab's `ScreenWait` only | Storage banner, app-wide | **Not a state.** The app is local; there is no offline | — |
| **Starting**<br>1–20 entries, under a month | Count first ("4 entries this month"), amount second, then the next step | A success line after the first entry: "Saved. 1 entry this month" | Unlikely but allowed: worst first, max 3 | Possible with a small limit: words plus a red bar (D7) | Trend and heatmap hidden until there is something to see | — | Field errors in `warn` + icon + words | — | A queued bank message, held because the inbox is full, shown as "N waiting" |
| **Running**<br>a month or more, a limit set | Today's shape: spent, limit, pace, needs attention, recent | — | Max 3 rows, worst ratio first; the overall limit named separately | "Over budget by ₹X", pace replaced by "no pace once you are over" | A month with only income: "Kept ₹X of ₹Y that came in" | — | — | — | Bank messages waiting for review |
| **Lapsed**<br>nothing for 14+ days | A quiet line: the figure is thin because logging stopped — never a verdict on spending. One tap back in | — | Suppressed: a limit at 80% of incomplete data is a lie | Suppressed, for the same reason | The normal case here | — | — | — | — |

Two rules fall straight out of that table:

1. **A low hero in the Lapsed state is not a finding.** Suppress limit judgements when the data is
   known to be incomplete, and say why (research R1: lapsing is normal; R4: never shame it).
2. **"Nothing eligible" is almost never an error here.** An empty month is a fact, and the existing
   screens already word it that way ✅ (`emptyText` variants in `SpendSummary.tsx`).

## 4. Block map

Every block on Budget home, the component it is, the data it needs, whether that data exists, and
what it falls back to.

| Block | Component today | Data / function | Exists? | Fallback |
|---|---|---|---|---|
| Screen title | `h1` in `.budget` | — | ✅ | — |
| Spending / Net worth segment | `Segmented` | holdings count | ✅ | Segment hidden when nothing is listed |
| Hero number | `FitHero` | `summarise(month).spent` | ✅ | "Nothing spent in <Month>" |
| "Kept of what came in" | plain line | `monthFlow(month)` | ✅ | Hidden when no money-in entry |
| Usage-state line (new) | plain line | **`usageState(budget, today)`** | **ADD** — doc 05 Layer 8 | Hidden in the Running state, which is the default |
| Limit bar + words | `Bar` + text | `effectiveOverall`, `limitState` | ✅ (bar colour is defect V7) | "Set a monthly limit" link |
| Pace | revealed line | `paceLeft` | ✅ | **New words needed** when over or in a past month |
| Needs attention | `.budget__row` list | `needsAttention(lines, 3)` | ✅ (categories only) | Section hidden when empty |
| Recent entries | `.budget__entry` rows + `DayHeader` | `entriesIn(month)` first 5 | ✅ | "Nothing spent in <Month>" |
| Review row | `navrow` | inbox pending / recent auto / capture on | ✅ | "Off. Tap to set it up" |
| More in Budget | `Sheet` of `navrow` | counts per destination | ✅ | — |
| Primary action | `button.primary` | — | ✅ | — |
| Success line after save (new) | `.snack` | — | **ADD** (the component exists; Budget never calls it on add) | — |
| Over-limit crossing snack (new) | `.snack` | `limitState` before vs after | **ADD** — `BUDGET-PLAN` F asks for it | — |

Spend Summary's blocks are all PRESENT and are listed in doc 03 Area 4; the only changes there are
the two tap-a-day behaviours and marking a future month as future.

## 5. Flow steps for the exploration

These five steps define `build/variants.json`. They follow the habit loop — cue, action, reward,
investment — rather than a site map.

| Step | id | The user's question | Loop part |
|---|---|---|---|
| 1 | `entry` | "Am I fine this month?" | Cue |
| 2 | `add` | "Let me get this ₹1,200 in and get out" | Action |
| 3 | `after` | "Did that land, and did it change anything?" | Reward |
| 4 | `where` | "Where did it all go?" | Reward (deeper) |
| 5 | `limit` | "This is close to the line — now what?" | Investment |

## 6. Content rules

- Real copy only, taken from the app or written to its register. No lorem ipsum.
- Indian number format, `en-IN`, rupee prefix: ₹1,23,456. Amounts never break mid-number.
- **Every amount in every artboard is sample data** and is marked as such on the board.
- No internal term on any screen: not "usage state", not Empty / Starting / Running / Lapsed, not a
  function name ✅ `project/context.md` → Internal-only terms.
- Error copy is plain and names the fix: "Can't divide by zero", "Amount must be more than ₹0".
- Nothing claims a number the app cannot compute.

## 7. Handoff contents

Listed in full in `11-handoff-pack.md`: the state list above, a copy deck, the block map, the values
that need the owner's sign-off, the open questions, and a validation plan that is honest about having
one user and no analytics.

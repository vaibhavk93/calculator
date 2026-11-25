# Design critique: every main screen against the calculator page

2026-11-25. 141 screenshots from `e2e/shots-matrix.mjs` (realistic data, 360 and 412 px, 100% and 200% font, dark and light),
reviewed at 360 px dark and light. Screens: Calculate, Tools, a calculator (EMI, income tax, SIP, PPF, GST), Notes, a note, To-do,
Due, Budget, Add expense, Inbox, Net worth, History, Settings, Scientific, empty states.

**Owner decisions respected:** pre-filled values (intended); the design reset in THE-PLAN section 7 (targeted, not from scratch).
**Overlap:** the other session's plan (`docs/EVOLUTION-PLAN.md` §5, batch 22) already lists design polish V2–V7, I3–I5, A3–A4 and F2.
Items below that match one of those are marked *(their Vn)* so they are not done twice.

## 1. Why the calculator page works

One job. The answer is the biggest thing on the screen and appears while you type. Nothing explains itself ("tap to …"), nothing asks
for attention, every control is the same kind of thing (a key). Numbers in Plex Mono, words in sans. **Zero chrome above the answer.**

Every other screen is judged by one question: **how far down is the first thing the person came for, and what sits above it?**

## 2. Findings, as patterns (each seen on several screens)

| # | Pattern | Where | Why it matters | Fix direction |
|---|---|---|---|---|
| D1 | **Chrome stacks above content.** Backup banner (140 px) + tour link (2 lines) + tabs + search + List/Card switch + New + tag chips. On Notes the first note starts **45% down**; Budget's answer starts ~40% down | Notes, Due, Budget, Tools | The calculator page has zero chrome; these pages make you read four things before the one you came for | One notice at a time, app-wide (a queue, not a stack); the tour link folds into the empty state or a "?" in the header after first view; see D2 |
| D2 | **List / Card switch in prime space** | Notes, Due | A once-a-week preference occupies the row where actions belong | Move it into a header overflow (⋯) or Settings; frees one full row on both screens |
| D3 | **Accent means two things.** Selected segment (List, Years, Spending) is filled with the same accent as the main action (New, =, Add expense). DESIGN-SYSTEM: accent = "you can act on this" | every segmented switch | The eye cannot tell "state" from "action"; on Notes, "List" and "+ New" look equally pressable | Selected segment: raised neutral fill (`--surface-2`) + ink text; accent stays for actions only. One component (`Segmented`) changes everywhere |
| D4 | **The answer is below the fold on form-heavy tools.** Income tax opens with 5 fields and no result on screen; EMI's result is half visible | Income tax, Advance tax, SIP, PPF | The calculator shows the answer first; these make you scroll to see if anything happened | A compact answer strip pinned under the header that updates live (the existing sticky result bar shows it only while typing; make it the resting state on tall forms) *(their V6 "tax answer first", part done)* |
| D5 | **Paise on totals.** ₹17,085.98 over budget; ₹54,13,878.80 total interest; ₹1,04,13,878.80 total paid | Budget hero, loan totals, summaries | Paise on a ₹54 lakh total are noise and widen the number; the EMI itself keeps paise (banks bill in paise) | Totals and overviews at whole rupees; per-payment amounts keep paise. A `fmt: 'money0'` (or `places`) on result rows |
| D6 | **Three different actions on one list.** Due rows: a tick circle, a "Mark paid" button, and "More", depending on row type; an overdue SIP row shows a red "Future value ₹11,61,695" | Due | The row's main action moves around; the red figure is not an amount owed (their C2 fixed the total, not this row text) | One trailing action per row ("Paid" for bills and EMIs, a tick for tasks), same place; projections show their instalment, not a future value *(their F3)* |
| D7 | **Instruction headings.** "Groups · tap to open", "Holdings · tap to update", "* Required" as a header line | Tools, Net worth, Add expense | Explaining a tap means the control does not look tappable; the calculator never says "tap" | Drop the instructions; rely on chevrons and row affordance (already present) |
| D8 | **Nested boxes.** Add expense: grey cards inside a sheet; Tools inputs in a card; Budget limit + "Needs attention" in one card | Add expense, every calculator, Budget | DESIGN-SYSTEM: "grouping is by 1px hairline, not by boxes. No nested cards" | Sheets: hairline groups, no inner cards. Calculators: the input card is the one allowed surface; keep it, nothing inside it boxed |
| D9 | **Internal words and broken masking.** "Stocks and mutual funds **(old group)**"; masked "• • • / •" wraps to two lines; net worth hidden by default behind an unlabelled eye | Net worth | An implementation detail shown to the person; a broken mask looks like a bug | Rename legacy kinds on screen ("Stocks and mutual funds"); mask is one non-wrapping token; eye gets a label ("Show amounts") |
| D10 | **Titles wrap at 100% font.** "Income tax: old vs new" on two lines beside pin + Save | long tool titles | Header height jumps per calculator | One-line title with the long form as the blurb, or shorter titles ("Old vs new tax") *(their V5 one-line titles)* |

Smaller: the Budget limit bar is solid grey when over the limit, so it carries no information past 100% (show the overshoot segment);
tag chip "Loan" alone on a row in Notes reads as a stray button; History in both themes now matches (their V1, done).

## 3. Before and after (sketches at 360 px)

### Notes

```
BEFORE                                   AFTER
┌──────────────────────────────┐         ┌──────────────────────────────┐
│ You have 67 items and no     │         │ Notes   To-do          ⋯  ＋ │  ← New is the header's ＋;
│ backup yet. Save one in ...✕ │         │──────────────────────────────│    List/Card and the tour in ⋯
│ New here? See what you can ✕ │         │ 🔍 Search notes              │
│ do in Notes (1 minute)       │         │ Loan  Travel  Bills          │  ← tags as a scroll row
│ Notes   To-do                │         │ PINNED                     1 │
│ Search notes                 │         │ Home loan, SBI     ₹39,052  📌│
│ [ List ][ Card ]   [ + New ] │         │ Monthly EMI · due in 2 days  │
│ (Loan)                       │         │ LISTS                      1 │
│ PINNED                     1 │         │ Goa trip split      4 lines  │
│ Home loan, SBI ...           │         │ CALCULATIONS               1 │
└──────────────────────────────┘         └──────────────────────────────┘
first item at ~45% of the screen          first item at ~20%; backup notice shown once, on Settings/Budget
```

### Budget

```
BEFORE                                   AFTER
│ backup banner                │         │ Budget        ‹ Nov 2026 ›   │
│ Budget      ‹ Nov 2026 ›     │         │ Spending | Net worth         │  ← neutral selected state (D3)
│ [Spending]  Net worth        │         │ Over budget by               │
│ New here? See what ... ✕     │         │ ₹17,086                      │  ← whole rupees (D5)
│ 3 to review              ›   │         │ ███████████████████▌▏ +28%   │  ← overshoot visible
│ Over budget by               │         │ 3 to review              ›   │  ← after the answer, not before
│ ₹17,085.98                   │         │ Groceries  over by ₹22,102 › │
```

### Income tax

```
BEFORE                                   AFTER
│ ‹ Income tax: old vs    📌 Save│        │ ‹ Old vs new tax     📌 Save │
│   new                        │         │ New regime saves ₹ …         │  ← answer strip, live (D4)
│ Yearly salary before tax     │         │ ─────────────────────────────│
│ ₹ 15,00,000                  │         │ Yearly salary before tax     │
│ Section 80C ...              │         │ ₹ 15,00,000                  │
│ ...5 fields, no answer...    │         │ ...                          │
```

## 4. Ranked (value to the person × how many screens; S/M = size)

| Rank | Item | Size | Overlap |
|---|---|---|---|
| 1 | D1 one notice at a time + D2 List/Card into ⋯ | M | partly their I1 (backup nudge) |
| 2 | D3 neutral selected segment (one component, every switch) | S | none found in their plan |
| 3 | D4 answer strip on tall calculator forms | M | their V6 (tax), extend to all |
| 4 | D6 one action per Due row, instalment not future value | S | their F3 |
| 5 | D5 whole rupees on totals | S | none |
| 6 | D9 net worth words and mask | S | none |
| 7 | D7 drop instruction headings; D8 un-nest sheet boxes | S | their V2–V4 may cover D8 |
| 8 | D10 one-line titles | S | their V5 |

D3, D5, D7 and D9 are not in the other session's plan and touch only components and specs, not storage: safe to build here.
D1, D2, D4, D6, D8, D10 overlap its planned batch: offer them to that session (or wait until it finishes) rather than build in
parallel.

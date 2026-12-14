# Stage 2 — wireframes for the states that were missing

**Run on:** 9 December 2026, after the owner approved the stage-1 plan.
**Where:** canvas row 5, boards `W1`–`W10` (copies in `docs/budget/canvas/`). Canvas version 17, 28 boards.

Greyscale on purpose. The decisions at this stage are composition, states and copy; colour would start an
argument about colour. Blue annotations on the boards are notes to the owner, not part of the screen.

## The ten boards

| Board | State | What it settles |
|---|---|---|
| W1 | Add — nothing typed yet | The amount becomes a real `<input>` (**finding 2**); both required fields marked (**11**); the action is off and says what it waits for |
| W2 | Add — invalid input | The one error pattern: warn colour + triangle + words, focus to the first bad field, nothing cleared, sheet stays open |
| W3 | Add — the same entry twice | Duplicate asked about, never blocked (**finding 3**); fires on same amount + name + day within the hour; prefill stops copying the amount |
| W4 | Add — the save failed | Storage is async, so writes fail: sheet never closes, values never cleared, total not moved until the write returns |
| W5 | Home — month not read yet | First paint as absence, never `₹0` (**finding 9**); layout held by blocks so nothing jumps; Add live from frame one |
| W6 | A limit left far behind | **D7 proposed:** track ends at max(1.25 × limit, spend), the end always written beneath it, no pace line once over (**finding 5**) |
| W7 | A limit below what is spent | Warn, don't refuse; the January-or-February choice made before saving, not in a confirmation |
| W8 | Home — after a gap, corrected | **Finding 1 fixed:** every figure names its period. **Gap threshold proposed:** 7 silent days, or fewer than 3 logged days. SMS row dropped (**finding 10**) |
| W9 | Three heroes compared | A comparison-led, B remaining-led, C sentence-led. **Recommended: B where a limit exists, A where none does** |
| W10 | Coverage and critique | The screens × states matrix, the four lenses on these ten, and what is still owed |

## The two numbers, proposed (not yours yet)

- **D7, the over-limit track.** Ends at the larger of 1.25× the limit and what is spent; the end is always
  written beneath it; no pace line once over. Rejected: capping the fill at the limit (₹8,100 and ₹13,000 then
  look identical) and a second overflow bar (a second scale to read).
- **Gap threshold.** Seven days with no entry, or fewer than three logged days in the month.

Say no to either and W6 or W8 is redrawn; nothing else depends on them. **D3 is untouched** — every board still
assumes five tabs.

## Findings status after stage 2

| Finding | Status |
|---|---|
| 1 contradicting gap screen | Fixed in W8 |
| 2 amount is not a field | Fixed in W1 |
| 3 duplicate trap | Fixed in W3 (+ prefill change) |
| 4 nothing goes wrong anywhere | Covered by W1, W2, W4, W7 |
| 5 undefined ceiling | Proposed in W6, awaiting D7 |
| 6 pace silently rounded | One-line correction to the polished boards; no wireframe needed |
| 7 light theme not the same product | Same; stage 3 |
| 8 two colour meanings in one line | Same; stage 3 |
| 9 no first paint | Fixed in W5 |
| 10 SMS as the recovery path | Dropped in W8 |
| 11 missing required markers | Fixed in W1 |

## Still owed before stage 3 can be called complete

- Where it went, for a month with nothing in it, and for a month with a gap.
- A category with no limit at all — the commonest case on the limit screen, still undrawn.
- Cards, before any card exists.
- An undo that fails after a save that succeeded.
- The 1st-of-the-month sentence ("nothing logged in January" is wrong on 1 January — it is a beginning, not a gap).
- A 200% font pass, and a light twin, for all ten.

## Not verified

Written and checked by reading, like the earlier boards: the preview pane stopped allowing scripts and
screenshots on local files earlier in the session. Each wireframe's height was computed by hand against the
844px frame — the tallest, W8, lands near 820px, so a browser pass is the first thing stage 3 should do.

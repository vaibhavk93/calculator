# Stage 1 — the redesign reviewed through the four lenses

**Run on:** 8 December 2026. **Against:** the seventeen boards published on the canvas
(`docs/budget/canvas/`), not the idea of them. **Board:** "Stage 1 — review of the redesign", the
eighteenth board, on its own row at the bottom of the canvas.

This is a review of my own work, done to the staged prompt the owner supplied: discovery and diagnosis
first, then wireframes, then polished design, then implementation, with an approval gate between each.
Nothing past stage 1 has been drawn.

No user research was conducted or cited: there is none for this app. Every finding is read off a board
and can be checked against the file named.

## Findings

| # | What is wrong | Evidence | Lens | Sev |
|---|---|---|---|---|
| 1 | The after-a-gap screen contradicts itself. If the last entry was 19 days ago, nothing was logged in January, so it cannot also report an amount logged in January. | `Home-AfterGap.dc.html`: "Last entry 19 days ago" above "₹2,400 logged in January", dated 18 January | Red team | P0 |
| 2 | The amount is not a field. `<label for="amt">` targets a `<div id="amt">`, so the biggest input on the screen cannot be focused, is not announced as a field and has no value for assistive tech. | `Add.dc.html` | Red team | P0 |
| 3 | The design invites the duplicate it cannot then undo: prefill copies the last entry for that merchant, and the result is two rows alike but for "just now". | `Add.dc.html` prefill note; `Saved.dc.html` two identical Blinkit ₹1,200 rows | Red team | P0 |
| 4 | No board shows anything going wrong — no empty amount, no zero, no future date, no failed save, no limit set below what is already spent. | 17 boards; 4 usage states, 0 validation or failure | Expose | P0 |
| 5 | The over-limit track has an undefined ceiling. The limit mark is pinned at 80% because the track was drawn to ₹10,000; at ₹13,000 of ₹8,000 the fill leaves the track. | `Limit.dc.html`: fill 81%, mark 80%, "runs to 10,000" | Autopsy | P1 |
| 6 | The pace figure is silently rounded while its neighbours are exact. Day-18 pace is ₹34,839, so the gaps are ₹14,739 and ₹13,539, shown as flat hundreds in mono. | `Main.dc.html`, `Saved.dc.html` | Autopsy | P1 |
| 7 | The light theme is not the same product: two rows that navigate in dark are inert buttons in light, and the heatmap loses its one-hue caption. | `Summary.dc.html` vs `Light-Summary.dc.html` | Expose | P1 |
| 8 | Two colour meanings on one sentence: the amber "something to fix" icon beside the red "bad" amount. | `Limit.dc.html` | Devil | P1 |
| 9 | No state for "the month is not read yet", although storage is async, so the first paint has no total, limit or comparison to draw. | `KeyValueStorage` (CLAUDE.md); no board covers it | Expose | P1 |
| 10 | The recovery path out of a gap is the one feature neither built nor cleared for the store, offered above the complete month that is real. | `Home-AfterGap.dc.html`; `docs/PLAY-SMS-POLICY.md` | Devil | P2 |
| 11 | No required-field `*` on the sheet, against `docs/FORMS-AND-SHEETS.md`. | `Add.dc.html` | Autopsy | P2 |

## Answered, not left as a question

- **The arithmetic holds.** Categories sum to ₹20,100; the shares round to 100%; ₹20,100 over 18 days is
  ₹1,117 a day; saving ₹1,200 moves the total, the remainder, the fill width and the comparison correctly.
- **The heatmap is right.** 35 cells, 4 leading blanks, 11 empty days as its label claims, future days outlined.
- **The one idea survives.** Nothing found here argues against pace-over-totals. The faults are in states and edges.

## Still the owner's call

- **D3 Money redesign** (blocking), **D7 over-limit bar** (findings 5), **D2 the 80% line**.
- **Gap threshold:** how many silent days switch the limit, pace and comparison off. Finding 1 needs a number.

## Plan, on approval

1. **Stage 2, wireframes** — the missing states: validation and failure on the sheet, first paint, duplicate
   caught, over the ceiling, limit below spend. Plus two hero compositions to compare.
2. **Then fixes to the existing boards** — findings 1, 2, 3, 6, 7, 8 — each a defect in work already drawn.
3. **Stages 3 and 4** unchanged.

## Not verified

The review board was written and checked by reading, like the other seventeen: the preview pane stopped
allowing scripts and screenshots on local files earlier in this session. Its height budget was computed by
hand (~800px of content in a 900px board), not measured in a browser.

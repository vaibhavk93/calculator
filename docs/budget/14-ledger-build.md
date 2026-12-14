# Ledger — the chosen direction, built out

**Chosen:** 9 December 2026, by the owner, from the three territories in `13-direction-reset.md`.
**Where:** canvas row 7, "Ledger — the chosen direction, built out". Canvas version 21, 42 boards.
The rejected territories (Wallet, Statement) were taken off the canvas; copies remain in
`docs/budget/canvas/`. The first direction and its wireframes stay, relabelled as superseded, because the
wireframes are the state spec these screens were built from.

## The twelve Ledger screens

| Board | Screen |
|---|---|
| A1 | Home — settled month |
| L2 | Home — the month is not read yet (skeleton, no `₹0`) |
| L3 | Home — nothing logged yet (`₹0` as a fact, limits carried from December) |
| L4 | Home — after a gap (nothing in January; last entry named by its own month) |
| L5 | Add an expense |
| L6 | Add — caught on the way in (zero amount, missing name) |
| L7 | Add — one of these, or two? (duplicate asked about, never blocked) |
| L8 | Just after saving (undo snackbar, the two Blinkit entries told apart by time) |
| A2 | Where it went |
| L9 | A limit left far behind (₹13,000 of ₹8,000, the ceiling rule drawn) |
| L10 | A category with no limit — the commonest case, and the one the old direction never drew |
| L11 | Home — Aurora light |
| L12 | Built and owed (the coverage matrix, wide board) |

## Design rules changed, in the project's own doc

`docs/DESIGN-SYSTEM.md` was amended, dated 2026-12-09, with the reason — not worked around, per CLAUDE.md:

1. **Section 3, the accent field.** One full-bleed block at the top of Budget home, up to a fifth of the
   screen, in a deeper tone named `--accent-field`. The accent itself still means only "you can act on this",
   so the brightest thing inside the field is a control. One field per screen, Budget home only.
2. **Section 5, stat tiles.** Three across, one figure each, hairline border, radius 10. A tile holds a label
   and a number and nothing else. Nested cards never, still.
3. The ship checklist in section 10 was changed to match both.

## Owed in code before any of this ships

- `--accent-field` needs a value per theme in `src/lib/theme.ts`. Aurora dark (`#10596A`) and light (`#056190`)
  are set by these designs; **Graphite and Marigold are not**.
- The amount becomes a real input with `inputmode="numeric"`.
- The duplicate check: same amount, same name, same day, within the hour.
- The ceiling rule — track ends at `max(limit × 1.25, spend)` — and the pace suppressed once over.
- The gap rule: 7 silent days, or fewer than 3 logged days.

## Earlier findings closed in this build

- **6** — the pace gap is exact everywhere (₹14,739 settled, ₹13,539 after saving), never flat hundreds.
- **8** — one meaning per line: the amber triangle carries "something to fix" and the amount beside it is plain ink.
- **3** — prefill fills the category and the card, never the amount.
- **10** — no bank-message row on any shipping screen.

## Verified

22 text-on-background pairs across the Ledger palettes were computed; all pass 4.5:1. The lowest are the light
field's label at 5.24 and the light tile label at 5.25.

## Not verified

Nothing rendered. The preview pane still refuses scripts and screenshots on local files, so every height was
computed by hand against the 844px frame. 200% font, 360px width and the other two colour themes are untested.


---

# Second pass, same day — every state drawn

Canvas version 24, 54 boards. The Ledger rows now hold **25 boards: 24 screens and the state table (L12)**,
laid out as two rows — the home and the add flow on top, then reading the month, limits, cards and light.

## The twelve added in this pass

| Board | State it closes |
|---|---|
| L13 | Home — the first week. Says in words that five days is not a trend, beside the figure |
| L14 | Add — nothing typed yet. Required markers, action off, and what it is waiting for |
| L15 | Add — the save failed. Values kept, month total not moved, "Copy the details" as the last escape |
| L16 | The undo failed. The total stays honest and says so, with a second way out |
| L17 | Where it went — early in the month. The empty day grid is shown, not hidden |
| L18 | Where it went — after a gap. **No chart at all**, because a thin chart reads as a thin month |
| L19 | Where it went — not read yet. Tabs, tiles and grid hold their size so nothing jumps |
| L20 | Just over a limit (₹8,100 of ₹8,000), the ordinary case the ceiling board was not |
| L21 | A limit below what is spent. Warns, offers the three-month average, pre-fills nothing |
| L22 | Paid with — the statement cycle, which is not the calendar month |
| L23 | Paid with — before any card exists. Optional, and does not nag |
| L24 | Every component in light, on one sheet |

## A mistake found and fixed, across 22 boards

Every input, chip, key, segment and outlined button on the Ledger boards used `--line` for its border. The app
itself uses `--ink-3` for a control border in 17 places, and section 9 of the design system already said so —
this was my error, not a rule that needed changing. `--line` against the Aurora light ground measures 2.01:1,
below the 3:1 that WCAG 2.2 SC 1.4.11 asks of a control boundary.

Corrected to `--ink-3` in 22 boards: **7.13:1 dark, 5.59:1 light**.

## Aurora light: two boards, not eleven

Light is a token swap on the same markup. L11 proves the home; L24 puts every part that had only existed in
dark on one sheet — the field, the tiles, a field caught wrong, the three states of the track, the failure box,
the undo, the day grid, the tabs, the keypad, the skeleton. Eleven light screens would have been eleven copies
of those same decisions. This is a deliberate substitution, recorded on L12, and reversible: if the owner wants
them as screens it is a mechanical pass.

## Verified in this pass

33 colour pairs across both themes. All text passes 4.5:1; all control borders now pass 3:1. One real failure
was found this way, which is the argument for computing them.

## Not verified, still

Nothing rendered. Heights computed by hand against 844px. 200% font, 360px width, and the Graphite and Marigold
themes are untouched — `--accent-field` has no value for either.

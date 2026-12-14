# 15 — The final version, flow by flow

**Date:** 2026-12-09 · **Canvas:** https://claude.ai/artifact/HnFrhiRBybyXzg96d6him8 (version 28, 109 boards)
**Boards mirrored in:** `docs/budget/canvas/`

The owner asked for four things: find and close the gaps, lay the canvas out as **user flows** with the
explanatory material in a section of its own, make **Add expense floating**, and replace the two-field add
screen with **pills for category, sub-category, payment mode, type and bank** — each group carrying its own
visible "create" button. Themes, corner cases and error cases were asked for in the same breath.

## What is on the canvas now

**Nine flow rows**, each one row of the canvas, titled, in the order a person meets them. 55 new boards.

| Flow | Boards | What it covers |
|---|---|---|
| 1 · Start | F1-1 … F1-4 | First run, a month limit, pick categories, one entry in |
| 2 · Add an expense | F2-1 … F2-12 | The amount and keypad, the four pill steps, ready, a new category, invalid, duplicate, save failed, saved |
| 3 · Home, every state | F3-1 … F3-6 | Not read yet, nothing yet, first week, settled, after a gap, past the limit |
| 4 · Read the month | F4-1 … F4-6 | Where it went, one day, one category, one entry, search, biggest spends |
| 5 · Limits | F5-1 … F5-3 | All of them, set one with evidence, a limit below what is spent |
| 6 · Cards and accounts | F6-1 … F6-4 | None yet, add one, manage, what paid for the month |
| 7 · What the app enters for you | F7-1 … F7-4 | Standing items, add one, from bank messages, Android refused |
| 8 · Repair | F8-1 … F8-4 | Edit, delete, the undo failed, the month turned over |
| 9 · Themes | F9-1 … F9-6 | Graphite dark and light, Marigold dark and light, Aurora light, the parts in light |

**A separate Understand section** (U1–U6), wide boards, no screens: the flow map, the 22 gaps found, the pill
system, the motion spec, the picture kit, and the state matrix with the tokens owed in code.

Everything from before — the superseded first direction, the wireframes, the three territories, the 24 Ledger
boards — is still on the canvas, below the new work, under its own titles.

## The pill cascade (flow 2)

Four questions, never more, each appearing only once the one before it is answered:

| Paid how | Type | From | Taps |
|---|---|---|---|
| Cash | none | none | 2 |
| UPI | none | account | 3 |
| Card | credit / debit / EMI | card | 4 |
| Net banking | none | account | 3 |
| Wallet | none | wallet | 3 |

A question that cannot apply is **absent**, not greyed. Only category is required. Rules in
`docs/DESIGN-SYSTEM.md` section 15 and on board U3.

## The floating Add

Accent fill, `accent-edge` border, radius 20, bottom right above the tab bar, on every screen in flows 3, 4, 5
and 6. Shadows stay banned; the column reserves **66px of flexible space** below its last row instead. The
flexible part matters: with a fixed spacer the button sat on top of the last row on short screens, which a
rendered screenshot caught and a hand calculation had not.

## Rule changes made deliberately, with the doc

1. **Section headings** (`DESIGN-SYSTEM.md` section 4). The old rule — "a sentence-case line in `ink-2` at 13px"
   — produced headings smaller and quieter than their rows. New `section` step: **16 / 600 in `ink`**, a 1px
   `--line` above, ~17px of air. Applied to all 74 boards that had a section heading. Raised by the owner.
2. **`--accent-field`, all six values** (section 3). Aurora `#10596A` / `#056190`, Graphite `#515908` /
   `#434602`, Marigold `#804407` / `#6E3702`.
3. **Pill groups and the floating action** (new section 15).
4. **An accent-filled control takes `--accent-edge`** (section 15.4).

## Verified

- **113 boards rendered and measured** in a real browser (shadow-DOM harness, each board's own CSS, Plex loaded).
  **0 overflow** their declared height; none overflows its width. 17 did when first measured, including six
  boards that were already clipping before this pass — all fixed by trimming content or, for the wide boards,
  by declaring the height they actually need.
- **Contrast computed across all six themes.** Every text pair ≥ 4.5:1; every control edge and bar ≥ 3:1.
  `--accent-fill` as a border measures 1.50:1 (Graphite light) and 1.84:1 (Marigold light) — the reason for
  rule 4.
- Screenshots taken of A1, F3-1, F2-4, F4-1, F6-1, F7-1, F9-3, F9-6.

## Not verified

- **200% system font and 360px width.** Undrawn and unmeasured on all 55 new boards. The pill rules state what
  should happen at 200% (one pill a row, wrapping, nothing truncated); that claim is untested.
- **No code has been written.** Every row of "owed in code" on board U6 is still owed; the app on the phone is
  unchanged.
- The canvas itself needs the owner's sign-in; board-to-board links have not been clicked.

## Still open — owner decisions, not drawings

- **Money coming in.** A refund that reduces a category and a salary that is not spending are different things.
- **Splitting one spend** across categories.
- **Export and backup.** A new phone is currently a fresh start.
- Carried from before: **D3** (does Money replace Budget and Due — every board assumes today's five tabs),
  **D2** (the 80% line), and formal approval of the ceiling rule (×1.25) and the gap rule (7 silent days).

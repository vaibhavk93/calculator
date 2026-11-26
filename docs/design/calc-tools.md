# Calc redesign: Calc and Tools (area `calc-tools`)

Canvas: https://claude.ai/artifact/DXa87mFSzQZw4ima8Nu8am (private until the owner shares it)
Source (scratch, not committed): `<scratchpad>/redesign/calc-tools/project/` (themes.css = FINAL a Graphite, b Marigold, c Aurora)
Status: complete for Round 43 (2026-11-26). Brief: `docs/design/REDESIGN-BRIEF.md`.
(Copy this file to `docs/design/calc-tools.md`; the agent lost write access to docs/design mid-run.)

## Artboard index

Link form: `https://claude.ai/artifact/DXa87mFSzQZw4ima8Nu8am#artboard-<name>`; pages `#page-overview|flows|calc|tools|qa`.

| Page | Artboard | What it shows |
|---|---|---|
| Overview | `Main` | Today (5 tabs) vs proposed (4 tabs), top 10 jobs with taps before/after, principles, known problems and their fixes |
| Flows | `FlowQuickSum`, `FlowPaste`, `FlowReuse`, `FlowFindTool`, `FlowSaveRemind`, `FlowShare` | Happy path with numbered taps, branches (error, cancel, undo, permission); cards link to the screens (Play) |
| Calculator | `CalcScreen` | Component with every state (prop `state`): empty, typing, result, long, error, toolarge, toosmall, paste, undo, memory, copyas, usein, percent, fx; props `font` 100/200, `width` 390/360 |
| Calculator | `CalcProto` | Interactive keypad: live preview, %, smart brackets, implied ×, paste join with notice + Undo, reuse lines, M+, undo, errors in words |
| Calculator | `Calc200`, `Calc360`, `Scientific`, `Sci200`, `Landscape` | 200% font, 360 px with a 15-digit answer, fx panel, fx at 200%, landscape with history side panel |
| Calculator | `CalcStates`, `CalcMatrix` | 12 states with captions; result screen in a/b/c x dark/light |
| Calculator | `History`, `HistoryStates` | History sheet; search, no match, empty, row menu, rename + lock, swipe, deleted + Undo, clear all, cleared |
| Tools | `Catalogue`, `Catalogue200`, `CatalogueStates` | Pinned, Recent, group chips, tinted sections; first run, search, sum in search, nothing found, 200% |
| Tools | `ToolPage` (EMI), `ToolSip`, `ToolTax`, `Tool200` | Tool page pattern on three real tools, full length; tax at 360 px and 200% |
| Tools | `ToolStates`, `ToolMatrix` | Edited, typing with keyboard, field error, limit note, More options, save, remind, saved, share; tax page in 6 themes |
| QA | `QA` | Journeys, states, contrast (162 pairs, 0 failures), targets, copy and accessibility rules |

## Figures used (engine formulas, decimal.js)

- EMI ₹50,00,000, 8.5%, 20 years: ₹43,391.16/month, interest ₹54,13,878.80, total ₹1,04,13,878.80; edited to ₹30 lakh: ₹26,034.70, ₹32,48,327.28, ₹62,48,327.28.
- SIP ₹5,000/month, 12%, 10 years: ₹11,61,695.38 (year 1 ₹64,046.64, 3 ₹2,17,538.24, 5 ₹4,12,431.83); invested ₹6,00,000.
- Income tax FY 2026-27, ₹15 lakh, 80C 1.5L, 80D 25k, home loan 2L: old ₹1,40,400, new ₹97,500, new cheaper by ₹42,900 (working shown). Edited state at ₹25 lakh (worked by hand): new ₹3,19,800, old ₹4,52,400, gap ₹1,32,600; confirm with the engine before build.
- Calculator: 12,450 + 3,200 × 2 = 18,850; 1,23,45,67,890 × 98,765 = 12,19,32,09,76,55,850; 2,400 + 18% = 2,832; 250 + 1,499.50 = 1,749.50.

## Decisions

1. **IA: 4 tabs Calc · Tools · Money · Notes** (agrees with the brief). Labels of 5 letters or fewer fix truncation at 200%. Settings is a gear on each tab root. Backup nudge and "New here?" links leave tab roots (Settings / an (i) in headers).
2. **Step counts (before → after):** quick sum 1→1, reuse last answer 2→1, paste 1→1, scientific function 2→1, open EMI 3→2, compare tax regimes 5→3, save with reminder 5→3, share 2→2, use answer in a tool 3→2, review bank expenses 2→1. One regression: full list of dues 1→2 (Money → Upcoming), offset by the next three dues on the Money home. "Before" counts come from reading today's code; confirm on the phone.
3. **Calculator:** scientific is an fx panel over the keypad, not a screen. Last two answers above the expression, tap to reuse. After = an action row: Copy, Use in a tool, Save, Share. Backspace, Undo, Paste in the display row. Memory keys in the fx panel; an M chip shows the stored value. AC clears at once with Undo. Errors are words with a warn icon, never red. Percent and implied × get a quiet "Reads as" line.
4. **Key labels stop growing at about 150%** so the keypad fits at 200%; the fx panel pages sideways (fixes A4).
5. **History:** pull-down sheet; hairline rows by day; tap = reuse; ⋮ menu; swipe left deletes with Undo. **Clear all asks once, no typing CLEAR**, keeps named/locked, then Undo.
6. **Tools catalogue:** one scrolling list (no group pages): search, Pinned tiles, Recent chips, group chips that jump, 8 tinted sections. Search also answers a typed sum ("18% of 2400" = 432).
7. **Tool page pattern:** short header title, full name as page heading. Answer card first, from the pre-filled example values (kept, marked "Example" per field). Flat inputs, unit in a fixed right slot (V4), one segmented control (V3), More options shows counts, How it is worked out folds under the answer. Footer Save · Remind · Share hides while typing. Field errors in words; the answer card says what to fix. A cap (80C over 1.5 lakh) is a note, not an error.
8. **Save with a reminder:** one sheet; chips None / In a month / 1st of next month / Pick a date; repeat and first date in words; snackbar with Undo.
9. **Share:** shows the exact text (title, inputs, answer, no footer); Copy text beside Share.

## Rule changes proposed

- Sheets use `--shadow-2` (theme token).
- History clear-all: drop "Type CLEAR to confirm" for one confirm sheet plus Undo.
- Copy as / Use in sheets: rows act, no footer button (exception to the footer rule).
- Keypad key labels capped at ~150% (exception to "type follows system font", keys only).
- More options fields that do not exist today (EMI "Schedule shown", SIP "Invest at") are proposals; no tool or field id changes.

## Open questions for the owner

1. Is 4 tabs (Money merging Due and Budget) right? Cost: dues list one tap deeper.
2. Answer lines above the expression: two, one, or off by default?
3. Answer a sum typed in Tools search (new), or always open Calc?
4. Clear all history without typing CLEAR: acceptable with Undo?
5. Out-of-range error copy (e.g. SIP return "must be 50% or less") is illustrative: confirm real engine limits.
6. Calc tab root has no large title so the display keeps its room: agree?

## Not done / notes

- Before-step counts not measured on the phone. Loading n/a (local). Currency tool not drawn.
- Chips are drawn 36-40 px; build must extend tap area to 44 px.

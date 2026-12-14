# Budget Tracker deep dive — progress

Run started 2026-12-08. Adapted from a Paytm Lifecycle Rewards prompt; the translation is in
`00-PROMPT-ADAPTED.md`. Method from the installed `requirement-to-design` skill (reference pages
only — it ships no `scripts/`, so its checker scripts could not be run; checks were done by hand, in
the browser, or by a reading pass).

On restart, read this file first.

**Grounding labels:** `✅` read in a source, cited · `⚠️` inferred · `❓` not found.

## Status

| Phase | Output | State |
|---|---|---|
| 0 Orient | — | done |
| Adapt the prompt | `00-PROMPT-ADAPTED.md` | done |
| 1 Requirement | `01-requirement-simplified.md`, `02-requirement-end-to-end.md` | done |
| 2 Current system | `03-system-capabilities.md` | done |
| 3 Decisions (no meetings exist) | `04-decisions-and-open-questions.md` | done |
| 4 Gap analysis | `05-gap-analysis.md` | done |
| 5 Simulator | `08-month-simulator.html` | done, tested in the browser |
| 6 Research, round 1 | `06-design-research.md` | done |
| 6b Research, round 2 (for the redesign) | `06b-competitor-design.md` | done |
| 7 Front-end plan | `07-frontend-plan.md` | done |
| 8 Exploration | `prototypes/explore.html`, `variants.json`, `lab.html` | done — 50 variants, 10 flows |
| 9 Final designs | Claude Design canvas (17 artboards) + `final/home.html` | done |
| 10 Devil's advocate, handoff | `10-handoff-and-plan.md` | done |

## Where things are

| What | Where |
|---|---|
| **The redesign canvas** | https://claude.ai/artifact/HnFrhiRBybyXzg96d6him8 (private) |
| Canvas sources | scratchpad `canvas/project/*.dc.html` — **temporary**; copy them into the repo if they matter |
| Variant catalogue | `prototypes/variants.json` (the file to edit when a variant changes) |
| Variant artboards | `prototypes/variants-S1..S5.js` |
| Explorer, self-contained | `prototypes/explore.html` |
| Dark-pattern lab | `prototypes/lab.html` |
| Shared Aurora tokens | `prototypes/tokens.css` |
| Editable sources for bundled pages | `src/*.src.html` + `inline.py` |

`inline.py <src> <out> <base>` rebuilds a self-contained page. Edit the source in `src/`, never the
bundled output.

## Counts

- 17 canvas artboards: 9 phone screens dark, 2 light, 6 system boards.
- 50 variants (10 per step across 5 steps), 10 flows, every variant in exactly one flow.
- 8 dark-pattern lab entries, none in any flow.
- 4 usage states, 8 edge states.

## Verified, and not

- **Verified in the browser:** the simulator (test case, log, console clean), the explorer (50
  variants render, nothing clipped), `final/home.html` (8 frames, nothing clipped).
- **Not verified in a browser:** the 17 canvas artboards. The preview pane stopped allowing scripts
  and screenshots on local files midway through the session, so the canvas boards were checked by a
  reading pass (which found and fixed four over-height boards and a 28-cell heatmap for a 31-day
  month). The owner should click through them on the canvas — checklist in `10-handoff-and-plan.md` D.5.

## Open questions for the owner

Doc 04 section B, D1–D9. **D3 is blocking**: adopt the Money redesign (Budget + Due in one tab) or
keep five tabs. Everything drawn assumes five tabs, because that is what ships today.

## Next step

Nothing is in flight. The next move is the owner's: answer D3, D2 and D7, then day 1 of the plan in
`10-handoff-and-plan.md` section C.

- 8 Dec 2026: stage-1 review of the 17 boards run to the owner's staged design prompt — 11 findings (4 at P0), written to `11-stage1-review.md` and published as the canvas's 18th board (v16). Awaiting approval before stage 2 (wireframes for the missing states).

- 9 Dec 2026: stage 2 run on approval — ten wireframes (W1-W10) for the missing states, published as canvas row 5 (v17, 28 boards); written up in `12-stage2-wireframes.md`. D7 and the gap threshold proposed in W6/W8 and awaiting the owner. Heights computed by hand, not rendered.

- 9 Dec 2026: owner rejected the design direction outright. Reset: three new territories — Ledger (A), Wallet (B), Statement (C) — two screens each plus a comparison board naming the design rules each one breaks. Canvas v19, 35 boards. Written up in `13-direction-reset.md`. Recommendation: Ledger. Awaiting the pick; rows 1-5 stay until then.

- 9 Dec 2026: owner chose Ledger. Built out to twelve screens (A1, A2, L2-L11 + L12 tracker), canvas v21, 42 boards; Wallet and Statement removed from the canvas. `docs/DESIGN-SYSTEM.md` amended for the accent field and stat tiles (dated, with reasons) and the ship checklist updated. Eleven states and the light twins still owed; five changes owed in src. Written up in `14-ledger-build.md`.

- 9 Dec 2026 (second pass): all eleven owed states drawn — L13-L24. Ledger is now 24 screens + the state table (canvas v24, 54 boards). Found and fixed a real error across 22 boards: control borders used `--line` (2.01:1 in light) where the app uses `--ink-3` (now 7.13:1 dark / 5.59:1 light). Light handled as L11 + a component sheet L24, deliberately not 11 more screens. Owed: Graphite and Marigold, 200% font, 360px, the five changes in src, and a rendered pass.

## 2026-12-09 — the final version, flow by flow (canvas v28, 109 boards)

55 new boards in nine flow rows plus a six-board Understand section. Closed 22 gaps (floating Add, the four-step
pill cascade with its own create pill, entry/day/category detail, search, month picker, limits, cards and
accounts, standing items and EMI, SMS review, month rollover, first run, Graphite and Marigold). Four deliberate
rule changes in `docs/DESIGN-SYSTEM.md`: the section-heading step (raised by the owner — headings were smaller
than their rows), all six `--accent-field` values, pill groups and the floating action (new section 15), and
accent-filled controls taking `--accent-edge`. **First rendered pass of this project:** all 113 boards measured
in a browser, 17 overflows found and fixed, 0 remaining; contrast computed across six themes. 200% font and
360px still unmeasured. No code written. See `docs/budget/15-final-version.md`.

**2026-12-09, canvas comments (v32).** Two threads from the owner, both answered in the thread and fixed on the
boards. F1-1 "What it will be able to tell you": four near-identical promise rows became two you can switch on now
(each with its own `+ Set a limit` / `+ Add a card` pill) and two that need days to pass (grey `3 days` /
`Next month` chips, not controls). F1-2: the limit sheet never said what the limit covered — now "one number for
everything you spend in December, every category, every card, cash included", plus what crossing it does (nothing:
it blocks nothing and warns about nothing). Re-measured: 113 boards, 0 overflow.

**2026-12-09, canvas v33.** Comment on F1-1: the list is heavy and has no differentiator. Added **F1-1b — First
run, cards variant** beside it (F1-1 left intact, the owner chooses): 2x2 cards, short label + four-word sub-line,
no wrapping, half the height; the two actionable ones keep full ink and the dashed accent pill, the two waiting
ones take `ink-2` and a grey chip. First pass dimmed them with `opacity: 0.72` — measured at **4.21:1**, under
4.5, so the dimming is a token choice now (10.17:1 / 7.13:1). **Open for the owner:** picking the card variant
means widening the stat-tile rule in `DESIGN-SYSTEM.md` section 5 (a tile currently holds a label and a number and
nothing else); not done unless they choose it. 114 boards, 0 overflow.

**2026-12-09, canvas v34.** Owner on F1-2: the scope was explained in prose, which only works for someone who
already knows the system. Replaced with a pill group — **What this limit covers**: `Everything in December`
(selected) / `One category`, the second revealing a category row through the same cascade the add flow uses. The
control is now the explanation. **Open for the owner:** `One category` makes F1-2 and F5-2 two doors into the same
thing; keep both (F5-2 holds the three-month history that makes a category limit a choice) or route to F5-2 only.

**2026-12-09, canvas v35.** Owner: nobody reads long text at that size on a phone; reduce it everywhere. Counted
first — **127 paragraphs, 3,059 words of 12px grey text across 79 phone boards, 24 words each on average**. New
rule (`DESIGN-SYSTEM.md` 15.5): one helper line per screen, 15 words at most, at the 13px label step, only where it
stops a wrong number; reasoning moves to `docs/` or the U boards. Applied to all 55 final boards: **2,118 words to
303, an 86% cut**, 48 boards changed. Button captions and the earlier Ledger/first-direction rows left alone —
offered to sweep those too. 114 boards, 0 overflow.

**2026-12-09, canvas v37.** Owner on F1-3: do not ask for categories on the front end — derive them from past
journeys, and let them change as behaviour changes. **F1-3 "Pick your categories" deleted from the Start row**
(file kept in `docs/budget/canvas/` as the record); F1-2 now leads straight to the add screen. New board **U7 — how
the category pills learn**: the same pill row at day 1, week 3 and month 4, plus the rule — each entry adds 1,
the score halves every 30 days, ties by most recent use, top 8 then More, a new category first for 7 days, order
frozen within a session, nothing ever hidden by the ranking. Rule written into `DESIGN-SYSTEM.md` 15.1. **Owner's
to decide:** the 30-day half-life, the eight defaults, whether sub-categories rank the same way, whether a pin
exists. Nothing on U7 is measured — no analytics in the app, the three rows illustrate the rule. 115 boards, 0 overflow.

**2026-12-09, canvas v38.** Owner approved the cards variant. Promoted: F1-1b is now the first-run screen; the row
version stays beside it as "First run — list variant" (fallback if 2x2 breaks at 200% font, still unchecked).
Tried to generalise the treatment and found it does not: the other two candidates ("Why this happens", "What adding
a card gets you") are three items each, and three is a cramped three-across or an orphan at 390px — they stay as
rows. Written into `DESIGN-SYSTEM.md` section 5: a tile may hold a label, a <=4-word sub-line and one of a number
or a control; a grid beats rows only for parallel unordered items, exactly four or two, with no amounts, each label
one line.

**2026-12-09, canvas v39.** Owner on the cards board: why a separator here, separate sections some other way. Right
— the cards already have edges, so a rule above them is a box around boxes. The hairline rule is now conditional:
bare rows keep a 1px `--line` above the heading (it groups the run); content that is already enclosed (cards,
tiles, pill groups, the day grid, a segmented control) gets space alone, 26px. Applied by checking what follows
each heading: **83 kept the line, 12 lost it**. Written into `DESIGN-SYSTEM.md` section 4.

**2026-12-09, canvas v40.** Comment re-anchored to the same heading; the v39 change still fits. Checking it found
a mistake in my own script: the new spacing was written in front of each heading's existing inline style instead
of replacing it, so five of the twelve headings carried two `padding-top` values and sat at 22px, not 26px
(F1-1b, F4-1, L5, L14, L15). Fixed. 115 boards, 0 overflow.

**2026-12-09, canvas v41.** Owner on the `One category` pill: where does it go, draw the flow. I had described that
state in a comment and never drawn it. New board **F1-2b — a limit for one category**: scope pills swap, a "Which
one" group appears (ordered by use, `+ New`, "6 with none"), the amount field and keypad disappear because an
amount for an unnamed category is meaningless, `Set the limit` sits in its waiting state, and "Already limited"
lists the three that have one. Route **F1-2 → F1-2b → F5-2 → F5-1**, wired as real links, and added to U1 under
Flow 5. 116 boards, 0 overflow.

**2026-12-09, canvas v43.** Owner: "use this version" (the cards first-run). F1-1 list variant removed from the
canvas (file kept). Before dropping the fallback I ran the **first 200%-font measurement in this project** — every
final board re-rendered with all type doubled. The cards board passes. Three real faults found elsewhere and
fixed: three-across stat tiles clipped on 12 screens by up to 160px (now a wrapping flex row); three buttons in a
row clipped because `.grow` sets `min-width:0` (buttons now hold their label width); two-button rows had the same
fault on three more screens. **51 final boards at 200%: 0 clipping. 116 boards at 100%: 0 overflow.**

**2026-12-09, canvas v46.** Three owner comments on the add screen, handled as one redesign. (1) Adding is a
**sheet over Budget** again, not a page — 11 boards converted, home visible and dimmed above, sheet sized to the
space above the keyboard, three ways out. (2) The drawn-on keypad is gone: `inputmode="numeric"` and the **phone's
own keyboard**, drawn in system greys because that surface is not ours; the calculator screens keep theirs. (3)
**Arithmetic in the amount field** — new board F2-1b: `+ − × ÷` in an accessory row above the keyboard, the field
holds the working, the result is live beneath and is what gets stored. Left to right, no precedence; two decimals;
engine `Decimal`. Rules in `DESIGN-SYSTEM.md` 15.7. **Owner chose left to right** (2026-12-09), now stated on
the screen itself, not only in the docs. Measured: 117 boards at 100% with 0 overflow; 52 final boards
at 200% with nothing clipping except a 1px rounding artefact on the day grid.

**2026-12-09, canvas v48.** Owner: add the light version. Three boards at the end of the Add row — the sheet, the
sum, the pills — in Aurora light. Three not thirteen: the pill steps are a token swap on identical markup, so the
pills board was produced by substituting the six values into the dark board rather than redrawing it, which also
checks that the swap really is only values. The system keyboard is drawn as the phone's **light** keyboard, not
recoloured to the theme; the scrim is softer in light (.38 vs .55). Measured: accessory row 15.82 / 5.25 / 6.73,
the OS keyboard 16.1 / 7.87 / 5.24. 120 boards, 0 overflow. Rules in `DESIGN-SYSTEM.md` 15.7.

**2026-12-09, canvas v48.** Owner: add the light version. Three boards at the end of the Add row — the sheet, the
sum, the pills — in Aurora light. Three not thirteen: the pill steps are a token swap on identical markup, so the
pills board was produced by substituting the six values into the dark board rather than redrawing it, which also
checks that the swap really is only values. The system keyboard is drawn as the phone's **light** keyboard, not
recoloured to the theme; the scrim is softer in light (.38 vs .55). Measured: accessory row 15.82 / 5.25 / 6.73,
the OS keyboard 16.1 / 7.87 / 5.24. 120 boards, 0 overflow. Rules in `DESIGN-SYSTEM.md` 15.7.

**2026-12-09, canvas v49.** Owner: that is still a calculator, not the mobile keyboard — and they were right about
the drawing. The system keyboard is redrawn as the phone draws it (toolbar strip, fourth column with backspace and
a system-blue return, gesture bar) on all four sheet boards. New board **F2-1c — naming it**: the sheet's second
field focused, the **full letters keyboard** with its suggestion strip, and **no accessory row** — operators belong
to a number, not a name. Two faults of mine on the way: the patch regex matched to the first nested `</div>`, so
the old keypad was left as debris on four boards and the letters keyboard never landed; then regenerating reverted
the left-to-right decision and the expression label, which existed only as hand-edits — both now live in the
generator. Rules in `DESIGN-SYSTEM.md` 15.7. 121 boards, 0 overflow.

**2026-12-09, canvas v51.** Owner: adding an expense belongs on one page, not several; only adding a *new*
category, card or method should get its own flow. **F2-2 through F2-7 deleted** (five step boards plus the ready
summary) and replaced by **F2-2 — everything on one page**, dark and light, in the owner's order: amount, what,
category, sub-category, how it was paid, which account or card, which day. Fits 844 with the keyboard down. Two
simplifications fell out: the credit/debit step disappeared because the instrument list already carries the type,
and EMI became an `Over months…` chip opening its own sheet. `Which day` now offers Tomorrow and a future date.
Rule rewritten as `DESIGN-SYSTEM.md` 15.2 — choosing never leaves the page, creating always does. 116 boards, 0
overflow. **Open for the owner:** a future-dated expense is a commitment, not a spend; my recommendation is to
keep it out of the month's total and show it as a separate line, not yet drawn.

**2026-12-09, canvas v54.** Owner, seven items on the one-page add screen. (1) "optional" and "last 4 only"
removed — both were annotation. (2) The one-page pattern is now a rule (`DESIGN-SYSTEM.md` 15.2) and applied to
the limit sheet: F1-2 and F1-2b are two states of one page. (3) **38 light twins generated**, one per page, by
token substitution rather than redrawing; canvas relaid out as two rows per flow, dark above light. (4) Pages are
drawn at **true height with the fold marked** — measured first: of 45 final pages only two exceed one screen
(add 1028, where-it-went 894); the tab bar is pinned at the fold on the tall non-sheet page. (5) "What was it" →
**Notes**, moved below Which day, optional. (6) New board **U8 — when there are a lot of them**: 12 cards, 5 UPI
apps, 22 categories; the key rule is that the app models **the account, not the app paid from**. (7) "Over months"
was unreadable as a chip — now a labelled EMI row. Rules in `DESIGN-SYSTEM.md` 15.8 and 15.9. 155 boards, 0 overflow.

**2026-12-09, canvas v55.** Owner: remove unnecessary screens. Audited against the one-page rule, **seven removed**
— F2-1 (the amount with the keyboard up: nothing F2-1b does not already show), F5-2 (the second door to the
category limit; its three-month evidence chart moved onto F1-2b), F1-1 and F1-3 (already off the canvas, files
still present), and three light twins. The removals exposed that **every floating Add button on every board
pointed at F2-1** — 49 boards repointed to the one page. Also fixed a fault the light twins were born with: 58
light pages linked back into dark ones, because the twins were made by colour substitution; 33 boards fixed, light
now stays in light. Flow map updated. **144 boards on canvas, 148 files, 0 overflow, no dangling links** — the
count is down for the first time.

**2026-12-09, canvas v56.** Owner: add recurring / non-recurring and a way to choose the frequency. Done on the
page, since choosing never leaves it: **Does it repeat** under *Which day* — `Just once` (default) / `Every week`
/ `Every month` / `Every year` / `Another rhythm…`, and picking a repeat reveals **Until you stop it** (`No end` /
`6 months` / `12 months` / `A date…`) plus a line stating what will happen. Two states on the canvas, dark and
light: **F2-2** (just once, 1148px) and **F2-3** (every month, 1290px), both at full height with the fold marked.
`Another rhythm…` opens a sheet, because an arbitrary schedule is created, not picked. **Flagged to the owner:**
EMI and repeat now sit adjacent and mean different things — an EMI splits one purchase, a repeat is a new payment
each period; if that is too subtle, EMI should move up beside the amount. 150 boards, 0 overflow.

**2026-12-09, canvas v57.** Owner: the layout is cluttered with lists and separators; explore 2–3 approaches and
present the best. Built three as working boards — **X-A** (space only), **X-B** (one container per group), **X-C**
(a rule between sections) — with the evaluation on **U9**. **A chosen and applied to 85 boards**: no row rules at
all, 13px row padding, 28px above a heading; on the settled home, **nine lines down to one**. Dense screens (every
entry, limits) checked and still scan. On colour: `--line` is already the quietest the contrast rules allow (1.56:1
dark, 1.33:1 light), so the fix was the count, not the shade. Rule rewritten in `DESIGN-SYSTEM.md` section 4, with
the condition that it holds only while rows have two lines of content.

**Bug found while measuring:** the stat tiles had been silently stacking two-over-one on every home. `.tile` was
not `border-box`, so a 96px minimum was really 116px and three needed 360px of 354 — introduced by the fix that
made the row wrap at 200% font. Corrected on **108 boards**. 154 boards, 0 overflow.

**2026-12-09, canvas v58.** Owner: remove unnecessary screens in "floor 2" (read as flow 2, the add flow).
Nine boards per theme became seven. Removed the "letters keyboard" board (a rule, not a screen). The
"amount is a sum" board was a stale pre-one-page leftover, so it was rebuilt as the one page in its typing state
(the only state where the keyboard changes the layout). "Just after saving" moved to flow 3 with the other home
states. The flow map was still advertising the five deleted step screens, and flow 1's "first expense" pointed at
the typing state; both fixed. Kept: repeats, new-category sheet, invalid, duplicate, save-failed. 152 boards, 0
overflow.

**2026-12-09, canvas v59.** Owner: no clear spacing between sections, the heading, the subtext and the designs;
everything overlaps. It did: **62 overlapping pairs**, measured from the canvas geometry. Cause: every flow was on a
fixed 2088px pitch with the light row a fixed 1044px below the dark one, which only holds while every board is
844px. Once the add page reached 1148px and the repeat state 1290px, boards ran into their light twins and into the
next flow's heading and subtext. Layout is now computed from the **measured height of each row's tallest board**:
heading to subtext 80, subtext to boards 190, dark to light 150, flow to flow 340. The older sections had five more
overlaps and were re-spaced the same way. **0 overlaps across 148 boards and 32 notes.** Geometric check only (the
canvas needs the owner's sign-in); it assumes notes are at most 150px (subtext) and 70px (heading).

**2026-12-09, canvas v60.** Owner asked what the box on the saved screen is for, and whether it is a ghost message.
It is the ten-second undo toast, but it was drawn mid-page as a permanent block, so it read as clutter. It now
floats above the tab bar with the Add button lifted clear, a countdown sliver along its edge, and shorter text
("Added ₹1,200", not a repeat of the figure above). A stale "Undo stays for ten seconds" line was removed. Checking
turned up a bigger fault: **the same boxed style was used for 2 transient toasts and 5 permanent notes**. The four
permanent notes are now plain helper lines (the fifth is a quoted SMS, which is content and stays boxed). Rule in
`DESIGN-SYSTEM.md` 15.10. 152 boards, 0 overflow.

**2026-12-09, canvas v61.** Owner: put the total inside the amount field itself, make it scroll horizontally to
reveal the calculation, and keep only the total, not the calculation. Done on F2-1b (dark and light): one field
reading `450 + 320 + 95 = 865`, working in ink-2, total in ink at medium weight, opening scrolled to the total
(measured: 326px visible, 371px of content, so it genuinely scrolls). The separate `= ₹865` row and the caption
under it are gone. **Reverses an earlier rule**: the result used to be stored with the working recoverable by
tapping it; now the working is discarded on Done. Rule rewritten in `DESIGN-SYSTEM.md` 15.7. 152 boards, 0 overflow.

**2026-12-09, canvas v68.** Two comments. (1) *Can the system do a duplicate check?* Read the code before
answering. Feasible: `src/lib/dupes.ts` already has `samePayment`, used only for bank messages, never on a manual
add. But an entry stores a **day only** (no created-at; ids are random UUIDs), so the board's "saved 40 minutes ago"
and "10:42" were unsupported — removed; the board now says "already saved today". The board also said "within the
hour"; the engine's window is 30 minutes and only applies when both entries carry a time. **Owner's decision:**
(A) ask on amount+name+day+account with no data change, one extra tap for genuine same-day repeats, or (B) add an
optional created-at to the entry (additive; old entries fall back to day-only), enabling the 30-minute window.
Recommendation B; not done unasked. Untested: `sameName` on typed notes. **Correction:** "money coming in" was
listed as an open product decision but the model already has `income`, `refund` and `settlement`. (2) The typing
board showed only a Category row; it is now the one page's own markup with the keyboard up, so they cannot drift.
Also removed four superseded B/C territory boards the canvas host had auto-placed beside flow 1 (kept in the repo).

**2026-12-09, Flow 1 implemented in the app.** First-run, limit, first expense, skip branch and read-failure state; screen map in `16-flow1-screen-map.md`; 24 jsdom + 10 e2e cases. Open product rules listed there.

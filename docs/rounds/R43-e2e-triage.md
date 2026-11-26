# Round 43: e2e triage of shell, qa-cross and qa-tools (EVOLUTION-PLAN 14b, T5/T6)

Branch `worktree-agent-ad9ebe4770f525dbf`, 2026-11-26, on top of dev `5f46474` (Phase A harness, lazy screens).
Unit tests after: 171 files, 4346 passed, 2 expected fail, 16 skipped (`npm run check`). `e2e/smoke.mjs`: 82/82 on a free port. Screenshots of
Tools (search box, tab bar) at 360/412 px, 100/200 %, dark/light and landscape looked at.

## Before and after

| Suite | Baseline (R43-tests) | After merging dev, before fixes | After |
|---|---|---|---|
| shell | 36 of 286 failing | 33 of the first 190 failing (stopped: every lazy-screen case waited 30 s) | **0 of 286 failing** |
| qa-cross | 24 of 44 failing | 34 of 44 failing | **0 of 44 failing** |
| qa-tools | 5 of 163 failing | 6 of 163 failing | **0 of 163 failing** |

Merging dev made things worse first: Tools, Notes, Due, Budget and Settings now load their code on first open, and
every check made straight after a tap looked at the grey placeholder. One harness change (below) fixed most of it.

## Harness fixes

- `e2e/lib.mjs`: `tab()` waits until no `.screen-wait` placeholder is left, then two frames (a tab tap on the tab you
  are on resets that screen in an effect; text typed in the same frame was wiped: T-100). New `openSettings()` waits
  for the Settings screen, which loads with no placeholder. shell and qa-cross use them.
- Contrast and edge scanners (shell, qa-cross; the earlier worker's WIP, committed first): read `color(srgb ...)`
  (what `color-mix()` computes to) and any other colour through a 1x1 canvas; a control's edge is any border side,
  its fill, or a `::before`/`::after` track; content of a deliberate one-line side-scroller on screen is not overflow.
  `sel` in the edge loop is the scanner's own selector list (defined at the top of `scanFn`), not undefined.
- `text=` selectors that matched a sentence before the button: "Back to Calculate" (QX-R31), "Backup and export"
  (K20). Now by role or inside the Settings screen.
- qa-cross `sameJson` ignores key order (the app writes settings in its own order); messages list the keys that differ.
- R30/R31: `Intl.DateTimeFormat.prototype.format` is a getter; reading it off the prototype threw before the app ran.
- Clipboard: qa-tools records each page's own write (the browser clipboard is shared by the pages running at once).
- T-303 placed the caret with `setSelectionRange`, which is what Android's cursor handle does, and expected the 9 at
  position 1 while setting 2. Position fixed; the event gap was a real bug (below).
- T-309 typed `sin(30)` as letters; a keyboard types digits and operators only. Functions are now tapped.
- F01: waits for network idle and loads every font face before going offline (on the phone every file is local).
- Y02: the fixed tab bar is its own region; content below the fold before it in DOM order is the right order.
- Y12 opens with normal motion (the harness default is reduced motion).
- Error output: qa-tools prints the whole Playwright call log with `FULL=1`.

## Each failing case

Stale = the test checked an older app; Harness = the test or its helper was wrong; App = a real bug, fixed in the app
with a test that fails without the fix.

### qa-tools

| Case | Class | What was wrong, what changed |
|---|---|---|
| T-072 | Stale premise | At the default 10,000 a month, 5 saving years at 12 % make the money last for ever, so "Months it lasts" is not shown. Now 20,000 a month, checked against the month-by-month loop. |
| T-100 | Harness (+ owner question) | One Back from a "Use in" target goes to Tools; the second Back waited 30 s for a button that is not there. Now asserts where Back goes. And the tab-tap race above. |
| T-114 | Harness | `name: 'Back'` also matched "Customer payback time" in the list under the tool. `exact: true` everywhere. |
| T-303 | **App bug, fixed** | The calculator ignored a cursor moved with nothing else happening (Android's cursor handle, a long-press selection): the next key went at the end. React 18 drops the `selectionchange` that Chrome now fires at the text box. `Display.tsx` listens on the box itself. Also: "× −" is a sign, not a doubled operator (5×−3); the case now checks swap and sign and the answer 185.2. Fails without the fix. |
| T-304, T-305 | Harness | Shared clipboard (see above). |
| T-309 | Harness | Letters (see above). sin 30 = 0.5, 5! = 120, √2 by key. |

### qa-cross

| Case | Class | What was wrong, what changed |
|---|---|---|
| D01, D02 | Stale fixture | "Full data set" lacked 13 settings added since (quiet hours, auto backup, card views, SMS mode...). Every setting is in it now, most away from their default; compare ignores key order. |
| D07 | Stale | Restore lives two screens deep (Settings > Backup and export); To-do opens on Today and the dateless task is under All. |
| R-* sweeps (15) | Harness | Lazy screens (the `tab()` fix). |
| R22 | Harness | The tour ends on the Add expense sheet, which makes the tab bar inert. Restarts from the front. |
| R30, R31 | Harness + **App bug, fixed** | Harness: the format getter, the "Back to Calculate" sentence. App: a screen whose code failed to load (offline web, or its module threw while starting) sat on the placeholder for ever and fetched again on every retry, never reaching "This screen hit a problem". `lazyWithPreload` made a new `React.lazy` in each mount attempt, and a suspended mount is thrown away. Now it suspends on its own promise and throws a failure once to the error boundary; the next open tries again. `src/components/lazyWithPreload.test.tsx` fails without the fix (loops, 5 s timeout). R30 now loads Budget's code before arming the fault, so it tests a fault while drawing. |
| PF01 | Stale | "Note number 499" is a task (odd numbers), which lives under To-do since the split. 498 is a note. |
| A03 | **App bug, fixed** + stale premise | The category list now swaps in for the form inside one sheet (never a sheet on a sheet), so the test now checks Escape returns to the form with the typed amount. The bug: the amount box has the focus on open, so the first tap on More, Cash or a category marked it touched, showed "Enter an amount above zero", and the new line moved the form under the finger: More did not open. A field now counts as touched only when left changed (FORMS-AND-SHEETS section 3: a sheet checks on press). Same fix in the category sheet, whose name box also takes focus. The first-tap check fails without the fix. |
| P02 | Stale | `vkcalc.firelog` (delivery check, documented in FEATURES) added to the known keys. |

### shell

| Case | Class | What was wrong, what changed |
|---|---|---|
| A09, A15, N24, Y-*-summary/-manage/-settings, K20, S12... | Harness | Lazy screens (the `tab()` / `openSettings()` fix). |
| A12 | Stale fixture | 14,000 entries made 2.2 MB, not the 4.5 MB the case is about. 30,000. |
| N05, N09, N10, K07, L-20k | Stale | "Left this month" is gone; the home says "Spent this month" / "Over budget by" / "No spending yet". K07: "1 reminder" (the app fixed its plural). |
| N06, N08, N09, N10, S21 | Harness | A calculator, card or summary is a `.screen` stacked over the tab root, which stays in the page, so page text still had the root. "Back at the root" now means no `.screen` in the body; "open" means the screen is there. N08 looked for a placeholder as page text. |
| N18, N19 | Stale premise (N19 also the A03 bug) | Row menu and picker swap in inside one sheet; Escape returns to the list / form. |
| S12 | Harness | `.util >> text=Copy, ...` never matched anything. |
| S21 | Stale | The option is "Loan EMI"; Settings is on Calculate, so the case goes there first. |
| S23 | Stale | The Reminders section holds reminder time and quiet hours everywhere now; only its permission rows are native. Checks both. |
| K06 | Fixed by the app earlier | "Open folder" is no longer offered on the web build. The case now asserts that. |
| K09 | Stale | The button is "Back up this phone first". |
| K13 | Stale | The limit is 25 MB (B-03). |
| Y-EDGE-tools/-tool/-sci | **App issue, fixed** | The Tools search was a filled box with no edge (1.1:1 against the page), and with its underline dropped and `.field` outline off, a focused search changed nothing on screen. 1px `ink-3` border, accent on focus (DESIGN-SYSTEM section 9). |
| Y02 | Harness | Tab bar region (above). |
| Y07 (B-26) | **App bug, fixed** | After a tap opened and closed a sheet, focus fell to `<body>`: a TalkBack user started from the top. `Sheet` now remembers the control a finger pressed and returns focus to it; on a calculator it goes to the expression box instead, so a hardware Enter still means "=" (the hard-won rule). Y07 checks both and Enter = 4. Fails without the fix. |
| Y12 | Harness | Reduced motion default. |
| Y14 | Stale | 8 switches now, not 5. Checks that every drawn toggle is a `role=switch`. |
| P01 | Stale | A lone number is the big result only; the line above is empty until there is an operator. |
| F01 | Harness | See above. |
| F02 | Stale | The currency-rate fetch (api.frankfurter.dev) is the one documented outside request, as qa-cross R22 already allows. |
| R02 | Wrong expectation | The 60th tap is the fifth tab, Budget. |
| R03 | **App bug, fixed (desktop browsers)** | A second window that changed nothing wrote its old copy on reload or close (pagehide / hidden), wiping the first window's change. It now writes on leaving only if a save is waiting (or the last one failed). `src/store/boot.hide.test.ts` fails without the fix. |
| R06 | Harness | Settings loads on first open; waits up to 5 s. |
| R08 | **App bug, fixed** | Tab labels were cut at 200 % on every phone width ("Calcu…", "Budg…" at 320-412 px). The label follows the font size until its tab is full: `min(0.6875rem, (20cqw - 2px) / 4.5)`, the rail its own width. DESIGN-SYSTEM section 4 has the exception. Fails without the fix. |

## App bugs fixed (each with a test that fails without it)

1. Calculator ignored a cursor moved by Android's handle or a long-press (T-303).
2. A lazily loaded screen whose code failed sat on its placeholder for ever, refetching (lazyWithPreload.test.tsx).
3. Add expense: the first tap after opening (on More, a category, Cash) missed, after an error for the untouched amount (QX-A03, SH-N19).
4. Focus fell to `<body>` after a tapped sheet closed, B-26 (SH-Y07).
5. Tab labels cut at 200 % font (SH-R08).
6. Tools search had no visible edge or focus state (SH-Y-EDGE-tools).
7. A second browser window overwrote the first's changes on close (boot.hide.test.ts, SH-R03).

## For the owner

- **Back from a "Use in" calculator** goes to Tools, not to the calculator the number came from. Should it go back
  to that calculator (a stack), as Android's back does elsewhere? Pinned by T-100 either way.
  **Answered 2026-11-26 (owner delegated): yes, a stack, and the same for "Add to a list".** Built; T-100 now asserts
  it, with T-100B to T-100E for the chain, the tab tap and the list hand-offs (`docs/FORMS-AND-SHEETS.md` section 6).
- **Screens under screens are still in reach of a screen reader.** A calculator, a card or the Spending summary is
  drawn over its tab's list, which stays in the page and is not `inert`; TalkBack can swipe into the hidden list
  (T-114 found "Customer payback time" under a calculator). About 20 screens open this way; worth one shared fix
  (make the root inert while something is stacked on it). Not done here.
- **Typing letters on the Scientific screen does nothing**: `sin(30)` typed on a hardware keyboard gives 30 with no
  word. Either map function names or say "Use the sin key". Small; not done.
- The other Budget forms (Bills, Net worth items, card details, limits) still show an error when an empty field is
  left untouched. Harmless there (nothing takes focus by itself), but FORMS-AND-SHEETS says a sheet checks on press.
- The web build has no offline cache: offline before the screens' code and fonts arrive, those screens fail (now with
  the error message rather than a placeholder). Irrelevant on the phone.

## Other suites touched

- `budget.test.mjs`: 121/121. AM24 now checks that leaving the amount box untouched says nothing and leaving it at 0
  shows the error.
- `calculator.test.mjs` (not in this round's scope), same build with and without these app changes: 9 cases that
  failed now pass (CALC-160, 163-165, 169, 170, 173, 174, 216: the cursor fix). CALC-269 updated for B-26. Still
  failing as before: 056, 140, 162, 166, 171, 176, 193, 194, 197, 237, 304, 340-342, 383, and the copy/paste cases
  that read the shared clipboard (182, 211-220 change from run to run: the qa-tools fix, recording each page's own
  write, would cure them).
- `qa-budget-new.test.mjs`: the same 3 failures as before (B-107, B-117, B-401), not looked at.

## Commits

1. `a7dd5eb` The earlier worker's scanner WIP. Then `git merge dev`.
2. `530b6f4` Cursor from Android's handle, lazy-load failure loop, second window overwriting (with unit tests).
3. `94b5a13` First tap in Add expense, focus after a tapped sheet (B-26), tab labels at 200 %, Tools search edge.
4. `ce1fd9f` e2e harness and stale tests.

## Left open

- The calculator suite's own failures (list above) and qa-budget-new's three: a next triage round.
- The owner questions above.

## Update: screens under screens are now out of reach (TalkBack question fixed)

One shared rule in `src/lib/modalLayer.ts`: while an overlay is open, everything behind the topmost one is `inert` and
`aria-hidden`. `Sheet` registers itself (and releases before focus returns, B-26); `ScreenHeader` registers its
`.screen`, which covers every full screen (about 20) with no per-screen code. A sheet over a screen: only the sheet is
live. A full screen leaves the tab bar live (tapping your own tab still resets); a sheet does not. The Undo bar and
the lock screen opt out with `data-keep-live`. Tests: `src/components/modalLayer.test.tsx`, e2e `SH-Y08b`.

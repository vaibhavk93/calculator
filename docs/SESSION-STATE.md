# Session state: resume here

Newest round first. **Rounds 4 to 29 (2 to 12 Nov 2026) are archived word for word in
`docs/history/SESSION-STATE-2026-11-02-to-11-12.md`.** When this file passes about 40 KB, move the oldest rounds there (or into a new
archive file) the same way, and keep this status table current.

## Handoff saved, R1/R2 split, audits, Phases 5 and 6 (2026-12-18)

**Start from `docs/HANDOFF-2026-12-18.md`** (designs R1 and R2, file locations, status table, how to continue).
**Done since the Phase 3/4 entry:** Phase 5 (recurring bills and bank messages, review fixes `73ca7ec`); the owner's answers to 110 review questions recorded and applied to the canvas; the canvas split: R1 canvas https://claude.ai/artifact/X1AciBN2AATCPfXRQ8oQbu (from `docs/budget/canvas/`), R2 canvas https://claude.ai/artifact/GWvWg6RgAd6h8wxdhCWvUd (copy in `docs/budget/canvas-r2/`); build items renamed Step <phase>.<n>; Home panel kept; bell badge fixed (`0c179a1`); six audits and `docs/budget/IMPROVEMENT-ROADMAP.md` (76 items plus backup by section; Phase 8 added to the build plan); Phase 6 Net worth screens done with review fixes (`28e7c7a`); Phase 7 in progress (7.1, 7.4 done).
**Owner decisions:** months are calendar months; keep the Home Needs attention panel; whole-app check only after all phases; backup must cover all modules with choosable sections (Step 8.8 and 8.16).
**Open:** finish Phase 7 (7.2, 7.3) and its review; then Phase 8A, the whole-app check and the phone test; 9 owner decisions at the end of the improvement roadmap; whether to push the branch to GitHub (not pushed).

## Phase 3 built, canvas reviews, decisions page (2026-12-16 to 17)

**Last prompts (owner):** run Prompts A and B on all flows; revert the pop-ups-to-pages change; list the 100 review questions with screen ids; highlight what Prompt B changed; continue with Phase 3; mark changed screens on the canvas.
**Done (branch `r1/phase1-data`):** R2-5 header colour (`250c61e`); Prompt A reviews of Flows 1 to 11 and Prompt B run B-2026-12-16-1 (25 items, 87 boards, canvas publish 34; `e15dc1c`); board ids and a marker on every changed board (`ec6f101`); Prompt C run C-2026-12-17-1 reverts the five pop-up-to-page boards (`2feac63`); decisions page with 110 questions (`1693af8`, https://claude.ai/artifact/8eEHbag5go2GDYiPYQPQY4); Phase 3 from Design R1: R3-3 notifications (`f359c54`), R3-1 Add expense (`184f2db`), R3-2 Home (`35208d9`), R3-4 Search (`91c0f83`), R3-5 Summary, category and entry pages (`5580e35`), review fixes for all 15 defects (`f996b9e`).
**Verified:** unit tests, build, smoke 82/82, budget 134/134, dayview, search, notifications, portfolio, paidwith, phase3, phase3b, qa-cross pass; screenshots looked at per item.
**Open:** the owner's answers to the 110 questions (they can change Phase 3 screens later); the app still has forms as pages while the canvas now shows five pop-ups (Q1 in the decisions page); the bell badge overlaps the bell at 200% font (R3-3); Home keeps the Needs attention panel the boards do not draw (D7) and the Add expense kind row also keeps Card bill and Transfer; qa-budget-new has about 25 old failures; untracked scratch folders docs/budget/canvas-lab*, canvas-live left by agents (not committed); canvas is over its file cap, so older versions of 103 boards live only in docs/budget/canvas-versions/.

## R2-1, R2-2 and the spec-gap fixes (2026-12-15 to 16)

**Last prompts (owner):** start R2-1, then R2-2; review whether the 20 default answers are right (UX and scalability); fix all 8 "change now" items; scale review steps by risk from R2-2 on.
**Done (branch `r1/phase1-data`, committed):** R2-4/R2-3 (`dda702f`), R2-1 FormPage with a pilot on the Day view note (`d90275b`), the spec-gap review (`docs/budget/reviews/2026-12-15-spec-gap-defaults.md`, `6fcc247`) and its 8 fixes (`e9f3ab4`), four e2e regressions (`f78854c`, tests only), R2-2 boxed inputs and every Budget form on FormPage in 4 batches plus review fixes (`504c75f` to `4f33b74`).
**Verified:** `npm run check` 4889+ tests; build; smoke 82/82; budget 134/134; portfolio, paidwith, dayview, qa-tools pass. Screenshots looked at for each batch (360 dark, 412 light, 200% font).
**Known broken before today (not regressions):** about 13 e2e suites (qa-budget-new 40 of 111, onboarding, calculator, notes-todo, import, rules, layout-contract, qa-notes-due, phase2, tools1/2, smsinbox IN19, shell SH-A09/A15/R07/Y-EDGE). They look for old buttons and copy.
**Open:** salary month (does a month ever start on payday?) is the owner's call; the F5-2 "Based on last month" copy no longer fits the median rule; canvas boards F8-2 and F1-4 still say 30 days; Add expense still has filled group panels around boxed inputs (R3-1 redesigns it); launcher shortcuts and notifications change tabs without the discard question; about 15 older screens are `role=dialog aria-modal` with the tab bar live.

## R1 Phase 1 (data and logic) finished (2026-12-15)

**Last prompts (owner):** build R1 in dependency order; use the default answer for all 20 spec gaps; start R1-8 to R1-11, then R1-4 and R1-5; limit token use; update the roadmap and plan Phase 2.
**Done (branch `r1/phase1-data`, all committed, no screens changed):** R1-1, R1-6, R1-7 (`0c8e0b8`), R1-2 and R1-3 (`603c069`), R1-8 to R1-11 (`2793911`), R1-4 and R1-5 (`86830ac`), owner's decisions on C4, C9, C11, C14 (`40ea204`). Design notes: `docs/budget/r1-phase1-design.md`, `r1-phase2-card-bills-design.md`, `r1-phase3-limits-notifications-design.md`, `r1-phase4-recurring-design.md`. Review of Flow 11: `docs/budget/reviews/2026-12-14-F11-net-worth.md`.
**Verified:** `npm run check` 192 files, 4824 tests, 2 expected fail; `npm run build` passes. Schema stays 4 (identity migration; new optional fields only). e2e not run; the T03 and T10 tests in `e2e/shell.test.mjs` were edited for the 6-second Undo and have not been run.
**Owner decisions:** Trash stays 7 days (C4); card names checked against each bank's page under R0-2, picker offers none until then (C9); four lead chips when adding a card (C11); fixed round-number chips (C14).
**In progress (2026-12-15):** R2-1 form shell (workflow, uncommitted until checked); a review of the 20 spec-gap defaults for user experience and scalability, result to `docs/budget/reviews/2026-12-15-spec-gap-defaults.md`. The owner asked for this review; any default it says to change goes back to the owner before code changes. The owner thought the 20 answers were on the canvas; checked 2026-12-15: they are not (only D1 to D9 are), the defaults came from the chat.
**Open:** if a schema 4 build is already on a phone (including Calc QA), bump to 5 with `MIGRATIONS[4] = (d) => d`; the owner's pick of review findings for Prompt B; Phase 2 plan is in `docs/budget/26-build-plan.md` (before Phase 3); Due and To-do lines still say "monthly" for a weekly bill until their screens are built.

## Canvas reopened in the owner's second account (2026-12-14)

**Last prompt (owner):** do you have access to the canvas from the other session; open those designs here.
**Done:** the old canvas (`87e3d818…` / `HnFrhiRBybyXzg96d6him8`) is not visible to this account. The local mirror (`docs/budget/canvas/`, v402) was published as a new Design canvas: **https://claude.ai/artifact/GWvWg6RgAd6h8wxdhCWvUd** (392 boards, same layout, notes and zones). Left out: the editor-drawn `Piece-igcq` line (no file in the mirror) and 9 old unlisted board files that were not on the canvas. Comment threads from the old canvas did not come across. Publish root used: a scratchpad copy of `docs/budget/canvas/` under `project/`; to republish, recreate that folder (see `docs/budget/28-handoff-2026-12-14.md` section 7). App code unchanged; `npm run check` passes (4546 tests).

## Handoff 2026-12-14 (end of day): resume from `docs/budget/28-handoff-2026-12-14.md`, section "Resume here"

Canvas v395. Add expense (Flow 2) and Add a card (Flow 6) approved and in their flows; Recurring extras tidied to the final design and still in To check with Net worth. Open: the Amount field change (owner has not said how), card names to verify on bank sites, build still at D1 only. Everything is mirrored in `docs/budget/canvas/`; nothing is committed in git.

## Handoff 2026-12-14: canvas saved and docs brought up to date

**Last prompts (owner):** save the designs so the work can continue on another account; update the handover file and every file that needs it. Before that, a long run of canvas comments (see `docs/budget/28-handoff-2026-12-14.md` section 5).
**Done (docs and canvas only, nothing in the app, nothing committed):** every board mirrored in `docs/budget/canvas/` with `canvas.json` and the generators in `docs/budget/canvas/_tools/`; handoff `docs/budget/28-handoff-2026-12-14.md` (where things live, decisions D1 to D9, status, how to move ahead, regenerate and publish); build plan sections 9 to 14; Net worth flow `27-net-worth-flow.md`; stale docs corrected (17, 19, 23, 25, 26). Canvas `https://claude.ai/code/artifact/87e3d818-26fa-4833-bda8-9ec790928313` (v370).
**State:** final: Flows 1 to 9, Close a card, Settings. To review: kind row and Money in on Add expense, the fixed-total sum, Edit a category, bank and card dropdowns, Recurring extras, Net worth (Flow 11). D1 to D9 decided. Four questions wait on the owner (accent pill, one-time reminders in Recurring, a tab row on Bank messages, debit/bank/wallet card pages).
**App change (first build step):** `CLOSE_AT` 0.8 to 0.75 (D1) in `src/lib/budget.ts`, test updated, 119 budget tests pass. `npm run check`: 2 date-dependent golden failures in `savingsDurationUnits.test.ts`, not related. **Not done:** the rest of the build (P1 onward); 200% font check; no phone render; card names for the dropdown unchecked; pre-commit hook decision and the real-app commit still pending.

## Flows 1 to 9 final; Flow 10 drawn; build plan written (2026-12-13)

**Last prompt (owner, canvas comment):** Flows 1 to 9 are final except the paused simple flow. Show what is pending as screens, add the remaining flows, compare every screen with the app's last build, put app-only features in a separate highlighted section, write a development plan for design-only features, and cover happy, error, corner and other cases so nothing breaks later.
**Done (canvas and docs only, nothing in the app):** Flow 10 on the canvas (`F10-1` to `F10-12`, dark and light: net worth with add, update and empty, bill pause and stop, edit card, reminders, backup, bank messages settings, money in). Docs: `docs/budget/25-design-vs-app.md` (parity, with evidence and what was not checked), `docs/budget/26-build-plan.md` (charter, nine owner decisions D1 to D9, phases P1 to P7, case matrix, risks). Also done earlier today: the messages flow rebuilt as 5 screens plus Learned payees (`24-add-from-messages.md`), the Flow 7 section rearranged by journey, calmer header colours (`F9-7`).
**Found in code:** net worth is a Home switch (built, undesigned); Auto-add mode exists and switches itself off after 2 of 10 undone; cards can only be deleted (no Closed); categories cannot be hidden or merged; repeating bills have no weekly option and end after N payments.
**Not done:** the owner's review of Flow 10 and D1 to D9; "mark for build"; a few unchecked screens (undo failed, month rollover, maths keys, duplicate warning); no 200% font pass; boards never rendered on a phone. Nothing is committed (the pre-commit hook question is still open).

## Design status and delta, 2026-12-13

**Last prompt (owner):** which screens of the earlier flows are complete and which are pending; finalize the designs; update the docs; add anything in the last build that the design lacks.
**Done (canvas and docs only):** `V2-Review-Status` board (70 screens: 48 final, 16 need a decision, 6 new); five app features drawn that were missing (Add from messages, capture explainer and blocked state, merchant rules, category edit, export); the written status and the gap in both directions: `docs/budget/23-design-status-and-delta.md`. Simple flow is separate: `21`, `22`.
**Not done:** 16 owner decisions; Portfolio, Ignore sheet, bill pause and stop, card close, income and refund choices still undrawn; no 200% font check; boards never rendered.

## Card bill flow designed on the canvas (2026-12-13)

**Last prompt (owner, canvas comment):** a card bill needs a "mark as paid", a reminder 3 days before the due date for each card, and no repeat once paid; check all screens and write the backlog against the last build.
**Done (canvas and docs only, nothing in the app):** boards `F6-5-Card-Bill`, `F6-6-Mark-Paid`, `F6-7-Bill-Paid` (dark and light) and "Upcoming bills" on `F6-1-Paid-With`. Full write-up, gaps, rules, architecture and backlog B1 to B14: `docs/budget/17-card-bill-flow.md`.
**Found in code:** the card-bill reminder rings 1 day before (`src/store/app.ts:539`), and marking it done records no payment.
**Not verified:** boards never rendered; reminders unproven on a phone.

## Add expense: calmer sheet (2026-12-09)

**Owner:** jerky when sections appear on tap; keep my state; do not show Cash/bank payments automatically.
**Done:** "Paid with", the account/card chooser, "Remember this merchant" and "Repeats" now live in the one "More options" accordion (closed on a new entry; open only when editing an entry that has them). A note no longer fills in how it was paid, only the category. The accordion opens by itself if Save needs a field inside it. e2e AC01 to AC03 (closed by default, nothing above moves, state kept after the category list); NT05/NT08 now expect no auto mode. Card bill still shows its card in the main form.
**Not done (canvas-only items in the same message, not in the app):** "paying this over months" and the "There is already a Pets" popup do not exist in the app. Highlighting an existing category when adding a duplicate, and the sub-category accordion, are open.

## Flow 1 "Start once, ever" built in the real app (2026-12-09)

**Last prompt (owner):** implement Flow 1: first-run Budget, optional monthly limit, add first expense, updated home, skip branch. Keep the data contract; no unrelated refactors.

**Done (uncommitted, on `dev`).** `FirstRun.tsx` (Getting started, read-failure state), `BudgetScreen.tsx` wiring, `settings.budgetStart` ('limit'|'skipped', sanitised, in backups), `OverallLimitSheet`/`ExpenseSheet` `onSaved`, double-save guard, `budget.css` outline. Screen map: `docs/budget/16-flow1-screen-map.md`.
**Verified:** 24 jsdom tests (`firstRun.test.tsx`); Budget e2e 131/131 including 10 new FR cases (360px, 200% font, light theme); real browser at 390px and 360px/200% font; mutation checks fail the targeted tests. Other e2e files assume nothing about a fresh Budget beyond smoke (updated to expect 'Getting started').
**Known:** two `savingsDurationUnits` golden tests fail on untouched HEAD (date-dependent), not from this work.
**Owner decisions:** see the screen map, "Product rules needing the owner".

## Budget Tracker design — the final version, flow by flow (2026-12-09)

**Last prompt (owner):** improve it further — infographics, animation, gaps; are all screens, bottom sheets and
pop-ups covered; lay it out as user flows with the explanatory material in its own section; the light components
sheet has two buttons both reading "Add"; make Add expense floating; use pills for category, sub-category, payment
mode, type of payment and bank, each with its own visible add button; themes, corner cases, error cases. Then,
mid-run: the "Needs a look" heading is smaller than the rows under it and there is no space between sections.

**Done.** Canvas v28, 109 boards: 55 new ones in nine flow rows (Start, Add, Home, Read, Limits, Cards, Automatic,
Repair, Themes) plus a six-board **Understand** section (flow map, 22 gaps found, pill system, motion spec, picture
kit, state matrix and tokens). Four deliberate rule changes in `docs/DESIGN-SYSTEM.md`: the `section` type step
(16/600 in `ink` — the owner's point, the old rule made headings smaller than their rows), all six
`--accent-field` values, new section 15 for pill groups and the floating action, and accent-filled controls taking
`--accent-edge`.

**Verified:** all 113 boards rendered and measured in a browser (0 overflow, 17 found and fixed); contrast computed
across six themes, every text pair ≥ 4.5:1 and every control edge ≥ 3:1.
**Not verified:** 200% font and 360px width on the new boards. **No app code was written** — everything owed is
listed on board U6 and in `docs/budget/15-final-version.md`.

Canvas: https://claude.ai/artifact/HnFrhiRBybyXzg96d6him8 · boards mirrored in `docs/budget/canvas/`

## Phase 2 fixes (2026-11-29, worktree agent)

| Fix | State |
|---|---|
| "Add to a list" sheet uses `PickerSelect`, not a native select; `architecture.test.ts` bans `<select>` in src | done, tested |
| Light Graphite/Marigold accent fills under 3:1: new `--accent-edge` token (darker accent in those two, the fill elsewhere) on "=", primary buttons, toggles, selected segments, ticked boxes; contrast test in `theme.test.ts` | done, tested |
| Paste/Copy keys touched edges at 200% font: portrait-only `min-width: max-content` + padding, icon keys fixed (landscape scientific left alone: it squeezed the sci keys) | done, looked at 360/412 screenshots |
| Saved message "View" opens the saved item; Back returns to the calculator (`cameFrom()` in ToolScreen); test in `handOffBack.test.tsx` | done, tested |
| `e2e/smoke.mjs`: scientific landscape wait 200 to 600 ms (it measured keys mid enter-animation, 43px vs 44px, a flake) | done |

Verified: check, build, smoke 82/82. Not pushed.

## Round 44 (2026-11-26, evening): resume after the laptop restart (IN PROGRESS)

**Last prompt (owner):** usage limit hit and laptop restarted; read everything, continue where it stopped, explain why
it takes so long, list what is pending.

**Found on resume:** nothing running, no uncommitted work, every Round 43 agent branch already merged into dev
(`worktree-agent-a8e650f` has 0 unmerged commits). `eval/evaluate-and-evolve` belongs to the other session: left alone.
No phone connected. dev is 140 commits ahead of origin/dev (not pushed: owner's rule).

| Stream | Who | State |
|---|---|---|
| Re-verify dev after restart (check, build, smoke) | qa-verifier agent | **pass** at 089b23c: check 175 files, 4474 + 2 expected-fail + 16 skipped; build clean (only the expected INEFFECTIVE_DYNAMIC_IMPORT notes for ToListSheet/SaveSheet, which stay in the first file on purpose); smoke 82/82; no servers left |
| TalkBack reaches the list behind ~20 overlay screens (R43 e2e triage owner question) | ui-builder agent, worktree | **merged into dev**: `src/lib/modalLayer.ts`, used by `Sheet` and `ScreenHeader` (all 17 full screens); only the topmost layer is live, the rest `inert` + `aria-hidden`; full screens leave the tab bar live (tab-tap reset); Undo bar and lock screen `data-keep-live`. Merged dev: check 176 files, 4479 + 2 + 16; build clean; smoke 82/82; budget 121/121; agent ran shell 287/287, qa-cross 44/44. Limit: a future full screen without `ScreenHeader` is not covered |
| Themes: Graphite / Marigold / Aurora (default), colours only; accent picker replaced; errors = warn + icon + words | workflow wf_831e202c, opus build + 3 reviewers + verifier + fix | **merged into dev** (`c516d94`, fixes `02649d6`): palettes in `theme.ts`, `Appearance.tsx` with Undo, old accents migrate (Citron/Violet to Graphite, Amber to Marigold, Sky to Aurora, none to Aurora) with a one-time note, contrast test over every pair in 3 themes x 2 modes (the 16 skipped "known gap" tests now pass, so skipped = 0), first paint from `FIRST_PAINT_KEY`. Not done: Android splash not built on a phone (pre-Android-12 still shows the old png); light Graphite/Marigold fills under 3:1 (accent-edge); Marigold dark error yellow is near its accent; per-theme fonts/radii/layout (a later decision); `ToListSheet` uses a native select (breaks the rule, separate fix) |
| Back from a "Use in" calculator returns to its source (stack, chains, Notes/Due hand-offs); 29 Feb stays 28 Feb, pinned by a test | same workflow | **merged into dev** (`9b45797`, fixes `8074912`): Tools group page handler order fixed, Add-to-list from a saved calculator in Due returns to Due. Not done: the "View" link after Saved still just switches tab |
| Verification of merged dev | main | check 180 files, 4511 + 2 expected-fail + 0 skipped; build clean; smoke 82/82; shell 287/287; qa-cross 44/44; qa-tools 168/168; budget 121/121. qa-notes-due has 12 stale failures that also fail on the base (N-002, 008, 009, 024, 030, 031, 038, 051, 052, 055, 080, 093, 104): to triage |
| Theme pick, Back from "Use in", 29 Feb | owner | **decided by main on the owner's delegation (2026-11-27)**: Aurora default, Back returns to source, 28 Feb kept. Owner may still ask for different layouts/fonts |

## Round 43 (2026-11-25): SMS review cards, full redesign exploration, owner's pending list (done, see Round 44)

**Last prompt (owner, summarised):** (1) improve SMS reading: categorisation and detail extraction; (2) when a message
lacks information, let the user pick (pills / dropdown on the card) rather than type, but still allow typing; swipe
right/left to approve/dismiss a transaction, short vibration if required fields are missing; research what other apps do;
(3) a text box that grows with long typed or dictated text still shows only one line at the top; (4) full design
exploration with freedom to rehaul: every happy/edge/error/empty case, user flows, QA of the designs, ~10 exploratory
themes -> best 3, each in dark and light; (5) owner's list: signing key IS backed up, Play App Signing later; move the real
Calc's data to the new build NOW; privacy policy, Play SMS declaration, Play release ON HOLD (personal use for now);
phone is free (wireless debugging on): weekly-backup second half, then clean up the phone; do everything that does not
need the owner: phase A (tests), polish, speed (lazy loading etc.). Save progress often (token limits).

| Stream | Who | State |
|---|---|---|
| Real Calc data move (`scripts/transfer-real-calc.sh`) | main session, phone | **done**: pulled to ~/Calc-transfer/2026-11-25_193235 (44 history, 15 cards, 4 reminders, 25 budget, 7 holdings), parseBackup on the new code gives the same counts, old debug Calc uninstalled, release 0.1.0-P1/code 100 installed, restored (Replace everything, driven by uiautomator labels, no data read), notifications allowed, transfer file removed from the phone (Mac copy kept) |
| Weekly backup 8-day step (Calc QA only, simulated by backdating the stored last-backup date, phone clock untouched) | main | **pass**: lastAutoBackupAt set 8 days back via run-as, QA opened, a new copy written within ~1 min (`vkcalc-auto-backup-2026-11-25 (1).json`, 6.8 KB). TESTING.md row 17 now passes in full |
| Phone clean-up (Lock Calc off in QA, test backup files removed, wireless debugging off LAST) | main | Lock Calc off in QA (opens with no prompt), locked test backup and the extra auto copy removed. Wireless debugging still on (needed for the text-box check); turn off at the end |
| A: T6 stale tests + parseNum hex refusal | agent a67f00d9, worktree | **merged into dev 2026-11-26** (tools1 23 -> 0 failing, 4 app bugs fixed; `docs/rounds/R43-tests.md`). Check 4337 + 2 expected-fail + 16 skipped. Owner question there: 29 Feb birthdays |
| Speed: E1/E2 budget memo+windowing, E3 lazy screens, E4 woff2, E6 dead code | agent a4fe3e5e, worktree | **merged into dev 2026-11-26** after a clean opus review; its 3 small findings fixed in `675b24a` (focus kept at a list's end, recent auto-added count ages out, doc: Save/Add-to-list sheets stay in the first file). Check 4339 + 2 + 16, build clean, smoke 82/82. **Still owed: phone Back on Budget/Tools/Due/Notes/Settings on the next QA build** |
| SMS parsing + categorisation improvements (on-device only) | agent ae77a621, worktree | **merged into dev 2026-11-26** (`7bf001f`; `docs/rounds/R43-sms.md`): fresh-set first run category 10/12, payee 14/14; reviewHints.ts gives the review card its pills (no UI yet). Check 4466 + 2 + 16, smoke 82/82. smsinbox first 29/31 (a UPI handle lost its initial: rahul.s read as Rahul); fixed in `9c66970` and merged: check 4467, smsinbox 31/31, import 51/51, rules 24/24, smoke 82/82. Checked: ordinary names stay people; only names with a shop word (fuel, dairy, grocery, travels) count as shops |
| shell / qa-cross / qa-tools e2e triage | worktree agent-ad9ebe47 | **merged into dev 2026-11-26** (`docs/rounds/R43-e2e-triage.md`): shell 36->0 of 286, qa-cross 24->0 of 44, qa-tools 5->0 of 163; 7 app bugs fixed (Android cursor handle T-303, lazy screen load error, Add expense first tap, focus after a tapped sheet B-26, tab labels at 200%, Tools search edge, second web window overwrite). Merged dev: check 4474 + 2 + 16, build clean, smoke 82/82, smsinbox 31/31, qa-cross 44/44. Owner questions: Back from a 'Use in' calculator (today goes to Tools); TalkBack can reach the list behind ~20 overlay screens (one shared fix) |
| Design QA of the 5 canvases | one opus agent | **done 2026-11-26** (`587fb22`, `docs/design/QA-2026-11-26.md`): 9 blockers, 59 should-fix. Theme ranking Aurora > Graphite > Marigold. **Canvas fixes held until the owner picks a theme**, so only the chosen direction is fixed (many findings are theme-specific) |
| Phone pass on Calc QA (OnePlus CPH2573, 2026-11-29, build from dev `b6755db`, installed over the QA copy only; real Calc untouched, still 25 Nov) | main, driven over adb + DevTools, screenshots from inside the WebView | **Back key (real KEYCODE_BACK): pass** on Tools (tool, group, Tools root, Calculate), Budget, Due, Notes, Settings: each goes to Calculate, app never closed. **Themes: pass** (Aurora dark bg #081020 accent #59E4F3, Aurora light accent #056190, Marigold light; Undo bar each change; QA's old Citron became Graphite as designed; QA left on Aurora dark). **Use in Back: pass** (Loan EMI > Use in another tool > Repayment schedule: Back lands on Loan EMI, inputs unchanged; Back again on the group). **Reminders:** test reminder fired on time twice (71 s and 105 s after scheduling, inexact window ~41 s) with the owner's swipe from recents, but the process was never killed (same pid from 19:03:08; the OnePlus keeps a swiped app cached, `am kill` refused on the just-left app), so **the OS-kills-the-process case is still unproven**. Needs a longer idle test. Note: the install over wireless debugging needed a tap on the phone's install prompt, and `scripts/build-android.sh` refuses to install when an emulator is also attached (installed with `adb -s <serial> install -r`) |
| Research: how other apps handle SMS transaction review | agent (web) | **done** (`docs/research/SMS-REVIEW-RESEARCH-2026-11-25.md`) |
| Redesign: 5 canvases (brief `docs/design/REDESIGN-BRIEF.md`, notes `docs/design/<area>.md`) | 5 design agents | published: themes https://claude.ai/artifact/BYCbJPrWJFneF2q7wiStvj, calc-tools https://claude.ai/artifact/DXa87mFSzQZw4ima8Nu8am, notes-settings https://claude.ai/artifact/6p6dfyaDyzcNwBZLXik9iq, money https://claude.ai/artifact/Gr1aR32k3s2Tkbt517XU21, sms-review https://claude.ai/artifact/F3VUgksJDGwoxvGKNVVNnz. Adversarial design QA (workflow wf_2f84ed69-926) cut by the usage limit, resumed 2026-11-26 09:50; confirmed findings go back to each canvas's agent |
| Text box shows one line | owner | dropped: it was another app |


**Reminder test on the OnePlus (Calc QA, 2026-11-25):** two test notifications set for 20:00 (one exact, one without the
exact permission). Both were shown by 20:03:25 (watcher polled every 10 s; nothing earlier), so about 3 min late. Calc QA's
process stayed alive throughout (it was not killed or swiped away), so this shows the phone batches even exact alarms
(dumpsys gave both a ~7.5 min window, `exactAllowReason=permission`) but does NOT yet answer the swiped-away case.
Real Calc (release): notifications allowed, reminders re-armed after the restore but with a 1 h window because
"Alarms and reminders" is not allowed. Calc QA now has notifications and exact alarms ON (owner/test); turn off after.
All agents hit the 5-hour usage limit at ~20:00 and were resumed at 23:51.

Held on purpose: the visual polish batch (V2-V6, I4, I5) waits for the owner to pick the redesign, so it is not built twice.

## Round 42b (2026-11-25): Round 41 phone pass on Calc QA (done)

**Release rebuilt after the lock fix (owner: "rebuild the signed release with the lock fix"), from `1368547`:**
`app-release.aab` 3.6 MB + `app-release.apk` 3.8 MB (18:03), 0.1.0-P1 / code 100, upload key cert SHA-256 5f72...45a9
(apksigner, jarsigner "jar verified"). Checked inside the files: `USE_BIOMETRIC` in the APK and AAB manifests; the
web code has "Too small to show" and the new lock message. Same version code as the Round 41 build, which was never
uploaded or installed, so it simply replaces it. Not installed anywhere.

**Last prompt:** "sure phone is available"; paused once, then "ready" for the last lock check. Phone pass complete except the 8-day weekly-backup step.

| TESTING.md row | Result on Calc QA (CPH2573, Android API 36) |
|---|---|
| 14 Lock Calc | **Bug found and fixed:** `USE_BIOMETRIC` was missing from the manifest, so Android refused the prompt (SecurityException) and Lock Calc could never turn on; the app wrongly said "the phone did not confirm it was you". Fixed in AndroidManifest.xml; `src/androidManifest.test.ts` fails without it; a prompt that cannot open now says "Couldn't open the phone's lock prompt" (appLock.ts 'error', Settings, LockScreen); AppLockPlugin logs the system's reason (tag CalcAppLock). After the fix: prompt opens (focus BiometricPrompt), owner confirmed, switch on. 10 s away: no lock (right). 65 s away: prompt opened at reopen and the owner's fingerprint passed it in 3 s (logcat 17:07:00-03), half-typed note survived. Cold start through the Due shortcut: locked at launch with the prompt up, Due opened only after the fingerprint. Prompt cancelled (Back key while the prompt had focus): "Calc is locked", Unlock, "Not unlocked. Tap Unlock to try again.", the app behind is inert (2/2) and fully covered (opaque). **Pass.** Note: on this phone the in-display sensor reads a resting finger within ~2 s, so a person testing Cancel must keep their hands off. Lock Calc is left ON in QA, and QA is left locked |
| 15 Hide in recents | pass: FLAG_SECURE on, kept after a cold start, off again when switched off (checked with dumpsys, no device screenshot). Left OFF |
| 16 Shortcuts | pass: all 3 registered; each opens its sheet/tab from closed and open app; Budget hidden -> Calculate + "Budget is turned off in Settings > Show in the app" (Budget switched back on) |
| 17 Weekly backup | first half pass: switch on, `vkcalc-auto-backup-2026-11-25.json` written within a minute of launch, "Last saved today". 8-day date jump not done (would change the owner's phone clock) |
| 18 Locked backup | pass: `vkcalc-backup-2026-11-25-locked.json` written; wrong passphrase refused in words; right one reaches Replace everything (cancelled, nothing restored). That test file is still in Download/Calc |

## Round 42 (2026-11-25): L8 finished (calculator paste, x² undo, tiny answers)

**Last prompt:** the IMPROVE-CALC prompt (`docs/prompts/IMPROVE-CALC.md`, untracked): take the highest-ranked open item and
finish it end to end. Owner: "mobile is free".

**Chosen:** EVOLUTION-PLAN 14c. L11 (backup size) was already done in `bd2e94f` and only marked open; now marked done.
L8's three open parts were each a wrong or lost number on the calculator, so L8 it was.

| Part | Before | Now |
|---|---|---|
| B-20 paste after typed digits | typed 12, paste 34 = 1234 | 12+34, notice "Added with a + in between" (same rule as pasting several lines). One Undo removes paste and + |
| History reuse after typed digits | 12 then reuse "81" = 1281; reuse "9*9" = 12(9*9) = 972 (implied multiplication) | 12+81, 12+(9*9), same notice. **Deliberate behaviour change** |
| x² | two undo steps (Undo left "9^"); on an empty line typed a lone "2" | one step; on an empty line nothing |
| B-24 tiny answers | 1/10^120 said "Too large to show"; 10^-95/3 was computed, then dropped from History on the next launch (115 decimals > the 110 the store accepted); History edit called it "Too large" | answer range 1e-100..1e100, "Too small to show" below; steps may reach 1e1000 (10^120/10^110 = 10^10 now works); store accepts 120 decimals (every answer the engine can give) |

Files: `engine/expression/{evaluate,types,input,index}.ts`, `store/app.ts` (`pressKeys`, `insertExpression`,
`reuseExpression`, `editHistoryExpression` uses `isPlainNumber`), `store/persistence.ts` (PLAIN_NUMBER decimals 120),
`features/calculator/{ScientificScreen.tsx,displayLogic.ts}`, `lib/format.ts` (comment), tests
`engine/expression/answerRange.test.ts`, `store/calcInputFixes.test.ts`, `e2e/calculator.test.mjs` CALC-131 (read the
result line: a lone number has no expression line by design, `displayLogic.ts:31`).

**Verified:** `npm run check` 4242 passed + 2 expected-fail + 16 skipped. The 14 new tests run against the old source:
10 fail, the 4 guards pass. `npm run build` clean. `smoke.mjs` 82/82 (twice). Calculator suite, old build vs new on the
same suite: 33 failing before, 28 and 31 after; fixed CALC-131, 195, 274; nothing new except clipboard cases CALC-180/212
in one run only, both passed on two reruns (known flaky). Screenshots looked at: paste notice at 360 px/200% dark and
412 px light, "Too small to show". **Phone (Calc QA only, installed 16:43):** paste 12 then 34 = "12 + 34" = 46 with the
notice, Undo = 12; 9 x² = 81, Undo = 9; x² on empty = nothing; 1/10^120 = "Too small to show". The test wrote "34" to the
phone's clipboard. Forward removed. Real Calc not touched.

**Not done / next:** the Round 41 phone pass (lock prompt, recents card, shortcuts, weekly backup file) now has a current
QA build on the phone but needs the owner at the phone for the fingerprint prompt. The real-Calc data transfer (Round 41)
is the owner's call and was not touched. Then EVOLUTION-PLAN 14b/T6 (the 23 tools1 failures, mostly stale tests) and 18-19.
Still open from L6: refuse `0x`/`0b`/`0o` in `parseNum` (lib/tool.ts) and drop the guard's radix check.

## Where things stand (2026-11-25, Round 41 in progress: the owner's Q1 to Q10)

**Last prompt:** "Let's solve all of the points from q 1 to q 10" (EVOLUTION-PLAN section 15). Taken as the go-ahead for
each decision, including the ones that need it (new screens/settings, data shape, native code, vite/vitest, docs moves).

**Round 41 so far:**
- Owner: key backed up; phone busy; merge the evaluation session and build; move the real Calc's data to the new build.
  Done: evaluation branch merged at `98530f9` (`6fbc9be`), property tests given a 60 s limit (timed out at 5 s). Unit
  4041 + 2 expected-fail + 16 skipped; smoke 82/82; layout 240/240; backup-lock, tap-after-typing, storage-banner pass.
  Release build signed with the upload key (cert SHA-256 5f72...45a9), APK 3.8 MB + AAB 3.6 MB, 0.1.0-P1 / code 100.
  `scripts/transfer-real-calc.sh` written and dry-run (no phone). **Waiting for the phone** to pull and move the data.
- Merged (`02b4414`) the small-bugs agent: lib/toolGuard.ts wraps every spec (registry): "0x10"-style boxes refused,
  money >= 1e15 is a plain error (was "Rs 6.67E+30" in 13 tools); junk in loan-presets amount, loan-compare fee, gratuity
  received named; pasted dates not divided (clipboard.ts maskDates, tape.ts). Each mutation-proved. TODO for whoever owns
  lib/tool.ts: refuse /^[-+]?0[xbo]/i in parseNum, then drop the guard's radix check.
- `89e7e91` outside-source checks (C9, src/engine/outsideSources.test.ts): prepayment, FD, RD, SWP, gratuity agree;
  **EPF interest fixed** to EPF Scheme para 42 (credit earns from next month, year rounded): 4 tests fail without it.
  Unit 4226 + 2 expected-fail + 16 skipped. Smoke 82/82, layout 240/240, backup-lock pass.
- tools1: 23 of 461 failing now, against 25 at both `719a7c4` and `59c82fc` (same suite, side by side): no new
  failure, two fixed (CALC paste/hex cases). The 23 are older and mostly stale tests (e.g. rate-change parses
  "22 years" expecting a months part; discount's "combined" now includes the flat amount). To triage (EVOLUTION-PLAN T6).
- Built after all merges: release APK 3.8 MB + AAB 3.6 MB (upload key), Calc QA APK 6.0 MB.
- Agent worktrees removed. `.claude/worktrees/eval-baseline` and `evaluation` belong to the other session: left alone.
- Q8 done: 10 agent worktrees removed (only file-mode changes, 0 unmerged commits) and their branches deleted; stale /tmp
  worktrees pruned. `.claude/worktrees/evaluation` KEPT: branch `eval/evaluate-and-evolve` has 19 commits not on dev.
- Q7 done (`6193119`): 29 finished docs moved to `docs/history/` with every link updated; `docs/history/README.md`.
- Q2/Q3/Q10 done (`bd2e94f`): locked backups (AES-GCM, PBKDF2 600k), weekly automatic copy keeping 3 (phone only),
  warning before restoring a newer backup, size checked before reading. `e2e/backup-lock.test.mjs` 19 checks x2 pass.
- Q1: upload key made at `~/.calc-signing/` (outside the repo); `build.gradle` signs release from it;
  `scripts/build-android.sh release` makes a signed .aab. Owner must back up the key (docs/BUILD-ANDROID.md section 6).
- Q4: Settings > Privacy (phone only): Lock Calc (system fingerprint/screen-lock prompt, relock after 1 min away) and
  Hide Calc in recent apps (FLAG_SECURE). Native `AppLockPlugin.java`, no new library.
- Q9: launcher shortcuts Add expense / New note / Due (dynamic, MainActivity), read via @capacitor/app.
- Q6 done (`5916ebc`): vite 8.3.8, vitest 5.1.0, plugin-react 6.3.0; Node 22.12+ needed. Unit 3973 + 2 expected-fail + 16 skipped; build 904 KB main chunk (was 884); `npm audit --omit=dev` 0. Smoke 82/82, layout 240/240, six other suites pass on it.
- Q5: measured and closed, not built: 20,000-entry save 9 ms (Mac), 26-29 ms at CPU x4-x6. Numbers in EVOLUTION-PLAN Q5.
- Browser after Round 41: smoke 82/82, layout-contract 240/240, storage-banner, backup-lock, privacy-shortcuts all pass.
  qa-cross 24/44 failing, the SAME 24 case ids as at `719a7c4` (run side by side in a throwaway worktree).
- Phone checklist rows 14-18 added to docs/TESTING.md for the new native parts.
- **None of Round 41 is on the phone** (the phone is not free). Needs a phone pass: lock prompt, recents card, shortcuts,
  weekly backup file in Download/Calc.

## Where things stand at the end of Round 40 (2026-11-24)

**Last prompt:** the EVOLVE-EVERYTHING prompt (whole-app audit, ranked plan, then build). Owner, mid-session: "keep saving
progress for token limit reaching case" -> commit small, update this file and `docs/EVOLUTION-PLAN.md` after each batch.

**Resume here:** read `docs/EVOLUTION-PLAN.md` section 14 (ranked list) and take the next open item. Section 15 holds the
decisions waiting for the owner.

| Area | State |
|---|---|
| Branch | `dev`, 44 commits ahead of `origin/dev` (26 from Round 40). **Nothing pushed.** |
| Unit tests | `npm run check`: 3936 passed, 16 skipped |
| Browser | `smoke.mjs` 82/82. `layout-contract` 240/240. `tool-hero` 1105/1105. `notes-todo` 48/48. `qa-tools` 5 of 163 failing (was 67), each classified in EVOLUTION-PLAN T5. `qa-budget-new` B-02 41/41. Calculator suite 33/282 failing, unchanged in count; the moving ids are clipboard cases (flaky). New: `storage-banner`, `tap-after-typing`, `select-all` (all pass) |
| Calc QA on the phone | Build `085cb65` (Round 36). **None of Round 40 is on the phone.** |
| Real Calc on the phone | Old build `9745d62`. Cannot be updated until there is a release key: EVOLUTION-PLAN Q1 |
| Phone setting | Wireless debugging was left on (Round 35). Turn off when done |
| Plan | `docs/EVOLUTION-PLAN.md`: ranked list (section 14), 10 owner decisions (section 15) |
| Left running, not mine | A Gradle 8.2 daemon and a Kotlin daemon on JDK 17 (the one this round started, JDK 21, was stopped) |

## Round 40 (2026-11-24): whole-app audit and the evolution plan

**Owner's prompt:** the EVOLVE-EVERYTHING prompt (pasted). Part 1 = audit + `docs/EVOLUTION-PLAN.md`; Part 2 = build what
needs no decision; Part 3 = decisions.

**Audit inputs:** baseline `npm run check` 3874/16, build clean (884 KB chunk). Six subagent reports (docs drift, copy and
units, front-end, two screenshot reviews, tax against primary sources) plus my own reads of storage, Android, privacy, the
Due total. Every subagent claim used in the plan was checked against a file, a screenshot or a test first.

**Built so far (each with a test that fails without it):**
- D1/D2 storage failures shown: `components/StorageBanner.tsx`, `storageProblem` on the store (never saved), set in
  `store/boot.ts`. 5 unit tests in `boot.test.ts`. Browser: `e2e/storage-banner.test.mjs`.
- `lib/storage.ts`: a refused browser write now throws instead of silently landing in memory (3 tests, `storage.test.ts`).
- C1 advance tax interest rounded down to Rs 100 (Rules 2026 r.269(c)): `engine/tax/advanceTax.ts`, pinned in
  `engine/tax/primarySources.test.ts` (19 tests citing Gazette pages, written by the engine-builder agent).
- D3 backup nudge and Budget tour pointed at "Settings > Your data", which does not exist; now "Backup and export".

- Calculator layout: the display may now shrink (never grow) and the keypad keeps its rows' minimum; when even that does
  not fit (200% font + banner) the calculator scrolls instead of drawing keys under the tab bar. Normal screens are
  pixel-identical before and after (14 calculator shots compared with `cmp`; only the nudge text differs).

**Verified:** `npm run check` green; `smoke.mjs` 82/82; `layout-contract calculate` 24/24; `storage-banner` all pass;
screenshots looked at (damaged 100%/200%, save-failed).

**Commits:** `04bb5e1` plan, `b2582c6` tax rounding, `b317f64` nudge text, then the storage banner.

- C2 Due total: only money owed counts (EMI, bills, tax due; not a SIP's future value). Rows: "Mark paid" only for money
  owed, otherwise "Done"; a projection shows its own words ("Future value: ...") instead of a bare amount.
  Verified: duePayment.test.ts (fails without the fix), reminders-lists all pass, notes-todo 45/48 (N36/N39/N45 known),
  smoke 82/82, screenshots due-dark/light-360.
- Test triage report (qa-verifier) folded into EVOLUTION-PLAN section 8 (next step).

- L1 lost tap after typing: the last-typed field's hint now stays open until another text field is focused
  (`keepHintOpen` in ToolScreen, `[data-hint]` in tools.css). `e2e/tap-after-typing.test.mjs` fails without it at all 3 sizes.
  smoke 82/82, layout-contract 240/240.
- Triage folded into EVOLUTION-PLAN section 8 (T1, T5, T6 and the L-items).

- Batch: L3 "Saved to Notes" + Undo (was "Saved. Undo Undo"); I2 `dueWords` (Notes list + notifications no longer say
  "Due 1 day overdue"); L2 the add-expense sheet says which card was taken off when the mode changes (PM18 now a real
  check); L4 a card from a calculator that no longer exists opens a plain screen instead of nothing (N36). N43 made to
  wait for the state (it failed at HEAD without my changes too: timing, as the triage said). notes-todo 46/48 -> N45 only
  (a test whose title and assert disagree) + N43 fixed. smoke 82/82.

- I1 backup reminder: no longer a snackbar over the keypad (it covered "=" at 412 px and a fifth of any screen at 200%).
  Now a line at the top of every tab except Calculate (store `launchNotice`, rendered by StorageBanner), with Close; the
  once-per-14-days rule is unchanged. R03 updated. Calculator: display min-height min(7.5rem, 26dvh) so it never
  collapses; screenshots at 360/412/200% match the originals except where the snackbar used to cover keys.

- C4 example values: 23 assumption fields flagged at their source (`ex()` in invest.ts, the shared loan `rateField`, and
  inline in savings/gold/everyday). `exampleNote()` in lib/tool.ts: "Uses example values for X, not a forecast. Change it
  above to your own." (or "under More options" only when they all are there). rates.test.ts pins the list (fails without);
  phase3 and qa-tools T-114 updated (EMI now has an example field; T-114 uses Percentage as the no-example tool).

- C3 capital gains: the unused basic exemption (Act 2025 s.196(2), 197(2), 198(3)) now comes off the gain when the person
  gives their other income (new optional fields `cgOther`, `regime`, `age` on capital-gains; ids added, none changed).
  Blank = exactly the old answer. Engine tests + spec tests fail without it. Screenshots looked at (100%/200%).

- A1 answer bar: invisible (space kept, so nothing moves) while a text box in the form has focus. BAR01 fails without it.
  answerbar 7/7, tool-hero 1105/1105, smoke 82/82.

- A2 end-aligned pickers (Settings and anywhere `.pick--end` is used) no longer shrink to one word at 200% font.
  layout-contract 240/240, smoke 82/82, screenshot pick-200 looked at.

- CLAUDE.md: a "Start here (five minutes)" block; the false lines fixed (expressions never logged to storage; reminders
  at the Settings time, not 9:00 only; the QA copy does run current builds); the real hook path named.

- N2: Android version comes from `package.json` (versionCode = MAJOR*10000+MINOR*100+PATCH). Verified by building the QA
  APK offline (`./gradlew :app:assembleQa --offline`, JDK 21 from ~/.local/jdks): aapt reports versionCode 100,
  versionName 0.1.0-P1. Not installed on the phone (needs the owner). Code 100 > the phone's 1, so updates still work.

- L7: Save with a reminder but no date now says "Pick a date, or turn the reminder off" (was: nothing). N45 test fixed to
  the app's real behaviour (search clears when you leave Notes). notes-todo 48/48, reminders-lists all pass, smoke 82/82.

- L5: Spending summary at 200% font: "₹9,99,99,999.99 100%" no longer runs off the screen (the % may drop a line; money
  never breaks). qa-budget-new B-02 41/41. Screenshot sum200 looked at.

- C6: tax results say "a year" (income tax both regimes, in-hand salary's tax line, 44ADA in plain words). C5 left:
  the C4 note covers it, and the headlines are golden-pinned by label for old saved cards.

- C8: a missing box is always named by its on-screen label (`errorText`, one place for every calculator). C7: durations
  and counts use the shared helpers ("20 years 5 months", "1 day"). tools1 date cases updated (one pinned "1 days").
  T1-DATE-age-leap-birthday fails before and after (pre-existing, triage UNSURE). smoke 82/82.

- L12 (new, found fixing the harness): typing over a select-all gave the wrong number ("12" -> 21; "7" -> 127). Fixed in
  Display (ignore cursor reports while a lone number hides the line) and useKeyboard (Ctrl/Cmd+A selects the expression).
  `e2e/select-all.test.mjs`. Calculator suite: 33 failing vs the triage's run; diffed by id: the 4 "new" ones are 3
  clipboard cases that pass alone (flaky, as classified) and CALC-307 (100 key presses in 6 s), which fails the same at
  `5750fc2` in a throwaway worktree: this machine, not a regression.
- Harness: `noBad` (52 cases never tested), ControlOrMeta+a, `setRows` null rows, stale T-050/091/115/118/052.
  **qa-tools 67 -> 5 failing**, each classified in EVOLUTION-PLAN T5.

- L9 loan compare: "Its yearly rate with fee" is now nominal like the offers typed in (fee-free 8.5% reads 8.5%, was
  8.84%). Engine tests + tools1 T1-MATH-loan-compare (independent recomputation) pass; it failed before.
- E1 measured: summarise 0.8 ms / monthFlow 0.5 ms at 20,000 entries on the Mac. Not worth memo code.

- V1 History: hairline rows in both themes. Calculator suite 33 failing, same as before; the ids that moved are all
  clipboard/paste cases that flip run to run (triaged flaky). smoke 82/82. Screenshots history-dark/light-360 looked at.

- L10: Calculate's "Calc" label is now its h1 (pixel-identical); QX-A05 passes.

- D6: data on the phone written by a NEWER Calc opens read-only with a banner and is never written back (a save would
  have dropped what this version does not know). Restoring a newer BACKUP is unchanged (earlier deliberate choice,
  QA-D2/N-173): raised as Q10. smoke 82/82, storage-banner all pass.

- E6: `features/placeholders/ComingSoon.tsx` removed (imported nowhere).

**Round 40 ends here.** Next session, in order: EVOLUTION-PLAN rank 18 (V5 one-line titles, V6 tax answer first), 22
(design polish batch), T5 rest (qa-cross colour-mix parser, Recents scroller cases), E6 rest, then whatever the owner
answers in section 15 (Q1 release key and Q2 automatic backup are the two that matter most).

## Round 39 (2026-11-24): the two doc problems found in Round 38, fixed

**Owner's prompt:** "fix the two things you found".

1. **`e2e/smoke.mjs` is not stale.** It was repaired in `3d492dd` (18–19 Nov) and passed 82/82 three times today, but CLAUDE.md
   and ten other docs still said "stale, taps removed buttons", and four of them told readers not to trust it. Corrected in
   CLAUDE.md, TESTING.md (which now also says what the smoke run does not reach), REVIEW-FLOWS, FEATURES, E2E-STATUS item 10,
   the FABLE-TEST-EVERYTHING prompt, and marked "was stale when written" in the dated plans (BUDGET-PLAN, ROADMAP,
   IMPROVEMENT-PLAN, NOTES-TODO-PLAN). Left as history: `history/CALC-AUDIT-2026-11-05.md` and the 2026-11-11 run record in E2E-STATUS.
2. **This file was 106 KB.** Rounds 4 to 29 moved word for word to `docs/history/SESSION-STATE-2026-11-02-to-11-12.md`
   (checked line by line: no original line lost). This file is now about 24 KB, with the status table CLAUDE.md asks for at the top.
   The three docs that pointed at old rounds (THE-PLAN B11, TEST-REPORT-tools1, FABLE-5-2-IMPROVE) now point at the archive.

**Found, not touched:** `git worktree list` shows 10 agent worktrees under `.claude/worktrees/` and 4 stale ones in `/tmp`
(marked prunable). They are earlier agents' copies; whether to remove them is the owner's call.

## Round 38 (2026-11-24): a prompt to evolve the whole app

**Owner's prompt:** "Write a prompt for evolving the Calculator app in terms of everything: a bit front end, a bit functionality, a bit
design, or something else, and whatever I missed."

Wrote `docs/prompts/EVOLVE-EVERYTHING.md`. It complements `FABLE-5-2-IMPROVE.md` (which fixes what exists) by asking a new session
to audit 13 areas (correctness, data safety, flows, interaction and copy, visual design, accessibility, front-end engineering, tests,
Android, privacy, release readiness, how AI sessions work on the repo, and "anything else"), write `docs/EVOLUTION-PLAN.md`, build what
needs no decision, and bring the rest to the owner. It carries this week's lessons (lost debug key, known-failure lists as claims,
tests that encode bugs, mutation-checking fixes, QA-only phone rules) and the ruled-out list from THE-PLAN section 9.

**Found while writing it, not fixed:** `CLAUDE.md` still calls `e2e/smoke.mjs` stale ("still taps removed buttons"), but it passed
82/82 several times this session. `docs/SESSION-STATE.md` is over 90 KB.

## Round 37 (2026-11-24): Trash really empties, and the January rate refresh is planned

**Owner's prompt:** "do 2 and 3" (P2 item 5, P1 item 4).

**Trash (P2 item 5).** The browser tests N20/N21/N22 were right: a card deleted 8 days ago was still in storage. Cause: the
store dropped old Trash **in memory** as it started, but `bootStore` only saves on a change after start, so storage and the
next backup kept the purged items until something else changed. And the purge never ran again while the app stayed open
(Android keeps it open for days). Fix:
- `purgeTrash(data, now)` in `store/app.ts`: the one rule (cards, their reminders, budget entries, holdings; 7 days or more).
  Used by `createAppStore` at start and by a new `purgeTrash()` action.
- `store/boot.ts`: saves straight away when the start purge removed something, **only when the load succeeded** (B-01:
  a failed load is never written). Coming back to the front runs `purgeTrash()`; the subscriber saves it.
- Phone notifications already follow the in-memory reminders, so a purged card's alarm was already cancelled.
- `src/store/trashPurge.test.ts`, 6 tests (jsdom for the resume case). Mutation-checked: removing the two boot lines fails 2.
- Browser: N20/N21/N22 pass; `notes-todo` 44/48. The 4 left are N36, N43, N45 (known) and **N39, a stale test**: it expects
  "Saved to Notes", which `3d492dd` (18–19 Nov) changed to "Saved". Not touched today.

**Rates (P1 item 4).** Nothing to change in the numbers yet: Jan–Mar 2027 is announced ~30 Dec. Findings:
- From 1 Jan the app already says "These rates may have changed since 6 Nov 2026. Check the official source." under each
  affected result (`lib/ratesFresh.ts`). Nothing breaks, nothing claims to be current.
- All 71 calculators scanned: the 21 that read any rate pack all carry an expiry stamp. No gap.
- **Fixed:** PPF typed "31 Dec 2026" and the OM number as literals in three places (`features/tools/invest.ts`), so a
  refresh of `rates.ts` would have left PPF saying the old date. Now it reads `OFFICIAL_TO` / `PPF.rateSource`.
- **Wrote the refresh checklist** in `docs/DATA-FRESHNESS.md`, and replaced that doc's staleness table, which described a
  Budget-specific message and a "Check for updates" banner that were never built.

**Verified:** check 3874 passed / 16 skipped; build clean; `smoke.mjs` 82/82; N20–22 pass. Preview server stopped.
Not on the phone (no phone-visible change except Trash timing).

**⚠ Next for rates:** on or after ~30 Dec 2026, run the checklist. A reminder for that day is worth setting.

## Round 36 (2026-11-24): the three UI finds from Round 35, fixed at app level

**Owner's prompt:** "yes, fix 1–3".

| Find | Root cause and fix |
|---|---|
| 1. Confirm button text spilling out of its border | **`.btn` had a fixed `height: 48px`**, so ANY wrapped label spilled — not just this one. `forms.css` and `budget.css` had each already patched it for their own buttons. Now `.btn` is `min-height: 48px` with 6px vertical padding, and `.confirm__actions` wraps (each button grows to fill its row). Affects all four confirms (Backup, History clear, Trash, To-do clear done). `.import__acts .btn` kept at 44px via `min-height`. Label shortened to "Back up this phone first". |
| 2. "Restored 1 calculations" | `plural()` moved from `features/budget/ReviewKit.tsx` to `lib/format.ts` (ReviewKit re-exports it) so store, tools and settings share it. Fixed every count that can be 1: restore message, "Cleared N calculations" undo, Tools search placeholder + group tile + its label, tape paste offer (2 places), tour step count, Import group label + club help, and the worked-formula lines in loans (3), SIP-quarterly months, 234B months. |
| 3. Export hint undersold the backup | Now "Budget, notes, reminders, history and settings in one file". |

**Verified:** check 3867 passed / 16 skipped (one test asserted "Cleared 1 calculations" and was corrected; a `plural` test
added). Build clean. `smoke.mjs` 82/82, twice. Browser screenshots of the restore confirm at 360px and 390px (no button
spills, Replace everything gets its own full row) and at 200% font (buttons grow to 56px, none spill); the History clear
confirm checked in the smoke shots. Preview server stopped.

**On the phone:** installed on Calc QA 20:36 (owner: "yes, install it on the phone"), build `085cb65`; the phone's APK hash matches the built file, the data file is in place.

**Checked on the phone** (owner: "check it on the phone"), Calc QA via DevTools + the real picker:
- Export hint reads "Budget, notes, reminders, history and settings in one file" (two lines).
- Restore confirm: Cancel (102px) and "Back up this phone first" (218px) share a row, Replace everything has its own full
  row (328px); all 48px tall, no label spills its border.
- Replace everything → "Restored 1 calculation, 0 notes and lists, 0 reminders and 3 budget entries."
- Stored data after restore is identical to the backup file. (Before it, only `input`, the line on the calculator display,
  differed; the restore reset that and nothing else.)
- The picker opened straight in Download → Calc this time: Android remembers the last folder, so find 5 of Round 35
  (opens on an empty "Recent") only bites the first restore.

## Round 35 (2026-11-24): export and restore proved on the phone, through the real file picker

**Owner's prompts:** "do the export and restore test on the phone", "off the call, go ahead", "do testing on QA build".
Calc QA only (`com.vaibhavkumawat.vkcalc.qa`, build `5d3d216`). The real Calc was not touched.

| Step | Result |
|---|---|
| Fingerprint of stored data before (counts + sha256 of the JSON, nothing readable printed) | `fabd8326…`: 1 calculation, 3 expenses, 10 categories, 11 inbox, 12 smsSeen, 2 learned |
| Settings → Backup and export → **Export a backup** (first time: "Create folder and save") | "Backup saved to Download/Calc/vkcalc-backup-2026-11-24.json", file on the phone, 6,712 bytes |
| Exported file vs stored data, deep compare | Identical except `settings.lastBackupAt`, which the app sets after writing (expected) |
| Typed 7 + 8 = | History 1 → 2 |
| **Restore from a backup** → Android picker (DocumentsUI) → Download → Calc → the file | Picker opened on "Recent" with **no items**; the file is found only by going to Download → Calc |
| Confirm → **Replace everything** | "Restored 1 calculations, 0 notes and lists, 0 reminders and 3 budget entries." |
| Stored data vs the backup file, deep compare | **No differences.** Hash back to `fabd8326…`, the 7 + 8 gone |
| Force-stop and reopen | Same hash, same counts |

**P2 item 6 is closed**: the data half (Rounds 33–34) and the phone half (this round).

**Found on the way (not fixed, all small, none loses data):**
1. **Confirm buttons overflow at normal font size.** "Save a backup of this phone first" wraps to four lines and spills
   above and below its own border (`.confirm__actions`, `src/styles/global.css:653`). Three buttons do not fit one row on a
   phone. Check every other `.confirm` with three actions when fixing.
2. **"Restored 1 calculations"**: no singular. Same pattern likely in other count messages.
3. **The Export hint undersells it**: "History and settings, as one file you keep" — the file also holds budget, notes,
   reminders, inbox and portfolio. Someone deciding whether to back up their budget would think it is not included.
4. After a restore, "last backup" goes back to the time stored in the file. Arguable; noted, not a bug.
5. The picker opens on "Recent", which is empty, so the person has to know to go to Download → Calc. The success message
   does name the folder.

**Left as found:** port forward removed, `ui.xml` deleted from the phone, screenshots and data copies deleted. The backup
file stays in Download/Calc on the phone (QA data). **Wireless debugging is still on.** Driver scripts (throwaway) are in
the session scratchpad; the picker is driven with `uiautomator dump` + `input tap`, only after checking DocumentsUI is in front.

## Round 34 (2026-11-24): the backup round trip is now a permanent test

**Owner's prompt:** "Check what we were doing and accordingly continue." Picked up Round 33's item 3, the one that needs no phone.

**Added `src/store/backupRoundTrip.test.ts` (23 tests).** One fixture fills every field of every persisted type (settings,
history, cards, tape lines, reminders, payments, ignore rules, budget, categories, instruments, expenses, edits, recurring,
rules, inbox, learned, payee kinds, auto-log, holdings, values, drafts), optional fields included. It goes through
`buildBackup` → `parseBackup` → `restore` → storage → `loadPersisted` and must come back equal. A second block reads the
21 interfaces from source (`?raw` imports, since the layering gate rules out `node:fs` in `store/`) and fails when a declared
field is missing from the fixture. **A field added later breaks this test until it is covered.**

**Proved it bites:** deleting the `refKey` line from `sanitizeInbox` made both round-trip tests fail on exactly that field.

**No sanitiser bugs found.** The first runs showed differences, but every one was my fixture breaking a rule the app itself keeps:
income and card-bill entries have no payment mode (`store/app.ts:444`), inbox / auto-log / smsSeen ids are message
fingerprints, `notSpend` only on a rejected item, `direction` only stored when `'in'`, `leads` biggest first with
`leadDays` = the biggest. The fixture now holds exactly what the app writes.

**Verified:** `npm run check` 3866 passed / 16 skipped (was 3842). No UI change, so no browser pass needed.

**⚠ Still open from Round 33 (both need the phone):**
1. ~~Calc QA on the old build~~ **Done (owner: "install today's build on the phone").** Round 33's note was wrong: the APK at
   `android/app/build/outputs/apk/qa/app-qa.apk` WAS the old build (same sha256 as the one installed), because building
   `9745d62` had overwritten it. Rebuilt with `scripts/build-android.sh qa install` from `5d3d216`, installed 20:13; the
   phone's APK hash now matches the new file, and `CapacitorStorage.xml` (12,021 bytes) is still in place.
   **⚠ Remember:** before installing a "kept" APK, compare its hash with what is on the phone, or just rebuild.
2. The on-phone Export a backup → Restore from a backup file-picker step has never run.
3. Wireless debugging is still on on the phone. Turn it off when done.
The real Calc is still left alone (debug key lost, see Round 32).

## Round 33 (2026-11-24): the backup round trip is lossless, proved with real old-build data

**Owner's prompt:** "Yes, do the round trip". **Stopped early: the owner's usage limit was reached.**

**Result: 0 diffs.** The owner's REAL Calc QA data, captured off the phone from the old build
(`CapacitorStorage.xml`, schema 3), was wrapped by `buildBackup`, fed through today's `parseBackup` and
`restore()`, and snapshotted. Every field came back identical: 10 categories, 2 expenses, 11 inbox items,
12 smsSeen fingerprints, 2 learned payees, 1 history entry, settings, memory, input. Nothing reset, nothing
dropped. The optional fields absent from the old data (`portfolio`, `drafts`, `recurring`, `rules`,
`overallByMonth`, `payeeKinds`, `autoLog`) stayed absent rather than being invented.

**Why the risk was lower than the P2 item assumed:** between `9745d62` (the build the owner's real app runs)
and today, **nothing in `src/store/` or `src/engine/` changed at all** — only UI files, plus one test. The
persisted shape is byte-identical between the two builds. The P2 worry ("fields were added daily this week")
is real in general, but not between these two particular builds.

**⚠ Left undone, pick up here:**
1. **Calc QA is running the OLD build (`9745d62`) right now**, not today's. It was installed to produce an
   authentic old backup. Today's APK is still at `android/app/build/outputs/apk/qa/app-qa.apk` — one
   `adb install -r` puts it back (both are signed with today's key, so data survives).
2. **The UI half was never run**: tapping "Export a backup" on the phone and restoring that file through
   "Restore from a backup". The data half is proved; the file-picker half is not. The owner picked up their
   phone mid-test (another app came to the front), so driving it stopped there — correctly.
3. **No permanent test was written.** The round trip above ran as a throwaway script. The guard worth having:
   a fixture holding EVERY persisted field with non-default values, round-tripped and asserted equal, plus a
   source-level check that every key declared in `PersistedData` and `BudgetData` appears in that fixture, so
   a newly added field fails the test until it is covered. That is what would actually close P2 item 6.


## Round 32 (2026-11-24): the build is on the phone, and the real app can no longer be updated from this Mac

**Owner's prompts:** "Phone build", "wireless debugging activated", "install it once the build finishes".

**Calc QA is running today's build on the OnePlus and B-23 is fixed on a real keyboard.** Full write-up:
`docs/PHONE-TEST-2026-11-24.md`. Typing `-500` keeps the minus, shows the hint, refuses the save and puts focus
back; `1e5` likewise; `500` saves. Before the fix the first two saved silently as ₹500 and ₹15.

**The machine had no toolchain.** No Java, no Android SDK, no adb, no Zscaler trust list — `~/.local` had been
recreated that morning. All reinstalled per `docs/BUILD-ANDROID.md` section 1 (Temurin 21.0.13.1, platform 36,
build-tools 36.0.0, platform-tools 37.0.3). First Gradle build 4m 18s.

**⚠ The finding that matters: the debug signing key is gone.** `~/.android/debug.keystore` was recreated by
today's build. Both apps on the phone are signed by the OLD key (`signatures:[19b4b24a]`, the same for both), so:

- **Calc QA** failed with `INSTALL_FAILED_UPDATE_INCOMPATIBLE`; uninstalled and installed fresh (its data was
  copied off first and pushed back, see below).
- **The real Calc cannot be updated from this Mac at all, by any future build.** The only routes are recovering
  the original keystore or uninstalling, which destroys the real budget data unless it is carried across by hand.

**Decided with the owner: leave the real Calc alone** until the back-up-and-restore round trip is proved on QA.
That is P2 item 6 in `docs/history/E2E-STATUS-2026-11-11.md`, open precisely because that round trip was never tested.
It has stopped being a nice-to-have: it is now the gate on the owner's real app ever getting a fix again.

**A route that works, proved today.** Both builds are `DEBUGGABLE`, so `run-as` reads and writes their own data
without root. QA's 11,734-byte `CapacitorStorage.xml` was copied off, the app reinstalled, the file pushed back
before first launch, and everything came through — "7 to review", ₹1,090 spent, both entries, nothing reset.
Commands in `docs/PHONE-TEST-2026-11-24.md` section 2.

**⚠ Remember:** a debug keystore is not a throwaway. It is the only thing that lets a debug-signed app on a phone
be updated. If this Mac is ever rebuilt again, copy `~/.android/debug.keystore` off it first.

**Left as found:** the ₹500 test entry was deleted (budget back to ₹1,090, 2 entries). Port forward removed.
Wireless debugging is still on on the phone and this Mac is paired with it — turn it off when done.


## Round 31 (2026-11-24): P1 money. One bug was real and worse than described; the other was never a bug

**Owner's prompt:** "Yes, start P1".

| Item | Outcome |
|---|---|
| **B-23, negative amounts saving as positive** | **Real, and bigger than the ticket.** Fixed, `001f4c9` |
| **ST12, bill-payment delete not restoring the card's Owes** | **Never a bug.** The test could not pass as written. Split into three, `6223d91` |

**B-23 was never a validation bug.** `validateAmount` has always refused "-5", "1e3" and "abc". The *input
boxes* rewrote the text before the validator saw it: both `cleanMoney` (budget) and `rawNumber` (calculators)
stripped every character that was not a digit or a dot, so "-500" arrived as a perfectly valid 500 and "1e5"
as 15. Both are formatting-only now — rupee sign, spaces, grouping commas, a second dot — and everything else
survives into the value, where the existing validator refuses it by its existing message.

**Two things the fix turned up that the ticket did not mention:**
1. **The calculators had it too, and worse.** A pasted "1.5e6" became 1.56 in a loan box — off by a factor of
   a million. `parseNum` is decimal.js and reads exponents correctly, so that input now works instead of being
   mangled.
2. **It was holding part of `qa-tools` red.** Full before-and-after runs on this machine: 83 failures at HEAD,
   67 after. Exactly 16 fixed, none added. Fourteen are "junk in a box must give an error that marks the box"
   — they could never pass while the box quietly cleaned the junk away first.

**ST12: read the helper before believing the failure.** `toCards` → `openMore` waits for the snackbar to
clear (it covers the More row); the snack lives 8 s; the next line reached back for its Undo. It failed every
run, which is why it looked like a steady bug rather than a flake. Driven by hand: delete moves Tata Neo from
Owes ₹3,700 to ₹5,700, Undo moves it back. Now ST12 / ST12b / ST12c, one reachable check each.

**⚠ Remember:** a known-failure list entry is a claim, not a finding. Two of the four P1 money items turned out
to be one real bug and one broken test. Reproduce before planning the fix.

**Verified:** check 3842 passed / 16 skipped (was 3828), build clean, `smoke.mjs` 82/82, budget suite 120/121
(the one left is B-22, unrelated: switching Credit card to Debit card clears the card silently), qa-tools
67 failures against 83 at HEAD with no new ones.

**Still open in P1:** the 22 of 34 calculators graded C/D against an outside source, and the rates expiring
31 December 2026. Nothing pushed; nothing installed on the phone.


## Round 30 (2026-11-24): the suite had been red for eleven days, and the reason was a lost `chmod +x`

**Owner's prompts:** "Check what you were doing and help you understand what we should do next", then "Yes, fix and commit".

Two things were found on arrival: **a whole session's work sitting uncommitted** (2026-11-18/19, never logged here),
and **`npm run check` red** — 15 failures in 3 files, none of them caused by that work.

| What | Finding |
|---|---|
| **Root cause of all of it** | `scripts/githooks/pre-commit`, `scripts/build-android.sh` and `android/gradlew` had all lost their executable bit (100755 → 100644), most likely in a file sync. **Git skips a non-executable hook silently.** The pre-commit hook was enabled the whole time (`core.hooksPath` → `scripts/githooks`) and simply never ran, so red commits sailed through from about 13 November. Restored with `chmod +x`; the hook has since fired on every commit this round |
| Failure 1 (14 tests) | Node 22+ ships its own `globalThis.localStorage`, undefined without `--localstorage-file`. Vitest's jsdom env skips keys globalThis already owns, so Node's dead getter won and jsdom's real one never landed. Killed all of `currencyRates.test.ts` and `logger.test.ts` — and silently disabled the `typeof localStorage` branch inside `currencyRates.ts` itself. Fixed by `src/test-localstorage.ts`, wired as `setupFiles` |
| Failure 2 (1 test) | `portfolio.test.ts` pinned a trashed holding at a frozen 2026-11-06 but booted a **real** store, which purges Trash on the real clock. It crossed the 7-day line on 13 November. Now relative to `Date.now()` |
| Backlog item 36 | **Was already built and already enabled** — the 2026-11-18 session missed it and wrote a weaker second copy at `.githooks/`, then recorded it as "not yet enabled". That duplicate is still untracked; deleting it is the owner's call |

**Both fixes were canaried, not assumed:** making the logger write to storage turns `logger.test` red (so the
`Storage.prototype` spy really is watching the shim), and backdating the fixture 8 days turns `portfolio.test` red.

**Committed:** `9bf2220` (test fixes), `3d492dd` (the 18/19 Nov batch: backlog 8, 10, 12, 14 + a Yearly SIP switch),
and the docs commit after it. Verified each time: check 3828 passed / 16 skipped / 144 files — the same count as the
2026-11-11 baseline — build clean, `e2e/smoke.mjs` 82/82 with the screenshots looked at. "Remind me" on a History row
has no automated case, so it was driven by hand in a real browser: sheet pre-fills, the note lands in Notes with a
due date, "Saved. Undo" shows.

**⚠ Remember:** when a gate stops catching things, check the file mode before the code. `ls -l scripts/githooks/pre-commit`
must show `rwx`. A hook that is enabled, correct and non-executable looks exactly like a hook that is working.

**Not done this round:** nothing was pushed, nothing was installed on the phone, and the P1 money bugs
(negative amounts saving as positive, B-23; bill-payment delete not restoring Owes, ST12) are still open.

- 2026-12-14: updated Add expense / Add a card screens are in the To check zone awaiting approval (see 28-handoff, last section). Canvas v372.

- 2026-12-14: updated Add expense and Add a card approved and moved into Flows 2 and 6 (canvas v380). Open: owner wants the Amount field changed, details not given.

- 2026-12-14 (later): canvas v385. Add expense and the credit card pages approved and in Flows 2 and 6. Debit, bank, wallet and the bank/card list pages still wait in To check. Nothing is committed in the repo.

- 2026-12-14 (latest): canvas v390. Add expense and Add a card fully approved and in Flows 2 and 6. To check holds only Net worth and Recurring extras.

- 2026-12-14 (late): canvas v398. Recurring approved and in Flow 7; To check holds only Net worth.

- 2026-12-14 (end): canvas v401, all boards mirrored in docs/budget/canvas/. Net worth still in To check. Nothing committed.

- 2026-12-14 (final): committed on branch dev as dc87462 (design canvas mirror, docs, and a clock pin in savingsDurationUnits.test.ts that fixed two date-dependent failures). Not pushed. Other staged app code from earlier work is untouched and still uncommitted.

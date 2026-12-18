# Build plan and charter: Budget design to app

Written 2026-12-13. Source of truth for what is built next. Inputs: `25-design-vs-app.md` (the gaps), `23-design-status-and-delta.md` (screen status), `24-add-from-messages.md` (messages rules), `17` to `20` (card bill, limits, empty states, add card). Flows 1 to 9 are final, except the open decisions in section 2 (D1 to D6 decided; D7 to D9 open). Flow S (simple flow) is paused. Flow 10 (app features the design lacked) is drawn and waits for the owner's review.

**Current state (2026-12-14):** all nine decisions are made; the design is split into final, to review and parked groups on the canvas status board. The newest sections of this file (9 to 14 and the notes after them) record what was decided after the first write-up. For where everything stands and what to do next, read `28-handoff-2026-12-14.md` first.

**Marked for build when:** the owner has closed the Flow 10 review and the section 2 decisions. Until then nothing below starts.

## Roadmap from Design R1 (2026-12-14)

The build order for Design R1 (`design-releases.md`), from the gap list in `25-design-vs-app.md`. Project rule: data and logic first (`engine` and `lib`, with tests), then shared components, then screens. Each line: item, size (S under half a day, M about a day, L several days), and the older item id it covers. Sections 1 to 14 below stay as the detail; where they disagree, this list and `27-net-worth-flow.md` section 8 win.

**Card owed rule (owner, decided):** what you owe on a card = everything charged to it minus every "Card bill payment" recorded for it. The app already does this (`cardOutstanding` in `src/lib/budget.ts`, entries with `settlement: 'cardBill'`); every screen that shows owed (card page, Cards and accounts, card bills, Net worth, Close a card at ₹0) must call that one function. **Spec gap:** a card added with money already owed needs an "Already owed when added" amount; it is not designed (gap 1 in `25-design-vs-app.md` section 5; suggested default there).

### Phase 0: before code (owner)

| Item | Size |
|---|---|
| R0-1 Answer the 20 spec gaps in `25-design-vs-app.md` section 5 (or accept the defaults) | S |
| R0-2 Check every card name for the bundled list on the bank's own page (`DATA-FRESHNESS.md`) | M |

**Item names changed on 2026-12-18.** Build items used to be called R1-1 to R7-4, which clashed with the design releases R1 and R2. They are now "Step <phase>.<number>" (old R1-3 = Step 1.3, old R2-1 = Step 2.1, old R3-2 = Step 3.2). Commit messages and older notes keep the old names. **R1 and R2 now only mean the two designs:** R1 is the frozen design the app is built from; R2 is the parked set of improvements (see `design-releases.md`).

### Phase 1: data and logic, with unit tests (no screens)

| Item | Size |
|---|---|
| Step 1.1 "Already owed when added" on credit cards: one optional field, sanitised, in backups, counted in `cardOutstanding`; tests (gap 1) **Done 2026-12-15, 0c8e0b8** | S |
| Step 1.2 Card bill maths: cycle bill, still owed, state (upcoming, part paid, paid, credit), next due; test per row of `17-card-bill-flow.md` section 8 (B2) **Done 2026-12-15** | M |
| Step 1.3 `payCardBill` store action with Undo, reminder moves on, no double entry; card-bill reminder lead default 3 days (B1, B3) **Done 2026-12-15** | M |
| Step 1.4 Recurring rhythms: weekly, every 6 months, every N (gap 7); month-end days still clamp; old backups still load **Done 2026-12-15** | M |
| Step 1.5 Recurring totals: planned this month, added, still to come; auto-add on due day and the varying-amount estimate if the owner accepts gaps 5 and 6 **Done 2026-12-15** | M |
| Step 1.6 Net worth engine: new owe types (new kind ids; old `loan` stays as Other, `card_debt` kept and flagged, schema 4) rolled up as Loans (gap 15); change since the last update (gap 13); save N values in one go; correct or remove one past value **Done 2026-12-15, 0c8e0b8** | M |
| Step 1.7 Net worth card bills: one derived figure per credit card from Step 1.1, never stored (P6-11) **Done 2026-12-15, 0c8e0b8** | S |
| Step 1.8 Limits: "usually spend" suggestion and rounding (gap 16); counts per quarter band; limit below spent check **Done 2026-12-15** | S |
| Step 1.9 Notifications list: limits that need a look, bills due in 3 days, messages to review; the shown-once flag per bill and due date (P3-4 data) **Done 2026-12-15** | M |
| Step 1.10 Bank and card list data file with search (P6-13 data) **Done 2026-12-15** | M |
| Step 1.11 Settings `headerColor` with a contrast test (P1-1b data); Undo time 6 seconds (fixes the 8 seconds in `SnackBar.tsx`) **Done 2026-12-15** | S |

### Phase 2: shared building blocks

| Item | Size |
|---|---|
| Step 2.1 Full-page form shell with Back and pinned button (P1-2) **Done 2026-12-15; pilot: Day view "Add a note"** | L |
| Step 2.2 Boxed input fields, every form moved once together with Step 2.1 (P1-3) **Done 2026-12-16 (504c75f to 4f33b74); pickers, confirms and explainers stay sheets** | L |
| Step 2.3 Toast with 3-second bar and collapse; bottom Undo bar with countdown (P1-5) **Built 2026-12-15; the Undo-bar lift waits for the floating buttons (Step 3.2)** | M |
| Step 2.4 Section and row components (P1-4) **Done 2026-12-15** | M |
| Step 2.5 Coloured header block on Home and Summary with the calmer colours, then the colour choice in Appearance (P1-1, P1-1b) **Done 2026-12-16 (250c61e)** | M |

#### Phase 2 plan (written 2026-12-15)

**Facts from the code:** `Sheet` is used by 32 files (22 in Budget), `FormField` is 56 lines, `SnackBar` is 34 lines. Phase 1 is finished and committed, so nothing here waits on data work.

**Order (each step ends with `npm run check`, `npm run build` and the browser pass, and is committed alone):**

| Step | Item | Why this order | Model |
|---|---|---|---|
| 1 | Step 2.4 Section and row components | Smallest, no behaviour change, the other steps use them | sonnet / medium |
| 2 | Step 2.3 Toast and Undo bar | Self-contained; the 6-second time is already in `SnackBar.tsx` | sonnet / medium |
| 3 | Step 2.1 Full-page form shell with Back and pinned button | Must exist before any form moves; one new component, the back stack from `backStack.ts` | opus / high |
| 4 | Step 2.2 Boxed inputs, every Budget form moved onto the shell | Moves the 22 Budget sheet files in batches of about 5, one commit per batch, smoke test after each batch | sonnet / medium per batch, opus / high for the final review |
| 5 | Step 2.5 Header block and colour choice | The data (`headerColor`, contrast test) is done in Step 1.11; this is only the screen | sonnet / medium |

**Risk controls**
- Steps 3 and 4 are the risky ones. A form must never lose typed text when Back is pressed (guard rule from `FORMS-AND-SHEETS.md`), and Android back must still work as a stack.
- Non-Budget sheets (Calculator, Notes, Settings, onboarding) stay as they are: the owner's rule is "tasks and forms are full pages", and a history list or tour is not a task. Decide per file; list the ones left as sheets in the commit.
- A UI step is not done until `node e2e/smoke.mjs` passes and the screenshots from `e2e/shots-matrix.mjs` have been looked at (CLAUDE.md).
- Run one writer at a time. Reviews can run in parallel.
- Token plan: one opus review per step, not per file; builders read `docs/FORMS-AND-SHEETS.md` and `docs/DESIGN-SYSTEM.md` once.

**Decision needed from the owner before step 4:** which of the 10 non-Budget sheet files, if any, should also become full pages. Default: none.

### Phase 3: everyday screens

| Item | Size |
|---|---|
| Step 3.1 Add expense page: kind row (Expense, Money in, Refund), day chips, repeat choices, sum in the amount (P1-2, P6-3) **Done 2026-12-17** | L |
| Step 3.2 Home: header icons (Net worth, Search, bell), month menu, whole month by day, floating buttons, top figure as drawn; remove the switch and "More in Budget" once every link has a new home **Done 2026-12-17** | L |
| Step 3.3 Notifications page and the Home bill row (P3-4) **Done 2026-12-17** | M |
| Step 3.4 Search page, filter and sort, "Narrowed by" chips **Done 2026-12-17** | L |
| Step 3.5 Summary tabs, one category page, one entry read view **Done 2026-12-17** | M |

### Phase 4: cards and card bills

| Item | Size |
|---|---|
| Step 4.1 Paid with page with the Card bills section (B6) **Done 2026-12-17** (Manage = Cards and accounts page; Pinned and Closed left out) | M |
| Step 4.2 Add a card page with bank then card lists, reminder lead, "Owed on this card now" (gap 1, renamed 2026-12-15; the save day is stored automatically) (P6-13, B7) **Done 2026-12-17** | M |
| Step 4.3 Card page: owed, bill due, credit used, key points (P6-4 part) **Done 2026-12-17** (Close a card left out, D4; the Bill and payments row waits for Step 4.4) | M |
| Step 4.4 Card bill page and Mark paid: full, part, more than the bill, two payments, Undo (P3-3, B4, B5) **Done 2026-12-17** | L |
| Step 4.5 Delete a card with what you lose and 6-second Undo **Done 2026-12-17** (a short bottom sheet per Q1; Close a card left out, D4) | M |

### Phase 5: recurring bills and bank messages

| Item | Size |
|---|---|
| Step 5.1 Recurring page, empty page, add and edit pages, pause, resume, stop in place (P3-1, P3-2) **Done 2026-12-18** (R1 boards; the "month 2 of 6" bar is left out because the total payments are not stored; two switches added to the form so autopay and varying bills can be made) | M |
| Step 5.2 Messages list with status line and filters, check on opening (P2-2, P2-7) **Done 2026-12-18** (R1 boards F7-5, 5b, 5d, 5f; rows that need a decision are tap-to-open for now: Skip, Not a spend and Ignore come back in the decision card, Step 5.3) | L |
| Step 5.3 Review one payment, money in, card bill to Mark paid, All reviewed (P2-3) **Done 2026-12-18** (R1 boards F7-3, 3b, 3c, 3d, 5c; one-by-one page with progress; money in offered as refund, income or own transfer; card bill opens Mark paid through payCardBill, which settles the bank message; Skip and Undo; the refund board's "Pick an entry" chip is left out and the scan does not yet offer plain refund or income messages) | L |
| Step 5.4 Not an expense list and ignore sender; off and blocked pages; Learned payees first (P2-1, P2-4, P2-5) **Done 2026-12-18** (R1 boards F7-3e, 5e, 6, 6b, 7, 7b, F10-11; Not an expense rows with one action each, Ignored senders with Stop ignoring and Undo, "Also ignore future messages from" after Not an expense in the review; the explainer and the blocked state are pages with "check again"; Learned payees page with how sure Calc is; Settings has one Bank messages row that opens the Bank messages page. The page counts payments Calc holds this month, not messages read, because Calc keeps no tally of messages) | M |

### Phase 6: Net worth (Flow 11, rules in `27-net-worth-flow.md` section 8)

| Item | Size |
|---|---|
| Step 6.1 (was P6-5) Pushed page from the header icon; switch removed | S  **Done 2026-12-18** |
| Step 6.2 (was P6-6) Header: total, change since the last update, own and owe columns | S  **Done 2026-12-18** |
| Step 6.3 (was P6-7) Old rows marked, "Update N values" page, failure state | M  **Done 2026-12-18** |
| Step 6.4 (was P6-8) One list by type, split block removed | S  **Done 2026-12-18** |
| Step 6.5 (was P6-9) Add, holding and Edit name or type as full pages; own/owe toggle locked on edit; Past values page | M  **Done 2026-12-18** |
| Step 6.6 (was P6-10) First visit page; Remove with Undo toast | S  **Done 2026-12-18** |
| Step 6.7 (was P6-11) Card bills group under What you owe, from Step 1.7 | M  **Done 2026-12-18** |
| Step 6.8 (was P6-12) Chart with a ₹0 line (red below), went-down state, no caption | S  **Done 2026-12-18** |
| Phase 6 review fixes: Past values chart drawn again (bars had no height); money never split at 200% (group totals, holding and past values); Update values refuses a day before the newest value in the list and warns per row when the day already has a value; a backdated value on one holding shows no change; a failed save shows the store's reason and redraws the list so Try again works; "Saved N values" toast (F11-3e); rows say their amount to a screen reader; Back from a card bill's card puts the focus on its row; "Line is ₹0" label (F11-3c); replacing a day's value is undoable (one or batch); e2e checks the totals after remove and Undo, Card bills, the ₹0 line, Past values bars, Edit's lock and crore amounts at 200% | M  **Done 2026-12-18** |

### Phase 7: limits, repair, settings

| Item | Size |
|---|---|
| Step 7.1 Limits page and No limits page, limit form with one category and chips (P4-1, P4-2) | M  **Done 2026-12-18** (R1 boards F5-1, F5-2, F5-3, F1-2, F1-2b; `LimitsPage.tsx`: overall block with fair-share mark, seven count tabs by quarter band, rows sorted by use with four-quarter bars, "usually ₹X · Set ₹X" rows, the No limits page; `LimitForm` in `limits.tsx`: covers chips, one category with its last months and round chips, below-spent check (blocks this-month-only, warns every month); Home Limits tile and "Set a monthly limit" open the page, categories and cards are one step on from "Edit categories". F5-4 Category edit is the existing page, unchanged. The F5-2 line "Based on last month" is shown as "Usually ₹X a month" because the suggestion is the three-month median; owner to confirm) |
| Step 7.2 Edit shows what the change does; delete confirm; undo failed message; month turned over | M |
| Step 7.3 Settings as a list of pages: Reminders, Backup and export, Bank messages (P6-2); decide where the app-only settings go | M |
| Step 7.4 Empty states (P4-3) | M  **Done 2026-12-18** (checked F3-3, F4-10, F6-4, F7-1, F7-7b, F11-1: already as drawn; fixed F4-9 (Summary of an empty month: title, Add an expense for the month, Back to this month, Read bank messages) and F5-2. F3-0 not changed: the drawn "What it can tell you" list conflicts with the first-run e2e checks FR01 that say the screen never shows "left to spend"; owner to decide) |

### Phase 8: Hardening (added 2026-12-18 from the six audits)

Source of truth for every item: `docs/budget/IMPROVEMENT-ROADMAP.md` (ids P-1 to P-20 "before the phone test", R-1 to R-37 "before release", L-x later, B-1 to B-4 backup by section). Plain-language page: https://claude.ai/artifact/99Xv9H7mFq9YDJ5AVLiD5d. Phase 8A runs after Phase 7 and before the phone test; Phase 8B before release. The whole-app check (limit, card, bill, Net worth, backup and restore) and the phone test come at the end of 8A.

| Item | Size |
|---|---|
| Step 8.1 Bill payment routing: Mark paid from Due, bell, Home and the notification all record the payment in one place; old notifications ignored (P-1, P-2, P-3, P-4, P-14) | L |
| Step 8.2 Snooze keeps the due date (P-9) | M |
| Step 8.3 Card bill maths: refund after statement, new card with owed, Undo with fees (P-5, P-6, R-10, R-32) | M |
| Step 8.4 Bank messages: transfers, identical payments, capture switch sync, cap in the drain (P-7, P-8, P-10, P-11, R-27) | M |
| Step 8.5 Month change while open, Recurring empty copy, one name for Add from messages (P-12, P-13, R-35) | S |
| Step 8.6 Test gate: notification tests, journeys suite, stale suites rewritten, seeded smoke, 200% font check (P-14 to P-19, R-36) | L |
| Step 8.7 Calc QA phone build from a clean commit and the phone checklist (P-20) | M |
| Step 8.8 Backup logic, no screens: five sections, file format with a sections list, restore only ticked sections, safety copy and Undo, steps after a restore (B-1, B-3; backup steps B.1 to B.5) | M |
| Step 8.9 Storage: separate keys, durable SMS ack, faster start, cap warning (R-2, R-3, R-25, R-19) | L |
| Step 8.10 Data safety: damaged-load copy and auto-backup pause, live bills kept on load, restore Undo (R-1, R-4, R-5) | L |
| Step 8.11 Figures agree everywhere (R-6, R-9, R-12 to R-15, R-17, R-18) | L |
| Step 8.12 Reminders polish (R-11, R-28, R-29) | M |
| Step 8.13 Bank message rules (R-7, R-31) | M |
| Step 8.14 Privacy and store: locked auto-backup, lock-screen amounts, no-SMS store build, currency call disclosed (R-20, R-21, R-22, R-34) | L |
| Step 8.15 Release gate: CI or pre-push, large-data run, qa-budget-new revived, TESTING.md (R-23, R-24, R-26, R-37) | L |
| Step 8.16 Backup by section pages: Backup page with five ticks, Restore page; the canvas drawing comes first (B-2, B-4; backup steps B.6 to B.9) | L |

### Later

Close and Reopen a card (P6-4, decision D4); scan "pick dates" (P5-2, needs the Android plugin); SMS "payment received" suggests Mark paid (B13). Quality gate P7 runs through every phase.

## 1. Rules for every build item (the charter)

1. Layering stays: `engine` then `lib` then `store` then `components` then `features` (`CLAUDE.md`, `architecture.test.ts`). Money is never a JS number.
2. Full pages, never bottom sheets, for every task and form (owner's rule 2026-12-13). `docs/FORMS-AND-SHEETS.md` is updated in P1-2.
3. Sections follow `DESIGN-SYSTEM.md` (16/600 heading, two-line rows, space not rules). Colours only from `theme.ts`.
4. Wording is plain and data-driven, no hand-written narrative sentences, no "Please".
5. Every delete and every bulk action is undoable. Errors are plain words with the warning icon, never `NaN`.
6. Every screen has a visible Back; the system back button is never required.
7. A UI change is not done until `npm run check` passes, `e2e/smoke.mjs` passes, and the screenshots were looked at (360 and 412 px, 100% and 200% font, dark and light, all three themes).
8. Reminders and SMS are only proven on the phone (QA copy). Say so; do not claim them from the browser.

## 2. Decisions (all nine decided, 2026-12-14)

| # | Decision | Blocks |
|---|---|---|
| D1 | **Decided 2026-12-13: 75%.** Bars are four equal quarters (25, 50, 75, 100); "close to limit" starts at the 75 mark. The app's alert changes from 80% to 75% (`CLOSE_AT` in `lib/budget.ts`, with its tests). Still open inside D1: does "Set ₹X" save at once with Undo | P4 |
| D2 | **Decided 2026-12-13: A.** Entry dated the day paid; part payment keeps the rest owed; one reminder 3 days before. All cases (one go, part, two payments, more than the bill, early) are in `17-card-bill-flow.md` section 8 and boards `F6-6b`, `F6-6c`, `F6-7b`, `F6-7c` | P3 |
| D3 | **Decided 2026-12-13: A, follow the app.** The form has no "Every week" and no "Ends on a date"; it asks for the next due date and ends "After N payments" or never. Board `F7-2` updated. **Note 2026-12-15:** spec gap 7 (`25-design-vs-app.md` section 5) replaces "no Every week": rhythms are every N days, weeks or months (Step 1.4 built weekly); "Ends on a date" is still out | P3 |
| D4 | **Decided 2026-12-13: B, build it later (P6, not the first release).** Close, Closed and Reopen are drawn: `F10-8`, `F10-8b`, `F10-8c`, and the Closed section of `F6-2` | P6 |
| D5 | **Decided 2026-12-13: A, boxed fields.** Design boards already use them; the app moves from the underline. Written into `DESIGN-SYSTEM.md` and `FORMS-AND-SHEETS.md` | P1-3 |
| D6 | **Decided 2026-12-13, in a lighter form:** no standing "Coming up" row. A bill shows on Home only 3 days before it is due, once, dismissible; otherwise it is in notifications. Mark paid and part paid stay in the bill page. Rules and cases: `17-card-bill-flow.md` section 9; boards `F3-15`, `F3-16`, `F3-7`. The door to Every month stays Paid with | P3 |
| D7 | **Decided B (2026-12-13):** keep both the Home panel (limits that need a look) and the notification page (bell: bills, limits, bank messages), as in D6 | P5 |
| D8 | **Decided A for now (2026-12-13):** keep two screens (card bills, repeating bills). **Open point, to be visited:** B, a merged "Bills" screen, after the Cards review (section 8) | P3 |
| D9 | **Decided D (2026-12-14):** Net worth shows only when wanted: a small trend icon in the Budget header (beside search and the bell) opens it as its own page with Back and the eye. The Spending / Net worth switch is removed. The icon goes on every Home state; at 200% font the header must still fit (check). Boards F10-1e, F10-1, F10-4 | P6 |

## 3. Phases

Sizes: S under half a day, M about a day, L several days. Order is by value and risk; P1 first because the rest depend on it.

### P1 Foundations (no new feature, unblocks the rest)

| Item | Size | Done when |
|---|---|---|
| P1-1 Calmer header block: Graphite `#0F3D66` and `#14395F`, Marigold `#4E2F12` and `#4A2D12` (and Aurora unchanged), contrast test updated | S | `theme.ts` tokens and `designSystem` tests pass; screenshots of all themes |
| P1-1b Header colour choice in Settings > Appearance (`F9-8`): "Theme default" plus the 7 recommended colours (Ink blue, Midnight, Slate blue, Graphite grey, Indigo, Pine green, Emerald); one new setting `headerColor` (an id, sanitised, in backups); applies at once with Undo like the theme rows; the label colour is derived and a test checks white text is 4.5:1 or better on every choice. Plum and Burgundy are not offered | S | `Appearance.tsx` shows the tiles; theme tokens read the choice; contrast test passes |
| P1-2 A `FormPage` shell (Back, scroll body, pinned footer button) and move Add expense, Add card, Add category, Add bill, Learned payees forms onto it; update `FORMS-AND-SHEETS.md` | L | No `Sheet` is used for a task; back stack still works (`backStack.ts`) |
| P1-3 Boxed inputs (D5, decided): one `FormField` and one `PickerSelect` look (1px `ink-3` border, `var(--r-md)`, surface fill, 44px or taller, `warn` 2px border when invalid); migrate every form | L | One input component, no per-screen styles; `architecture.test.ts` still passes (radius tokens, colours only from `theme.ts`); checked at 360 and 412 px, 100% and 200% font, three themes, dark and light |
| P1-5 `Toast` component: in-list, 3-second countdown bar on its lower border, collapse with reflow (max-height or grid rows, margins inside the wrapper), reduced-motion path; the bottom `SnackBar` keeps destructive Undo (and its 6 versus 8 second mismatch is fixed) | M | Used by the bill nudge, Added with Undo and Part paid; a test proves the timer, the collapse and reduced motion |
| P1-4 Section and row pattern as shared components (heading with count, two-line row, nav row) | M | The messages, limits and settings screens use them |

### P2 Bank messages rebuilt (the biggest change)

Rules: `24-add-from-messages.md`. Engine and storage stay (`smsParse`, `dupes`, `inbox`, `captureStatus`).

| Item | Size |
|---|---|
| P2-1 One page for off, explainer and blocked (three states, two fixes for a block) in place of `CaptureExplainer` sheet | M |
| P2-2 Messages list: status line (Up to date, Check again), filter pills with counts, Needs a look first, select, "Add N recognised", Show more, Undo toast | L |
| P2-3 Decision card: Who is this, What was it for, See the message; Add, Skip, Not an expense; money in and card bill variants; All reviewed; Not an expense then ignore sender | L |
| P2-4 "Not an expense" filter with Mark paid, Add, Add refund, Stop ignoring | M |
| P2-5 Learned payees first, "Picks for you" and "Asks you", hand rule demoted | S |
| P2-6 Bank messages settings: add Review first or Auto-add, with the existing safety switch-off; wording from the app | S |
| P2-7 Check on opening; the scan range stays 7, 30, 90 | S |

### P3 Bills and card bills

| Item | Size |
|---|---|
| P3-1 Every month screen to the design (Planned, Coming up, Already landed, in-place Pause, Edit, Stop, Stop confirm) | M |
| P3-2 Add and edit repeating bill page to the D3 outcome: Repeats (monthly, every 3 months, yearly), Next due date, Category, Paid from, Ends (never or after N payments), as the app's `BillSheet` and `RecurringItem` already have | M |
| P3-3 Card bill flow: backlog B1 to B14 in `17-card-bill-flow.md` plus the case table in its section 8 (still owed = cycle charges minus bill payments, never stored; part payment; more than the bill is a credit; early payment; Undo re-arms the reminder). Rows on Paid with show Upcoming, Part paid, Paid (`F6-1b`). One test per row of the case table | L |
| P3-4 Bill nudge on Home: one slim row 3 days before due, once, dismiss animates to the bell (respect reduced motion), shown-once flag per bill and due date, never after paid; Bills section on the notification page (D6) | M |

### P4 Limits, categories, empty states

| Item | Size |
|---|---|
| P4-1 Limits page: counts, four equal quarter marks, Set chips, plain headings; change `CLOSE_AT` from 0.8 to 0.75 in `src/lib/budget.ts` (line 1134, plus the two comments at 1133 and 1152) and the expectations in `src/lib/budget.test.ts`; the Needs attention panel and the Close state read the same constant, so nothing else changes (D1, decided) | M |
| P4-2 Add category from Limits | S |
| P4-3 Empty states and shortcuts per `19-empty-states.md` | M |

### P5 Home and search

| Item | Size |
|---|---|
| P5-1 Home states F3-0 to F3-12 checked against `BudgetScreen.tsx`; bell or panel (D7) | M |
| P5-2 Optional: "Pick dates" and "All messages" scan (needs the native Android plugin) | L |

### P6 App-only features restyled (Flow 10) and later items

| Item | Size |
|---|---|
| P6-1 Net worth, add and update holding, empty state to the design system | M |
| P6-2 Settings: Reminders, Backup and export, Bank messages pages on the new shell | M |
| P6-3 Entry kinds: money in, transfer, card bill payment forms on the page shell | M |
| P6-4 Closed card (D4, decided): one optional `closedAt` on a card (sanitised, in backups); closing keeps past entries and totals; a closed card is not offered in Paid from or Add card pickers but still shows on an entry that uses it and in filters; Cards and accounts gets a Closed section; Reopen clears `closedAt`, with Undo on both. Rules in section 9 | M |
| P6-13 (was numbered P6-11, renamed 2026-12-14 so it no longer clashes with the card bills item) Bank, then card dropdowns (owner, 2026-12-14): pick a bank from a list with search, then a card from that bank's list; the name is filled in and the network too when the card has only one; "My card isn't listed" lets the person type any name, so nothing is ever blocked. Add card, Edit card, debit card and bank account all use the bank dropdown. Add a card or account becomes a full page (was a sheet) and More details opens in place. **The list ships inside the app** (offline, no network call) and every card name must be checked on the issuer's own page before it is added (`DATA-FRESHNESS.md`); an old list only means "not listed", never a wrong figure. Boards F6-3 to F6-3h, F10-8 | M |
| P6-5 to P6-10 Net worth flow (Flow 11), built from **design R1** (`design-releases.md`): pushed page from the header icon, change since the last update, old rows plus "Update N values" and the one-go Update page, one list by type, Add (own/owe toggle, then type chips) and Update as full pages with Past values, first visit page and Undo toast | L |
| P6-11 Card bills group in What you owe, filled automatically from Budget entries per card (R1 decision 8) | M |
| P6-12 Chart with a ₹0 line when any month is at or below zero; "went down" state; no captions (label for screen readers) | S |
| Details and cases: `27-net-worth-flow.md`, section 8 overrides earlier sections | |

### P7 Quality gate (runs through every phase, closes the release)

Unit tests for every new `lib` function; `e2e/smoke.mjs` extended per feature; the case matrix below turned into checks; phone pass on the QA copy (`PHONE-TESTING-GUIDE.md`); 200% font and 360 px pass; release signing key (`EVOLUTION-PLAN.md` Q1) before the owner's real Calc can be updated.

## 4. Case matrix (what must be covered, so nothing surprises us later)

| Feature | Happy | Error | Corner | Other |
|---|---|---|---|---|
| Messages, first use | Turn on, allow, scan, add recognised | Android blocks (two fixes); permission removed later | Capture on but no bank messages; scan finds 0; 200 messages | Web build (no SMS); phone without SMS |
| Messages list | 3 items; 40 to 50 items; add all recognised | Add fails (storage) keeps the list | Same payment arrives twice (twin messages); added items never return; Check again while scanning | Auto-add on: Undo; auto-add switches itself off |
| Decision card | Person, category, Add | Skip then return; Undo after Add | Unknown shop vs person; money in; card bill; last card, All reviewed | Ignore sender, then Stop ignoring |
| Every month | Add a bill, see planned total | Invalid amount or date, plain words | Pause, Resume, Stop; last payment of "N payments"; bill falls on 29 to 31 | Card bill reminders; month changes |
| Card bill | Mark paid, dated the day paid | Marking fails; Undo | Part payment; two payments; more than the bill (credit); paid before the cycle closes; card deleted | Reminder inside quiet hours waits |
| Limits | Set, near, over | Limit below what is spent | One-month limit; category outside its months; deleted category | Percent threshold (D1) |
| Net worth | Add holding, update value | Future date; same day replaces | Loan and card due as negatives; stale values; hide amounts | Empty portfolio |
| Backup | Create, restore | Wrong passphrase; file cannot be opened | Restore over existing data; auto backup off | Backup nudge |
| Everywhere | Dark and light, 3 themes | Data could not be read (read-failure state) | 200% font, 360 px, long names, large amounts in the Indian system | Offline; first week; empty month |

## 5. Risks

1. P1-2 touches most forms; do it before P2 to P4 so they are built once.
2. SMS and reminders cannot be proven in a browser; each needs the phone checklist.
3. The release signing key is missing, so the owner's own Calc cannot receive these builds yet.
4. Design boards were never rendered on a phone and never checked at 200% font; expect fixes in P7.

## 6. What the owner does next

1. Review Flow 10 on the canvas (highlighted blue notes).
2. All nine decisions are made. Mark Flow 10 for build when reviewed.
3. Say "mark for build"; the first item is P1-1, then P1-2.

## 7. How the canvas is organised (2026-12-13, rewritten)

Top to bottom, each zone under a coloured banner: **Start here** (guide), **1 You decide** (the nine decisions as cards with A and B and a recommendation), **2 To check** (Flow 10), **3 Plan and status** (status board, review status, input-style options), **4 Final** (Flows 1 to 9), **5 Paused** (the simple flow), **6 Dropped** (older directions, wireframes, evidence, older flow maps). Nothing was deleted. The decisions D1 to D9 in section 2 above are the same ones as on the "Nine decisions" board.

## 8. Known limits and challenges (kept here so nothing surprises us)

| Challenge | Why | What we do |
|---|---|---|
| No weekly repeating bill | D3: the app has monthly, every 3 months, yearly only | Use a Due reminder set to repeat every N days after you tick it (the app's `afterDays`, 1 to 365). Weekly bills do not appear in Every month totals. Revisit if users ask **Replaced 2026-12-15 by spec gap 7:** a bill can repeat weekly or every N days, weeks or months (Step 1.4), so this limit no longer holds |
| A bill cannot end on a date | The app counts payments left (`remaining`) | Ends is "After N payments". The user works out N; the screen shows "N payments left" and the last date |
| Bill on the 29th, 30th or 31st | Short months | The app keeps an anchor day (`anchorDay`) and `addMonths` clamps to the month's end. Add a test for each month length (P3-2) |
| Card bill: still owed is derived | It must always equal cycle charges minus bill payments | Never stored; recomputed. Test per row of the case table (`17-card-bill-flow.md` section 8) |
| Close alert moves from 80% to 75% | D1 | One constant (`CLOSE_AT`); existing users see alerts a little earlier. No data change |
| Reminders and SMS are unproven off the phone | OS limits | Only the phone checklist can prove them (`PHONE-TESTING-GUIDE.md`) |
| Boxed inputs touch every form | D5 | Do P1-2 (page shell) and P1-3 together so each form is migrated once; run the contrast test on the new border in all themes; check error, focus, disabled and 200% font states |

## 9. Closed card: rules and challenges (D4)

| Case | Rule |
|---|---|
| Close with money still owed | **Not allowed (owner, 2026-12-13).** A card can be closed only when its balance is ₹0. On Edit card the Close tile is dimmed and says "Pay the ₹4,000 bill first" (`F10-8d`); at ₹0 it is open (`F10-8`) |
| Close, then a message arrives for its last four digits | Still recognised and routed to the closed card; the review card shows "Closed card" and offers Reopen |
| Adding a card with the same last four as a closed one | Ask: "Reopen the closed card instead?" |
| Entry that used the card, edited later | Still shows the card; the picker lists it as the current value only |
| Filters, Summary, Paid with | Closed cards stay in totals and history; Paid with lists them under Closed |
| Close by mistake | Undo, and Reopen on the card's page |
| Close versus Delete | Delete removes the card from its entries (cannot be undone, warned); Close is the safe choice and is offered first |
| Upgrade from a build without it | No data change; cards have no `closedAt` until closed |
Entry point (reworked 2026-12-14): Cards and accounts (credit card rows now show "₹4,000 owed" or "Nothing owed"), tap the card, the **card page** (credit card: a tile with what is owed, the bill due date and days left, credit used of the limit and what is free, statement day and reminder; then Bill and payments (when owed), Key points (spent this cycle, last payment, recurring bills on the card, most spent on; each row only when there is data), See entries, Edit details, Close this card, and a small Delete). Edit card is now only the fields and Save. At ₹0 the Close tile is open (`F10-8e`); with money owed it is dimmed with "Pay the ₹4,000 bill first" (`F10-8d`). The confirm page (`F10-8b`) is a card tile with Entries, Owed (₹0), Status, one line ("After closing, this card no longer shows when you add an entry. Its past entries stay with it."), Close card and Keep it. It does not list totals or history (they do not change).
Delete (2026-12-14): a small centred red text button with a trash icon at the bottom of the card page and of the closed card page, outside the card tile (so it is never next to the facts or hit by accident). It opens a confirm page that shows what is at stake from the card's real data (`F10-8f`: the upcoming bill and its reminder, the credit limit, the entries that lose the card, recurring bills charged to it), offers the safer way ("Keep your history instead": Close, once the bill is paid), then Delete card and Keep it; a closed card gets a shorter version (`F10-8g`) and, after deleting, the Undo toast stays 6 seconds (the app's rule that every delete is undoable; today the app only warns, so this is a build change). Several closed cards stack as separate compact tiles under Closed; after three, "Show N more" (`F6-2b`).
Challenge: every picker that lists cards must filter closed ones (Add expense, Mark paid, Add card forms, message review). One shared function, one test each.

Closed card display (owner, 2026-12-13): each closed card is shown as a card tile, not a plain row. In the Closed section of Cards and accounts the tile is compact (icon, name and last four, "23 entries · closed 2 Dec", a Closed tag, chevron); on the card's own page (`F10-8c`) it is large with three facts (Entries, Owed, Closed on) and Reopen as the one main button. Owed shows the amount when something is still owed (the card keeps its bill reminder, see the table above).

## 10. Open points to visit later

- **D8-B:** merge card bills and repeating bills into one "Bills" screen. Decided to keep two for now (2026-12-13). Visit after the Cards review. It changes two finished flows (F6-6 family and F7-1).

## 11. Names and wording (owner delegated these to the designer, 2026-12-14)

| Where | Name used | Why |
|---|---|---|
| The screen for rent, EMIs, subscriptions | **Recurring** (bills: "recurring bill", "Add a recurring bill"). Was "Every month" | One word, the formal term, and it is true for monthly, quarterly and yearly. "Every month" stays only as a frequency option |
| Items already added by a recurring bill | **Added** ("Already added"). Was "Landed" | Plain; "landed" is jargon |
| A month with nothing in it | No "Copy last month's recurring bills" offer | Recurring bills add themselves; copying would double them. "Read bank messages" stays |
| Limits "Set ₹2,000" | Saves at once with an Undo toast | Low risk and undoable. A limit already applies every month until changed (`limitByMonth` is the override) |
| Add card types | Credit card, Debit card, Bank account, Wallet | Follows the app (D3 principle). "Pays from" stays on debit cards; typed values are kept when the type changes |
| Paid with spacing | As drawn | Confirmed by the owner |

## 12. Recurring flow: cases and screens (2026-12-14)

Boards in order (canvas, Flow 10 row): empty, add errors, after add, edit, paused, after resume, stop in place, after stop. The list and the Add form are in Flow 7.

| Case | Rule |
|---|---|
| No recurring bills | Empty page with starters (Rent, EMI, Netflix, Electricity, Insurance, Something else); a starter opens Add with the name filled in |
| Add: amount 0, name empty, next due in the past | Inline words with the warning icon; nothing saved |
| After add | Back to the list, the toast "Added Netflix · next entry 28 Dec" (3 seconds, countdown bar) |
| Edit | The Add form, prefilled, "Save". Changes apply from the next entry; entries already added stay |
| Pause | The row shows Paused (neutral pill, greyed amount); nothing is added; the month total drops. Resume is on the same row |
| Resume | The next due date is the next date on or after today (a missed date is not backfilled). Toast "Resumed Netflix · next entry 28 Dec" |
| Stop | Confirm in place, then a bottom Undo toast (6 seconds, countdown bar). Entries already added stay |
| Last payment of a bill with N payments | The row moves to Already added with its last entry; the bill ends by itself. Not drawn: it uses the Added state |

## 13. Settings pages follow the Summary page (owner, 2026-12-14)

Settings, Bank messages, Reminders and Backup and export use the Summary page as their model: a hero block at the top (a 14px label, a 30px mono number with an accent suffix, a 13px meta line, an 8px bar with a caption at each end), then sections with a 16/600 heading and two-line rows. Rows that carry a number use the Summary row: name, bold mono value on the right, a 6px bar under it (Learned payees). Values on the Settings page sit on the right (09:00, 8 Dec, Aurora, On). No grey bands, no icons in headings, no lines between rows; toggles use the 2026-12-14 switch (`DESIGN-SYSTEM.md`). Hero content: Bank messages shows messages read this month and how many were recognised; Reminders shows the ring time with a 24-hour bar of the quiet hours; Backup shows the last backup date and the week's progress.

## 14. Money in and Refund are part of Add expense (owner, 2026-12-14)

No separate page. The one Add expense sheet gets a small row of three chips under its title, Expense, Money in, Refund (Expense is selected by default). Choosing Money in or Refund drops Category, Inside category, How was it paid, From which account or card and Does it repeat, keeps Amount, Which day and Notes, and changes the title and the pinned button to "Add money in" (or "Add refund"). The row is on Add expense, its error, save-failed and repeat states (`F2-2`, `F2-3`, `F2-9`, `F2-11`); the state with Money in chosen is `F2-15`. Card bill payments start from the card page (`Bill and payments`); transfers between own accounts stay a rare case and are not on this row. Not changed: `F2-1b` (the sum as an amount), which keeps its own layout and gets the same row in the build.

Settings pages, one pattern (2026-12-14, after an audit for inconsistencies). Every page: a Back arrow and the title; a hero block (label, 30px number, meta, bar with two captions); 16/600 section headings with plain counts only; two-line rows with a value on the right (times and dates in mono, words in sans); no footer button, because every change applies at once; the passphrase fields say "Type a passphrase". The Settings page is a flat list of destinations named exactly like the pages they open (Bank messages, Reminders, Backup and export, Appearance, Numbers), with its own hero ("Needs a look"). A status such as "Not checked" is a row value, never a heading note.

Naming, decided 2026-12-14: on the Paid with page the section of credit card bills is **Card bills** (was "Upcoming bills"), so that "bills" does not mean two things. Rent, EMIs and subscriptions stay under **Recurring**. The notification page keeps one **Bills** section that lists both, each row saying which it is ("Bill due in 3 days", "Every month").

Parked (owner, 2026-12-14): the four Settings pages (`F10-9a`, `F10-9`, `F10-10`, `F10-11`) stay as drawn. They follow the Summary page's hero, headings and rows, but the owner is not fully satisfied that they match the finalised flows. Build them as drawn only after a second look; to improve them, point at one finalised screen to copy exactly.

Settings and Reminders, reworked (owner, 2026-12-14): checked against `DESIGN-SYSTEM.md`. Two real deviations fixed. (1) The Settings page had a hero ("Needs a look 1") with a progress bar: a big count and a bar that measured nothing, which the guidelines forbid (a hero number must be real data). It is now a plain list of five rows. (2) A needs-attention status was plain grey text: warnings use `--warn` with the warning icon and words, so the Reminders row on Settings says "Not checked: reminders may not ring" and the Reminders page row says "Not checked" the same way. Backup and export and Bank messages stay parked (see above).

Icons on the Settings pages (owner, 2026-12-14): every settings row that opens a page or holds a switch starts with the finalised icon chip (34px, 10px corners, surface fill, a Lucide icon at about 58%), as on Add from messages. Settings: message square (Bank messages), bell (Reminders), upload (Backup and export), palette (Appearance), hash (Numbers). Reminders: clock (time), moon (quiet hours), shield (phone settings). Backup: clock (weekly), download (restore), file (export). Bank messages: message square (capture), ban (ignored sender). Rows that carry a number or a bar (Learned payees) have no icon, as on Summary.

Settings final (owner, 2026-12-14): the owner reviewed the Settings section (gear on Calculate, Settings, Reminders, Backup and export, Bank messages) and moved it to the final zone. The earlier "Parked" note no longer applies.

**Built in the app so far (2026-12-14, uncommitted):** D1: `CLOSE_AT` is 0.75 in `src/lib/budget.ts`, the test and the needs-attention test updated; `npx vitest run src/lib/budget.test.ts` passes (119). The Limits page quarter marks and the Home/Limits copy are still P4. Everything else in this plan is not started. Note: `npm run check` shows 2 failures in `savingsDurationUnits.test.ts` (golden "Runs out around" month names depend on today's date); they are not related to this work.

**Owner's decision (2026-12-15) on non-Budget sheets:** the Calculator, Notes, Settings and onboarding sheets stay as sheets for now. Revisit them when their own theme and design are updated.

**How each step is checked (owner, 2026-12-15, from Step 2.2 on):** money maths, stored data, reminders and new shared UI pieces get build, review and fix. Moving screens onto finished pieces gets a build and browser check per batch, plus one review at the end. Small contained UI gets a build and browser check only. Docs and constants are done directly.

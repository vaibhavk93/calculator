# Calc — instructions for AI assistants

A personal calculator for Android (iOS later): everyday math, loans/EMI, India-specific
investment and tax tools, notes and reminders. React + TypeScript + Vite, wrapped with
Capacitor for the stores. **Read the docs before writing code.**

## Start here (five minutes)

1. This file (rules).
2. The top of `docs/SESSION-STATE.md`: where things stand, the last prompt, what was verified. The only place that
   holds counts (tests, commits ahead, builds on the phone): other docs link to it instead of repeating numbers.
3. `docs/EVOLUTION-PLAN.md` section 14 (the ranked work list) and section 15 (decisions waiting for the owner).
4. Before UI work: `docs/FORMS-AND-SHEETS.md` and `docs/DESIGN-SYSTEM.md`. Before maths: `docs/VERIFICATION.md`.

Commit hook: `scripts/githooks/pre-commit` (`git config core.hooksPath scripts/githooks` in a fresh clone). The untracked
`.githooks/` folder is an old copy; ignore it.

## Read first

| For | Read |
|---|---|
| What to build, per calculator (inputs → outputs) | `docs/PRD.md` |
| Colours, type, layout, the bans | `docs/DESIGN-SYSTEM.md` |
| Interaction, copy, accessibility | `docs/UX-GUIDELINES.md` |
| Notes / reminders / tapes | `docs/MEMORY-LAYER.md` |
| Rates, tax rules, Android reminder reliability | `docs/DATA-FRESHNESS.md` |
| Why each technical choice was made | `docs/TECH-DECISIONS.md` |
| Which model for which phase | `docs/MODEL-GUIDE.md` |
| Where the project stands, what is not done | `docs/SESSION-STATE.md` (top), `docs/EVOLUTION-PLAN.md` |
| Folder map, data flow, how to add a calculator or store field | `docs/ARCHITECTURE.md` |
| Running several AI workers without collisions | `docs/PARALLEL-WORK.md` (and `.claude/agents/`) |
| Building and installing on a phone, the proxy certificate fix | `docs/BUILD-ANDROID.md` |
| Tests, the browser pass, the phone and reminder checklists | `docs/TESTING.md` |
| What to build next, in order | `docs/EVOLUTION-PLAN.md` section 14 (older lists such as BACKLOG and ROADMAP are in `docs/history/`) |
| How each formula was checked | `docs/VERIFICATION.md` |
| UX audit and the screen-by-screen plan | `docs/UX-AUDIT.md`, `docs/UI-UX-PLAN.md`, `docs/TOOLS-UX-REVIEW.md` |
| The logo and icon rules | `docs/BRAND.md` |
| Forms, pickers, sheets, validation, back navigation, headings (**follow for every new input or pop-up**) | `docs/FORMS-AND-SHEETS.md` |
| Budget: what is built, Spend Summary, payment methods, phases | `docs/BUDGET-PLAN.md` |
| Notes + To-do plan | `docs/NOTES-TODO-PLAN.md` |
| Add from bank messages (SMS capture), its privacy rules and reader log | `docs/SMS-CAPTURE.md` |
| **The one list of everything planned, by phase** | `docs/THE-PLAN.md` |
| **The live work log, rules and how to restart agents from any account** | `docs/RESUME-HERE.md` |
| Everything in one place (status, SMS capture design, decisions, mistakes) | `docs/PROJECT-STATUS-2026-11-11.md` |
| Testing on the owner's phone safely (QA copy, fake messages, DevTools driver) | `docs/PHONE-TESTING-GUIDE.md` |
| SMS capture plan in plain language; Play Store SMS checklist | `docs/SMS-INBOX-PLAN.md`, `docs/PLAY-SMS-POLICY.md` |
| **Budget: what the design and the app each have, the build plan, decisions, case matrix** | `docs/budget/25-design-vs-app.md`, `docs/budget/26-build-plan.md`, net worth flow `docs/budget/27-net-worth-flow.md`, handoff `docs/budget/28-handoff-2026-12-14.md` |

## How to work with the owner (rules they set)

- **Think at app level, always.** A request that names one screen or one number is a sample of a pattern. Find every place with the same pattern, fix them all, and list what else you found. Think from several angles (other screens, other users, other sizes of number, other months) before building.
- Ask only when a choice is expensive or cannot be undone. Otherwise decide, build and report. Say plainly what you decided.
- **Keep `docs/SESSION-STATE.md` current between steps** (the last prompt, and a status table), so the owner can switch accounts or sessions and resume without losing context.
- Close what you started and no longer need (dev servers, previews, daemons). Do not touch the owner's own background tools.

## Commands

```bash
npm run dev          # dev server
npm run check        # typecheck + all unit tests   <- run before every commit
npm run build        # runs the architecture gate, typechecks, builds to dist/
npm run preview -- --port 4173
scripts/build-android.sh [install]   # tests, web build, cap sync, debug APK, optionally install on the phone
node e2e/smoke.mjs   # real-browser checks: needs `npm run build` + the preview on :4173 (last result: SESSION-STATE)
node e2e/shots-matrix.mjs <outDir> [screen]   # every main screen, realistic data, 360/412 px, 100/200% font, dark/light: look at them
```

**A UI change is not done until `e2e/smoke.mjs` passes and you have looked at the screenshots.**
Unit tests cannot see focus bugs, clipped glyphs or layout on a short phone. P1 had four of those
and every one was found only in the browser.

## Layering: enforced by `src/architecture.test.ts`

```
engine  <-  lib  <-  store  <-  components  <-  features
```

- `src/engine/` is pure TypeScript on `decimal.js`. It imports nothing from outside itself, touches
  no browser API, and knows no UI exists. All financial math lives here. This is what makes the
  verified formulas portable to any other framework or platform.
- Money is never a JavaScript `number`. Use `D` / `Dec` from the engine.
- Add a calculator by adding engine functions + tests first, then a screen.

## Design rules: also enforced by `architecture.test.ts`

- Raw colours exist only in `src/lib/theme.ts`. Everywhere else: `var(--token)`. One exception: `index.html`'s first paint
  fallback, which must be the default theme's grounds (checked); it paints the saved theme's ground from `FIRST_PAINT_KEY`,
  which `applyTheme` writes. The Android splash is a neutral near-black (checked). Three colour themes (Graphite, Marigold, Aurora, the default), colours only.
- `border-radius` is `var(--r-sm|md|lg)` (4 / 10 / 20) or `0`. Nothing else.
- No `text-transform: uppercase`, no positive `letter-spacing`, no `box-shadow`, no gradients,
  no `backdrop-filter`, no coloured side-stripe borders.
- Accent means "you can act on this", never "this is good".
- `positive` / `negative` are the only colours meaning good or bad. Use them only where good
  and bad are unambiguous (money saved, a penalty owed), never on a plain fact or a tie, and
  never as the only signal — a screen reader must get the same meaning in words.
- Errors are `var(--warn)` + the warning icon + words (one CSS rule in `global.css`), never `negative`. The required `*` is the one exception: always `var(--negative)` (owner's rule, 2026-12-09).
- Numbers the user *reads* are Plex Mono, tabular. Sans for words and for keys you press.
- Every control is at least 44px in one direction. Type is `rem` so it follows system font size.
- Grouping is by 1px hairline, not by boxes. No nested cards.
- Every delete is undoable. Errors are plain words ("Can't divide by zero"), never `NaN`.
- A control's border is `var(--ink-3)`; `var(--line)` (1.3:1) is for separators only. See `docs/DESIGN-SYSTEM.md` section 9.
- Tool ids and field ids never change: saved items store inputs by field id.
- **Owner's rules of 2026-12-13 (details: `docs/DESIGN-SYSTEM.md` amendments, `docs/budget/26-build-plan.md`):**
  - Long forms (Add card, adding a bill and the like) are full pages. Short forms, quick choices and confirms are bottom sheets that scroll and pin their main button (amended 2026-12-17 by owner decision Q1; until the follow-up says which existing forms go back to sheets, the app's current pages stay). Inputs are boxed (1px `ink-3` border, `var(--r-md)`, 44px or taller).
  - A slim row or toast inside a list has 12px above and below and never touches the band beside it.
  - A toast inside a screen stays 3 seconds with a progress bar on its lower border; when it ends it collapses (height, margins, opacity, 240 to 300 ms, ease-out) and everything below slides up. Content never jumps. With reduced motion nothing moves. Removing any row or section from a list uses the same collapse. The floating Add expense and Limit buttons rise with a bottom Undo toast (6 seconds, countdown bar) and drop back with it, together, using `transform` only.
  - "Close to the limit" is 75%; limit bars are four equal quarters.
  - Before building a Budget screen, find its canvas board and the open decisions (`docs/budget/26-build-plan.md` section 2). Do not build from the dropped or paused sections of the canvas.

If a rule blocks something you genuinely need, change the rule and the doc together, deliberately.
Do not work around it.

## Hard-won rules

- **Keys fire on pointer-down** and must not keep focus (`onMouseDown` preventDefault), and
  `App.tsx` blurs any button activated by a pointer. Otherwise Enter on a hardware keyboard
  re-presses the last button tapped instead of meaning "=".
- A scrolling box (`overflow: auto`) clips anything taller than its line box. `.display__result`
  pads and negative-margins for this; keep it.
- Flex items with `overflow` set can shrink below their content. Mark must-not-shrink items `flex: none`.
- `ResizeObserver`, not text changes, is the trigger when *available room* changes.
- Storage is async (`KeyValueStorage`) so Capacitor Preferences can replace localStorage in the
  Android build as a one-file change. Everything read from storage goes through `sanitize*`.
- Where sources conflict or are missing (surcharge rates, GST slabs), that calculator does not
  ship until a primary source is checked. A missing calculator is recoverable; a confidently
  wrong tax figure is not.

- **The system back button is never required.** Every screen has a visible Back and every sheet a close (X) at the top right; the one main action of a sheet is a footer button, never in the header. Never use a native `<select>` (use `PickerSelect`); mark required fields with `*` (`FormField`). Details: `docs/FORMS-AND-SHEETS.md`.
- A screen with a "back" calls `useBackHandler`; tapping the tab you are on resets it (`tabTap`). Android back is a stack (`src/lib/backStack.ts`).
- `npx cap sync android` after any web or plugin change, or the phone gets an old app. The company proxy (Zscaler) breaks Java HTTPS: `docs/BUILD-ANDROID.md` section 3.

## Known issues

- Tooling is vite 8 / vitest 5 (Q6), which need Node 22.12+ (`.nvmrc` pins 22). npm 10 cannot resolve
  vitest 5's optional peers when *adding or changing* dev packages (`Cannot read properties of null (reading
  'edgesOut')`); use `npx npm@11 install ...` for that. `npm ci` with npm 10 works. `npm audit` reports 3
  moderate advisories, all in `@capacitor/cli`'s rimraf/glob (dev only); runtime dependencies have none.
- Android: the QA copy (Calc QA) runs current builds on the owner's phone (`docs/PHONE-TEST-2026-11-24.md`). The owner's real
  Calc runs an old build and cannot be updated until there is a release signing key (`docs/EVOLUTION-PLAN.md` Q1).
  Reminders ring at the time set in Settings (default 9:00), with quiet hours; still unproven on a phone that kills
  background apps (`docs/TESTING.md` section 4).
- The logger (`src/lib/logger.ts`) is console-only and WARN in a release build; nothing is written to storage.
  (This file used to say it stored every expression: it never did.)

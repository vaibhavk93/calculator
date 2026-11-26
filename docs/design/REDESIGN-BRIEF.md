# Calc redesign: the shared brief (Round 43, 2026-11-25)

Every design agent reads this first. It holds the owner's request, the rules that do not move, the decisions shared by all
canvases, and how a canvas is built and checked. Each agent owns ONE canvas and ONE area (section 7).

## 1. What the owner asked for (summary of their words)

- **Full freedom, from first principles.** "If you want a complete rehaul, go ahead", if it makes the user's life easier.
  Fewer steps wherever possible. Modern, premium feel. Animation, transitions, iconography, images or banners where they
  help. "Think openly but do not forget the use cases."
- **Every case designed**: happy, edge, empty, error, negative, permission, first-run, large numbers, 200% font. "So that
  we know exactly how it should look and feel and we just select and build."
- **User flows / screen flows** marking every journey, so flows are easy to follow and track.
- **QA of the designs** (the owner asked for it, so checking your own work is wanted here).
- **Themes:** about 10 exploratory themes, then the best 3, each in dark and light, for the user to choose in the app.
- **SMS review cards:** better reading and categorisation of bank messages; when information is missing, the user picks
  from pills or a dropdown on the card rather than typing, but can always type their own; swipe right to approve, left to
  dismiss, a short vibration when required fields are not complete. Research: `docs/research/SMS-REVIEW-RESEARCH-2026-11-25.md`.
- Reviewed on the web in Claude Design (claude.ai canvases), with comments for changes.

## 2. What Calc is

A personal Android app (iOS later) for one person in India: everyday maths (calculator, scientific, history), ~60 money
tools (EMI, SIP, PPF, FD, income tax old vs new, GST, capital gains...), notes, lists and to-dos, reminders for dues,
and a budget that can add expenses from bank SMS (read on the phone only). Local-first and offline (one network call:
currency rates). No accounts, no ads, no analytics. Read `CLAUDE.md`, `docs/PRD.md` (what each screen does),
`docs/DESIGN-SYSTEM.md`, `docs/UX-GUIDELINES.md`, `docs/FORMS-AND-SHEETS.md`, `docs/BUDGET-PLAN.md`,
`docs/NOTES-TODO-PLAN.md`, `docs/SMS-CAPTURE.md` as needed for your area. Screens today: `src/features/*`.
Screenshots of today's app: run nothing; ask the main session if you need them, or read the code.

## 3. Rules that do not move

- Bank-message text never leaves the phone. Only parsed fields are kept; "View message" shows it on the device only.
- Money is exact (Decimal); Indian grouping `₹12,34,567.89`; "lakh"/"crore" helpers under rupee fields.
- Errors are plain words ("Can't divide by zero", "Too large to show"), never "Invalid input" or "NaN".
- Every delete is undoable. The system back button is never required: every screen has a visible Back, every sheet a
  close (X) top-right, and a sheet's one main action is a footer button.
- Every control at least 44 px in one direction (tap area). Text contrast 4.5:1 (3:1 at 24 px+), UI parts 3:1.
  Meaning never by colour alone (a sign or a word too). Screen readers get every action (swipes have buttons).
- `--accent` means "you can act on this", never "good". `--positive`/`--negative` are the only good/bad colours, used
  only where good and bad are unambiguous (over budget, money saved), never on a plain fact.
- Pre-filled example values in calculators are intentional: keep them, marked as examples.
- Tool ids and field ids never change (only labels, order, layout may).
- Today's visual bans (enforced by tests): no box-shadow, no gradients, no backdrop blur, no uppercase+letter-spacing,
  no coloured side-stripe borders, no nested cards, radius only 4/10/20 or 0. **You may propose changing a ban** if the
  premium feel truly needs it, but only through a theme token (e.g. `--shadow-1` for sheets) and listed under "Rule
  changes proposed" with the reason. The owner decides.

## 4. Shared decisions (all canvases use these, so the app reads as one)

- **Frames:** phone artboards 390 x 844. Layouts must also hold at 360 px wide; show 200% system font for the key
  screens of your area (one artboard each is enough), and long numbers (₹12,34,56,789.50).
- **Navigation proposal: 4 tabs** `Calc · Tools · Money · Notes` (today 5: Calculate, Tools, Notes, Due, Budget).
  Money = Spending (budget, the review inbox with a count badge on the tab), Upcoming (dues, reminders, autopay
  notices, card bills) and Net worth (holdings). Notes = notes, lists, to-do. Settings: a gear at the top right of each
  tab's root screen. Show the old vs new structure once (canvas of the main app, section 7) with step counts for the
  top jobs before and after. If your area finds this proposal wrong, say so in your notes rather than silently diverge.
- **Tab bar:** 64 px, icon 24 + label 12, active = accent icon and label, a badge for the review count.
- **Header:** 52 px min; Back (44 px) + title (one line at 100% font, wraps at 200%) + at most two icon actions + at
  most one primary text action (rightmost). Tab roots have a larger title.
- **Sheets:** bottom sheets, X top-right, title, content, footer with the one primary button; drag handle.
- **Pills/chips:** 36-40 px visual, 44 px tap, `--r-pill`; selected = `--accent-soft` fill + `--accent-text` + a check.
- **Inputs:** label above (sentence case), value in mono, unit (₹, %, years) inside the row, hint only while focused.
- **Lists:** rows with hairline separators, not boxed cards. Cards only where a thing is a self-contained object
  (an SMS review card, a saved calculation).
- **Snackbar:** above the tab bar, one line, Undo on the right, 6 s.
- **Icons:** one stroke family (24 grid, 1.75 stroke, round caps/joins, Lucide-like), drawn as inline SVG, decorative
  ones `aria-hidden`. Same icon = same meaning everywhere.
- **Illustration:** simple line drawings in theme colours for empty states and onboarding (inline SVG, no photos).
- **Motion:** tokens in `themes.css` (`--dur-fast` 120, `--dur` 200, `--dur-slow` 320 ms, `--ease`, `--ease-spring`).
  Describe motion in notes; show key frames as separate artboards where it matters (card swipe, sheet open, result
  change). Respect the phone's "remove animations" setting (say what replaces each motion).
- **Haptics:** threshold tick when a swipe will act; a short double buzz (about 2 x 40 ms) when an action is refused
  for missing information; none on plain taps unless the user turned "Vibrate on key press" on.

## 5. Themes (the contract)

`themes.css` (a copy is in each canvas as `project/themes.css`) defines CSS variables for three themes `a`, `b`, `c`, each
in `dark` and `light`. **Every artboard root** carries `data-theme="{{theme}}" data-mode="{{mode}}"` and two tweaks:
`"theme":{"editor":"enum","options":["a","b","c"],"default":"a"}` and `"mode":{"editor":"enum","options":["dark","light"],"default":"dark"}`
(fall back with `this.props.theme ?? 'a'` in `renderVals()`). Artboards use ONLY `var(--...)` colours, fonts, radii and
shadows from `themes.css` (no raw colours, like the app's own rule). Link it in each artboard's `<head>` right after the
`support.js` line: `<link rel="stylesheet" href="./themes.css">`. Variables: see the file's comments.

Until the themes canvas finishes, `themes.css` is a PLACEHOLDER (today's palette for a, b and c). The themes agent writes
the final file (first line `/* FINAL`) to the shared path; the main session then copies it into every canvas, so every
artboard switches at once. For the key screens of your area, add one "matrix" artboard that shows the screen 6 times
(a/b/c x dark/light) with `<dc-import>` of the screen's artboard and `theme`/`mode` props.

## 6. How a canvas is built and checked

1. Create your canvas: Artifact publish with `type_url` `https://claude.ai/artifact/QKN21svewxgyPb6SYRqWnd`, your
   `title`, no files, `auto_open: "after_first_write"`. The result carries the Design type's instructions and
   `format.md`: follow them exactly (canvas.json first, then one artboard per publish). Your root folder is
   `<scratchpad>/redesign/<area>/` (the main session gives the absolute path); copy the shared `themes.css` into
   `<root>/project/themes.css` and send it with your first publish.
2. Organise with `pages` (e.g. Overview, Flows, Screens, States, QA) and `title1` notes over each row; sticky notes say
   what each artboard decides and why.
3. **Flows:** for each journey, one flow-map artboard (boxes and arrows built from separate elements, per the type's
   `diagrams.md`) naming every step and branch (happy, error, cancel), AND real links between the screen artboards so
   Play walks the journey. Mark the interactive ones `is_interactive: true`.
4. **States:** for each screen list its states (default, empty, loading if any, error, permission, long content, 200%
   font, first-run) and draw every one that changes the layout or the words.
5. **QA (the owner asked for it):** a QA page with a checklist artboard: every journey and state from your scope with a
   link and a result; contrast of every text/background pair used, computed for all six theme/mode combinations once
   the FINAL themes arrive (a small node script is fine); 44 px targets; copy rules (section 3); screen-reader labels;
   swipe alternatives. Fix what fails, then record the result.
6. **Save as you go** (token limits): publish after every artboard. Keep `docs/design/<area>.md` in the repo up to date:
   canvas URL, artboard index with links (`<url>#artboard-<name>`), decisions, states covered, rule changes proposed,
   open questions for the owner. Do NOT commit and do NOT touch `src/`, `android/` or the phone; the main session commits.
7. Final report to the main session: canvas URL, what is on it, decisions, open questions, anything unfinished.

## 7. Who owns what

| Canvas | Area | Owns |
|---|---|---|
| Calc redesign: themes and visual language | `themes` | 10 explorations, the best 3 (a/b/c, dark + light) and why, the FINAL `themes.css`; fonts; icon set sheet; illustration style; motion spec; component sheet (buttons, pills, inputs, rows, sheets, snackbars, tab bar, header) in all 6 combos; Settings > Appearance (choosing theme and mode) |
| Calc redesign: SMS review | `sms-review` | capture on/off and privacy, notifications from captured messages, the review deck (swipe cards), every transaction kind and missing-information case, duplicates, transfers, card bills, refunds, failed, autopay notices, couldn't-read lane, skipped list, rules offered after an edit, bulk actions, undo, All set, errors |
| Calc redesign: Calc and Tools | `calc-tools` | IA overview (old vs new, step counts), calculator (basic, scientific, landscape), history, paste/undo cases, errors, Tools catalogue and search, a tool page pattern (EMI, SIP, income tax) with results, save/remind/share, 200% font |
| Calc redesign: Money | `money` | Money tab: Spending home (month, limits, over-limit, categories), add/edit expense (quick add), payment methods, Upcoming (dues, reminders, mark paid, snooze, advance tax), Net worth and holdings, empty and error states (the review deck itself belongs to `sms-review`; link to it) |
| Calc redesign: Notes, Settings, first run | `notes-settings` | Notes, lists, to-do, reminders on notes, search; Settings (all sections), backup/restore (locked backups, newer-backup warning), Lock Calc screen, hide in recents, onboarding/first run and tours, storage-failure banners, launcher shortcuts' landing states |

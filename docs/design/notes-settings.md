# Design: Notes, Settings, first run (area `notes-settings`)

**Canvas:** https://claude.ai/artifact/6p6dfyaDyzcNwBZLXik9iq ("Calc redesign: Notes, Settings, first run"). Private until
the owner shares it from the page's Share menu.
**Status (2026-11-26):** complete, 28 artboards on 8 pages, FINAL `themes.css` (a Graphite, b Marigold, c Aurora) applied.
Contract: `docs/design/REDESIGN-BRIEF.md`.

Source files (scratch, not committed): `<scratchpad>/redesign/notes-settings/project/`: `canvas.json`, `themes.css`
(copy of the shared FINAL file), `ui.css` (shared component classes; only theme variables, `var(--r-*)` radii, sizes in
`em` so a `.f200` phone shows 200% font), one `.dc.html` per artboard. Every artboard has `theme` (a/b/c) and `mode`
(dark/light) tweaks.

## Artboard index

Link form: `https://claude.ai/artifact/6p6dfyaDyzcNwBZLXik9iq#artboard-<name>`.

| Page | Artboard | What it decides |
|---|---|---|
| Overview | `Main` | Summary, decisions, step counts, page index |
| Flows | `FlowNoteReminder` | Note with a reminder: 4 taps after typing (was 6); branches: empty, notifications off, change/remove |
| Flows | `FlowListTotal` | List to total and split (₹45,700 / 4 = ₹11,425); branches: from a note, line with no number, uneven shares |
| Flows | `FlowBackupRestore` | Old phone backup (locked) and new phone restore; every failure branch listed |
| Flows | `FlowLock` | Turn on Lock Calc via a check with the phone's prompt; no screen lock, cancelled |
| Flows | `FlowFirstRun` | 3 taps to the calculator (1 with Skip); restore, Money off, bank-message set-up |
| Notes | `NotesEmpty` | First visit: no filter controls at all (was five rows, I5); three start choices |
| Notes | `NotesHome` (interactive) | One list for all kinds, kind chips with counts, pinned, saved-calc card, capture bar, gear dot |
| Notes | `NoteEditor` (interactive) | Full-screen editor, autosave, reminder chip, bottom toolbar (checklist, amounts, tag, share, delete) |
| Notes | `ReminderSheet` (interactive) | Date pills, date/time, repeat, heads-up, "notifications off" variant (tweak `perm`) |
| Notes | `ListTotal` (interactive) | Total on top, ticked/left, split stepper, add-line bar |
| Notes | `TodoView` (interactive) | Overdue (icon + "2 days late"), Today, Upcoming, No date, Done collapsed, Undo snackbar |
| Notes | `NotesStates` | Search, no match, saved calc whose tool is gone, delete + undo, card view, very long note and ₹1,23,45,678.50 |
| Notes | `Notes200` | 200% font at 360 px: labels only on the active tab, amounts wrap under titles |
| Notes | `NotesMatrix` | NotesHome in a/b/c x dark/light |
| Settings | `SettingsRoot` (interactive) | Search, the one backup nudge (tweak `nobackup`), 9 rows each showing its current value |
| Settings | `SettingsPages` | Search results, Numbers, Calculator, Privacy, Show in the app, About |
| Settings | `RemindersStates` | Health check (notifications, exact time, battery), blocked state with per-line fixes, reliable sheet, test reminder + "did it ring?" |
| Settings | `Settings200` | Settings root at 200% / 360 px |
| Settings | `SettingsMatrix` | SettingsRoot in a/b/c x dark/light |
| Backup | `BackupStates` | No backup yet, backed up, weekly copy failed, saved (send a copy elsewhere) |
| Backup | `ExportLocked` | Passphrase: empty, weak (allowed), mismatch, ready |
| Backup | `RestoreStates` | Pick (known copies first), wrong file, damaged, too large, wrong passphrase, newer Calc, Replace everything (counts), restored + Undo |
| Lock | `LockStates` | Turning on, prompt open, cancelled, could not open, no screen lock, recent apps blank card |
| First run | `WelcomeStates` | Welcome + promise + Restore, what to show, bank-message offer, calculator landing, update notes sheet |
| First run | `ToursStates` | Quiet tip row (replaces underlined accent links, I4), tour sheet with "Try it", Tips and tours page |
| First run | `ShortcutsBanners` | Add expense / New note / Upcoming landings; data unreadable, save failed, newer data read-only |
| QA | `QA` | Journeys, states, contrast for all 6 combos, rule checks, fixes made |

## Decisions

1. **Notes is one list of four kinds** (note, list with amounts, to-do, saved calculation). Kind is a chip filter with
   counts, not today's Notes / To-do switch. Search, kind chips and tags appear only when they can do something
   (search at 6 items, chips at two kinds, tags once used). Fixes I5.
2. **Capture bar at the bottom** of Notes ("Write a note…" + list icon + to-do icon) replaces + then choose a kind.
   New note: 1 tap. On the To-do filter it reads "Add a to-do…", Enter adds an undated to-do.
3. **Notes autosave**; no Save button in the editor ("Saved" status in the header). An empty new note is discarded on
   Back. Sheets keep a footer Save (reminder, passphrase).
4. **Saved calculations stay cards** (self-contained object); everything else is a hairline row. A calculation whose
   tool is gone keeps its result and says so in plain words, with no error colour.
5. **Lists with amounts** show the total at the top, Ticked / Left, and Split between N (equal shares only).
6. **Settings is two levels**: a root of 9 groups where each row shows its current value, plus Settings search
   (matches synonyms such as "dark", "PIN", "fingerprint", "SMS"). Groups: Appearance (themes canvas), Numbers,
   Calculator, Reminders, Privacy (Lock, Hide in recents, Bank messages), Show in the app, Backup and export,
   Tips and tours, About.
7. **The backup reminder lives in one place**: the Settings root notice and the Backup page (plus a small dot on the
   gear icon). Never a snackbar or a banner on other tabs (fixes I3). The only banner allowed on every tab is "Changes
   aren't being saved" (data at risk).
8. **Reminders page is a health check** of three lines (notifications, exact time, battery), each with its own fix
   button, and a test reminder that asks "Did it ring?"; "No" opens Make reminders reliable.
9. **Restore lists the copies Calc already knows** (weekly copies, last export) before the file picker, shows
   now-vs-backup counts before Replace, and **restore is undoable for 7 days** (what was on the phone is kept aside),
   so "every delete is undoable" holds for restore too.
10. **A backup from a newer Calc** (Q10): warn first; primary "Update Calc first", secondary "Restore what this version
    knows".
11. **Lock Calc** turns on only after a successful check with the phone's prompt; turning it off also asks. Calc stores no
    PIN. "Hide in recent apps" is a separate switch (blank card, no screenshots).
12. **First run is three screens** (Welcome with the privacy promise and "Restore a backup"; What to show; the
    bank-message offer only if Money is on), Skip on each, then the calculator. No permission prompt before the user
    picks a feature that needs it. The bank-message Set up hands off to the `sms-review` canvas.
13. **Tours are offered by a quiet tip row** (ink-2, 48 px, X to hide, first 3 visits to a tab), replacing the large
    underlined accent links (I4). Tours end with "Try it", which opens the real screen.
14. **Update notes** show once after an update as a sheet of at most three "you can now…" lines; never at first run.
15. **200% font**: inactive tabs show icons only (each with an aria-label); the active tab keeps its label.

## Rule changes proposed

- None to the bans. Sheets use `--shadow-2` only through the token (the themes canvas owns whether it is non-`none`).
- `docs/FORMS-AND-SHEETS.md`: allow **autosave without a footer Save** for full-screen editors (notes, lists), keeping
  the footer button for sheets. Today's rule reads as "every form has a footer primary".
- `docs/DESIGN-SYSTEM.md`: selected chips and primary buttons take a `--accent-edge` border (added by the FINAL themes)
  so they meet 3:1 in light mode.

## Open questions for the owner

1. Notes as one list with kind chips (designed) vs keeping today's Notes / To-do switch?
2. Capture bar: should Enter save a note straight away (designed), or open the editor first?
3. Restore undo kept for 7 days: fine to hold a second copy of the data that long?
4. Split: equal shares only for now, or "who paid what" (settle-up) later?
5. Hide in recent apps also blocks screenshots of Calc (Android ties the two). Acceptable?
6. Should turning Lock Calc off require the phone's prompt (designed) or just the switch?
7. Settings search synonyms: any words you use for settings that should be added?

## Unfinished / notes for the build

- Mock inputs are drawn as text boxes; the build uses `FormField` and `PickerSelect`.
- The calculator keypad on `WelcomeStates` is context only; the calc-tools canvas owns it.
- Add expense and Upcoming landings show only the entry state; their screens belong to the money canvas.
- Contrast script: `<scratchpad>/qa-scripts/contrast.mjs <themes.css>` (168 checks, 0 fails on FINAL).

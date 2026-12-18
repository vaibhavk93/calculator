# Backup for every module, and choosing sections (2026-12-18)

Read-only review of the committed code (HEAD `79fea5b`, branch `r1/phase1-data`). Nothing in the app was changed.
The owner asked (18 Dec): data safety must cover Notes, reminders and the other modules, not only Budget. The person must be able
to choose which sections to back up and which to restore (for example Budget or not, Notes or not).

Line numbers are for HEAD. Related findings already logged: DAT-1, DAT-2, DAT-6, DAT-10 (`2026-12-18-audit-data.md`) and REM-7
(`2026-12-18-audit-reminders.md`). This page does not repeat them in full.

## How it works today, in five lines

- The backup file holds the whole store snapshot: `buildBackup` wraps `snapshot()` with `kind`, `schemaVersion`, `exportedAt` (`src/store/backup.ts:8-18`, `src/store/app.ts:2500-2503`).
- The same `migrate` and `sanitize*` that read storage read a backup (`backup.ts:35-58`, `persistence.ts:699-729`).
- Restore replaces every slice at once (`app.ts:2481-2498`). The screen says "Replace everything" (`BackupScreen.tsx:125-150`).
- A guard test fails when any declared field is missing from the round-trip fixture (`backupRoundTrip.test.ts:295-322`). So no field is lost today.
- A section missing from a file is treated as empty, not as "keep mine" (`restore.test.ts:11`, test K16: a settings-only file empties everything else).

## 1. TODAY: what is in the backup, what comes back

"In file" means inside the JSON. "Restored" means it reaches the store and storage. Every restore today is **replace everything**:
there is no merge and no question per area. The only guard is the optional "Back up this phone first" button (`BackupScreen.tsx:142`).

### Calculator and Tools

| Data | In file | Restored | Lost or reset on restore | Where |
|---|---|---|---|---|
| History (expression, result, time, name `memo`, `locked`) | yes | yes, replaces | Capped to 200; named and locked rows kept first | `persistence.ts:227-242` |
| Memory (M+) | yes | yes, replaces | none | `persistence.ts:723` |
| What is on the display (`input`) | yes | yes, replaces | A damaged `fresh` flag reads as mid-typing | `persistence.ts:244-251` |
| Unsaved tool inputs (`drafts`, last inputs per tool) | yes | yes, replaces | At most 40 tools | `persistence.ts:272-282`, `app.ts:2494` |
| Saved calculations (cards of kind `tool`) | yes | yes, replaces | They live in `cards`, shown on the Notes tab | `persistence.ts:293-336` |
| Tapes and lists (cards of kind `tape`, checklist flag) | yes | yes, replaces | At most 1,000 lines a tape | `persistence.ts:284-291` |
| Tool use counts, pinned tools, open-into tool | yes (in settings) | yes, replaces | none | `persistence.ts:162-164,145` |
| Angle (deg/rad), decimals, number system | yes (in settings) | yes, replaces | none | `persistence.ts:141-144` |
| Undo stack of the keypad, selection | no | reset to empty | By design | `app.ts:2485-2486` |

### Notes and To-do

| Data | In file | Restored | Lost or reset on restore | Where |
|---|---|---|---|---|
| Notes (kind `text`), title, body, tags, pinned | yes | yes, replaces | Empty notes dropped; at most 5 pinned | `persistence.ts:293-336` |
| To-dos (kind `task`), done and `doneAt` | yes | yes, replaces | A task with no title dropped | `persistence.ts:305,317` |
| Trash (cards with `deletedAt`) | yes | yes | Older than 7 days stays until the next time the app comes to the front | `app.ts:562-573`, `boot.ts:76` |
| Card view on/off for Notes | yes (settings) | yes | none | `persistence.ts:167` |
| "Export notes" text file | separate file | **cannot be restored** | Leaves out to-dos (`notes.ts:77-79`) | `BackupScreen.tsx:62-74` |

### Due and reminders

| Data | In file | Restored | Lost or reset on restore | Where |
|---|---|---|---|---|
| Reminders (due date, repeat, `anchorDay`, `leads`, `afterDays`, `every`, `done`) | yes | yes, replaces | **A reminder whose card is not in the file is dropped** | `persistence.ts:338-392` (drop at 343) |
| Payment history on a reminder (`paidAt`, amount, `estimate`) | yes | yes | Last 200 kept | `persistence.ts:386-388` |
| Snooze | yes | yes | A snooze is just a new `dueAt`; no separate field | `app.ts:2303-2304` |
| Helper cards (advance-tax pack, bill cards) | yes | yes | They are ordinary cards plus reminders | `app.ts:727-737` |
| Reminder time, quiet hours, advance-tax offer, Due card view | yes (settings) | yes | none | `persistence.ts:147-149,168` |
| Alarms scheduled on the phone | no (phone only) | **re-armed automatically**: the effect re-plans whenever `reminders` changes | Needs notification permission; exact-alarm and battery settings are not checked | `App.tsx:121-154` |
| Fire log ("may not have shown" check) | no, by design | not touched | none | `lib/delivery.ts:4-16` |

### Budget (and Portfolio)

| Data | In file | Restored | Lost or reset on restore | Where |
|---|---|---|---|---|
| Entries: amount, date, category, mode, card, note, `settlement`, `refund`, `income`, `recurringId`, `auto`, `edits`, `paidFrom` | yes | yes, replaces | An instrument that is deleted or does not fit the mode is cleared; the entry stays | `persistence.ts:470-506` |
| Categories, subcategories, `limit`, `limitByMonth`, `months` | yes | yes | none | `persistence.ts:405-432` |
| Overall limit and `overallByMonth` | yes | yes | none | `persistence.ts:514` |
| Cards and accounts: `statementDay`, `dueDay`, `creditLimit`, `annualFee`, `openingOwed`, `openingOwedOn`, `closedOwed`, `upiHandle`, `accountType`, `variant`, `holder` | yes | yes | none (planned `closedAt`, P6-4, must be added to the sanitizer and fixture; the guard test will catch it) | `persistence.ts:434-466` |
| Bills and subscriptions (`recurring`): `paused`, `pausedDue`, `pausedLeads`, `remaining`, `every`, `varies`, `autopay`, `addedThrough` | yes | yes | A card bill whose card is not a credit card is dropped. **Its due date lives in a reminder, not here** | `persistence.ts:634-675` |
| Merchant rules | yes | yes | A rule whose category never existed is dropped | `persistence.ts:610-625` |
| Inbox from bank messages (all parsed fields, `nature`, `ownKind`, `direction`, `txn`, `unnamed`, `resolvedAt`) | yes | yes | `entryId` dropped when its entry is gone | `persistence.ts:524-567` |
| Learned payees, `payeeKinds`, `autoLog`, `smsSeen` fingerprints | yes | yes | none | `persistence.ts:570-607,514` |
| `billNudged` (dismissed Home bill rows) | yes | yes | Rows for unknown cards dropped | `persistence.ts:514` |
| Portfolio holdings and values | yes | yes, replaces | none | `persistence.ts:716,727` |
| Bank message settings: `smsMode`, `smsIgnored`, `smsAutoPausedAt` | yes (settings) | yes | none | `persistence.ts:171-174` |
| "Capture bank messages" (`smsCapture`) | yes | yes, **but the phone side is never told** | Shows On while nothing is caught, or the reverse (DAT-1, REM-7) | `App.tsx:285-295` |
| Hide amounts (eye) | no, by design | not touched | none | `PortfolioScreen.tsx:51` |
| Message reader log, its salt, SMS consent | no, by design | not touched | none | `lib/sms.ts:49-84`, `ImportScreen.tsx:82` |

### Settings

| Data | In file | Restored | Lost or reset on restore | Where |
|---|---|---|---|---|
| Theme, colour theme, header colour, start tab, haptics, keep awake, copy format, tours, tips, Show in the app (`modules`) | yes | yes, replaces | Old `accent` maps to a theme | `persistence.ts:134-178` |
| App lock, blank in recents | yes | yes | Lock takes effect next launch; a phone with no screen lock opens and says so | `LockScreen.tsx:22-25`, `App.tsx:263-268` |
| Weekly backup on/off | yes | yes, replaces | **An old file can switch weekly backup off without a word** | `persistence.ts:152` |
| `lastBackupAt`, `lastAutoBackupAt`, `backupNudgedAt`, `backupDismissedAt` | yes | **yes, overwritten from the file** | This phone's own backup dates are replaced by the file's | `persistence.ts:151-157` |

## 2. GAPS

1. **All or nothing.** One file, one Restore, one button "Replace everything" (`BackupScreen.tsx:116-119,145`). No way to back up or restore only Budget, only Notes, only reminders.
2. **No way back after a restore.** `restore` clears the snack and undo (`app.ts:2495-2496`). No automatic safety copy. A person who used a new phone for a few days and then restores loses those days (DAT-6).
3. **A missing section wipes that area.** `migrate` turns a missing slice into empty or a starter set (`persistence.ts:722-726`, test K16). A future partial file opened by today's build would empty everything it does not carry.
4. **Bills span three stores.** A bill is `budget.recurring[i]` + a task card in `cards` (`recurring.cardId`) + a reminder on that card (which holds the due date). Card bill reminders are the same. Split any of the three and the bill stops ringing or becomes a plain to-do (`app.ts:758-766`, `recurring.ts:135`).
5. **Phone state is copied, not checked.** `smsCapture` is not pushed to the phone (DAT-1, REM-7). Backup dates and the weekly-backup switch come from the file. Notification permission is asked only when a plan is made; exact alarms and battery optimisation are not checked after a restore on a new phone (`App.tsx:146`, `ReliableRemindersSheet.tsx`).
6. **Due bills wait.** `addDueBills` runs only at launch and when the app comes back to the front (`App.tsx:271-280`). Bills that fell due since the backup date are not added until then. Trash older than 7 days in the file also waits.
7. **Notes text export cannot come back.** It is plain text and leaves out to-dos (`notes.ts:77-85`). Only the full backup restores notes.
8. **The damaged copy is not in any backup** (`vkcalc.data.bad`, DAT-2). That one is a separate fix.

What is fine and should stay: every stored field round-trips (guard test); reminders re-arm on their own after a restore; locked backups (AES-GCM, PBKDF2 600,000 rounds) already exist (`lib/backupCrypto.ts`); size is checked before reading (`backup.ts:32`); a newer file warns first (`BackupScreen.tsx:132-137`); Android cloud backup is off (`allowBackup=false`).

## 3. DESIGN: choosable sections

### 3.1 The five sections and who owns what

One pure function decides ownership, so export, restore, sizes and tests all agree. Suggested home: `src/store/backupSections.ts`
(store layer; it reads `PersistedData` only).

`billCardIds` = every `budget.recurring[].cardId` (live, paused and stopped).

| Section | Contains | Settings fields it owns |
|---|---|---|
| **Calculator and Tools** | `history`, `memory`, `input`, `drafts` | `toolUse`, `pinnedTools`, `startupTool`, `keepHistory`, `angle`, `dismissedTips` |
| **Notes and To-do** | every card **not** in `billCardIds`: notes, to-dos, tapes and lists, saved calculations (with Trash) | `notesCardView`, `tours.notes` |
| **Reminders (Due)** | every reminder **not** on a bill card (to-do dates, saved-calculation reminders, advance-tax pack) | `reminderTime`, `quietHours`, `showAdvanceTaxOffer`, `dueCardView`, `tours.due` |
| **Budget** | all of `budget` (entries, categories, limits, cards and accounts, bills, rules, inbox, learned payees, `payeeKinds`, `autoLog`, `smsSeen`, `billNudged`), `portfolio`, **plus the bill cards and their reminders** | `smsMode`, `smsIgnored`, `smsAutoPausedAt`, `budgetStart`, `tours.budget` |
| **Settings** | look and behaviour | `theme`, `colorTheme`, `themeNote`, `headerColor`, `numberSystem`, `decimals`, `startupTab`, `haptics`, `keepAwake`, `copyFormat`, `modules`, `autoBackup`, `appLock`, `blankInRecents` |

Decision: saved calculations and tapes go with **Notes and To-do**, because they are cards and live on the Notes tab. The
Calculator section is history and what was typed. The row hint says so: "Notes, lists, to-dos and saved calculations".

Never restored from a file (this phone's own facts): `lastBackupAt`, `lastAutoBackupAt`, `backupNudgedAt`, `backupDismissedAt`,
`smsCapture`. They are written into the file (so a full backup stays a full copy) but kept from the phone on restore. After a
restore that brings Budget with capture on, the page offers "Turn on bank messages" (it needs the phone's permission).

### 3.2 Links between sections, and what to do

| Link | Field | Rule |
|---|---|---|
| Bill to its card and reminder | `recurring.cardId`, `reminder.cardId` | Budget **owns** them. They always travel with Budget. Nothing to ask. |
| Bill payment entry to its bill | `expense.recurringId` | Inside Budget. Nothing to ask. |
| Reminder to the card it sits on | `reminder.cardId` | **Include automatically.** Reminders without Notes: the file carries those carrier cards too, marked as linked. The Backup page says "Also takes 6 notes and to-dos these reminders belong to." |
| Notes without Reminders | reminders on those cards | **Warn.** "4 to-dos and saved calculations have dates. Without Reminders they come back without them." |
| Card bill rows, inbox, rules, learned payees to categories or cards | ids inside Budget | Inside Budget. The sanitizers already clear broken links. |
| Net worth card bills | read from Budget entries | Portfolio is in Budget, so they stay together. |
| `modules` hides Budget or Notes | Settings | Restoring Settings can hide a tab; the data is never touched (already true). |

Budget entries do **not** point at Notes cards directly. The only Budget-to-Notes links are bill cards and their reminders, which
Budget owns.

### 3.3 File format

- Keep `kind: 'vkcalc-backup'` for a **full** file (all five sections). Today's builds read it as now.
- A **partial** file uses a new kind, `vkcalc-backup-part`. Today's build refuses it ("That file isn't a Calc backup") instead of
  wiping the areas it lacks (gap 3). This is the safest way to keep older builds from doing harm.
- Add `backupFormat: 2` and a manifest:
  `sections: [{ id: 'budget', items: { entries: 1240, cards: 6, bills: 9 }, bytes: 812345 }, ...]`, plus `linked: { cardIds: [...] }` for carrier cards taken only because of Reminders.
- `data` stays the `PersistedData` shape, with only the chosen sections filled. `schemaVersion` stays the data schema (4). No data
  schema bump is needed, because the stored shape does not change.
- Old files (no `backupFormat`) load as **all five sections**, with today's meaning (missing = empty). Keep test K16 for them.
- A locked file wraps either kind, unchanged.
- File names: `vkcalc-backup-2026-12-18.json` for everything; `vkcalc-budget-notes-2026-12-18.json` for a part.
- Weekly automatic backup stays **everything**, always.

### 3.4 Backup screen (Save backup)

Build on the new Settings page shell (Step 7.3, P6-2) and the R1 board `F10-10-Backup`. The board today shows one "Save backup"
with a passphrase; it has no section ticks, so the board needs a new frame first (owner rule: board before build).

- A "What to back up" group: five rows, each a checkbox (44px), the section name, a count line ("1,240 entries, 9 bills") and a
  size in mono ("812 KB"). All ticked by default. A section with nothing in it shows "Empty" and stays tickable.
- Sizes: `JSON.stringify` of each section's slice when the page opens (about 13 ms at 20,000 entries).
- A dependency line appears only when needed (the warnings in 3.2), in plain words under the rows.
- One footer button: "Save backup" (or "Save 3 sections" when not all are ticked). Passphrase as on the board.
- Untick everything: the button is disabled and says "Tick at least one section".

### 3.5 Restore page

A full page (not a sheet), reached from "Choose a backup file".

1. After the file is read (and unlocked), show: date of the backup, "made by a newer Calc" warning if so, and the sections in the
   file. Sections not in the file are listed as "Not in this file" and cannot be ticked.
2. Each section in the file: a checkbox, ticked by default, with two lines: what the file has ("1,240 entries") and what it
   replaces ("Replaces 1,180 entries on this phone"). Settings says "Replaces your theme and other settings".
3. Dependency lines, as in 3.2. If Budget is ticked: "Bills and their reminders come with Budget." If Reminders is ticked without
   Notes: "The notes and to-dos these reminders belong to are added or updated. Your other notes stay."
4. Footer: "Restore 3 sections". No second confirm: the safety copy (step 5) is the way back.
5. Before anything changes: save a **safety copy** of the whole current data to storage (`vkcalc.data.beforeRestore`, one slot,
   replaced by the next restore) and, when the Calc folder is allowed, as `vkcalc-before-restore-2026-12-18.json` in Download/Calc.
   If the storage copy cannot be written, stop and say so.
6. After: a bottom Undo toast (6 seconds, countdown bar, as the owner's toast rule) and a row on the Backup page for 7 days:
   "Put back what was here before the restore (18 Dec)". Undo restores the safety copy as a full restore.
7. Then run the after-restore steps: `addDueBills()`, `purgeTrash()`, bring the phone's capture switch in line (DAT-1), keep this
   phone's backup dates, and if there are reminders and notifications or exact alarms are not allowed, show the existing
   "Reliable reminders" row.

### 3.6 Rules for a partial restore

- **Replace per section** (v1). The chosen section on the phone is removed, then the file's is put in. Other sections are untouched.
- **Budget replace**: remove the phone's `budget`, `portfolio`, the phone's bill cards (ids in the phone's own `recurring[].cardId`)
  and their reminders. Then add the file's budget, portfolio, bill cards and bill reminders. Otherwise the old bills linger in Due
  as plain to-dos.
- **Notes replace without Reminders**: phone cards that carry a reminder on the phone are kept (so no reminder is lost), all other
  non-bill cards are replaced. Say how many were kept.
- **Reminders replace without Notes**: remove the phone's non-bill reminders; add the file's; **upsert** their carrier cards by id
  (the file's version wins).
- **Id clashes**: ids are UUIDs (`app.ts:543-546`), so the same id means the same item. Replace removes before it adds, so there is
  no clash. If an upserted carrier card has the id of a phone bill card, give it a new id and rewrite its reminders.
- **Pointers to something not in the file**: inside Budget the sanitizers already clear them (deleted card, missing category). A
  bill in the file without its card or reminder (a hand-edited file) is kept but paused, with "Set the next due date" on it.
- **Settings replace**: copy the Settings fields of 3.1 only; device fields stay from the phone.
- **Merge** ("Add what is missing, keep mine") is a later option for Notes and Budget entries: add by id, keep the phone's copy
  on a clash (cards: keep the newer `updatedAt`). Not in v1.

### 3.7 Privacy

- The file is written to Download/Calc on the phone and goes nowhere else unless the person shares it. No cloud, no account.
- Locked files already exist. When Budget is ticked, offer locked first (the board's main path), because it holds card last 4
  digits, banks, UPI ids and payees (DAT-10).
- Never in any file: message text, the reader log and its salt, SMS consent, the fire log, the hide-amounts flag.
- The safety copy in storage stays on the phone and is deleted after 7 days or the next restore.

### 3.8 Tests

- Ownership: every field of `PersistedData` belongs to exactly one section or the device list (extend the existing guard test so a new field fails until it is placed).
- Round trip per section: pick one section, build, parse, restore onto a different phone state; only that section changes.
- Old full file (no manifest) restores as everything; K16 still holds for it.
- A partial file is refused by the current `parseBackup` (old-build safety).
- Budget alone: bills keep ringing (card plus reminder present), old phone bill cards are gone, `expense.recurringId` intact, card bill reminders intact.
- Reminders alone: carrier cards upserted, other notes untouched, no orphan reminder dropped.
- Notes alone: phone cards with reminders kept; dated to-dos from the file arrive without dates; warning count right.
- Settings alone: theme changes; backup dates and `smsCapture` keep the phone's values.
- Safety copy written before any change; a failed write stops the restore; Undo brings back the exact previous data.
- After-restore: `addDueBills` ran, reminders re-planned, capture switch synced.
- Locked partial file round trip.
- Sizes and counts on the page match the slices.
- e2e (`e2e/smoke.mjs`): tick and untick, save, restore two of five, Undo; screenshots at 360/412 px, 200% font, dark and light.

## 4. EFFORT: build list for the roadmap

| Step | What | Size |
|---|---|---|
| B.1 | `backupSections.ts`: ownership (`sectionOf`), `pickSections(data, ids)`, counts and sizes; extend the field guard test | S |
| B.2 | File format 2: `vkcalc-backup-part` kind, manifest, `linked` cards; `parseBackup` returns the sections; old files load as everything; tests | S |
| B.3 | `restoreSections(phone, file, ids)`: pure, all the link rules of 3.6, device fields kept; the test matrix of 3.8 | M |
| B.4 | Safety copy before restore, Undo toast, "Put back" row for 7 days; tests | S |
| B.5 | After-restore steps: `addDueBills`, `purgeTrash`, capture switch sync (closes DAT-1, REM-7), reminder reliability prompt | S |
| B.6 | Canvas: add section ticks to `F10-10-Backup` (dark and light) and draw the Restore page board; owner looks before the build | S |
| B.7 | Backup page: five ticks with counts and sizes, dependency lines, Save backup with passphrase, file names (on the Step 7.3 shell) | M |
| B.8 | Restore page: what the file holds, ticks, "Replaces ..." lines, warnings, Restore N sections, done state | M |
| B.9 | e2e smoke and screenshots; docs (`ARCHITECTURE.md` storage, `TESTING.md` phone checklist: restore on a second phone, reminders ring) | S |
| Later | Merge mode for Notes and Budget entries | M |

Order: B.1, B.2, B.3, B.4, B.5 (store and tests, no UI; can start now). B.6 in parallel. B.7 and B.8 after Step 7.3. B.9 last.
Whole feature: **L** (three M steps: restore logic, Backup page, Restore page; plus six S).

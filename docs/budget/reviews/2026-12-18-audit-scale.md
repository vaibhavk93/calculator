# Audit lens 6: privacy, policy and scale (2026-12-18)

Read-only audit of the committed state (`bb92248`, branch `r1/phase1-data`) in a clean worktree. No app code, tests or canvas changed.
Ranked by what a heavy user (15 cards, bank-message capture on, 15 to 25 entries a day) runs into within 2 years.

## How it was measured

A throwaway benchmark (in the worktree only, then removed) built 20,000 entries across 15 credit cards and timed the real functions on a Mac (M-series).
A mid-range Android phone is roughly 4 to 6 times slower (EVOLUTION-PLAN Q5 used CPU x4 to x6 for the same reason).

| Function at 20,000 entries | Mac |
|---|---|
| `summarise` (one month) | 1.8 to 3.4 ms |
| `trend` (6 months) | 12 ms |
| `cardBills` (15 cards) | 17 to 21 ms |
| `bellList` | 19 ms |
| `searchBudget`: no words / "swig" / sorted by amount | 7 / 16 / 57 ms |
| `JSON.stringify` of the whole saved data | 7 ms, **3.3 MB** (short notes; real notes and edit trails make it larger) |
| `JSON.parse` + `migrate` (every launch) | 32 ms |

The native half of a save (the bridge plus Android SharedPreferences rewriting a 3 to 5 MB XML file) was never measured. EVOLUTION-PLAN D5 says the same.

## Findings (most urgent first)

| Id | What goes wrong | Fix | Sev | Size | When |
|---|---|---|---|---|---|
| SCA-1 | Every change rewrites the whole data file through Capacitor Preferences, including each calculator key and each tool field (`boot.ts:33` puts `input` and `drafts` beside `budget`). At 2 years that is 2 to 5 MB per pause in typing, written through SharedPreferences (`apply()`, whole XML file) | Split the saved data into keys (input, drafts, settings, budget), so typing never rewrites Budget. Then move Budget into a file (atomic write), split by year | high | M | before release |
| SCA-2 | Silent loss at the cap. The message drain checks the 20,000 limit against the budget from before the batch (`inbox.ts:402`), so one batch can end above 20,000. The next launch keeps the first 20,000 and drops the oldest without a word (`persistence.ts:506`) | Count entries added so far inside `planDrain`. On load never drop entries; keep them and show a notice | high | S | before phone test |
| SCA-3 | The 20,000-entry cap (`budget.ts:743`) is a dead end. At 25 entries a day that is about 2 years 2 months. After that, adding fails, and automatic adds from bank messages and bills stop with no visible message (`inbox.ts:203`, `app.ts:737`, `app.ts:763`) | Raise the cap once the data is split (SCA-1), or archive closed years into their own file. Warn at 90% | med | M | before release |
| SCA-4 | `persist()` says "really on disk", but Preferences uses `editor.apply()` (asynchronous). The SMS queue is acked when the write has only reached memory. If the process is killed before the write finishes, captured messages are gone from both places | Native save with `commit()` or `AtomicFile` plus fsync, used for the SMS drain at least | med | S | before release |
| SCA-5 | The weekly automatic backup is plain JSON in the public Download/Calc folder (`App.tsx:236`, `backupFile.ts:69`), even with Lock Calc on. It holds every entry, card last 4 digits, notes and net worth. The Files app, a USB cable, or an app with all-files access can read it | When Lock Calc is on, lock automatic copies with a passphrase set once (key kept by Keystore). Otherwise say in Settings that the copy is unlocked | med | M | before release |
| SCA-6 | Reminder notifications show the amount (`notifications.ts:57`) on the lock screen, with Lock Calc on or off. No channel visibility is set | When Lock Calc is on, use a channel with private visibility, or leave the amount out of the body | med | S | before release |
| SCA-7 | Startup with large data reads one 3 to 5 MB string over the bridge, then parses it and runs `sanitize` on every entry, every launch, before first paint (32 ms on the Mac, about 150 to 250 ms on a phone, plus the SharedPreferences read) | Measure on the QA phone with a 20,000 seed. Run full `sanitize` only after an upgrade or a restore. Load old years later | med | M | before release |
| SCA-8 | Each saved entry recomputes `bellList`, which runs `cardBills`: two full passes over every entry for each card (`cardBill.ts:120,144`). Cards and accounts runs `cardOutstanding` for each card on every render (`PaidWithPage.tsx:232`, not memoised). The card form runs it plus `cardCostIn` on each keystroke (`InstrumentForm.tsx:322`) | One pass that groups entries by card, cached on the `expenses` array (WeakMap) | low | S | later |
| SCA-9 | Search sorted by amount makes a new Decimal in every comparison (`budgetSearch.ts:77,91`): 57 ms per keystroke on the Mac at 20,000, about 250 ms on a phone. Typing is not deferred | Convert each amount once, then sort. Use `useDeferredValue` on the search words | low | S | later |
| SCA-10 | "Show all" on Home draws the whole month in one go (`BudgetScreen.tsx:193`, `Infinity`). A heavy month is about 750 rows | Use `useShownRows`/`MoreRows`, as Search and Entries do | low | S | later |
| SCA-11 | Play Store plan B is not built. `build.gradle` has only debug, qa and release, and release ships READ_SMS, RECEIVE_SMS and the receiver. The privacy policy and declaration form are still to do (`PLAY-SMS-POLICY.md` rows 2, 3, 5). A listing that reads "Calculator" risks the reviewer judging that SMS is not the core feature | Add a store build type that removes the SMS permissions and receiver (`tools:node="remove"`). Write the policy. Lead the listing with budgeting | low | M | before release |
| SCA-12 | The one network call, live currency rates (`currencyRates.ts:28`), shows the phone's IP and the time of use to frankfurter.dev. "Nothing leaves the phone" in the policy draft is then not quite true. INTERNET is there only for this | Name the call in the privacy policy and Data safety form. Optionally add a "Live rates" switch | low | S | before release |
| SCA-13 | iOS later: the local plugins (BackupFile, SmsQueue, SmsInbox, AppLock, ReminderAlarms, BatterySettings) exist only for Android. `isNativePlatform()` is true on iOS, so a manual backup fails and the weekly copy reports `failed` forever with no message. Preferences on iOS is UserDefaults, which loads the whole multi-MB value at launch | Check `getPlatform() === 'android'`. On iOS use the share sheet or Filesystem, and file storage (SCA-1) | low | M | later |
| SCA-14 | The money logic lives in `src/lib` (`budget.ts`, `cardBill.ts`, `limits.ts`), but the "never touches the browser" test covers only `engine` (`architecture.test.ts:93`). A Capacitor or `window` import could creep into the money logic and break the iOS port | Apply that test to a named list of pure lib files, or move them to `engine/budget` | low | S | later |

## What is solid

- No analytics or tracking code. The only `fetch` is currency rates, and it sends no user data.
- `allowBackup="false"`: no Google cloud copy of the data.
- Capacitor `loggingBehavior: 'none'`. The logger is WARN in release, and no amounts are logged.
- The text of a bank message is never saved. Only parsed fields, fingerprints and masked templates are kept, and number senders are hidden.
- The SMS receiver is off until the person turns capture on, and is guarded by BROADCAST_SMS. The queue is encrypted with Keystore and capped at 500 messages and 30 days.
- The test SMS plugin is built only into debug and qa builds.
- Hide in recent apps (FLAG_SECURE) and the biometric lock both work.
- A backup passphrase uses AES-256-GCM with PBKDF2 at 600,000 rounds and a fresh salt and IV for each file.
- CSV export blocks formula injection and adds a BOM.
- A failed load never writes over the real data, and a damaged copy is kept aside.
- Search, Entries and Category draw 60 rows at a time.
- Main screens memoise their figures on the budget object.
- No idle timers. Saves wait 250 ms, and pending data is written when the app is hidden.
- Caps exist on Inbox (300), learned payees (200), payee kinds (200), fingerprints (5,000), edit trails (10) and history.
- `architecture.test.ts` enforces that the engine is pure.
- The backup size limit (25 MB) is checked before a file is read.

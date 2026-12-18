# Audit, lens 2: data lifecycle and safety (2026-12-18)

Read-only audit of the committed state (HEAD `bb92248`, branch `r1/phase1-data`), read in a clean worktree. Nothing in the app was changed.
Scope: storage, sanitize on read, schema 4 and old backups, backup and restore, Undo for deletes, failed writes, the 20,000 cap,
write cost, phone switch, clearing app data, start-up writes running at the same time, id stability.

Two findings were checked by running code in the scratch worktree (the test file was deleted afterwards):
- DAT-3: 100 stopped bills plus one live "Rent" bill, loaded through `migrate`: Rent is gone.
- DAT-4: 20,000 realistic entries make a 3.61 MB snapshot. `JSON.stringify` alone takes 13 ms on a Mac, before the bridge and the
  SharedPreferences write.

## Findings

| Id | Sev | What goes wrong | Where | Fix | When |
|---|---|---|---|---|---|
| DAT-1 | high | The phone-side capture switch is never brought back in line with `settings.smsCapture`. Restoring a backup (or opening empty after damaged data) can show "Off. Calc reads no messages" while the receiver keeps saving bank texts (up to 500 messages or 30 days). The reverse case shows "On" while nothing is caught. | `app.ts:2429` restore sets settings only; `setCaptureEnabled` is called only in `BankMessages.tsx:85` and `CaptureExplainer.tsx:64`; `SmsCapture.java` keeps its own flag | At start and after a restore, read `captureEnabled()` and the permission and make both sides agree. Off in the app turns the phone side off. On without permission turns the app off, or asks. | before phone test |
| DAT-2 | high | After a damaged load, the safety nets stop working. The copy kept under `vkcalc.data.bad` is never shown or exported. The banner can be closed. Automatic backup is on by default and its last-run time is null, so it runs at once and in about two weeks replaces all 3 good weekly copies with the near-empty data. An error thrown by `migrate` is also treated as damage. | `persistence.ts:751-763`, `StorageBanner.tsx:49`, `App.tsx:225-247`, `autoBackup.ts:13` | Add "Save the damaged copy" (banner and Backup screen). No automatic backup while the bad copy exists and nothing has been restored. Delete the copy once it has been exported or the person declines it. | before release |
| DAT-3 | medium | The 100-bill limit counts stopped bills when loading but only live ones when adding. Stopped bills are never removed, and each off/on of a card-bill reminder adds a new record. Once there are 100 records, the next launch silently drops the oldest one, which can be a live bill (rent). Its Due card stays but no longer adds entries. | `persistence.ts:670`; `app.ts:718` (liveBills), `app.ts:1269/1285` | Count only live bills when loading, with a high hard stop for damaged files. Clean up old stopped bills. Add a test. | before release |
| DAT-4 | medium | Every change rewrites the whole 3.6 MB blob, including each pause while typing on the keypad (`input` is a saved slice). On Android this goes through the bridge into one SharedPreferences XML file, which is read whole at start, and `apply()` waits for it when the app stops. Expect lag, and on slow phones a risk of "app not responding". | `boot.ts:33,45`, `storage.ts:77`, Preferences 8.0.1 `apply()` | Separate keys (calculator state, settings, budget, inbox) and write only what changed. Or keep the budget in a file. Add a scale test that times one write at 20,000 entries. | before release |
| DAT-5 | low | "Saved, then ack" is weaker than it looks. Preferences uses `editor.apply()`, so `persist()` returns before the file is written, and the drain then lets the phone forget the messages. A process kill or power loss in that window loses captured payments. | `Preferences.java:43`, `inbox.ts:461`, `boot.ts:41` | Ack on the next launch once the items load from disk, or give the drain a native write that uses `commit()`. | before release |
| DAT-6 | medium | Restore replaces everything with no way back. The confirm shows only the backup's counts, not what will be lost. When moving to a new phone, a person often uses it for a few days first and then restores, and those days are lost. | `BackupScreen.tsx:127-130,94-97`; `app.ts:2429` | Show today's counts and "N entries added after <backup date> will be removed". Keep a copy of the data from before the restore, with Undo restore. | before release |
| DAT-7 | low | Deleting a category and removing a plain reminder cannot be undone. This breaks the rule that every delete is undoable. | `CategoryEditSheet.tsx:165` ("This can't be undone"), `app.ts:1856`; `DueScreen.tsx:170` to `app.ts:2270` | Wrap both in `undoable()`. The category delete is already soft (`deletedAt`). | before release |
| DAT-8 | low | Near 20,000 entries, one auto-add batch can go over the cap (each check uses the count from before the drain). The next load then silently drops the oldest entries. A bill's auto-add skips quietly at the cap. Entries in Trash count for 7 days. | `inbox.ts:203`, `inbox.ts:404`, `persistence.ts:506`, `app.ts:737` | Include `entries.length` in the check. Say so when the cap blocks an auto-add. | later |
| DAT-9 | low | Exporting a backup while the data is from a newer version (read-only) writes a schema 4 file that silently leaves out what the newer build stored. The person may keep it as their safe copy. | `BackupScreen.tsx:48`, `boot.ts:42` | In the newer or damaged state, warn first, or export the stored text as it is. | later |
| DAT-10 | low | The weekly automatic backup is plain JSON in Download/Calc, even with App lock on. It holds every entry, card last 4 digits, banks, UPI ids and payees. On Android 10 and older, or over USB, others can read it. | `App.tsx:236` | Say so beside the switch when App lock is on, or offer a locked automatic backup. | later |
| DAT-11 | low | Deleted budget entries are kept for 7 days (they count toward the cap and go into backups), but nothing can bring them back once the Undo bar has gone. Only notes have a Trash. | `app.ts:551`, no Trash view for entries | Add a "Recently deleted" list for entries, or delete them at once. | later |

## What is solid

- Every read goes through `sanitize*`. Unknown fields are dropped, `__proto__` is guarded, and `migrate` never throws on bad shapes (fuzz tests).
- A damaged load keeps a copy and writes nothing until the person changes something. When storage cannot be read, the app never writes. Data from a newer build is shown read-only.
- A refused write shows a banner and is tried again on the next change and when the app goes to the background.
- Writes wait 250 ms after the last change. When the app is hidden, only a waiting write is flushed (the fix for two open windows).
- The message drain saves first and acks second. Message fingerprints make a second drain harmless, and an old-format fingerprint still matches.
- The backup round trip has a guard test that every field is in the fixture, and a schema 3 backup restores (`backupRoundTrip.test.ts`).
- Backups are checked for size before they are read. Locked backups use AES-GCM with PBKDF2 at 600,000 rounds.
- The restore confirm lists the backup's counts, warns about a newer file and offers "Back up this phone first".
- Deleting a card detaches its entries, and Undo puts back exactly those links.
- Trash is emptied at start and when the app comes back, and the result is saved straight away.
- `allowBackup=false`, and the phone-side message queue is encrypted with the Keystore and kept in the no-backup folder.
- Writes are atomic: SharedPreferences writes a new file and renames it, and localStorage is atomic.
- Ids come from `randomUUID`. Saved data refers to tool ids and field ids, which never change.

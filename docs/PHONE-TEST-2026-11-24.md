# Phone test on the owner's OnePlus (Calc QA only), 2026-11-24

Ran on `com.vaibhavkumawat.vkcalc.qa` (Calc QA) over **wireless debugging**, driven through Chrome DevTools
(`docs/PHONE-TESTING-GUIDE.md` section 4). The real Calc was never installed over, driven or screenshotted —
its `lastUpdateTime` stayed `2026-11-11 20:58:35` from first read to last.

Build: `app-qa.apk` from commit `6c36060`, built 2026-11-24 19:44, installed 19:49:42.
Device: CPH2573 (OnePlus), Android 16, at 192.168.1.6.

## 1. The machine had no toolchain at all

Java 21, the Android SDK, `adb` and the Zscaler trust list were all missing from this Mac — `~/.local` had been
recreated the same morning. Reinstalled per `docs/BUILD-ANDROID.md` section 1: Temurin 21.0.13.1, SDK platform 36,
build-tools 36.0.0, platform-tools 37.0.3, and the trust list from section 3. First Gradle build: 4m 18s.

## 2. ⚠ The debug signing key is gone, and that is a problem for the REAL app

`~/.android/debug.keystore` was recreated by today's build (creation date 24-Nov-2026). The original is nowhere on
this Mac and no Time Machine destination is mounted.

Both apps on the phone are signed by the OLD key (`signatures:[19b4b24a]`, identical for both). So:

| | |
|---|---|
| **Calc QA** | `INSTALL_FAILED_UPDATE_INCOMPATIBLE` on the first try. Solved by uninstalling and installing fresh — QA holds only test data, and its data was copied off first (see below) |
| **The real Calc** | **Cannot be updated from this Mac at all, ever, while it is signed by the old key.** Not by this build, not by any future one. The only routes are to recover the original keystore, or to uninstall it — which destroys the real budget data unless it is carried across by hand |

**Do not uninstall the real Calc to "just reinstall it".** Decided with the owner on 2026-11-24: leave it alone
until the back-up-and-restore round trip has been proved on QA (`docs/history/E2E-STATUS-2026-11-11.md` P2 item 6, open
precisely because that round trip was never tested).

**A route that works, proved today.** Both builds are `DEBUGGABLE`, so `run-as` can read and write their own data
without root:

```bash
adb shell "run-as <pkg> base64 /data/data/<pkg>/shared_prefs/CapacitorStorage.xml" | tr -d '\r' | base64 -d > out.xml
adb push out.xml /data/local/tmp/ && adb shell chmod 644 /data/local/tmp/CapacitorStorage.xml
adb shell "run-as <pkg> mkdir -p shared_prefs && run-as <pkg> cp /data/local/tmp/CapacitorStorage.xml shared_prefs/"
```

Done before the app's first launch, the data is picked up normally. QA's 11,734-byte store came back intact into
the new build: "7 to review", "Spent this month ₹1,090", both recent entries, nothing reset. That is one real
data point for the old-data-into-new-build question, though it is the storage file, not the app's own backup file.

## 3. B-23 on a real device, real keyboard

The point of the build. Each typed into Add expense on the phone:

| Typed | Box shows | Live hint | Save | Message | Focus after |
|---|---|---|---|---|---|
| `-500` | `-500` | "A minus sign is not used here. Type the amount without it." | **refused** | Enter an amount above zero | back on the amount box |
| `1e5` | `1e5` | — | **refused** | Enter an amount above zero | back on the amount box |
| `500` | `500` | — | saved | — | — |

Before the fix both of the first two saved silently, as ₹500 and ₹15. Screenshot of the `-500` state kept with the
session notes.

**Left as found:** the ₹500 test entry was saved on purpose to prove a good amount still goes through, then
deleted. Budget back to ₹1,090 and 2 entries, exactly as before. The snackbar Undo was tried first and did not
take (the snack had gone by then), so the entry was deleted through the sheet instead.

## 4. Small UX note, not fixed

The minus hint renders to the *right* of the amount box, taking about half the row, which squeezes the number
field while it shows. The error underneath behaves normally. Worth deciding whether that hint belongs under the
field like every other message.

## 5. Still not tested on a phone

Everything in `docs/history/PHONE-TEST-2026-11-12.md` section 1 that needed the owner: the permission-denied path, the
restricted-settings path, a reminder after a real restart. Also untouched today: the picker-over-Settings back
bug, and the two bank-message wordings that were dropped silently.

## 6. State left behind

Wireless debugging is still on on the phone, and this Mac is paired with it (`192.168.1.6:38399`). The DevTools
port forward was removed. Turn wireless debugging off on the phone when you are done with it.

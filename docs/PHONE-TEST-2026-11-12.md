# Phone test on the owner's OnePlus (Calc QA only), 2026-11-11 night to 2026-11-12

Everything below ran on `com.vaibhavkumawat.vkcalc.qa` (Calc QA), driven through Chrome DevTools over adb, with FAKE bank
messages only. The real Calc app was never driven, screenshotted, injected into or reinstalled (its install time stayed
2026-11-11 20:58:35 throughout). Scripts used: `scripts/phone-qa/phonetest.mjs` plus session scripts (system, feel, perm,
notify, review) kept in the session scratchpad, not the repo. Method: `docs/PHONE-TESTING-GUIDE.md`.

Builds tested: the QA copy from 14:50 (commit before `f81a57e`) for the system checks, then the fresh QA build from
`05c0543` installed at 22:25 (3828 unit tests passed in the build) for the review-list checks.

## 1. Results

| Check | Result | Evidence |
|---|---|---|
| Capture with the app closed | **Pass** | 8 fake messages injected with QA force-stopped: 7 queued (the personal-number chat dropped at receive time), on reopen "5 to review" (OTP and promo filtered), repeat payees clubbed, "Not sure" section present. Queue emptied after the drain |
| Receiver honours the capture switch | **Pass** | With capture OFF, 9 injected messages left the queue at 0: nothing is stored when capture is off |
| Permission denied path | **Not yet run** | Needs the owner to set QA's SMS permission to Don't allow first (adb cannot). The owner's own tap granted it during the first attempt |
| Restricted settings path | **Not testable by adb** | `dumpsys package` shows `RESTRICTION_INSTALLER_EXEMPT` on READ_SMS/RECEIVE_SMS for an adb install. Only an install through the Files app can show the block |
| Reminder after a restart | **Owner's test, pending** | |
| Battery saver | **Pass** | Test reminder scheduled, battery saver turned on for the wait, notification posted within 100 s; saver restored to 0 |
| Force-stop | **Fails as Android designs it** | Test reminder scheduled, `am force-stop`, no notification in 100 s, process stayed dead. A phone that force-stops Calc kills its reminders until the next open |
| Notification tap | **Pass** | Tapping the QA test reminder in the shade opened Calc QA (on the Calculate tab, not Due) |
| Back button: sheet, form, tool, Settings, non-home tab, root | **Pass** | First BACK hides the keyboard when a field is focused, second closes the sheet. BACK on a tool returns to Tools, on Settings closes it, on Due goes to Calculate, on the Calculate root leaves the app. Relaunch restores state |
| **Back button with a picker over Settings** | **BUG** | Picker open over Settings: one BACK closed the picker AND Settings (checked at 250 ms, 850 ms and 1.85 s). Escape closes only the picker. Cause: `useHardwareBack` in `src/App.tsx` closes the overlay before calling `goBack()`. Fix: call `goBack()` first, then the overlay |
| Re-tap the current tab | **Pass** | Re-tapping Tools cleared the search |
| Rotation | **Pass** | Landscape 792x360, no reload, tab bar becomes a side rail, keys 54 px tall; setting restored |
| Keyboard over a field | **Pass** | Viewport 792 to 497 with the keyboard up; the focused title field's bottom at 291, above it |
| Tap targets | **Pass** | 0 controls under 44 px on Calculate, Tools, Notes, Due, Budget, Add expense, Settings, To review. Keypad keys 55 px, review buttons 48 px |
| Scrolling | Measured inside the WebView only | Frame intervals steady at 16.6 ms during smooth scrolls; the phone's own gfxinfo counter showed 0 frames for QA, so no device-level jank number |
| Data survives an install over QA | **Pass** | The 5 waiting items were still there after the 22:25 install |

## 2. The review list on the fresh build (fake messages)

| What | Seen on the phone |
|---|---|
| UPI to a new person | "Priya Mehta ₹275", with the inline question "Is Priya Mehta your own account? / This is my own account / Someone else" |
| The old "ICICI Bank payment ₹150" item | Kept its old name (it was parsed by the 14:50 build; a re-sent twin merged into it instead of renaming it) |
| Own money | "Your own money, 2 payments": the self transfer ("the money went to your own account") and the FD closure (+₹52,340, "fixed deposit closing or paying out"). The sweep appeared only when worded with "debited ... transferred to your MOD A/c (auto sweep)"; the wording "transferred from A/c ... by auto sweep" (no debit verb) was dropped silently |
| Card-bill payment | **Dropped silently** in both wordings tried ("Payment of Rs.12,000.00 received towards your ... Credit Card" and "credited to your ... Credit Card towards bill payment"). Never shown anywhere |
| Salary credit | Not shown (known open item: real credits are not offered yet) |
| Deposit account digits | Never appeared (the 11-digit TD number was cut out) |
| Twins of an already-approved payment | Two re-sent Swiggy ₹450 messages did not reappear after ₹450 was approved |
| Buttons | Approve (filled), Change, Reject, More: labelled, 48 px tall. "Skip" is now "Reject" |
| Approve | Snackbar "Added ₹640 to Transport" but **no Undo** (checked every 250 ms for 1.5 s) |
| Reject | Undo offered and it brings the item back |
| Not a spend (own money) | Item leaves the list at once; no Undo seen in the next 400 ms |
| More menu | Not a spend, Ignore this card or sender, Cancel. Ignore asks "This card / This sender" with plain copy and Cancel |
| Copy masked examples | Not in To review (it lives in Add from messages) |
| Bottom of the list | "Check for new messages" link with "No new bank payments." |

All wordings above are synthetic. The owner's masked real examples (Add from messages, Copy masked examples) are still the
only way to know whether the sweep and card-bill wordings that were dropped match real bank text.

## 3. Behaved differently from the browser

- One BACK with a picker over Settings closes both (section 1). Escape in the browser closes one.
- The first BACK after a field is focused only hides the keyboard. Tests that expect one BACK to close a sheet fail on the phone.
- Tapping the switch "Capture bank messages" in Settings opens the explainer sheet first; it does not toggle directly.
- A force-stopped app gets no reminder. The browser cannot show this.
- Tapping a reminder notification lands on the Calculate tab.

## 4. Mistakes in this session

- The first notification-tap attempt matched the notification title in a `uiautomator` dump, but the shade shifted before the tap and the tap opened another app's notification (a social app). Nothing in Calc was touched. The retry matched the body text unique to QA and required two dumps 300 ms apart to agree before tapping.
- The first permission test showed no Android dialog in my screen dump, yet the permission flipped to granted: the owner had tapped Allow on the phone. Rule: hands off the phone during a test.

## 5. Settings changed on the phone and restored

`accelerometer_rotation` (set to 0 for the rotation test, restored to 1), `user_rotation` (1 then 0), `low_power` (1 for the
battery-saver test, restored to 0). QA notification permission granted by tapping Allow on QA's own dialog. QA's SMS
permission was granted by the owner.

## 6. Still open

- Permission denied path (needs Don't allow set by the owner, then the explainer re-run).
- Restricted settings path (needs a Files-app install of the QA APK).
- Reminder after a restart (owner's manual test).
- Clear QA data at the end: capture was on during two injection windows, so a real message could have been drained.

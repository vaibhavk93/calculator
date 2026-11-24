# Phase 4: how it feels (speed, smoothness, stability)

Device: the owner's OnePlus CPH2573, Android 16, app **Calc QA** (`com.vaibhavkumawat.vkcalc.qa`, build `085cb65`, its own data: 3
budget entries). The real Calc was not touched. Calc QA's data was copied off first (12,110 bytes, sha256 `457e7ea9…`).

## 1. Cold start (measured 2026-11-24, 5 runs, app force-stopped before each)

| Run | Android "TotalTime" (first window frame) | WebView page starts | First content painted | Page loaded |
|---|---|---|---|---|
| 1 | 549 ms | 477 ms | 729 ms | 694 ms |
| 2 | 481 | 448 | 724 | 659 |
| 3 | 440 | 469 | 789 | 708 |
| 4 | 445 | 488 | 792 | 716 |
| 5 | 450 | 462 | 746 | 670 |

All times from the launch command (device clock, then the page's own `performance` timing over DevTools; ±20 ms for adb latency).

- **Launch to the first drawn screen: ~750 ms (724–792).** The brief's target is under 800 ms "to first keystroke": met, with almost no
  margin, and with a nearly empty data set.
- **~470 ms** is Android plus WebView start-up, before any app code runs: not much the app can change.
- **~270 ms** is the app's own JavaScript loading and first render. All of it is **one 884 KB file (284 KB gzip)**; the first screen
  (the keypad) needs a small part of it. Splitting the calculators, Budget and Notes into chunks loaded on first use is the lever.

## 2. Cold start with a year of data

A simulated year (3,524 budget entries, 77 notes, 200 history rows, 11 recurring bills, 8 holdings; 553 KB) was written into Calc QA's
storage file while the app was stopped, measured, then the original was written back and verified identical (stored value sha
`9d7d861f…` before and after).

| Run | WebView page starts | First content painted | Page loaded |
|---|---|---|---|
| 1 | 471 ms | 1,247 ms | 749 ms |
| 2 | 455 | 1,191 | 713 |
| 3 | 465 | 1,257 | 791 |

- **~1.2 s to the first drawn screen with a year of data, against ~0.75 s with almost none. The 800 ms target is missed.** The extra
  ~0.45 s comes after the code has loaded: reading 553 KB through the native storage bridge, checking it (`sanitize*`), and drawing the
  first screen. The app draws nothing until all of it is done.
- Caveat: this household's settings open on **Budget**, so the figure also includes working out Budget's month over 3,524 entries.
- Also seen: one small-data cold start took **1,149 ms** (the others 659–792), so start-up varies more than five runs suggest.
- **Levers:** draw the calculator before the data finishes loading (it needs none of it); load and check Budget's entries after the
  first frame; split the 884 KB bundle.

## 3. Tap response (keypad, 30 taps, Event Timing from touch to the next painted frame)

| Measure | Result | Budget |
|---|---|---|
| Typical (75th percentile) | **48 ms** | under 100 ms |
| Worst | **88 ms** | under 100 ms |
| The app's own work per tap | ~5 ms | — |

Met. The rest of each tap is the phone drawing the next frame; little to gain in the app. Result correct (999 × 999 + 12 = 9,98,013).

## 4. Scrolling (a year of data, Chrome's own touch scroll gesture, frame gaps timed inside the page)

| Screen | Scroll range | Actually moved | Late frames | Worst frame | Frames over 50 ms |
|---|---|---|---|---|---|
| Notes (77 items) | 3,244 px | 10,000 px | 0% | 17 ms | 0 |
| Budget home | 772 px | 3,089 px | 0% | 17 ms | 0 |
| Due | 531 px | 2,123 px | 0% | 17 ms | 0 |
| History (200 rows) | 18,142 px | 10,000 px | 0% | 17 ms | 0 |

**Smooth: no dropped frames.** Not measured: the full list of all 3,524 entries (a deeper Budget screen), and Day view.

**Method notes (corrections to the prompt):**
- `dumpsys gfxinfo` reports **0 frames** for this app: the WebView draws in Chrome's renderer, which Android's frame counter does not
  see. The prompt's suggested method does not work for a WebView app; frame gaps timed inside the page are used instead.
- `adb shell input swipe` did **not** scroll the WebView on this phone (scroll position unchanged), so the first scroll "results" were
  of a still screen and were discarded. Chrome's `Input.synthesizeScrollGesture` moved the lists and is what is reported.
- Writing data through the running app does not stick: the app saves its in-memory state over it when stopped (correct behaviour for
  the app; a trap for test harnesses). Data was swapped by writing the storage file with the app stopped.

## 5. Memory

~115 MB PSS for the app process with a year loaded (Java heap 17 MB, native heap 17 MB). The WebView renderer is a separate process and
is not included, so this is a partial figure.

## 6. Summary against the budgets

| Budget | Result |
|---|---|
| Cold start under 800 ms | **Met with little data (~750 ms); missed with a year (~1.2 s)** |
| Tap to result under 100 ms | Met (48 ms typical, 88 ms worst) |
| Scrolling: under 5% late frames, none over 50 ms | Met (0%, worst 17 ms) |
| JavaScript shipped | One 884 KB file (284 KB gzip); the first screen needs a fraction |
| Memory | No growth test run; ~115 MB app process |

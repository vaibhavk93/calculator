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

## 2. Still to measure

Tap response on the keypad, dropped frames while scrolling (Tools, History, Notes, Budget), Budget with a year of entries (about 4,000,
loaded temporarily and then restored), memory. **Paused 2026-11-24:** another app (an audio app) came back in front while measuring;
measuring stops while the phone may be in use.

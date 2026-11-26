# R43: speed (EVOLUTION-PLAN section 14, ranks 19, 20, 23: E1 to E6)

Branch `worktree-agent-a4fe3e5ede9cc1ff3`, based on `dev` at 62787e0. Six commits:

| Commit | What |
|---|---|
| 4f16b03 | `e2e/perf.mjs`: a repeatable measurement (cold start, and 16 Budget taps with up to 20,000 entries) |
| 679b664 | E3: lazy-load every screen but the calculator |
| 2238cb3 | E4: fonts as woff2 only |
| 63b1ea7 | E6: remove dead code |
| 59cc10b | E1 + E2 + E5: Budget memoisation, long lists drawn a page at a time, shared `entriesWord` and `dateFormat` |
| (this) | this note |

## How it was measured

`node e2e/perf.mjs --dist <build> --runs 5 --sizes 5000,20000`: Chrome headless, CPU slowed 4x (roughly a mid-range
Android phone), the median of 5 runs. The 20,000 data set is the app's cap (MAX_EXPENSES), three years of entries,
about 550 a month. A "tap" is the time from the click to the next painted frame. Before and after were run back to
back in the same session against the saved `dist` of `dev` (62787e0) and the final build.

## Numbers, before and after

### Download and start-up

| | Before | After |
|---|---|---|
| JS needed before the keypad shows | 890 KB in 1 file (911 KB raw build, gzip 287 KB) | 398 KB in 11 files (entry chunk 61 KB, gzip 20 KB) |
| Whole `dist` folder | 1,364 KB | 1,244 KB |
| Font files shipped | 20 (10 woff never used, ~167 KB) | 10 woff2 (the same 7 load at launch) |
| Keypad painted, no data | 238 ms | 157 ms |
| Keypad painted, 20,000 entries | 359 ms | 290 ms |
| Script time at launch, no data | 103 ms | 55 ms |
| Script time at launch, 20,000 entries | 106 ms | 60 ms |

### Budget taps (milliseconds to the next frame)

| Tap | 5,000 before | 5,000 after | 20,000 before | 20,000 after |
|---|---|---|---|---|
| Open the Budget tab (first time) | 102 | 99 | 118 | 101 |
| Open the Add sheet | 37 | 31 | 45 | 32 |
| Open Spending summary | 42 | 34 | 56 | 56 |
| Summary: previous month | 32 | 29 | 48 | 45 |
| Switch to Entries | 48 | 25 | 127 | 25 |
| Start select mode | 60 | 28 | **254** | **29** |
| Tick one entry | 24 | 12 | 48 | 15 |
| Search: one keystroke | 92 | 24 | **133** | **41** |
| Open a Day view | 30 | 12 | 57 | 15 |
| Close Day view | 22 | 15 | 43 | 15 |
| Taps that met the loading placeholder | 0 | 0 | 0 | 0 |

The Summary tab itself is about where it was: its first layout (FitHero's text fitting) dominates, not the sums.

## What changed

**E3, lazy loading.** Tools, Saved (Notes), Due, Budget and Settings, and the Add expense result sheet, load as separate
files (`src/components/lazyWithPreload.tsx`). Save and Add to a list are also asked for on demand in `ResultActions.tsx`,
but History's row sheet and ToolScreen import them directly, so they stay in the first file (Vite's
INEFFECTIVE_DYNAMIC_IMPORT warning; harmless, found in review).
- The calculator and History are in the first file. History was lazy at first. Smoke then failed: History opened late
  after a reload. It is small, so it went back.
- `main.tsx` loads the start tab's screen before the first render, so "Start on: Budget" never shows a placeholder.
- 400 ms after launch, the other screens load one by one when the phone is idle. By the time anyone taps a tab, its
  code is there and it opens directly, with no Suspense pass.
- If a tab is tapped before it has loaded, `.screen-wait` shows. It stays blank for 500 ms and then shows three calm
  grey rows; it never appears with reduced motion. A failed fetch is forgotten, so the next tap tries again.
- A grouping of the start-up files into one chunk was tried and measured slower (keypad 172 vs 157 ms), so it was
  dropped.

**E4.** `src/styles/fonts.css` declares the same 10 faces with woff2 only, replacing the `@fontsource` CSS imports
(which also shipped woff).

**E6.** Removed, after checking nothing in `src`, `e2e`, `scripts` or `android` mentions them:
- 8 exports: `MAX_FIXED_DECIMALS`, `isNature` and `NATURES`, `KIND_ORDER`, `DEFAULT_REMINDER_TIME`,
  `DEFAULT_ACCENT`, `DEFAULT_THEME`, `CATEGORY_LABEL`.
- CSS for classes no script renders: `.panel--more`, `.calc[data-panel] .panel__btn`, `.spend__manage`,
  `.tape__edit`, `.tape__copy`, `.select--wide`, `.tool-table*`, `.saved__find`, `.section-head--tint`.
- `heat__cell--N` stays, because it is built at run time.
- About 55 exports used only inside their own file were left alone: they are not dead.

**E1.**
- `lib/dateLocale.ts` `dateFormat(options)` keeps one `Intl.DateTimeFormat` per set of options. `dayLongLabel` built
  two on every call, once for every day heading and heatmap cell.
- `useMemo` on the derived data in SpendSummary, BudgetScreen, ManageScreen (including card dues), PaidWithTree and
  DayView.
- On the Entries tab, SpendSummary no longer works out the six-month trend, the comparison and the limits it does not
  show.
- Search builds its sorted pool once, not on every letter.
- `EntryRow` is `memo`, so ticking one entry redraws one row.
- `paymentTree` copied a growing array for every entry (quadratic); it pushes now.

**E2.** `src/components/MoreRows.tsx`:
- The Entries list and the search results draw 60 rows, then 60 more as the reader nears the end. The 200 cap on
  search results stays.
- The end of the list is a real button, "Show more entries (N not shown yet)". An IntersectionObserver presses it
  within about a screen, so scrolling just carries on, and keyboard and screen-reader users have the button.
- Headings, counts, "Select all", totals and the 200 cap still cover the whole list.
- The page count goes back to 60 when the month, filter, category, day or search changes, but not when an entry is
  edited.
- The Day view and Recent entries are short lists, so they are not windowed.

**E5 (cheap part only).**
- One `entriesWord` in `lib/format.ts` replaces four copies.
- `dateFormat` is the shared date primitive. Files that build a formatter once at module level were left as they are,
  because that is already cheap.
- The confirm-dialog and full-screen-dialog consolidation was not done: it is not cheap or clearly safe in one pass.

## Verification

- `npm run check`: 167 files, 4,248 tests pass (2 expected failures, 16 skipped, as before).
- `npm run build`: clean, including the architecture gate.
- `node e2e/smoke.mjs` against the preview on port 4391: 82/82.
- Lazy screens, in a browser:
  - Budget tapped right after launch shows the placeholder, then the screen.
  - Escape closes a sheet through the back stack.
  - Tapping the Budget or Tools tab while on it goes back to its home.
  - Every tab opens, and Settings opens and closes.
  - Starting on Budget never shows the placeholder.
  - No console errors.
- Windowed lists, in a browser, with 300 entries in a month:
  - 60 rows are drawn first, and scrolling draws all 300.
  - "Select all" says 300 of 300.
  - Search draws 60 first and stops at 200 with its note.
  - No page errors.
- Screenshots looked at:
  - Budget screens at 360 and 412 px, at 200% font size, dark and light.
  - Entries and search, top and end.
  - The slow-load placeholder at 150 and 850 ms.

## Risks and what was not tested

- **Android hardware back** cannot be pressed in a browser. Escape goes through the same back stack and was tested.
  The phone checklist should press Back on Budget, Tools, Due, Notes and Settings once.
- **Web deploys**: an open tab that loads an old chunk name after a new deploy would fail to fetch. The wrapper
  forgets the failure, so the next tap retries, but only a reload fixes it. The Android app ships all files in the
  APK, so it is not affected.
- **Idle preload** fetches and parses about 500 KB in small idle slices after launch. A very slow phone does that work
  in the first seconds; it never blocks a tap.
- A result sheet (Add expense, Save) tapped within about half a second of a cold launch waits for its file. It shows
  nothing extra, just opens a moment later.
- **Windowing**: Ctrl+F in a browser only finds rows that are drawn. The app's own search covers every entry.
- **Memo**: the `useMemo` caches depend on the store never changing the `budget` object in place (it never does; every
  action makes a new one). A future action that changed it in place would show stale sums until the next change.

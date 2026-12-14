# Evolution plan (started 2026-11-24)

The whole-app audit asked for in `docs/prompts/EVOLVE-EVERYTHING.md`, and the ranked work list that comes out of it.
**This file and the top of `docs/SESSION-STATE.md` are the record.** A new session reads both, takes the next open items
in the ranked list (section 14), and ends by updating both.

Audit run at commit `a97a305` on `dev`. Evidence key: `file:line`, a screenshot name from `e2e/shots-matrix.mjs` (run it
to regenerate them: `node e2e/shots-matrix.mjs <outDir> [screen-filter]`), a test, or an outside source.

Status words: **open**, **done** (with the commit), **needs owner** (section 15), **ruled out** (THE-PLAN section 9).
Size: S (under an hour), M (a session), L (several sessions).

---

## 1. Correctness and trust (money maths, rates, labels)

**Good.** The engine is pure, Decimal-only, and the income-tax core is right. On 2026-11-24 the 87A rebate with its
marginal relief, surcharge with its marginal relief (both regimes, the 25% new-regime cap), 44ADA presumptive limits,
capital-gains rates and holding periods, and CII 384 were all matched against the primary law text (Income-tax Act 2025
Gazette, Finance Act 2026 Gazette, CII notification S.O. 3889(E)). 19 tests in `src/engine/tax/primarySources.test.ts`
now pin those numbers, each naming its source and Gazette page. Rate packs all carry an expiry, and from 1 Jan 2027 the
app says "may have changed" on its own (`src/lib/ratesFresh.ts:21`).

| # | Item | Evidence | Value to you | Risk if left | Size | Owner? |
|---|---|---|---|---|---|---|
| C1 | **Advance tax interest was a few rupees high.** Rules 2026 r.269(c) rounds the amount interest is charged on down to Rs 100; the engine did not | Rules 2026 Gazette p.1769; tax 2,00,050, TDS 50,000, nothing paid: law 7,575 + 6,000, engine 7,577.53 + 6,002 | Advance tax figures you could pay from match the law | Small overcharge shown; erodes trust in a tax screen | S | **done** (this session) |
| C2 | **Due tab total adds future values as if they were bills.** "Amounts due in the next 30 days" sums every money card with a reminder, so a SIP card's ₹11,61,695 future value counts as due | `src/lib/reminders.ts:95` `dueSoonTotal`; screenshot `due-dark-360` shows ₹12,00,747, of which ₹11,61,695 is a SIP's future value | The one total on Due is a number you act on | **High**: a confidently wrong money number on a main tab | S | open |
| C3 | **Capital gains overstates tax when other income is low.** The law lets a resident use unused basic exemption against STCG/LTCG (s.196(2), s.197(2), s.198(3)); the engine ignores it. ₹3 lakh STCG with no other income: engine ₹60,000, law ₹0 | `src/engine/tax/capitalGains.ts`; engine-builder report, Act text | Students, retirees and anyone with a low-income year | Shows tax where none is owed | M (one new optional field, "Other income this year"; ids unchanged) | **done**: optional "Your other taxable income this year" (+ regime, + age when old); blank = old answer |
| C4 | **Every assumption-driven default looks like advice.** 12% return, 8.5% loan rate, 7% FD, 6% inflation, gold and fuel prices: about 20 fields. Only 4 set `example: true`, so the existing "Uses example values for …" footer never fires on the rest | `src/features/tools/invest.ts:93,187,223,265,468`, `loans.ts:35-43`, `gold.ts:31`, `everyday.ts:582`; `lib/tool.ts:216` | Every result built on a guess says so | A default read as a forecast | S (one flag on shared helpers) | **done**: 23 fields flagged (returns, inflation, salary rise, bank and loan rates, EPF rate, gold and fuel prices); official small-savings rates not. The note now says "not a forecast" and where the field is (above, or under More options) |
| C5 | **Results built on an assumption do not name it.** "Value at the end", "Monthly SIP needed", "Monthly pension", "EPF at retirement" with no rate or years in the label | `invest.ts:120,135,165,205,241,489,537`, `savings.ts:473` | You can tell a projection from a fact at a glance | Misread projection | M | **mostly covered by C4**: every projection built on a default now says "Uses example values for ..., not a forecast". Renaming the headlines themselves would mean regenerating `savingsGolden.json`, which guards old saved cards by label; left as is deliberately |
| C6 | **Tax results with no period.** "Tax, new regime", "Income tax (…)" under a monthly take-home hero | `tax.ts:126-129,193,706-707` | Yearly vs monthly never confused | Off-by-12 reading | S | **done**: "Tax a year, new regime", "Income tax a year (...)", 44ADA rows "using the 50% flat rule" / "using your real expenses" |
| C7 | **Plurals and durations built by hand**: "1 years", "20 y 5 m" | `invest.ts:306`, `everyday.ts:455,471-472`, `loans.ts:85,649`; `yearsMonthsText()` exists in `engine/duration.ts` | Correct words at 1 | Looks careless on a money screen | S | **done**: `yearsMonthsText` / `plural` in loans ("20 years 5 months", was "20 y 5 m"), SWP, date calculator ("1 day", was "1 days": a browser test had pinned the bug), balance transfer |
| C8 | **Error text names a different field than the screen.** `need()` labels ("Enter investment amount") differ from the visible label ("Monthly investment") in about 20 places | `lib/tool.ts:195`; `invest.ts:108,154,189,270`, `loans.ts:213,698`, `tax.ts:167`, `metrics.ts:100,252` | Errors point at the right box | Confusion | S | **done** for every calculator at once: `need()` marks a missing box, `errorText()` names it by its visible label. `errorLabels.test.ts` sweeps every required box of every tool (fails without) |
| C9 | Calculators still graded C/D with no outside check: prepayment, balance transfer, card EMI, FD/RD/goal SIP/SWP/EPF/step-up, gratuity limits, in-hand salary | `docs/VERIFICATION.md` | Same as C1 for the rest | Unknown | L, ongoing | open |
| C10 | Rate refresh on ~30 Dec 2026 (Jan–Mar 2027 small-savings OM) | `docs/DATA-FRESHNESS.md` "Refresh checklist" | Current rates | Stale-rate notice from 1 Jan (already handled) | S on the day | open, dated |
| C11 | Same concept, different words: term / duration / period; rate / interest / return; maturity / final value / value at the end | spec-review report (copy audit) | One vocabulary | Mild confusion | M | open |
| C12 | `verified` badge missing on the tax tools upgraded to A today (the doc's own rule, VERIFICATION.md line 20) | `src/features/tools/tax.ts` | Quiet "Checked against" line | None | S | open |

## 2. Data safety

**Good.** Every delete is undoable; Trash really empties after 7 days and is saved (Round 37). Backup and restore are
proved lossless on the phone and guarded by `src/store/backupRoundTrip.test.ts`. A damaged file is copied aside and never
overwritten until you change something (B-01, `src/store/boot.ts`). Migrations run in one place (`persistence.ts:629`).

| # | Item | Evidence | Value | Risk if left | Size | Owner? |
|---|---|---|---|---|---|---|
| D1 | **A failed load opened an empty app with no word.** If storage could not be read, nothing typed that session was kept, silently | `src/store/boot.ts`; `loadChecked` returned `failed` but no screen read it | You are told, in plain words, before you add anything | **High**: silent loss | S | **done** (this session): `StorageBanner`, 5 tests, fail without the fix |
| D2 | **A refused save was dropped silently** ("Storage full or blocked: the app keeps working, it just won't remember") | `src/store/persistence.ts:700-708` | Same | **High** | S | **done** (same change) |
| D3 | **The backup nudge and a tour sent people to "Settings > Your data", which does not exist** (it is "Backup and export") | `src/lib/backupNudge.ts:14,16`, `src/features/onboarding/tours.ts:74` | The nudge leads somewhere | Backups not made | S | **done** (this session) |
| D4 | **No automatic backup, and Android's own backup is off** (`android:allowBackup="false"`). A lost or broken phone loses everything since your last manual export | `android/app/src/main/AndroidManifest.xml` | Nothing lost when the phone is | **High** for a daily-use money app | M | **needs owner** (new feature: a rolling local backup file, or opt-in Android backup) |
| D5 | **Every change rewrites the whole data file.** At the 20,000-entry cap that is about 2.8 MB per edit through Android Preferences; never measured on the phone | `persistence.ts:700`; measured 2.82 MB / 5 ms parse on the Mac | Fast saves for years | Slow saves, more exposure to a write cut short | M–L (split keys; schema change) | **needs owner** (stored data shape) |
| D6 | **Restoring a backup from a newer app version into an older one drops fields it does not know** on the next save | `persistence.ts:643` ("keep what we understand, and say it is current") | Safe downgrades | Low for one user; real once on Play | S | **done for data on the phone**: data written by a newer version opens read-only with a banner and is never written back (boot test, fails without). **Restoring a newer backup** still restores what this version understands (a deliberate earlier choice, QA-D2 / N-173): Q10 |
| D7 | At the 20,000-entry cap, adding simply fails ("You can keep up to 20000 entries.") | `store/app.ts:815` | No dead end in ~5 years | Low today | M | later |

## 3. Functionality and flows

**Good.** The loan-to-bill path exists end to end: a saved EMI card can carry a reminder, and "Mark paid" on a bill's
reminder adds the budget entry (`src/features/memory/DueScreen.tsx:110-117`). Use-in passes a result into another
calculator without retyping (`UseInSheet.tsx`).

| # | Item | Evidence | Value | Risk | Size | Owner? |
|---|---|---|---|---|---|---|
| F1 | Cross-tab flows are under-tested: `qa-cross` is half red, not yet triaged | see section 8 | Confidence the flows work | Silent breakage | M | open |
| F2 | The Due tab has no way to add a reminder from it; the empty state's button says "Open notes" while the sentence says "add a reminder" | screenshot `due-empty-dark-360` | Fewer taps | Mild | S | open |
| F3 | A Due row's amount for a SIP or FD is the future value, not the instalment (same root as C2) | C2 | — | — | with C2 | open |

## 4. Interaction and copy

| # | Item | Evidence | Value | Risk | Size | Owner? |
|---|---|---|---|---|---|---|
| I1 | **The backup nudge covers content and sheet buttons.** It is an 8-second snackbar above everything (z-index 40, over sheets at 31); at 200% font it is 3–4 lines and hides about a fifth of the screen, including a sheet's main button | screenshots `note-open-dark-360`, `settings-dark-360-200pct`, `tool-emi-dark-landscape`; `global.css:29-33,759` | Nothing important is ever covered | Missed taps, hidden answers | S | **done**: a line at the top of every tab except Calculate, in the page flow, with Close (once per 14 days as before). Calculator display may shrink to min(7.5rem, 26dvh) and never grows |
| I2 | "Due 1 day overdue" in the Notes list and in phone notifications ("due 1 day overdue") | `SavedScreen.tsx:231,316`, `notifications.ts:63` | Correct words | Looks broken | S | **done**: `dueWords()` in lib/reminders, tested |
| I3 | The Settings page shows the backup nudge twice (in page and as a snackbar) | screenshot `settings-dark-360` | — | Noise | S | open |
| I4 | "New here?" tour links are large underlined accent text, 2–4 lines at 200% | screenshots `due-dark-360-200pct`, `budget-dark-360` | Calm screens | Pushes content down | S | open |
| I5 | The Notes tab has five rows of controls before the first note | screenshot `notes-dark-360` | Less to wade through | Mild | M | open |

## 5. Visual design (against the calculator page and `docs/DESIGN-SYSTEM.md`)

**Good.** The calculator page holds the bar in both themes and at 200% (`calculate-*`). Tool results are large mono with
hairline breakdowns (`tool-emi-dark-360`).

| # | Item | Evidence | Value | Risk | Size | Owner? |
|---|---|---|---|---|---|---|
| V1 | **History looks two ways:** dark has open rows, light has grey cards in a sheet (boxes) | screenshots `history-dark-360` vs `history-light-360` | One look | Inconsistent | S | **done**: hairline rows in both themes (the card's --surface equalled the sheet in dark, a grey box in light) |
| V2 | **Tool inputs sit in a filled card with boxes inside** (chips, segmented toggle): box-in-box | `tool-emi-*`, `tool-sip-*` | Matches the calculator | Busy | M | open |
| V3 | **Two toggle styles on one screen** (text tabs vs filled pill) | `tool-sip-dark-360` | One control for one job | Mild | M | open |
| V4 | Field underlines start at different x for ₹ fields and % fields | `tool-emi-dark-360`, `tool-gst-dark-360` | Alignment | Polish | S | open |
| V5 | Long tool titles wrap to 2–3 lines and push Back and Save to mid-height | `tool-ppf-light-360-200pct`, `tool-income-tax-light-360` | Stable header | Lost screen | S | open |
| V6 | Income tax: the answer is below five optional fields | `tool-income-tax-light-360` | Answer first | Must scroll for the result | S | open |
| V7 | Budget's monthly-limit bar stays grey when over the limit | `budget-dark-360` | Bar agrees with the words | Mild | S | open |

## 6. Accessibility

**Good.** `e2e/layout-contract.test.mjs` checks every main screen at 320, 360, 412 px and 200% font for sideways
overflow, overlap, 44 px targets, clipped text and unnamed buttons (240 cases, green on 2026-11-11).

| # | Item | Evidence | Value | Risk | Size | Owner? |
|---|---|---|---|---|---|---|
| A1 | **The sticky result bar covers the field being edited in landscape** | screenshot `tool-emi-dark-landscape` (bar over "Yearly interest rate") | Usable in landscape | Can't see what you type | S–M | **done**: the bar steps aside (invisible, space kept) while a text box in the form has focus; BAR01-03 in `e2e/tap-after-typing.test.mjs` |
| A2 | **At 200% font: picker value clipped** ("Review first" shows "first") | `settings-dark-360-200pct` | Readable | Wrong reading | S | **done**: end pickers keep their word width (flex: none, max 62%) and break only between words; every end picker in Settings measured to fit at 100% and 200% |
| A3 | At 200% font: tab labels truncate ("Calc…") | all `*-360-200pct` | Readable tabs | Mild | S | open |
| A4 | At 200% font: the scientific keypad runs off the screen | `scientific-dark-360-200pct` | Usable | Unreachable keys | M | open |
| A5 | TalkBack has never been run on the current build | `docs/TESTING.md` section 4 | Real screen-reader proof | Unknown | — | **needs owner** (phone) |

## 7. Front-end engineering

**Good.** Layering and design bans are enforced by `src/architecture.test.ts`. Runtime dependencies have no advisories
(`npm audit --omit=dev`: 0). Only one network call exists (currency rates).

| # | Item | Evidence | Value | Risk | Size | Owner? |
|---|---|---|---|---|---|---|
| E1 | Budget summaries recomputed on every render with no `useMemo` (filter of all entries per keystroke) | `BudgetScreen.tsx:70,111`, `SpendSummary.tsx:281,290,442`, `ManageScreen.tsx:56` | Smooth with years of data | Jank at scale | S–M | **done (R43)**: memoised; at 20,000 entries select mode 254 → 29 ms, search keystroke 133 → 41 ms (4x CPU). `docs/rounds/R43-speed.md` |
| E2 | Month list is not windowed (all entries render) | `SpendSummary.tsx:590`, `DayView.tsx:96` | Same | Same | S | **done (R43)**: Entries and search draw 60 rows at a time (`components/MoreRows.tsx`); Entries switch 127 → 25 ms at 20,000 |
| E3 | One 884 KB JS chunk; no lazy loading. Budget, Tools specs, Notes and Settings could load later (first chunk about 420 KB, estimate) | `npm run build`; sourcemap measurement | Faster cold start | Modest | M | **done (R43)**: JS before the keypad 890 → 398 KB, keypad 238 → 157 ms (4x CPU). `docs/rounds/R43-speed.md` |
| E4 | 20 font files shipped (woff + woff2); Android needs only woff2. About 190 KB | `src/main.tsx:4-13` | Smaller app | None | S | **done (R43)**: woff2 only (`src/styles/fonts.css`), dist 1,364 → 1,244 KB |
| E5 | Three ways to do one thing: plural (4 copies of `entriesWord`, ~25 inline ternaries), date formatting (each file its own `Intl.DateTimeFormat`), confirm dialogs (hand-rolled 3x), full-screen dialogs (10 hand-rolled) | front-end report | Fewer bugs per change | Drift | M | **part done (R43)**: one `entriesWord`, one cached `dateFormat`; dialogs not consolidated |
| E6 | Dead code: `features/placeholders/ComingSoon.tsx` imported nowhere; 7 unused exports; ~17 orphan CSS classes | front-end report | Less to read | None | S | **done (R43)**: 8 unused exports and the orphan CSS removed; `heat__cell--N` kept (built at run time) |
| E7 | Dev-tool advisories (vitest's tinypool critical, vite/esbuild moderate). Fix is vite 8 / vitest 5 | `npm audit` | Clean audit | Dev machine only | M | **needs owner** (upgrade) |
| E8 | `SavedScreen.tsx:344` selector returns a new array each store change, so Trash re-renders on every change | code | Minor | Minor | S | open |

## 8. Tests as a gate

**Good.** 3,874 unit tests + the architecture gate run on every commit (`scripts/githooks/pre-commit`). `smoke.mjs` 82/82.

| # | Item | Evidence | Value | Risk | Size | Owner? |
|---|---|---|---|---|---|---|
| T1 | **Triaged 2026-11-24** (qa-verifier, two runs each, outputs in the session scratchpad). Of ~200 failing cases across 8 suites: **at least 85 are test bugs, ~20 stale tests, ~10 flaky, 17 distinct app bugs** (listed as L-items below), ~35 not yet classified. The suites are mostly red because the harness is broken, not the app | triage report | A gate that fails for a reason | Real bugs hidden in noise | — | **done** (triage) |
| T5 | **Harness bugs that hide everything behind them:** `noBad()` in `e2e/qa-tools.test.mjs:86` always throws (builds its message with `t.match(BAD)[0]` on clean text = null), so 52 qa-tools cases never tested anything (patched copy: 163 cases, 14 fail); `Control+a` is not select-all on macOS (T-301, T-309, CALC-174); `setSelectionRange()` fires no event the app listens to (CALC-160..176, 193, 197, T-303); the contrast checker cannot read `color-mix()` colours (8 qa-cross + shell Y-TXT cases); the Recents tile row is a deliberate side-scroller (9 cases) | triage report | Suites go green or fail for real | Noise | M | **mostly done**: `noBad` builds its message only on a hit; `ControlOrMeta+a`; `setRows` skips null rows. **qa-tools 67 → 5 failing** (T-072 stale SWP labels, T-100 timeout, T-200 a real minor app bug, T-303 synthetic caret, T-309 types letters the keyboard does not map). Contrast parser for `color-mix()` and the Recents side-scroller cases in qa-cross/shell still open |
| T6 | Stale tests to update to the current app: N39 ("Saved to Notes"), shell N05/N09/N10/K07 ("Left this month"), S23, Y-EDGE (top border), F02, QX-A03, QX-P02 (`vkcalc.firelog`), T-072, T-115, T-118, T1-DATE-add-fields, T1-SEM-tip-zero-people | triage report | — | — | S–M | **part done**: N39, N43, N45, PM18, T-050, T-052, T-091, T-115, T-118, T1 date cases, T-114, phase3 NPS. Shell N05/N09/N10/K07, S23, Y-EDGE, F02, QX-A03, QX-P02, T-072 left |
| T2 | `notes-todo` N39 expects the old "Saved to Notes" wording | SESSION-STATE Round 37 | Green suite | Noise | S | open |
| T3 | No browser case for: skip-this-time, break-even, payee kinds | E2E-STATUS P4 | Coverage | Silent breakage | S each | open |
| T4 | A screenshot matrix existed nowhere; now `e2e/shots-matrix.mjs` (141 shots, realistic data, 2 themes × 3 sizes + landscape) | this session | Design review from pictures, not guesses | — | — | **done** (this session) |

### App bugs found by the triage (L-items)

| # | Item | Evidence | Risk | Size | Status |
|---|---|---|---|---|---|
| L1 | **A tap right after typing was lost.** A field's hint closed on blur, so everything below jumped ~40 px between finger-down and finger-up (type a loan term, tap "Monthly": nothing). Behind T-031/032, two tools1 amortisation cases, likely several click timeouts | `tools.css:208`; `e2e/tap-after-typing.test.mjs` fails at 360/412/200% without the fix | **High**: one-thumb use silently ignored | S | **done** |
| L2 | Switching a credit card to a debit card clears the card with no message (PM18, known B-22). An unsaved form, so lower risk than first thought | `budget.test.mjs` PM18 | Confusing | S | **done**: "Tata Neo doesn't go with Debit card, so it was taken off." PM18 now a real check (fails without) |
| L3 | The save snack reads "Saved. Undo" and then shows an Undo button: "Saved. Undo Undo" on every save | `ToolScreen.tsx:804-809`; N39 | Looks broken | S | **done**: "Saved to Notes" + Undo (Tools and History); N39 updated to the deliberate Undo and passes |
| L4 | A saved card whose calculator no longer exists does nothing when tapped (N36) | `CardView.tsx:14` returned null | Dead end | S | **done**: a plain screen with Back, the saved result, and why it cannot reopen; N36 passes |
| L5 | 200% font: Spending summary amounts and percents run off a 360 px screen (B-02) | `qa-budget-new` B-02 ×2 | Unreadable | S | **done**: what follows the money after a space ("100%", "so far") may wrap; money itself never breaks. qa-budget-new B-02 41/41 (2 failed before) |
| L6 | Number boxes: "0x10" and "1e1" accepted (B-23); a 1e30 distance shows "₹6.67E+30"; junk in loan-presets amount ignored silently | tools1, qa-tools T-200 | Wrong reading | S–M | **done**: `lib/toolGuard.ts` wraps every spec (registry): "0x10"/"0b11" refused in words, money at 1e15+ is "The answer is more than ₹100 lakh crore" (13 tools showed ₹…E+ from a huge non-rupee box). Junk in loan-presets amount, loan-compare fee, gratuity received now errors. "1e1" stays 10 on purpose (fieldInput.ts). registry.test tries junk/0x10 in every box. Root fix for hex still belongs in `parseNum` (lib/tool.ts) |
| L7 | Save with the reminder date cleared does nothing and says nothing (B-18) | tools1 T1-SAVE-reminder-no-date | Silent failure | S | **done**: "Pick a date, or turn the reminder off" under the date (FormField); T1-SAVE-reminder-no-date now a real check, fails without |
| L8 | Calculator: a pasted date "12/05/2026" becomes a division; a pasted number glues onto typed digits (B-20); x² undo leaves "9^"; 1/10^120 says "Too large to show" (B-24) | calculator suite | Wrong number | M | **done** (2026-11-25). Date: refused in words. Glue: a pasted or History-reused value after a typed number gets a "+" ("12" + paste "34" = 12+34, was 1234; reuse "9*9" after 12 = 12+(9*9), was 12(9*9) = 972 by implied multiplication) and says "Added with a + in between" (`appendValue`, engine/expression/input.ts). x²: one tap = one undo step, and on an empty line types nothing (`pressKeys`). Tiny answers: the answer range is 1e-100 to 1e100 ("Too small to show" / "Too large to show"); steps on the way may reach 1e1000, so 10^120/10^110 = 10^10. Stored numbers allow 120 decimals (was 110: an answer like 10^-95/3 vanished from History on the next launch). 14 unit tests (10 fail without); CALC-131/195/274 pass (failed before); checked on Calc QA |
| L9 | Loan compare: help text says "compounded monthly" but the figure shown is the effective yearly rate (8.87% vs nominal 8.53%); the cheapest pick is right either way | `loans.ts:473-490` | Confusing label on a money figure | S | **done**: shows the nominal rate with fee (monthly × 12, as banks quote), so a fee-free 8.5% offer reads 8.5% (was 8.84%). `nominalAnnualPctWithFee` + 3 engine tests; tools1 T1-MATH-loan-compare (independent oracle) now passes, failed before |
| L10 | Calculate has no `<h1>` (screen readers' heading jump) | QX-A05, shell Y-HEAD-calc | Accessibility | S | **done**: the "Calc" label is the page's h1, pixel-identical (13 shots compared); qa-cross QX-A05 passes, failed before |
| L12 | **Typing over a select-all gave the wrong number**: select all of 5+5, type 12 → 21; on a lone number select-all then 7 → 127. Found while fixing the harness | `Display.tsx` onSelect, `useKeyboard.ts` | **High** (a wrong number on the calculator) | S | **done**: `e2e/select-all.test.mjs`, each half fails without its fix |
| L11 | Backup restore accepts a file of any size (statement import has a limit) | shell K13 | Hang on a wrong file | S | **done** in Round 41 (`bd2e94f`): `backupTooLarge(file.size)` refuses before reading (`BackupScreen.tsx:85`); was still marked open here |

## 9. Android

**Good.** Reminders are thought through: exact alarms asked for explicitly, alarms lost to a battery saver are counted and
re-armed (`ReminderAlarmsPlugin.java`), boot re-arm via the plugin's receiver, notification permission handled with a
plain "Turn on" (`DueScreen.tsx:210`). SMS receiver is off until you turn capture on and only the system can send to it.
Capacitor logging is off in every build (`capacitor.config.ts:9`). Target SDK 36.

| # | Item | Evidence | Value | Risk | Size | Owner? |
|---|---|---|---|---|---|---|
| N1 | **No release signing.** `build.gradle` has no `signingConfigs.release`; the debug key was lost once already (Round 32) | `android/app/build.gradle` | Updates possible forever | **High**: a lost key means a Play app can never be updated | S to wire, the key is yours | **needs owner** |
| N2 | Version numbers disagree and never move: Android `versionCode 1` / `versionName "1.0"`, the app shows `0.1.0-P1` | `build.gradle`, `package.json`, `SettingsScreen.tsx:346` | Play accepts updates; About is truthful | Play rejects a second upload with the same code | S | **done**: `build.gradle` reads `package.json`; versionCode = MAJOR*10000+MINOR*100+PATCH. Built QA APK reports versionCode 100, versionName 0.1.0-P1 (aapt). Bump `package.json` (e.g. 1.0.0 → code 10000) before each Play upload |
| N3 | Reminders on a phone that kills background apps: unproven on the current build | `docs/TESTING.md` §4 | Trust in reminders | Missed bill | — | **needs owner** (phone) |
| N4 | Outside the app: widget, launcher shortcuts, share-to-Calc | THE-PLAN §8 (blocked on native work) | Faster daily use | — | M each | **needs owner** (new features) |

## 10. Privacy and security

**Good.** No accounts, no analytics, no ads; one network call (`api.frankfurter.dev` for currency rates, sends nothing
personal: `src/lib/currencyRates.ts:28`). Captured texts are queued encrypted until the app opens (`KeystoreCrypto.java`),
and only parsed fields are kept, never raw message text. **The calculator does not log expressions to storage**: the
logger is console-only and WARN in production (`src/lib/logger.ts:3-15`); CLAUDE.md's "Known issues" said otherwise and
was wrong.

| # | Item | Evidence | Value | Risk | Size | Owner? |
|---|---|---|---|---|---|---|
| P1 | **Backups are plain JSON in Download/Calc**: every amount, note, payee and card's last 4 digits, readable by anything with file access | `src/store/backup.ts:8` | Safe to keep a backup anywhere | Exposure if the file leaks | M | **needs owner** (optional passphrase: a new feature) |
| P2 | No app lock (PIN / fingerprint) for a money app with notes | — | Privacy if the phone is handed over | Shoulder-surfing | M | **needs owner** (new feature) |
| P3 | Recent-apps thumbnail shows amounts (no `FLAG_SECURE` option) | `MainActivity.java` | Same | Same | S | **needs owner** (pairs with P2) |
| P4 | Privacy policy is a draft with owner placeholders | `docs/PRIVACY-POLICY-DRAFT.md` | Needed for Play | Blocks release | S | **needs owner** |

## 11. Release readiness

| # | Item | Evidence | Size | Owner? |
|---|---|---|---|---|
| R1 | Release signing key (N1) | — | S | **needs owner** |
| R2 | Version scheme (N2) | — | S | **done** |
| R3 | Play SMS declaration: the "SMS-based money management" exception, checklist in `docs/PLAY-SMS-POLICY.md` | doc | S | **needs owner** |
| R4 | Privacy policy hosted at a public URL (P4) | — | S | **needs owner** |
| R5 | Play listing text and screenshots: draft exists (`docs/PLAY-LISTING-DRAFT.md`); `e2e/shots-matrix.mjs` can produce clean screenshots | — | S | open |
| R6 | About screen: one line exists (`SettingsScreen.tsx:346`); no licences list for the bundled fonts and libraries | — | S | open |

## 12. How AI sessions work on this repo

| # | Item | Evidence | Size | Owner? |
|---|---|---|---|---|
| S1 | **A new session must read about 6 files / 110 KB to know what is done and next**, and CLAUDE.md's "start here" row points at history/HANDOFF.md, which itself says it is not the status file | docs audit; `history/HANDOFF.md:3-4` | S | **done**: CLAUDE.md has a 5-minute Start here (CLAUDE.md, SESSION-STATE top, EVOLUTION-PLAN 14/15), its false lines fixed, the hook path named |
| S2 | **False statements in CLAUDE.md**: expressions logged to storage (false), reminders fire at 9:00 only (false: `reminderTime` is a setting), "nothing has run on a device" (false: two phone test reports) | `logger.ts:3`, `store/types.ts:30`, `docs/PHONE-TEST-2026-11-24.md` | S | **done**: CLAUDE.md has a 5-minute Start here (CLAUDE.md, SESSION-STATE top, EVOLUTION-PLAN 14/15), its false lines fixed, the hook path named |
| S3 | Test counts copied into 6 docs (3,508 / 3,828 / 3,874) drift every round | `history/HANDOFF.md:12`, `THE-PLAN.md:39`, `TESTING.md:13`, `README.md:17` | S | open (keep counts only in SESSION-STATE) |
| S4 | About 30 docs are dated plans/reports whose work is done; THE-PLAN says BACKLOG/ROADMAP/IMPROVEMENT-PLAN are merged, CLAUDE.md still sends readers there | docs audit | S | **needs owner** (moving files out of `docs/`) |
| S5 | Untracked `.githooks/pre-commit` is an older copy of `scripts/githooks/pre-commit` (the real hook path) | `git config core.hooksPath` = `scripts/githooks` | S | **done**: CLAUDE.md has a 5-minute Start here (CLAUDE.md, SESSION-STATE top, EVOLUTION-PLAN 14/15), its false lines fixed, the hook path named (leave untracked; mention in CLAUDE.md) |
| S6 | 10 agent worktrees in `.claude/worktrees/`, none with commits not on `dev`, each with 3–4 uncommitted files; 4 prunable ones in `/tmp` | `git worktree list` | S | **needs owner** (removal) |
| S7 | SESSION-STATE says "120+ commits ahead of origin"; `git rev-list --count origin/dev..dev` is 19 | git | S | open |

## 13. Areas you did not list

1. **Silent storage failure** (D1, D2): the most serious finding of the audit; fixed.
2. **A phone lost or broken** (D4): with Android backup off and no automatic file, the only copy is the last manual export.
3. **The Due total** (C2): a wrong number on a main tab, found only by looking at a screenshot with realistic data.
4. **The tax year turning over on 1 Apr 2027.** Tax tools compute FY 2026-27 and from 1 Apr show "may have changed"
   (`rules.FY2026-27.ts:106`). Budget 2027 (Feb 2027) will need a new rules file; nothing plans that yet.
5. **Downgrade safety** (D6) once the app is on Play and people restore across versions.
6. **App lock and screenshots** (P2, P3): the first thing a careful reviewer of an Indian money app raises.

## 14. The ranked list (all areas)

> Budget design to app: the plan, decisions and case matrix are in `docs/budget/26-build-plan.md`; the comparison is in `docs/budget/25-design-vs-app.md`.
> Budget design status, decisions D1 to D9 (all decided), and how to move ahead: `docs/budget/28-handoff-2026-12-14.md`. Net worth flow: `docs/budget/27-net-worth-flow.md`.

Ranked by: wrong money number first, then silent data loss, then irreversible, then privacy, then daily friction.

| Rank | Item | Owner? | Status |
|---|---|---|---|
| 1 | D1 + D2 storage failures shown (browser writes no longer fall back to memory silently) | — | **done** |
| 2 | C1 advance tax rounding (r.269(c)) | — | **done** |
| 3 | C2 Due total counts only payments; a projection row says "Done" and keeps its words | — | **done** |
| 4 | N1 / R1 release signing key | needs owner | — |
| 5 | D4 automatic backup | needs owner | — |
| 6 | C3 capital gains basic-exemption | — | **done** |
| 7 | D3 nudge points at the real screen | — | **done** |
| 8 | C4 example-value flag on every assumed default | — | **done** |
| 9 | I1 snackbar never covers content or a sheet | — | **done** (the backup reminder; other snackbars are short Undo notices) |
| 10 | A1 sticky result bar never covers the field being edited | — | **done** |
| 11 | A2 picker clipped at 200% | — | **done** |
| 12 | C6 + C5 periods and assumptions in result labels | — | **done** (C5 via the C4 note) |
| 13 | I2 "Due 1 day overdue" | — | **done** |
| 14 | T1 triage | — | **done**; L1 lost tap **done** |
| 14a | L2, L3, L4, L5, L7 | — | **done** |
| 14b | T5 harness bugs + T6 stale tests, so the suites mean something | — | **mostly done** (qa-tools 67 → 5) |
| 14c | L6, L8, L9, L10, L11 | — | **done** (L8 finished 2026-11-25; L11 found already done) |
| 15 | S2 + S1 + S3 CLAUDE.md truthful, one start-here path | — | **done** (S3 counts in other docs: open) |
| 16 | N2 version numbers from package.json | — | **done** |
| 17 | C7 + C8 plurals/durations, error labels match fields | — | **done** |
| 18 | V1 History one look **done**; V5 one-line titles; V6 tax answer first | — | part done |
| 19 | E1 + E2 budget memo and windowing | — | done (R43) |
| 20 | E4 woff2 only; E6 dead code | — | done (R43) |
| 21 | D6 newer-schema data kept, not dropped | — | **done** (on the phone; restore = Q10) |
| 22 | V2–V4, V7, I3–I5, A3–A4, F2 design polish batch | — | open |
| 23 | E3 lazy loading; E5 shared primitives | — | E3 done, E5 part done (R43) |
| 24 | C9 remaining outside checks; C11 one vocabulary | — | ongoing |
| — | P1 backup passphrase, P2 app lock, P3 FLAG_SECURE, D5 split storage, E7 tool upgrades, N4 widget/shortcuts, S4/S6 doc and worktree cleanup, R3/R4 Play paperwork | needs owner | section 15 |

## 15. Decisions for the owner

Each with a recommendation. Kept current; answered ones move to SESSION-STATE.

**2026-11-25, the owner: "Let's solve all of the points from q 1 to q 10".** Outcome per decision:
Q1 done (key in `~/.calc-signing`, signed `release` build; the owner still has to back the key up and enrol in Play App
Signing). Q2, Q3, Q10 done (`bd2e94f`). Q4 done (Settings > Privacy, phone only). Q5 **measured and closed, not built**:
one full save at the 20,000-entry cap is 9 ms on the Mac and 26-29 ms with the CPU slowed 4-6x (2,000 entries: 3 ms; 5,000:
6-8 ms), against a ~100 ms "feels instant" line and with saves already batched (250 ms). Splitting keys would add a
migration and a partial-write risk for no visible gain; revisit only if a phone measurement passes 100 ms. Q6 in a
separate branch (see SESSION-STATE). Q7 done (`6193119`). Q8 done (10 worktrees; `evaluation` kept, it has 19 unmerged
commits). Q9 done (launcher shortcuts; no widget, no share-to-Calc yet).

| # | Decision | Recommendation | Cost either way |
|---|---|---|---|
| Q1 | **Release signing key** (N1) | Create an upload key now (`keytool`), keep it and its password in your password manager plus one offline copy, enrol in Play App Signing. I wire `build.gradle` to read it from an untracked `keystore.properties` | Yes: 15 minutes and a safe place. No: the next lost key blocks every update of the Play app |
| Q2 | **Automatic backup** (D4) | A rolling local backup file (last 3, weekly, in Download/Calc), on by default, no new permission | Yes: one new setting, ~1 session. No: a lost phone loses everything since the last manual export |
| Q3 | **Backup passphrase** (P1) | Optional passphrase on export (AES-GCM via WebCrypto, no new dependency); restore asks for it | Yes: ~1 session, a forgotten passphrase loses that file. No: backups stay readable by anyone who gets the file |
| Q4 | **App lock** (P2, P3) | Defer until after Play release; if wanted, fingerprint via a small plugin + FLAG_SECURE option | New runtime dependency and native code |
| Q5 | **Split storage into several keys** (D5) | Not yet: measure a 20k-entry save on the phone first | Schema change and migration risk vs slow saves later |
| Q6 | **vite 8 / vitest 5 upgrade** (E7) | Do it in its own session after the Play release | Dev-only advisories vs a day of upgrade churn |
| Q7 | **Doc cleanup** (S4): move ~30 done plans and reports to `docs/history/` | Yes | Fewer wrong turns for every session vs a one-time move |
| Q8 | **Worktree cleanup** (S6) | Remove all 10 (none has unmerged commits) after a glance at their 3–4 files each | — |
| Q10 | **Restoring a backup made by a newer Calc** (D6) | Keep restoring it, but say first: "This backup is from a newer Calc; anything this version does not know is left out." | Refusing protects the unknown fields but leaves someone on an old app with nothing; silent partial restore (today) loses them without a word |
| Q9 | **Widget / shortcuts / share-to-Calc** (N4) | Launcher shortcuts first (cheapest, "Add expense" one tap from the home screen) | New native work |

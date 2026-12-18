# Audit lens 5: test and quality gate (2026-12-18)

Scope: committed state `bb92248` (Step 5.4), clean worktree, Node 22.23.1, `npm ci`. Nothing in the main checkout was run or edited. The worktree is removed.

## Gate results

| Gate | Result |
|---|---|
| `npm run check` (tsc + vitest) | Green. 217 files, 5117 passed, 2 expected fail. `docs/TESTING.md` still says 3508 tests / 126 files. |
| `npm run build` (architecture gate, tsc, vite) | Green. Only two harmless dynamic-import warnings (ToListSheet, SaveSheet). |
| `node e2e/smoke.mjs` (on its own port) | 82/82. But it only looks at Budget's empty first-run state, so it says nothing about Budget in use. |
| Browser suites (`e2e/*.test.mjs`, 39 files) | 26 suites clean, 13 suites fail or crash. No failure is flaky: each one I re-ran alone failed the same way. |

## Per-suite counts (pass / fail)

Clean (26): answerbar 7/0, backup-lock 40/0, budget 134/0, cardbill 17/0, cardpage 20/0, dayview 14/0, messages-list 23/0, modules 55/0, notes-text 26/0, notifications (all ok), paidwith 6/0, paidwithpage 16/0, phase3 64/0, phase3b 27/0, portfolio 88/0, privacy-shortcuts 6/0, qa-cross 44/0, qa-tools 169/0, recurring 56/0, reminders-lists 7/0, review-payments 22/0, search 7/0, select-all 4/0, storage-banner 30/0, tap-after-typing 12/0, tool-hero 1105/0.

Failing:

| Suite | Pass/Fail | Class | Why |
|---|---|---|---|
| qa-budget-new | 75 / 39 | stale (all 39) | Seed is an empty budget, which now shows the first-run "Getting started" page with no "Add expense" or "Summary" button (about 24 cases). CSV cases wait for the text "Found" and read only the top 200 characters of a page that now starts with a long explainer (about 14 cases). Menu tile renamed "Add from bank messages" to "Add from messages". I confirmed in the browser: statement import works and the errors show lower on the page. |
| qa-notes-due | 64 / 13 | mixed | N-010 and N-002 stale (first-run, copy). N-024, N-031, N-038 stale harness (`.check()` on a tick that moves to Done). N-052, N-055, N-051 wording or format changes. N-030, N-080, N-093 not diagnosed. N-104 see QUA-9. |
| shell | 283 / 4 | stale | SH-A09, SH-A15, SH-R07 expect "No spending yet" (now first-run). SH-Y-EDGE-settings: Settings pickers are borderless flat rows by design (computed border `0px none`). |
| onboarding | 4 / 6 | stale | Budget tour row is hidden on first-run on purpose (`BudgetScreen.tsx:419`). |
| smsinbox | 30 / 1 | stale | IN19 looks for the "Capture bank messages" button on the empty Budget page. |
| phase2 | 16 / 1 + crash | stale | EMI underline expects `--alert`, app uses `--warn` (CLAUDE.md rule). Then crashes looking for "SIP: monthly"; tool is "SIP: regular investing" since 3d492dd. |
| tools2 | 200 / 8 | stale | All 8 are the same SIP rename. |
| tools1 | 461 / 2 | harness | Currency offline cases, fail the same alone. Not Budget. |
| calculator | 281 / 1 | real (low) | CALC-056: typing 600 characters is accepted; the 500 cap is only checked at "=". |
| import | crash at start | stale | Looks for "Add from bank messages". |
| rules | crash at start | stale | Looks for the "Categories and cards" tile, now "Limits". |
| layout-contract | crash at start | stale | Day view case clicks `.budget__day` on a seed that no longer shows it. Whole suite aborts, no checks ran. |
| notes-todo | not started | environment | `import 'esbuild'` fails on a clean install. |

## Findings

See the structured list returned with this note (QUA-1 to QUA-13).

## Coverage gaps

- No CI at all (no `.github`). The pre-commit hook runs `npm run check` only, and skips doc-only commits. No hook or rule runs the browser suites.
- Budget in use (not first-run) has no smoke check. Phase 1-4 flows are covered by budget, cardbill, cardpage, recurring, review-payments, paidwithpage, dayview. They pass.
- Journeys with no browser test: Step 5.4 pages (Not an expense, Ignored senders, Learned payees, Bank messages settings) except through the crashed rules/import/smsinbox suites. Net worth screens and Limits/Repair/Settings (Phases 6-7) are not built.
- Accessibility: the only cross-cutting geometry check (layout-contract: 44px, overlap, clipping, 200% font, 3 widths) is not running. Focus-return checks exist in qa-budget-new (B-R22) but one is failing. Screen-reader order is checked in shell Y02 only for 4 screens. No test for TalkBack on the new message list.
- Performance: `perf.mjs` asserts nothing. The only 3000-row gate (B-114) is dead. Nothing tests the 20,000 cap on the new Add from messages list or Spend Summary.
- Android native: JVM tests (`gradlew testDebugUnitTest`, SMS queue) are in no gate. Reminders and SMS capture are phone-only.
- Phone checklist (`docs/TESTING.md`): section 3 items 1-18 and section 4 (reminders at 9:00, reboot, force-stop, battery saver, Mark paid / Snooze on the notification) all need a phone. Also `PHONE-TESTING-GUIDE.md` and the Play SMS checklist.

## Android QA build, can it be built today

Yes in principle, not tested here (told not to build). Present: JDK 21.0.13.1 at `~/.local/jdks/jdk-21.0.13.1+2` (the script's glob finds it; the doc still says `+9`), SDK platform 36 and build-tools 36.0.0, Gradle 8.14.3 and a 2 GB Gradle cache, `cacerts-with-zscaler` and the Zscaler root in the keychain, adb, upload key and `keystore.properties`. Missing or risky: no phone is attached (`adb devices` empty); the newest QA APK is dated 29 Nov (before Phases 1-5); `scripts/build-android.sh qa install` builds from the main checkout, where `npm run check` runs first and may be red, and it would also bake in unfinished Phase 5 edits. Build from a clean commit instead.

## Solid

- Unit suite and build are green with the architecture gate.
- Budget, cardbill, cardpage, recurring, review-payments, messages-list, dayview, portfolio, backup-lock suites all pass on the committed state.
- Test harness picks a free port and checks a marker file, so it cannot silently test another server.
- Release signing key and build script guard (refuses unsigned bundle) are in place.

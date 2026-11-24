# Backlog

Ordered by what protects the owner first. **P0** blocks real use, **P1** is the next improvement, **P2** is later.
Source of each item is in brackets. Move an item to `CHANGELOG.md` when it ships.

## P0: before relying on the app

The order to do these in is in `docs/IMPROVEMENT-PLAN.md` section 3. Number 33 was added by that audit
(34, 35 and 36 were also added by it, but turned out already done — see the shipped section at the bottom of this file).

| # | Item | Source | Done when |
|---|---|---|---|
| 33 | **Fix the logger**: development builds only, never store expressions, respect "keep history". Confirm with the owner first (an earlier changelog calls it a requested debugging feature) | Audit: privacy and speed | No `app_logs` written in a production build; a test proves it |
| 1 | Sync, rebuild and install the revamped build on the phone | HANDOFF | `scripts/build-android.sh install` succeeds and the phone checklist in `docs/TESTING.md` passes |
| 2 | Prove paste and copy on the phone (and the new Copy as sheet, item 46) | Owner feedback | Checklist items 2, 3 and 11 pass in `docs/TESTING.md` |
| 3 | Prove reminder delivery on the OnePlus, overnight, after reboot, after force-stop | Critic, HANDOFF | Results written in `docs/VERIFICATION.md` |
| 4 | Show verification status on each result ("checked against X" or "recomputed only") and "not checked against the final Finance Act 2026" on tax | Critic of the caveats plan | Visible on the result, driven by data, not a doc |
| 5 | Commit the work | HANDOFF | Reviewed diff, committed on `dev` |

## P1: the next improvements

| # | Item | Source |
|---|---|---|
| 7 | Cross-check the weakest high-stakes formulas against an official calculator: prepayment, balance transfer, card EMI, FD, EPF, 87A relief, capital gains, advance tax | `docs/VERIFICATION.md` |
| 9 | Drop the main row from the result list when the sticky answer bar shows it | Browser pass — **unverified, not confirmed either way**: the `answer--idle` / `visibility: hidden` mechanism in `src/styles/tools.css` may already cover this (the bar only shows once the main row is scrolled off), but nobody has checked this specific item against that mechanism |
| 13 | Live currency refresh (Frankfurter, 6 h cache, rate age shown) | PRD H4 — needs an explicit go-ahead before adding the external call |

## P2: later

| # | Item | Source |
|---|---|---|
| 21 | Turn a pasted multi-line list into a checklist (not a sum) | Owner idea |
| 22 | Three-state lines (paid, pending, skip) if a checkbox is not enough | Owner mentioned radio buttons — **the "if" is still open**, no decision made that a checkbox is in fact not enough |
| 23 | HRA exemption calculator (needs a readable primary source for the Income-tax Rules 2026) | Tax worker |
| 24 | Scenario comparison of saved cards (PRD F2) | UX-AUDIT J9 |
| 25 | Share as image, PDF export (PRD F4, F5) | UX-AUDIT J10 — needs a new dependency (e.g. a canvas/PDF library), owner's call first |
| 26 | Natural-language input ("emi 50L 8.5% 20y") (PRD F3) | PRD |
| 27 | Home-screen widgets, quick tile, share intake, app lock, boot rescheduling (native Kotlin) | PRD H9 to H13 |
| 28 | iOS target (needs a Mac and signing) | PRD |
| 29 | Release keystore and a signed APK | `docs/BUILD-ANDROID.md` section 6 |
| 30 | Accessibility pass: every control named, focus order, 200% font | UX-AUDIT |
| 31 | Sliders for rate and tenure (UX 5.1) | UX guidelines — the quick-add amount chips (+1K, +10K, +1L) half of this item are already built |

## Shipped, found already done, or fixed during the 2026-11-18/19 AI session

These were on this list and turned out to already be built (the doc had gone stale), or were built and verified during that
session. Listed here instead of silently deleted, so nobody re-derives the same gap twice.

| Was # | Item | Status |
|---|---|---|
| 34 | Move `@capacitor/cli` to `devDependencies` | Already done before the session started |
| 36 | Pre-commit hook running `npm run check` | Already built AND already enabled: `scripts/githooks/pre-commit`, with `core.hooksPath` already pointing at it. The 2026-11-18 session missed that and wrote a second, weaker copy at `.githooks/` (still untracked, safe to delete — the owner's call). The real hook also skips doc-only commits and documents `--no-verify`. **It had silently stopped running**: see the executable-bit note below |
| 16 | A badge on hidden example values (NPS annuity, EPF ceiling) | Already built (`exampleFieldsInUse`, wired into `Result` in `ToolScreen.tsx`) |
| 17 | Unify tax naming (80C vs "section 123") | Already built — both the income-tax and home-loan tools say "Section 80C" to the user; only an internal field id (`sec123`) still carries the old name, invisible to the user |
| 15 | One "Loan term" field, years/months switch not hidden | Already built (`termField` in `loans.ts`, a single box with a Years/Months switch) |
| 32 | Share and Reset actions on a result | Already built (`KeepAndShare` in `ToolScreen.tsx`) |
| 6, 35 | Reminder time picker + Settings "Send a test reminder" | Already built (`SettingsScreen.tsx`) |
| 19 | Use a number in another calculator | Already built (`UseInSheet.tsx`, the "Use in…" action) |
| 20 | Unequal splits and who-owes-whom settle-up | Already built in full: the "Tip and split" tool has Equal/Percent/Shares/Exact modes, named rows, and a "Who paid the bill?" field that switches the result to a "Who pays [name]" table (`settleUp()` in `src/engine/convert/split.ts`, tested) |
| 18 | Backup nudge once there is real data | Already built (`src/lib/backupNudge.ts`), but **differs from how this item was phrased**: triggers at 25+ saved items, not "the first one," and the 14-day re-show means Dismiss isn't permanent. Left as-is pending a decision, not re-built |
| 10 | Scientific screen: Paste, Copy and Undo | Built 2026-11-18 (reused the shared `UtilRow` component) |
| 14 | List header: amount wraps onto its own line | Built 2026-11-18 (Notes' Card view, `.item-card__line` in `src/styles/lists.css`) |
| 12 | "Saved. Undo" snackbar after saving a card | Built 2026-11-18 (reused the app-wide snackbar already used for delete/task/bill undo) |
| 8 | Actions on History rows: To list, Remind me | Built 2026-11-19 (`HistoryRowSheet.tsx`; history entries reuse the existing `kind: 'text'` card shape, no store change needed) |
| 11 | Update `e2e/smoke.mjs` to the new selectors | Fixed 2026-11-19, 82/82 checks pass; added coverage for the Yearly-SIP toggle and the Scientific Paste/Copy/Undo row |
| — | Yearly investment / Annual SIP (owner-reported gap, not on this list before) | Built 2026-11-18: a Monthly/Yearly frequency toggle on the existing "SIP" tool, reusing the PPF engine math (renamed `annualInvestment`, `ppf` kept as an alias) |

**Why eleven days of red tests went unnoticed (found 2026-11-24).** `scripts/githooks/pre-commit`,
`scripts/build-android.sh` and `android/gradlew` had all lost their executable bit (100755 -> 100644), most likely
in a file sync or copy. **Git skips a non-executable hook silently** — no warning, no output — so the enabled
pre-commit hook simply stopped running, and commits with a red `npm run check` sailed through. The bits were
restored with `chmod +x` on 2026-11-24. If `npm run check` ever stops being enforced again, check the mode first:
`ls -l scripts/githooks/pre-commit` must show `rwx`.

**Found but not fixed, on purpose:** Scientific's function keys measure ~32×34px in landscape at 640×360/800×360 — under
the 44px floor in both directions. A fix that grows the row height to 44px was tried and reverted: it squeezed the result
number until it clipped in both landscape widths, a worse regression than the tap-target gap it closed. `e2e/smoke.mjs`
documents this with a skipped assertion rather than silently passing. Needs an actual layout change (narrower/fewer
function-key columns, freeing width instead of height), not a one-line fix.

## From the 2026-11-02 page audit

| # | Item | Source |
|---|---|---|
| 41 | World time as a ticking clock with a globe or map and popular cities, not a table | Owner, ROADMAP section 3 |
| 42 | Run the audit sweep in the light theme across all 76 pages | UX-AUDIT section 5 |
| 43 | Test the share sheet and the "Keep and share" icon row on the phone | Needs a device |
| 44 | Turn `e2e/audit-harness.js` into a Playwright script so it runs without a browser tool | Testing |

## Budget tracker (asked for; built early on 2026-11-02, unproven)

Full reasoning, the risk and the details found earlier are in `docs/ROADMAP.md` section 4. The owner asked for the Budget tab
explicitly on 2026-11-02, which **overrides the old gate** (a month of tag totals first). The tab is built. It is **not proven**: not seen on a phone, not used for a month.

| # | Item | Source | Status |
|---|---|---|---|
| 37 | **Step 1a:** a total per tag on Notes ("Travel · ₹48,200 across 6 notes"), labelled as what you saved | ROADMAP 4 | Not built. The Budget tab does not replace it (it totals expenses, not saved notes) |
| 38 | **Step 1b:** tag from the result: one tap from To list or Remind me to a category | ROADMAP 4 | Not built |
| 39 | **Step 1c:** a Categories view: ready-made tags plus your own, two levels, soft delete, Uncategorised shown | ROADMAP 4 | Partly: Budget categories exist (one level, soft delete, Uncategorised shown). Two levels are not built |
| 40 | **Step 2:** monthly limit per category and a bar against it | ROADMAP 4 | **Built early 2026-11-02, unproven.** Limits are per category, not per month, plus an optional overall limit |
| 45 | **Phone-test cursor editing** in the calculator line: tap to move, delete at the cursor, replace an operator, tap after "=" to edit, a lone number | 0.5.0 | Not run on a phone |
| 46 | **Phone-test "Copy as"**: Settings, Copying numbers (Ask, commas, no commas); the sheet; the instant copy when both texts match | 0.5.0 | Not run on a phone |
| 47 | **Per-month budget limits** (a different limit for one month) | Left out of 0.5.0 on purpose | Only if the owner asks. No evidence yet |
| 48 | **Budget in the share text** (add the month's limit and spend to what Share sends) | 0.5.0 | Not built |
| 49 | **Add a Budget item to the tab-bar font check**: five tabs at 200% font, the label must not be cut off or wrap badly | 0.5.0 | Not done |
| 50 | **200% font sweep and light theme** for the new screens (Budget, History cards, Settings cards, Save sheet, Copy as) | 0.5.0 | Not done. Extend `e2e/audit-harness.js` to cover Budget |

Left out on purpose, with no evidence they are needed: rollover, card cycles, SMS parsing, a ledger, 50/30/20.

## Keep fresh (rules that go stale)

See the table at the end of `docs/VERIFICATION.md`: tax slabs before 1 April, small-savings rates every quarter, EPF rate
yearly, GST when the Council meets, the currency snapshot daily until live refresh exists.

- Payment mode is built (fixed list, chips, pre-fill from the same note, Paid with card). Still to do: instruments, subcategories, a manage-lists screen, spend breakdown by period.

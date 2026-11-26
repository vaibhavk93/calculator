# Round 43: making the browser suites mean something (EVOLUTION-PLAN 14b, T5/T6)

Branch `worktree-agent-a67f00d9b277b9107`, 2026-11-25/26. Unit tests after: 169 files, 4337 passed, 2 expected
fail, 16 skipped (`npm run check`). `e2e/smoke.mjs`: 82/82 on a free port; screenshots of the changed screens looked at.

## Before and after

| Suite | Before | After | State |
|---|---|---|---|
| tools1 | 23 of 461 failing | 0 of 463 failing | done (2 cases added) |
| shell | 36 of 286 failing | not re-run here | not done in this branch (see "Left open") |
| qa-cross | 24 of 44 failing | not re-run here | not done in this branch |
| qa-tools | 5 of 163 failing | not re-run here | not done in this branch |

## Commits

1. `0d5108b` Harness: `startApp` serves on a free port and checks a marker file, so a suite can never test another session's build on a shared port.
2. `423f516` `parseNum` refuses `0x`/`0b`/`0o` (decimal.js reads them as hex/binary/octal). The radix check in `toolGuard` became one `junkError` that names any junk box in the same words ("Loan amount isn't a number"). Same words for users; a test pins every box of every calculator.
3. `c1e467d` "Enter yearly CTC", not "Enter yearly ctc": a blank box's message keeps capitals (19 boxes had lost them).
4. `642882c` List rows gave every row the same element ids (two `#f-unit` in Compare pack prices). Each cell is now `f-<list>-<row>-<column>`. New case T1-FORM-unique-ids fails without the fix.
5. `c9593f4` Four app bugs found by tools1 (below).
6. `8365f9c` tools1 test updates.

## tools1: each failing case

| Case | Class | What was wrong, what changed |
|---|---|---|
| GROUPS-counts | Stale | Loans and EMI has 14 tools since extra-emi (f4182bf). |
| SELECTS-unit-price | **App bug, fixed** | Repeated ids in list rows (commit 4). |
| MATH-rate-change | Stale | Term reads "22 years" with no months part. `monthsIn()` helper. |
| MATH-discount | Wrong test formula | "Combined" includes the flat amount ((MRP−final)/MRP, 6adf86e). Independent figure now 32.0016%. |
| MATH-tip-odd | Stale | Split to the paisa: "Most people pay" 383.33 plus a note that person 1 pays 0.01 more. Checks the shares add up to 1,150. |
| DATE-invalid | Harness | Playwright cannot type 29 Feb 2027 into a date box. Fed through a stored draft, the only way it can reach the screen. |
| DATE-reversed | **App gap, fixed** | The swap was silent. A note now says the end date is before the start date. |
| DATE-add-fields | Stale | The label is "How many months" and follows the unit. Now checked after switching to Days. |
| DATE-add-huge | **App bug, fixed** | "Sat 31 Jan 102026" and "-97974" were shown. The new date must be in 1000–9999, else a plain error. |
| DATE-age-leap-birthday | Over-specified | See the owner question below. Pinned to the app's one rule. |
| MATH-currency | Harness | The option is "INR Indian rupee". The rate row is rounded to 4 places on purpose, so the tolerance is 0.505. |
| TYPE-backspace-comma | **App bug, fixed** | Backspace after a comma removed only the comma, and grouping put it back. It now deletes the digit before it. Test checks the value and the caret. |
| SAVE-delete-undo | Harness | Saves are batched (~250 ms), so the test polls. |
| SAVE-snack-view | Stale | Save shows Undo and Update shows View (L3). Both checked. |
| SAVE-sheet-close | Stale | The X is "Close Save calculation". |
| SAVE-persist-all-tools | Harness | It looked up a screen by the card title. The screen is named after the tool, and the card title is in the header. It also never compared results; now it does. |
| FORM-keyboard-type | Stale | The loan term is a text box (fd3a5fa). Now checked to NOT show a number keypad. |
| SEM-simple-100-years-daily | Harness | `oneShot` filled a picker; uses `choose()` for pickers now. |
| SEM-tip-zero-people | Stale words | "Use a whole number of people (1 to 1000)…". |
| ICONS-copy | **App bug, fixed** | A tool's Copy said nothing. "Copied" went to a notice drawn only on the calculator screen. Now shown beside Copy. |
| ICONS-copy-nocomma | Stale premise | The default Percentage answer (8,100) has commas. The test now uses 18% of 450. ICONS-copy-commas-ask added for the default. |
| ANSWER-bar | Stale | The bar is always in the page (A1), so it is checked by its idle class and visibility. ANSWER-bar-200 and -error used to pass without testing anything; now they test something. |
| PICKER-unit-converter | Stale | Temperature has 3 units, so it uses a switch, not a picker. |

Also fixed: tapping the answer bar on a monthly schedule glided 32,000 px even with reduced motion on. It now jumps.

Copy tests record their own write, because the browser clipboard is shared by the 4 pages that run at once.

## Real app bugs

Fixed (each has a unit test or an e2e case that fails without it):
- duplicate row ids;
- date add range;
- silent date swap;
- tool Copy feedback;
- Backspace after a comma;
- reduced-motion scroll.

Not fixed:
- The currency "1 INR in USD" row shows 0.0105 while the true rate is 0.010532. A reader multiplying gets 105.00, but the screen says 105.32. Four significant figures for small rates would read better. Deliberate rounding ("as banks show them"), so left for the owner.

## Owner question

A 29 Feb birthday: Calc treats 28 Feb as the birthday in other years. On 28 Feb 2026, someone born 29 Feb 2000 is "26 years, 0 months, 0 days". This matches the app's month-end rule (31 Jan + 1 month = 28 Feb). The other common convention is 1 March. Which should Calc use?
**Answered 2026-11-26 (owner delegated): keep 28 Feb.** Written into `docs/PRD.md` B8; the working under the age says so for a 29 Feb date of birth only; pinned in `dateSpec.test.ts`.

## Left open

- shell, qa-cross and qa-tools triage, plus the T5 items (the contrast checker cannot read `color-mix()`; the Recents side-scroller cases). These went to a parallel worker whose worktree (`agent-ad9ebe4770f525dbf`) has uncommitted edits to `shell.test.mjs` and `qa-cross.test.mjs` and no commits. Not merged here.
- From the baseline, these look like real issues for that work:
  - SH-Y07, focus lost after a sheet (B-26);
  - SH-R08, tab labels clipped at 320 px and 200%;
  - QX-A03, Escape closes both sheets;
  - QX-R, GST tile overflow at 200%;
  - T-303 and T-309, calculator cursor insert and sin 30.

  Each needs checking before it is called stale.

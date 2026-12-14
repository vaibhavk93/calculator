# Limits page: one-tap filters, a scale on every bar, smarter "no limit" rows

> **Update 2026-12-13 (owner decision D1):** the "close to limit" line is **75%**, and limit bars are four equal quarters (25, 50, 75, 100). Wherever this file says 80%, read 75%. The app's `CLOSE_AT` (0.8) changes with build item P4-1 in `26-build-plan.md`. The design boards already show the quarters and "75% used or more".


Written 2026-12-13 from the owner's canvas comment on the Limits board. Canvas: Flow 5, `F5-1-Limits` (dark and light, version 241).
Nothing here is built in the app. The board was never rendered. Labels: ✅ read in code or docs · ⚠️ inferred · ❓ owner to decide.

## 1. What the owner asked

1. Make **Monthly overall** bolder, easier to see.
2. Replace the "Over 1 · Close 1 · No limit 4" line with **filters**, one tap each.
3. Filters for: categories **with** a limit, **without** a limit, and how much of the limit is **used** (the owner named 80%, 70%, and scale marks at 25, 50, 75 and 100%).
4. Bars should let the user **see at a glance** whether a category is a bit over 50% or near 30%.
5. Wording: "With a limit" and "No limit" become **categories** ("Categories with a limit").
6. Add whatever else makes the app smarter: the user does as little as possible.

## 2. What the board shows now

| Part | Design |
|---|---|
| Monthly overall | Title 17/600, then `₹20,100 / ₹60,000` at 28 px (spent in ink, limit in the limit colour, same as Home), a 12 px bar with marks at 25, 50 and 75%, a 0 / 25% / 50% / 75% / 100% scale under it, and "₹39,900 left · 18 days gone" |
| Filter row | One scrolling row of pills, each with a count: All 7 · With a limit 3 · No limit 4 · Over 1 · 75% or more 2 · 50% or more 2 · Under 50% 1. One is always selected (All by default). One tap changes the list below |
| Sections | "Categories with a limit" and "Categories with no limit" (counts beside them). A filter hides the sections it empties |
| Bar on each category | 8 px, with gaps at 25, 50 and 75%, so a bar reads as four quarters. Colour: normal under 75%, amber from 75%, red over 100% (the whole bar red) |
| Words under the bar | The percent first: "90% · ₹1,000 left · ₹77 a day to stay inside" |
| No-limit rows | One tap sets a **suggested** limit: the average of past months rounded up to the next ₹500 ("Set ₹2,000"). No typing. The user can change it afterwards |
| Bottom | "+ New category with a limit" |

## 2b. Second pass (same day): whole-page rework

The owner said the first pass missed the page and asked for a better page: UI, UX and copy. Changes on `F5-1-Limits`:

- **Section headings** use the same band, icon and wide gap as Cards and accounts and Paid with (gauge icon, dashed-circle icon).
- **Overall block** now says what it means in days: "₹39,900 left · about ₹3,069 a day for the next 13 days" (₹39,900 ÷ 13 days; the sample month is 18 days gone, as on Summary).
- **Pill row** is pinned under the overall block so it stays in reach while the list scrolls.
- **Copy:** "101% used · ₹100 over" instead of "Over by ₹100"; "₹77 a day keeps you inside" instead of "to stay inside"; "usually ₹1,900" instead of "averages ₹1,900"; "so far" instead of "this month"; one line under the no-limit list explains Set: "Set uses what you usually spend, rounded up. Change it any time."
- Amounts read as spent / limit, with the limit in its own colour, the same as Home.

## 2c. Third pass: the Limits page now follows the Summary page

Owner: make it like Summary so the pages feel the same, carry good elements both ways, and say where things changed. What changed, and only on `F5-1-Limits` (Summary was not touched, see below):

| From Summary into Limits | Change |
|---|---|
| Top block | Same layout: 14 px label, 30 px mono spent / limit (limit in its own colour), one sub line, a 10 px bar with the "fair share so far" mark at 58%, "₹39,900 left" and "Fair share so far ₹34,839" under it. The label is "Monthly overall" with a "Change" link |
| Pinned pill row | The Summary pinned tab component (`seg pin`: 44 px pills, selected = filled with accent text, hairline under) is now the filter row, with counts |
| Section headings | Plain 16/600 headings like Summary (the tinted bands stay on Cards and accounts and Paid with, which are lists of things, not report pages) |
| Rows | Name, amount, percent on one line, bar under it; an over-limit row has a red amount, red percent, full red bar and the ink mark at 80%, as the Food row on Summary |

| From Limits (kept only here) | Why not on Summary |
|---|---|
| 25 / 50 / 75% gaps in each bar, "₹77 a day keeps you inside", one-tap "Set ₹2,000" | A Summary bar is a share of the whole month, not a limit, so quarter marks would mislead |

Not changed on purpose: Summary (the owner called it good and earlier edits there broke it). The shared pieces to reuse in the app are the top block, the pinned pill row and the row (backlog L4, L5 build them once).

## 3. Rules

- Used % = spent ÷ limit, rounded to a whole number (`sharePercent`, `src/lib/budget.ts:1131` ✅). Over = used above 100%. "Reached" (exactly 100%) shows with the amber band, not red.
- "75% or more" includes Over. "50% or more" includes both of the above. "Under 50%" is the rest of the categories with a limit. A category with no limit is in no percent filter. ⚠️ Pills are not mutually exclusive in meaning (they are bands), but only one is selected at a time.
- The existing "Close" state starts at 80% (`CLOSE_AT = 0.8`, `limitState`, `src/lib/budget.ts:1134` ✅, marked "a guess (unproven)"). The "75% or more" pill is a user filter and is separate from the Close alert. ❓ Do you want the pill at 80% to match the alert, or keep 75% to match the bar marks?
- The selected filter is kept while the page is open and when coming back from a category; it resets to All when the month changes ⚠️ (so a new month never opens empty).
- An empty result says why in words ("Nothing is over its limit this month") and offers All.
- Sorting inside a section: by used %, highest first, so the category in most trouble is on top. No-limit rows: by spend this month, highest first.
- A suggested limit is only an offer: it is never saved until tapped, and every save is undoable (design rule). It is shown only when there are at least 2 past months of spend ⚠️; otherwise the row keeps "+ Limit".
- The pill count, the bar and the words come from one function so they cannot disagree.
- Colour: red only for over the limit, amber for 75% and up, never as the only signal (the percent is always written).

## 4. Other smart additions on the board (small)

| Idea | Why | State |
|---|---|---|
| Suggested limit chip on no-limit rows | One tap instead of opening a sheet and typing | On the board |
| Sort by used % | Worst first, no scanning | In the rules |
| Percent written beside the bar | Colour is never the only signal; the 30% vs 50% question is answered in words too | On the board |
| "Roll last month's limits forward" | Limits that stay the same each month need no work | ❓ not designed; limits already have `limitByMonth` and "always" scope (`limitLabel`), so check what exists first |
| "Limits for all my categories" (one tap) | Fills a suggested limit for every no-limit category at once, with Undo | ❓ not designed |

## 5. Backlog compared with the last build

The app has the overall-limit sheet (`OverallLimitSheet`, `src/features/budget/limits.tsx`), `limitState`, `CLOSE_AT`, `sharePercent`, `effectiveLimit` and `limitLabel` ✅. A dedicated Limits screen with these sections was not found in `src/features/budget/` ⚠️ (only `limits.tsx`, sheets); confirm before sizing.

| # | Item | Size |
|---|---|---|
| L1 | `limitRows(budget, month)`: per category spent, limit, used %, state; sorted; unit tests (zero limit, refunds, sub-categories, month change, over 100%, hidden category) | M |
| L2 | `limitFilters`: pure function giving the counts and the filtered rows for each pill; tests that the counts equal the list lengths | M |
| L3 | `suggestedLimit(history)`: average of past months, up to the next ₹500, null with under 2 months; tests | S |
| L4 | Limits screen: bold overall block, scale, scrolling pill row (`aria-pressed`, 44 px tall), sections, empty states | M |
| L5 | Bar with 25/50/75 gaps and percent text (shared with Summary's category bars so one component) | S |
| L6 | "Set ₹2,000" one-tap action with Undo | S |
| L7 | "+ New category with a limit": add-category sheet, then the limit sheet | M |
| L8 | e2e: filters change the list and counts; 360 px and 200% font; light theme; the selected pill keeps its state on return | M |
| L9 | Phone pass on Calc QA | S |
| L10 | Docs: `BUDGET-PLAN.md`, `SESSION-STATE.md`, a Flow 5 screen map | S |

## 6. Questions for the owner

1. The percent pill: 75% (matches the bar marks) or 80% (matches the "Close" alert)?
2. Should "Set ₹2,000" save at once with Undo (proposed), or open the limit sheet pre-filled?
3. Do you want "Limits for all my categories" and "Roll last month's limits forward"?

## 7. Not verified

The board was not rendered or tapped. The filter behaviour is a design, not a running prototype. The 75% and 80% lines are unproven guesses (the code says so for 80%).

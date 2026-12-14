# Empty states: every blank page asks the user to do the next thing

Written 2026-12-13 from the owner's canvas comment ("add a no entry page, a no limit page, and similar wherever possible, and prompt the user to do something rather than just say nothing here"). Canvas boards listed below (dark and light). Not built in the app; boards never rendered.

## 1. The rule

A blank page never ends in a statement. It has, in this order:

1. **A fact** in plain words ("Nothing logged in November").
2. **One sentence on what the page will show once there is data**, and what the user gets from it.
3. **One main button** that does the most likely next thing, named for the result ("Add an expense for November", not "Add").
4. **At most one quieter button** for the second most likely thing ("Back to December").
5. **A shortcut row** of one-tap pills (dashed outline, "+") for the quickest ways to fill the page (Credit card, UPI, Read bank messages). Pills that need no typing come first.
6. **A suggestion with a number** wherever the app can compute one ("Set ₹55,000 for the month. Last month you spent ₹52,400").

Never: an icon-only page, "No data", "Nothing here", an apology, or a button that leads to a page that is also empty.

Layout (same on every board): a 56 px icon badge, a 20/600 heading, a 15 px sentence (at most 32 characters wide), the main button full width, the quieter button under it, then the shortcut row. The tab bar stays so the user is never trapped.

## 2. Boards

| Board | When it shows | Fact | Main button | Other prompts |
|---|---|---|---|---|
| `F3-3-Home-Nothing-Yet` (changed) | First entry of the month is not made | "Nothing logged yet this month" | Add an expense | Read bank messages; Add a recurring bill |
| `F5-2-No-Limits` (new) | No limit set anywhere | "No limits yet" | Set ₹55,000 for the month (last month rounded up) | Choose my own amount; three one-tap "Set ₹…" category suggestions; New category with a limit |
| `F6-4-No-Methods` (changed) | Every entry says cash | "Every entry this month says cash" | Add a card or account | One-tap pills: Credit card, Debit card, UPI, Bank account |
| `F4-9-Nothing-In-Month` (new) | A month with no entries | "Nothing logged in November" | Add an expense for November | Back to December; Read bank messages; Copy last month's recurring bills |
| `F4-10-Search-No-Match` (new) | Search finds nothing | "Nothing matches “pizza”" | Search all months and categories | Add “pizza” as an expense; the filters that narrowed the search show as removable pills |

## 3. Empty states still to design (found in the pass) ⚠️

| Page | Gap |
|---|---|
| Upcoming bills (Paid with) | When no card has a due day: "Add a due day to get reminders" |
| Card's bill, Paid bills list | First bill: "No bills paid yet. Mark this one paid when you pay it" |
| A category with no entries | Category detail page |
| Day sheet with no entries | "No entries on 14 Dec" with Add expense for this day |
| Limits, filter result empty | "Nothing is over its limit this month" with All |
| Summary, month with entries but none in a chart | e.g. no sub-categories |
| Cards and accounts, only Cash | Same prompt as Paid with |
| Trips, Notes, Due (outside Budget) | Same rule |
| Error states (read failed) | Already designed (Repair flow) |

## 4. Smart defaults used (the app does the work)

- Suggested monthly limit: last month's spending rounded up to the next ₹500 (needs one past month; otherwise the page offers "Choose my own amount" only).
- Suggested category limit: the usual monthly spend, rounded up to the next ₹500 (needs two past months).
- "Copy last month's recurring bills" only shows when the previous month had recurring entries.
- "Read bank messages" only shows when SMS capture is available and allowed (see `docs/SMS-CAPTURE.md`); otherwise the pill is not drawn.
- Month-specific wording: the main button names the month shown, and the quiet button returns to the current month.

## 5. Backlog

| # | Item | Size |
|---|---|---|
| E1 | One `EmptyState` component (badge, heading, text, main, quiet, pills) used by every page; unit test for the six parts and the 44 px targets | M |
| E2 | `suggestedMonthlyLimit(history)` and `suggestedCategoryLimit(history)` (round up to ₹500, null when history is too short); tests | S |
| E3 | Wire Home, Limits, Paid with, Summary (month with nothing), Search to the component | M |
| E4 | Pills that pre-select a type on Add a card ("Credit card" opens the form with it chosen) | S |
| E5 | "Copy last month's recurring bills" action with Undo | M |
| E6 | The remaining pages in section 3 | M |
| E7 | e2e: each empty state shows its main button, 360 px and 200% font, light theme; the button leads to a page that is not empty | M |
| E8 | Copy review: no "nothing", "no data" or "N/A" in the app strings (add a test that greps the strings) | S |

## 6. Questions for the owner

1. "Copy last month's recurring bills" (E5): wanted, or leave to the existing Repeats feature?
2. Should the first-run page (`F3-0`, `F1-1b`) use the same component for a consistent feel?

Not verified: boards never rendered; amounts are sample figures.


Decided 2026-12-14: "Copy last month's recurring bills" is **not** offered. Recurring bills add themselves, so copying would double them. The empty month offers "Read bank messages" only (board `F4-9`). The Home empty state offers "Read bank messages" and "Add a recurring bill" (board `F3-3`).

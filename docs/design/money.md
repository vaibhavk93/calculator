# Money redesign (canvas "Calc redesign: Money")

Copy this file to `docs/design/money.md` in the repo (the repo became unwritable from this agent at the end of the run;
the repo copy is an older in-progress version).

Canvas: https://claude.ai/artifact/Gr1aR32k3s2Tkbt517XU21 (private until the owner shares it).
Source files: `<scratchpad>/redesign/money/project/`: `canvas.json`, `money.css` (shared parts, tokens only), `themes.css`
(FINAL: a Graphite, b Marigold, c Aurora), one `.dc.html` per artboard. QA scripts: `<scratchpad>/redesign/qa-money/`.
Status: **complete** (36 artboards on 8 pages). Not committed; nothing in `src/`, `android/` or the phone was touched.

Link to one artboard: `<canvas url>#artboard-<Name>`; Play a journey: `#play-<Name>`.

## Artboard index

| Page | Artboard | What it decides |
|---|---|---|
| Overview | `Main` | Old 5 tabs vs new 4; why Budget + Due merge into Money; step counts; rules every Money screen keeps |
| Overview | `Icon` | Icon set (component and sheet): 24 grid, 1.75 stroke |
| Overview | `TabBar` | Calc · Tools · Money · Notes, review count badge on Money |
| Flows | `FlowAdd`, `FlowOver`, `FlowPay`, `FlowHolding`, `FlowLastMonth` | Every step and branch (happy, refused, cancel, other ways) |
| Spending | `Spending` (Play) | Normal month: what is left, bar, pace per day, late/today due strip, review entry, needs attention, recent, Add |
| Spending | `SpendingOver` (Play) | Over overall and per category; bar fills to a tick at the limit, overrun in negative + minus + "Over by"; "Why you are over" |
| Spending | `SpendingUnder` | Under; category states fine / close (80%+) / limit reached / no limit + "Set a limit" |
| Spending | `SpendingPast` (Play) | October: "Finished ₹3,820 under", daily average over the whole month, "Back to this month", Add dates 31 Oct |
| Spending | `SpendingFuture` (Play) | December empty: limit shown, what is already due in December |
| Spending | `SpendingEmpty` | First run: three ways to start (add, bank messages, limit) |
| Spending | `Summary` (Play) | Where it went: filter chip, Summary/Entries, same-days compare, 6-month trend, categories with share, Uncategorised never hidden |
| Spending | `Heatmap` | Days of the month in one hue (never good/bad), amounts printed, day sheet with prev/next |
| Spending | `FilterExport` | Filter sheet (as built, pills) and export sheet (months, filter, CSV, empty range) |
| Spending | `SpendingMatrix` | Spending in a/b/c x dark/light |
| Add and edit | `AddExpense` (Play) | Quick add: keypad open at once, category / paid with / date pills, note fills from last time, refused Save |
| Add and edit | `AddErrors` | Amount, paid-with (UPI + non-RuPay), future date, refused-save feedback |
| Add and edit | `EditUndo` | Edit sheet (refund, repeats, delete) and Undo snackbar |
| Add and edit | `Categories` | Categories with limits on the row; hide with "23 entries use it" and three choices |
| Add and edit | `PaymentMethods` | Cards, banks, wallets, cash; changing a card's network away from RuPay warns with counts |
| Upcoming | `Upcoming` (Play) | 30-day total of payments only (C2); Late, Today, This week, Later, Done; tick per row; quiet hours line; + New reminder (F2) |
| Upcoming | `DueCard` | A due: amount paid editable, open the saved calculation, snooze/skip, stop; Mark paid footer; after-state with Undo |
| Upcoming | `UpcomingPerms` | Notifications off, exact alarms off ("may be up to an hour late"), missed reminder; "Make reminders reliable" sheet |
| Upcoming | `UpcomingEmpty` | Nothing due + New reminder + advance tax offer; New reminder sheet |
| Upcoming | `UpcomingMatrix` | Upcoming in a/b/c x dark/light |
| Net worth | `NetWorth` (Play) | Total, change since 1 Nov with sign and words, split by kind, stale banner, rows with change, owe with minus |
| Net worth | `Holding` | Update a value (change since last value), add a holding (kind pills fill the name, error) |
| Net worth | `NetWorthEmpty` | First run with quick-start kinds |
| States | `Font200` | 200% font at 360 px: segments become a scrolling pill row, hero steps down, amounts move under names, FAB icon-only |
| States | `Long360` | ₹12,34,56,789.50 at 360 px: hero steps down, amounts on their own line, owe more than own |
| States | `StorageError` | Saving failed in the sheet (kept, Try again) and on Spending (not saved yet) |
| States | `Motion` | Sheet open, month switch, mark paid; what replaces each when animations are off |
| QA | `QA` | Checklist with results |

## Decisions

1. **One Money tab with Spending, Upcoming, Net worth** (the proposal holds). A card bill, an EMI and a loan are one subject.
   The one cost (Mark paid going from 2 to 3 taps) is removed by a strip at the top of Spending for anything late or due
   today, with its own Mark paid. Alternative considered and rejected: keep Due as a tab and put Net worth in Tools.
2. Money's tab badge counts only bank payments to review (one meaning). Late dues show as "· 1 late" on the Upcoming segment.
3. Tapping Money while on it returns to Spending, this month.
4. Hero is one number: what is left (or "−₹4,320" over), then the bar, then the pace "About ₹3,100 a day for the next 6 days".
5. **The bar agrees with the words (V7)**: over a limit the bar fills to a tick at the limit and the overrun is in
   `--negative`; close (80%+) and reached use `--warn` with "Close to the limit" / "Limit reached".
6. "Why you are over": up to 3 reasons under the hero (over a limit first, then biggest rise against the same days last month).
7. "More than October" is a plain fact: ▲ and words, no colour. Under the limit at month end is good: positive + words.
8. Quick add: keypad live at once, pills instead of pickers, note fills category and paid with from last time.
9. Upcoming total counts only payments (fixes C2/F3). Plain reminders get a tick ("Done"), payments "Mark paid".
10. Mark paid on a card bill records a bill payment (not spending); on a bill like Rent it adds the expense (as built).
11. Reminder problems: one banner at a time (off > late > missed) with a fix, plus a "Make reminders reliable" sheet with
    a test reminder.
12. Net worth "change" is change since the value before (Calc stores dated values, not buy prices).
13. Heatmap uses one hue (`--info`) at 16/30/50/88% with amounts printed; never good/bad.

## Step counts (taps, not digits typed)

| Job | Today | New |
|---|---|---|
| Add an expense by hand | 6 (8 with paid with) | 4 (3 when the note is known) |
| See why I am over budget | 3 + scrolling | 1 (2 to the entries) |
| Mark a due paid | 2 | 2 (1 from the notification, 3 via Upcoming) |
| Add a holding | 8 | 5 |
| Find last month's spending | 2 | 2 |
| Set a category limit | 5 | 3 |
| Review bank payments | 2 | 2 |

## QA results (details on the QA artboard)

- Contrast: 47 pairs x 6 FINAL combinations, all pass. Heatmap step 3 failed in Aurora and Marigold dark (4.28, 4.39):
  fixed by changing the steps to 16/30/50/88% (lowest now 5.21). A half-transparent deleted row was fixed.
- Build notes: make whole rows the target for inline links ("Set a limit"); heatmap cells need a 2 px gap at 360 px;
  the Spending strip and its Mark paid are two separate targets.

## Rule changes proposed

- None needed for Money. Shadows only through tokens (none today); FINAL per-theme radii used via `var(--r-*)` only.
- `color-mix()` over theme tokens for the heatmap strengths: still token-only. Owner to confirm, or the themes canvas
  can add `--info-1..4` tokens.

## Open questions for the owner

1. Should Net worth store an optional "amount invested" per holding so gains can be shown against cost, not only since
   the last value?
2. Is "· 1 late" on the Upcoming segment enough, or should late dues also count on the Money tab badge?
3. Should the trend's current month use the accent colour as a marker (accent normally means "you can act")?
4. Plain reminders without an amount (Renew bike insurance) appear in Upcoming. Keep them here, or only in Notes' to-do?
5. Should Money remember the last part used (for example open on Net worth), or always open on Spending?

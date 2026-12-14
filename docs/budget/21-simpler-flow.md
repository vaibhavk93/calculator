# A simpler flow, rebuilt (second version)

**PAUSED by the owner, 2026-12-13. Moved to the canvas section "Options reviewed and reference · not in the build" (bottom of the canvas) the same day.** Kept for the record. Do not build from it or extend it until the owner has reviewed the main flows and asks for it again.

Written 2026-12-13. This replaces the first proposal (three views Spending, Plan, Insights), which the owner rejected: "you made it worse". The simple flow stays **separate** from the nine main flows (canvas section "Flow S" at the top; prototype artifact `https://claude.ai/artifact/6HGMqoxNs9ydoZtL8bGA3H`, source `docs/budget/canvas/Prototype-Simple.html`). Nothing is built in the app; boards and prototype are a proposal.

## 1. The owner's rules (2026-12-13)

1. Keep the simple flow separate; the owner may later ask to remove it.
2. Use **every feature** already in the main flows; remove none.
3. **A tree, not a web:** no screen reachable from ten places.
4. **Limit the buttons** on each screen.
5. Information easy to read and interpret.
6. **No more than 3 or 4 clicks** to do anything. No deep levels.
7. Add expense, and every form, is a full page, never a bottom sheet (`no-bottom-sheets-for-tasks` memory).

## 2. The structure

12 screens, in three levels. Each has exactly one way in. At most four buttons take you to another screen. Everything else (editing an entry, setting a limit, marking a bill paid, closing a card, pausing a bill, hiding a category) opens **in place** on the same screen.

| Level | Screens |
|---|---|
| 0 | **Home**: totals, the month's list by day. Four buttons: Add expense, Review, Plan (with a count of what needs a look), Settings |
| 1 | **Add expense**; **Review** (search, Category, Day, Paid with, Biggest); **Plan** (Limits, Bills, Every month); **Settings** |
| 2 | Day, paid with, repeat (from Add); Add a repeating bill (from Plan); Cards and accounts, Bank messages, Categories, Backup and export (from Settings) |
| 3 | Add a card or account (from Cards and accounts) |

Deepest task: Home › Settings › Cards and accounts › Add a card: 3 clicks, then Add.

## 3. Where each feature went

See the table on the canvas (`S6-Click-Paths`) and in the prototype map. In short: first run and first expense (Home empty state), add with maths, suggestions, duplicate warning and errors (Add), edit and delete with undo (the row on Home), summary, day and category detail, search and filters (Review), limits with suggestions, card bills with reminder and mark paid, Every month with pause and stop (Plan), cards and accounts with four types and bill reminders, bank messages, categories, backup and export, reminder time and theme (Settings).

## 4. What was dropped or merged on purpose

- The bell page: Plan shows a count of what needs a look.
- Separate Day sheet, Category detail, Entry sheet, All entries, Search, Filters, search breakdown pages: all live inside Review or open in place.
- The month sheet "Also in Budget" shortcuts: there is one way to each place.
- Floating Limit button, Paid with page: limits are in Plan; paid with is a switch in Review; cards are in Settings.

## 5. Not covered yet (honest)

Import and Rules pages, month switching (arrows exist but are disabled in the prototype), editing a card's fields, credit use and limit words, first-run set-a-limit step, notification permission, repair screens (cannot read, undo failed), income and refund entry types, themes beyond dark and light. They fit the same tree (Settings or in place), but are not drawn.

## 6. Risks and trade-offs

- Cards and accounts are now 2 clicks from Home (were 1 from Paid with). Rare, accepted.
- Switches inside Review and Plan hide content that was separate pages; the user must know to switch. Counts on Plan help.
- Untested with users. All figures are sample data.

## 7. Backlog if accepted

| # | Item | Size |
|---|---|---|
| S-1 | Home with four buttons and the Plan count | M |
| S-2 | Review: search plus four switches, in-place detail | M |
| S-3 | Plan: Limits, Bills, Every month with in-place edit | M |
| S-4 | Settings and its four lists | M |
| S-5 | Add expense as a full page, Details page | M |
| S-6 | In-place row editor component used everywhere | M |
| S-7 | e2e: every task in at most 3 clicks; no screen has more than one parent | M |

## 8. Questions for the owner

1. Is "Settings" the right home for Cards and accounts, Bank messages, Categories and Backup?
2. Should Review get month arrows that really switch months?
3. Which of the missing items in section 5 should be drawn first?

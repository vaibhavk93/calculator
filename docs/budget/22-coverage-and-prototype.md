# Coverage check, flow map and clickable prototype (simple flow)

Written 2026-12-13 from the owner's canvas comment. Files: `docs/budget/canvas/Prototype-Simple.html` (also in the artifact). Canvas boards, Flow S section: `S6-Prototype` (iframe), `S7-Flow-Map` (iframe). Open the page itself with `?view=map` for the map, or no parameter to click through. Dark and light switch is in the page.

## 1. Have we accounted for everything?

**No, not fully.** The canvas covers the main path of each flow plus a good set of errors and empty states. These are not drawn, and some are real features of the app. Labels: ✅ seen in code · ⚠️ inferred.

| Area | Not on the canvas |
|---|---|
| App pages | The real app has pages for **Import** (`import`), **Rules** (`rules`) and **Inbox** (`inbox`) next to Home, Summary, Manage and Bills (`BudgetScreen.tsx`, `Page` type) ✅. Only Inbox has a partial board (bank-message review, F7-3). Import and Rules have none |
| Entries | Duplicate warning (a board existed in older file copies, but is not in the live artifact), income and refund entry choice, "card bill payment" and "transfer" entry types ✅ (`SETTLEMENT_LABEL`), the "More options" panel of Add expense in the app |
| Categories | Rename, hide, merge, sub-category management, trips and tags ⚠️ |
| Cards and accounts | Edit, close and reopen a card, delete with undo, credit limit and utilisation words, "pays from" on a debit card |
| Bills | Pause, resume, stop a repeating bill ✅ (`pauseBill`, `resumeBill`, `stopBill`); edit a bill; snooze a reminder |
| Limits | A limit for one month only versus "always" ✅ (`limitByMonth`, `limitLabel`); roll limits forward |
| Reminders | The notification itself and its actions; permission denied; phones that kill background apps (documented in `docs/TESTING.md`) |
| Data | Backup and restore, export (CSV exists, see `ExportSheet`), clear all data |
| Settings | Reminder time and quiet hours, theme, currency format |
| Corner cases | Very long names (one board), a huge amount, many cards (7 more… chip), a month with 31 versus 28 days, a statement day of 29 to 31, clock changes, an entry on a closed card, partial bill payment, negative amounts typed by mistake (known bug B-23 in `BUDGET-PLAN.md`) |
| Flow maps | The Flow 3 and Flow 4 maps are out of date; the Flow 7 map does not show the new ways in |

So the canvas is a **good first pass, not a full inventory**. The next step is a feature inventory generated from the code (every store action and every page), checked off against boards; that is item P-1 below.

## 1b. Screens missing from the simple flow (map and prototype)

Compared with the current flows and the app, these have no node yet: first run (limit, then first expense, or skip); Day sheet and Category detail (taps on Insights); entry types (income, refund, transfer, card bill payment) and the duplicate warning; Import, Rules and bank-message review (Inbox, SMS off); category management (rename, hide, merge, sub-categories); card edit, close, reopen and delete; bill edit, pause, stop and snooze; month-only versus always limits; notification permission; backup, export, restore and settings; the error states (invalid amount, save failed, limit below spend, cannot read, undo failed, month rollover); the empty states of Plan and Insights; long names and refunds.

## 1c. Rule added by the owner (2026-12-13): no bottom sheets for tasks

Adding an expense (and every form: entry edit, limits, mark bill paid, add card, add repeating bill) opens as a **full page** with a Back arrow and the main action pinned at the bottom, never as a bottom sheet over the previous screen. A sheet "breaks the flow". Only the small month picker stays a sheet. This overrides the sheet pattern in `docs/FORMS-AND-SHEETS.md` for the simple flow; the nine current flows still use sheets and would need the same change if the owner wants it there too.

## 2. The map (tree)

`S7-Flow-Map` and `Prototype-Simple.html?view=map` show **15 screens as live miniatures**, each with: where it comes from, what is shown on it, what the user can do, and arrows labelled with the click that leads to the next screen. Screens: Spending, Add expense (quick), Day/paid with/repeat, An entry, Month and more, Plan, Category limit, A card's bill, Mark bill as paid, Every month, Insights, Search (no match), Paid with, Cards and accounts, Add a card or account.

The data for the map (screens, arrows) is one list in the file (`NODES`, `EDGES`), and the prototype uses the same screen drawing code, so the map and the prototype cannot disagree.

## 3. The prototype

A single self-contained HTML page. State is kept in memory (a reload starts again). What works:

- **Spending:** totals follow the entries. Tap a row to edit the amount or delete (Undo).
- **Add expense:** type an amount and a note; the category is suggested from the note (try Swiggy, Blinkit, Auto, Nykaa); Change opens day, way of paying and repeat; Add updates the totals and shows Undo. Errors show if the amount or category is missing.
- **Plan:** tap a category to set, change or remove its limit (Undo); one-tap "Set ₹2,000"; change the monthly limit (refuses a limit below what is spent); open a card's bill, change the reminder (On the day to 7 days), mark it paid (the reminder note and the list change) and undo.
- **Every month:** list and add a repeating bill.
- **Insights:** totals by category, live search with a no-match state and "Add as an expense", Paid with, Cards and accounts, and Add a card (the form fields change by type).
- **Month:** pick another month to see the empty-month prompt. The month sheet links to Limits, Every month and Cards.

Not in the prototype: first run, bank-message review, repair screens, themes beyond dark and light, real data storage, settings, and the screens in section 1 that are not drawn. Amounts are sample figures.

## 4. Verification

Clicked through in a real browser (served locally): add and undo, month empty state, limit set, mark bill paid, search no match, add a wallet; map drew 15 screens and 23 arrows. The page loads fonts from the web (system font if offline). **Not tested on a phone-size window or with a keyboard only**, and the iframe versions on the canvas were not opened by the author.

## 5. Backlog

| # | Item | Size |
|---|---|---|
| P-1 | Generate a feature inventory from the code (pages, store actions, sheets) and compare it with the boards; list every gap | M |
| P-2 | Draw the missing screens in section 1 and add them to the map | L |
| P-3 | Regenerate all nine flow maps from one list like `NODES`/`EDGES` | M |
| P-4 | Extend the prototype with first run, bank-message review, repair and settings | L |
| P-5 | Keyboard and screen-reader pass on the prototype | S |

## 6. Questions for the owner

1. Should the map and prototype cover the current flows as well, or only the simple flow?
2. Which missing areas in section 1 matter most for you (Import and Rules, pause and stop bills, close a card, backup)?

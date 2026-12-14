# Add from messages: the list rules

Written 2026-12-13. Boards: `F7-5-Add-From-Messages`, `F7-5b-Checking-Messages`, `F7-5c-Review-Payment` (dark and light). The owner found the first top section too bulky and asked for a design that works with 3 items and with 40 to 50.

## 1. Rules

1. **Compact top.** Two thin lines only: the status line, then the one-tap filter pills. No big card, no explainer text above the list.
2. **Status line comes first, above the pills.** "Up to date · 41 messages checked · 2 min ago" with "Check again" on the right. While checking: "Checking messages: 18 of 41", "Found 1 so far", Stop, and a 4px progress bar.
3. **Check again re-checks everything** in the chosen range, not only new messages. Anything new lands in the list; nothing already added returns.
4. **Filter pills show only items in that state.** All, Needs a look, Recognised, Not an expense, each with a count; a dashed range chip (This month) at the end. One pill is selected at a time.
5. **Payments already added never appear.** They leave the list the moment they are added (the footer says so). Dedupe is by message fingerprint, as in the app.
6. **Needs a look first.** Unknown payees (a person, an unknown shop) sit above recognised ones, with a dot and a chevron; tapping opens the Review payment page.
7. **Recognised rows are selectable.** Checkbox, icon, payee, category · card · date, amount. "Select none" in the section bar.
8. **One bulk action.** Pinned footer button "Add N recognised · ₹X" (N and X follow the selection).
9. **Works at any size.** With 3 items the list simply is short and the footer still reads "Add 3 recognised". With 40 to 50, only the first few recognised rows show, then "Show 33 more" (pages of about 30). The top never grows.
10. **Review payment is a full page**, not a sheet: who is this (Shop, Person, Bill or service, My own account), what was it for (Food, Travel, Rent, Lent, Gift) and a note, "Use this for Ramesh K next time", footer "Add this expense" and "Not an expense".

## 2. What the app already has (read in code)

- Scan range 7, 30 or 90 days (`ImportScreen.tsx`), parsing and kinds in `smsParse.ts`, merchants in `merchants.ts`, payee kind in `payeeKey.ts`, fingerprint dedupe in the inbox.
- Not an expense = ignored kinds (`smsIgnore.ts`).

## 3. Backlog

| Item | Size |
|---|---|
| Status line with last-checked time and Check again that re-scans the range | S |
| Filter pills with counts over the inbox state | S |
| Select all, none and bulk add with a running total | S |
| "Show N more" paging | S |
| "Bill or service" as a payee kind | S |
| Check on opening the page | S |
| "Pick dates" and "All messages" ranges: need a change to the native Android reader plugin | M |

Not rendered on a phone yet; the 200% font check is still outstanding.

## 4. Why, who, when (broader review, 2026-12-13)

**Why this screen exists.** Typing every payment is the main reason people stop using a budget app. This page turns the bank's own messages into entries with one tap. It is the app's biggest time saver, so it must feel lighter than typing.

**Who and when.** (a) First use: a 30 or 90 day catch-up, 40 to 200 messages, mostly recognised. (b) Daily or weekly: 0 to 5 new messages. (c) After a gap: 20 to 50. The same page serves all three; only the list length changes.

**What it must answer, in order.** Is it current? What needs me? Can I add the rest in one go? Is anything wrongly skipped? Can I undo?

| Case | Board | Rule |
|---|---|---|
| Normal list, 3 to 50 | `F7-5` | Section 1 |
| Scanning | `F7-5b` | Progress with Stop; list fills as found |
| One unclear payee | `F7-5c` | Full page, remembered next time |
| Nothing new | `F7-5d` | Plain "Nothing new to add", link to the not-expense group, one Done button |
| Skipped items | `F7-5e` | "Not an expense" shows card bills, self transfers, ATM and refunds with the reason, each with "Add anyway". Not counted in spending |
| Just added | `F7-5f` | Toast "Added 37 · ₹41,820 · Undo"; the list keeps only what still needs a look; footer "Review 6 payments" |
| Permission off or blocked | `F7-4`, `F7-6`, `F7-6b` | Existing |

**Principles.** Nothing is skipped silently (every skipped item has a reason and a way back). Every bulk add is undoable. Items already added never return. Totals in the footer always match the selection. Wording is data-driven, never a hand-written sentence.

**Open for the owner.** Should bank-bill payments in "Not an expense" offer "Mark card bill paid" (links to `17-card-bill-flow.md`) instead of "Add anyway"? Proposed: yes.

## 5. Flow review: one decision card for every review (2026-12-13)

The decision card (`F7-3`) is now the single way to review one payment. `F7-5c` is the same card opened from a list row (no progress bar), so there is no second design for the same job.

| Step | Board | Notes |
|---|---|---|
| List, filters, bulk add | `F7-5` | "Review one by one" link on the Needs a look bar |
| One card, spend | `F7-3`, `F7-5c` | Who is this, what for, See the message; Skip, Not an expense, Add |
| One card, money in | `F7-3b` | Refund, Income, Own account transfer, Other; "Add refund" |
| One card, card bill | `F7-3c` | Not spending; "Mark bill paid" links to `17-card-bill-flow.md` |
| Not an expense | `F7-3e` | Toast with Undo, then "Also ignore future messages from" the sender or this payee only (the app's Ignore sheet) |
| Finished | `F7-3d` | Added, Not an expense, Skipped counts; "Review the 1 skipped" |
| Empty, scanning, added | `F7-5d`, `F7-5b`, `F7-5f` | As section 4 |
| Permission | `F7-4`, `F7-6`, `F7-6b` | Unchanged |

Gaps found and closed: money-in and card-bill cards had no design; Skip had nowhere to come back to; "Not an expense" gave no way to ignore a sender; two designs existed for one payment.

Still open: duplicate warning on a card (same amount and payee within a day), "Bill or service" payee kind in the app, swipe as an extra (not drawn).

## 6. The flow on one page

The flow map board `W21` was removed from the canvas by the owner on 2026-12-13; `W22` carries the journeys and the tree. Entry, then Explainer, then the Android permission, then the list, then one card, always back to the list. Three real screens: Explainer, List, Card. Checking, Nothing new, Added, Not an expense, the card variants and Done are states of those. Blocked returns to the Explainer. Five ways it stays simple are listed on the board. In the build, `ImportScreen.tsx` should show scanning inside its status line rather than as another screen.

## 7. Flow 7, happy cases, with fewer screens

Board `W22-Flow7-Fewer-Screens` (happy cases only; errors and corner cases stay as states). Four journeys on 5 screens: Every month, Add repeating bill, Explainer, Messages list, Decision card.

| Journey | Path | Taps |
|---|---|---|
| A. Add a repeating bill | Month sheet or Paid with, Every month, Add repeating bill, back on Every month | 3 |
| B1. Messages, first time | Home or Settings, Explainer, Android permission, list (checking in its status line), Add all | 4 |
| B2. Messages, later | Home shortcut, list, Add all | 2 |
| B3. Unclear payee | list, card, Add, back on the list | 3 each |

Not separate screens on the happy path: the two way-ins (tiles on existing screens), Checking (status line), Added (list plus Undo toast), Review payment (same card), All reviewed (list plus toast). Rules is settings, not a happy case.

The tree (right of the journeys on `W22`): Home, then Every month (then Add repeating bill), Explainer (then Android permission) and Messages list (then Decision card). Back always returns one step up, to the parent: card to list, list to Home, Add repeating bill to Every month. Never deeper than three screens.

## 8. Rules should be automatic, not a screen users run (2026-12-13)

Decision: agreed. Category and payee kind come from reading the message, not from the user.

1. **Built in.** 134 shops and apps are recognised from the message (`src/lib/merchants.ts`).
2. **Learned.** Each payment the user adds teaches Calc that payee. After 2 confirmations (`AUTO_AFTER`) it is automatic; before that it is only a suggestion (`recordConfirm` in `src/lib/inbox.ts`). The card has no "remember this" switch, so the user is never asked.
3. **Hand-made rules** (word to category) stay, but as a small advanced option at the bottom of the same screen.

The screen `F7-7` is renamed **Learned payees**: what Calc learned (Automatic or Suggesting, with Forget or change a category), the built-in count, and "Set a category for a shop" as a secondary button. It is Settings maintenance, not part of any journey. In the build the existing `RulesScreen.tsx` already has the learned list; the change is to lead with it and demote the manual form.

Owner clarification (2026-12-13): Calc is not an AI agent that can work out a payee on its own; its learning is simple counting (2 confirmations). So the hand-made rule by word stays in the app, kept below the learned list as a secondary button. Nothing was removed from `F7-7`.

## 9. Learned payees: context first (2026-12-13)

The page opens with what it is for, in one line plus a live example: "When a bank message arrives, Calc picks the category for you" and "Message says blinkit, Calc picks Groceries". Each of the three groups has a one-line reason, so the user never has to guess:

| Group | What the user is told | Row shows |
|---|---|---|
| Learned from you | Calc remembers each category you choose; after two confirmations it picks for you; tap to change or forget | Payee, category, "Picks for you" or "Asks you", two dots for how many confirmations |
| Built in | Calc already knows 134 shops and apps | A count, no list |
| Shops you set | Your choice beats what Calc learned | Name has "blinkit", always Groceries |

Empty state `F7-7b`: "Nothing yet. Add a payment from your bank messages and it shows up here." The one button, "Set a category for a shop", is secondary. Reached from Settings, not from any journey.

## 10. How sections are built (2026-12-13)

Every section on these boards follows `docs/DESIGN-SYSTEM.md` section 9 (typography), not a one-off: a heading at 16 / 600 in `ink` with its count in `ink-3`, about 24 to 28px of space above it, then rows made of a 15px name over a 12px `ink-3` line, with any amount right-aligned in mono. No hairlines between rows (space does the grouping), 11 to 13px of row padding, and the meta line kept short so it never wraps to a third line. A navigating row ends in a chevron; a section that needs no name gets none. Applied to the list, Not an expense, Added, Nothing new (a "This check" section) and the learned-payees page. A person payee uses a person icon, not a check.

## 11. Review of Nothing new and Not an expense against the happy screens (2026-12-13)

Found and fixed: (1) Not an expense showed counts from a different moment than the list (All 6 and Recognised 0 against All 43 and Recognised 37); it now carries the list's counts. (2) Every row said "Add anyway"; the action now matches the item, as on the decision card: "Mark paid" for a card bill, "Add refund" for a refund, "Add anyway" for a transfer or ATM. (3) Filter pills with a count of 0 are dimmed so they do not look tappable. (4) Both screens use the same status line, pills, section heading and row pattern as the list (section 10).

## 12. Not an expense, gap pass (2026-12-13)

Closed: rows now carry the card and the date so the user can tell which message it is; the hand-written note at the bottom is gone (the heading says "Not in your spending"); a new "Ignored senders" section gives the way back to "Stop ignoring" a sender chosen on the decision card (it had no undo); short action verbs (Mark paid, Add, Add refund) so no row wraps; the footer reads Done, not a second Back.

Still open: with many items, group by reason (card bills, transfers, cash, refunds) once there are more than about 8; "Mark paid" should let the user pick which card bill it settles when two are open (`17-card-bill-flow.md`); neither is drawn.

## 13. Capture blocked by Android (`F7-6b`), checked against the app (2026-12-13)

Read from `src/features/budget/CaptureExplainer.tsx`: the app already has two different blocks and a different fix for each. The board showed only one, and said "Messages" where Android's list says "SMS". Now: (1) "If you tapped Don't allow": Open settings, Permissions then SMS, Allow. (2) "If Android says Restricted setting" (phones block this for apps not installed from the Play Store, which is the owner's QA build): App info, three dots, Allow restricted settings. The top says plainly that capture is off and nothing was read. Primary button "Open Android settings"; secondary "I have allowed it, check again", which re-checks the permission and turns capture on, so the user does not have to find the explainer again. Sections use the standard heading pattern (section 10).

## 14. The explainer and the "off" state, checked against the app (2026-12-13)

Read from `CaptureExplainer.tsx`. Corrections: the explainer said "Never stored", but the app holds messages encrypted on the phone until Calc is opened, so the tile now says "Stays on this phone · Encrypted, never sent". "Only bank senders · Chats and OTPs ignored" replaces a vague tile (the app reads bank-style senders only and ignores one-time passwords and offers). "Turn off any time · And delete what it holds" matches Settings and "Delete captured messages". `F7-4` was an old page that repeated the restricted-setting steps now on `F7-6b`, with a bottom tab bar on a task page. It is now the "off" state of Add from messages: status line "Messages are off · Nothing is being read", one benefit line, "Turn on bank messages" (opens the explainer) and "Type payments instead".

## 15. Decision, 2026-12-13 (owner: "go with your suggestion")

1. **Option B.** The explainer is the "messages off" page. `F7-6` now opens with "Messages are off · Nothing is being read", then the explainer, with the four consent facts directly above "Turn on bank messages". Turn on opens Android's dialog at once. `F7-6b` is the same page after a block. The separate `F7-4` page is removed. Flow 7 is now 5 screens plus Learned payees.
2. **Every month stays**, a screen of its own (repeating bills: planned, landed, coming up; pause, edit, stop). The merged "Bills" screen with card bills is parked until the Cards review.
3. **The month-sheet tile is dropped.** `F7-0a` is removed and `F3-13` keeps two tiles (Limits, Cards and accounts). The one way in that is drawn is the Paid with row (`F7-0b`). Proposed single door, not yet drawn: a "Coming up" row on Home that opens Every month.

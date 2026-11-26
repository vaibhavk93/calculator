# Calc redesign: SMS review (canvas notes)

Owner of this file: the `sms-review` design agent (Round 43). Brief: `docs/design/REDESIGN-BRIEF.md`.
Canvas: https://claude.ai/artifact/F3VUgksJDGwoxvGKNVVNnz (private until the owner shares it).
Source files (scratch, not committed): `<scratchpad>/redesign/sms-review/project/` (51 artboards, `sms.css` shared
classes, `themes.css` = the FINAL themes: a Graphite, b Marigold, c Aurora).

**Status:** complete (2026-11-26). Every artboard has `theme` (a/b/c) and `mode` (dark/light) tweaks and uses only
`themes.css` variables (checked: no raw hex in any artboard).

## Artboard index

Link form: `https://claude.ai/artifact/F3VUgksJDGwoxvGKNVVNnz#artboard-<Name>`; pages: `#page-<id>`.

| Page | Artboards |
|---|---|
| Overview (`overview`) | `Main` (rules, card anatomy, index), `Matrix` (deck card in a/b/c x dark/light) |
| Flows (`flows`) | `FlowCapture` (turning capture on, every permission branch), `FlowNotify` (a message arrives → skipped / automatic / notification / deck), `FlowDeck` (one card: add, refuse, pick, ignore, later), `FlowRules` (rule offer, undo, restore) |
| Turn on and entry points (`entry`) | `CaptureOff`, `PermSystem`, `PermGranted`, `PermDenied`, `PermBlocked`, `Notification`, `DailyNudge`, `MoneyEntry` (linked for Play) |
| The review deck (`deck`) | `DeckHappy`, `DeckCategory`, `DeckPayee`, `DeckPerson`, `DeckDuplicate`, `DeckBulk`, `DeckRuleOffer`, `DeckIgnored`, `DeckLater`, `AllSet`, `RefusedFrames` (4 motion key frames) |
| Every transaction kind (`kinds`) | `KindTransfer`, `KindCardBill`, `KindRefund`, `KindAutopay`, `KindStatement`, `KindLarge`, `KindFirstPayee`, `KindForeign`, `KindCash`, `KindIncome`, `KindUnread` |
| Editing and the message (`edits`) | `SheetCategory` (More), `SheetEdit` (edit details), `SheetMessage` (View message, 2 merged messages) |
| History, skipped, automatic (`lists`) | `ListHistory` (Ignored + Restore), `ListSkipped` (failed, waiting refund, OTP/offer counts), `ListAuto` (Added automatically, one-tap fix + rule question) |
| Empty, errors, access, sizes (`states`) | `Empty`, `ErrSave`, `ErrStorage`, `ErrParser`, `Font200`, `LongValues` (₹12,34,56,789.50, 90-char payee), `TalkBack` |
| Prototype (`proto`) | `Prototype`: working deck. Drag with rotation and Add/Ignore stamps, 110 px threshold with a tick, spring back + shake + `navigator.vibrate([40,60,40])` when incomplete, pills complete the card, Add/Ignore/Later buttons, Undo after every action (pill taps too), progress, All set |
| QA (`qa`) | `QA`: journeys, states, contrast of every pair in all six combos (script), targets, copy, screen reader |

## Decisions

Kept from the coordinator: right = add, left = ignore (never delete; Ignored list with Restore), Later is a button,
buttons for every swipe always visible, tick at the threshold, incomplete card springs back + shakes + double-buzzes +
opens the missing field, "3 of 12", All set, Undo after everything.

Added by this canvas:
1. **The right action's label names what it does for this kind**: Add, Add to Upcoming (autopay), Set reminder
   (statement), Mark bill paid (card bill), Save (transfer), Add refund. The swipe stamp uses the same word.
2. **Add is never disabled.** Tapping it on an incomplete card does the same refusal as the swipe (disabled buttons hide
   the reason).
3. **One required question per card**, at most. Everything else (note, payee name, remind) is optional and marked so.
4. **Pills: up to 4 ranked guesses, each may carry a short reason** ("same ID, 12 Oct", "often at 1 pm"), then
   More (full sheet with search and New category) and Type your own. A confident card shows its pick preselected with
   the reason under it.
5. **Rule offer is inline on the card**, only when the owner picks something other than the top guess, with
   **Just this preselected** so it costs no extra tap. Never silent.
6. **Person payments ask "What was this for?"**; each answer maps to a category (Rent → Housing), so there is never a
   second question. Lent / Split also start an IOU note (open question 3).
7. **Group card** for 3+ unflagged items from one payee: "Add all 6" with one Undo; flagged items never join a group.
8. **Kind chip on every card is tappable** to correct the kind (Spend, Transfer, Refund, Income, Card bill…).
9. **Money in is reviewed too** (salary, refunds), not ignored as today.
10. **Failed + reversed pairs never reach the deck**; a failed UPI with no refund after 1 working day shows in Skipped
    as "Waiting for money back" with a reminder offer (RBI T+1 rule).
11. **Notifications**: a confident, known payee gets "Add as Food" + "Review"; anything needing an answer gets
    "Review" only; 3+ in an hour bundle; no amounts on the lock screen by default; one daily nudge at a chosen time,
    only if something waits.
12. **Money tab entry**: a review row at the top of Spending ("12 to review · about a minute") and the badge on the
    Money tab; the spending total says it holds only checked items and how much waits.
13. **Errors are warn-coloured, not negative**: an error is not a good/bad money fact.
14. **Pills are 40 px to the eye, 44 px to the finger** (invisible extension in `sms.css`).
15. **At 200% font** the action bar stays pinned; Add goes full width with Ignore and Later in a pair; pills stack.

## What the UI needs from the parser (per transaction)

| Field | Used for |
|---|---|
| `kind`: spend, income, refund, reversal, ownTransfer, cardBill, atmCash, autopayNotice, statementDue, failed, unreadable | Kind chip, which question, right-action label, whether it reaches the deck |
| `confidence` per field (amount, direction, payee, category, kind) and overall | Preselect vs ask; never auto-add below threshold |
| `missing[]` / `uncertain[]` field ids | The one required question; refusal message ("Pick a category to add") |
| `suggestions[]` for category: `{categoryId, reason, source: rule/lastTime/timeOfDay/nameWord}` ranked, 3–5 | Pills with their reason text |
| `payeeSuggestions[]` for raw VPAs: `{name, reason}` | "Who was this?" pills |
| `purposeSuggestions[]` for person payments: past answers with counts | "Dinner split · 3 times" |
| `payeeRaw` (VPA / POS string) and `payeeClean` | Name line + mono raw line |
| `isFirstTimePayee`, `isPerson` | Tag, never auto, person question |
| `largeVsUsual`: ratio and the usual figure | "About 6 times your largest card spend" |
| `instrument`: bank, last4, type, matched saved card id, `ownershipKnown` | Meta line; "Is HDFC ••1234 yours?" asked once per account |
| `mergedFrom[]`: each message's sender, time, ref, which was kept | "From 2 messages", View message, Unmerge |
| `linkedTo`: original payment (refund), card statement (bill), notice (autopay debit), other leg (transfer) | Linked rows |
| `foreign`: currency, amount, inrAmount or null, fee expected | Rupee amount question, rate pill |
| `dueDate`, `minDue`, `totalDue` for statements; `debitDate` for autopay notices | Upcoming items |
| `skipReason` (otp, promo, info, failed, declined) and counts | Skipped list |
| `parsedSpans` (start/end of each read part in the text, on device only) | Underlines in View message |
| `groupKey` (payee + instrument) for unflagged items | Group card |
| `parseError` per message (reader threw) | Couldn't-read lane with a simple number search fallback |

Engineering note: a notification saying "₹349 paid to Swiggy" needs a light parse on the phone side when the SMS
arrives (today the receiver only queues and parsing happens when the app opens). Either add a small native parse for
the notification text, or show a generic "New payment from HDFC Bank" until the app opens. Open question 6.

## States covered

First run (explainer), permission granted / denied once / denied for good or restricted, capture off, notification
(confident, needs answer, bundled), daily nudge and its settings, Money tab entry, empty, every transaction kind, every
missing-information case, duplicates, refusal motion, ignore + undo, later, rule offer, group, edit sheet, category
sheet, view message, history + restore, skipped, added automatically + fix, all set, could not save, storage full,
reader failed, 200% font, long payee + ₹12,34,56,789.50, TalkBack, reduced motion (described), six theme combos.

## QA result

All journeys and states pass. Fixed during QA: error banner used `--negative` (now `--warn`); couldn't-read fields were
drawn as boxes (now real labelled inputs); Added-automatically sheet had no close X; pills were 40 px tap (now 44).
Contrast: every text/background pair used passes in all six combos; the closest is `--warn` on `--raised` in
c light at 4.82:1.

## Rule changes proposed

None. Everything fits the current bans (no shadows on the card; the deck uses a hairline-bordered card and a
second card peeking behind for depth).

## Open questions for the owner

1. **ATM cash**: count it as spent at once (under Cash), or move it to "cash in hand" and log cash spends later?
   Designed as a one-time choice; which should be the default?
2. **Money in**: should salary and other credits appear in the deck (designed), or stay ignored as today?
3. **Lent / Split**: should they create an IOU ("Rahul owes you ₹600") in Notes or Money, or only tag the payment?
4. **Notification quick action** "Add as Food" without opening Calc: allowed, or always open the deck?
5. **Lock screen**: hide amounts and names by default (designed) or show them?
6. **Notification text before the app opens** needs a small native parse (see the engineering note). Worth it?
7. **Group card threshold**: 3 or more from one payee (designed), or only when there are 5+?
8. **Large amount**: is "about N times your largest card spend this year" the right trigger, or a fixed amount the
   owner sets?

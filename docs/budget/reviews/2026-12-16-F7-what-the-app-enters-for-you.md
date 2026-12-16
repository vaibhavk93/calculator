Run id: A-2026-12-16-F7 · Flow 7, What the app enters for you · 2026-12-16 · read-only, no board, comment or app code touched

Boards read: 18 dark and 18 light (text identical in every pair, links match). All boards are v1; none has `data-sec`.
Research: `docs/budget/reviews/2026-12-16-research.md` only. Also read F10-11 (it overlaps).
Since last review: no earlier review of this flow. Skipped.
Section names needed on every board (none exist yet): `header`, `status`, `filters`, `needs-look`, `recognised`, `summary`, `coming-up`, `already-added`, `form-*`, `actions`, `footer`.

## Per screen

F7-0b v1 · OK (no finding)

F7-1 v1 · Fix
F7-1#1 [summary] Issue: "5 bills" but ₹36,749 adds four; electricity is excluded. Do: say "4 bills"; the estimate line covers the fifth.
F7-1#2 [summary] Issue: caption says "still to come"; sections say "Coming up" and "Already added". Do: use "coming up".
F7-1#3 [coming-up] Issue: non-autopay bill has Pause, Edit, Stop but no Mark paid; gap 5 depends on it. Do: see Decision 1.
F7-1#4 [coming-up] Issue: no way to skip one month (Copilot cannot either, its top pain). Do: see Decision 6.

F7-2 v1 · Fix
F7-2#1 [preview] Issue: "Next entry 28 Dec · ₹649" repeats Next due and Amount. Do: delete the row (−5 words, −1 row).
F7-2#2 [next-due] Issue: "It repeats from this date" restates Repeats plus Next due. Do: delete (−5 words).
F7-2#3 [ends] Issue: "12 payments left" repeats the selected chip. Do: show the end month, "Ends Dec 2027" (gap 8). 0 words.
F7-2#4 [paid-from] Issue: no autopay choice, yet F7-1 says "HDFC autopay". Do: see Decision 1.
F7-2#5 [repeats, amount] Issue: no board for Another rhythm; no "Amount varies" although F7-1 shows one. Do: see Decision 6.

F7-3 v1 · OK (sections: header, progress, payee, who, why, actions)

F7-3b v1 · Decide
F7-3b#1 [kind] Issue: money-in and refunds drawn; SMS-CAPTURE says the parser ignores money-in. Do: see Decision 3.

F7-3c v1 · Fix
F7-3c#1 [card] Issue: "HDFC Regalia ••4412", ₹12,400; F7-0b calls ••4412 Tata Neo, bill ₹9,000. Do: use Tata Neo ₹9,000.
F7-3c#2 [counted-as] Issue: "Counted as: Bill paid, not an expense" repeats the subtitle. Do: delete the row (−7 words).

F7-3d v1 · OK

F7-3e v1 · Fix, Decide
F7-3e#1 [ignore] Issue: "HDFCBK" is the whole bank sender; ignoring hides every HDFC message, unlabelled. Do: see Decision 4.
F7-3e#2 [toast] Issue: Undo toast has no countdown bar (owner rule 2026-12-13). Do: add the bar on the lower border.

F7-5 v1 · Fix, Decide
F7-5#1 [status] Issue: "41 messages checked" but All 43 and F10-11 says 43. Do: say 43 here, in F7-5d and F7-5f.
F7-5#2 [recognised] Issue: 37 rows pre-ticked, one tap adds ₹41,820. Do: see Decision 2.
F7-5#3 [recognised] Issue: 22 px tick box; unclear whether the row toggles. Do: whole row toggles, 44 px high.
F7-5#4 [footer] Issue: "Added payments leave this list." is obvious and repeats on F7-5b, F7-5f. Do: delete the sentence (−5 words).

F7-5b v1 · Fix
F7-5b#1 [status] Issue: "Found 1 so far" above a full list: 43 items, 37 recognised. Do: show counts so far, rows as they appear.

F7-5c v1 · Decide
F7-5c#1 [whole] Issue: same screen as F7-3 minus the progress line. Do: see Decision 5.

F7-5d v1 · Fix
F7-5d#1 [summary] Issue: "Up to date", "all caught up", "Nothing to review 0", four zero chips say one thing. Do: keep "all caught up" and the numbers; delete the rest (−9 words).

F7-5e v1 · Fix, Decide
F7-5e#1 [header] Issue: "Not in your spending" repeats the tab name "Not an expense". Do: delete the line (−4 words).
F7-5e#2 [rows] Issue: bare "Add" on a self transfer and ATM; adds what? Do: see Decision 7.

F7-5f v1 · Fix
F7-5f#1 [toast] Issue: Undo toast has no countdown bar, and no 6-second timing shown. Do: add the bar on the lower border.

F7-6 v1 · Fix
F7-6#1 [actions] Issue: "Not now, I will type them" shames the decline (dark-pattern check). Do: "Not now" (−4 words).
F7-6#2 [promises] Issue: "Only bank senders" overclaims; code keeps any letter-style sender. Do: "Bank-style senders only". 0 words.

F7-6b v1 · OK

F7-7 v1 · Fix, Decide
F7-7#1 [demo] Issue: "Message says blinkit, Calc picks Groceries" repeats the Blinkit row below. Do: delete the strip (−8 words, −1 row).
F7-7#2 [learned] Issue: no board for change, forget (with Undo), add shop rule. Do: see Decision 6.

F7-7b v1 · Fix
F7-7b#1 [empty] Issue: two sentences say how payees are learned plus "Nothing yet". Do: delete the first (−17 words).

## Dark-pattern and trust check

- Pre-ticked: F7-5 recognised rows (F7-5#2). Not "extras", Undo exists, "Select none" exists. Decide.
- Confirmshaming: F7-6 "I will type them" (F7-6#1). Fix.
- Hidden cost: ignore-sender chip names a code, not the effect (F7-3e#1). Decide.
- Capture is off by default; "Nothing is being read"; leaving and deleting are as easy as turning on (F10-11). Pass.
- Card bill says "Mark bill paid", never "credited" (CRED pain). Pass.
- No false urgency, no upsell, no fee implied. Pass.
- Trust: F7-6 says what stays on the phone. It does not say there is no bank login (research section 4). Optional: "No login" in the first promise. Not raised as a finding.

## Keep (strengths)

Capture off by default with plain "Nothing is being read"; real progress with Stop (F7-5b); Needs a look above Recognised; Undo after the bulk add; Done summary with "Review the 1 skipped"; Picks for you / Asks you; Planned-this-month bar; card-bill review that never counts as spending.

## Merge or shorten

- Drop F7-5c, open F7-3 from a row tap: −1 screen (Decision 5).
- Words removed if all Fix items go: about 70, no taps added.
- F7-5d: 4 statements to 1.

## Cross-screen gaps

F7#X1 [Needs a look vs Not an expense] Issue: card bill and refund are items 2 and 3 of 6 in F7-3b/3c and also in F7-5e's list of 4; F7-5d says nothing waits though Mark paid does. Do: see Decision 8.
F7#X2 [dates] Issue: F7-0b/F7-1 imply today is 13 Dec ("5 Jan in 23 days", "28 Dec in 15 days"); F7-5 has 15 Dec as past and "today". Do: set today to 16 Dec: 20, 12, 35 days.
F7#X3 [instruments] Issue: ••4412 is Tata Neo card, HDFC Regalia, and HDFC UPI account. Do: one last-4 per instrument in all F7 boards.
F7#X4 [links] Issue: F7-6, F7-6b, F7-7, F7-7b have no inbound link; F7-5 family links only to Back; "Turn on", "check again" are dead. Do: wire F7-6 to F7-6b/F7-5, F7-5 to its states, F7-7 from F10-11. No words.
F7#X5 [naming] Issue: F7-1 is "Every month" (board), "Recurring" (header), "recurring bills" (door); rhythms now include weekly and yearly. Do: see Decision 9.
F7#X6 [owners] Issue: ignored senders live in F7-5e and F10-11; learned payees in F7-7 and F10-11. Do: see Decision 10.

## Decisions for me (recommendation first)

1. Autopay (F7-1#3, F7-2#4): add one "Debits itself" chip to Add recurring; non-autopay rows get Mark paid. Cost +1 chip, +1 button; without it gap 5 cannot work. Recommend yes.
2. Pre-ticked bulk add (F7-5#2): keep ticked with Select none and Undo. Alternative: untick all, +1 tap per 37. Recommend keep, with countdown bar on Undo.
3. Money-in capture (F7-3b#1): design shows refunds; parser ignores money-in. Recommend keep the screens, build "offer refund, never auto-add"; else drop F7-3b and the "Add refund" row for now.
4. Ignore sender (F7-3e#1, F7-5e): label chip "All HDFC messages" beside "This payee only" (+2 words), keep payee-only selected. Recommend yes.
5. Merge F7-5c into F7-3 (F7-5c#1): −1 screen; row taps lose the "1 of 6" context unless it shows "1 of 6" anyway. Recommend merge.
6. Boards to draw: Another rhythm, Amount varies, Skip this month, change/forget payee, add shop rule (F7-1#4, F7-2#5, F7-7#2). +5 boards, each closes a spec gap (6, 7). Recommend the first two now, the rest later.
7. Bare "Add" on transfer and ATM (F7-5e#2): "Add transfer", "Add cash" (+1 word each). Recommend yes; keeps gap 10.
8. Ownership of the four Not an expense items (X1): keep them out of the 6 in Needs a look; Waiting for you counts them while Mark paid or Add is pending. Recommend this.
9. Name (X5): "Recurring" everywhere; touches D6's phrase "Every month" (the door stays on Paid with). Recommend rename.
10. One owner for ignored senders and learned payees (X6): F10-11 shows counts and the last few, F7-5e/F7-7 are the full lists they open. Recommend this.
Research against locked decisions: none found. Risk outside the boards: Play SMS policy (research section 4); see `docs/PLAY-SMS-POLICY.md`.

## Top 5 by impact

1. F7#X1 + Decision 8, small: one list owns each payment.
2. Decision 1 (autopay), medium: without it F7-1 and F7-2 disagree.
3. F7-3e#1 + Decision 4, small: silent loss of real expenses.
4. F7-5#1, F7#X2, F7#X3 numbers and dates, small.
5. F7#X4 links, small: boards cannot be walked as a user.

Which finding ids do you want done?

Run id: A-2026-12-16-F6

# Flow 6, Cards and accounts: review

Read-only. No board, comment or app file was touched. Source: live canvas, 20 boards, dark and light (publish 1797436642-8ad1). Research: cited from `2026-12-16-research.md`, not redone.

Board versions: no F6 board has a snapshot, so every board is v1. No F6 board has `data-sec` names yet; each finding names the section it needs.

Dark and light twins match in text, layout and links on all 20 boards (checked by diff, colours aside). Light contrast values were not measured. Every finding below applies to both twins.

## Since last review

None. Earlier files cover Net worth (F11) and spec-gap defaults only. Nothing for this flow to carry over.

## Keep (strengths)

Full pages with Back for tasks (6b, 6c, 7b, 7c, 3 family). Bank, then card, bundled lists with "isn't listed" escape. Four reminder chips on Add card, 3 days default. Owed shown as "₹4,000 owed / Nothing owed". Part, more-than-bill and two-payment cases all drawn, each with Undo. Bill payment never labelled "credited" (the CRED complaint, research section 1).

## Per screen

F6-1 v1 · Fix
F6-1#1 [cards-list] Issue: Credit card rows repeat the due date shown again under Card bills.
Do: Row meta becomes entry count ("9 entries"); due date stays in Card bills.
F6-1#2 [accounts-list] Issue: Debit cards and wallets have no group; ICICI debit's 3 entries appear nowhere.
Do: Decide where they show (see Decisions 1).

F6-1b v1 · Fix
F6-1b#1 [cards-list] Issue: On 3 Jan, rows still say "closes 18 Dec" and "due 20 Jan"; ₹2,800 dimmed to 55%.
Do: Entry counts (F6-1#1) remove stale dates; show "Nothing owed" instead of dimmed amount.

F6-2 v1 · Fix
F6-2#1 [debit-list] Issue: Debit "Pays from ICICI · 9007" but no ICICI account exists; 9007 is the Amazon Pay card.
Do: List the ICICI account with its own last 4, as F6-3b offers it.
F6-2#2 [upi-list] Issue: UPI repeats the account (same 11 uses, not addable in F6-3); "Pinned" is undefined.
Do: Decide merge into the account row, and what Pinned means (Decisions 2).

F6-2b v1 · Fix
F6-2b#1 [closed-list] Issue: Closed rows are boxed cards with a "Closed" chip repeating the heading.
Do: Hairline rows like the lists above; drop the chip. −1 word per row.

F6-3 v1 · Fix
F6-3#1 [form-hints] Issue: Three hints repeat the screen ("Choose your bank", "Cards from this bank…", "Filled in for you…").
Do: Delete them. About −25 words. Keeps the conditional network hint.
F6-3#2 [form-owed] Issue: Spec gap 1 field "Owed on this card now" and gap 3 statement-day note are missing.
Do: Add the optional field; add "Add the statement day to see each bill" when empty. +1 field, +10 words (Decisions 3).
F6-3#3 [form-trust] Issue: A card form says nothing about what stays on the phone or what Calc never asks.
Do: One line under Last 4 digits, in the words freed by F6-3#1 (Decisions 4). Net −15 words.

F6-3b v1 · Fix
F6-3b#1 [form-paid-from] Issue: "+ Add account" leaves a half-filled debit form; no return path is drawn.
Do: Link F6-3c back to F6-3b with the new account selected. 0 words.

F6-3c v1 · Decide
F6-3c#1 [form-name] Issue: Default name "HDFC Savings", but Manage shows "HDFC · 4412" with "Savings" underneath; no type field.
Do: Decide whether Savings comes from a type field or the name (Decisions 5).

F6-3d v1 · Fix
F6-3d#1 [form-wallet] Issue: "Wallet" label has no *; "Name it" shows the word "Choose"; Amazon Pay is also a card.
Do: Add *; leave Name blank until a chip is picked, then fill it. 0 words.

F6-3e v1 · Decide
F6-3e#1 [sheet-bank] Issue: "My bank isn't listed" has no board; only the card version (F6-3g) is drawn.
Do: Reuse the F6-3g pattern: the Bank field becomes a typed name. Needs one board.

F6-3f v1 · OK

F6-3g v1 · Fix
F6-3g#1 [form-name] Issue: The "not listed" example, HDFC Pixel, is in the F6-3f list.
Do: Use a card that is not in the list.

F6-3i v1 · OK. Same page as F6-3 at full height; keep as the long-form reference.

F6-4 v1 · Fix
F6-4#1 [summary] Issue: Cash says "6 entries so far ₹20,100"; F6-1 shows 6 cash entries as ₹2,000.
Do: Show the true entry count for ₹20,100.
F6-4#2 [add-actions] Issue: A primary button and four "+" chips both open the same form; caption "Add one in a tap".
Do: Drop the caption; keep the chips as the only path, or the button (Decisions 6). −4 words.

F6-5 v1 · Fix
F6-5#1 [paid-bills] Issue: ₹8,250 paid 3 Dec is "December" here, "November" on F6-7. Same on F6-6.
Do: Label by the statement month: November, October.
F6-5#2 [bill-summary] Issue: Mark paid prefills the open cycle (₹9,000); spec gap 2 says the last closed statement, here ₹0.
Do: Decide the prefill rule for paying early (Decisions 7).

F6-6 v1 · Fix
F6-6#1 [form-page] Issue: Drawn as a bottom sheet with ✕; F6-6b and F6-6c are full pages (gap 12).
Do: Use the F6-6b page layout, with Back. 0 words.

F6-6b v1 · Fix
F6-6b#1 [after-payment] Issue: "Still owed ₹4,000" in amber (warn colour), a plain fact, not an error.
Do: Ink colour. Same on F6-7b.

F6-6c v1 · Fix
F6-6c#1 [after-payment] Issue: Credit ₹500 in accent (means "tap me"); the not-spending note differs on 6, 6b, absent here.
Do: Ink colour; one fixed not-spending line on all three. 0 net words.

F6-7 v1 · OK

F6-7b v1 · Decide
F6-7b#1 [reminder] Issue: "Next reminder: 3 January, 9:00. It carries on…" can be in the past; cadence undefined.
Do: Decide once-on-due-day or daily (Decisions 8). Never daily by default.

F6-7c v1 · Fix
F6-7c#1 [still-owed] Issue: "Still owed: Nothing ₹0" says it twice.
Do: Show ₹0 only. −1 word.

## Cross-screen gaps

F6#X1 [fix] Three instruments end 4412 (HDFC account, Regalia, Tata Neo); chips read "HDFC · 4412" for the account and the card. Give the sample account its own digits so Paid from reads clearly. F6-1, 2, 3, 6.
F6#X2 [decide] One instrument named four ways: "Tata Neo", "Tata Neo · HDFC · 4412", default "HDFC Regalia" (bank twice once listed), "Amazon Pay" (card and wallet). Pick one rule (Decisions 9).
F6#X3 [fix] Dead rows: F6-1 and F6-2 card and account rows have no link, though F10-8d and F10-8e exist. Link credit card rows to F10-8d; the rest need a board or stay plain.
F6#X4 [decide] Missing states: Add card errors (last 4, duplicate, day 1 to 31), Mark paid amount error, overdue bill, card with no due day. Add three boards (Decisions 10).
F6#X5 [decide] Reminder chips: four on Add card (locked), five (7 days) on F6-5, 6, 7. Make the bill page four.
F6#X6 [decide] The card bill page has two layouts: F6-5 and F6-7 (card name title, chips, Paid bills) against F6-7b and F6-7c (title "Card bill", Still owed, Payments on this bill). One layout, card name as title.

## Merge or shorten

- Considered and not recommended: merging "Credit cards" and "Card bills" on F6-1. One shows what each method paid this month, the other what is owed and due; F6-1#1 removes the repeat instead.
- F6-4: one add path instead of two (F6-4#2). −1 control.
- F6-2: UPI into its account row (F6-2#2). −1 section, −1 row per account.
- F6-3: delete three hints (F6-3#1). −25 words.
- Not worth merging: F6-6, F6-6b and F6-6c are one form in three states; keep the boards, they show different results.

## Dark patterns, trust and privacy

No pre-ticked extras, no shaming copy, no hidden fees, no harder exit than entry. Reminder default of 3 days is a plain default, not an add-on. Paid state never says "credited" (research section 1). Gap: no screen says what stays on the phone or that Calc never asks for a bank login (F6-3#3).

## Research used (from the shared brief)

CRED complaints: paid but not credited, moving dates, surprise add-on (research section 1 and 2). Lesson kept: owed changes only on the user's "Mark paid". NN/g mobile input checklist: ask only what is needed (F6-3#1, #2). Baymard on inline validation: errors need drawn states (F6#X4). Apps themselves not seen.

## Decisions for me

1. Debit cards and wallets on Paid with (F6-1#2). Recommend: debit rolls into its account row, wallets get a group only when used. Cost: one meta line; no new section.
2. UPI and Pinned (F6-2#2). Recommend: merge UPI into its account row; Pinned means "Paid from default" and is set on Edit card, else drop it. Cost: one Edit card line.
3. "Owed on this card now" on Add card (F6-3#2). Recommend: add (it is the locked gap 1 answer). Cost: +1 optional field.
4. Privacy line on Add card (F6-3#3). Recommend: yes, one line, paid for by F6-3#1. Cost: 0 net words.
5. Bank account naming and type (F6-3c#1). Recommend: no type field; the name default is the bank name only. Cost: drop the "Savings" sub-label.
6. Add path on empty Paid with (F6-4#2). Recommend: keep the four chips, drop the button and caption. Cost: −1 control; the button is the pattern on other empty screens.
7. Mark paid early (F6-5#2). Recommend: allow it (D2 says yes), prefill the last closed statement's balance, empty if zero. Cost: the field is empty before the first statement.
8. Part-paid reminder cadence (F6-7b#1). Recommend: ring once on the due day; show that date. Cost: no nagging, one less line.
9. Instrument naming rule (F6#X2). Recommend: "Name · last 4" everywhere; bank only when the name lacks it. Cost: Card bills rows get +7 characters.
10. Missing boards (F6#X4). Recommend: add three (Add card errors, Mark paid error, overdue bill). Cost: +3 boards; no app change.
11. Header "Paid this month" on F6-1. Recommend: keep it; card charges are spending, and F6-6 already says bill payments are not. Cost: none.

## Top 5 by impact

1. F6-5#2 / Decision 7: Mark paid prefill against spec gap 2 (a wrong bill amount). Medium.
2. F6-5#1: Paid-bill labels contradict F6-7 (wrong month on a money list). Small.
3. F6-1#2 / Decision 1: debit and wallet spend missing from Paid with totals' groups. Medium.
4. F6#X4: error and overdue states not drawn. Medium.
5. F6-2#1 and F6#X1: sample data that cannot exist (ICICI account, shared 4412). Small.

Which finding ids do you want done?

Comments posted: none.

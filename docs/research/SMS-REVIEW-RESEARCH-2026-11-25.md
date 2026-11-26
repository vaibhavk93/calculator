# How other apps review auto-detected transactions (research, 2026-11-25)

Web research by an agent for Round 43 (SMS review cards). Sources are linked; items marked *unverified* could not be
confirmed. Fold and CRED Money read bank data through the Account Aggregator, not SMS
([TechCrunch](https://techcrunch.com/2024/07/24/cred-launches-personal-finance-manager-for-indias-affluent/)); axio
(ex-Walnut), PennyWise (open source, on-device) and Bluecoins read SMS. The US apps document their review flows best.

## 1. Reviewing new transactions

- **Inbox, then mark reviewed.** Copilot lists new items under "To Review" ([help](https://help.copilot.money/en/articles/6045480-dashboard-tab)); its Mac review batch is capped at 25 so nobody "accidentally reviews 100+" ([note](https://www.copilot.money/dispatch/to-review-card-for-mac)).
- **Status plus cards.** Monarch flags every new item, or only uncategorised ones, as "Needs review"; a banner opens cards you can filter by category, merchant or amount; bulk status change ([help](https://help.monarch.com/hc/en-us/articles/5528707082516), [blog](https://www.monarch.com/review-on-the-go-and-smart-split)).
- **Approve.** YNAB counts items before approval; a typed entry and an imported one with the same amount up to 10 days apart are matched and approved automatically ([guide](https://support.ynab.com/en_us/approving-and-matching-transactions-a-guide-ByYNZaQ1i.md)). Swipe "Card Mode" shipped Sept 2026 ([news](https://www.ynab.com/whats-new)).
- **Flag only some items.** Origin: all new, uncategorised, over an amount, or first-time merchants; the queue ends on "All set" ([blog](https://useorigin.com/resources/blog/never-wonder-where-your-money-went-introducing-review-transactions)). Rocket Money reviews only the 10 most recent ([help](https://help.rocketmoney.com/en/articles/13778317-transaction-category-review)).
- **Drafts and holds.** Bluecoins builds a draft from each bank alert ([guide](https://new.bluecoinsapp.com/guide/bank-notifications/)); Expensify holds a "Potential duplicate" until resolved ([help](https://help.expensify.com/articles/new-expensify/reports-and-expenses/Duplicate-Detection)).
- **India.** Fold, CRED, Jupiter and axio document no review queue (fix one at a time). PennyWise lists unparsed alerts as "suggested transactions".

## 2. Asking for missing information

- **Best guesses first.** Copilot shows its top 2 category guesses first ([help](https://help.copilot.money/en/articles/8182433-copilot-intelligence-for-spending)).
- **Remember the payee.** YNAB fills the payee's last category; Bluecoins keeps a default account and category per sender ([SMS](https://www.bluecoinsapp.com/sms/)); Paytm applies an edited tag to all future payments to the same person without asking ([blog](https://paytm.com/blog/payments/paytm-introduces-automatic-spend-categorization-and-monthly-spend-summary-for-smarter-expense-tracking)).
- **Offer a rule after an edit.** Copilot: "No thanks" / "Create a Rule Based on the Name" ([help](https://help.copilot.money/en/articles/3971270-creating-name-rules)); Monarch "Create rule", can update past items ([help](https://help.monarch.com/hc/en-us/articles/360048393372)); WeMoney: all, past or future ([help](https://intercom.help/wemoney/en/articles/7831188-how-do-i-ignore-a-transaction-from-my-budgets)); Emma learns after 3 similar edits ([help](https://help.emma-app.com/en/article/change-a-transaction-category-iipyy2)).
- **On the card.** Monarch's card edits category, tags, notes, splits; Origin's right swipe opens category, note and split.
- **The swipe asks the question.** Swipefin: right business, left personal ([AccountingToday](https://www.accountingtoday.com/news/swipefin-app-offers-a-tinder-for-tax-prep)); Dollarwise: Needs / Wants / Debt-Savings ([App Store](https://apps.apple.com/app/id6739215932)).
- **Excluding.** Rocket Money ignores "from Budgets" or "from Everything" ([help](https://help.rocketmoney.com/en/articles/3584535-ignoring-transactions)); PennyWise has a one-tap "Not an expense" ([GitHub](https://github.com/sarim2000/pennywiseai-tracker)).

## 3. Categorising and confidence

- **Rules.** Monarch rules match merchant, amount, account; rename, recategorise, tag, hide, set review status, split; ordered ([help](https://help.monarch.com/hc/en-us/articles/360048393372)). Wallet (BudgetBakers) rules override automatic categories ([help](https://support.budgetbakers.com/hc/en-us/articles/7149319175826)).
- **Learning.** Copilot trains on the user's own choices after 30 reviewed items, applies a guess only when confident, marks it with a badge. Cleo scores every attribute ([blog](https://web.meetcleo.com/blog/how-cleo-learns-what-your-transactions-actually-mean)).
- **Fail honestly.** Expensify: "Receipt scanning failed. Enter details manually" ([help](https://help.expensify.com/articles/expensify-classic/expenses/Troubleshoot-SmartScan-Issues)).
- **Thin Indian data.** SMS rarely shows a category ("POS TERMINAL 4523") ([Finny](https://getfinny.app/blog/sms-expense-tracking-app)); VPAs like nextbillion@ybl say little ([Setu](https://setu.co/blog/a-deeper-look-inside-fold-s-categorisation-engine)); Fold "might not categorise some transactions" ([Fold](https://help.fold.money/hc/en-us/articles/18049366299410-Known-issues-with-Fold)). No MCC codes found in Indian SMS (*unverified*).

## 4. Indian SMS specifics

- **Fields:** amount, account/card last 4, VPA or merchant, UPI reference, available balance, date; wording "debited from", "paid … to", "credited", "reversed to a/c … ref" ([Trenziq](https://trenziq.web.app/blogs/understanding-upi-bank-sms.html)); parsers separate card, wallet, account and available vs outstanding balance ([parser](https://saurabhgupta050890.github.io/transaction-sms-parser)).
- **RRN:** 12 digits, labelled Ref No / RRN / UPI Ref / UTR; not the app's alphanumeric transaction id ([Xflow](https://www.xflowpay.com/blog/rrn-retrieval-reference-number)). Whether both banks show the same RRN: implied, *unverified* (check real SMS).
- **Duplicates:** UPI-app alerts repeat bank SMS "with different balances" (Trenziq); Fold "some banks may send duplicate transactions"; Jupiter counted one EMI twice ([thread](https://community.jupiter.money/t/jupiter-is-counting-same-transaction-twice-in-spends/50581)); PennyWise merges same amount + time ([release](https://newreleases.io/project/github/sarim2000/pennywiseai-tracker/release/v2.15.54)).
- **Failed UPI:** money must come back by T+1 working day, plus Rs 100 per day late ([RBI](https://www.rbi.org.in/Scripts/NotificationUser.aspx?Id=11693)); the reversal should cancel the debit.
- **OTP/promo:** since May 2025 sender ids end in -P (promo), -S (service), -T (transactional, includes OTPs and alerts), -G (government) ([Storyboard18](https://www.storyboard18.com/how-it-works/why-your-sms-now-looks-like-a-code-trais-new-message-format-explained-70270.htm)); dropping -P removes promos, OTPs need a text check; axio reads no OTPs ([axio](https://axio.co.in/blogs/managing-money-with-axio)).
- **Autopay:** each e-mandate debit is pre-announced 24 h ahead with merchant, amount, date ([RBI](https://www.rbi.org.in/scripts/FS_Notification.aspx?Id=13374)); the notice is not a spend.
- **Card bills:** Fold links the bank debit to the card bill ([Fold](https://help.fold.money/hc/en-us/articles/22172689260178-How-do-I-exclude-my-credit-card-bill-payment-from-cashflow)); Copilot calls it an "Internal Transfer" ([help](https://intercom.help/copilotmoney/en/articles/3971267-transaction-types)); PennyWise ignores ICICI bill-paid confirmations ([release](https://newreleases.io/project/github/sarim2000/pennywiseai-tracker/release/v2.15.43)).
- **Self-transfers:** Jupiter's tag moves an item to "Excluded from spends"; a wrong automatic tag hid one user's money ([thread](https://community.jupiter.money/t/a-strange-calculation/46028)).
- **Formats change:** co-branded card SMS get misread ([CardTrail](https://cardtrail.in/basics/credit-card-spend-tracking-apps-india/)); PennyWise dropped HDFC card refunds until fixed.

## 5. Swipe patterns

- **No standard direction.** Right = accept in Monarch, YNAB, Rocket Money; left = later in Monarch, YNAB, Origin; but left changes the category in Rocket Money and PennyWise, and right opens editing in Origin.
- **Buttons too.** Monarch and YNAB offer the actions as buttons ("Not a swiper? The Approve and Skip For Now buttons are there for you").
- **Undo.** YNAB's undo lasts for the session and covers approvals, not edits.
- **Research.** NN/g: nothing shows a swipe exists and swipes happen by accident; prefer clear undo over "are you sure", one meaning per gesture ([NN/g](https://www.nngroup.com/articles/contextual-swipe/)).
- **Accessibility.** WCAG 2.5.1: anything done by swipe must also work with a single tap ([W3C](https://www.w3.org/WAI/WCAG22/Understanding/pointer-gestures)).
- **Haptics.** Android 14 added a standard "gesture threshold" vibration ([Android](https://developer.android.com/reference/android/view/HapticFeedbackConstants)); no finance app documents one (*unverified*).
- **Unfinished items.** Rocket Money makes you pick a category; YNAB warns; Expensify holds the item.

## 6. What users complain about

Monarch "CONSTANTLY miscategorizing", rules applied inconsistently ([reviews](https://checkthat.ai/brands/monarch/reviews));
Emma reverts splits and categories when bank data changes ([forum](https://community.emma-app.com/t/please-fix-the-basics/7396));
Jupiter double-counted an EMI and a wrong self-transfer tag hid Rs 9,000; Gemini as an expense tracker missed items,
doubled one and "included earnings" ([Android Authority](https://www.androidauthority.com/gemini-expense-tracker-failure-3617756));
Lunch Money users ask for undo on mobile ([feedback](https://feedback.lunchmoney.app/mobile-app/p/mobile-app-add-undo-button-for-transaction-updates));
Spendee will not categorise until the bank confirms ([Capterra](https://www.capterra.com/p/238829/Spendee/reviews/));
trust: the SMS permission "reads every SMS on your phone" (CardTrail); axio now sells loans (Finny).

## Recommendations (ranked)

1. **Merge duplicates before review**: match on RRN; otherwise last 4 + amount + direction within a few minutes. Keep every message on the one transaction ("From 2 messages", with Unmerge). Never drop a message.
2. **Decide the kind before the category**: spend, income, refund, reversal, own transfer, card bill, ATM cash, autopay/EMI, failed. Own transfers and card bills stay out of spending, both sides linked. Autopay notices become "Upcoming"; statement SMS become bill reminders.
3. **Ask once per account**: "Which account is HDFC ••1234? Is it yours?" Pairing both sides of a transfer depends on it.
4. **Use the inbox only for doubt**: uncertain fields, new payees, possible duplicates or transfers, large amounts. Rule matches file themselves under "Added automatically" with a one-tap fix. Review everything for the first 30.
5. **Right adds, left is later; never delete by swipe** (the owner asked for left = dismiss: make dismiss reversible, never a delete). Buttons too, undo after every action including edits, vibrate at the threshold, show "3 of 12".
6. **Never accept an incomplete card**: it springs back and opens the missing field.
7. **Category chips**: this payee's rule or last category, then the best guess, then recent, then "More"; say why ("Same as last time").
8. **Ask before applying a change more widely**: "Also for future payments to swiggy@icici?" [Just this / Future / Past and future]. Rules editable and undoable; never silent (as Paytm does).
9. **Payments to people ask "What was this for?"**: past answers plus Split, Lent, Rent.
10. **"View message" on every transaction**; re-reading a message never overwrites a user's edit.
11. **A "Couldn't read" lane**: unparsed messages reach the inbox as raw text; a skipped list says why (OTP, promo, autopay notice).
12. **Grouped bulk actions**: "6 from Zomato: set all to Food?" only for unflagged items, at most 25 at a time, with undo.
13. **Filter order**: drop -P, then OTPs, then keep known bank senders and parse; process in time order or balances go wrong.
14. **Honest totals**: "includes ₹X not yet checked"; end on "All set"; one daily nudge at a time the user picks.
15. **Accessible**: swiping optional, buttons at least 44px, screen readers get the same actions, meaning in words not colour.

Not verified or not found: Realbyte Money Manager SMS import; Spendee and Wallet review queues; PhonePe analytics (third-party
sources only); ET Money's old SMS tracker; Fi (wound down March 2026,
[TechCrunch](https://techcrunch.com/2026/03/11/india-neobank-fi-winds-down-banking-services-on-its-platform)); Cleo's swipe
game (page gone); axio's review and duplicate handling.

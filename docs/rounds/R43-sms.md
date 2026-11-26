# Round 43: reading bank messages on the phone

Owner's ask: better categories and better details (amount, payee, account or card, balance, date, reference, kind) from bank
messages, read on the phone only. When a message lacks something, the review card should let the person pick it from suggested
pills instead of typing it. The card's look is not chosen yet, so this round builds only the data the card will use.

Branch `worktree-agent-ae77a62132d9b46d7`, commits `91abf35` (the corpus and the scoring harness), `92c9f0d` (balance, date,
reference, kind, readable payees) and `54fc611` (categories, the person rule, review hints, holdout fixes). Not merged into dev.

## How it is measured

`SMS_REPORT=1 npx vitest run src/lib/smsCorpus.test.ts --silent=false` prints precision and recall for each field on three
synthetic sets. No real message text is used anywhere.

| Set | Size | How it was written |
|---|---|---|
| Main (`smsCorpus.cases.ts`) | 103 transactions, 37 other messages, 10 duplicate pairs | Written alongside the reader. It is the tuning set. |
| Holdout (`smsCorpus.holdout.cases.ts`) | 82 transactions, 37 other messages | Written without looking at the reader. **This round fixed its misses, so it no longer counts as unseen** (see below). |
| Fresh (`smsCorpus.fresh.cases.ts`) | 17 transactions | Written in this round after the holdout fixes, covering the same patterns with other banks, merchants and amounts. Measured once before any further change. |

## Before and after

"Base" is dev at `62787e0`, before this round. "Mid" is `92c9f0d`. "Now" is `54fc611`. All three were scored with today's harness and
corpora.

| Score | Main: base / mid / now | Holdout: base / mid / now | Fresh: base / mid / now |
|---|---|---|---|
| Payments out that were read | 0.93 / 0.98 / 0.98 | 0.87 / 0.95 / 0.96 | 0.88 / 0.94 / 1 |
| Category filled in, precision | 0.81 / 0.87 / 1 | 0.83 / 0.85 / 1 | 0.83 / 0.84 / 1 |
| Category filled in, recall | 0.74 / 0.86 / 1 | 0.72 / 0.83 / 1 | 0.71 / 0.78 / 1 |
| Right category among the top 3 pills | 0.74 / 0.86 / 1 | 0.72 / 0.83 / 1 | 0.71 / 0.78 / 1 |
| Payee, precision | 0.73 / 1 / 1 | 0.60 / 0.84 / 0.98 | 0.30 / 0.45 / 1 |
| Payee, recall | 0.57 / 0.98 / 0.98 | 0.40 / 0.70 / 0.93 | 0.18 / 0.31 / 1 |
| Amount, precision | 1 / 1 / 1 | 0.98 / 0.98 / 1 | 0.93 / 0.93 / 1 |
| Amount, recall | 0.76 / 1 / 1 | 0.67 / 0.96 / 0.98 | 0.82 / 0.88 / 1 |
| Kind, recall | 0.62 / 0.99 / 0.99 | 0.57 / 0.96 / 0.97 | 0.64 / 0.94 / 1 |
| Balance after, recall | 0 / 1 / 1 | 0 / 0.96 / 1 | 0 / 0.87 / 1 |
| Date in the text, recall | 0 / 0.98 / 0.98 | 0 / 0.93 / 0.97 | 0 / 0.87 / 1 |
| Reference, recall | 0.66 / 1 / 1 | 0.60 / 1 / 1 | 0.80 / 1 / 1 |
| Money in that was read (as data, never offered as a spend) | 0.04 / 1 / 1 | 0.05 / 0.94 / 0.94 | n/a |
| Duplicate pairs judged right | 0.70 / 0.80 / 1 | n/a | n/a |
| A real payment hidden by a wrong merge | yes / yes / no | no / no / no | no / no / no |

These held at every step: nothing that is not a payment was read as one, and no money coming in was offered as a spend.

**The honest number is the first Fresh run.** After the holdout fixes, before any further change, the first 14 Fresh cases scored:
payee 14/14, category 10/12, date 12/13. Three more cases added before their fix scored: payee 0/3 (formats the reader did not know),
category 1/2. Each miss was then fixed by a general rule, and the Fresh set now scores 1. A score of 1 on a set you have tuned on
proves only that the rules cover those shapes. The next real test is a new holdout written by someone who has not seen the reader.

The floors in `smsCorpus.test.ts` are now set to these scores, so any change that makes the reader worse fails `npm run check`.

## What changed in `54fc611`

**One place guesses a category, and never for a person.**
- `guessStarter` in `smsParse.ts` checks, in this order: the merchant table (`merchants.ts`), whole words in the payee's NAME, the
  kind of payment (an EMI), strong words in the message (SIP, rent, electricity, FASTag), and a known company named anywhere when
  there is no payee. Before, loose fragments of the whole message were matched: "rd" in "Card" counted as Savings, and "lic" in
  "public" counted as Health. `catFields` is still the only place a candidate is marked `categoryGuessed`. The Inbox `suggestion`
  and the review lists call the same rules.
- A payment to a person never gets a guessed category. This now holds in `suggestion()` (Inbox drain and relabel), in `categoryFor`
  (the Inbox list, including items saved before this rule that still carry a guess) and in the review pills. The person's own rule,
  their earlier taps and their earlier entries still count.
- A UPI payee that the table knows, or whose name has a shop word ("Gupta Medicals", "Sharma Kirana"), is now a shop, not a
  person (`isPerson`). Before, it was treated as a person, so it got no category.

**What the review card needs: `src/lib/reviewHints.ts` (data only, no UI).**
- `reviewNeeds(budget, item, others)` returns `{ confidence: 'high' | 'medium' | 'low', score, missing: Need[], maybeSameAs }`.
- Each `Need` is one of: `category` (pills from `categoryChoices`), `payee` (names paid before, from `payeeChoices`, with "same
  amount" names first, for a QR code or phone-number payment that names nobody), `selfTransfer` (own account, someone else, or a
  shop, with own account first when the name matches an account holder's name), or `card` (the card or account is not saved yet).
- Category pills come in this order: your rule, then categories you changed this payee to, then your entries for this payee, then
  the merchant table, the payee's name or the kind of payment, then your recent categories, so there is always something to pick.
  Each category appears once, at most 5 pills, and only usable categories. A person gets no table or name guess.
- Own money (a fixed deposit, a card bill) and money coming in ask nothing.

**Reader fixes.** Each case below was wrong before; the shapes came from holdout misses:
- A message that opens with the balance ("Avl Bal in ... is Rs.X after debit of Rs.Y at SHOP") took the balance as the amount, and
  the payee was cut off.
- "Credit Card XX used for INR ... at ..." was not read at all.
- "towards EMI for Bajaj Finance Loan" gave "Emi" as the payee. It now gives the lender. "EMI of Rs..." names nobody.
- Axis card alerts sent as separate lines without "IST" now give the payee. "ATM WDL at PUNE CAMP" no longer takes the place as
  the payee.
- New formats read: Yes Bank "Info: UPI-<name or handle>-<ref>", AU "UPI/<NAME>", and Bank of Baroda dates written
  "(2026:11:05 hh:mm)".
- Glued UPI handles: a known company at the start of a handle counts only when a business word follows ("zeptomarketplace" is
  Zepto, but "shellyverma" is not Shell). A shop word at the end is split off ("sharmakirana" becomes Sharma Kirana).
- Merchant table: ICICI Prudential MF now comes before ICICI Pru Life (a mutual fund SIP had been tagged as an insurance bill).
  Added Indane, Bharat Gas, HP Gas, HDFC Ergo, Care Health, Zudio, Reliance Trends and Max Fashion. Added the words health
  insurance, mediclaim, LPG, rickshaw and auto stand.
- `splitId`: a second real payment with no reference number (two coffees on one card, hours apart) gets its own stable id. Before,
  the second one was dropped as already seen.

Tests: `reviewHints.test.ts` (13) and `smsParse.r43b.test.ts` (34). `npm run check` gives 171 test files passed and 4373 tests passed
(plus 2 expected failures and 16 skipped). `npm run build` passes.

## What is left, and the risks

- **The holdout is no longer independent.** Before the next claim about accuracy, someone who has not read `smsParse.ts` should
  write a new holdout.
- **The person rule now catches fewer payees.** Payees with shop words are no longer persons, so they can be auto-added after
  `AUTO_AFTER` confirmations of the same category. That limit and the drift breaker still apply. A person whose name holds a shop
  word ("Ravi Medicals" as a person's handle) would now count as a shop.
- **Not read yet:** spends in a foreign currency (USD), a fixed deposit opening message ("Fixed Deposit ... has been booked"), the
  payer's name on some money in (an IRCTC refund, a dividend), OneCard's card type, the direction of a Paytm wallet top-up, and the
  account digits on an ICICI card-bill debit.
- **A renamed category gets no guess.** `starterCategoryId` matches only the starter category names. `categoryGuess.ts` (used
  only to group the Inbox and Import lists when nothing is saved) can also match a category the person renamed, such as "Eating out".
  Folding these two together is the next clean-up.
- **The card is not wired yet.** `reviewNeeds` and the pills wait for the redesign choice. `InboxScreen` does not call them yet.
- Not done in this round: `docs/SESSION-STATE.md` (left for the orchestrator to update when merging), a phone install, and the
  browser smoke test (no UI changed).

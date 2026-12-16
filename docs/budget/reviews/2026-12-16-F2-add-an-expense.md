# Review: Flow 2, Add an expense

Run id: A-2026-12-16-F2 · 2026-12-16 · read-only · live canvas `GWvWg6RgAd6h8wxdhCWvUd` (publish version `1797436642-8ad1`)
Research: `docs/budget/reviews/2026-12-16-research.md` (cited, not redone). Boards read: 10 dark, 10 light. All at v1 (no `_versions` snapshots exist for Flow 2).

**Since last review:** none. No earlier review of Flow 2. Related: spec-gap review 2026-12-15, gaps 8 and 12 (kept, locked) are used below.

**Section names needed.** No Flow 2 board has `data-sec`. Add before any Prompt B: `header`, `kind`, `amount`, `category`, `subcategory`, `paid-way`, `paid-from`, `day`, `repeat`, `repeat-end`, `repeat-note`, `notes`, `error`, `footer`, `backdrop`, `toast`, `name`, `similar`, `where`, `limit`.

**Keep (strengths):** one page with the Add button pinned; kind chips; day chips; the sum typed in the amount with the total pinned right; errors under the field with icon and plain words; the 6-second Undo toast with Add and Limit buttons rising; dark and light text identical on every board.

Dark patterns: none found. Nothing pre-ticked beyond owner-intended defaults, no urgency outside the Undo bar, no shaming copy, no cost. Trust: flow needs no privacy line.

## Screens

**F2-2 One page · v1 · Fix**
- F2-2#1 [header] Issue: drawn as bottom sheet (handle, scrim, X); locked gap 12 says full page. Do: Back top-left, no handle or scrim, keep pinned button.
- F2-2#2 [amount] Issue: no ₹ sign; FORMS says label must read "Amount in rupees". Do: add ₹ prefix; aria label "Amount in rupees".
- F2-2#3 [paid-from] Issue: "7 more…" and "Another rhythm…" use the 1.3:1 line colour as control border. Do: use ink-3 border like other chips.
- F2-2#4 [day] Issue: "Tomorrow" has no rule: counts in spent today? Do: Decide below (drop it).
- F2-2#5 [paid-way] Issue: Cash still shows account row; Wallet and Card appear as way and account. Do: Decide below (hide row for Cash).

**F2-1b Amount is a sum · v1 · Fix**
- F2-1b#1 [keyboard] Issue: note promises four operator keys; board shows letter keyboard, no Add button. Do: draw numeric pad, + − × ÷ row, pinned button above.
- F2-1b#2 [category] Issue: wraps with "4 more…", "+ New" last, no kind row; F2-2 scrolls, "+ New" first. Do: copy F2-2's kind row and category row.

**F2-3 It repeats · v1 · Fix**
- F2-3#1 [repeat-end] Issue: "Until you stop it: No end, 6 months, 12 months" contradicts locked gap 8 and F7-2. Do: Never, After N payments.
- F2-3#2 [repeat-note] Issue: "Added on the 18th every month" is false for non-autopay bills (gap 5); second sentence repeats. Do: "Next: 18 Jan. Mark it paid in Due."
- F2-3#3 [repeat] Issue: this form and F7-2 ask different things (autopay, next due). Do: Decide below.

**F2-15 Money in · v1 · Fix**
- F2-15#1 [paid-from] Issue: no "Into which account"; locked gap 11 default says yes, optional. Do: add one optional chip row.
- F2-15#2 [kind] Issue: Refund chip leads to no drawn state. Do: Decide below.

**F2-9 Invalid · v1 · Fix**
- F2-9#1 [amount] Issue: "Enter an amount above 0." but FORMS copy is "above zero". Do: use "Enter an amount above zero."
- F2-9#2 [amount] Issue: no error for an unfinished or negative sum ("1,250 +", "100 − 200"). Do: Decide below.

**F2-11 Save failed · v1 · Fix**
- F2-11#1 [error] Issue: "What you entered is kept on this screen" repeats what is visible. Do: cut to "Couldn't save. Try again."
- F2-11#2 [error] Issue: gap table says message shows 6 seconds; NN/g: don't rely on passing notices. Do: Decide below.

**F2-12 Saved · v1 · Fix**
- F2-12#1 [toast] Issue: countdown bar loops 8s; Undo rule and R1-11 say 6s. Do: set bar to 6s.

**F2-13 Suggest category (and F2-8, same screen) · v1 · Fix**
- F2-13#1 [header] Issue: form drawn as sheet; F2-8 is a duplicate of it ("Pet care" vs "pet"). Do: full page with Back; retire F2-8.
- F2-13#2 [similar] Issue: "Already exists" shown for "pet" and "Pet care", which do not exist. Do: replace sentence with "You already have:".
- F2-13#3 [footer] Issue: "Use existing" button duplicates the suggestion chips and is ambiguous with two. Do: remove it; chips do the job.
- F2-13#4 [where] Issue: "Where it sits" and "A limit" add two rows to a quick create. Do: Decide below.

**F2-14 Suggest card · v1 · Decide**
- F2-14#1 [form] Issue: fields copied from the category form: "Where it sits" and limit fit no card; type missing. Do: Decide below.

## Cross-screen gaps

- F2#X1 [backdrop] Issue: dimmed Home behind the page says ₹20,100 spent before saving ₹1,200; F2-12 says ₹20,100 after; old header. Do: page removes it; else show ₹18,900.
- F2#X2 [paid-way] Issue: payment named "How was it paid", "+ Way", "Paid with" (F6-1), "Paid from" (F7-2). Do: Decide below.
- F2#X3 [footer] Issue: light twins use two primary blues: #056190 (F2-1bL, 2L, 3L, 9, 11, 15) and #045E8C (F2-8, 12, 13, 14). Do: one light primary on all.

## Decisions for me

1. **Drop "Tomorrow" chip?** Recommend yes: "A date…" covers it, Due covers planned bills. −1 chip. If kept: it counts in the month of its day, not in "spent so far" until that day.
2. **Cash and Card rules.** Recommend: Cash hides "From which account"; a credit-card account sets way to Card. Needs one extra drawn state. Cost: 1 board, −1 row for cash users.
3. **Refund state.** Recommend: draw it in the F2-15 cross-fade with Expense's fields, category kept. Cost: 0 screens; without it a developer guesses.
4. **Repeat here vs F7-2.** Recommend: Add expense sets only rhythm and end, autopay stays off, edit in repeating bills. Cost: none; stops two forms drifting apart.
5. **Save-failed message.** Recommend: stays until the next tap or edit, not 6 seconds. Cost: none.
6. **Sum error state.** Recommend: add one line "Finish the sum. It ends with +." to F2-9. Cost: +1 state.
7. **Category quick form.** Recommend: drop "Where it sits" and limit here; edit them in F5-4. Default stays "Now and then". Cost: −2 rows, −0 taps.
8. **Card from Add expense (F2-14).** A: open the F6-3 page (same title, Back returns with the card chosen). B: keep a small form with type chips plus name. Recommend A: −1 screen; "four lead chips" already there. Cost: lose the "Already exists" list unless F6-3 gets it.
9. **One name for the payment rows (X2).** Recommend: "Paid with" (way), "Paid from" (account), "+ Method" (matches "Manage methods"). Cost: same words, 3 boards.

No finding argues against D1 to D9 or any owner decision.

## Research used

- Amount field text with numeric mode, errors after finishing, normalise variants: [Baymard](https://baymard.com/blog/inline-form-validation), [React Spectrum](https://react-spectrum.adobe.com/blog/how-we-internationalized-our-numberfield.html) (F2-1b#1, F2-9).
- Only needed fields: [NN/g mobile input checklist](https://www.nngroup.com/articles/mobile-input-checklist/) (F2-13#4, decisions 2 and 7).
- Wrong or fixed categories, slow editing: [Spendee reviews](https://www.g2.com/products/spendee/reviews), [FinArt listing](https://play.google.com/store/apps/details?id=com.finart). Our "You already have" list helps (F2-13#2).
- Copilot manual recurring needs history, no skip: [Copilot help](https://help.copilot.money/en/articles/10761907-transactions-faq). Ours needs neither (keep F2-3).
- Passive notices for critical info: [NN/g](https://www.nngroup.com/articles/indicators-validations-notifications/) (F2-11#2).
- Not found: how Indian apps (CRED, Fi, Jupiter) count steps to add an expense. Could not view any app.

## Merge or shorten

- Retire F2-8 (duplicate of F2-13). −1 board.
- F2-14 routes to F6-3 (decision 8). −1 board.
- Net words: F2-3#2 −4, F2-11#1 −8, F2-13#2 −8, F2-13#3 −2; +1 row (F2-15#1).

## Top 5 by impact

1. F2-2#1 full page, all Flow 2 boards (medium; locked gap 12).
2. F2-14#1 card form is the wrong form (small once decided).
3. F2-3#1 and #2 repeat wording contradicts gaps 5 and 8 (small).
4. F2-1b#1 keyboard and Add button undrawn (medium).
5. F2#X1 and F2-12#1 numbers and timer (small).

Which finding ids do you want done? Fixes: F2-2#1, #2, #3; F2-1b#1, #2; F2-3#1, #2; F2-15#1; F2-9#1; F2-11#1; F2-12#1; F2-13#1, #2, #3; F2#X1, #X3.

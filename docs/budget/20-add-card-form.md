# Add a card or account: what to ask, by type

Written 2026-12-13 from the owner's canvas comment. Boards (Flow 6, dark and light): `F6-3-Add-Card` (credit card), `F6-3b-Add-Debit`, `F6-3c-Add-Bank`, `F6-3d-Add-Wallet`. Not built; boards never rendered. Labels: ✅ read in code or docs · ⚠️ inferred · ❓ owner to decide.

## 1. What the owner asked

1. RuPay credit card is a credit card, not its own type.
2. Ask what the app actually stores (the card network was missing: Visa, Mastercard, RuPay, Amex, Diners).
3. Ask different things for different types, and make switching between types work.
4. Do we need UPI as a type at all? Net banking? Keep only what makes sense in real life.
5. The XXXX XXXX XXXX layout for the last 4 digits broke the look: drop it.

## 2. What the data model stores ✅

`BudgetData.instruments[]` (`docs/BUDGET-PLAN.md` section A): `name` (1 to 30), `kind` (`bank | credit | debit | wallet`), `network` (`rupay | visa | mastercard | amex | diners | other | null`), `bank`, `last4` (never a full number), `rewardNotes`, `billDay`, `dueDay`; a credit limit exists for the "how much of the limit is used" words (`utilisationWords`, `src/lib/budget.ts`).

## 3. Decisions (the "does it make sense" analysis)

| Item | Decision | Reason |
|---|---|---|
| UPI as a type | **Removed** | UPI is a way to pay, not a thing you own. The entry's "Paid with" already has UPI as a mode, and a UPI payment comes from a bank account (or a RuPay credit card). Adding "UPI" as an account would mean a second copy of the same bank account and double counting. The empty Paid with page now offers Wallet instead |
| RuPay credit card | **Removed as a type**; RuPay is a **Network** choice on a credit or debit card | `network` is a field in the model. A RuPay credit card is a credit card |
| Net banking | **Removed** | Same as UPI: a way to pay from a bank account |
| Wallet | **Kept** | A wallet (Paytm, PhonePe, Amazon Pay) holds its own money and has its own statement, so it is a real account (`kind: wallet`) |
| Cash | Not added here | Always there, cannot be removed (already on Cards and accounts) |
| Last 4 digits | A plain field like the others. No XXXX layout | The owner's dislike; matches every other field |

Types now: **Credit card, Debit card, Bank account, Wallet** (four pills, one row).

## 4. Fields by type

| Field | Credit card | Debit card | Bank account | Wallet |
|---|---|---|---|---|
| Network (Visa, Mastercard, RuPay, Amex, Diners Club, Other) | Yes | Yes | n/a | n/a |
| Bank (HDFC, ICICI, SBI, Axis, Kotak, Yes Bank, IDFC First, + Add bank) | Yes (issuer) | Yes (issuer) | Yes | n/a |
| Wallet (Paytm, PhonePe, Amazon Pay, Mobikwik, Freecharge, + Add wallet) | n/a | n/a | n/a | Yes |
| Name it | Yes | Yes | Yes | Optional |
| Last 4 digits | Yes, required | Yes, required | Yes (of the account number), required | n/a |
| Credit limit | Optional | n/a | n/a | n/a |
| Statement day, Payment due day | Yes | n/a | n/a | n/a |
| Remind me (On the day, 1, 3, 5 days; 3 is default) | Yes | n/a | n/a | n/a |
| Pays from (a bank account, or + Add account) | n/a | Yes | n/a | n/a |

Required fields are marked with a red `*`; optional ones say "(optional)". Pills use the same plain chip, two rows that scroll sideways, as before; "+ Add bank" stays last.

## 5. The transition between types

The four type pills are links: tapping one opens the same sheet for that type, with the common parts (Bank, Name it, Last 4) kept where they exist. On the real app this is one sheet whose lower fields change in place with no jump above the pills (`docs/FORMS-AND-SHEETS.md`: nothing above the tapped pill moves). A value typed in a field that exists in both types (Bank, Name it, Last 4) stays when switching ❓ confirm; fields that disappear are cleared and not saved.

## 6. Behaviour

- **Name it** is pre-filled from Bank and Network (for example "ICICI Visa") so most people just tap Add ⚠️. Max 30 characters.
- **Pays from** on a debit card lists the bank accounts already added; "+ Add account" opens this same sheet on Bank account and returns here.
- A new credit card creates its monthly bill reminder (3 days before, `docs/budget/17-card-bill-flow.md`).
- Required fields say what is wrong in words under the field ("Enter the last 4 digits").
- Never ask for a full card number, expiry or CVV. The sheet says so in one line under Last 4 ⚠️ (not drawn on the board).

## 7. Backlog

| # | Item | Size |
|---|---|---|
| A1 | Map form types to `kind` and `network`; remove the UPI, RuPay credit card and Net banking choices; migration is not needed (they were never stored) | S |
| A2 | Type-aware form: fields by type, state kept when switching, validation per field; unit tests per type | M |
| A3 | Network and Bank pill groups (two rows, scrolling), "+ Add bank" and "+ Add wallet" mini flows | M |
| A4 | Credit limit field and "of your limit" words wired to `creditLimit` | S |
| A5 | Remind me choice writes the `cardBill` reminder with the chosen lead (depends on card bill B1) | S |
| A6 | Pays from on debit cards stored on the instrument ⚠️ field not in the model yet: add `linkedBankId` (optional) | M |
| A7 | Name suggestion from Bank and Network | S |
| A8 | e2e: each type, switching types, required fields, 360 px and 200% font, light theme | M |
| A9 | Update `BUDGET-PLAN.md` section A and `SESSION-STATE.md` | S |

## 8. Questions for the owner

1. Do you agree to drop UPI, RuPay credit card and Net banking as types?
2. Should "Pays from" on a debit card be stored (needs one new optional field), or is the bank enough?
3. Keep typed values when switching types (suggested), or start clean each time?

Not verified: boards never rendered; the Network and Bank lists are sample lists.

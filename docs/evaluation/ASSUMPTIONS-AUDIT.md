# Hypothesis H2: are assumptions hidden? (code audit, 2026-11-24)

**Result: H2 is mostly rejected as stated, and replaced by a narrower finding.** The assumptions are written down: almost every
investing and loan result carries a plain-words note naming them. What is missing is a **choice** where an assumption moves the answer a
lot, and (to be checked in Phase 2 cards) whether people **see** a note that sits under the result.

## Investing (`src/features/tools/invest.ts`)

| Calculator | Assumption | Stated? | Choosable? | Moves the answer by |
|---|---|---|---|---|
| SIP, monthly | Each payment at the start of the month, return ÷ 12 monthly | Yes (`SIP_NOTE`) | No | ~1% (one month of return) |
| SIP, yearly | Each deposit at the start of the year | Yes (`YEARLY_SIP_NOTE`) | **No** | **12% at a 12% return** (₹19,65,458 vs ₹17,54,874) |
| Step-up SIP | Same as monthly SIP | Yes | No | ~1% |
| Lump sum | Compounded once a year; part years compound fractionally | Yes | No (fine: a lump sum has no timing choice) | — |
| Fixed deposit | Compounding frequency | Yes | **Yes** (`comp`, default quarterly) | — |
| RD | Compounded quarterly, as Indian banks and India Post do | Yes | No (a monthly-compounding bank RD cannot be modelled) | small |
| PPF | Deposit by 5 April to earn the full year | Yes | No: a later deposit earns less, and there is no way to say so | up to one year's interest on that deposit |
| SWP | Withdrawal at each month's end, after the return | Yes | No | small |
| XIRR | Actual days ÷ 365, as Excel | Yes | not needed | — |
| NPS, EPF | Example rates, not official | Yes, and labelled example | Yes (editable) | — |

## Loans (`src/features/tools/loans.ts`)

Every result states its assumptions: full-precision EMI vs the bank's rounding (`ROUNDING_NOTE`), no prepayment charge, the EMI staying
fixed when the loan shortens, lender income caps on an affordable loan, GST on card interest, a balance transfer judged over the full
term without discounting, and a runway with flat spending. One real omission is stated but not handled: **Compare loan offers leaves GST
on the processing fee out** (18% on the fee), so a high-fee offer looks slightly cheaper than it is.

## What this means for the plan

1. The pattern to fix is "**a stated assumption that moves the answer more than ~5% and has no switch**". Today that is the yearly SIP
   timing. Candidates to check the same way in Phase 3: every calculator with a deposit pattern (step-up yearly, goal SIP, SSY).
2. Whether people **read** the note is a Phase 2 question (the cards). If they do not, the fix is placement (the assumption next to the
   number it changes), not more text.
3. Loan compare: add GST on the fee, or say "GST on the fee not included" next to the effective rate, not only in the note.

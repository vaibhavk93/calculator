# Design status, and the gap between the design and the app

Written 2026-12-13. **Superseded again 2026-12-14 by `28-handoff-2026-12-14.md` (status, decisions, next steps).** The question list below is out of date: D1 to D9 are decided, the screen is named "Recurring" (not "Every month"), and the empty month does not offer to copy last month's bills. **Superseded in part on the same day by `25-design-vs-app.md` (the full comparison) and `26-build-plan.md` (the plan).** Correction: the category screen cannot hide or merge categories; it can delete (entries stay Uncategorised). The items listed under "Still not drawn" below are now drawn as Flow 10 (`F10-1` to `F10-12`). The canvas board `V2-Review-Status` (dark and light, top right of the canvas) lists every screen of Flows 1 to 9 with its status. This file is the written version, plus the gap in both directions. Flow S (the simple flow) is separate: `docs/budget/21-simpler-flow.md`, `22-coverage-and-prototype.md`.

Labels: ✅ read in code or docs · ⚠️ inferred · ❓ owner to decide.

## 1. Status of Flows 1 to 9 (70 screens)

| Status | Count | Meaning |
|---|---|---|
| Final | 48 | No open question. Drawn at 390 px, dark and light |
| Needs your decision | 16 | Drawn, with a question waiting (section 2) |
| New, review | 6 | Drawn this round from the app code (section 4); check wording and fields |

Every board still lacks the **200% system-font check** (a half-width tile and a long label are the first to break). None has been rendered by the author; all were built from markup and read back, not looked at on a phone.

## 2. Open decisions (to close the 16)

| Screens | Decision |
|---|---|
| Limits, No limits (`F5-1`, `F5-2`) | Percent pill at 75% (matches the bar marks) or 80% (matches the Close alert, `CLOSE_AT`)? "Set ₹2,000" saves at once with Undo, or opens the amount first? Roll last month's limits forward? |
| Add a card, debit, bank, wallet (`F6-3`, `3b`, `3c`, `3d`) | Drop UPI, RuPay credit card and Net banking as types (proposed; the doc is `20-add-card-form.md`)? Store "Pays from" on a debit card (needs an optional `linkedBankId`)? Keep typed values when switching types? |
| A card's bill, Mark paid, Bill paid (`F6-5`, `6`, `7`) | Entry date of a payment: the date paid (proposed) or the due date? Partial payment: keep the remainder owed and keep reminding? One reminder time or two? A "Bill due" note on Home? (`17-card-bill-flow.md`) |
| Nothing in a month, Search no match (`F4-9`, `F4-10`) | Add "Copy last month's repeating bills" to the empty month? |
| Every month, way-in boards (`F7-1`, `F7-0a`, `F7-0b`), month sheet (`F3-13`) | One name: "Every month" or the app's "Bills and subscriptions"? Confirm the three tiles and the spacing |
| Home, nothing logged (`F3-3`) | Confirm the two shortcuts (bank messages, repeating bill) |

## 3. Out of date, not a decision

The Flow 3, Flow 4 and Flow 7 maps (`W20-Map-*`) do not show the newer screens and links. The map generator was lost; the simple flow's map is built from one data list (`Prototype-Simple.html`) and can be copied for the others (`22-coverage-and-prototype.md`, P-3).

## 4. In the app, not in the design (gap found by reading `src/features/budget`)

Drawn this round (full pages, dark and light, `New, review`):

| App file | Feature | Board |
|---|---|---|
| `ImportScreen.tsx` | "Add from messages": scan, list of found payments, add or skip each, Add all | `F7-5-Add-From-Messages` |
| `CaptureExplainer.tsx` | The explanation shown before Android's permission dialog | `F7-6-Capture-Explainer`, `F7-6b-Capture-Blocked` (blocked by Android) |
| `RulesScreen.tsx` | Merchant rules ("when the merchant has X, suggest category Y"; newest wins) | `F7-7-Rules` |
| `CategoryEditSheet.tsx` | Add or change a category: name, limit every month or one month only, months available, sub-categories | `F5-4-Category-Edit` |
| `ExportSheet.tsx` | Export expenses as CSV for a date range | `F8-5-Export` |

Still not drawn:

| App file | Feature |
|---|---|
| `PortfolioScreen.tsx` | Holdings by kind with a monthly trend chart. Not a Budget screen; it needs its own flow (where it lives in the app is ❓) |
| `IgnoreSheet.tsx` | "Ignore this sender or card" from a bank message |
| `ReviewKit.tsx` | The More sheet, own-account choice and payee kind choice on message rows |
| `ImportScreen.tsx` | The Scanning and "nothing found" states |
| `InstrumentForm.tsx`, `ManageScreen.tsx` | Edit, close, reopen and delete a card; credit-use words |
| `BillsScreen.tsx` | Edit, pause, resume and stop a repeating bill (the actions exist in the store) |
| `sheets.tsx` | Income, refund and transfer entry choices; the "More" cap on pills |
| App settings | Backup and restore, reminder time, quiet hours |

## 5. In the design, not in the app (designed this session)

Each has a doc with rules and a backlog:

| Feature | Doc |
|---|---|
| Card bill: reminder 3 days before (the app rings 1 day before), Mark bill as paid with Undo, paid history | `17-card-bill-flow.md` |
| Limits page: one-tap filters, bars with 25/50/75% marks, "Set ₹X" suggestions, "Categories" wording | `18-limits-filters.md` |
| Empty states with one main button and shortcuts, on Home, Limits, month, search, Paid with | `19-empty-states.md` |
| Add a card by type (credit, debit, bank, wallet), network and bank pills, no UPI or Net banking type | `20-add-card-form.md` |
| Entry points to Every month (month sheet tiles, Paid with row) | `21-simpler-flow.md` section 4, this file |
| Simple flow: three tabs, one Add page with payment chosen in place, Settings tiles | `21-simpler-flow.md`, `22-coverage-and-prototype.md` |

## 6. Rules the owner set that conflict with the existing docs ❓

- **No bottom sheets for tasks** (Add expense and every form open as full pages): conflicts with `docs/FORMS-AND-SHEETS.md`. The new boards of this round are full pages; the older boards still use sheets.
- Plain, data-driven wording instead of hand-written sentences (done across 15 boards).
- Spacing and tile rules in `docs/DESIGN-SYSTEM.md` section 5.

## 7. To finish the designs

1. Owner decisions in section 2 (16 screens).
2. Draw section 4's remaining items, starting with the bills actions, card close and the message review sheets.
3. 200% font check on every board; fix the tiles that wrap.
4. Regenerate the Flow 3, 4 and 7 maps.
5. After approval, copy the decisions into `docs/BUDGET-PLAN.md` section J and the backlog in `docs/EVOLUTION-PLAN.md`.

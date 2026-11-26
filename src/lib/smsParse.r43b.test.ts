import { describe, expect, it } from 'vitest'
import { categoryName, starterBudget, type BudgetData } from './budget'
import { guessCategory as guessFromName } from './categoryGuess'
import { TWIN_WINDOW_MS } from './dupes'
import { isPerson, planDrain, suggestion } from './inbox'
import { categoryFor } from './inboxView'
import { merchantAtStart, merchantFor } from './merchants'
import { buildCandidates, catFields, guessCategory, guessStarter, handleName, readTxn, splitId, starterCategoryId, type ParsedSms } from './smsParse'
import { buildStatementCandidates } from './statementParse'

/**
 * Round 43, second part: the category guess (one rule set, never for a person), the payee and amount fixes found by the holdout corpus,
 * and second payments with no reference. SYNTHETIC messages only.
 */

const ok = (body: string, sender = 'VM-HDFCBK'): ParsedSms => {
  const r = readTxn(body, sender)
  if (!r.ok) throw new Error(`skipped: ${r.reason}`)
  return r
}

describe('guessStarter: what a payment is most likely for', () => {
  it.each([
    ['Swiggy', '', undefined, 'Food'],
    ['Sharma Kirana', '', undefined, 'Groceries'],
    ['Gupta Medicals', '', undefined, 'Health'],
    ['Care Health Insurance', '', undefined, 'Health'],
    ['Raju Rickshaw Service', '', undefined, 'Transport'],
    ['ICICI Prudential MF', '', undefined, 'Savings'],
    ['ICICI Pru Life', '', undefined, 'Bills'],
    ['Indane Gas', '', undefined, 'Bills'],
    ['Unknown Corner', '', 'emi', 'Loan EMI'],
    ['Unknown Corner', 'NACH SIP debit', undefined, 'Savings'],
  ] as const)('%s (%s, %s) -> %s', (name, hint, kind, want) => expect(guessStarter(name, hint, kind)).toBe(want))
  it('loose fragments in the message no longer count: "Card" is not Savings, "public" is not Health', () => {
    expect(guessStarter('', 'Spent on your Card at a public place')).toBeNull()
    expect(guessStarter('Ravi Kumar')).toBeNull()
  })
  it('cash, money in, own money and card bills are never guessed', () => {
    for (const k of ['atm', 'income', 'refund', 'selfTransfer', 'cardBill', 'deposit'] as const) expect(guessStarter('Swiggy', '', k)).toBeNull()
  })
  it('a company known to fit no starter category (a cinema) gets none', () => {
    expect(guessStarter('PVR Cinemas')).toBeNull()
    expect(guessFromName('PVR Cinemas', starterBudget().categories)).toBeNull()
  })
  it('maps onto the person\'s own top-level category by name, never creates one', () => {
    const b = starterBudget()
    expect(categoryName(b, guessCategory(b, 'Zepto')!)).toBe('Groceries')
    expect(starterCategoryId({ categories: b.categories.filter((c) => c.name !== 'Groceries') }, 'Groceries')).toBeNull()
  })
})

describe('catFields stays the one place a candidate gets a guessed category', () => {
  it('own entry wins and is not a guess; a guess is marked; nothing for anything but a spend', () => {
    expect(catFields('spend', 'c1', () => 'c2')).toEqual({ categoryId: 'c1' })
    expect(catFields('spend', null, () => 'c2')).toEqual({ categoryId: 'c2', categoryGuessed: true })
    expect(catFields('own', null, () => 'c2')).toEqual({ categoryId: null })
  })
  it('the message scan and the statement import both mark a table guess as a guess', () => {
    const b = starterBudget()
    const at = new Date(2026, 10, 5, 12).getTime()
    const scan = buildCandidates([{ id: 'm', address: 'VM-HDFCBK', date: at, body: 'Rs.450.00 spent on HDFC Bank Card XX1234 at SWIGGY on 05-11-26. Avl limit Rs.90000' }], b, () => null)
    expect(scan.found[0]).toMatchObject({ categoryGuessed: true })
    expect(categoryName(b, scan.found[0]!.categoryId!)).toBe('Food')
    const stmt = buildStatementCandidates('Date,Description,Amount,Dr/Cr\n02/11/2026,SWIGGY,450.00,Dr', b, null, () => null)
    if (!stmt.ok) throw new Error(stmt.message)
    expect(stmt.result.found[0]).toMatchObject({ categoryGuessed: true })
    expect(categoryName(b, stmt.result.found[0]!.categoryId!)).toBe('Food')
  })
})

describe('never a guess for a payment to a person', () => {
  const person = 'INR 350.00 debited from YES BANK A/c XX3030 on 05-NOV-26 Info: UPI-neha.kapoor@oksbi-531300990011. Avl Bal: INR 4,400.00'
  const at = new Date(2026, 10, 5, 12).getTime()
  it('the Inbox drain leaves a person without a category', () => {
    const plan = planDrain([{ id: 'q', sender: 'VM-YESBNK', body: person, receivedAt: at }], starterBudget(), { auto: false, now: at, newId: () => 'e' })
    expect(plan.items[0]).toMatchObject({ merchant: 'Neha Kapoor', person: true, categoryId: null })
  })
  it('suggestion() skips the guess for a person, but your own rule still counts', () => {
    const b: BudgetData = { ...starterBudget(), rules: [] }
    expect(suggestion(b, 'Rent House', '', 'spend', true).categoryId).toBeNull()
    expect(suggestion(b, 'Rent House', '', 'spend', false).categoryId).not.toBeNull()
    const food = b.categories.find((c) => c.name === 'Food')!.id
    expect(suggestion({ ...b, rules: [{ id: 'r', match: 'rent house', categoryId: food }] }, 'Rent House', '', 'spend', true).categoryId).toBe(food)
  })
  it('the Inbox list does not file a person under a guess saved before this rule', () => {
    const b = starterBudget()
    const food = b.categories.find((c) => c.name === 'Food')!.id
    expect(categoryFor(b, { merchant: 'Asha', categoryId: food, why: 'A guess from the name. Check it', person: true })).toEqual({ categoryId: null, guess: false })
    expect(categoryFor(b, { merchant: 'Swiggy', categoryId: null, why: '', person: true })).toEqual({ categoryId: null, guess: false })
    expect(categoryFor(b, { merchant: 'Asha', categoryId: food, why: 'Same as your last entry for Asha', person: true })).toEqual({ categoryId: food, guess: false })
  })
  it('a UPI payee with a shop word or a known company is a shop, not a person', () => {
    expect(isPerson('upi', 'Gupta Medicals', '')).toBe(false)
    expect(isPerson('upi', 'Sharma Kirana', '')).toBe(false)
    expect(isPerson('upi', 'Chai Point', '')).toBe(false)
    expect(isPerson('upi', 'Neha Kapoor', '')).toBe(true)
  })
})

describe('payees from glued UPI handles', () => {
  it('a known company at the start of a handle, only before a business word', () => {
    expect(merchantAtStart('zeptomarketplace')?.name).toBe('Zepto')
    expect(merchantAtStart('zerodhabroking')?.name).toBe('Zerodha')
    expect(merchantAtStart('nykaafashion')?.name).toBe('Nykaa')
    expect(merchantAtStart('shellyverma')).toBeNull() // a person, not Shell
    expect(merchantAtStart('yatraraj')).toBeNull()
  })
  it('a shop word at the end is split off; a person stays a person', () => {
    expect(handleName('sharmakirana@okicici')).toEqual({ name: 'Sharma Kirana' })
    expect(handleName('guptamedicals@okaxis')).toEqual({ name: 'Gupta Medicals' })
    expect(handleName('priya.nair@okicici')).toEqual({ name: 'Priya Nair' })
  })
  it('an initial in a handle is kept, so a payee learned as "Rahul S" still matches (was "Rahul")', () => {
    expect(handleName('rahul.s@okhdfcbank')).toEqual({ name: 'Rahul S' })
    expect(ok('Rs.150.00 debited from a/c XX7261 on 15-11-26 to VPA rahul.s@okhdfcbank (UPI Ref No 412345670001). Not you? Call 18001').merchant).toBe('Rahul S')
  })
  it('an ICICI Prudential mutual fund is not ICICI Pru Life (the table order)', () => {
    expect(merchantFor('ICICI PRUDENTIAL MF SIP')?.name).toBe('ICICI Prudential MF')
    expect(merchantFor('ICICI PRUDENTIAL LIFE')?.name).toBe('ICICI Pru Life')
  })
})

describe('reader fixes found by the holdout corpus (each was wrong before)', () => {
  it('a message that opens with the balance: the amount is the debit, not the balance (was the balance)', () => {
    const p = ok('Avl Bal in HDFC Bank A/c XX4821 is Rs.18,200.50 after debit of Rs.640.00 at APOLLO PHARMACY via UPI on 05-11-26. UPI Ref 531300112233')
    expect(p).toMatchObject({ amount: '640.00', balance: '18200.50', merchant: 'Apollo Pharmacy' })
  })
  it('"Credit Card XX used for INR ... at" is read (was not read)', () => {
    expect(ok('YES BANK Credit Card XX7070 used for INR 999.00 at CLEARTRIP PVT LTD on 05-11-2026 14:55:31. Avl Lmt INR 9,001.00', 'VM-YESBNK')).toMatchObject({ amount: '999.00', merchant: 'Cleartrip', mode: 'credit' })
  })
  it('"towards EMI for <lender> Loan" names the lender (was "Emi"); "EMI of Rs" names nobody', () => {
    expect(ok('Rs.4,120.00 debited from SBI A/c XX6612 towards EMI for Tata Capital Loan XXXX7781 on 05-11-26.', 'VM-SBIINB')).toMatchObject({ merchant: 'Tata Capital', txn: 'emi' })
    expect(ok('Your Home Loan EMI of Rs.32,500.00 has been debited from A/c XX4821 on 05-11-26.').merchant).toBe('')
  })
  it('a card alert on separate lines without "IST": the name between the time and the limit (was none)', () => {
    expect(ok('Spent\nCard no. XX8364\nINR 1,299\n05-11-26 18:02:11\nDECATHLON SPORTS\nAvl Lmt INR 1,70,000', 'VK-AXISBK').merchant).toBe('Decathlon')
  })
  it('"ATM WDL at <place>": the place is not a payee (was the place)', () => {
    expect(ok('Ac XX6622 Debited with INR 2,000.00 on 05-11-2026 ATM WDL at MG ROAD. Aval Bal INR 10,000.00 -PNB', 'VM-PNBSMS')).toMatchObject({ merchant: '', txn: 'atm' })
  })
  it('"Info: UPI-<name>-<ref>" and "Info: UPI-<handle>-<ref>" and "UPI/<NAME>" (were none)', () => {
    expect(ok('INR 1,180.00 debited from YES BANK A/c XX3030 on 05-NOV-26 Info: UPI-AIRTEL POSTPAID-531300889900. Avl Bal: INR 5,000.00', 'VM-YESBNK').merchant).toBe('Airtel')
    expect(ok('INR 600.00 debited from YES BANK A/c XX3030 on 05-NOV-26 Info: UPI-neha.kapoor@oksbi-531300990011.', 'VM-YESBNK').merchant).toBe('Neha Kapoor')
    expect(ok('Debit INR 449.00\nAU Bank A/c x5151\nUPI/DOMINOS PIZZA\n05-Nov-26 21:30\nRef 531300101112', 'VM-AUBANK').merchant).toBe("Domino's")
  })
  it('"(2026:11:05 10:12:44)" is the date (was none)', () => {
    expect(ok('Rs.240.00 Dr. from A/C XXXXXX4422 and Cr. to guptamedicals@okaxis. Ref:531300334455. AvlBal:Rs8,100.00(2026:11:05 10:12:44).', 'VM-BOBTXN').day).toBe('2026-11-05')
  })
})

describe('splitId: a second real payment with no reference gets its own id', () => {
  const times = new Map([['id1', 1_000_000]])
  it('the same id within the twin window stays the same (one payment told twice)', () => {
    expect(splitId('id1', { ref: null }, 1_000_000 + TWIN_WINDOW_MS, times)).toBe('id1')
  })
  it('hours later it is a different, stable id', () => {
    const later = splitId('id1', { ref: null }, 1_000_000 + 5 * 3600_000, times)
    expect(later).not.toBe('id1')
    expect(splitId('id1', { ref: null }, 1_000_000 + 5 * 3600_000, times)).toBe(later)
  })
  it('a reference keeps the id whatever the time; an unknown id is kept', () => {
    expect(splitId('id1', { ref: '531300112233' }, 9e9, times)).toBe('id1')
    expect(splitId('id2', { ref: null }, 9e9, times)).toBe('id2')
  })
  it('two identical coffees hours apart both reach the Inbox (the second was dropped as seen)', () => {
    const body = 'Rs.350.00 spent on HDFC Bank Card XX1234 at STARBUCKS on 05-11-26. Avl limit Rs.90000'
    const t0 = new Date(2026, 10, 5, 9).getTime()
    const first = planDrain([{ id: 'a', sender: 'VM-HDFCBK', body, receivedAt: t0 }], starterBudget(), { auto: false, now: t0, newId: () => 'e' })
    const b: BudgetData = { ...starterBudget(), inbox: first.items, smsSeen: first.seen }
    const second = planDrain([{ id: 'b', sender: 'VM-HDFCBK', body, receivedAt: t0 + 7 * 3600_000 }], b, { auto: false, now: t0 + 7 * 3600_000, newId: () => 'f' })
    expect(second.items).toHaveLength(1)
    expect(second.items[0]!.id).not.toBe(first.items[0]!.id)
  })
})

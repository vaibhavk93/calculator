import { describe, expect, it } from 'vitest'
import { starterBudget } from './budget'
import { samePayment, TWIN_WINDOW_MS } from './dupes'
import { planDrain } from './inbox'
import { balanceOf, buildCandidates, dayIn, entryDay, fingerprint, handleName, parseSms, readSms, readTxn, refOf, tidyPayee, type ParsedSms } from './smsParse'

/**
 * Round 43: what the reader now reads (balance, date, reference, kind, a readable payee, money in as data) and the safety fixes found by
 * the corpora (smsCorpus.test.ts). SYNTHETIC messages only. Each `it` names the old behaviour it replaces.
 */

const ok = (body: string, sender = 'VM-HDFCBK'): ParsedSms => {
  const r = readTxn(body, sender)
  if (!r.ok) throw new Error(`skipped: ${r.reason}`)
  return r
}

describe('balance after the payment', () => {
  it.each([
    ['Avl bal: Rs 23,410.55', '23410.55'],
    ['Avl Limit: INR 2,48,151.00', '248151.00'],
    ['AvlBal:Rs10200.50(05-11-2026 14:22:10)', '10200.50'],
    ['Updated Wallet Balance: Rs.380', '380'],
    ['YOUR AVAILABLE LIMIT IS Rs.1,81,250.00', '181250.00'],
    ['The Available Credit Limit on your card is INR 2,45,152.00', '245152.00'],
    ['Total Bal:Rs.11700.50CR. Avlbl Amt:Rs.11700.50', '11700.50'],
  ])('%s', (text, want) => expect(balanceOf(text)).toBe(want))
  it('a total or minimum due is not a balance', () => {
    expect(balanceOf('Total Amt Due Rs.24,560.00; Min Amt Due Rs.1,230.00')).toBeNull()
  })
})

describe('the day the text says', () => {
  it.each([
    ['on 05-11-26', '2026-11-05'], ['On 05/11/26', '2026-11-05'], ['on date 05Nov26', '2026-11-05'], ['on 05-Nov-26', '2026-11-05'],
    ['on 05-NOV-2026', '2026-11-05'], ['On 2026-11-05:14:22:10', '2026-11-05'], ['on 5 November 2026', '2026-11-05'], ['on Nov 05, 2026 at', '2026-11-05'],
    ['On 05-11\nNot You?', '--11-05'],
  ])('%s', (text, want) => expect(dayIn(text)).toBe(want))
  it('a period end, a due date or an impossible date is not the day', () => {
    expect(dayIn('Interest credited for the period ending 31-10-2026')).toBeNull()
    expect(dayIn('Pay by 25-11-26')).toBeNull()
    expect(dayIn('on 31-02-26')).toBeNull()
  })
  it('the entry gets the day in the text when it is close to the day received, else the day received', () => {
    const recv = new Date(2026, 10, 6, 8, 10)
    expect(entryDay({ day: '2026-11-05' }, recv)).toBe('2026-11-05') // a message that came the next morning (was 2026-11-06)
    expect(entryDay({ day: '--11-05' }, recv)).toBe('2026-11-05')
    expect(entryDay({ day: '--12-31' }, new Date(2027, 0, 1, 9))).toBe('2026-12-31') // no year, across new year
    expect(entryDay({ day: '2025-11-05' }, recv)).toBe('2026-11-06') // a year off: not trusted
    expect(entryDay({}, recv)).toBe('2026-11-06')
  })
})

describe('reference number', () => {
  it('letters are allowed (NEFT, RTGS, wallet ids)', () => {
    expect(refOf('NEFT/AXISP00412345678/LAKSHMI MENON. Avl Bal')).toBe('AXISP00412345678')
    expect(refOf('UTR YESBR52026110500012345. Avl Bal')).toBe('YESBR52026110500012345')
    expect(refOf('Txn ID: AP431298779003. Updated')).toBe('AP431298779003')
  })
  it('a helpline number in the "SMS BLOCK" tail is not a reference (it was: every Axis card spend shared one id)', () => {
    expect(refOf('Spent INR 350 Axis Bank Card no. XX8364 STARBUCKS Avl Limit: INR 1,78,000 Not you? SMS BLOCK 8364 to 919951860002')).toBeNull()
    const a = parseSms('Spent INR 350 Axis Bank Card no. XX8364 05-11-26 09:10:00 IST STARBUCKS Avl Limit: INR 1,78,000 Not you? SMS BLOCK 8364 to 919951860002', 'AX-AXISBK') as ParsedSms
    const b = parseSms('Spent INR 990 Axis Bank Card no. XX8364 05-11-26 19:10:00 IST CROMA Avl Limit: INR 1,77,010 Not you? SMS BLOCK 8364 to 919951860002', 'AX-AXISBK') as ParsedSms
    expect(fingerprint(a, '2026-11-05')).not.toBe(fingerprint(b, '2026-11-05'))
  })
})

describe('a readable payee', () => {
  it.each([
    ['swiggystores@icici', 'Swiggy'], ['zomato.order@hdfcbank', 'Zomato'], ['jio.recharge@sbi', 'Jio'], ['olacabs@ybl', 'Ola'],
    ['priya.nair@okicici', 'Priya Nair'], ['bigbasket.rzp@icici', 'BigBasket'],
  ])('handle %s', (h, want) => expect(handleName(h).name).toBe(want))
  it('a QR code id or a phone number names nobody, and says which', () => {
    expect(handleName('paytmqr281005050101lk3n7tq@paytm')).toEqual({ name: '', unnamed: 'qr' })
    expect(handleName('q123456789@ybl')).toEqual({ name: '', unnamed: 'qr' })
    expect(handleName('9000012345@ybl')).toEqual({ name: '', unnamed: 'phone' })
  })
  it.each([
    ['NACH-DR CULTFIT', 'Cultfit'], ['ACH D- TP ACH ICICI PRU LIFE', 'ICICI Pru Life'], ['SIP in AXIS BLUECHIP FUND', 'Axis Mutual Fund'],
    ['BUNDL TECHNOLOGIES', 'Swiggy'], ['ANI TECHNOLOGIES PVT LTD', 'Ola'], ['AIRTEL POSTPAID (SI)', 'Airtel'], ['SHREE BUILDERS', 'Shree Builders'],
  ])('tidies %s', (raw, want) => expect(tidyPayee(raw)).toBe(want))
  it('a person is never turned into a company: short aliases must be the whole name', () => {
    expect(tidyPayee('RAVI KUMAR')).toBe('Ravi Kumar')
    expect(tidyPayee('VINOD TAJ')).toBe('Vinod Taj')
  })
  it('an ATM withdrawal has no payee (was "Hdfc Bank Atm")', () => {
    expect(ok('Rs.5000.00 withdrawn from A/c XX4821 at HDFC Bank ATM on 05-11-26 14:02:11. Avl Bal: Rs.18,410.55.').merchant).toBe('')
  })
})

describe('the kind of money movement', () => {
  it.each([
    ['Rs.5000.00 withdrawn from A/c XX4821 at HDFC Bank ATM on 05-11-26.', 'atm'],
    ['Your Home Loan EMI of Rs.32,500.00 has been debited from A/c XX4821 on 05-11-26.', 'emi'],
    ['INR 3,400.00 debited from A/c no. XX2207 on 05-11-26 for ACH-DR/BAJAJ FINANCE LTD/EMI.', 'emi'],
    ['Your Kotak Bank a/c X3318 is debited for Rs.1,999.00 on 05-11-26 towards NACH-DR CULTFIT.', 'autopay'],
    ['Rs.599.00 auto-debited from your HDFC Bank Credit Card XX7733 for AIRTEL POSTPAID (SI) on 05-11-26.', 'autopay'],
    ['Rs.18,750.00 debited from a/c XX4821 on 05-11-26 towards HDFC Bank Credit Card XX7733 payment via NetBanking.', 'cardBill'],
    ['Rs.20,000.00 transferred from Kotak Bank AC X3318 to your own A/c XX9045 via IMPS on 05-11-26.', 'selfTransfer'],
    ['Rs.500 added to your Paytm Wallet from HDFC Bank A/c XX4821. Updated Wallet Balance: Rs.880', 'selfTransfer'],
    ['Sent Rs.349.00 From HDFC Bank A/C *4821 To SWIGGY On 05/11/26 Ref 431298765012', 'spend'],
  ])('%s', (body, want) => expect(ok(body).txn).toBe(want))
})

describe('money IN is read as data, and never offered as a spend', () => {
  const IN: [string, string, string, string][] = [
    ['salary by NEFT', 'Update! INR 85,000.00 deposited in HDFC Bank A/c XX4821 on 05-NOV-26 for NEFT Cr-CITI0000004-ACME SOFTWARE PVT LTD-SALARY NOV-CITIN52026110500123.Avl bal INR 88,410.55.', 'income', 'Acme Software'],
    ['a friend by UPI', 'Rs.500.00 credited to HDFC Bank A/c XX4821 on 05-11-26 by a/c linked to VPA priya.nair@okicici (UPI Ref No 431298765015).', 'income', 'Priya Nair'],
    ['a refund to a card', 'Dear Customer, Rs.1,299.00 has been refunded to your HDFC Bank Credit Card ending 7733 by MYNTRA on 05-11-26.', 'refund', 'Myntra'],
    ['a reversal after a failed payment', 'Rs.350.00 reversed to your A/c XX4821 for failed UPI txn Ref 431298765099 on 05-11-26.', 'refund', ''],
    ['a card bill payment received', 'DEAR HDFCBANK CARDMEMBER, PAYMENT OF Rs. 18750.00 RECEIVED TOWARDS YOUR CREDIT CARD ENDING WITH 7733 ON 05-11-2026.', 'cardBill', ''],
  ]
  it.each(IN)('%s', (_l, body, kind, payee) => {
    const r = ok(body)
    expect(r).toMatchObject({ direction: 'in', txn: kind, merchant: payee })
    // readSms (what the Inbox and the scan use) still skips it as a credit, so it can never become an expense.
    expect(readSms(body, 'VM-HDFCBK')).toEqual({ ok: false, reason: 'credit' })
    expect(planDrain([{ id: 'q', sender: 'VM-HDFCBK', body, receivedAt: Date.now() }], starterBudget(), { auto: true, now: Date.now(), newId: () => 'e' }).items).toEqual([])
  })
  it('a promise or an offer is not money in', () => {
    expect(readTxn('Your UPI txn of Rs 350.00 has failed. Amount, if debited, will be credited back in 2 working days.', 'VM-HDFCBK').ok).toBe(false)
    expect(readTxn('Recharge with Paytm and get cashback up to Rs.100. Offer valid till 10 Nov.', 'VM-PAYTMB').ok).toBe(false)
  })
})

describe('safety fixes found by the holdout corpus (both were offered as spends before)', () => {
  it.each([
    'NACH debit of INR 4,999.00 towards TATA CAPITAL on A/c no. XX5566 was returned unpaid on 05-11-26 due to insufficient funds. Charges applicable. - Axis Bank',
    'Your Federal Bank Debit Card XX5050 daily ATM withdrawal limit has been changed to Rs 25,000 as requested. -Federal Bank',
  ])('%s', (body) => {
    expect(readTxn(body, 'AX-AXISBK').ok).toBe(false)
    expect(buildCandidates([{ id: 'm', address: 'AX-AXISBK', date: Date.now(), body }], starterBudget(), () => null).found).toEqual([])
  })
})

describe('message ids do not change for messages already seen (ids never change)', () => {
  // Fingerprints the reader BEFORE Round 43 gave these messages (worked out with that reader, day 2026-11-05). The payee or reference is
  // read differently now, so today's fingerprint differs; a message whose old id is in smsSeen must still count as seen.
  const OLD: [string, string][] = [
    ['Rs 3,200.00 spent on ICICI Bank Card XX4321 on 05-Nov-26 at MYNTRA DESIGNS. Avl Limit: Rs 1,20,000.00. If not you, call 18002662', '1o4j4vf1h49qqp'],
  ]
  const at = new Date(2026, 10, 5, 12).getTime()
  it.each(OLD)('%s', (body, oldId) => {
    const budget = { ...starterBudget(), smsSeen: [oldId] }
    expect(buildCandidates([{ id: 'm', address: 'VM-ICICIB', date: at, body }], budget, () => null)).toMatchObject({ found: [], alreadySeen: 1 })
    expect(planDrain([{ id: 'q', sender: 'VM-ICICIB', body, receivedAt: at }], budget, { auto: false, now: at, newId: () => 'e' }).items).toEqual([])
  })
  it('the payee-only change keeps the old id for the reference too: a QR payment with the same reference is the same id as before', () => {
    const p = parseSms('Rs.250.00 debited from a/c XX1234 to VPA paytmqr281005050101@paytm UPI Ref 312345678922', 'VM-HDFCBK') as ParsedSms
    expect(fingerprint(p, '2026-11-05')).toBe('1lv5w9tlg0ekb')
  })
})

describe('two messages, one payment: time matters, not just the day', () => {
  const base = { amount: '350', date: '2026-11-05', last4: '8364', instrumentId: null, bank: 'Axis Bank', merchant: 'Starbucks' }
  it('the same card and amount hours apart are two payments (were merged, hiding one)', () => {
    expect(samePayment({ ...base, time: 0 }, { ...base, time: 7 * 3600_000 })).toBe(false)
  })
  it('within the window they are one', () => {
    expect(samePayment({ ...base, time: 0 }, { ...base, time: TWIN_WINDOW_MS - 1 })).toBe(true)
  })
  it('the same reference is one payment whatever the time', () => {
    expect(samePayment({ ...base, refKey: 'r', time: 0 }, { ...base, refKey: 'r', time: 9 * 3600_000 })).toBe(true)
  })
  it('without times (older items) the day rule still applies', () => {
    expect(samePayment(base, base)).toBe(true)
  })
})

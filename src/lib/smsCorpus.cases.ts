/**
 * A labelled corpus of bank, UPI, card and wallet text messages, for MEASURING the message reader (smsCorpus.test.ts).
 *
 * HONESTY NOTE: every message here is SYNTHETIC. The wording is written from memory of how Indian banks, card issuers and wallets word
 * their alerts (HDFC, SBI and SBI Card, ICICI, Axis, Kotak, IDFC FIRST, Yes, Bank of Baroda, PNB, AU, IndusInd, Federal, RBL, OneCard,
 * Amex, Paytm, Amazon Pay). Every amount, card or account digit, reference number and person's name is made up. No real message was
 * read and no real person appears. Real banks change their wording without notice, so a good score here proves the reader's RULES on
 * these shapes, not that a bank still sends exactly this text. Company and merchant names are real on purpose (that is what the
 * category table must recognise). Helpline numbers are the banks' public ones or made up.
 *
 * Data only (no test runs here), so the same file can be measured against older and newer readers. A second, independent set written
 * without seeing the reader lives in smsCorpus.holdout.cases.ts.
 *
 * Labels (`gold`) are what a careful person would read from the text:
 *  - cls: 'txn' a completed money movement on the person's own account, card or wallet (either way); 'otp'; 'promo' (offers, loans,
 *    reward points, EMI conversion); 'failed' (failed, declined, unsuccessful); 'reminder' (due, upcoming, statement, mandate created,
 *    collect request); 'balance' (balance only); 'info' (anything else).
 *  - txn only, every key present, null when the text does not say it:
 *    dir 'out' | 'in'; kind (TxnKind); amount (rupees, plain decimal as printed); last4 (the person's own account/card/wallet, last 3 or 4
 *    digits as shown, 4 when more are shown); inst ('bank' | 'credit' | 'debit' | 'wallet', a card with an available LIMIT is 'credit');
 *    mode ('upi' | 'credit' | 'debit' | 'netbanking' | 'wallet'); payee (readable name of the other party, or a list of equally right
 *    spellings; null for none, for a bare QR or phone-number handle, for ATM); ref (as printed); bal (available balance or limit after
 *    it); date (stated in the text, YYYY-MM-DD, year 2026 when missing); cat (only for money OUT that is spend, autopay or emi: one of the
 *    starter categories, null for a person, an unknown shop, or nothing that fits).
 */

export type Cls = 'txn' | 'otp' | 'promo' | 'failed' | 'reminder' | 'balance' | 'info'
export type TxnKind = 'spend' | 'income' | 'refund' | 'selfTransfer' | 'cardBill' | 'atm' | 'emi' | 'autopay' | 'deposit'
export type InstGold = 'bank' | 'credit' | 'debit' | 'wallet'
export type ModeGold = 'upi' | 'credit' | 'debit' | 'netbanking' | 'wallet'
/** The starter categories (budget.ts STARTER_CATEGORIES). */
export type CatGold = 'Rent' | 'Food' | 'Groceries' | 'Transport' | 'Bills' | 'Health' | 'Shopping' | 'Travel' | 'Loan EMI' | 'Savings'

export interface TxnGold {
  cls: 'txn'
  dir: 'out' | 'in'
  kind: TxnKind
  amount: string | null
  last4: string | null
  inst: InstGold | null
  mode: ModeGold | null
  payee: string | string[] | null
  ref: string | null
  bal: string | null
  date: string | null
  cat: CatGold | null
}
export interface OtherGold {
  cls: Exclude<Cls, 'txn'>
}
export type Gold = TxnGold | OtherGold

export interface Case {
  id: string
  sender: string
  /** When the phone received it, local time 'YYYY-MM-DDTHH:MM'. Default CORPUS_AT. */
  at?: string
  body: string
  gold: Gold
}

export const CORPUS_AT = '2026-11-05T12:00'

const BLOCK_HDFC = 'Not You?\nCall 18002586161/SMS BLOCK UPI to 7308080808'

export const CASES: Case[] = [
  // ============================================================================================ HDFC Bank
  { id: 'hdfc-upi-sent-merchant', sender: 'JD-HDFCBK-S', at: '2026-11-05T13:02', body: `Sent Rs.349.00\nFrom HDFC Bank A/C *4821\nTo SWIGGY\nOn 05/11/26\nRef 431298765012\n${BLOCK_HDFC}`, gold: { cls: 'txn', dir: 'out', kind: 'spend', amount: '349.00', last4: '4821', inst: 'bank', mode: 'upi', payee: 'Swiggy', ref: '431298765012', bal: null, date: '2026-11-05', cat: 'Food' } },
  { id: 'hdfc-upi-sent-person', sender: 'JD-HDFCBK-S', body: `Sent Rs.2000.00\nFrom HDFC Bank A/C *4821\nTo RAVI KUMAR\nOn 05/11/26\nRef 431298765013\n${BLOCK_HDFC}`, gold: { cls: 'txn', dir: 'out', kind: 'spend', amount: '2000.00', last4: '4821', inst: 'bank', mode: 'upi', payee: 'Ravi Kumar', ref: '431298765013', bal: null, date: '2026-11-05', cat: null } },
  { id: 'hdfc-upi-vpa-old', sender: 'VM-HDFCBK', body: 'Rs.1,250.00 debited from a/c **4821 on 05-11-26 to VPA zomato.order@hdfcbank(UPI Ref No 431298765014). Not you? Call on 18002586161 to report', gold: { cls: 'txn', dir: 'out', kind: 'spend', amount: '1250.00', last4: '4821', inst: 'bank', mode: 'upi', payee: 'Zomato', ref: '431298765014', bal: null, date: '2026-11-05', cat: 'Food' } },
  { id: 'hdfc-upi-instamart', sender: 'JD-HDFCBK-S', body: `Sent Rs.612.00\nFrom HDFC Bank A/C *4821\nTo Swiggy Instamart\nOn 05/11/26\nRef 431298765024\n${BLOCK_HDFC}`, gold: { cls: 'txn', dir: 'out', kind: 'spend', amount: '612.00', last4: '4821', inst: 'bank', mode: 'upi', payee: 'Swiggy Instamart', ref: '431298765024', bal: null, date: '2026-11-05', cat: 'Groceries' } },
  { id: 'hdfc-upi-zerodha', sender: 'VM-HDFCBK', body: 'Rs.10,000.00 debited from a/c **4821 on 05-11-26 to VPA zerodha.broking@hdfcbank(UPI Ref No 431298765021). Not you? Call on 18002586161 to report', gold: { cls: 'txn', dir: 'out', kind: 'spend', amount: '10000.00', last4: '4821', inst: 'bank', mode: 'upi', payee: 'Zerodha', ref: '431298765021', bal: null, date: '2026-11-05', cat: 'Savings' } },
  { id: 'hdfc-upi-rent', sender: 'JD-HDFCBK-S', body: `Sent Rs.25000.00\nFrom HDFC Bank A/C *4821\nTo NOBROKER RENT\nOn 05/11/26\nRef 431298765022\n${BLOCK_HDFC}`, gold: { cls: 'txn', dir: 'out', kind: 'spend', amount: '25000.00', last4: '4821', inst: 'bank', mode: 'upi', payee: ['NoBroker', 'NoBroker Rent'], ref: '431298765022', bal: null, date: '2026-11-05', cat: 'Rent' } },
  { id: 'hdfc-upi-received', sender: 'VM-HDFCBK', body: 'Rs.500.00 credited to HDFC Bank A/c XX4821 on 05-11-26 by a/c linked to VPA priya.nair@okicici (UPI Ref No 431298765015).', gold: { cls: 'txn', dir: 'in', kind: 'income', amount: '500.00', last4: '4821', inst: 'bank', mode: 'upi', payee: 'Priya Nair', ref: '431298765015', bal: null, date: '2026-11-05', cat: null } },
  { id: 'hdfc-cc-spend-amazonpay', sender: 'VM-HDFCBK', body: 'Spent Rs.2,345.50 On HDFC Bank Card 7733 At AMAZON PAY INDIA PRIVATE LIMITED On 2026-11-05:14:22:10 Not You? To Block+Reissue Call 18002323232/SMS BLOCK CC 7733 to 7308080808', gold: { cls: 'txn', dir: 'out', kind: 'spend', amount: '2345.50', last4: '7733', inst: 'credit', mode: 'credit', payee: ['Amazon Pay', 'Amazon Pay India', 'Amazon'], ref: null, bal: null, date: '2026-11-05', cat: 'Shopping' } },
  { id: 'hdfc-cc-spend-bundl', sender: 'VM-HDFCBK', body: 'Spent Rs.612 On HDFC Bank Card 7733 At BUNDL TECHNOLOGIES On 2026-11-05:21:02:10 Not You? To Block+Reissue Call 18002323232/SMS BLOCK CC 7733 to 7308080808', gold: { cls: 'txn', dir: 'out', kind: 'spend', amount: '612', last4: '7733', inst: 'credit', mode: 'credit', payee: ['Swiggy', 'Bundl Technologies'], ref: null, bal: null, date: '2026-11-05', cat: 'Food' } },
  { id: 'hdfc-cc-upi-rupay', sender: 'JD-HDFCBK-S', body: 'Txn Rs.180.00\nOn HDFC Bank Card 7733\nAt bigbasket.rzp@icici by UPI 431298765016\nOn 05-11\nNot You?\nCall 18002323232/SMS BLOCK CC 7733 to 7308080808', gold: { cls: 'txn', dir: 'out', kind: 'spend', amount: '180.00', last4: '7733', inst: 'credit', mode: 'upi', payee: 'BigBasket', ref: '431298765016', bal: null, date: '2026-11-05', cat: 'Groceries' } },
  { id: 'hdfc-debit-card-pos', sender: 'VM-HDFCBK', body: 'Thank you for using your HDFC Bank Debit Card ending 3390 for Rs 812.00 at DMART AVENUE SUPERMARTS on 2026-11-05:18:40:02. Avl bal: Rs 23,410.55', gold: { cls: 'txn', dir: 'out', kind: 'spend', amount: '812.00', last4: '3390', inst: 'debit', mode: 'debit', payee: ['DMart', 'DMart Avenue Supermarts', 'Avenue Supermarts'], ref: null, bal: '23410.55', date: '2026-11-05', cat: 'Groceries' } },
  { id: 'hdfc-atm', sender: 'VM-HDFCBK', body: 'Rs.5000.00 withdrawn from A/c XX4821 at HDFC Bank ATM on 05-11-26 14:02:11. Avl Bal: Rs.18,410.55. Not you? Call 18002586161', gold: { cls: 'txn', dir: 'out', kind: 'atm', amount: '5000.00', last4: '4821', inst: 'bank', mode: 'debit', payee: null, ref: null, bal: '18410.55', date: '2026-11-05', cat: null } },
  { id: 'hdfc-imps-out', sender: 'VM-HDFCBK', body: 'IMPS: Rs 15,000.00 debited from A/c XX4821 on 05-11-26 to A/c XX9910 (IMPS Ref No. 531298765017). Avl Bal: Rs 3,410.55', gold: { cls: 'txn', dir: 'out', kind: 'spend', amount: '15000.00', last4: '4821', inst: 'bank', mode: 'netbanking', payee: null, ref: '531298765017', bal: '3410.55', date: '2026-11-05', cat: null } },
  { id: 'hdfc-neft-salary', sender: 'VM-HDFCBK', body: 'Update! INR 85,000.00 deposited in HDFC Bank A/c XX4821 on 05-NOV-26 for NEFT Cr-CITI0000004-ACME SOFTWARE PVT LTD-SALARY NOV-CITIN52026110500123.Avl bal INR 88,410.55. Cheque deposits in A/C are subject to clearing', gold: { cls: 'txn', dir: 'in', kind: 'income', amount: '85000.00', last4: '4821', inst: 'bank', mode: 'netbanking', payee: ['Acme Software', 'Acme Software Pvt Ltd'], ref: 'CITIN52026110500123', bal: '88410.55', date: '2026-11-05', cat: null } },
  { id: 'hdfc-ach-insurance', sender: 'VM-HDFCBK', body: 'Update! INR 2,150.00 debited from HDFC Bank XX4821 on 05-NOV-26. Info: ACH D- TP ACH ICICI PRU LIFE. Avl bal:INR 86,260.55', gold: { cls: 'txn', dir: 'out', kind: 'autopay', amount: '2150.00', last4: '4821', inst: 'bank', mode: 'netbanking', payee: ['ICICI Pru Life', 'ICICI Prudential Life'], ref: null, bal: '86260.55', date: '2026-11-05', cat: 'Bills' } },
  { id: 'hdfc-upi-mandate-spotify', sender: 'JD-HDFCBK-S', body: `UPI Mandate:\nSent Rs.149.00\nfrom HDFC Bank A/c 4821\nTo SPOTIFY INDIA\n05/11/26\nRef 431298765018\n${BLOCK_HDFC}`, gold: { cls: 'txn', dir: 'out', kind: 'autopay', amount: '149.00', last4: '4821', inst: 'bank', mode: 'upi', payee: ['Spotify', 'Spotify India'], ref: '431298765018', bal: null, date: '2026-11-05', cat: 'Bills' } },
  { id: 'hdfc-cc-autodebit-airtel', sender: 'VM-HDFCBK', body: 'Rs.599.00 auto-debited from your HDFC Bank Credit Card XX7733 for AIRTEL POSTPAID (SI) on 05-11-26.', gold: { cls: 'txn', dir: 'out', kind: 'autopay', amount: '599.00', last4: '7733', inst: 'credit', mode: 'credit', payee: ['Airtel', 'Airtel Postpaid'], ref: null, bal: null, date: '2026-11-05', cat: 'Bills' } },
  { id: 'hdfc-billdesk-bescom', sender: 'VM-HDFCBK', body: 'Rs.1,845.00 debited from a/c XX4821 on 05-11-26 for BESCOM bill payment via BillDesk. Ref 431298780001', gold: { cls: 'txn', dir: 'out', kind: 'spend', amount: '1845.00', last4: '4821', inst: 'bank', mode: 'netbanking', payee: 'BESCOM', ref: '431298780001', bal: null, date: '2026-11-05', cat: 'Bills' } },
  { id: 'hdfc-billdesk-lic', sender: 'VM-HDFCBK', body: 'Rs.12,400.00 debited from a/c XX4821 on 05-11-26 towards LIC PREMIUM via BillDesk. Ref 431298765023', gold: { cls: 'txn', dir: 'out', kind: 'spend', amount: '12400.00', last4: '4821', inst: 'bank', mode: 'netbanking', payee: ['LIC', 'LIC Premium'], ref: '431298765023', bal: null, date: '2026-11-05', cat: 'Bills' } },
  { id: 'hdfc-home-loan-emi', sender: 'VM-HDFCBK', body: 'Your Home Loan EMI of Rs.32,500.00 has been debited from A/c XX4821 on 05-11-26. Loan A/c XXXX5566. -HDFC Bank', gold: { cls: 'txn', dir: 'out', kind: 'emi', amount: '32500.00', last4: '4821', inst: 'bank', mode: null, payee: null, ref: null, bal: null, date: '2026-11-05', cat: 'Loan EMI' } },
  { id: 'hdfc-sip-nach', sender: 'VM-HDFCBK', body: 'Rs.5,000.00 debited from a/c XX4821 on 05-11-26 towards SIP in AXIS BLUECHIP FUND via NACH. Avl Bal Rs.61,260.55', gold: { cls: 'txn', dir: 'out', kind: 'autopay', amount: '5000.00', last4: '4821', inst: 'bank', mode: 'netbanking', payee: ['Axis Bluechip Fund', 'Axis Mutual Fund'], ref: null, bal: '61260.55', date: '2026-11-05', cat: 'Savings' } },
  { id: 'hdfc-cc-bill-from-account', sender: 'VM-HDFCBK', body: 'Rs.18,750.00 debited from a/c XX4821 on 05-11-26 towards HDFC Bank Credit Card XX7733 payment via NetBanking. Avl Bal Rs.67,510.55', gold: { cls: 'txn', dir: 'out', kind: 'cardBill', amount: '18750.00', last4: '4821', inst: 'bank', mode: 'netbanking', payee: null, ref: null, bal: '67510.55', date: '2026-11-05', cat: null } },
  { id: 'hdfc-cc-payment-received', sender: 'VM-HDFCBK', body: 'DEAR HDFCBANK CARDMEMBER, PAYMENT OF Rs. 18750.00 RECEIVED TOWARDS YOUR CREDIT CARD ENDING WITH 7733 ON 05-11-2026. YOUR AVAILABLE LIMIT IS Rs.1,81,250.00', gold: { cls: 'txn', dir: 'in', kind: 'cardBill', amount: '18750.00', last4: '7733', inst: 'credit', mode: null, payee: null, ref: null, bal: '181250.00', date: '2026-11-05', cat: null } },
  { id: 'hdfc-cc-refund', sender: 'VM-HDFCBK', body: 'Dear Customer, Rs.1,299.00 has been refunded to your HDFC Bank Credit Card ending 7733 by MYNTRA on 05-11-26.', gold: { cls: 'txn', dir: 'in', kind: 'refund', amount: '1299.00', last4: '7733', inst: 'credit', mode: 'credit', payee: 'Myntra', ref: null, bal: null, date: '2026-11-05', cat: null } },
  { id: 'hdfc-upi-reversal', sender: 'VM-HDFCBK', body: 'Rs.350.00 reversed to your A/c XX4821 for failed UPI txn Ref 431298765099 on 05-11-26. -HDFC Bank', gold: { cls: 'txn', dir: 'in', kind: 'refund', amount: '350.00', last4: '4821', inst: 'bank', mode: 'upi', payee: null, ref: '431298765099', bal: null, date: '2026-11-05', cat: null } },
  { id: 'hdfc-fd-closed', sender: 'VM-HDFCBK', body: 'Your FD XXXXXX9012 has been closed prematurely on 05-11-26. Rs.52,340.00 credited to your A/c XX4821. -HDFC Bank', gold: { cls: 'txn', dir: 'in', kind: 'deposit', amount: '52340.00', last4: '4821', inst: 'bank', mode: null, payee: null, ref: null, bal: null, date: '2026-11-05', cat: null } },
  { id: 'hdfc-delayed-metro', sender: 'JD-HDFCBK-S', at: '2026-11-06T08:10', body: `Sent Rs.92.00\nFrom HDFC Bank A/C *4821\nTo NAMMA METRO\nOn 05/11/26\nRef 431298765020\n${BLOCK_HDFC}`, gold: { cls: 'txn', dir: 'out', kind: 'spend', amount: '92.00', last4: '4821', inst: 'bank', mode: 'upi', payee: 'Namma Metro', ref: '431298765020', bal: null, date: '2026-11-05', cat: 'Transport' } },
  { id: 'hdfc-emandate-upcoming', sender: 'VM-HDFCBK', body: 'E-Mandate! Rs.649.00 will be deducted on 10/11/26, 00:00:00 For NETFLIX mandate UMN a1b2c3d4e5@hdfcbank Maintain Balance. Not you? Call 18002586161', gold: { cls: 'reminder' } },
  { id: 'hdfc-si-predebit', sender: 'VM-HDFCBK', body: 'Pre-debit notification: Rs.599.00 will be debited from your HDFC Bank Credit Card XX7733 on 08-11-26 for AIRTEL POSTPAID (SI). To cancel, visit hdfcbk.io/si', gold: { cls: 'reminder' } },
  { id: 'hdfc-cc-statement', sender: 'VM-HDFCBK', body: 'HDFC Bank Credit Card XX7733 Statement: Total Amt Due Rs.24,560.00; Min Amt Due Rs.1,230.00; Payment Due Date 25-NOV-26. Pay now: hdfcbk.io/a1b2', gold: { cls: 'reminder' } },
  { id: 'hdfc-otp-card', sender: 'AD-HDFCBK', body: 'OTP is 482913 for txn of INR 3,499.00 at FLIPKART on HDFC Bank card ending 7733. Valid till 14:31. Do not share OTP for security reasons', gold: { cls: 'otp' } },
  { id: 'hdfc-promo-pl', sender: 'VM-HDFCBK', body: 'Dear Customer, you are pre-approved for a Personal Loan of Rs 8,00,000 at attractive rates. Instant disbursal in your HDFC Bank A/c XX4821. Click hdfcbk.io/pl to apply. T&C', gold: { cls: 'promo' } },
  { id: 'hdfc-promo-upgrade', sender: 'VM-HDFCBK', body: 'Upgrade to HDFC Bank Regalia Gold Credit Card & get 5X reward points on dining. Apply now: hdfcbk.io/rg', gold: { cls: 'promo' } },
  { id: 'hdfc-balance', sender: 'VM-HDFCBK', body: 'Available balance in your HDFC Bank A/c XX4821 as on 05-11-2026 is INR 67,510.55. Download HDFC Bank MobileBanking app', gold: { cls: 'balance' } },
  { id: 'hdfc-declined-pin', sender: 'VM-HDFCBK', body: 'Txn of Rs.4,999.00 on HDFC Bank Card 7733 at CROMA was declined due to incorrect PIN. Not you? Call 18002323232', gold: { cls: 'failed' } },
  { id: 'hdfc-upi-failed', sender: 'VM-HDFCBK', body: 'Your UPI txn of Rs 350.00 to swiggystores@icici from A/c XX4821 has failed. Amount, if debited, will be credited back in 2 working days.', gold: { cls: 'failed' } },
  { id: 'hdfc-card-dispatched', sender: 'VM-HDFCBK', body: 'Your HDFC Bank Debit Card ending 3390 has been dispatched via Speed Post AWB EZ123456789IN. Track on indiapost.gov.in', gold: { cls: 'info' } },
  { id: 'hdfc-login-alert', sender: 'VM-HDFCBK', body: 'Login to HDFC Bank NetBanking on 05-11-26 at 10:15. Not you? Call 18002586161', gold: { cls: 'info' } },

  // ============================================================================================ SBI and SBI Card
  { id: 'sbi-upi-zepto', sender: 'AD-SBIUPI', body: 'Dear UPI user A/C X6612 debited by 250.0 on date 05Nov26 trf to ZEPTO Refno 431298766001. If not u? call 1800111109. -SBI', gold: { cls: 'txn', dir: 'out', kind: 'spend', amount: '250.00', last4: '6612', inst: 'bank', mode: 'upi', payee: 'Zepto', ref: '431298766001', bal: null, date: '2026-11-05', cat: 'Groceries' } },
  { id: 'sbi-upi-person', sender: 'AD-SBIUPI', body: 'Dear UPI user A/C X6612 debited by 1500.0 on date 05Nov26 trf to KIRAN JOSHI Refno 431298766002. If not u? call 1800111109. -SBI', gold: { cls: 'txn', dir: 'out', kind: 'spend', amount: '1500.00', last4: '6612', inst: 'bank', mode: 'upi', payee: 'Kiran Joshi', ref: '431298766002', bal: null, date: '2026-11-05', cat: null } },
  { id: 'sbi-upi-credit', sender: 'AD-SBIUPI', body: 'Dear SBI UPI User, ur A/cX6612 credited by Rs500 on 05Nov26 by (Ref no 431298766003)', gold: { cls: 'txn', dir: 'in', kind: 'income', amount: '500', last4: '6612', inst: 'bank', mode: 'upi', payee: null, ref: '431298766003', bal: null, date: '2026-11-05', cat: null } },
  { id: 'sbi-atm', sender: 'VM-ATMSBI', body: 'Dear Customer, Rs.3000 withdrawn at SBI ATM S1BW000123 from A/cX6612 on 05Nov26. Available Balance Rs.12450.75. If not withdrawn by you, forward this SMS to 7400165218/ SMS BLOCK6612 to 567676 or call 1800111109 -SBI', gold: { cls: 'txn', dir: 'out', kind: 'atm', amount: '3000', last4: '6612', inst: 'bank', mode: 'debit', payee: null, ref: null, bal: '12450.75', date: '2026-11-05', cat: null } },
  { id: 'sbi-cbs-transfer', sender: 'AX-CBSSBI-S', body: 'Your A/C XXXXX106612 Debited INR 2,000.00 on 05/11/26 -Transferred to ANIL MEHTA. Avl Balance INR 10,450.75-SBI', gold: { cls: 'txn', dir: 'out', kind: 'spend', amount: '2000.00', last4: '6612', inst: 'bank', mode: null, payee: 'Anil Mehta', ref: null, bal: '10450.75', date: '2026-11-05', cat: null } },
  { id: 'sbi-neft-credit', sender: 'AX-CBSSBI-S', body: 'Dear Customer, Your A/C XXXXX106612 has a credit by NEFT of Rs 25,000.00 on 05/11/26. Avl Bal Rs 35,450.75.-SBI', gold: { cls: 'txn', dir: 'in', kind: 'income', amount: '25000.00', last4: '6612', inst: 'bank', mode: 'netbanking', payee: null, ref: null, bal: '35450.75', date: '2026-11-05', cat: null } },
  { id: 'sbi-imps-pair', sender: 'VM-SBIINB', body: 'Your a/c no. XXXXXXXX6612 is debited for Rs.4000.00 on 05-11-2026 and a/c XXXXXXXX2201 credited (IMPS Ref no 531298766004). Call 18001234 for dispute -SBI', gold: { cls: 'txn', dir: 'out', kind: 'spend', amount: '4000.00', last4: '6612', inst: 'bank', mode: 'netbanking', payee: null, ref: '531298766004', bal: null, date: '2026-11-05', cat: null } },
  { id: 'sbi-td-open', sender: 'VM-SBIINB', body: 'Your Term Deposit A/c XXXXXXX987654 opened for Rs.50,000.00 on 05-11-26 by debit to A/c XXXXX106612. -SBI', gold: { cls: 'txn', dir: 'out', kind: 'deposit', amount: '50000.00', last4: '6612', inst: 'bank', mode: null, payee: null, ref: null, bal: null, date: '2026-11-05', cat: null } },
  { id: 'sbicard-dominos', sender: 'VM-SBICRD', body: 'Rs.1,299.00 spent on your SBI Credit Card ending with 5521 at DOMINOS PIZZA on 05/11/26. Trxn. not done by you? Report at https://sbicard.com/Dispute', gold: { cls: 'txn', dir: 'out', kind: 'spend', amount: '1299.00', last4: '5521', inst: 'credit', mode: 'credit', payee: ['Dominos', "Domino's", 'Dominos Pizza', "Domino's Pizza"], ref: null, bal: null, date: '2026-11-05', cat: 'Food' } },
  { id: 'sbicard-uber', sender: 'VM-SBICRD', body: 'Transaction of Rs.865.00 at UBER INDIA SYSTEMS on your SBI Credit Card ending 5521 on 05/11/26. Not you? Call 18601801290', gold: { cls: 'txn', dir: 'out', kind: 'spend', amount: '865.00', last4: '5521', inst: 'credit', mode: 'credit', payee: ['Uber', 'Uber India', 'Uber India Systems'], ref: null, bal: null, date: '2026-11-05', cat: 'Transport' } },
  { id: 'sbicard-statement', sender: 'VM-SBICRD', body: 'Your SBI Card statement for card ending 5521 is generated. Total Amt Due Rs.12,450.00. Min Amt Due Rs.620.00. Pay by 25-11-26. Pay via YONO SBI Card', gold: { cls: 'reminder' } },
  { id: 'sbicard-otp', sender: 'VM-SBICRD', body: 'OTP is 739104 for your transaction of Rs 2,349.00 at Flipkart on SBI Card ending 5521. Valid for 3 mins. Do not share with anyone -SBI Card', gold: { cls: 'otp' } },
  { id: 'sbicard-reward', sender: 'VM-SBICRD', body: 'You have earned 250 reward points on your spends of Rs 5,000 on your SBI Card. Redeem now on sbicard.com', gold: { cls: 'promo' } },
  { id: 'sbi-yono-loan', sender: 'VM-SBIPSG', body: 'Get instant Pre-approved Personal Loan up to Rs 20 lakh on YONO SBI. No paperwork. Apply now: https://sbi.co.in/yono', gold: { cls: 'promo' } },
  { id: 'sbi-balance', sender: 'AX-CBSSBI-S', body: 'Dear Customer, Available Bal in A/c X6612 is INR 10,450.75 as on 05-11-2026 18:00. -SBI', gold: { cls: 'balance' } },
  { id: 'sbi-kyc', sender: 'VM-SBIINB', body: 'Dear Customer, update your KYC by 30-11-2026 to continue uninterrupted services. Visit your nearest branch. -SBI', gold: { cls: 'info' } },

  // ============================================================================================ ICICI Bank
  { id: 'icici-upi-blinkit', sender: 'AX-ICICIB', body: 'ICICI Bank Acct XX908 debited for Rs 420.00 on 05-Nov-26; BLINKIT credited. UPI:431298767001. Call 18002662 for dispute. SMS BLOCK 908 to 9215676766.', gold: { cls: 'txn', dir: 'out', kind: 'spend', amount: '420.00', last4: '908', inst: 'bank', mode: 'upi', payee: 'Blinkit', ref: '431298767001', bal: null, date: '2026-11-05', cat: 'Groceries' } },
  { id: 'icici-upi-person', sender: 'AX-ICICIB', body: 'ICICI Bank Acct XX908 debited for Rs 3,000.00 on 05-Nov-26; MEERA IYER credited. UPI:431298767002. Call 18002662 for dispute. SMS BLOCK 908 to 9215676766.', gold: { cls: 'txn', dir: 'out', kind: 'spend', amount: '3000.00', last4: '908', inst: 'bank', mode: 'upi', payee: 'Meera Iyer', ref: '431298767002', bal: null, date: '2026-11-05', cat: null } },
  { id: 'icici-upi-credit', sender: 'JD-ICICIT-S', body: 'Dear Customer, Acct XX908 is credited with Rs 1,200.00 on 05-Nov-26 from ROHIT VERMA. UPI:431298767003-ICICI Bank.', gold: { cls: 'txn', dir: 'in', kind: 'income', amount: '1200.00', last4: '908', inst: 'bank', mode: 'upi', payee: 'Rohit Verma', ref: '431298767003', bal: null, date: '2026-11-05', cat: null } },
  { id: 'icici-cc-makemytrip', sender: 'VM-ICICIB', body: 'INR 1,849.00 spent using ICICI Bank Card XX4410 on 05-Nov-26 on MAKEMYTRIP. Avl Limit: INR 2,48,151.00. If not you, call 1800 2662/SMS BLOCK 4410 to 9215676766', gold: { cls: 'txn', dir: 'out', kind: 'spend', amount: '1849.00', last4: '4410', inst: 'credit', mode: 'credit', payee: 'MakeMyTrip', ref: null, bal: '248151.00', date: '2026-11-05', cat: 'Travel' } },
  { id: 'icici-cc-zomato-ltd', sender: 'VM-ICICIB', body: 'INR 1,045.00 spent using ICICI Bank Card XX4410 on 05-Nov-26 on ZOMATO LTD. Avl Limit: INR 2,47,106.00. If not you, call 1800 2662/SMS BLOCK 4410 to 9215676766', gold: { cls: 'txn', dir: 'out', kind: 'spend', amount: '1045.00', last4: '4410', inst: 'credit', mode: 'credit', payee: ['Zomato', 'Zomato Ltd'], ref: null, bal: '247106.00', date: '2026-11-05', cat: 'Food' } },
  { id: 'icici-cc-old-nykaa', sender: 'VM-ICICIB', body: 'Your ICICI Bank Credit Card XX4410 has been used for a transaction of INR 2,999.00 on Nov 05, 2026 at 14:22:10. Info: NYKAA E RETAIL. The Available Credit Limit on your card is INR 2,45,152.00', gold: { cls: 'txn', dir: 'out', kind: 'spend', amount: '2999.00', last4: '4410', inst: 'credit', mode: 'credit', payee: ['Nykaa', 'Nykaa E Retail'], ref: null, bal: '245152.00', date: '2026-11-05', cat: 'Shopping' } },
  { id: 'icici-cc-amazon', sender: 'VM-ICICIB', body: 'INR 3,499.00 spent using ICICI Bank Card XX9002 on 05-Nov-26 on Amazon. Avl Limit: INR 96,501.00. If not you, call 1800 2662/SMS BLOCK 9002 to 9215676766', gold: { cls: 'txn', dir: 'out', kind: 'spend', amount: '3499.00', last4: '9002', inst: 'credit', mode: 'credit', payee: 'Amazon', ref: null, bal: '96501.00', date: '2026-11-05', cat: 'Shopping' } },
  { id: 'icici-debit-apollo', sender: 'VM-ICICIB', body: 'Your ICICI Bank Debit Card XX5150 has been used for INR 640.00 at APOLLO PHARMACY on 05-Nov-26. Avl Bal INR 15,320.00. Not you? Call 18002662', gold: { cls: 'txn', dir: 'out', kind: 'spend', amount: '640.00', last4: '5150', inst: 'debit', mode: 'debit', payee: 'Apollo Pharmacy', ref: null, bal: '15320.00', date: '2026-11-05', cat: 'Health' } },
  { id: 'icici-atm', sender: 'VM-ICICIB', body: 'ICICI Bank Acct XX908 debited with INR 2,000.00 on 05-Nov-26 at ATM. Avl Bal INR 13,320.00. Not you? Call 18002662', gold: { cls: 'txn', dir: 'out', kind: 'atm', amount: '2000.00', last4: '908', inst: 'bank', mode: 'debit', payee: null, ref: null, bal: '13320.00', date: '2026-11-05', cat: null } },
  { id: 'icici-autopay-hotstar', sender: 'VM-ICICIB', body: 'Your ICICI Bank Acct XX908 has been debited with INR 499.00 on 05-Nov-26 towards AutoPay for JIOHOTSTAR. Avl Bal INR 12,821.00', gold: { cls: 'txn', dir: 'out', kind: 'autopay', amount: '499.00', last4: '908', inst: 'bank', mode: null, payee: ['JioHotstar', 'Jio Hotstar', 'Hotstar'], ref: null, bal: '12821.00', date: '2026-11-05', cat: 'Bills' } },
  { id: 'icici-cc-payment-received', sender: 'VM-ICICIB', body: 'Dear Customer, Payment of INR 12,000.00 has been received on your ICICI Bank Credit Card Account 4xxx4410 on 05-Nov-26. Thank you.', gold: { cls: 'txn', dir: 'in', kind: 'cardBill', amount: '12000.00', last4: '4410', inst: 'credit', mode: null, payee: null, ref: null, bal: null, date: '2026-11-05', cat: null } },
  { id: 'icici-cc-reversal', sender: 'VM-ICICIB', body: 'Dear Customer, INR 2,999.00 has been reversed to your ICICI Bank Credit Card XX4410 on 05-Nov-26 for the transaction at NYKAA E RETAIL.', gold: { cls: 'txn', dir: 'in', kind: 'refund', amount: '2999.00', last4: '4410', inst: 'credit', mode: 'credit', payee: ['Nykaa', 'Nykaa E Retail'], ref: null, bal: null, date: '2026-11-05', cat: null } },
  { id: 'icici-cc-statement', sender: 'VM-ICICIB', body: 'ICICI Bank Credit Card XX4410 Statement: Total Amount Due INR 15,640.00; Minimum Amount Due INR 790.00; Due Date 25-Nov-26.', gold: { cls: 'reminder' } },
  { id: 'icici-cc-declined', sender: 'VM-ICICIB', body: 'Transaction of INR 15,000.00 at CROMA on your ICICI Bank Credit Card XX4410 was declined due to insufficient credit limit.', gold: { cls: 'failed' } },
  { id: 'icici-mandate-created', sender: 'VM-ICICIB', body: 'You have successfully created a UPI AutoPay mandate of Rs 149.00 for SPOTIFY on your ICICI Bank Acct XX908. First debit on 15-11-2026.', gold: { cls: 'reminder' } },
  { id: 'icici-collect-request', sender: 'VM-ICICIB', body: 'ICICI Bank: VIJAY S has requested Rs 450.00 via UPI. Pay/Decline using iMobile. Never approve requests from unknown people.', gold: { cls: 'reminder' } },
  { id: 'icici-limit-offer', sender: 'VM-ICICIB', body: 'Good news! Your ICICI Bank Credit Card XX4410 is eligible for a credit limit increase to INR 3,50,000. Reply YES to 5676766.', gold: { cls: 'promo' } },
  { id: 'icici-balance', sender: 'VM-ICICIB', body: 'ICICI Bank: Avl Bal in Acct XX908 is INR 12,821.00 as on 05-Nov-26. Download iMobile Pay.', gold: { cls: 'balance' } },
  { id: 'icici-otp-pay', sender: 'VM-ICICIB', body: 'Use 228190 as one time password (OTP) to complete your payment of Rs 849 at Zomato. Valid for 10 mins. -ICICI Bank', gold: { cls: 'otp' } },

  // ============================================================================================ Axis Bank
  { id: 'axis-upi-p2m-rapido', sender: 'AX-AXISBK', body: 'INR 189.00 debited\nA/c no. XX2207\n05-11-26, 09:12:44\nUPI/P2M/431298768001/RAPIDO\nNot you? SMS BLOCKUPI Cust ID to 919951860002\nAxis Bank', gold: { cls: 'txn', dir: 'out', kind: 'spend', amount: '189.00', last4: '2207', inst: 'bank', mode: 'upi', payee: 'Rapido', ref: '431298768001', bal: null, date: '2026-11-05', cat: 'Transport' } },
  { id: 'axis-upi-p2a-person', sender: 'AX-AXISBK', body: 'INR 750.00 debited\nA/c no. XX2207\n05-11-26, 20:31:05\nUPI/P2A/431298768002/NEHA GUPTA\nNot you? SMS BLOCKUPI Cust ID to 919951860002\nAxis Bank', gold: { cls: 'txn', dir: 'out', kind: 'spend', amount: '750.00', last4: '2207', inst: 'bank', mode: 'upi', payee: 'Neha Gupta', ref: '431298768002', bal: null, date: '2026-11-05', cat: null } },
  { id: 'axis-upi-tataplay', sender: 'AX-AXISBK', body: 'INR 399.00 debited\nA/c no. XX2207\n05-11-26, 08:00:01\nUPI/P2M/431298768010/TATA PLAY LIMITED\nNot you? SMS BLOCKUPI Cust ID to 919951860002\nAxis Bank', gold: { cls: 'txn', dir: 'out', kind: 'spend', amount: '399.00', last4: '2207', inst: 'bank', mode: 'upi', payee: ['Tata Play', 'Tata Play Limited'], ref: '431298768010', bal: null, date: '2026-11-05', cat: 'Bills' } },
  { id: 'axis-upi-credit', sender: 'AX-AXISBK', body: 'INR 5,000.00 credited\nA/c no. XX2207\n05-11-26, 11:02:13 IST\nUPI/P2A/431298768003/DEEPAK PATIL\nAxis Bank', gold: { cls: 'txn', dir: 'in', kind: 'income', amount: '5000.00', last4: '2207', inst: 'bank', mode: 'upi', payee: 'Deepak Patil', ref: '431298768003', bal: null, date: '2026-11-05', cat: null } },
  { id: 'axis-cc-starbucks', sender: 'JM-AXISBK-S', body: 'Spent INR 1,140\nAxis Bank Card no. XX8364\n05-11-26 13:45:10 IST\nSTARBUCKS COFFEE\nAvl Limit: INR 1,78,860\nNot you? SMS BLOCK 8364 to 919951860002', gold: { cls: 'txn', dir: 'out', kind: 'spend', amount: '1140', last4: '8364', inst: 'credit', mode: 'credit', payee: ['Starbucks', 'Starbucks Coffee'], ref: null, bal: '178860', date: '2026-11-05', cat: 'Food' } },
  { id: 'axis-cc-bookmyshow', sender: 'JM-AXISBK-S', body: 'Spent INR 2,310.00 Axis Bank Card no. XX8364 05-11-26 19:02:11 IST BOOKMYSHOW Avl Limit: INR 1,76,550 Not you? SMS BLOCK 8364 to 919951860002', gold: { cls: 'txn', dir: 'out', kind: 'spend', amount: '2310.00', last4: '8364', inst: 'credit', mode: 'credit', payee: 'BookMyShow', ref: null, bal: '176550', date: '2026-11-05', cat: null } },
  { id: 'axis-cc-bigbasket-entity', sender: 'JM-AXISBK-S', body: 'Spent INR 2,199 Axis Bank Card no. XX8364 05-11-26 16:20:10 IST INNOVATIVE RETAIL CONCEPTS Avl Limit: INR 1,74,351 Not you? SMS BLOCK 8364 to 919951860002', gold: { cls: 'txn', dir: 'out', kind: 'spend', amount: '2199', last4: '8364', inst: 'credit', mode: 'credit', payee: ['BigBasket', 'Innovative Retail Concepts'], ref: null, bal: '174351', date: '2026-11-05', cat: 'Groceries' } },
  { id: 'axis-cc-fuel', sender: 'JM-AXISBK-S', body: 'Spent INR 1,000 Axis Bank Card no. XX8364 05-11-26 09:40:22 IST INDIAN OIL CORPORATI Avl Limit: INR 1,73,351 Not you? SMS BLOCK 8364 to 919951860002', gold: { cls: 'txn', dir: 'out', kind: 'spend', amount: '1000', last4: '8364', inst: 'credit', mode: 'credit', payee: ['Indian Oil', 'Indian Oil Corporati', 'Indian Oil Corporation'], ref: null, bal: '173351', date: '2026-11-05', cat: 'Transport' } },
  { id: 'axis-neft-out', sender: 'AX-AXISBK', body: 'INR 12,000.00 debited from A/c no. XX2207 on 05-11-26 at 10:15:00 IST. NEFT/AXISP00412345678/LAKSHMI MENON. Avl Bal: INR 31,240.50', gold: { cls: 'txn', dir: 'out', kind: 'spend', amount: '12000.00', last4: '2207', inst: 'bank', mode: 'netbanking', payee: 'Lakshmi Menon', ref: 'AXISP00412345678', bal: '31240.50', date: '2026-11-05', cat: null } },
  { id: 'axis-nach-bajaj', sender: 'AX-AXISBK', body: 'INR 3,400.00 debited from A/c no. XX2207 on 05-11-26 for ACH-DR/BAJAJ FINANCE LTD/EMI. Avl Bal: INR 27,840.50', gold: { cls: 'txn', dir: 'out', kind: 'emi', amount: '3400.00', last4: '2207', inst: 'bank', mode: 'netbanking', payee: ['Bajaj Finance', 'Bajaj Finance Ltd'], ref: null, bal: '27840.50', date: '2026-11-05', cat: 'Loan EMI' } },
  { id: 'axis-atm', sender: 'AX-AXISBK', body: 'INR 10,000.00 withdrawn from A/c no. XX2207 at ATM AXIS0123 on 05-11-26 21:14:02 IST. Avl Bal: INR 17,840.50', gold: { cls: 'txn', dir: 'out', kind: 'atm', amount: '10000.00', last4: '2207', inst: 'bank', mode: 'debit', payee: null, ref: null, bal: '17840.50', date: '2026-11-05', cat: null } },
  { id: 'axis-cc-due', sender: 'AX-AXISBK', body: 'Payment of INR 9,870 is due on your Axis Bank Credit Card no. XX8364 on 25-11-26. Minimum amount due: INR 495. Pay now via Axis Mobile. Ignore if paid.', gold: { cls: 'reminder' } },
  { id: 'axis-flexi-emi-promo', sender: 'AX-AXISBK', body: 'Convert your transaction of INR 24,999 into easy monthly EMIs with tenure up to 24 months with FLEXI EMI on your Axis Bank Credit Card. Convert now. *T&Cs.', gold: { cls: 'promo' } },
  { id: 'axis-upi-unsuccessful', sender: 'AX-AXISBK', body: 'UPI transaction of Rs 780.00 to swiggystores@icici from A/c XX2207 is unsuccessful. Amount will be reversed if debited. -Axis Bank', gold: { cls: 'failed' } },
  { id: 'axis-otp-pin', sender: 'AX-AXISBK', body: 'Dear Customer, 591034 is your OTP for UPI PIN reset. Do not share. -Axis Bank', gold: { cls: 'otp' } },

  // ============================================================================================ Kotak Mahindra Bank
  { id: 'kotak-upi-zomato', sender: 'VK-KOTAKB', body: 'Sent Rs.640.00 from Kotak Bank AC X3318 to zomato.order@hdfcbank on 05-11-26.UPI Ref 431298769001. Not you, kotak.com/fraud', gold: { cls: 'txn', dir: 'out', kind: 'spend', amount: '640.00', last4: '3318', inst: 'bank', mode: 'upi', payee: 'Zomato', ref: '431298769001', bal: null, date: '2026-11-05', cat: 'Food' } },
  { id: 'kotak-upi-qr', sender: 'VK-KOTAKB', body: 'Sent Rs.40.00 from Kotak Bank AC X3318 to paytmqr281005050101lk3n7tq@paytm on 05-11-26.UPI Ref 431298769002. Not you, kotak.com/fraud', gold: { cls: 'txn', dir: 'out', kind: 'spend', amount: '40.00', last4: '3318', inst: 'bank', mode: 'upi', payee: null, ref: '431298769002', bal: null, date: '2026-11-05', cat: null } },
  { id: 'kotak-upi-received', sender: 'VK-KOTAKB', body: 'Received Rs.2,500.00 in your Kotak Bank AC X3318 from sunita.rao@oksbi on 05-11-26.UPI Ref:431298769003.', gold: { cls: 'txn', dir: 'in', kind: 'income', amount: '2500.00', last4: '3318', inst: 'bank', mode: 'upi', payee: 'Sunita Rao', ref: '431298769003', bal: null, date: '2026-11-05', cat: null } },
  { id: 'kotak-cc-flipkart', sender: 'VM-KOTAKB-S', body: 'Rs.1,520.00 spent on Kotak Credit Card x7720 at FLIPKART on 05/11/2026. Avl limit Rs.68,480.00. Not you? Call 18602662666', gold: { cls: 'txn', dir: 'out', kind: 'spend', amount: '1520.00', last4: '7720', inst: 'credit', mode: 'credit', payee: 'Flipkart', ref: null, bal: '68480.00', date: '2026-11-05', cat: 'Shopping' } },
  { id: 'kotak-cc-ola-entity', sender: 'VM-KOTAKB-S', body: 'Rs.412.00 spent on Kotak Credit Card x7720 at ANI TECHNOLOGIES PVT LTD on 05/11/2026. Avl limit Rs.68,068.00. Not you? Call 18602662666', gold: { cls: 'txn', dir: 'out', kind: 'spend', amount: '412.00', last4: '7720', inst: 'credit', mode: 'credit', payee: ['Ola', 'Ani Technologies'], ref: null, bal: '68068.00', date: '2026-11-05', cat: 'Transport' } },
  { id: 'kotak-nach-cult', sender: 'VK-KOTAKB', body: 'Your Kotak Bank a/c X3318 is debited for Rs.1,999.00 on 05-11-26 towards NACH-DR CULTFIT. Avl bal Rs.22,190.40', gold: { cls: 'txn', dir: 'out', kind: 'autopay', amount: '1999.00', last4: '3318', inst: 'bank', mode: 'netbanking', payee: ['Cultfit', 'Cult.fit', 'Cult Fit'], ref: null, bal: '22190.40', date: '2026-11-05', cat: 'Health' } },
  { id: 'kotak-imps-own', sender: 'VK-KOTAKB', body: 'Rs.20,000.00 transferred from Kotak Bank AC X3318 to your own A/c XX9045 via IMPS on 05-11-26. IMPS Ref 531298769004.', gold: { cls: 'txn', dir: 'out', kind: 'selfTransfer', amount: '20000.00', last4: '3318', inst: 'bank', mode: 'netbanking', payee: null, ref: '531298769004', bal: null, date: '2026-11-05', cat: null } },
  { id: 'kotak-loan-offer', sender: 'VK-KOTAKB', body: 'Kotak Bank: Pre-approved personal loan of Rs.5,00,000 is waiting for you at 10.99% p.a. Get it in 3 clicks on Kotak811 app. T&C apply', gold: { cls: 'promo' } },
  { id: 'kotak-otp', sender: 'VK-KOTAKB', body: 'Your OTP for transaction of Rs.1,520.00 at FLIPKART on Kotak Credit Card x7720 is 583920. Do not share it with anyone. -Kotak Bank', gold: { cls: 'otp' } },

  // ============================================================================================ IDFC FIRST Bank
  { id: 'idfc-upi-jio', sender: 'VK-IDFCFB', body: 'Your A/C XXXXXXX8873 has been debited with INR 799.00 on 05/11/2026 14:22. UPI txn ref 431298770001 to jio.recharge@sbi. If not you, call 18004194332 - IDFC FIRST Bank', gold: { cls: 'txn', dir: 'out', kind: 'spend', amount: '799.00', last4: '8873', inst: 'bank', mode: 'upi', payee: 'Jio', ref: '431298770001', bal: null, date: '2026-11-05', cat: 'Bills' } },
  { id: 'idfc-cc-irctc', sender: 'BP-IDFCFB', body: 'INR 2,640.00 spent on your IDFC FIRST Bank Credit Card ending XX6104 at IRCTC on 05 NOV 2026 at 02:22 PM. Available limit: INR 1,47,360.00', gold: { cls: 'txn', dir: 'out', kind: 'spend', amount: '2640.00', last4: '6104', inst: 'credit', mode: 'credit', payee: 'IRCTC', ref: null, bal: '147360.00', date: '2026-11-05', cat: 'Travel' } },
  { id: 'idfc-imps-credit', sender: 'VK-IDFCFB', body: 'Your IDFC FIRST Bank A/C XXXXXXX8873 is credited with INR 10,000.00 on 05/11/2026 by IMPS from ARJUN REDDY. IMPS Ref No 531298770002', gold: { cls: 'txn', dir: 'in', kind: 'income', amount: '10000.00', last4: '8873', inst: 'bank', mode: 'netbanking', payee: 'Arjun Reddy', ref: '531298770002', bal: null, date: '2026-11-05', cat: null } },
  { id: 'idfc-emi-debited', sender: 'VK-IDFCFB', body: 'Dear Customer, EMI of INR 6,420.00 for loan account XXXX7741 has been debited from your A/C XXXXXXX8873 on 05/11/2026. -IDFC FIRST Bank', gold: { cls: 'txn', dir: 'out', kind: 'emi', amount: '6420.00', last4: '8873', inst: 'bank', mode: null, payee: null, ref: null, bal: null, date: '2026-11-05', cat: 'Loan EMI' } },
  { id: 'idfc-emi-due', sender: 'VK-IDFCFB', body: 'Dear Customer, EMI of Rs 6,420 for your IDFC FIRST Bank Loan A/c XXXX7741 is due on 10-11-2026. Please maintain sufficient balance.', gold: { cls: 'reminder' } },

  // ============================================================================================ Yes Bank
  { id: 'yes-upi-chaipoint', sender: 'VM-YESBNK', body: 'INR 300.00 debited from A/c XXXXXXXX7702 on 05-NOV-2026 14:22:10 thru UPI/431298771001/CHAI POINT. Avl Bal INR 9,120.00 - YES BANK', gold: { cls: 'txn', dir: 'out', kind: 'spend', amount: '300.00', last4: '7702', inst: 'bank', mode: 'upi', payee: 'Chai Point', ref: '431298771001', bal: '9120.00', date: '2026-11-05', cat: 'Food' } },
  { id: 'yes-cc-decathlon', sender: 'VM-YESBNK', body: 'INR 4,800.00 spent on YES BANK Credit Card XX3391 at DECATHLON SPORTS on 05-11-2026 14:22:10. Avl Lmt INR 95,200.00.', gold: { cls: 'txn', dir: 'out', kind: 'spend', amount: '4800.00', last4: '3391', inst: 'credit', mode: 'credit', payee: ['Decathlon', 'Decathlon Sports'], ref: null, bal: '95200.00', date: '2026-11-05', cat: 'Shopping' } },
  { id: 'yes-rtgs', sender: 'VM-YESBNK', body: 'RTGS of INR 2,50,000.00 debited from A/c XXXXXXXX7702 on 05-11-2026 to SHREE BUILDERS. UTR YESBR52026110500012345. Avl Bal INR 41,120.00 - YES BANK', gold: { cls: 'txn', dir: 'out', kind: 'spend', amount: '250000.00', last4: '7702', inst: 'bank', mode: 'netbanking', payee: 'Shree Builders', ref: 'YESBR52026110500012345', bal: '41120.00', date: '2026-11-05', cat: null } },
  { id: 'yes-interest', sender: 'VM-YESBNK', body: 'Interest of INR 312.40 credited to your YES BANK A/c XXXXXXXX7702 for the period ending 31-10-2026. Avl Bal INR 41,432.40', gold: { cls: 'txn', dir: 'in', kind: 'income', amount: '312.40', last4: '7702', inst: 'bank', mode: null, payee: null, ref: null, bal: '41432.40', date: null, cat: null } },

  // ============================================================================================ Bank of Baroda
  { id: 'bob-upi-dr-cr', sender: 'VM-BOBTXN', body: 'Rs.500.00 Dr. from A/c XXXXXX4431 and Cr. to swiggystores@icici. Ref:431298772001. AvlBal:Rs10200.50(05-11-2026 14:22:10) - Bank of Baroda', gold: { cls: 'txn', dir: 'out', kind: 'spend', amount: '500.00', last4: '4431', inst: 'bank', mode: 'upi', payee: 'Swiggy', ref: '431298772001', bal: '10200.50', date: '2026-11-05', cat: 'Food' } },
  { id: 'bob-upi-credited', sender: 'VM-BOBTXN', body: 'Rs.1500 Credited to A/c ...4431 thru UPI/431298772002 by pooja.singh@okhdfcbank. Total Bal:Rs.11700.50CR. Avlbl Amt:Rs.11700.50(05-11-2026 18:02:11) - Bank of Baroda', gold: { cls: 'txn', dir: 'in', kind: 'income', amount: '1500', last4: '4431', inst: 'bank', mode: 'upi', payee: 'Pooja Singh', ref: '431298772002', bal: '11700.50', date: '2026-11-05', cat: null } },
  { id: 'bob-atm', sender: 'VM-BOBTXN', body: 'Rs.2000 withdrawn from A/c ...4431 at BOB ATM on 05-11-2026 19:30. Avl Bal Rs.9700.50 - Bank of Baroda', gold: { cls: 'txn', dir: 'out', kind: 'atm', amount: '2000', last4: '4431', inst: 'bank', mode: 'debit', payee: null, ref: null, bal: '9700.50', date: '2026-11-05', cat: null } },
  { id: 'bob-self', sender: 'VM-BOBSMS', body: 'Rs.10000.00 debited from A/c XXXXXX4431 on 05-11-26 to SELF a/c XX5678 via IMPS Ref No 531298772003. -BOB', gold: { cls: 'txn', dir: 'out', kind: 'selfTransfer', amount: '10000.00', last4: '4431', inst: 'bank', mode: 'netbanking', payee: null, ref: '531298772003', bal: null, date: '2026-11-05', cat: null } },

  // ============================================================================================ Punjab National Bank
  { id: 'pnb-upi-noname', sender: 'VM-PNBSMS', body: 'A/c XX9087 debited INR 1,180.00 Dt 05-11-26 14:22:10 thru UPI:431298773001. Bal INR 8,820.00 Not u?Fwd this SMS to 9264092640 to block UPI.Download PNB ONE-PNB', gold: { cls: 'txn', dir: 'out', kind: 'spend', amount: '1180.00', last4: '9087', inst: 'bank', mode: 'upi', payee: null, ref: '431298773001', bal: '8820.00', date: '2026-11-05', cat: null } },
  { id: 'pnb-upi-credit', sender: 'VM-PNBSMS', body: 'Your A/c XX9087 is credited INR 2,000.00 on 05-11-26 by UPI from FARHAN ALI. Ref 431298773002. Bal INR 10,820.00 -PNB', gold: { cls: 'txn', dir: 'in', kind: 'income', amount: '2000.00', last4: '9087', inst: 'bank', mode: 'upi', payee: 'Farhan Ali', ref: '431298773002', bal: '10820.00', date: '2026-11-05', cat: null } },
  { id: 'pnb-low-balance', sender: 'VM-PNBSMS', body: 'Dear Customer, balance in your A/c XX9087 is below Rs.1,000. Please maintain minimum balance to avoid charges. -PNB', gold: { cls: 'balance' } },

  // ============================================================================================ AU Small Finance Bank
  { id: 'au-upi-uber', sender: 'VM-AUBANK', body: 'Dear Customer, INR 245.00 has been debited from your AU account XXXX6631 on 05-11-2026 for UPI txn to uber.india@axisbank. UPI Ref 431298774001. Bal: INR 14,755.00', gold: { cls: 'txn', dir: 'out', kind: 'spend', amount: '245.00', last4: '6631', inst: 'bank', mode: 'upi', payee: 'Uber', ref: '431298774001', bal: '14755.00', date: '2026-11-05', cat: 'Transport' } },
  { id: 'au-cc-netflix', sender: 'VM-AUBANK', body: 'Rs.999.00 spent on AU Bank Credit Card XX2045 at NETFLIX.COM on 05-11-2026. Avl Limit: Rs.49,001.00', gold: { cls: 'txn', dir: 'out', kind: 'spend', amount: '999.00', last4: '2045', inst: 'credit', mode: 'credit', payee: ['Netflix', 'Netflix.com'], ref: null, bal: '49001.00', date: '2026-11-05', cat: 'Bills' } },
  { id: 'au-debit-declined', sender: 'VM-AUBANK', body: 'Your transaction of Rs.12,000 on AU Bank Debit Card XX1189 at RELIANCE DIGITAL was declined due to insufficient balance.', gold: { cls: 'failed' } },

  // ============================================================================================ IndusInd Bank
  { id: 'indus-upi-pharmeasy', sender: 'VM-INDUSB', body: 'Your A/C 2XXXXXX4510 is debited by INR 560.00 towards UPI/431298775001/PHARMEASY on 05/11/2026. Avl bal INR 20,440.00. Not you? Call 18602677777 - IndusInd Bank', gold: { cls: 'txn', dir: 'out', kind: 'spend', amount: '560.00', last4: '4510', inst: 'bank', mode: 'upi', payee: 'PharmEasy', ref: '431298775001', bal: '20440.00', date: '2026-11-05', cat: 'Health' } },
  { id: 'indus-cc-indigo', sender: 'VM-INDUSB', body: 'INR 3,120.00 spent on IndusInd Bank Credit Card XX7781 at INDIGO AIRLINES on 05-11-2026 14:22. Avl Limit: INR 1,96,880.00', gold: { cls: 'txn', dir: 'out', kind: 'spend', amount: '3120.00', last4: '7781', inst: 'credit', mode: 'credit', payee: ['IndiGo', 'Indigo Airlines'], ref: null, bal: '196880.00', date: '2026-11-05', cat: 'Travel' } },
  { id: 'indus-cc-cashback', sender: 'VM-INDUSB', body: 'Cashback of INR 150.00 has been credited to your IndusInd Bank Credit Card XX7781 on 05-11-2026.', gold: { cls: 'txn', dir: 'in', kind: 'refund', amount: '150.00', last4: '7781', inst: 'credit', mode: 'credit', payee: null, ref: null, bal: null, date: '2026-11-05', cat: null } },

  // ============================================================================================ Federal Bank
  { id: 'fed-upi-ola', sender: 'VM-FEDBNK', body: 'Rs 330.00 debited from your A/c XX3002 using UPI on 05-11-2026 14:22:10 to VPA olacabs@ybl - (UPI Ref No 431298776001)-Federal Bank', gold: { cls: 'txn', dir: 'out', kind: 'spend', amount: '330.00', last4: '3002', inst: 'bank', mode: 'upi', payee: ['Ola', 'Ola Cabs'], ref: '431298776001', bal: null, date: '2026-11-05', cat: 'Transport' } },
  { id: 'fed-upi-credit', sender: 'VM-FEDBNK', body: 'Rs 750.00 credited to your A/c XX3002 via UPI from VPA gurpreet.kaur@okaxis on 05-11-2026 18:10:41 (UPI Ref No 431298776002)-Federal Bank', gold: { cls: 'txn', dir: 'in', kind: 'income', amount: '750.00', last4: '3002', inst: 'bank', mode: 'upi', payee: 'Gurpreet Kaur', ref: '431298776002', bal: null, date: '2026-11-05', cat: null } },
  { id: 'fed-debit-medplus', sender: 'VM-FEDBNK', body: 'You have made a purchase of Rs 1,450.00 on Federal Bank Debit Card XX6620 at MEDPLUS on 05-11-26. Avl Bal Rs 18,550.00', gold: { cls: 'txn', dir: 'out', kind: 'spend', amount: '1450.00', last4: '6620', inst: 'debit', mode: 'debit', payee: 'MedPlus', ref: null, bal: '18550.00', date: '2026-11-05', cat: 'Health' } },

  // ============================================================================================ RBL Bank
  { id: 'rbl-cc-tatacliq', sender: 'BP-RBLCRD-S', body: 'INR 5,093.07 spent at TATA CLIQ on RBL Bank credit card (2655) on 05-11-2026. AVL limit- INR 4,25,300.31. Not you? Call 022-62327777', gold: { cls: 'txn', dir: 'out', kind: 'spend', amount: '5093.07', last4: '2655', inst: 'credit', mode: 'credit', payee: ['Tata CLiQ', 'Tata Cliq'], ref: null, bal: '425300.31', date: '2026-11-05', cat: 'Shopping' } },
  { id: 'rbl-cc-statement', sender: 'BP-RBLCRD-S', body: 'Your RBL Bank Credit Card (2655) statement is ready. Total due: INR 18,450.00. Min due: INR 925.00. Due date: 25-11-2026.', gold: { cls: 'reminder' } },

  // ============================================================================================ OneCard and Amex
  { id: 'onecard-blinkit', sender: 'VM-ONECRD', body: 'Rs. 1,180.00 spent on your OneCard Credit Card ending 4477 at BLINKIT on 05-11-2026 21:10. Avl limit: Rs. 98,820.00', gold: { cls: 'txn', dir: 'out', kind: 'spend', amount: '1180.00', last4: '4477', inst: 'credit', mode: 'credit', payee: 'Blinkit', ref: null, bal: '98820.00', date: '2026-11-05', cat: 'Groceries' } },
  { id: 'onecard-upi-rapido', sender: 'VM-ONECRD', body: "You've paid Rs.85.00 to rapido.bike@ptys from your OneCard (Credit Card ending 4477) using UPI on 05-11-2026. Ref No: 431298778001", gold: { cls: 'txn', dir: 'out', kind: 'spend', amount: '85.00', last4: '4477', inst: 'credit', mode: 'upi', payee: 'Rapido', ref: '431298778001', bal: null, date: '2026-11-05', cat: 'Transport' } },
  { id: 'onecard-refund', sender: 'VM-ONECRD', body: 'Refund of Rs. 1,180.00 from BLINKIT has been credited to your OneCard Credit Card ending 4477 on 05-11-2026.', gold: { cls: 'txn', dir: 'in', kind: 'refund', amount: '1180.00', last4: '4477', inst: 'credit', mode: 'credit', payee: 'Blinkit', ref: null, bal: null, date: '2026-11-05', cat: null } },
  { id: 'amex-taj', sender: 'VM-AMEXIN', body: "Alert: You've spent INR 6,250.00 on your AMEX card ** 41005 at TAJ HOTELS on 5 November 2026 at 10:15 PM IST. Call 18004190691 if this was not made by you.", gold: { cls: 'txn', dir: 'out', kind: 'spend', amount: '6250.00', last4: '1005', inst: 'credit', mode: 'credit', payee: ['Taj Hotels', 'Taj'], ref: null, bal: null, date: '2026-11-05', cat: 'Travel' } },
  { id: 'amex-usd', sender: 'VM-AMEXIN', body: "Alert: You've spent USD 20.00 on your AMEX card ** 41005 at OPENAI on 5 November 2026 at 10:15 PM IST.", gold: { cls: 'txn', dir: 'out', kind: 'spend', amount: null, last4: '1005', inst: 'credit', mode: 'credit', payee: 'OpenAI', ref: null, bal: null, date: '2026-11-05', cat: null } },

  // ============================================================================================ Wallets: Paytm, Amazon Pay
  { id: 'paytm-wallet-pay', sender: 'VM-PAYTMB', body: 'Paid Rs.120 to Chai Point from Paytm Wallet. Txn ID: 431298779001. Updated Wallet Balance: Rs.380', gold: { cls: 'txn', dir: 'out', kind: 'spend', amount: '120', last4: null, inst: 'wallet', mode: 'wallet', payee: 'Chai Point', ref: '431298779001', bal: '380', date: null, cat: 'Food' } },
  { id: 'paytm-ppb-kirana', sender: 'VM-PAYTMB', body: 'Paid Rs.250 to Sharma Kirana Store from Paytm Payments Bank A/c XX7719. UPI Ref 431298779002', gold: { cls: 'txn', dir: 'out', kind: 'spend', amount: '250', last4: '7719', inst: 'bank', mode: 'upi', payee: 'Sharma Kirana Store', ref: '431298779002', bal: null, date: null, cat: 'Groceries' } },
  { id: 'paytm-ppb-msedcl', sender: 'VM-PAYTMB', body: 'Paid Rs.2,310 to MSEDCL from Paytm Payments Bank A/c XX7719. UPI Ref 431298779005', gold: { cls: 'txn', dir: 'out', kind: 'spend', amount: '2310', last4: '7719', inst: 'bank', mode: 'upi', payee: 'MSEDCL', ref: '431298779005', bal: null, date: null, cat: 'Bills' } },
  { id: 'paytm-wallet-topup', sender: 'VM-PAYTMB', body: 'Rs.500 added to your Paytm Wallet from HDFC Bank A/c XX4821. Updated Wallet Balance: Rs.880', gold: { cls: 'txn', dir: 'out', kind: 'selfTransfer', amount: '500', last4: '4821', inst: 'bank', mode: null, payee: null, ref: null, bal: '880', date: null, cat: null } },
  { id: 'amazonpay-balance-swiggy', sender: 'VM-AMAZON', body: 'You have paid Rs.349.00 to Swiggy using Amazon Pay balance. Txn ID: AP431298779003. Updated balance: Rs.1,151.00', gold: { cls: 'txn', dir: 'out', kind: 'spend', amount: '349.00', last4: null, inst: 'wallet', mode: 'wallet', payee: 'Swiggy', ref: 'AP431298779003', bal: '1151.00', date: null, cat: 'Food' } },
  { id: 'amazonpay-upi-croma', sender: 'VM-AMAZON', body: 'Payment of Rs.499.00 to Croma via Amazon Pay UPI from your ICICI Bank A/c XX908 is successful. UPI Ref No 431298779004.', gold: { cls: 'txn', dir: 'out', kind: 'spend', amount: '499.00', last4: '908', inst: 'bank', mode: 'upi', payee: 'Croma', ref: '431298779004', bal: null, date: null, cat: 'Shopping' } },
  { id: 'amazonpay-cashback', sender: 'VM-AMAZON', body: 'Cashback of Rs.50 has been added to your Amazon Pay balance for your recent payment.', gold: { cls: 'txn', dir: 'in', kind: 'refund', amount: '50', last4: null, inst: 'wallet', mode: null, payee: null, ref: null, bal: null, date: null, cat: null } },
  { id: 'icici-fastag', sender: 'VM-ICICIB', body: 'Dear Customer, Rs 250 has been deducted from your ICICI Bank FASTag for KA01AB1234 at NH48 Toll Plaza on 05-11-2026. Avl bal Rs 750.', gold: { cls: 'txn', dir: 'out', kind: 'spend', amount: '250', last4: null, inst: 'wallet', mode: null, payee: ['NH48 Toll Plaza', 'Toll Plaza'], ref: null, bal: '750', date: '2026-11-05', cat: 'Transport' } },
  { id: 'paytm-promo', sender: 'VM-PAYTMB', body: 'Recharge with Paytm and get cashback up to Rs.100. Offer valid till 10 Nov. T&C. paytm.me/abc', gold: { cls: 'promo' } },

  // ============================================================================================ more non-transactions
  { id: 'promo-term-insurance', sender: 'VM-ICICIB', body: 'Secure your family with a term plan of Rs 1 Cr cover at just Rs 490/month from ICICI Pru. Call 18002660 or visit iciciprulife.com', gold: { cls: 'promo' } },
  { id: 'reminder-bajaj-emi', sender: 'VM-BAJAJF', body: 'Your Bajaj Finance EMI of Rs.3,400 is due on 05-11-2026. Ensure sufficient balance in your bank account.', gold: { cls: 'reminder' } },
]

/**
 * Pairs of messages and whether they are ONE payment told twice (merge) or two real payments (keep apart). `at` matters: a bank's
 * alert and a second message about the same payment usually arrive within minutes.
 */
export interface DupPair {
  id: string
  same: boolean
  a: { sender: string; body: string; at: string }
  b: { sender: string; body: string; at: string }
}

export const DUP_PAIRS: DupPair[] = [
  {
    id: 'sbi-switch-and-cbs', same: true,
    a: { sender: 'AD-SBIUPI', at: '2026-11-05T14:02', body: 'Dear UPI user A/C X6612 debited by 250.0 on date 05Nov26 trf to ZEPTO Refno 431298766101. If not u? call 1800111109. -SBI' },
    b: { sender: 'AX-CBSSBI-S', at: '2026-11-05T14:03', body: 'Your A/C XXXXX106612 Debited INR 250.00 on 05/11/26 -Transferred to KIRANAKART TECHNOLOGIES. Avl Balance INR 10,200.75-SBI' },
  },
  {
    id: 'bank-alert-and-app-legal-name', same: true,
    a: { sender: 'VM-HDFCBK', at: '2026-11-05T20:10', body: 'Rs.349.00 debited from HDFC Bank A/c XX4821 on 05-11-26 to VPA swiggystores@icici (UPI Ref No 431298765131). Not you? Call 18002586161' },
    b: { sender: 'VM-PAYTMB', at: '2026-11-05T20:11', body: 'You paid Rs.349.00 to Bundl Technologies Pvt Ltd using UPI.' },
  },
  {
    id: 'kotak-and-app-zomato', same: true,
    a: { sender: 'VK-KOTAKB', at: '2026-11-05T13:30', body: 'Sent Rs.640.00 from Kotak Bank AC X3318 to zomato.order@hdfcbank on 05-11-26.UPI Ref 431298769110. Not you, kotak.com/fraud' },
    b: { sender: 'VM-AMAZON', at: '2026-11-05T13:31', body: 'Payment of Rs 640.00 to ZOMATO LTD via UPI is successful.' },
  },
  {
    id: 'same-text-either-side-of-midnight', same: true,
    a: { sender: 'JD-HDFCBK-S', at: '2026-11-05T23:59', body: `Sent Rs.92.00\nFrom HDFC Bank A/C *4821\nTo NAMMA METRO\nOn 05/11/26\nRef 431298765133\n${BLOCK_HDFC}` },
    b: { sender: 'JD-HDFCBK-S', at: '2026-11-06T00:01', body: `Sent Rs.92.00\nFrom HDFC Bank A/C *4821\nTo NAMMA METRO\nOn 05/11/26\nRef 431298765133\n${BLOCK_HDFC}` },
  },
  {
    id: 'bank-without-payee-and-app-with-payee', same: true,
    a: { sender: 'VM-HDFCBK', at: '2026-11-05T09:15', body: 'Rs.250.00 debited from HDFC Bank A/c XX4821 on 05-11-26. UPI Ref 431298765134' },
    b: { sender: 'VM-PAYTMB', at: '2026-11-05T09:15', body: 'Paid Rs 250 to Chai Point via UPI' },
  },
  {
    id: 'two-coffees-same-card-hours-apart', same: false,
    a: { sender: 'JM-AXISBK-S', at: '2026-11-05T09:10', body: 'Spent INR 350 Axis Bank Card no. XX8364 05-11-26 09:10:00 IST STARBUCKS Avl Limit: INR 1,78,000 Not you? SMS BLOCK 8364 to 919951860002' },
    b: { sender: 'JM-AXISBK-S', at: '2026-11-05T16:40', body: 'Spent INR 350 Axis Bank Card no. XX8364 05-11-26 16:40:00 IST STARBUCKS Avl Limit: INR 1,77,650 Not you? SMS BLOCK 8364 to 919951860002' },
  },
  {
    id: 'two-teas-different-refs', same: false,
    a: { sender: 'VM-HDFCBK', at: '2026-11-05T10:00', body: 'Rs.20.00 debited from a/c **4821 on 05-11-26 to VPA q123456789@ybl(UPI Ref No 431298765141). Not you? Call on 18002586161 to report' },
    b: { sender: 'VM-HDFCBK', at: '2026-11-05T10:02', body: 'Rs.20.00 debited from a/c **4821 on 05-11-26 to VPA q123456789@ybl(UPI Ref No 431298765142). Not you? Call on 18002586161 to report' },
  },
  {
    id: 'same-shop-morning-and-evening-no-refs', same: false,
    a: { sender: 'VM-ICICIB', at: '2026-11-05T08:05', body: 'INR 120.00 spent using ICICI Bank Card XX4410 on 05-Nov-26 on CHAI POINT. Avl Limit: INR 2,48,000.00. If not you, call 1800 2662' },
    b: { sender: 'VM-ICICIB', at: '2026-11-05T18:30', body: 'INR 120.00 spent using ICICI Bank Card XX4410 on 05-Nov-26 on CHAI POINT. Avl Limit: INR 2,47,880.00. If not you, call 1800 2662' },
  },
  {
    id: 'same-amount-two-days-apart', same: false,
    a: { sender: 'JD-HDFCBK-S', at: '2026-11-03T13:00', body: `Sent Rs.349.00\nFrom HDFC Bank A/C *4821\nTo SWIGGY\nOn 03/11/26\nRef 431298765151\n${BLOCK_HDFC}` },
    b: { sender: 'JD-HDFCBK-S', at: '2026-11-05T13:00', body: `Sent Rs.349.00\nFrom HDFC Bank A/C *4821\nTo SWIGGY\nOn 05/11/26\nRef 431298765152\n${BLOCK_HDFC}` },
  },
  {
    id: 'same-amount-different-shops-same-hour', same: false,
    a: { sender: 'VM-KOTAKB-S', at: '2026-11-05T19:00', body: 'Rs.500.00 spent on Kotak Credit Card x7720 at DMART on 05/11/2026. Avl limit Rs.68,000.00.' },
    b: { sender: 'VM-HDFCBK', at: '2026-11-05T19:20', body: 'Spent Rs.500.00 On HDFC Bank Card 7733 At PVR CINEMAS On 2026-11-05:19:20:00 Not You? Call 18002323232' },
  },
]

import { dayKey, instrumentFitsMode, MAX_AMOUNT, type BudgetData, type InstrumentKind, type PayInstrument, type PaymentModeId } from './budget'
import { D } from '../engine/decimal'
import { maskText, shapeOf } from './maskText'
import { isIgnored, senderKey, type IgnoreRule } from './smsIgnore'
import { accountTails, DEPOSIT_KINDS, hasDeposit, natureOf, ownFromText, stripDeposit, type Direction, type Nature, type OwnContext, type OwnKind, type OwnRead } from './ownMoney'
import { payeeKey, sameName } from './payeeKey'
import { collapse, samePayment, TWIN_WINDOW_MS } from './dupes'
import { merchantAtStart, merchantFor, type StarterCat } from './merchants'
import { legacyParts } from './smsLegacy'

/**
 * Reads ONE bank text message into a possible expense. Everything here runs on the phone; nothing is sent anywhere
 * and the message text is never stored (only a short fingerprint, see `fingerprint`).
 *
 * It fails closed: when the amount, or whether money went out, is not certain, the message is NOT turned into an
 * expense. It comes back as a reason ("credit", "unsure"...) so the review screen can say it was skipped.
 * Bank texts change format without notice, so a wrong guess is worse than a skipped message.
 */

export type SmsKind = 'spend' | 'cardBill'
/**
 * What kind of money movement a message is about. Words only: a 'spend' to a person is still 'spend'. Money in is never offered as an
 * expense (only own money in is listed, apart), so 'income' and 'refund' are data for the review list, never an entry.
 */
export type TxnKind = 'spend' | 'income' | 'refund' | 'selfTransfer' | 'cardBill' | 'atm' | 'emi' | 'autopay' | 'deposit'
export const TXN_KINDS: readonly TxnKind[] = ['spend', 'income', 'refund', 'selfTransfer', 'cardBill', 'atm', 'emi', 'autopay', 'deposit']
export const isTxnKind = (v: unknown): v is TxnKind => typeof v === 'string' && (TXN_KINDS as readonly string[]).includes(v)
/** Why a payment has no payee: it was paid to a QR code id or a phone-number UPI handle, which name nobody. */
export type Unnamed = 'qr' | 'phone'
export const isUnnamed = (v: unknown): v is Unnamed => v === 'qr' || v === 'phone'
export type SkipReason = 'otp' | 'credit' | 'no-amount' | 'not-a-payment' | 'unsure'

export interface ParsedSms {
  ok: true
  kind: SmsKind
  amount: string
  /** Last 3 or 4 digits of the card or account named in the message. */
  last4: string | null
  merchant: string
  mode: PaymentModeId | null
  /** What the named last digits belong to: a credit card, a debit card or a bank account. Null when the text does not say. */
  source: InstrumentKind | null
  bank: string | null
  ref: string | null
  /** 'out' = money left the account (every parseSms result); 'in' = money came in (only from readSms, and only for own money). Absent = 'out'. */
  direction?: Direction
  /** The message names a deposit account (FD, TD, RD, MOD...). Those digits are never read as a card or account. */
  deposit?: true
  /** The other account named in the message (last 4), when it names two. Used to spot a transfer between your own accounts. */
  other?: string
  /** What the words alone say about own money (ownMoney.ownFromText). Not final: `readSms` decides with what the app knows. */
  own?: OwnRead
  /** Set by `readSms`. */
  nature?: Nature
  ownKind?: OwnKind
  ownWhy?: string
  /** The kind of money movement (see TxnKind). */
  txn?: TxnKind
  /** The available balance or credit limit the message gives after the payment (plain decimal). Read, never stored. */
  balance?: string
  /** The date the message says the payment happened: 'YYYY-MM-DD', or '--MM-DD' when the text gives no year (see `entryDay`). */
  day?: string
  /** Set when there is no payee because the text names only a QR code id or a phone-number handle. */
  unnamed?: Unnamed
  /** The reference, card digits and payee as the reader before Round 43 read them: only for `legacyFingerprint`. */
  legacy?: { ref: string | null; last4: string | null; merchant: string }
}
export interface SkippedSms {
  ok: false
  reason: SkipReason
}

const BANKS: [RegExp, string][] = [
  [/hdfc/i, 'HDFC Bank'], [/icici/i, 'ICICI Bank'], [/\bsbi|sbm|sbicrd/i, 'State Bank of India'], [/axis|axb/i, 'Axis Bank'],
  [/kotak|kmb/i, 'Kotak Mahindra Bank'], [/yes ?b|yesbnk/i, 'Yes Bank'], [/idfc/i, 'IDFC First Bank'], [/indus/i, 'IndusInd Bank'],
  [/\bpnb/i, 'Punjab National Bank'], [/\bbob|barodamp/i, 'Bank of Baroda'], [/canara/i, 'Canara Bank'], [/union/i, 'Union Bank of India'],
  [/federal|fedbnk/i, 'Federal Bank'], [/\brbl/i, 'RBL Bank'], [/au ?bank|aubank/i, 'AU Small Finance Bank'], [/standard chartered|scbank|stanc/i, 'Standard Chartered'],
  [/amex|american express/i, 'American Express'], [/paytm|pytm/i, 'Paytm Payments Bank'], [/idbi/i, 'IDBI Bank'],
]

/** Money went out. Also "Txn Rs.180" (HDFC RuPay on UPI), "Thank you for using your Debit Card ... for Rs" and BoB's "Rs.500.00 Dr.". */
const DEBIT = /\b(debited|debit|spent|paid|sent|purchase|purchased|withdrawn|withdrawal|charged|deducted|txn of|transaction of|payment of|transferred from|for using|has been used|(?:is )?used (?:for|at)(?=\s*(?:rs\.?|inr|₹))|txn(?=\s*(?:rs\.?|inr|₹)))\b|(?:rs\.?|inr|₹)\s*[\d,]+(?:\.\d{1,2})?\s*dr\b/i
const CREDIT = /\b(credited|received|deposited|refund(?:ed)?|reversed|reversal|cashback|credit by|has a credit)\b/i
const REFUNDISH = /\b(refund(?:ed)?|reversed|reversal|cashback)\b/i
const OTP = /\b(otp|one[- ]?time password|verification code|cvv|pin)\b/i
/** A real one-time-code message: the code itself is in the text ("OTP for ... is 123456", "123456 is your OTP"). A debit alert that only warns "never share OTP" has no code. */
const OTP_CODE = /\b(?:otp|one[- ]?time password|verification code)\b[^\n]{0,60}?\bis\s*:?\s*\d{4,8}\b|\b\d{4,8}\s+is\s+(?:your|the)\s+(?:otp|one[- ]?time password|verification code)\b/i
const STRONG_DEBIT = /\b(debited|spent|withdrawn|sent|paid)\b/i
/** "Payment of Rs 500 received on your credit card": a payment INTO the card, so not spending. */
const RECEIPT = /\b(?:payment|amount)\b.{0,40}?\breceived\b|\breceived (?:your |a )?payment\b|\bthank you for (?:the |your )?payment\b|\bcredited to your (?:credit )?(?:card|account|a\/c)\b/i
const PROMO = /\b(offer|apply now|pre-?approved|click|congratulations|limited time|win |reward points|download|convert|flexi emi|into easy|t&cs?|about to|expir\w*|bonus cash|redeem)\b|https?:\/\//i
/** Not a payment that already happened: reminders, scheduled debits, failed or declined payments, money requests. */
const NOT_DONE = /\b(will be (?:debited|deducted|charged|auto)|to be (?:debited|deducted)|is due|are due|due (?:on|by|date)|scheduled|upcoming|reminder|failed|declined|unsuccessful|not successful|could not be|cancell?ed|requested? (?:money|payment)|collect request|has requested|pending|rejected|failure|not processed|(?:will )?not be (?:debited|deducted|charged)|not (?:been )?(?:debited|deducted|charged)|(?:created|registered|set up) (?:an? )?(?:e-?)?(?:mandate|autopay|auto-pay|standing instruction)|first (?:debit|payment) (?:on|date)|minimum (?:amount )?due|total (?:amount )?due|returned unpaid|bounced|dishonou?red|insufficient (?:funds|balance)|limit (?:has been |is |was )?(?:changed|set|updated|increased|reduced|modified))\b/i
/** The part of a message after these words is advice or a helpline, never the payee. */
const TAIL = /\b(not you|if not|if this was not|to block|sms block|to report|to dispute|to stop|call \d|call us|for any|click|avl\b|available (?:bal|limit)|bal(?:ance)?:)/i
const CARD_BILL = /\b(for (?:your |an? )?(?:[\w]+ ){0,4}credit card|credit card (?:(?:no\.? )?[x*•]*\d+ )?(?:bill|payment|outstanding)|cc (?:bill|payment)|card bill|towards (?:your )?(?:credit )?card|billdesk.*card|cred club)\b/i

/** "Rs.1,250.00", "INR 450", "₹99". Amounts after "avail/bal/limit" are balances, not the payment. */
const MONEY = /(?:rs\.?|inr|₹)\s*([\d,]+(?:\.\d{1,2})?)/gi
const BAL_IS = /\b(?:avl|avail\w*)\.?\s*bal\w*\s+(?:in|of|for)\b[^.;]{0,50}\bis\s*$/i
const BALANCE_WORDS = /(avl|avail\w*|bal\w*|limit|outstanding|total due|min(?:imum)? due)[\s:.a-z/]{0,14}$/i

function amountOf(text: string): string | null {
  for (const m of text.matchAll(MONEY)) {
    const before = text.slice(Math.max(0, (m.index ?? 0) - 24), m.index ?? 0)
    if (BALANCE_WORDS.test(before)) continue
    // "Avl Bal in Kotak Bank AC X2211 is Rs.23,450.00 after debit of Rs.1,215.00": the balance comes first, further from its label.
    if (BAL_IS.test(text.slice(Math.max(0, (m.index ?? 0) - 70), m.index ?? 0))) continue
    const a = clean(m[1] ?? '')
    if (a) return a
  }
  // SBI style: "debited by 250.0" with no currency sign.
  const bare = /\b(?:debited|credited)\s+(?:by|for|with)\s+([\d,]+(?:\.\d{1,2})?)\b/i.exec(text)
  return bare ? clean(bare[1] ?? '') : null
}

/** Digits with commas removed, trailing ".0" tidied, and held to the same limits as a typed amount. */
function clean(raw: string): string | null {
  const t = raw.replace(/,/g, '').replace(/\.$/, '')
  if (!/^\d{1,9}(\.\d{1,2})?$/.test(t)) return null
  const v = new D(t)
  if (v.isZero() || v.gt(MAX_AMOUNT)) return null
  return t.includes('.') ? v.toFixed(2) : v.toFixed(0)
}

// ---------------------------------------------------------------- balance, date, reference

/**
 * The balance or credit limit left after the payment: "Avl Bal: Rs 23,410.55", "Avl Limit: INR 2,48,151", "AvlBal:Rs10200.50",
 * "Updated Wallet Balance: Rs.380", "YOUR AVAILABLE LIMIT IS Rs.1,81,250". A total or minimum DUE is never a balance.
 */
const BALANCE = /\b(?:avl\.?|avlbl|avail(?:able)?|updated|total)?\s*(?:wallet\s+)?(?:credit\s+)?(?:bal(?:ance)?|lmt|limit|lim)\b(?:\s+(?:on your card|is|amt))*\s*[:.\-]*\s*(?:rs\.?|inr|₹)\s*([\d,]+(?:\.\d{1,2})?)|\bavlbl\s+amt\s*[:.\-]*\s*(?:rs\.?|inr|₹)\s*([\d,]+(?:\.\d{1,2})?)|\b(?:avl|avail\w*)\.?\s*bal\w*\s+(?:in|of|for)\b[^.;]{0,50}?\bis\s*(?:rs\.?|inr|₹)\s*([\d,]+(?:\.\d{1,2})?)/gi

export function balanceOf(text: string): string | null {
  let first: string | null = null
  for (const m of text.matchAll(BALANCE)) {
    const v = clean(m[1] ?? m[2] ?? m[3] ?? '')
    if (!v) continue
    if (/^(?:avl|avail|updated)/i.test(m[0].trim())) return v
    first ??= v
  }
  return first
}

const MONTHS = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec']
const MON = String.raw`(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\.?`
const year = (y: string): number => (y.length === 2 ? 2000 + Number(y) : Number(y))
const DATES: [RegExp, (m: RegExpMatchArray) => [number | null, number, number]][] = [
  [/\b(20\d{2})-(\d{2})-(\d{2})\b/g, (m) => [Number(m[1]), Number(m[2]), Number(m[3])]],
  // "(2026:11:05 08:12:44)" (Bank of Baroda): year, month, day with colons, then a time
  [/\b(20\d{2}):(\d{2}):(\d{2})(?=\s+\d{1,2}:\d{2})/g, (m) => [Number(m[1]), Number(m[2]), Number(m[3])]],
  [/\b(\d{1,2})[-/](\d{1,2})[-/](\d{4}|\d{2})\b/g, (m) => [year(m[3]!), Number(m[2]), Number(m[1])]],
  [new RegExp(String.raw`\b(\d{1,2})[-/ ]?${MON}[-/ ,]*(\d{4}|\d{2})?\b`, 'gi'), (m) => [m[3] ? year(m[3]) : null, MONTHS.indexOf(m[2]!.toLowerCase()) + 1, Number(m[1])]],
  [new RegExp(String.raw`\b${MON}\s+(\d{1,2}),?\s+(\d{4})\b`, 'gi'), (m) => [Number(m[3]), MONTHS.indexOf(m[1]!.toLowerCase()) + 1, Number(m[2])]],
  [/\bon\s+(\d{1,2})[-/](\d{1,2})(?![-/\d])/gi, (m) => [null, Number(m[2]), Number(m[1])]],
]
/** A date after these words is a due date, a period end or a validity, not the day of the payment. */
const NOT_THE_DAY = /(?:ending|period|till|valid|upto|up to|due|by|before|from|between|expir\w*|statement)\s*(?:date|on|of)?\s*[:\-]?\s*$/i

/** The day the payment happened, as the text says it: 'YYYY-MM-DD', or '--MM-DD' with no year. Null when no valid date is given. */
export function dayIn(text: string): string | null {
  const found: { at: number; day: string }[] = []
  for (const [re, part] of DATES) {
    for (const m of text.matchAll(re)) {
      const [y, mo, d] = part(m)
      if (mo < 1 || mo > 12 || d < 1 || d > 31) continue
      if (y !== null && (y < 2000 || y > 2099 || new Date(Date.UTC(y, mo - 1, d)).getUTCDate() !== d)) continue
      if (NOT_THE_DAY.test(text.slice(Math.max(0, (m.index ?? 0) - 24), m.index ?? 0))) continue
      const md = `${String(mo).padStart(2, '0')}-${String(d).padStart(2, '0')}`
      found.push({ at: m.index ?? 0, day: y === null ? `--${md}` : `${y}-${md}` })
    }
  }
  found.sort((a, b) => a.at - b.at)
  return found[0]?.day ?? null
}

/**
 * The day an entry gets: the day the text gives (a message can arrive the next morning), when it is at most 10 days before the day the
 * phone received it and not after it by more than a day (a clock or time-zone slip). Otherwise the day it was received.
 */
export function entryDay(p: Pick<ParsedSms, 'day'>, received: Date): string {
  const got = dayKey(received)
  if (!p.day) return got
  let day = p.day
  if (day.startsWith('--')) {
    day = `${received.getFullYear()}${day.slice(1)}`
    if (dayNum(day) > dayNum(got) + 1) day = `${received.getFullYear() - 1}${p.day.slice(1)}`
  }
  const diff = dayNum(got) - dayNum(day)
  return diff >= -1 && diff <= 10 ? day : got
}

/**
 * The reference number: UPI Ref / RRN, IMPS ref, NEFT or RTGS UTR, Txn ID, letters allowed ("AXISP00412345678"). Read only to tell two
 * messages about one payment apart (see refKeyOf); never stored. A helpline or "SMS BLOCK" number at the end is not a reference.
 */
const REF_LABEL = /\b(?:ref(?:erence)?(?:\s*(?:no|number|id))?\.?|rrn|utr(?:\s*no\.?)?|upi(?:\s*(?:txn\s*)?ref(?:\s*no\.?)?)?|txn\s*id|transaction\s*id)\s*[:.\-/]?\s*([A-Z]{0,8}\d[A-Z0-9]{7,})\b/i
const NARRATION_REF = [
  /\b(?:neft|imps|rtgs)\s*\/\s*([A-Z0-9]{10,24})\s*\//i,
  /\bneft\s*(?:cr|dr)?-[A-Z]{4}0[A-Z0-9]{6}-[^-]{2,60}-(?:[^-]{1,40}-)?([A-Z0-9]{12,24})\b/i,
]
export function refOf(plain: string): string | null {
  for (const re of NARRATION_REF) { const m = re.exec(plain); if (m?.[1] && /\d{6,}/.test(m[1])) return m[1] }
  const m = REF_LABEL.exec(plain)
  if (m?.[1] && (m[1].match(/\d/g) ?? []).length >= 6) return m[1]
  const cut = TAIL.exec(plain)
  const head = cut ? plain.slice(0, cut.index) : plain
  return /(?:^|[^\d+])(\d{12})(?!\d)/.exec(head)?.[1] ?? null
}

// ---------------------------------------------------------------- kind

const ATM = /\batm\b|\bcash withdraw/i
const EMI = /\bemi\b(?!s)|\bloan\b[^.]{0,40}\b(?:debited|deducted|recovered)\b/i
const AUTOPAY = /\b(?:e-?nach|nach|ach|ecs|e-?mandate|upi mandate|mandate|auto-?pay|auto-?debit(?:ed)?|standing instruction|si|sip)\b/i

/** The kind of a payment OUT, from what the reader already knows and the words. */
function outKind(text: string, p: Pick<ParsedSms, 'kind' | 'mode' | 'nature' | 'ownKind' | 'own'>): TxnKind {
  if (p.kind === 'cardBill') return 'cardBill'
  const own = p.nature === 'ownMoney' ? p.ownKind : p.own?.ownKind
  if (own === 'selfTransfer') return 'selfTransfer'
  if (own === 'cardBill') return 'cardBill'
  if (own) return 'deposit'
  if (ATM.test(text) && p.mode !== 'upi' && /\b(?:withdrawn|withdrawal|debited|cash)\b/i.test(text)) return 'atm'
  if (EMI.test(text)) return 'emi'
  if (AUTOPAY.test(text)) return 'autopay'
  return 'spend'
}

// ---------------------------------------------------------------- payee

/** A UPI handle that names no one: a QR code id, an aggregator's terminal, a bare number. */
const QR_HANDLE = /^(?:paytmqr|bharatpe|q\d{5,}|qr|upiqr|mab\.|paytm[.-]?\d|gpay-?\d|stk|ombk\.|bhim\d|\w*\d{6,}\w*$)/i

/**
 * A readable payee from a UPI handle: a known company ("swiggystores@icici" is Swiggy), a person ("priya.nair@okicici" is Priya Nair), or
 * nothing for a QR code or phone number (`unnamed` says which).
 */
export function handleName(handle: string): { name: string; unnamed?: Unnamed } {
  const local = (handle.split('@')[0] ?? '').toLowerCase()
  if (/^\+?[\d.\-]{10,14}$/.test(local)) return { name: '', unnamed: 'phone' }
  const known = merchantFor(local.replace(/[._\-]+/g, ' '))
  if (known) return { name: known.name }
  if (QR_HANDLE.test(local)) return { name: '', unnamed: 'qr' }
  const glued = merchantAtStart(local)
  if (glued) return { name: glued.name }
  // An initial stays ("rahul.s" is Rahul S, as before R43): payee keys, learned taps and rules were saved with it.
  const parts = local.replace(/\d+/g, ' ').split(/[._\-\s]+/).filter((w) => /^[a-z]+$/.test(w)).map(unglue)
  if (!parts.some((w) => w.length >= 2)) return { name: '', unnamed: 'qr' }
  return { name: pretty(parts.slice(0, 3).join(' ')) }
}

/** Shop words a handle often ends with: "sharmakirana" is "sharma kirana", "guptamedicals" is "gupta medicals". */
const SHOP_TAIL = /^([a-z]{3,})(kirana|stores?|medicals?|medicos?|pharmacy|traders|enterprises|sweets|bakery|bakers|dairy|provisions?|mart|fruits|vegetables|foods|restaurant|cafe|garments|electronics|mobiles|hardware|textiles|motors|fuels?|travels)$/

/** One glued handle word split before a shop word it ends with; anything else as it is. */
const unglue = (w: string): string => { const m = SHOP_TAIL.exec(w); return m ? `${m[1]} ${m[2]}` : w }

/** Words around a payee that are about the payment, not the payee: "NACH-DR", "ACH D- TP ACH", "SIP in", "AutoPay for", "(SI)", "bill payment". */
const PAYEE_NOISE = [
  /^(?:e-?nach|nach|ach|ecs)[\s\-/]*(?:dr|d|debit)?[\s\-/]*(?:tp\s+ach\s+)?/i,
  /^(?:sip|investment)\s+(?:in|for|of)\s+/i,
  /^(?:auto-?pay|mandate|si)\s+(?:for|of)\s+/i,
  /^info\s*:\s*/i,
  /\s*\((?:si|ecs|nach)\)\s*$/i,
  /\s+(?:bill\s*payment|bill|recharge|payment|premium payment)$/i,
  /\s+(?:pvt|private)?\.?\s*(?:ltd|limited|llp)\.?$/i,
  /\s+(?:pvt|private)\.?$/i,
  // "UPI/P2A/.../DEEPAK PATIL\nAxis Bank": the bank's sign-off after a line break
  /\s+(?:hdfc|icici|axis|kotak|sbi|yes|idfc first|indusind|federal|rbl|au|pnb|canara|union)\s+bank$/i,
]

/** The payee as a person would write it: noise words off, a known company under its common name. */
export function tidyPayee(raw: string): string {
  let t = raw.replace(/\s+/g, ' ').trim()
  for (let i = 0; i < 3; i++) for (const re of PAYEE_NOISE) t = t.replace(re, '').trim()
  if (!/[A-Za-z]{2}/.test(t) || /\d{9,}/.test(t)) return ''
  const known = merchantFor(t)
  return known ? known.name : pretty(t)
}

const LAST4 = [
  // hidden digits then a long number: the last four are the card/account tail ("XXXXX948086" -> 8086)
  /(?:a\/c|\bac\b|acct?|account|card)[^\d\n]{0,25}?[x*•]+\s?\d*?(\d{4})\b/i,
  /(?:a\/c|\bac\b|acct?|account|card)[^\d\n]{0,25}?[x*•]+\s?(\d{3})\b/i,
  // "A/C 2XXXXXX4510": a shown first digit, then hidden ones
  /(?:a\/c|\bac\b|acct?|account)\s*(?:no\.?)?\s*\d{1,4}[x*•]{2,}\s?\d*?(\d{4})\b/i,
  // "A/c ...4431" (Bank of Baroda): dots for the hidden digits
  /(?:a\/c|\bac\b|acct?|account)\s*\.{2,}\s?(\d{3,4})\b/i,
  // "credit card (2655)"
  /(?:card|a\/c|acct?|account)\s*\((\d{4})\)/i,
  // "from HDFC Bank A/c 7261": digits straight after the word, no x marks
  /(?:a\/c|acct?|account|card)\s*(?:no\.?|number)?\s*:?\s*(\d{4})\b(?!\d)/i,
  /(?:ending|ending with|ending in|no\.?)\s*(?:[x*•]+\s?)?(\d{4})\b/i,
  /\b[x*•]{2,}\s?(\d{3,4})\b/i,
]

/** A loan or policy number is not the account the money left: "EMI for loan account XXXX7741 has been debited from your A/C ...8873". */
const LOAN_NUMBER = /\b(?:loan|lan|policy|folio)\s*(?:a\/c|ac|acct|account)?\s*(?:no\.?|number)?\s*[:\-]?\s*(?:[x*•]+\s?)?\d{3,}/gi

function last4Of(plain: string): string | null {
  const text = plain.replace(LOAN_NUMBER, ' ')
  for (const re of LAST4) {
    const m = re.exec(text)
    if (m?.[1]) return m[1]
  }
  return null
}

const pretty = (s: string): string => {
  const t = s.replace(/\s+/g, ' ').replace(/[.,;:\-]+$/, '').trim()
  const small = t.length > 40 ? t.slice(0, 40).trim() : t
  const flat = small === small.toUpperCase() || small === small.toLowerCase()
  return flat ? small.toLowerCase().replace(/\b\w/g, (c) => c.toUpperCase()) : small
}

const NOT_A_MERCHANT = /^(a\/c|acct|account|your|you|card|vpa|bank|ref|upi|self|the|a\b|atm\b|cash\b|auto-?pay$|mandate$)/i
const HANDLE = String.raw`[\w.\-]{2,}@[a-z][\w.]*`

interface Payee { name: string; unnamed?: Unnamed }
const named = (raw: string): Payee => ({ name: tidyPayee(raw) })

/** Narrations that name the payee in a fixed slot: UPI/P2M/ref/NAME, NEFT/ref/NAME, ACH-DR/NAME/..., "Info: NAME", "AutoPay for NAME". */
const SLOTS: RegExp[] = [
  /UPI\/(?:P2[MPA]\/)?\d{6,}\/((?:[A-Za-z0-9 &'\-]|\.(?=\w)){2,40})/i,
  /\b(?:neft|imps|rtgs)\s*\/\s*[A-Z0-9]{8,}\s*\/\s*([A-Za-z][A-Za-z .&'\-]{1,40}?)(?=\s*(?:\.|\/|$|avl\b|;))/i,
  /\b(?:e-?nach|nach|ach|ecs)[\s-]*(?:dr|d|debit)?[\s\-/]*(?:tp\s+ach\s+)?\/?\s*([A-Za-z][A-Za-z0-9 &.'\-]{2,40}?)(?=\s*(?:\/|\.\s|\.$|$|;|,|\s+avl\b|\s+on\b))/i,
  // "Info: UPI-AIRTEL POSTPAID-531300889900" (Yes Bank): the name between "UPI-" and the reference
  /\binfo\s*:\s*upi[-/]([A-Za-z][A-Za-z0-9 &.'\-]{1,40}?)[-/]\d{6,}/i,
  /\binfo\s*:\s*([A-Za-z][A-Za-z0-9 &.'\-]{1,40}?)(?=\s*(?:\.\s|\.$|$|;|\s+avl\b))/i,
  // "UPI/CULT.FIT 05-Nov-26" (AU, lines flattened): a name straight after "UPI/", then the date or the reference
  /\bupi\/(?!p2[mpa]\b|dr\b|cr\b)([A-Za-z][A-Za-z0-9&'\-]*(?:\.[A-Za-z]+)?(?: [A-Za-z][A-Za-z0-9&'\-]*){0,3})(?=\s+(?:\d|ref\b|on\b))/i,
  // "towards EMI for Bajaj Finance Loan 4XXX8821": the lender
  /\bemi\s+(?:for|of|to)\s+(?!(?:your|the|loan|a\/c|account|rs|inr)\b)([A-Za-z][A-Za-z &.'\-]{1,38}?)(?=\s+(?:loan|lan|a\/c|ac|account|on|has|is|for)\b|[.;,]|$)/i,
  /\b(?:auto-?pay|mandate)\s+for\s+([A-Za-z][\w &.'\-]{1,38}?)(?=\.(?:\s|$)|\s+(?:on|avl|via)\b|[;,]|$)/i,
]

/** Bank messages are short; a payee is looked for in the first part only, so a hostile megabyte of text cannot make a pattern slow. */
const PAYEE_SPAN = 800

/** Where the after-the-payment part starts (-1 when none). A message that OPENS with its balance ("Avl Bal in ... is Rs.X after debit of ...") is not cut there. */
function tailOf(text: string): number {
  for (const t of text.matchAll(new RegExp(TAIL.source, 'gi'))) {
    if (BAL_FIRST.test(text.slice(t.index))) continue
    return t.index
  }
  return -1
}
const BAL_FIRST = /^(?:avl|avail\w*)\.?\s*bal\w*\s+(?:in|of|for)\b[^.;]{0,50}?\bis\s*(?:rs\.?|inr|₹)\s*[\d,]+(?:\.\d{1,2})?\s+after\b/i

function merchantOf(whole: string): Payee {
  const full = whole.slice(0, PAYEE_SPAN)
  // look for the payee only in the transaction part, with links and phone numbers taken out
  const cut = tailOf(full)
  const head = cut >= 0 ? full.slice(0, cut) : full
  if (ATM.test(head) && !/\bupi\b/i.test(head) && /\b(?:withdrawn|withdrawal|wdl|cash)\b|\bat\s+(?:\w+\s+){0,3}atm\b/i.test(head)) return { name: '' }
  // "Info: UPI-neha.kapoor@oksbi-531300990011": a handle in that slot
  const infoHandle = new RegExp(String.raw`\binfo\s*:\s*upi[-/](${HANDLE}?)-\d{6,}`, 'i').exec(head)
  if (infoHandle) { const p = handleName(infoHandle[1]!); if (p.name || p.unnamed) return p }
  for (const re of SLOTS) {
    const m = re.exec(head)
    if (m?.[1] && !NOT_A_MERCHANT.test(m[1])) { const p = named(m[1]); if (p.name) return p }
  }
  const ist = /\bIST\s+([A-Za-z_][A-Za-z0-9_ *&'.\-]{1,38}?)(?=\s+(?:avl|available|not)\b|[.;,]\s|\s*$)/i.exec(full)
  if (ist) return named(ist[1]!.replace(/^[_*]+|[_*]+$/g, ''))
  // "Spent / Card no. XX8899 / INR 3,450 / 05-11-26 20:15:44 / DECATHLON SPORTS / Avl Lmt" (lines flattened): the name between the time and the limit
  const afterTime = /\b\d{1,2}[-/]\d{1,2}[-/]\d{2,4},?\s+\d{1,2}:\d{2}(?::\d{2})?\s+([A-Za-z_][A-Za-z0-9 *&'.\-]{1,38}?)(?=\s+(?:avl|available)\b)/i.exec(full)
  if (afterTime && !NOT_A_MERCHANT.test(afterTime[1]!)) { const p = named(afterTime[1]!); if (p.name) return p }
  // "for AIRTEL POSTPAID (SI)", "for BESCOM bill payment": a name in capitals after "for" (case-sensitive, so "for Rs" never counts)
  const forCaps = /\bfor\s+([A-Z][A-Z0-9 &.'\-]{1,38}?)\s*(?:\((?:SI|ECS|NACH)\)|bill\b|recharge\b|via\b|on\s+\d)/.exec(head)
  if (forCaps && !/^(?:RS|INR|UPI|EMI)\b/.test(forCaps[1]!)) return named(forCaps[1]!)
  // phone numbers and long ids go, but not digits glued to a UPI handle ("shop.9012345678@bank")
  const text = head.replace(/https?:\/\/\S+|www\.\S+/gi, ' ').replace(/(^|[^\w.@])\d{10,}\b(?!@)/g, '$1 ')
  return merchantFrom(text)
}

function merchantFrom(text: string): Payee {
  // "to VPA 9876543210@ybl (TEST PERSON)": the name in brackets after a handle is the payee
  const bracket = new RegExp(String.raw`(${HANDLE})\s*\(([A-Za-z][A-Za-z .'\-]{1,38})\)`, 'i').exec(text)
  if (bracket && !NOT_A_MERCHANT.test(bracket[2]!) && !/\bref\b/i.test(bracket[2]!)) return named(bracket[2]!)
  // "sent via UPI from <bank> A/c *1234 to RAHUL SHARMA rahul.s@okaxis": the NAME in front of the handle is the payee, better than the handle's own letters.
  const before = new RegExp(String.raw`\bto\s+(?!vpa\b)([A-Za-z][A-Za-z .'\-]{1,38}?)\s+(?:vpa\s+)?${HANDLE}`, 'i').exec(text)
  if (before && !NOT_A_MERCHANT.test(before[1]!) && /[A-Za-z]{2}/.test(before[1]!)) return named(before[1]!)
  const vpa = new RegExp(String.raw`\b(?:to|towards|at|cr\.?\s+to)\s+(?:vpa\s+)?(${HANDLE})`, 'i').exec(text)
  if (vpa) return handleName(vpa[1]!)
  const payee = /;\s*([A-Za-z0-9 .&'\-*]{2,30}?)\s+credited/i.exec(text)
  if (payee && !NOT_A_MERCHANT.test(payee[1]!)) return named(payee[1]!)
  // "... on 05-Nov-26 on AMAZON. Avl Limit" (ICICI card): the payee follows the date
  const onDate = /\bon\s+\d{1,2}[-/ ][A-Za-z0-9]{2,3}[-/ ]\d{2,4}\s+on\s+((?:\d{1,3}-?)?[A-Za-z_](?:[A-Za-z0-9 &'\-*_]|\.(?=\w)){1,34}?)(?=\s+(?:avl|available|not|if|call)\b|\.(?=\s|$)|[;,(]|\s*$)/i.exec(text)
  if (onDate) return named(onDate[1]!)
  // a payee may start with a digit ("7-Eleven", "1MG") but never be a bare number or time ("at 5 November", "at 10:15")
  const at = /\b(?:at|trf to|transferred to|to|towards)\s+((?:\d{1,3}-?)?[A-Za-z_](?:[A-Za-z0-9 &'\-*_]|\.(?=\w)){1,34}?)(?=\s+(?:on|ref\w*|upi|avl|avail|not|if|call|via|dated|using|from|for|ending|by)\b|\s+\d|\.(?=\s|$)|[;,(]|\s*$)/i.exec(text)
  if (at && !NOT_A_MERCHANT.test(at[1]!)) return named(at[1]!.replace(/^_+/, ''))
  const bare = new RegExp(String.raw`\b(?:to|from)\s+(${HANDLE})`, 'i').exec(text)
  if (bare) return handleName(bare[1]!)
  return { name: '' }
}

/** Who paid you, or who refunded you, in a message about money coming IN. */
function payerOf(whole: string): Payee {
  const full = whole.slice(0, PAYEE_SPAN)
  const cut = TAIL.exec(full)
  const head = cut ? full.slice(0, cut.index) : full
  const slot = /UPI\/(?:P2[MPA]\/)?\d{6,}\/((?:[A-Za-z0-9 &'\-]|\.(?=\w)){2,40})/i.exec(head)
  if (slot) return named(slot[1]!)
  const salary = /\bneft\s*(?:cr)?-[A-Z]{4}0[A-Z0-9]{6}-([^-]{2,60})-/i.exec(head)
  if (salary) return named(salary[1]!)
  const handle = new RegExp(String.raw`\b(?:from|by)\s+(?:a\/c linked to\s+)?(?:vpa\s+)?(${HANDLE})`, 'i').exec(head)
  if (handle) return handleName(handle[1]!)
  // "from ROHIT VERMA.", "by IMPS from ARJUN REDDY.", "by MYNTRA on", "Refund of Rs. 1,180.00 from BLINKIT has been", "transaction at NYKAA"
  const caps = /\b(?:from|by|transaction at|at)\s+([A-Z][A-Z0-9 &.'\-]{1,38}?)(?=\s*(?:\.\s|\.$|$|;|,|\(|\s+(?:upi|ref|imps|neft|on|has|is|was|via)\b))/.exec(head)
  if (caps && !/^(?:UPI|IMPS|NEFT|RTGS|NACH|SELF|CASH|ATM|RS|INR)\b/.test(caps[1]!)) return named(caps[1]!)
  return { name: '' }
}

/** Paid through a wallet balance (Paytm Wallet, Amazon Pay balance, FASTag), with no bank account or card named. */
const WALLET = /\b(?:from|using|via|to|in)\s+(?:your\s+)?(?:paytm\s+wallet|amazon\s*pay\s+balance|mobikwik\s+wallet|wallet)\b|\bwallet\s+balance\b|\bfastag\b/i

function modeOf(text: string, cardBill = false): PaymentModeId | null {
  if (/\bupi\b|\bvpa\b|@[a-z]{2,}\b/i.test(text)) return 'upi'
  const bankWords = /net ?banking|\bneft\b|\bimps\b|\brtgs\b|\b(?:e-?nach|nach|ach|ecs)\b|billdesk/i.test(text)
  if (cardBill) return bankWords ? 'netbanking' : null
  if (bankWords) return 'netbanking'
  if (/credit card|\bcc\b/i.test(text)) return 'credit'
  if (/debit card|\batm\b|\bpos\b/i.test(text)) return 'debit'
  if (cardWithLimit(text)) return 'credit'
  if (WALLET.test(text) && !/\b(?:to|in)\s+(?:your\s+)?(?:paytm\s+wallet|amazon\s*pay\s+balance)/i.test(text) && !/\bfastag\b/i.test(text) && !/a\/c|\bacct?\b|\baccount\b/i.test(text)) return 'wallet'
  return null
}

/** A card the message gives an available LIMIT for, or an Amex card: a credit card even when the words "credit card" are missing. */
const cardWithLimit = (text: string): boolean => /\bcard\b/i.test(text) && (/\b(?:avl\.?|avail(?:able)?)\s*(?:credit\s+)?(?:limit|lmt|lim)\b/i.test(text) || /\bamex\b|american express/i.test(text))

function sourceOf(text: string, cardBill = false): InstrumentKind | null {
  if (WALLET.test(text) && !/a\/c|\bacct?\b|\baccount\b/i.test(text)) return 'wallet'
  if (cardBill && /\b(?:from|debited from)\s+(?:your\s+)?(?:\w+\s+){0,3}(?:a\/c|acct?|account)\b/i.test(text)) return 'bank'
  if (/credit card|\bcc\b/i.test(text)) return 'credit'
  if (/debit card/i.test(text)) return 'debit'
  if (cardWithLimit(text)) return 'credit'
  if (/\ba\/c|\bac\b|\bacct?\b|\baccount\b/i.test(text)) return 'bank'
  // "debited from HDFC Bank XX4821": a bank and hidden digits, no "A/c"
  if (/\bfrom\s+(?:\w+\s+){0,3}bank\s+[x*•]{2,}\d/i.test(text)) return 'bank'
  return null
}

export const bankFromSender = (address: string, body = ''): string | null => {
  for (const [re, name] of BANKS) if (re.test(address)) return name
  for (const [re, name] of BANKS) if (re.test(body)) return name
  return null
}

/** "Rs.500 added to your Paytm Wallet from HDFC Bank A/c XX4821": your own money moving into your own wallet, not spending. */
const WALLET_TOPUP = /\badded to (?:your )?(?:[\w]+ ){0,2}wallet\b[^.]*?\bfrom\b/i
const TOPUP_WHY = 'Money added to your own wallet: it is counted when you pay from the wallet.'

export function parseSms(body: string, address: string): ParsedSms | SkippedSms {
  const text = body.replace(/\s+/g, ' ').trim()
  if (!text) return { ok: false, reason: 'not-a-payment' }
  if (OTP_CODE.test(text) || (OTP.test(text) && !STRONG_DEBIT.test(text))) return { ok: false, reason: 'otp' }

  const topup = WALLET_TOPUP.test(text)
  const d = DEBIT.exec(text) ?? (topup ? /added/i.exec(text) : null)
  const c = topup ? null : CREDIT.exec(text)
  if (!d && !c) return { ok: false, reason: 'not-a-payment' }
  if (!STRONG_DEBIT.test(text) && PROMO.test(text)) return { ok: false, reason: 'not-a-payment' }
  if (!STRONG_DEBIT.test(text) && c) return { ok: false, reason: 'credit' }
  if (NOT_DONE.test(text)) return { ok: false, reason: 'not-a-payment' }
  if (REFUNDISH.test(text) || RECEIPT.test(text)) return { ok: false, reason: 'credit' }
  if (!d) return { ok: false, reason: 'credit' }
  // Both words present ("debited ... ; ZOMATO credited"): money went out only when the debit comes first.
  if (c && d.index > c.index) return { ok: false, reason: 'unsure' }
  if (PROMO.test(text) && /\b(loan|offer|apply|emi)\b/i.test(text) && !LAST4.some((re) => re.test(text)) && !/\b\d{9,}\b/.test(text)) return { ok: false, reason: 'not-a-payment' }

  const amount = amountOf(text)
  if (!amount) return { ok: false, reason: 'no-amount' }

  // A deposit (FD, TD, RD...) account number is not a card or an account of yours: cut it out before reading the digits or the reference.
  const plain = stripDeposit(text)
  const last4 = last4Of(plain)
  const deposit = hasDeposit(text)
  const other = accountTails(text).find((t) => !last4 || !(t === last4 || t.endsWith(last4) || last4.endsWith(t)))
  const own = topup ? { ownKind: 'selfTransfer' as const, ownWhy: TOPUP_WHY } : ownFromText(text, 'out')
  const cardBill = CARD_BILL.test(text)
  const payee = topup || deposit ? { name: '' } : merchantOf(text)
  const mode = topup ? null : modeOf(text, cardBill)
  const balance = balanceOf(text)
  const day = dayIn(text)
  const p: ParsedSms = {
    ok: true,
    kind: cardBill ? 'cardBill' : 'spend',
    amount,
    last4,
    // "FD Booking" is not who you paid.
    merchant: hasDeposit(payee.name) ? '' : payee.name,
    mode,
    source: topup ? (/a\/c|\bacct?\b|\baccount\b/i.test(text) ? 'bank' : null) : sourceOf(text, cardBill),
    bank: bankFromSender(address, text),
    ref: refOf(plain),
    direction: 'out',
    ...(deposit ? { deposit: true as const } : {}),
    ...(other ? { other } : {}),
    ...(own ? { own } : {}),
    ...(balance ? { balance } : {}),
    ...(day ? { day } : {}),
    ...(payee.unnamed ? { unnamed: payee.unnamed } : {}),
    legacy: legacyParts(text),
  }
  p.txn = outKind(text, p)
  return p
}

const CREDITED_AMOUNT = [
  /(?:rs\.?|inr|₹)\s*([\d,]+(?:\.\d{1,2})?)\s*(?:has been |is |was |being )?(?:credited|deposited|received|reversed|refunded)/i,
  /\bcredited\s+(?:with|by|for|to [^.]{0,40}?)\s*(?:rs\.?|inr|₹)\s*([\d,]+(?:\.\d{1,2})?)/i,
  /\b(?:cashback|refund|interest|credit by \w+)\s+of\s+(?:rs\.?|inr|₹)\s*([\d,]+(?:\.\d{1,2})?)/i,
]

function creditedAmount(text: string): string | null {
  for (const re of CREDITED_AMOUNT) {
    const m = re.exec(text)
    const a = m ? clean(m[1] ?? '') : null
    if (a && !BALANCE_WORDS.test(text.slice(Math.max(0, (m!.index ?? 0) - 24), m!.index ?? 0))) return a
  }
  return amountOf(text)
}

/**
 * A message about money coming IN that may be your own money coming back: an FD or RD paying out, a sweep back, a transfer from your own
 * account. Null for everything else (salary, refunds, a friend paying you), which stays "credit, not offered" as before.
 */
function ownCredit(body: string, address: string): ParsedSms | null {
  const text = body.replace(/\s+/g, ' ').trim()
  if (!text || OTP_CODE.test(text) || !CREDIT.test(text) || NOT_DONE.test(text) || REFUNDISH.test(text)) return null
  const own = ownFromText(text, 'in')
  const tails = accountTails(text)
  if (!own && tails.length < 2) return null // nothing says it is yours, and there is no second account to check against your own
  const p = moneyIn(text, address)
  if (!p) return null
  return { ...p, merchant: '', ...(own ? { own } : {}), txn: own && DEPOSIT_KINDS.has(own.ownKind) ? 'deposit' : 'selfTransfer' }
}

/** The fields of a message about money coming in. Not a decision about what it is (see creditRead and ownCredit). */
function moneyIn(text: string, address: string): ParsedSms | null {
  const amount = creditedAmount(text)
  if (!amount) return null
  const plain = stripDeposit(text)
  const last4 = last4Of(plain)
  const other = accountTails(text).find((t) => !last4 || !(t === last4 || t.endsWith(last4) || last4.endsWith(t)))
  const receipt = RECEIPT.test(text) && /\bcard\b/i.test(text)
  const payee = receipt || hasDeposit(text) ? { name: '' } : payerOf(text)
  const balance = balanceOf(text)
  const day = dayIn(text)
  return {
    ok: true, kind: 'spend', amount, last4, merchant: payee.name, mode: receipt ? null : modeOf(text), source: sourceOf(text), bank: bankFromSender(address, text), ref: refOf(plain), direction: 'in',
    ...(hasDeposit(text) ? { deposit: true as const } : {}),
    ...(other ? { other } : {}),
    ...(balance ? { balance } : {}),
    ...(day ? { day } : {}),
    ...(payee.unnamed ? { unnamed: payee.unnamed } : {}),
    legacy: legacyParts(text),
  }
}

/** Says "credited" but it is a promise or an advert ("will be credited back", "get cashback up to Rs.100"). */
const IN_PROMISE = /\bwill be (?:credited|refunded|reversed)\b|\bup ?to\s+(?:rs\.?|inr|₹)/i
const IN_DONE = /\b(?:has been|have been|is|was)\s+(?:credited|added|refunded|reversed|deposited)\b|\bcredited (?:to|in)\b|\breceived\b|\breversed to\b/i

/**
 * Money that came in and is NOT your own money: salary, a friend paying you, a refund, cashback, a card bill payment received. Read so
 * the review list knows what it was; NEVER offered as an expense and never turned into income by the app (only the person says "this
 * came in"). Null when it is not a clear, completed credit.
 */
function creditRead(body: string, address: string): ParsedSms | null {
  const text = body.replace(/\s+/g, ' ').trim()
  if (!text || OTP_CODE.test(text) || !CREDIT.test(text) || IN_PROMISE.test(text)) return null
  const refund = REFUNDISH.test(text)
  // "Rs.350 reversed to your A/c for failed UPI txn": the failure is the cause, the reversal is done.
  if (NOT_DONE.test(text) && !(refund && /\b(?:reversed|refunded|credited)\b/i.test(text))) return null
  if (PROMO.test(text) && !IN_DONE.test(text)) return null
  const p = moneyIn(text, address)
  if (!p) return null
  const cardBill = RECEIPT.test(text) && /\bcard\b/i.test(text)
  const own = ownFromText(text, 'in')
  const txn: TxnKind = cardBill ? 'cardBill' : refund ? 'refund' : own ? (DEPOSIT_KINDS.has(own.ownKind) ? 'deposit' : 'selfTransfer') : 'income'
  return { ...p, ...(cardBill ? { kind: 'cardBill' as const } : {}), txn, ...(own ? { own } : {}) }
}

/**
 * `parseSms` plus the two things the review lists need: is it spending or your own money moving (`nature`, `ownKind`, `ownWhy`), and own
 * money that CAME IN (an FD paying out) which `parseSms` alone skips as a credit. A credit is only returned when it is own money; every
 * other credit comes back skipped as before. `ctx` = what the app knows (saved bank accounts, what the person taught about payees).
 */
export function readSms(body: string, address: string, ctx: OwnContext = { instruments: [] }): ParsedSms | SkippedSms {
  let p = parseSms(body, address)
  if (!p.ok) {
    if (p.reason !== 'credit') return p
    const c = ownCredit(body, address)
    if (!c) return p
    p = c
  }
  const n = natureOf({ kind: p.kind, merchant: p.merchant, payee: payeeKey(p.merchant), other: p.other ?? null, text: p.own ?? null }, ctx)
  if (p.direction === 'in' && n.nature !== 'ownMoney') return { ok: false, reason: 'credit' }
  const txn: TxnKind | undefined = p.direction === 'in' ? p.txn : n.nature === 'ownMoney' && p.txn === 'spend' ? (n.ownKind === 'cardBill' ? 'cardBill' : n.ownKind === 'selfTransfer' ? 'selfTransfer' : 'deposit') : p.txn
  return { ...p, ...n, ...(txn ? { txn } : {}) }
}

/**
 * Every completed money movement, BOTH ways, with its kind: what `readSms` reads, plus money that came in and is not your own (salary, a
 * refund, a card bill payment received) as data for the review list. This is a reader, not a decision: the Inbox still offers only what
 * `readSms` offers, so money in can never become an expense.
 */
export function readTxn(body: string, address: string, ctx: OwnContext = { instruments: [] }): ParsedSms | SkippedSms {
  const p = readSms(body, address, ctx)
  if (p.ok || p.reason !== 'credit') return p
  const c = creditRead(body, address)
  return c ? { ...c, nature: c.txn === 'income' || c.txn === 'refund' ? 'moneyIn' : 'ownMoney' } : p
}

/** A short code for "this same message or payment". Two 32-bit FNV-1a hashes, so a clash is very unlikely. Not reversible to the text. */
export function fingerprint(p: ParsedSms, day: string): string {
  return hashKey(p.ref ?? `${day}|${p.amount}|${p.last4 ?? ''}|${p.merchant.toLowerCase()}`)
}

/**
 * The fingerprint the same message had before Round 43 (smsLegacy.ts), or null when it is the same as today's or cannot be trusted. A message
 * whose OLD fingerprint is already in `smsSeen` was added or skipped before: it must not come back. Not used when the old reader took a
 * helpline number for the reference: that old id was shared by every such message, and is why they went missing.
 */
export function legacyFingerprint(p: ParsedSms, day: string): string | null {
  const l = p.legacy
  if (!l || (l.ref !== null && l.ref !== p.ref)) return null
  const id = hashKey(l.ref ?? `${day}|${p.amount}|${l.last4 ?? ''}|${l.merchant.toLowerCase()}`)
  return id === fingerprint(p, day) ? null : id
}

/**
 * A message with no reference has a fingerprint made of day, amount, card and payee, so two REAL payments (two coffees on one card,
 * morning and evening) had the same id, and the second was dropped as "seen". When the id is already known for a message received more
 * than TWIN_WINDOW_MS earlier or later, this one gets its own id (stable: it is built from its own receive time). `times` = id -> receive time.
 */
export function splitId(id: string, p: Pick<ParsedSms, 'ref'>, time: number, times: ReadonlyMap<string, number>): string {
  const known = times.get(id)
  return p.ref || known === undefined || Math.abs(known - time) <= TWIN_WINDOW_MS ? id : hashKey(`${id}|${Math.round(time / 60_000)}`)
}

/** What is kept of a reference number: a short hash, never the number. Two messages with the same reference have the same `refKey`. */
export const refKeyOf = (ref: string | null | undefined): string | undefined => (ref ? hashKey(`ref|${ref}`) : undefined)

function hashKey(key: string): string {
  let a = 0x811c9dc5
  let b = 0x01000193
  for (let i = 0; i < key.length; i++) {
    a = Math.imul(a ^ key.charCodeAt(i), 0x01000193) >>> 0
    b = Math.imul(b ^ key.charCodeAt(i), 0x85ebca6b) >>> 0
  }
  return a.toString(36) + b.toString(36)
}

export interface Candidate {
  /** Fingerprint: also the id used to remember a skipped or added message. */
  id: string
  date: string
  amount: string
  merchant: string
  kind: SmsKind
  mode: PaymentModeId | null
  instrumentId: string | null
  bank: string | null
  last4: string | null
  /** What the last digits belong to (see ParsedSms.source). */
  source: InstrumentKind | null
  /** Pre-filled from an earlier entry with the same merchant name, or a keyword guess, or null. */
  categoryId: string | null
  /** True when `categoryId` is only a keyword guess, not your own earlier entry or rule. The review list says "guess" for these. */
  categoryGuessed?: boolean
  /** The sender header in its short form ("HDFCBK"), for "Ignore this sender". Empty-less: absent when the header is not a bank-style name. */
  sender?: string
  /** An entry with the same amount, on the same or the next day, from the same card or merchant already exists. */
  duplicateOfExisting: boolean
  /** Spending, or your own money moving (an FD, a sweep, a transfer between your accounts, a card bill). Own money is never added without a tap. */
  nature: Nature
  /** Absent = 'out'. Only own money that CAME IN has 'in', and those are listed in `ScanResult.own`, never in `found`. */
  direction?: Direction
  ownKind?: OwnKind
  /** Plain words for the review list ("Looks like a fixed deposit closing: the money came back to your account."). */
  ownWhy?: string
  /** How many messages were merged into this one (1 = none). The screen says "2 messages merged". */
  mergedFrom: number
  /**
   * The fingerprints of the OTHER messages merged into this one. When this candidate is added or skipped, mark `[id, ...alsoIds]` as seen
   * (`seenIdsOf`), or the twin message would come back on the next scan.
   */
  alsoIds?: string[]
  /** A hash of the UPI or bank reference (never the number). */
  refKey?: string
  /** The message names a deposit account (FD, TD, RD...). */
  deposit?: true
  /** When the phone received the message (ms). */
  time?: number
  txn?: TxnKind
  unnamed?: Unnamed
}

/** Every fingerprint to remember when this candidate is added or skipped. */
export const seenIdsOf = (c: Pick<Candidate, 'id' | 'alsoIds'>): string[] => [c.id, ...(c.alsoIds ?? [])]

const live = (i: PayInstrument) => i.deletedAt === null

/** The user's card or account this message names, only when exactly one fits. */
export function matchInstrument(budget: Pick<BudgetData, 'instruments'>, p: Pick<ParsedSms, 'last4' | 'bank'>): PayInstrument | null {
  if (!p.last4) return null
  const hits = budget.instruments.filter((i) => live(i) && !!i.last4 && (i.last4 === p.last4 || i.last4.endsWith(p.last4!) || p.last4!.endsWith(i.last4)))
  if (hits.length <= 1) return hits[0] ?? null
  const byBank = p.bank ? hits.filter((i) => (i.bank ?? '').toLowerCase().includes(p.bank!.split(' ')[0]!.toLowerCase())) : []
  return byBank.length === 1 ? byBank[0]! : null
}

/** How the entry should be paid, using the matched card or account when there is one. */
export function modeFor(p: Pick<ParsedSms, 'mode'>, i: PayInstrument | null): PaymentModeId | null {
  if (!i) return p.mode === 'credit' || p.mode === 'debit' ? null : p.mode
  if (p.mode && instrumentFitsMode(p.mode, i)) return p.mode
  switch (i.kind) {
    case 'credit': return 'credit'
    case 'debit': return 'debit'
    case 'wallet': return 'wallet'
    case 'bank': return p.mode === 'upi' ? 'upi' : 'netbanking'
  }
}

const dayNum = (key: string): number => { const [y = 1970, m = 1, d = 1] = key.split('-').map(Number); return Math.round(Date.UTC(y, m - 1, d) / 86_400_000) }

/** True when the budget already has this payment (same amount, same or next day, same card/account or same merchant name). */
export function alreadyAdded(budget: Pick<BudgetData, 'expenses'>, c: Pick<Candidate, 'amount' | 'date' | 'instrumentId' | 'merchant'>): boolean {
  const amount = new D(c.amount)
  return budget.expenses.some(
    (e) =>
      e.deletedAt === null &&
      e.income !== true &&
      new D(e.amount).eq(amount) &&
      Math.abs(dayNum(e.date) - dayNum(c.date)) <= 1 &&
      ((c.instrumentId !== null && e.instrumentId === c.instrumentId) || (c.merchant !== '' && (e.note.toLowerCase().includes(c.merchant.toLowerCase()) || sameName(e.note, c.merchant)))),
  )
}

export interface InboxMessage {
  id: string
  address: string
  date: number
  body: string
}

export interface ScanResult {
  found: Candidate[]
  /** Messages that looked like payments but were not read (credits, unclear ones), counted by reason. Text is not kept. */
  skipped: Partial<Record<SkipReason, number>>
  /** Messages already added or skipped on an earlier scan. */
  alreadySeen: number
  /** Redacted notes on what the parser could not fully read (see ParseLogEntry). */
  log: ParseLogEntry[]
  /**
   * Your own money that CAME IN (an FD paying out, a sweep back, a transfer from your own account). Not spending and not income; listed apart
   * from `found` so nothing here can be added as an expense by mistake.
   */
  own: Candidate[]
  /** Masked copies (digits and names swapped, never the real text) of messages that were merged, read as own money, or named a deposit. */
  maskedSamples: MaskedSample[]
}

export interface MaskedSample {
  reason: 'merged' | 'ownMoney' | 'deposit'
  /** Sender header in short form, or '<hidden sender>'. */
  sender: string
  template: string
  /** Messages merged into one payment share a group number, so a reader sees which texts were taken for one payment. */
  group?: number
}

export const MAX_SAMPLES = 60

const safeSender = (address: string): string => (!/^[A-Za-z][A-Za-z0-9-]{1,14}$/.test(address) || /\d{5,}/.test(address) ? '<hidden sender>' : address)

/** One block of text to copy: the masked examples, grouped. Safe to paste into a chat: see maskText.ts. */
export function maskedSamplesText(samples: readonly MaskedSample[]): string {
  if (samples.length === 0) return ''
  const head = 'Masked examples (every digit and name is swapped for a look-alike; the layout is real).'
  const rows = samples.map((s) => `[${s.reason}${s.group !== undefined ? ` #${s.group}` : ''}] ${s.sender}: ${s.template}`)
  return [head, ...rows].join('\n')
}

/**
 * Turns the inbox into a review list. `suggest` gives the category of the last entry with the same merchant name.
 * Nothing here saves anything: the user adds or skips each one.
 */
export function buildCandidates(
  messages: InboxMessage[],
  budget: BudgetData & { smsSeen?: string[] },
  suggest: (note: string) => { categoryId: string | null } | null,
  salt = 'unsalted',
  ignored: IgnoreRule[] = [],
): ScanResult {
  const seen = new Set(budget.smsSeen ?? [])
  const skipped: Partial<Record<SkipReason, number>> = {}
  const inList = new Set<string>()
  const log: ParseLogEntry[] = []
  const ctx: OwnContext = { instruments: budget.instruments, payeeKinds: budget.payeeKinds }
  let alreadySeen = 0
  /** Every payment read, in message order, with the message it came from (for the masked examples only; the text is not kept). */
  const read: { cand: Candidate; msg: InboxMessage }[] = []
  const times = new Map<string, number>()
  for (const it of budget.inbox ?? []) if (it.time !== undefined) times.set(it.id, it.time)
  for (const m of messages) {
    const p = readSms(m.body, m.address, ctx)
    // An ignored card or sender never shows, is never logged and never counts (not even as "already seen").
    if (isIgnored(ignored, { sender: m.address, last4: p.ok ? p.last4 : null, bank: p.ok ? p.bank : null })) continue
    const note = logEntryFor(m, p, Date.now(), salt)
    if (note) log.push(note)
    if (!p.ok) {
      if (p.reason !== 'not-a-payment' && p.reason !== 'otp') skipped[p.reason] = (skipped[p.reason] ?? 0) + 1
      continue
    }
    const received = new Date(m.date)
    // The fingerprint keeps the day it was received (ids never change); the entry gets the day the text says it happened.
    const first = fingerprint(p, dayKey(received))
    const id = splitId(first, p, m.date, times)
    // The old id only stands for this message when it was not split off as a second, separate payment.
    const legacy = id === first ? legacyFingerprint(p, dayKey(received)) : null
    if (seen.has(id) || (legacy !== null && seen.has(legacy))) { alreadySeen++; continue }
    if (!times.has(id)) times.set(id, m.date)
    const date = entryDay(p, received)
    // The very same message twice (same fingerprint): keep the first. A DIFFERENT message for the same payment is merged below.
    if (inList.has(id)) continue
    inList.add(id)
    const inst = matchInstrument(budget, p)
    const isOwn = p.nature === 'ownMoney'
    const refKey = refKeyOf(p.ref)
    const cand: Candidate = {
      id,
      date,
      amount: p.amount,
      merchant: p.merchant,
      kind: p.kind,
      mode: modeFor(p, inst),
      instrumentId: inst?.id ?? null,
      bank: p.bank,
      last4: p.last4,
      ...(senderKey(m.address) ? { sender: senderKey(m.address) } : {}),
      source: p.source,
      ...catFields(isOwn ? 'own' : p.kind, p.merchant ? suggest(p.merchant)?.categoryId ?? null : null, () => guessCategory(budget, p.merchant, m.body, p.txn)),
      duplicateOfExisting: false,
      nature: p.nature ?? 'spend',
      ...(p.direction === 'in' ? { direction: 'in' as const } : {}),
      ...(isOwn && p.ownKind ? { ownKind: p.ownKind, ownWhy: p.ownWhy } : {}),
      mergedFrom: 1,
      ...(refKey ? { refKey } : {}),
      ...(p.deposit ? { deposit: true as const } : {}),
      time: m.date,
      ...(p.txn ? { txn: p.txn } : {}),
      ...(p.unnamed ? { unnamed: p.unnamed } : {}),
    }
    cand.duplicateOfExisting = p.direction !== 'in' && alreadyAdded(budget, cand)
    read.push({ cand, msg: m })
  }

  // The same payment often arrives as two messages (the bank's alert and a UPI app's): merge them, keep the richest fields.
  const absorbed = new Map<number, number[]>()
  const merged = collapse(read.map((r) => r.cand), (survivor, gone) => absorbed.set(survivor, [...(absorbed.get(survivor) ?? []), gone]))
  const origin = new Map<string, number>(read.map((r, i) => [r.cand.id, i]))

  const found: Candidate[] = []
  const own: Candidate[] = []
  const samples: MaskedSample[] = []
  const sample = (reason: MaskedSample['reason'], msg: InboxMessage, group?: number) => {
    if (samples.length < MAX_SAMPLES) samples.push({ reason, sender: safeSender(msg.address), template: maskText(msg.body, salt), ...(group !== undefined ? { group } : {}) })
  }
  let group = 0
  for (const c of merged) {
    const at = origin.get(c.id)!
    // Already waiting in the Inbox (or added or rejected there) under a differently worded twin message: not offered again.
    if ((budget.inbox ?? []).some((it) => samePayment(c, it))) { alreadySeen++; continue }
    c.duplicateOfExisting ||= c.direction !== 'in' && alreadyAdded(budget, c)
    const members = [at, ...(absorbed.get(at) ?? [])]
    if (members.length > 1) { group++; for (const i of members) sample('merged', read[i]!.msg, group) }
    else if (c.nature === 'ownMoney') sample('ownMoney', read[at]!.msg)
    else if (c.deposit) sample('deposit', read[at]!.msg)
    ;(c.direction === 'in' ? own : found).push(c)
  }
  return { found, skipped, alreadySeen, log, own, maskedSamples: samples }
}

// ---------------------------------------------------------------- parser log (for improving the parser)

export interface ParseLogEntry {
  /** When the scan ran (ms). */
  at: number
  /** Sender header such as "VM-HDFCBK". Only alphanumeric headers are ever read, never a person's number. */
  sender: string
  /** 'read' (but a part was missing) or why it was skipped. */
  outcome: SkipReason | 'partial'
  /** The message with every number, date and name swapped for fake ones of the same shape (see maskText.ts). */
  template: string
  /** What was understood, as shapes only ("4 digits, 2 decimals"), never the values. */
  got?: { amount?: string; merchant?: string; mode?: string | null; last4?: boolean; ref?: boolean }
  /** Same template seen again. */
  count: number
}

/**
 * What to keep about one message for the parser log: skipped messages that looked like payments (not credits, OTPs or
 * chat: those are the normal case) and messages that were read but lack a merchant or card digits. Null = nothing to log.
 */
export function logEntryFor(m: InboxMessage, p: ParsedSms | SkippedSms, now: number, salt: string): ParseLogEntry | null {
  // The plugin only passes letter-style senders; this is the second lock: a number (a person) is never stored (QA-P1).
  if (!/^[A-Za-z][A-Za-z0-9-]{1,14}$/.test(m.address) || /\d{5,}/.test(m.address)) m = { ...m, address: '<hidden sender>' }
  if (p.ok) {
    if (p.merchant && p.last4) return null
    return { at: now, sender: m.address, outcome: 'partial', template: maskText(m.body, salt), got: { amount: shapeOf(p.amount), merchant: p.merchant ? shapeOf(p.merchant) : undefined, mode: p.mode, last4: !!p.last4, ref: !!p.ref }, count: 1 }
  }
  if (p.reason === 'no-amount' || p.reason === 'unsure') return { at: now, sender: m.address, outcome: p.reason, template: maskText(m.body, salt), count: 1 }
  return null
}

export const MAX_PARSE_LOG = 200

/** Adds entries newest first; an identical template from the same sender only raises the count. Capped. */
export function mergeLog(old: ParseLogEntry[], add: ParseLogEntry[]): ParseLogEntry[] {
  const out = [...old]
  for (const e of add) {
    const i = out.findIndex((x) => x.template === e.template && x.sender === e.sender && x.outcome === e.outcome)
    if (i >= 0) out[i] = { ...out[i]!, at: e.at, count: out[i]!.count + 1 }
    else out.unshift(e)
  }
  return out.sort((a, b) => b.at - a.at).slice(0, MAX_PARSE_LOG)
}

/** Plain text for pasting into a chat or an issue. */
export function logAsText(log: ParseLogEntry[]): string {
  return log
    .map((e) => `[${e.outcome}${e.count > 1 ? ` x${e.count}` : ''}] ${e.sender}: ${e.template}${e.got ? `  => ${JSON.stringify(e.got)}` : ''}`)
    .join('\n')
}


// ---------------------------------------------------------------- categories and cards found in messages

/**
 * Words in a PAYEE NAME -> a starter category, for a payee the merchant table (merchants.ts) does not know. Whole words only.
 * R43: these used to be matched against the WHOLE message as loose fragments, so "rd" in "Card" meant Savings, "lic" in "public" meant
 * Health and "vi" in a name meant Bills; most card spends were guessed as Savings.
 */
const CATEGORY_WORDS: [RegExp, StarterCat][] = [
  [/\b(?:restaurants?|cafe|café|dhaba|bakery|bakers|sweets?|sweet shop|biryani|pizzeria|pizza|burgers?|kitchen|canteen|foods?|eatery|tea stall|juice|chaat|tiffin|caterers?)\b/i, 'Food'],
  [/\b(?:kirana|grocer(?:y|ies|s)?|supermarket|super market|hypermarket|provisions?|provision store|general stores?|dairy|milk|vegetables?|fruits?|mart)\b/i, 'Groceries'],
  [/\b(?:petrol|petroleum|fuels?|filling station|service station|parking|toll|toll plaza|metro|cabs?|taxi|auto rickshaw|rickshaw|auto stand|autostand|fastag)\b/i, 'Transport'],
  [/\b(?:electricity|power distribution|broadband|fibernet|internet|dth|recharge|postpaid|prepaid|piped gas|gas agency|lpg|gas cylinder|water bill|water supply|telecom|subscription|life insurance)\b/i, 'Bills'],
  [/\b(?:pharma\w*|chemists?|druggists?|medicals?|medicos?|medicines?|hospitals?|clinic|diagnostics?|labs?|pathlabs?|pathology|dental|dentist|doctor|health ?care|health insurance|mediclaim|nursing home|gym|fitness|opticals?)\b/i, 'Health'],
  [/\b(?:fashions?|garments?|clothing|textiles?|footwear|shoes|electronics?|mobiles|boutique|jewell?ers?|furniture|home decor|stationery|book ?store)\b/i, 'Shopping'],
  [/\b(?:travels?|tours?|airlines?|airways|railways?|resorts?|hotels?|holidays?|bus booking)\b/i, 'Travel'],
  [/\b(?:finance|finserv|fincorp|loans?|emi|housing finance|nbfc)\b/i, 'Loan EMI'],
  [/\b(?:mutual funds?|funds?|folio|securities|broking|investments?|sip|nps|ppf)\b/i, 'Savings'],
  [/\b(?:rent|rental|landlord|paying guest|hostel)\b/i, 'Rent'],
]

/** Strong words in the rest of the message (not the payee): only those that say what the payment was for. */
const HINT_WORDS: [RegExp, StarterCat][] = [
  [/\b(?:sip|mutual fund)\b/i, 'Savings'],
  [/\brent\b/i, 'Rent'],
  [/\b(?:electricity|bill payment|postpaid|recharge|premium)\b/i, 'Bills'],
  [/\b(?:fastag|toll)\b/i, 'Transport'],
]

/**
 * The starter category a payment most likely belongs in, from (1) the merchant table, (2) words in the payee name, (3) what kind of
 * payment it is (an EMI), (4) strong words in the message, (5) a known company named anywhere in the message when there is no payee.
 * Null when nothing says (a person, an unknown shop, a cash withdrawal). A suggestion only; never decides anything.
 */
export function guessStarter(merchant: string, hint = '', kind?: TxnKind): StarterCat | null {
  if (kind === 'atm' || kind === 'income' || kind === 'refund' || kind === 'selfTransfer' || kind === 'cardBill' || kind === 'deposit') return null
  const known = merchant ? merchantFor(merchant) : null
  if (known) return known.cat
  for (const [re, cat] of CATEGORY_WORDS) if (re.test(merchant)) return cat
  if (kind === 'emi') return 'Loan EMI'
  for (const [re, cat] of HINT_WORDS) if (re.test(hint)) return cat
  if (!merchant && hint) return merchantFor(hint.slice(0, PAYEE_SPAN))?.cat ?? null
  return null
}

/** The person's own top-level category with the starter name, or null. Never creates a category. */
export const starterCategoryId = (budget: Pick<BudgetData, 'categories'>, name: string | null): string | null =>
  name === null ? null : budget.categories.find((x) => x.deletedAt === null && x.parentId === null && x.name.toLowerCase() === name.toLowerCase())?.id ?? null

/**
 * The category fields of a new candidate. `own` is your own earlier entry for this payee (or a rule); `keyword` is the fallback
 * guess from words in the message. Kept in one place so both the message scan and the statement import mark a guess the same way:
 * the review list only says "guess" when it really is one, and a guess is never enough to add a payment without a tap.
 */
export function catFields(kind: string, own: string | null, keyword: () => string | null): { categoryId: string | null; categoryGuessed?: boolean } {
  if (kind !== 'spend') return { categoryId: null }
  if (own !== null) return { categoryId: own }
  const g = keyword()
  return g === null ? { categoryId: null } : { categoryId: g, categoryGuessed: true }
}

/** The person's category for the guess (see guessStarter), or null. */
export function guessCategory(budget: Pick<BudgetData, 'categories'>, merchant: string, hint = '', kind?: TxnKind): string | null {
  return starterCategoryId(budget, guessStarter(merchant, hint, kind))
}

export interface NewInstrument {
  bank: string
  last4: string
  kind: InstrumentKind
  /** Payments in this list that name it. */
  uses: number
}

/** Cards and accounts the messages name that the user has not added yet (needs bank, digits and what it is). */
export function newInstruments(cands: Candidate[]): NewInstrument[] {
  const out = new Map<string, NewInstrument>()
  for (const c of cands) {
    // An FD, TD, RD or sweep message is about a deposit: never offer its digits as a card or account to add.
    if (c.nature === 'ownMoney' && c.ownKind && DEPOSIT_KINDS.has(c.ownKind)) continue
    if (c.instrumentId !== null || !c.bank || !c.last4 || !c.source || c.last4.length < 4) continue
    const key = `${c.bank}|${c.last4}|${c.source}`
    const cur = out.get(key)
    if (cur) cur.uses++
    else out.set(key, { bank: c.bank, last4: c.last4, kind: c.source, uses: 1 })
  }
  return [...out.values()].sort((a, b) => b.uses - a.uses)
}

/** After the user adds a card or account: points every payment that named it at it, and sets how it was paid. */
export function attachInstrument(cands: Candidate[], inst: PayInstrument, bank: string, last4: string): Candidate[] {
  return cands.map((c) => (c.instrumentId === null && c.bank === bank && c.last4 === last4 && c.source === inst.kind ? { ...c, instrumentId: inst.id, mode: modeFor({ mode: c.mode }, inst) } : c))
}

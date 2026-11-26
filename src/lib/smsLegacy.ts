import { hasDeposit, stripDeposit } from './ownMoney'

/**
 * FROZEN: how the reader named the payee, the card digits and the reference BEFORE Round 43, kept only to work out the fingerprint a
 * message had then (smsParse.legacyFingerprint). Fingerprints are ids (budget.smsSeen, Inbox item ids), and ids never change: a message
 * someone already added or skipped must not come back on the next scan just because the reader now names its payee better.
 * Never "improve" this file. The live reader is smsParse.ts.
 */

const TAIL = /\b(not you|if not|if this was not|to block|sms block|to report|to dispute|to stop|call \d|call us|for any|click|avl\b|available (?:bal|limit)|bal(?:ance)?:)/i

const LAST4 = [
  // hidden digits then a long number: the last four are the card/account tail ("XXXXX948086" -> 8086)
  /(?:a\/c|\bac\b|acct?|account|card)[^\d\n]{0,25}?[x*•]+\s?\d*?(\d{4})\b/i,
  /(?:a\/c|\bac\b|acct?|account|card)[^\d\n]{0,25}?[x*•]+\s?(\d{3})\b/i,
  // "credit card (2655)"
  /(?:card|a\/c|acct?|account)\s*\((\d{4})\)/i,
  // "from HDFC Bank A/c 7261": digits straight after the word, no x marks
  /(?:a\/c|acct?|account|card)\s*(?:no\.?|number)?\s*:?\s*(\d{4})\b(?!\d)/i,
  /(?:ending|ending with|ending in|no\.?)\s*(?:[x*•]+\s?)?(\d{4})\b/i,
  /\b[x*•]{2,}\s?(\d{3,4})\b/i,
]

const pretty = (s: string): string => {
  const t = s.replace(/\s+/g, ' ').replace(/[.,;:\-]+$/, '').trim()
  const small = t.length > 40 ? t.slice(0, 40).trim() : t
  const flat = small === small.toUpperCase() || small === small.toLowerCase()
  return flat ? small.toLowerCase().replace(/\b\w/g, (c) => c.toUpperCase()) : small
}

const NOT_A_MERCHANT = /^(a\/c|acct|account|your|you|card|vpa|bank|ref|upi|self|the|a\b)/i

function merchantOf(full: string): string {
  // look for the payee only in the transaction part, with links and phone numbers taken out
  const cut = TAIL.exec(full)
  const head = cut ? full.slice(0, cut.index) : full
  const p2m = /UPI\/P2[MPA]\/\d+\/((?:[A-Za-z0-9 &'\-]|\.(?=\w)){2,40})/i.exec(head)
  if (p2m) return pretty(p2m[1]!)
  const ist = /\bIST\s+([A-Za-z_][A-Za-z0-9_ *&'.\-]{1,38}?)(?=\s+(?:avl|available|not)\b|[.;,]\s|\s*$)/i.exec(full)
  if (ist) return pretty(ist[1]!.replace(/^[_*]+|[_*]+$/g, ''))
  // phone numbers and long ids go, but not digits glued to a UPI handle ("shop.9012345678@bank")
  const text = head.replace(/https?:\/\/\S+|www\.\S+/gi, ' ').replace(/(^|[^\w.@])\d{10,}\b(?!@)/g, '$1 ')
  const found = merchantFrom(text)
  return /[A-Za-z]{2}/.test(found) ? found : ''
}

function merchantFrom(text: string): string {
  // "sent via UPI from <bank> A/c *1234 to RAHUL SHARMA rahul.s@okaxis": the NAME in front of the handle is the payee, better than the handle's own letters.
  const named = /\bto\s+(?!vpa\b)([A-Za-z][A-Za-z .'\-]{1,38}?)\s+(?:vpa\s+)?[\w.\-]{2,}@[\w.]+/i.exec(text)
  if (named && !NOT_A_MERCHANT.test(named[1]!) && /[A-Za-z]{2}/.test(named[1]!)) return pretty(named[1]!.replace(/\s+(ltd|pvt|limited)\.?$/i, ''))
  const vpa = /\b(?:to|towards)\s+(?:vpa\s+)?([\w.\-]{2,}@[\w.]+)/i.exec(text)
  if (vpa) return pretty((vpa[1] ?? '').split('@')[0]!.replace(/[._\-]?\d{6,}$/g, '').replace(/[._]+/g, ' '))
  const p2m = /UPI\/P2[MPA]\/\d+\/((?:[A-Za-z0-9 &'\-]|\.(?=\w)){2,40})/i.exec(text)
  if (p2m) return pretty(p2m[1]!)
  const payee = /;\s*([A-Za-z0-9 .&'\-*]{2,30}?)\s+credited/i.exec(text)
  if (payee && !NOT_A_MERCHANT.test(payee[1]!)) return pretty(payee[1]!)
  // "... on 05-Nov-26 on AMAZON. Avl Limit" (ICICI card): the payee follows the date
  const onDate = /\bon\s+\d{1,2}[-/ ][A-Za-z0-9]{2,3}[-/ ]\d{2,4}\s+on\s+((?:\d{1,3}-?)?[A-Za-z_](?:[A-Za-z0-9 &'\-*_]|\.(?=\w)){1,34}?)(?=\s+(?:avl|available|not|if|call)\b|\.(?=\s|$)|[;,(]|\s*$)/i.exec(text)
  if (onDate) return pretty(onDate[1]!.replace(/\s+(ltd|pvt|limited)\.?$/i, ''))
  // a payee may start with a digit ("7-Eleven", "1MG") but never be a bare number or time ("at 5 November", "at 10:15")
  const at = /\b(?:at|trf to|to|towards)\s+((?:\d{1,3}-?)?[A-Za-z_](?:[A-Za-z0-9 &'\-*_]|\.(?=\w)){1,34}?)(?=\s+(?:on|ref\w*|upi|avl|avail|not|if|call|via|dated|using|from|for|ending)\b|\s+\d|\.(?=\s|$)|[;,(]|\s*$)/i.exec(text)
  if (at && !NOT_A_MERCHANT.test(at[1]!)) return pretty(at[1]!.replace(/^_+/, '').replace(/\s+(ltd|pvt|limited)\.?$/i, ''))
  return ''
}

/** The parts of the old fingerprint key: the old reference, card digits and payee, read the old way. */
export function legacyParts(text: string): { ref: string | null; last4: string | null; merchant: string } {
  const plain = stripDeposit(text)
  let last4: string | null = null
  for (const re of LAST4) {
    const m = re.exec(plain)
    if (m?.[1]) { last4 = m[1]; break }
  }
  const ref = /(?:ref(?:erence)?(?:\s*no\.?)?|rrn|utr|upi)[:\s./-]*(\d{9,})/i.exec(plain)?.[1] ?? /\b(\d{12})\b/.exec(plain)?.[1] ?? null
  const merchant = merchantOf(text)
  return { ref, last4, merchant: hasDeposit(merchant) ? '' : merchant }
}

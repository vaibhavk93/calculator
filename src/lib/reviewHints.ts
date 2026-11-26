import { categoryUsable, countsAsSpend, recentCategoryIds, ruleFor, type BudgetData } from './budget'
import { amountKey } from './dupes'
import { learnedFor, type InboxItem } from './inbox'
import { merchantFor } from './merchants'
import { payeeKey, payeeKindFor, sameName } from './payeeKey'
import { guessCategory, starterCategoryId } from './smsParse'

/**
 * What a review card needs to ask about one Inbox item, and the ranked answers to offer as tappable pills. Pure: reads the budget,
 * changes nothing, keeps nothing. Nothing here adds an entry; Auto mode still needs inbox.autoAddCheck (a payee confirmed twice).
 *
 * Data shape (docs/rounds/R43-sms.md):
 *   reviewNeeds(budget, item) -> { confidence: 'high' | 'medium' | 'low', score: 0..1, missing: Need[], maybeSameAs: string[] }
 *   Need = { field: 'category' | 'payee' | 'selfTransfer' | 'card', why, categories?: Choice[], payees?: PayeeChoice[], answers?: [...] }
 */

export type ChoiceSource = 'rule' | 'learned' | 'correction' | 'history' | 'table' | 'keyword' | 'kind' | 'recent'

export interface Choice {
  categoryId: string
  /** Plain words for the pill's hint ("You changed Swiggy to Food"). */
  why: string
  source: ChoiceSource
}

export interface PayeeChoice {
  name: string
  why: string
}

export type NeedField = 'category' | 'payee' | 'selfTransfer' | 'card'

export interface Need {
  field: NeedField
  /** Why it is asked, in plain words. */
  why: string
  /** field 'category': best first, at most 5. */
  categories?: Choice[]
  /** field 'payee': names paid before, best first, at most 5. */
  payees?: PayeeChoice[]
  /** field 'selfTransfer': the answers to offer, in order (payeeKey.PayeeKindName). */
  answers?: ('self' | 'person' | 'merchant')[]
}

export interface ReviewNeeds {
  /** 'high': nothing to ask; 'medium': one thing, or only a guess; 'low': the card cannot be approved as it is. */
  confidence: 'high' | 'medium' | 'low'
  score: number
  missing: Need[]
  /** Other pending items that may be the same payment (same amount, minutes apart, not merged). The card can say "Maybe the same as ...". */
  maybeSameAs: string[]
}

export const MAX_CHOICES = 5
export const MAYBE_SAME_MS = 2 * 3600_000

type Item = Pick<InboxItem, 'merchant' | 'date' | 'kind' | 'categoryId' | 'why' | 'person'> & Partial<Pick<InboxItem, 'txn' | 'nature' | 'direction' | 'instrumentId' | 'last4' | 'unnamed' | 'id' | 'amount' | 'time' | 'status' | 'mode' | 'bank'>>

const sameP = (a: string, b: string) => a.trim().toLowerCase() === b.trim().toLowerCase() || sameName(a, b)

/**
 * Ranked categories for one payment: your rule, what you confirmed, what you corrected (an entry for this payee whose category you
 * changed: the new one), your entries for this payee (most used first), the merchant table, words in the name, the kind of payment, then
 * your recent categories so there is always something to tap. Each category once, every one still usable. For a payment to a PERSON nothing
 * is guessed (no table, words or kind): only what you did before and your recent categories.
 */
export function categoryChoices(budget: BudgetData, item: Item, n = MAX_CHOICES): Choice[] {
  const out: Choice[] = []
  const add = (id: string | null | undefined, why: string, source: ChoiceSource) => {
    if (!id || out.length >= n || out.some((c) => c.categoryId === id) || !categoryUsable(budget, id)) return
    out.push({ categoryId: id, why, source })
  }
  const name = item.merchant.trim()
  if (name) {
    const rule = ruleFor(budget, name)
    add(rule?.categoryId, `Your rule: ${rule?.match}`, 'rule')
    const l = learnedFor(budget, payeeKey(name))
    add(l?.categoryId, `You tagged ${name} like this before`, 'learned')
    const mine = budget.expenses.filter((e) => e.deletedAt === null && countsAsSpend(e) && e.categoryId !== null && e.note.trim() !== '' && sameP(e.note, name))
    const corrected = mine.filter((e) => e.edits?.some((x) => x.field === 'category')).sort((a, b) => (a.date < b.date ? 1 : -1))
    for (const e of corrected) add(e.categoryId, `You changed ${name} to this`, 'correction')
    const counts = new Map<string, { n: number; last: string }>()
    for (const e of mine) { const c = counts.get(e.categoryId!) ?? { n: 0, last: '' }; counts.set(e.categoryId!, { n: c.n + 1, last: e.date > c.last ? e.date : c.last }) }
    for (const [id] of [...counts].sort((a, b) => b[1].n - a[1].n || (a[1].last < b[1].last ? 1 : -1))) add(id, `Your entries for ${name}`, 'history')
  }
  const guessed = item.why.startsWith('A guess')
  if (item.categoryId && !(guessed && item.person)) add(item.categoryId, item.why || 'Suggested', guessed ? 'keyword' : 'history')
  if (!item.person) {
    const known = name ? merchantFor(name) : null
    add(guessCategory(budget, name, '', item.txn), known ? `${known.name} is usually this` : item.txn === 'emi' && !name ? 'An EMI is usually a loan' : 'A guess from the name', known ? 'table' : item.txn === 'emi' ? 'kind' : 'keyword')
    if (item.txn === 'autopay') add(starterCategoryId(budget, 'Bills'), 'Autopay is often a bill', 'kind')
  }
  for (const id of recentCategoryIds(budget, n, item.date.slice(0, 7))) add(id, 'You used this recently', 'recent')
  return out
}

/** Names paid before, for a payment whose message names nobody: same amount first, then the most recent. */
export function payeeChoices(budget: BudgetData, item: Item, n = MAX_CHOICES): PayeeChoice[] {
  const out: PayeeChoice[] = []
  const add = (name: string, why: string) => { if (name && out.length < n && !out.some((p) => sameP(p.name, name))) out.push({ name, why }) }
  const live = budget.expenses.filter((e) => e.deletedAt === null && countsAsSpend(e) && e.note.trim() !== '').sort((a, b) => (a.date < b.date ? 1 : -1))
  if (item.amount) for (const e of live) if (amountKey(e.amount) === amountKey(item.amount)) add(e.note.trim(), 'Same amount as before')
  for (const e of live) add(e.note.trim(), 'Paid recently')
  return out
}

const UNNAMED_WHY = { qr: 'Paid by QR code: the message does not name the shop.', phone: 'Paid to a phone number: the message does not name who.' } as const

/** True when the payee's name is the name on one of your own saved accounts (the holder). */
function holderMatch(budget: BudgetData, name: string): string | null {
  if (!name) return null
  const i = budget.instruments.find((x) => x.deletedAt === null && x.kind === 'bank' && !!x.holder && sameName(x.holder, name) && sameName(name, x.holder))
  return i ? i.name : null
}

/**
 * What to ask on the review card for this item, with the answers to offer. Own money (an FD, a card bill) and money in ask nothing here:
 * they are listed apart and never become a spend by a tap on a category.
 */
export function reviewNeeds(budget: BudgetData, item: Item, others: readonly Item[] = []): ReviewNeeds {
  const missing: Need[] = []
  const own = item.nature === 'ownMoney' || item.direction === 'in' || item.kind !== 'spend'
  if (!own) {
    const taught = payeeKindFor(budget.payeeKinds, payeeKey(item.merchant))
    // A transfer to yourself? Asked when the payee looks like a person (or a bank transfer to a name) and the person never said who it is.
    const holder = holderMatch(budget, item.merchant)
    if (taught === null && (holder || (item.person && item.merchant !== '') || (item.mode === 'netbanking' && item.merchant !== '' && !merchantFor(item.merchant)))) {
      missing.push({ field: 'selfTransfer', why: holder ? `${item.merchant} is the name on your ${holder}: is this your own account?` : `Is ${item.merchant} your own account, someone else, or a shop?`, answers: holder ? ['self', 'person', 'merchant'] : ['person', 'self', 'merchant'] })
    }
    if (item.merchant.trim() === '' && item.txn !== 'atm' && item.txn !== 'emi') {
      missing.push({ field: 'payee', why: item.unnamed ? UNNAMED_WHY[item.unnamed] : 'The message does not say who was paid.', payees: payeeChoices(budget, item) })
    }
    // A guess on a person (an item saved before that rule) is no category at all.
    const usable = item.categoryId !== null && categoryUsable(budget, item.categoryId) && !(item.person && item.why.startsWith('A guess'))
    const guess = usable && item.why.startsWith('A guess') && !item.person
    if (!usable || guess) {
      missing.push({ field: 'category', why: guess ? 'A guess from the name: check it.' : item.txn === 'atm' ? 'Cash taken out: what was it for?' : item.person ? 'Paid to a person: what was it for?' : 'No category yet.', categories: categoryChoices(budget, item) })
    }
    if (!item.instrumentId && item.last4) missing.push({ field: 'card', why: `The card or account ending ${item.last4} is not saved yet.` })
  }
  const weight: Record<NeedField, number> = { category: 0.4, payee: 0.3, selfTransfer: 0.3, card: 0.1 }
  let score = 1
  for (const m of missing) score -= m.field === 'category' && m.why.startsWith('A guess') ? 0.2 : weight[m.field]
  score = Math.max(0, Math.round(score * 100) / 100)
  const maybeSameAs = others.filter((o) => o.id !== item.id && maybeSame(item, o)).map((o) => o.id!).filter(Boolean)
  return { confidence: score >= 0.8 ? 'high' : score >= 0.5 ? 'medium' : 'low', score, missing, maybeSameAs }
}

/** Same direction and amount, both still waiting, within MAYBE_SAME_MS (or the same day when a time is missing): worth a "maybe the same?" hint. */
function maybeSame(a: Item, b: Item): boolean {
  if (!a.amount || !b.amount || amountKey(a.amount) !== amountKey(b.amount)) return false
  if ((a.direction ?? 'out') !== (b.direction ?? 'out') || (b.status && b.status !== 'pending')) return false
  if (a.time !== undefined && b.time !== undefined) return Math.abs(a.time - b.time) <= MAYBE_SAME_MS
  return a.date === b.date
}

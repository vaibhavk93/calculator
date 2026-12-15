import type { NetworkId } from './budget'

/**
 * The bank and card list for the add-card pickers (R1-10, P6-13 data). Bundled in the app: no network call (gap 20).
 * Design: docs/budget/r1-phase3-limits-notifications-design.md, R1-10.
 *
 * STARTER LIST, NOT YET CHECKED (R0-2). Rules that keep a wrong name from ever reaching a person:
 * - A card or wallet is offered only when `checked` holds the date and the issuer's own https page it was checked on. Every entry
 *   below has `checked: null`, so today the card picker offers only "My card isn't listed" and no wallet is offered.
 * - The only card and wallet names here are the ones drawn on the boards (F6-3f: the six HDFC cards; F6-3d: the five wallets).
 *   None was invented, and none was checked against the bank's page: "Tata Neo" vs "Tata Neu" and whether "Regalia" is still sold
 *   are open (conflict C9). Their networks are left unknown ([]), so the form asks.
 * - The banks are the app's current KNOWN_BANKS (already shipping), in the drawn order. Their `domains` are the banks' main public
 *   sites, used only to check a source URL; R0-2 confirms them when it stamps the first card of each bank.
 * - Nothing here is saved: picking writes PayInstrument.bank / variant / name / network as text, so this list can change freely.
 */

/** When the list was last reviewed as a whole. Shown nowhere; for the refresh checklist. */
export const CATALOG_REVIEWED = '2026-12-15'

/** A check on the issuer's own page. A name without one is never offered. */
export interface SourceCheck {
  /** YYYY-MM-DD */
  on: string
  /** https, on one of the bank's (or wallet's) domains */
  url: string
}

export type CatalogKind = 'credit' | 'debit' | 'bank'

export interface CatalogBank {
  /** Stable, never changed: 'hdfc', 'icici', 'sbi'... */
  id: string
  /** As saved in PayInstrument.bank (today's KNOWN_BANKS spelling). */
  name: string
  /** Used in a filled-in card name: "HDFC" + "Regalia". */
  short: string
  /** Search words and old spellings; every KNOWN_BANKS string maps to a name or an alias (or NOT_BANKS). */
  aliases: readonly string[]
  /** The bank's own sites, for checking card sources. */
  domains: readonly string[]
  /** Which "What are you adding?" choices list it. */
  kinds: readonly CatalogKind[]
}

export interface CatalogCard {
  /** Stable: 'hdfc-regalia' */
  id: string
  bankId: string
  /** Product name as on the bank's page; saved in PayInstrument.variant. */
  name: string
  /** Empty = unknown (the form asks). */
  networks: readonly NetworkId[]
  /** Null = starter, unchecked: never offered. */
  checked: SourceCheck | null
}

export interface CatalogWallet {
  id: string
  name: string
  aliases: readonly string[]
  /** The wallet's own sites, for checking its source (a design addition: test 3 needs a domain to check against). */
  domains: readonly string[]
  checked: SourceCheck | null
}

const ALL: readonly CatalogKind[] = ['credit', 'debit', 'bank']

/** Drawn order first (HDFC, ICICI, SBI, Axis, Kotak, IDFC FIRST, Yes, IndusInd, RBL, Federal), then the rest of KNOWN_BANKS. */
export const CATALOG_BANKS: readonly CatalogBank[] = [
  { id: 'hdfc', name: 'HDFC Bank', short: 'HDFC', aliases: ['HDFC'], domains: ['hdfcbank.com'], kinds: ALL },
  { id: 'icici', name: 'ICICI Bank', short: 'ICICI', aliases: ['ICICI'], domains: ['icicibank.com'], kinds: ALL },
  { id: 'sbi', name: 'State Bank of India', short: 'SBI', aliases: ['SBI', 'State Bank', 'SBI Card'], domains: ['sbi.co.in', 'onlinesbi.sbi', 'sbicard.com'], kinds: ALL },
  { id: 'axis', name: 'Axis Bank', short: 'Axis', aliases: ['Axis'], domains: ['axisbank.com'], kinds: ALL },
  { id: 'kotak', name: 'Kotak Mahindra Bank', short: 'Kotak', aliases: ['Kotak', 'Kotak Bank'], domains: ['kotak.com'], kinds: ALL },
  { id: 'idfc-first', name: 'IDFC First Bank', short: 'IDFC FIRST', aliases: ['IDFC FIRST Bank', 'IDFC', 'IDFC Bank'], domains: ['idfcfirstbank.com'], kinds: ALL },
  { id: 'yes', name: 'Yes Bank', short: 'Yes', aliases: ['YES BANK'], domains: ['yesbank.in'], kinds: ALL },
  { id: 'indusind', name: 'IndusInd Bank', short: 'IndusInd', aliases: ['IndusInd'], domains: ['indusind.com'], kinds: ALL },
  { id: 'rbl', name: 'RBL Bank', short: 'RBL', aliases: ['RBL', 'Ratnakar Bank'], domains: ['rblbank.com'], kinds: ALL },
  { id: 'federal', name: 'Federal Bank', short: 'Federal', aliases: ['Federal'], domains: ['federalbank.co.in'], kinds: ALL },
  { id: 'pnb', name: 'Punjab National Bank', short: 'PNB', aliases: ['PNB'], domains: ['pnbindia.in'], kinds: ALL },
  { id: 'bob', name: 'Bank of Baroda', short: 'Bank of Baroda', aliases: ['BOB', 'Baroda'], domains: ['bankofbaroda.in'], kinds: ALL },
  { id: 'canara', name: 'Canara Bank', short: 'Canara', aliases: ['Canara'], domains: ['canarabank.com'], kinds: ALL },
  { id: 'union', name: 'Union Bank of India', short: 'Union Bank', aliases: ['Union Bank'], domains: ['unionbankofindia.co.in'], kinds: ALL },
  { id: 'au', name: 'AU Small Finance Bank', short: 'AU', aliases: ['AU Bank'], domains: ['aubank.in'], kinds: ALL },
  { id: 'standard-chartered', name: 'Standard Chartered', short: 'Standard Chartered', aliases: ['Standard Chartered Bank', 'StanChart'], domains: ['sc.com'], kinds: ALL },
  { id: 'hsbc', name: 'HSBC', short: 'HSBC', aliases: ['HSBC Bank'], domains: ['hsbc.co.in'], kinds: ALL },
  // Issues credit cards only in India: not offered for a debit card or a bank account.
  { id: 'amex', name: 'American Express', short: 'Amex', aliases: ['Amex'], domains: ['americanexpress.com'], kinds: ['credit'] },
  { id: 'boi', name: 'Bank of India', short: 'Bank of India', aliases: ['BOI'], domains: ['bankofindia.co.in'], kinds: ALL },
  { id: 'indian', name: 'Indian Bank', short: 'Indian Bank', aliases: [], domains: ['indianbank.in'], kinds: ALL },
  { id: 'idbi', name: 'IDBI Bank', short: 'IDBI', aliases: ['IDBI'], domains: ['idbibank.in'], kinds: ALL },
  { id: 'bandhan', name: 'Bandhan Bank', short: 'Bandhan', aliases: ['Bandhan'], domains: ['bandhanbank.com'], kinds: ALL },
  { id: 'south-indian', name: 'South Indian Bank', short: 'South Indian Bank', aliases: ['SIB'], domains: ['southindianbank.com'], kinds: ALL },
  // A payments bank cannot issue credit cards. Whether it should stay listed at all is open (C9, RBI restrictions of 2024).
  { id: 'paytm-payments', name: 'Paytm Payments Bank', short: 'Paytm', aliases: ['Paytm Bank'], domains: ['paytmbank.com'], kinds: ['debit', 'bank'] },
]

/** Starter cards: only the six drawn on F6-3f, all unchecked (never offered until R0-2 stamps them). */
export const CATALOG_CARDS: readonly CatalogCard[] = [
  { id: 'hdfc-regalia', bankId: 'hdfc', name: 'Regalia', networks: [], checked: null },
  { id: 'hdfc-millennia', bankId: 'hdfc', name: 'Millennia', networks: [], checked: null },
  { id: 'hdfc-swiggy', bankId: 'hdfc', name: 'Swiggy HDFC Bank', networks: [], checked: null },
  { id: 'hdfc-tata-neo', bankId: 'hdfc', name: 'Tata Neo', networks: [], checked: null },
  { id: 'hdfc-infinia', bankId: 'hdfc', name: 'Infinia', networks: [], checked: null },
  { id: 'hdfc-pixel', bankId: 'hdfc', name: 'Pixel', networks: [], checked: null },
]

/** Starter wallets: the five chips drawn on F6-3d, all unchecked. */
export const CATALOG_WALLETS: readonly CatalogWallet[] = [
  { id: 'paytm', name: 'Paytm', aliases: [], domains: ['paytm.com'], checked: null },
  { id: 'phonepe', name: 'PhonePe', aliases: ['Phone Pe'], domains: ['phonepe.com'], checked: null },
  { id: 'amazon-pay', name: 'Amazon Pay', aliases: [], domains: ['amazon.in'], checked: null },
  { id: 'mobikwik', name: 'Mobikwik', aliases: ['MobiKwik'], domains: ['mobikwik.com'], checked: null },
  { id: 'freecharge', name: 'Freecharge', aliases: [], domains: ['freecharge.in'], checked: null },
]

/** Strings in KNOWN_BANKS that are not banks (kept so old saved values still read as typed): 'Tata Neu' (a card brand). */
export const NOT_BANKS: readonly string[] = ['Tata Neu']

const MAX_KEY = 40

/** Lower case, accents and punctuation removed, "&" as "and", spaces collapsed, at most 40 characters. */
export function searchKey(text: string): string {
  return text
    .slice(0, 200)
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/&/g, ' and ')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim()
    .slice(0, MAX_KEY)
    .trim()
}

/** 0: the whole key starts with the query; 1: a word starts with it; 2: anywhere; null: no match. */
function rankIn(key: string, q: string): number | null {
  if (key.startsWith(q)) return 0
  if (` ${key}`.includes(` ${q}`)) return 1
  return key.includes(q) ? 2 : null
}

function ranked<T>(items: readonly T[], q: string, keys: (t: T) => string[]): T[] {
  const hits: { t: T; rank: number; i: number }[] = []
  items.forEach((t, i) => {
    let best: number | null = null
    for (const k of keys(t)) {
      const r = rankIn(searchKey(k), q)
      if (r !== null && (best === null || r < best)) best = r
    }
    if (best !== null) hits.push({ t, rank: best, i })
  })
  return hits.sort((a, b) => a.rank - b.rank || a.i - b.i).map((h) => h.t)
}

/** Banks for one kind, in list order. */
export function banksFor(kind: CatalogKind): CatalogBank[] {
  return CATALOG_BANKS.filter((b) => b.kinds.includes(kind))
}

/** Search: empty query gives banksFor(kind). Otherwise matches name, short and aliases; ranked: whole-name prefix, word start, anywhere; ties in list order. */
export function searchBanks(kind: CatalogKind, query: string): CatalogBank[] {
  const q = searchKey(query)
  if (!q) return banksFor(kind)
  return ranked(banksFor(kind), q, (b) => [b.name, b.short, ...b.aliases])
}

/** The catalog bank a saved `bank` string means (exact searchKey match on name or alias), or null (typed by hand, or a NOT_BANKS value). */
export function bankFor(saved: string): CatalogBank | null {
  const k = searchKey(saved)
  if (!k || NOT_BANKS.some((x) => searchKey(x) === k)) return null
  return CATALOG_BANKS.find((b) => searchKey(b.name) === k || b.aliases.some((a) => searchKey(a) === k)) ?? null
}

/**
 * Checked cards of one bank, list order. `includeUnchecked` is for tests and the refresh checklist only; screens never pass it.
 * `from` replaces the bundled list (tests only).
 */
export function cardsForBank(bankId: string, opts: { includeUnchecked?: boolean; from?: readonly CatalogCard[] } = {}): CatalogCard[] {
  return (opts.from ?? CATALOG_CARDS).filter((c) => c.bankId === bankId && (opts.includeUnchecked === true || c.checked !== null))
}

/** Checked cards of one bank matching `query`. The bank's own short name or name at the start of the query is ignored ("hdfc reg" finds Regalia). */
export function searchCards(bankId: string, query: string, from?: readonly CatalogCard[]): CatalogCard[] {
  const cards = cardsForBank(bankId, { from })
  const bank = CATALOG_BANKS.find((b) => b.id === bankId)
  let q = searchKey(query)
  for (const word of bank ? [bank.name, bank.short, ...bank.aliases].map(searchKey).sort((a, b) => b.length - a.length) : []) {
    if (word && (q === word || q.startsWith(`${word} `))) {
      q = q.slice(word.length).trim()
      break
    }
  }
  return q ? ranked(cards, q, (c) => [c.name]) : cards
}

/** The catalog card a saved instrument means (its bank and variant), or null. Only checked cards. Used by Edit card to show the picked card. */
export function cardFor(bank: string, variant: string | undefined, from?: readonly CatalogCard[]): CatalogCard | null {
  const b = bankFor(bank)
  const v = variant === undefined ? '' : searchKey(variant)
  if (!b || !v) return null
  return cardsForBank(b.id, { from }).find((c) => searchKey(c.name) === v) ?? null
}

/** What picking a card fills in: name ("HDFC Regalia"; the card name alone when it already holds the bank's short name), variant, and network when the card has exactly one. */
export function fillFromCard(bank: CatalogBank, card: CatalogCard): { name: string; variant: string; network: NetworkId | null } {
  const holds = ` ${searchKey(card.name)} `.includes(` ${searchKey(bank.short)} `)
  return {
    name: (holds ? card.name : `${bank.short} ${card.name}`).slice(0, 40),
    variant: card.name.slice(0, 40),
    network: card.networks.length === 1 ? card.networks[0]! : null,
  }
}

/** Checked wallets, list order. `from` replaces the bundled list (tests only). */
export function walletsListed(from: readonly CatalogWallet[] = CATALOG_WALLETS): CatalogWallet[] {
  return from.filter((w) => w.checked !== null)
}

import { describe, expect, it } from 'vitest'
import { KNOWN_BANKS, dayKey } from './budget'
import {
  CATALOG_BANKS,
  CATALOG_CARDS,
  CATALOG_REVIEWED,
  CATALOG_WALLETS,
  NOT_BANKS,
  bankFor,
  banksFor,
  cardFor,
  cardsForBank,
  fillFromCard,
  searchBanks,
  searchCards,
  searchKey,
  walletsListed,
  type CatalogCard,
  type SourceCheck,
} from './cardCatalog'
import catalogSrc from './cardCatalog.ts?raw'

/** R1-10 (design: docs/budget/r1-phase3-limits-notifications-design.md). The starter list is unchecked, so nothing is offered yet. */

const KEBAB = /^[a-z0-9]+(-[a-z0-9]+)*$/
const hdfc = CATALOG_BANKS.find((b) => b.id === 'hdfc')!

describe('the data', () => {
  it('ids are unique kebab case; every card names a real bank; every bank has a name, short name and domain (test 1)', () => {
    const ids = [...CATALOG_BANKS, ...CATALOG_CARDS, ...CATALOG_WALLETS].map((x) => x.id)
    expect(new Set(ids).size).toBe(ids.length)
    for (const id of ids) expect(id).toMatch(KEBAB)
    for (const c of CATALOG_CARDS) expect(CATALOG_BANKS.some((b) => b.id === c.bankId)).toBe(true)
    for (const b of CATALOG_BANKS) {
      expect(b.name.trim()).not.toBe('')
      expect(b.short.trim()).not.toBe('')
      expect(b.domains.length).toBeGreaterThan(0)
      expect(b.kinds.length).toBeGreaterThan(0)
    }
    expect(CATALOG_REVIEWED).toMatch(/^\d{4}-\d{2}-\d{2}$/)
  })

  it('every KNOWN_BANKS string is a catalog name, an alias, or in NOT_BANKS (test 2)', () => {
    for (const k of KNOWN_BANKS) {
      const found = bankFor(k) !== null || NOT_BANKS.includes(k)
      expect(found, k).toBe(true)
    }
    // And every bank in the catalog is one that already ships: nothing new was added.
    for (const b of CATALOG_BANKS) expect((KNOWN_BANKS as readonly string[]).includes(b.name), b.name).toBe(true)
  })

  it('every checked entry has a real date not after today and an https URL on its own domain (test 3)', () => {
    const today = dayKey(new Date())
    const good = (c: SourceCheck, domains: readonly string[]) => {
      expect(c.on).toMatch(/^\d{4}-\d{2}-\d{2}$/)
      expect(c.on <= today).toBe(true)
      const u = new URL(c.url)
      expect(u.protocol).toBe('https:')
      expect(domains.some((d) => u.hostname === d || u.hostname.endsWith(`.${d}`))).toBe(true)
    }
    for (const c of CATALOG_CARDS) if (c.checked) good(c.checked, CATALOG_BANKS.find((b) => b.id === c.bankId)!.domains)
    for (const w of CATALOG_WALLETS) if (w.checked) good(w.checked, w.domains)
  })

  it('no card or wallet is offered unchecked: today nothing is offered (test 4)', () => {
    expect(cardsForBank('hdfc')).toEqual([])
    expect(cardsForBank('hdfc', { includeUnchecked: true }).map((c) => c.name)).toEqual(['Regalia', 'Millennia', 'Swiggy HDFC Bank', 'Tata Neo', 'Infinia', 'Pixel'])
    expect(searchCards('hdfc', 'reg')).toEqual([])
    expect(walletsListed()).toEqual([])
    expect(walletsListed(CATALOG_WALLETS.map((w) => ({ ...w, checked: { on: '2026-12-01', url: `https://${w.domains[0]}/` } }))).map((w) => w.name)).toEqual(['Paytm', 'PhonePe', 'Amazon Pay', 'Mobikwik', 'Freecharge'])
  })
})

describe('with checked cards (test fixture)', () => {
  const check = { on: '2026-12-01', url: 'https://www.hdfcbank.com/personal/pay/cards/credit-cards' }
  const checked: CatalogCard[] = [
    { id: 'hdfc-regalia', bankId: 'hdfc', name: 'Regalia', networks: ['visa'], checked: check },
    { id: 'hdfc-millennia', bankId: 'hdfc', name: 'Millennia', networks: ['visa', 'mastercard'], checked: check },
    { id: 'hdfc-swiggy', bankId: 'hdfc', name: 'Swiggy HDFC Bank', networks: [], checked: check },
    { id: 'hdfc-pixel', bankId: 'hdfc', name: 'Pixel', networks: [], checked: null },
  ]

  it('offered, searchable, and filled in (test 5)', () => {
    expect(cardsForBank('hdfc', { from: checked }).map((c) => c.name)).toEqual(['Regalia', 'Millennia', 'Swiggy HDFC Bank'])
    expect(searchCards('hdfc', 'hdfc reg', checked).map((c) => c.id)).toEqual(['hdfc-regalia'])
    expect(searchCards('hdfc', 'HDFC Bank', checked)).toHaveLength(3)
    expect(searchCards('hdfc', 'swig', checked).map((c) => c.id)).toEqual(['hdfc-swiggy'])
    expect(searchCards('hdfc', 'pixel', checked)).toEqual([])
    expect(searchCards('hdfc', 'zzz', checked)).toEqual([])
    expect(fillFromCard(hdfc, checked[0]!)).toEqual({ name: 'HDFC Regalia', variant: 'Regalia', network: 'visa' })
    expect(fillFromCard(hdfc, checked[1]!).network).toBeNull()
  })

  it('does not repeat the bank (test 6)', () => {
    expect(fillFromCard(hdfc, checked[2]!)).toEqual({ name: 'Swiggy HDFC Bank', variant: 'Swiggy HDFC Bank', network: null })
  })

  it('cardFor finds a checked card only (test 10)', () => {
    expect(cardFor('HDFC Bank', 'Regalia', checked)?.id).toBe('hdfc-regalia')
    expect(cardFor('hdfc', ' regalia ', checked)?.id).toBe('hdfc-regalia')
    expect(cardFor('HDFC Bank', 'Pixel', checked)).toBeNull()
    expect(cardFor('HDFC Bank', 'Regalia')).toBeNull()
    expect(cardFor('HDFC Bank', 'Diners Black', checked)).toBeNull()
    expect(cardFor('HDFC Bank', undefined, checked)).toBeNull()
    expect(cardFor('My own bank', 'Regalia', checked)).toBeNull()
  })
})

describe('search', () => {
  it('banks: empty query in the drawn order; SBI by any name; word starts before inside-word; nothing found; a long query (test 7)', () => {
    expect(searchBanks('credit', '').map((b) => b.id).slice(0, 10)).toEqual(['hdfc', 'icici', 'sbi', 'axis', 'kotak', 'idfc-first', 'yes', 'indusind', 'rbl', 'federal'])
    expect(searchBanks('credit', '')).toEqual(banksFor('credit'))
    for (const q of ['sbi', 'SBI', 'state bank', ' State   Bank ']) expect(searchBanks('debit', q)[0]?.id).toBe('sbi')
    for (const q of ['idfc first', 'IDFC First Bank', 'IDFC FIRST']) expect(searchBanks('bank', q)[0]?.id).toBe('idfc-first')
    const bank = searchBanks('credit', 'bank')
    expect(bank[0]?.id).toBe('bob') // "Bank of Baroda" starts with it
    expect(bank.map((b) => b.id)).toContain('hdfc')
    const inside = searchBanks('credit', 'dus')
    expect(inside.map((b) => b.id)).toEqual(['indusind'])
    // "in": word starts (IndusInd, Indian Bank, Bank of India...) come before inside-word matches (HDFC Bank has none; "Mahindra" does).
    const ins = searchBanks('credit', 'in')
    const kotakAt = ins.findIndex((b) => b.id === 'kotak')
    const indianAt = ins.findIndex((b) => b.id === 'indian')
    expect(indianAt).toBeGreaterThanOrEqual(0)
    expect(kotakAt).toBeGreaterThan(indianAt)
    expect(searchBanks('credit', 'zzz')).toEqual([])
    expect(() => searchBanks('credit', 'x'.repeat(200))).not.toThrow()
    expect(searchBanks('credit', 'x'.repeat(200))).toEqual([])
  })

  it('searchKey: case, accents, punctuation, "&", spaces; 40 characters (test 8)', () => {
    expect(searchKey('  HDFC   Bank ')).toBe('hdfc bank')
    expect(searchKey('Café Crédit')).toBe('cafe credit')
    expect(searchKey('A&B')).toBe('a and b')
    expect(searchKey('Swiggy-HDFC, Bank!')).toBe('swiggy hdfc bank')
    expect(searchKey('a'.repeat(60))).toHaveLength(40)
    expect(searchKey('')).toBe('')
  })

  it('bankFor: name, alias, old spelling, any case; "Tata Neu", empty and a typed bank give null (test 9)', () => {
    expect(bankFor('HDFC Bank')?.id).toBe('hdfc')
    expect(bankFor('hdfc bank')?.id).toBe('hdfc')
    expect(bankFor('HDFC')?.id).toBe('hdfc')
    expect(bankFor('SBI')?.id).toBe('sbi')
    expect(bankFor('IDFC FIRST Bank')?.id).toBe('idfc-first')
    expect(bankFor('Tata Neu')).toBeNull()
    expect(bankFor('')).toBeNull()
    expect(bankFor('My Co-op Bank')).toBeNull()
  })

  it('debit cards and bank accounts leave out credit-only issuers; credit includes them (test 11)', () => {
    expect(banksFor('credit').map((b) => b.id)).toContain('amex')
    expect(banksFor('debit').map((b) => b.id)).not.toContain('amex')
    expect(banksFor('bank').map((b) => b.id)).not.toContain('amex')
    expect(banksFor('credit').map((b) => b.id)).not.toContain('paytm-payments')
  })
})

describe('architecture (test 12)', () => {
  it('imports only types from ./budget, no network code, no raw colours', () => {
    const imports = catalogSrc.split('\n').filter((l) => /^\s*import\s/.test(l))
    expect(imports).toEqual(["import type { NetworkId } from './budget'"])
    expect(catalogSrc).not.toMatch(/\bfetch\(|XMLHttpRequest|WebSocket/)
    expect(catalogSrc).not.toMatch(/#[0-9a-fA-F]{6}\b|rgba?\(/)
  })
})

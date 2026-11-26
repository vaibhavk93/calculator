import { describe, expect, it } from 'vitest'
import type { BudgetData, BudgetExpense, PayInstrument } from './budget'
import type { InboxItem } from './inbox'
import { categoryChoices, MAX_CHOICES, MAYBE_SAME_MS, payeeChoices, reviewNeeds } from './reviewHints'

/** The review card's data layer (R43): what to ask, and the pills to offer. Synthetic names and amounts only. */

const cat = (id: string, name: string) => ({ id, name, limit: null, parentId: null, deletedAt: null })
const CATS = [cat('c-food', 'Food'), cat('c-groc', 'Groceries'), cat('c-bills', 'Bills'), cat('c-health', 'Health'), cat('c-shop', 'Shopping'), cat('c-loan', 'Loan EMI'), cat('c-tr', 'Transport')]
const bank: PayInstrument = { id: 'i-sal', name: 'Salary account', kind: 'bank', network: null, bank: 'HDFC Bank', last4: '7261', rewardNote: '', deletedAt: null }
const budget = (o: Partial<BudgetData> = {}): BudgetData => ({ overall: null, categories: CATS, instruments: [bank], expenses: [], ...o })
let n = 0
const exp = (o: Partial<BudgetExpense>): BudgetExpense => ({ id: `e${++n}`, date: '2026-11-02', amount: '100', categoryId: null, mode: null, instrumentId: null, note: '', deletedAt: null, ...o }) as BudgetExpense
const item = (o: Partial<InboxItem> = {}): InboxItem => ({
  id: `x${++n}`, date: '2026-11-05', amount: '250.00', merchant: 'Swiggy', kind: 'spend', mode: 'upi', instrumentId: 'i-sal', last4: '7261', bank: 'HDFC Bank',
  categoryId: null, why: '', person: false, status: 'pending', at: 0, nature: 'spend', ...o,
}) as InboxItem

describe('categoryChoices: ranked pills', () => {
  it('your rule, then what you corrected, then your entries, then the merchant table, each once', () => {
    const b = budget({
      rules: [{ id: 'r1', match: 'swiggy', categoryId: 'c-shop' }],
      expenses: [
        exp({ note: 'Swiggy', categoryId: 'c-groc', edits: [{ at: 1, field: 'category', from: 'c-food', to: 'c-groc' }] }),
        exp({ note: 'Swiggy', categoryId: 'c-bills' }),
        exp({ note: 'Swiggy', categoryId: 'c-bills' }),
      ],
    })
    const got = categoryChoices(b, item())
    expect(got.map((c) => [c.categoryId, c.source])).toEqual([['c-shop', 'rule'], ['c-groc', 'correction'], ['c-bills', 'history'], ['c-food', 'table']])
    expect(got[3]!.why).toBe('Swiggy is usually this')
  })
  it('a known company with nothing of yours: the table guess first, then your recent categories to fill up', () => {
    const b = budget({ expenses: [exp({ note: 'Corner shop', categoryId: 'c-shop', date: '2026-11-04' }), exp({ note: 'Bus', categoryId: 'c-tr', date: '2026-11-03' })] })
    const got = categoryChoices(b, item({ merchant: 'Apollo Pharmacy' }))
    expect(got.map((c) => c.categoryId)).toEqual(['c-health', 'c-shop', 'c-tr'])
    expect(got.map((c) => c.source)).toEqual(['table', 'recent', 'recent'])
  })
  it('an EMI with no payee is offered Loan EMI; an autopay is offered Bills', () => {
    expect(categoryChoices(budget(), item({ merchant: '', txn: 'emi' }))[0]).toMatchObject({ categoryId: 'c-loan', source: 'kind' })
    expect(categoryChoices(budget(), item({ merchant: 'Some Club', txn: 'autopay' }))[0]).toMatchObject({ categoryId: 'c-bills', source: 'kind' })
  })
  it('a payment to a PERSON gets no guess at all: only what you did before and your recent categories', () => {
    // A person whose name contains a shop word must still not be guessed (the owner's rule).
    const b = budget({ expenses: [exp({ note: 'Corner shop', categoryId: 'c-shop' })] })
    const got = categoryChoices(b, item({ merchant: 'Ravi Medicals', person: true, categoryId: 'c-health', why: 'A guess from the name. Check it' }))
    expect(got.map((c) => c.source)).toEqual(['recent'])
    expect(got.some((c) => c.categoryId === 'c-health')).toBe(false)
    // ...but your own entries for that person still come first
    const mine = budget({ expenses: [exp({ note: 'Ravi Medicals', categoryId: 'c-food' })] })
    expect(categoryChoices(mine, item({ merchant: 'Ravi Medicals', person: true }))[0]).toMatchObject({ categoryId: 'c-food', source: 'history' })
  })
  it('never more than MAX_CHOICES, and never a deleted category', () => {
    const many = budget({ categories: [...CATS, { ...cat('c-old', 'Old'), deletedAt: 5 }], expenses: CATS.map((c, i) => exp({ note: `Shop ${i}`, categoryId: c.id })).concat(exp({ note: 'X', categoryId: 'c-old' })) })
    const got = categoryChoices(many, item({ merchant: 'Unknown Place' }))
    expect(got.length).toBe(MAX_CHOICES)
    expect(got.some((c) => c.categoryId === 'c-old')).toBe(false)
  })
})

describe('payeeChoices: names to pick when the message names nobody', () => {
  it('the same amount first, then the most recent names, each once', () => {
    const b = budget({ expenses: [
      exp({ note: 'Milk man', amount: '60', date: '2026-11-04', categoryId: 'c-groc' }),
      exp({ note: 'Chai stall', amount: '250.00', date: '2026-10-01', categoryId: 'c-food' }),
      exp({ note: 'milk man', amount: '60', date: '2026-11-03', categoryId: 'c-groc' }),
    ] })
    expect(payeeChoices(b, item({ merchant: '', amount: '250' })).map((p) => p.name)).toEqual(['Chai stall', 'Milk man'])
  })
})

describe('reviewNeeds: what the card asks', () => {
  it('a known shop with your own category: nothing to ask, high confidence', () => {
    const r = reviewNeeds(budget(), item({ categoryId: 'c-food', why: 'Same as your last entry for Swiggy' }))
    expect(r).toMatchObject({ confidence: 'high', score: 1, missing: [] })
  })
  it('only a guess: asks to check the category, with the guess among the pills', () => {
    const r = reviewNeeds(budget(), item({ categoryId: 'c-food', why: 'A guess from the name. Check it' }))
    expect(r.missing.map((m) => m.field)).toEqual(['category'])
    expect(r.missing[0]!.categories![0]!.categoryId).toBe('c-food')
    expect(r.confidence).toBe('high')
    expect(r.score).toBe(0.8)
  })
  it('a QR payment that names nobody asks for the payee (with names to pick) and the category: low confidence', () => {
    const b = budget({ expenses: [exp({ note: 'Fruit cart', amount: '250.00', categoryId: 'c-groc' })] })
    const r = reviewNeeds(b, item({ merchant: '', unnamed: 'qr' }))
    expect(r.missing.map((m) => m.field)).toEqual(['payee', 'category'])
    expect(r.missing[0]!.why).toMatch(/QR code/)
    expect(r.missing[0]!.payees![0]!.name).toBe('Fruit cart')
    expect(r.confidence).toBe('low')
  })
  it('a person asks who it is (own account first when the name is on your account) and never keeps a guess', () => {
    const own = budget({ instruments: [{ ...bank, holder: 'Asha Rao' }] })
    const r = reviewNeeds(own, item({ merchant: 'Asha Rao', person: true }))
    expect(r.missing[0]).toMatchObject({ field: 'selfTransfer', answers: ['self', 'person', 'merchant'] })
    const p = reviewNeeds(budget(), item({ merchant: 'Kiran Das', person: true, categoryId: 'c-food', why: 'A guess from the name. Check it' }))
    expect(p.missing.map((m) => m.field)).toEqual(['selfTransfer', 'category'])
    expect(p.missing[0]!.answers).toEqual(['person', 'self', 'merchant'])
    expect(p.missing[1]!.why).toBe('Paid to a person: what was it for?')
  })
  it('a payee you already said is someone else is not asked again', () => {
    const b = budget({ payeeKinds: [{ key: 'kiran das', kind: 'person', at: 1 }] })
    expect(reviewNeeds(b, item({ merchant: 'Kiran Das', person: true })).missing.map((m) => m.field)).toEqual(['category'])
  })
  it('a card not saved yet is mentioned; own money and money in ask nothing', () => {
    expect(reviewNeeds(budget(), item({ instrumentId: null, last4: '4410', categoryId: 'c-food', why: 'Your rule' })).missing.map((m) => m.field)).toEqual(['card'])
    expect(reviewNeeds(budget(), item({ nature: 'ownMoney', merchant: '' })).missing).toEqual([])
    expect(reviewNeeds(budget(), item({ direction: 'in', merchant: '' })).missing).toEqual([])
  })
  it('maybeSameAs: same amount and direction, still waiting, within two hours', () => {
    const a = item({ id: 'a', time: 1_000_000 })
    const near = item({ id: 'b', time: 1_000_000 + MAYBE_SAME_MS - 1 })
    const far = item({ id: 'c', time: 1_000_000 + MAYBE_SAME_MS + 1 })
    const done = item({ id: 'd', time: 1_000_000, status: 'approved' })
    const other = item({ id: 'e', time: 1_000_000, amount: '251.00' })
    expect(reviewNeeds(budget(), a, [a, near, far, done, other]).maybeSameAs).toEqual(['b'])
  })
})

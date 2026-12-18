import { describe, expect, it } from 'vitest'
import type { Candidate } from './smsParse'
import { moneyKindOf, reviewKindOf, reviewQueue, summarise } from './messageReview'

const c = (id: string, o: Partial<Candidate> = {}): Candidate => ({ id, date: '2026-12-14', amount: '100', merchant: id, kind: 'spend', mode: null, instrumentId: null, bank: null, last4: null, source: null, categoryId: null, duplicateOfExisting: false, nature: 'spend', mergedFrom: 1, ...o }) as Candidate

describe('review payments queue', () => {
  it('orders payments that need a look, then money in, then card bills, and leaves out what needs no answer', () => {
    const q = reviewQueue([
      { c: c('bill', { kind: 'cardBill' }), cls: 'notExpense' },
      { c: c('atm', { txn: 'atm' }), cls: 'notExpense' },
      { c: c('in', { direction: 'in', nature: 'ownMoney' }), cls: 'notExpense' },
      { c: c('rec'), cls: 'recognised' },
      { c: c('look'), cls: 'look' },
    ])
    expect(q.map((x) => x.id)).toEqual(['look', 'in', 'bill'])
  })
  it('classifies kinds and money in', () => {
    expect(reviewKindOf(c('a', { kind: 'cardBill' }))).toBe('cardBill')
    expect(reviewKindOf(c('a', { direction: 'in' }))).toBe('moneyIn')
    expect(moneyKindOf({ txn: 'refund', nature: 'spend' })).toBe('refund')
    expect(moneyKindOf({ txn: 'income', nature: 'spend' })).toBe('income')
    expect(moneyKindOf({ txn: 'selfTransfer', nature: 'ownMoney' })).toBe('own')
    expect(moneyKindOf({ nature: 'spend' })).toBe('other')
  })
  it('summarises with exact money', () => {
    const s = summarise([{ id: '1', kind: 'added', amount: '0.1' }, { id: '2', kind: 'added', amount: '0.2' }, { id: '3', kind: 'skipped' }, { id: '4', kind: 'notExpense' }])
    expect(s.addedTotal.toString()).toBe('0.3')
    expect([s.total, s.added, s.skipped, s.notExpense, s.billPaid]).toEqual([4, 2, 1, 1, 0])
  })
})

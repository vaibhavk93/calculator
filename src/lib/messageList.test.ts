import { describe, expect, it } from 'vitest'
import { agoText, classify, countsOf, showsClass } from './messageList'

const base = { kind: 'spend' as const, nature: 'spend' as const, merchant: 'Blinkit', bank: 'HDFC', unnamed: undefined, txn: 'spend' as const }
const sure = { categoryId: 'c1', guess: false }

describe('classify', () => {
  it('a named payee with your own category is recognised', () => expect(classify(base, sure, false)).toBe('recognised'))
  it('a person, a guess, no category or no name needs a look', () => {
    expect(classify(base, sure, true)).toBe('look')
    expect(classify(base, { categoryId: 'c1', guess: true }, false)).toBe('look')
    expect(classify(base, { categoryId: null, guess: false }, false)).toBe('look')
    expect(classify({ ...base, merchant: 'Bank payment' }, sure, false)).toBe('look')
    expect(classify({ ...base, unnamed: 'qr' }, sure, false)).toBe('look')
  })
  it('card bills, own money, ATM and refunds are not an expense', () => {
    expect(classify({ ...base, kind: 'cardBill' }, sure, false)).toBe('notExpense')
    expect(classify({ ...base, nature: 'ownMoney' }, sure, false)).toBe('notExpense')
    expect(classify({ ...base, txn: 'atm' }, sure, false)).toBe('notExpense')
    expect(classify({ ...base, txn: 'refund' }, sure, false)).toBe('notExpense')
  })
})

describe('counts and filters', () => {
  it('All leaves out what is not an expense', () => {
    const c = countsOf(['look', 'recognised', 'recognised', 'notExpense'])
    expect(c).toEqual({ all: 3, look: 1, recognised: 2, notExpense: 1 })
    expect(showsClass('all', 'notExpense')).toBe(false)
    expect(showsClass('all', 'look')).toBe(true)
    expect(showsClass('recognised', 'look')).toBe(false)
  })
})

describe('agoText', () => {
  it('reads in plain words', () => {
    expect(agoText(1000, 1000 + 20_000)).toBe('just now')
    expect(agoText(0, 2 * 60_000)).toBe('2 min ago')
    expect(agoText(0, 90 * 60_000)).toBe('1 hr ago')
    expect(agoText(0, 49 * 3_600_000)).toBe('2 days ago')
  })
})

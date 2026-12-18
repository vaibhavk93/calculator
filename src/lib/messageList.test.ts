import { describe, expect, it } from 'vitest'
import { agoText, classify, countsOf, notExpenseView, showsClass } from './messageList'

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

describe('notExpenseView', () => {
  const b = { kind: 'spend' as const, nature: 'ownMoney' as const, txn: 'spend' as const, merchant: '', bank: 'HDFC Bank', direction: undefined, ownKind: undefined }
  it('names each kind in words and gives it one action', () => {
    expect(notExpenseView({ ...b, kind: 'cardBill' })).toMatchObject({ title: 'HDFC card bill', act: 'markPaid', actLabel: 'Mark paid' })
    expect(notExpenseView({ ...b, txn: 'refund', merchant: 'Myntra', direction: 'in' })).toMatchObject({ title: 'Refund · Myntra', act: 'addRefund' })
    expect(notExpenseView({ ...b, txn: 'selfTransfer' })).toMatchObject({ title: 'Self transfer', act: 'add' })
    expect(notExpenseView({ ...b, txn: 'atm' })).toMatchObject({ title: 'ATM withdrawal', act: 'add' })
    expect(notExpenseView({ ...b, txn: 'income', merchant: 'Acme', direction: 'in' })).toMatchObject({ title: 'Acme', act: 'addIncome', actLabel: 'Add income' })
  })
  it('money in from your own account is never offered as a plain spend (review fix)', () => {
    for (const v of [notExpenseView({ ...b, txn: 'selfTransfer', direction: 'in' }), notExpenseView({ ...b, txn: 'spend', ownKind: 'selfTransfer', direction: 'in' })]) {
      expect(v.act).toBe('leave')
      expect(v.actLabel).toBe('Not a spend')
    }
    expect(notExpenseView({ ...b, txn: 'selfTransfer', direction: 'out' }).act).toBe('add')
  })
})

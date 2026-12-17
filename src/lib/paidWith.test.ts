import { describe, expect, it } from 'vitest'
import { D, type Dec } from '../engine'
import type { BudgetData, BudgetExpense, PayInstrument } from './budget'
import { cardBill } from './cardBill'
import { billRow, paidWith } from './paidWith'

const inst = (o: Partial<PayInstrument> & Pick<PayInstrument, 'id' | 'name' | 'kind'>): PayInstrument => ({ network: null, bank: 'HDFC', last4: '', rewardNote: '', deletedAt: null, ...o })
const ex = (id: string, date: string, amount: string, mode: BudgetExpense['mode'], instrumentId: string | null, o: Partial<BudgetExpense> = {}): BudgetExpense => ({ id, date, amount, categoryId: null, mode, instrumentId, note: '', deletedAt: null, ...o })
const starterBudget = (): BudgetData => ({ overall: null, categories: [], instruments: [], expenses: [] })
const money = (v: Dec) => `₹${v.toString()}`
const day = (k: string) => k.slice(5)
const label = (i: PayInstrument) => i.name

describe('paidWith', () => {
  const instruments = [inst({ id: 'cc', name: 'Tata', kind: 'credit', statementDay: 18, dueDay: 5 }), inst({ id: 'dc', name: 'Debit', kind: 'debit' }), inst({ id: 'w', name: 'Wallet', kind: 'wallet' }), inst({ id: 'w2', name: 'Unused wallet', kind: 'wallet' })]
  const expenses = [ex('1', '2026-12-02', '100', 'credit', 'cc'), ex('2', '2026-12-03', '40', 'debit', 'dc'), ex('3', '2026-12-04', '10', 'wallet', 'w'), ex('4', '2026-12-05', '25', 'cash', null), ex('5', '2026-12-06', '5', 'upi', null)]
  const r = paidWith({ ...starterBudget(), instruments, expenses }, '2026-12', label, 'UPI default')
  it('totals add up and every entry is somewhere', () => {
    expect(r.total.toString()).toBe('180')
    expect(r.groups.reduce((t, g) => t.plus(g.total), new D(0)).toString()).toBe('180')
  })
  it('puts debit with bank and UPI, hides an unused wallet, keeps cash apart', () => {
    expect(r.groups.map((g) => g.id)).toEqual(['credit', 'bank', 'wallet', 'cash'])
    expect(r.groups[1]!.rows.map((x) => x.label).sort()).toEqual(['Debit', 'UPI default'])
    expect(r.groups[2]!.rows.map((x) => x.label)).toEqual(['Wallet'])
    expect(r.groups[3]!.total.toString()).toBe('25')
  })
  it('shares are whole percents of the total', () => {
    expect(r.groups[0]!.rows[0]!.pct).toBe(56)
  })
  it('a deleted card is not listed; a month with no spend has nothing', () => {
    const e = paidWith({ ...starterBudget(), instruments: [{ ...instruments[0]!, deletedAt: 1 }], expenses: [] }, '2026-12', label, 'x')
    expect(e.groups).toEqual([])
    expect(e.total.toString()).toBe('0')
  })
})

describe('billRow', () => {
  const card = inst({ id: 'cc', name: 'Tata', kind: 'credit', statementDay: 18, dueDay: 5 })
  const base = { ...starterBudget(), instruments: [card] }
  const bill = (expenses: BudgetExpense[]) => cardBill({ ...base, expenses }, 'cc', '2026-12-20')!
  const charge = ex('1', '2026-12-10', '9000', 'credit', 'cc')
  it('upcoming', () => {
    const w = billRow(bill([charge]), '2026-12-20', '2027-01-02', day, money)
    expect(w.hint).toBe('Due 01-05 · in 16 days · reminder 01-02')
    expect(w.amount!.toString()).toBe('9000')
  })
  it('part paid', () => {
    const w = billRow(bill([charge, ex('2', '2026-12-19', '5000', 'credit', 'cc', { settlement: 'cardBill' })]), '2026-12-20', null, day, money)
    expect(w.hint).toBe('Part paid · ₹5000 of ₹9000 · due 01-05')
    expect(w.amount!.toString()).toBe('4000')
  })
  it('paid shows the last payment and the next due day', () => {
    const w = billRow(bill([charge, ex('2', '2026-12-19', '9000', 'credit', 'cc', { settlement: 'cardBill' })]), '2026-12-20', null, day, money)
    expect(w.hint).toBe('Paid 12-19 · next due 02-05')
    expect(w.amount!.toString()).toBe('0')
  })
  it('nothing billed has no figure', () => {
    const w = billRow(bill([]), '2026-12-20', null, day, money)
    expect(w.amount).toBeNull()
    expect(w.hint).toContain('Nothing to pay')
  })
})

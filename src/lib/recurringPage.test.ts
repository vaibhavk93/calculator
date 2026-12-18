import { describe, expect, it } from 'vitest'
import { D } from '../engine'
import type { BudgetExpense, PayInstrument, RecurringItem } from './budget'
import { billSubline, modeForInstrument, monthPlan, paidFromWords, planSplit, rhythmOnWords } from './recurring'

const money = (v: InstanceType<typeof D>) => `₹${v.toFixed(2).replace(/\.00$/, '')}`
const at = (y: number, m: number, d: number, h = 9) => new Date(y, m - 1, d, h).getTime()
const item = (o: Partial<RecurringItem> = {}): RecurringItem => ({ id: 'r1', kind: 'bill', title: 'Netflix', amount: '649', repeat: 'monthly', categoryId: null, mode: null, instrumentId: null, cardId: 'c1', deletedAt: null, ...o })
const inst = (o: Partial<PayInstrument> = {}): PayInstrument => ({ id: 'i1', kind: 'credit', name: 'Amazon Pay', deletedAt: null, ...o }) as PayInstrument
const entry = (date: string, amount: string, o: Partial<BudgetExpense> = {}): BudgetExpense => ({ id: `e-${date}`, date, amount, categoryId: null, mode: null, instrumentId: null, note: 'x', deletedAt: null, recurringId: 'r1', ...o }) as BudgetExpense

describe('Step 5.1 Recurring page words', () => {
  it('names the rhythm and the day it lands on', () => {
    expect(rhythmOnWords('monthly', at(2026, 12, 28), 28)).toBe('Every month on the 28th')
    expect(rhythmOnWords('quarterly', at(2026, 12, 2), 2)).toBe('Every 3 months on the 2nd')
    expect(rhythmOnWords('weekly', at(2026, 12, 21), 21)).toBe('Every week on Monday')
    expect(rhythmOnWords('yearly', at(2026, 12, 28), 28)).toBe('Every year on 28 Dec')
    expect(rhythmOnWords({ n: 10, unit: 'day' }, at(2026, 12, 28), 28)).toBe('Every 10 days')
    expect(rhythmOnWords({ n: 2, unit: 'week' }, at(2026, 12, 21), 21)).toBe('Every 2 weeks on Monday')
  })
  it('an account implies its payment mode', () => {
    expect(modeForInstrument({ kind: 'credit' })).toBe('credit')
    expect(modeForInstrument({ kind: 'debit' })).toBe('debit')
    expect(modeForInstrument({ kind: 'wallet' })).toBe('wallet')
    expect(modeForInstrument({ kind: 'bank' })).toBe('netbanking')
  })
  it('says what paid it: autopay, a card, cash, or nothing', () => {
    const b = { instruments: [inst(), inst({ id: 'i2', kind: 'bank', name: 'HDFC' })] }
    expect(paidFromWords(b, item({ instrumentId: 'i1', mode: 'credit' }))).toBe('Amazon Pay card')
    expect(paidFromWords(b, item({ instrumentId: 'i2', mode: 'netbanking', autopay: true }))).toBe('HDFC autopay')
    expect(paidFromWords(b, item({ mode: 'cash' }))).toBe('Cash')
    expect(paidFromWords(b, item())).toBe('')
    expect(paidFromWords({ instruments: [inst({ deletedAt: 5 })] }, item({ instrumentId: 'i1', mode: 'credit' }))).toBe('')
  })
  it('a varying bill shows its range, or says it varies while there is no history', () => {
    const b = { instruments: [], expenses: [entry('2026-09-22', '1900'), entry('2026-10-22', '4200'), entry('2026-11-22', '2300')] }
    expect(billSubline(b, item({ varies: true, title: 'Electricity' }), money)).toBe('Varies, ₹1900 to ₹4200')
    expect(billSubline({ instruments: [], expenses: [] }, item({ varies: true }), money)).toBe('Amount varies')
    expect(billSubline({ instruments: [], expenses: [entry('2026-11-22', '2000')] }, item({ varies: true }), money)).toBe('Varies, about ₹2000')
  })
  it('keeps estimates out of the firm total and reports them apart', () => {
    const budget = { instruments: [], recurring: [item({ id: 'a', cardId: 'ca', amount: '649' }), item({ id: 'b', cardId: 'cb', title: 'Electricity', varies: true })], expenses: [entry('2026-11-22', '2800', { recurringId: 'b' }), entry('2026-12-01', '28000', { recurringId: 'z' })] }
    const rems = [{ cardId: 'ca', dueAt: at(2026, 12, 28), anchorDay: 28 }, { cardId: 'cb', dueAt: at(2026, 12, 22), anchorDay: 22 }]
    const plan = monthPlan(budget, rems, '2026-12', at(2026, 12, 13))
    const s = planSplit(plan)
    expect(s.estimate.toFixed(0)).toBe('2800')
    expect(s.firmToCome.toFixed(0)).toBe('649')
    expect(s.firm.toFixed(0)).toBe(String(28000 + 649))
  })
})

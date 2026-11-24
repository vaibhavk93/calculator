import { describe, expect, it } from 'vitest'
import { dueSoonTotal } from '../../lib/reminders'
import type { Reminder, SavedCard } from '../../lib/memory'
import { defaultValues, isError } from '../../lib/tool'
import { ALL_TOOLS, cardAmountIsPayment } from './registry'

// EVOLUTION-PLAN C2 (2026-11-24): Due's "Amounts due in the next 30 days" added a SIP card's future value (Rs 11,61,695)
// as if it were a bill. Only a payment counts now.
const DAY = 86_400_000
const now = Date.UTC(2026, 10, 24, 6)
const card = (id: string, o: Partial<SavedCard>): SavedCard => ({ id, title: id, kind: 'tool', toolId: null, inputs: null, summary: '', amount: null, amountFmt: 'money', lines: [], note: '', tags: [], pinned: false, createdAt: 0, updatedAt: 0, deletedAt: null, ...o })
const rem = (cardId: string): Reminder => ({ id: 'r' + cardId, cardId, dueAt: now + 2 * DAY, repeat: 'none', leadDays: [], done: false }) as unknown as Reminder

describe('Due total counts only money owed', () => {
  it('an EMI card counts; a SIP future value does not', () => {
    const cards = [card('emi', { toolId: 'emi', amount: '39052' }), card('sip', { toolId: 'sip', amount: '1161695' })]
    expect(dueSoonTotal([rem('emi'), rem('sip')], cards, now, cardAmountIsPayment).toFixed()).toBe('39052')
  })
  it('notes, lists and tasks keep counting (the person typed that amount)', () => {
    const cards = [card('t', { kind: 'tape', amount: '18450' }), card('k', { kind: 'task', amount: '500' })]
    expect(dueSoonTotal([rem('t'), rem('k')], cards, now, cardAmountIsPayment).toFixed()).toBe('18950')
  })
  it('a card of a calculator that no longer exists does not count', () => {
    expect(cardAmountIsPayment({ kind: 'tool', toolId: 'gone-tool' })).toBe(false)
  })
  it('projections never count: maturity, future value, pension, savings, take-home', () => {
    for (const id of ['sip', 'step-up-sip', 'lumpsum', 'fd', 'rd', 'ppf', 'nps', 'epf', 'ssy', 'kvp', 'nsc', 'prepayment', 'extra-emi', 'in-hand-salary', 'reverse-emi']) {
      expect(cardAmountIsPayment({ kind: 'tool', toolId: id }), id).toBe(false)
    }
  })
  it('every calculator marked as a payment has a money headline with its own defaults', () => {
    const marked = ALL_TOOLS.filter((t) => t.heroIsPayment)
    expect(marked.map((t) => t.id).sort()).toEqual(['advance-tax', 'amortisation', 'capital-gains', 'discount', 'emi', 'fuel-cost', 'goal-sip', 'goal-sip-date', 'gold-bill', 'gst', 'rate-change', 'tip'])
    for (const t of marked) {
      const out = t.compute(defaultValues(t))
      if (isError(out)) continue // a default that needs more input is fine; the flag is about the headline when there is one
      const main = out.rows.find((r) => r.main)
      // rate-change's headline is the new EMI in one mode and the new loan term (text) in its default mode; a text or number
      // headline is never added as money anyway (amountFmt check in dueSoonTotal).
      if (t.id === 'rate-change') continue
      expect(main?.fmt, t.id).toBe('money')
    }
  })
})

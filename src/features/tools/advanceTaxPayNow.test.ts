import { afterEach, describe, expect, it, vi } from 'vitest'
import { ALL_TOOLS } from './registry'
import { defaultValues } from '../../lib/tool'

/**
 * Evaluation J44: "advance tax installments, I owe 1.2 lakh this year". The screen answered "interest if you never pay",
 * not the question asked. Expected values worked by hand from Income-tax Act 2025 s.408 (15/45/75/100%) and s.425 (3% on
 * the shortfall at each of the first three dates), interest on amounts rounded down to Rs 100 (Rules 2026 r.269(c)).
 */
const spec = ALL_TOOLS.find((t) => t.id === 'advance-tax')!
const run = (over: Record<string, string>) => {
  const out = spec.compute({ ...defaultValues(spec), tds: '', ...over })
  if ('error' in out) throw new Error(out.error)
  return out
}
const row = (out: ReturnType<typeof run>, label: RegExp) => out.rows.find((r) => label.test(r.label))

afterEach(() => vi.useRealTimers())

describe('advance tax leads with what to pay next', () => {
  it('25 Nov 2026, ₹1,20,000 due, nothing paid: pay ₹90,000 by 15 Dec 2026; ₹2,160 interest already due for June and September', () => {
    vi.useFakeTimers()
    vi.setSystemTime(new Date(2026, 10, 25, 10, 0))
    const out = run({ tax: '120000' })
    expect(out.rows[0]!.label).toBe('Pay by 15 Dec 2026')
    expect(out.rows[0]!.main).toBe(true)
    expect(String(out.rows[0]!.value)).toBe('90000')
    // 3% × 18,000 (June shortfall) + 3% × 54,000 (September shortfall) = 540 + 1,620
    expect(String(row(out, /already due/)!.value)).toBe('2160')
  })

  it('what is already paid comes off what is due by the next date', () => {
    vi.useFakeTimers()
    vi.setSystemTime(new Date(2026, 10, 25, 10, 0))
    const out = run({ tax: '120000', p1: '18000', p2: '36000' })
    expect(String(out.rows[0]!.value)).toBe('36000') // 90,000 due by 15 Dec − 54,000 paid
    expect(row(out, /already due/)).toBeUndefined() // paid on time: no interest for past dates
  })

  it('after 15 March the rest is self-assessment tax', () => {
    vi.useFakeTimers()
    vi.setSystemTime(new Date(2027, 2, 20, 10, 0))
    const out = run({ tax: '120000', p1: '18000' })
    expect(out.rows[0]!.label).toBe('Pay now as self-assessment tax')
    expect(String(out.rows[0]!.value)).toBe('102000')
  })

  it('the instalment table shows dates the way people read them', () => {
    vi.useFakeTimers()
    vi.setSystemTime(new Date(2026, 10, 25, 10, 0))
    expect(run({ tax: '120000' }).table!.rows.map((r) => r[0])).toEqual(['15 Jun 2026', '15 Sept 2026', '15 Dec 2026', '15 Mar 2027'].map((d) => expect.stringMatching(new RegExp(d.split(' ')[0] + ' ' + d.split(' ')[1]!.slice(0, 3)))))
  })

  it('the note no longer says interest ignores the ₹100 rounding (the engine does round)', () => {
    expect(run({ tax: '120000' }).note).toMatch(/rounded down to ₹100 before interest is worked out, as the department does/)
  })
})

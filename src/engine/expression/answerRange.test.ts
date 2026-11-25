import { describe, expect, it } from 'vitest'
import { evaluateExpression, toPlain } from './index'

// L8 / B-24: the answer must sit between 1e-100 and 1e100; steps on the way may go further.
const run = (src: string) => evaluateExpression(src, { angle: 'deg' })

describe('answer range', () => {
  it('a tiny answer says "Too small to show", not "Too large to show"', () => {
    for (const src of ['1/10^120', '10^-120', '1/10^101']) {
      const r = run(src)
      expect(r.ok, src).toBe(false)
      expect(!r.ok && r.message, src).toBe('Too small to show')
    }
  })
  it('a step past 1e100 is fine when the answer is in range', () => {
    const r = run('10^120/10^110')
    expect(r.ok && toPlain(r.value)).toBe('10000000000')
  })
  it('the edges: 1e-100 and just under 1e100 are answers; 1e100 is too large', () => {
    expect(run('1/10^100').ok).toBe(true)
    expect(run('10^99*9.99').ok).toBe(true)
    const big = run('10^100')
    expect(!big.ok && big.message).toBe('Too large to show')
    expect(run('10^10^10').ok).toBe(false)
  })
  it('zero is zero, never "too small"', () => {
    expect(run('10^-120*0').ok).toBe(true)
    expect(run('5-5').ok).toBe(true)
  })
})

import { describe, expect, it } from 'vitest'
import { D } from '../engine'
import { isJunk, junkOptional, parseNum } from './tool'

const n = (t: string) => parseNum(t)?.toFixed() ?? null

/**
 * L6 / B-23: "0x10" in a number box used to be read as 16. The refusal now lives in `parseNum` itself (it used to be a
 * separate check in lib/toolGuard.ts), so every reader of a number box refuses it: `need`, `junkOptional`, the guard's
 * "isn't a number", the quick-add chips, the words under a money box and the "too large" check.
 */
describe('parseNum refuses hexadecimal, binary and octal text', () => {
  it('(why: decimal.js on its own reads them as other numbers)', () => {
    expect(new D('0x10').toFixed()).toBe('16')
    expect(new D('0b11').toFixed()).toBe('3')
    expect(new D('-0o7').toFixed()).toBe('-7')
    expect(new D('+0x1p4').toFixed()).toBe('16')
  })

  it('is not a number, with or without a sign, capitals, the rupee sign, spaces or a shorthand suffix', () => {
    for (const t of ['0x10', '0X1F', '0b11', '0B1', '0o7', '0O7', '-0x10', '+0x10', '−0x10', '₹ 0x10', '0x1p4', '0x1.8', ' 0b 11 ', '0x10k', '0b1L'])
      expect(n(t), t).toBeNull()
  })

  it('so an optional box holding it is junk, never a silent 16 or 0', () => {
    expect(isJunk('0x10')).toBe(true)
    expect(junkOptional({ fee: '0b11' }, [{ id: 'fee', label: 'Fee' }])).toEqual({ error: "Fee isn't a number" })
  })

  it('leaves ordinary numbers alone, a leading zero and exponents included', () => {
    expect(n('010')).toBe('10')
    expect(n('0')).toBe('0')
    expect(n('0.5')).toBe('0.5')
    expect(n('-0.5')).toBe('-0.5')
    expect(n('+5')).toBe('5')
    expect(n('1e5')).toBe('100000')
    expect(n('0e5')).toBe('0')
    expect(n('1L')).toBe('100000')
    expect(n('₹1,50,000')).toBe('150000')
    expect(isJunk('')).toBe(false) // blank is the spec's business, not junk
  })
})

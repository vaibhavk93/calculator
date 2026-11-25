import { describe, expect, it } from 'vitest'
import { expandShorthand, isJunk, parseNum } from './tool'

const n = (t: string) => parseNum(t)?.toFixed() ?? null

describe('Indian shorthand in number boxes (evaluation: "1L", "50L", "1cr", "10k" were refused)', () => {
  it('reads k, L, lakh, lac, cr and crore after a number, with or without a space', () => {
    expect(n('10k')).toBe('10000')
    expect(n('2.5K')).toBe('2500')
    expect(n('1L')).toBe('100000')
    expect(n('50L')).toBe('5000000')
    expect(n('10 lakh')).toBe('1000000')
    expect(n('1.5 Lakhs')).toBe('150000')
    expect(n('3 lac')).toBe('300000')
    expect(n('1cr')).toBe('10000000')
    expect(n('2.5 crore')).toBe('25000000')
    expect(n('₹1.2Cr')).toBe('12000000')
  })

  it('a lowercase "l" alone is not lakh (in a unit box "5l" may be litres): it stays not-a-number, never a silent guess', () => {
    expect(n('5l')).toBeNull()
    expect(isJunk('5l')).toBe(true)
  })

  it('everything that worked before still works the same', () => {
    expect(n('1,50,000')).toBe('150000')
    expect(n('₹ 2,000')).toBe('2000')
    expect(n('1.5e6')).toBe('1500000')
    expect(n('-500')).toBe('-500')
    expect(n('12abc')).toBeNull()
    expect(n('k')).toBeNull()
    expect(n('lakh')).toBeNull()
    expect(n('10 k 5')).toBeNull()
  })

  it('expandShorthand gives the digits a box should show, and nothing for plain numbers', () => {
    expect(expandShorthand('1L')).toBe('100000')
    expect(expandShorthand('2.5 crore')).toBe('25000000')
    expect(expandShorthand('1,50,000')).toBeNull()
    expect(expandShorthand('5l')).toBeNull()
  })
})

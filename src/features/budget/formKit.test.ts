import { describe, expect, it } from 'vitest'
import { cleanMoney } from './formKit'
import { validateAmount } from '../../lib/budget'

describe('cleanMoney (B-06)', () => {
  it('reads a comma typed as the decimal point', () => {
    expect(cleanMoney('99,5')).toBe('99.5')
    expect(cleanMoney('99,')).toBe('99.')
  })
  it('still drops grouping commas, the rupee sign, spaces and a second dot', () => {
    expect(cleanMoney('1,50,000')).toBe('150000')
    expect(cleanMoney('₹1,234.5.6')).toBe('1234.56')
    expect(cleanMoney('₹ 1,234.50')).toBe('1234.50')
    expect(cleanMoney('  42  ')).toBe('42')
  })
  it('caps the text at 16 characters', () => {
    expect(cleanMoney('99999999999999999999')).toHaveLength(16)
  })
})

/**
 * B-23. The box used to strip every character that was not a digit or a dot, so "-500" reached the
 * store as 500 and "1e5" as 15 — a different number from the one that was typed, saved with nothing
 * said. These lock in the rule that replaced it: formatting is cleaned, meaning is never rewritten,
 * and whatever is left must be something `validateAmount` refuses out loud.
 */
describe('cleanMoney never rewrites a number into a different one (B-23)', () => {
  const kept: [string, string][] = [
    ['-500', '-500'],
    ['−500', '−500'], // U+2212, what an iOS keyboard and most copied text produce
    ['1e5', '1e5'],
    ['1E5', '1E5'],
    ['500-', '500-'],
    ['abc', 'abc'],
    ['12abc', '12abc'],
    ['1.2.3', '1.23'], // a second dot is formatting, not meaning: this one is still cleaned
  ]
  for (const [typed, cleaned] of kept) {
    it(`"${typed}" is not turned into a plausible wrong number`, () => {
      expect(cleanMoney(typed)).toBe(cleaned)
    })
  }

  it('every refusable input is then actually refused, with a message', () => {
    for (const typed of ['-500', '−500', '1e5', '1E5', '500-', 'abc', '12abc']) {
      expect(validateAmount(cleanMoney(typed)), typed).toBe('Enter an amount above zero')
    }
  })

  it('the old behaviour would have passed validation, which is what made it dangerous', () => {
    // What the previous implementation produced, kept here so the risk is legible:
    const oldStrip = (v: string) => v.replace(/[^\d.]/g, '')
    expect(oldStrip('-500')).toBe('500')
    expect(validateAmount(oldStrip('-500'))).toBeNull() // saved as a +₹500 expense, silently
    expect(oldStrip('1e5')).toBe('15')
    expect(validateAmount(oldStrip('1e5'))).toBeNull() // ₹1,00,000 became ₹15
  })

  it('a good amount still goes through untouched', () => {
    for (const typed of ['500', '0.5', '.5', '1,50,000', '₹ 1,234.50', '007']) {
      expect(validateAmount(cleanMoney(typed)), typed).toBeNull()
    }
  })
})

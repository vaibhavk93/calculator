import { describe, expect, it } from 'vitest'
import { validateAmount } from '../../lib/budget'
import { cleanSum, insertAt, isSum, sumOf } from './addKit'

describe('sumOf: a sum typed in the amount box', () => {
  it('leaves a plain amount exactly as the old box did', () => {
    expect(sumOf('1,200')).toEqual({ plain: '1200', shown: false, error: null })
    expect(sumOf('-500').plain).toBe('-500') // still refused later by validateAmount (B-23)
    expect(sumOf('')).toEqual({ plain: '', shown: false, error: null })
  })
  it('adds, subtracts, multiplies and divides, rounded to paise', () => {
    expect(sumOf('1250 + 450 + 320 + 95 + 2100 + 780 + 340')).toEqual({ plain: '5335', shown: true, error: null })
    expect(sumOf('1,000 − 250')).toMatchObject({ plain: '750', shown: true })
    expect(sumOf('3 × 199.5').plain).toBe('598.5')
    expect(sumOf('100 ÷ 3').plain).toBe('33.33')
  })
  it('finishes a half-typed sum with what is there', () => {
    expect(sumOf('100 + 50 +')).toMatchObject({ plain: '150', shown: true })
  })
  it('says why a sum failed, and keeps the text', () => {
    const r = sumOf('5 ÷ 0')
    expect(r.shown).toBe(false)
    expect(r.error).toMatch(/zero/i)
  })
  it('refuses letters, constants and functions with words instead of turning them into a number (B-23)', () => {
    for (const t of ['1e5+0', 'pi+1', '2e+3', 'sin(90)+1']) {
      const r = sumOf(t)
      expect(r.shown).toBe(false)
      expect(r.error).toBe('Use only numbers and + − × ÷')
      expect(validateAmount(r.plain)).not.toBeNull()
    }
  })
  it('reads a comma typed as a decimal point inside a sum, and grouping commas as before (B-06)', () => {
    expect(sumOf('450+12,50')).toMatchObject({ plain: '462.5', shown: true })
    expect(sumOf('12,50+3')).toMatchObject({ plain: '15.5', shown: true })
    expect(sumOf('1,50,000 + 1,000')).toMatchObject({ plain: '151000', shown: true })
  })
  it('does not call a leading minus a sum', () => {
    expect(isSum('-5')).toBe(false)
    expect(isSum('5-2')).toBe(true)
  })
})

describe('cleanSum and insertAt', () => {
  it('shows × and ÷ for a typed * and /, and keeps a plain amount as the old box did', () => {
    expect(cleanSum('3*4/2+1')).toBe('3×4÷2+1')
    expect(cleanSum('₹1,200')).toBe('1200')
    expect(cleanSum('1e5')).toBe('1e5') // refused later with words, never turned into 15 (B-23)
  })
  it('types an operator at the end when there is no cursor', () => {
    expect(insertAt(null, '12', '+')).toEqual({ text: '12+', at: 3 })
  })
})

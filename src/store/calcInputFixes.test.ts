import { describe, expect, it } from 'vitest'
import { createAppStore } from './app'
import { defaultPersisted, isPlainNumber, sanitizeHistory } from './persistence'
import { D, toPlain } from '../engine'

// L8: the calculator input bugs left after the date-paste fix (EVOLUTION-PLAN section 8).
let n = 0
const make = (history: { id: string; expression: string; result: string; at: number }[] = []) =>
  createAppStore({ ...defaultPersisted(), history }, { now: () => 1_700_000_000_000, newId: () => `id-${++n}` })

describe('paste after typed digits (B-20)', () => {
  it('typed 12, pasted 34 is 12+34 and says so, never 1234', () => {
    const s = make()
    s.getState().press('1'); s.getState().press('2')
    s.getState().insertExpression('34')
    expect(s.getState().input.expr).toBe('12+34')
    expect(s.getState().notice?.text).toBe('Added with a + in between')
  })
  it('after an operator nothing is added', () => {
    const s = make()
    s.getState().press('1'); s.getState().press('2'); s.getState().press('*')
    s.getState().insertExpression('34')
    expect(s.getState().input.expr).toBe('12*34')
    expect(s.getState().notice).toBeNull()
  })
  it('a pasted negative is already joined by its own minus', () => {
    const s = make()
    s.getState().press('1'); s.getState().press('2')
    s.getState().insertExpression('-3')
    expect(s.getState().input.expr).toBe('12-3')
  })
  it('one Undo takes the paste and its + away together', () => {
    const s = make()
    s.getState().press('1'); s.getState().press('2')
    s.getState().insertExpression('34')
    s.getState().undoInput()
    expect(s.getState().input.expr).toBe('12')
  })
})

describe('History reuse after typed digits', () => {
  const withEntries = () => make([{ id: 'lone', expression: '81', result: '81', at: 2 }, { id: 'calc', expression: '9*9', result: '81', at: 1 }])
  it('a lone number is added, not glued (12 then "81" was 1281)', () => {
    const s = withEntries()
    s.getState().press('1'); s.getState().press('2')
    s.getState().reuseExpression('lone')
    expect(s.getState().input.expr).toBe('12+81')
    expect(s.getState().notice?.text).toBe('Added with a + in between')
  })
  it('a calculation is added, not multiplied by implication (12(9*9) was 972)', () => {
    const s = withEntries()
    s.getState().press('1'); s.getState().press('2')
    s.getState().reuseExpression('calc')
    expect(s.getState().input.expr).toBe('12+(9*9)')
  })
})

describe('x² is one undo step', () => {
  it('9, x², Undo gives 9 (was "9^")', () => {
    const s = make()
    s.getState().press('9')
    s.getState().pressKeys(['^', '2'])
    expect(s.getState().input.expr).toBe('9^2')
    s.getState().undoInput()
    expect(s.getState().input.expr).toBe('9')
  })
  it('x² on an empty line types nothing (was a lone "2")', () => {
    const s = make()
    s.getState().pressKeys(['^', '2'])
    expect(s.getState().input.expr).toBe('')
    expect(s.getState().undoStack).toHaveLength(0)
  })
})

describe('tiny answers (B-24)', () => {
  it('every answer the engine can give is kept in History across a restart', () => {
    // 1.23...e-100 with 20 significant digits is 119 decimals; the old limit of 110 dropped it on the next launch.
    const tiny = toPlain(new D('1.2345678901234567891e-100'))
    expect(isPlainNumber(tiny)).toBe(true)
    const s = make()
    for (const k of ['1', '0', '^', '-', '9', '5', '/', '3', '='] as const) s.getState().press(k)
    const row = s.getState().history[0]!
    expect(row.result).toMatch(/^0\.0{95}3{20}$/) // 115 decimals
    expect(sanitizeHistory([row])).toHaveLength(1)
  })
  it('editing a History row to a tiny answer says "Too small to show"', () => {
    const s = make()
    for (const k of ['1', '+', '1', '='] as const) s.getState().press(k)
    expect(s.getState().editHistoryExpression(s.getState().history[0]!.id, '1/10^120')).toBe('Too small to show')
    expect(s.getState().editHistoryExpression(s.getState().history[0]!.id, '10^-95/3')).toBeNull()
  })
})

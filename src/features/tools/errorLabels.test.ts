import { describe, expect, it } from 'vitest'
import { defaultValues, errorText, inSentence, isError, type Values } from '../../lib/tool'
import { ALL_TOOLS } from './registry'

// EVOLUTION-PLAN C8 (2026-11-24): the error named the box by the compute code's own word ("Enter investment amount")
// while the screen called it "Monthly investment". It now always uses the visible label.
const tool = (id: string) => ALL_TOOLS.find((t) => t.id === id)!
const err = (id: string, blank: string, extra: Values = {}) => {
  const t = tool(id)
  const v = { ...defaultValues(t), ...extra, [blank]: '' }
  const out = t.compute(v)
  if (!isError(out)) throw new Error(`${id}: expected an error`)
  return errorText(t, v, out)
}

describe('a missing box is named as the screen names it', () => {
  it.each([
    ['sip', 'monthly', 'Enter monthly investment'],
    ['lumpsum', 'amount', 'Enter amount invested'],
    ['swp', 'corpus', 'Enter starting amount'],
    ['simple-compound', 'principal', 'Enter principal amount'],
  ])('%s with %s empty: "%s"', (id, blank, words) => {
    expect(err(id, blank)).toBe(words)
  })
  it('every required box of every calculator: the error names a label that is on the screen', () => {
    const bad: string[] = []
    for (const t of ALL_TOOLS) {
      for (const f of t.fields) {
        if (f.kind !== 'number' && f.kind !== 'text') continue
        const v = { ...defaultValues(t), [f.id]: '' }
        const out = t.compute(v)
        if (!isError(out) || !out.missing || out.field !== f.id) continue
        const words = errorText(t, v, out)
        // The label on the screen as it reads in a sentence: a starting capital lowered, acronyms kept ("Enter yearly CTC").
        const shown = inSentence(f.labelFor?.(v) || f.label)
        if (words !== `Enter ${shown}`) bad.push(`${t.id}.${f.id}: "${words}"`)
      }
    }
    expect(bad).toEqual([])
  })
})

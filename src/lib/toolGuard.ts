import { D, type Dec } from '../engine'
import { isError, isJunk, labelOf, type Computed, type Field, type Output, type ToolSpec, type Values } from './tool'

/**
 * Checks every calculator makes, whatever its own maths does. `guardSpec` wraps a spec's `compute` with them, once, in the
 * registry, so the screen, the share text, saved cards and "which box is wrong" all see the same answer.
 */

/**
 * The largest money figure a result may show. From 1e15 the number formatter switches to "6.67E+30", and a rupee amount in
 * scientific notation is never an answer: it means a box holds something no trip, salary or rate can be (a 1e30 km
 * distance, a 1,000% return). Rupee boxes are capped at ₹10 lakh crore on the screen; this catches the rest, which is
 * every non-rupee box that multiplies money (distance, grams, tip %, rates, years).
 */
export const MAX_RESULT_MONEY = new D('1e15')
export const TOO_LARGE_RESULT = 'The answer is more than ₹100 lakh crore. Check the numbers you entered'

/**
 * The first number box (or number cell of a list) holding text that isn't a number ("12abc", "0x10"), as an error that names
 * it. `parseNum` alone decides what a number is (it refuses "0x10"-style text, L6), so this check holds no rule of its own.
 *
 * Every calculator already refuses such text (registry.test), but in its own words: a required box said "Enter loan amount"
 * although something was typed in it, a list cell "Fill in the price and quantity for item 1". Named here, the words are the
 * same in every calculator: "Loan amount isn't a number", "Price in row 1 isn't a number". Blank boxes are left to the spec.
 */
export function junkError(fields: Field[], values: Values): { error: string; field: string } | null {
  for (const f of fields) {
    if (f.visibleIf && !f.visibleIf(values)) continue
    const v = values[f.id]
    if (f.kind === 'number' && isJunk(v)) return { error: `${labelOf(f, values)} isn't a number`, field: f.id }
    if (f.kind === 'rows' && Array.isArray(v)) {
      for (const [r, row] of v.entries()) {
        for (const [c, col] of f.columns.entries()) {
          if (col.kind === 'number' && isJunk(row[c])) return { error: `${col.label} in row ${r + 1} isn't a number`, field: f.id }
        }
      }
    }
  }
  return null
}

/** True when a result shows money at or past `MAX_RESULT_MONEY`, in its rows or its table. */
export function moneyTooLarge(out: Output): boolean {
  const big = (c: string | Dec) => typeof c !== 'string' && c.abs().gte(MAX_RESULT_MONEY)
  if (out.rows.some((r) => r.fmt === 'money' && big(r.value))) return true
  const t = out.table
  return !!t?.fmts && t.rows.some((row) => row.some((cell, i) => t.fmts![i] === 'money' && big(cell)))
}

/** The spec with its `compute` wrapped in the checks above. Everything else is the same object shape. */
export function guardSpec(spec: ToolSpec): ToolSpec {
  const compute = (values: Values): Computed => {
    const junk = junkError(spec.fields, values)
    if (junk) return junk
    const out = spec.compute(values)
    if (!isError(out) && moneyTooLarge(out)) return { error: TOO_LARGE_RESULT }
    return out
  }
  return { ...spec, compute }
}

import { D, type Dec } from '../engine'
import { isError, labelOf, type Computed, type Field, type Output, type ToolSpec, type Values } from './tool'

/**
 * Checks every calculator makes, whatever its own maths does. `guardSpec` wraps a spec's `compute` with them, once, in the
 * registry, so the screen, the share text, saved cards and "which box is wrong" all see the same answer.
 */

/**
 * "0x10", "0b11", "0o7": decimal.js reads these as hexadecimal, binary and octal (16, 3, 7), so a stray "x" turned a box
 * into a different number with nothing said (L6 / B-23). Nobody types a price in hex. The same formatting the boxes drop
 * (₹, grouping commas, spaces, a Unicode minus) is dropped first, so "₹ 0x10" and "−0b1" are caught too.
 *
 * `parseNum` (lib/tool.ts) is where this belongs in the end: once it refuses these itself, this check can go.
 */
export function radixNumber(text: unknown): boolean {
  return typeof text === 'string' && /^[-+]?0[xbo]/i.test(text.replace(/[,₹\s]/g, '').replace(/−/g, '-'))
}

/**
 * The largest money figure a result may show. From 1e15 the number formatter switches to "6.67E+30", and a rupee amount in
 * scientific notation is never an answer: it means a box holds something no trip, salary or rate can be (a 1e30 km
 * distance, a 1,000% return). Rupee boxes are capped at ₹10 lakh crore on the screen; this catches the rest, which is
 * every non-rupee box that multiplies money (distance, grams, tip %, rates, years).
 */
export const MAX_RESULT_MONEY = new D('1e15')
export const TOO_LARGE_RESULT = 'The answer is more than ₹100 lakh crore. Check the numbers you entered'

/** The first number box (or number cell of a list) holding "0x10"-style text, as an error that names it. */
export function radixError(fields: Field[], values: Values): { error: string; field: string } | null {
  for (const f of fields) {
    if (f.visibleIf && !f.visibleIf(values)) continue
    const v = values[f.id]
    if (f.kind === 'number' && radixNumber(v)) return { error: `${labelOf(f, values)} isn't a number`, field: f.id }
    if (f.kind === 'rows' && Array.isArray(v)) {
      for (const [r, row] of v.entries()) {
        for (const [c, col] of f.columns.entries()) {
          if (col.kind === 'number' && radixNumber(row[c])) return { error: `${col.label} in row ${r + 1} isn't a number`, field: f.id }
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
    const radix = radixError(spec.fields, values)
    if (radix) return radix
    const out = spec.compute(values)
    if (!isError(out) && moneyTooLarge(out)) return { error: TOO_LARGE_RESULT }
    return out
  }
  return { ...spec, compute }
}

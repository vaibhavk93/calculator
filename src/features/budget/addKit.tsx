import { useRef, type ReactNode } from 'react'
import { D, evaluatePreview } from '../../engine'
import { decimalComma } from '../../lib/decimalComma'
import { cleanMoney } from './formKit'

/** What a sum may hold: digits, a decimal point or comma, spaces, ₹, the operators and brackets. */
const SUM_CHARS = /^[\d.,\s₹+\-−×÷*/()%]*$/

/**
 * Pieces of the Add expense page (R3-1, boards F2-1b to F2-15): a sum in the amount box with four operator keys, and a row of
 * single-choice chips.
 */

/** True when the typed text is a sum: an operator that follows a number (a leading minus stays a plain refused amount, B-23). */
export const isSum = (text: string) => /[+×÷*/]/.test(text) || /[\d.)]\s*[-−]/.test(text)

/** What the amount box means: the text itself, or the result of the sum, rounded to paise. `shown` is true for a sum that worked out. */
export function sumOf(text: string): { plain: string; shown: boolean; error: string | null } {
  if (!isSum(text)) return { plain: cleanMoney(text), shown: false, error: null }
  // Only numbers and the four signs reach the calculator: its engine also reads constants, functions and "2e" as numbers,
  // so "1e5+0" or "pi+1" would be saved as a made-up amount. Letters are refused with words (B-23).
  if (!SUM_CHARS.test(text)) return { plain: cleanMoney(text), shown: false, error: 'Use only numbers and + − × ÷' }
  const src = text
    .replace(/[₹\s]/g, '')
    .replace(/×/g, '*')
    .replace(/÷/g, '/')
    .replace(/−/g, '-')
    // Each number on its own: a comma typed as a decimal point ("12,50") is a decimal, grouping commas go (B-06).
    .split(/([-+*/()%])/)
    .map((part) => (/^[-+*/()%]?$/.test(part) ? part : decimalComma(part).replace(/,/g, '')))
    .join('')
  const r = evaluatePreview(src, { angle: 'deg' })
  if (!r.ok) return { plain: cleanMoney(text), shown: false, error: r.message }
  return { plain: new D(r.value).toDecimalPlaces(2).toFixed(), shown: true, error: null }
}

/**
 * What the amount box keeps while typing. A sum keeps its operators (a typed * or / shows as × or ÷); a plain amount is cleaned
 * exactly as before. Letters are never dropped: "1e5" stays "1e5" and is refused with words, not turned into 15 (B-23).
 */
export const cleanSum = (v: string) => (isSum(v) ? v.replace(/\*/g, '×').replace(/\//g, '÷').slice(0, 80) : cleanMoney(v))

const KEYS = [
  { op: '+', label: '+', say: 'plus' },
  { op: '−', label: '−', say: 'minus' },
  { op: '×', label: '×', say: 'times' },
  { op: '÷', label: '÷', say: 'divided by' },
] as const

/** The four operator keys. They never take focus from the amount box; each types its sign where the cursor is. */
export function SumKeys({ onKey }: { onKey: (op: string) => void }) {
  return (
    <div className="sumkeys" role="group" aria-label="Operators for the amount">
      {KEYS.map((k) => (
        <button key={k.op} type="button" className="sumkeys__key" aria-label={k.say} onMouseDown={(e) => e.preventDefault()} onClick={() => onKey(k.op)}>
          {k.label}
        </button>
      ))}
    </div>
  )
}

/** Inserts `op` at the cursor of `input` (replacing a selection), returns the new text and where the cursor goes. */
export function insertAt(input: HTMLInputElement | null, text: string, op: string): { text: string; at: number } {
  const from = input?.selectionStart ?? text.length
  const to = input?.selectionEnd ?? from
  return { text: (text.slice(0, from) + op + text.slice(to)).slice(0, 80), at: from + op.length }
}

/** A row of single-choice chips. Each chip is a radio so a screen reader hears "Today, selected, 1 of 4". */
export function ChipChoice<T extends string>({ label, labelledBy, id, value, options, onChange, children }: { label?: string; labelledBy?: string; id?: string; value: T | null; options: { value: T; label: string; id?: string }[]; onChange: (v: T) => void; children?: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null)
  return (
    <div ref={ref} className="chips" role="radiogroup" id={id} tabIndex={-1} aria-label={label} aria-labelledby={labelledBy}>
      {options.map((o) => (
        <button key={o.value} id={o.id} type="button" role="radio" aria-checked={value === o.value} aria-pressed={undefined} className="chip pill" data-on={value === o.value ? '' : undefined} onClick={() => onChange(o.value)}>
          {o.label}
        </button>
      ))}
      {children}
    </div>
  )
}

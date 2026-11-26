import { describe, expect, it } from 'vitest'
import { defaultValues, errorText, isError, labelOf, type Field } from '../../lib/tool'
import { ALL_TOOLS } from './registry'

/** Every optional number field, by tool id, that reads with `?? 0` -- junk here must error, not vanish into 0. */
const OPTIONAL_NUMBER_FIELDS: Record<string, string[]> = {
  'goal-sip': ['existing'],
  'multi-loan': ['extra'],
  runway: ['income', 'partpay'],
  fd: ['slab'],
  inflation: ['ret', 'medical'],
  swp: ['wait', 'saveRate'],
  'emergency-fund': ['savings'],
  'home-loan-tax': ['used123'],
  'balance-transfer': ['fees'],
  'card-emi': ['fee'],
  gratuity: ['months', 'received'],
  'loan-presets': ['principal'],
  'income-tax': ['other', 'basicDa', 'employerNps', 'sec123', 'healthSelf', 'healthParents', 'ownNps', 'homeLoan', 'hra', 'pt'],
  'in-hand-salary': ['ptMonthly', 'hra'],
  'capital-gains': ['expenses', 'used'],
  'advance-tax': ['tds', 'p1', 'p2', 'p3', 'p4'],
  'presumptive-44ada': ['other'],
}

describe('every calculator spec', () => {
  it('has a unique id', () => {
    const ids = ALL_TOOLS.map((t) => t.id)
    expect(ids.filter((id, i) => ids.indexOf(id) !== i)).toEqual([])
  })

  for (const spec of ALL_TOOLS) {
    describe(spec.id, () => {
      it('has unique field ids and sane selects', () => {
        const ids = spec.fields.map((f) => f.id)
        expect(ids.filter((id, i) => ids.indexOf(id) !== i)).toEqual([])
        const selects = spec.fields.filter((f): f is Extract<Field, { kind: 'select' }> => f.kind === 'select')
        for (const s of selects) expect(s.options.map((o) => o.value), `${s.id} default`).toContain(s.default)
      })

      it('keeps "__" out of field ids (it is reserved for <id>__unit), and a unit switch starts on the old unit', () => {
        const all = spec.fields.flatMap((f) => (f.kind === 'rows' ? [f, ...f.columns] : [f]))
        expect(all.filter((f) => f.id.includes('__')).map((f) => f.id)).toEqual([])
        for (const f of spec.fields) {
          if ((f.kind !== 'number' && f.kind !== 'text') || !f.units) continue
          // A bare number in the loan term text box means years; a number box's old meaning is its `unit`.
          expect(f.units[0], `${f.id}: units[0] must be what the box meant before the switch`).toBe(f.kind === 'number' ? f.unit : 'years')
        }
      })

      it('shows a real result from its default values, not an error', () => {
        const out = spec.compute(defaultValues(spec))
        expect(isError(out) ? out.error : 'ok').toBe('ok')
      })

      it('never throws or shows NaN/Infinity on blank inputs', () => {
        const blank = defaultValues(spec)
        for (const f of spec.fields) if (f.kind !== 'select' && f.kind !== 'rows') blank[f.id] = ''
        const out = spec.compute(blank)
        expect(JSON.stringify(out)).not.toMatch(/NaN|Infinity/)
      })

      // "Enter yearly ctc (total package)", "Enter months after 31 mar 2027": 19 boxes lost their capitals (2026-11-25).
      it('names a blank box with its acronyms, months and units as the label writes them', () => {
        const base = defaultValues(spec)
        const lost: string[] = []
        for (const f of spec.fields) {
          if ((f.kind !== 'number' && f.kind !== 'text' && f.kind !== 'date') || (f.visibleIf && !f.visibleIf(base))) continue
          const v = { ...base, [f.id]: '' }
          const out = spec.compute(v)
          if (!isError(out) || !out.missing) continue
          const words = errorText(spec, v, out)
          for (const w of labelOf(f, v).slice(1).match(/\b\w*[A-Z]\w*\b/g) ?? []) if (!words.includes(w)) lost.push(`${f.id}: "${words}" lost "${w}"`)
        }
        expect(lost).toEqual([])
      })

      // App-level (L6): every number box and every number cell of a list, not just the ones listed above. Each one is named
      // in the same words ("Loan amount isn't a number") and marked, never "Enter loan amount" as if it were blank.
      it('refuses junk ("12abc") and "0x10" in every number box and list cell, naming the box', () => {
        const base = defaultValues(spec)
        const wrong: string[] = []
        const check = (key: string, out: ReturnType<typeof spec.compute>, words: string, field: string) => {
          if (!isError(out)) wrong.push(`${key}: no error`)
          else if (out.error !== words || out.field !== field) wrong.push(`${key}: "${out.error}" on ${out.field}`)
        }
        for (const f of spec.fields) {
          if (f.visibleIf && !f.visibleIf(base)) continue
          if (f.kind === 'number') {
            for (const bad of ['12abc', '0x10', '0b11', '0o7']) check(`${f.id}=${bad}`, spec.compute({ ...base, [f.id]: bad }), `${labelOf(f, base)} isn't a number`, f.id)
          }
          if (f.kind === 'rows') {
            f.columns.forEach((col, c) => {
              if (col.kind !== 'number') return
              for (const bad of ['12abc', '0x10']) {
                const rows = f.defaultRows.map((r) => [...r])
                rows[0]![c] = bad
                check(`${f.id}[${col.id}]=${bad}`, spec.compute({ ...base, [f.id]: rows }), `${col.label} in row 1 isn't a number`, f.id)
              }
            })
          }
        }
        expect(wrong).toEqual([])
      })

      it('never shows money in scientific notation (₹6.67E+30) when a non-rupee box is huge', () => {
        const base = defaultValues(spec)
        const shown: string[] = []
        for (const f of spec.fields) {
          if (f.kind !== 'number' || f.unit === 'rupee' || (f.visibleIf && !f.visibleIf(base))) continue
          const out = spec.compute({ ...base, [f.id]: '1e30' })
          if (isError(out)) continue
          const big = out.rows.find((r) => r.fmt === 'money' && typeof r.value !== 'string' && r.value.abs().gte('1e15'))
          if (big) shown.push(`${f.id} -> ${big.label}`)
        }
        expect(shown).toEqual([])
      })

      for (const id of OPTIONAL_NUMBER_FIELDS[spec.id] ?? []) {
        it(`junk in the optional field "${id}" is an error, not a silent 0`, () => {
          const v = defaultValues(spec)
          v[id] = '12abc'
          const out = spec.compute(v)
          expect(isError(out), `expected an error with junk in "${id}", got ${JSON.stringify(out).slice(0, 200)}`).toBe(true)
        })
      }
    })
  }
})

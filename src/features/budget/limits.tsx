import { useMemo, useState } from 'react'
import { FormField, RequiredNote } from '../../components/FormField'
import { FormPage } from '../../components/FormPage'
import { useApp, useAppStore } from '../../components/StoreProvider'
import { D, type Dec } from '../../engine'
import { hasMonthLimit, monthShortLabel, summarise, validateLimit } from '../../lib/budget'
import { categoryLimitChips, limitBelowSpent, usualSpendByCategory } from '../../lib/limits'
import type { LimitScope } from '../../store/app'
import { Segmented } from '../settings/controls'
import { MoneyInput, focusField } from './formKit'
import { useMoney } from './moneyHook'

type Scope = 'always' | 'month'

/**
 * What the person is typing for a limit: the every-month amount and, separately, this month's own amount.
 * The two texts are kept apart so flipping the switch never loses what was typed.
 * `standing` is the every-month limit; `byMonth` is the "this month only" map (docs/BUDGET-PLAN.md).
 */
export function useLimitDraft(standing: string | null, byMonth: Record<string, string | null> | undefined, month: string) {
  const override = hasMonthLimit({ limitByMonth: byMonth }, month)
  const [start] = useState(() => ({ scope: (override ? 'month' : 'always') as Scope, always: standing ?? '', month: byMonth?.[month] ?? '' }))
  const [scope, setScope] = useState<Scope>(start.scope)
  const [always, setAlways] = useState(start.always)
  const [monthText, setMonthText] = useState(start.month)
  const [touched, setTouched] = useState(false)
  const [submitted, setSubmitted] = useState(false)

  const text = scope === 'always' ? always : monthText
  const problem = validateLimit(text)
  const dirty = scope !== start.scope || always !== start.always || monthText !== start.month

  /** Writes what changed. `set` and `clear` are the store actions; returns false when the store refused. */
  const apply = (set: (limit: string | null, scope: LimitScope) => boolean, clear: () => void): boolean => {
    if (always.trim() !== start.always.trim() && !set(always.trim() || null, { kind: 'always' })) return false
    if (scope === 'month') {
      const t = monthText.trim()
      if (t) {
        if (t !== start.month && !set(t, { kind: 'month', month })) return false
      } else if (override && start.month !== '') clear()
    }
    return true
  }

  return {
    month, override, scope, setScope, always, setAlways, monthText, setMonthText, dirty, apply,
    error: submitted || touched ? problem : null,
    problem,
    touch: () => setTouched(true),
    submit: () => setSubmitted(true),
    resetToEveryMonth: () => { setScope('always'); setMonthText('') },
  }
}
export type LimitDraft = ReturnType<typeof useLimitDraft>

/** The amount box plus the two-way choice "Every month" / "Only Nov 2026", and the way back from a one-month limit. */
export function LimitField({ d, id, label, onUseEvery }: { d: LimitDraft; id: string; label: string; onUseEvery: () => void }) {
  const short = monthShortLabel(d.month)
  return (
    <>
      <div className="ffield">
        <span className="ffield__label">This limit applies to</span>
        <Segmented<Scope>
          label="This limit applies to"
          value={d.scope}
          onChange={d.setScope}
          options={[{ value: 'always', label: 'Every month' }, { value: 'month', label: `Only ${short}` }]}
        />
      </div>
      <FormField
        label={d.scope === 'always' ? `${label} (optional)` : `${label} for ${short} only (optional)`}
        htmlFor={id}
        error={d.error}
        hint={d.scope === 'always' ? 'Leave empty for no limit' : `Leave empty to keep the every-month limit for ${short}`}
      >
        <MoneyInput
          id={id}
          value={d.scope === 'always' ? d.always : d.monthText}
          onChange={d.scope === 'always' ? d.setAlways : d.setMonthText}
          invalid={!!d.error}
          describedBy={`${id}-msg`}
          onBlur={d.touch}
        />
      </FormField>
      {d.override && (
        <div className="limit__override">
          <p className="save__sum">{short} has its own limit.</p>
          <button type="button" className="link-btn" onClick={onUseEvery}>Use the every-month limit again</button>
        </div>
      )}
    </>
  )
}

/** The fixed round amounts offered for a limit on everything (C14: a fixed list until the owner gives a rule). */
const ROUND_OVERALL = [30000, 50000, 60000]

interface Base { scope: Scope; always: string; monthText: string; override: boolean; startAlways: string; startMonth: string }

/**
 * F1-2, F1-2b, F5-3: one page for a limit, on everything or on one category. "What this limit covers" is two chips; with one
 * category, its chips and what the last three months cost; round amounts to start from; and the check that the limit is above
 * what is already spent (blocks a this-month-only limit, warns for every month). An empty box means "no limit" (it clears an
 * old one) except where a limit is being added.
 * `category` starts on that category, `amount` fills the box (the "Set ₹X" chips), `first` is the first-run step (adds Skip).
 */
export function LimitForm({ month, onClose, onSaved, first = false, category = null, amount, onNewCategory }: {
  month: string
  onClose: () => void
  /** Called once, after a limit is saved and before the page closes. The first-run flow uses it to go on to the first expense. */
  onSaved?: () => void
  first?: boolean
  category?: string | null
  amount?: string
  /** "+ New" beside the category chips: the caller opens its Add category page. */
  onNewCategory?: () => void
}) {
  const budget = useApp((s) => s.budget)
  const store = useAppStore()
  const money = useMoney()
  const { setOverallLimit, setCategoryLimit, clearMonthLimit } = store.getState()
  const short = monthShortLabel(month)
  const lines = useMemo(() => summarise(budget, month).lines, [budget, month])
  const usual = useMemo(() => usualSpendByCategory(budget, month), [budget, month])

  const baseOf = (key: string | null): Base => {
    const standing = key === 'overall' ? budget.overall : key ? (budget.categories.find((c) => c.id === key)?.limit ?? null) : null
    const byMonth = key === 'overall' ? budget.overallByMonth : key ? budget.categories.find((c) => c.id === key)?.limitByMonth : undefined
    const override = hasMonthLimit({ limitByMonth: byMonth }, month)
    const startMonth = byMonth?.[month] ?? ''
    return { scope: override ? 'month' : 'always', always: standing ?? '', monthText: startMonth, override, startAlways: standing ?? '', startMonth }
  }
  const [covers, setCovers] = useState<'all' | 'one'>(category ? 'one' : 'all')
  const [catId, setCatId] = useState<string | null>(category)
  const key = covers === 'all' ? 'overall' : catId
  const [draft, setDraft] = useState(() => {
    const b = baseOf(category ? category : 'overall')
    if (amount === undefined) return b
    return b.scope === 'always' ? { ...b, always: amount } : { ...b, monthText: amount }
  })
  const [initial] = useState(() => ({ key: category ?? 'overall', always: draft.always, monthText: draft.monthText, scope: draft.scope }))
  const [touched, setTouched] = useState(false)
  const [submitted, setSubmitted] = useState(false)
  const [storeError, setStoreError] = useState<string | null>(null)

  const pick = (nextCovers: 'all' | 'one', id: string | null) => {
    setCovers(nextCovers)
    setCatId(id)
    setDraft(baseOf(nextCovers === 'all' ? 'overall' : id))
    setTouched(false)
    setSubmitted(false)
    setStoreError(null)
  }

  const scope = draft.scope
  const text = scope === 'always' ? draft.always : draft.monthText
  const setText = (v: string) => setDraft((d) => (d.scope === 'always' ? { ...d, always: v } : { ...d, monthText: v }))
  const id = covers === 'all' ? 'overall-limit' : 'cat-limit-amount'
  const hasExisting = draft.startAlways.trim() !== '' || draft.override
  const required = !first && !hasExisting
  const typed = text.trim() !== ''
  const problem = validateLimit(text) ?? (required && !typed ? 'Enter an amount above zero' : null)
  const error = submitted || touched ? problem : null
  const below = key ? limitBelowSpent(budget, key, text, scope, month, money) : null
  const line = covers === 'one' && catId ? lines.find((l) => l.id === catId) : undefined
  const u = catId ? usual.get(catId) : undefined
  const chips = covers === 'all' ? ROUND_OVERALL.map((n) => new D(n)) : u ? categoryLimitChips(u) : []
  const chipValue = (v: Dec) => v.toFixed(0)
  const dirty = key !== initial.key || draft.always !== initial.always || draft.monthText !== initial.monthText || scope !== initial.scope

  const save = () => {
    setSubmitted(true)
    if (covers === 'one' && !catId) return focusField('limit-which')
    if (problem) return focusField(id)
    if (below?.blocking) return focusField(id)
    if (!key) return
    const set = (limit: string | null, sc: LimitScope) => (key === 'overall' ? setOverallLimit(limit, sc) : setCategoryLimit(key, limit, sc))
    const t = draft.monthText.trim()
    let ok = true
    if (draft.always.trim() !== draft.startAlways.trim()) ok = set(draft.always.trim() || null, { kind: 'always' })
    if (ok && scope === 'month') {
      if (t) {
        if (t !== draft.startMonth) ok = set(t, { kind: 'month', month })
      } else if (draft.override && draft.startMonth !== '') clearMonthLimit(key, month)
    }
    if (!ok) return setStoreError(store.getState().notice?.text ?? 'Could not save this limit')
    onSaved?.()
    onClose()
  }

  const months = u ? u.months.filter((m) => m.counted) : []

  return (
    <FormPage
      title="A limit for this month"
      onClose={onClose}
      dirty={dirty}
      discardQuestion="Discard your changes?"
      onSubmit={save}
      footer={
        <>
          <button type="submit" className="btn btn--primary">Save</button>
          {first && <button type="button" className="btn" onClick={() => { onSaved?.(); onClose() }}>Skip, no limit for now</button>}
        </>
      }
    >
      <div className="save">
        {required && <RequiredNote />}
        {storeError && <p className="ffield__error" role="alert">{storeError}</p>}
        <div className="ffield">
          <span className="ffield__label" id="limit-covers">What this limit covers</span>
          <div className="chips" role="group" aria-labelledby="limit-covers">
            <button type="button" className="chip" aria-pressed={covers === 'all'} onClick={() => covers !== 'all' && pick('all', null)}>Everything this month</button>
            <button type="button" className="chip" aria-pressed={covers === 'one'} onClick={() => covers !== 'one' && pick('one', null)}>One category</button>
          </div>
        </div>

        {covers === 'one' && (
          <div className="ffield" data-invalid={submitted && !catId ? '' : undefined}>
            <span className="ffield__label" id="limit-which-label">Which one <span className="req" aria-hidden="true">*</span></span>
            <div className="chips" role="group" aria-labelledby="limit-which-label" id="limit-which" tabIndex={-1}>
              {lines.map((l) => (
                <button key={l.id} type="button" className="chip" aria-pressed={catId === l.id} onClick={() => pick('one', l.id)}>{l.name}</button>
              ))}
              {onNewCategory && <button type="button" className="chip" onClick={onNewCategory}><span aria-hidden="true">+ </span>New</button>}
            </div>
            {submitted && !catId && <p className="ffield__error" role="alert">Choose a category</p>}
          </div>
        )}

        {covers === 'one' && line && months.length > 0 && (
          <p className="budget__note limit__months">
            {line.name}, the last {months.length === 1 ? 'month' : `${months.length} months`}:{' '}
            {months.map((m, i) => <span key={m.month}>{i > 0 && ' · '}{monthShortLabel(m.month)} <span className="mn">{money(m.spent)}</span></span>)}
          </p>
        )}

        {(covers === 'all' || catId) && (
          <>
            <div className="ffield">
              <span className="ffield__label">This limit applies to</span>
              <Segmented<Scope>
                label="This limit applies to"
                value={scope}
                onChange={(v) => setDraft((d) => ({ ...d, scope: v }))}
                options={[{ value: 'always', label: 'Every month' }, { value: 'month', label: `Only ${short}` }]}
              />
            </div>
            <FormField
              label={covers === 'all' ? (scope === 'always' ? 'Rupees a month' : `Rupees for ${short}`) : `Rupees a month for ${line?.name ?? 'this category'}`}
              htmlFor={id}
              required={required}
              error={error}
              hint={required ? undefined : 'Leave empty for no limit'}
            >
              <MoneyInput id={id} value={text} onChange={setText} invalid={!!error} describedBy={`${id}-msg`} onBlur={() => setTouched(true)} />
            </FormField>
            {below && <p className="ffield__error" id={`${id}-below`} role="status">{below.words}</p>}
            {draft.override && (
              <div className="limit__override">
                <p className="save__sum">{short} has its own limit.</p>
                <button type="button" className="link-btn" onClick={() => { if (key) clearMonthLimit(key, month); setDraft((d) => ({ ...d, scope: 'always', monthText: '', override: false, startMonth: '' })) }}>Use the every-month limit again</button>
              </div>
            )}
            {chips.length > 0 && (
              <div className="ffield">
                <span className="ffield__label" id="limit-round">{covers === 'all' ? 'Or start from a round number' : 'Or start from what it costs you'}</span>
                <div className="chips" role="group" aria-labelledby="limit-round">
                  {chips.map((c) => (
                    <button key={c.toFixed()} type="button" className="chip" aria-pressed={text.trim() === chipValue(c)} onClick={() => { setText(chipValue(c)); setTouched(true) }}>
                      <span className="mn">{money(c)}</span>
                    </button>
                  ))}
                </div>
              </div>
            )}
          </>
        )}
      </div>
    </FormPage>
  )
}
/** The name the first-run, Home and Summary screens already import. */
export const OverallLimitSheet = LimitForm

/** "Available in: Every month | Only these months" and, for the second, a chip for each month to choose. */
export function AvailableIn({ value, onChange, options, defaultMonth, error, note }: {
  value: string[] | null
  onChange: (v: string[] | null) => void
  /** The months to offer, oldest first. */
  options: string[]
  /** What "Only these months" starts with. */
  defaultMonth: string
  error?: string | null
  note?: string
}) {
  const only = value !== null
  const toggle = (m: string) => onChange(value!.includes(m) ? value!.filter((x) => x !== m) : [...value!, m].sort())
  return (
    <div className="ffield" data-invalid={error ? '' : undefined}>
      <span className="ffield__label" id="avail-label">Available in</span>
      <Segmented<'all' | 'some'>
        label="Available in"
        value={only ? 'some' : 'all'}
        onChange={(v) => onChange(v === 'all' ? null : [options.includes(defaultMonth) ? defaultMonth : (options[0] ?? defaultMonth)])}
        options={[{ value: 'all', label: 'Every month' }, { value: 'some', label: 'Only these months' }]}
      />
      {only && (
        <div className="chips avail__chips" role="group" aria-label="Months" id="avail-months" tabIndex={-1}>
          {options.map((m) => (
            <button key={m} type="button" className="chip" aria-pressed={value!.includes(m)} onClick={() => toggle(m)}>{monthShortLabel(m)}</button>
          ))}
        </div>
      )}
      {error ? <p className="ffield__error" id="avail-msg" role="alert">{error}</p> : note ? <p className="ffield__hint" id="avail-msg">{note}</p> : null}
    </div>
  )
}

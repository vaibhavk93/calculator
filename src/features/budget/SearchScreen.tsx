import { Fragment, useEffect, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { Icon } from '../../components/Icon'
import { MoreRows, useShownRows } from '../../components/MoreRows'
import { ScreenHeader } from '../../components/ScreenHeader'
import { Sheet } from '../../components/Sheet'
import { useApp } from '../../components/StoreProvider'
import { useBackHandler } from '../../components/useBackHandler'
import { PAYMENT_MODES, categoryName, dayKey, modeLabel, type BudgetData } from '../../lib/budget'
import { dayGroups, dayLabel, type DayGroup } from '../../lib/budgetHome'
import { ENTRY_TYPES, NO_CATEGORY, NO_FILTERS, SORTS, activeCount, searchBudget, type BreakdownRow, type DayChoice, type SearchFilters } from '../../lib/budgetSearch'
import { entriesWord } from '../../lib/format'
import { EntryRow, shortDate, useMoney } from './SpendSummary'
import { ExpenseSheet } from './sheets'

const DAYS: readonly { id: DayChoice; label: string }[] = [
  { id: 'any', label: 'Any day' },
  { id: 'today', label: 'Today' },
  { id: 'week', label: 'This week' },
  { id: 'month', label: 'This month' },
]
const isDate = (d: DayChoice) => /^\d{4}-\d{2}-\d{2}$/.test(d)
/** "15 Dec", with the year when it is not this year: a search runs across every month and year. */
const dateWord = (date: string, now: Date) => (date.slice(0, 4) === String(now.getFullYear()) ? shortDate(date) : `${shortDate(date)} ${date.slice(0, 4)}`)

const typeLabel = (id: string) => ENTRY_TYPES.find((t) => t.id === id)?.label ?? ''
const dayChoiceLabel = (d: DayChoice, now: Date) => (isDate(d) ? dateWord(d, now) : (DAYS.find((x) => x.id === d)?.label ?? ''))

/** The categories a person can pick: the top-level ones in the order Budget lists them, then Uncategorised. */
function categoryChips(budget: Pick<BudgetData, 'categories'>) {
  return [...budget.categories.filter((c) => c.deletedAt === null && c.parentId === null).map((c) => ({ id: c.id, label: c.name })), { id: NO_CATEGORY, label: 'Uncategorised' }]
}

/** The words on a chip for what is chosen; the chip's own name when nothing is. */
function chipWords(budget: BudgetData, f: SearchFilters, now: Date) {
  return {
    category: f.category === null ? 'Category' : f.category === NO_CATEGORY ? 'Uncategorised' : categoryName(budget, f.category),
    mode: f.mode === null ? 'Paid with' : modeLabel(f.mode),
    type: f.type === null ? 'Type' : typeLabel(f.type),
    day: f.day === 'any' ? 'Day' : dayChoiceLabel(f.day, now),
  }
}

function Group({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="srch__group" role="group" aria-label={label}>
      <h3 className="srch__glabel">{label}</h3>
      <div className="chips">{children}</div>
    </div>
  )
}

/**
 * F4-8: Filter and sort. A chooser, so it stays a sheet. Nothing is applied until Apply; Clear applies "nothing" and closes.
 * Each group is one choice; tapping the chosen chip again unchooses it (Sort by always has one).
 */
function FilterSheet({ budget, value, now, onApply, onClose }: { budget: BudgetData; value: SearchFilters; now: Date; onApply: (f: SearchFilters) => void; onClose: () => void }) {
  const [d, setD] = useState(value)
  const today = dayKey(now)
  const chip = (on: boolean, label: string, onClick: () => void) => (
    <button key={label} type="button" className="chip" aria-pressed={on} onClick={onClick}>{label}</button>
  )
  return (
    <Sheet
      title="Filter and sort"
      onClose={onClose}
      footer={
        <div className="srch__foot">
          <button type="button" className="btn" onClick={() => { onApply(NO_FILTERS); onClose() }}>Clear</button>
          <button type="button" className="btn btn--primary" onClick={() => { onApply(d); onClose() }}>Apply</button>
        </div>
      }
    >
      <div className="srch__sheet">
        <Group label="Category">{categoryChips(budget).map((c) => chip(d.category === c.id, c.label, () => setD({ ...d, category: d.category === c.id ? null : c.id })))}</Group>
        <Group label="Paid with">{PAYMENT_MODES.map((m) => chip(d.mode === m.id, m.label, () => setD({ ...d, mode: d.mode === m.id ? null : m.id })))}</Group>
        <Group label="Type">{ENTRY_TYPES.map((t) => chip(d.type === t.id, t.label, () => setD({ ...d, type: d.type === t.id ? null : t.id })))}</Group>
        <Group label="Day">
          {DAYS.map((x) => chip(d.day === x.id, x.label, () => setD({ ...d, day: x.id })))}
          {chip(isDate(d.day), isDate(d.day) ? dateWord(d.day, now) : 'A date…', () => setD({ ...d, day: isDate(d.day) ? d.day : today }))}
        </Group>
        {isDate(d.day) && (
          <input className="field field--mono field--date srch__date" type="date" aria-label="Date" max={today} value={d.day} onChange={(e) => e.target.value && setD({ ...d, day: e.target.value })} />
        )}
        <Group label="Sort by">{SORTS.map((x) => chip(d.sort === x.id, x.label, () => setD({ ...d, sort: x.id })))}</Group>
      </div>
    </Sheet>
  )
}

const SLICE = ['var(--accent)', 'var(--accent-dim)', 'var(--ink-2)', 'var(--ink-3)'] as const

/** F4-7b / F4-7c: where the money went among the entries found, as a ring with the total in the middle and a legend. */
function Breakdown({ rows, total, money }: { rows: BreakdownRow[]; total: string; money: (v: BreakdownRow['amount']) => string }) {
  const R = 40
  const C = 2 * Math.PI * R
  let used = 0
  // The total in the middle only shows while it fits the hole whole: at a large font it would break mid-number, and the same figure is in the count line below.
  const ringRef = useRef<HTMLDivElement>(null)
  const totalRef = useRef<HTMLSpanElement>(null)
  const [fits, setFits] = useState(true)
  useLayoutEffect(() => {
    const ring = ringRef.current
    const t = totalRef.current
    if (!ring || !t) return
    const measure = () => setFits(t.offsetWidth <= ring.clientWidth * 0.56)
    measure()
    const ro = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(measure)
    ro?.observe(ring)
    return () => ro?.disconnect()
  }, [total])
  const sum = rows.reduce((t, r) => t + r.percent, 0) || 1
  return (
    <div className="srch__break">
      <div className="srch__ring" ref={ringRef}>
        <svg viewBox="0 0 100 100" aria-hidden="true">
          {rows.map((r, i) => {
            const len = (r.percent / sum) * C
            const el = <circle key={r.key} cx="50" cy="50" r={R} fill="none" stroke={SLICE[i % SLICE.length]} strokeWidth="14" strokeDasharray={`${Math.max(len - 1.5, 0.5)} ${C}`} strokeDashoffset={-used} transform="rotate(-90 50 50)" />
            used += len
            return el
          })}
        </svg>
        <span ref={totalRef} className="mn srch__ringtotal" aria-hidden="true" data-fits={fits}>{total}</span>
      </div>
      <ul className="srch__legend">
        {rows.map((r, i) => (
          <li key={r.key}>
            <span className="srch__dot" aria-hidden="true" style={{ background: SLICE[i % SLICE.length] }} />
            <span className="srch__lname">{r.label}</span>
            <span className="mn srch__lamt">{money(r.amount)}</span>
            <span className="mn srch__lpct">{r.percent}%</span>
          </li>
        ))}
      </ul>
    </div>
  )
}

/**
 * Search (boards F4-7, 7b, 7c, 8, 10): its own page, reached from the Home header. One box over every entry in every month,
 * four filters in a sheet (Category, Paid with, Type, Day) and a sort. A result opens the entry. Nothing is stored.
 */
export function SearchScreen({ onBack }: { onBack: () => void }) {
  const budget = useApp((s) => s.budget)
  const money = useMoney()
  const [query, setQuery] = useState('')
  const [f, setF] = useState<SearchFilters>(NO_FILTERS)
  const [filtering, setFiltering] = useState(false)
  const [edit, setEdit] = useState<null | { id: string | null; note?: string }>(null)
  const inputRef = useRef<HTMLInputElement>(null)
  useBackHandler(true, onBack)
  useEffect(() => inputRef.current?.focus(), [])

  const now = new Date()
  const today = dayKey(now)
  const needle = query.trim()
  // Worked out again only when the entries, the words or the filters change: opening the sheet does not re-search.
  const r = useMemo(() => searchBudget(budget, needle, f, new Date()), [budget, needle, f, today])
  const narrowed = activeCount(f)
  const flat = f.sort === 'high' || f.sort === 'low'
  const rows = useShownRows(r.entries.length, `${needle}|${JSON.stringify(f)}`)
  const drawn = useMemo(() => (flat ? [] : dayGroups(r.entries, rows.shown)), [flat, r.entries, rows.shown])
  // A day's figure follows the list's total (searchBudget): spending for spending, the plain sum when the Type filter is
  // money in, a refund, a card bill or a transfer, so a filtered day never reads ₹0 beside entries that add up to more.
  // With no Type filter, a day of only money in or refunds shows no figure, as on Home.
  const dayFigure = (g: DayGroup): string | null =>
    f.type === null || f.type === 'spend' ? (g.spends ? money(g.spent) : null) : `${f.type === 'income' || f.type === 'refund' ? '+' : ''}${money(g.sum)}`
  const words = chipWords(budget, f, now)
  const sortLabel = SORTS.find((s) => s.id === f.sort)!.label
  const editing = edit?.id ? budget.expenses.find((e) => e.id === edit.id) : undefined
  const everything = budget.expenses.every((e) => e.deletedAt !== null)

  const wide = () => setF({ ...NO_FILTERS, sort: f.sort })
  const open = (id: string) => setEdit({ id })
  const filterChip = (key: 'category' | 'mode' | 'type' | 'day', on: boolean) => (
    <button key={key} type="button" className="chip srch__chip" aria-pressed={on} aria-haspopup="dialog" onClick={() => setFiltering(true)}>
      {words[key]}
      <Icon name="down" size={14} />
    </button>
  )
  const removeChip = (label: string, clear: Partial<SearchFilters>) => (
    <button key={label} type="button" className="chip srch__chip" aria-pressed="true" aria-label={`Remove the ${label} filter`} title={`Remove the ${label} filter`} onClick={() => setF({ ...f, ...clear })}>
      {label}
      <Icon name="close" size={14} />
    </button>
  )

  const none = r.entries.length === 0
  return (
    <div className="screen" role="dialog" aria-modal="true" aria-label="Search">
      <ScreenHeader title="Search" onBack={onBack} />
      <div className="screen__body">
        <div className="srch__top">
          <div className="srch__box">
            <Icon name="search" size={20} />
            <input ref={inputRef} className="srch__input" type="search" placeholder="Search entries" aria-label="Search entries" value={query} onChange={(e) => setQuery(e.target.value)} autoComplete="off" spellCheck={false} enterKeyHint="search" />
            {query !== '' && (
              <button type="button" className="icon-btn srch__clear" aria-label="Clear the search" title="Clear the search" onClick={() => { setQuery(''); inputRef.current?.focus() }}>
                <Icon name="close" size={18} />
              </button>
            )}
          </div>
          {none && narrowed > 0 ? (
            <div className="srch__narrow">
              <span className="srch__nlabel">Narrowed by</span>
              <div className="chips">
                {f.category !== null && removeChip(words.category, { category: null })}
                {f.mode !== null && removeChip(words.mode, { mode: null })}
                {f.type !== null && removeChip(words.type, { type: null })}
                {f.day !== 'any' && removeChip(words.day, { day: 'any' })}
              </div>
            </div>
          ) : (
            <div className="srch__chips" role="group" aria-label="Filters">
              {filterChip('category', f.category !== null)}
              {filterChip('mode', f.mode !== null)}
              {filterChip('type', f.type !== null)}
              {filterChip('day', f.day !== 'any')}
            </div>
          )}
        </div>

        {none ? (
          <div className="homenone srch__none" role="status">
            <span className="srch__noneicon" aria-hidden="true"><Icon name="search" size={28} /></span>
            <h2 className="homenone__title">{needle ? `Nothing matches “${needle}”` : everything ? 'No entries yet' : 'Nothing matches these filters'}</h2>
            <p className="homenone__text">
              {everything ? 'Add an expense and it can be found here.' : narrowed > 0 ? 'Try a shorter word, or widen the search. Entries outside the filters above are hidden.' : 'Try a shorter word.'}
            </p>
            <div className="srch__btns">
              {narrowed > 0 && <button type="button" className="btn btn--primary" onClick={wide}>Search all months and categories</button>}
              {needle !== '' && <button type="button" className="btn" onClick={() => setEdit({ id: null, note: needle })}>Add “{needle}” as an expense</button>}
              {everything && <button type="button" className="btn btn--primary" onClick={() => setEdit({ id: null })}>Add expense</button>}
            </div>
          </div>
        ) : (
          <>
            {r.breakdown && <Breakdown rows={r.breakdown} total={money(r.total)} money={money} />}
            <div className="srch__sum">
              <span className="srch__count" role="status">{entriesWord(r.entries.length)} · <span className="mn">{money(r.total)}</span></span>
              <button type="button" className="link-btn srch__sort" aria-label={`Sorted ${sortLabel.toLowerCase()}. Change`} onClick={() => setFiltering(true)}>
                {sortLabel}
                <Icon name="down" size={14} />
              </button>
            </div>
            <div className="homedays" role="group" aria-label="Search results">
              {flat
                ? r.entries.slice(0, rows.shown).map((e) => <EntryRow key={e.id} e={e} plain dated={dateWord(e.date, now)} onEdit={open} />)
                : drawn.map((g) => (
                    <Fragment key={g.date}>
                      <div className="homeday homeday--static">
                        <span className="homeday__name">{g.date.slice(0, 4) === String(now.getFullYear()) ? dayLabel(g.date, now) : dateWord(g.date, now)}</span>
                        {dayFigure(g) !== null && <span className="mn homeday__total">{dayFigure(g)}</span>}
                      </div>
                      {g.entries.map((e) => <EntryRow key={e.id} e={e} plain onEdit={open} />)}
                    </Fragment>
                  ))}
            </div>
            <MoreRows shown={rows.shown} total={r.entries.length} onMore={rows.more} />
          </>
        )}
      </div>
      {filtering && <FilterSheet budget={budget} value={f} now={now} onApply={setF} onClose={() => setFiltering(false)} />}
      {edit !== null && (edit.id === null || editing) && (
        <ExpenseSheet expense={editing} prefill={editing ? undefined : { amount: '', note: edit.note ?? '' }} onClose={() => setEdit(null)} />
      )}
    </div>
  )
}

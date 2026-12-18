import { Fragment, memo, useEffect, useMemo, useRef, useState, type CSSProperties, type ReactNode } from 'react'
import { entriesWord } from '../../lib/format'
import type { PickOption } from '../../components/PickerSelect'
import { Icon } from '../../components/Icon'
import { MoreRows, useShownRows } from '../../components/MoreRows'
import { dotStyle } from '../../components/tint'
import { ScreenHeader } from '../../components/ScreenHeader'
import { useApp } from '../../components/StoreProvider'
import { useBackHandler } from '../../components/useBackHandler'
import { D, type Dec } from '../../engine'
import {
  SETTLEMENT_LABEL,
  categoryName,
  categoryTotal,
  categoryUsable,
  validateCategoryName,
  compareLastMonth,
  cycleRange,
  dayKey,
  entryMatches,
  searchEntries,
  signedAmount,
  countsAsSpend,
  dailyAverage,
  dayLongLabel,
  instrumentLabel,
  limitState,
  modeLabel,
  monthKey,
  monthLabel,
  monthShortLabel,
  shiftMonth,
  sharePercent,
  summarise,
  topEntries,
  trend,
  type BudgetExpense,
  type CategoryLine,
  type LimitState,
} from '../../lib/budget'
import { dayTitle } from '../../lib/dayView'
import { cardBillFor } from '../../lib/recurring'
import { useFitText } from '../calculator/useFitText'
import { Segmented } from '../settings/controls'
import { FilterSheet, scopeKey, scopeLabel, type Scope } from './FilterSheet'
import { PaidWithTree } from './PaidWithTree'
import { Heatmap } from './Heatmap'
import { ExportSheet } from './ExportSheet'
import { ExpenseSheet } from './sheets'
import { PickView } from './pick'
import { DATE_LOCALE, dateFormat } from '../../lib/dateLocale'
import { dayNames, fairShare, topDays } from '../../lib/summaryView'
import { CategoryPage } from './CategoryPage'
import { EntryView } from './EntryView'
import { OverallLimitSheet } from './limits'
import { useMoney } from './moneyHook'

export type SummaryTab = 'summary' | 'entries'

/** Money in the user's number system and decimals. */
export { useMoney } from './moneyHook'

/**
 * The big figure at the top of a Budget page. It shrinks to fit its line, like the calculator's answer, so a money
 * number is never broken across two lines at a large system font. 2rem down to 1rem; below that it scrolls sideways.
 */
export function FitHero({ text, negative, positive, maxRem = 2.5, className }: { text: string; negative?: boolean; /** Green: only for a total that is clearly good (Net worth above zero). */ positive?: boolean; /** The largest size it starts from, in rem. Home's figure sits beside " / limit", so it starts smaller. */ maxRem?: number; /** Extra classes (a page's own size or spacing). */ className?: string }) {
  const ref = useRef<HTMLSpanElement>(null)
  const readRem = () => parseFloat(getComputedStyle(document.documentElement).fontSize) || 16
  const [rem, setRem] = useState(readRem)
  const [width, setWidth] = useState(0)
  // Budget tabs stay mounted while hidden, and the root size is set just after load: when the room (or the root size) changes, fit again.
  useEffect(() => {
    const el = ref.current
    if (!el) return
    const ro = new ResizeObserver(() => {
      setRem(readRem())
      setWidth(el.clientWidth)
    })
    ro.observe(el)
    return () => ro.disconnect()
  }, [])
  useFitText(ref, `${text}|${width}`, undefined, rem * maxRem, rem)
  const base = negative ? 'budget__hero budget__hero--negative' : positive ? 'budget__hero budget__hero--positive' : 'budget__hero'
  return <span ref={ref} className={className ? `${base} ${className}` : base}>{text}</span>
}

const SHORT = new Intl.DateTimeFormat(DATE_LOCALE, { day: 'numeric', month: 'short' })
export const shortDate = (key: string) => {
  const [y = 1970, m = 1, d = 1] = key.split('-').map(Number)
  return SHORT.format(new Date(y, m - 1, d))
}

const monthName = (key: string, style: 'long' | 'short' | 'strip') => {
  const [y = 1970, m = 1] = key.split('-').map(Number)
  const opts: Intl.DateTimeFormatOptions = style === 'strip' ? { month: 'short', year: '2-digit' } : { month: style }
  return dateFormat(opts).format(new Date(y, m - 1, 1))
}

/** A thin bar. Colour is never the only signal: the words beside it carry the same numbers. */
export function Bar({ pct, style }: { pct: number; style?: CSSProperties }) {
  return (
    <div className="budget__track" aria-hidden="true" style={style}>
      <div className="budget__fill" style={{ width: `${Math.max(0, Math.min(100, pct))}%` }} />
    </div>
  )
}

/** Previous month, the month, next month. */
export function MonthNav({ month, onMonth }: { month: string; onMonth: (m: string) => void }) {
  return (
    <>
      <button type="button" className="icon-btn" aria-label="Previous month" title="Previous month" onClick={() => onMonth(shiftMonth(month, -1))}>
        <Icon name="back" size={20} />
      </button>
      <span className="budget__month" aria-live="polite">{monthLabel(month)}</span>
      <button type="button" className="icon-btn budget__next" aria-label="Next month" title="Next month" onClick={() => onMonth(shiftMonth(month, 1))}>
        <Icon name="chevron" size={20} />
      </button>
    </>
  )
}

/** Where spending stands against a limit, in words. Never colour alone. */
export function limitWords(state: LimitState, left: Dec, limit: Dec, money: (v: Dec) => string): string {
  switch (state) {
    case 'fine': return `${money(left)} left of ${money(limit)}`
    case 'close': return `Close to the limit: ${money(left)} left of ${money(limit)}`
    case 'reached': return `Limit reached (${money(limit)})`
    case 'over': return `Over by ${money(left.abs())} (limit ${money(limit)})`
  }
}

/** One entry: tap the row to edit it, the trash to remove it (the snack bar offers Undo). A bill payment or transfer says it is not spending. */
function EntryRowView({ e, onEdit, select, plain, dated, verb = 'Edit' }: { e: BudgetExpense; onEdit: (id: string) => void; /** The word a screen reader hears for tapping the row: "Edit" where the row opens the edit form, "Open" where it opens the entry page. */ verb?: 'Edit' | 'Open'; /** Budget home's plain row: signed amount on the right, no delete button. */ plain?: boolean; /** Plain row only: a date to show in the second line, for a list that is not grouped by day (Search sorted by amount). */ dated?: string; /** Set while picking several entries: the row becomes a tick box (a card bill or transfer has no category, so it cannot be ticked). */ select?: { checked: boolean; onToggle: () => void } }) {
  const budget = useApp((s) => s.budget)
  const remove = useApp((s) => s.deleteExpense)
  const money = useMoney()
  const amount = new D(e.amount)
  const refund = e.refund === true
  const income = e.income === true
  const name = e.settlement ? SETTLEMENT_LABEL[e.settlement] : income ? 'Money in' : categoryName(budget, e.categoryId)
  const inst = e.instrumentId === null ? undefined : budget.instruments.find((i) => i.id === e.instrumentId)
  const how = [e.mode ? modeLabel(e.mode) : '', inst ? instrumentLabel(inst) : ''].filter(Boolean).join(' · ')
  const hint = [refund ? 'Refund' : '', income ? 'Came in' : '', shortDate(e.date), how, e.settlement ? 'Not counted as spending' : '', e.auto ? 'Auto-added' : '', e.note].filter(Boolean).join(' · ')
  const spoken = `${refund ? 'refund of ' : ''}${money(amount)} ${name}${e.settlement ? ', not counted as spending' : ''}`
  if (plain) {
    // Budget home's "Recent entries": what it was on the left, the signed amount on the right, no delete (that is in the sheet).
    // Money in is the only green figure, and its meta line says "Money in" too, so colour is never the only signal.
    const title = e.note || name
    // No date here: Recent entries sit under a day heading (DayHeader).
    const meta = [dated ?? '', e.note || income ? name : '', refund ? 'Refund' : '', how, e.settlement ? 'Not counted as spending' : '', e.auto ? 'Auto-added' : ''].filter(Boolean).join(' · ')
    const sign = income || refund ? '+' : '' // F3-1: a spend is a plain figure; only money coming back carries a plus
    return (
      <button type="button" className="budget__recent tap-row" aria-label={`${verb} ${spoken}`} onClick={() => onEdit(e.id)}>
        <span className="row__text">
          <span className="row__label">{title}</span>
          <span className="row__hint">{meta}</span>
        </span>
        <span className={income ? 'budget__amt budget__amt--in' : 'budget__amt'}>{sign}{money(amount)}</span>
      </button>
    )
  }
  if (select && (e.settlement || income)) {
    return (
      <div className="budget__entry budget__entry--off">
        <div className="budget__main budget__main--pick">
          <span className="budget__amt spend__amt">{money(amount)}</span>
          <span className="row__label">{name}</span>
          <span className="row__hint">{hint}. Has no category</span>
        </div>
      </div>
    )
  }
  if (select) {
    return (
      <div className="budget__entry">
        <button type="button" role="checkbox" aria-checked={select.checked} className="budget__main budget__main--pick tap-row" aria-label={`Select ${spoken}`} onClick={select.onToggle}>
          <span className="budget__tick" aria-hidden="true">{select.checked && <Icon name="check" size={18} />}</span>
          <span className="budget__amt spend__amt">{money(refund ? amount.neg() : amount)}</span>
          <span className="row__label">{name}</span>
          <span className="row__hint">{hint}</span>
        </button>
      </div>
    )
  }
  return (
    <div className="budget__entry">
      <button type="button" className="budget__main tap-row" aria-label={`${verb} ${spoken}`} onClick={() => onEdit(e.id)}>
        <span className="budget__amt spend__amt">{money(refund ? amount.neg() : amount)}</span>
        <span className="row__label">{name}</span>
        <Icon name="chevron" size={18} className="tap-row__chev" />
        <span className="row__hint">{hint}</span>
      </button>
      <button type="button" className="icon-btn" aria-label={`Delete ${spoken}`} title="Delete this entry" onClick={() => remove(e.id)}>
        <Icon name="trash" size={18} />
      </button>
    </div>
  )
}

type EntryRowProps = Parameters<typeof EntryRowView>[0]
/**
 * Drawn again only when its entry, its tick or the budget changes: ticking one row or typing a search letter no longer
 * redraws every row on screen. `select.onToggle` is left out of the comparison on purpose: it only ever toggles this
 * entry's id, so an older copy does the same thing.
 */
export const EntryRow = memo(EntryRowView, (a: EntryRowProps, b: EntryRowProps) =>
  a.e === b.e && a.onEdit === b.onEdit && a.verb === b.verb && a.plain === b.plain && a.dated === b.dated && (a.select === undefined) === (b.select === undefined) && a.select?.checked === b.select?.checked)

/** The heading above one day's entries in a list: "Tue 4 Nov". Tapping it opens that day (DayView). */
export function DayHeader({ date, onOpen }: { date: string; onOpen: (date: string) => void }) {
  return (
    <button type="button" className="budget__day tap-row" aria-label={`${dayTitle(date)}. See this day`} onClick={() => onOpen(date)}>
      <span>{dayTitle(date)}</span>
      <Icon name="chevron" size={18} className="tap-row__chev" />
    </button>
  )
}

/** True when entry `i` is the first of its day in a list that is sorted by date, so a DayHeader goes above it. */
export const startsDay = (list: BudgetExpense[], i: number) => i === 0 || list[i - 1]!.date !== list[i]!.date

function Card({ title, count, children, id, label }: { title: string; count?: number; children: ReactNode; /** The anchor the jump tabs scroll to. */ id?: string; /** What a screen reader calls the section, when it is not the heading. */ label?: string }) {
  return (
    <section className="sect" aria-label={label ?? title} id={id}>
      <h2 className="sect__head">
        <span>{title}</span>
        {count !== undefined && <span className="sect__count">{count}</span>}
      </h2>
      <div className="sect__body">{children}</div>
    </section>
  )
}


/**
 * Where did the money go. Summary and Entries tabs over one month and one filter (docs/BUDGET-PLAN.md section C).
 * Every figure is worked out from the entries with exact decimals in src/lib/budget.ts.
 */
export function SpendSummary({
  month,
  onMonth,
  onBack,
  onManage,
  initialTab = 'summary',
  initialCategory = null,
  leaveFromCategory = false,
  initialScope,
  entriesOnly = false,
  onOpenDay,
  onImport,
}: {
  month: string
  onMonth: (m: string) => void
  onBack: () => void
  onManage: () => void
  initialTab?: SummaryTab
  initialCategory?: string | null
  /** Opened on a category from the bell page: Back from that category leaves the Summary, back to the bell page. */
  leaveFromCategory?: boolean
  /** Opens already filtered (the card page's "See entries" passes its card). */
  initialScope?: Scope
  /** The Entries view is the whole screen (opened from the card page): Back leaves it instead of showing the Summary. */
  entriesOnly?: boolean
  /** Opens the Day view for a date (a screen the parent puts on top of this one). */
  onOpenDay: (date: string) => void
  /** F4-9: "Read bank messages" on a month with nothing in it. */
  onImport?: () => void
}) {
  const budget = useApp((s) => s.budget)
  const money = useMoney()
  const [scope, setScope] = useState<Scope>(initialScope ?? {})
  // A category asked for from Home or a bell row opens its own page (F4-3); the Entries view is "All entries" (F4-5).
  const [tab, setTab] = useState<SummaryTab>(initialCategory ? 'summary' : initialTab)
  const [catPage, setCatPage] = useState<string | null>(initialCategory)
  // The entry read view (F4-4), the entry form for it, and the Add expense and Limit pages raised by the floating buttons.
  const [reading, setReading] = useState<string | null>(null)
  const [adding, setAdding] = useState<{ categoryId: string | null; date?: string } | null>(null)
  const [limiting, setLimiting] = useState(false)
  const [cat, setCat] = useState<string | null>(null)
  const [day, setDay] = useState<string | null>(null)
  const [picking, setPicking] = useState(false)
  const [exporting, setExporting] = useState(false)
  const [editing, setEditing] = useState<string | null>(null)
  const [query, setQuery] = useState('')
  const [cycleOn, setCycleOn] = useState(false)
  // Picking several entries to give them one category. `sel` holds ids; only the ones in the list on screen are used.
  const [selecting, setSelecting] = useState(false)
  const [sel, setSel] = useState<Set<string>>(new Set())
  const [recat, setRecat] = useState(false)
  const [selNote, setSelNote] = useState<string | null>(null)
  const recategorise = useApp((st) => st.recategorise)
  const addCategory = useApp((st) => st.addCategory)
  const stopSelecting = () => { setSelecting(false); setSel(new Set()); setSelNote(null) }
  useBackHandler(selecting && !recat && editing === null && reading === null, stopSelecting)
  // The Entries view is a page of its own on top of the Summary: Back returns to the Summary, not out of Budget.
  const inEntries = tab === 'entries'
  const leaveEntries = () => { if (entriesOnly) return onBack(); setTab('summary'); setQuery(''); setCat(null); setDay(null); stopSelecting() }
  useBackHandler(inEntries && !selecting && catPage === null && reading === null, leaveEntries)
  const openEntry = (id: string) => setReading(id)
  // An entry deleted from its edit page (or anywhere else) closes its read page, so Undo never brings the page back over
  // whatever is on screen by then, and Back is not held by a page that draws nothing.
  const readingLive = reading !== null && budget.expenses.some((x) => x.id === reading && x.deletedAt === null)
  useEffect(() => { if (reading !== null && !readingLive) setReading(null) }, [reading, readingLive])

  const today = new Date()
  const everything = scopeKey(scope) === 'all'
  // A credit card with a statement day can be viewed by its statement cycle instead of the calendar month.
  const card = scope.instrumentId === undefined ? undefined : budget.instruments.find((i) => i.id === scope.instrumentId)
  const cardDay = card?.kind === 'credit' && card.statementDay ? card.statementDay : null
  const cycle = cycleOn && cardDay !== null
  const eff: Scope = useMemo(() => (cycle ? { ...scope, cycleDay: cardDay! } : scope), [cycle, scope, cardDay])
  const range = cycle ? cycleRange(cardDay!, month) : null
  const periodWord = range ? `the cycle ending ${shortDate(range.to)}` : monthName(month, 'long')
  const billOn = card && cardBillFor(budget, card.id)
  const setBill = useApp((st) => st.setCardBillReminder)
  // Worked out again only when the entries, month or filter change, not on a tick, a keystroke or a sheet opening.
  const s = useMemo(() => summarise(budget, month, eff), [budget, month, eff])
  const byCat = useMemo(() => (cat ? summarise(budget, month, { ...eff, categoryId: cat }).entries : s.entries), [budget, month, eff, cat, s])
  const entries = useMemo(() => (day ? byCat.filter((e) => e.date === day) : byCat), [byCat, day])
  const catLabel = cat ? categoryName(budget, cat) : ''
  const monthWord = range ? periodWord : monthName(month, 'long')

  // Search looks through every month (it respects the card or account chosen), so a month's own filters do not apply to it.
  const needle = query.trim()
  // The pool (every live entry for the chosen accounts, newest first) is sorted once while searching, not per letter.
  const searching = tab === 'entries' && needle !== ''
  const pool = useMemo(
    () => (searching ? budget.expenses.filter((e) => e.deletedAt === null && entryMatches(budget, e, scope)).sort((a, b) => (a.date === b.date ? 0 : a.date < b.date ? 1 : -1)) : null),
    [searching, budget, scope],
  )
  const found = useMemo(() => (pool ? searchEntries(budget, pool, needle) : null), [pool, budget, needle])
  const foundTotal = useMemo(() => (found ? found.filter(countsAsSpend).reduce((t, e) => t.plus(signedAmount(e)), new D(0)) : null), [found])
  const SEARCH_SHOWN = 200

  const listed = found ?? entries
  const chosen = useMemo(() => listed.filter((e) => sel.has(e.id) && countsAsSpend(e)), [listed, sel])
  const tickable = useMemo(() => listed.filter(countsAsSpend), [listed])
  // Long lists are drawn a page at a time (MoreRows): a month of 1,000 entries no longer means 1,000 rows on every tap.
  const listKey = `${month}|${scopeKey(scope)}|${cycle}|${cat ?? ''}|${day ?? ''}`
  const entryRows = useShownRows(entries.length, listKey)
  const foundRows = useShownRows(Math.min(found?.length ?? 0, SEARCH_SHOWN), `${listKey}|${needle}`)
  const rowSelect = (e: BudgetExpense) => (selecting ? { checked: sel.has(e.id), onToggle: () => { setSelNote(null); setSel((s) => { const n = new Set(s); if (n.has(e.id)) n.delete(e.id); else n.add(e.id); return n }) } } : undefined)
  const categoryChoices = useMemo<PickOption[]>(() => {
    const usable = budget.categories.filter((c) => c.deletedAt === null && categoryUsable(budget, c.id))
    const out: PickOption[] = [{ value: '', label: 'Uncategorised' }]
    for (const top of usable.filter((c) => c.parentId === null)) {
      out.push({ value: top.id, label: top.name })
      for (const sub of usable.filter((c) => c.parentId === top.id)) out.push({ value: sub.id, label: categoryName(budget, sub.id) })
    }
    return out
  }, [budget])
  const pickCategory = (v: string) => {
    const moved = recategorise(chosen.map((e) => e.id), v === '' ? null : v)
    setRecat(false)
    if (moved > 0) stopSelecting()
    else setSelNote('Nothing was moved. Check the message above')
  }
  const startRecat = () => (chosen.length === 0 ? setSelNote('Tick at least one entry first') : setRecat(true))

  const showAll = () => { setScope({}); setCat(null); setDay(null) }
  const drill = (id: string) => setCatPage(id)
  const changeMonth = (m: string) => { setDay(null); onMonth(m) }

  const header = (
    <>
      <div className="spend__tools">
        <button type="button" className="chip spend__scope" aria-haspopup="dialog" aria-label={`Showing: ${scopeLabel(budget, scope)}. Change.`} title="Change which accounts are shown" onClick={() => setPicking(true)}>
          <span>{scopeLabel(budget, scope)}</span>
          <Icon name="down" size={14} />
        </button>
      </div>
      {cardDay !== null && (
        <div className="spend__cycle">
          <span className="ffield__label" id="spend-cycle-label">Show this card by</span>
          <Segmented<'calendar' | 'cycle'>
            label="Show this card by"
            value={cycle ? 'cycle' : 'calendar'}
            onChange={(v) => { setCycleOn(v === 'cycle'); setDay(null) }}
            options={[{ value: 'calendar', label: 'Calendar month' }, { value: 'cycle', label: 'Statement cycle' }]}
          />
          {range && (
            <>
              <p className="budget__note">Statement cycle: {shortDate(range.from)} to {shortDate(range.to)} {range.to.slice(0, 4)}</p>
              <p className="budget__note">Each entry has one date in Calc, so that date decides the cycle, not the day your bank posted the charge. A purchase just before the statement date may land on your next bill.</p>
            </>
          )}
          {card && (
            <button type="button" className="link-btn" onClick={() => setBill(card.id, !billOn)}>
              {billOn ? "Stop reminding me about this card's bill" : "Remind me about this card's bill"}
            </button>
          )}
        </div>
      )}
      {tab === 'entries' && (
        <div className="spend__search">
          <input className="field" type="search" placeholder="Search note, category, card or amount" aria-label="Search entries in all months" value={query} onChange={(e) => setQuery(e.target.value)} autoComplete="off" spellCheck={false} />
        </div>
      )}
      {tab === 'entries' && !needle && (cat || day) && (
        <div className="spend__tools spend__tools--chips">
          {cat && (
            <button type="button" className="chip spend__scope" aria-label={`Remove the ${catLabel} filter`} title={`Remove the ${catLabel} filter`} onClick={() => setCat(null)}>
              <span>{catLabel}</span>
              <Icon name="close" size={14} />
            </button>
          )}
          {day && (
            <button type="button" className="chip spend__scope" aria-label={`Remove the ${dayLongLabel(day)} filter`} title={`Remove the ${dayLongLabel(day)} filter`} onClick={() => setDay(null)}>
              <span>{dayLongLabel(day)}</span>
              <Icon name="close" size={14} />
            </button>
          )}
        </div>
      )}
    </>
  )

  const emptyText = tab === 'entries' && day ? `Nothing on ${dayLongLabel(day)}${cat ? ` in ${catLabel}` : ''}.` : tab === 'entries' && cat ? `Nothing in ${catLabel} in ${monthWord}.` : everything ? `Nothing spent in ${monthWord}.` : `Nothing spent in ${monthWord} with this filter.`
  const nowMonth = month === monthKey(today)
  const empty =
    (tab === 'summary' ? s.entries.length === 0 : entries.length === 0) ? (
      everything && !day && !cat ? (
        <div className="homenone" role="status">
          <Icon name="receipt" size={28} className="homenone__icon" />
          <h2 className="homenone__title">{nowMonth ? 'Nothing logged yet this month' : `Nothing logged in ${monthWord}`}</h2>
          <p className="homenone__text">{nowMonth ? 'Add your first expense and the charts start here.' : 'Add what you spent that month and it will show up here, with the same charts as this month.'}</p>
          <button type="button" className="btn btn--primary" onClick={() => setAdding({ categoryId: null, ...(nowMonth ? {} : { date: `${month}-01` }) })}>{nowMonth ? 'Add an expense' : `Add an expense for ${monthWord}`}</button>
          {!nowMonth && <button type="button" className="btn" onClick={() => changeMonth(monthKey(today))}>Back to {monthName(monthKey(today), 'long')}</button>}
          {onImport && (
            <>
              <h3 className="homenone__or">Or fill it faster</h3>
              <div className="homenone__chips">
                <button type="button" className="chip homenone__chip" onClick={onImport}><span aria-hidden="true">+</span> Read bank messages</button>
              </div>
            </>
          )}
        </div>
      ) : (
      <div className="spend__empty">
        <p className="budget__none">{emptyText}</p>
        {tab === 'entries' && day && <button type="button" className="link-btn" onClick={() => setDay(null)}>Show the whole month</button>}
        {tab === 'entries' && cat && <button type="button" className="link-btn" onClick={() => setCat(null)}>Show all categories</button>}
        {!everything && <button type="button" className="link-btn" onClick={showAll}>Show All accounts</button>}
      </div>
      )
    ) : null

  // ---- cards
  const onSummary = tab === 'summary'
  const cmp = useMemo(() => (cycle || !onSummary ? null : compareLastMonth(budget, month, new Date(), scope)), [cycle, onSummary, budget, month, scope])
  const avg = cycle ? null : dailyAverage(s.spent, month, today)
  const cmpRange = cmp ? (cmp.throughDay ? `1 to ${cmp.throughDay} ${monthName(cmp.prevMonth, 'short')}` : monthName(cmp.prevMonth, 'long')) : ''
  const cmpText = !cmp
    ? ''
    : cmp.previous.isZero()
      ? `Nothing to compare: no spending in ${cmpRange}`
      : cmp.diff.isZero()
        ? `Same as ${cmpRange}`
        : `${money(cmp.diff.abs())} ${cmp.diff.gt(0) ? 'more' : 'less'} than ${cmpRange}${cmp.pct === null ? '' : ` (${cmp.pct > 0 ? '+' : cmp.pct < 0 ? '-' : ''}${Math.abs(cmp.pct)}%)`}`

  const months = useMemo(() => (onSummary ? trend(budget, month, 6, eff) : []), [onSummary, budget, month, eff])
  // A month with no spending is noise in a six-month list, unless it is the one being looked at.
  const newestFirst = [...months].reverse().filter((t) => !t.spent.isZero() || t.month === month)
  const peak = months.reduce((m, t) => (t.spent.gt(m) ? t.spent : m), new D(0))
  const thisMonth = monthKey(today)

  // A category that only has refunds in the month is shown too (its total is below zero).
  const ranked = [...s.lines].filter((l) => !l.spent.isZero()).sort((a, b) => b.spent.comparedTo(a.spent))
  const share = (v: Dec) => {
    const p = sharePercent(v, s.spent)
    return { pct: p, text: v.lte(0) ? '' : p === 0 ? 'under 1%' : `${p}%` }
  }
  const catRow = (c: CategoryLine, sub: boolean) => {
    const sh = share(c.spent)
    const state = everything && c.limit ? limitState(c.spent, c.limit) : null
    const words = state && c.limit && c.left ? limitWords(state, c.left, c.limit, money) : ''
    const dot = dotStyle(budget.categories, c.id)
    return (
      <button
        key={c.id}
        type="button"
        className={sub ? 'budget__row tap-row spend__cat spend__sub' : 'budget__row tap-row spend__cat'}
        style={dot}
        aria-label={`${c.name}, ${money(c.spent)}${sh.text ? `, ${sh.text.replace('%', ' percent')}` : ''}, ${entriesWord(c.count)}${words ? `, ${words}` : ''}. Show its entries`}
        onClick={() => drill(c.id)}
      >
        <span className="row__label spend__name">{!sub && <span className="catdot" aria-hidden="true" />}{c.name}</span>
        <span className="budget__amt spend__amt">{money(c.spent)} {sh.text && <span className="spend__pct">{sh.text}</span>}</span>
        {!sub && <Bar pct={sh.pct} />}
        {words && <span className={state === 'over' ? 'budget__note budget__note--over' : 'budget__note'}>{words}</span>}
      </button>
    )
  }

  const limitRows: { id: string; name: string; spent: Dec; limit: Dec; scope: 'month' | 'always' }[] = []
  const all = useMemo(() => (everything || !onSummary ? s : summarise(budget, month)), [everything, onSummary, s, budget, month])
  for (const p of all.lines) for (const c of [p, ...p.children]) if (c.limit) limitRows.push({ id: c.id, name: c.parentId ? `${p.name} › ${c.name}` : c.name, spent: c.spent, limit: c.limit, scope: c.limitScope })

  // The total sits on the coloured header block (R2-5), under Back, the title and the month. With a monthly limit it reads "spent / limit"
  // on a bar whose mark is the fair share so far (F4-1).
  const overall = everything && !cycle ? all.overall : null
  const fair = overall ? fairShare(overall.limit, month, today) : null
  const overallOver = overall ? overall.left.isNegative() : false
  const barPct = overall ? Math.min(100, overall.pct) : 0
  const markPct = overall && fair && !overall.limit.isZero() ? Math.min(100, fair.div(overall.limit).times(100).toNumber()) : null
  const totalBlock = (
    <section className="sect sumhead" aria-label="Total">
      <div className="budget__sum">
        <span className="result__label">{!range && month === thisMonth ? 'Spent this month' : `Spent in ${monthWord}`}</span>
        {s.spent.isNegative() && <span className="budget__note">Refunds are more than what you spent</span>}
        <div className="sumhead__big">
          <FitHero text={money(s.spent)} maxRem={overall ? 2 : 2.5} />
          {overall && <span className="sumhead__of">/ {money(overall.limit)}</span>}
        </div>
        {cmpText && <span className="budget__note">{cmpText}</span>}
        <span className="budget__note">
          {avg ? `${money(avg.perDay)} a day (${avg.days} ${avg.days === 1 ? 'day' : 'days'}) · ` : ''}
          {entriesWord(s.entries.length)}
        </span>
        {overall && (
          <>
            <div className="sumhead__bar" role="img" aria-label={`Spent ${money(s.spent)} of a ${money(overall.limit)} limit${fair ? `. The mark is the fair share so far, ${money(fair)}` : ''}.`}>
              <span className="sumhead__fill" style={{ width: `${barPct}%` }} />
              {markPct !== null && <span className="sumhead__mark" style={{ left: `${markPct}%` }} />}
            </div>
            <div className="sumhead__legend">
              <span>{overallOver ? `${money(overall.left.abs())} over` : `${money(overall.left)} left`}</span>
              {fair && <span>Fair share so far {money(fair)}</span>}
            </div>
          </>
        )}
      </div>
    </section>
  )

  // The Day section: the heatmap, then the three heaviest days (tap one to open it).
  const heavy = useMemo(() => (onSummary ? topDays(budget, s.entries, 3) : []), [onSummary, budget, s.entries])
  const heaviest = heavy[0]?.total ?? new D(0)

  const summaryCards = (
    <>
      <Card title="Category" label="By category" id="category">
        {ranked.map((c) => <div key={c.id}>{catRow(c, false)}</div>)}
        {!s.uncategorised.isZero() && (
          <div className="budget__row budget__row--plain spend__cat" style={dotStyle(budget.categories, null)}>
            <span className="row__label spend__name"><span className="catdot" aria-hidden="true" />Uncategorised</span>
            <span className="budget__amt spend__amt">{money(s.uncategorised)} {share(s.uncategorised).text && <span className="spend__pct">{share(s.uncategorised).text}</span>}</span>
          </div>
        )}
        {ranked.length === 0 && <p className="budget__none">Pick a category when you add an expense, and it shows up here.</p>}
      </Card>

      {!cycle && (
        <Card title="Day" label="Day by day" id="day">
          <Heatmap budget={budget} month={month} filter={scope} selected={day} onPick={(d) => onOpenDay(d)} money={money} today={today} />
          {heavy.map((d) => {
            const pct = s.spent.gt(0) ? sharePercent(d.total, s.spent) : 0
            return (
              <button key={d.date} type="button" className="budget__row tap-row" aria-label={`${dayTitle(d.date)}, ${money(d.total)}, ${pct} percent of the month. See this day`} onClick={() => onOpenDay(d.date)}>
                <span className="row__label">{dayTitle(d.date)}</span>
                <span className="budget__amt spend__amt">{money(d.total)} {s.spent.gt(0) && <span className="spend__pct">{pct === 0 ? 'under 1%' : `${pct}%`}</span>}</span>
                <Bar pct={heaviest.isZero() ? 0 : d.total.div(heaviest).times(100).toNumber()} />
                <span className="budget__note">{dayNames(d)}</span>
              </button>
            )
          })}
        </Card>
      )}

      <Card title="Paid with" id="paid">
        <PaidWithTree budget={budget} month={month} scope={eff} onPick={({ cycleDay: _cycle, ...f }) => { setScope(f); setCat(null); setDay(null); setTab('entries') }} />
      </Card>

      <Card title="Biggest" label="Biggest spends" id="biggest">
        {topEntries(s.entries, 5).map((e) => <EntryRow key={e.id} e={e} onEdit={openEntry} verb="Open" />)}
      </Card>

      <button type="button" className="budget__row tap-row sumhead__all" onClick={() => setTab('entries')}>
        <span className="row__label">All entries</span>
        <Icon name="chevron" size={18} className="tap-row__chev" />
      </button>

      <Card title={cycle ? 'Last 6 cycles' : 'Last 6 months'}>
        {newestFirst.map((t) => (
          <div className="budget__row budget__row--plain" key={t.month} aria-current={t.month === month ? 'true' : undefined}>
            <span className={t.month === month ? 'row__label spend__cur' : 'row__label'}>{cycle ? `Ends ${monthName(t.month, 'strip')}` : monthName(t.month, 'strip')}</span>
            <span className="budget__amt spend__amt">{money(t.spent)}{(cycle ? cycleRange(cardDay!, t.month).to >= dayKey(today) : t.month === thisMonth) ? ' so far' : ''}</span>
            <Bar pct={peak.isZero() ? 0 : t.spent.div(peak).times(100).toNumber()} />
          </div>
        ))}
      </Card>

      {scope.instrumentId === undefined && s.byInstrument.length > 0 && (
        <Card title="Cards and accounts">
          {s.byInstrument.map((r) => (
            <div className="budget__row budget__row--plain" key={r.instrument.id}>
              <span className="row__label">{instrumentLabel(r.instrument)}{r.instrument.deletedAt === null ? '' : ' (hidden)'}</span>
              <span className="budget__amt spend__amt">{money(r.spent)}</span>
              <span className="budget__note">{entriesWord(r.count)}</span>
            </div>
          ))}
        </Card>
      )}

      <Card title="Limits">
        {all.overall && (
          <div className="budget__row budget__row--plain">
            <span className="row__label">Whole month</span>
            <span className="budget__amt spend__amt">{money(all.spent)}</span>
            <Bar pct={all.overall.pct} />
            <span className={all.overall.left.isNegative() ? 'budget__note budget__note--over' : 'budget__note'}>{limitWords(limitState(all.spent, all.overall.limit), all.overall.left, all.overall.limit, money)}</span>
            {all.overall.scope === 'month' && <span className="budget__note">Limit for {monthShortLabel(month)} only</span>}
          </div>
        )}
        {limitRows.map((r) => {
          const left = r.limit.minus(r.spent)
          const pct = r.limit.isZero() ? 100 : Math.round(r.spent.div(r.limit).times(100).toNumber())
          return (
            <div className="budget__row budget__row--plain" key={r.id}>
              <span className="row__label">{r.name}</span>
              <span className="budget__amt spend__amt">{money(r.spent)}</span>
              <Bar pct={pct} />
              <span className={left.isNegative() ? 'budget__note budget__note--over' : 'budget__note'}>{limitWords(limitState(r.spent, r.limit), left, r.limit, money)}</span>
              {r.scope === 'month' && <span className="budget__note">Limit for {monthShortLabel(month)} only</span>}
            </div>
          )
        })}
        {!all.overall && limitRows.length === 0 && <p className="budget__none">No limits set.</p>}
        {!everything && <p className="budget__none">Limits count spending from all accounts{cycle ? ' and whole calendar months, not statement cycles' : ''}.</p>}
        <button type="button" className="link-btn spend__link" onClick={onManage}>{!all.overall && limitRows.length === 0 ? 'Set a limit' : 'Change limits'}</button>
      </Card>
    </>
  )

  // A category's own totals: this month, and everything ever. For a trip kept as a subcategory ("Travel > Goa trip") the second is the trip's total.
  const rangeFrom = range?.from
  const rangeTo = range?.to
  const detail = useMemo(
    () => (cat && !day ? { month: categoryTotal(budget, cat, rangeFrom && rangeTo ? { from: rangeFrom, to: rangeTo } : { from: `${month}-01`, to: `${month}-31` }), all: categoryTotal(budget, cat) } : null),
    [cat, day, budget, rangeFrom, rangeTo, month],
  )
  const searchResults = found && (
    <section className="sect" aria-label="Search results">
      <h2 className="sect__head">
        <span>Search results</span>
        <span className="sect__count">{found.length}</span>
      </h2>
      <div className="sect__body">
        <p className="budget__none" role="status">
          {found.length === 0 ? `Nothing matches "${needle}" in any month.` : `${entriesWord(found.length)} match "${needle}" in all months${foundTotal && !foundTotal.isZero() ? `, ${money(foundTotal)} in total` : ''}.`}
        </p>
        {found.slice(0, foundRows.shown).map((e, i, shown) => (
          <Fragment key={e.id}>
            {startsDay(shown, i) && <DayHeader date={e.date} onOpen={onOpenDay} />}
            <EntryRow e={e} onEdit={openEntry} verb="Open" select={rowSelect(e)} />
          </Fragment>
        ))}
        <MoreRows shown={foundRows.shown} total={Math.min(found.length, SEARCH_SHOWN)} onMore={foundRows.more} />
        {found.length > SEARCH_SHOWN && <p className="budget__none">Showing the first {SEARCH_SHOWN}. Type more to narrow it down.</p>}
        <button type="button" className="link-btn spend__link" onClick={() => setQuery('')}>Clear search</button>
      </div>
    </section>
  )
  const entryList = (
    <section className="sect" aria-label="Entries">
      <h2 className="sect__head">
        <span>Entries</span>
        <span className="sect__count">{entries.length}</span>
      </h2>
      <div className="sect__body">
        {detail && (
          <>
            <p className="budget__note" role="status">{catLabel} · {money(detail.month.total)} across {entriesWord(detail.month.count)} {range ? 'in this cycle' : `in ${monthWord}`}</p>
            <p className="budget__note">{catLabel} · {money(detail.all.total)} across {entriesWord(detail.all.count)} in all months</p>
          </>
        )}
        {entries.length > 1 && !selecting && <button type="button" className="link-btn spend__link" onClick={() => setSelecting(true)}>Select entries to change their category</button>}
        {entries.slice(0, entryRows.shown).map((e, i) => (
          <Fragment key={e.id}>
            {startsDay(entries, i) && <DayHeader date={e.date} onOpen={onOpenDay} />}
            <EntryRow e={e} onEdit={openEntry} verb="Open" select={rowSelect(e)} />
          </Fragment>
        ))}
        <MoreRows shown={entryRows.shown} total={entries.length} onMore={entryRows.more} />
      </div>
    </section>
  )

  // The jump tabs (F4-1) scroll to a section; the one in view is the selected tab.
  const bodyRef = useRef<HTMLDivElement>(null)
  const [jump, setJump] = useState('category')
  const jumps = [
    { id: 'category', label: 'Category' },
    ...(cycle ? [] : [{ id: 'day', label: 'Day' }]),
    { id: 'paid', label: 'Paid with' },
    { id: 'biggest', label: 'Biggest' },
  ]
  const onBodyScroll = () => {
    const body = bodyRef.current
    if (!body || tab !== 'summary') return
    const edge = body.getBoundingClientRect().top + (body.querySelector<HTMLElement>('.sumtabs')?.offsetHeight ?? 44) + 8
    let cur = jumps[0]!.id
    for (const j of jumps) {
      const el = body.querySelector<HTMLElement>(`#${j.id}`)
      if (el && el.getBoundingClientRect().top <= edge) cur = j.id
    }
    setJump((p) => (p === cur ? p : cur))
  }
  const goJump = (id: string) => {
    setJump(id)
    const body = bodyRef.current
    const el = body?.querySelector<HTMLElement>(`#${id}`)
    if (body && el) body.scrollTo({ top: body.scrollTop + el.getBoundingClientRect().top - body.getBoundingClientRect().top - (body.querySelector<HTMLElement>('.sumtabs')?.offsetHeight ?? 0), behavior: 'auto' })
  }
  const jumpTabs = tab === 'summary' && !empty && (
    <nav className="sumtabs" aria-label="Jump to a section">
      {jumps.map((j) => (
        <button key={j.id} type="button" id={`sumtab-${j.id}`} aria-current={jump === j.id ? true : undefined} className="sumtabs__tab" onClick={() => goJump(j.id)}>{j.label}</button>
      ))}
    </nav>
  )

  return (
    <div className={`screen${overallOver && tab === 'summary' ? ' screen--over' : ''}`} role="dialog" aria-modal="true" aria-label="Spending summary">
      <div className={overallOver && tab === 'summary' && !found && !empty ? 'hdrblock hdrblock--over' : 'hdrblock'}>
        <ScreenHeader title={inEntries ? 'Every entry' : 'Summary'} onBack={inEntries ? leaveEntries : onBack} />
        <div className="hdrblock__month">
          <MonthNav month={month} onMonth={changeMonth} />
        </div>
      </div>
      <div className={tab === 'summary' ? 'screen__body sumbody' : 'screen__body'} ref={bodyRef} onScroll={onBodyScroll}>
        {/* The figure scrolls away with the page, so a tall header (large text, a banner above) never squeezes the list; the jump tabs stay pinned. */}
        {tab === 'summary' && !found && !empty && <div className={overallOver ? 'hdrblock hdrblock--over sumhead__wrap' : 'hdrblock sumhead__wrap'}>{totalBlock}</div>}
        {header}
        {jumpTabs}
        <div className="sections">
          {found ? searchResults : (empty ?? (tab === 'summary' ? summaryCards : entryList))}
        </div>
        <button type="button" className="link-btn" onClick={() => setExporting(true)}>Export expenses as a spreadsheet</button>
      </div>
      {tab === 'summary' && !selecting && (
        <div className="budget__fabs lifts-with-snack">
          <button type="button" className="fab fab--sec" aria-label={all.overall ? 'Edit the monthly limit' : 'Set a monthly limit'} onClick={() => setLimiting(true)}>
            <Icon name="percent" size={18} />
            <span>Limit</span>
          </button>
          <button type="button" className="fab fab--pri" onClick={() => setAdding({ categoryId: null })}>
            <Icon name="plus" size={18} />
            <span>Add expense</span>
          </button>
        </div>
      )}
      {selecting && !recat && (
        <div className="spend__bulk" role="group" aria-label="Change category of the ticked entries">
          <p className="budget__note" role="status">{selNote ?? `${chosen.length} of ${tickable.length} selected`}</p>
          <div className="spend__bulkbtns">
            <button type="button" className="btn" onClick={stopSelecting}>Cancel</button>
            <button type="button" className="btn" onClick={() => { setSelNote(null); setSel(chosen.length === tickable.length ? new Set() : new Set(tickable.map((e) => e.id))) }}>{chosen.length === tickable.length && tickable.length > 0 ? 'Select none' : 'Select all'}</button>
            <button type="button" className="btn btn--primary" onClick={startRecat}>Change category</button>
          </div>
        </div>
      )}
      {recat && (
        <PickView
          title={`Category for ${chosen.length} ${chosen.length === 1 ? 'entry' : 'entries'}`}
          options={categoryChoices}
          value="__none__"
          onBack={() => setRecat(false)}
          onPick={pickCategory}
          onAddName={(name) => addCategory(name)}
          validateAdd={(name) => (budget.categories.some((c) => c.deletedAt === null && c.parentId === null && c.name.toLowerCase() === name.toLowerCase()) ? null : validateCategoryName(name, budget, null))}
          addLabel="Add category"
        />
      )}
      {exporting && <ExportSheet onClose={() => setExporting(false)} />}
      {picking && <FilterSheet budget={budget} value={scope} onPick={setScope} onClose={() => setPicking(false)} />}
      {catPage !== null && (
        <CategoryPage
          id={catPage}
          month={month}
          onBack={() => {
            const up = budget.categories.find((c) => c.id === catPage)?.parentId ?? null
            if (up === null && leaveFromCategory) onBack()
            else setCatPage(up)
          }}
          onOpenEntry={openEntry}
          onOpenDay={onOpenDay}
          onOpenCategory={setCatPage}
          onAdd={(categoryId) => setAdding({ categoryId })}
          onManage={onManage}
        />
      )}
      {reading !== null && <EntryView id={reading} onClose={() => setReading(null)} onEdit={setEditing} />}
      {editing !== null && <ExpenseSheet expense={budget.expenses.find((e) => e.id === editing)} onClose={() => setEditing(null)} />}
      {adding !== null && <ExpenseSheet prefill={{ amount: '', note: '', categoryId: adding.categoryId, ...(adding.date ? { date: adding.date } : {}) }} onClose={() => setAdding(null)} />}
      {limiting && <OverallLimitSheet month={month} onClose={() => setLimiting(false)} />}
    </div>
  )
}

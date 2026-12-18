import { useMemo, useRef, useState } from 'react'
import { Icon } from '../../components/Icon'
import { ScreenHeader } from '../../components/ScreenHeader'
import { useApp } from '../../components/StoreProvider'
import { useBackHandler } from '../../components/useBackHandler'
import { D, type Dec } from '../../engine'
import { limitState, paceLeft, summarise, type CategoryLine } from '../../lib/budget'
import { fairShare } from '../../lib/summaryView'
import { limitBand, limitCounts, sortByLimitUse, sortNoLimit, usualSpendByCategory, usualSpendOverall, type LimitBand } from '../../lib/limits'
import { CategoryEditSheet } from './CategoryEditSheet'
import { LimitForm } from './limits'
import { ManageScreen } from './ManageScreen'
import { useMoney } from './moneyHook'
import { FitHero, MonthNav, limitWords } from './SpendSummary'

type Filter = 'all' | 'with' | 'none' | 'over' | 'q75' | 'q50' | 'low'
type Form = null | { category: string | null; amount?: string } | 'newCategory' | 'categories'

const FILTERS: { id: Filter; label: string }[] = [
  { id: 'all', label: 'All' },
  { id: 'with', label: 'With a limit' },
  { id: 'none', label: 'No limit' },
  { id: 'over', label: 'Over the limit' },
  { id: 'q75', label: '75% used or more' },
  { id: 'q50', label: '50% used or more' },
  { id: 'low', label: 'Under 50% used' },
]

/** The bands a filter keeps ('over' counts inside 75% and 50%: "or more"). */
const KEEPS: Record<Exclude<Filter, 'all' | 'with' | 'none'>, LimitBand[]> = {
  over: ['over'],
  q75: ['over', 'close'],
  q50: ['over', 'close', 'half'],
  low: ['low'],
}

/** Four equal quarters (D1): the fill, and three marks at 25, 50 and 75 per cent. */
function QuarterBar({ pct, band }: { pct: number; band: LimitBand }) {
  return (
    <span className="limbar" aria-hidden="true">
      <i className={`limbar__fill limbar__fill--${band}`} style={{ width: `${Math.max(0, Math.min(100, pct))}%` }} />
      <b className="limbar__mark" style={{ left: '25%' }} />
      <b className="limbar__mark" style={{ left: '50%' }} />
      <b className="limbar__mark" style={{ left: '75%' }} />
    </span>
  )
}

/**
 * F5-1 and F5-2: every limit of a month on one page. With none set, the page asks for one (F5-2); otherwise the overall
 * limit, counts by how much is used, and the categories with a limit (most used first) and without (most spent first).
 * Tapping a row opens the limit page for it (F1-2b); "Set ₹X" starts that page at what the category usually costs.
 */
export function LimitsPage({ month, onMonth, onBack, onAddExpense }: { month: string; onMonth: (m: string) => void; onBack: () => void; onAddExpense: () => void }) {
  useBackHandler(true, onBack)
  const budget = useApp((s) => s.budget)
  const money = useMoney()
  const [filter, setFilter] = useState<Filter>('all')
  const [form, setForm] = useState<Form>(null)
  const screenRef = useRef<HTMLDivElement>(null)
  const today = new Date()

  const s = useMemo(() => summarise(budget, month), [budget, month])
  const usual = useMemo(() => usualSpendByCategory(budget, month), [budget, month])
  const usualAll = useMemo(() => usualSpendOverall(budget, month), [budget, month])
  const counts = limitCounts(s.lines)
  const anyLimit = !!s.overall || s.lines.some((l) => l.limit !== null || l.children.some((c) => c.limit !== null))
  const close = () => setForm(null)
  const over = s.overall ? s.overall.left.isNegative() : false

  const header = (
    <div className={over ? 'hdrblock hdrblock--over' : 'hdrblock'}>
      <ScreenHeader title="Limits" onBack={onBack} />
      <div className="hdrblock__month"><MonthNav month={month} onMonth={onMonth} /></div>
    </div>
  )

  const forms = (
    <>
      {form !== null && typeof form === 'object' && (
        <LimitForm month={month} category={form.category} amount={form.amount} onClose={close} onNewCategory={() => setForm('newCategory')} />
      )}
      {form === 'newCategory' && <CategoryEditSheet id={null} month={month} onClose={close} returnFocus={() => screenRef.current} />}
      {form === 'categories' && <ManageScreen onBack={close} month={month} />}
    </>
  )

  // ---- F5-2: no limits yet.
  if (!anyLimit) {
    const overallSet = usualAll?.suggested ?? null
    const starters = s.lines
      .map((l) => ({ l, u: usual.get(l.id) }))
      .filter((x): x is { l: CategoryLine; u: NonNullable<typeof x.u> } => !!x.u && !!x.u.suggested)
      .sort((a, b) => b.u.usual.comparedTo(a.u.usual))
      .slice(0, 3)
    return (
      <div className="screen" role="dialog" aria-modal="true" aria-label="Limits" ref={screenRef} tabIndex={-1}>
        {header}
        <div className="screen__body">
          <div className="limnone">
            <span className="limnone__icon" aria-hidden="true"><Icon name="percent" size={28} /></span>
            <h2 className="limnone__title">No limits yet</h2>
            <p className="limnone__text">A limit tells you what is left to spend each day. Start with one for the whole month.</p>
            {overallSet ? (
              <>
                <button type="button" className="btn btn--primary" onClick={() => setForm({ category: null, amount: overallSet.toFixed(0) })}>Set {money(overallSet)} for the month</button>
                <button type="button" className="btn" onClick={() => setForm({ category: null })}>Choose my own amount</button>
              </>
            ) : (
              <button type="button" className="btn btn--primary" onClick={() => setForm({ category: null })}>Set a limit</button>
            )}
            {usualAll && <p className="budget__note">Usually {money(usualAll.shown)} a month</p>}
          </div>
          {starters.length > 0 && <h2 className="group__title">Or start with one category</h2>}
          {starters.map(({ l, u }) => (
            <button key={l.id} type="button" className="limrow limrow--none tap-row" onClick={() => setForm({ category: l.id, amount: u.suggested!.toFixed(0) })}>
              <span className="row__text">
                <span className="row__label">{l.name}</span>
                <span className="row__hint">Usually {money(u.shown)} a month</span>
              </span>
              <span className="chip limrow__set">Set <span className="mn">{money(u.suggested!)}</span></span>
            </button>
          ))}
          <div className="limpg__more">
            <button type="button" className="chip" onClick={() => setForm('newCategory')}><span aria-hidden="true">+ </span>New category with a limit</button>
            <button type="button" className="link-btn" onClick={() => setForm('categories')}>Edit categories</button>
          </div>
        </div>
        {forms}
      </div>
    )
  }

  // ---- F5-1: the page.
  const limited = sortByLimitUse(s.lines)
  const unlimited = sortNoLimit(s.lines)
  const kept = filter === 'all' || filter === 'with' || filter === 'none' ? limited : limited.filter((l) => KEEPS[filter].includes(limitBand(l.spent, l.limit!)))
  const showWith = filter !== 'none'
  const showNone = filter === 'all' || filter === 'none'
  const countOf: Record<Filter, number> = { all: counts.all, with: counts.withLimit, none: counts.noLimit, over: counts.over, q75: counts.atLeast75, q50: counts.atLeast50, low: counts.under50 }
  const pace = (l: Dec) => paceLeft(l, month, today)
  // Home floors the a-day figure to whole rupees (budgetHome.homeFigures); the same here, so one number is not two.
  const perDay = (d: Dec) => (d.floor().gt(0) ? d.floor() : d)
  const daysLeft = paceLeft(new D(1), month, today)

  const overall = s.overall
  const fair = overall ? fairShare(overall.limit, month, today) : null
  const overallPace = overall ? pace(overall.left) : null
  const overallSet = usualAll?.suggested ?? null

  const limitedRow = (l: CategoryLine) => {
    const limit = l.limit!
    const band = limitBand(l.spent, limit)
    const left = l.left!
    const p = pace(left)
    const meta =
      band === 'over'
        ? `Over its ${money(limit)} limit by ${money(left.abs())}${daysLeft ? ` · ${daysLeft.days} ${daysLeft.days === 1 ? 'day' : 'days'} left` : ''}`
        : band === 'close' && p
          ? `${money(left)} left · ${money(perDay(p.perDay))} a day to spend`
          : left.isZero() ? 'Limit reached' : `${money(left)} left`
    const pct = limit.isZero() ? 100 : Math.round(l.spent.div(limit).times(100).toNumber())
    return (
      <button key={l.id} type="button" className="limrow tap-row" aria-label={`${l.name}: ${limitWords(limitState(l.spent, limit), left, limit, money)}. Change the limit`} onClick={() => setForm({ category: l.id })}>
        <span className="limrow__top">
          <span className="limrow__name">{l.name}</span>
          <span className={`limrow__amt mn limrow__amt--${band}`}>{money(l.spent)}<span className="limrow__of"> / {money(limit)}</span></span>
          <span className={`limrow__pct mn limrow__amt--${band}`}>{pct}%</span>
        </span>
        <QuarterBar pct={pct} band={band} />
        <span className={`limrow__meta${band === 'over' ? ' limrow__meta--over' : ''}`}>{meta}</span>
      </button>
    )
  }

  const noneRow = (l: CategoryLine) => {
    const u = usual.get(l.id)
    const spentText = l.spent.gt(0) ? `${money(l.spent)} so far` : 'Nothing spent yet'
    return (
      <button key={l.id} type="button" className="limrow limrow--none tap-row" onClick={() => setForm({ category: l.id, amount: u?.suggested ? u.suggested.toFixed(0) : undefined })}>
        <span className="row__text">
          <span className="row__label">{l.name}</span>
          <span className="row__hint">{spentText}{u ? ` · usually ${money(u.shown)} a month` : ''}</span>
        </span>
        <span className="chip limrow__set">{u?.suggested ? <>Set <span className="mn">{money(u.suggested)}</span></> : 'Set a limit'}</span>
      </button>
    )
  }

  const emptyFilter = (showWith ? kept.length : 0) + (showNone ? unlimited.length : 0) === 0

  return (
    <div className="screen" role="dialog" aria-modal="true" aria-label="Limits" ref={screenRef} tabIndex={-1}>
      {header}
      <div className="screen__body">
        {overall ? (
          <div className={over ? 'hdrblock hdrblock--over sumhead__wrap' : 'hdrblock sumhead__wrap'}>
            <button type="button" className="limpg__ov" aria-label={`Monthly overall limit ${money(overall.limit)}, ${money(s.spent)} spent. Change`} onClick={() => setForm({ category: null })}>
              <span className="limpg__ovhead"><span>Monthly overall</span><span className="limpg__chg">Change <Icon name="chevron" size={14} /></span></span>
              <span className="sumhead__big">
                <FitHero text={money(s.spent)} maxRem={2} />
                <span className="sumhead__of">/ {money(overall.limit)}</span>
              </span>
              {overallPace && <span className="budget__note">{overallPace.days} {overallPace.days === 1 ? 'day' : 'days'} left · <span className="mn">{money(perDay(overallPace.perDay))}</span> a day to spend</span>}
              <span className="sumhead__bar" role="img" aria-label={`Spent ${money(s.spent)} of a ${money(overall.limit)} limit${fair ? `. The mark is the fair share so far, ${money(fair)}` : ''}.`}>
                <span className="sumhead__fill" style={{ width: `${Math.min(100, overall.pct)}%` }} />
                {fair && !overall.limit.isZero() && <span className="sumhead__mark" style={{ left: `${Math.min(100, fair.div(overall.limit).times(100).toNumber())}%` }} />}
              </span>
              <span className="sumhead__legend">
                <span>{over ? `${money(overall.left.abs())} over` : `${money(overall.left)} left`}</span>
                {fair && <span>Fair share so far {money(fair)}</span>}
              </span>
            </button>
          </div>
        ) : (
          <button type="button" className="limrow limrow--none tap-row limpg__noov" onClick={() => setForm({ category: null, amount: overallSet ? overallSet.toFixed(0) : undefined })}>
            <span className="row__text">
              <span className="row__label">Monthly overall</span>
              <span className="row__hint">{s.spent.gt(0) ? `${money(s.spent)} so far` : 'No limit'}{usualAll ? ` · usually ${money(usualAll.shown)} a month` : ''}</span>
            </span>
            <span className="chip limrow__set">{overallSet ? <>Set <span className="mn">{money(overallSet)}</span></> : 'Set a limit'}</span>
          </button>
        )}

        <div className="limtabs" role="group" aria-label="Show categories">
          {FILTERS.map((f) => (
            <button key={f.id} type="button" className="limtabs__tab" aria-pressed={filter === f.id} onClick={() => setFilter(f.id)}>
              {f.label} <span className="mn limtabs__n">{countOf[f.id]}</span>
            </button>
          ))}
        </div>

        {showWith && kept.length > 0 && (
          <section aria-label="Categories with a limit">
            <h2 className="group__title">Categories with a limit <span className="group__count">{kept.length}</span></h2>
            <div className="limlist">{kept.map(limitedRow)}</div>
          </section>
        )}
        {showNone && unlimited.length > 0 && (
          <section aria-label="Categories with no limit">
            <h2 className="group__title">Categories with no limit <span className="group__count">{unlimited.length}</span></h2>
            <div className="limlist">{unlimited.map(noneRow)}</div>
            {unlimited.some((l) => usual.get(l.id)?.suggested) && <p className="budget__note limpg__help">Set uses what you usually spend each month, rounded up. You can change it later.</p>}
          </section>
        )}
        {emptyFilter && <p className="manage__none" role="status">Nothing here.</p>}
        <div className="limpg__more">
          <button type="button" className="chip" onClick={() => setForm('newCategory')}><span aria-hidden="true">+ </span>New category with a limit</button>
          <button type="button" className="link-btn" onClick={() => setForm('categories')}>Edit categories</button>
        </div>
      </div>
      <div className="budget__fabs lifts-with-snack">
        <button type="button" className="fab fab--pri" onClick={onAddExpense}>
          <Icon name="plus" size={18} />
          <span>Add expense</span>
        </button>
      </div>
      {forms}
    </div>
  )
}

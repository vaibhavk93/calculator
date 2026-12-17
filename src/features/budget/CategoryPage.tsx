import { Fragment, useMemo } from 'react'
import { ScreenHeader } from '../../components/ScreenHeader'
import { MoreRows, useShownRows } from '../../components/MoreRows'
import { useApp } from '../../components/StoreProvider'
import { useBackHandler } from '../../components/useBackHandler'
import { dotStyle } from '../../components/tint'
import { entriesWord } from '../../lib/format'
import { D } from '../../engine'
import { categoryName, categoryTotal, dailyAverage, daysInMonth, limitState, monthKey, shiftMonth, sharePercent, summarise, type BudgetExpense } from '../../lib/budget'
import { limitTrack } from '../../lib/summaryView'
import { Icon } from '../../components/Icon'
import { Bar, DayHeader, EntryRow, FitHero, limitWords, startsDay, useMoney } from './SpendSummary'

/**
 * One category (board F4-3): the month's spend against its limit on a track, three small figures, what is inside it, and its entries.
 * A full page. Back returns to the Summary (or to the category this one sits in).
 */
export function CategoryPage({
  id,
  month,
  onBack,
  onOpenEntry,
  onOpenDay,
  onOpenCategory,
  onAdd,
  onManage,
}: {
  id: string
  month: string
  onBack: () => void
  onOpenEntry: (id: string) => void
  onOpenDay: (date: string) => void
  onOpenCategory: (id: string) => void
  onAdd: (categoryId: string) => void
  onManage: () => void
}) {
  const budget = useApp((s) => s.budget)
  const money = useMoney()
  useBackHandler(true, onBack)
  const today = new Date()
  const s = useMemo(() => summarise(budget, month), [budget, month])
  const top = s.lines.find((l) => l.id === id)
  const sub = top ? undefined : s.lines.flatMap((l) => l.children).find((c) => c.id === id)
  const line = top ?? sub
  const entries = useMemo(() => summarise(budget, month, { categoryId: id }).entries, [budget, month, id])
  const rows = useShownRows(entries.length, `${month}|${id}`)
  const name = categoryName(budget, id)
  const spent = line?.spent ?? new D(0)
  const limit = line?.limit ?? null
  const state = limit ? limitState(spent, limit) : null
  const track = limit ? limitTrack(spent, limit) : null
  const current = month === monthKey(today)
  const daysLeft = current ? daysInMonth(month) - today.getDate() : 0
  const avg = dailyAverage(spent, month, today)
  const prev = shiftMonth(month, -1)
  const throughDay = current ? Math.min(today.getDate(), daysInMonth(prev)) : daysInMonth(prev)
  const last = useMemo(() => categoryTotal(budget, id, { from: `${prev}-01`, to: `${prev}-${String(throughDay).padStart(2, '0')}` }), [budget, id, prev, throughDay])
  const here = useMemo(() => categoryTotal(budget, id, { from: `${month}-01`, to: `${month}-31` }), [budget, id, month])
  const ever = useMemo(() => categoryTotal(budget, id), [budget, id])
  const kids = (top?.children ?? []).filter((k) => !k.spent.isZero()).sort((a, b) => b.spent.comparedTo(a.spent))
  const dot = dotStyle(budget.categories, id)
  const over = state === 'over'

  const sentence =
    limit && line?.left
      ? over
        ? `Over its ${money(limit)} limit by ${money(line.left.abs())}${daysLeft > 0 ? `, with ${daysLeft} ${daysLeft === 1 ? 'day' : 'days'} left` : ''}.`
        : `${limitWords(state!, line.left, limit, money)}${daysLeft > 0 ? `, ${daysLeft} ${daysLeft === 1 ? 'day' : 'days'} left` : ''}.`
      : 'No limit set for this category.'

  return (
    <div className="screen" role="dialog" aria-modal="true" aria-label={`Category: ${name}`} style={dot}>
      <ScreenHeader
        title={name}
        onBack={onBack}
        action={<button type="button" className="link-btn" onClick={onManage}>{limit ? 'Edit limit' : 'Set a limit'}</button>}
      />
      <div className="screen__body catp">
        <div className="catp__top">
          <FitHero text={money(spent)} negative={spent.isNegative()} />
          <p className={over ? 'catp__words catp__words--over' : 'catp__words'} role="status">{sentence}</p>
        </div>
        {track && limit && (
          <div className="catp__trackwrap">
            <div className={over ? 'catp__track catp__track--over' : 'catp__track'} role="img" aria-label={`Spent ${money(spent)} against a ${money(limit)} limit, on a track that ends at ${money(track.ceiling)}.`}>
              <span className="catp__fill" style={{ width: `${track.fillPct}%` }} />
              <span className="catp__tick" style={{ left: `${track.tickPct}%` }} />
            </div>
            <div className="catp__ends">
              <span className="budget__note">{money(new D(0))}</span>
              <span className="budget__note">Limit {money(limit)}</span>
              <span className="budget__note">{money(track.ceiling)}</span>
            </div>
          </div>
        )}
        <div className="catp__tiles">
          <div className="catp__tile"><span className="catp__tl">A day</span><span className="catp__tn">{avg ? money(avg.perDay) : money(new D(0))}</span></div>
          <div className="catp__tile"><span className="catp__tl">Last month{current ? `, ${throughDay} days` : ''}</span><span className="catp__tn">{money(last.total)}</span></div>
          <div className="catp__tile"><span className="catp__tl">Entries</span><span className="catp__tn">{entries.length}</span></div>
          {/* B-309: a trip's total over every month. The month's own total is the figure above, so it is not said again. */}
          {ever.count > here.count && <div className="catp__tile"><span className="catp__tl">All months, {entriesWord(ever.count)}</span><span className="catp__tn">{money(ever.total)}</span></div>}
        </div>

        {kids.length > 0 && top && (
          <section className="sect" aria-label={`Inside ${name}`}>
            <h2 className="sect__head"><span>Inside {name}</span><span className="sect__count">{kids.length} {kids.length === 1 ? 'sub-category' : 'sub-categories'}</span></h2>
            <div className="sect__body">
              {kids.map((k) => {
                const p = sharePercent(k.spent, spent)
                return (
                  <button key={k.id} type="button" className="budget__row tap-row spend__cat" style={dotStyle(budget.categories, k.id)} aria-label={`${k.name}, ${money(k.spent)}, ${p} percent, ${entriesWord(k.count)}. Open`} onClick={() => onOpenCategory(k.id)}>
                    <span className="row__label spend__name"><span className="catdot" aria-hidden="true" />{k.name}</span>
                    <span className="budget__amt spend__amt">{money(k.spent)} <span className="spend__pct">{p === 0 ? 'under 1%' : `${p}%`}</span></span>
                    <Bar pct={p} />
                    <span className="budget__note">{entriesWord(k.count)}</span>
                  </button>
                )
              })}
              {!top.direct.isZero() && kids.length > 0 && (
                <div className="budget__row budget__row--plain">
                  <span className="row__label">No subcategory</span>
                  <span className="budget__amt spend__amt">{money(top.direct)}</span>
                </div>
              )}
            </div>
          </section>
        )}

        <section className="sect" aria-label="Entries">
          <h2 className="sect__head"><span>Entries</span><span className="sect__count">{entries.length}</span></h2>
          <div className="sect__body">
            {entries.length === 0 && <p className="budget__none">Nothing in {name} this month.</p>}
            {entries.slice(0, rows.shown).map((e: BudgetExpense, i: number) => (
              <Fragment key={e.id}>
                {startsDay(entries, i) && <DayHeader date={e.date} onOpen={onOpenDay} />}
                <EntryRow e={e} onEdit={onOpenEntry} verb="Open" plain />
              </Fragment>
            ))}
            <MoreRows shown={rows.shown} total={entries.length} onMore={rows.more} />
          </div>
        </section>
      </div>
      <div className="budget__fabs lifts-with-snack">
        <button type="button" className="fab fab--pri" onClick={() => onAdd(id)}>
          <Icon name="plus" size={18} />
          <span>Add expense</span>
        </button>
      </div>
    </div>
  )
}

import { Fragment, useEffect, useMemo, useState } from 'react'
import { entriesWord } from '../../lib/format'
import { EmptyState } from '../../components/EmptyState'
import { Icon } from '../../components/Icon'
import { Section } from '../../components/Section'
import { Sheet } from '../../components/Sheet'
import { useApp, useAppStore } from '../../components/StoreProvider'
import { useBackHandler } from '../../components/useBackHandler'
import { D } from '../../engine'
import { dayKey, limitState, monthFlow, monthKey, monthLabel, monthShortLabel, needsAttention, paceLeft, summarise } from '../../lib/budget'
import { bellList } from '../../lib/bell'
import { pendingItems, recentlyAuto } from '../../lib/inbox'
import { billTotals, liveBills } from '../../lib/recurring'
import { jumpToSettingsSection } from '../../lib/settingsJump'
import { smsPort } from '../../store/smsRuntime'
import { useTour } from '../onboarding/useTour'
import { Segmented } from '../settings/controls'
import { BillsScreen } from './BillsScreen'
import { CaptureExplainer } from './CaptureExplainer'
import { DayView } from './DayView'
import { FirstRun, Unreadable } from './FirstRun'
import { ImportScreen } from './ImportScreen'
import { BillNudge } from './BillNudge'
import { InboxScreen } from './InboxScreen'
import { NotificationsScreen } from './NotificationsScreen'
import { OverallLimitSheet } from './limits'
import { ManageScreen } from './ManageScreen'
import { PortfolioView } from './PortfolioScreen'
import { RulesScreen } from './RulesScreen'
import { ExpenseSheet } from './sheets'
import { Bar, DayHeader, EntryRow, FitHero, MonthNav, SpendSummary, limitWords, startsDay, useMoney, type SummaryTab } from './SpendSummary'

type Page = 'home' | 'summary' | 'manage' | 'import' | 'bills' | 'rules' | 'inbox' | 'notifications'
type View = 'spending' | 'networth'
type SheetState = null | { id: string | null }


/**
 * The Budget tab: a Spending / Net worth switch at the top (docs/design-reference/IMPLEMENTATION-NOTES.md, "Budget home").
 * Spending: one bare hero, one quiet "kept" line, one flat panel (monthly limit + needs attention), recent entries, and the
 * rest behind "More in Budget". Net worth: what you own and owe (PortfolioView), with the hide-amounts eye in the header.
 * The chosen view and "hide amounts" live in this component only: never saved.
 */
export function BudgetScreen() {
  const budget = useApp((s) => s.budget)
  const hasHoldings = useApp((s) => s.portfolio.some((h) => h.deletedAt === null))
  const tabTap = useApp((s) => s.tabTap)
  const money = useMoney()
  const [month, setMonth] = useState(() => monthKey(new Date()))
  const [page, setPage] = useState<Page>('home')
  const [view, setView] = useState<View>('spending')
  const [hidden, setHidden] = useState(true)
  const [showPace, setShowPace] = useState(false)
  const [moreOpen, setMoreOpen] = useState(false)
  const [open, setOpen] = useState<{ tab: SummaryTab; categoryId: string | null }>({ tab: 'summary', categoryId: null })
  const [sheet, setSheet] = useState<SheetState>(null)
  // The Day view: one day's entries, on top of whatever is open. Opened from a day heading in Recent entries or in the Entries list.
  const [day, setDay] = useState<string | null>(null)
  // The explanation before Android's permission dialog, opened from the empty state.
  const [explain, setExplain] = useState(false)
  // Flow 1 (F1-S02): the monthly-limit sheet opened from the first-run screen. Saving it goes straight on to the first expense.
  const [firstLimit, setFirstLimit] = useState(false)

  // Tapping the Budget tab while on it goes back to this month, on the home. The view stays; amounts hide again.
  useEffect(() => {
    setMonth(monthKey(new Date()))
    setPage('home')
    setSheet(null)
    setDay(null)
    setShowPace(false)
    setMoreOpen(false)
    setFirstLimit(false)
    setHidden(true)
  }, [tabTap])

  useBackHandler(page !== 'home', () => setPage('home'))

  // Worked out again only when the entries or the month change: opening a sheet or the More menu no longer re-adds the month.
  const s = useMemo(() => summarise(budget, month), [budget, month])
  const bills = useMemo(() => billTotals(liveBills(budget)), [budget])
  const rules = (budget.rules ?? []).length
  const toReview = useMemo(() => pendingItems(budget).length, [budget])
  const reminders = useApp((x) => x.reminders)
  const savedCards = useApp((x) => x.cards)
  // The bell's number: limits that need a look, bills due soon that are not on Home, and one for messages to review (lib/bell.ts).
  const bellCount = useMemo(() => bellList({ budget, reminders, cards: savedCards, today: dayKey(new Date()) }).count, [budget, reminders, savedCards])
  // The hour is a dependency so an item that ages out of "recent" drops off on the next draw, not only on the next edit.
  const hour = Math.floor(Date.now() / 3_600_000)
  const autoRecent = useMemo(() => recentlyAuto(budget, Date.now()).length, [budget, hour])
  const capturing = useApp((x) => x.settings.smsCapture)
  const setOverlay = useApp((x) => x.setOverlay)
  const storageProblem = useApp((x) => x.storageProblem)
  const budgetStart = useApp((x) => x.settings.budgetStart)
  const updateSettings = useApp((x) => x.updateSettings)
  const bankSettings = () => { jumpToSettingsSection('bank'); setOverlay('settings') }
  const never = useMemo(() => budget.expenses.every((e) => e.deletedAt !== null), [budget])
  const goSummary = (tab: SummaryTab, categoryId: string | null = null) => {
    setOpen({ tab, categoryId })
    setPage('summary')
  }
  const tour = useTour('budget', (a) => {
    setView('spending')
    if (a === 'add-expense') setSheet({ id: null })
    else if (a === 'manage' || a === 'import' || a === 'bills') setPage(a)
    else if (a === 'summary') goSummary('summary')
  })

  // Launcher shortcut "Add expense" (lib/shortcuts.ts): straight to the add sheet on the Budget home.
  const launch = useApp((x) => x.launchAction)
  const store = useAppStore()
  useEffect(() => {
    if (launch !== 'add-expense') return
    store.setState({ launchAction: null })
    setPage('home')
    setView('spending')
    setSheet({ id: null })
  }, [launch, store])

  const sheets = (
    <>
      {sheet !== null && <ExpenseSheet expense={budget.expenses.find((e) => e.id === sheet.id)} onClose={() => setSheet(null)} />}
      {firstLimit && (
        <OverallLimitSheet
          month={month}
          onClose={() => setFirstLimit(false)}
          onSaved={() => {
            // The sheet also accepts an empty box, which means "no limit". That is the same choice as skipping, so it is recorded as one.
            const b = store.getState().budget
            const set = b.overall !== null || Object.values(b.overallByMonth ?? {}).some((v) => v !== null)
            updateSettings({ budgetStart: set ? 'limit' : 'skipped' })
            setSheet({ id: null })
          }}
        />
      )}
    </>
  )
  const pages = (
    <>
      {page === 'summary' && <SpendSummary month={month} onMonth={setMonth} onBack={() => setPage('home')} onManage={() => setPage('manage')} initialTab={open.tab} initialCategory={open.categoryId} onOpenDay={setDay} />}
      {page === 'manage' && <ManageScreen onBack={() => setPage('home')} month={month} />}
      {page === 'import' && <ImportScreen onBack={() => setPage('home')} />}
      {page === 'bills' && <BillsScreen onBack={() => setPage('home')} />}
      {page === 'rules' && <RulesScreen onBack={() => setPage('home')} />}
      {page === 'inbox' && <InboxScreen onBack={() => setPage('home')} />}
      {page === 'notifications' && (
        <NotificationsScreen
          onBack={() => setPage('home')}
          onLimit={(id) => goSummary('summary', id === 'overall' ? null : id)}
          onBills={() => setPage('bills')}
          onInbox={() => setPage('inbox')}
        />
      )}
      {day !== null && <DayView date={day} onBack={() => setDay(null)} />}
    </>
  )

  const isNow = month === monthKey(new Date())
  const when = isNow ? 'this month' : `in ${monthLabel(month)}`
  const over = s.overall !== null && s.overall.left.isNegative()
  const pace = s.overall ? paceLeft(s.overall.left, month, new Date()) : null
  const paceDay = pace ? pace.perDay.floor() : null
  const attention = needsAttention(s.lines, 3)
  // F1-S01. Three different empties, never confused: the data could not be read (so "nothing" would be false), the very first
  // visit (no entries, no limit, no choice made yet), and an ordinary month with nothing logged. A limit chosen for one month only
  // (even "no limit this month") counts as a limit decision.
  const unreadable = storageProblem === 'unreadable' || storageProblem === 'damaged'
  const decidedLimit = budget.overall !== null || Object.keys(budget.overallByMonth ?? {}).length > 0
  const firstRun = isNow && !decidedLimit && budgetStart === undefined && !unreadable
  const biggest = s.lines.filter((l) => l.spent.gt(0)).sort((a, b) => b.spent.comparedTo(a.spent))[0]
  const recent = s.entries.slice(0, 5)
  const flow = useMemo(() => monthFlow(budget, month), [budget, month])
  const cameIn = new D(flow.cameIn)
  const kept = new D(flow.kept)

  // The answer: the one bare figure on this screen. It sits on the coloured header block (R2-5), under the title bar.
  const hero = (
    <div className="budget__sum">
      <span className="result__label">{over ? `Over budget ${isNow ? 'by' : `in ${monthLabel(month)}`}` : `Spent ${when}`}</span>
      <FitHero text={money(over && s.overall ? s.overall.left.abs() : s.spent)} negative={over} />
      {cameIn.gt(0) && (
        <span className="budget__note">{kept.isNegative() ? `Spent ${money(kept.abs())} more than came in` : `Kept ${money(kept)} of ${money(cameIn)} that came in`}</span>
      )}
      {!s.overall && <button type="button" className="link-btn budget__link" onClick={() => setPage('manage')}>Set a monthly limit</button>}
    </div>
  )
  const showHero = view === 'spending' && !(never && s.entries.length === 0)

  const spending = never && s.entries.length === 0 ? unreadable ? (
    <Unreadable damaged={storageProblem === 'damaged'} onTryAgain={() => window.location.reload()} onSettings={() => setOverlay('settings')} />
  ) : firstRun ? (
    <FirstRun
      monthName={monthLabel(month)}
      onSetLimit={() => setFirstLimit(true)}
      onJustAdd={() => { updateSettings({ budgetStart: 'skipped' }); setSheet({ id: null }) }}
    />
  ) : (
    <EmptyState
      title="No spending yet"
      level="h2"
      action={<button type="button" className="btn btn--primary" onClick={() => setSheet({ id: null })}>Add expense</button>}
      more={[
        { label: 'Add from bank messages', onClick: () => setPage('import') },
        smsPort() && !capturing ? { label: 'Capture bank messages', onClick: () => setExplain(true) } : null,
        { label: 'Bills and subscriptions', onClick: () => setPage('bills') },
        s.overall ? null : { label: 'Set a monthly limit', onClick: () => setPage('manage') },
        { label: 'Categories and cards', onClick: () => setPage('manage') },
        tour.empty,
      ]}
    >
      {s.overall
        ? `Your limit for ${monthLabel(month)} is ${money(s.overall.limit)}. Add what you spend, one entry at a time, and this page shows what is left.`
        : 'Add what you spend, one entry at a time. Set a monthly limit and this page shows what is left. It all stays on this phone.'}
    </EmptyState>
  ) : (
    <>
      {/* One flat panel: how worried should you be. The limit bar and what needs attention are one idea. */}
      {(s.overall || attention.length > 0) && (
        <div className="budget__panel">
          {s.overall && (
            <div className="budget__limit">
              <div className="budget__limit-head">
                <span className="row__label">Monthly limit</span>
                <span className="budget__amt">{money(s.spent)} / {money(s.overall.limit)}</span>
              </div>
              <Bar pct={s.overall.pct} />
              {!over && <span className="budget__note">{money(s.overall.left)} left{s.overall.scope === 'month' ? ` · limit for ${monthShortLabel(month)} only` : ''}</span>}
              {pace && paceDay && showPace && (
                <span className="budget__note">About {money(paceDay.gt(0) ? paceDay : pace.perDay)} a day for the next {pace.days} {pace.days === 1 ? 'day' : 'days'}</span>
              )}
              <div className="budget__links">
                {pace && paceDay && !showPace && <button type="button" className="link-btn" onClick={() => setShowPace(true)}>Pace for the rest of the month</button>}
                <button type="button" className="link-btn" onClick={() => setPage('manage')}>Change limits</button>
              </div>
            </div>
          )}
          {attention.length > 0 && (
            <div className="budget__attention">
              <h2 className="budget__panel-title">Needs attention</h2>
              {attention.map((a) => (
                <button key={a.id} type="button" className="budget__row tap-row" aria-label={`${a.name}: ${limitWords(a.state, a.left, a.limit, money)}. Show its entries`} onClick={() => goSummary('entries', a.id)}>
                  <span className="row__label">{a.name}</span>
                  <Icon name="chevron" size={18} className="tap-row__chev" />
                  <span className={a.state === 'over' ? 'budget__note budget__note--over' : 'budget__note'}>{limitWords(limitState(a.spent, a.limit), a.left, a.limit, money)}</span>
                </button>
              ))}
            </div>
          )}
        </div>
      )}

      <Section title="Recent entries">
        {recent.length === 0 && <p className="budget__none">Nothing spent in {monthLabel(month)}. Tap Add expense to add the first.</p>}
        {recent.map((e, i) => (
          <Fragment key={e.id}>
            {startsDay(recent, i) && <DayHeader date={e.date} onOpen={setDay} />}
            <EntryRow e={e} plain onEdit={(id) => setSheet({ id })} />
          </Fragment>
        ))}
      </Section>
      {s.entries.length > 0 && (
        <button type="button" className="link-btn spend__link" onClick={() => goSummary('entries')}>
          All entries ({s.entries.length})
        </button>
      )}

      {/* Everything else, collapsed behind one row (the owner's "too much on screen" complaint about this screen). */}
      <div className="group budget__more">
        <button type="button" className="navrow tap-row" onClick={() => setMoreOpen(true)}>
          <span className="row__text">
            <span className="row__label">More in Budget</span>
          </span>
          <Icon name="chevron" size={18} className="navrow__chev" />
        </button>
      </div>

      <div className="budget__add">
        <button type="button" className="btn btn--primary" onClick={() => setSheet({ id: null })}>Add expense</button>
      </div>
    </>
  )

  const moreRow = (label: string, go: () => void, hint?: string) => (
    <button type="button" className="navrow tap-row" onClick={() => { setMoreOpen(false); go() }}>
      <span className="row__text">
        <span className="row__label">{label}</span>
        {hint && <span className="row__hint">{hint}</span>}
      </span>
      <Icon name="chevron" size={18} className="navrow__chev" />
    </button>
  )

  return (
    <>
    <div className="tools budget">
      {/* Summary, Manage and the rest stack on top via {pages} below without unmounting this -- so their own
          h1 (from ScreenHeader) must be the only one while either is open, not two at once. */}
      {page === 'home' && (
        <div className="hdrblock">
          <header className="tabroot__bar">
            <h1 className="screen__title">Budget</h1>
            <span className="screen__spacer" />
            {view === 'networth' && hasHoldings && (
              <button type="button" className="icon-btn" aria-label={hidden ? 'Show amounts' : 'Hide amounts'} title={hidden ? 'Show amounts' : 'Hide amounts'} onClick={() => setHidden((h) => !h)}>
                <Icon name={hidden ? 'eyeOff' : 'eye'} />
              </button>
            )}
            <button type="button" className="icon-btn" aria-label="Net worth trend" title="Net worth trend" onClick={() => setView('networth')}>
              <Icon name="trend" size={22} />
            </button>
            <button type="button" className="icon-btn" aria-label="Search entries" title="Search entries" onClick={() => goSummary('entries')}>
              <Icon name="search" size={22} />
            </button>
            <button type="button" className="icon-btn hdrblock__bell" aria-label={bellCount > 0 ? `Notifications, ${bellCount}` : 'Notifications'} title="Notifications" onClick={() => setPage('notifications')}>
              <Icon name="bell" size={22} />
              {bellCount > 0 && <span className="hdrblock__count mn" aria-hidden="true">{bellCount > 9 ? '9+' : bellCount}</span>}
            </button>
          </header>
          {view === 'spending' && (
            <div className="hdrblock__month">
              <MonthNav month={month} onMonth={setMonth} />
            </div>
          )}
          {showHero && hero}
        </div>
      )}
      {page === 'home' && view === 'spending' && <BillNudge onBill={() => setPage('bills')} onNotifications={() => setPage('notifications')} />}
      <div className="budget__seg">
        <Segmented<View>
          label="Budget view"
          value={view}
          onChange={setView}
          options={[{ value: 'spending', label: 'Spending' }, { value: 'networth', label: 'Net worth' }]}
        />
      </div>

      {/* The first-run screen is the one onboarding prompt while it shows: the "New here?" tip waits until it has been dealt with. */}
      {view === 'spending' && !(never && s.entries.length === 0 && firstRun) && tour.row}
      {/* Quiet and always here, so the bank-message features can be found with nothing waiting: a plain ruled row, no badge, no notification.
          Waiting or lately auto-added: say so (Undo is never out of reach). Capture on: "To review, Nothing waiting". Capture off: how to set it up. */}
      {view === 'spending' && (
        <div className="group budget__review">
          <button type="button" className="navrow tap-row" onClick={() => (toReview > 0 || autoRecent > 0 || capturing ? setPage('inbox') : setExplain(true))}>
            <span className="row__text">
              <span className="row__label">{toReview > 0 ? `${toReview} to review` : autoRecent > 0 ? `${autoRecent} auto-added` : capturing ? 'To review' : 'Catch bank payments automatically'}</span>
              <span className="row__hint">{toReview > 0 ? 'Bank payments waiting for your OK' : autoRecent > 0 ? 'Added for you lately. Check them or undo one' : capturing ? 'Nothing waiting' : 'Off. Tap to set it up'}</span>
            </span>
            <Icon name="chevron" size={18} className="navrow__chev" />
          </button>
        </div>
      )}
      <div className="tools__list">
        {view === 'spending' ? spending : <PortfolioView hidden={hidden} />}
      </div>
      {moreOpen && (
        <Sheet title="More in Budget" onClose={() => setMoreOpen(false)}>
          <div className="group" aria-label="More in Budget">
            {moreRow('Spending summary', () => goSummary('summary'), s.entries.length === 0
              ? `Nothing spent in ${monthLabel(month)}`
              : `Biggest: ${biggest ? `${biggest.name} ${money(biggest.spent)}` : `Uncategorised ${money(s.uncategorised)}`} · ${entriesWord(s.entries.length)}`)}
            {moreRow('Bills and subscriptions', () => setPage('bills'), bills.count > 0 ? `${bills.count} running · about ${money(bills.perMonth)} a month = ${money(bills.perYear)} a year` : undefined)}
            {moreRow('Add from bank messages', () => setPage('import'))}
            {moreRow('To review (bank messages)', () => setPage('inbox'), toReview > 0 ? `${toReview} waiting` : capturing ? 'Nothing waiting' : 'Capture is off')}
            {moreRow('Bank message settings', bankSettings, 'Capture on or off, and what happens when a payment arrives')}
            {moreRow('Categories and cards', () => setPage('manage'))}
            {moreRow('Rules', () => setPage('rules'), rules === 0 ? 'Pick a category by merchant when adding from messages' : `${rules} ${rules === 1 ? 'rule' : 'rules'}`)}
          </div>
        </Sheet>
      )}
    </div>
    {/* sheets and pages sit at one place in the tree whatever the view, so adding the first entry from inside one of
        them does not unmount it (that used to reset the Add from messages screen). */}
    {sheets}
    {pages}
    {tour.sheet}
    {explain && <CaptureExplainer onClose={() => setExplain(false)} />}
    </>
  )
}

import { Fragment, useEffect, useMemo, useState } from 'react'
import { Icon } from '../../components/Icon'
import { ScreenHeader } from '../../components/ScreenHeader'
import { useApp, useAppStore } from '../../components/StoreProvider'
import { useBackHandler } from '../../components/useBackHandler'
import { D } from '../../engine'
import { dayKey, limitState, monthFlow, monthKey, monthLabel, monthShortLabel, needsAttention, paceLeft, summarise } from '../../lib/budget'
import { bellList } from '../../lib/bell'
import { dayGroups, dayLabel, homeFigures, homeGap, limitsSummary, monthStrip, type DayGroup, type HomeGap } from '../../lib/budgetHome'
import { dayTitle } from '../../lib/dayView'
import { pendingItems, recentlyAuto } from '../../lib/inbox'
import { billTotals, liveBills } from '../../lib/recurring'
import { jumpToSettingsSection } from '../../lib/settingsJump'
import { smsPort } from '../../store/smsRuntime'
import { useTour } from '../onboarding/useTour'
import { BillsScreen } from './BillsScreen'
import { CaptureExplainer } from './CaptureExplainer'
import { DayView } from './DayView'
import { ExportSheet } from './ExportSheet'
import { FirstRun, Unreadable } from './FirstRun'
import { ImportScreen } from './ImportScreen'
import { BillNudge } from './BillNudge'
import { InboxScreen } from './InboxScreen'
import { NotificationsScreen } from './NotificationsScreen'
import { OverallLimitSheet } from './limits'
import { LimitsPage } from './LimitsPage'
import { ManageScreen } from './ManageScreen'
import { PaidWithPage } from './PaidWithPage'
import { MonthMenu, type MenuTile } from './MonthMenu'
import { PortfolioView } from './PortfolioScreen'
import { RulesScreen } from './RulesScreen'
import { SearchScreen } from './SearchScreen'
import { ExpenseSheet } from './sheets'
import { EmptyState } from '../../components/EmptyState'
import { EntryRow, FitHero, SpendSummary, limitWords, useMoney, type SummaryTab } from './SpendSummary'

type Page = 'home' | 'summary' | 'manage' | 'import' | 'bills' | 'rules' | 'inbox' | 'notifications' | 'networth' | 'search' | 'paidwith' | 'limits'
type SheetState = null | { id: string | null; date?: string }
/** The most entries drawn at first: a month by day can be long, and the rest is one tap away. */
const FIRST_ENTRIES = 120

/** A day's heading band (F3-1): the day on the left, what was spent on the right. Opens the Day view. */
function DayBand({ date, label, total, onOpen }: { date: string; label: string; total?: string; onOpen: (d: string) => void }) {
  return (
    <button type="button" className="homeday budget__day tap-row" aria-label={`${dayTitle(date)}${total !== undefined ? `, spent ${total}` : ''}. See this day`} onClick={() => onOpen(date)}>
      <span className="homeday__name">{label}</span>
      {total !== undefined && <span className="mn homeday__total">{total}</span>}
    </button>
  )
}

/** F3-5: a quiet day offers the two ways to fill it, side by side. */
function QuietDay({ date, label, onAdd, onMessages }: { date: string; label: string; onAdd: (d: string) => void; onMessages: () => void }) {
  return (
    <>
      <DayBandStatic label={label} />
      <div className="homeday__quiet">
        <button type="button" className="link-btn" aria-label={`Add manually on ${label}`} onClick={() => onAdd(date)}>Add manually</button>
        <span aria-hidden="true" className="homeday__bar">|</span>
        <button type="button" className="link-btn" aria-label={`Find from messages for ${label}`} onClick={onMessages}>Find from messages</button>
      </div>
    </>
  )
}
const DayBandStatic = ({ label }: { label: string }) => <div className="homeday homeday--static"><span className="homeday__name">{label}</span></div>

/**
 * The Budget tab, Home (boards F3-0 to F3-16, F10-1e). The coloured block holds the title, the three icons (Net worth, Search, the bell),
 * the month and the one figure; under it, the whole month by day. The month menu (a sheet) holds every other page.
 * "Add expense" and "Limit" float at the bottom right and rise with the Undo bar.
 * "Hide amounts" belongs to the Net worth page and lives in this component only: never saved.
 */
export function BudgetScreen() {
  const budget = useApp((s) => s.budget)
  const tabTap = useApp((s) => s.tabTap)
  const money = useMoney()
  const [month, setMonth] = useState(() => monthKey(new Date()))
  const [page, setPage] = useState<Page>('home')
  const [hidden, setHidden] = useState(true)
  const [menu, setMenu] = useState(false)
  const [manageView, setManageView] = useState<'categories' | 'cards'>('categories')
  const [exporting, setExporting] = useState(false)
  const [open, setOpen] = useState<{ tab: SummaryTab; categoryId: string | null }>({ tab: 'summary', categoryId: null })
  const [sheet, setSheet] = useState<SheetState>(null)
  // The Day view: one day's entries, on top of whatever is open. Opened from a day band on Home or in the Entries list.
  const [day, setDay] = useState<string | null>(null)
  // The explanation before Android's permission dialog.
  const [explain, setExplain] = useState(false)
  // The monthly-limit sheet: from the first-run screen ('first': saving goes on to the first expense) or the floating Limit button ('edit').
  const [limitFor, setLimitFor] = useState<null | 'first' | 'edit'>(null)
  const [showAll, setShowAll] = useState(false)
  // The bell page is a hub: a page opened from one of its rows goes back to it, and that row takes the focus again.
  const [fromBell, setFromBell] = useState(false)
  const [bellRow, setBellRow] = useState<string | null>(null)
  // Recurring opened from Paid with goes back to Paid with.
  const [fromPaid, setFromPaid] = useState(false)
  /** A card opened from a Net worth card bill row: the card page shows on top of Paid with, and Back returns to Net worth. */
  const [netWorthCard, setNetWorthCard] = useState<string | null>(null)
  /** Back from that card: its bill row on Net worth takes the focus again, so a screen reader does not start from the top. */
  const [netWorthFocus, setNetWorthFocus] = useState<string | null>(null)

  // Tapping the Budget tab while on it goes back to this month, on the home. Amounts hide again.
  useEffect(() => {
    setMonth(monthKey(new Date()))
    setPage('home')
    setSheet(null)
    setDay(null)
    setMenu(false)
    setLimitFor(null)
    setShowAll(false)
    setHidden(true)
    setFromBell(false)
    setBellRow(null)
    setFromPaid(false)
    setNetWorthCard(null)
    setNetWorthFocus(null)
  }, [tabTap])

  const back = () => {
    if (netWorthCard !== null && page === 'paidwith') {
      setNetWorthFocus(netWorthCard)
      setNetWorthCard(null)
      setPage('networth')
      return
    }
    if (fromBell && page !== 'notifications') {
      setFromBell(false)
      setPage('notifications')
      return
    }
    if (fromPaid && page !== 'paidwith') {
      setFromPaid(false)
      setPage('paidwith')
      return
    }
    setFromPaid(false)
    setFromBell(false)
    setBellRow(null)
    setNetWorthFocus(null)
    setPage('home')
  }
  const viaBell = (row: string, go: () => void) => { setBellRow(row); setFromBell(true); go() }
  useBackHandler(page !== 'home', back)

  // Worked out again only when the entries or the month change: opening a sheet or the month menu no longer re-adds the month.
  const s = useMemo(() => summarise(budget, month), [budget, month])
  const bills = useMemo(() => billTotals(liveBills(budget)), [budget])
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
  const goManage = (view: 'categories' | 'cards') => { setManageView(view); setPage('manage') }
  const tour = useTour('budget', (a) => {
    if (a === 'add-expense') setSheet({ id: null })
    else if (a === 'manage') goManage('categories')
    else if (a === 'import' || a === 'bills') setPage(a)
    else if (a === 'summary') goSummary('summary')
  })

  // Launcher shortcut "Add expense" (lib/shortcuts.ts): straight to the add page on the Budget home.
  const launch = useApp((x) => x.launchAction)
  const store = useAppStore()
  useEffect(() => {
    if (launch !== 'add-expense') return
    store.setState({ launchAction: null })
    setPage('home')
    setSheet({ id: null })
  }, [launch, store])

  const now = new Date()
  const isNow = month === monthKey(now)
  const unreadable = storageProblem === 'unreadable' || storageProblem === 'damaged'
  const decidedLimit = budget.overall !== null || Object.keys(budget.overallByMonth ?? {}).length > 0
  const firstRun = never && isNow && !decidedLimit && budgetStart === undefined && !unreadable
  const empty = s.entries.length === 0
  // Four different empties, never confused: the data could not be read (so "nothing" would be false), the very first visit
  // (no entries, no limit, no choice made yet), a clean slate where the person chose no limit (the longer help), and an ordinary
  // month with nothing logged (F3-3).
  const bare = empty && never && !decidedLimit && !unreadable && !firstRun
  const showField = !(empty && (unreadable || firstRun || bare))
  const gap = useMemo(() => homeGap(s.entries, month, now), [s.entries, month, hour])
  const pace = s.overall ? paceLeft(s.overall.left, month, now) : null
  const over = s.overall !== null && s.overall.left.isNegative()
  const figures = homeFigures({ month, now, spent: s.spent, limit: s.overall?.limit ?? null, left: s.overall?.left ?? null, entryCount: s.entries.length, gap, money }, pace)
  const attention = needsAttention(s.lines, 3)
  const flow = useMemo(() => monthFlow(budget, month), [budget, month])
  const cameIn = new D(flow.cameIn)
  const kept = new D(flow.kept)
  const strip = useMemo(() => (s.overall === null && !empty ? monthStrip(s.entries, month, now) : null), [s.overall, empty, s.entries, month, hour])

  // Day groups drawn at first: about FIRST_ENTRIES entries, cut at the end of a day. The rest is one tap away.
  const drawn: DayGroup[] = useMemo(() => dayGroups(s.entries, showAll ? Infinity : FIRST_ENTRIES), [s.entries, showAll])
  const hiddenEntries = s.entries.length - drawn.reduce((n, g) => n + g.entries.length, 0)

  const tiles: MenuTile[] = [
    { id: 'limits', label: 'Limits', sub: limitsSummary(s.lines, s.overall ? { spent: s.spent, limit: s.overall.limit } : null), icon: 'percent', onOpen: () => setPage('limits') },
    { id: 'cards', label: 'Cards and accounts', sub: budget.instruments.filter((i) => i.deletedAt === null).length === 0 ? 'None yet' : `${budget.instruments.filter((i) => i.deletedAt === null).length} ways to pay`, icon: 'card', onOpen: () => setPage('paidwith') },
    { id: 'recurring', label: 'Recurring', sub: bills.count > 0 ? `${bills.count} running · about ${money(bills.perMonth)} a month` : 'Bills and subscriptions', icon: 'calendar', onOpen: () => setPage('bills') },
    {
      id: 'messages',
      label: 'Bank messages',
      sub: toReview > 0 ? `${toReview} to review` : autoRecent > 0 ? `${autoRecent} auto-added` : capturing ? 'Nothing waiting' : 'Off. Tap to set it up',
      icon: 'receipt',
      onOpen: () => (toReview > 0 || autoRecent > 0 || capturing ? setPage('inbox') : setExplain(true)),
    },
    // With capture off and nothing waiting, "Bank messages" opens the explainer; the To review page stays one tap away here.
    ...(!capturing && toReview === 0 && autoRecent === 0 ? [{ id: 'review', label: 'To review', sub: 'Capture is off', icon: 'list' as const, onOpen: () => setPage('inbox') }] : []),
    { id: 'import', label: 'Add from messages', sub: 'Read messages already on this phone', icon: 'plus', onOpen: () => setPage('import') },
    { id: 'settings', label: 'Bank message settings', sub: capturing ? 'Capture is on' : 'Capture is off', icon: 'wrench', onOpen: bankSettings },
    { id: 'export', label: 'Export', sub: 'Entries as a spreadsheet', icon: 'share', onOpen: () => setExporting(true) },
  ]

  const sheets = (
    <>
      {sheet !== null && (
        <ExpenseSheet
          expense={budget.expenses.find((e) => e.id === sheet.id)}
          prefill={sheet.id === null && sheet.date ? { amount: '', note: '', date: sheet.date } : undefined}
          onClose={() => setSheet(null)}
        />
      )}
      {limitFor !== null && (
        <OverallLimitSheet
          month={month}
          onClose={() => setLimitFor(null)}
          first={limitFor === 'first'}
          onSaved={limitFor === 'first' ? () => {
            // The sheet also accepts an empty box, which means "no limit". That is the same choice as skipping, so it is recorded as one.
            const b = store.getState().budget
            const set = b.overall !== null || Object.values(b.overallByMonth ?? {}).some((v) => v !== null)
            updateSettings({ budgetStart: set ? 'limit' : 'skipped' })
            setSheet({ id: null })
          } : undefined}
        />
      )}
      {menu && <MonthMenu month={month} onMonth={setMonth} onClose={() => setMenu(false)} tiles={tiles} />}
      {exporting && <ExportSheet onClose={() => setExporting(false)} />}
    </>
  )
  const pages = (
    <>
      {page === 'summary' && <SpendSummary month={month} onMonth={setMonth} onBack={back} onManage={() => goManage('categories')} initialTab={open.tab} initialCategory={open.categoryId} leaveFromCategory={fromBell} onOpenDay={setDay} onImport={() => setPage('import')} />}
      {page === 'limits' && <LimitsPage month={month} onMonth={setMonth} onBack={back} onAddExpense={() => setSheet({ id: null })} />}
      {page === 'manage' && <ManageScreen onBack={back} month={month} initialView={manageView} />}
      {page === 'paidwith' && <PaidWithPage month={month} onBack={back} initialCard={netWorthCard} onRecurring={() => { setFromPaid(true); setPage('bills') }} />}
      {page === 'import' && <ImportScreen onBack={back} />}
      {page === 'bills' && <BillsScreen onBack={back} month={month} />}
      {page === 'rules' && <RulesScreen onBack={back} />}
      {page === 'inbox' && <InboxScreen onBack={back} />}
      {page === 'search' && <SearchScreen onBack={back} />}
      {page === 'networth' && (
        <div className="screen" role="dialog" aria-modal="true" aria-label="Net worth">
          <ScreenHeader
            title="Net worth"
            onBack={back}
            icons={
              <button type="button" className="icon-btn" aria-label={hidden ? 'Show amounts' : 'Hide amounts'} title={hidden ? 'Show amounts' : 'Hide amounts'} onClick={() => setHidden((h) => !h)}>
                <Icon name={hidden ? 'eyeOff' : 'eye'} />
              </button>
            }
          />
          <PortfolioView hidden={hidden} onOpenCard={(id) => { setNetWorthCard(id); setPage('paidwith') }} focusCard={netWorthFocus} />
        </div>
      )}
      {page === 'notifications' && (
        <NotificationsScreen
          onBack={back}
          focusRow={bellRow}
          onLimit={(id) => viaBell(`limit-${id}`, () => goSummary('summary', id === 'overall' ? null : id))}
          onBills={(row) => viaBell(row, () => setPage('bills'))}
          onInbox={() => viaBell('inbox', () => setPage('inbox'))}
        />
      )}
      {day !== null && <DayView date={day} onBack={() => setDay(null)} />}
    </>
  )

  // The top figure (F3-1): what the month has cost, against the limit when there is one. The coloured block turns red while over.
  const field = showField && (
    <div className="hfield">
      <div className="hfield__top">
        <span className="result__label hfield__label">
          {over && <span className="hfield__warn" aria-hidden="true" />}
          {figures.label}
        </span>
        {figures.progress && <span className="mn hfield__day" aria-label={`Day ${figures.progress}`}>{figures.progress}</span>}
        <button type="button" className="hfield__summary" aria-label="Summary" onClick={() => goSummary('summary')}>
          Summary
          <Icon name="chevron" size={14} />
        </button>
      </div>
      <div className="hfield__big">
        <FitHero text={money(s.spent)} maxRem={s.overall ? 1.75 : 2.5} />
        {s.overall && <span className="mn hfield__of">/ {money(s.overall.limit)}</span>}
      </div>
      <p className="hfield__sub">{figures.sub}</p>
      {cameIn.gt(0) && (
        <p className="hfield__sub">{kept.isNegative() ? `Spent ${money(kept.abs())} more than came in` : `Kept ${money(kept)} of ${money(cameIn)} that came in`}</p>
      )}
      {strip && (
        <>
          <div className="hfield__days" role="img" aria-label={`Each day of this month.${isNow ? ` Days ${now.getDate() + 1} to ${strip.length} are still to come.` : ''}`}>
            {strip.map((d, i) => <i key={i} data-d={d} />)}
          </div>
          <div className="hfield__dlbl" aria-hidden="true"><span>1</span>{isNow && <span>Today</span>}<span>{strip.length}</span></div>
        </>
      )}
    </div>
  )

  const quietRows = (g: HomeGap) => (
    <>
      {g.quiet.map((d) => <QuietDay key={d} date={d} label={dayLabel(d, now)} onAdd={(date) => setSheet({ id: null, date })} onMessages={() => setPage('import')} />)}
      {g.more > 0 && g.moreFrom && (
        <button type="button" className="homeday homeday--more tap-row" onClick={() => setSheet({ id: null, date: g.moreFrom! })}>
          <span className="homeday__name">{g.more} more {g.more === 1 ? 'day' : 'days'} from {dayLabel(g.moreFrom, now)}</span>
          <Icon name="chevron" size={14} className="tap-row__chev" />
        </button>
      )}
    </>
  )

  const body = empty && unreadable ? (
    <Unreadable damaged={storageProblem === 'damaged'} onTryAgain={() => window.location.reload()} onSettings={() => setOverlay('settings')} />
  ) : empty && firstRun ? (
    <FirstRun monthName={monthLabel(month)} onSetLimit={() => setLimitFor('first')} onJustAdd={() => { updateSettings({ budgetStart: 'skipped' }); setSheet({ id: null }) }} />
  ) : bare ? (
    <EmptyState
      title="No spending yet"
      level="h2"
      action={<button type="button" className="btn btn--primary" onClick={() => setSheet({ id: null })}>Add expense</button>}
      more={[
        { label: 'Add from bank messages', onClick: () => setPage('import') },
        smsPort() && !capturing ? { label: 'Capture bank messages', onClick: () => setExplain(true) } : null,
        { label: 'Bills and subscriptions', onClick: () => setPage('bills') },
        { label: 'Set a monthly limit', onClick: () => setPage('limits') },
        { label: 'Categories and cards', onClick: () => goManage('categories') },
        tour.empty,
      ]}
    >
      Add what you spend, one entry at a time. Set a monthly limit and this page shows what is left. It all stays on this phone.
    </EmptyState>
  ) : empty ? (
    <div className="homenone">
      <Icon name="receipt" size={28} className="homenone__icon" />
      <h2 className="homenone__title">{isNow ? 'Nothing logged yet this month' : `Nothing logged in ${monthLabel(month)}`}</h2>
      <p className="homenone__text">Add your first expense and the day-by-day list starts here.</p>
      <button type="button" className="btn btn--primary" onClick={() => setSheet({ id: null })}>Add an expense</button>
      <h3 className="homenone__or">Or let the app do it</h3>
      <div className="homenone__chips">
        <button type="button" className="chip homenone__chip" onClick={() => setPage('import')}><span aria-hidden="true">+</span> Read bank messages</button>
        <button type="button" className="chip homenone__chip" onClick={() => setPage('bills')}><span aria-hidden="true">+</span> Add a recurring bill</button>
      </div>
    </div>
  ) : (
    <>
      {attention.length > 0 && (
        <div className="budget__panel">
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
        </div>
      )}
      <div className="homedays" role="group" aria-label={`Spending by day, ${monthLabel(month)}`}>
        {gap && quietRows(gap)}
        {drawn.map((g) => (
          <Fragment key={g.date}>
            <DayBand date={g.date} label={dayLabel(g.date, now)} total={g.spends ? money(g.spent) : undefined} onOpen={setDay} />
            {g.entries.map((e) => <EntryRow key={e.id} e={e} plain onEdit={(id) => setSheet({ id })} />)}
          </Fragment>
        ))}
      </div>
      {hiddenEntries > 0 && (
        <button type="button" className="link-btn spend__link" onClick={() => setShowAll(true)}>Show the other {hiddenEntries} {hiddenEntries === 1 ? 'entry' : 'entries'} this month</button>
      )}
    </>
  )

  const fabs = !unreadable && !(empty && firstRun) && !bare

  return (
    <>
    <div className="tools budget">
      <div className="budget__scroll">
        {/* Summary, Manage and the rest stack on top via {pages} below without unmounting this -- so their own
            h1 (from ScreenHeader) must be the only one while either is open, not two at once. */}
        {page === 'home' && (
          <div className={over && showField ? 'hdrblock hdrblock--over' : 'hdrblock'}>
            <header className="tabroot__bar budget__bar">
              <h1 className="screen__title">Budget</h1>
              <span className="screen__spacer" />
              <button type="button" className="icon-btn" aria-label="Net worth" title="Net worth" onClick={() => setPage('networth')}>
                <Icon name="trend" size={22} />
              </button>
              <button type="button" className="icon-btn" aria-label="Search entries" title="Search entries" onClick={() => setPage('search')}>
                <Icon name="search" size={22} />
              </button>
              <button type="button" className="icon-btn hdrblock__bell" aria-label={bellCount > 0 ? `Notifications, ${bellCount} need a look` : 'Notifications'} title="Notifications" onClick={() => setPage('notifications')}>
                <Icon name="bell" size={22} />
                {bellCount > 0 && <span className="hdrblock__count mn" aria-hidden="true">{bellCount > 99 ? '99+' : bellCount}</span>}
              </button>
              <button type="button" className="budget__mo" aria-label="Choose month and limits" aria-haspopup="dialog" onClick={() => setMenu(true)}>
                <span className="budget__month">{monthShortLabel(month)}</span>
                <Icon name="down" size={14} />
              </button>
            </header>
            {field}
          </div>
        )}
        {page === 'home' && <BillNudge onBill={() => setPage('bills')} onNotifications={() => setPage('notifications')} />}

        {/* The first-run screen is the one onboarding prompt while it shows: the "New here?" tip waits until it has been dealt with. */}
        {!(empty && firstRun) && tour.row}
        <div className="tools__list">{body}</div>
      </div>
      {page === 'home' && fabs && (
        <div className="budget__fabs lifts-with-snack">
          <button type="button" className="fab fab--sec" aria-label={s.overall ? 'Edit the monthly limit' : 'Set a monthly limit'} onClick={() => setLimitFor('edit')}>
            <Icon name="percent" size={18} />
            <span>Limit</span>
          </button>
          <button type="button" className="fab fab--pri" onClick={() => setSheet({ id: null })}>
            <Icon name="plus" size={18} />
            <span>Add expense</span>
          </button>
        </div>
      )}
    </div>
    {/* sheets and pages sit at one place in the tree, so adding the first entry from inside one of
        them does not unmount it (that used to reset the Add from messages screen). */}
    {sheets}
    {pages}
    {tour.sheet}
    {explain && <CaptureExplainer onClose={() => setExplain(false)} />}
    </>
  )
}

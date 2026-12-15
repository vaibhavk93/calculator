import { useEffect, useRef, useState } from 'react'
import { setMissed, missedText, setRestored, restoredText } from '../../lib/delivery'
import { checkReminderPermissions, ensurePermission, notificationsSupported } from '../../lib/notifications'
import { useRestoredReminders } from '../../components/useRestoredReminders'
import { useMissedReminder } from '../../components/useMissedReminder'
import { ReliableRemindersSheet } from '../settings/ReliableRemindersSheet'
import { Icon } from '../../components/Icon'
import { dotStyle } from '../../components/tint'
import { Sheet } from '../../components/Sheet'
import { EmptyState } from '../../components/EmptyState'
import { useApp } from '../../components/StoreProvider'
import { formatCell } from '../../lib/toolFormat'
import { D } from '../../engine'
import { billForCard } from '../../lib/recurring'
import { cardAmountIsPayment } from '../tools/registry'
import { advanceTaxPack, afterDaysLabel, canSkip, dueLabel, dueSoonTotal, groupReminders } from '../../lib/reminders'
import type { Reminder } from '../../store/types'
import type { CardReturn } from '../../store/app'
import { CardView } from './CardView'
import { PaidAmountPage } from './PaidAmountPage'
import { Segmented } from '../settings/controls'
import { useTour } from '../onboarding/useTour'
import { DATE_LOCALE } from '../../lib/dateLocale'

/** Snooze moves the date by whole days: the reminder time of day is pinned, so an hour-level snooze would be ignored. */
const SNOOZES: [number, string][] = [[1, 'Snooze 1 day'], [3, 'Snooze 3 days'], [7, 'Snooze 1 week']]

const WHEN = new Intl.DateTimeFormat(DATE_LOCALE, { day: 'numeric', month: 'short' })

export function DueScreen() {
  const cards = useApp((s) => s.cards)
  const all = useApp((s) => s.reminders)
  const budget = useApp((s) => s.budget)
  const system = useApp((s) => s.settings.numberSystem)
  const decimals = useApp((s) => s.settings.decimals)
  const reminderTime = useApp((s) => s.settings.reminderTime)
  const cardView = useApp((s) => s.settings.dueCardView)
  const updateSettings = useApp((s) => s.updateSettings)
  const markPaid = useApp((s) => s.markPaid)
  const snooze = useApp((s) => s.snooze)
  const skip = useApp((s) => s.skipOccurrence)
  const remove = useApp((s) => s.removeReminder)
  const setTab = useApp((s) => s.setTab)
  const addPack = useApp((s) => s.addAdvanceTaxPack)
  const [openId, setOpenId] = useState<string | null>(null)
  // A reminder cannot be brought back once removed, so Remove asks first (the store has no undo for reminders).
  const [askId, setAskId] = useState<string | null>(null)
  // The reminder whose "More" sheet (Snooze, Remove) is open. Remove closes it first and asks in the row, so two layers never stack.
  const [moreId, setMoreId] = useState<string | null>(null)
  const tabTap = useApp((s) => s.tabTap)
  // "A reminder may not have shown": found when the app was opened (lib/delivery.ts). Calm, and never certain.
  const missed = useMissedReminder()
  // "Put back": the phone had lost reminders (a restart or an update) and the app restored them. Only shown when that really happened.
  const restored = useRestoredReminders()
  // Notifications turned off for the app: reminders cannot ring, but they still show here. One quiet line, no nagging.
  const [blocked, setBlocked] = useState(false)
  useEffect(() => {
    if (!notificationsSupported()) return
    const check = () => void checkReminderPermissions().then((p) => setBlocked(!p.notifications))
    check()
    const onShow = () => document.visibilityState === 'visible' && check()
    document.addEventListener('visibilitychange', onShow)
    return () => document.removeEventListener('visibilitychange', onShow)
  }, [])
  const [fixing, setFixing] = useState(false)
  const tour = useTour('due', (a) => a === 'reliable' && setFixing(true))

  // What was typed in the open saved calculator when a hand-off left it (set by the effect below), else null.
  const [returned, setReturned] = useState<Pick<CardReturn, 'inputs' | 'scroll'> | null>(null)
  // Tapping the Due tab while on it closes an open card.
  useEffect(() => { setOpenId(null); setMoreId(null); setReturned(null) }, [tabTap])
  // Back from a list that a saved calculator here sent a number to ("Add to a list", store/toolTrail.ts): that
  // calculator opens again as it was typed and scrolled. After the effect above, which also runs on mount.
  const dueCard = useApp((s) => s.dueCard)
  const showDueCard = useApp((s) => s.showDueCard)
  useEffect(() => {
    if (!dueCard) return
    setOpenId(dueCard.card)
    setReturned({ inputs: dueCard.inputs, scroll: dueCard.scroll })
    showDueCard(null)
  }, [dueCard, showDueCard])
  const closeCard = () => { setOpenId(null); setReturned(null) }
  // Gap 6: a bill whose amount varies is paid on its amount page, never with an estimate. A notification's "Mark paid" or a tick
  // in To-do asks for it through the store (payAsk); Due's own button opens it directly.
  const payAsk = useApp((s) => s.payAsk)
  const askPaidAmount = useApp((s) => s.askPaidAmount)
  const paying = payAsk !== null && all.some((r) => r.id === payAsk) ? payAsk : null
  const pay = (r: Reminder) => {
    const b = billForCard(budget, r.cardId)
    if (b?.kind === 'bill' && b.varies && !b.paused) askPaidAmount(r.id)
    else markPaid(r.id)
  }
  // Tapping the Due tab while on it closes the amount page too (not on mount: a notification opens Due with it).
  const lastTap = useRef(tabTap)
  useEffect(() => {
    if (lastTap.current === tabTap) return
    lastTap.current = tabTap
    askPaidAmount(null)
  }, [tabTap, askPaidAmount])
  const payPage = paying && <PaidAmountPage key={paying} reminderId={paying} onClose={() => askPaidAmount(null)} />

  const now = Date.now()
  // A reminder whose card is in Trash stays quiet until the card is restored.
  const live = all.filter((r) => cards.some((c) => c.id === r.cardId && c.deletedAt === null))
  const g = groupReminders(live, now)
  const total = dueSoonTotal(live, cards, now, cardAmountIsPayment)
  const open = cards.find((c) => c.id === openId && c.deletedAt === null)
  const moreR = live.find((r) => r.id === moreId)
  const more = moreR ? { id: moreR.id, title: cards.find((c) => c.id === moreR.cardId)?.title ?? 'Reminder' } : null
  // The pack offer is noise once it has been taken: hide it the moment all 4 titles already exist.
  const showPack = useApp((x) => x.settings.showAdvanceTaxOffer)
  const packDone = advanceTaxPack(now, reminderTime).every((p) => cards.some((c) => c.deletedAt === null && c.title === p.title))

  if (g.overdue.length + g.week.length + g.later.length === 0) {
    return (
      <>
      {tour.row}
      <EmptyState
        title="No reminders yet"
        action={<button type="button" className="btn btn--primary" onClick={() => setTab('saved')}>Open notes</button>}
        more={[{ label: 'Add advance tax reminders', onClick: addPack }, tour.empty]}
      >
        Save a calculation, such as a card total or an EMI, and add a reminder. It will show up here and tell you when it is due. No account, no internet.
      </EmptyState>
      {tour.sheet}
      {fixing && <ReliableRemindersSheet onClose={() => setFixing(false)} />}
      {payPage}
      </>
    )
  }

  // Tier 2, content: hairline rows, no tint (docs/THE-PLAN.md section 7). Overdue still earns its own
  // meaning, not an identity colour: its heading alone takes the alert colour, same as the design system
  // already specified for the plain-card version -- a tint never did that.
  const section = (title: string, items: Reminder[], overdue = false) =>
    items.length > 0 && (
      <>
        <h2 className={overdue ? 'group__title group__title--alert' : 'group__title'}>
          <span>{title}</span>
          <span className="sect__count">{items.length}</span>
        </h2>
        <div className={cardView ? 'card-grid' : 'group'} aria-label={title}>
          {items.map((r) => {
            const card = cards.find((c) => c.id === r.cardId)!
            // A bill or card-bill reminder belongs to a record in Budget: paying it adds the entry, and Remove ends the bill.
            const bill = billForCard(budget, r.cardId)
            // "Mark paid" only for money owed: a bill, or a card whose amount is a payment (an EMI, not a SIP's future value).
            const owes = card.kind !== 'task' && card.amount !== null && (card.amountFmt ?? 'money') === 'money' && cardAmountIsPayment(card)
            const doneWord = bill || owes ? 'Mark paid' : 'Done'
            const pays = doneWord === 'Mark paid'
            // A bill (or a saved amount) is paid with a worded button; a plain task keeps the round check.
            const doneBtn = pays ? (
              <button type="button" className="btn due__pay" aria-label={`Mark paid ${card.title}`} title={`Mark paid ${card.title}`} onClick={() => pay(r)}>
                Mark paid
              </button>
            ) : (
              <button type="button" className="due__check" aria-label={`Done ${card.title}`} title={`Done ${card.title}`} onClick={() => markPaid(r.id)}>
                <Icon name="check" size={20} />
              </button>
            )
            const moreBtn = (
              <button type="button" className="icon-btn due__more" aria-label={`More for ${card.title}`} title={`More for ${card.title}`} onClick={() => setMoreId(r.id)}>
                More
              </button>
            )
            const ask = askId === r.id && (
              <div className="due__actions">
                <span className="due__ask" role="alert">{bill ? 'Stop this bill? Past entries stay in your budget.' : 'Remove this reminder? The note stays.'}</span>
                <button type="button" className="link-btn" onClick={() => setAskId(null)}>Keep it</button>
                <button type="button" className="link-btn link-btn--danger" onClick={() => { remove(r.id); setAskId(null) }}>{bill ? 'Yes, stop it' : 'Yes, remove'}</button>
              </div>
            )
            // A projection (a SIP's future value) keeps its own words ("Future value: ...") so it never reads as a sum owed.
            const asNumber = owes || !!bill || card.kind !== 'tool'
            const amount = card.amount === null ? null : asNumber ? formatCell(new D(card.amount), card.amountFmt ?? 'money', { system, decimals }) : card.summary || null
            // ONE meta line: when, how often, (in the list) how much, and how many payments are left.
            const meta = (withAmount: boolean) => (
              <span className={overdue ? 'row__hint due__alert' : 'row__hint'}>
                {dueLabel(r.dueAt, now)} · {WHEN.format(r.dueAt)}
                {r.afterDays ? ` · repeats ${afterDaysLabel(r.afterDays)}` : r.repeat !== 'none' ? ` · ${r.repeat}` : ''}
                {withAmount && amount && <> · {asNumber ? <span className="due__amt">{amount}</span> : amount}</>}
                {bill?.remaining ? ` · ${bill.remaining} ${bill.remaining === 1 ? 'payment' : 'payments'} left` : ''}
              </span>
            )
            return cardView ? (
              <div className="due-card" key={r.id}>
                <div className="due-card__top">
                  <button type="button" className="due-card__body" style={bill ? dotStyle(budget.categories, bill.categoryId) : undefined} onClick={() => setOpenId(card.id)}>
                    <span className="row__label">{bill && <span className="catdot" aria-hidden="true" />}{card.title}</span>
                    {amount && (asNumber ? <span className="due-card__amt">{amount}</span> : <span className="row__hint">{amount}</span>)}
                    {meta(false)}
                  </button>
                  {moreBtn}
                </div>
                {/* No progress bar: a bill stores only the payments LEFT, not how many there were, so "paid of total"
                    cannot be worked out honestly (a loan added half-way through would look new). */}
                <div className="due-card__act">
                  {pays ? doneBtn : <button type="button" className="due__check" aria-label={`Done ${card.title}`} title={`Done ${card.title}`} onClick={() => markPaid(r.id)} />}
                  {!pays && <span className="due-card__word" aria-hidden="true">Tap to mark done</span>}
                </div>
                {ask}
              </div>
            ) : (
              <div className={pays ? 'due due--pay' : 'due'} key={r.id}>
                {pays ? <Icon name="budget" size={20} className="due__icon" /> : doneBtn}
                <button type="button" className="due__main" onClick={() => setOpenId(card.id)}>
                  <span className="row__label">{card.title}</span>
                  {meta(true)}
                </button>
                <span className="due__btns">
                  {pays && doneBtn}
                  {moreBtn}
                </span>
                {ask}
              </div>
            )
          })}
        </div>
      </>
    )

  return (
    <div className="tools">
      {/* CardView stacks on top below without unmounting this -- its own h1 (from ScreenHeader)
          must be the only one while it's open, not two at once. */}
      {!open && (
        <header className="tabroot__bar">
          <h1 className="screen__title">Due</h1>
        </header>
      )}
      {!open && tour.row}
      {missed && !open && (
        <div className="due__missed" role="status">
          <p>{missedText(missed)}</p>
          <div className="due__missed-acts">
            <button type="button" className="link-btn" onClick={() => setFixing(true)}>Fix reminders</button>
            <button type="button" className="link-btn" onClick={() => setMissed(null)}>Dismiss</button>
          </div>
        </div>
      )}
      {restored > 0 && !open && (
        <div className="due__missed" role="status">
          <p>{restoredText(restored)}</p>
          <div className="due__missed-acts">
            <button type="button" className="link-btn" onClick={() => setRestored(0)}>OK</button>
          </div>
        </div>
      )}
      {blocked && !open && (
        <div className="due__missed" role="status">
          <p>Notifications are off for Calc, so reminders cannot ring. They still show here.</p>
          <div className="due__missed-acts">
            <button type="button" className="link-btn" onClick={() => void ensurePermission().then((ok) => setBlocked(!ok))}>Turn on</button>
          </div>
        </div>
      )}
      {!total.isZero() && (
        <div className="due__total">
          <span className="due__label">Amounts due in the next 30 days</span>
          <span className="due__hero">{formatCell(total, 'money', { system, decimals })}</span>
        </div>
      )}
      {!open && (
        <div className="due__view">
          <Segmented
            label="Show due items as"
            value={cardView ? 'card' : 'list'}
            onChange={(v) => updateSettings({ dueCardView: v === 'card' })}
            options={[
              { value: 'list', label: 'List' },
              { value: 'card', label: 'Card' },
            ]}
          />
        </div>
      )}
      <div className="tools__list">
        {section('Overdue', g.overdue, true)}
        {section('This week', g.week)}
        {section('Later', g.later)}
        {/* Inside the scrollable list, not a flex:none sibling after it: a sibling has no height limit
            of its own, so with enough reminders plus 200% font it could overflow .tools' un-clipped box
            and bleed into the tab bar underneath -- a real, pre-existing bug the new layout-contract
            suite caught (confirmed against the commit before this change, identical numbers). Scrolling
            with everything else is what guarantees it is always reachable. */}
        {showPack && !packDone && (
          <div className="due__pack">
            <p className="note">Advance tax is due 15 Jun, 15 Sep, 15 Dec and 15 Mar. Add all four, then edit them like any reminder.</p>
            <button type="button" className="btn" onClick={addPack}>Add a pack: advance tax</button>
          </div>
        )}
      </div>
      {open && <CardView key={open.id} card={open} tab="due" inputs={returned?.inputs} scroll={returned?.scroll} onBack={closeCard} />}
      {more && (
        <Sheet title={more.title} onClose={() => setMoreId(null)}>
          <div className="group" aria-label="Reminder options">
            {SNOOZES.map(([days, label]) => (
              <button key={days} type="button" className="navrow tap-row" onClick={() => { snooze(more.id, days); setMoreId(null) }}>
                <span className="navrow__label">{label}</span>
              </button>
            ))}
            {/* A repeating reminder or bill only: this one is skipped, the repeat carries on, and the snackbar offers Undo. */}
            {moreR && canSkip(moreR) && (
              <button type="button" className="navrow tap-row" onClick={() => { skip(more.id); setMoreId(null) }}>
                <span className="navrow__label">Skip this time</span>
              </button>
            )}
            <button type="button" className="navrow tap-row due__remove" onClick={() => { setAskId(more.id); setMoreId(null) }}>
              <span className="navrow__label">Remove reminder</span>
            </button>
          </div>
        </Sheet>
      )}
      {fixing && <ReliableRemindersSheet onClose={() => setFixing(false)} />}
      {tour.sheet}
      {payPage}
    </div>
  )
}

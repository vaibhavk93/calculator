import { useEffect, useState } from 'react'
import { Icon } from '../../components/Icon'
import { ScreenHeader } from '../../components/ScreenHeader'
import { Sheet } from '../../components/Sheet'
import { Toast } from '../../components/Toast'
import { useApp, useAppStore } from '../../components/StoreProvider'
import { useBackHandler } from '../../components/useBackHandler'
import { categoryName } from '../../lib/budget'
import { AUTO_AFTER } from '../../lib/inbox'
import { plural } from '../../lib/format'
import type { SmsPermission } from '../../lib/smsQueue'
import { smsPort } from '../../store/smsRuntime'
import { CaptureExplainer } from '../budget/CaptureExplainer'
import { RulesScreen, payeeName } from '../budget/RulesScreen'
import { Toggle } from './controls'

const MODES = [
  { id: 'review', label: 'Review first' },
  { id: 'auto', label: 'Auto-add the confident ones' },
] as const

const MODE_SENTENCE = {
  review: 'Payments wait in your list. Nothing is added until you approve it.',
  auto: 'Payments you have tagged the same way twice are added for you, marked Auto-added with Undo. The rest wait for you.',
} as const

const TOP = 3

/** The Bank messages row in Settings: one line that says where capture stands, and opens the page. */
export function BankMessages() {
  const capture = useApp((s) => s.settings.smsCapture)
  const waiting = useApp((s) => (s.budget.inbox ?? []).filter((i) => i.status === 'pending').length)
  const port = smsPort()
  const [open, setOpen] = useState(false)
  const hint = !port ? 'Works in the Android app only' : capture ? (waiting > 0 ? `On · ${waiting} waiting for review` : 'On · nothing waiting') : 'Off. Calc reads no messages'
  return (
    <>
      <button type="button" className="row row--button tap-row" aria-haspopup="dialog" onClick={() => setOpen(true)}>
        <span className="row__text">
          <span className="row__label">Read bank messages</span>
          <span className="row__hint">{hint}</span>
        </span>
        <Icon name="chevron" size={18} className="tap-row__chev" />
      </button>
      {open && <BankMessagesPage onBack={() => setOpen(false)} />}
    </>
  )
}

/**
 * Settings, Bank messages (R1 board F10-11): what was caught this month, the Capture switch, what happens when a payment arrives, what
 * Calc learned, what is ignored, and Delete captured messages. Only counts of payments Calc already holds are shown: it keeps no tally of messages read.
 */
export function BankMessagesPage({ onBack }: { onBack: () => void }) {
  useBackHandler(true, onBack)
  const store = useAppStore()
  const budget = useApp((s) => s.budget)
  const capture = useApp((s) => s.settings.smsCapture)
  const mode = useApp((s) => s.settings.smsMode)
  const paused = useApp((s) => s.settings.smsAutoPausedAt)
  const ignored = useApp((s) => s.settings.smsIgnored)
  const update = useApp((s) => s.updateSettings)
  const setMode = useApp((s) => s.setSmsMode)
  const clearInbox = useApp((s) => s.clearInbox)
  const stopIgnoring = useApp((s) => s.removeIgnore)
  const toast = useApp((s) => s.toast)

  const port = smsPort()
  const [perm, setPerm] = useState<SmsPermission | null>(null)
  const [explain, setExplain] = useState(false)
  const [deleting, setDeleting] = useState(false)
  const [allLearned, setAllLearned] = useState(false)
  const [undo, setUndo] = useState<{ id: number; text: string; run: () => void } | null>(null)

  useEffect(() => {
    const read = () => void (port ? port.permission().then(setPerm, () => setPerm('unavailable')) : undefined)
    read()
    document.addEventListener('visibilitychange', read)
    return () => document.removeEventListener('visibilitychange', read)
  }, [port, capture, explain])

  const toggle = (on: boolean) => {
    if (on) return setExplain(true)
    update({ smsCapture: false })
    void port?.setCaptureEnabled(false).catch(() => {})
    toast('Capture is off. Messages already held stay until you delete them.')
  }

  const del = async () => {
    setDeleting(false)
    try { await port?.clear() } catch { return toast('Could not delete the messages held on the phone. Try again.') }
    const n = clearInbox()
    toast(n > 0 ? `Deleted the held messages and ${n} ${n === 1 ? 'payment' : 'payments'} waiting for review` : 'Deleted the messages held on this phone')
  }

  // This month, from the payments Calc holds: caught, added (by a tap or on its own), and waiting for a look.
  const now = new Date()
  const items = (budget.inbox ?? []).filter((i) => { const d = new Date(i.at); return d.getFullYear() === now.getFullYear() && d.getMonth() === now.getMonth() })
  const added = items.filter((i) => i.status === 'approved').length
  const waiting = (budget.inbox ?? []).filter((i) => i.status === 'pending').length
  const share = items.length === 0 ? 0 : Math.round((added / items.length) * 100)

  const learned = [...(budget.learned ?? [])].sort((a, b) => b.count - a.count || b.lastAt - a.lastAt)
  const topCount = Math.max(1, ...learned.slice(0, TOP).map((l) => l.count))

  const hint = !port ? 'Works in the Android app only'
    : capture && perm !== null && perm !== 'granted' ? 'On, but Android is not allowing it. Turn it off and on again to fix this'
    : capture ? 'Turn off any time. Nothing leaves your phone'
    : 'Off. Calc reads no messages'

  return (
    <div className="screen" role="dialog" aria-modal="true" aria-label="Bank messages">
      <ScreenHeader title="Bank messages" onBack={onBack} />
      <div className="screen__body">
        {undo && <Toast text={undo.text} id={undo.id} durationMs={6000} action={{ label: 'Undo', run: undo.run }} onDone={() => setUndo(null)} />}
        <section className="bm__stats" aria-label="This month">
          <p className="bm__lbl">Payments caught this month</p>
          <p className="bm__big"><span>{items.length}</span><span className="bm__sub-big"> · {added} added</span></p>
          <p className="bm__small">Bank senders only · kept on this phone</p>
          <div className="bm__bar" role="img" aria-label={`${added} of ${items.length} added`}><i style={{ width: `${share}%` }} /></div>
          <p className="bm__legend"><span>{added} added</span><span><b>{waiting}</b> need a look</span></p>
        </section>

        <section className="bm__sect" aria-label="Capture">
          <h2 className="bm__head">Capture</h2>
          <div className="row">
            <span className="row__text">
              <span className="row__label">Read bank messages</span>
              <span className="row__hint">{hint}</span>
            </span>
            <Toggle label="Read bank messages" checked={capture} onChange={toggle} />
          </div>
        </section>

        <section className="bm__sect" aria-label="When a payment arrives">
          <h2 className="bm__head">When a payment arrives</h2>
          <div className="bm__chips" role="group" aria-label="When a payment arrives">
            {MODES.map((m) => (
              <button key={m.id} type="button" className="chip" aria-pressed={mode === m.id} onClick={() => setMode(m.id)}>{m.label}</button>
            ))}
          </div>
          <p className="bm__help">{paused !== null ? 'Auto-add switched itself off because 2 of the last 10 it added were undone or changed. ' + MODE_SENTENCE.review : MODE_SENTENCE[mode]}</p>
        </section>

        <section className="bm__sect" aria-label="Learned payees">
          <h2 className="bm__head"><span>Learned payees</span><span className="bm__count">{learned.length}</span></h2>
          {learned.length === 0 && <p className="bm__help">Nothing yet. Add a payment from your bank messages and it shows up here.</p>}
          {learned.slice(0, TOP).map((l) => {
            const gone = !budget.categories.some((c) => c.id === l.categoryId && c.deletedAt === null)
            return (
              <div key={l.key} className="bm__learn">
                <p className="bm__lrow"><span>{payeeName(l.key)}</span><span className="bm__times">{plural(l.count, 'time', 'times')}</span></p>
                <div className="bm__lbar" aria-hidden="true"><i style={{ width: `${Math.round((l.count / topCount) * 100)}%` }} /></div>
                <p className="bm__small">{gone ? 'Category removed' : categoryName(budget, l.categoryId)} · {l.count >= AUTO_AFTER && !gone ? 'picks for you' : 'asks you'}</p>
              </div>
            )
          })}
          <button type="button" className="link-btn bm__link" onClick={() => setAllLearned(true)}>{learned.length > TOP ? `See all ${learned.length}` : 'Change or forget one'}</button>
        </section>

        <section className="bm__sect" aria-label="Ignored">
          <h2 className="bm__head"><span>Ignored</span><span className="bm__count">{ignored.length}</span></h2>
          {ignored.length === 0 && <p className="bm__help">Cards and senders whose messages Calc drops. You add them from To review.</p>}
          {ignored.map((r) => {
            const name = r.kind === 'sender' ? r.sender : r.label
            return (
              <div key={r.key} className="bm__ign">
                <span className="lp__txt">
                  <span className="lp__name">{name}</span>
                  <span className="lp__meta">{r.kind === 'sender' ? 'Every message from it is dropped' : 'Every message that names it is dropped'}</span>
                </span>
                <button
                  type="button"
                  className="link-btn msg__go"
                  aria-label={`Stop ignoring ${name}`}
                  onClick={() => {
                    stopIgnoring(r.key)
                    setUndo({ id: Date.now(), text: `Stopped ignoring ${name}`, run: () => { const cur = store.getState().settings.smsIgnored; if (!cur.some((x) => x.key === r.key)) update({ smsIgnored: [r, ...cur] }) } })
                  }}
                >Stop ignoring</button>
              </div>
            )
          })}
        </section>

        <button type="button" className="row row--button tap-row bm__del" onClick={() => setDeleting(true)}>
          <span className="row__text">
            <span className="row__label">Delete captured messages</span>
            <span className="row__hint">Removes what Calc holds on this phone{waiting > 0 ? ` and the ${waiting} waiting for review` : ''}. Payments you already added stay</span>
          </span>
        </button>
      </div>
      {explain && <CaptureExplainer onClose={() => setExplain(false)} />}
      {allLearned && <RulesScreen onBack={() => setAllLearned(false)} toLearned />}
      {deleting && (
        <Sheet
          title="Delete captured messages?"
          onClose={() => setDeleting(false)}
          footer={
            <>
              <button type="button" className="btn btn--primary" onClick={() => setDeleting(false)}>Keep them</button>
              <button type="button" className="btn btn--danger" onClick={() => void del()}>Delete</button>
            </>
          }
        >
          <p className="capture__text">This deletes every bank message Calc is holding on this phone, and the payments waiting in To review. Payments you already added stay in your budget. This cannot be undone.</p>
        </Sheet>
      )}
    </div>
  )
}

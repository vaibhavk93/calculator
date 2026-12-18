import { useState, type ReactNode } from 'react'
import { ScreenHeader } from '../../components/ScreenHeader'
import { useBackHandler } from '../../components/useBackHandler'
import { Icon, type IconName } from '../../components/Icon'
import { Sheet } from '../../components/Sheet'
import { useApp } from '../../components/StoreProvider'
import { drainNow, smsPort } from '../../store/smsRuntime'

type Stage = 'explain' | 'denied' | 'web'

/**
 * The prominent disclosure Play asks for (docs/PLAY-SMS-POLICY.md row 4). Every line must stay true to docs/SMS-CAPTURE.md: bank
 * senders' OTPs do reach the phone's encrypted queue (the receiver does not filter them), so the claim is that they never become
 * entries; "You decide" follows the Settings choice, since auto-add adds the confident ones without a tap.
 */
const tilesFor = (auto: boolean): readonly { icon: IconName; title: string; hint: string }[] => [
  { icon: 'lock', title: 'Stays on this phone', hint: 'Encrypted, not backed up, never sent anywhere' },
  { icon: 'filter', title: 'Only bank senders', hint: 'Chats never read. OTPs and offers never become entries' },
  { icon: 'check', title: 'You decide', hint: auto ? 'Sure ones are added, with Undo. The rest wait for a tap' : 'Each one needs a tap' },
  { icon: 'eyeOff', title: 'Turn off any time', hint: 'Delete captured messages in Settings' },
]

/** A full page drawn where it is opened (Settings, Budget): header with Back, the body, and the main actions pinned below. */
function CapturePage({ onClose, footer, children }: { onClose: () => void; footer: ReactNode; children: ReactNode }) {
  useBackHandler(true, onClose)
  return (
    <div className="screen" role="dialog" aria-modal="true" aria-label="Capture bank messages">
      <ScreenHeader title="Add from messages" onBack={onClose} />
      <div className="screen__body">{children}</div>
      <div className="msg__foot">{footer}</div>
    </div>
  )
}

const Steps = ({ items }: { items: string[] }) => (
  <ol className="cx__steps">
    {items.map((t, i) => (
      <li key={t}><span className="cx__n" aria-hidden="true">{i + 1}</span><span>{t}</span></li>
    ))}
  </ol>
)

/**
 * "Capture bank messages" (R1 boards F7-6 and F7-6b): the explanation shown BEFORE Android's own permission dialog (docs/SMS-INBOX-PLAN.md
 * section 4), as a full page, and what happens after it: allowed (capture goes on), or denied or blocked by Android's restricted settings
 * (what to do, with a way to check again). On the web there is nothing to turn on, so that is a short sheet.
 * "Not now" is fine: nothing is turned on and everything else keeps working.
 */
export function CaptureExplainer({ onClose }: { onClose: () => void }) {
  const update = useApp((s) => s.updateSettings)
  const toast = useApp((s) => s.toast)
  const auto = useApp((s) => s.settings.smsMode === 'auto')
  const [stage, setStage] = useState<Stage>(smsPort() ? 'explain' : 'web')
  const [busy, setBusy] = useState(false)
  const [still, setStill] = useState(false)

  /** Asks Android (or, when `ask` is false, only looks). Capture goes on when it is granted. */
  const turnOn = async (ask: boolean) => {
    const port = smsPort()
    if (!port || busy) return
    setBusy(true)
    setStill(false)
    try {
      if ((await port.permission()) === 'unavailable') return setStage('web')
      const granted = ask ? (await port.request()) === 'granted' : (await port.permission()) === 'granted'
      if (!granted) {
        if (!ask) setStill(true)
        return setStage('denied')
      }
      await port.setCaptureEnabled(true)
      update({ smsCapture: true })
      onClose()
      toast('Capture is on. Bank payments will wait in "To review".')
      void drainNow()
    } catch {
      setStage('denied')
    } finally {
      setBusy(false)
    }
  }

  if (stage === 'web') {
    return (
      <Sheet title="Capture bank messages" onClose={onClose} footer={<button type="button" className="btn btn--primary" onClick={onClose}>Close</button>}>
        <p className="capture__text">Catching bank messages works only in the Android app. Everything else in Calc works as it does here.</p>
      </Sheet>
    )
  }

  if (stage === 'denied') {
    return (
      <CapturePage
        onClose={onClose}
        footer={
          <>
            <button type="button" className="btn btn--primary" onClick={() => void smsPort()?.openAppSettings()}>Open Android settings</button>
            <button type="button" className="btn" disabled={busy} onClick={() => void turnOn(false)}>I have allowed it, check again</button>
          </>
        }
      >
        <div className="cx">
          <div className="cx__top">
            <span className="cx__badge" aria-hidden="true"><Icon name="lock" size={22} /></span>
            <span>
              <h2 className="cx__h">Android did not allow it</h2>
              <p className="cx__sub">Capture is off · Nothing was read</p>
            </span>
          </div>
          {still && <p className="note" data-tone="error" role="status">Android still says no. Follow the steps, then check again.</p>}
          <h3 className="cx__h3">If you tapped Don't allow</h3>
          <p className="cx__sub">Android remembers your choice</p>
          <Steps items={['Open Android settings', 'Tap Permissions, then SMS', 'Tap Allow']} />
          <h3 className="cx__h3">If Android says Restricted setting</h3>
          <p className="cx__sub">Phones block this for apps not installed from the Play Store</p>
          <Steps items={['Open Android settings', 'Tap the three dots at the top right', 'Tap Allow restricted settings']} />
        </div>
      </CapturePage>
    )
  }

  return (
    <CapturePage
      onClose={onClose}
      footer={
        <>
          <button type="button" className="btn btn--primary" disabled={busy} onClick={() => void turnOn(true)}>Turn on bank messages</button>
          <button type="button" className="btn" onClick={onClose}>Not now, I will type them</button>
        </>
      }
    >
      <div className="cx">
        <p className="cx__status"><b>Messages are off</b><span>Nothing is being read</span></p>
        <h2 className="cx__big">Stop typing every payment</h2>
        <p className="cx__lead">Calc turns your bank messages into entries. You only tap Add.</p>
        <div className="cx__demo" aria-hidden="true">
          <span className="cx__sub">Your bank sends</span>
          <span className="cx__sms">Rs.1,200 debited from a/c ••4412 to blinkit</span>
          <Icon name="down" size={16} className="cx__arrow" />
          <span className="cx__res">
            <span className="cx__rtxt"><b>Blinkit</b><span className="cx__sub">Groceries · UPI · HDFC 4412</span></span>
            <span className="cx__amt">₹1,200</span>
            <span className="cx__add">Add</span>
          </span>
        </div>
        <ul className="cx__tiles">
          {tilesFor(auto).map((t) => (
            <li key={t.title} className="cx__tile">
              <Icon name={t.icon} size={22} />
              <b>{t.title}</b>
              <span className="cx__sub">{t.hint}</span>
            </li>
          ))}
        </ul>
        <p className="cx__next">No bank login. Any text kept to improve the reader is masked.</p>
        <p className="cx__next">Next, Android asks once. Choose Allow.</p>
      </div>
    </CapturePage>
  )
}

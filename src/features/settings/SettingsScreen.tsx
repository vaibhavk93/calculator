import { useCallback, useEffect, useState, type ReactNode } from 'react'
import { Icon } from '../../components/Icon'
import { PickerSelect, type PickOption } from '../../components/PickerSelect'
import { ScreenHeader } from '../../components/ScreenHeader'
import { useApp } from '../../components/StoreProvider'
import { lockAvailable, onPhone, unlock } from '../../lib/appLock'
import { backupNudge, countItems } from '../../lib/backupNudge'
import { checkReminderPermissions, ensurePermission, notificationsSupported, openExactAlarmSettings, scheduleTestReminder, type ReminderPermissions } from '../../lib/notifications'
import { moduleOn, startTab, tabOn, withModule } from '../../lib/modules'
import { atTime, timeLabel } from '../../lib/reminders'
import { inQuietHours } from '../../lib/quietHours'
import { takeSettingsSection } from '../../lib/settingsJump'
import { ACCENT_NAMES, ACCENTS } from '../../lib/theme'
import { TABS, type CopyFormat, type Tab } from '../../store/types'
import pkg from '../../../package.json'
import { ALL_TOOLS } from '../tools/registry'
import { RecentTools } from '../tools/RecentTools'
import { GROUPS } from '../tools/groups'
import { BackupScreen } from './BackupScreen'
import { BankMessages } from './BankMessages'
import { OptionRow, Row, Segmented, Toggle } from './controls'
import { ReliableRemindersSheet } from './ReliableRemindersSheet'
import { TipsAndToursScreen } from '../onboarding/TipsAndTours'

const TAB_LABEL: Record<Tab, string> = { calculate: 'Calculate', tools: 'Tools', saved: 'Notes', due: 'Due', budget: 'Budget' }
const DECIMAL_CHOICES = ['auto', ...Array.from({ length: 11 }, (_, i) => String(i))]

/** One titled group of settings: a small heading over ONE flat panel of rows (docs/design-reference, Settings). */
function Section({ title, children, headId }: { title: string; children: ReactNode; /** Set when another screen jumps here: the heading can then be found and focused. */ headId?: string }) {
  return (
    <section className="sect sect--settings" aria-label={title}>
      <h2 className="sect__head" id={headId} tabIndex={headId ? -1 : undefined}>{title}</h2>
      <div className="settings__panel">{children}</div>
    </section>
  )
}

/** A settings row that opens a screen of its own. */
function NavRow({ label, hint, onClick }: { label: string; hint: string; onClick: () => void }) {
  return (
    <button type="button" className="row row--button tap-row" onClick={onClick}>
      <span className="row__text">
        <span className="row__label">{label}</span>
        <span className="row__hint">{hint}</span>
      </span>
      <Icon name="chevron" size={18} className="tap-row__chev" />
    </button>
  )
}

/** What the phone allows reminders to do, and the buttons that fix it. Shown on the phone only. */
function ReminderPermissionRows() {
  const [perm, setPerm] = useState<ReminderPermissions | null>(null)
  const refresh = useCallback(() => void checkReminderPermissions().then(setPerm), [])
  useEffect(() => {
    refresh()
    document.addEventListener('visibilitychange', refresh)
    return () => document.removeEventListener('visibilitychange', refresh)
  }, [refresh])
  if (!perm) return null
  return (
    <>
        <button type="button" className="row row--button tap-row" disabled={perm.notifications} onClick={() => void ensurePermission().then(refresh)}>
          <span className="row__text">
            <span className="row__label">Notifications: {perm.notifications ? 'allowed' : 'not allowed'}</span>
            <span className="row__hint">
              {perm.notifications ? 'Reminders can show on your screen' : 'Tap to allow. If nothing appears, open Android Settings, Apps, Calc, Notifications'}
            </span>
          </span>
          {!perm.notifications && <Icon name="chevron" size={18} className="tap-row__chev" />}
        </button>
        <button type="button" className="row row--button tap-row" disabled={perm.exact} onClick={() => void openExactAlarmSettings().then(refresh)}>
          <span className="row__text">
            <span className="row__label">Alarms and reminders: {perm.exact ? 'allowed' : 'not allowed'}</span>
            <span className="row__hint">
              {perm.exact ? 'Reminders arrive on time' : 'Tap, then switch on "Allow setting alarms and reminders". Without it a reminder can be late'}
            </span>
          </span>
          {!perm.exact && <Icon name="chevron" size={18} className="tap-row__chev" />}
        </button>
    </>
  )
}

const pad2 = (n: number) => String(n).padStart(2, '0')

/**
 * The two ends of the quiet window, and a plain line when the reminder time itself sits inside it.
 *
 * That line matters: every reminder already comes at one chosen time, so quiet hours usually change nothing.
 * When they do bite, they move EVERY reminder, and the screen should say so rather than let it be a surprise.
 */
function QuietHourRows({ quiet, time, onChange }: { quiet: { from: string; until: string }; time: string; onChange: (q: { from: string; until: string }) => void }) {
  // Today at the reminder time: only the time of day decides whether it is inside the window.
  const clash = inQuietHours(atTime(Date.now(), time), quiet)
  const endLabel = timeLabel(quiet.until)
  return (
    <>
      <Row label="Quiet from">
        <input
          type="time"
          className="field field--mono"
          style={{ width: '8rem', textAlign: 'right' }}
          aria-label="Quiet hours start"
          value={quiet.from}
          onChange={(e) => e.target.value && e.target.value !== quiet.until && onChange({ ...quiet, from: e.target.value })}
        />
      </Row>
      {/* Both are zero-padded HH:MM (parseTime enforces it), so comparing them as text compares the clock. */}
      <Row label="Quiet until" hint={quiet.until <= quiet.from ? 'The next morning' : undefined}>
        <input
          type="time"
          className="field field--mono"
          style={{ width: '8rem', textAlign: 'right' }}
          aria-label="Quiet hours end"
          value={quiet.until}
          onChange={(e) => e.target.value && e.target.value !== quiet.from && onChange({ ...quiet, until: e.target.value })}
        />
      </Row>
      {clash && (
        <p className="note" role="status">
          Your reminder time ({timeLabel(time)}) is inside these hours, so reminders will arrive at {endLabel} instead.
        </p>
      )}
    </>
  )
}

/** When reminders arrive, a way to prove they do, and (on the phone) what the system allows. */
function ReminderSettings() {
  const time = useApp((x) => x.settings.reminderTime)
  const offer = useApp((x) => x.settings.showAdvanceTaxOffer)
  const quiet = useApp((x) => x.settings.quietHours)
  const update = useApp((x) => x.updateSettings)
  const toast = useApp((x) => x.toast)
  const [fixing, setFixing] = useState(false)

  const sendTest = async () => {
    const r = await scheduleTestReminder()
    if (r.ok) {
      const d = new Date(r.at)
      toast(`Test reminder set for ${timeLabel(`${pad2(d.getHours())}:${pad2(d.getMinutes())}`)}. Lock the phone and wait.${r.exact ? '' : ' It may be a few minutes late: "Alarms and reminders" is off.'}`)
    } else if (r.reason === 'web') toast('A test reminder only works in the Android app.')
    else if (r.reason === 'denied') toast('Notifications are not allowed. Allow them above, then try again.')
    else toast('Could not set the test reminder.')
  }

  return (
    <Section title="Reminders">
      <Row label="Reminder time" hint="Reminders arrive at this time on their day">
        <input
          type="time"
          className="field field--mono"
          style={{ width: '8rem', textAlign: 'right' }}
          aria-label="Reminder time"
          value={time}
          onChange={(e) => e.target.value && update({ reminderTime: e.target.value })}
        />
      </Row>
      <Row label="Quiet hours" hint="No reminder makes a sound in these hours. One that falls inside waits until they end, so nothing is lost">
        <Toggle
          label="Quiet hours"
          checked={quiet !== null}
          onChange={(on) => update({ quietHours: on ? { from: '22:00', until: '07:00' } : null })}
        />
      </Row>
      {quiet !== null && <QuietHourRows quiet={quiet} time={time} onChange={(q) => update({ quietHours: q })} />}
      <Row label="Advance-tax reminders offer" hint="Shows a one-tap pack of the 4 advance-tax dates on Due">
        <Toggle label="Advance-tax reminders offer" checked={offer} onChange={(showAdvanceTaxOffer) => update({ showAdvanceTaxOffer })} />
      </Row>
      <button type="button" className="row row--button tap-row" onClick={() => void sendTest()}>
        <span className="row__text">
          <span className="row__label">Send a test reminder</span>
          <span className="row__hint">Arrives in about a minute. If it shows with the phone locked, real reminders can reach you too</span>
        </span>
        <Icon name="chevron" size={18} className="tap-row__chev" />
      </button>
      <button type="button" className="row row--button tap-row" onClick={() => setFixing(true)}>
        <span className="row__text">
          <span className="row__label">Make reminders reliable</span>
          <span className="row__hint">Steps to stop your phone's battery saver from silencing reminders</span>
        </span>
        <Icon name="chevron" size={18} className="tap-row__chev" />
      </button>
      {notificationsSupported() && <ReminderPermissionRows />}
      {fixing && <ReliableRemindersSheet onClose={() => setFixing(false)} />}
    </Section>
  )
}

export function SettingsScreen() {
  const s = useApp((x) => x.settings)
  const update = useApp((x) => x.updateSettings)
  const setOverlay = useApp((x) => x.setOverlay)

  // One picker for both kinds of start: a screen ("tab:saved") or a calculator ("tool:gst").
  const opensOn = s.startupTool && ALL_TOOLS.some((t) => t.id === s.startupTool) ? `tool:${s.startupTool}` : `tab:${startTab(s)}`
  const chooseOpensOn = (v: string) => {
    const [kind, id = ''] = v.split(':')
    if (kind === 'tool') update({ startupTool: id })
    else update({ startupTab: id as Tab, startupTool: null })
  }

  const openOptions: PickOption[] = [
    ...TABS.filter((t) => tabOn(s, t)).map((t) => ({ value: `tab:${t}`, label: TAB_LABEL[t], group: 'Screens' })),
    ...GROUPS.flatMap((g) => g.tools.map((id) => ({ value: `tool:${id}`, label: ALL_TOOLS.find((t) => t.id === id)?.title ?? id, group: g.name }))),
  ]

  // Reminders on live cards. They keep ringing whether or not the Due tab is shown.
  const ringing = useApp((x) => x.reminders.filter((r) => x.cards.some((c) => c.id === r.cardId && c.deletedAt === null)).length)

  const [page, setPage] = useState<'none' | 'backup' | 'tips'>('none')
  const items = useApp((x) => countItems(x))
  const nudge = backupNudge(items, s.lastBackupAt, s.backupDismissedAt, Date.now())

  // Arriving from a link elsewhere ("Bank message settings"): bring that section into view and put focus on its heading.
  useEffect(() => {
    if (takeSettingsSection() !== 'bank') return
    const head = document.getElementById('settings-bank')
    head?.scrollIntoView({ block: 'start' })
    head?.focus({ preventScroll: true })
  }, [])

  return (
    <div className="screen" role="dialog" aria-modal="true" aria-label="Settings">
      <ScreenHeader title="Settings" onBack={() => setOverlay('none')} />

      <div className="screen__body">
        {nudge && (
          <p className="note" role="status">
            {nudge}{' '}
            <button type="button" className="link-btn" onClick={() => update({ backupDismissedAt: Date.now() })}>
              Dismiss
            </button>
          </p>
        )}
        {/* First, so the SMS features are the first thing found here (and the target of the jump from Budget and To review). */}
        {moduleOn(s, 'budget') && <Section title="Bank messages" headId="settings-bank"><BankMessages /></Section>}

        <Section title="Appearance">
          <Row label="Theme">
            <Segmented
              label="Theme"
              value={s.theme}
              onChange={(theme) => update({ theme })}
              options={[
                { value: 'dark', label: 'Dark' },
                { value: 'light', label: 'Light' },
                { value: 'system', label: 'System' },
              ]}
            />
          </Row>
          <Row label="Accent" hint={ACCENTS[s.accent].label}>
            <div className="swatches" role="radiogroup" aria-label="Accent colour">
              {ACCENT_NAMES.map((name) => (
                <button
                  key={name}
                  type="button"
                  role="radio"
                  aria-checked={s.accent === name}
                  aria-label={ACCENTS[name].label}
                  className="swatch"
                  onClick={() => update({ accent: name })}
                >
                  <span className="swatch__chip" style={{ background: ACCENTS[name].fill }} />
                </button>
              ))}
            </div>
          </Row>
        </Section>

        <Section title="Numbers">
        <div role="radiogroup" aria-label="Number format">
          <OptionRow label="Indian" sample="12,34,567.89" checked={s.numberSystem === 'indian'} onSelect={() => update({ numberSystem: 'indian' })} />
          <OptionRow label="International" sample="1,234,567.89" checked={s.numberSystem === 'international'} onSelect={() => update({ numberSystem: 'international' })} />
        </div>
          <Row label="Decimal places" hint="Auto drops .00 on whole money amounts">
            <PickerSelect
              label="Decimal places"
              align="end"
              value={String(s.decimals)}
              onChange={(v) => update({ decimals: v === 'auto' ? 'auto' : Number(v) })}
              options={DECIMAL_CHOICES.map((d) => ({ value: d, label: d === 'auto' ? 'Auto' : d }))}
            />
          </Row>
          <Row label="Copying numbers" hint="1,50,000 or 150000">
            <PickerSelect
              label="Copying numbers"
              align="end"
              value={s.copyFormat}
              onChange={(v) => update({ copyFormat: v as CopyFormat })}
              options={[
                { value: 'ask', label: 'Ask each time', hint: 'Shows both, you tap one' },
                { value: 'with', label: 'With commas', hint: '1,50,000' },
                { value: 'without', label: 'Without commas', hint: '150000' },
              ]}
            />
          </Row>
          <Row label="Angles">
            <Segmented
              label="Angle mode"
              value={s.angle}
              onChange={(angle) => update({ angle })}
              options={[
                { value: 'deg', label: 'Degrees' },
                { value: 'rad', label: 'Radians' },
              ]}
            />
          </Row>
        </Section>

        <Section title="Show in the app">
          <Row label="Budget" hint="Hidden, not deleted. Bill reminders will still ring. Switch on to get it all back.">
            <Toggle label="Budget" checked={moduleOn(s, 'budget')} onChange={(on) => update(withModule(s, 'budget', on))} />
          </Row>
          <Row
            label="Notes and reminders"
            hint={`Hidden, not deleted. ${ringing === 0 ? 'Reminders you set will still ring.' : `${ringing} ${ringing === 1 ? 'reminder is' : 'reminders are'} set and will still ring.`}`}
          >
            <Toggle label="Notes and reminders" checked={moduleOn(s, 'notes')} onChange={(on) => update(withModule(s, 'notes', on))} />
          </Row>
        </Section>

        {onPhone() && <PrivacySection />}

        <Section title="Behaviour">
          <Row label="Opens on">
            <PickerSelect label="Opens on" title="Open the app on" align="end" value={opensOn} onChange={chooseOpensOn} options={openOptions} above={(pick) => <RecentTools onPick={(id) => pick(`tool:${id}`)} />} />
          </Row>
          <Row label="Vibrate on key press">
            <Toggle label="Vibrate on key press" checked={s.haptics} onChange={(haptics) => update({ haptics })} />
          </Row>
          <Row label="Keep the screen on" hint="While the app is open">
            <Toggle label="Keep the screen on" checked={s.keepAwake} onChange={(keepAwake) => update({ keepAwake })} />
          </Row>
          <Row label="Keep calculation history" hint="Turn off to stop recording new calculations">
            <Toggle label="Keep calculation history" checked={s.keepHistory} onChange={(keepHistory) => update({ keepHistory })} />
          </Row>
        </Section>

        <ReminderSettings />

        <Section title="More">
          <NavRow label="Backup and export" hint="Save a backup, restore one, or export notes and expenses" onClick={() => setPage('backup')} />
          <NavRow label="Tips and tours" hint="Replay a tour, or bring back the first-visit tips" onClick={() => setPage('tips')} />
        </Section>

        <p className="settings__foot">
          Calc {pkg.version}. Everything stays on this phone. No account, no ads, no tracking.
        </p>
      </div>
      {page === 'backup' && <BackupScreen onBack={() => setPage('none')} />}
      {page === 'tips' && <TipsAndToursScreen onBack={() => setPage('none')} />}
    </div>
  )
}

/**
 * Privacy (EVOLUTION-PLAN Q4). Phone only: on the web there is no screen lock to ask and no app switcher to hide from.
 * Turning the lock on asks for the fingerprint/screen lock once first, so it is proved to work before it can lock anyone out.
 */
function PrivacySection() {
  const s = useApp((x) => x.settings)
  const update = useApp((x) => x.updateSettings)
  const toast = useApp((x) => x.toast)
  const [secure, setSecure] = useState<boolean | null>(null)
  useEffect(() => {
    void lockAvailable().then(setSecure)
  }, [])
  const chooseLock = async (on: boolean) => {
    if (!on) return update({ appLock: false })
    const r = await unlock()
    if (r === 'ok') update({ appLock: true })
    else if (r === 'no-lock') toast("This phone has no screen lock. Set one in the phone's settings first.")
    else if (r === 'error') toast("Couldn't open the phone's lock prompt, so Lock Calc is still off")
    else toast('Not turned on: the phone did not confirm it was you')
  }
  return (
    <Section title="Privacy">
      <Row
        label="Lock Calc"
        hint={secure === false ? "Needs a screen lock on the phone. Set one in the phone's settings first." : 'Asks for your fingerprint, face or screen lock when Calc opens, and after a minute away'}
      >
        {secure !== false && <Toggle label="Lock Calc" checked={s.appLock} onChange={(v) => void chooseLock(v)} />}
      </Row>
      <Row label="Hide Calc in recent apps" hint="Shows a blank card in the app switcher. Screenshots of Calc are blocked too">
        <Toggle label="Hide Calc in recent apps" checked={s.blankInRecents} onChange={(blankInRecents) => update({ blankInRecents })} />
      </Row>
    </Section>
  )
}

import { useEffect, useState } from 'react'
import { ErrorBoundary } from './components/ErrorBoundary'
import { StorageBanner } from './components/StorageBanner'
import { SnackBar } from './components/SnackBar'
import { useApp, useAppStore } from './components/StoreProvider'
import { TabBar } from './components/TabBar'
import { CalculatorScreen } from './features/calculator/CalculatorScreen'
import { HistorySheet } from './features/calculator/HistorySheet'
import { BudgetScreen } from './features/budget/BudgetScreen'
import { DueScreen } from './features/memory/DueScreen'
import { SavedScreen } from './features/memory/SavedScreen'
import { SettingsScreen } from './features/settings/SettingsScreen'
import { ToolsScreen } from './features/tools/ToolsScreen'
import { goBack } from './lib/backStack'
import { drainNow } from './store/smsRuntime'
import { createWakeLock } from './lib/device'
import { exitApp, onHardwareBack } from './lib/nativeBack'
import { setStatusBar } from './lib/statusBar'
import { ackReminder, markSeen, setMissed, verifyDelivery } from './lib/delivery'
import { deliveredIds, ensurePermission, onNotificationAction, planNotifications } from './lib/notifications'
import { syncReminders } from './lib/reminderSync'
import { formatCell } from './lib/toolFormat'
import { D } from './engine'
import { applyTheme } from './lib/theme'
import { backupNudge, countItems } from './lib/backupNudge'
import { AUTO_KEEP, AUTO_PREFIX, autoBackupDue, autoBackupFilename } from './lib/autoBackup'
import { saveAutoBackup } from './lib/backupFile'
import { LockScreen, useRelock } from './features/lock/LockScreen'
import { setBlankInRecents } from './lib/appLock'
import { onShortcut } from './lib/shortcuts'
import { buildBackup } from './store/backup'

/** Keeps the document's colours, and the screen's wake lock, in step with settings. */
function useSettingsEffects() {
  const theme = useApp((s) => s.settings.theme)
  const accent = useApp((s) => s.settings.accent)
  const keepAwake = useApp((s) => s.settings.keepAwake)

  useEffect(() => {
    void setStatusBar(applyTheme(theme, accent) === 'dark')
    if (theme !== 'system') return
    // Follow the phone when it switches between light and dark.
    const mq = window.matchMedia('(prefers-color-scheme: dark)')
    const onChange = () => void setStatusBar(applyTheme(theme, accent) === 'dark')
    mq.addEventListener('change', onChange)
    return () => mq.removeEventListener('change', onChange)
  }, [theme, accent])

  useEffect(() => {
    const lock = createWakeLock()
    void lock.set(keepAwake)
    return () => lock.dispose()
  }, [keepAwake])
}

/**
 * Keeps the phone's scheduled notifications in step with the reminders, and handles Mark paid / Snooze
 * tapped on a notification. The permission is asked for only once a reminder exists, never at launch.
 */
function useReminderNotifications() {
  const reminders = useApp((s) => s.reminders)
  const cards = useApp((s) => s.cards)
  const system = useApp((s) => s.settings.numberSystem)
  const decimals = useApp((s) => s.settings.decimals)
  const time = useApp((s) => s.settings.reminderTime)
  const quiet = useApp((s) => s.settings.quietHours)
  const markPaid = useApp((s) => s.markPaid)
  const snooze = useApp((s) => s.snooze)
  const setTab = useApp((s) => s.setTab)

  // Coming back to the app re-plans: a newly allowed exact alarm, a changed time zone or a new day all take effect.
  const [resumed, setResumed] = useState(0)
  useEffect(() => {
    const onShow = () => document.visibilityState === 'visible' && setResumed((n) => n + 1)
    document.addEventListener('visibilitychange', onShow)
    return () => document.removeEventListener('visibilitychange', onShow)
  }, [])

  const notifyStore = useAppStore()
  useEffect(() => {
    const money = (plain: string, fmt?: Parameters<typeof formatCell>[1]) => formatCell(new D(plain), fmt ?? 'money', { system, decimals })
    const planned = planNotifications(reminders, cards, Date.now(), money, time, quiet)
    void (async () => {
      if (planned.length > 0 && !(await ensurePermission())) return
      // Apply, remember the plan, and note any reminder the phone had lost (a reboot or update): lib/reminderSync.ts.
      const ok = await syncReminders(planned, reminders)
      if (!ok) {
        // The old alarms were kept (applyNotifications cancels nothing on failure). Say so, and do not record a plan that never existed.
        notifyStore.getState().showNotice("Couldn't set your reminders just now. They will be tried again next time you open the app.", 'error')
      }
    })()
  }, [reminders, cards, system, decimals, time, quiet, resumed, notifyStore])

  // Delivery check: when the app opens or comes back, see whether a reminder came due while it was away and may not have shown.
  // It waits a moment so a tap on a notification (which opened the app) is counted first.
  const store = useAppStore()
  useEffect(() => {
    let timer: ReturnType<typeof setTimeout> | undefined
    const verify = () => {
      clearTimeout(timer)
      timer = setTimeout(async () => {
        const s = store.getState()
        const missed = await verifyDelivery(s.reminders, s.cards, await deliveredIds())
        if (missed) setMissed(missed)
      }, 1500)
    }
    const onChange = () => (document.visibilityState === 'visible' ? verify() : void markSeen())
    verify()
    document.addEventListener('visibilitychange', onChange)
    return () => {
      clearTimeout(timer)
      document.removeEventListener('visibilitychange', onChange)
    }
  }, [store])

  useEffect(() => {
    const stop = onNotificationAction((id, action) => {
      ackReminder(id)
      if (action === 'paid') markPaid(id)
      else if (action === 'snooze') snooze(id, 1)
      else setTab('due') // setTab sends it to Calculate when Notes and reminders is switched off; the reminder itself still rang
    })
    return () => void stop.then((f) => f())
  }, [markPaid, snooze, setTab])
}

/** Once at launch, suggests a backup when there is real data and none is saved (at most once per 14 days). */
function useBackupNudge() {
  const store = useAppStore()
  useEffect(() => {
    const s = store.getState()
    const now = Date.now()
    const text = backupNudge(countItems(s), s.settings.lastBackupAt, s.settings.backupNudgedAt, now)
    if (!text) return
    store.setState({ launchNotice: text })
    s.updateSettings({ backupNudgedAt: now })
  }, [store])
}

/**
 * Weekly automatic backup (lib/autoBackup.ts): checked when the app opens and whenever it comes back to the front. Never
 * while the store has a problem: a damaged or unreadable start shows an empty app, and copying that would push a good
 * older copy out of the last three.
 */
function useAutoBackup() {
  const store = useAppStore()
  useEffect(() => {
    let running = false
    const run = async () => {
      const s = store.getState()
      const now = Date.now()
      if (running || s.storageProblem !== null) return
      if (!autoBackupDue({ on: s.settings.autoBackup, items: countItems(s), lastAt: s.settings.lastAutoBackupAt, now })) return
      running = true
      try {
        const r = await saveAutoBackup(autoBackupFilename(new Date(now)), buildBackup(s.snapshot(), new Date(now)), AUTO_PREFIX, AUTO_KEEP)
        if (r === 'saved') store.getState().updateSettings({ lastAutoBackupAt: now })
      } finally {
        running = false
      }
    }
    // After the first paint: the copy is not urgent and the launch should not wait for it.
    const first = setTimeout(() => void run(), 3000)
    const onShow = () => document.visibilityState === 'visible' && void run()
    document.addEventListener('visibilitychange', onShow)
    return () => {
      clearTimeout(first)
      document.removeEventListener('visibilitychange', onShow)
    }
  }, [store])
}

/** Launcher shortcuts (long-press the icon): Add expense, New note, Due. With the app lock on, they open behind the lock. */
function useShortcuts() {
  const store = useAppStore()
  useEffect(() => {
    const stop = onShortcut((s) => store.getState().runShortcut(s))
    return () => void stop.then((f) => f())
  }, [store])
}

/** Settings > Hide Calc in recent apps: kept in step with the phone (also after a restore brings a different choice). */
function useBlankInRecents() {
  const on = useApp((s) => s.settings.blankInRecents)
  useEffect(() => {
    void setBlankInRecents(on)
  }, [on])
}

/**
 * "Capture bank messages": whenever the app opens or comes back to the front, and when capture is switched on, pull what the phone caught
 * into the Inbox. It saves first and only then lets the phone forget the messages (lib/inbox.ts drainQueue). Quiet: no notice, no badge.
 */
function useSmsDrain() {
  const on = useApp((s) => s.settings.smsCapture)
  useEffect(() => {
    if (!on) return
    void drainNow()
    const onShow = () => document.visibilityState === 'visible' && void drainNow()
    document.addEventListener('visibilitychange', onShow)
    return () => document.removeEventListener('visibilitychange', onShow)
  }, [on])
}

/**
 * The Android back button: close a settings or history screen first, then whatever screen has
 * registered a handler (a calculator, a Tools group), then go to the Calculate tab, then leave.
 */
function useHardwareBack() {
  const store = useAppStore()
  useEffect(() => {
    const stop = onHardwareBack(() => {
      const s = store.getState()
      if (s.overlay !== 'none') return s.setOverlay('none')
      if (goBack()) return
      if (s.tab !== 'calculate') return s.setTab('calculate')
      exitApp()
    })
    return () => void stop.then((f) => f())
  }, [store])
}

/**
 * A button you tap should not keep keyboard focus: otherwise the next Enter on a hardware
 * keyboard activates that button again instead of meaning "=". Real clicks have detail >= 1;
 * keyboard activation has detail 0, so a button you tabbed to keeps its focus.
 * Runs in the capture phase, before React's handlers, so a sheet that opens as a result
 * never records the tapped button as the place to return to.
 */
function useBlurAfterPointerClick() {
  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      if (e.detail === 0) return
      const button = (e.target as Element | null)?.closest?.('button')
      if (button && document.activeElement === button) button.blur()
    }
    document.addEventListener('click', onClick, true)
    return () => document.removeEventListener('click', onClick, true)
  }, [])
}

export function App() {
  useSettingsEffects()
  useBlurAfterPointerClick()
  useReminderNotifications()
  useBackupNudge()
  useAutoBackup()
  useRelock()
  useBlankInRecents()
  useShortcuts()
  useSmsDrain()
  useHardwareBack()
  const tab = useApp((s) => s.tab)
  const overlay = useApp((s) => s.overlay)
  const locked = useApp((s) => s.locked)
  const store = useAppStore()

  // While a sheet or the settings screen is open, the page behind it is out of reach
  // of the keyboard and of screen readers.
  const behind = overlay !== 'none' || locked ? ({ inert: '' } as Record<string, string>) : {}

  return (
    <div className="app" data-locked={locked ? '' : undefined}>
      {locked && <LockScreen />}
      <StorageBanner />
      <ErrorBoundary resetKey={tab} onHome={() => { store.getState().setOverlay('none'); store.getState().setTab('calculate') }}>
        <main className="app__body" {...behind}>
          {tab === 'calculate' && <CalculatorScreen />}
          {tab === 'tools' && <ToolsScreen />}
          {tab === 'saved' && <SavedScreen />}
          {tab === 'due' && <DueScreen />}
          {tab === 'budget' && <BudgetScreen />}
        </main>

        {overlay === 'history' && <HistorySheet />}
        {overlay === 'settings' && <SettingsScreen />}
      </ErrorBoundary>

      <div className="app__nav" {...behind}>
        <TabBar />
      </div>
      <SnackBar />
    </div>
  )
}

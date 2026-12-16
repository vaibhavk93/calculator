import { Suspense, useEffect, useState } from 'react'
import { ErrorBoundary } from './components/ErrorBoundary'
import { ScreenWait, lazyWithPreload } from './components/lazyWithPreload'
import { StorageBanner } from './components/StorageBanner'
import { SnackBar } from './components/SnackBar'
import { useApp, useAppStore } from './components/StoreProvider'
import { TabBar } from './components/TabBar'
import { CalculatorScreen } from './features/calculator/CalculatorScreen'
import { HistorySheet } from './features/calculator/HistorySheet'
import { preloadResultSheets } from './features/memory/ResultActions'
import type { Tab } from './store/types'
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
import { applyTheme, themeNoteText } from './lib/theme'
import { backupNudge, countItems } from './lib/backupNudge'
import { AUTO_KEEP, AUTO_PREFIX, autoBackupDue, autoBackupFilename } from './lib/autoBackup'
import { saveAutoBackup } from './lib/backupFile'
import { LockScreen, useRelock } from './features/lock/LockScreen'
import { setBlankInRecents } from './lib/appLock'
import { onShortcut } from './lib/shortcuts'
import { buildBackup } from './store/backup'
import { needsPaidAmount } from './lib/recurring'

/*
 * Everything but the calculator loads after it (docs/rounds/R43-speed.md): the first download holds only what the
 * Calculate tab needs, so the keypad is up sooner. Each screen below is fetched once the phone is idle after launch
 * (usePreloadWhenIdle), so by the time a tab is tapped its code is normally already there and it opens at once.
 */
const ToolsScreen = lazyWithPreload(() => import('./features/tools/ToolsScreen').then((m) => m.ToolsScreen))
const SavedScreen = lazyWithPreload(() => import('./features/memory/SavedScreen').then((m) => m.SavedScreen))
const DueScreen = lazyWithPreload(() => import('./features/memory/DueScreen').then((m) => m.DueScreen))
const BudgetScreen = lazyWithPreload(() => import('./features/budget/BudgetScreen').then((m) => m.BudgetScreen))
const SettingsScreen = lazyWithPreload(() => import('./features/settings/SettingsScreen').then((m) => m.SettingsScreen))

const TAB_SCREENS: Record<Exclude<Tab, 'calculate'>, { preload: () => Promise<unknown> }> = { tools: ToolsScreen, saved: SavedScreen, due: DueScreen, budget: BudgetScreen }

/**
 * main.tsx waits for this before the first paint, so an app set to open on another tab (Settings > Start on) shows that
 * tab straight away instead of an empty page first. For the calculator it waits for nothing.
 */
export function preloadFirstScreen(tab: Tab): Promise<unknown> {
  return tab === 'calculate' ? Promise.resolve() : TAB_SCREENS[tab].preload().catch(() => undefined)
}

/**
 * In the order a person is likely to need them: the calculator's result sheets first, then the tabs, then Settings.
 * History stays in the first download: it is part of the calculator, small, and opened right after launch often enough
 * that a sheet arriving a moment after the tap (and after an Escape meant for it) would be worse than its few KB.
 */
const LATER: (() => Promise<unknown>)[] = [preloadResultSheets, ToolsScreen.preload, BudgetScreen.preload, SavedScreen.preload, DueScreen.preload, SettingsScreen.preload]

/**
 * After launch, fetches the screens that were left out of the first download, one at a time and only while the phone has
 * nothing else to do, so it never competes with the first paint or with typing. A failed fetch is skipped: the screen
 * then loads when it is opened.
 */
function usePreloadWhenIdle() {
  useEffect(() => {
    let stopped = false
    let cancel = () => {}
    // requestIdleCallback is missing on some WebViews (iOS): a short timeout stands in for it.
    const whenIdle = (go: () => void) => {
      if (typeof window.requestIdleCallback === 'function') {
        const h = window.requestIdleCallback(go, { timeout: 2000 })
        cancel = () => window.cancelIdleCallback(h)
      } else {
        const h = window.setTimeout(go, 50)
        cancel = () => window.clearTimeout(h)
      }
    }
    const next = (i: number) => {
      if (stopped || i >= LATER.length) return
      whenIdle(() => void LATER[i]!().catch(() => undefined).finally(() => next(i + 1)))
    }
    // Start once the first paint has settled.
    const start = window.setTimeout(() => next(0), 400)
    return () => {
      stopped = true
      window.clearTimeout(start)
      cancel()
    }
  }, [])
}

/** Keeps the document's colours, and the screen's wake lock, in step with settings. */
function useSettingsEffects() {
  const theme = useApp((s) => s.settings.theme)
  const colorTheme = useApp((s) => s.settings.colorTheme)
  const headerColor = useApp((s) => s.settings.headerColor)
  const keepAwake = useApp((s) => s.settings.keepAwake)

  useEffect(() => {
    void setStatusBar(applyTheme(theme, colorTheme, document, undefined, headerColor) === 'dark')
    if (theme !== 'system') return
    // Follow the phone when it switches between light and dark.
    const mq = window.matchMedia('(prefers-color-scheme: dark)')
    const onChange = () => void setStatusBar(applyTheme(theme, colorTheme, document, undefined, headerColor) === 'dark')
    mq.addEventListener('change', onChange)
    return () => mq.removeEventListener('change', onChange)
  }, [theme, colorTheme, headerColor])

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
  const askPaidAmount = useApp((s) => s.askPaidAmount)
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
      // A bill whose amount varies is never paid with an estimate (gap 6): Due opens its amount page instead.
      if (action === 'paid') {
        if (!needsPaidAmount(store.getState(), id)) markPaid(id)
        else askPaidAmount(id)
      }
      else if (action === 'snooze') snooze(id, 1)
      else setTab('due') // setTab sends it to Calculate when Notes and reminders is switched off; the reminder itself still rang
    })
    return () => void stop.then((f) => f())
  }, [markPaid, snooze, setTab, askPaidAmount, store])
}

/**
 * Once, after the accent picker became colour themes: someone who had picked an accent is told which theme it became. It uses
 * the launch notice; StorageBanner marks it seen (settings.themeNote -> null) once it has actually been on screen, so a launch
 * spent only on the calculator (where the banner waits), in Settings or behind the lock screen does not use it up.
 */
function useThemeNote() {
  const store = useAppStore()
  useEffect(() => {
    const s = store.getState()
    if (s.settings.themeNote && !s.launchNotice) store.setState({ launchNotice: themeNoteText(s.settings.themeNote) })
  }, [store])
}

/** Once at launch, suggests a backup when there is real data and none is saved (at most once per 14 days). */
function useBackupNudge() {
  const store = useAppStore()
  useEffect(() => {
    const s = store.getState()
    if (s.launchNotice) return // one launch notice at a time; the backup reminder waits for the next launch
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

/** Gap 5: bills due today or earlier add their entries whenever the app opens or comes back to the front (store addDueBills). Quiet. */
function useBillAutoAdd() {
  const store = useAppStore()
  useEffect(() => {
    store.getState().addDueBills()
    const onShow = () => document.visibilityState === 'visible' && store.getState().addDueBills()
    document.addEventListener('visibilitychange', onShow)
    return () => document.removeEventListener('visibilitychange', onShow)
  }, [store])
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
  useThemeNote()
  useBackupNudge()
  useAutoBackup()
  useRelock()
  useBlankInRecents()
  useShortcuts()
  useSmsDrain()
  useBillAutoAdd()
  useHardwareBack()
  usePreloadWhenIdle()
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
          <Suspense fallback={<ScreenWait />}>
            {tab === 'calculate' && <CalculatorScreen />}
            {tab === 'tools' && <ToolsScreen />}
            {tab === 'saved' && <SavedScreen />}
            {tab === 'due' && <DueScreen />}
            {tab === 'budget' && <BudgetScreen />}
          </Suspense>
        </main>

        {/* Settings waits on its own, so while it loads the screen behind it is never blanked. */}
        {overlay === 'history' && <HistorySheet />}
        {overlay === 'settings' && <Suspense fallback={null}><SettingsScreen /></Suspense>}
      </ErrorBoundary>

      <div className="app__nav" {...behind}>
        <TabBar />
      </div>
      <SnackBar />
    </div>
  )
}

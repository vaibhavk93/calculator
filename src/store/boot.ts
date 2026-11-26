import type { KeyValueStorage } from '../lib/storage'
import { createAppStore, type AppStore } from './app'
import { loadChecked, savePersisted } from './persistence'

export interface Booted {
  store: AppStore
  /** Writes immediately. Resolves when storage has accepted the data. */
  flush: () => Promise<void>
  /**
   * Like flush, but says whether the data is really on disk: false when storage could not be read this session, when the write failed,
   * or when there was nothing the app is allowed to write. The SMS drain acks the phone's queue only after this says true.
   */
  persist: () => Promise<boolean>
}

const SAVE_DELAY_MS = 250

/**
 * Loads saved data, builds the store, and keeps storage in step with it.
 * Only the persisted slices trigger a write: a snackbar appearing or a panel
 * opening never touches storage.
 */
export async function bootStore(storage: KeyValueStorage): Promise<Booted> {
  const { data: initial, failed } = await loadChecked(storage)
  const store = createAppStore(initial)
  // Never silent: a load that went wrong is shown until it is dealt with (components/StorageBanner).
  if (failed !== 'none') store.setState({ storageProblem: failed })
  // The store emptied old Trash as it started. Save that now, or storage (and the next backup) keeps the purged items until
  // something else changes. Never after a failed load: that rule below protects the real data.
  const s0 = store.getState()
  const purgedAtStart = s0.cards.length !== initial.cards.length || s0.reminders.length !== initial.reminders.length || s0.budget.expenses.length !== initial.budget.expenses.length || s0.portfolio.length !== (initial.portfolio ?? []).length

  const pick = (s: ReturnType<typeof store.getState>) => [s.input, s.history, s.cards, s.reminders, s.memory, s.settings, s.budget, s.portfolio, s.drafts] as const
  let saved = pick(store.getState())
  let timer: ReturnType<typeof setTimeout> | undefined

  // After a failed load the app starts empty. Writing that empty app back would destroy the real data (B-01), so:
  // storage that could not be read is never written this session; a damaged file (already copied aside) is
  // replaced only once the person has actually changed something.
  let changed = false
  const persist = async (): Promise<boolean> => {
    if (failed === 'unreadable' || failed === 'newer' || (failed === 'damaged' && !changed)) return false
    if (timer !== undefined) clearTimeout(timer)
    timer = undefined
    const ok = await savePersisted(storage, store.getState().snapshot())
    // A refused write is shown, and the notice goes as soon as a later write succeeds. After a damaged load, the first good write
    // means the person's new data is safe, but the damaged copy is still worth knowing about, so that notice stays until dismissed.
    const problem = store.getState().storageProblem
    if (!ok && problem !== 'save-failed') store.setState({ storageProblem: 'save-failed' })
    else if (ok && problem === 'save-failed') store.setState({ storageProblem: null })
    return ok
  }
  const flush = async () => void (await persist())

  store.subscribe((s) => {
    const now = pick(s)
    if (now.every((v, i) => v === saved[i])) return
    saved = now
    changed = true
    if (timer !== undefined) clearTimeout(timer)
    timer = setTimeout(() => void flush(), SAVE_DELAY_MS)
  })

  if (purgedAtStart && failed === 'none') timer = setTimeout(() => void flush(), SAVE_DELAY_MS)

  // Don't lose the last 250ms if the app is backgrounded or closed: write what is still WAITING (or a write that was
  // refused, to try again). Not everything every time: a second browser window that changed nothing used to write its
  // old copy over the first window's changes when it was reloaded or closed (e2e SH-R03, 2026-11-26).
  // Coming back to the front empties Trash that aged while the app stayed open (the subscriber above saves it).
  const flushPending = () => {
    if (timer !== undefined || store.getState().storageProblem === 'save-failed') void flush()
  }
  if (typeof document !== 'undefined') {
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'hidden') flushPending()
      else store.getState().purgeTrash()
    })
    window.addEventListener('pagehide', flushPending)
  }

  return { store, flush, persist }
}

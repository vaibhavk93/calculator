import { useEffect, useRef, useState } from 'react'
import { useApp, useAppStore } from '../../components/StoreProvider'
import { relockDue, unlock } from '../../lib/appLock'

/**
 * Settings > Lock Calc (EVOLUTION-PLAN Q4). Covers the whole app until the phone's own fingerprint/face/screen-lock prompt
 * says it is the owner. The app underneath keeps its state (a half-typed form survives); it is hidden and out of reach.
 * If the phone has no screen lock any more, there is nothing to check against: Calc opens and says so.
 */
export function LockScreen() {
  const store = useAppStore()
  const [note, setNote] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const asked = useRef(false)

  const tryUnlock = async () => {
    if (busy) return
    setBusy(true)
    const r = await unlock()
    setBusy(false)
    if (r === 'ok') return store.setState({ locked: false })
    if (r === 'no-lock') {
      store.setState({ locked: false })
      store.getState().toast("This phone has no screen lock, so Calc can't be locked. Set one in the phone's settings.")
      return
    }
    setNote(r === 'error' ? "Couldn't open the phone's lock prompt. Tap Unlock to try again." : 'Not unlocked. Tap Unlock to try again.')
  }

  // Ask straight away once; after a cancel, only when Unlock is tapped.
  useEffect(() => {
    if (asked.current) return
    asked.current = true
    void tryUnlock()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  return (
    <div className="lock" data-keep-live role="dialog" aria-modal="true" aria-labelledby="lock-title">
      <h1 id="lock-title" className="lock__title">Calc is locked</h1>
      <p className="lock__text">Use your fingerprint, face or screen lock to open it.</p>
      <button type="button" className="btn btn--primary lock__btn" disabled={busy} onClick={() => void tryUnlock()}>
        Unlock
      </button>
      {note && <p className="lock__text" role="status">{note}</p>}
    </div>
  )
}

/** Keeps the lock in step: locks again after RELOCK_AFTER_MS in the background. */
export function useRelock() {
  const store = useAppStore()
  const on = useApp((s) => s.settings.appLock)
  useEffect(() => {
    if (!on) return
    let hiddenAt: number | null = null
    const onChange = () => {
      if (document.visibilityState === 'hidden') {
        if (!store.getState().locked) hiddenAt = Date.now()
        return
      }
      if (relockDue(hiddenAt, Date.now())) store.setState({ locked: true })
      hiddenAt = null
    }
    document.addEventListener('visibilitychange', onChange)
    return () => document.removeEventListener('visibilitychange', onChange)
  }, [on, store])
}

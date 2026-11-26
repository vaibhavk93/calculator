import { useEffect } from 'react'
import { themeNoteText } from '../lib/theme'
import { Icon } from './Icon'
import { useApp, useAppStore } from './StoreProvider'

/**
 * Says so when the app's own storage let the person down. Without it, a failed load opened an empty app with no word
 * (and, when storage could not be read, nothing typed that session was kept), and a refused save was silently dropped.
 * Plain words, at the top of every screen, until it is dealt with. Only the damaged-data notice can be closed: the other two
 * describe something still going on.
 */
const TEXT = {
  unreadable: "Calc couldn't open your saved data, so it started empty. Your data has not been changed. Close Calc fully and open it again. Anything you add now won't be kept.",
  damaged: "Your saved data couldn't be read, so Calc started empty. A copy of it is kept on this phone. If you have a backup, restore it in Settings > Backup and export.",
  'save-failed': "Calc couldn't save your last change. The phone may be out of space. Free some space; Calc tries again with your next change.",
  newer: "Your data was saved by a newer version of Calc, so this version only shows it: nothing you change now is kept. Update Calc to carry on.",
} as const

export function StorageBanner() {
  const problem = useApp((s) => s.storageProblem)
  const launch = useApp((s) => s.launchNotice)
  // Only where it can really be seen. Not on Calculate: the keypad and the answer need the whole screen there (at 200% font
  // the line would push the answer out of view), and that includes History opened over it. Not under Settings (an opaque
  // full screen over this line) or the lock screen. It waits, unclosed, for the first tab other than Calculate with nothing
  // over it.
  const inView = useApp((s) => s.tab !== 'calculate' && s.overlay === 'none' && !s.locked)
  const store = useAppStore()
  const themeNote = useApp((s) => s.settings.themeNote)
  const showLaunch = !problem && launch !== null && inView
  // The one-time theme note counts as seen once it has been on screen (App.tsx useThemeNote), so only when inView.
  useEffect(() => {
    if (showLaunch && themeNote && launch === themeNoteText(themeNote)) store.getState().updateSettings({ themeNote: null })
  }, [showLaunch, themeNote, launch, store])
  // The backup reminder uses the same place: in the page flow, so it pushes content down instead of covering it.
  if (showLaunch) {
    return (
      <div className="storage-banner" role="status">
        <p className="storage-banner__text">{launch}</p>
        <button type="button" className="icon-btn" aria-label="Close this notice" title="Close this notice" onClick={() => store.setState({ launchNotice: null })}>
          <Icon name="close" size={20} />
        </button>
      </div>
    )
  }
  if (!problem) return null
  return (
    <div className="storage-banner" role="alert">
      <p className="storage-banner__text">{TEXT[problem]}</p>
      {problem === 'damaged' && (
        <button type="button" className="icon-btn" aria-label="Close this notice" title="Close this notice" onClick={() => store.setState({ storageProblem: null })}>
          <Icon name="close" size={20} />
        </button>
      )}
    </div>
  )
}

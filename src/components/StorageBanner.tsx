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
} as const

export function StorageBanner() {
  const problem = useApp((s) => s.storageProblem)
  const store = useAppStore()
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

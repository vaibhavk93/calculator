import { useCallback, useState, type ReactNode } from 'react'
import { copyText } from '../lib/device'
import { Icon } from './Icon'
import { Sheet } from './Sheet'
import { useApp } from './StoreProvider'

/** Thousands commas out: "1,50,000.50" becomes "150000.50". Only commas between digits go. */
export const stripCommas = (text: string) => text.replace(/(\d),(?=\d)/g, '$1')

interface Pending {
  withCommas: string
  without: string
}

/**
 * Copy a number, honouring Settings, "Copying numbers": with commas, without, or ask each time.
 * Asking shows both versions, so the choice is a tap on the text you want. When the two are the
 * same (no commas to argue about) it just copies.
 * Returns `copy` and the `sheet` to render once somewhere in the screen.
 * `say` is where "Copied" is shown. The default, the store's notice, is drawn only by the calculator's display, so a
 * screen elsewhere (a tool's Copy) must pass its own: before 2026-11-25 a tool's Copy said nothing, even on failure.
 */
export function useCopyAs(say?: (text: string, tone: 'info' | 'error') => void): { copy: (withCommas: string, without?: string) => Promise<void>; sheet: ReactNode } {
  const format = useApp((s) => s.settings.copyFormat)
  const showNotice = useApp((s) => s.showNotice)
  const updateSettings = useApp((s) => s.updateSettings)
  const [remember, setRemember] = useState(false)
  const [pending, setPending] = useState<Pending | null>(null)
  const tell = say ?? showNotice

  const write = useCallback(
    async (text: string) => {
      const ok = await copyText(text)
      tell(ok ? 'Copied' : "Couldn't copy. Long-press the number instead.", ok ? 'info' : 'error')
    },
    [tell],
  )

  const copy = useCallback(
    async (withCommas: string, without = stripCommas(withCommas)) => {
      if (withCommas === without || format === 'without') return write(without)
      if (format === 'with') return write(withCommas)
      setPending({ withCommas, without })
    },
    [format, write],
  )

  const pick = (text: string, choice: 'with' | 'without') => {
    setPending(null)
    if (remember) updateSettings({ copyFormat: choice })
    void write(text)
  }

  const sheet = pending && (
    <Sheet title="Copy as" onClose={() => setPending(null)}>
      <div className="copyas" role="group" aria-label="Copy as">
        <button type="button" className="copyas__opt" onClick={() => pick(pending.withCommas, 'with')}>
          <span className="copyas__text">
            <span className="copyas__name">With commas</span>
            <span className="copyas__sample">{pending.withCommas}</span>
          </span>
          <Icon name="copy" size={18} />
        </button>
        <button type="button" className="copyas__opt" onClick={() => pick(pending.without, 'without')}>
          <span className="copyas__text">
            <span className="copyas__name">Without commas</span>
            <span className="copyas__sample">{pending.without}</span>
          </span>
          <Icon name="copy" size={18} />
        </button>
        <label className="copyas__remember">
          <span>Use this choice every time</span>
          <button type="button" role="switch" aria-checked={remember} aria-label="Use this choice every time" className="toggle" onClick={() => setRemember(!remember)} />
        </label>
      </div>
    </Sheet>
  )

  return { copy, sheet }
}

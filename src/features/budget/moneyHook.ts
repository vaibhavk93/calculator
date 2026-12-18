import { useApp } from '../../components/StoreProvider'
import type { Dec } from '../../engine'
import { formatCell } from '../../lib/toolFormat'

/** Money as the person set it up to read (number system, decimals). Lives here so a form and a screen can share it without importing each other. */
export function useMoney() {
  const system = useApp((s) => s.settings.numberSystem)
  const decimals = useApp((s) => s.settings.decimals)
  return (v: Dec) => formatCell(v, 'money', { system, decimals })
}

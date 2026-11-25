import type { SavedCard } from '../../lib/memory'
import type { ToolSpec } from '../../lib/tool'
import { guardSpec } from '../../lib/toolGuard'
import { TOOLS as everyday } from './everyday'
import { TOOLS as gold } from './gold'
import { TOOLS as invest } from './invest'
import { TOOLS as loans } from './loans'
import { TOOLS as metrics } from './metrics'
import { TOOLS as planning } from './planning'
import { TOOLS as savings } from './savings'
import { TOOLS as tax } from './tax'

/**
 * Every calculator the Tools tab lists. One file per module; add a spec there, not here. Each is wrapped by `guardSpec`
 * (lib/toolGuard.ts): a box holding text that isn't a number ("12abc", "0x10") is named in the same words everywhere, and
 * money past ₹100 lakh crore is an error, not "₹6.67E+30".
 */
export const ALL_TOOLS: ToolSpec[] = [...everyday, ...gold, ...loans, ...invest, ...savings, ...tax, ...metrics, ...planning].map(guardSpec)

/**
 * Does this card's amount count as money due (Due's 30-day total)? Notes, lists and tasks: yes, the person typed or built
 * that amount. A calculator card: only when that calculator's headline is a payment (`heroIsPayment`). A calculator that no
 * longer exists: no.
 */
export function cardAmountIsPayment(card: Pick<SavedCard, 'kind' | 'toolId'>): boolean {
  if (card.kind !== 'tool' || card.toolId === null) return true
  return ALL_TOOLS.find((t) => t.id === card.toolId)?.heroIsPayment === true
}

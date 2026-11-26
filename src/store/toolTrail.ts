import type { Values } from '../lib/tool'

/**
 * Back after a hand-off: a number sent from one screen to another returns, on Back, to the screen it came from.
 * Owner decision 2026-11-26 (docs/FORMS-AND-SHEETS.md section 6): a hand-off is a stack, like Android back elsewhere.
 *
 * Two hand-offs open another screen with a value:
 * - "Use in another tool" (Tools: calculator A opens calculator B with one box filled). The trail lives in `ToolsNav`.
 * - "Add to a list" (a calculator, the Calculate tab or a saved calculator in Notes opens the list in Notes). Where it
 *   came from rides along with `openCard` as a `CardFrom`.
 */

/** One calculator a "Use in" chain came through, and how far down it was scrolled. */
export interface ToolReturn {
  tool: string
  scroll: number
}

/** Where the user is inside the Tools tab. Lives in the store so the tab bar and the Android back button can pop it. */
export interface ToolsNav {
  /** A group id from the Tools list, or null at the top. */
  category: string | null
  /** A ToolSpec id, or null when no calculator is open. */
  tool: string | null
  /** Whether the scientific calculator is open. */
  scientific: boolean
  /** The calculators a "Use in another tool" chain came through, oldest first. Back on `tool` returns to the last one. */
  from: ToolReturn[]
  /** How far down `tool` was scrolled when it last left the page: put back when it shows again (Back, or the tab comes back). */
  scroll: number
}

export const TOOLS_HOME: ToolsNav = { category: null, tool: null, scientific: false, from: [], scroll: 0 }

/**
 * "Use in another tool": opens `target` and remembers the open calculator (scrolled `scroll` down) to come back to.
 * A target already in the chain is not opened twice: the chain goes back to it (A > B > A is just A again), so one
 * calculator never shows two different sets of inputs on the way back. With no calculator open it is a plain open.
 */
export function handOffTool(nav: ToolsNav, target: string, scroll: number): ToolsNav {
  if (nav.tool === null) return { ...nav, tool: target, from: [], scroll: 0 }
  const trail = [...nav.from, { tool: nav.tool, scroll }]
  const seen = trail.findIndex((r) => r.tool === target)
  if (seen !== -1) return { ...nav, tool: target, from: trail.slice(0, seen), scroll: trail[seen]!.scroll }
  return { ...nav, tool: target, from: trail, scroll: 0 }
}

/** Back on the open calculator: the one the number came from, where it was scrolled to; at the end of the chain, the list. */
export function closeTool(nav: ToolsNav): ToolsNav {
  const last = nav.from[nav.from.length - 1]
  if (!last) return { ...nav, tool: null, from: [], scroll: 0 }
  return { ...nav, tool: last.tool, from: nav.from.slice(0, -1), scroll: last.scroll }
}

/** A saved calculator to open again, with what was typed in it and how far down it was. */
export interface CardReturn {
  card: string
  inputs: Values
  scroll: number
}

/**
 * Where Back goes from a list that "Add to a list" opened: the tab the number came from (its calculator is still open
 * there, inputs in the draft), or, from a saved calculator, that saved calculator with what was typed in it, on the tab
 * it was opened in: Notes, or Due (a reminder's calculator opens in Due, and Back returns there, not to Notes).
 */
export type CardFrom = { tab: 'calculate' | 'tools' } | ({ tab: 'saved' | 'due' } & CardReturn)

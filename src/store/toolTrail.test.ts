import { describe, expect, it } from 'vitest'
import { createAppStore } from './app'
import { defaultPersisted } from './persistence'
import { TOOLS_HOME, closeTool, handOffTool } from './toolTrail'

// Owner decision 2026-11-26: Back from a "Use in another tool" target returns to the calculator the number came from,
// as a stack. Before, one Back from the target went to the Tools list (R43 triage, e2e T-100).

const make = () => createAppStore(defaultPersisted(), { now: () => 1, newId: () => 'x' })

describe('the "Use in" trail (pure)', () => {
  const open = (tool: string) => ({ ...TOOLS_HOME, tool })

  it('a hand-off remembers the calculator it came from and how far down it was', () => {
    const b = handOffTool(open('emi'), 'emergency', 420)
    expect(b).toMatchObject({ tool: 'emergency', from: [{ tool: 'emi', scroll: 420 }], scroll: 0 })
    expect(closeTool(b)).toMatchObject({ tool: 'emi', from: [], scroll: 420 })
  })

  it('a chain unwinds one step per Back: A > B > C, Back to B, Back to A, Back to the list', () => {
    const c = handOffTool(handOffTool(open('a'), 'b', 10), 'c', 20)
    const b = closeTool(c)
    expect(b).toMatchObject({ tool: 'b', scroll: 20, from: [{ tool: 'a', scroll: 10 }] })
    const a = closeTool(b)
    expect(a).toMatchObject({ tool: 'a', scroll: 10, from: [] })
    expect(closeTool(a)).toEqual(TOOLS_HOME)
  })

  it('Back at the end of the chain keeps the group the first calculator was opened from', () => {
    const fromGroup = { ...TOOLS_HOME, category: 'loans', tool: 'emi' }
    expect(closeTool(closeTool(handOffTool(fromGroup, 'sip', 0)))).toEqual({ ...TOOLS_HOME, category: 'loans' })
  })

  it('a calculator already in the chain is gone back to, never opened twice (A > B > A is A, Back to the list)', () => {
    const again = handOffTool(handOffTool(open('a'), 'b', 10), 'a', 99)
    expect(again).toMatchObject({ tool: 'a', from: [], scroll: 10 })
    expect(closeTool(again).tool).toBeNull()
    // Deeper: A > B > C > B is B with A under it.
    const deep = handOffTool(handOffTool(handOffTool(open('a'), 'b', 1), 'c', 2), 'b', 3)
    expect(deep).toMatchObject({ tool: 'b', from: [{ tool: 'a', scroll: 1 }], scroll: 2 })
  })

  it('with nothing open a hand-off is a plain open', () => {
    expect(handOffTool(TOOLS_HOME, 'emi', 50)).toEqual({ ...TOOLS_HOME, tool: 'emi' })
  })
})

describe('the "Use in" trail in the store', () => {
  it('closeTool walks the chain back, the same action the on-screen Back and Android back call', () => {
    const s = make()
    s.getState().setTab('tools')
    s.getState().setNav({ tool: 'emi' })
    s.getState().handOffTool('emergency', 300)
    s.getState().handOffTool('sip', 0)
    s.getState().closeTool()
    expect(s.getState().nav).toMatchObject({ tool: 'emergency' })
    s.getState().closeTool()
    expect(s.getState().nav).toMatchObject({ tool: 'emi', scroll: 300 })
    s.getState().closeTool()
    expect(s.getState().nav.tool).toBeNull()
  })

  it('tapping the Tools tab while on it drops the chain and goes to the top (tabTap rule)', () => {
    const s = make()
    s.getState().setTab('tools')
    s.getState().setNav({ tool: 'emi' })
    s.getState().handOffTool('emergency', 300)
    s.getState().setTab('tools')
    expect(s.getState().nav).toEqual(TOOLS_HOME)
  })

  it('another tab and back keeps the chain: Back still returns to where the number came from', () => {
    const s = make()
    s.getState().setTab('tools')
    s.getState().setNav({ tool: 'emi' })
    s.getState().handOffTool('emergency', 0)
    s.getState().setTab('saved')
    s.getState().setTab('tools')
    s.getState().closeTool()
    expect(s.getState().nav.tool).toBe('emi')
  })

  it('opening a calculator from the list starts a fresh chain at the top', () => {
    const s = make()
    s.getState().setNav({ tool: 'emi' })
    s.getState().handOffTool('emergency', 0)
    s.getState().setNav({ scroll: 250 })
    s.getState().setNav({ tool: 'gst' })
    expect(s.getState().nav).toMatchObject({ tool: 'gst', from: [], scroll: 0 })
  })
})

describe('"Add to a list" remembers where it came from', () => {
  it('showCard carries the return point to the Notes tab; clearing it clears both', () => {
    const s = make()
    s.getState().showCard('list-1', { tab: 'calculate' })
    expect(s.getState()).toMatchObject({ tab: 'saved', openCard: 'list-1', openCardFrom: { tab: 'calculate' } })
    s.getState().showCard(null)
    expect(s.getState()).toMatchObject({ openCard: null, openCardFrom: null })
    s.getState().showCard('list-1')
    expect(s.getState().openCardFrom).toBeNull()
  })

  it('showDueCard opens Due with the saved calculator as typed; with Notes and reminders off it goes to Calculate', () => {
    const s = make()
    const r = { card: 'c1', inputs: { principal: '777777' }, scroll: 120 }
    s.getState().showDueCard(r)
    expect(s.getState()).toMatchObject({ tab: 'due', dueCard: r })
    s.getState().showDueCard(null)
    expect(s.getState().dueCard).toBeNull()
    s.getState().updateSettings({ modules: { budget: true, notes: false } })
    s.getState().showDueCard(r)
    expect(s.getState()).toMatchObject({ tab: 'calculate', dueCard: null })
  })
})

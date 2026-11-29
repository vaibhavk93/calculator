// @vitest-environment jsdom
import { act } from 'react'
import { createRoot } from 'react-dom/client'
import { afterEach, describe, expect, it } from 'vitest'
import { StoreProvider, useApp } from '../../components/StoreProvider'
import { goBack } from '../../lib/backStack'
import { createAppStore, type AppStore } from '../../store/app'
import { defaultPersisted } from '../../store/persistence'
import { DueScreen } from '../memory/DueScreen'
import { SavedScreen } from '../memory/SavedScreen'
import { ToolsScreen } from './ToolsScreen'

// Owner decision 2026-11-26: Back after a hand-off returns to the screen the number came from, and the visible Back and
// the Android back (the backStack) do the same thing. Before, Back on a "Use in" target went to the Tools list and Back
// on a list that "Add to a list" opened went to the Notes list.

;(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true

let root: ReturnType<typeof createRoot> | null = null
let host: HTMLElement | null = null
afterEach(() => {
  act(() => root?.unmount())
  host?.remove()
  root = null
})

const makeStore = () => createAppStore(defaultPersisted(), { now: () => 1, newId: (() => { let n = 0; return () => `id${++n}` })() })
const mount = (store: AppStore, el: React.ReactElement) => {
  host = document.createElement('div')
  host.className = 'app'
  document.body.appendChild(host)
  root = createRoot(host)
  act(() => root!.render(<StoreProvider store={store}>{el}</StoreProvider>))
}
// The top screen's name: a calculator's heading, or a list's editable name box.
const title = () => [...document.querySelectorAll('.screen .screen__title, .screen .screen__title-input')].map((e) => (e instanceof HTMLInputElement ? e.value : e.textContent)).pop() ?? null
const input = (id: string) => (document.querySelector(`#f-${id}`) as HTMLInputElement | null)?.value
const clickBack = () => act(() => (document.querySelector('.screen:last-of-type [aria-label="Back"]') as HTMLButtonElement).click())
const androidBack = () => act(() => void goBack())
/** Types into a calculator box the way a user does (React listens for the native input event). */
const type = (id: string, text: string) =>
  act(() => {
    const el = document.querySelector(`#f-${id}`) as HTMLInputElement
    Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!.call(el, text)
    el.dispatchEvent(new Event('input', { bubbles: true }))
  })
/** Clicks the last visible button whose label or text is `name` (sheets stack on top, so the last is the live one). */
const press = (name: string) =>
  act(() => {
    const all = [...document.querySelectorAll('button')].filter((b) => b.getAttribute('aria-label') === name || b.textContent?.trim() === name)
    ;(all.pop() as HTMLButtonElement).click()
  })
/** The tabs that take part in a hand-off, as App renders them: only the current one is mounted. */
function Tabs() {
  const tab = useApp((s) => s.tab)
  return tab === 'tools' ? <ToolsScreen /> : tab === 'saved' ? <SavedScreen /> : tab === 'due' ? <DueScreen /> : null
}

/** EMI open with a typed principal, then "Use in another tool" into Emergency fund, then on into a third calculator. */
function chain(store: AppStore) {
  const s = store.getState()
  s.setTab('tools')
  s.setNav({ tool: 'emi' })
  s.setDraft('emi', { principal: '1234567' })
}

describe('Back from a "Use in another tool" target', () => {
  for (const [name, back] of [['the visible Back', clickBack], ['the Android back', androidBack]] as const) {
    it(`${name} returns to the calculator the number came from, as typed, then to the list`, () => {
      const store = makeStore()
      chain(store)
      mount(store, <ToolsScreen />)
      expect(title()).toBe('Loan EMI')
      act(() => store.getState().handOffTool('emergency-fund', 0))
      expect(title()).toBe('Emergency fund')
      back()
      expect(title()).toBe('Loan EMI')
      expect(input('principal')).toBe('12,34,567')
      back()
      expect(store.getState().nav.tool).toBeNull()
      expect(document.querySelector('.screen')).toBeNull()
    })
  }

  it('a chain of three unwinds one step per Back, mixing both backs', () => {
    const store = makeStore()
    chain(store)
    mount(store, <ToolsScreen />)
    act(() => store.getState().handOffTool('emergency-fund', 0))
    act(() => store.getState().handOffTool('sip', 0))
    androidBack()
    expect(title()).toBe('Emergency fund')
    clickBack()
    expect(title()).toBe('Loan EMI')
    androidBack()
    expect(document.querySelector('.screen')).toBeNull()
  })
})

// Review finding (R44): ToolsScreen unmounts when its tab is left. Mounting again with a group AND a calculator open, the
// calculator's own back handler (a child effect) used to register before the group's (the parent's), so the group's sat
// on top: the first Android back closed the group hidden under the calculator, nothing visible changed, and the way back
// to the group was lost. The visible Back on the calculator goes to the group (closeTool keeps `category`).
describe('Tools mounted again with a calculator open from a group (the tab came back)', () => {
  it('the Android back goes to the group, as the visible Back does, then home', () => {
    const store = makeStore()
    store.getState().setTab('tools')
    store.getState().setNav({ category: 'loans' })
    store.getState().setNav({ tool: 'emi' })
    mount(store, <ToolsScreen />)
    expect(title()).toBe('Loan EMI')
    androidBack()
    expect(store.getState().nav).toMatchObject({ category: 'loans', tool: null })
    expect(title()).toBe('Loans and EMI')
    androidBack()
    expect(store.getState().nav).toMatchObject({ category: null, tool: null })
    expect(document.querySelector('.screen')).toBeNull()
  })

  it('a "Use in" chain from a group unwinds to the group, not home', () => {
    const store = makeStore()
    store.getState().setTab('tools')
    store.getState().setNav({ category: 'loans' })
    store.getState().setNav({ tool: 'emi' })
    store.getState().handOffTool('sip', 0)
    mount(store, <ToolsScreen />)
    expect(title()).toBe('SIP: regular investing')
    androidBack()
    expect(title()).toBe('Loan EMI')
    expect(store.getState().nav.category).toBe('loans')
    androidBack()
    expect(title()).toBe('Loans and EMI')
  })

  it('"Add to a list" from a calculator in a group: Back from the list, then back again, lands on the group', () => {
    const store = makeStore()
    store.getState().setTab('tools')
    store.getState().setNav({ category: 'loans' })
    store.getState().setNav({ tool: 'emi' })
    mount(store, <Tabs />)
    press('More')
    press('Add to a list')
    press('Add to list')
    expect(store.getState().tab).toBe('saved')
    androidBack()
    expect(store.getState().tab).toBe('tools')
    expect(title()).toBe('Loan EMI')
    androidBack()
    expect(title()).toBe('Loans and EMI')
  })
})

describe('Back from a list that "Add to a list" opened', () => {
  for (const [name, back] of [['the visible Back', clickBack], ['the Android back', androidBack]] as const) {
    it(`${name} goes to the tab the number came from, not the Notes list`, () => {
      const store = makeStore()
      const id = store.getState().addToList({ title: 'Split' }, '500')!
      act(() => store.getState().showCard(id, { tab: 'tools' }))
      mount(store, <SavedScreen />)
      expect(title()).toBe('Split')
      back()
      expect(store.getState().tab).toBe('tools')
    })
  }

  it('from a saved calculator in Notes, Back opens that calculator again with what was typed in it', () => {
    const store = makeStore()
    const s = store.getState()
    const saved = s.saveCard({ title: 'My loan', kind: 'tool', toolId: 'emi', inputs: { principal: '500000' }, summary: '', amount: null, amountFmt: 'money', lines: [] })!
    const list = s.addToList({ title: 'Split' }, '500')!
    act(() => store.getState().showCard(list, { tab: 'saved', card: saved, inputs: { principal: '777777' }, scroll: 0 }))
    mount(store, <SavedScreen />)
    expect(title()).toBe('Split')
    androidBack()
    expect(store.getState().tab).toBe('saved')
    expect(title()).toBe('My loan')
    expect(input('principal')).toBe('7,77,777') // as typed, not the saved 5,00,000
    clickBack()
    expect(document.querySelector('.screen')).toBeNull() // and then the Notes list, as before
  })

  it('opened from the Notes list (no hand-off), Back still goes to the Notes list', () => {
    const store = makeStore()
    const id = store.getState().addToList({ title: 'Split' }, '500')!
    act(() => store.getState().showCard(id))
    mount(store, <SavedScreen />)
    clickBack()
    expect(store.getState().tab).toBe('saved')
    expect(document.querySelector('.screen')).toBeNull()
  })

  // Review finding (R44): a saved calculator opened from the Due tab is the same CardView as in Notes, and its hand-off
  // used to say "from Notes", so Back opened it inside Notes (a screen the user never visited) and never returned to Due.
  for (const [name, back] of [['the visible Back', clickBack], ['the Android back', androidBack]] as const) {
    it(`a saved calculator opened from Due: ${name} returns to Due with it open as typed, then the Due list`, () => {
      const store = makeStore()
      const s = store.getState()
      s.saveCard(
        { title: 'My loan', kind: 'tool', toolId: 'emi', inputs: { principal: '500000' }, summary: '', amount: '10000', amountFmt: 'money', lines: [] },
        { dueAt: Date.now() + 2 * 86_400_000, repeat: 'monthly', leadDays: 0 },
      )
      s.setTab('due')
      mount(store, <Tabs />)
      act(() => (document.querySelector('.due__main') as HTMLButtonElement).click()) // the reminder row
      expect(title()).toBe('My loan')
      type('principal', '777777')
      press('More')
      press('Add to a list')
      press('Add to list')
      expect(store.getState().tab).toBe('saved')
      back()
      expect(store.getState().tab).toBe('due')
      expect(title()).toBe('My loan')
      expect(input('principal')).toBe('7,77,777')
      back()
      expect(store.getState().tab).toBe('due')
      expect(document.querySelector('.screen')).toBeNull()
    })
  }
})

describe('The "Saved to Notes" snackbar View link', () => {
  it('opens the saved item, and Back returns to the calculator it was saved from', () => {
    const store = makeStore()
    store.getState().setTab('tools')
    store.getState().setNav({ category: 'loans' })
    store.getState().setNav({ tool: 'emi' })
    mount(store, <Tabs />)
    press('Save')
    press('Save') // the sheet's footer button
    press('Update') // saved once: the screen now offers Update, whose snackbar says Updated in Notes with View
    press('Update')
    const snack = store.getState().snack
    expect(snack?.link?.label).toBe('View')
    act(() => snack!.link!.run())
    expect(store.getState().tab).toBe('saved')
    expect(document.querySelector('.screen')).not.toBeNull() // the item itself is open, not just the Notes list
    androidBack()
    expect(store.getState().tab).toBe('tools')
    expect(title()).toBe('Loan EMI')
  })
})

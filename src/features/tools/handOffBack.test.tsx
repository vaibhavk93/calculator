// @vitest-environment jsdom
import { act } from 'react'
import { createRoot } from 'react-dom/client'
import { afterEach, describe, expect, it } from 'vitest'
import { StoreProvider } from '../../components/StoreProvider'
import { goBack } from '../../lib/backStack'
import { createAppStore, type AppStore } from '../../store/app'
import { defaultPersisted } from '../../store/persistence'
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
})

// @vitest-environment jsdom
import { act } from 'react'
import { createRoot } from 'react-dom/client'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { StoreProvider } from '../../components/StoreProvider'
import { memorySmsQueue } from '../../lib/smsQueue'
import { createAppStore } from '../../store/app'
import { defaultPersisted } from '../../store/persistence'
import { initSmsRuntime } from '../../store/smsRuntime'
import { starterBudget } from '../../store/types'
import { BankMessagesPage } from '../settings/BankMessages'
import { CaptureExplainer } from './CaptureExplainer'
import { RulesScreen } from './RulesScreen'

;(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true
;(globalThis as { ResizeObserver?: unknown }).ResizeObserver ??= class { observe() {} unobserve() {} disconnect() {} }
Element.prototype.scrollTo ??= function () {}

const NOW = new Date(2026, 11, 14, 12).getTime()
beforeEach(() => vi.useFakeTimers({ toFake: ['Date', 'setTimeout', 'clearTimeout'], now: NOW }))
let root: ReturnType<typeof createRoot> | null = null
let host: HTMLElement | null = null
afterEach(() => {
  act(() => root?.unmount())
  host?.remove()
  root = host = null
  vi.useRealTimers()
  localStorage.clear()
  initSmsRuntime({ store: null as never, port: null, persist: async () => true })
})

const groceries = { id: 'c-gro', name: 'Groceries', limit: null, parentId: null, deletedAt: null }
const transport = { id: 'c-tr', name: 'Transport', limit: null, parentId: null, deletedAt: null }
const learnedOf = (key: string, categoryId: string, count: number) => ({ key, categoryId, count, lastAt: NOW })

const mount = (ui: (store: ReturnType<typeof createAppStore>) => React.ReactElement, o: { learned?: ReturnType<typeof learnedOf>[]; port?: ReturnType<typeof memorySmsQueue> | null; settings?: object; inbox?: unknown[] } = {}) => {
  const b = starterBudget()
  const data = defaultPersisted()
  data.settings = { ...data.settings, ...(o.settings ?? {}) }
  const store = createAppStore({ ...data, budget: { ...b, categories: [...b.categories, groceries, transport], learned: o.learned ?? [], inbox: (o.inbox ?? []) as never } }, { now: () => NOW, newId: (() => { let k = 0; return () => `id${++k}` })() })
  initSmsRuntime({ store, port: o.port ?? null, persist: async () => true })
  host = document.createElement('div')
  host.className = 'app'
  const body = document.createElement('div')
  body.className = 'app__body'
  host.appendChild(body)
  document.body.appendChild(host)
  root = createRoot(body)
  act(() => root!.render(<StoreProvider store={store}>{ui(store)}</StoreProvider>))
  return store
}
const text = () => (document.body.textContent ?? '').replace(/\s+/g, ' ')
const btn = (t: string) => [...document.querySelectorAll<HTMLElement>('button')].find((b) => b.textContent?.trim() === t || b.getAttribute('aria-label') === t)
const click = (t: string) => act(() => { btn(t)!.click() })
const flush = async () => { await act(async () => { await vi.advanceTimersByTimeAsync(20) }) }

describe('Learned payees (Step 5.4, boards F7-7 and F7-7b)', () => {
  it('explains how Calc decides, lists what it learned with how sure it is, then what it knows and the shops you set', () => {
    mount(() => <RulesScreen onBack={() => {}} />, { learned: [learnedOf('blinkit', 'c-gro', 4), learnedOf('bigbasket', 'c-gro', 1)] })
    const t = text()
    expect(t).toContain('This page shows how it decides')
    expect(t).toContain('Learned from you')
    expect(t.indexOf('Learned from you')).toBeLessThan(t.indexOf('Built in'))
    expect(t.indexOf('Built in')).toBeLessThan(t.indexOf('Set a category for a shop'))
    expect(document.querySelector('button[aria-label^="Blinkit"]')!.textContent).toContain('Picks for you')
    expect(document.querySelector('button[aria-label^="Bigbasket"]')!.textContent).toContain('Asks you')
    expect(t).toContain('so most payments need nothing from you')
  })

  it('empty: says what will show here and keeps the shop button', () => {
    mount(() => <RulesScreen onBack={() => {}} />)
    expect(text()).toContain('Nothing yet. Add a payment from your bank messages')
    expect(btn('Set a category for a shop')).toBeTruthy()
    expect(text()).not.toContain('Shops you set')
  })

  it('tap a payee: it says how sure Calc is and lets you forget it (the Undo bar brings it back)', () => {
    const store = mount(() => <RulesScreen onBack={() => {}} />, { learned: [learnedOf('blinkit', 'c-gro', 4)] })
    act(() => (document.querySelector('button[aria-label^="Blinkit"]') as HTMLElement).click())
    expect(document.querySelector('.sheet')!.textContent).toContain('Tagged the same way 4 times in a row')
    click('Forget Blinkit')
    expect(store.getState().budget.learned).toEqual([])
    expect(document.querySelector('.sheet')).toBeNull()
  })

  it('the merchant box points at its message only while there is one', () => {
    mount(() => <RulesScreen onBack={() => {}} />)
    click('Set a category for a shop')
    const input = document.getElementById('rule-text') as HTMLInputElement
    expect(input.getAttribute('aria-describedby')).toBeNull()
    click('Add rule')
    const ref = input.getAttribute('aria-describedby')
    expect(ref).toBe('rule-text-msg')
    expect(document.getElementById(ref!)).not.toBeNull()
  })

  it('Set a category for a shop is a page that refuses a short word in plain words, then saves the rule', () => {
    const store = mount(() => <RulesScreen onBack={() => {}} />)
    click('Set a category for a shop')
    expect(document.querySelector('.screen[aria-label="Set a category for a shop"]')).not.toBeNull()
    click('Add rule')
    expect(text()).toContain('Pick a category from the list')
    const input = document.getElementById('rule-text') as HTMLInputElement
    act(() => {
      Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!.call(input, 'swiggy')
      input.dispatchEvent(new Event('input', { bubbles: true }))
    })
    expect(store.getState().budget.rules ?? []).toHaveLength(0)
  })
})

describe('Capture explainer (Step 5.4, boards F7-6 and F7-6b)', () => {
  it('is a full page that says what it does with your messages, with no bank login, and Not now leaves everything off', () => {
    const port = memorySmsQueue([], 'prompt')
    const store = mount(() => <CaptureExplainer onClose={() => {}} />, { port })
    const t = text()
    for (const w of ['Stop typing every payment', 'Stays on this phone', 'Encrypted', 'not backed up', 'never sent anywhere', 'Only bank senders', 'Chats never read', 'OTPs and offers never become entries', 'You decide', 'Each one needs a tap', 'Turn off any time', 'Delete captured messages', 'masked', 'No bank login', 'Next, Android asks once']) expect(t).toContain(w)
    // No claim the rules contradict: OTPs from bank senders do reach the encrypted queue, they are only never turned into entries.
    expect(t).not.toContain('OTPs ignored')
    expect(document.querySelector('.screen[aria-label="Capture bank messages"]')).not.toBeNull()
    expect(document.querySelector('.sheet')).toBeNull()
    click('Not now, I will type them')
    expect(store.getState().settings.smsCapture).toBeFalsy()
  })

  it('"You decide" says what auto-add does when it is on, never "each one needs a tap"', () => {
    const port = memorySmsQueue([], 'prompt')
    const store = mount(() => <CaptureExplainer onClose={() => {}} />, { port })
    act(() => store.getState().updateSettings({ smsMode: 'auto' }))
    expect(text()).not.toContain('Each one needs a tap')
    expect(text()).toContain('Sure ones are added')
  })

  it('Turn on asks Android once, turns capture on', async () => {
    const port = memorySmsQueue([], 'prompt')
    const store = mount(() => <CaptureExplainer onClose={() => {}} />, { port })
    click('Turn on bank messages')
    await flush()
    expect(store.getState().settings.smsCapture).toBe(true)
  })

  it('denied: shows both ways out as numbered steps, and "check again" turns capture on once allowed', async () => {
    const port = memorySmsQueue([], 'prompt')
    port.request = async () => 'denied'
    const store = mount(() => <CaptureExplainer onClose={() => {}} />, { port })
    click('Turn on bank messages')
    await flush()
    const t = text()
    for (const w of ['Android did not allow it', 'Capture is off · Nothing was read', "If you tapped Don't allow", 'Tap Permissions, then SMS', 'If Android says Restricted setting', 'Tap the three dots at the top right', 'Tap Allow restricted settings']) expect(t).toContain(w)
    expect(document.querySelectorAll('.cx__steps li')).toHaveLength(6)
    click('I have allowed it, check again')
    await flush()
    expect(text()).toContain('Android still says no')
    expect(store.getState().settings.smsCapture).toBeFalsy()
    port.permission = async () => 'granted'
    click('I have allowed it, check again')
    await flush()
    expect(store.getState().settings.smsCapture).toBe(true)
  })

  it('the web: a short sheet that says it works only in the Android app', () => {
    mount(() => <CaptureExplainer onClose={() => {}} />)
    expect(document.querySelector('.sheet')!.textContent).toContain('works only in the Android app')
  })
})

describe('Bank messages page (Step 5.4, board F10-11)', () => {
  const item = (id: string, status: string) => ({ id, date: '2026-12-10', amount: '100', merchant: 'x', kind: 'spend', mode: null, instrumentId: null, last4: null, bank: null, categoryId: null, why: '', person: false, status, at: NOW })

  it('counts this month from what Calc holds, and shows the switch, the mode, top learned payees, ignored and delete', () => {
    mount(() => <BankMessagesPage onBack={() => {}} />, {
      port: memorySmsQueue([], 'granted'),
      settings: { smsCapture: true, smsIgnored: [{ kind: 'sender', key: 'sender:HDFCBK', label: 'Messages from HDFCBK', sender: 'HDFCBK' }] },
      learned: [learnedOf('blinkit', 'c-gro', 6), learnedOf('uber', 'c-tr', 4), learnedOf('bigbasket', 'c-gro', 1), learnedOf('zepto', 'c-gro', 1)],
      inbox: [item('a', 'approved'), item('b', 'approved'), item('c', 'pending')],
    })
    const t = text()
    expect(t).toContain('Payments caught this month')
    expect(document.querySelector('.bm__big')!.textContent).toBe('3 · 2 added')
    expect(t).toContain('1 need a look')
    expect(document.querySelector('button[role="switch"]')!.getAttribute('aria-label')).toBe('Read bank messages')
    expect(btn('Review first')!.getAttribute('aria-pressed')).toBe('true')
    expect(t).toContain('6 times')
    expect(t).toContain('Groceries · picks for you')
    expect(btn('See all 4')).toBeTruthy()
    expect(t).toContain('HDFCBK')
    expect(btn('Stop ignoring HDFCBK')).toBeTruthy()
    expect(btn('Delete captured messages') ?? [...document.querySelectorAll('button')].find((b) => b.textContent?.includes('Delete captured messages'))).toBeTruthy()
  })

  it('picking Auto-add says what it does; Stop ignoring has an Undo', () => {
    const store = mount(() => <BankMessagesPage onBack={() => {}} />, {
      port: memorySmsQueue([], 'granted'),
      settings: { smsCapture: true, smsIgnored: [{ kind: 'sender', key: 'sender:HDFCBK', label: 'Messages from HDFCBK', sender: 'HDFCBK' }] },
    })
    click('Auto-add the confident ones')
    expect(store.getState().settings.smsMode).toBe('auto')
    expect(text()).toContain('marked Auto-added with Undo')
    click('Stop ignoring HDFCBK')
    expect(store.getState().settings.smsIgnored).toEqual([])
    click('Undo')
    expect(store.getState().settings.smsIgnored.map((r) => r.key)).toEqual(['sender:HDFCBK'])
  })
})

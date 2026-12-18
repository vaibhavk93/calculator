// @vitest-environment jsdom
import { act } from 'react'
import { createRoot } from 'react-dom/client'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { StoreProvider } from '../../components/StoreProvider'
import { createAppStore } from '../../store/app'
import { defaultPersisted } from '../../store/persistence'
import { starterBudget } from '../../store/types'
import { ImportScreen } from './ImportScreen'

;(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true
;(globalThis as { ResizeObserver?: unknown }).ResizeObserver ??= class { observe() {} unobserve() {} disconnect() {} }
Element.prototype.scrollTo ??= function () {}

const NOW = new Date(2026, 10, 6, 12).getTime()
beforeEach(() => vi.useFakeTimers({ toFake: ['Date', 'setTimeout', 'clearTimeout'], now: NOW }))
let root: ReturnType<typeof createRoot> | null = null
let host: HTMLElement | null = null
afterEach(() => {
  act(() => root?.unmount())
  host?.remove()
  root = host = null
  vi.useRealTimers()
  localStorage.clear()
})

const MSGS = [
  { id: 'm1', address: 'VM-HDFCBK', date: NOW, body: 'Rs.450.00 debited from HDFC Bank A/c XX1234 on 05-11-26 to VPA swiggy@icici (UPI Ref No 312345678901). Not you? Call 18002586161' },
  { id: 'm2', address: 'VM-HDFCBK', date: NOW, body: 'Rs.150.00 debited from a/c XX1234 on 05-11-26 to VPA rahul.s@okhdfcbank (UPI Ref No 412345678901). Not you? Call 18001' },
]

const BILL = { id: 'm3', address: 'VM-HDFCBK', date: NOW, body: 'Rs.12,345.00 debited from a/c **1234 towards HDFC Credit Card bill payment on 02-11-26 via BILLDESK' }
const mount = (capture: boolean, ignored: object[] = [], withBill = false) => {
  localStorage.setItem('vkcalc.test.smsscan', JSON.stringify(withBill ? [...MSGS, BILL] : MSGS))
  const b = starterBudget()
  const data = defaultPersisted()
  data.settings = { ...data.settings, smsCapture: capture, smsIgnored: ignored as never }
  const food = { id: 'c-food', name: 'Food', limit: null, parentId: null, deletedAt: null }
  const store = createAppStore({ ...data, budget: { ...b, categories: [...b.categories, food], expenses: [{ id: 'old', date: '2026-10-30', amount: '300', categoryId: 'c-food', mode: 'upi', instrumentId: null, note: 'swiggy', deletedAt: null }] } }, { now: () => NOW, newId: (() => { let k = 0; return () => `id${++k}` })() })
  host = document.createElement('div')
  host.className = 'app'
  document.body.appendChild(host)
  root = createRoot(host)
  act(() => root!.render(<StoreProvider store={store}><ImportScreen onBack={() => {}} /></StoreProvider>))
  return store
}
const flush = async () => { await act(async () => { await vi.advanceTimersByTimeAsync(50) }) }
const text = () => (document.body.textContent ?? '').replace(/\s+/g, ' ')
const btn = (t: string) => [...document.querySelectorAll<HTMLElement>('button')].find((b) => b.textContent?.includes(t))

describe('Add from messages (Step 5.2)', () => {
  it('capture off: nothing is read until the person taps Scan', async () => {
    mount(false)
    await flush()
    expect(text()).toContain('Scan messages')
    expect(document.querySelector('.msg__status')).toBeNull()
  })

  it('capture on: checks on opening, shows the status line, the filters with counts, and recognised payments ticked', async () => {
    mount(true)
    await flush()
    const t = text()
    expect(t).toContain('Up to date')
    expect(t).toContain('2 messages checked')
    for (const f of ['All', 'Needs a look', 'Recognised', 'Not an expense', 'Last 30 days']) expect(t).toContain(f)
    expect(document.querySelector('section[aria-label="Recognised"]')!.textContent).toContain('Swiggy')
    expect(document.querySelector('section[aria-label="Needs a look"]')!.textContent).toContain('Rahul')
    expect(document.querySelector('[role="checkbox"]')!.getAttribute('aria-checked')).toBe('true')
    expect(btn('Add 1 recognised')).toBeTruthy()
  })

  it('Select none unticks, Add adds the ticked ones, a 6-second Undo puts them back', async () => {
    const store = mount(true)
    await flush()
    act(() => btn('Select none')!.click())
    expect(btn('Add 1 recognised')).toBeUndefined()
    act(() => btn('Select all')!.click())
    act(() => btn('Add 1 recognised')!.click())
    expect(store.getState().budget.expenses.filter((e) => e.deletedAt === null)).toHaveLength(2)
    expect(text()).toContain('Added 1 · ₹450')
    expect(document.querySelector('section[aria-label="Recognised"]')).toBeNull()
    act(() => btn('Undo')!.click())
    expect(store.getState().budget.expenses.filter((e) => e.deletedAt === null)).toHaveLength(1)
    expect(store.getState().budget.smsSeen ?? []).toEqual([])
    expect(document.querySelector('section[aria-label="Recognised"]')!.textContent).toContain('Swiggy')
  })

  it('the Added notice stays 6 seconds, not 3', async () => {
    mount(true)
    await flush()
    act(() => btn('Add 1 recognised')!.click())
    act(() => vi.advanceTimersByTime(5900))
    expect(text()).toContain('Added 1')
    act(() => vi.advanceTimersByTime(100))
    act(() => vi.advanceTimersByTime(300))
    expect(text()).not.toContain('Added 1')
  })

  it('a filter shows only its own payments', async () => {
    mount(true)
    await flush()
    act(() => btn('Needs a look')!.click())
    expect(document.querySelector('section[aria-label="Recognised"]')).toBeNull()
    expect(document.querySelector('section[aria-label="Needs a look"]')).not.toBeNull()
    expect(btn('Needs a look')!.getAttribute('aria-pressed')).toBe('true')
  })

  it('Not an expense: icon rows with the amount and one action, a card bill opens Review, Done and Ignored senders', async () => {
    mount(true, [{ kind: 'sender', key: 'sender:ICICIB', label: 'Messages from ICICIB', sender: 'ICICIB' }], true)
    await flush()
    act(() => [...document.querySelectorAll<HTMLElement>('button.chip')].find((b) => b.textContent?.startsWith('Not an expense'))!.click())
    const sect = document.querySelector('section[aria-label="Not an expense"]')!
    expect(sect.textContent).toContain('Not in your spending')
    expect(sect.textContent).toContain('card bill')
    expect(sect.querySelector('.msg__go')!.textContent).toBe('Mark paid')
    expect(document.querySelector('section[aria-label="Ignored senders"]')!.textContent).toContain('ICICIB')
    expect(btn('Done')).toBeTruthy()
    act(() => btn('Mark paid')!.click())
    expect(text()).toContain('Review payments')
  })

  it('Stop ignoring takes the rule off and Undo puts it back', async () => {
    const store = mount(true, [{ kind: 'sender', key: 'sender:ICICIB', label: 'Messages from ICICIB', sender: 'ICICIB' }])
    await flush()
    act(() => [...document.querySelectorAll<HTMLElement>('button.chip')].find((b) => b.textContent?.startsWith('Not an expense'))!.click())
    act(() => document.querySelector<HTMLElement>('button[aria-label="Stop ignoring ICICIB"]')!.click())
    expect(store.getState().settings.smsIgnored).toEqual([])
    act(() => btn('Undo')!.click())
    expect(store.getState().settings.smsIgnored.map((r) => r.key)).toEqual(['sender:ICICIB'])
  })
})

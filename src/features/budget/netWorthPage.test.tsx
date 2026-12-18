// @vitest-environment jsdom
import { act } from 'react'
import { createRoot } from 'react-dom/client'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { StoreProvider } from '../../components/StoreProvider'
import { dayText } from '../../lib/tasks'
import { createAppStore, type AppStore } from '../../store/app'
import { defaultPersisted } from '../../store/persistence'
import { PortfolioView } from './PortfolioScreen'

/* R1 Net worth (Steps 6.1 to 6.4): header, old rows, "Update N values" page and its failure state, one list by type. */

;(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true
;(globalThis as { ResizeObserver?: unknown }).ResizeObserver ??= class { observe() {} unobserve() {} disconnect() {} }

let root: ReturnType<typeof createRoot> | null = null
let host: HTMLElement | null = null
afterEach(() => {
  act(() => root?.unmount())
  host?.remove()
  root = null
  host = null
})
const ago = (n: number) => dayText(Date.now() - n * 86_400_000)
const hold = (id: string, name: string, kind: string, values: [number, string][]) => ({ id, name, kind, deletedAt: null, values: values.map(([d, amount]) => ({ date: ago(d), amount })) })
const make = () => {
  const p = defaultPersisted()
  const portfolio = [
    hold('a', 'Axis Bluechip', 'mutual_funds', [[40, '500000'], [2, '540000']]),
    hold('m', 'Mirae Asset', 'mutual_funds', [[60, '400000']]),
    hold('s', 'HDFC Savings', 'bank', [[60, '210000']]),
    hold('l', 'SBI loan', 'home_loan', [[3, '310000']]),
    hold('c', 'Old card', 'card_debt', [[3, '20000']]),
  ]
  return createAppStore({ ...p, portfolio } as never, { now: () => Date.now(), newId: (() => { let n = 0; return () => `id${++n}` })() })
}
const mount = (store: AppStore, hidden = false) => {
  host = document.createElement('div')
  host.className = 'app'
  document.body.appendChild(host)
  root = createRoot(host)
  act(() => root!.render(<StoreProvider store={store}><PortfolioView hidden={hidden} /></StoreProvider>))
}
const text = () => document.querySelector('.networth')!.textContent ?? ''
const click = (el: Element | null) => act(() => (el as HTMLElement).click())
const setValue = (el: HTMLInputElement, v: string) =>
  act(() => {
    Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!.call(el, v)
    el.dispatchEvent(new Event('input', { bubbles: true }))
  })

describe('Net worth page (R1)', () => {
  it('header: total, own and owe columns, change since the last update; no split block or stale tile', () => {
    mount(make())
    const t = text()
    expect(t).toContain('Net worth')
    expect(t).toContain('You own')
    expect(t).toContain('You owe')
    expect(t).toContain('since the last update')
    expect(t).not.toMatch(/Split by kind|older than 30 days|Includes values from/)
    expect(document.querySelector('.budget__hero--positive')).not.toBeNull()
  })

  it('hidden: dots, no change line, no chart', () => {
    mount(make(), true)
    expect(text()).not.toContain('since the last update')
    expect(text()).toContain('••••')
    expect(document.querySelector('.networth__trend')).toBeNull()
  })

  it('one list by type: own types, then Loans and Card bills under What you owe', () => {
    mount(make())
    const heads = [...document.querySelectorAll('.networth__catname')].map((h) => h.textContent?.replace(/\d+$/, '').trim())
    expect(heads).toEqual(['Mutual funds', 'Bank accounts', 'Loans', 'Card bills'])
    const h2 = [...document.querySelectorAll('h2')].map((h) => h.textContent)
    expect(h2).toContain('What you own')
    expect(h2).toContain('What you owe')
    expect(text()).toContain('Home loan · updated')
  })

  it('old rows say "old" in words with a clock, and the foot button counts them', () => {
    mount(make())
    const old = [...document.querySelectorAll('.networth__age--old')]
    expect(old).toHaveLength(2)
    for (const o of old) {
      expect(o.textContent).toMatch(/updated \d{1,2} \w{3}.* · old/)
      expect(o.querySelector('svg')).not.toBeNull()
    }
    expect(document.querySelector('.formpage__foot .btn--primary')?.textContent).toBe('Update 2 values')
  })

  it('Update values: prefilled, saved all together, unchanged ones saved as checked today', () => {
    const store = make()
    mount(store)
    click(document.querySelector('.formpage__foot .btn--primary'))
    const m = document.querySelector<HTMLInputElement>('#uv-m')!
    expect(m.value.replace(/\D/g, '')).toBe('400000')
    expect(document.querySelector('#uv-a')).toBeNull()
    setValue(m, '435000')
    expect(document.body.textContent).toContain('Up ₹35,000')
    const save = [...document.querySelectorAll('.formpage .btn--primary')].find((b) => b.textContent === 'Save 2 values')!
    click(save)
    const p = store.getState().portfolio
    const last = (id: string) => p.find((h) => h.id === id)!.values.at(-1)!
    expect(last('m')).toEqual({ date: dayText(Date.now()), amount: '435000' })
    expect(last('s')).toEqual({ date: dayText(Date.now()), amount: '210000' })
    expect(document.querySelector('.formpage')).toBeNull()
  })

  it('a failed save says so, keeps what was typed and offers Try again', () => {
    const store = make()
    vi.spyOn(store.getState(), 'updateHoldingValues').mockReturnValue(false)
    mount(store)
    click(document.querySelector('.formpage__foot .btn--primary'))
    const m = document.querySelector<HTMLInputElement>('#uv-m')!
    setValue(m, '435000')
    click([...document.querySelectorAll('.formpage .btn--primary')].find((b) => b.textContent === 'Save 2 values') ?? null)
    const body = document.querySelector('.formpage')!.textContent ?? ''
    expect(body).toContain("Couldn't save")
    expect(body).toContain('Nothing was saved. Your entries are still here.')
    expect(document.querySelector<HTMLInputElement>('#uv-m')!.value.replace(/\D/g, '')).toBe('435000')
    expect(document.querySelector('.formpage .btn--primary')?.textContent).toBe('Try again')
  })
})

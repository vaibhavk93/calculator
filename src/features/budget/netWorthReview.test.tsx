// @vitest-environment jsdom
import { act } from 'react'
import { createRoot } from 'react-dom/client'
import { afterEach, describe, expect, it } from 'vitest'
import { StoreProvider } from '../../components/StoreProvider'
import { dayText } from '../../lib/tasks'
import { createAppStore, type AppStore } from '../../store/app'
import { defaultPersisted } from '../../store/persistence'
import { dayShort } from './NetWorthForms'
import { PortfolioView } from './PortfolioScreen'

/* Phase 6 review fixes: Past values chart, Update values day rule, failure recovery, saved toast, spoken amounts, focus, ₹0 label. */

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
const TODAY = dayText(Date.now())
const hold = (id: string, name: string, kind: string, values: [number, string][]) => ({ id, name, kind, deletedAt: null, values: values.map(([d, amount]) => ({ date: ago(d), amount })) })
const make = (portfolio: unknown[]) =>
  createAppStore({ ...defaultPersisted(), portfolio } as never, { now: () => Date.now(), newId: (() => { let n = 0; return () => `id${++n}` })() })
const mount = (store: AppStore, opts: { hidden?: boolean; focusCard?: string | null } = {}) => {
  host = document.createElement('div')
  host.className = 'app'
  document.body.appendChild(host)
  root = createRoot(host)
  act(() => root!.render(<StoreProvider store={store}><PortfolioView hidden={opts.hidden ?? false} onOpenCard={() => {}} focusCard={opts.focusCard ?? null} /></StoreProvider>))
}
const click = (el: Element | null) => act(() => (el as HTMLElement).click())
const setValue = (el: HTMLInputElement, v: string) =>
  act(() => {
    Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!.call(el, v)
    el.dispatchEvent(new Event('input', { bubbles: true }))
  })
const page = () => document.querySelector('.formpage')?.textContent ?? ''
const byText = (sel: string, t: string | RegExp) => [...document.querySelectorAll(sel)].find((b) => (typeof t === 'string' ? b.textContent === t : t.test(b.textContent ?? ''))) ?? null
const OLD = () => [
  hold('m', 'Mirae Asset', 'mutual_funds', [[60, '400000']]),
  hold('s', 'HDFC Savings', 'bank', [[90, '150000'], [74, '210000']]),
  hold('a', 'Axis Bluechip', 'mutual_funds', [[100, '300000'], [70, '350000'], [40, '500000'], [2, '540000']]),
]
const openUpdate = () => click(document.querySelector('.networth > .formpage__foot .btn--primary'))
const pickDay = (d: string) => {
  click(byText('.formpage .link-btn', 'Change'))
  setValue(document.querySelector<HTMLInputElement>('#uv-date')!, d)
}

describe('Past values chart (F11-7)', () => {
  it('bars sit in a plot row with wells that hold them at the foot; months in their own row', () => {
    mount(make(OLD()))
    click(document.querySelector('[aria-label^="Update value of Axis Bluechip"]'))
    click(byText('.formpage .link-btn', 'See all 4'))
    const chart = document.querySelector('.nwpast__chart')!
    const plot = chart.querySelector(':scope > .networth__plot')
    expect(plot).not.toBeNull()
    expect(plot!.querySelectorAll('.networth__col')).toHaveLength(4)
    expect(plot!.querySelectorAll('.networth__well.networth__well--up')).toHaveLength(4)
    expect(chart.querySelector(':scope > .networth__months')).not.toBeNull()
  })

  it('the big figure fits its line (FitHero), never wraps', () => {
    mount(make(OLD()))
    click(document.querySelector('[aria-label^="Update value of Axis Bluechip"]'))
    expect(document.querySelector('.nwhold .budget__hero')?.textContent).toBe('₹5,40,000')
    click(byText('.formpage .link-btn', 'See all 4'))
    expect([...document.querySelectorAll('.nwhold .budget__hero')].some((e) => e.textContent === '₹5,40,000')).toBe(true)
  })
})

describe('Update values: the day', () => {
  it('refuses a day before the newest value in the list, in words, and saves nothing', () => {
    const store = make(OLD())
    mount(store)
    openUpdate()
    pickDay(ago(65))
    expect(document.querySelector<HTMLInputElement>('#uv-date')!.min).toBe(ago(60))
    click(byText('.formpage .btn--primary', 'Save 2 values'))
    expect(page()).toContain(`Pick a day on or after ${dayShort(ago(60), TODAY)}`)
    expect(store.getState().portfolio.find((h) => h.id === 'm')!.values).toHaveLength(1)
  })

  it('a row whose day already has a value says so', () => {
    mount(make(OLD()))
    openUpdate()
    pickDay(ago(60))
    const row = document.querySelector('#uv-m')!.closest('.uv__row')!
    expect(row.textContent).toContain('This day already has a value. Saving replaces it')
    expect(document.querySelector('#uv-s')!.closest('.uv__row')!.textContent).not.toContain('already has a value')
  })
})

describe('Update values: failure and success', () => {
  it('a holding gone since the page opened: says why, drops that row, keeps the typed amounts, Try again saves', () => {
    const store = make(OLD())
    mount(store)
    openUpdate()
    setValue(document.querySelector<HTMLInputElement>('#uv-s')!, '222000')
    act(() => { store.getState().deleteHolding('m') })
    click(byText('.formpage .btn--primary', 'Save 2 values'))
    expect(page()).toContain("Couldn't save")
    expect(page()).toContain('That holding is no longer here')
    expect(document.querySelector('#uv-m')).toBeNull()
    expect(document.querySelector<HTMLInputElement>('#uv-s')!.value.replace(/\D/g, '')).toBe('222000')
    click(byText('.formpage .btn--primary', 'Try again'))
    expect(document.querySelector('.formpage')).toBeNull()
    expect(store.getState().portfolio.find((h) => h.id === 's')!.values.at(-1)).toEqual({ date: TODAY, amount: '222000' })
  })

  it('a successful save shows "Saved N values" inside the screen', () => {
    mount(make(OLD()))
    openUpdate()
    click(byText('.formpage .btn--primary', 'Save 2 values'))
    expect(document.querySelector('.networth .toast')?.textContent).toContain('Saved 2 values')
  })
})

describe('One holding: an older day', () => {
  it('a backdated value shows no change against the current one and says it goes into past values', () => {
    mount(make(OLD()))
    click(document.querySelector('[aria-label^="Update value of Axis Bluechip"]'))
    setValue(document.querySelector<HTMLInputElement>('#pfu-amount')!, '600000')
    expect(page()).toContain('Up ₹60,000')
    click(byText('.formpage .link-btn', 'Change'))
    setValue(document.querySelector<HTMLInputElement>('#pfu-date')!, ago(10))
    expect(page()).not.toContain('Up ₹60,000')
    expect(page()).toContain('Older than the current value, so it is saved as a past value')
  })
})

describe('Spoken names, focus, the ₹0 line', () => {
  it('a row says its amount; hidden says "amount hidden"', () => {
    mount(make([hold('s', 'HDFC Savings', 'bank', [[2, '480000']]), hold('l', 'SBI loan', 'home_loan', [[3, '600000']])]))
    expect(document.querySelector('[aria-label^="Update value of HDFC Savings"]')!.getAttribute('aria-label')).toContain('₹4,80,000')
    expect(document.querySelector('[aria-label^="Update value of SBI loan"]')!.getAttribute('aria-label')).toContain('₹6,00,000, you owe this')
    act(() => root?.unmount())
    host?.remove()
    mount(make([hold('s', 'HDFC Savings', 'bank', [[2, '480000']])]), { hidden: true })
    const hidden = document.querySelector('[aria-label^="Update value of HDFC Savings"]')!.getAttribute('aria-label')!
    expect(hidden).toContain('amount hidden')
    expect(hidden).not.toContain('₹')
  })

  it('a card bill row says what is owed, and takes the focus back when Net worth is drawn again for it', () => {
    const store = make([hold('b', 'HDFC Savings', 'bank', [[1, '100000']])])
    const get = store.getState
    const id = get().addInstrument({ name: 'Regalia', kind: 'credit', network: 'visa', bank: 'HDFC', last4: '4321', statementDay: 18, dueDay: 5 })!
    get().addExpense({ amount: '38000', categoryId: 'starter-shopping', mode: 'credit', instrumentId: id, date: TODAY, note: 'Shop' })
    mount(store, { focusCard: id })
    const row = document.querySelector('[aria-label^="Regalia"]') as HTMLElement
    expect(row.getAttribute('aria-label')).toContain('₹38,000')
    expect(document.activeElement).toBe(row)
  })

  it('the ₹0 line is labelled "Line is ₹0" (hidden from the screen reader); no label without it', () => {
    mount(make([hold('b', 'Bank', 'bank', [[100, '100000'], [1, '100000']]), hold('l', 'Home loan', 'home_loan', [[70, '300000'], [1, '300000']])]))
    const label = document.querySelector('.networth__zerolabel')
    expect(label?.textContent).toBe('Line is ₹0')
    expect(label?.getAttribute('aria-hidden')).toBe('true')
    act(() => root?.unmount())
    host?.remove()
    mount(make([hold('b', 'Bank', 'bank', [[40, '120000'], [1, '150000']])]))
    expect(document.querySelector('.networth__zerolabel')).toBeNull()
  })
})

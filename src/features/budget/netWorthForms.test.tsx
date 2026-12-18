// @vitest-environment jsdom
import { act } from 'react'
import { createRoot } from 'react-dom/client'
import { afterEach, describe, expect, it } from 'vitest'
import { StoreProvider } from '../../components/StoreProvider'
import { dayText } from '../../lib/tasks'
import { createAppStore, type AppStore } from '../../store/app'
import { defaultPersisted } from '../../store/persistence'
import { PortfolioView } from './PortfolioScreen'

/* R1 Net worth (Steps 6.5 and 6.6): first visit, Add, one holding, Edit name or type, Past values, Remove. */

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
const make = (empty = false) => {
  const p = defaultPersisted()
  const portfolio = [
    hold('a', 'Axis Bluechip', 'mutual_funds', [[100, '300000'], [70, '350000'], [40, '500000'], [2, '540000']]),
    hold('l', 'SBI loan', 'home_loan', [[3, '310000']]),
  ]
  return createAppStore({ ...p, portfolio: empty ? [] : portfolio } as never, { now: () => Date.now(), newId: (() => { let n = 0; return () => `id${++n}` })() })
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


const body = () => document.querySelector('.formpage')?.textContent ?? ''
const byText = (sel: string, t: string) => [...document.querySelectorAll(sel)].find((b) => b.textContent === t) ?? null
const footBtn = () => document.querySelector('.networth > .formpage__foot .btn--primary')

describe('Net worth forms (R1 F11-1, F11-2, F11-5, F11-6, F11-7)', () => {
  it('first visit: heading, starter chips, one button; a chip opens Add with its type chosen', () => {
    mount(make(true))
    expect(text()).toContain('Everything you own, minus what you owe')
    expect(text()).toContain('Card bills come in on their own from Budget.')
    expect(document.querySelectorAll('.networth .btn')).toHaveLength(1)
    expect(footBtn()?.textContent).toBe('Add your first')
    click(byText('.chip', 'Home loan'))
    expect(document.querySelector('.formpage h1, .formpage h2')?.textContent).toBe('Add to net worth')
    expect(document.querySelector('[role=radio][aria-checked=true]')?.textContent).toBe('I owe')
    expect(document.querySelector('#pf-kind-home_loan')?.getAttribute('aria-checked')).toBe('true')
    expect(body()).toContain('Amount still owed')
  })

  it('Add: own or owe changes the types; errors sit under the fields in words; saving adds the holding', () => {
    const store = make(true)
    mount(store)
    click(footBtn())
    expect([...document.querySelectorAll('.formpage .chips .chip')]).toHaveLength(13)
    click(byText('.nwside__opt', 'I owe'))
    expect([...document.querySelectorAll('.formpage .chips .chip')].map((c) => c.textContent)).toEqual(['Home loan', 'Car loan', 'Personal loan', 'Education loan', 'Gold loan', 'Owed to a person', 'Other'])
    click(document.querySelector('.formpage .btn--primary'))
    expect(body()).toContain('Add a name')
    expect(body()).toContain('Pick a type')
    expect(body()).toContain('Enter an amount above ₹0, without future interest')
    click(byText('.chip', 'Car loan'))
    setValue(document.querySelector<HTMLInputElement>('#pf-name')!, 'Honda loan')
    setValue(document.querySelector<HTMLInputElement>('#pf-amount')!, '450000')
    click(document.querySelector('.formpage .btn--primary'))
    const h = store.getState().portfolio[0]!
    expect(h).toMatchObject({ name: 'Honda loan', kind: 'car_loan' })
    expect(h.values[0]).toEqual({ date: dayText(Date.now()), amount: '450000' })
    expect(document.querySelector('.formpage')).toBeNull()
  })

  it('one holding: current value, new value with its change, three past values, See all, saved as today', () => {
    const store = make()
    mount(store)
    click(document.querySelector('[aria-label^="Update value of Axis Bluechip"]'))
    expect(document.querySelector('.formpage h1, .formpage h2')?.textContent).toBe('Axis Bluechip')
    expect(body()).toContain('Updated')
    expect(document.querySelectorAll('.formpage .nwpast')).toHaveLength(3)
    expect(body()).toContain('See all 4')
    const box = document.querySelector<HTMLInputElement>('#pfu-amount')!
    setValue(box, '575000')
    expect(body()).toContain('Up ₹35,000')
    click(byText('.formpage .btn--primary', 'Update value'))
    expect(store.getState().portfolio.find((x) => x.id === 'a')!.values.at(-1)).toEqual({ date: dayText(Date.now()), amount: '575000' })
  })

  it('an empty new value is refused in words', () => {
    mount(make())
    click(document.querySelector('[aria-label^="Update value of Axis Bluechip"]'))
    setValue(document.querySelector<HTMLInputElement>('#pfu-amount')!, '')
    click(byText('.formpage .btn--primary', 'Update value'))
    expect(body()).toContain('Enter an amount above zero')
  })

  it('Past values: read only, newest first, a change on each row', () => {
    mount(make())
    click(document.querySelector('[aria-label^="Update value of Axis Bluechip"]'))
    click(byText('.formpage .link-btn', 'See all 4'))
    const pages = document.querySelectorAll('.formpage')
    const page = pages[pages.length - 1]!
    expect(page.textContent).toContain('Past values')
    expect(page.textContent).toContain('Axis Bluechip · Mutual funds')
    expect(page.textContent).toContain('Up ₹2,40,000 since')
    expect(page.querySelectorAll('.nwpast--tall')).toHaveLength(4)
    expect(page.textContent).toContain('Current value · Up ₹40,000')
    expect(page.textContent).toContain('First value')
    expect(page.querySelector('input, [role=button] .row__label')).toBeNull()
  })

  it('Edit name or type: own or owe is locked with a note; save renames and retypes', () => {
    const store = make()
    mount(store)
    click(document.querySelector('[aria-label^="Update value of SBI loan"]'))
    click(byText('.formpage .row--button', 'Edit name or type'))
    const pages = document.querySelectorAll('.formpage')
    const page = pages[pages.length - 1]!
    expect(page.querySelector('.nwside')?.getAttribute('aria-disabled')).toBe('true')
    expect(page.querySelector('.nwside__opt[aria-checked=false]')?.hasAttribute('disabled')).toBe(true)
    expect(page.textContent).toContain("This can't switch to I own")
    expect([...page.querySelectorAll('.chips .chip')]).toHaveLength(7)
    click(page.querySelector('#pfe-kind-car_loan'))
    setValue(page.querySelector<HTMLInputElement>('#pfe-name')!, 'Car EMI')
    click([...page.querySelectorAll('.btn--primary')].find((b) => b.textContent === 'Save') ?? null)
    expect(store.getState().portfolio.find((x) => x.id === 'l')).toMatchObject({ name: 'Car EMI', kind: 'car_loan' })
    expect(document.querySelector('.formpage h1, .formpage h2')?.textContent).toBe('Car EMI')
  })

  it('Remove from net worth removes with Undo', () => {
    const store = make()
    mount(store)
    click(document.querySelector('[aria-label^="Update value of SBI loan"]'))
    click(byText('.formpage .link-btn--danger', 'Remove from net worth'))
    expect(document.querySelector('.formpage')).toBeNull()
    expect(store.getState().portfolio.find((x) => x.id === 'l')!.deletedAt).not.toBeNull()
    expect(store.getState().snack).toMatchObject({ text: 'Removed "SBI loan"', canUndo: true })
  })
})

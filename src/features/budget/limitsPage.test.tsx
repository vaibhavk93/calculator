// @vitest-environment jsdom
import { act } from 'react'
import { createRoot } from 'react-dom/client'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { StoreProvider } from '../../components/StoreProvider'
import { createAppStore, type AppStore } from '../../store/app'
import { defaultPersisted } from '../../store/persistence'
import { starterBudget } from '../../store/types'
import { LimitsPage } from './LimitsPage'
import { LimitForm } from './limits'

/* Steps 7.1 and 7.4 (boards F5-1, F5-2, F5-3, F1-2, F1-2b): the Limits page, the No limits page and the limit page. */

;(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true
;(globalThis as { ResizeObserver?: unknown }).ResizeObserver ??= class { observe() {} unobserve() {} disconnect() {} }
Element.prototype.scrollTo ??= function () {}

let root: ReturnType<typeof createRoot> | null = null
let host: HTMLElement | null = null
beforeEach(() => { vi.useFakeTimers({ toFake: ['Date', 'setTimeout', 'clearTimeout'] }); vi.setSystemTime(new Date(2026, 11, 18, 9)) })
afterEach(() => {
  act(() => root?.unmount())
  host?.remove()
  root = null
  host = null
  vi.useRealTimers()
})

const MONTH = '2026-12'
function setup(opts: { limits?: boolean; history?: boolean } = {}) {
  let n = 0
  const store = createAppStore({ ...defaultPersisted(), budget: { ...starterBudget() } }, { now: () => Date.now(), newId: () => `id${++n}` })
  const s = store.getState()
  const add = (amount: string, categoryId: string, date: string) => s.addExpense({ amount, categoryId, mode: 'upi', instrumentId: null, date, note: 'x' })
  if (opts.history) for (const d of ['2026-09-10', '2026-10-10', '2026-11-10']) { add('1700', 'starter-food', d); add('1000', 'starter-groceries', d); add('1850', 'starter-transport', d) }
  add('8100', 'starter-food', '2026-12-05')
  add('9000', 'starter-shopping', '2026-12-06')
  add('1200', 'starter-groceries', '2026-12-07')
  if (opts.limits) {
    s.setOverallLimit('60000')
    s.setCategoryLimit('starter-food', '8000')
    s.setCategoryLimit('starter-shopping', '10000')
    s.setCategoryLimit('starter-groceries', '6000')
  }
  return store
}
const page = (store: AppStore, onAdd = () => {}) => {
  host = document.createElement('div')
  host.className = 'app'
  document.body.appendChild(host)
  root = createRoot(host)
  act(() => root!.render(<StoreProvider store={store}><LimitsPage month={MONTH} onMonth={() => {}} onBack={() => {}} onAddExpense={onAdd} /></StoreProvider>))
}
const form = (store: AppStore, props: Partial<Parameters<typeof LimitForm>[0]> = {}) => {
  host = document.createElement('div')
  host.className = 'app'
  document.body.appendChild(host)
  root = createRoot(host)
  act(() => root!.render(<StoreProvider store={store}><LimitForm month={MONTH} onClose={() => {}} {...props} /></StoreProvider>))
}
const text = () => document.body.textContent ?? ''
const click = (el: Element | null | undefined) => { if (!el) throw new Error('missing element'); act(() => (el as HTMLElement).click()) }
const btn = (label: string) => [...document.querySelectorAll('button')].find((b) => b.textContent?.trim() === label || b.getAttribute('aria-label') === label)
const type = (id: string, v: string) =>
  act(() => {
    const el = document.getElementById(id) as HTMLInputElement
    Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!.call(el, v)
    el.dispatchEvent(new Event('input', { bubbles: true }))
  })

describe('F5-1 the Limits page', () => {
  it('lists limits most used first with spent / limit, the percentage and four equal quarters', () => {
    const store = setup({ limits: true })
    page(store)
    const names = [...document.querySelectorAll('.limrow__name')].map((e) => e.textContent)
    expect(names.slice(0, 3)).toEqual(['Food', 'Shopping', 'Groceries'])
    const food = document.querySelector('.limrow')!
    expect(food.textContent).toContain('8,100')
    expect(food.textContent).toContain('101%')
    expect(food.textContent).toContain('Over its ₹8,000 limit by ₹100')
    expect(food.querySelectorAll('.limbar__mark')).toHaveLength(3)
    expect([...food.querySelectorAll<HTMLElement>('.limbar__mark')].map((m) => m.style.left)).toEqual(['25%', '50%', '75%'])
  })

  it('shows the overall figure, and counts by quarter band on the tabs; a tab keeps only its band', () => {
    const store = setup({ limits: true })
    page(store)
    expect(text()).toContain('Monthly overall')
    expect(text()).toContain('/ ₹60,000')
    const tab = (label: string) => [...document.querySelectorAll('.limtabs__tab')].find((b) => b.textContent!.startsWith(label))!
    expect(tab('All').textContent).toContain('10')
    expect(tab('With a limit').textContent).toContain('3')
    expect(tab('Over the limit').textContent).toContain('1')
    expect(tab('75% used or more').textContent).toContain('2')
    expect(tab('Under 50% used').textContent).toContain('1')
    click(tab('75% used or more'))
    expect([...document.querySelectorAll('.limrow__name')].map((e) => e.textContent)).toEqual(['Food', 'Shopping'])
    expect(text()).not.toContain('Categories with no limit')
  })

  it('a row without a limit says what is spent and what it usually costs, with a "Set" chip that opens the page at that amount', () => {
    const store = setup({ limits: true, history: true })
    page(store)
    const rows = [...document.querySelectorAll('.limrow--none')]
    expect(rows.length).toBeGreaterThan(0)
    expect(text()).toContain('Set uses what you usually spend each month')
    const none = rows.find((r) => /Transport/.test(r.textContent ?? ''))!
    expect(none.textContent).toContain('Nothing spent yet · usually ₹1,900 a month')
    expect(none.textContent).toContain('Set ₹1,900')
    click(none)
    expect((document.getElementById('cat-limit-amount') as HTMLInputElement).value).toBe('1900')
  })
})

describe('F5-2 No limits yet', () => {
  it('asks for one limit for the month, with the usual amount; the rest are categories to start with', () => {
    const store = setup({ history: true })
    page(store)
    expect(text()).toContain('No limits yet')
    expect(btn('Choose my own amount')).toBeTruthy()
    const primary = [...document.querySelectorAll('button.btn--primary')].map((b) => b.textContent)[0]
    expect(primary).toMatch(/^Set ₹[\d,]+ for the month$/)
    expect(text()).toContain('Or start with one category')
    expect(text()).toContain('New category with a limit')
    click(document.querySelector('button.btn--primary'))
    expect((document.getElementById('overall-limit') as HTMLInputElement).value).toMatch(/^\d+$/)
  })

  it('without any history it offers just "Set a limit"', () => {
    const store = setup()
    page(store)
    expect(text()).toContain('No limits yet')
    expect(btn('Set a limit')).toBeTruthy()
    expect(text()).not.toContain('for the month')
  })
})

describe('F1-2, F1-2b, F5-3 the limit page', () => {
  it('sets a limit on everything from a round number chip', () => {
    const store = setup()
    form(store)
    const chip = [...document.querySelectorAll('#limit-round ~ .chips .chip, .chips[aria-labelledby="limit-round"] .chip')]
    expect(chip.map((c) => c.textContent)).toEqual(['₹30,000', '₹50,000', '₹60,000'])
    click(chip[1])
    expect((document.getElementById('overall-limit') as HTMLInputElement).value).toBe('50000')
    click(btn('Save'))
    expect(store.getState().budget.overall).toBe('50000')
  })

  it('one category: chips for the categories, what the last months cost, chips from what it costs', () => {
    const store = setup({ history: true })
    form(store)
    click(btn('One category'))
    expect(document.getElementById('cat-limit-amount')).toBeNull() // no category chosen yet
    click(btn('Food'))
    expect(text()).toContain('Food, the last 3 months')
    expect(text()).toContain('Sep')
    const chips = [...document.querySelectorAll('.chips[aria-labelledby="limit-round"] .chip')].map((c) => c.textContent)
    expect(chips).toEqual(['₹1,700'])
    click(document.querySelector('.chips[aria-labelledby="limit-round"] .chip'))
    click(btn('Save'))
    expect(store.getState().budget.categories.find((c) => c.id === 'starter-food')!.limit).toBe('1700')
  })

  it('refuses a choice of "One category" saved without a category', () => {
    const store = setup()
    form(store)
    click(btn('One category'))
    click(btn('Save'))
    expect(text()).toContain('Choose a category')
  })

  it('F5-3: a this-month-only limit at or below what is spent is blocked; an every-month one only warns', () => {
    const store = setup()
    form(store, { category: 'starter-food' })
    type('cat-limit-amount', '5000')
    expect(text()).toContain('₹8,100 is already spent this month.') // every month: a warning
    click(btn('Save'))
    expect(store.getState().budget.categories.find((c) => c.id === 'starter-food')!.limit).toBe('5000') // saved anyway
    act(() => root?.unmount())
    host?.remove()
    form(store, { category: 'starter-shopping' })
    click([...document.querySelectorAll('button')].find((b) => /^Only /.test(b.textContent ?? '')))
    type('cat-limit-amount', '5000')
    expect(text()).toContain('Enter a limit above the ₹9,000 already spent.')
    click(btn('Save'))
    const c = store.getState().budget.categories.find((x) => x.id === 'starter-shopping')!
    expect(c.limitByMonth?.[MONTH]).toBeUndefined() // blocked
    type('cat-limit-amount', '9500')
    click(btn('Save'))
    expect(store.getState().budget.categories.find((x) => x.id === 'starter-shopping')!.limitByMonth?.[MONTH]).toBe('9500')
  })

  it('editing an existing limit: an empty box removes it, and no asterisk asks for an amount', () => {
    const store = setup({ limits: true })
    form(store, { category: 'starter-groceries' })
    expect((document.getElementById('cat-limit-amount') as HTMLInputElement).value).toBe('6000')
    type('cat-limit-amount', '')
    click(btn('Save'))
    expect(store.getState().budget.categories.find((c) => c.id === 'starter-groceries')!.limit).toBeNull()
  })

  it('adding a new limit needs an amount above zero', () => {
    const store = setup()
    form(store)
    click(btn('Save'))
    expect(text()).toContain('Enter an amount above zero')
    expect(store.getState().budget.overall).toBeNull()
  })
})

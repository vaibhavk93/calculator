// @vitest-environment jsdom
import { act } from 'react'
import { createRoot } from 'react-dom/client'
import { afterEach, describe, expect, it } from 'vitest'
import { StoreProvider } from '../../components/StoreProvider'
import { dayText } from '../../lib/tasks'
import { createAppStore, type AppStore } from '../../store/app'
import { defaultPersisted } from '../../store/persistence'
import { PortfolioView } from './PortfolioScreen'

/* R1 Net worth (Steps 6.7, 6.8): Card bills from Budget, and the trend chart with a zero line. */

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
const make = (portfolio: unknown[]) => {
  const p = defaultPersisted()
  return createAppStore({ ...p, portfolio } as never, { now: () => Date.now(), newId: (() => { let n = 0; return () => `id${++n}` })() })
}
const mount = (store: AppStore, onOpenCard?: (id: string) => void) => {
  host = document.createElement('div')
  host.className = 'app'
  document.body.appendChild(host)
  root = createRoot(host)
  act(() => root!.render(<StoreProvider store={store}><PortfolioView hidden={false} onOpenCard={onOpenCard} /></StoreProvider>))
}
const text = () => document.querySelector('.networth')!.textContent ?? ''
const addCard = (store: AppStore, amount: string, name = 'Regalia') => {
  const get = store.getState
  const id = get().addInstrument({ name, kind: 'credit', network: 'visa', bank: 'HDFC', last4: '4321', statementDay: 18, dueDay: 5 })!
  get().addExpense({ amount, categoryId: 'starter-shopping', mode: 'credit', instrumentId: id, date: dayText(Date.now()), note: 'Shop' })
  return id
}

describe('Card bills group (Step 6.7)', () => {
  it('lists a card that owes, from Budget, with the match-your-statement note, and counts it in You owe', () => {
    const store = make([hold('b', 'HDFC Savings', 'bank', [[1, '100000']])])
    addCard(store, '38000')
    mount(store)
    const heads = [...document.querySelectorAll('.networth__catname')].map((h) => h.textContent?.replace(/\d+$/, '').trim())
    expect(heads).toContain('Card bills')
    expect(text()).toContain('from Budget · match it to your statement')
    expect(text()).toContain('−₹38,000')
    expect(text()).toContain('₹62,000')
  })

  it('a card with nothing owed, or a deleted card, is not listed', () => {
    const store = make([hold('b', 'HDFC Savings', 'bank', [[1, '100000']])])
    const id = addCard(store, '38000')
    store.getState().addInstrument({ name: 'Unused', kind: 'credit', network: 'visa' })
    mount(store)
    expect(document.querySelectorAll('.networth__row').length).toBe(2)
    act(() => root?.unmount())
    host?.remove()
    store.getState().deleteInstrument(id)
    mount(store)
    expect(text()).not.toContain('from Budget')
  })

  it('a typed Card due stays, flagged typed by you, beside the Budget bill with a note', () => {
    const store = make([hold('b', 'HDFC Savings', 'bank', [[1, '100000']]), hold('c', 'Old card', 'card_debt', [[1, '20000']])])
    addCard(store, '38000')
    mount(store)
    expect(text()).toContain('typed by you · updated')
    expect(text()).toContain('from Budget')
    expect(text()).toContain('Typed by you and from Budget both count')
  })

  it('tapping a card bill row opens that card', () => {
    const store = make([hold('b', 'HDFC Savings', 'bank', [[1, '100000']])])
    const id = addCard(store, '38000')
    let opened = ''
    mount(store, (x) => { opened = x })
    act(() => (document.querySelector('[aria-label^="Regalia"]') as HTMLElement).click())
    expect(opened).toBe(id)
  })

  it('card bills alone (no holdings) still show the page, not the first visit', () => {
    const store = make([])
    addCard(store, '5000')
    mount(store)
    expect(text()).toContain('You owe')
    expect(text()).toContain('Card bills')
  })
})

describe('Trend chart (Step 6.8)', () => {
  it('all months above zero: plain bars, no zero line, no caption', () => {
    mount(make([hold('b', 'Bank', 'bank', [[100, '100000'], [40, '120000'], [1, '150000']])]))
    expect(document.querySelector('.networth__trend')).not.toBeNull()
    expect(document.querySelector('.networth__zeroline')).toBeNull()
    expect(document.querySelector('.networth__trend + .budget__note, .networth__trend ~ p.networth__caption')).toBeNull()
  })

  it('a month at or below zero draws the zero line, red bars under it and accent bars above', () => {
    mount(make([hold('b', 'Bank', 'bank', [[100, '100000'], [1, '100000']]), hold('l', 'Home loan', 'home_loan', [[70, '300000'], [1, '300000']])]))
    expect(document.querySelector('.networth__zeroline')).not.toBeNull()
    expect(document.querySelectorAll('.networth__bar--negative').length).toBeGreaterThan(0)
    expect(document.querySelector('.networth__trend')!.getAttribute('aria-label')).toContain('below zero')
  })

  it('one value shows a one-bar chart; two values show two', () => {
    mount(make([hold('b', 'Bank', 'bank', [[1, '100000']])]))
    expect(document.querySelectorAll('.networth__col').length).toBe(1)
    act(() => root?.unmount())
    host?.remove()
    mount(make([hold('b', 'Bank', 'bank', [[45, '90000'], [1, '100000']])]))
    expect(document.querySelectorAll('.networth__col').length).toBeGreaterThanOrEqual(2)
  })

  it('went down: the change line is red with words', () => {
    mount(make([hold('b', 'Bank', 'bank', [[40, '150000'], [1, '100000']])]))
    const down = document.querySelector('.networth__down')
    expect(down?.textContent).toMatch(/^−₹50,000/)
    expect(text()).toContain('since the last update')
  })
})

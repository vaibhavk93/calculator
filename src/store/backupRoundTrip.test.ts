/**
 * P2 item 6: a backup must carry EVERY persisted field across, unchanged.
 *
 * The fixture below fills every field of every persisted type with a non-default value, optional ones included.
 * It goes through the real path (buildBackup -> parseBackup -> restore -> storage -> load) and must come back equal.
 *
 * The second half reads the type declarations from source and fails when a field exists that the fixture does not
 * cover. So a field added tomorrow breaks this test until someone puts it in the fixture, which is when they find
 * out whether the sanitiser forgot it. Round 33 proved this by hand once with real data; this keeps it proved.
 */
import { describe, expect, it, vi } from 'vitest'
import { createMemoryStorage } from '../lib/storage'
import { buildBackup, parseBackup } from './backup'
import { bootStore } from './boot'
import { CURRENT_SCHEMA, loadPersisted } from './persistence'
import { cardBill, cardBillPayments } from '../lib/cardBill'
import type { PersistedData } from './types'
import typesSrc from './types.ts?raw'
import memorySrc from '../lib/memory.ts?raw'
import smsIgnoreSrc from '../lib/smsIgnore.ts?raw'
import budgetSrc from '../lib/budget.ts?raw'
import inboxSrc from '../lib/inbox.ts?raw'
import payeeKeySrc from '../lib/payeeKey.ts?raw'
import portfolioSrc from '../engine/investments/portfolio.ts?raw'

const SOURCES: Record<string, string> = {
  'store/types.ts': typesSrc,
  'lib/memory.ts': memorySrc,
  'lib/smsIgnore.ts': smsIgnoreSrc,
  'lib/budget.ts': budgetSrc,
  'lib/inbox.ts': inboxSrc,
  'lib/payeeKey.ts': payeeKeySrc,
  'engine/investments/portfolio.ts': portfolioSrc,
}

const NOW = 1_763_900_000_000 // 2025-11-23, fixed so nothing ages out of a 7-day trash or a 14-day window by date
const card = 'inst-card'
const bank = 'inst-bank'

const FULL: PersistedData = {
  schemaVersion: CURRENT_SCHEMA,
  settings: {
    theme: 'light',
    colorTheme: 'marigold',
    themeNote: 'amber',
    numberSystem: 'international',
    decimals: 3,
    angle: 'rad',
    startupTab: 'budget',
    startupTool: 'emi',
    haptics: false,
    keepAwake: true,
    keepHistory: false,
    copyFormat: 'without',
    reminderTime: '07:45',
    showAdvanceTaxOffer: true,
    quietHours: { from: '22:00', until: '07:00' },
    lastBackupAt: NOW - 1000,
    autoBackup: false,
    appLock: true,
    blankInRecents: true,
    lastAutoBackupAt: NOW - 3 * 86_400_000,
    backupNudgedAt: NOW - 2000,
    backupDismissedAt: NOW - 3000,
    dismissedTips: ['tip-a'],
    toolUse: { emi: 4 },
    pinnedTools: ['sip'],
    tours: { budget: 'done', notes: 'skipped' },
    budgetStart: 'limit',
    notesCardView: true,
    dueCardView: true,
    modules: { budget: true, notes: false },
    smsCapture: true,
    smsMode: 'auto',
    smsAutoPausedAt: NOW - 4000,
    smsIgnored: [
      { kind: 'card', key: 'card:HDFC Bank|1234', label: 'HDFC ••1234', last4: '1234', bank: 'HDFC Bank' },
      { kind: 'sender', key: 'sender:HDFCBK', label: 'Messages from HDFCBK', sender: 'HDFCBK' },
    ],
    headerColor: 'emerald',
  },
  history: [{ id: 'h1', expression: '12*3', result: '36', at: NOW - 5000, memo: 'Rent split', locked: true }],
  cards: [
    {
      id: 'c-tool', title: 'Home loan', kind: 'tool', toolId: 'emi', inputs: { principal: '5000000', rate: '8.5', years: '20' },
      summary: 'EMI 43,391', amount: '43391', amountFmt: 'money', lines: [], note: 'From the bank', tags: ['Loan'], pinned: true,
      createdAt: NOW - 9000, updatedAt: NOW - 8000, deletedAt: null,
    },
    {
      id: 'c-tape', title: 'Groceries', kind: 'tape', toolId: null, inputs: null, summary: '', amount: '350', lines: [
        { id: 'l1', label: 'Milk', value: '60', done: true },
        { id: 'l2', label: 'Bread', value: '40', skip: true },
        { id: 'l3', label: 'Rice', value: '250' },
      ], checklist: true, note: '', tags: ['Shopping'], pinned: false, createdAt: NOW - 7000, updatedAt: NOW - 6000, deletedAt: null,
    },
    {
      id: 'c-task', title: 'Pay card', kind: 'task', toolId: null, inputs: null, summary: '', amount: null, lines: [], done: true,
      doneAt: NOW - 500, note: 'Before the 5th', tags: ['Credit Card'], pinned: false, createdAt: NOW - 5000, updatedAt: NOW - 400, deletedAt: null,
    },    // R1-4: a bill's task card whose reminder repeats every 2 weeks.
    { id: 'c-task2', title: 'Maid', kind: 'task', toolId: null, inputs: null, summary: '', amount: '500', lines: [], note: '', tags: [], pinned: false, createdAt: NOW - 5000, updatedAt: NOW - 400, deletedAt: null },
  ],
  reminders: [
    {
      id: 'r1', cardId: 'c-task', dueAt: NOW + 86_400_000, repeat: 'monthly', anchorDay: 5, leadDays: 3, leads: [3, 1], afterDays: 1,
      done: false, history: [{ paidAt: NOW - 30 * 86_400_000, amount: '12000', estimate: true }],
    },    { id: 'r2', cardId: 'c-task2', dueAt: NOW + 3 * 86_400_000, repeat: 'monthly', anchorDay: 8, leadDays: 1, every: { n: 2, unit: 'week' }, done: false, history: [] },
  ],
  memory: '42.5',
  input: { expr: '7+8', fresh: false },
  budget: {
    overall: '50000',
    overallByMonth: { '2025-11': '60000', '2025-12': null },
    categories: [
      { id: 'cat-food', name: 'Food', limit: '8000', parentId: null, deletedAt: null, limitByMonth: { '2025-11': '9000' }, months: ['2025-11'] },
      { id: 'cat-cafe', name: 'Cafes', limit: null, parentId: 'cat-food', deletedAt: null },
    ],
    instruments: [
      {
        id: card, name: 'Regalia', kind: 'credit', network: 'visa', bank: 'HDFC Bank', last4: '1234', rewardNote: '4 points per 150',
        deletedAt: null, variant: 'Gold', holder: 'Self', statementDay: 12, dueDay: 2, creditLimit: '300000', annualFee: '2500', openingOwed: '15000.50', openingOwedOn: '2025-11-01',
      },
      {
        id: bank, name: 'Salary', kind: 'bank', network: null, bank: 'ICICI Bank', last4: '9876', rewardNote: '', deletedAt: null,
        upiHandle: 'me@icici', accountType: 'salary',
      },
      // An old deleted credit card with the debt older builds froze at deletion: still loaded, now ignored (gap 14, review 2026-12-15).
      {
        id: 'inst-old', name: 'Old card', kind: 'credit', network: 'rupay', bank: 'SBI', last4: '5555', rewardNote: '',
        deletedAt: NOW - 500, openingOwed: '40000', closedOwed: '50000.7',
      },
    ],
    expenses: [
      {
        id: 'e1', date: '2025-11-20', amount: '450', categoryId: 'cat-cafe', mode: 'credit', instrumentId: card, note: 'Coffee',
        deletedAt: null, edits: [{ at: NOW - 100, field: 'amount', from: '400', to: '450' }], auto: true,
      },
      { id: 'e2', date: '2025-11-21', amount: '120', categoryId: 'cat-food', mode: 'upi', instrumentId: bank, note: 'Refund', deletedAt: null, refund: true },
      // The app stores income with no mode or account, and a card bill with no mode (store/app.ts addExpense).
      { id: 'e3', date: '2025-11-01', amount: '90000', categoryId: null, mode: null, instrumentId: null, note: 'Salary', deletedAt: null, income: true },
      { id: 'e4', date: '2025-11-02', amount: '20000', categoryId: null, mode: null, instrumentId: card, note: 'Card bill', deletedAt: null, settlement: 'cardBill', paidFrom: bank },
      { id: 'e5', date: '2025-11-05', amount: '15000', categoryId: 'cat-food', mode: 'upi', instrumentId: bank, note: 'Rent', deletedAt: null, recurringId: 'rec1' },
    ],
    smsSeen: ['fp9a1b2c', 'fp7d8e9f'],
    recurring: [
      {
        id: 'rec1', kind: 'bill', title: 'Rent', amount: '15000', repeat: 'monthly', categoryId: 'cat-food', mode: 'upi', instrumentId: bank,
        cardId: 'c-task', paused: true, pausedDue: NOW + 2 * 86_400_000, pausedLeads: [5, 1], remaining: 11, deletedAt: null,
      },
      // R1-4 and R1-5: every N (gap 7), an amount that varies (gap 6), autopay and the automatic-entry marker (gap 5).
      {
        id: 'rec2', kind: 'bill', title: 'Maid', amount: '500', repeat: 'custom', every: { n: 2, unit: 'week' }, categoryId: null, mode: null, instrumentId: null,
        cardId: 'c-task2', varies: true, autopay: true, addedThrough: '2025-11-04', deletedAt: null,
      },
    ],
    rules: [{ id: 'rule1', match: 'swiggy', categoryId: 'cat-food' }],
    // Inbox and auto-log ids are message fingerprints. `notSpend` exists only on a rejected item, `direction` is stored only when 'in'.
    inbox: [
      {
        id: 'fp9a1b2c', date: '2025-11-20', amount: '450', merchant: 'Blue Tokai', kind: 'spend', mode: 'credit', instrumentId: card, last4: '1234',
        bank: 'HDFC Bank', categoryId: 'cat-cafe', why: 'learned', sender: 'HDFCBK', person: false, status: 'approved', at: NOW - 300,
        entryId: 'e1', auto: true, resolvedAt: NOW - 200, mergedFrom: 2, refKey: 'ref123abc', time: NOW - 300, txn: 'autopay', unnamed: 'qr',
      },
      {
        id: 'fp7d8e9f', date: '2025-11-18', amount: '5000', merchant: 'FD', kind: 'spend', mode: null, instrumentId: null, last4: null,
        bank: null, categoryId: null, why: '', person: true, status: 'rejected', at: NOW - 900, notSpend: true, resolvedAt: NOW - 800,
        nature: 'ownMoney', direction: 'in', ownKind: 'fdBreak', ownWhy: 'an FD was closed into your account',
      },
    ],
    learned: [{ key: 'blue tokai', categoryId: 'cat-cafe', count: 3, lastAt: NOW - 300 }],
    payeeKinds: [{ key: 'ramesh', kind: 'person', at: NOW - 600 }],
    autoLog: [{ id: 'fp9a1b2c', bad: false }, { id: 'fp0000aa', bad: true }],
    billNudged: [{ instrumentId: card, dueOn: '2025-12-05' }],
  },
  portfolio: [
    { id: 'p1', name: 'PPF', kind: 'ppf', deletedAt: null, values: [{ date: '2025-04-01', amount: '150000' }, { date: '2025-10-01', amount: '162000' }] },
    { id: 'p2', name: 'Car loan', kind: 'loan', deletedAt: null, values: [{ date: '2025-11-01', amount: '400000' }] },
    // R1-6 owe types, and a typed card due: each must survive a backup unchanged.
    { id: 'p3', name: 'SBI home loan', kind: 'home_loan', deletedAt: null, values: [{ date: '2025-11-01', amount: '3800000' }] },
    { id: 'p4', name: 'Car', kind: 'car_loan', deletedAt: null, values: [{ date: '2025-11-02', amount: '420000.50' }] },
    { id: 'p5', name: 'Personal', kind: 'personal_loan', deletedAt: null, values: [{ date: '2025-11-03', amount: '75000' }] },
    { id: 'p6', name: 'Masters', kind: 'education_loan', deletedAt: null, values: [{ date: '2025-11-04', amount: '650000' }] },
    { id: 'p7', name: 'Gold loan', kind: 'gold_loan', deletedAt: null, values: [{ date: '2025-11-05', amount: '90000' }] },
    { id: 'p8', name: 'Ravi', kind: 'owed_person', deletedAt: null, values: [{ date: '2025-11-06', amount: '12000' }] },
    { id: 'p9', name: 'HDFC card due', kind: 'card_debt', deletedAt: null, values: [{ date: '2025-11-07', amount: '30000' }] },
  ],
  drafts: { sip: { amount: '5000', rate: '12', years: '10' } },
}

describe('a backup carries every persisted field (P2 item 6)', () => {
  it('buildBackup -> parseBackup returns the fixture unchanged', () => {
    const p = parseBackup(buildBackup(FULL))
    if (!p.ok) throw new Error(p.message)
    expect(p.data).toEqual(FULL)
  })

  it('restoring it, saving and loading back from storage returns the fixture unchanged', async () => {
    vi.useFakeTimers()
    vi.setSystemTime(NOW)
    try {
      const storage = createMemoryStorage()
      const { store } = await bootStore(storage)
      const p = parseBackup(buildBackup(FULL))
      if (!p.ok) throw new Error(p.message)
      store.getState().restore(p.data)
      expect(store.getState().snapshot()).toEqual(FULL)
      await vi.advanceTimersByTimeAsync(1000)
      expect(await loadPersisted(storage)).toEqual(FULL)
    } finally {
      vi.useRealTimers()
    }
  })
})

describe('R1-3 card bill payments in backups', () => {
  it('a payment with Paid from survives build, parse and migrate, and counts in the bill', () => {
    const p = parseBackup(buildBackup(FULL))
    if (!p.ok) throw new Error(p.message)
    expect(p.data.budget.expenses.find((e) => e.id === 'e4')).toMatchObject({ settlement: 'cardBill', paidFrom: bank })
    expect(cardBillPayments(p.data.budget, card).map((x) => [x.id, x.paidFrom])).toEqual([['e4', bank]])
  })
  it('an old backup (schema 3, no Paid from) restores; its card bill payments count in the bill and read as not said', () => {
    const { paidFrom: _p, ...e4 } = FULL.budget.expenses.find((e) => e.id === 'e4')!
    const old = { ...FULL, schemaVersion: 3, budget: { ...FULL.budget, expenses: FULL.budget.expenses.map((e) => (e.id === 'e4' ? e4 : e)) } }
    const p = parseBackup(JSON.stringify({ kind: 'vkcalc-backup', schemaVersion: 3, exportedAt: '2025-11-23T10:00:00.000Z', app: 'Calc', data: old }))
    if (!p.ok) throw new Error(p.message)
    expect(p.newer).toBe(false)
    expect(p.data.schemaVersion).toBe(CURRENT_SCHEMA)
    expect(p.data.budget.expenses.find((e) => e.id === 'e4')).not.toHaveProperty('paidFrom')
    // Opening 15,000.50 + 450 coffee on the card, minus the 20,000 payment of 2 Nov (statement day 12: in the cycle closing 12 Nov).
    const b = cardBill(p.data.budget, card, '2025-11-23')!
    expect(b.cyclePaid.toFixed()).toBe('20000')
    expect(b.owed.toFixed(2)).toBe('-4549.50')
    expect(cardBillPayments(p.data.budget, card)[0]!.paidFrom).toBeNull()
  })
})

describe('a backup made before colour themes (2026-11-26) still restores', () => {
  /** The same fixture as an older Calc wrote it: an `accent` from the old picker, no `colorTheme`, no `themeNote`. */
  const oldBackup = (accent: string) => {
    const { colorTheme: _c, themeNote: _n, ...rest } = FULL.settings
    return JSON.stringify({ kind: 'vkcalc-backup', schemaVersion: 3, exportedAt: '2026-11-20T10:00:00.000Z', app: 'Calc', data: { ...FULL, settings: { ...rest, accent } } })
  }

  it.each([
    ['citron', 'graphite'],
    ['violet', 'graphite'],
    ['amber', 'marigold'],
    ['sky', 'aurora'],
  ] as const)('old accent %s opens as the %s theme, the one-time note is owed, and everything else is unchanged', async (accent, theme) => {
    const p = parseBackup(oldBackup(accent))
    if (!p.ok) throw new Error(p.message)
    expect(p.newer).toBe(false)
    expect(p.data.settings.colorTheme).toBe(theme)
    expect(p.data.settings.themeNote).toBe(accent)
    expect(p.data).toEqual({ ...FULL, settings: { ...FULL.settings, colorTheme: theme, themeNote: accent } })
    expect('accent' in p.data.settings).toBe(false)

    // And through the real restore, save and load.
    vi.useFakeTimers()
    vi.setSystemTime(NOW)
    try {
      const storage = createMemoryStorage()
      const { store } = await bootStore(storage)
      store.getState().restore(p.data)
      await vi.advanceTimersByTimeAsync(1000)
      const loaded = await loadPersisted(storage)
      expect(loaded.settings.colorTheme).toBe(theme)
      expect(loaded.settings.themeNote).toBe(accent)
    } finally {
      vi.useRealTimers()
    }
  })

  it('an unknown old accent opens as the default theme, with nothing to explain', () => {
    const p = parseBackup(oldBackup('neon'))
    if (!p.ok) throw new Error(p.message)
    expect(p.data.settings.colorTheme).toBe('aurora')
    expect(p.data.settings.themeNote).toBeNull()
  })
})

/** The field names an interface declares, read from source (two-space indented `name:` or `name?:` lines). */
function fieldsOf(file: string, name: string): string[] {
  const src = SOURCES[file]
  if (src === undefined) throw new Error(`${file} is not loaded`)
  const start = src.indexOf(`export interface ${name} {`)
  if (start < 0) throw new Error(`${name} not found in ${file}`)
  const body = src.slice(start, src.indexOf('\n}', start))
  return [...body.matchAll(/^ {2}(\w+)\??:/gm)].map((m) => m[1]!)
}

/** Every key any of these objects has. A field counts as covered when at least one sample sets it. */
const keysOf = (...objs: object[]) => new Set(objs.flatMap((o) => Object.keys(o)))

describe('the fixture covers every declared field (fails when a field is added and not covered)', () => {
  const b = FULL.budget
  const cases: [string, string, object[]][] = [
    ['store/types.ts', 'PersistedData', [FULL]],
    ['store/types.ts', 'Settings', [FULL.settings]],
    ['store/types.ts', 'HistoryEntry', FULL.history],
    ['lib/memory.ts', 'SavedCard', FULL.cards],
    ['lib/memory.ts', 'TapeLine', FULL.cards.flatMap((c) => c.lines)],
    ['lib/memory.ts', 'Reminder', FULL.reminders],
    ['lib/memory.ts', 'Payment', FULL.reminders.flatMap((r) => r.history)],
    ['lib/smsIgnore.ts', 'IgnoreRule', FULL.settings.smsIgnored],
    ['lib/budget.ts', 'BudgetData', [b]],
    ['lib/budget.ts', 'BudgetCategory', b.categories],
    ['lib/budget.ts', 'PayInstrument', b.instruments],
    ['lib/budget.ts', 'BudgetExpense', b.expenses],
    ['lib/budget.ts', 'ExpenseEdit', b.expenses.flatMap((e) => e.edits ?? [])],
    ['lib/budget.ts', 'RecurringItem', b.recurring ?? []],
    ['lib/budget.ts', 'MerchantRule', b.rules ?? []],
    ['lib/inbox.ts', 'InboxItem', b.inbox ?? []],
    ['lib/inbox.ts', 'LearnedPayee', b.learned ?? []],
    ['lib/inbox.ts', 'AutoLogEntry', b.autoLog ?? []],
    ['lib/payeeKey.ts', 'PayeeKind', b.payeeKinds ?? []],
    ['lib/budget.ts', 'BillNudge', b.billNudged ?? []],
    ['engine/investments/portfolio.ts', 'Holding', FULL.portfolio ?? []],
    ['engine/investments/portfolio.ts', 'HoldingValue', (FULL.portfolio ?? []).flatMap((h) => h.values)],
  ]
  for (const [file, name, samples] of cases) {
    it(`${name}: every field is in the fixture`, () => {
      const declared = fieldsOf(file, name)
      expect(declared.length).toBeGreaterThan(1)
      const have = keysOf(...samples)
      expect(declared.filter((f) => !have.has(f))).toEqual([])
    })
  }
})

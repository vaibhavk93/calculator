// Screenshot matrix for design review: every main screen, realistic data, at 360 and 412 px,
// 100% and 200% font, dark and light. Not a test: it asserts nothing, it gives a person (or a
// reviewer agent) pictures to look at. Run:  node e2e/shots-matrix.mjs [outDir] [screen-filter]
// Default outDir: e2e/shots/matrix/. Each picture is the full scrollable page, not just the viewport.
// Every colour theme by default (Graphite, Marigold, Aurora). Narrow with env: THEMES=aurora,graphite  SIZES=360-200pct,412
import { startApp, openApp, tab, budgetGo, openMonthMenu } from './lib.mjs'
import { mkdirSync } from 'node:fs'
import { join } from 'node:path'

const OUT = process.argv[2] ?? new URL('./shots/matrix', import.meta.url).pathname
const ONLY = process.argv[3] ?? ''
mkdirSync(OUT, { recursive: true })

const DAY = 86_400_000
const ist = (offset = 0) => new Date(Date.now() + 19_800_000 - offset * DAY).toISOString().slice(0, 10)
let seq = 0
const nid = (p) => p + ++seq

// ---- Realistic data: what the owner's phone looks like after a month or two of use ----
const cat = (id, name, limit = null) => ({ id, name, limit, parentId: null, deletedAt: null })
const CATS = [cat('c1', 'Food', '8000'), cat('c2', 'Groceries', '6000'), cat('c3', 'Travel', '4000'), cat('c4', 'Rent', '25000'), cat('c5', 'Bills'), cat('c6', 'Shopping', '5000')]
const INSTS = [
  { id: 'i1', name: 'HDFC Savings', kind: 'bank', network: null, bank: 'HDFC Bank', last4: '1234', rewardNote: '', deletedAt: null },
  { id: 'i2', name: 'Axis Ace', kind: 'credit', network: 'visa', bank: 'Axis Bank', last4: '4321', rewardNote: '', statementDay: 5, dueDay: 25, creditLimit: '150000', annualFee: '500', deletedAt: null },
]
const SPENDS = [['Swiggy', 'c1', 'upi', 452], ['Zepto', 'c2', 'upi', 1240.5], ['Uber', 'c3', 'credit', 318], ['Electricity', 'c5', 'upi', 2180], ['Amazon', 'c6', 'credit', 1899], ['Chai', 'c1', 'cash', 40], ['DMart', 'c2', 'credit', 3125.75], ['Metro', 'c3', 'upi', 60]]
const EXPENSES = []
for (let d = 0; d < 45; d++) {
  const n = d % 3 === 0 ? 2 : 1
  for (let k = 0; k < n; k++) {
    const [note, categoryId, mode, amt] = SPENDS[(d * 2 + k) % SPENDS.length]
    EXPENSES.push({ id: nid('e'), date: ist(d), amount: (amt * (1 + (d % 4) / 10)).toFixed(2), categoryId, mode, instrumentId: mode === 'credit' ? 'i2' : mode === 'upi' ? 'i1' : null, note, deletedAt: null })
  }
}
EXPENSES.push({ id: nid('e'), date: ist(20), amount: '25000.00', categoryId: 'c4', mode: 'upi', instrumentId: 'i1', note: 'Rent', deletedAt: null })
const card = (o) => ({ title: 'Item', kind: 'tool', toolId: null, inputs: null, summary: '', amount: null, lines: [], note: '', tags: [], pinned: false, createdAt: Date.now() - 5 * DAY, updatedAt: Date.now() - 2 * DAY, deletedAt: null, ...o })
const CARDS = [
  card({ id: 'n1', title: 'Home loan, SBI', toolId: 'emi', inputs: { principal: '4500000', rate: '8.5', years: '20' }, summary: 'Monthly EMI: ₹39,052', amount: '39052', amountFmt: 'money', pinned: true, tags: ['Loan'] }),
  card({ id: 'n2', title: 'Goa trip split', kind: 'tape', summary: '4 lines', amount: '18450', lines: [{ id: 'l1', label: 'Flights', value: '9800' }, { id: 'l2', label: 'Hotel', value: '6200' }, { id: 'l3', label: 'Scooter', value: '1200' }, { id: 'l4', label: 'Food', value: '1250' }] }),
  card({ id: 'n3', title: 'SIP for Riya’s school', toolId: 'sip', summary: 'Future value: ₹11,61,695', amount: '1161695', amountFmt: 'money' }),
  card({ id: 'n4', title: 'Car insurance renewal', kind: 'note', note: 'Policy 2231-88. Compare with last year’s ₹14,200.', summary: '' }),
  card({ id: 't1', title: 'Pay credit card bill', kind: 'task', summary: 'Due in 3 days' }),
  card({ id: 't2', title: 'Submit 80C proofs to HR', kind: 'task', summary: 'No date' }),
  card({ id: 't3', title: 'Renew FD at Axis', kind: 'task', summary: 'Done', done: true }),
]
const REMINDERS = [
  { id: 'r1', cardId: 'n1', dueAt: Date.now() + 2 * DAY, repeat: 'monthly', leadDays: [1], done: false },
  { id: 'r2', cardId: 't1', dueAt: Date.now() + 3 * DAY, repeat: 'none', leadDays: [1], done: false },
  { id: 'r3', cardId: 'n4', dueAt: Date.now() + 19 * DAY, repeat: 'yearly', leadDays: [7], done: false },
  { id: 'r4', cardId: 'n3', dueAt: Date.now() - 1 * DAY, repeat: 'none', leadDays: [], done: false },
]
const hold = (id, name, kind, ageDays, amount) => ({ id, name, kind, deletedAt: null, values: [{ date: ist(ageDays), amount }] })
const PORTFOLIO = [hold('h1', 'HDFC savings', 'bank', 1, '325000'), hold('h2', 'Bank FD', 'fd_rd', 5, '500000'), hold('h3', 'Mutual funds', 'stocks_mf', 41, '840000'), hold('h4', 'Home loan', 'loan', 3, '3800000')]
const HISTORY = [['1250*12', '15000'], ['45000/3', '15000'], ['18450/4', '4612.5'], ['39052*240', '9372480'], ['2180+1899+452', '4531']].map(([expression, result], i) => ({ id: 'h' + i, expression, result, at: Date.now() - i * 3_600_000, locked: false, memo: i === 3 ? 'Total paid on the home loan' : null }))
const inboxItem = (id, o) => ({ id, date: ist(0), amount: '450.00', merchant: 'Swiggy', kind: 'spend', mode: 'upi', instrumentId: 'i1', last4: '1234', bank: 'HDFC Bank', categoryId: 'c1', why: 'You put Swiggy in Food twice', person: false, status: 'pending', at: Date.now(), ...o })
const INBOX = [inboxItem('fp0001', {}), inboxItem('fp0002', { merchant: 'Rahul S', person: true, categoryId: null, why: '', amount: '1500.00' }), inboxItem('fp0003', { kind: 'cardBill', merchant: '', categoryId: null, why: '', amount: '12345.00', mode: 'credit', instrumentId: 'i2', last4: '4321', bank: 'Axis Bank' })]

const COLOR_THEMES = (process.env.THEMES ?? 'graphite,marigold,aurora').split(',')
const SIZES = process.env.SIZES ? process.env.SIZES.split(',') : null

const SEED = (theme, colorTheme, over = {}) => ({
  schemaVersion: 3,
  settings: { theme, colorTheme, startupTab: 'calculate', smsCapture: true, smsMode: 'review', ...over },
  history: HISTORY, cards: CARDS, reminders: REMINDERS, memory: null, input: { expr: '', fresh: false },
  budget: { overall: '60000', categories: CATS, instruments: INSTS, expenses: EXPENSES, inbox: INBOX, learned: [] },
  portfolio: PORTFOLIO,
})
const EMPTY = (theme, colorTheme) => ({ schemaVersion: 3, settings: { theme, colorTheme }, history: [], cards: [], reminders: [], memory: null, input: { expr: '', fresh: false } })

const openTool = async (p, title) => {
  await tab(p, 'Tools')
  await p.locator('.tools__search input').fill(title)
  const esc = title.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
  await p.locator('.navrow .navrow__label').filter({ hasText: new RegExp('^\\s*' + esc + '\\s*$') }).first().click({ timeout: 5000 })
  await p.waitForSelector('.tool')
}
const typeCalc = async (p) => { for (const k of ['4', '5', '0', '0', '0', 'Multiply', '1', '2', 'Percent']) await p.locator(`.key[aria-label="${k}"]`).click().catch(() => {}) }

const SCREENS = [
  ['calculate', async (p) => typeCalc(p)],
  ['calculate-empty', async () => {}, true],
  ['history', async (p) => { await p.getByRole('button', { name: /History/ }).first().click() }],
  ['scientific', async (p) => { await tab(p, 'Tools'); await p.locator('.hero', { hasText: 'Scientific calculator' }).click() }],
  ['tools', async (p) => tab(p, 'Tools')],
  ['tool-emi', async (p) => openTool(p, 'Loan EMI')],
  ['tool-income-tax', async (p) => openTool(p, 'Income tax: old vs new')],
  ['tool-sip', async (p) => openTool(p, 'SIP: regular investing')],
  ['tool-ppf', async (p) => openTool(p, 'Public Provident Fund')],
  ['tool-gst', async (p) => openTool(p, 'GST')],
  ['notes', async (p) => tab(p, 'Notes')],
  ['notes-empty', async (p) => tab(p, 'Notes'), true],
  ['todo', async (p) => { await tab(p, 'Notes'); await p.getByRole('radio', { name: /To-do/ }).click() }],
  ['note-open', async (p) => { await tab(p, 'Notes'); await p.getByText('Goa trip split').first().click() }],
  ['due', async (p) => tab(p, 'Due')],
  ['due-empty', async (p) => tab(p, 'Due'), true],
  ['budget', async (p) => tab(p, 'Budget')],
  ['budget-empty', async (p) => tab(p, 'Budget'), true],
  ['budget-summary', async (p) => { await tab(p, 'Budget'); await p.getByRole('button', { name: 'Summary', exact: true }).click() }],
  ['budget-search', async (p) => { await tab(p, 'Budget'); await p.getByRole('button', { name: /^Search entries/ }).click() }],
  ['budget-summary-total', async (p) => { await tab(p, 'Budget'); await budgetGo(p, 'Spending summary') }],
  // R3-5: the Summary scrolled to its Day and Biggest sections by the jump tabs, one category, one entry, every entry.
  ['summary-day', async (p) => { await tab(p, 'Budget'); await budgetGo(p, 'Spending summary'); await p.locator('.sumtabs').getByRole('button', { name: 'Day' }).click() }],
  ['summary-biggest', async (p) => { await tab(p, 'Budget'); await budgetGo(p, 'Spending summary'); await p.locator('.sumtabs').getByRole('button', { name: 'Biggest' }).click() }],
  ['budget-category', async (p) => { await tab(p, 'Budget'); await budgetGo(p, 'Spending summary'); await p.locator('.spend__cat').first().evaluate((el) => el.click()) }], // a script click: a pointer click would scroll the page itself on a tall 200% header
  ['budget-entry', async (p) => { await tab(p, 'Budget'); await budgetGo(p, 'Spending summary'); await p.locator('section[aria-label="Biggest spends"] .budget__main').first().evaluate((el) => el.click()) }],
  ['budget-every-entry', async (p) => { await tab(p, 'Budget'); await budgetGo(p, 'Spending summary'); await p.getByRole('button', { name: 'All entries' }).click() }],
  ['budget-add', async (p) => { await tab(p, 'Budget'); await p.getByRole('button', { name: /^Add/ }).first().click() }],
  ['budget-inbox', async (p) => { await tab(p, 'Budget'); await p.getByRole('button', { name: /to review/ }).click() }],
  ['budget-more', async (p) => { await tab(p, 'Budget'); await openMonthMenu(p) }],
  ['networth', async (p) => { await tab(p, 'Budget'); await p.getByRole('button', { name: 'Net worth', exact: true }).click() }],
  ['settings', async (p) => { await tab(p, 'Calculate'); await p.getByRole('button', { name: 'Settings' }).click() }],
  // Settings > Appearance, scrolled to the theme picker, just after a change (the Undo snackbar is showing).
  ['appearance', async (p, colorTheme) => {
    await tab(p, 'Calculate'); await p.getByRole('button', { name: 'Settings' }).click()
    const group = p.locator('[role=radiogroup][aria-label="Colour theme"]')
    const label = { graphite: 'Graphite', marigold: 'Marigold', aurora: 'Aurora' }[colorTheme]
    // Away and back again, so the picture shows this run's theme with the Undo bar of a change.
    await group.locator('[role=radio]').filter({ hasNotText: label }).first().click(); await p.waitForTimeout(150)
    await group.locator('[role=radio]', { hasText: label }).click()
    await group.evaluate((el) => el.closest('.sect')?.scrollIntoView({ block: 'start' }))
    await p.locator('[role=radiogroup][aria-label="Header colour"] [role=radio]').nth(2).click(); await p.waitForTimeout(150)
    await p.locator('[role=radiogroup][aria-label="Header colour"]').evaluate((el) => el.scrollIntoView({ block: 'center' }))
  }],
  // A field error on a calculator: the warn colour, the icon and the words.
  ['tool-error', async (p) => { await openTool(p, 'Loan EMI'); await p.locator('#f-rate').fill('150'); await p.locator('#f-rate').press('Tab'); await p.locator('#f-rate').scrollIntoViewIfNeeded() }],
  // The one-time note after the accent picker became themes: someone who had Sky, on the Tools tab.
  ['theme-note', async (p) => tab(p, 'Tools'), false, { accent: 'sky' }],
]
const CONFIGS = [
  { width: 360, height: 780, font: 100, label: '360' },
  { width: 412, height: 915, font: 100, label: '412' },
  { width: 360, height: 780, font: 200, label: '360-200pct' },
]

const app = await startApp()
const fails = []
try {
  for (const colorTheme of COLOR_THEMES) for (const theme of ['dark', 'light']) {
    for (const cfg of CONFIGS) {
      if (SIZES && !SIZES.includes(cfg.label)) continue
      for (const [name, go, empty, over] of SCREENS) {
        if (ONLY && !name.includes(ONLY)) continue
        // The theme-note screen stores an old accent instead of a theme: it shows the theme that accent maps to.
        const settingsOver = over ? { ...over, colorTheme: undefined } : {}
        const data = empty ? EMPTY(theme, colorTheme) : SEED(theme, colorTheme, settingsOver)
        if (over) { if (colorTheme !== COLOR_THEMES[0]) continue; delete data.settings.colorTheme }
        const id = `${name}-${over ? 'legacy' : colorTheme}-${theme}-${cfg.label}`
        const o = await openApp(app, { data, width: cfg.width, height: cfg.height, font: cfg.font })
        try {
          await go(o.page, colorTheme)
          await o.page.waitForTimeout(350)
          await o.page.screenshot({ path: join(OUT, `${id}.png`) })
        } catch (e) {
          fails.push(`${id}: ${String(e.message).split('\n')[0]}`)
        }
        if (o.errors.length) fails.push(`${id} console: ${o.errors.slice(0, 2).join(' | ')}`)
        await o.close()
      }
    }
  }
  // Landscape, one theme: the calculator and a tool.
  for (const [name, go] of SCREENS.filter(([n]) => ['calculate', 'tool-emi', 'budget'].includes(n))) {
    const o = await openApp(app, { data: SEED('dark', COLOR_THEMES[0]), width: 780, height: 360, font: 100 })
    try { await go(o.page); await o.page.waitForTimeout(350); await o.page.screenshot({ path: join(OUT, `${name}-dark-landscape.png`) }) } catch (e) { fails.push(`${name}-landscape: ${String(e.message).split('\n')[0]}`) }
    await o.close()
  }
} finally {
  await app.stop()
}
console.log(`shots in ${OUT}`)
if (fails.length) console.log('could not shoot:\n  ' + fails.join('\n  '))

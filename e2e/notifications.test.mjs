// R3-3: the bell opens Notifications (F3-7); the Home bill row (F3-15) moves to it (F3-16); Undo brings it back.
// Run: node e2e/notifications.test.mjs   Pictures too: SHOTS=<dir> node e2e/notifications.test.mjs
import { startApp, openApp, tab, ready } from './lib.mjs'
import { mkdirSync } from 'node:fs'

const SHOTS = process.env.SHOTS
if (SHOTS) mkdirSync(SHOTS, { recursive: true })
const NOW = new Date('2027-01-02T09:00:00+05:30').getTime()
const cat = (id, name, limit = null) => ({ id, name, limit, parentId: null, deletedAt: null })
const exp = (id, date, amount, categoryId, mode, instrumentId, note) => ({ id, date, amount, categoryId, mode, instrumentId, note, deletedAt: null })
const inbox = (id, merchant) => ({ id, date: '2027-01-02', amount: '450.00', merchant, kind: 'spend', mode: 'upi', instrumentId: 'i1', last4: '1234', bank: 'HDFC Bank', categoryId: 'c1', why: '', person: false, status: 'pending', at: NOW })
const DATA = (theme) => ({
  schemaVersion: 3,
  settings: { theme, startupTab: 'calculate', smsCapture: true, smsMode: 'review' },
  history: [],
  cards: [{ id: 'n1', title: 'Netflix', kind: 'task', toolId: null, inputs: null, summary: '', amount: '649', amountFmt: 'money', lines: [], note: '', tags: [], pinned: false, createdAt: NOW, updatedAt: NOW, deletedAt: null }],
  reminders: [{ id: 'r1', cardId: 'n1', dueAt: NOW + 2 * 86_400_000, repeat: 'monthly', leadDays: [1], done: false }],
  memory: null, input: { expr: '', fresh: false },
  budget: {
    overall: '60000',
    categories: [cat('c1', 'Food', '8000'), cat('c2', 'Shopping', '10000')],
    instruments: [
      { id: 'i1', name: 'HDFC Savings', kind: 'bank', network: null, bank: 'HDFC Bank', last4: '1234', rewardNote: '', deletedAt: null },
      { id: 'i2', name: 'HDFC Regalia', kind: 'credit', network: 'visa', bank: 'HDFC Bank', last4: '4412', rewardNote: '', statementDay: 18, dueDay: 5, deletedAt: null },
    ],
    expenses: [
      exp('e1', '2026-12-02', '6000.00', 'c2', 'credit', 'i2', 'Nykaa'), exp('e2', '2026-12-15', '3000.00', 'c2', 'credit', 'i2', 'Shoes'),
      exp('e3', '2027-01-01', '8100.00', 'c1', 'upi', 'i1', 'Food'), exp('e4', '2027-01-02', '9000.00', 'c2', 'upi', 'i1', 'Shopping'),
    ],
    recurring: [{ id: 'b1', kind: 'bill', title: 'Netflix', amount: '649', repeat: 'monthly', categoryId: null, mode: null, instrumentId: null, cardId: 'n1' }],
    inbox: [inbox('fp0001', 'Swiggy'), inbox('fp0002', 'Zepto'), inbox('fp0003', 'Uber')], learned: [],
  },
  portfolio: [],
})

let fails = 0
const ok = (c, m) => { if (!c) { fails++; console.log('FAIL', m) } else console.log('ok  ', m) }
const app = await startApp()
try {
  for (const [name, theme, width, font] of [['360-dark', 'dark', 360, 100], ['412-light', 'light', 412, 100], ['412-light-200', 'light', 412, 200]]) {
    const s = await openApp(app, { data: DATA(theme), width, font, now: NOW })
    const p = s.page
    await tab(p, 'Budget'); await ready(p)
    ok(await p.locator('.nudge').count() === 1, `${name}: Home shows the bill row`)
    ok((await p.locator('.nudge').innerText()).includes('HDFC Regalia ••4412 bill due in 3 days'), `${name}: row names the card and days`)
    const x = await p.locator('.nudge__x').boundingBox()
    ok(x.width >= 44 && x.height >= 44, `${name}: the cross is 44px`)
    const bell = p.getByRole('button', { name: /^Notifications, \d+ need a look$/ })
    ok(await bell.count() === 1, `${name}: the bell says how many need a look`)
    const geo = await p.evaluate(() => {
      const b = document.querySelector('.hdrblock__bell'), g = b.querySelector('svg').getBoundingClientRect(), c = b.querySelector('.hdrblock__count').getBoundingClientRect(), r = b.getBoundingClientRect()
      return { overlapX: Math.min(g.right, c.right) - Math.max(g.left, c.left), overlapY: Math.min(g.bottom, c.bottom) - Math.max(g.top, c.top), bw: r.width, bh: r.height }
    })
    ok(geo.overlapY <= 4, `${name}: the count sits on the bell's corner, not over it (${JSON.stringify(geo)})`)
    ok(geo.bw >= 44 && geo.bh >= 44, `${name}: the bell target is 44px`)
    if (SHOTS) await p.screenshot({ path: `${SHOTS}/${name}-home-nudge.png` })
    await p.locator('.nudge__x').click()
    await p.locator('.toast').waitFor()
    ok((await p.locator('.toast').innerText()).includes('Bill reminder moved to notifications'), `${name}: notice shows`)
    ok(await p.locator('.nudge').count() === 0, `${name}: row is gone`)
    if (SHOTS) await p.screenshot({ path: `${SHOTS}/${name}-home-moved.png` })
    await p.locator('.toast button', { hasText: 'Undo' }).click()
    ok(await p.locator('.nudge').count() === 1, `${name}: Undo brings the row back`)
    await p.locator('.nudge__x').click()
    await p.locator('.toast').waitFor()
    await p.getByRole('button', { name: /^Notifications/ }).click()
    await p.locator('.screen[aria-label="Notifications"]').waitFor()
    const t = await p.locator('.screen').innerText()
    for (const w of ['Needs a look', 'Food', 'Over its ₹8,000 limit by ₹100', 'Shopping', 'Close to its ₹10,000 limit', 'Bills', 'HDFC Regalia ••4412', 'Due in 3 days · 5 Jan', 'Netflix', 'Every month', 'Bank messages', 'To review', '3 payments waiting']) ok(t.includes(w), `${name}: page has "${w}"`)
    const over = await p.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth)
    ok(!over, `${name}: no sideways scroll`)
    const small = await p.evaluate(() => [...document.querySelectorAll('.screen button')].filter((b) => { const r = b.getBoundingClientRect(); return r.width < 44 && r.height < 44 }).length)
    ok(small === 0, `${name}: every button is 44px in one direction`)
    if (SHOTS) await p.screenshot({ path: `${SHOTS}/${name}-notifications.png` })
    await p.locator('.screen').getByRole('button', { name: 'Back' }).click()
    ok(await p.locator('.screen[aria-label="Notifications"]').count() === 0, `${name}: Back closes it`)
    ok(s.errors.length === 0, `${name}: no console errors ${s.errors.join('|')}`)
    await s.close()
  }
} finally { await app.stop() }
process.exit(fails ? 1 : 0)

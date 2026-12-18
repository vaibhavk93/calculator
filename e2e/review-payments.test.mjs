// Step 5.3: Review payments one by one (R1 boards F7-3, F7-3b, F7-3c, F7-3d, F7-5c).
// Messages are the FAKE list the app reads from localStorage `vkcalc.test.smsscan`; nothing is read from a phone.
// SHOTS=<dir> also writes screenshots (360 dark, 412 light, 200% font).
import { startApp, openApp, tab, budgetGo, stored } from './lib.mjs'
import { mkdirSync } from 'node:fs'
import { join } from 'node:path'

const SHOTS = process.env.SHOTS
if (SHOTS) mkdirSync(SHOTS, { recursive: true })
let pass = 0, fail = 0
const check = (name, ok, extra = '') => { ok ? pass++ : fail++; console.log(`${ok ? 'PASS' : 'FAIL'} ${name} ${ok ? '' : extra}`) }

const NOW = new Date(2026, 11, 16, 12).getTime()
const cat = (id, name) => ({ id, name, limit: null, parentId: null, deletedAt: null })
const CATS = [cat('c-groc', 'Groceries'), cat('c-trans', 'Transport'), cat('c-food', 'Food'), cat('c-shop', 'Shopping')]
const INST = [
  { id: 'i-hdfc', name: 'HDFC', kind: 'bank', network: null, bank: 'HDFC Bank', last4: '1234', rewardNote: '', deletedAt: null },
  { id: 'i-reg', name: 'HDFC Regalia', kind: 'credit', network: null, bank: 'HDFC Bank', last4: '4412', rewardNote: '', cycleDay: 20, dueDay: 5, deletedAt: null },
]
const past = (id, note, categoryId) => ({ id, date: '2026-11-20', amount: '100', categoryId, mode: 'upi', instrumentId: null, note, deletedAt: null })
const budget = { overall: null, categories: CATS, instruments: INST, expenses: [past('p1', 'myntra', 'c-shop'), past('p2', 'uber', 'c-trans')] }
const seed = (theme) => ({ schemaVersion: 3, settings: { startupTab: 'budget', smsCapture: true, ...(theme ? { theme } : {}) }, history: [], cards: [], reminders: [], memory: null, input: { expr: '', fresh: false }, budget })
let n = 0
const upi = (day, amt, vpa) => ({ id: `m${++n}`, address: 'VM-HDFCBK', date: NOW - n * 60_000, body: `Rs.${amt} debited from HDFC Bank A/c XX1234 on ${day}-12-26 to VPA ${vpa} (UPI Ref No ${String(612345678000 + n * 7)}). Not you? Call 18002586161` })
const MSGS = [
  upi('16', '180.00', 'ramesh.k@okhdfcbank'), upi('15', '420.00', 'raju.stores@ybl'),
  { id: `m${++n}`, address: 'VM-HDFCBK', date: NOW - 800_000, body: 'Your FD 50100012345678 has matured on 14-12-26. Maturity amount Rs 1,05,000.00 has been credited to your a/c XX1234' },
  { id: `m${++n}`, address: 'VM-HDFCBK', date: NOW - 900_000, body: 'Rs.12400.00 debited from HDFC Bank A/c XX1234 on 14-12-26 towards HDFC Bank Credit Card XX4412 payment (UPI Ref No 733345678124).' },
]
const text = (page) => page.locator('.screen').last().innerText().then((t) => t.replace(/\s+/g, ' '))
const sideways = (page) => page.evaluate(() => { const w = innerWidth; return [...document.querySelectorAll('.formpage *')].filter((e) => e.getBoundingClientRect().width > 0 && e.getBoundingClientRect().right > w + 1).map((e) => e.tagName + '.' + e.className).slice(0, 5) })
const SCREEN = '.screen[aria-label="Add from messages"]'
const REV = '.formpage'

const app = await startApp()
try {
  const openPage = async (o) => {
    const { page, errors, close } = await openApp(app, { data: seed(o.theme), now: NOW, ...o })
    page.setDefaultTimeout(8000)
    await page.evaluate((m) => localStorage.setItem('vkcalc.test.smsscan', JSON.stringify(m)), MSGS)
    await tab(page, 'Budget')
    await budgetGo(page, 'Add from bank messages')
    await page.locator(SCREEN).waitFor()
    await page.getByText('Up to date').waitFor()
    return { page, errors, close }
  }

  {
    const { page, errors, close } = await openPage({})
    const foot = await page.locator('.msg__foot').innerText().catch(() => '')
    check('the list offers Review for the payments, money in and the card bill', /Review 4 payments/.test(foot) || /Review \d+ payments/.test(foot), foot)
    await page.getByRole('button', { name: /^Review \d+ payments/ }).click()
    await page.locator(REV).waitFor()
    let t = await text(page)
    check('review opens at 1 of N with Who is this and What was it for', /1 of \d/.test(t) && /Who is this\?/.test(t) && /What was it for\?/.test(t), t.slice(0, 300))
    check('footer has Skip, Not an expense, Add', (await page.locator(`${REV} .formpage__foot`).innerText()).replace(/\s+/g, ' ').includes('Skip Not an expense Add'))
    if (SHOTS) await page.screenshot({ path: join(SHOTS, 'F7-3-payment-360-dark.png') })
    check('no sideways overflow at 360 px', (await sideways(page)).length === 0, JSON.stringify(await sideways(page)))
    await page.locator(REV).getByRole('button', { name: 'Message details' }).click()
    check('Message details opens', /Sender/.test(await text(page)))
    await page.locator(REV).getByRole('radio', { name: 'Food' }).click()
    await page.locator(`${REV} .formpage__foot`).getByRole('button', { name: 'Add', exact: true }).click()
    await page.getByText(/^Added ₹/).waitFor()
    t = await text(page)
    check('Add moves on to 2 of N and shows Added with Undo for 6 s', /2 of \d/.test(t) && (await page.getByRole('button', { name: 'Undo', exact: true }).count()) === 1)
    await page.waitForTimeout(500)
    let d = await stored(page)
    check('one entry added in Food', d.budget.expenses.filter((e) => e.deletedAt === null && e.categoryId === 'c-food').length === 1)
    await page.getByRole('button', { name: 'Undo', exact: true }).click()
    await page.waitForTimeout(400)
    d = await stored(page)
    check('Undo removes it and goes back to 1 of N', d.budget.expenses.filter((e) => e.deletedAt === null).length === 2 && /1 of \d/.test(await text(page)))
    await page.locator(`${REV} .formpage__foot`).getByRole('button', { name: 'Skip' }).click()
    await page.locator(`${REV} .formpage__foot`).getByRole('button', { name: 'Skip' }).click()
    t = await text(page)
    check('after the payments comes money in: What is this, offered, never added by itself', /What is this\?/.test(t) && /\+₹1,05,000/.test(t) && (await page.getByRole('button', { name: 'Own transfer', exact: true }).count()) === 1, t.slice(0, 300))
    d = await stored(page)
    check('nothing was added by looking', d.budget.expenses.filter((e) => e.deletedAt === null).length === 2)
    if (SHOTS) await page.screenshot({ path: join(SHOTS, 'F7-3b-money-in-360-dark.png') })
    await page.locator(REV).getByRole('radio', { name: 'Income' }).click()
    await page.getByRole('button', { name: 'Add income' }).click()
    await page.waitForTimeout(500)
    d = await stored(page)
    check('Add income saves an income entry', d.budget.expenses.filter((e) => e.deletedAt === null && e.income === true && e.amount === '105000').length === 1)
    t = await text(page)
    check('then the card bill with Card, Bill due, Counted as', /HDFC Regalia/.test(t) && /Bill due/.test(t) && /Bill paid, not an expense/.test(t), t.slice(0, 300))
    if (SHOTS) await page.screenshot({ path: join(SHOTS, 'F7-3c-card-bill-360-dark.png') })
    await page.getByRole('button', { name: 'Mark bill paid' }).click()
    await page.locator('.sheet').getByText('Mark bill as paid').waitFor()
    check('Mark paid opens on that card with the message amount', /^12,?400(\.00)?$/.test(await page.locator('#mp-amount').inputValue()))
    if (SHOTS) await page.screenshot({ path: join(SHOTS, 'F7-3c-mark-paid-360-dark.png') })
    await page.locator('.sheet').getByRole('button', { name: /^Mark ₹12,400 as paid/ }).click()
    await page.waitForTimeout(400)
    d = await stored(page)
    check('one card bill payment, no double entry', d.budget.expenses.filter((e) => e.deletedAt === null && e.settlement === 'cardBill').length === 1)
    t = await text(page)
    check('All reviewed: counts of what was done and the skipped ones', /\d reviewed/.test(t) && /Added/.test(t) && /Bill paid/.test(t) && /Skipped/.test(t) && (await page.getByRole('button', { name: /^Review the 2 skipped/ }).count()) === 1, t.slice(0, 300))
    if (SHOTS) await page.screenshot({ path: join(SHOTS, 'F7-3d-done-360-dark.png') })
    await page.getByRole('button', { name: /^Review the 2 skipped/ }).click()
    check('Review the skipped starts again at 1 of 2', /1 of 2/.test(await text(page)))
    await page.locator('.screen').last().getByRole('button', { name: 'Back' }).first().click()
    await page.waitForTimeout(400)
    check('Back returns to the list; the card bill is not offered again', (await page.locator(SCREEN).count()) === 1 && (await page.locator(REV).count()) === 0)
    check('no console errors', errors.length === 0, errors.join('|'))
    await close()
  }

  for (const [label, o] of [['412-light', { width: 412, height: 860, theme: 'light' }], ['360-200pct-dark', { width: 360, height: 780, font: 200 }]]) {
    const { page, close } = await openPage(o)
    await page.getByRole('button', { name: /^Review \d+ payments/ }).click()
    await page.locator(REV).waitFor()
    check(`${label}: no sideways overflow`, (await sideways(page)).length === 0, JSON.stringify(await sideways(page)))
    const small = await page.evaluate(() => [...document.querySelectorAll('.formpage button')].filter((b) => { const r = b.getBoundingClientRect(); return r.width > 0 && Math.max(r.width, r.height) < 44 }).map((b) => b.textContent.trim().slice(0, 20)))
    check(`${label}: every control reaches 44 px`, small.length === 0, JSON.stringify(small))
    if (SHOTS) await page.screenshot({ path: join(SHOTS, `F7-3-payment-${label}.png`) })
    await close()
  }
} finally { await app.stop() }
console.log(`\n${pass} passed, ${fail} failed`)
process.exit(fail ? 1 : 0)

// Step 5.2: "Add from messages" list: status line, filters with counts, ticked recognised payments, Add with a 6 s Undo, check on opening.
// Messages are the FAKE list the app reads from localStorage `vkcalc.test.smsscan` (src/lib/sms.ts); nothing is read from a phone.
// SHOTS=<dir> also writes screenshots (360 dark, 412 light, 200% font) for a look against the R1 boards.
import { startApp, openApp, tab, budgetGo, overflowing, stored } from './lib.mjs'
import { mkdirSync } from 'node:fs'
import { join } from 'node:path'

const SHOTS = process.env.SHOTS
if (SHOTS) mkdirSync(SHOTS, { recursive: true })
let pass = 0, fail = 0
const check = (name, ok, extra = '') => { ok ? pass++ : fail++; console.log(`${ok ? 'PASS' : 'FAIL'} ${name} ${ok ? '' : extra}`) }

const NOW = new Date(2026, 11, 16, 12).getTime()
const cat = (id, name) => ({ id, name, limit: null, parentId: null, deletedAt: null })
const CATS = [cat('c-groc', 'Groceries'), cat('c-trans', 'Transport'), cat('c-food', 'Food')]
const INST = [{ id: 'i-hdfc', name: 'HDFC', kind: 'bank', network: null, bank: 'HDFC Bank', last4: '1234', rewardNote: '', deletedAt: null }]
const past = (id, note, categoryId) => ({ id, date: '2026-11-20', amount: '100', categoryId, mode: 'upi', instrumentId: null, note, deletedAt: null })
const budget = { overall: null, categories: CATS, instruments: INST, expenses: [past('p1', 'blinkit', 'c-groc'), past('p2', 'uber', 'c-trans'), past('p3', 'bigbasket', 'c-groc'), past('p4', 'swiggy', 'c-food'), past('p5', 'zepto', 'c-groc'), past('p6', 'zomato', 'c-food')] }
const seed = (capture, theme) => ({ schemaVersion: 3, settings: { startupTab: 'budget', smsCapture: capture, ...(theme ? { theme } : {}) }, history: [], cards: [], reminders: [], memory: null, input: { expr: '', fresh: false }, budget })
let n = 0
const upi = (day, amt, vpa) => ({ id: `m${++n}`, address: 'VM-HDFCBK', date: NOW - n * 60_000, body: `Rs.${amt} debited from HDFC Bank A/c XX1234 on ${day}-12-26 to VPA ${vpa} (UPI Ref No ${String(612345678000 + n * 7)}). Not you? Call 18002586161` })
const MSGS = [
  upi('16', '1,200.00', 'blinkit@icici'), upi('15', '2,120.00', 'uber@okaxis'), upi('14', '2,100.00', 'bigbasket@icici'), upi('14', '640.00', 'swiggy@icici'),
  upi('13', '310.00', 'zepto@icici'), upi('12', '480.00', 'zomato@icici'),
  upi('16', '180.00', 'ramesh.k@okhdfcbank'), upi('15', '420.00', 'raju.stores@ybl'),
  { id: `m${++n}`, address: 'VM-HDFCBK', date: NOW - 900_000, body: 'Rs.2000.00 withdrawn from ATM using HDFC Bank Debit Card XX1234 on 14-12-26. Avl Bal Rs.20000.00' },
]
const sideways = (page) => page.evaluate(() => { const w = innerWidth; return [...document.querySelectorAll('.screen *')].filter((e) => !e.closest('.msg__chips') && e.getBoundingClientRect().width > 0 && e.getBoundingClientRect().right > w + 1).map((e) => e.tagName + '.' + e.className).slice(0, 5) })
const text = (page) => page.locator('.screen').last().innerText().then((t) => t.replace(/\s+/g, ' '))
const SCREEN = '.screen[aria-label="Add from messages"]'

const app = await startApp()
try {
  const openPage = async (o, capture) => {
    const { page, errors, close } = await openApp(app, { data: seed(capture, o.theme), now: NOW, ...o })
    page.setDefaultTimeout(8000)
    await page.evaluate((m) => localStorage.setItem('vkcalc.test.smsscan', JSON.stringify(m)), MSGS)
    await tab(page, 'Budget')
    await budgetGo(page, 'Add from bank messages')
    await page.locator(SCREEN).waitFor()
    return { page, errors, close }
  }

  // capture off: nothing is read until Scan
  {
    const { page, close } = await openPage({}, false)
    await page.waitForTimeout(500)
    check('capture off: no status line, the Scan button is there', (await page.locator('.msg__status').count()) === 0 && (await page.getByRole('button', { name: /^Scan messages/ }).count()) === 1)
    await close()
  }

  // capture on: checks on opening
  {
    const { page, errors, close } = await openPage({}, true)
    await page.locator('.msg__status').waitFor()
    await page.getByText('Up to date').waitFor()
    const t = await text(page)
    check('checked on opening: Up to date, N messages checked, just now', /Up to date/.test(t) && /9 messages checked · just now/.test(t), t.slice(0, 300))
    const chips = (await page.locator('.msg__chips .chip').allInnerTexts()).map((x) => x.replace(/\s+/g, ' ').trim())
    check('chips with counts: All, Needs a look, Recognised, Not an expense, range', /^All \d/.test(chips[0]) && /^Needs a look 2/.test(chips[1]) && /^Recognised 6/.test(chips[2]) && /^Not an expense 1/.test(chips[3]) && /Last 30 days/.test(chips[4]), JSON.stringify(chips))
    check('All = Needs a look + Recognised', /^All 8/.test(chips[0]), chips[0])
    check('Recognised are ticked and the total is on the button', (await page.locator('[role=checkbox][aria-checked=true]').count()) === 4 && (await page.getByText('Show 2 more').count()) === 1 && (await page.getByRole('button', { name: /^Add 6 recognised · ₹6,850$/ }).count()) === 1, `${await page.locator('[role=checkbox][aria-checked=true]').count()} ${await page.locator('.msg__foot').innerText().catch(() => 'no footer')}`)
    check('Needs a look first, then Recognised', (await page.locator('.msg__sect h2').allInnerTexts()).map((x) => x.replace(/\s+/g, ' ').split(' ').slice(0, 3).join(' ')).join('|').startsWith('Needs a look'))
    check('no sideways overflow at 360 px', (await sideways(page)).length === 0, JSON.stringify(await sideways(page)))
    if (SHOTS) await page.screenshot({ path: join(SHOTS, 'F7-5-list-360-dark.png') })

    await page.getByRole('button', { name: 'Select none' }).click()
    check('Select none unticks all and the Add button goes', (await page.locator('[role=checkbox][aria-checked=true]').count()) === 0 && (await page.getByRole('button', { name: /^Add \d+ recognised/ }).count()) === 0)
    await page.getByRole('button', { name: 'Select all' }).click()
    await page.locator('[role=checkbox]').first().click()
    check('one can be unticked', (await page.getByRole('button', { name: /^Add 5 recognised/ }).count()) === 1)
    await page.getByRole('button', { name: /^Add 5 recognised/ }).click()
    await page.getByText(/^Added 5 · ₹/).waitFor()
    await page.waitForTimeout(500)
    let d = await stored(page)
    check('five entries added, their messages remembered, no text stored', d.budget.expenses.filter((e) => e.deletedAt === null).length === 6 + 5 && (d.budget.smsSeen ?? []).length === 5 && !JSON.stringify(d).includes('Not you'), `${d.budget.expenses.length} ${(d.budget.smsSeen ?? []).length}`)
    if (SHOTS) await page.screenshot({ path: join(SHOTS, 'F7-5f-added-undo-360-dark.png') })
    await page.waitForTimeout(3500)
    check('the Added notice is still there after 3 seconds (6 s Undo)', (await page.getByText(/^Added 5/).count()) === 1)
    await page.getByRole('button', { name: 'Undo', exact: true }).click()
    await page.waitForTimeout(600)
    d = await stored(page)
    check('Undo removes exactly those entries and the payments are back (the one left unticked stays unticked)', d.budget.expenses.filter((e) => e.deletedAt === null).length === 6 && (d.budget.smsSeen ?? []).length === 0 && (await page.getByRole('button', { name: /^Add 5 recognised/ }).count()) === 1)

    await page.getByRole('button', { name: /^Needs a look/ }).click()
    check('Needs a look filter shows only those', (await page.locator('section[aria-label="Recognised"]').count()) === 0 && (await page.locator('section[aria-label="Needs a look"]').count()) === 1 && (await page.getByRole('button', { name: /^Review 2 payments/ }).count()) === 1)
    await page.getByRole('button', { name: /^Not an expense/ }).click()
    check('Not an expense filter lists the ATM withdrawal', /ATM|Bank payment/i.test(await text(page)) && (await page.locator('section[aria-label="Not an expense"]').count()) === 1)
    await page.getByRole('button', { name: /^Last 30 days/ }).click()
    await page.locator('.sheet').getByRole('button', { name: 'Last 7 days' }).click()
    await page.getByText('Up to date').waitFor()
    check('the range picker rescans for 7 days and says so', /Last 7 days/.test(await text(page)))

    // Add everything, then the "all caught up" page
    await page.getByRole('button', { name: /^Last 7 days/ }).click()
    await page.locator('.sheet').getByRole('button', { name: 'Last 30 days' }).click()
    await page.getByText('Up to date').waitFor()
    await page.getByRole('button', { name: /^All/ }).click()
    await page.getByRole('button', { name: /^Add 6 recognised/ }).click()
    await page.getByText(/^Added 6/).waitFor()
    await page.getByRole('button', { name: /^Needs a look/ }).click()
    // Step 5.3: a payment that needs a look opens Review payments (one by one); Add moves on; All reviewed ends it.
    await page.getByRole('button', { name: /^Review 2 payments/ }).click()
    for (let i = 0; i < 2; i++) {
      await page.locator('.formpage .formpage__foot').getByRole('button', { name: 'Add', exact: true }).click()
      await page.waitForTimeout(300)
    }
    await page.locator('.formpage').getByText('2 reviewed').waitFor()
    await page.locator('.formpage .formpage__foot').getByRole('button', { name: 'Done', exact: true }).click()
    await page.getByRole('button', { name: /^All/ }).click()
    await page.getByText('You are all caught up').waitFor()
    const t2 = await text(page)
    check('all caught up: This check lists Added, Not an expense and Waiting for you', /This check/.test(t2) && /Added/.test(t2) && /Not an expense/.test(t2) && /Waiting for you/.test(t2) && (await page.getByRole('button', { name: 'Done' }).count()) === 1, t2.slice(0, 400))
    if (SHOTS) await page.screenshot({ path: join(SHOTS, 'F7-5d-nothing-new-360-dark.png') })
    check('no console errors', errors.length === 0, errors.join('|'))
    await close()
  }

  // checking: 18 of 41 style progress with a Stop. The parser's steps are slowed so the bar can be seen.
  {
    const many = []
    for (let i = 0; i < 60; i++) many.push(upi('15', `${100 + i}.00`, `shop${i}@icici`))
    const { page, close } = await openApp(app, { data: seed(true), now: NOW })
    page.setDefaultTimeout(8000)
    await page.addInitScript(() => { const st = window.setTimeout; window.setTimeout = (f, t, ...a) => st(f, t === 0 ? 350 : t, ...a) })
    await page.evaluate((m) => localStorage.setItem('vkcalc.test.smsscan', JSON.stringify(m)), many)
    await page.reload()
    await page.waitForSelector('.app')
    await tab(page, 'Budget')
    await budgetGo(page, 'Add from bank messages')
    await page.getByText(/^Checking messages: \d+ of 60/).waitFor()
    const t = await text(page)
    check('checking: "N of M", "Found K so far" and a Stop', /Checking messages: \d+ of 60/.test(t) && /Found \d+ so far/.test(t) && (await page.getByRole('button', { name: 'Stop' }).count()) === 1)
    if (SHOTS) await page.screenshot({ path: join(SHOTS, 'F7-5b-checking-360-dark.png') })
    await page.getByRole('button', { name: 'Stop' }).click()
    await page.getByText(/^Stopped/).waitFor()
    check('Stop keeps what was found and says how far it got', /\d+ of 60 checked/.test(await text(page)))
    await close()
  }

  // light, 412 px, and 200% font on the main screen
  for (const [label, o] of [['412-light', { width: 412, height: 860, theme: 'light' }], ['360-200pct-dark', { width: 360, height: 780, font: 200 }]]) {
    const { page, close } = await openPage(o, true)
    await page.getByText('Up to date').waitFor()
    check(`${label}: no sideways overflow`, (await sideways(page)).length === 0, JSON.stringify(await sideways(page)))
    const small = await page.evaluate(() => [...document.querySelectorAll('.screen button, .screen [role=checkbox]')].filter((b) => { const r = b.getBoundingClientRect(); return r.width > 0 && Math.max(r.width, r.height) < 44 && !b.closest('.msg__chips') }).map((b) => b.textContent.trim().slice(0, 20)))
    check(`${label}: every control reaches 44 px`, small.length === 0, JSON.stringify(small))
    if (SHOTS) await page.screenshot({ path: join(SHOTS, `F7-5-list-${label}.png`) })
    await close()
  }
} finally { await app.stop() }
console.log(`\n${pass} passed, ${fail} failed`)
process.exit(fail ? 1 : 0)

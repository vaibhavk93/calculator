// Browser tests for the Search page (Budget > the search icon, R3-4, boards F4-7 to F4-10). Run: node e2e/search.test.mjs
// "Today" is frozen at 2026-12-18 10:00 IST (a Friday).
// Env: APP_URL=http://127.0.0.1:PORT/ uses an already served build.
import { chromium } from 'playwright-core'
import { startApp, openApp, overflowing } from './lib.mjs'

const NOW = new Date('2026-12-18T10:00:00+05:30').getTime()
let n = 0
const cat = (id, name, o = {}) => ({ id, name, limit: null, parentId: null, deletedAt: null, ...o })
const inst = (id, name, kind, o = {}) => ({ id, name, kind, network: null, bank: '', last4: '', rewardNote: '', deletedAt: null, ...o })
const exp = (date, amount, o = {}) => ({ id: 'x' + ++n, date, amount: String(amount), categoryId: null, mode: null, instrumentId: null, note: '', deletedAt: null, ...o })
const list = () => [
  exp('2026-12-18', '640', { mode: 'upi', instrumentId: 'i-hdfc', categoryId: 'c-food', note: 'Swiggy' }),
  exp('2026-12-18', '1200', { mode: 'upi', instrumentId: 'i-hdfc', categoryId: 'c-groc', note: 'Blinkit' }),
  exp('2026-12-12', '2000', { mode: 'credit', instrumentId: 'i-axis', categoryId: 'c-food', note: 'Zomato' }),
  exp('2026-12-02', '520', { mode: 'credit', instrumentId: 'i-neo', categoryId: 'c-food', note: 'Swiggy' }),
  exp('2026-11-28', '410', { mode: 'upi', categoryId: 'c-food', note: 'Swiggy' }),
  exp('2026-12-01', '45000', { income: true, note: 'Salary' }),
  exp('2026-12-09', '999', { mode: 'cash', note: 'Deleted one', deletedAt: 5 }),
]
const budget = (l = list()) => ({
  overall: null,
  categories: [cat('c-food', 'Food'), cat('c-groc', 'Groceries')],
  instruments: [inst('i-hdfc', 'HDFC', 'bank', { last4: '4412' }), inst('i-neo', 'Tata Neo', 'credit'), inst('i-axis', 'Axis', 'credit')],
  expenses: [...l].reverse(),
})
const seed = (b) => ({ schemaVersion: 3, settings: { startupTab: 'budget' }, history: [], cards: [], reminders: [], memory: null, input: { expr: '', fresh: false }, budget: b })

const cases = []
const T = (id, title, fn) => cases.push({ id, title, fn })
const ok = (c, m) => { if (!c) throw new Error(m) }
const eq = (a, b, m = '') => { if (JSON.stringify(a) !== JSON.stringify(b)) throw new Error(`${m} got ${JSON.stringify(a)} expected ${JSON.stringify(b)}`) }

let APP
const open = async (b = budget(), o = {}) => {
  const r = await openApp(APP, { data: seed(b), now: NOW, ...o })
  r.page.setDefaultTimeout(5000)
  return r
}
const SC = (page) => page.locator('.screen[aria-label="Search"]')
const go = async (page) => { await page.getByRole('button', { name: 'Search entries' }).click(); await SC(page).waitFor() }
const sheet = (page) => page.locator('.sheet[aria-labelledby]').filter({ hasText: 'Filter and sort' })
const rows = (page) => SC(page).locator('.budget__recent .row__label').allInnerTexts()
const summary = async (page) => (await SC(page).locator('.srch__sum').innerText()).replace(/\s+/g, ' ').trim()
const apply = async (page, ...chips) => {
  await SC(page).getByRole('button', { name: 'Category', exact: false }).first().click()
  const s = sheet(page)
  await s.waitFor()
  for (const c of chips) await s.getByRole('button', { name: c, exact: true }).click()
  await s.getByRole('button', { name: 'Apply' }).click()
  await s.waitFor({ state: 'detached' })
}

T('SR01', 'the Home search icon opens a Search page over every month, newest first; Back returns to Home', async () => {
  const { page, errors, close } = await open()
  await go(page)
  eq(await SC(page).locator('h1').innerText(), 'Search', 'title')
  eq((await rows(page)).length, 6, 'six live entries, the deleted one left out')
  ok(/6 entries · ₹4,770/.test(await summary(page)), 'summary: ' + (await summary(page)))
  eq(await page.evaluate(() => document.activeElement?.getAttribute('aria-label')), 'Search entries', 'box has focus')
  await SC(page).getByRole('button', { name: 'Back' }).click()
  eq(await SC(page).count(), 0, 'Back leaves')
  eq(errors, [], 'console errors')
  await close()
})

T('SR02', 'typing narrows the list, counts and totals it, and results are grouped by day', async () => {
  const { page, close } = await open()
  await go(page)
  await SC(page).getByRole('searchbox', { name: 'Search entries' }).fill('swiggy')
  eq(await rows(page), ['Swiggy', 'Swiggy', 'Swiggy'], 'rows')
  ok(/3 entries · ₹1,570/.test(await summary(page)), 'summary: ' + (await summary(page)))
  const days = (await SC(page).locator('.homeday__name').allInnerTexts())
  eq(days, ['Today', '2 Dec', '28 Nov'], 'day bands')
  await SC(page).getByRole('button', { name: 'Clear the search' }).click()
  eq((await rows(page)).length, 6, 'cleared')
  await close()
})

T('SR03', 'filter and sort is a sheet: Category + Paid with narrow together, Apply keeps them, Clear drops them', async () => {
  const { page, close } = await open()
  await go(page)
  await apply(page, 'Food', 'UPI')
  eq(await rows(page), ['Swiggy', 'Swiggy'], 'Food and UPI')
  const chips = (await SC(page).locator('.srch__chip').allInnerTexts()).map((t) => t.trim())
  eq(chips, ['Food', 'UPI', 'Type', 'Day'], 'chips show what is chosen')
  eq(await SC(page).locator('.srch__chip[aria-pressed="true"]').count(), 2, 'two pressed')
  // paid with shows the ring and the by-category legend
  ok(await SC(page).locator('.srch__ring').count() === 1, 'breakdown ring')
  eq(await SC(page).locator('.srch__legend li').count(), 1, 'one category: Food')
  await SC(page).locator('.srch__chip').first().click()
  await sheet(page).getByRole('button', { name: 'Clear' }).click()
  eq((await rows(page)).length, 6, 'Clear shows everything')
  eq(await SC(page).locator('.srch__ring').count(), 0, 'no ring without paid with')
  await close()
})

T('SR04', 'Credit card lists by card; Type and Day and Sort work; a sorted-by-amount list is flat with dates', async () => {
  const { page, close } = await open()
  await go(page)
  await apply(page, 'Credit card')
  const legend = (await SC(page).locator('.srch__legend li').allInnerTexts()).map((t) => t.replace(/\s+/g, ' ').trim())
  eq(legend, ['Axis ₹2,000 79%', 'Tata Neo ₹520 21%'], 'by card')
  ok(/2 entries · ₹2,520/.test(await summary(page)), 'summary ' + (await summary(page)))
  await SC(page).locator('.srch__chip').first().click()
  await sheet(page).getByRole('button', { name: 'Clear' }).click()
  await apply(page, 'Money in')
  eq(await rows(page), ['Salary'], 'money in')
  // The day figure follows the list's total, not plain spending: never ₹0 beside a ₹45,000 salary (review 2026-12-17).
  eq(await SC(page).locator('.homeday__total').allInnerTexts(), ['+₹45,000'], 'money-in day figure')
  await SC(page).locator('.srch__chip').first().click()
  await sheet(page).getByRole('button', { name: 'Clear' }).click()
  await apply(page, 'Today')
  eq((await rows(page)).length, 2, 'today')
  await SC(page).getByRole('button', { name: /^Sorted newest first/ }).click()
  await sheet(page).getByRole('button', { name: 'Largest first' }).click()
  await sheet(page).getByRole('button', { name: 'Apply' }).click()
  eq(await rows(page), ['Blinkit', 'Swiggy'], 'largest first')
  eq(await SC(page).locator('.homeday').count(), 0, 'no day bands when sorted by amount')
  ok((await SC(page).locator('.budget__recent').first().innerText()).includes('18 Dec'), 'flat row says its date')
  await close()
})

T('SR05', 'nothing found: "Narrowed by" chips with a cross, widen the search, add the word as an expense', async () => {
  const { page, close } = await open()
  await go(page)
  await apply(page, 'Food')
  await SC(page).getByRole('searchbox', { name: 'Search entries' }).fill('pizza')
  ok((await SC(page).innerText()).includes('Nothing matches “pizza”'), 'empty title')
  ok((await SC(page).locator('.srch__narrow').innerText()).includes('Narrowed by'), 'narrowed by')
  eq(await SC(page).getByRole('button', { name: /^Remove the Food filter/ }).count(), 1, 'removable chip')
  await SC(page).getByRole('button', { name: 'Search all months and categories' }).click()
  eq(await SC(page).locator('.srch__narrow').count(), 0, 'filters gone')
  ok((await SC(page).innerText()).includes('Nothing matches “pizza”'), 'still no pizza, word kept')
  await SC(page).getByRole('button', { name: 'Add “pizza” as an expense' }).click()
  const note = page.locator('#exp-note')
  await note.waitFor()
  eq(await note.inputValue(), 'pizza', 'word becomes the note')
  await close()
})

T('SR06', 'a result opens the entry to edit; a changed amount shows in the list when you come back', async () => {
  const { page, close } = await open()
  await go(page)
  await SC(page).getByRole('searchbox', { name: 'Search entries' }).fill('blinkit')
  await SC(page).getByRole('button', { name: /^Edit .*Groceries/ }).click()
  const amt = page.locator('#exp-amount')
  await amt.waitFor()
  await amt.fill('1500')
  await page.locator('.formpage').getByRole('button', { name: /Save|Update/ }).click()
  await SC(page).waitFor()
  ok(/1 entry · ₹1,500/.test(await summary(page)), 'summary ' + (await summary(page)))
  await close()
})

T('SR07', 'fits a phone: dark 360 wide and 200% font, no sideways scroll', async () => {
  for (const font of [100, 200]) {
    const { page, close } = await open(budget(), { font })
    await go(page)
    await apply(page, 'UPI')
    // The chip row scrolls sideways on purpose; nothing else may leave the screen.
    const out = (await overflowing(page)).filter((d) => !/srch__chip|svg|path/.test(d))
    eq(out, [], `overflow at ${font}%`)
    await close()
  }
})

// ------------------------------------------------------------------ runner
const only = process.argv.slice(2)
if (process.env.APP_URL) {
  const browser = await chromium.launch({ channel: 'chrome', headless: true })
  APP = { url: process.env.APP_URL, browser, async stop() { await browser.close() } }
} else APP = await startApp()
let failed = 0
for (const c of cases.filter((x) => only.length === 0 || only.some((p) => x.id.startsWith(p)))) {
  try { await c.fn(); console.log(`PASS ${c.id} ${c.title}`) } catch (e) { failed++; console.log(`FAIL ${c.id} ${c.title} :: ${String(e.message).split('\n')[0].slice(0, 400)}`) }
}
await APP.stop()
console.log(`\n${cases.length - failed} passed, ${failed} failed`)
process.exit(failed ? 1 : 0)

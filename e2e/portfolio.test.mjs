// Portfolio P1, in a real browser. Run: node e2e/portfolio.test.mjs
// Empty state, six holdings of mixed ages, hidden amounts, update sheet (same-day replace), add sheet and its errors, delete with Undo,
// reload keeps data, backup export then restore into a fresh app, Budget off hides the entry, 360px dark and light and 200% font
// with no sideways overflow. Phase 6 review: Card bills from Budget (and focus back on the row), the ₹0 line, Past values bars, Edit's
// lock, the total after remove and Undo, the Update day rule and its toast, crore amounts at 200% never split.
// Screenshots go to e2e/shots/portfolio-*.png (look at them).
import { startApp, openApp, tab, overflowing, stored } from './lib.mjs'
import { mkdirSync, readFileSync } from 'node:fs'

mkdirSync(new URL('./shots/', import.meta.url).pathname, { recursive: true })
const shot = (page, name) => page.screenshot({ path: new URL(`./shots/portfolio-${name}.png`, import.meta.url).pathname })
let failed = 0
const check = (cond, msg) => { console.log(`${cond ? 'PASS' : 'FAIL'} ${msg}`); if (!cond) failed++ }
const settle = (page, ms = 200) => page.waitForTimeout(ms)

// The phone is set to India time, so "today" and every date below are in IST.
const ist = (offset = 0) => new Date(Date.now() + 19_800_000 - offset * 86_400_000).toISOString().slice(0, 10)
const TODAY = ist()
const budget = { overall: '30000', categories: [{ id: 'k1', name: 'Food', limit: '5000', parentId: null, deletedAt: null }], instruments: [], expenses: [{ id: 'e1', date: TODAY, amount: '250.50', categoryId: 'k1', mode: 'upi', instrumentId: null, note: 'tea', deletedAt: null }] }
const hold = (id, name, kind, ageDays, amount, extra = []) => ({ id, name, kind, deletedAt: null, values: [...extra, { date: ist(ageDays), amount }] })
const SAMPLE = [
  hold('h1', 'HDFC savings', 'bank', 1, '325000'),
  hold('h2', 'Bank FD', 'fd_rd', 5, '500000', [{ date: ist(95), amount: '480000' }]),
  hold('h3', 'Mutual funds', 'stocks_mf', 41, '840000'),
  hold('h4', 'Gold', 'gold', 17, '120000'),
  hold('h5', 'EPF', 'retirement', 4, '610000'),
  hold('h6', 'Home loan', 'loan', 3, '3800000', [{ date: ist(70), amount: '3850000' }]),
]
const data = (portfolio, extra = {}, theme = 'dark') => ({ schemaVersion: 3, settings: { theme, ...extra }, history: [], cards: [], reminders: [], memory: null, input: { expr: '', fresh: false }, budget, ...(portfolio ? { portfolio } : {}) })

const toPortfolio = async (page) => {
  await tab(page, 'Budget'); await settle(page)
  // Net worth is its own page, opened by the icon in Budget home's header (R3-2; no switch, no separate Portfolio row).
  await page.getByRole('button', { name: 'Net worth', exact: true }).click(); await settle(page, 300)
}
const NW = '[role=region][aria-label="Net worth"]'
const text = (page) => page.locator(NW).innerText()
const showAmounts = (page) => page.getByRole('button', { name: 'Show amounts' }).click()
const stateHoldings = async (page) => (await stored(page))?.portfolio ?? []

const app = await startApp()
try {
  // ---- empty
  for (const [theme, font, name] of [['dark', 100, 'empty-dark'], ['light', 100, 'empty-light'], ['dark', 200, 'empty-200']]) {
    const o = await openApp(app, { data: data(null, {}, theme), font })
    await toPortfolio(o.page)
    const t = await text(o.page)
    check(/Everything you own, minus what you owe/.test(t) && /Start with one thing/.test(t) && /Card bills come in on their own/.test(t), `${name}: first visit text`)
    check((await o.page.locator(`${NW} .chip`).count()) === 9, `${name}: nine starter chips`)
    check((await o.page.locator(`${NW} .btn`).count()) === 1, `${name}: exactly one button (Add your first)`)
    check((await o.page.locator(`${NW} .btn--primary`, { hasText: /^Add your first$/ }).count()) === 1, `${name}: it is the filled Add your first button`)
    check((await overflowing(o.page)).length === 0, `${name}: no sideways overflow`)
    await shot(o.page, name)
    check(o.errors.length === 0, `${name}: no console errors ${o.errors.join('|')}`)
    await o.close()
  }

  // ---- six holdings
  for (const [theme, font, name] of [['dark', 100, 'six-dark'], ['light', 100, 'six-light'], ['dark', 200, 'six-200']]) {
    const o = await openApp(app, { data: data(SAMPLE, {}, theme), font })
    await toPortfolio(o.page)
    const t = await text(o.page)
    check(!/3,25,000|8,40,000|38,00,000|14,05,000/.test(t), `${name}: amounts are hidden by default`)
    check((t.match(/••••/g) ?? []).length >= 8, `${name}: dots show where amounts would be`)
    check(/Update 1 value\b/.test(t) && !/Update 1 values/.test(t), `${name}: the foot button says "Update 1 value" (one value older than a month)`)
    check(!/older than 30 days|Includes values from|Split by kind/.test(t), `${name}: no stale tile, no split block`)
    check(/updated \d{1,2} [A-Z][a-z]{2}( \d{4})? · old/.test(t), `${name}: the 41 day row says its date and old`)
    check((t.match(/ · old/g) ?? []).length === 1, `${name}: only that one row says old`)
    check((t.match(/updated \d{1,2} [A-Z][a-z]{2}/g) ?? []).length >= 6, `${name}: every row says the day it was updated`)
    check((await overflowing(o.page)).length === 0, `${name}: no sideways overflow`)
    await shot(o.page, `${name}-hidden`)
    await showAmounts(o.page); await settle(o.page)
    const t2 = await text(o.page)
    check(/−₹14,05,000/.test(t2) && !/Liabilities are larger than assets/.test(t2) && (await o.page.locator(`${NW} .budget__hero--negative`).count()) === 1, `${name}: shown, net worth is a red −14,05,000 (2,395,000 owned - 38,00,000 owed), no sentence under it`)
    check(/You own/.test(t2) && /You owe/.test(t2) && /23,95,000/.test(t2), `${name}: the own and owe columns`)
    check(/3,25,000/.test(t2) && /8,40,000/.test(t2) && /38,00,000/.test(t2), `${name}: row amounts shown`)
    check(/What you own/.test(t2) && /What you owe/.test(t2) && /Last 6 months/.test(t2), `${name}: split and months sections`)
    check(/Leaves out/.test(t2) && /no value yet/.test(t2), `${name}: months where a holding had no value yet say so, in words`)
    check((await overflowing(o.page)).length === 0, `${name}: shown, no sideways overflow`)
    await shot(o.page, `${name}-shown`)
    check(o.errors.length === 0, `${name}: no console errors ${o.errors.join('|')}`)
    await o.close()
  }

  // ---- Update N values (R1 F11-4): old values listed, prefilled; unchanged ones are saved as checked today
  {
    const OLD = [
      hold('o1', 'Mirae Asset', 'mutual_funds', 74, '400000'),
      hold('o2', 'HDFC Savings', 'bank', 74, '210000'),
      hold('o3', 'Gold', 'gold', 70, '615000'),
      hold('o4', 'Axis Bluechip', 'mutual_funds', 6, '540000', [{ date: ist(40), amount: '500000' }]),
    ]
    const u = await openApp(app, { data: data(OLD, {}, 'dark'), font: 100 })
    await toPortfolio(u.page)
    const foot = u.page.locator(`${NW} .formpage__foot .btn--primary`)
    check((await foot.innerText()) === 'Update 3 values', 'foot button: "Update 3 values"')
    await shot(u.page, 'old-main-dark')
    await foot.click(); await settle(u.page, 300)
    const ft = await u.page.locator('.formpage').innerText()
    check(/Update values/.test(ft) && /Change what moved\. The rest are saved as checked today\./.test(ft), 'update page: title and intro')
    check(/Mirae Asset/.test(ft) && /HDFC Savings/.test(ft) && /Gold/.test(ft) && !/Axis Bluechip/.test(ft), 'lists only the old values')
    check(/was ₹4,00,000 on/.test(ft), 'each row says what it was and when')
    check((await u.page.inputValue('#uv-o1')).replace(/\D/g, '') === '400000', 'box is pre-filled with the current value')
    await u.page.fill('#uv-o1', '435000'); await settle(u.page, 150)
    check(/Up ₹35,000/.test(await u.page.locator('.formpage').innerText()), 'a changed box says "Up ₹35,000"')
    await shot(u.page, 'update-values-dark')
    const save = u.page.locator('.formpage .btn--primary')
    check((await save.innerText()) === 'Save 3 values', 'footer: "Save 3 values"')
    await u.page.fill('#uv-o2', ''); await save.click(); await settle(u.page, 200)
    check(/Enter an amount above zero/.test(await u.page.locator('.formpage').innerText()), 'an empty box is refused in words, nothing saved')
    check((await stateHoldings(u.page)).find((x) => x.id === 'o1').values.length === 1, 'nothing was written by the refused save')
    await u.page.fill('#uv-o2', '210000')
    // A day before the newest value in the list would only invent past values: refused in words (Phase 6 review).
    await u.page.locator('.formpage .link-btn', { hasText: 'Change' }).click(); await settle(u.page, 150)
    await u.page.fill('#uv-date', ist(80)); await save.click(); await settle(u.page, 200)
    check(/Pick a day on or after \d{1,2} [A-Z][a-z]{2}/.test(await u.page.locator('.formpage').innerText()), 'a day before the newest value in the list is refused in words')
    check((await stateHoldings(u.page)).find((x) => x.id === 'o1').values.length === 1, 'and nothing was written')
    await u.page.fill('#uv-date', TODAY)
    await save.click(); await settle(u.page, 300)
    check(/Saved 3 values/.test(await u.page.locator(`${NW} .toast`).innerText().catch(() => '')), 'back on Net worth: a "Saved 3 values" toast (F11-3e)')
    const sv = await stateHoldings(u.page)
    const lastOf = (id) => sv.find((x) => x.id === id).values.at(-1)
    check(lastOf('o1').amount === '435000' && lastOf('o1').date === TODAY, 'changed value saved, dated today')
    check(lastOf('o2').amount === '210000' && lastOf('o2').date === TODAY && lastOf('o3').amount === '615000' && lastOf('o3').date === TODAY, 'unchanged values saved as checked today')
    const after = await text(u.page)
    check(!/Update \d+ value/.test(after) && /Add to net worth/.test(after), 'back on Net worth: nothing old, so the foot button is Add to net worth')
    check((u.errors).length === 0, `no console errors ${u.errors.join('|')}`)
    await u.close()
  }

  // ---- update, add, delete, reload, restore
  const o = await openApp(app, { data: data(SAMPLE), font: 100 })
  const { page } = o
  await toPortfolio(page)
  await showAmounts(page)
  await page.locator('.tap-row', { hasText: 'Mutual funds' }).click(); await settle(page, 300)
  check((await page.locator('.formpage h1, .formpage h2').first().innerText().catch(() => '')).includes('Update value') || (await page.locator('.formpage').innerText()).includes('Update value'), 'update page opens, titled Update value')
  check((await page.inputValue('#pfu-amount')) === '840000', 'the number is pre-filled with the last value')
  await page.locator('.formpage .link-btn', { hasText: 'Change' }).click(); await settle(page, 150)
  check((await page.inputValue('#pfu-date')) === TODAY, 'the date defaults to today')
  await shot(page, 'update-sheet')
  await page.fill('#pfu-amount', '900000')
  await page.locator('.formpage .btn--primary', { hasText: 'Update value' }).click(); await settle(page, 300)
  let t = await text(page)
  check(/9,00,000/.test(t), 'new value shown on the row')
  let h = (await stateHoldings(page)).find((x) => x.id === 'h3')
  check(h.values.length === 2 && h.values[1].date === TODAY && h.values[1].amount === '900000', `history kept, new value dated today (${JSON.stringify(h.values)})`)
  check(!/Update \d+ value/.test(t) && /Add to net worth/.test(t) && !/ · old/.test(t), 'nothing old any more: no Update button (Add to net worth instead), no "old" word')
  // same day again: replaces
  await page.locator('.tap-row', { hasText: 'Mutual funds' }).click(); await settle(page, 300)
  check(/already has a value/.test(await page.locator('.formpage').innerText()), 'the sheet says today already has a value (saving replaces)')
  await page.fill('#pfu-amount', '910000')
  await page.locator('.formpage .btn--primary', { hasText: 'Update value' }).click(); await settle(page, 300)
  h = (await stateHoldings(page)).find((x) => x.id === 'h3')
  check(h.values.length === 2 && h.values[1].amount === '910000', 'a second save on the same day REPLACES that day (still 2 values)')
  // bad amount in the update sheet
  await page.locator('.tap-row', { hasText: 'Gold' }).click(); await settle(page, 300)
  await page.fill('#pfu-amount', '')
  await page.locator('.formpage .btn--primary', { hasText: 'Update value' }).click(); await settle(page, 200)
  check(/Enter an amount above zero/.test(await page.locator('.formpage').innerText()), 'empty amount shows a plain error')
  await page.fill('#pfu-amount', '-5'); await settle(page, 100)
  check(/minus sign is not used/i.test(await page.locator('.formpage').innerText()) || (await page.inputValue('#pfu-amount')) === '5', 'a typed minus is refused or dropped')
  await page.keyboard.press('Escape'); await settle(page, 200)
  if (await page.locator('.expense__discard').count()) { await page.locator('.expense__discard .btn--danger').click(); await settle(page, 200) }

  // add
  await page.locator(`${NW} .btn--primary`, { hasText: /^Add to net worth$/ }).click(); await settle(page, 300)
  await shot(page, 'add-sheet')
  await page.locator('.formpage .btn--primary', { hasText: /^Add$/ }).click(); await settle(page, 200)
  const errs = await page.locator('.formpage').innerText()
  check(/Add a name/.test(errs) && /Pick a type/.test(errs) && /Enter an amount above ₹0/.test(errs), 'add with nothing filled: names every required field')
  await shot(page, 'add-sheet-errors')
  await page.fill('#pf-name', 'Car loan')
  await page.locator('.nwside__opt', { hasText: 'I owe' }).click(); await settle(page, 150)
  const chips = await page.locator('.formpage .chips .chip').allInnerTexts()
  check(chips.join('|') === 'Home loan|Car loan|Personal loan|Education loan|Gold loan|Owed to a person|Other', 'I owe shows the seven owe types')
  await page.locator('.formpage .chip', { hasText: /^Other$/ }).click(); await settle(page, 150)
  await page.fill('#pf-amount', '4,50,000')
  await page.locator('.formpage .link-btn', { hasText: 'Change' }).click(); await settle(page, 150)
  await page.fill('#pf-date', ist(-2)); await settle(page, 100)
  await page.locator('.formpage .btn--primary', { hasText: /^Add$/ }).click(); await settle(page, 200)
  check(/future/.test(await page.locator('.formpage').innerText()), 'a future date is refused in words')
  await page.fill('#pf-date', TODAY)
  await page.locator('.formpage .btn--primary', { hasText: /^Add$/ }).click(); await settle(page, 300)
  t = await text(page)
  check(/Car loan/.test(t) && /Other loan/.test(t) && /updated \d{1,2} [A-Z][a-z]{2}/.test(t), 'new holding appears under What you owe, with its type and day')
  h = (await stateHoldings(page)).find((x) => x.name === 'Car loan')
  check(h && h.kind === 'loan' && h.values[0].amount === '450000' && h.deletedAt === null, 'stored cleanly (plain amount, kind loan)')

  // delete + undo: the total and the own and owe columns move with it
  const figures = async () => ({ hero: await page.locator(`${NW} .budget__hero`).innerText(), cols: (await page.locator(`${NW} .networth__col2 .budget__amt`).allInnerTexts()).join('|') })
  let f = await figures()
  check(f.hero === '−₹17,85,000' && f.cols === '₹24,65,000|₹42,50,000', `before remove: total −₹17,85,000, own ₹24,65,000, owe ₹42,50,000 (${JSON.stringify(f)})`)
  await page.locator('.tap-row', { hasText: 'EPF' }).click(); await settle(page, 300)
  await page.locator('.formpage .link-btn--danger', { hasText: 'Remove from net worth' }).click(); await settle(page, 300)
  t = await text(page)
  check(!/EPF/.test(t), 'removed row is gone from the list')
  f = await figures()
  check(f.hero === '−₹23,95,000' && f.cols === '₹18,55,000|₹42,50,000', `after remove: total −₹23,95,000 and own ₹18,55,000 (${JSON.stringify(f)})`)
  await shot(page, 'removed-snack')
  check((await page.locator('.snack').innerText()).includes('Removed "EPF"'), 'a message says what was removed')
  await page.locator('.snack button', { hasText: 'Undo' }).click(); await settle(page, 300)
  t = await text(page)
  check(/EPF/.test(t), 'Undo brings it back')
  f = await figures()
  check(f.hero === '−₹17,85,000' && f.cols === '₹24,65,000|₹42,50,000', `after Undo: the total and both columns are back (${JSON.stringify(f)})`)
  h = (await stateHoldings(page)).find((x) => x.id === 'h5')
  check(h.deletedAt === null && h.values.length === 1, 'and in storage, with its history')

  // reload keeps data
  await settle(page, 600)
  await page.reload(); await page.waitForSelector('.app'); await settle(page, 300)
  await toPortfolio(page)
  t = await text(page)
  check(/Car loan/.test(t) && /Mutual funds/.test(t), 'reload keeps the data')
  check(/••••/.test(t) && !/9,10,000/.test(t), 'and amounts are hidden again after reload (never saved)')
  const raw = JSON.stringify(await stored(page))
  check(!/hid(e|den)/i.test(raw), 'storage holds no hide flag')

  // backup round trip
  await tab(page, 'Calculate'); await settle(page, 200)
  await page.click('[aria-label=Settings]'); await settle(page, 200)
  await page.click('text=Backup and export'); await settle(page, 200)
  const [dl] = await Promise.all([page.waitForEvent('download', { timeout: 20000 }), page.click('text=Export a backup')])
  const file = readFileSync(await dl.path(), 'utf8')
  const exported = JSON.parse(file).data
  check(Array.isArray(exported.portfolio) && exported.portfolio.length === 7, 'the backup file holds the 7 holdings')
  check(JSON.parse(file).schemaVersion === 4, 'schema version is 4 (the R1 Phase 1 bump; Portfolio added none)')
  const b = await openApp(app, { data: data(null), font: 100 })
  await b.page.click('[aria-label=Settings]'); await settle(b.page, 200)
  await b.page.click('text=Backup and export'); await settle(b.page, 200)
  await b.page.setInputFiles('input[type=file]', { name: 'b.json', mimeType: 'application/json', buffer: Buffer.from(file) }); await settle(b.page, 300)
  await b.page.click('.confirm .btn--primary'); await settle(b.page, 400)
  const restored = (await stored(b.page)).portfolio
  check(JSON.stringify(restored) === JSON.stringify(exported.portfolio), 'restore into a fresh app: portfolio identical')
  await b.close()

  // old backup (no portfolio) loads empty
  const c = await openApp(app, { data: data(null), font: 100 })
  check(((await stored(c.page))?.portfolio ?? []).length === 0, 'old data with no portfolio loads empty')
  await c.close()
  check(o.errors.length === 0, `no console errors in the whole flow ${o.errors.join('|')}`)
  await o.close()

  // ---- Card bills from Budget (Step 6.7): one live card counted once, a typed Card due flagged, a deleted card gone; Back lands on its row
  {
    const inst = (o) => ({ rewardNote: '', deletedAt: null, network: 'visa', bank: 'HDFC', last4: '4412', statementDay: 2, dueDay: 5, creditLimit: '150000', kind: 'credit', ...o })
    const ex = (id, amount, instrumentId) => ({ id, date: TODAY, amount, categoryId: 'k1', mode: 'credit', instrumentId, note: id, deletedAt: null })
    const cardBudget = { ...budget, instruments: [inst({ id: 'cc1', name: 'HDFC Regalia' }), inst({ id: 'cc2', name: 'Gone card', last4: '9999', deletedAt: Date.now() - 86_400_000 })], expenses: [ex('x1', '38000', 'cc1'), ex('x2', '9000', 'cc2')] }
    const cb = await openApp(app, { data: { ...data([hold('b1', 'HDFC Savings', 'bank', 1, '100000'), hold('c1', 'Old card', 'card_debt', 3, '20000')]), budget: cardBudget }, font: 100 })
    await toPortfolio(cb.page); await showAmounts(cb.page); await settle(cb.page)
    const ct = await text(cb.page)
    const group = cb.page.locator(`${NW} .networth__cat[aria-label="Card bills"]`)
    check((await group.locator('.networth__count').innerText()) === '2' && (await group.locator('.networth__cathead > .budget__amt').innerText()) === '−₹58,000', 'Card bills: 2 (the card once, the typed due once), −₹58,000')
    check(/from Budget · match it to your statement/.test(ct) && /typed by you · updated/.test(ct) && /Typed by you and from Budget both count/.test(ct), 'Card bills: from Budget note, typed by you note, both-count note')
    check(!/Gone card/.test(ct) && !/9,000/.test(ct), 'a deleted card is not listed')
    check((await cb.page.locator(`${NW} .networth__col2 .budget__amt`).allInnerTexts()).join('|') === '₹1,00,000|₹58,000', 'You owe counts the card bill and the typed due')
    check((await cb.page.locator(`${NW} [data-card="cc1"]`).getAttribute('aria-label')).includes('₹38,000'), 'the card bill row says its amount to a screen reader')
    await shot(cb.page, 'card-bills')
    await cb.page.locator(`${NW} [data-card="cc1"]`).click(); await settle(cb.page, 400)
    check(/HDFC Regalia/.test(await cb.page.locator('.screen').last().innerText()), 'tapping the card bill opens the card')
    await cb.page.locator('.screen').last().getByRole('button', { name: 'Back' }).first().click(); await settle(cb.page, 400)
    check(await cb.page.evaluate(() => document.activeElement?.getAttribute('data-card') === 'cc1'), `Back lands on Net worth with the focus on that card bill row (${await cb.page.evaluate(() => document.activeElement?.tagName + ' ' + (document.activeElement?.getAttribute('aria-label') ?? ''))})`)
    check(cb.errors.length === 0, `card bills: no console errors ${cb.errors.join('|')}`)
    await cb.close()
  }

  // ---- the ₹0 line (Step 6.8, F11-3c), Past values bars (F11-7) and Edit's locked own or owe (F11-6)
  {
    const z = await openApp(app, { data: data([hold('b1', 'Bank', 'bank', 1, '100000', [{ date: ist(100), amount: '100000' }]), hold('l1', 'Home loan', 'home_loan', 1, '300000', [{ date: ist(70), amount: '320000' }])]), font: 100 })
    await toPortfolio(z.page); await showAmounts(z.page); await settle(z.page)
    check((await z.page.locator(`${NW} .networth__zeroline`).count()) === 1 && (await z.page.locator(`${NW} .networth__zerolabel`).innerText()) === 'Line is ₹0', 'below zero: the ₹0 line, labelled "Line is ₹0"')
    const under = await z.page.locator(`${NW} .networth__bar--under`).evaluateAll((els) => els.map((e) => e.getBoundingClientRect().height))
    check(under.length > 0 && under.every((x) => x > 0), `the months below zero hang under the line with a height (${under.join(',')})`)
    await shot(z.page, 'zero-line')
    await z.close()

    const pv = await openApp(app, { data: data([hold('a1', 'Axis Bluechip', 'mutual_funds', 2, '540000', [{ date: ist(160), amount: '300000' }, { date: ist(100), amount: '350000' }, { date: ist(70), amount: '420000' }, { date: ist(40), amount: '500000' }])], {}, 'light'), font: 100, width: 412 })
    await toPortfolio(pv.page); await showAmounts(pv.page); await settle(pv.page)
    await pv.page.locator('.tap-row', { hasText: 'Axis Bluechip' }).click(); await settle(pv.page, 300)
    await pv.page.locator('.formpage .link-btn', { hasText: 'See all 5' }).click(); await settle(pv.page, 300)
    const bars = await pv.page.locator('.nwpast__chart .networth__bar').evaluateAll((els) => els.map((e) => { const r = e.getBoundingClientRect(); return { h: r.height, x: Math.round(r.left) } }))
    check(bars.length === 5 && bars.every((b) => b.h > 0), `Past values: five bars, each with a height (${bars.map((b) => b.h).join(',')})`)
    check(new Set(bars.map((b) => b.x)).size === 5 && bars.every((b, i) => i === 0 || b.x > bars[i - 1].x), 'Past values: the bars stand side by side, oldest first')
    check(bars[4].h > bars[0].h, 'Past values: the latest (larger) value has the taller bar')
    const monthsY = await pv.page.locator('.nwpast__chart .networth__month').evaluateAll((els) => els.map((e) => Math.round(e.getBoundingClientRect().top)))
    check(new Set(monthsY).size === 1, 'Past values: the month labels sit on one line')
    await shot(pv.page, 'past-values-light')
    await pv.page.locator('.formpage').last().getByRole('button', { name: 'Back' }).first().click(); await settle(pv.page, 300)
    await pv.page.locator('.formpage .tap-row', { hasText: 'Edit name or type' }).click(); await settle(pv.page, 300)
    const sides = await pv.page.locator('.formpage .nwside__opt').evaluateAll((els) => els.map((e) => `${e.textContent}:${e.getAttribute('aria-checked')}:${e.disabled}`))
    check(sides.join('|') === 'I own:true:false|I owe:false:true', `Edit: own or owe is locked, I own chosen, I owe disabled (${sides.join('|')})`)
    check(/can't switch to I owe/.test(await pv.page.locator('.formpage').last().innerText()), 'Edit: the lock says why in words')
    check(pv.errors.length === 0, `past values: no console errors ${pv.errors.join('|')}`)
    await pv.close()
  }

  // ---- 200% font, crore-sized amounts: a number is never split across lines
  {
    const big = [
      hold('g1', 'HDFC Savings', 'bank', 2, '12345678', [{ date: ist(120), amount: '12000000' }, { date: ist(90), amount: '12100000' }, { date: ist(60), amount: '12200000' }]),
      hold('g2', 'Mirae Asset', 'mutual_funds', 3, '1234567'),
      hold('g3', 'Home loan', 'home_loan', 4, '23456789'),
    ]
    const g = await openApp(app, { data: data(big), font: 200 })
    await toPortfolio(g.page); await showAmounts(g.page); await settle(g.page, 300)
    const oneLine = (sel) => (typeof sel === 'string' ? g.page.locator(sel) : sel).evaluateAll((els) => els.map((e) => { const cs = getComputedStyle(e); const lh = parseFloat(cs.lineHeight) || parseFloat(cs.fontSize) * 1.5; return { t: e.textContent, ok: e.getBoundingClientRect().height < lh * 1.5 && e.scrollWidth <= e.clientWidth + 1 } }))
    const heads = await oneLine(`${NW} .networth__cathead > .budget__amt`)
    check(heads.length >= 3 && heads.every((x) => x.ok), `200%: every group total is on one line (${heads.map((x) => `${x.t}:${x.ok}`).join(' ')})`)
    const rowsAmt = await oneLine(`${NW} .networth__row > .budget__amt`)
    check(rowsAmt.every((x) => x.ok), `200%: every row amount is on one line (${rowsAmt.map((x) => `${x.t}:${x.ok}`).join(' ')})`)
    check((await overflowing(g.page)).length === 0, '200%: no sideways overflow on Net worth')
    await shot(g.page, 'crore-200')
    await g.page.locator('.tap-row', { hasText: 'HDFC Savings' }).click(); await settle(g.page, 400)
    const hero = await oneLine('.formpage .nwhold__amt')
    check(hero.length === 1 && hero[0].ok, `200%: the holding's big figure is on one line (${hero.map((x) => x.t).join()})`)
    const recent = await oneLine('.formpage .nwpast > .budget__amt')
    check(recent.length === 3 && recent.every((x) => x.ok), `200%: the past values are each on one line (${recent.map((x) => `${x.t}:${x.ok}`).join(' ')})`)
    await shot(g.page, 'crore-200-holding')
    await g.page.locator('.formpage .link-btn', { hasText: 'See all 4' }).click(); await settle(g.page, 400)
    const all = await oneLine(g.page.locator('.formpage').last().locator('.nwpast > .budget__amt'))
    const pvHero = await oneLine(g.page.locator('.formpage').last().locator('.nwhold__amt'))
    check(all.length === 4 && all.every((x) => x.ok) && pvHero.every((x) => x.ok), `200%: Past values, the big figure and every row on one line (${all.map((x) => `${x.t}:${x.ok}`).join(' ')})`)
    check((await overflowing(g.page)).length === 0, '200%: no sideways overflow on Past values')
    await shot(g.page, 'crore-200-past')
    check(g.errors.length === 0, `200%: no console errors ${g.errors.join('|')}`)
    await g.close()
  }

  // ---- Budget off hides the entry
  const off = await openApp(app, { data: data(SAMPLE, { modules: { budget: false, notes: true } }), font: 100 })
  const tabs = await off.page.locator('.tabbar .tab span').allTextContents()
  check(!tabs.includes('Budget'), `Budget off: no Budget tab (${tabs.join(', ')}), so no Net worth view`)
  check(((await stored(off.page))?.portfolio ?? []).length === 6, 'Budget off: the data stays in storage')
  await off.close()
  const on = await openApp(app, { data: data(SAMPLE, { modules: { budget: true, notes: true } }), font: 100 })
  await tab(on.page, 'Budget'); await settle(on.page)
  check((await on.page.getByRole('button', { name: 'Net worth', exact: true }).count()) === 1, 'Budget on: the Net worth icon is in Budget home\'s header')
  await shot(on.page, 'budget-home-switch')
  await on.close()
} finally {
  await app.stop()
}
console.log(failed === 0 ? '\nAll Portfolio checks passed' : `\n${failed} FAILED`)
process.exit(failed === 0 ? 0 : 1)

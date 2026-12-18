// Budget > Categories and cards > a card: the card page (R4-3, F10-8d / F10-8e). SHOTS=<dir> also writes screenshots.
import { startApp, openApp, tab, overflowing, budgetGo } from './lib.mjs'
let pass = 0, fail = 0
const check = (n, ok, x = '') => { ok ? pass++ : fail++; console.log(`${ok ? 'PASS' : 'FAIL'} ${n} ${ok ? '' : x}`) }
const now = new Date(2026, 11, 3, 12).getTime()
const inst = (o) => ({ rewardNote: '', deletedAt: null, network: null, bank: 'HDFC', last4: '4412', ...o })
const e = (id, date, amount, o = {}) => ({ id, date, amount, categoryId: 'c1', mode: 'credit', instrumentId: 'cc1', note: id, deletedAt: null, ...o })
const mk = (expenses, cc = {}) => ({
  schemaVersion: 3, settings: {}, history: [], cards: [], reminders: [], memory: null, input: { expr: '', fresh: false },
  budget: {
    overall: null, categories: [{ id: 'c1', name: 'Shopping', limit: null, parentId: null, deletedAt: null }],
    instruments: [inst({ id: 'cc1', name: 'HDFC Regalia', kind: 'credit', network: 'visa', statementDay: 2, dueDay: 5, creditLimit: '150000', ...cc }), inst({ id: 'dc1', name: 'ICICI debit', kind: 'debit', bank: 'ICICI', last4: '2210', network: 'visa' })],
    recurring: [{ id: 'r1', kind: 'bill', title: 'Netflix', amount: '649', repeat: 'monthly', categoryId: null, mode: 'credit', instrumentId: 'cc1', cardId: null, deletedAt: null }],
    expenses,
  },
})
const owing = mk([e('a', '2026-11-20', '9000'), e('b', '2026-12-03', '400'), e('p', '2026-12-03', '5400', { categoryId: null, mode: null, settlement: 'cardBill' })])
const ahead = mk([e('a', '2026-11-20', '1000'), e('p', '2026-12-03', '1500', { categoryId: null, mode: null, settlement: 'cardBill' })])
const settled = mk([e('a', '2026-11-20', '1000'), e('p', '2026-12-03', '1000', { categoryId: null, mode: null, settlement: 'cardBill' })])
const shots = process.env.SHOTS
const toCard = async (page, name) => {
  await tab(page, 'Budget'); await budgetGo(page, 'Categories and cards')
  const man = page.locator('.screen[aria-label="Categories and cards"]')
  await man.getByRole('radio', { name: 'Cards', exact: true }).click()
  await man.locator('.navrow', { hasText: name }).click()
  await page.locator(`.screen[aria-label="${name}"]`).waitFor()
}
const app = await startApp()
try {
  {
    const { page, errors, close } = await openApp(app, { data: owing, now })
    await toCard(page, 'HDFC Regalia')
    const s = page.locator('.screen[aria-label="HDFC Regalia"]')
    const t = await s.innerText()
    check('owed is all-time', (await s.getByTestId('card-owed').innerText()).includes('4,000'), t)
    check('bill due date and days', (await s.getByTestId('card-due').innerText()) === '5 Dec' && t.includes('in 2 days'), t)
    check('credit used and free', t.includes('₹4,000 of ₹1,50,000 used') && t.includes('₹1,46,000 free'), t)
    check('statement day', t.includes('Statement on the 2nd'))
    check('key points', ['Spent this cycle', 'Last payment', 'Recurring on this card', 'Most spent on'].every((x) => t.includes(x)), t)
    check('no Close this card (later)', !t.includes('Close this card'))
    check('entries row has the count', /See entries[\s\S]*\d/.test(t))
    if (shots) { await page.screenshot({ path: `${shots}/${process.env.SHOT_NAME ?? 'owed'}.png` }); }
    const sw = s.getByRole('switch', { name: 'Bill reminder' })
    await sw.click(); check('reminder switch on', (await sw.getAttribute('aria-checked')) === 'true')
    await s.getByRole('button', { name: /See entries/ }).click()
    await page.waitForTimeout(300)
    check('See entries opens every entry for this card', (await page.locator('.screen').last().innerText()).includes('Every entry'))
    await page.locator('.screen').last().getByRole('button', { name: 'Back' }).first().click(); await page.waitForTimeout(250)
    await s.getByRole('button', { name: /Edit details/ }).click()
    check('Edit details opens the form', (await page.locator('.formpage').count()) === 1)
    check('no overflow', (await overflowing(page)).length === 0, JSON.stringify(await overflowing(page)))
    check('no console errors', errors.length === 0, errors.join('|'))
    await close()
  }
  {
    // B-26 focus (Phase 4 review): the title takes focus on open; Back from the bill page lands on its row, Back from the card page on the card's row.
    const { page, errors, close } = await openApp(app, { data: owing, now })
    await toCard(page, 'HDFC Regalia')
    const s = page.locator('.screen[aria-label="HDFC Regalia"]')
    await page.waitForTimeout(150)
    check('focus: card page title on open', await page.evaluate(() => document.activeElement?.closest('.screen-header') !== null || document.activeElement?.tagName === 'H1' || document.activeElement?.tagName === 'H2'), await page.evaluate(() => document.activeElement?.outerHTML.slice(0, 120)))
    await s.getByRole('button', { name: /Bill and payments/ }).click()
    await page.locator('.formpage').waitFor()
    await page.locator('.formpage').getByRole('button', { name: 'Back' }).first().click(); await page.waitForTimeout(400)
    check('focus: bill page Back lands on Bill and payments', await page.evaluate(() => (document.activeElement?.textContent ?? '').includes('Bill and payments')), await page.evaluate(() => document.activeElement?.outerHTML.slice(0, 160)))
    await s.getByRole('button', { name: 'Back' }).first().click(); await page.waitForTimeout(400)
    check('focus: card page Back lands on the card row', await page.evaluate(() => (document.activeElement?.textContent ?? '').includes('HDFC Regalia') && document.activeElement !== document.body), await page.evaluate(() => document.activeElement?.outerHTML.slice(0, 160)))
    check('focus: no console errors', errors.length === 0, errors.join('|'))
    await close()
  }
  for (const [name, d, want] of [['credit', ahead, '₹500 credit'], ['paid', settled, 'Nothing due']]) {
    const { page, close } = await openApp(app, { data: d, now })
    await toCard(page, 'HDFC Regalia')
    const t = await page.locator('.screen[aria-label="HDFC Regalia"]').innerText()
    check(`${name}: ${want}`, t.includes(want), t)
    if (shots) await page.screenshot({ path: `${shots}/${name}.png` })
    await close()
  }
  {
    const { page, close } = await openApp(app, { data: owing, now })
    await toCard(page, 'ICICI debit')
    const t = await page.locator('.screen[aria-label="ICICI debit"]').innerText()
    check('debit card: no owed, no reminder', !t.includes('Owed') && !t.includes('Bill reminder'), t)
    await page.locator('.screen[aria-label="ICICI debit"]').getByRole('button', { name: 'Delete card or account' }).click()
    await page.getByRole("button", { name: "Delete card", exact: true }).click(); await page.waitForTimeout(300)
    check('delete leaves to the list', (await page.locator('.screen[aria-label="ICICI debit"]').count()) === 0)
    await close()
  }
} finally { await app.stop() }
console.log(`${pass} pass, ${fail} fail`); process.exit(fail ? 1 : 0)

// Budget > month menu > Cards and accounts: the Paid with page, Card bills, Manage, the empty page (R4-1, F6-1 / F6-1b / F6-4 / F6-2).
// SHOTS=<dir> also writes screenshots (360 dark, 412 light, 360 at 200% font).
import { startApp, openApp, tab, overflowing, budgetGo } from './lib.mjs'
let pass = 0, fail = 0
const check = (n, ok, x = '') => { ok ? pass++ : fail++; console.log(`${ok ? 'PASS' : 'FAIL'} ${n} ${ok ? '' : x}`) }
const now = new Date(2026, 11, 3, 12).getTime()
const inst = (o) => ({ rewardNote: '', deletedAt: null, network: null, bank: 'HDFC', last4: '4412', ...o })
const e = (id, date, amount, o = {}) => ({ id, date, amount, categoryId: 'c1', mode: 'credit', instrumentId: 'cc1', note: id, deletedAt: null, ...o })
const mk = (expenses, instruments, theme = 'dark') => ({
  schemaVersion: 3, settings: { theme }, history: [], cards: [], reminders: [], memory: null, input: { expr: '', fresh: false },
  budget: { overall: null, categories: [{ id: 'c1', name: 'Shopping', limit: null, parentId: null, deletedAt: null }], instruments, expenses },
})
const cards = [
  inst({ id: 'cc1', name: 'Tata Neo', kind: 'credit', network: 'visa', statementDay: 18, dueDay: 5, creditLimit: '150000' }),
  inst({ id: 'cc2', name: 'Amazon Pay', bank: 'ICICI', last4: '9007', kind: 'credit', network: 'visa', statementDay: 2, dueDay: 20 }),
  inst({ id: 'bk1', name: 'HDFC Savings', kind: 'bank', last4: '4412' }),
  inst({ id: 'dc1', name: 'ICICI debit', kind: 'debit', bank: 'ICICI', last4: '2210', network: 'visa' }),
]
const spend = [
  e('a', '2026-11-10', '9000'), e('b', '2026-12-01', '2800', { instrumentId: 'cc2' }),
  e('u', '2026-12-02', '6300', { mode: 'upi', instrumentId: 'bk1' }), e('d', '2026-12-02', '300', { mode: 'debit', instrumentId: 'dc1' }),
  e('c', '2026-12-02', '2000', { mode: 'cash', instrumentId: null }),
]
const owing = mk(spend, cards)
const part = mk([...spend, e('p', '2026-12-03', '5000', { categoryId: null, mode: null, settlement: 'cardBill' })], cards, 'light')
const empty = mk([e('c', '2026-12-02', '2000', { mode: 'cash', instrumentId: null })], [])
const shots = process.env.SHOTS
const shot = async (page, name) => { if (shots) await page.screenshot({ path: `${shots}/${name}.png` }) }
const toPaid = async (page) => {
  await tab(page, 'Budget'); await budgetGo(page, 'Cards and accounts')
  await page.locator('.screen[aria-label="Paid with"]').waitFor()
}
const app = await startApp()
try {
  {
    const { page, errors, close } = await openApp(app, { data: owing, now })
    await toPaid(page)
    const s = page.locator('.screen[aria-label="Paid with"]')
    const t = await s.innerText()
    check('total is the month', (await s.getByTestId('paid-total').innerText()).includes('11,400'), t)
    check('groups', ['Credit cards', 'Bank account and UPI', 'Cash', 'Card bills'].every((x) => t.includes(x)), t)
    check('debit sits with the account, UPI is not its own group', t.includes('ICICI debit') && !/^UPI$/m.test(t))
    check('card bills rows', t.includes('Due 5 Dec · in 2 days') && t.includes('Due 20 Dec · in 17 days'), t)
    check('recurring row', t.includes('See all recurring bills'))
    check('no overflow', (await overflowing(page)).length === 0, JSON.stringify(await overflowing(page)))
    await shot(page, 'paid-360-dark')
    await s.locator('.pw__bill').first().click()
    await page.locator('[data-testid="bill-tile"]').waitFor()
    check('a Card bills row opens the bill', true)
    await page.locator('.screen').last().getByRole('button', { name: 'Back' }).first().click(); await page.waitForTimeout(250)
    await s.getByRole('button', { name: 'Manage' }).click()
    const m = page.locator('.formpage, .screen').filter({ hasText: 'Cards and accounts' }).last()
    await m.waitFor()
    const mt = await m.innerText()
    check('Manage lists by kind', ['Bank accounts', 'Credit cards', 'Debit cards', 'Cash', 'Add a card or account'].every((x) => mt.includes(x)), mt)
    check('credit rows say bill day and owed', mt.includes('Bills 18th · due 5th') && mt.includes('owed'), mt)
    await shot(page, 'manage-360-dark')
    await m.getByRole('button', { name: 'Back' }).first().click(); await page.waitForTimeout(250)
    await s.getByRole('button', { name: 'Add expense' }).click()
    check('Add expense opens the add page', (await page.locator('.formpage').count()) >= 1)
    check('no console errors', errors.length === 0, errors.join('|'))
    await close()
  }
  {
    const { page, close } = await openApp(app, { data: part, now, width: 412, height: 915 })
    await toPaid(page)
    const t = await page.locator('.screen[aria-label="Paid with"]').innerText()
    check('part paid row', t.includes('Part paid · ₹5,000 of ₹9,000'), t)
    await shot(page, 'paid-412-light')
    await close()
  }
  {
    const { page, close } = await openApp(app, { data: owing, now, font: 200 })
    await toPaid(page)
    check('no overflow at 200%', (await overflowing(page)).length === 0, JSON.stringify(await overflowing(page)))
    await shot(page, 'paid-360-200')
    await close()
  }
  {
    const { page, close } = await openApp(app, { data: empty, now })
    await toPaid(page)
    const s = page.locator('.screen[aria-label="Paid with"]')
    const t = await s.innerText()
    check('empty: heading, chips, cash', t.includes('No cards or accounts added') && t.includes('Bank account') && t.includes('1 entry so far'), t)
    check('empty: no Manage, no add button', !t.includes('Manage') && (await s.getByRole('button', { name: 'Add a card or account' }).count()) === 0)
    await shot(page, 'empty-360-dark')
    await s.getByRole('button', { name: 'Credit card' }).click()
    check('a chip opens the form on that kind', (await page.locator('.formpage').innerText()).includes('Add credit card'))
    await close()
  }
} finally { await app.stop() }
console.log(`${pass} pass, ${fail} fail`); process.exit(fail ? 1 : 0)

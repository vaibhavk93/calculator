// Card bill page and Mark paid (R4-4, F6-5 to F6-7c). SHOTS=<dir> also writes screenshots.
import { startApp, openApp, tab, overflowing, budgetGo } from './lib.mjs'
let pass = 0, fail = 0
const check = (n, ok, x = '') => { ok ? pass++ : fail++; console.log(`${ok ? 'PASS' : 'FAIL'} ${n} ${ok ? '' : x}`) }
const now = new Date(2026, 11, 20, 12).getTime()
const e = (id, date, amount, o = {}) => ({ id, date, amount, categoryId: null, mode: 'credit', instrumentId: 'cc1', note: id, deletedAt: null, ...o })
const mk = () => ({
  schemaVersion: 3, settings: {}, history: [], cards: [], reminders: [], memory: null, input: { expr: '', fresh: false },
  budget: {
    overall: null, categories: [],
    instruments: [
      { id: 'cc1', name: 'Tata Neo', kind: 'credit', network: 'visa', bank: 'HDFC', last4: '4412', rewardNote: '', deletedAt: null, statementDay: 18, dueDay: 5, creditLimit: '150000' },
      { id: 'sv', name: 'HDFC Savings', kind: 'bank', bank: 'HDFC', last4: '9001', rewardNote: '', deletedAt: null, network: null },
    ],
    recurring: [],
    expenses: [e('a', '2026-11-10', '8250'), e('p0', '2026-12-03', '8250', { mode: null, settlement: 'cardBill', paidFrom: 'sv' }), e('b', '2026-12-10', '9000')],
  },
})
const shots = process.env.SHOTS
const open = async (page) => {
  await tab(page, 'Budget'); await budgetGo(page, 'Categories and cards')
  const man = page.locator('.screen[aria-label="Categories and cards"]')
  await man.getByRole('radio', { name: 'Cards', exact: true }).click()
  await man.locator('.navrow', { hasText: 'Tata Neo' }).click()
  await page.locator('.screen[aria-label="Tata Neo"]').waitFor()
  await page.getByRole('button', { name: /Bill and payments/ }).click()
  await page.locator('[data-testid="bill-tile"]').waitFor()
}
const app = await startApp()
try {
  for (const [label, o] of [['360-dark', { width: 360 }], ['412-light', { width: 412, height: 915, theme: 'light' }], ['360-200pct', { width: 360, font: 200 }]]) {
    const { page, errors, close } = await openApp(app, { data: { ...mk(), settings: o.theme ? { theme: o.theme } : {} }, now, ...o })
    await open(page)
    const t = await page.locator('.formpage').innerText()
    if (label === '360-dark') {
      check('bill shows amount and Upcoming', t.includes('₹9,000') && t.includes('Upcoming'), t)
      check('title is Name · bank · last 4', t.includes('Tata Neo · HDFC · 4412'), t)
    }
    if (shots) await page.screenshot({ path: `${shots}/${label}-bill.png` })
    await page.getByRole('button', { name: 'Mark paid' }).click()
    await page.locator('.sheet').waitFor()
    if (shots) await page.screenshot({ path: `${shots}/${label}-sheet.png` })
    check(`${label} sheet prefilled`, (await page.locator('#mp-amount').inputValue()) === '9000')
    if (label === '360-dark') {
      await page.fill('#mp-amount', '5000')
      await page.locator('.sheet__foot .btn').click()
      await page.waitForTimeout(300)
      const t2 = await page.locator('.formpage').innerText()
      check('part paid: still owed 4,000 and Pay the rest', t2.includes('Part paid') && t2.includes('₹4,000') && t2.includes('Pay the rest'), t2)
      check('undo bar shown', (await page.locator('.snack').count()) === 1)
      await page.getByRole('button', { name: 'Pay the rest' }).click()
      await page.locator('.sheet').waitFor()
      await page.locator('.sheet__foot .btn').click()
      await page.waitForTimeout(300)
      const t3 = await page.locator('.formpage').innerText()
      check('two payments both listed, paid in full', t3.includes('Paid in full') && t3.includes('Payments on this bill') && /₹5,000[\s\S]*₹4,000|₹4,000[\s\S]*₹5,000/.test(t3), t3)
      if (shots) await page.screenshot({ path: `${shots}/${label}-paid-in-two.png` })
      await page.locator('.snack').getByRole('button', { name: /Undo/ }).click()
      await page.waitForTimeout(300)
      check('undo of last payment returns to part paid', (await page.locator('.formpage').innerText()).includes('Part paid'))
    }
    check(`${label} no overflow`, (await overflowing(page)).length === 0, JSON.stringify(await overflowing(page)))
    check(`${label} no console errors`, errors.length === 0, errors.join('|'))
    await close()
  }
  {
    const { page, close } = await openApp(app, { data: mk(), now })
    await open(page)
    await page.getByRole('button', { name: 'Mark paid' }).click()
    await page.fill('#mp-amount', '9500')
    await page.locator('.sheet__foot .btn').click()
    check('more than bill asks what the extra is', (await page.locator('.sheet').innerText()).includes('Say what the extra'))
    if (shots) await page.screenshot({ path: `${shots}/more-ask.png` })
    await page.getByRole('radio', { name: 'Paid ahead' }).click()
    await page.locator('.sheet__foot .btn').click()
    await page.waitForTimeout(300)
    const t = await page.locator('.formpage').innerText()
    check('paid ahead keeps credit', t.includes('₹500 paid ahead'), t)
    await close()
  }
} finally { await app.stop() }
console.log(`${pass} pass, ${fail} fail`)
process.exit(fail ? 1 : 0)

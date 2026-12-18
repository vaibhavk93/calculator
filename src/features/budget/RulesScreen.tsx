import { useEffect, useState } from 'react'
import { FormField } from '../../components/FormField'
import { GuardedFooter, useDiscardGuard } from '../../components/discardGuard'
import { Icon } from '../../components/Icon'
import { PickerSelect } from '../../components/PickerSelect'
import { ScreenHeader } from '../../components/ScreenHeader'
import { Sheet } from '../../components/Sheet'
import { useApp } from '../../components/StoreProvider'
import { useBackHandler } from '../../components/useBackHandler'
import { categoryName, categoryUsable, cleanRuleMatch, MAX_RULES, RULE_MAX } from '../../lib/budget'
import { AUTO_AFTER, type LearnedPayee } from '../../lib/inbox'
import { MERCHANTS } from '../../lib/merchants'
import { categoryPickOptions } from './formKit'

const KNOWN_NAMED = 4 // Swiggy, Zomato, Amazon and Uber are named on the page; the rest is a count

/** "blinkit" to "Blinkit": how a learned payee is shown. */
export const payeeName = (key: string): string => key.replace(/\b\p{L}/gu, (c) => c.toUpperCase())

/** Two dots: how many times in a row the person tagged it the same way, up to the two that make Calc pick for them. */
const Dots = ({ n }: { n: number }) => (
  <span className="lp__dots" aria-hidden="true">
    <i className={n >= 1 ? 'on' : ''} />
    <i className={n >= AUTO_AFTER ? 'on' : ''} />
  </span>
)

/** One learned payee: change its category or forget it. A short sheet, since it is one quick choice. */
function LearnedSheet({ item, onClose }: { item: LearnedPayee; onClose: () => void }) {
  const budget = useApp((s) => s.budget)
  const setLearned = useApp((s) => s.setLearned)
  const forgetLearned = useApp((s) => s.forgetLearned)
  const name = payeeName(item.key)
  const gone = !categoryUsable(budget, item.categoryId)
  return (
    <Sheet
      title={name}
      onClose={onClose}
      footer={
        <>
          <button type="button" className="btn btn--primary" onClick={onClose}>Done</button>
          <button type="button" className="btn btn--danger" aria-label={`Forget ${name}`} onClick={() => { forgetLearned(item.key); onClose() }}>Forget</button>
        </>
      }
    >
      <div className="lp__sheet">
        <p className="capture__text">
          {gone ? 'Its category was removed, so Calc asks you again until you pick one.'
            : item.count >= AUTO_AFTER ? `Tagged the same way ${item.count} times in a row. Calc picks it for you, unless it is a person.`
            : 'Tagged once. Calc asks you until you confirm it twice.'}
        </p>
        <FormField label="Category" htmlFor="lp-cat" hint="Changing it starts the count again">
          <PickerSelect id="lp-cat" label={`Category for ${name}`} title={`Category for ${name}`} value={gone ? '' : item.categoryId} placeholder="Pick a category" options={categoryPickOptions(budget)} onChange={(v) => setLearned(item.key, v)} />
        </FormField>
      </div>
    </Sheet>
  )
}

/** "Set a category for a shop": a rule, "when the merchant contains this word, use this category". A page, since it is a form. */
function RulePage({ onClose }: { onClose: () => void }) {
  const budget = useApp((s) => s.budget)
  const addRule = useApp((s) => s.addRule)
  const [text, setText] = useState('')
  const [cat, setCat] = useState('')
  const [submitted, setSubmitted] = useState(false)
  const checked = cleanRuleMatch(text)
  const textError = submitted && !checked.ok ? checked.error : null
  const catError = submitted && !cat ? 'Pick a category from the list' : null
  const submit = () => {
    setSubmitted(true)
    if (!checked.ok || !cat) return
    if (addRule(checked.value, cat)) onClose()
  }
  const guard = useDiscardGuard(text.trim() !== '' || cat !== '', onClose)
  return (
    <form className="screen" role="dialog" aria-modal="true" aria-label="Set a category for a shop" noValidate onSubmit={(e) => { e.preventDefault(); if (!guard.asking) submit() }}>
      <ScreenHeader title="Set a category for a shop" onBack={guard.requestClose} />
      <div className="screen__body">
        <div className="save">
          <FormField label="When the merchant contains" htmlFor="rule-text" required hint="A word such as swiggy. Not case sensitive. At least 3 letters." error={textError}>
            <input
              id="rule-text"
              className="field"
              value={text}
              maxLength={RULE_MAX}
              autoComplete="off"
              spellCheck={false}
              aria-required="true"
              aria-invalid={textError ? true : undefined}
              aria-describedby={textError ? 'rule-text-msg' : undefined}
              onChange={(e) => setText(e.target.value)}
            />
          </FormField>
          <FormField label="Use this category" htmlFor="rule-cat" required error={catError}>
            <PickerSelect id="rule-cat" label="Category" title="Category" value={cat} placeholder="Pick a category" options={categoryPickOptions(budget)} invalid={!!catError} describedBy={catError ? 'rule-cat-msg' : undefined} onChange={setCat} />
          </FormField>
        </div>
      </div>
      <div className="msg__foot">
        <GuardedFooter guard={guard} question="Discard this rule?">
          <button type="submit" className="btn btn--primary">Add rule</button>
        </GuardedFooter>
      </div>
    </form>
  )
}

/**
 * Learned payees (R1 boards F7-7 and F7-7b): how Calc picks the category for a bank message. What it learned from you comes first, then
 * what it already knows, then the shops you set yourself (your choice beats what it learned). Opened from Settings, Bank messages, and from Manage.
 */
export function RulesScreen({ onBack, toLearned = false }: { onBack: () => void; /** Opened from Settings > Learned payees: scrolls to that list. */ toLearned?: boolean }) {
  useBackHandler(true, onBack)
  const budget = useApp((s) => s.budget)
  const deleteRule = useApp((s) => s.deleteRule)
  const rules = budget.rules ?? []
  const learned = budget.learned ?? []
  const [open, setOpen] = useState<string | null>(null)
  const [adding, setAdding] = useState(false)
  useEffect(() => { if (toLearned) document.getElementById('learned')?.scrollIntoView?.({ block: 'start' }) }, [toLearned])
  const openItem = learned.find((l) => l.key === open)
  const more = Math.max(0, MERCHANTS.length - KNOWN_NAMED)

  return (
    <div className="screen" role="dialog" aria-modal="true" aria-label="Learned payees">
      <ScreenHeader title="Learned payees" onBack={onBack} />
      <div className="screen__body">
        <p className="lp__intro">When a bank message arrives, Calc picks the category for you. This page shows how it decides.</p>
        <div className="lp__demo" aria-hidden="true">
          <span className="lp__dl">Message says</span>
          <code className="lp__chip">blinkit</code>
          <Icon name="forward" size={16} />
          <span className="lp__dl">Calc picks</span>
          <span className="lp__chip lp__chip--cat">Groceries</span>
        </div>

        <section id="learned" className="lp__sect" aria-label="Learned from you">
          <h2 className="lp__head"><span>Learned from you</span><span className="lp__count">{learned.length}</span></h2>
          <p className="lp__help">Calc remembers each category you choose. After you confirm a payee twice, it picks for you.{learned.length > 0 ? ' Tap one to change or forget it.' : ''}</p>
          {learned.length === 0 && <p className="lp__none">Nothing yet. Add a payment from your bank messages and it shows up here.</p>}
          <div className="lp__list">{learned.map((l) => {
            const name = payeeName(l.key)
            const gone = !categoryUsable(budget, l.categoryId)
            const picks = !gone && l.count >= AUTO_AFTER
            return (
              <button key={l.key} type="button" className="lp__row tap-row" aria-label={`${name}, ${gone ? 'category removed' : categoryName(budget, l.categoryId)}, ${picks ? 'picks for you' : 'asks you'}`} aria-haspopup="dialog" onClick={() => setOpen(l.key)}>
                <span className="lp__txt">
                  <span className="lp__name">{name}</span>
                  <span className="lp__meta">{gone ? 'Category removed' : categoryName(budget, l.categoryId)}</span>
                </span>
                <span className="lp__state">
                  <span className={picks ? 'lp__pick lp__pick--on' : 'lp__pick'}>{picks ? 'Picks for you' : 'Asks you'}</span>
                  <Dots n={gone ? 0 : l.count} />
                </span>
                <Icon name="chevron" size={18} className="tap-row__chev" />
              </button>
            )
          })}</div>
        </section>

        <section className="lp__sect" aria-label="Built in">
          <h2 className="lp__head"><span>Built in</span><span className="lp__count">{MERCHANTS.length}</span></h2>
          <p className="lp__help">Calc already knows Swiggy, Zomato, Amazon, Uber and {more} more, so most payments need nothing from you.</p>
        </section>

        <section className="lp__sect" aria-label="Shops you set">
          {rules.length > 0 && <h2 className="lp__head"><span>Shops you set</span><span className="lp__count">{rules.length}</span></h2>}
          {rules.length > 0 && <p className="lp__help">Your choice beats what Calc learned. Use it when Calc keeps getting a shop wrong.</p>}
          {rules.length > 0 && <div className="lp__list">{rules.map((r) => {
            const gone = !categoryUsable(budget, r.categoryId)
            return (
              <div key={r.id} className="lp__row lp__row--rule">
                <span className="lp__txt">
                  <span className="lp__name">Name has “{r.match}”</span>
                  <span className="lp__meta">{gone ? `Category removed (${budget.categories.find((c) => c.id === r.categoryId)?.name ?? 'unknown'}). Not used until it is back.` : `Always ${categoryName(budget, r.categoryId)}`}</span>
                </span>
                <button type="button" className="icon-btn" aria-label={`Delete rule ${r.match}`} onClick={() => deleteRule(r.id)}><Icon name="trash" size={18} /></button>
              </div>
            )
          })}</div>}
          <div className="lp__add">
            <button type="button" className="btn" disabled={rules.length >= MAX_RULES} onClick={() => setAdding(true)}>Set a category for a shop</button>
            {rules.length >= MAX_RULES && <p className="lp__help">That is the most rules you can have ({MAX_RULES}).</p>}
          </div>
        </section>
      </div>
      {openItem && <LearnedSheet item={openItem} onClose={() => setOpen(null)} />}
      {adding && <RulePage onClose={() => setAdding(false)} />}
    </div>
  )
}

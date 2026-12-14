/**
 * Flow 1, F1-S01: the first time Budget opens with nothing in it.
 *
 * Shown once, while the person has no entries, no monthly limit and has not yet chosen either path (settings.budgetStart).
 * Two ways on, neither required: set a monthly limit (then straight on to the first expense), or just add an expense.
 * The "Getting started" section is the one place in Budget that carries a restrained outline and a bold current step, so
 * it is easy to see where Flow 1 begins; the current step is also marked `aria-current="step"`, so colour is never the
 * only signal.
 *
 * It says nothing it cannot know: no sample figures, no recommended limit, and no "left to spend" before a limit exists.
 * Design: docs/budget/canvas/F1-1b-First-Run-Cards.dc.html. Screen map: docs/budget/16-flow1-screen-map.md.
 */
export function FirstRun({ monthName, onSetLimit, onJustAdd }: { monthName: string; onSetLimit: () => void; onJustAdd: () => void }) {
  return (
    <section className="empty firstrun" aria-labelledby="firstrun-title">
      <h2 id="firstrun-title">Getting started</h2>
      <ol className="firstrun__steps" aria-label="Two steps, the first optional">
        <li aria-current="step">1. A monthly limit (optional)</li>
        <li>2. Your first expense</li>
      </ol>
      <p>Nothing in {monthName} yet. A limit lets Budget show what is left. You can add expenses first and set one later.</p>
      <button type="button" className="btn btn--primary" onClick={onSetLimit}>Set a monthly limit</button>
      <button type="button" className="btn" onClick={onJustAdd}>Just add an expense</button>
    </section>
  )
}

/**
 * Flow 1, the read-failure state. Calc started empty because its saved data could not be read, so "No spending yet" would be
 * a false statement about the person's money. The banner above explains in full; this says it again where the figures
 * would be and offers the way back. Adding is not offered: a session that could not read its data does not keep what is added.
 */
export function Unreadable({ damaged, onTryAgain, onSettings }: { damaged: boolean; onTryAgain: () => void; onSettings: () => void }) {
  return (
    <section className="empty firstrun firstrun--problem" aria-labelledby="unreadable-title">
      <h2 id="unreadable-title">Your budget could not be read</h2>
      <p>
        {damaged
          ? 'Your saved data is damaged. A copy is kept on this phone. If you have a backup, restore it from Settings.'
          : 'Calc could not open your saved data, so this is not your real budget. Nothing has been changed. Anything you add now would not be kept.'}
      </p>
      {damaged
        ? <button type="button" className="btn btn--primary" onClick={onSettings}>Open Settings</button>
        : <button type="button" className="btn btn--primary" onClick={onTryAgain}>Try again</button>}
    </section>
  )
}

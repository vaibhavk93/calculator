export const meta = {
  name: 'r1-phase1-networth-data',
  description: 'Build R1 Phase 1 data layer for Net worth (R1-1, R1-6, R1-7) in dependency order, with tests, reviews and fixes',
  phases: [
    { title: 'Map', detail: 'read-only code map', model: 'haiku' },
    { title: 'Design', detail: 'data design and test list', model: 'opus' },
    { title: 'Build', detail: 'R1-1 then R1-6 then R1-7, check after each' },
    { title: 'Review', detail: 'three independent reviewers', model: 'opus' },
    { title: 'Fix', detail: 'fix confirmed findings', model: 'opus' },
    { title: 'Verify', detail: 'check + build gate', model: 'sonnet' },
  ],
}

const ROOT = '/Users/vaibhavkumawat/Desktop/Personal/Cowork/Calculator'
const BASE = `Repo ${ROOT}, git branch r1/phase1-data (do NOT switch branches, do NOT commit, do NOT touch docs/budget/canvas or docs/budget/reviews). Follow CLAUDE.md strictly: layering engine <- lib <- store <- components <- features (enforced by src/architecture.test.ts); money is never a JS number (use D/Dec from the engine, decimal.js); everything read from storage goes through sanitize*; tool ids, field ids and stored kind ids NEVER change (saved data stores them) — only add new ids; old backups must still load. This phase is DATA AND LOGIC ONLY: no screen or CSS changes, except the minimum needed to keep the existing app compiling and behaving the same.
Spec (owner-approved, see ${ROOT}/docs/budget/26-build-plan.md "Roadmap from Design R1", ${ROOT}/docs/budget/27-net-worth-flow.md section 8, ${ROOT}/docs/budget/25-design-vs-app.md section 5 gaps 1, 13, 14, 15 — build the suggested defaults):
- R1-1: credit cards get one optional "Already owed when added" amount (decimal string), sanitised, in backup/export round trip, added into cardOutstanding (owed = opening amount + charges − Card bill payments). Not spending, never in any month total.
- R1-6: Net worth types. Own: Bank account, Fixed or recurring deposit, Stocks, Mutual funds, REITs and InvITs, Bonds, Sovereign gold bonds, Gold, Property, NPS, EPF, PPF, Other. Owe: Home loan, Car loan, Personal loan, Education loan, Gold loan, Owed to a person, Other (the existing 'loan' id becomes the owe-side "Other loan"/"Other"; keep existing ids, add new ones). The side (own/owe) is derived from the type. All owe types roll up as "Loans". Existing 'card_debt' holdings stay, flagged as typed by the user. Change since the last update = total now minus the total just before the most recent day any value was saved (gap 13). Save N values in one go (one action/one transaction, same date, unchanged values allowed and re-dated). Correct or remove one past value (not the only one).
- R1-7: Net worth card bills: one derived figure per credit card (including closed/deleted? follow gap 14 default: each credit card with owed above 0, closed ones too) using cardOutstanding from R1-1; never stored.
Gate: after each change run \`npm run check\` from ${ROOT} (typecheck + all unit tests); it must pass before you finish. Report only a short summary (what changed, files, tests added, check result).`

phase('Map')
const map = await agent(`${BASE}\n\nTask: READ-ONLY. Produce a precise code map for this phase: where Holding/HoldingKind/HoldingValue are defined (engine or lib?), every use of HoldingKind and KIND_LABEL/KIND_ONE in src (files and lines), portfolio store actions, sanitizePortfolio, persistence load/save and backup/export paths for portfolio and instruments, PayInstrument type and sanitizer, cardOutstanding and its callers, tests covering these (file names), the architecture gate rules. Under 500 words, file:line references. Do not edit anything.`, { label: 'map', phase: 'Map', model: 'haiku', effort: 'low' })

phase('Design')
const design = await agent(`${BASE}\n\nCode map:\n${map}\n\nTask: Write a short design note to ${ROOT}/docs/budget/r1-phase1-design.md (create it; the only file you write): for R1-1, R1-6, R1-7 give exact type changes, new ids (never renaming old ones), migration of old data, function signatures and where they live (respect layering), sanitize rules, backup round trip, how existing UI keeps working unchanged, and a numbered test list (edge cases: crore amounts, zero, negative net worth, one value only, same-day replace, MAX_VALUES cap, old backup without the new fields, card with opening owed and payments exceeding charges, deleted card). Also list risks. Return the note's content.`, { label: 'design', phase: 'Design', model: 'opus', effort: 'high' })

phase('Build')
const b1 = await agent(`${BASE}\n\nDesign note (follow it):\n${design}\n\nImplement ONLY R1-1 (already owed when added on credit cards) with its tests. Run npm run check until it passes.`, { label: 'build:R1-1', phase: 'Build', model: 'sonnet', effort: 'medium' })
const b6 = await agent(`${BASE}\n\nDesign note (follow it):\n${design}\n\nR1-1 is done: ${b1}\n\nImplement ONLY R1-6 (Net worth types and side, migration of old kinds, change since the last update, save N values in one go, correct or remove one past value) with its tests. This touches persisted data: be careful with sanitize and old backups. Run npm run check until it passes.`, { label: 'build:R1-6', phase: 'Build', model: 'opus', effort: 'high' })
const b7 = await agent(`${BASE}\n\nDesign note (follow it):\n${design}\n\nDone so far: R1-1: ${b1}\nR1-6: ${b6}\n\nImplement ONLY R1-7 (derived Net worth card bills per credit card from cardOutstanding, never stored) with its tests. Run npm run check until it passes.`, { label: 'build:R1-7', phase: 'Build', model: 'sonnet', effort: 'medium' })

phase('Review')
const FIND = { type: 'object', properties: { findings: { type: 'array', items: { type: 'object', properties: { file: { type: 'string' }, line: { type: 'number' }, severity: { type: 'string', enum: ['blocker', 'should-fix', 'nit'] }, issue: { type: 'string' }, scenario: { type: 'string' }, fix: { type: 'string' } }, required: ['file', 'severity', 'issue', 'scenario', 'fix'] } } }, required: ['findings'] }
const LENSES = [
  'money correctness: decimal math only, rounding, sums across holdings, opening owed + charges − payments, change since last update, crore-sized and zero values, negative net worth',
  'persistence and migration: sanitize of every new field, old backups and old stored data load unchanged, ids never renamed, backup/export round trip, MAX_VALUES cap, same-day replace, soft delete',
  'regressions and architecture: the existing UI (PortfolioScreen, InstrumentForm, ManageScreen, exports) still compiles and behaves the same, layering rules, test quality (tests actually assert the spec, no tautologies), anything in the spec not implemented',
]
const reviews = await parallel(LENSES.map((l, i) => () => agent(`${BASE}\n\nReview the uncommitted changes on this branch (git diff and new files) READ-ONLY through this lens: ${l}. Report only real problems with a concrete failing scenario. Do not edit.`, { label: `review:${i + 1}`, phase: 'Review', model: 'opus', effort: 'high', schema: FIND })))
const findings = reviews.filter(Boolean).flatMap(r => r.findings).filter(f => f.severity !== 'nit')
log(`${findings.length} blocker/should-fix findings from review`)

phase('Fix')
let fix = 'No blocker or should-fix findings.'
if (findings.length) {
  fix = await agent(`${BASE}\n\nFix these review findings on the uncommitted changes. First confirm each is real (reproduce with a test where possible); skip and explain any that are not. Add a regression test for each real one. Run npm run check until it passes.\n\nFindings:\n${JSON.stringify(findings, null, 1)}`, { label: 'fix', phase: 'Fix', model: 'opus', effort: 'high' })
}

phase('Verify')
const verify = await agent(`${BASE}\n\nFinal verification, do not change code unless a check fails for a trivial reason (then fix and say so): run \`npm run check\` and \`npm run build\` from ${ROOT}. Report pass/fail with test counts, and list changed files (git status --short). Keep it under 150 words.`, { label: 'verify', phase: 'Verify', model: 'sonnet', effort: 'medium' })

return { build: { r1_1: b1, r1_6: b6, r1_7: b7 }, reviewFindings: findings.length, fix, verify }
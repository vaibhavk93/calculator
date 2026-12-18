export const meta = {
  name: 'r1-recurring',
  description: 'Build R1-4 recurring rhythms and R1-5 recurring totals (lean: build, one review, fix only if needed)',
  phases: [{ title: 'Build' }, { title: 'Review' }, { title: 'Fix' }],
}
const CTX = `Repo: /Users/vaibhavkumawat/Desktop/Personal/Cowork/Calculator, branch r1/phase1-data. Stay on it, do not commit, no screens/CSS. Read CLAUDE.md. Be economical: read only files you need (grep first), never paste logs, keep your final report under 250 words.
Items (docs/budget/26-build-plan.md Phase 1):
R1-4 Recurring rhythms: weekly, every 6 months, every N (gap 7); month-end days still clamp; old backups still load.
R1-5 Recurring totals: planned this month, added, still to come; auto-add on due day (gap 5) and the varying-amount estimate (gap 6) using the DEFAULT answer for each gap in docs/budget/25-design-vs-app.md (the owner said use defaults for all 20 gaps).
Existing code: recurring items live in src/lib/budget.ts (RecurringItem, sanitizeRecurring), store in src/store/app.ts, persistence in src/store/persistence.ts. Conventions: engine<-lib<-store layering, money is Dec only, sanitize all stored data, ids never change, old backups load, schema is 4 (bump with a migration only if a stored field needs it), reuse existing helpers (cardBill.ts day helpers, armBill). Reminders for recurring bills must keep their lead and moving-on behaviour.`
phase('Build')
const build = await agent(`${CTX}\nFirst write a short design note (under 120 lines) to docs/budget/r1-phase4-recurring-design.md: types, files, default chosen per gap with gap number, edge cases (31st clamp, leap day, every-6-months from Aug 31, every N across year end, paused items, a missed run), test list. Then implement it, tests first, run npm run check until green. Report files, deviations, assumptions.`, {phase:'Build', model:'opus', effort:'high', label:'design+build'})
phase('Review')
const rev = await agent(`${CTX}\nAdversarial read-only review of uncommitted changes (git diff plus new files): date maths and clamping, totals adding up (planned = added + still to come), auto-add not double-adding on restart or restore, estimates never shown as exact, sanitize/old backups, no regression to existing monthly behaviour. Return only real defects.`, {phase:'Review', model:'opus', effort:'high', label:'review', schema:{type:'object',properties:{defects:{type:'array',items:{type:'object',properties:{where:{type:'string'},problem:{type:'string'},fix:{type:'string'}},required:['where','problem','fix']}}},required:['defects']}})
const defects = rev ? rev.defects : []
log(defects.length+' defects')
let fixed = 'no defects, no fix stage'
if (defects.length) {
  phase('Fix')
  fixed = await agent(`${CTX}\nFix these review defects (confirm each with a failing test first, skip false ones with a reason): ${JSON.stringify(defects)}\nThen npm run check and npm run build must pass. Report briefly.`, {phase:'Fix', model:'opus', effort:'high', label:'fix'})
}
return {build, defects, fixed}
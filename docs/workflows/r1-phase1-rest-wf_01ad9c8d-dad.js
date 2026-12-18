export const meta = {
  name: 'r1-phase1-rest',
  description: 'Build R1-8 limits, R1-9 notifications data, R1-10 bank/card list, R1-11 settings headerColor + undo time, with tests and review',
  phases: [{ title: 'Design' }, { title: 'Build' }, { title: 'Review' }, { title: 'Verify' }],
}
const CTX = `Repo: /Users/vaibhavkumawat/Desktop/Personal/Cowork/Calculator, branch r1/phase1-data (stay on it, do not commit, do not touch screens/CSS except where an item says a constant/data file). Read CLAUDE.md first. The owner said: use the DEFAULT answer for all 20 spec gaps in docs/budget/25-design-vs-app.md (each gap lists its default). Items from docs/budget/26-build-plan.md Phase 1:
R1-8 Limits: "usually spend" suggestion and rounding (gap 16); counts per quarter band; limit below spent check.
R1-9 Notifications list data: limits that need a look, bills due in 3 days, messages to review; the shown-once flag per bill and due date (P3-4 data).
R1-10 Bank and card list data file with search (P6-13 data); see docs/DATA-FRESHNESS.md and R0-2 about checking card names; do not invent card names you cannot source: use a clearly marked starter list and say so.
R1-11 Settings headerColor with a contrast test (P1-1b data); Undo time 6 seconds (fixes the 8 seconds in SnackBar.tsx; change the constant only).
Also read docs/budget/r1-phase1-design.md and r1-phase2-card-bills-design.md for conventions, src/lib/budget.ts, src/lib/cardBill.ts, src/store/app.ts, src/store/persistence.ts. Layering engine<-lib<-store; money is Dec only; sanitize everything read from storage; ids never change; old backups must load; schema is 4 (bump only if truly needed, with a migration). Closed-card bills still count; reuse existing helpers rather than duplicating maths.`
phase('Design')
const design = await agent(`${CTX}\nDesign only, no code. Save to docs/budget/r1-phase3-limits-notifications-design.md: per item the types, signatures, files, stored fields and sanitizers, edge cases, the default chosen for each relevant gap (cite gap number), and the exact test list. Flag any place the docs conflict.`, {phase:'Design', model:'opus', effort:'high', label:'design'})
phase('Build')
const build = await agent(`${CTX}\nImplement docs/budget/r1-phase3-limits-notifications-design.md exactly, tests first per item. Run npm run check until green. Report files changed and deviations.`, {phase:'Build', model:'opus', effort:'high', label:'build'})
phase('Review')
const reviews = await parallel(['correctness of maths, rounding, bands, notification rules, contrast ratios versus the docs and gap defaults','data safety: sanitize, migration, backups, old backups, layering rules, Dec-only money, shown-once flag behaviour across restore, no change to existing behaviour beyond the 6-second Undo'].map((lens,i)=>()=>agent(`${CTX}\nAdversarial read-only review of uncommitted changes (git diff plus new files) for: ${lens}. Return only real defects.`, {phase:'Review', model:'opus', effort:'high', label:'review'+i, schema:{type:'object',properties:{defects:{type:'array',items:{type:'object',properties:{where:{type:'string'},problem:{type:'string'},fix:{type:'string'}},required:['where','problem','fix']}}},required:['defects']}})))
const defects = reviews.filter(Boolean).flatMap(r=>r.defects)
log(defects.length+' defects from review')
phase('Verify')
const fixed = await agent(`${CTX}\nFix these review defects (confirm each is real first with a failing test; skip false ones and say why): ${JSON.stringify(defects)}\nThen run npm run check and npm run build; both must pass. Report fixed, skipped, final counts.`, {phase:'Verify', model:'opus', effort:'high', label:'fix-verify'})
return {build, defects, fixed}
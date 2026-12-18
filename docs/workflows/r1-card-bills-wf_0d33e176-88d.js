export const meta = {
  name: 'r1-card-bills',
  description: 'Build R1-2 card bill maths and R1-3 payCardBill store action with tests, then review',
  phases: [{ title: 'Design' }, { title: 'Build' }, { title: 'Review' }, { title: 'Verify' }],
}
const CTX = `Repo: /Users/vaibhavkumawat/Desktop/Personal/Cowork/Calculator, branch r1/phase1-data (stay on it, do not commit, do not touch screens/CSS). Read CLAUDE.md first. Items from docs/budget/26-build-plan.md Phase 1: 
R1-2 Card bill maths: cycle bill, still owed, state (upcoming, part paid, paid, credit), next due; one test per row of docs/budget/17-card-bill-flow.md section 8 (B2).
R1-3 payCardBill store action with Undo, reminder moves on, no double entry; card-bill reminder lead default 3 days (B1, B3).
Also read docs/budget/25-design-vs-app.md (spec gaps and defaults), docs/budget/r1-phase1-design.md (previous phase's design, reuse cardOutstanding/openingOwed/closedOwed in src/lib/budget.ts), src/store/app.ts, src/store/persistence.ts. Layering engine<-lib<-store; money is Dec only; sanitize everything read from storage; ids never change; every delete/payment undoable; old backups must still load.`
phase('Design')
const design = await agent(`${CTX}\nDesign only, write no code. Produce a precise design note and save it to docs/budget/r1-phase2-card-bills-design.md: types, function signatures, which file each lives in, state rules incl. edge cases (no bill yet, overpay, credit balance, paying a deleted card, due-date clamp at month end, statement day vs due day, multiple payments), the payCardBill action semantics (what entry it creates, how it avoids double entry with an already-captured bank message, Undo, reminder moving on), schema/sanitize changes (bump schema only if needed), and the exact test list mapping to each row of section 8 of 17-card-bill-flow.md. List any assumptions where docs are silent and the default chosen.`, {phase:'Design', model:'opus', effort:'high', label:'design'})
phase('Build')
const build = await agent(`${CTX}\nImplement the design in docs/budget/r1-phase2-card-bills-design.md exactly: engine/lib functions first with tests, then the store action with tests (incl. Undo, backup round trip, old backup loads). Run npm run check until it passes. Report files changed and any deviations.`, {phase:'Build', model:'opus', effort:'high', label:'build'})
phase('Review')
const reviews = await parallel(['correctness of the maths and every state/edge case versus 17-card-bill-flow.md section 8','data safety: sanitize, migration, backups, Undo, double entry, deleted cards, money as Dec only, layering rules'].map((lens,i)=>()=>agent(`${CTX}\nAdversarial read-only review of the uncommitted changes (git diff) for: ${lens}. Try to break it; write failing tests in your head or in scratch. Return only real defects.`, {phase:'Review', model:'opus', effort:'high', label:'review'+i, schema:{type:'object',properties:{defects:{type:'array',items:{type:'object',properties:{where:{type:'string'},problem:{type:'string'},fix:{type:'string'}},required:['where','problem','fix']}}},required:['defects']}})))
const defects = reviews.filter(Boolean).flatMap(r=>r.defects)
log(defects.length+' defects from review')
phase('Verify')
const fixed = await agent(`${CTX}\nReview defects to fix (verify each is real first; skip false ones and say why): ${JSON.stringify(defects)}\nAdd a regression test per real defect. Then run npm run check and npm run build; both must pass. Report: fixed, skipped, final test counts.`, {phase:'Verify', model:'opus', effort:'high', label:'fix-verify'})
return {build, defects, fixed}
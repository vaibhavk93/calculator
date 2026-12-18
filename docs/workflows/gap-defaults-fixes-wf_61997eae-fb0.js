export const meta = {
  name: 'gap-defaults-fixes',
  description: 'Apply the 8 change-now fixes from the spec-gap defaults review, then one review',
  phases: [{ title: 'Build' }, { title: 'Review' }, { title: 'Fix' }],
}
const CTX = `Repo: /Users/vaibhavkumawat/Desktop/Personal/Cowork/Calculator, branch r1/phase1-data. Do not commit. Read CLAUDE.md and docs/budget/reviews/2026-12-15-spec-gap-defaults.md (the full review; its "Change now" list items 1-8 are approved by the owner). Grep before reading; final report under 300 words; never paste logs. Owner already decided Trash stays 7 days (do not change TRASH_DAYS). Schema stays 4: new fields optional, old backups load, everything sanitized, money Dec only, ids never change, every delete undoable.
The 8 fixes:
1 Gap 5: only autopay bills auto-add on the due day; non-autopay bills add nothing (addedThrough still advances) and stay in "Still to come" until Mark paid, dated the day paid. Entries already added stay.
2 Gap 6: never save an estimate as an entry. markPaid/settleBill refuse a varying bill with no amount; the Due screen one-tap and the notification "Paid" action open the existing amount entry (prefilled with the last amount actually paid) instead of saving. With no history: no figure, not counted in Planned (monthPlan).
3 Gap 14: deleteInstrument stops writing closedOwed and keeps an Undo snapshot (delete becomes undoable); netWorthCardBills skips deleted cards; stored closedOwed is ignored (keep sanitizer tolerant so old data loads).
4 Gap 1: store openingOwedOn (the day openingOwed was saved; set automatically, no new control); card entries dated on or before that day do not change owed in cardMove/cardOutstanding/cardBill; no date = today's behaviour. Update the field label to "Owed on this card now" if a label exists in code.
5 Doc text: rewrite gaps 2, 7, 17 answers in docs/budget/25-design-vs-app.md section 5 as the review says (17: 6 s Undo, deleted entries kept 7 days, owner decision); note in D3 and section 8 of docs/budget/26-build-plan.md that gap 7 replaces "no weekly". Do NOT edit canvas boards; list the 30-day copy on F8-2 and F1-4 as a canvas finding in docs/budget/canvas-changelog.md is NOT needed, just mention it in your report.
6 Statement day and due day accept 1 to 31 (dayProblem), with clamping to month length already in cardBill; tests for 29/30/31 in Feb and 30-day months.
7 Gap 13: changeSinceLastUpdate compares only holdings that had a value before the latest save day, on both sides; new holdings excluded.
8 Gap 16: usual spend uses the median of counted months (mean when exactly 2); rounding step ₹100 under ₹2,000, ₹500 up to ₹20,000, ₹1,000 above; months with no Budget entries at all are skipped; one rule for overall and categories (lastMonthSuggestion follows it). Update the R1-8 design note line if it states the old rule.
Also update the gap table rows in docs/budget/25-design-vs-app.md for gaps 1, 5, 6, 13, 14, 16 to the new answers, dated 2026-12-15.`
phase('Build')
const build = await agent(`${CTX}\nImplement all 8 with tests (update tests that encoded the old rules; say which). Run npm run check until green and npm run build. If any UI file changed (Due screen, App.tsx notification action), run npm run build, start the preview on :4173 in the background, run node e2e/smoke.mjs, stop the preview. Report per fix: files, tests, deviations.`, {phase:'Build', model:'opus', effort:'high', label:'build'})
phase('Review')
const rev = await agent(`${CTX}\nRead-only adversarial review of the uncommitted diff against the 8 fixes: each fix complete and correct, no double counting (opening owed vs imported messages, bill entries vs manual entries), Undo of card delete restores everything (entries' links, flags, reminders), estimates never stored, old backups with closedOwed or without openingOwedOn still load and give sane figures, median/rounding edge cases, day 31 clamping, no regression elsewhere. Return only real defects.`, {phase:'Review', model:'opus', effort:'high', label:'review', schema:{type:'object',properties:{defects:{type:'array',items:{type:'object',properties:{where:{type:'string'},problem:{type:'string'},fix:{type:'string'}},required:['where','problem','fix']}}},required:['defects']}})
const defects = rev ? rev.defects : []
log(defects.length+' defects')
let fixed = 'none'
if (defects.length) {
  phase('Fix')
  fixed = await agent(`${CTX}\nFix these review defects (confirm each with a failing test first; skip false ones with a reason): ${JSON.stringify(defects)}\nThen npm run check and npm run build must pass; rerun e2e/smoke.mjs if UI changed (start/stop preview yourself). Report briefly.`, {phase:'Fix', model:'opus', effort:'high', label:'fix'})
}
return {build, defects, fixed}
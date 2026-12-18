export const meta = {
  name: 'r2-4-and-r2-3',
  description: 'Build R2-4 section/row components and R2-3 toast + Undo bar, verify in browser, one review',
  phases: [{ title: 'Build' }, { title: 'Review' }, { title: 'Fix' }],
}
const CTX = `Repo: /Users/vaibhavkumawat/Desktop/Personal/Cowork/Calculator, branch r1/phase1-data. Do not commit. Read CLAUDE.md, docs/FORMS-AND-SHEETS.md, docs/DESIGN-SYSTEM.md (amendments) and docs/budget/26-build-plan.md section 2 + Phase 2 plan once; grep before reading other files; keep the final report under 250 words; never paste logs.
R2-4 Section and row components (P1-4): reusable Section (hairline-grouped, heading) and Row (slim row, 44px, 12px above/below, never touching the band beside it) pieces matching the Budget canvas boards; use them where the same pattern is hand-written today only if the swap is mechanical and visually identical, otherwise leave callers alone and list them.
R2-3 Toast and Undo bar (P1-5), owner's rules in CLAUDE.md: an in-screen toast stays 3 seconds with a progress bar on its lower border, then collapses (height, margins, opacity, 240-300ms, ease-out) and everything below slides up, content never jumps; reduced motion = nothing moves; removing any row/section uses the same collapse. The bottom Undo bar is 6 seconds with a countdown bar (VISIBLE_MS is already 6000 in src/components/SnackBar.tsx); the floating Add expense and Limit buttons rise with the Undo bar and drop back together, using transform only.
Rules: raw colours only in src/lib/theme.ts, radius var(--r-sm|md|lg), no shadows/gradients, controls >=44px in one direction, rem type, hairlines not boxes, accessible (aria-live, words not colour only), dark and light, 360 and 412px, 200% font.`
phase('Build')
const build = await agent(`${CTX}\nImplement both with unit/component tests. Then verify in a real browser: npm run build, start the preview on :4173 in the background, run node e2e/smoke.mjs and node e2e/shots-matrix.mjs /tmp-style outDir inside the scratchpad, LOOK at the screenshots of affected screens (dark and light, 360px, 200% font), fix what looks wrong, then stop the preview server. npm run check must pass. Report files, what you saw in screenshots, anything not verified.`, {phase:'Build', model:'sonnet', effort:'medium', label:'build+browser'})
phase('Review')
const rev = await agent(`${CTX}\nRead-only adversarial review of uncommitted changes (git diff + new files): design-rule violations (tokens, radius, shadows, 44px), animation rules (3s/6s timings, collapse, reduced motion, transform-only on floating buttons, no content jump), a11y (live regions, not colour only), timer restarts when a second toast replaces the first, unmount cleanup, behaviour changes to existing Undo/snackbar callers. Return only real defects.`, {phase:'Review', model:'opus', effort:'high', label:'review', schema:{type:'object',properties:{defects:{type:'array',items:{type:'object',properties:{where:{type:'string'},problem:{type:'string'},fix:{type:'string'}},required:['where','problem','fix']}}},required:['defects']}})
const defects = rev ? rev.defects : []
log(defects.length+' defects')
let fixed = 'none'
if (defects.length) {
  phase('Fix')
  fixed = await agent(`${CTX}\nFix these review defects (confirm each is real first, skip false ones with a reason, add a test per real defect): ${JSON.stringify(defects)}\nThen npm run check, npm run build, and re-run node e2e/smoke.mjs against the preview (start and stop it yourself). Report briefly.`, {phase:'Fix', model:'sonnet', effort:'medium', label:'fix'})
}
return {build, defects, fixed}
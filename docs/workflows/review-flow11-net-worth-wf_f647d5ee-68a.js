export const meta = {
  name: 'review-flow11-net-worth',
  description: 'Prompt A (read-only) review of Flow 11 Net worth: research, per-screen review, adversarial verify, synthesis',
  phases: [
    { title: 'Research', detail: 'similar apps, user pains, UX research, dark patterns and trust' },
    { title: 'Review', detail: 'one reviewer per screen group, all lenses' },
    { title: 'Verify', detail: 'two skeptics per finding' },
    { title: 'Synthesize', detail: 'write the review log' },
  ],
}

const ROOT = '/Users/vaibhavkumawat/Desktop/Personal/Cowork/Calculator'
const DATE = args.date
const COMMON = `Repo: ${ROOT}. You are doing a READ-ONLY design review (Prompt A in ${ROOT}/docs/budget/REVIEW-PROMPT.md; read that file's "How versioning works" table, Prompt A, and the owner's decisions list in it). Do NOT edit any file. The design is the Net worth flow (Flow 11) of the Budget canvas, frozen as Design R1: files ${ROOT}/docs/budget/canvas/F11-*.dc.html (each is an HTML mock of one phone screen, 390x844; a "-Light" twin is the light theme). The way in is F10-1e-Home-Net-Worth-Icon*.dc.html. Board titles are in ${ROOT}/docs/budget/canvas/canvas.json under "boards". Rules to judge against: ${ROOT}/CLAUDE.md design rules, ${ROOT}/docs/DESIGN-SYSTEM.md (amendments at top), ${ROOT}/docs/FORMS-AND-SHEETS.md, ${ROOT}/docs/UX-GUIDELINES.md, ${ROOT}/docs/budget/26-build-plan.md decisions D1-D9, ${ROOT}/docs/budget/27-net-worth-flow.md (section 8 overrides older sections), ${ROOT}/docs/budget/canvas-changelog.md. The app's current code for this is ${ROOT}/src/features/budget/PortfolioScreen.tsx and ${ROOT}/src/lib/portfolio.ts (read for the Development lens only). Owner's locked decisions (never propose reversing them as a fix; at most raise once as a question): no text that repeats what the screen shows; light, not bulky controls (pill toggle, chips); tasks are full pages not bottom sheets; hairlines not boxes; red/green only for clear good/bad; change is since the last update; card owed = charges minus card bill payments; Edit keeps own/owe locked.`

const RESEARCH = [
  { key: 'apps', prompt: `Research 5-7 apps that track net worth / assets and liabilities, prioritising Indian ones (INDmoney, ET Money, Kuvera, Jupiter, Fi, CRED, Groww if relevant) and 2-3 global (Kubera, Monarch, Copilot, Empower). Use web search; read app store listings, help pages, review articles, screenshots descriptions. For each: how a user adds an asset or loan (steps, fields), how value updates work (manual vs linked), how stale values are shown, what the net worth home shows first, how negative net worth or a drop is shown, how credit card dues are counted. Say clearly when you could not see the app itself. End with 5 ideas worth borrowing for a manual, offline, privacy-first net worth tracker, each with its source link.` },
  { key: 'users', prompt: `Research what real users complain about and praise in net worth / asset tracking apps, especially in India. Sources: Play Store and App Store reviews (via web search), Reddit r/IndiaInvestments, r/personalfinanceindia, r/IndiaInvestments wiki, articles. Give the top 5 pains and top 3 praised things, each with 1-2 source links and a one-line quote paraphrase (no long quotes). Note anything specific to manual entry apps (tedium of updating, forgetting, stale data, privacy fears about linking bank accounts, EPF/PPF/gold valuation).` },
  { key: 'ux', prompt: `Collect established UX research relevant to: money entry fields on mobile, forms with a type picker (chips vs dropdown), segmented controls/toggles, showing change over time with small bar charts, showing negative values and zero baselines, stale data indicators, undo vs confirm for delete, onboarding empty states. Sources: Nielsen Norman Group, Baymard, Material Design, Apple HIG, well-known data-viz guidance. For each topic, 1-2 sentences of guidance with a link. Then read the Flow 11 boards and say, per topic, whether the design follows or breaks the guidance (cite board ids).` },
  { key: 'dark', prompt: `Audit every Flow 11 board (dark and light) for dark patterns and trust issues: nudging, guilt or shame wording, confirmshaming, hidden costs, hard-to-delete or hard-to-leave, false urgency, pre-selected choices that benefit the app, colour used to pressure, unclear privacy (what stays on phone; Calc never logs into banks), anything that could mislead about money (numbers that do not add up between boards, misleading chart scales). Read the HTML carefully. Also check every total adds up across F11-3, 3d, 3e, 3f and the update/holding boards. Report each issue with board id, what, why it matters, smallest fix.` },
]

const SCREENS = [
  { key: 'F11-1', files: 'F11-1-Net-Worth-Empty*.dc.html and F10-1e-Home-Net-Worth-Icon*.dc.html' },
  { key: 'F11-2', files: 'F11-2-Add-Holding*.dc.html and F11-2b-Add-Holding-Error*.dc.html' },
  { key: 'F11-3', files: 'F11-3-Net-Worth*.dc.html, F11-3b-*, F11-3c-*, F11-3d-*, F11-3e-*, F11-3f-*' },
  { key: 'F11-4', files: 'F11-4-Update-Old-Values*.dc.html and F11-4b-Update-Save-Failed*.dc.html' },
  { key: 'F11-5', files: 'F11-5-Holding*.dc.html, F11-6-Edit-Details*.dc.html, F11-7-Past-Values*.dc.html' },
]

const FINDINGS = {
  type: 'object',
  properties: {
    strengths: { type: 'array', items: { type: 'string' } },
    findings: { type: 'array', items: { type: 'object', properties: {
      board: { type: 'string' }, section: { type: 'string' }, lens: { type: 'string' },
      verdict: { type: 'string', enum: ['Fix', 'Decide'] },
      issue: { type: 'string' }, do: { type: 'string' }, cost: { type: 'string' }, evidence: { type: 'string' },
    }, required: ['board', 'section', 'lens', 'verdict', 'issue', 'do', 'cost', 'evidence'] } },
  },
  required: ['strengths', 'findings'],
}
const VERDICT = { type: 'object', properties: { refuted: { type: 'boolean' }, reason: { type: 'string' } }, required: ['refuted', 'reason'] }

phase('Research')
const researchP = parallel(RESEARCH.map(r => () =>
  agent(`${COMMON}\n\nTask (${r.key}): ${r.prompt}\nKeep the result under 600 words. Cite every claim with a link or a board id.`, { label: `research:${r.key}`, phase: 'Research' })
    .then(t => ({ key: r.key, text: t }))))

const reviewed = pipeline(SCREENS,
  s => agent(`${COMMON}\n\nReview screens ${s.key}: files ${ROOT}/docs/budget/canvas/${s.files}. Open every file (dark and light), follow its links (href) as a user would. Lenses: UI (tokens, type scale, 44px targets, boxed inputs, hairlines, 12px around slim rows, dark/light parity), UX (one main action, plain words, visible Back, errors under field with warning icon, undo for deletes, empty/loading/error states), Product (does it earn its place, merge, drop a step), QA (numbers add up across boards, contradictory copy, dead links, missing states: first use, one item, many items, very long names, crore-sized amounts, 360px, 200% font), Development (data the app does not store yet, rules a developer would guess, backup/restore, exact decimal money), Future (2 years of data, 15 cards, phone switch). Report ONLY real findings, each with the section name (header, summary, chart, own-list, owe-list, footer, form-own-owe, form-type, form-fields, alert, etc.), the smallest change, its cost as "+N lines/taps, -M lines/taps", and evidence (quote the markup or text briefly). Also list the strengths that must not change. Never propose reversing a locked decision.`, { label: `review:${s.key}`, phase: 'Review', schema: FINDINGS }),
  (r, s) => r ? parallel(r.findings.map((f, i) => () =>
      parallel(['rules-and-locked-decisions', 'real-user-problem-and-cost'].map(lens =>
        () => agent(`${COMMON}\n\nYou are a skeptic. Try to REFUTE this design-review finding through the "${lens}" lens. Open the cited board file(s) under ${ROOT}/docs/budget/canvas/ and check the evidence yourself. Refute if: the evidence is wrong or not in the file, it reverses a locked decision, it adds more than it removes without a real user problem, it only copies another app, or it is taste. Default to refuted=true if unsure.\n\nFinding: ${JSON.stringify(f)}`, { label: `verify:${s.key}#${i + 1}:${lens.split('-')[0]}`, phase: 'Verify', schema: VERDICT })))
        .then(vs => ({ ...f, votes: vs.filter(Boolean), keep: vs.filter(Boolean).filter(v => !v.refuted).length >= 1 && vs.filter(Boolean).filter(v => v.refuted).length < 2 }))
    )).then(fs => ({ screen: s.key, strengths: r.strengths, findings: fs.filter(Boolean) })) : null
)

const [research, screens] = await Promise.all([researchP, reviewed])
const kept = screens.filter(Boolean).map(s => ({ screen: s.screen, strengths: s.strengths, findings: s.findings.filter(f => f.keep).map(({ votes, keep, ...f }) => f), dropped: s.findings.filter(f => !f.keep).map(f => ({ issue: f.issue, why: f.votes.map(v => v.reason).join(' | ') })) }))
log(`Kept ${kept.reduce((n, s) => n + s.findings.length, 0)} findings, dropped ${kept.reduce((n, s) => n + s.dropped.length, 0)} after verification`)

phase('Synthesize')
const out = await agent(`${COMMON}\n\nWrite the Prompt A review for Flow 11 Net worth to the NEW file ${ROOT}/docs/budget/reviews/${DATE}-F11-net-worth.md (create the folder if needed; this is the ONLY file you may create; do not edit anything else). Run id at the top: A-${DATE}-F11. There is no earlier review of this flow, so "Since last review" says "First review".\n\nFollow Prompt A's output format exactly and keep it short (no praise, no repeating screens back):\n- Per screen: "<board> v<N> · OK/Fix/Decide", then for each finding "F11-x#n [section] Issue: ... / Do: ... (cost)". Board versions: F11-1 v2, F11-2/2b/6 v4, F11-3 v3, F11-3b v2, F11-3c v4, F11-3d v3, F11-3e v2, F11-3f v3, F11-4/4b v2, F11-5 v2, F11-7 v1. Number findings per board starting at 1; cross-screen ones as F11#X1...\n- Strengths to keep (one line per screen group).\n- Research summary: similar apps, user pains, UX research, each as 3-6 bullets with source links; every research-based finding says its source.\n- Dark patterns and trust: findings or "none found".\n- Merge or shorten (taps saved). Gaps across the app. Decisions for the owner (question, recommendation, cost of each answer). Top 5 by impact with effort.\n- A short appendix "Dropped after verification" (one line each, why).\nEnd with: "Which finding ids should Prompt B apply?"\n\nVerified findings by screen:\n${JSON.stringify(kept)}\n\nResearch:\n${JSON.stringify(research.filter(Boolean))}\n\nBefore writing, do a completeness check: is any board in Flow 11 not covered, any research claim without a source, any finding contradicting a locked decision? Fix those. Return a 150-word summary: counts of findings by verdict, the top 5, and the decisions list.`, { label: 'synthesize', phase: 'Synthesize' })
return out
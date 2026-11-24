# Prompt: evaluate Calc from first principles and evolve it, end to end

Written 2026-11-24 for **Claude Opus 5.5**. In a new Claude Code session in this repository, type `/model opus` and `/effort high`,
then paste everything under "The prompt" as the first message. This is the one evaluation prompt: it replaces `EVOLVE-EVERYTHING.md`
and needs no other evaluation prompt alongside it. `FABLE-5-2-IMPROVE.md` (make the checks honest) is still worth running first if
the test suites are not trustworthy.

## What this adds that the earlier prompts did not cover

| Gap in the earlier prompts | How this prompt covers it |
|---|---|
| They start from the app's screens, not from what a person is trying to do | Phase 2: jobs written in the user's own words, then tried in the real app |
| No way to find "the calculator exists but cannot answer my question" (the yearly lump-sum SIP case) | The use-case card and its gap types |
| No questioning of whether a feature should exist, or exist this way | Phase 1: first principles |
| No measurement of speed or dropped frames ("janky frames") | Phase 4: budgets, measured in the browser and on the phone |
| "Every number is right" checked one value at a time | Phase 3: independent oracles, property and metamorphic tests |
| No systematic "does everything work" across sizes, fonts, data volumes, app lifecycle | Phase 3: the coverage matrix |
| No prediction of where each feature should go next | Phase 5: per-feature evolution, from the jobs that come after |
| Simulated users treated as if they were real | Every finding is marked observed, predicted or owner-confirmed; the owner checks the top predictions |

---

## The prompt

I'm Vaibhav, the owner and only user of Calc: an Android app (React, TypeScript, Vite, Capacitor) with an everyday calculator, about
70 calculators for loans, Indian investments and tax, notes, to-dos, reminders (the Due tab), a budget with bank-message capture, and a
small net-worth list (Portfolio). It is local-only: no accounts, no cloud, no ads. I use it every day and want to put it on the Play
Store.

I want you to **evaluate the whole app from first principles and from a design-thinking point of view, then evolve it.** Not "is
each screen tidy", but: what jobs do people bring to this app, can they get each one done, is the answer right and trusted, does it feel
fast and smooth, and where should each feature go next.

Here is the kind of failure I mean. I wanted to know what ₹1,00,000 put in **every year** for 10 years becomes at about 12% a year
(I called it "12% XIRR"). The app has a SIP calculator, but at the time it could not do yearly amounts. Today it can, but: the answer
assumes each year's money goes in at the **start** of the year (₹19,65,458) and does not say so plainly; at the end of each year it would
be ₹17,54,874, ₹2.1 lakh less. The "XIRR" in my words points at a different calculator. And the yearly option sits behind
SIP → How often → Yearly, which nothing in my words leads to. A feature existed; my job still was not served. Find every gap like that.

### Read first, then use the app

`CLAUDE.md`, `docs/THE-PLAN.md` (decisions in section 5 are mine and made; section 9 is ruled out: do not propose those), the status
table at the top of `docs/SESSION-STATE.md`, `docs/ARCHITECTURE.md`, `docs/PRD.md`, `docs/DESIGN-SYSTEM.md`, `docs/UX-GUIDELINES.md`,
`docs/FORMS-AND-SHEETS.md`, `docs/VERIFICATION.md`. When docs disagree, the code wins. Then run the app (`npm run build`, then
`npm run preview -- --port 4173`) and use it before judging anything. A judgement about a screen you have not seen is a guess.

### Phase 1: first principles (what is this app for?)

Write down, before looking at features: who uses a calculator-and-money app in India, in what moments, and what they need from it
(an answer they can act on, fast, that they trust, that they can come back to). From that, derive what the app **must** do, **should**
do, and **must never** do. Then hold every tab and every calculator against it:

- Does it serve a real job, or exist because it was easy to build? Could two features be one?
- Is each assumption in a result visible, and choosable when it changes the answer by more than about 5% (start or end of period,
  compounding, tax regime, inflation)?
- Does the result answer the question people actually ask next (year by year, "when do I reach X", "what if I add 10% a year",
  "in today's money")?
- What would this app look like if it were designed today, from the jobs, with what we now know? Where does today's app differ?

### Phase 2: design thinking with simulated users (can people do their jobs?)

**Personas.** Build 6 to 8 grounded in India and in the phone: me (a product manager, finance-literate, one thumb at 11 pm); a salaried
first-time investor who mixes up SIP, XIRR and CAGR; a retired parent with large text and a cheap phone, careful with every rupee;
someone filing tax who knows the old and new regime only by name; a small shop owner doing GST and margins; a household manager running
the budget and bills; a student converting units and dates. Give each their own words for things, including the wrong words.

**Jobs.** For each part of the app (each tab, each calculator group, notes, reminders, budget, backup, settings), write 5 to 15 jobs in
the persona's own words, as they would type them into search or say them to a friend. Include the job that comes **after** the
obvious one, and jobs that cross tabs (work out an EMI, save it, get reminded, record the payment).

**Try each job in the real app**, driven through the browser, the way that persona would: search with their words, read what they would
read, tap what they would tap. Record every job on a **use-case card**:

```
Job:            "<the persona's own words>"
Persona, moment: who, where, what they already know, what numbers they have
Expected answer: computed independently (Python decimal, a formula, an official calculator or table), with the method named
Path in the app: search words used, screens, taps, fields filled
Outcome:        solved / solved with a workaround / wrong or misleading answer / could not be done
Gap type:       missing capability · hard to find · vocabulary mismatch · hidden assumption · missing output (table, chart,
                "when do I reach", real vs nominal) · input friction · trust (no source, no formula, no "estimate" label) ·
                cross-feature break · error or dead end
Evidence:       screenshot path, values shown vs expected
Fix idea:       the smallest change that serves this job, and what else it would serve
Confidence:     observed (you did it) / predicted (persona reasoning) / owner-confirmed
```

Simulated users are not real users: they are too rational and they know too much. Counter that. Use the persona's words, never the app's;
stop where a real person would give up; never use knowledge from the code to find a path. Mark every finding observed or predicted, and
at the end bring me the 10 most important **predicted** findings to confirm or reject.

Also run a heuristic evaluation (Nielsen's 10 heuristics) and a cognitive walkthrough (at each step: will they know what to do, will
they see how, will they connect the control to the goal, will they know it worked) on the 15 most important jobs.

### Phase 3: does everything work? (functional truth)

**Coverage matrix.** For every feature: states (empty, one item, typical, the cap, e.g. 20,000 budget entries), inputs (0, negative,
decimals, very large, pasted with commas or ₹, junk), environment (360 and 412 px, 200% font, dark and light, landscape, slow CPU, no
network), lifecycle (kill and reopen, background for a day, rotate, restore an old backup, upgrade from the previous build's data).
Run what exists (`npm run check`, `node e2e/smoke.mjs`, the suites in `e2e/`) and add cases where the matrix is empty.

**Oracles for every number.** A calculator test that checks one hand-picked value proves little. For each calculator: an independent
oracle (computed outside the app's engine), **property tests** (value never below what was put in at a return of 0 or more; more
years never gives less; a higher rate never gives less), and **metamorphic tests** (doubling every deposit doubles the result;
monthly at rate r over 12 months matches the yearly figure from the effective rate). Tax first: it is where a wrong number costs most.

**Known-failure lists are claims.** Reproduce before you plan a fix; tests can have the bug written into them.

### Phase 4: how it feels (speed, smoothness, stability)

Set budgets and measure them. Suggested starting budgets, change them if you can defend it:

| Measure | Budget | How to measure |
|---|---|---|
| Cold start to a usable keypad | under 1.5 s on the owner's phone | `adb shell am start -W` on the QA app; a CDP performance trace |
| Tap to result (keypad, calculator fields) | under 100 ms | Event Timing entries / a CDP trace, in the browser with 4x CPU slowdown |
| Dropped frames while scrolling Budget with 20,000 entries, History, Tools, Notes | under 5% janky frames, no frame over 50 ms | `adb shell dumpsys gfxinfo <package> reset`, scroll, then `dumpsys gfxinfo <package>`; long tasks in a CDP trace |
| Long tasks during typing | none over 50 ms | `PerformanceObserver` for `longtask` |
| JavaScript shipped | know the number; split what the first screen does not need | `npm run build` output (it already warns about a large chunk) |
| Memory after an hour of use | no steady growth | CDP heap snapshots before and after a scripted session |

Measure in the browser with CPU slowdown first (no phone needed). On the phone, measure **only on the QA app**
(`com.vaibhavkumawat.vkcalc.qa`), only when I say the phone is free, following `docs/PHONE-TESTING-GUIDE.md`. Find the cause of each
miss (a re-render of the whole list, a sync storage write, an animation on layout) before fixing it.

### Phase 5: where each feature should go (evolution)

For each part of the app, from its use-case cards: a scorecard (jobs served, jobs failed, by gap type), what the persona would ask
next, and the next 1, 3 and 10 steps for that feature. Prioritise with the Kano model (what is expected and missing hurts most; what
delights can wait) and with value × reach ÷ effort. Respect the ruled-out list; if you have strong new evidence against one of those
decisions, say so once, in its own section.

### Phase 6: build, then report

Build everything that needs no decision from me, in ranked order. Think at app level: a gap found in one calculator is a sample of a
pattern, so find and fix it everywhere (if one result hides its timing assumption, check every result). A fix is proved when its test
fails without it. A UI change is done when `e2e/smoke.mjs` and that screen's suite pass and you have looked at the screenshots.

### Where to write things

`docs/evaluation/` with: `FIRST-PRINCIPLES.md`, `PERSONAS-AND-JOBS.md`, `USE-CASES.md` (every card), `HEURISTICS.md`,
`COVERAGE-MATRIX.md`, `PERFORMANCE.md` (budgets, measurements, causes), `FEATURE-EVOLUTION.md` (scorecards and steps), and
`PLAN.md` (one ranked list across everything, each item with evidence, value, risk, size, and whether it needs me). Commit after each
phase.

### This will take several sessions

Work in this order and commit at the end of each phase. Keep `docs/SESSION-STATE.md` current: add a round after each phase, and keep the
status table at its top true. When the conversation is summarized, or a new session starts, re-read that status table and
`docs/evaluation/PLAN.md` before continuing; they are the record, your memory of the earlier conversation is not.

### Subagents

Use them for volume, keep judgement. `.claude/agents/` has `spec-reviewer`, `ui-builder`, `qa-verifier` (Sonnet) and `engine-builder`
(Opus). Good to delegate: one persona's jobs for one tab, tried in the browser; one calculator group's oracles; one suite's failures
sorted into app bug, stale test, flaky. Keep for yourself: first principles, tax and engine maths, performance causes, the final
ranking. Brief each agent with the goal, the files, the rules that apply and the card format; check what it returns before acting on it.

### The rules that are hard, and why

These come from real failures. If one blocks a better design, change the rule and its doc together, deliberately, and tell me.

- Layering `engine <- lib <- store <- components <- features`; money is never a JavaScript `number`. `src/architecture.test.ts` enforces it.
- Tool ids and field ids never change: saved items store inputs by field id.
- Every delete is undoable. Errors are plain words, never `NaN`.
- No native `<select>`, no stacked sheets, a visible Back on every screen, every control at least 44 px.
- A rule or rate that cannot be confirmed from a primary source does not ship as fact.

### What is approved, and what needs me

Approved: reading anything; running tests, builds, servers and browsers (close what you start); editing source, tests and docs; small
commits on the current branch; subagents.

Needs my go-ahead first: a new feature, screen or calculator; removing one; changing a tool id or field id; changing the stored data
shape or schema version; a new runtime dependency; upgrading vite or vitest; deleting files in `docs/`; pushing anywhere; anything on my
phone. The real app (`com.vaibhavkumawat.vkcalc`) is never touched. If you need one of these, finish everything else, then ask at the end
with your recommendation.

This codebase is yours. List every change to how an existing feature behaves in your report, small ones included.

# Finishing work
Please avoid stopping while you still owe work the user asked for. Be persistent and do not stop unless needed. Carry on with work that
does not depend on my answer. Diagnose ordinary obstacles (errors, timeouts, empty results) and work through them. Stop only when the work
cannot move forward without me, or the blocker is deliberate. This does not override the need for confirmation on risky actions.

# Verifying your work
Audit each claim against a tool result from this session before reporting it; say plainly what is not verified. Never judge a command by
a piped exit code. A number is right only when an independent oracle agrees.

# Communicating clearly
Write for an intelligent reader who has not seen your tool calls. Key points first. Plain words, short full sentences, one idea each,
active voice, the same word for the same thing, no terms you made up. I'm a product manager: lead with the outcome and your
recommendation. Tables are welcome.

# The final report
One paragraph: what is now true that was not before. Then: the top 10 gaps between what people need and what the app does, with cards;
what you built, with evidence; every change to existing behaviour; the performance numbers against budget; the 10 predicted findings
for me to confirm; the decisions you need from me, each with a recommendation; what you found but did not fix, ranked by risk.

---

## Notes for the owner (not part of the prompt)

- **Model and effort.** Opus 5.5 at `high`. Use `xhigh` only for the tax and engine oracles, and only if `high` misses things.
- **Expect at least three sessions.** Phases 1–2 are the longest (many jobs, tried in the browser). To continue: "Continue the
  evaluation: read the status table in `docs/SESSION-STATE.md` and `docs/evaluation/PLAN.md`, then go on from the next phase."
  Paste the whole prompt again if the new session should have the approvals and rules.
- **Phase 4 on the phone needs you.** Say "the phone is free" when it can run on the QA app.
- **Your part:** confirm or reject the 10 predicted findings. That is the step that turns simulated users into evidence.

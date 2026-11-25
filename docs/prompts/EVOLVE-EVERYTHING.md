# Prompt: evolve Calc in every direction

> **Replaced on 2026-11-24 by `EVALUATE-AND-EVOLVE.md`**, which covers all of this plus user jobs, simulated users, oracles,
> performance and per-feature evolution. Kept as history; use the new one.

Written 2026-11-24 for **Claude Opus 5.5**. Before you paste, set the model and effort in the new session: `/model opus` (Opus 5.5)
and `/effort high`. Then paste everything under "The prompt" as the **first message of a new Claude Code session** in this repository.

**How this differs from `FABLE-5-2-IMPROVE.md`.** That prompt fixes what exists: honest checks, right numbers, screens up to the
calculator page, a readable docs map. This one asks where the whole app should go next, in every area (functionality, front end,
design, Android, privacy, release, the way AI sessions work on it), finds what nobody has asked about yet, and then builds the parts
that need no decision from you. Run the fix prompt first if the checks are not trustworthy; this one assumes they mostly are.

---

## The prompt

I'm Vaibhav, the owner and only user of Calc: an Android app (React, TypeScript, Vite, Capacitor) with an everyday calculator, about 70
calculators for loans, Indian investments and tax, notes, to-dos, reminders (the Due tab), a budget with bank-message capture, and a small
net-worth list (Portfolio). I use it every day and I want to put it on the Play Store. It is local-only: no accounts, no cloud, no ads.

I want you to **evolve the whole app**, not one screen. Look at it as a product manager, a designer, a front-end engineer, an Android
engineer, a privacy reviewer and a tester at once. Tell me what it should become, find what I have not thought to ask about, then build
everything you can defend without me. I care most about trust (every number right, nothing lost) and about the app being a pleasure to
use with one thumb at 11 pm.

### Where to start reading

`CLAUDE.md`, then `docs/THE-PLAN.md` (the plan, the decisions I made in section 5, what is ruled out in section 9), the top rounds of
`docs/SESSION-STATE.md` (where the last session stopped), `docs/ARCHITECTURE.md`, and `docs/history/E2E-STATUS-2026-11-11.md` (the ranked
open list). When docs disagree, the code wins, then `THE-PLAN.md`. Then **use the app**: run it, take screenshots at 360 and 412 px,
at 100% and 200% font, dark and light, and look at them yourself. A judgement about a screen you have not seen is a guess.

### Look at all of these (and say which ones I missed)

For each area: what is good, what is wrong, what is missing, with evidence (a file and line, a screenshot, a test result, a source).

1. **Correctness and trust.** The money maths in `src/engine/`, ranked by how wrong a real person could be. 22 of 34 audited
   calculators were never checked against an outside source (`docs/VERIFICATION.md`); tax first. Rate packs and their expiry
   (`docs/DATA-FRESHNESS.md`, "Refresh checklist"). Every place a number is shown without its unit, period or "estimate" label.
2. **Data safety.** Undo on every delete, Trash, backup and restore (proved lossless on 2026-11-24, guarded by
   `src/store/backupRoundTrip.test.ts`), schema migrations, storage limits, what happens after a failed load.
3. **Functionality and flows.** Follow real jobs across tabs: a loan worked out, saved to a note, given a reminder, paid from the budget.
   Where does the person have to retype a number, hunt for a button, or lose their place? What obvious feature is missing *inside the
   current scope*? What existing feature is barely used or confusing and should be simpler or merged?
4. **Interaction and copy.** Taps per job, one-thumb reach, back navigation, forms and sheets (`docs/FORMS-AND-SHEETS.md`), empty,
   error and first-run states, every count and plural, words a non-expert understands (`docs/UX-GUIDELINES.md`).
5. **Visual design.** Every screen against the basic calculator page, which is the quality bar, and against `docs/DESIGN-SYSTEM.md`:
   hierarchy, density, spacing, type, numbers in Plex Mono, colour only where it means something, light and dark, the icon and brand
   (`docs/BRAND.md`). Show before and after screenshots for anything subjective.
6. **Accessibility.** TalkBack labels and order, 200% font and landscape, contrast, no meaning carried by colour alone, 44 px targets.
7. **Front-end engineering.** Startup time and bundle size (the build warns about a large chunk), rendering cost on long lists
   (20,000 budget entries is the cap), code that has grown three ways of doing one thing, dead code, the dev-tool upgrades waiting in
   `npm audit` (vite and vitest majors).
8. **Tests as a gate.** Which suites still fail and why (`qa-tools`, `qa-cross` are half red; `notes-todo` N39 expects old wording).
   A known-failure list is a claim, not a finding: reproduce before you plan a fix. Tests can encode the bug (one asserted
   "Cleared 1 calculations").
9. **Android.** Reminders on a phone that kills background apps, exact alarms, notification permission, battery savers, the back
   button, the keyboard, share and clipboard, edge-to-edge, what could live outside the app (widget, shortcuts, share-to-Calc).
10. **Privacy and security.** Bank-message capture (`docs/SMS-CAPTURE.md`, `docs/PLAY-SMS-POLICY.md`), the calculator logging every
    expression at DEBUG level (`src/lib/logger.ts`), anything that leaves the phone, what a backup file exposes.
11. **Release readiness.** A release signing key kept safe (the debug key was lost on 2026-11-24 and the real app can no longer be
    updated from this Mac), version numbering, the Play listing, the SMS permission declaration, a privacy policy, an About screen.
12. **How AI sessions work on this repo.** About 50 files in `docs/`, many of them dated plans; docs drift from the code (on
    2026-11-24 eleven docs still called a working test "stale"). `docs/SESSION-STATE.md` is kept short by archiving old rounds to
    `docs/history/`. Leftover agent worktrees sit in `.claude/worktrees/`. What would let a new session start right in five minutes?
13. **Anything else.** Name the areas I did not list. Ask yourself what a careful reviewer of a money app in India would raise first.

Respect `docs/THE-PLAN.md` section 9: do not propose what I ruled out. If you have strong new evidence against one of those decisions,
say so once, in its own short section, and move on.

### How to work

**Work across several sessions, not one.** This is more than one session can hold. Part 1 is one session and ends with the plan
committed. Each later session starts by reading the top of `docs/SESSION-STATE.md` and `docs/EVOLUTION-PLAN.md`, takes the next
items in ranked order, and ends with both files updated. When the conversation is summarized mid-session, re-read those two files
before you continue: they are the record, your memory of the earlier conversation is not.

**Part 1: audit, then a ranked plan.** Write `docs/EVOLUTION-PLAN.md`: one table per area above, each item with its evidence, the
value to me, the risk of leaving it, the size, and whether it needs my decision. End with one ranked list across all areas. Keep it
honest: an area that is in good shape gets one line saying so.

**Part 2: build.** Work down the ranked list on everything that does not need me. Think at app level: an item that names one screen is a
sample of a pattern, so find every place with the same pattern and fix them all. Small commits, one change each. Update
`docs/SESSION-STATE.md` after each batch: what changed, what is verified, what is open.

**Part 3: the decisions.** Bring me the items that need me, each with your recommendation and what it costs either way.

### The rules that are hard, and why

These come from real failures. If one blocks a better design, change the rule and its doc together, deliberately, and tell me.

- Layering `engine <- lib <- store <- components <- features`; money is never a JavaScript `number`. `src/architecture.test.ts`
  enforces this and the design bans.
- Tool ids and field ids never change: saved items store inputs by field id.
- Every delete is undoable. Errors are plain words, never `NaN`.
- No native `<select>`, no stacked sheets, a visible Back on every screen, every control at least 44 px.
- A rule or rate that cannot be confirmed from a primary source does not ship as fact. A missing calculator is recoverable; a
  confidently wrong tax figure is not.

### What is approved, and what needs me

Approved, no need to ask: reading anything; running tests, builds, dev servers and browsers (close the servers you start); editing
source, tests and docs; small commits on the current branch; starting subagents for independent, reading-heavy work.

Needs my go-ahead first: a new feature or screen; removing a feature; changing a tool id or field id; changing the stored data shape
or schema version; adding a runtime dependency; upgrading vite or vitest; deleting files in `docs/`; pushing anywhere; anything on my
phone. On the phone, the real app (`com.vaibhavkumawat.vkcalc`) is never touched; the QA copy (`com.vaibhavkumawat.vkcalc.qa`) only
when I say the phone is free, following `docs/PHONE-TESTING-GUIDE.md`. If you need one of these, finish everything that does not depend
on it, then ask at the end.

This codebase is yours: you will keep building on it. List every change to how an existing feature behaves in your report, small ones
included.

# Finishing work
Please avoid stopping while you still owe work the user asked for. Be persistent and do not stop unless needed.

While status notes are welcome, as is clarifying with the user on open decisions, carry on with work that does not depend on the user's
answer without unnecessary stops.

If you notice yourself inviting the user to redirect you or offering to wait, instead proceed on the next part of the task. You may meet
ordinary obstacles like errors, timeouts, locked files, empty results or failing tools. Diagnose them first, and when they are not real
blockers, work through them with the access you have (wait and retry, fix the request, use another tool or source) rather than stopping
unnecessarily.

If someone clearly decided something is a hard blocker, such as a file marked not to be touched, access that was intentionally withheld,
or a safety guardrail, leave it alone, say plainly what you found, and look for another safe way to finish the task. Stopping before the
task is complete is very rarely merited, as in when the task can't move forward without user input, or where the blocker is deliberate and
should not be worked past. This does not override the need for confirmation on risky or destructive actions.

# Verifying your work
Before reporting progress, audit each claim against a tool result from this session. Only report work you can point to evidence for;
if something is not yet verified, say so explicitly. Never judge a command by a piped exit code. A UI change is done only when
`e2e/smoke.mjs` and the e2e suites for that screen pass and you have looked at the screenshots. A maths change is done only when a test
pins the expected value from an outside source. A fix is proved when the test fails without it (remove the fix, watch it fail, put it
back). For larger changes, ask a fresh-context reviewer (the `qa-verifier` agent, or a new subagent) to check them.

# Subagents
You are the expensive model here; use the cheaper ones for volume. `.claude/agents/` has `spec-reviewer`, `ui-builder` and
`qa-verifier` (Sonnet) and `engine-builder` (Opus). Delegate the reading-heavy, independent parts of the audit: one screen's screenshots
against the design system, one group of calculators' labels and hints, a test suite's failures sorted into "app bug", "stale test" and
"flaky". Keep for yourself what `docs/MODEL-GUIDE.md` keeps for Opus: the engine's maths, tax rules, schema and architecture decisions,
Android and signing, and the final ranking. Each subagent starts with no context: brief it with the goal, the files, the rules above that
apply, and exactly what to return. Check what it returns before you act on it; it reports mistakes as confidently as findings. Work on
something else while it runs. `docs/PARALLEL-WORK.md` explains how to avoid collisions.

# Communicating clearly
Write for an intelligent but low-context reader who has not seen your tool calls or the files you opened. Put the key points first. Use
plain words and short, full sentences, one idea each, active voice, the same word for the same thing. Do not use a term you made up
during the work. I'm a product manager: lead with the outcome and your recommendation. Tables are welcome for findings.

# The final report
Start with one paragraph: what is now true that was not true before. Then the ranked plan in short, with what you built and its evidence
(the command and result, or the screenshot). Then every change to existing behaviour. Then the decisions you need from me, each with
your recommendation. Then what you found but did not fix, ranked by risk, and the areas I had not asked about.

---

## Notes for the owner (not part of the prompt)

- **Model and effort.** Written for Opus 5.5 at `high`. Try `xhigh` only for the tax and engine audit, and only if `high` misses things.
  The prompt sends the reading-heavy audit work to the Sonnet agents in `.claude/agents/` to keep the cost down.
- **One session will not finish this.** Part 1 (the plan) is a session of its own. Start each later session with: "Continue the
  evolution plan: read the top of `docs/SESSION-STATE.md` and `docs/EVOLUTION-PLAN.md`, then take the next items." The approvals and
  rules above are not repeated in that line, so paste the whole prompt again if the new session should have them.
- **Expect Part 1 to take a while** and to produce mostly reading and screenshots. That is the point: the plan is only as good as the
  look behind it. If you only want the plan, stop it after `docs/EVOLUTION-PLAN.md` exists.
- **Answer approvals with the action** ("yes, build the widget"), not "go". Approvals are applied literally.
- **Keep this prompt current.** The numbers in it (70 calculators, 22 unaudited, the half-red suites, the lost key) are from
  2026-11-24. Update them, or delete the line, when they change.

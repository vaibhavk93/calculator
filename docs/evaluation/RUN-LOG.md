# Evaluation run log

The run of `docs/prompts/EVALUATE-AND-EVOLVE.md`, started 2026-11-24 at the owner's request ("run that prompt").

**Where this lives, and why.** Another session was working in the main folder on `dev` at the same time (uncommitted changes in
`src/store/app.ts`, `src/store/boot.ts`, `src/lib/backupNudge.ts`, `src/features/onboarding/tours.ts`, `e2e/shots-matrix.mjs`,
`src/components/StorageBanner.tsx`). The owner asked that this run not disturb it. So this run works in its own git worktree,
`.claude/worktrees/evaluation`, on branch `eval/evaluate-and-evolve` (from `1cc1173`), with its own preview port (4317), and keeps
its log here instead of in `docs/SESSION-STATE.md`. Merge into `dev` only when the other session has committed or finished.

| Phase | State | Output |
|---|---|---|
| 1. First principles | Done | `FIRST-PRINCIPLES.md`: must / should / must never, 10 hypotheses (H1–H10) |
| 2. Simulated users | Next | `PERSONAS-AND-JOBS.md`, `USE-CASES.md`, `HEURISTICS.md` |
| 3. Does everything work | Not started | `COVERAGE-MATRIX.md` |
| 4. Speed and smoothness | Not started | `PERFORMANCE.md` (phone part needs the owner) |
| 5. Evolution | Not started | `FEATURE-EVOLUTION.md` |
| 6. Build and report | Not started | `PLAN.md` |

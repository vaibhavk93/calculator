# Workflow scripts and memory notes (saved 2026-12-18)

These are the scripts the Claude sessions ran to build and review the app (`Workflow` tool, plain JavaScript). They are saved here so another Claude account can read exactly what each job was told, and rerun or adapt one. They are reference copies: the paths inside (scratchpad folders, `/Users/vaibhavkumawat/...`) are from the machine they ran on, so change those before reusing.

Naming: `<job>-wf_<run id>.js`. Main ones, in the order they ran:
- `r1-phase1-networth-data` (Steps 1.1, 1.6, 1.7), `r1-card-bills` (1.2, 1.3), `r1-phase1-rest` (1.8 to 1.11), `r1-recurring` (1.4, 1.5)
- `r2-4-and-r2-3`, `r2-1-form-shell`, `r2-2-forms`, `r2-5-header` (Phase 2, shared pieces; the file names still say r2 because the steps used to be called R2-x, now Step 2.x)
- `phase3-everyday-screens`, `phase4-cards`, `phase5-recurring-and-messages`, `phase6-and-7` (screens)
- `review-gap-defaults`, `gap-defaults-fixes` (the 20 spec-gap answers reviewed and fixed)
- `prompt-a-and-b-all-flows`, `prompt-b-owner-answers`, `prompt-c-revert-ap1`, `canvas-cleanup-and-publish-pending`, `split-r1-r2-canvas*`, `r1-canvas-*`, `save-r2-canvas-to-repo` (canvas review and the R1/R2 split)
- `logic-and-journeys-audit`, `backup-all-modules-study` (audits behind `docs/budget/IMPROVEMENT-ROADMAP.md`)

`memory/` holds the working-style notes the assistant keeps for this project (no redundant text, no bottom sheets for tasks, pre-filled values are intended, review steps scaled by risk). The rules that matter are also in `CLAUDE.md`.

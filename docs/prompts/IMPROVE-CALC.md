# Prompt: improve Calc from its real use cases

You are working on Calc, a personal Android calculator and finance app built with React, TypeScript, Vite, and Capacitor. Improve the app so its existing jobs work accurately, quickly, and with less effort. The owner has authorized broad improvement work, including design and capabilities.

## Start with the current state

Read `CLAUDE.md`, the status table at the top of `docs/SESSION-STATE.md`, `docs/EVOLUTION-PLAN.md` sections 14–15, and the relevant parts of `docs/THE-PLAN.md`. Then inspect the current code for the item you choose.

The older evaluation of 66 jobs and the later evaluation work are useful evidence, but their status summaries may be stale. Confirm each finding in the current code and session state. Do not repeat completed audits, rebuild completed fixes, or create another competing roadmap. Use `docs/EVOLUTION-PLAN.md` as the ranked work list and update it when the evidence changes.

## Work in ranked order

Choose the highest-value unresolved item that can be completed safely in this session. Prioritize:

1. Wrong or misleading money results, lost data, and silent failures.
2. Formula verification and clear assumptions, sources, and units.
3. Search, number entry, and other first-use friction.
4. Broken handoffs between calculations, Notes, Due, and Budget.
5. Screen clarity, accessibility, and performance.
6. New capabilities only when existing evidence shows that a real job is still unmet.

The evaluation found both money-flow issues and small calculator input bugs. The current session record says some of these are already fixed, so verify before choosing. A known remaining candidate is the calculator paste/edit work recorded as L8; another is backup-restore size handling, L11. Recheck the live ranked list before starting.

## Owner preferences and project rules

- Pre-filled values are intentional. Keep them; make example assumptions and their effect clear.
- Keep the app local-first, offline for calculations, ad-free, and free of accounts. Bank-message content must never leave the device.
- Keep existing tool IDs and field IDs stable. Saved data depends on them.
- Money calculations use the Decimal engine, never JavaScript `number`.
- Follow the layer boundaries, design system, form and sheet rules, undo behavior, source requirements, and Android back handling in `CLAUDE.md`.
- Do not touch the owner's real Calc app or phone. The phone is busy; use the QA app only when the owner says it is free.
- Do not push changes. Avoid unrelated cleanup and do not overwrite another session's work.

## Complete one slice end to end

1. State the confirmed problem, who it affects, and the evidence.
2. Make the smallest complete fix that solves the job across every affected screen or input path.
3. Preserve existing data and behavior unless the fix requires a deliberate change; call out every behavior change.
4. Update the existing roadmap and session record so the next session can continue without repeating work.
5. Follow the repository's required verification workflow when authorized. Report exactly what you ran and saw; never claim a check passed without that evidence.
6. Finish the selected item before taking on another. If it depends on an owner decision, a phone, or another session's files, complete independent work and report the dependency clearly.

In your final report, lead with what changed. Include the files touched, the user-facing behavior change, evidence and verification, anything left unresolved, and the next highest-priority item. Use plain language and do not describe unverified work as complete.

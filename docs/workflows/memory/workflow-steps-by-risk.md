---
name: workflow-steps-by-risk
description: Owner approved scaling build/review/fix by risk; not every change gets a review
metadata:
  node_type: memory
  type: feedback
  originSessionId: bf733ef5-a8cf-4948-b4f2-0bf4a816b1b1
  modified: 2026-12-15T08:34:35.899Z
---

Scale the workflow steps to the risk of the change (owner approved 2026-12-15, applies from R2-2 onwards):
- Money maths, stored data, reminders, new shared UI pieces: build, review, fix (fix only if the review finds defects).
- Moving screens onto finished pieces (e.g. R2-2 batches): build + browser check per batch; one review at the end, not per batch.
- Small contained UI (e.g. R2-5 header colour, copy): build + browser check only.
- Docs, text, constants: do it directly, no workflow.

**Why:** the owner asked to limit token use; reviews found real bugs on every risky change, but they cost a lot on low-risk work.

**How to apply:** pick the row before launching a workflow and say which row was used. Model choice still follows the owner's CLAUDE.md rules.

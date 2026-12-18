---
name: no-bottom-sheets-for-tasks
description: Owner rejects bottom sheets for add expense and other task forms; use full pages with Back and a pinned main action
metadata:
  node_type: memory
  type: feedback
  originSessionId: 0369fb6b-27c6-4a64-a3fc-2c8bfd41604b
  modified: 2026-12-13T12:57:38.185Z
---

Add expense, and other task forms (edit entry, limits, mark bill paid, add card, add repeating bill), must open as a **full page** with a visible Back and the main action pinned at the bottom. Never as a bottom sheet over the previous screen.

**Why:** the owner said (2026-12-13, canvas comment) a bottom sheet for Add expense "doesn't make sense at all", "never do this kind of thing", and "it breaks flow". Only small pickers (month) may stay sheets.

**How to apply:** in new Budget designs and the simple-flow prototype use pages; this conflicts with the sheet pattern in docs/FORMS-AND-SHEETS.md, so flag it instead of silently following the doc. See [[owner-wants-app-level-thinking]] for the broader rule to apply a request across every screen.

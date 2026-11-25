# Notes: how it reads, and how to improve it

2026-11-25, owner: "I would want a separate page so that reading notes is easy, and check how can we improve the notes part"
(clarified: a reading view inside the app). Sources: screenshots `notes-*`, `note-open-*`, `todo-*` from `e2e/shots-matrix.mjs`;
the memory-layer use-case cards (J80, J87, J89, J90); the code in `src/features/memory/`.

## 1. How each kind of note opens today

| Kind | Opens as | Reading it |
|---|---|---|
| **Text note** | A bottom sheet with a title box and a text box (`NoteSheet.tsx`), Save in the footer | **Poor.** A long note is read inside an edit box in a sheet; one stray tap starts editing; nothing shows when it was written or its tags as tags |
| **List** (tape) | Full screen (`TapeScreen.tsx`) **always in edit mode**: a pencil and a ✕ on every line, an "Label and amount" box and Add at the bottom, three links (Remind me, Show checkboxes, Copy as text) | **Busy.** To read "Goa trip split" you look past 8 edit controls; amounts sit above the line's baseline (visible misalignment) |
| To-do | A sheet (`TaskSheet.tsx`) | Fine: short by nature |
| Saved calculation | The calculator, inputs restored (`ToolScreen`) | Fine: it is the calculator |

## 2. What to improve, ranked

| # | Improvement | Why | Size | Overlap |
|---|---|---|---|---|
| N1 | **A reading view for text notes**: a full screen with the title, the text at reading size and line height (paragraphs kept), tags, "edited 3 days ago"; header: Back, Edit, Share, Pin, Delete (with Undo). Edit opens today's sheet unchanged | The owner's request; a note is read far more often than written | M | none |
| N2 | **Lists open to read; Edit is a mode.** Ticking a line stays one tap (it is using the list, not editing it); pencils, ✕ and the add box appear under Edit | Same reason; the list is the content, not the controls | M | none |
| N3 | Fix the amount baseline in list rows (amount sits higher than its label) | Looks broken | S | none |
| N4 | Fewer rows above the first note: one notice at a time; List/Card into a ⋯ menu (`DESIGN-CRITIQUE.md` D1, D2) | First note at ~45% of the screen today | M | **the other session's I5** |
| N5 | A grocery list should offer ticks by default (now behind "Show checkboxes"); lines without a price allowed (J87) | Checklists are the common case | S | none |
| N6 | "Was ₹43,391, now ₹44,186" when a saved calculation is updated (J80) | People compare scenarios | S | none |
| N7 | ~~Search inside note text~~ **Already works**: `lib/cardSearch.ts` searches the whole note and amounts, and the list shows the matching line | — | — | — |

## 3. What is being built now

N1 (reading view for text notes) and N2 (lists open to read), on branch `eval/evaluate-and-evolve`. N4 is left to the other session (its I5).

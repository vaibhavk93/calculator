# Pending canvas boards (run B-2026-12-17-1, 17 Dec)

The live canvas holds 510 of the 512 files one version may hold, so 20 new board files (10 pairs, dark and light) could not be published.
They are drawn, checked in a browser and ready:

- `new/`: the 20 new board files. Copy each to `project/<name>` on the canvas and add its entry from `new-board-entries.json` to `project/canvas.json` (`boards` and `order`). Positions are free spots in the flow rows (checked against the canvas at publish time).
- `linked/`: the 18 existing boards whose link to a new board is live in this copy but a plain button on the canvas (F1-2, F1-2b, F2-2, F2-3, F2-9, F2-11, F2-15, F2-1b, F3-13 and their light twins). Publish them in the same call as the new boards.

New boards: F1-2c (first-run limit for one category), F1-2d (limit error), F1-2e and F1-2f (category pickers on the limit sheet), F2-16 (category picker on Add expense), F2-17 (Cash chosen, no account row), F2-18 (unfinished sum error), F3-17 (Home at 75%), F3-18 (Home, past month), F3-19 (Home header at 200% font).


# Pending canvas boards (run B-2026-12-17-2, 17 Dec, Flows 4 to 6)

Same cause: the canvas holds 512 files, so 7 new boards (14 files, dark and light) could not be published. They are in `new/`; their index entries are in `new-board-entries-b2.json` (add to `boards` and `order` in `project/canvas.json`).

- New boards: F4-3b (category with no limit, Transport), F4-4b (money-in entry), F5-1b (Limits after a one-tap Set, with Undo toast), F5-1c (Limits, filter finds nothing, past month), F6-3j (Add card errors), F6-6d (Mark paid amount error), F6-5b (overdue card bill).
- `linked/`: F4-1-Summary and F5-1-Limits (dark and light), the copies whose Transport row (to F4-3b) and "Set ₹…" chips (to F5-1b) are live. On the canvas the row opens the Food page and the chips are plain buttons. Publish them in the same call as the new boards.


# Pending canvas boards (run B-2026-12-17-3, 17 Dec, Flows 7 to 9)

Same cause: the canvas holds 512 files, so 6 new boards (12 files, dark and light) could not be published. They are in `new/`; their index entries are in `new-board-entries-b3.json` (add to `boards` and `order` in `project/canvas.json`).

- New boards: F7-2b (Another rhythm, a sheet), F7-2c (Amount varies), F8-3b (the undo of a delete failed), F8-5b (export saved), F8-5c (export failed), F8-5d (export, no entries).
- `linked/`: F7-2-Add-Recurring (the "Amount varies" and "Another rhythm..." chips open F7-2c and F7-2b), F8-5-Export (Export CSV opens F8-5b) and F4-1-Summary (same as the canvas copy plus the Transport row link from run 2; it also has the new Export row and the height fix, 1904). Dark and light. Publish them in the same call as the new boards. On the canvas those chips and the Export CSV button are plain buttons.

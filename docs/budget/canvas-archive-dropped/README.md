# Dropped boards, archived off the canvas (18 Dec 2026)

These 87 board files (the 69 named in `zones.dropped` of `docs/budget/reviews/2026-12-17-decisions.json`, plus the
"W20-Map-Flow1..9 (+light)" entry expanded to its 18 files) were the Dropped zone of the Budget design canvas:
Ledger (A), L, W, A, B, U, V, X and other first-round designs, and the W20 flow maps.

The owner decided on 17-18 Dec 2026 to move them off the canvas into the repo, to free room: the canvas was at its
512-file cap and about 70 new board files could not be published.

Each file here is byte-for-byte the live file at the time it was removed (sha256 recorded in `_canvas-entries.json`).
`_canvas-entries.json` holds each board's canvas.json entry (x, y, w, h, title, `order_index` = its position in `order`).

## Put one back
1. Copy `<name>.dc.html` to `project/<name>.dc.html` on the canvas artifact.
2. Add its entry from `_canvas-entries.json` to `boards` in `project/canvas.json` (drop `order_index` and `sha256`),
   and insert the key into `order` (at `order_index`, or anywhere).
3. Publish. The canvas needs a free file slot for each board put back (cap 512 files per version).

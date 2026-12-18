# B-2026-12-17-4, Flow 10 boards prepared but NOT on the canvas

Why: the canvas version is at the 512-file limit ("manifest exceeds 512 entries"). Publishing 18 new files (9 boards, dark and
light) and also 22 files (12 boards) was refused. Flow 11 and F3-13 (no new files) went out as publish 50.

Contents:
- `boards/` the finished Flow 10 files (changed boards F10-9a, F10-9, F10-10, F10-11, F7-7 and the 12 new boards, dark and light).
  They are built on the live files of 17 Dec (after batches 1 to 3). If the live boards change before these go out, re-run `tools/build.py` (paths inside point at the old scratchpad).
- `new-board-positions.json` where each new board goes on the canvas (row y 17956, x from 5000, 1000 apart, light twin +470).
- To publish: free at least 24 files on the canvas (or raise the cap), copy `boards/*` to `project/`, add the entries of `new-board-positions.json`
  to `project/canvas.json` (`boards` and `order`), set note `ft10` maxW to 16860, publish once, then change the changelog lines marked NOT LIVE.
- Not essential if the cap stays: F10-9d (test sent), F10-10c (passphrase on), F10-13 (Privacy page) were drawn beyond what the questions ask for.

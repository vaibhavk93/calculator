# Design releases

A release is a frozen state of the Budget canvas that the app is built from. The canvas keeps moving (Prompt A and B in `REVIEW-PROMPT.md`), and a release never changes. Development builds one release while design improves the next.

| Release | Frozen | Canvas publish | Where to read it | Status |
|---|---|---|---|---|
| **R1** | 2026-12-14 | Version 21 (version id `1797263808-2802`) | R1 canvas https://claude.ai/artifact/X1AciBN2AATCPfXRQ8oQbu (board titles prefixed with their ids), filled from the repo mirror `docs/budget/canvas/` (all boards and `canvas.json`). | **Build this.** |
| R2 | not yet | — | R2 canvas https://claude.ai/artifact/GWvWg6RgAd6h8wxdhCWvUd (review runs B-2026-12-16-1 to B-2026-12-18-1 live there) | Parked until the R1 app is tested and the 110 questions are answered again |

## Rules

- **R1 is read-only.** Nobody edits the R1 mirror. Fixes found while building go back to the canvas as findings, never into the mirror.
- **Live boards move ahead; releases stay.** The canvas board ids stay the same, and `canvas-changelog.md` records what changed after R1, by run id.
- **R1 → R2 diff = the port list.** When R2 is frozen, every changelog line between publish 21 and the R2 publish is a candidate change for the app. Each one is marked: build now, build later, or drop.
- **Build feedback comes back as findings.** Anything that looks wrong on the phone build becomes a Prompt A finding tagged `from-build`, so R2 includes it.
- Freezing a release copies the canvas into `docs/budget/canvas/` and adds a row here. The previous mirror is kept in git history (commit it before refreshing).

## R1 scope notes

- Flows 1 to 10 as in `25-design-vs-app.md` and `28-handoff-2026-12-14.md`.
- Flow 11 Net worth at its 2026-12-14 versions: F11-1 v2, F11-2/2b/6 v4, F11-3 v3, F11-3b v2, F11-3c v4, F11-3d v3, F11-3e v2, F11-3f v3 (new), F11-4/4b v2, F11-5 v2, F11-7 v1. What changed from the earlier Net worth spec is in `27-net-worth-flow.md` section 8.

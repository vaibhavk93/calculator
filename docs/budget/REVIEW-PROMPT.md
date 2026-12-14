# Flow review prompt, with versioning

Three prompts. A and B are used in order; C only when something needs to come back.

- **Prompt A: Review.** Read-only. It reviews a flow and gives every finding an id. It changes no board.
- **Prompt B: Apply.** Use it only after you pick which findings to do. Every change becomes a new version. Older versions stay on the canvas, so any screen, or any part of a screen, can be traced back and undone.
- **Prompt C: Revert.** Takes back what A or B did: a whole B run, one finding, one board, or one section of a board, or A's review and the comments it posted. It shows you what it will restore and waits for your yes before restoring.

Canvas: `https://claude.ai/artifact/GWvWg6RgAd6h8wxdhCWvUd`. Replace `<FLOW>` with a flow ("Flow 11, Net worth") or "all flows".

## How versioning works (both prompts follow this)

| Thing | Rule |
|---|---|
| Live board | Keeps its id and file name forever (`F11-3-Net-Worth.dc.html`), so links between boards never break. It always shows the newest version. |
| Version number | Each board has a version, starting at `v1`. Every applied change adds one: `F11-3 v2`, `v3`, and so on. A dark board and its light twin always share the same number. |
| Snapshot | Before a board changes, its current file is copied to `project/_versions/<board>@v<N>.dc.html` (dark and light). Snapshots are never edited or deleted. |
| Older versions lane | Each snapshot is also placed on the canvas, in a lane under its flow titled "Older versions". Its board title is `<title> · v<N> · <date>`. You can look at old and new side by side. |
| Sections | Each part of a screen has a stable name, set as `data-sec` on its wrapper: `header`, `summary`, `alert`, `chart`, `own-list`, `owe-list`, `footer`, `form-kind` and so on. This is what lets one part be traced or undone without touching the rest. |
| Finding id | `<board>#<n>` (e.g. `F11-3#2`). Cross-screen findings use `<flow>#X<n>` (e.g. `F11#X1`). Ids are never reused. |
| Run id | Every Prompt A run is `A-<date>-<flow>`. Every Prompt B or C run is `B-<date>-<n>` or `C-<date>-<n>`. A whole run can be reverted by its id. |
| Change log | `docs/budget/canvas-changelog.md`, newest first, append-only. One line per change: `date · run id · board vN→vN+1 · section · what changed · why (finding id or comment thread) · publish # · undo: <board>@vN, section <name>`. |
| Review log | Every review is saved as a new file, `docs/budget/reviews/<date>-<flow>.md`. Old reviews are never edited. The next review of the same flow starts by listing which earlier findings are done, still open, or no longer true. |
| Undo | Undo never deletes history. To undo a whole board, copy the snapshot back as the live board. To undo one part, copy only that `data-sec` section's markup from the snapshot. Either way, the undo is itself a new version with its own changelog line ("v5: restored summary from v3"). |
| Artifact history | The canvas also keeps every publish (version 1, 2, 3 …). The changelog records the publish number each change went out in, as a second way back. |

## Prompt A: Review (read-only)

```text
Review <FLOW> on the Budget design canvas. This is read-only so I can decide. Do not edit, move or republish any
board, and do not touch app code. The only file you may create is the review log, a new file named below.

Read first: CLAUDE.md, docs/DESIGN-SYSTEM.md (amendments at the top), docs/FORMS-AND-SHEETS.md, docs/UX-GUIDELINES.md,
docs/budget/26-build-plan.md (decisions D1 to D9), docs/budget/28-handoff-2026-12-14.md, docs/budget/REVIEW-PROMPT.md
(the versioning rules), docs/budget/canvas-changelog.md, and the latest file in docs/budget/reviews/ for this flow.
Judge against those rules, not taste. Open every board in the flow, dark and light, and follow its links as a user would.

Start with "Since last review": each earlier finding id, marked done (and which version), still open, or no longer true.

For each screen, write at most three short lines:
  <board> v<N> · <OK / Fix / Decide>
  <finding id> [<section>] Issue: <under 15 words>
  Do: <smallest change that solves it, under 15 words>
Name the section (data-sec) each finding sits in. If a board has no section names yet, say which names it needs.

Lenses (report only real findings):
- UI: tokens, type scale, 44 px targets, boxed inputs, hairlines not boxes, 12 px around slim rows, dark and light parity.
- UX: one main action, plain words, visible Back, errors under the field with the warning icon, undo for every delete,
  empty, loading and error states.
- Product: does the screen earn its place, could it merge with another or lose a step.
- QA: numbers that do not add up across screens, copy that contradicts another screen, dead links, missing states
  (first use, one item, many, very long names, crore-sized amounts, 360 px, 200% font).
- Development: data not stored yet, rules a developer would guess, backup and restore, money as exact decimals.
- Future: 2 years of data, 15 cards, a phone switch.

Then:
1. Merge or shorten: screens to combine, steps to drop, taps saved.
2. Gaps across the app: the same thing named or drawn two ways (ids F<flow>#X<n>).
3. Decisions for me: one question each, your recommendation, the cost of each answer.
4. Top 5 by impact, in order, each with effort (small, medium, large).

Save this review as docs/budget/reviews/<today>-<flow>.md (a new file, never overwrite one), with its run id
A-<today>-<flow> at the top. If I ask, also post each finding as a canvas comment on its board, starting with
"<run id> · <finding id>", and list the comment ids at the end of the review file so they can be found again.
Keep it short: no praise, no repeating the screen back. End by asking which finding ids I want done.
```

## Prompt B: Apply chosen findings (versioned)

```text
Apply these findings on the Budget canvas: <finding ids, or "the ones I approved in thread X">. Nothing else.

Follow the versioning rules in docs/budget/REVIEW-PROMPT.md exactly. Give this run the next id B-<today>-<n> and put
it on every changelog line. For each board you change:
1. Read the live board first (it may have changed since the review).
2. Snapshot the current dark and light files to project/_versions/<board>@v<N>.dc.html, and add both to the
   "Older versions" lane on the canvas, titled "<title> · v<N> · <date>".
3. Make the change only inside the named sections (data-sec). If a section has no name yet, add it first. Do the
   light twin the same way.
4. Bump the board to v<N+1> and add one changelog line per section changed to docs/budget/canvas-changelog.md,
   including the finding id, the canvas publish number and the undo pointer.
5. If the same pattern appears on other boards, list them and ask before changing them.

Publish once at the end. Reply in each finding's comment thread (if there is one) with: what changed, the new
version, and how to undo it. Leave threads open if I need to look. Then tell me in one line what went out.

To undo later, use Prompt C.
```

## Prompt C: Revert (from A or from B)

```text
Revert on the Budget canvas: <one of the targets below>. Follow the versioning rules in docs/budget/REVIEW-PROMPT.md.

Targets:
- A whole Prompt B run:   "run B-2026-12-20-1"
- One finding:            "finding F11-3#2"
- One board:              "board F11-3 to v3"
- One section:            "F11-3 section summary to v3"
- A Prompt A review:      "review A-2026-12-20-F11"

Step 1, plan only: read docs/budget/canvas-changelog.md, the snapshots in project/_versions/ and the live boards.
List exactly what would change: each board and section, from which version to which, dark and light. Also list:
- any later change that touched the same section (reverting would wipe it too). Offer to keep it, or to revert it as well;
- other boards that link to the reverted state, if a link or a number would stop matching (totals across boards).
Then stop and wait for my yes.

Step 2, after my yes:
- From B: copy the named sections (or whole boards) back from the snapshot. Before doing so, snapshot the current
  state as its own version, so the revert can itself be reverted. Bump the version, and log one changelog line per
  section with this run's id C-<today>-<n> and "reverts <run, finding or version>". Publish once. Reply in the
  finding's comment thread, if any, saying it was reverted and to which version.
- From A: a review changes no boards, so nothing on the canvas is restored. Add "Withdrawn on <date>: <reason>" at
  the top of that review file; never delete it. If the review posted comments, list them and ask whether to resolve
  each one. Findings from that review that B already applied are not touched unless I also name them.

Never delete a snapshot, a review file or a changelog line. A revert only ever adds a new version.
```

## Starting point

The Net worth boards changed many times on 2026-12-14 before this scheme existed. Their history is only in the canvas's own publish versions (8 to 14) and in the comment threads. The first Prompt B run on any board should record its current state as `v1` before it changes anything.

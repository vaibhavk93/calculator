# The direction, started again — three territories

**Why:** 9 December 2026. The owner saw the designs and said plainly that they did not like them, and chose
"the whole direction" over restyling or reworking individual screens. The first direction was right about the
evidence and wrong about the feeling: correct, careful and dry.

**Where:** canvas row 6 — `A1`, `A2`, `B1`, `B2`, `C1`, `C2` and the comparison board `D-Directions`.
Canvas version 19, 35 boards. Copies in `docs/budget/canvas/`.

Every board shows the same January — ₹20,100 spent, ₹60,000 limit, day 18, pace ₹34,839 — so the three can be
judged against each other and nothing but the look changes.

## The three

| | Ledger (A) | Wallet (B) | Statement (C) |
|---|---|---|---|
| **The idea** | A cockpit: a solid teal field carries the figure that answers the question, with all 31 days drawn inside it | Objects: six category tiles each with its own colour, and every payment card a thing with a cycle that fills | A printed statement: warm near-black, a serif sentence, amounts in a ruled column with dotted leaders, brass for the one action |
| **Keeps** | Every picture from the research, packed tighter | The pace mark, the December comparison, bars in every tile | The honesty — sentence, dated period, change in its own column |
| **Asks you to change** | Accent under a tenth of the screen; grouping by hairline not boxes | Six identity hues; surfaces inside surfaces; four colour meanings becomes ten | A fourth warm theme; IBM Plex Serif for headings; nearly all the pictures go |
| **Risk** | Density tips into a dashboard nobody reads | Amber as Food's identity kills amber as "close to the limit" | The most beautiful, the least glanceable |

## What all three keep, because it is evidence and not taste

- No ring, dial, pie or treemap. Length is read more accurately than angle or area.
- No number that counts up, no celebration, no streak.
- A gap in the entries is never read as a fall in spending. The state machine behind the screens is untouched.

## Recommendation

**Ledger.** It fixes what was actually wrong — the app did not feel like anything — for the smallest change to
the design rules, and it leaves the four colour meanings intact. **Wallet is the one to argue against:** once
Food is amber by identity, amber cannot also mean "close to the limit" without a second signal, and that system
is what the whole app leans on.

## Rule changes this would make (CLAUDE.md says change the rule and the doc together, deliberately)

Whichever direction is chosen, `docs/DESIGN-SYSTEM.md` changes with it, in the same commit:

- **A:** the accent budget, and the hairline-grouping rule for stat tiles.
- **B:** the category-colour ban, the nested-surface ban, and the whole colour-meaning section.
- **C:** a fourth theme with warm tokens, Plex Serif in the type stack, and the picture-per-screen expectation.

## Verified

Twelve text-on-background pairs across the three palettes were computed: all pass 4.5:1, the lowest being the
hero label on Ledger's teal field at 5.93 and Wallet's meta on the Food tint at 6.06. Contrast is the one thing
here that was measured rather than judged.

## Not verified

Nothing was rendered: the preview pane still refuses scripts and screenshots on local files. Heights were
computed by hand against the 844px frame. The earlier boards and wireframes (rows 1–5) stay on the canvas until
a direction is picked, then the losing ones come down.

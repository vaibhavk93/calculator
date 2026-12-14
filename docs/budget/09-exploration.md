# Exploration — 50 variants, 10 flows

Open `prototypes/explore.html` (self-contained; no build step). Step tabs across the top, a Flows tab
at the end, a light-theme toggle, and a link to the dark-pattern lab. The data behind it is
`prototypes/variants.json`, which is the file to edit when a variant changes.

## What a variant had to be

A variant differs in **hierarchy, order, what leads, where the action sits, what is explained, or the
interaction model**. Colour, spacing and wording changes were not accepted as variants. Each carries
an id, a name, the usage state it is drawn for, its primary action, the need, the design choice, the
evidence or hypothesis behind it, and its trade-off.

## The five steps

They follow the habit loop rather than a site map, so each step is a different kind of moment.

| Step | The user's question | Loop part | Variants |
|---|---|---|---|
| S1 Entry — Budget home | "Am I fine this month?" | cue | 10 |
| S2 Action — add an expense | "Let me get this ₹1,200 in and get out" | action | 10 |
| S3 Reward — after saving | "Did that land, and did it change anything?" | reward | 10 |
| S4 Reward, deeper — where did it go | "Where did it all go?" | reward | 10 |
| S5 Investment — act on a limit | "This is close to the line — now what?" | investment | 10 |

## Counts

| | |
|---|---|
| Variants | **50** (10 per step) |
| Flows | **10**, each one variant per step |
| Coverage | every variant appears in **exactly one** flow; no variant is unused |
| Labels | 39 beneficial, 11 gray area, 0 manipulative in any flow |
| Lab entries | **8**, on their own board, in no flow |
| Usage states covered | empty, starting, running, lapsed |
| Edge states covered | first use, loading, error, nothing eligible, two limits qualify, over the limit, pending review, money-in only |

Checked by hand and in the browser on 2026-12-08: the skill's `coverage_check.py` is not present in
the installed skill, so the equivalent check was scripted against `variants.json` — 50 unique ids, 10
per step, 50 flow slots, no id missing, no id used twice, no lab id in a flow.

## The ten flows

| Flow | Thesis |
|---|---|
| F01 Today's build, as it is | The baseline every other flow is judged against |
| F02 Left-first, confirmed | Lead with the actionable number and always confirm the save |
| F03 Pace-led | A daily rule instead of a monthly score |
| F04 The first week | Nothing on screen pretends to be a month yet |
| F05 One-sentence verdict | Say the answer in words, then prove it in numbers |
| F06 The card-heavy user | Cards and statement cycles are the real units |
| F07 Glance and go | Least possible reading, least possible chrome |
| F08 Category-led | "Where" leads everywhere, including home |
| F09 Coming back after a gap | Thin data is stated, never judged |
| F10 Cold start | One action, and a path to the thing that cuts effort |

## The eleven gray-area variants, and why they are not simply "no"

A gray-area variant is honest but can slide. Each needs a deliberate decision before it ships.

| Variant | The risk |
|---|---|
| S1-V03 Pace-led | A daily allowance can read as permission to spend it |
| S1-V06 Two-column glance | Two equal numbers break "one dominant element per state" |
| S2-V06 Category grid | A grid of identical tiles is a layout reflex the design system calls out |
| S2-V07 Sticky two-field bar | Breaks the project's own sheet rules and takes permanent space |
| S2-V10 Add another | A sheet that will not close can feel like a trap |
| S3-V06 Pace delta | A daily allowance after every entry starts to nag |
| S3-V08 Quiet return | Naming a 19-day gap may still read as a comment on it |
| S3-V09 Streak line | Rewards logging, not budgeting, and invites loss framing |
| S5-V03 Change limit in place | Makes raising the limit the easiest response to being over it |
| S5-V04 What would fix it | Can read as an invitation to edit away an inconvenient truth |
| S5-V06 Projection | A projection presented as a fact is the quickest way to lose trust |

## The lab

`prototypes/lab.html` — eight manipulative patterns, each mapped to India's CCPA 2023 dark-pattern
guidelines, each with the rule it breaks and the honest alternative that is actually used. It is
labelled research only, nothing links to it from a flow, and it exists so these patterns stay
recognisable. The page also records that the final gazette text could not be retrieved from a
government URL in this research pass, and that whether the guidelines bind a free offline app is an
open legal question.

## Known imperfections in the artboards

Recorded rather than hidden:

- The tab bar's current tab was drawn in `ink` rather than accent on the variant boards, so the one
  accent on each board is its primary action. The real app uses accent there. This is a prototype
  convention, not a proposal.
- `S3-V08` (coming back after a gap) cannot share the common sample month, because "first entry in 19
  days" contradicts a full January. It carries its own figures and says so.
- `S4-V03` and `S4-V10` need last-month and December detail that the sample set does not define, so
  those rows are invented and are marked as sample data like everything else.
- `S5-V09`'s over-limit bar is drawn on a 0–125% scale with a tick at 100%, because a bar cannot
  visibly overflow its own track. A caption on the board says so.

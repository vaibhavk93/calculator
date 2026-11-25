# Brief for the use-case agents (Phase 2b)

You are trying real jobs in the Calc app the way a real person would, and writing one **use-case card** per job. You are testing
whether people can get their job done, not reviewing code.

## Where you are, and what you must not touch

- Work only in `/Users/vaibhavkumawat/Desktop/Personal/Cowork/Calculator/.claude/worktrees/evaluation` (a git worktree on branch
  `eval/evaluate-and-evolve`). **Never `cd` to the main repository folder** and never edit anything there: another session is working
  in it.
- Write exactly two things: your cards file `docs/evaluation/cards/<your-area>.md`, and scripts/screenshots under your own scratch
  folder (given in your task). Do **not** edit `src/`, `e2e/`, other docs, or other agents' cards. Do **not** commit. Do **not** touch
  any phone or run `adb`.
- Start the app only with the helper below, on **your own port** (given in your task), and always call `app.stop()` at the end so no
  server is left running. Never kill processes you did not start.

## How to drive the app

Read `e2e/lib.mjs` (helpers: `startApp`, `openApp`, `tab`, `keys`, `stored`) and look at one existing suite, e.g. `e2e/tools2.test.mjs`
or `e2e/notes-todo.test.mjs`, for working selectors. Write a small `.mjs` script in your scratch folder, run it with `node`, from the
worktree root, so `import { startApp, openApp } from '<worktree>/e2e/lib.mjs'` resolves. Example skeleton:

```js
import { startApp, openApp, tab } from '/Users/vaibhavkumawat/Desktop/Personal/Cowork/Calculator/.claude/worktrees/evaluation/e2e/lib.mjs'
const app = await startApp({ port: YOUR_PORT })        // builds into a temp folder, serves it
try {
  const { page, errors, close } = await openApp(app, { width: 360, height: 790 })
  await tab(page, 'Tools')
  // search like the persona would: find the search box on Tools, type THEIR words, see what comes up
  await page.screenshot({ path: 'SCRATCH/J01-search.png' })
  await close()
} finally { await app.stop() }
```

Re-read the DOM before scripting a flow (use `page.content()` or `innerText` of a container); selectors in old tests may be stale.
Look at your screenshots with the Read tool: judge what the person would see, not only what the DOM says.

## The rules of a fair test

1. **Use the persona's words, never the app's.** Search Tools with exactly the words in the job. If nothing useful comes up, try what
   that person would try next (one or two rephrasings at most), then browse groups like they would.
2. **Never use knowledge from the code to find a path.** You may read code afterwards to explain *why* a gap exists.
3. **Stop where a real person would give up**, and record that as the outcome.
4. **Compute the expected answer independently**, before or without looking at the app's answer: `python3` with `decimal`, a formula you
   write out, or an official table. Never use the app's own engine or rule tables as the oracle. If the only source you have for a rule
   is the app's own file, say "oracle not independent".
5. Fill numbers the way the persona would type them (commas, "1L" or "10 lakh" if that is how they talk), and note what the app did.

## The card (one per job, in this exact shape)

```
### J01 (persona V): "if I put 1 lakh every year for 10 years at 12% xirr how much will it become"
- **Expected answer:** ₹19,65,458 if deposits at the start of each year; ₹17,54,874 at the end. Method: python decimal, FV of annuity.
- **Path:** searched "1 lakh every year" → (what showed) → opened … → filled … (taps: N)
- **App's answer:** … (exact text shown)
- **Outcome:** solved / solved with a workaround / wrong or misleading / could not be done
- **Gap types:** missing capability · hard to find · vocabulary mismatch · hidden assumption · missing output · input friction · trust · cross-feature break · error or dead end   (list all that apply, or "none")
- **Evidence:** screenshot paths; any console errors
- **The next question** (from the job's "→"): could the app answer it? how?
- **Fix idea:** the smallest change that serves this job, and what other jobs it would also serve
- **Confidence:** observed (you did it in the app) / predicted (reasoning only)
```

## What to return to me

At the top of your cards file, a short summary table: job id, outcome, gap types. Then the cards. In your final message: counts by
outcome, the 5 most important gaps with job ids, any app bug you hit (with steps), and anything you could not test and why. Plain words,
short sentences.

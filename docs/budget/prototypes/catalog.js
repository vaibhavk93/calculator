window.CATALOG = {
 "depth": "standard",
 "project": "Budget Tracker (Calc)",
 "written": "2026-12-08",
 "note": "Every amount is sample data. A variant differs in hierarchy, order, action placement, explanation or interaction model - never only in colour, spacing or wording.",
 "states": [
  "empty",
  "starting",
  "running",
  "lapsed"
 ],
 "edge_states": [
  "first-use",
  "loading",
  "error",
  "nothing-eligible",
  "two-limits-qualify",
  "over-limit",
  "pending-review",
  "money-in-only"
 ],
 "steps": [
  {
   "id": "S1",
   "name": "Entry - Budget home",
   "question": "Am I fine this month?",
   "loop": "cue",
   "variants": [
    {
     "id": "S1-V01",
     "name": "Amount-first (today's build)",
     "state": "running",
     "action": "Add expense",
     "need": "One number that answers 'how much so far'",
     "choice": "Spent is the hero, the limit panel second, recent entries third",
     "evidence": "The three-tier worked example in DESIGN-SYSTEM 3",
     "tradeoff": "'Spent' alone does not say whether that is fine",
     "label": "beneficial"
    },
    {
     "id": "S1-V02",
     "name": "Left-first",
     "state": "running",
     "action": "Add expense",
     "need": "The actionable number, not the historical one",
     "choice": "'Rs 39,900 left of Rs 60,000' is the hero; spent is demoted to a line",
     "evidence": "Goal gradient: progress toward a near goal raises effort (R2 Kivetz 2006)",
     "tradeoff": "Meaningless without a limit, so it needs a second layout for no-limit users",
     "label": "beneficial"
    },
    {
     "id": "S1-V03",
     "name": "Pace-led",
     "state": "running",
     "action": "Add expense",
     "need": "A rule for the rest of the month, not a score for the past",
     "choice": "'Rs 2,850 a day for 14 days' is the hero",
     "evidence": "paceLeft already computes it; goal gradient (R2)",
     "tradeoff": "A daily figure can read as permission to spend it, and it vanishes when over",
     "label": "gray area"
    },
    {
     "id": "S1-V04",
     "name": "Count-first",
     "state": "starting",
     "action": "Add expense",
     "need": "At 6 entries a rupee hero is noise; the habit is the subject",
     "choice": "'6 entries this month' leads, the amount sits under it, no trend or heatmap yet",
     "evidence": "Early repetitions matter most (R2 Lally 2010)",
     "tradeoff": "Counts are not what the feature is for; this must age out",
     "label": "beneficial"
    },
    {
     "id": "S1-V05",
     "name": "One-sentence verdict",
     "state": "running",
     "action": "Add expense",
     "need": "Skip the arithmetic and say it",
     "choice": "A sentence - 'Inside your limit, Rs 39,900 left, about Rs 2,850 a day' - then the number",
     "evidence": "Every alert state is already defined in words (BUDGET-PLAN F)",
     "tradeoff": "A sentence is slower to re-read daily than a number",
     "label": "beneficial"
    },
    {
     "id": "S1-V06",
     "name": "Two-column glance",
     "state": "running",
     "action": "Add expense",
     "need": "Spent and left are one thought",
     "choice": "Two mono columns side by side, then one hairline list, no panel",
     "evidence": "Tabular figures align by design (DESIGN-SYSTEM 4)",
     "tradeoff": "Two equal numbers break 'one dominant element per state'",
     "label": "gray area"
    },
    {
     "id": "S1-V07",
     "name": "Last-7-days strip",
     "state": "running",
     "action": "Add expense",
     "need": "Was yesterday unusual?",
     "choice": "A 7-cell strip of daily totals above the hero, reusing the heatmap levels",
     "evidence": "dailyTotals already exists; calendar views are a convention (R6)",
     "tradeoff": "Adds a graphic to the screen that should be calmest",
     "label": "beneficial"
    },
    {
     "id": "S1-V08",
     "name": "Category-led",
     "state": "running",
     "action": "Add expense",
     "need": "'Where' matters more than 'how much' to some users",
     "choice": "The top three categories with bars are the body; the hero shrinks to a label line",
     "evidence": "Category breakdown is the one pattern every app in R6 shares",
     "tradeoff": "Duplicates Spend Summary on the home screen",
     "label": "beneficial"
    },
    {
     "id": "S1-V09",
     "name": "Thin-data mode",
     "state": "lapsed",
     "action": "Add expense",
     "need": "A low number after a 19-day gap is a lie by omission",
     "choice": "Hero replaced by 'Last entry 19 days ago'; the month figure is small and marked incomplete; limit judgements suppressed",
     "evidence": "Lapsing is normal and guilt is a real outcome (R1 Epstein 2016); CCPA confirm-shaming (R4)",
     "tradeoff": "Hides the number some returning users came for",
     "label": "beneficial"
    },
    {
     "id": "S1-V10",
     "name": "Action-only",
     "state": "empty",
     "action": "Add expense",
     "need": "Prove this takes seconds",
     "choice": "One button, one line about what happens next, nothing else - against today's six routes",
     "evidence": "Effort is the top reason tracking stops (R1)",
     "tradeoff": "Hides bank-message capture, the feature that most reduces effort",
     "label": "beneficial"
    }
   ]
  },
  {
   "id": "S2",
   "name": "Action - add an expense",
   "question": "Let me get this Rs 1,200 in and get out",
   "loop": "action",
   "variants": [
    {
     "id": "S2-V01",
     "name": "Full sheet (today's build)",
     "state": "running",
     "action": "Add",
     "need": "Everything optional, in one place",
     "choice": "Amount, date, category chips, paid-with chips, kind, note, More options",
     "evidence": "Built; e2e covers it",
     "tradeoff": "Nine blocks for a two-field task",
     "label": "beneficial"
    },
    {
     "id": "S2-V02",
     "name": "Amount, then detail",
     "state": "running",
     "action": "Add",
     "need": "The tap gate is the requirement (PRD P6)",
     "choice": "Step 1 is amount + note only, with 'Add detail' revealing the rest",
     "evidence": "Lower capture burden helps in the adjacent food-logging work (R1)",
     "tradeoff": "Two screens for users who always set a category",
     "label": "beneficial"
    },
    {
     "id": "S2-V03",
     "name": "In-sheet keypad",
     "state": "running",
     "action": "Add",
     "need": "The system keyboard covers half the sheet",
     "choice": "The app's own keypad inside the sheet, so the form stays visible",
     "evidence": "FORMS-AND-SHEETS 5 (height, keyboard and focus); the keypad exists",
     "tradeoff": "A second keypad to maintain, and it must still follow 'keys fire on pointer-down'",
     "label": "beneficial"
    },
    {
     "id": "S2-V04",
     "name": "Note-first",
     "state": "running",
     "action": "Add",
     "need": "The note is what pre-fills everything else",
     "choice": "Note first, which fills category, mode and card, then the amount",
     "evidence": "suggestFor already works this way (doc 03 Area 1)",
     "tradeoff": "Typing before the amount inverts how people think about a purchase",
     "label": "beneficial"
    },
    {
     "id": "S2-V05",
     "name": "Repeat the last one",
     "state": "starting",
     "action": "Use this",
     "need": "Most entries repeat",
     "choice": "Three recent entries as tappable rows; tap one, change the amount, done",
     "evidence": "suggestFor's exact-note matching proves the repetition exists",
     "tradeoff": "Encourages near-duplicates with a wrong amount",
     "label": "beneficial"
    },
    {
     "id": "S2-V06",
     "name": "Category grid",
     "state": "running",
     "action": "Add",
     "need": "One tap for the category",
     "choice": "A 3-column grid of category chips above the amount",
     "evidence": "Pick, don't type (PRD G19)",
     "tradeoff": "A grid of identical tiles is the layout the design system calls out as a reflex",
     "label": "gray area"
    },
    {
     "id": "S2-V07",
     "name": "Sticky two-field bar",
     "state": "running",
     "action": "Add",
     "need": "No sheet at all for the common case",
     "choice": "A bar pinned above the tab bar: amount, note, Add",
     "evidence": "Fewest possible taps (R1)",
     "tradeoff": "Breaks the project's sheet rules (an X, a footer action) and takes permanent space",
     "label": "gray area"
    },
    {
     "id": "S2-V08",
     "name": "Paste a bank message",
     "state": "running",
     "action": "Read it",
     "need": "The data is already in a text message",
     "choice": "A paste box in the sheet that runs the existing parser and fills the fields",
     "evidence": "The parser and its fail-closed rule exist (doc 03 Area 7)",
     "tradeoff": "Only helps users who will not grant SMS permission",
     "label": "beneficial"
    },
    {
     "id": "S2-V09",
     "name": "Date as chips",
     "state": "running",
     "action": "Add",
     "need": "Yesterday is the only date anyone picks",
     "choice": "Today / Yesterday / Pick a date, instead of a date input",
     "evidence": "FORMS-AND-SHEETS 4: never a native select, pickers over typing",
     "tradeoff": "A third tap for anything older",
     "label": "beneficial"
    },
    {
     "id": "S2-V10",
     "name": "Add another",
     "state": "starting",
     "action": "Add and keep going",
     "need": "Catching up on a day's receipts",
     "choice": "After Add the sheet stays, cleared, with a running count of what was added",
     "evidence": "Batch entry is how a lapsed user returns (R1, hypothesis)",
     "tradeoff": "A sheet that will not close can feel like a trap; Done must be obvious",
     "label": "gray area"
    }
   ]
  },
  {
   "id": "S3",
   "name": "Reward - after saving",
   "question": "Did that land, and did it change anything?",
   "loop": "reward",
   "variants": [
    {
     "id": "S3-V01",
     "name": "Nothing (today's build)",
     "state": "running",
     "action": "-",
     "need": "Silence is fast",
     "choice": "The sheet closes; the new row appears",
     "evidence": "Built",
     "tradeoff": "Inconsistent with Inbox and Import, which both confirm",
     "label": "beneficial"
    },
    {
     "id": "S3-V02",
     "name": "Saved + Undo",
     "state": "running",
     "action": "Undo",
     "need": "A wrong amount is the common mistake",
     "choice": "A snack: 'Saved' with Undo, the same component delete already uses",
     "evidence": "WCAG 4.1.3 status messages (R5); the snack exists",
     "tradeoff": "One more thing on screen after every entry",
     "label": "beneficial"
    },
    {
     "id": "S3-V03",
     "name": "Saved, with the new total",
     "state": "running",
     "action": "Undo",
     "need": "Close the loop: what did this change?",
     "choice": "'Saved. Rs 20,100 this month' + Undo",
     "evidence": "Reward must be immediate and state its value (hooks checklist)",
     "tradeoff": "Shows a total the user may not have wanted to think about",
     "label": "beneficial"
    },
    {
     "id": "S3-V04",
     "name": "Row settles",
     "state": "running",
     "action": "-",
     "need": "Show where it went, not that it happened",
     "choice": "The new row appears with a 200 ms height-and-fade settle; no numbers animate",
     "evidence": "DESIGN-SYSTEM 6: motion is state; counting-up numbers are banned",
     "tradeoff": "Invisible with reduced motion, so it cannot be the only signal",
     "label": "beneficial"
    },
    {
     "id": "S3-V05",
     "name": "Crossing notice",
     "state": "running",
     "action": "Undo",
     "need": "The one case worth interrupting for",
     "choice": "Only when this entry changed a limit state: 'Food is over its limit by Rs 100' + Undo",
     "evidence": "BUDGET-PLAN F asks for exactly this, once per crossing per month",
     "tradeoff": "Repeated too often it becomes CCPA nagging (R4)",
     "label": "beneficial"
    },
    {
     "id": "S3-V06",
     "name": "Pace delta",
     "state": "running",
     "action": "-",
     "need": "Translate the entry into the rest of the month",
     "choice": "'Saved. Now about Rs 2,850 a day for 14 days'",
     "evidence": "paceLeft; goal gradient (R2)",
     "tradeoff": "A daily allowance after every entry can nag",
     "label": "gray area"
    },
    {
     "id": "S3-V07",
     "name": "Receipt in the sheet",
     "state": "running",
     "action": "Add another / Done",
     "need": "Confirmation without a snack",
     "choice": "The sheet shows a one-line receipt and two buttons",
     "evidence": "FORMS-AND-SHEETS 7 (toasts with an action)",
     "tradeoff": "Keeps the user in a modal when they were leaving",
     "label": "beneficial"
    },
    {
     "id": "S3-V08",
     "name": "Quiet return",
     "state": "lapsed",
     "action": "-",
     "need": "A returning user needs no celebration",
     "choice": "'Saved. First entry in 19 days.' - a fact, never praise or blame",
     "evidence": "R1 guilt finding; R4 confirm-shaming",
     "tradeoff": "Naming the gap may still read as a comment on it",
     "label": "gray area"
    },
    {
     "id": "S3-V09",
     "name": "Streak line (off by default)",
     "state": "running",
     "action": "-",
     "need": "Some people want the chain",
     "choice": "'4 days in a row' - opt-in, no countdown, no reset shaming",
     "evidence": "No controlled evidence streaks work (R2); harsh resets contradict Lally 2010",
     "tradeoff": "Rewards logging, not budgeting, and invites loss framing",
     "label": "gray area"
    },
    {
     "id": "S3-V10",
     "name": "Day total",
     "state": "running",
     "action": "-",
     "need": "Two entries in a day is a pattern worth naming",
     "choice": "'That's Rs 10,200 today' when the day has more than one entry",
     "evidence": "DayView already computes it",
     "tradeoff": "Only useful on heavy days",
     "label": "beneficial"
    }
   ]
  },
  {
   "id": "S4",
   "name": "Reward, deeper - where did it go",
   "question": "Where did it all go?",
   "loop": "reward",
   "variants": [
    {
     "id": "S4-V01",
     "name": "Current section order",
     "state": "running",
     "action": "Open a category",
     "need": "Everything, in a fixed order",
     "choice": "Total, by category, biggest spends, day by day, last 6 months, paid with, limits",
     "evidence": "Built; matches the R6 convention",
     "tradeoff": "Seven sections is a lot of scrolling to a question",
     "label": "beneficial"
    },
    {
     "id": "S4-V02",
     "name": "Verdict first",
     "state": "running",
     "action": "Open a category",
     "need": "Say the answer, then prove it",
     "choice": "'Food and Shopping are 70% of this month' above the rows",
     "evidence": "sharePercent exists; one dominant element per state (anti-slop)",
     "tradeoff": "A generated sentence can be wrong-footed by ties",
     "label": "beneficial"
    },
    {
     "id": "S4-V03",
     "name": "Against last month",
     "state": "running",
     "action": "Open a category",
     "need": "A number only means something next to another",
     "choice": "Each category row carries this month and last month, with the difference",
     "evidence": "compareLastMonth and its same-days rule exist",
     "tradeoff": "Two numbers per row at 200% font is tight at 360 dp",
     "label": "beneficial"
    },
    {
     "id": "S4-V04",
     "name": "Heatmap first",
     "state": "lapsed",
     "action": "Open a day",
     "need": "Shape before totals, and gaps are visible",
     "choice": "The month grid leads; totals follow",
     "evidence": "A calendar of daily totals is a convention (R6 Money Manager)",
     "tradeoff": "Cells are the smallest targets on the screen (R5 2.5.8)",
     "label": "beneficial"
    },
    {
     "id": "S4-V05",
     "name": "Weekly strip",
     "state": "starting",
     "action": "Open a week",
     "need": "A week is the unit people live in",
     "choice": "Four or five week rows with totals, drill into one",
     "evidence": "dailyTotals can be grouped; no new maths",
     "tradeoff": "Weeks straddle months, so the arithmetic needs explaining",
     "label": "beneficial"
    },
    {
     "id": "S4-V06",
     "name": "Biggest spends first",
     "state": "running",
     "action": "Open an entry",
     "need": "Five rows usually explain a month",
     "choice": "topEntries leads; categories follow",
     "evidence": "topEntries exists and already excludes refunds",
     "tradeoff": "Hides a death-by-small-cuts month",
     "label": "beneficial"
    },
    {
     "id": "S4-V07",
     "name": "You-are-here scale",
     "state": "running",
     "action": "Change limits",
     "need": "One picture for 'how close am I'",
     "choice": "A horizontal scale with markers at 80% and 100% and a 'you are here' mark, numbers in text",
     "evidence": "Non-text contrast 3:1 (R5); bars carry their numbers beside them (BUDGET-PLAN C)",
     "tradeoff": "Only works when a limit exists",
     "label": "beneficial"
    },
    {
     "id": "S4-V08",
     "name": "Paid-with first",
     "state": "empty",
     "action": "Open a card",
     "need": "Card users think in cards",
     "choice": "Cards and accounts lead, with outstanding per card; categories follow",
     "evidence": "cardOutstanding, byInstrument and byNetwork all exist",
     "tradeoff": "Irrelevant to a cash-only user",
     "label": "beneficial"
    },
    {
     "id": "S4-V09",
     "name": "Ledger only",
     "state": "running",
     "action": "Search",
     "need": "Some people want the list, not the analysis",
     "choice": "A searchable ledger with a sticky total and no summary sections",
     "evidence": "searchEntries, the 200-row cap and windowing exist",
     "tradeoff": "Answers 'what did I buy', never 'where did it go'",
     "label": "beneficial"
    },
    {
     "id": "S4-V10",
     "name": "Statement cycle by default",
     "state": "running",
     "action": "Open a cycle",
     "need": "For one card, the cycle is the real month",
     "choice": "When the scope is a single credit card, the cycle view is the default and the calendar month is the switch",
     "evidence": "cycleRange; the screen already says which window it is using",
     "tradeoff": "Two different 'months' on one screen is the hardest idea in the feature",
     "label": "beneficial"
    }
   ]
  },
  {
   "id": "S5",
   "name": "Investment - act on a limit",
   "question": "This is close to the line - now what?",
   "loop": "investment",
   "variants": [
    {
     "id": "S5-V01",
     "name": "Row to filtered entries (today)",
     "state": "running",
     "action": "See the entries",
     "need": "Show me what did this",
     "choice": "A Needs-attention row opens Entries filtered to that category",
     "evidence": "Built",
     "tradeoff": "Drops the user into a list with no next action",
     "label": "beneficial"
    },
    {
     "id": "S5-V02",
     "name": "Limit detail screen",
     "state": "running",
     "action": "Change limit",
     "need": "One place that holds the whole situation",
     "choice": "Spent, limit, pace, the entries that pushed it, and Change limit - on one screen",
     "evidence": "All four figures already exist",
     "tradeoff": "A new screen to maintain and to reach",
     "label": "beneficial"
    },
    {
     "id": "S5-V03",
     "name": "Change limit in place",
     "state": "running",
     "action": "Save limit",
     "need": "Today this takes four taps through Manage",
     "choice": "The row opens the limit sheet directly",
     "evidence": "Found in the code: 'Set a monthly limit' routes to Manage, not to the sheet",
     "tradeoff": "Makes raising the limit the easiest response to being over it",
     "label": "gray area"
    },
    {
     "id": "S5-V04",
     "name": "What would fix it",
     "state": "running",
     "action": "Edit an entry",
     "need": "Sometimes the entry is wrong, not the spending",
     "choice": "The three biggest entries in that category, each with an edit link",
     "evidence": "topEntries scoped by category",
     "tradeoff": "Can read as an invitation to edit away an inconvenient truth",
     "label": "gray area"
    },
    {
     "id": "S5-V05",
     "name": "This month only",
     "state": "empty",
     "action": "Raise for January only",
     "need": "A festival month is not a new normal",
     "choice": "An inline per-month override, which the data model already supports",
     "evidence": "limitByMonth and the 'limit for Jan only' label exist",
     "tradeoff": "An override every month is no limit at all",
     "label": "beneficial"
    },
    {
     "id": "S5-V06",
     "name": "Projection",
     "state": "running",
     "action": "Change limit",
     "need": "Where will this month end?",
     "choice": "'At this pace, about Rs 34,000 by 31 Jan' - labelled a projection, with the arithmetic shown",
     "evidence": "dailyAverage times days in month; nothing new",
     "tradeoff": "A projection presented as a fact is the quickest way to lose trust",
     "label": "gray area"
    },
    {
     "id": "S5-V07",
     "name": "Suppressed",
     "state": "lapsed",
     "action": "Add expense",
     "need": "A judgement on incomplete data is wrong",
     "choice": "The limit row is hidden, with one line saying why",
     "evidence": "R1; and the project's own 'never a confidently wrong figure' rule",
     "tradeoff": "A user who logs sporadically on purpose loses their limit view",
     "label": "beneficial"
    },
    {
     "id": "S5-V08",
     "name": "Over, no bar",
     "state": "running",
     "action": "See the entries",
     "need": "Fix defect V7 by removing the thing that lies",
     "choice": "Once over, the bar is dropped; the words carry it",
     "evidence": "EVOLUTION-PLAN V7; colour is never the only signal (DESIGN-SYSTEM 3)",
     "tradeoff": "Loses the at-a-glance read exactly when it matters most",
     "label": "beneficial"
    },
    {
     "id": "S5-V09",
     "name": "Over, red bar",
     "state": "running",
     "action": "See the entries",
     "need": "Fix defect V7 by making the bar honest",
     "choice": "The bar turns negative and fills past 100%, with the words unchanged",
     "evidence": "negative means 'bad for you', never alone (DESIGN-SYSTEM 3)",
     "tradeoff": "Red next to alert red needs care; they must never share a row",
     "label": "beneficial"
    },
    {
     "id": "S5-V10",
     "name": "All limits, nearest first",
     "state": "starting",
     "action": "Change limits",
     "need": "See every limit, not the worst three",
     "choice": "A ranked list of every limit with its state, nearest first",
     "evidence": "needsAttention caps at 3 and excludes the overall limit (doc 03 Area 5)",
     "tradeoff": "A long list of 'fine' rows buries the two that matter",
     "label": "beneficial"
    }
   ]
  }
 ],
 "flows": [
  {
   "id": "F01",
   "name": "Today's build, as it is",
   "thesis": "The baseline every other flow is judged against",
   "path": [
    "S1-V01",
    "S2-V01",
    "S3-V01",
    "S4-V01",
    "S5-V01"
   ]
  },
  {
   "id": "F02",
   "name": "Left-first, confirmed",
   "thesis": "Lead with the actionable number and always confirm the save",
   "path": [
    "S1-V02",
    "S2-V02",
    "S3-V03",
    "S4-V02",
    "S5-V02"
   ]
  },
  {
   "id": "F03",
   "name": "Pace-led",
   "thesis": "A daily rule instead of a monthly score",
   "path": [
    "S1-V03",
    "S2-V09",
    "S3-V06",
    "S4-V07",
    "S5-V06"
   ]
  },
  {
   "id": "F04",
   "name": "The first week",
   "thesis": "Nothing on screen pretends to be a month yet",
   "path": [
    "S1-V04",
    "S2-V05",
    "S3-V10",
    "S4-V05",
    "S5-V10"
   ]
  },
  {
   "id": "F05",
   "name": "One-sentence verdict",
   "thesis": "Say the answer in words, then prove it in numbers",
   "path": [
    "S1-V05",
    "S2-V04",
    "S3-V07",
    "S4-V06",
    "S5-V04"
   ]
  },
  {
   "id": "F06",
   "name": "The card-heavy user",
   "thesis": "Cards and statement cycles are the real units",
   "path": [
    "S1-V06",
    "S2-V08",
    "S3-V02",
    "S4-V10",
    "S5-V03"
   ]
  },
  {
   "id": "F07",
   "name": "Glance and go",
   "thesis": "Least possible reading, least possible chrome",
   "path": [
    "S1-V07",
    "S2-V07",
    "S3-V04",
    "S4-V09",
    "S5-V08"
   ]
  },
  {
   "id": "F08",
   "name": "Category-led",
   "thesis": "'Where' leads everywhere, including home",
   "path": [
    "S1-V08",
    "S2-V06",
    "S3-V05",
    "S4-V03",
    "S5-V09"
   ]
  },
  {
   "id": "F09",
   "name": "Coming back after a gap",
   "thesis": "Thin data is stated, never judged",
   "path": [
    "S1-V09",
    "S2-V03",
    "S3-V08",
    "S4-V04",
    "S5-V07"
   ]
  },
  {
   "id": "F10",
   "name": "Cold start",
   "thesis": "One action, and a path to the thing that cuts effort",
   "path": [
    "S1-V10",
    "S2-V10",
    "S3-V09",
    "S4-V08",
    "S5-V05"
   ]
  }
 ],
 "lab": [
  {
   "id": "L01",
   "name": "Streak death countdown",
   "pattern": "False urgency (CCPA 2023, 1)",
   "what": "'Your 12-day streak dies in 3:42:11' with a live timer",
   "why_wrong": "Nothing actually expires at midnight; the timer invents the pressure",
   "honest": "S3-V09: an opt-in count, no countdown, no reset shaming"
  },
  {
   "id": "L02",
   "name": "Guilt decline button",
   "pattern": "Confirm shaming (3)",
   "what": "'No thanks, I don't care about my money'",
   "why_wrong": "Shames a refusal; R1 found 8.9% already feel guilt after stopping",
   "honest": "'Not now', plain, at the same visual weight as the other button"
  },
  {
   "id": "L03",
   "name": "Permission wall",
   "pattern": "Forced action (4)",
   "what": "Budget unusable until SMS permission is granted",
   "why_wrong": "Conditions a working feature on an optional permission",
   "honest": "The real build: capture is off until asked for, and manual entry is complete on its own"
  },
  {
   "id": "L04",
   "name": "Hidden 'Not now'",
   "pattern": "Interface interference (6)",
   "what": "A dominant 'Allow messages' with 'Not now' as 11px grey text",
   "why_wrong": "Weights the choice the app prefers",
   "honest": "CaptureExplainer's two buttons at equal weight"
  },
  {
   "id": "L05",
   "name": "Nagging re-ask",
   "pattern": "Nagging (10)",
   "what": "The capture prompt returns on every third app open after 'Not now'",
   "why_wrong": "Repeated interruption after a refusal is the pattern by name",
   "honest": "Ask once; leave a row in More in Budget for whenever they want it"
  },
  {
   "id": "L06",
   "name": "Double-negative opt-out",
   "pattern": "Trick question (11)",
   "what": "'Uncheck to not stop auto-adding payments'",
   "why_wrong": "Deliberately unreadable",
   "honest": "'Add confident payments automatically', with a plain on/off"
  },
  {
   "id": "L07",
   "name": "Inflated saving",
   "pattern": "Bait and switch (7)",
   "what": "'You saved Rs 12,000 this month!' when spending merely fell against an unusual month",
   "why_wrong": "Claims a saving the app cannot know about",
   "honest": "'Down Rs 9,900 against the same 18 days of last month' - the figure compareLastMonth actually computes"
  },
  {
   "id": "L08",
   "name": "Invented peer proof",
   "pattern": "Unverifiable social proof (R4)",
   "what": "'People like you spend 23% less on Food'",
   "why_wrong": "There is no network and no other user, so the number would be fabricated",
   "honest": "No peer claims at all. Compare the user only against their own past"
  }
 ],
 "coverage": {
  "variants_total": 50,
  "variants_per_step": 10,
  "flows_total": 10,
  "every_variant_in_a_flow": true,
  "lab_variants_in_any_flow": 0,
  "checked": "by hand on 2026-12-08; the skill's coverage_check.py is not present in the installed skill"
 }
};

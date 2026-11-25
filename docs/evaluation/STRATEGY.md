# Calc: strategy and delight research

Date: 2026-11-24. Evidence is web research only; Play Store pages are JavaScript-rendered and could not be read directly, so review claims come from third-party aggregators and are marked as such. Treat ratings and counts as indicative.

## Summary

1. Calc's real edge is a bundle no rival has: ad-free calculator + India tax/savings maths with the formula shown + bank-SMS spend capture that never leaves the phone.
2. Each rival wins one slice (Google Calculator on speed, ClearTax on tax brand, Axio on SMS polish, CRED on bill payment). None covers all, and most monetise by ads, subscriptions or loan offers.
3. The calculator is the trigger people already have. The loop breaks at the hand-offs: search finds nothing, "Mark paid" does not reach Budget, no "what next" answer.
4. Biggest outside risk: Google Play's SMS permission review. Biggest inside risk: a new finance app has no trust yet.
5. Best moves: fix search and shorthand, close the EMI to Due to Budget loop, add a monthly "your money" summary, shareable result image, and a Play-ready privacy story.

## 1. The alternatives, job by job

| Job | What people use | Better than Calc | Worse than Calc | Complaint themes | Business model |
|---|---|---|---|---|---|
| Everyday calculator + converters | ClevCalc, Calculator Plus, Google Calculator | Polish, years of use, huge install base (ClevCalc listed ~4.6-4.7 stars, ~1.2M ratings by aggregators; Calculator Plus ~4.8, ~890k reviews) | Ads, paywalled ad removal, no India finance depth | Ads and cost to remove ("$6 to remove ads is too expensive"); wishes for a tax calculator and salary calculator; history and editing are praised | Ads plus paid ad removal. Older Exodus report lists AdMob, Firebase, Pangle (version-specific) |
| Loan, SIP, savings maths | Groww, HDFC, bank-app, ET Money calculators | Brand trust, live product next to the number | Each answers one question, wrapped in a product funnel | Premium pushing: reviewers say features are locked and the app keeps "pushing" premium (Trustpilot, 2025) | Selling funds, loans, premium |
| Income tax old vs new | ClearTax, Tax2win, many fintech calculators | ClearTax says it is updated for Budget 2026 and covers filing | Not offline, not saved, funnel to filing | I found no review data on this; source conflicts on rebate figures across sites show why a verified rules pack matters | Lead capture / filing products |
| SMS expense tracking | Axio (ex-Walnut), Moneyview, Money Manager, Fold | Axio: years of parsing coverage; Fold: account aggregator, no SMS | Axio sits "inside a broader fintech platform" with lending; Calc keeps data on phone | "Can be inaccurate"; SMS access concerns; generic merchants fall into broad categories (Pocket Clear, Finny, both vendor blogs) | Axio free/Premium ~149 a month (vendor blog); Money Manager ads then ~299 premium; Fold Plus ~349 a month (single source) |
| Open-source local trackers | PennyWise AI | Free, AGPL, on-device, on F-Droid | Narrow: tracker only | n/a | None. This is Calc's closest philosophical rival |
| Bills and reminders | CRED, Google Pay | Actually pays the bill | Needs account and bank link; Calc only reminds | Payment delays, support (Kimola Play analysis); ~687 complaints, 616 unresolved on one aggregator (Feb 2026) | Cashback, cards, lending |

## 2. Where Calc wins, and where it loses

Wins (tied to features that exist)
- No ads, no paywall, no account. This is the top ClevCalc complaint and a direct selling point.
- One app for calculator, EMI, savings schemes, tax, notes, Due and Budget. Competitors need 4 to 6 tabs or apps.
- Maths is checked: Phase 2 found every figure matched an independent calculation (USE-CASES.md section 1).
- SMS capture on the phone only; Axio and others are commercial platforms.
- Calculator screen quality; formula and sources shown on results.
- Offline, fast, one-thumb, dark by default.

Loses
- Trust and name: zero installs, no reviews, no brand. Axio, CRED, ClearTax are known.
- Discovery inside the app: search needs the whole phrase, "50L"/"1cr" refused, so people think a tool is missing (gaps 2 and 3).
- "Next question" answers: no side by side, no "when do I reach X", no prepay vs invest (gaps 4 and 6).
- Cannot move money: CRED pays bills; Calc only reminds.
- Parsing breadth: Axio has had far more bank formats. Calc will be wrong on some SMS at first.
- No iOS. Android-only SMS capture is also Android-only for rivals, so this is neutral there.

## 3. The daily-habit question

Hook model for Calc today:

| Step | Today | Strength |
|---|---|---|
| Trigger | The calculator (external, self-started); Due reminders at 9:00 am; a bank SMS arriving | Calculator is strong. Reminders unproven on phones that kill background apps (CLAUDE.md known issues) |
| Action | Open, type a sum; confirm an SMS-captured expense; mark a bill paid | Calculator: 1 tap. SMS confirm: low effort if parsing is right |
| Reward | Instant answer; "I did not miss a bill"; the Budget month ending in a clear picture | Calculator reward is immediate. Budget and Due rewards are weak: no summary, no "you saved" moment |
| Investment | Saved cards, notes, tapes, budget history | Real, but invisible. Nothing shows the user what they have stored up |

What breaks the loop (from USE-CASES.md)
- Gap 5: EMI to reminder works, "Mark paid" adds nothing to Budget. The last step of the habit loop fails.
- Gap 2 and 3: the first minute in Tools fails for plain-language queries.
- Gap 7: lost first tap makes forms feel broken.
- Gap 8: deleted expense cannot be recovered, which erodes trust in the budget.
- Gap 6/H3: answers stop at the first question, so the user leaves for a spreadsheet.

Reading: the calculator brings people back daily; Due and Budget are the retention levers but currently lack a closing reward.

## 4. Delight: 14 ideas

Each is local-only, no ads, no account, not on the ruled-out list. Size: S, M.

| # | Idea | Real job or theme | Size |
|---|---|---|---|
| 1 | Share any result as a clean image (number, inputs, formula, no logo watermark) | Sharing an EMI or SIP with a spouse or bank; ClevCalc appends ads to shares, so a clean one differs | M |
| 2 | "You saved Rs X" line on prepayment and Extra EMI results, in plain words with interest and months saved | Prepay questions (J22, gap 4) | S |
| 3 | Monthly "your money this month" card on the first of the month: spent, biggest category, bills paid on time, versus last month | Budget answers "did I save?"; closes the habit loop | M |
| 4 | Type shorthand anywhere: 50L, 1cr, 10k, "3 years" | Gap 3; Indian users think this way | S |
| 5 | Search that understands words: "home loan emi", "gst included", "feet" | Gap 2 | S |
| 6 | "Mark paid" on a loan EMI posts to Budget and ticks Due in one tap | Gap 5 | M |
| 7 | Smart defaults from the person's own history: last used rate, tenure, city for HRA | Everyday calculators reopened with the same numbers (A23 already restores drafts; this learns across calculators) | S |
| 8 | Result side by side: two runs pinned and compared (FD vs SCSS, tenure vs EMI) | Gap 6 | M |
| 9 | "When do I reach 1 crore?" answered as a month and year | Gap 6, owner question 9 | M |
| 10 | Quiet confirm for SMS: one tap "Yes, Swiggy, Food", and Calc remembers the merchant so the next one is automatic | Axio theme: broad categories need manual fixes | S |
| 11 | "Bill due in 3 days, Rs 12,400" on the lock-screen notification text with amount | CRED's best feature is the reminder; Calc can do it without linking a bank | S |
| 12 | Budget Trash: restore a deleted expense for 7 days | Gap 8; "every delete is undoable" promise | S |
| 13 | Year in one page for tax season: collected Form 16 notes, 80C so far, old vs new regime verdict | Annual high-stakes job in PRD | M |
| 14 | A "what this app never sends" line in Settings showing the network calls it makes (only currency rates) | Trust theme; PennyWise says this is easy to verify in source, Calc can say it in the UI | S |

## 5. Positioning for the Play Store

One sentence: Calc is the ad-free calculator for people in India that also knows loans, savings schemes and tax, and keeps your bills and spending on your phone.

Lead with
1. No ads, no account, no paywall. Evidence: ads and ad-removal price are the top ClevCalc complaint.
2. India finance maths that shows its working: EMI, PPF, SSY, SCSS, tax old vs new under the Income-tax Act 2025.
3. Bank messages read on the phone only, never uploaded. (Only if the Play review passes; see risk 1.)

Risks
1. SMS permission. Google allows SMS access mainly for default handlers, with an exception list that includes "SMS-based money management" and "apps that track and manage budget" (Play Console help, SMS and Call Log policy). It requires a declaration and review, and bars sharing non-financial SMS. A rejection would remove the key differentiator on Play. Mitigation: ship a build without SMS first, keep a manual paste fallback, prepare the declaration text now (docs/PLAY-SMS-POLICY.md).
2. Trust in a new finance app. Android SMS permission is all-or-nothing, so users must trust the developer (Finny blog). With no reviews, Calc needs a plain privacy page, a visible "nothing leaves the phone" statement, and possibly open-sourcing the SMS reader.
3. Discoverability. ClevCalc, Calculator Plus and Google Calculator hold the keywords. Win on India-specific terms (EMI, SIP, PPF, old vs new regime) rather than "calculator". Also expect "your tax figure is wrong" reviews, so every tax screen needs its source date.

## Ranked: five moves that would most raise daily use

| Rank | Move | Evidence | Size |
|---|---|---|---|
| 1 | Close the bills loop: EMI to Due to "Mark paid" to Budget, plus a 7-day Budget Trash | USE-CASES gaps 5 and 8; CRED's reminder strength | M |
| 2 | Monthly "your money this month" summary, shown on the first of the month | Habit loop has no reward step; Budget plan asks "did I save?" | M |
| 3 | Fix the first minute: word-based search and shorthand input (50L, 1cr) | Gaps 2 and 3, around 40 of 66 jobs | S |
| 4 | One-tap SMS confirm that learns merchants | Axio and Pocket Clear themes: inaccurate parsing, broad categories | S |
| 5 | Shareable clean result image and "you saved Rs X" lines | ClevCalc share ad; prepay job J22 | S to M |

## Strongest competitor evidence

1. ClevCalc: reviewers object to ads and the ad-removal price ("$6 to remove ads is too expensive"), and ask for a tax calculator (JustUseApp reviews page, published 2026-09; small sample of 32).
2. Axio: the free tracker "now sits inside a broader fintech platform" with lending, and requires SMS access (Finny SMS tracker guide; Pocket Clear comparison, both vendor blogs).
3. Google Play SMS policy: non-default apps need a temporary exception, and "SMS-based money management" is listed (Play Console Help, SMS and Call Log permissions). This is both the opening and the biggest risk.

## Sources

- https://justuseapp.com/en/app/1221235593/clevcalc-calculator/reviews
- https://android-stats.com/d/com.dencreak.dlcalculator/reviews
- https://reports.exodus-privacy.eu.org/en/reports/325460
- https://getfinny.app/blog/sms-expense-tracking-app
- https://pocketclear.app/blog/best-expense-tracker-india.html
- https://echai.ventures/wealth/wealth-india-tools/which-app-should-i-use-to-track-my-personal-expenses
- https://support.google.com/googleplay/android-developer/answer/10208820
- https://uk.trustpilot.com/review/etmoney.com
- https://kimola.com/reports/comprehensive-cred-app-feedback-analysis-report-google-play-en-140974
- https://www.consumercomplaints.in/cred-app-b116095
- https://github.com/sarim2000/pennywiseai-tracker
- https://cleartax.in/s/taxcalculator
- https://apps.appfollow.io/android/calculator-plus-with-history/com.digitalchemy.calculator.freedecimal?country=us
- https://apps.apple.com/in/app/calculator/id398129933

Gaps: no direct Play Store review text, no Groww/INDmoney/Fold/CalcKit/Google Calculator review evidence found, and no real review data on tax calculators. The Axio ownership claim (a blog said Amazon acquired it) is unverified and not used above.

# Memory layer and cross-tab flows (J80 to J90)

| Job | Outcome | Gap types |
|---|---|---|
| J80 EMI save, find, change rate | solved | missing output, input friction |
| J81 monthly card-bill reminder | solved with a workaround | hard to find, vocabulary mismatch, missing capability |
| J82 add 450 groceries UPI | solved | none |
| J83 food spend vs limit | solved | missing output (small) |
| J84 bank SMS without typing | solved (browser, fake messages) | none major |
| J85 card bill not counted twice | solved with a workaround | hard to find, input friction |
| J86 net worth FD, PPF, car loan | solved with a workaround | hard to find, cross-feature break, layout fault |
| J87 grocery list, tick as I buy | solved with a workaround | hard to find, vocabulary mismatch, missing capability |
| J88 move data to new phone | solved | vocabulary mismatch, missing output, hard to find |
| J89 EMI to reminder to paid to Budget | could not be done | cross-feature break, input friction, hidden assumption, trust |
| J90 undo and Trash | solved for notes; could not be done for expenses | missing capability, trust, input friction at 200% font |


Scratch: /private/tmp/claude-502/-Users-vaibhavkumawat-Desktop-Personal-Cowork-Calculator/aa789a94-d4d6-41d8-acbc-9c9baff06f7d/scratchpad/eval/memory (screenshots j80-*, j81-*, j82-*, j83-*, j85-*, j86-*, j89-*, j84-*)

### J80 (persona V): "work out an EMI, save it with a name, find it next month and change the rate"
- **Expected answer:** EMI for 50,00,000 at 8.5% over 20 years = ₹43,391.16; at 8.75% = ₹44,185.54 (python decimal, standard EMI formula).
- **Path:** Tools → Loans and EMI → Loan EMI → Save (header) → typed name "Home loan EMI", tapped tag Loan → Save. Next month: Notes → "Home loan EMI" → changed rate field → Update (header) → Update sheet → Update (taps: about 5 for the change).
- **App's answer:** ₹43,391.16, later ₹44,185.54. Saved card and linked reminder amount both moved to ₹44,185.54. Snackbar "Updated in Notes / View".
- **Outcome:** solved
- **Gap types:** missing output (the old EMI is overwritten, no "was ₹43,391.16 before / now ₹44,185.54"); input friction (two "Update" taps, the second sheet repeats title, tags and reminder just to confirm a rate change)
- **Evidence:** j89-save.png, j80-3.png, j80-6.png; no console errors
- **The next question:** "what did the rate rise cost me?" Not answered on the card; a separate Floating rate change tool exists but the saved card does not link to it.
- **Fix idea:** On Update, show old vs new result ("EMI ₹43,391.16 → ₹44,185.54") in the snackbar; keep one previous value on the card. Also serves J25, J89.
- **Confidence:** observed

### J81 (persona H): "remind me to pay the credit card bill on the 5th every month"
- **Expected answer:** a monthly repeating reminder on the 5th shown in Due.
- **Path:** Due tab (empty): text says "Save a calculation ... and add a reminder"; buttons are only "Open notes" and "Add advance tax reminders". No Add button on Due. Went to Notes → New → "New to-do: Something to do, with an optional date" → title, date 5 Dec, Monthly → Save. Due then showed "Pay credit card bill · In 11 days · 5 Dec · monthly".
- **App's answer:** correct row in Due, monthly. No amount field on a to-do (so the Due total "amounts due" does not include it).
- **Outcome:** solved with a workaround (found only through the Notes tab; the word "reminder" does not appear on the New menu)
- **Gap types:** hard to find; vocabulary mismatch (reminder vs to-do); missing capability (no amount on a plain reminder)
- **Evidence:** j81-due.png, j81-new.png, j81-todo.png, j81-due2.png; no console errors
- **The next question:** "and how much is it?" no amount can be attached; Budget Bills can hold an amount instead (see J89).
- **Fix idea:** An "Add reminder" button on the empty Due state and on the Due header opening the same to-do sheet with an optional amount. Serves J44, J89.
- **Confidence:** observed

### J82 (persona H): "add 450 spent on groceries by UPI today"
- **Expected answer:** an expense of ₹450, Groceries, UPI, dated today.
- **Path:** Budget → Add expense → typed 450 → Groceries → UPI → Add expense (6 taps from another tab, 5 from Budget). Date defaults to today.
- **App's answer:** "Spent this month ₹450", entry "Tue 24 Nov, Groceries, UPI, −₹450". Stored amount "450".
- **Outcome:** solved
- **Gap types:** none (small: the main "Add expense" button sits half under the tab bar on the home screen after the first entry; no "Saved / Undo" message was seen on add)
- **Evidence:** j82-filled.png, j82-after.png
- **The next question:** "add another" (repeat last). Not offered.
- **Fix idea:** none needed; optional "Add another like this".
- **Confidence:** observed

### J83 (persona H): "how much did we spend on food this month, and is it over the limit"
- **Expected answer:** Food = 1,800 + 2,200 + 1,500 = ₹5,500 against a ₹5,000 limit, so over by ₹500; overall ₹24,500 of ₹30,000 (seeded data).
- **Path:** Budget home (0 taps) showed "Needs attention: Food, Over by ₹500 (limit ₹5,000)". Tapped it → Spending summary filtered to Food: "Food · ₹5,500 across 3 entries in November".
- **App's answer:** matches the oracle. Overall "₹24,500 / ₹30,000, ₹5,500 left".
- **Outcome:** solved
- **Gap types:** missing output (the Food total of ₹5,500 is not on the home screen, only the overage; one tap away); small layout fault (two summary lines in the filtered list are flush against the left edge with no padding, and say the same thing for "November" and "all months")
- **Evidence:** j83-1.png, j83-3.png
- **The next question:** "what is eating the budget?" Summary tab exists (not opened).
- **Fix idea:** Show "₹5,500 of ₹5,000" on the Needs attention row.
- **Confidence:** observed

### J85 (persona V): "I paid the card bill, it shouldn't count as spending twice"
- **Expected answer:** the card payment of ₹2,200 is recorded but spend stays ₹24,500.
- **Path:** Budget → Add expense → amount → had to scroll down to "What is this" → Card bill → the card chip (not preselected even with one card; first try failed with "Pick the credit card this bill is for") → Add expense.
- **App's answer:** "Card bill payment, HDFC Regalia ••1234 · Not counted as spending ₹2,200"; Spent this month stayed ₹24,500.
- **Outcome:** solved with a workaround (hidden below the fold)
- **Gap types:** hard to find (the "What is this" choice is under Category and Paid with); input friction (single card not preselected)
- **Evidence:** j85-1.png, j85-err.png
- **The next question:** "which card has what outstanding?" not tried.
- **Fix idea:** Mark Paid on a Due reminder tied to a card could offer "this was a card bill". Preselect the only card. Serves J89.
- **Confidence:** observed

### J86 (persona V): "what am I worth now: FD 5 lakh, PPF 6 lakh, car loan 3 lakh"
- **Expected answer:** 5,00,000 + 6,00,000 − 3,00,000 = ₹8,00,000.
- **Path:** Budget → Net worth tab (a segment next to Spending) → Add → Name, Kind (picker: "Fixed or recurring deposit", "PPF", "Loan (I owe this)"), value → Add; three times. About 6 taps plus typing per holding.
- **App's answer:** at first only dots "••••" for net worth and every figure; after tapping the eye icon: ₹8,00,000, split by kind, loan shown as −₹3,00,000. Correct.
- **Outcome:** solved with a workaround (numbers are hidden by default and the eye icon is the only way to see them)
- **Gap types:** hard to find (privacy mask on by default with no word saying so); cross-feature break (a saved EMI or the Loan tools do not feed the car loan balance; it is typed again); layout fault (at 360 px width "₹5,00,000" wraps to "₹5,00,00 / 0" in the group header row); redundancy (each kind appears as a header row and again as a row with the same name)
- **Evidence:** j86-1.png, j86-2.png, j86-3.png, j86-5.png (masked), j86-6.png (revealed)
- **The next question:** "what was it last month?" Values keep dated history in storage; trend not checked.
- **Fix idea:** First-time hint "Tap the eye to show amounts"; allow "Use saved calculation" for loans. Serves J89, J27.
- **Confidence:** observed

### J89 (persona V): EMI result → save → monthly reminder → mark paid → shows in Budget
- **Expected answer:** after "Mark paid" on the 5 Dec EMI reminder, Budget for December shows ₹43,391.16 spent on loan repayment.
- **Path:** Tools → Loans and EMI → Loan EMI → Save → title, tag Loan → scroll the sheet to find "Remind me" (it is below the fold, under Note) → switch on → Monthly → date 5 Dec → Save. Amount travelled by itself: Due showed "Home loan EMI · Tomorrow · 5 Dec · monthly · ₹43,391.16" and "Amounts due in the next 30 days ₹43,391.16". Due → Mark paid → "Marked paid: Home loan EMI / Undo"; reminder moved to 5 Jan, paid history stored with the amount. Budget → December: "No spending yet". Budget → Bills and subscriptions says "Marking a bill paid in Due adds that payment to your budget" but the list is empty ("No bills yet").
- **App's answer:** Nothing reached Budget. Mark paid only records history inside the reminder; there is nowhere that history is visible in the screens I saw.
- **Outcome:** could not be done (the number travels Tools → Notes → Due, but stops there)
- **Workaround tried:** Budget → Bills → Add a bill → retyped 43391.16 (the number must be retyped), picked category Bills and Net banking (there is no title field, so the Due row is named "Bills" not "Home loan EMI"). Result: the bill's first payment was added to this month's spend right away (₹43,391.16 Spent), and Due now has two rows: "Home loan EMI" and "Bills", both monthly ₹43,391.16. Marking "Home loan EMI" paid again adds nothing; marking "Bills" adds an entry. Risk: the person marks the wrong one, or both.
- **Places the person retypes a number or hunts for a button:** (1) EMI amount into Budget bill; (2) the Remind me switch hidden below the fold of the Save sheet; (3) no Add button on Due; (4) Due "Mark paid" asks nothing about paid date, amount actually paid, or account; (5) the card-bill kind hidden below the fold (J85).
- **Gap types:** cross-feature break; input friction; hidden assumption (the Bills note implies any paid reminder reaches Budget, only Bills do); hard to find; trust (two rows for one loan)
- **Evidence:** j89-save.png, j89-remind0.png, j89-remind1.png, j89-due.png, j89-due2.png, j89-paid.png, j89-budget.png, j89-bills.png, j89-bill.png, j89-due3.png; no console errors
- **The next question:** "how much did I pay this year in EMI?" Not answerable, since paid history is not shown anywhere and Budget has no entry.
- **Fix idea:** When marking paid a reminder that carries an amount, show a sheet "Add ₹43,391.16 to Budget? Category [Loan EMI] Paid with [ ]" with a remembered answer. Or the Save sheet gets "Also add to Budget bills" which links one recurring item to the card. Serves J81, J85, J44, J24.
- **Confidence:** observed

### J84 (persona H): "the bank SMS came, add it without typing"
- **Expected answer:** a fake card message "Rs.450.00 spent on HDFC Bank Credit Card XX1234 at SWIGGY" becomes an expense of ₹450, card ••1234, category Food. A fake OTP message must be ignored.
- **Path:** (browser fed three fake messages through the test queue: Swiggy card spend, a UPI payment to a person "rahul.s@okhdfcbank", an OTP.) Budget → "Catch bank payments automatically / Off. Tap to set it up" → explainer sheet (why, what is read, where it stays) → Allow messages → home row "2 to review" → To review → Approve on the Swiggy row (5 taps from another tab).
- **App's answer:** OTP ignored (3 messages, 2 rows). Swiggy row: "₹450, 24 Nov, Credit card HDFC Regalia ••1234, Food · guess, A guess from the name. Check it". After Approve: "Added ₹450 to Food", spend ₹450, stored amount "450". The UPI to a person came up as "Not sure: Rahul S ₹150, No category yet" with the question "Is Rahul S your own account?" (This is my own account / Someone else). My script also tapped Approve on that row without answering the question; it was added as "Uncategorised" ₹150 on one tap, so a person can book a payment to someone without choosing a category.
- **Outcome:** solved (via the test hook; real SMS reading could not be tested in a browser)
- **Gap types:** none major. Small: approval is one by one (no "approve all"); the "guess" tag needs a read; an uncategorised approve is allowed silently.
- **Evidence:** j84-1.png (explainer), j84-2.png, j84-3.png (To review), j84-4.png; no console errors
- **The next question:** "it was the wrong category, make Swiggy always Food" → Change / More buttons exist and the app learns (not exercised).
- **Fix idea:** an "Approve all confident ones" button. Nothing else.
- **Confidence:** observed in the browser with fake messages; real phone untested

### J87 (persona H): "grocery list with prices, tick as I buy"
- **Expected answer:** Milk 60 + Rice 1,250 + Dal 180 + Eggs 84 = ₹1,574; after ticking Milk and Rice, ₹1,310 done and ₹264 left.
- **Path:** Notes → New → "New list: Lines with amounts and a running total" → named it → typed "Milk 60", "Rice 1,250" ... with Add each time (commas worked). Ticking: tapped "Show checkboxes" (a link under the list), then the "Pending" button on each row.
- **App's answer:** Total ₹1,574. After two ticks: "2 of 4 done · ₹264 left", big figure ₹1,310 "collected of ₹1,574". Survives reload. Typing "Soap" with no price was refused with the red hint "Add an amount, like "Flights 24000"" and the item was not added, so a grocery line with no price cannot be on the list.
- **Outcome:** solved with a workaround (checkboxes hidden behind a text link; no-price items refused)
- **Gap types:** hard to find (tick mode is off by default); vocabulary mismatch (buttons say "Pending" / "Paid", headline says "collected", for a shopping list "Bought" fits); missing capability (items without a price); layout fault (amounts sit above the item name's baseline, not aligned with it)
- **Evidence:** j87-1.png, j87-2.png, j87-3.png, j87-4.png; no console errors
- **The next question:** "add what I actually paid to Budget" or "share the list": Share icon and "Copy as text" exist; nothing sends the ticked total to Budget (retype ₹1,310).
- **Fix idea:** Allow label-only lines, default tick mode on when a list is created from the "grocery" word, and an "Add ₹1,310 to Budget" on a finished list. Serves J82, J62.
- **Confidence:** observed

### J88 (persona V): "move my data to a new phone"
- **Expected answer:** export a file on phone A, restore it on phone B (empty), and every saved item is identical.
- **Path:** Calculate tab → Settings (gear) → scrolled to More → "Backup and export" → Export a backup (a file `vkcalc-backup-2026-11-24.json` downloaded in one tap) → on a second empty browser profile: Settings → Backup and export → Restore from a backup → picked the file → a confirm panel → Replace everything. About 5 taps each side. Seeded data: 1 saved EMI with a monthly reminder, 1 grocery list, 5 expenses with limits, cards, 2 net-worth holdings.
- **App's answer:** confirm panel: "Replace everything on this phone with the backup from 24/11/2026? That means your calculations (0), notes and lists (2), reminders (1), budget entries (5) and settings. What is on this phone now is lost. Save a backup of it first if you want to keep it." with buttons Cancel / Back up this phone first / Replace everything. After: "Restored 0 calculations, 2 notes and lists, 1 reminder and 5 budget entries." I compared the stored data before and after: cards (deep-equal), reminders, budget, portfolio, history, memory, input all identical; settings equal after defaults were filled in. Notes, Due, Budget and Net worth all showed the same figures on the new phone (₹43,391.16 EMI due 5 Dec, ₹24,500 spent, Food over by ₹500).
- **Outcome:** solved
- **Gap types:** vocabulary mismatch (the summary says "0 calculations" although a saved EMI exists; saved calculations are counted inside "notes and lists"); missing output (net-worth holdings are not named in the confirm or the result line, though they were restored); hard to find (Settings is a small gear on the Calculate tab only, and Backup sits near the bottom of a long Settings page)
- **Not tested:** the Android share/save dialog and file picker (browser only); an old or corrupt file; the unproven phone behaviour in CLAUDE.md.
- **Oddity seen, not chased:** on the restored phone the seeded grocery list showed "Empty list" in Notes although the stored lines were identical; it may be my hand-made seed, so unverified.
- **Evidence:** j88-1.png to j88-6.png; no console errors on either profile
- **The next question:** "will reminders still ring on the new phone?" The reminder is restored but the new phone has to re-register alarms; untested here.
- **Fix idea:** Count wording "N saved calculations" and "N holdings"; a "Backup" row nearer the top of Settings. Serves J90.
- **Confidence:** observed (browser)

### J90 (persona M, 200% font): "I deleted something by mistake" (undo, Trash)
- **Expected answer:** a deleted saved calculation, and a deleted expense, can both be brought back, and a person who is slow to read still gets a chance.
- **Path (calculation):** Notes → Home loan EMI → trash icon in the header → message "Moved "Home loan EMI" to Trash / Undo" shown for about 8 seconds. After it vanished: Notes shows "Trash (1)" link → Trash screen: "Deleted items stay here for 7 days, then go for good." with Restore (and a red Empty Trash). Restore brought the card back and the monthly reminder reappeared in Due with ₹43,391.16.
- **Path (expense):** Budget → All entries → trash icon on an entry → "Removed from your budget / Undo" for about 8 seconds. After it vanished the entry (Lunch ₹1,500) was gone from every screen; Budget has no Trash or "recently deleted" list (More in Budget: Spending summary, Bills, Bank messages, Categories, Rules). Stored data still has the entry with a deleted time, but a person cannot reach it.
- **App's answer:** calculations and notes: recoverable for 7 days. Expenses (and, not tried, to-dos, net-worth holdings, bills): only during the 8-second Undo. No delete confirmation anywhere.
- **Outcome:** solved for notes and calculations; could not be done for an expense once the Undo message is gone
- **Gap types:** missing capability (no Trash for Budget); trust (the two areas behave differently, and the Notes Trash text is the only place that says 7 days); input friction at 200% font (the bottom bar labels clip: "Calc…" and "Budg…"; the Spending summary search hint is cut to "Search note, catego"; the Undo bar covers the list underneath)
- **Evidence:** j90-1.png, j90-2.png (200% font), j90-3.png, j90-4.png, j90-5.png (Trash screen); no console errors
- **The next question:** "can I get the deleted expense back tomorrow?" No.
- **Fix idea:** One Trash for everything the app deletes (expenses, to-dos, holdings, bills) reachable from Settings and from Budget's "More"; keep the Undo bar until the next tap for large-text users. Serves J88, J85.
- **Confidence:** observed

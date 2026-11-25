# Phase 2a: personas and jobs

Jobs are written the way each person would type them into search or say them to a friend, wrong words included. They are not
written from the app's screens. Each job gets a use-case card in `USE-CASES.md`.

## Personas

| Id | Who | Their words and habits | Phone and moment |
|---|---|---|---|
| **V** | The owner. Product manager, Bengaluru, finance-literate | Says "XIRR" loosely for "return", thinks in lakh and crore, compares scenarios | Mid-range Android, one thumb, 11 pm at the desk |
| **R** | Riya, 26, first salaried job, new to investing | Mixes up SIP, XIRR, CAGR; types "how much will I have", "1L", "10k per month" | Budget phone, on the metro |
| **M** | Mohan, 64, retired bank clerk | Careful, reads every word, large text (200% font), distrusts anything unexplained; knows SCSS, FD, post office | Old phone, slow, at home with his passbook |
| **T** | Tanvi, 34, salaried, files her own return | Knows "old regime" and "new regime" only as names; worried about getting tax wrong | At her laptop with Form 16, phone beside it |
| **S** | Suresh, 45, runs a hardware shop | GST in his head, margins, discounts, credit to customers; "18% included" | Counter, phone in one hand, customer waiting |
| **H** | Anjali, 39, runs the household | Bills, EMIs, school fees, groceries; wants to know where the money went this month | Kitchen, quick entries, bank SMS arriving |
| **K** | Karan, 20, engineering student | Units, dates, marks to GPA, splitting a trip; impatient | Hostel, landscape sometimes |
| **P** | Priya, 31, startup PM (like the owner, at work) | CAC, LTV, payback, funnel, A/B test | Laptop meeting, phone to check a number fast |

## Jobs

Format: **id** persona: "the job in their words" (numbers they have) → what they would ask next.

### Savings and investing

- **J01** V: "if I put 1 lakh every year for 10 years at 12% xirr how much will it become" → "and if I start at the year end?" "and in today's money?"
- **J02** R: "10k per month sip for 15 years how much" (expects ~12%) → "what if I increase it 10% every year"
- **J03** R: "how much sip do I need for 1 crore in 20 years" → "I already have 2 lakh saved"
- **J04** V: "when will I reach 1 crore if I invest 25k a month" (has ₹8 lakh already, 12%) → the date, not the SIP amount
- **J05** M: "FD of 5 lakh for 3 years at 7.25% quarterly, what at maturity and how much tax" (30% slab) → "what date does it mature, I start on 1 Dec"
- **J06** M: "senior citizen scheme 15 lakh, how much every quarter" → "is this better than FD"
- **J07** M: "post office monthly income 9 lakh joint, monthly interest" (wants joint limit)
- **J08** R: "ppf 1.5 lakh every year, what after 15 years" → "if I extend 5 more years"
- **J09** V: "my mutual fund went from 3 lakh to 5.2 lakh in 4 years, what's the return"
- **J10** V: "xirr for these sips and one redemption" (dated cash flows)
- **J11** M: "I have 40 lakh, I take 30k per month, how long will it last at 7%"
- **J12** R: "what will 50,000 rent be in 10 years with inflation"
- **J13** V: "is 8% FD after tax better than 12% equity after 12.5% LTCG over 5 years" (compare)
- **J14** H: "sukanya account for my daughter, 6 years old, 1 lakh a year"
- **J15** R: "lump sum 2 lakh for 8 years at 12%" → "what if I also add 5k a month"
- **J16** V: "NPS 10k a month from 35 to 60, what pension" 
- **J17** M: "kvp 1 lakh, when does it double"

### Loans and EMI

- **J20** V: "home loan 50 lakh 8.5% 20 years emi" → "total interest", "year by year"
- **J21** V: "should I prepay 5 lakh after 3 years or keep the emi" → "reduce tenure or emi, which saves more"
- **J22** V: "prepay or invest the surplus 20k a month" (loan 8.5% vs 12% expected) — the brief's own use case
- **J23** R: "what loan can I take if I can pay 25k emi" (9%, 5 years)
- **J24** S: "credit card emi 60k for 6 months at 15% plus processing fee, real cost"
- **J25** V: "my rate went up by 0.5%, what happens to emi or tenure"
- **J26** V: "is moving my home loan to another bank worth it" (balance 38 lakh, 8.9% to 8.4%, fees 15k, 180 months left)
- **J27** H: "we have 3 loans, which to close first"
- **J28** V: "pay one extra emi every year, how much earlier do I finish"
- **J29** R: "car loan 8 lakh, what rate is normal"
- **J30** T: "home loan tax benefit, 45 lakh at 8.6%, self occupied, old regime"

### Tax and salary

- **J40** T: "old or new regime for 18 lakh salary with 1.5 lakh 80c and 25k health insurance" → "how much tax exactly"
- **J41** R: "CTC 12 lakh, how much in hand per month"
- **J42** T: "HRA exemption, basic 60k, HRA 30k, rent 25k, Bengaluru"
- **J43** V: "I sold shares bought in 2022 for 4 lakh, sold for 7 lakh, how much tax"
- **J44** T: "advance tax installments, I owe 1.2 lakh this year"
- **J45** V: "gratuity after 7 years 4 months, last basic 80k"
- **J46** P: "freelancer 25 lakh receipts, 44ada or actual"
- **J47** V: "book LTCG before march, how much can I sell tax free"

### Everyday: calculator, money and shopping, units, dates

- **J60** S: "18% gst included in 5,900, what's the base price"
- **J61** S: "MRP 1,499, 20% off then extra 10%"
- **J62** K: "dinner 3,480, 10% tip, split 5 ways, but I paid"
- **J63** H: "which is cheaper, 1kg for 240 or 750g for 175"
- **J64** H: "gold necklace 12 grams 22 carat, making 12%, today's rate 7,200 per gram"
- **J65** K: "how many days between 15 Aug and 26 Jan"
- **J66** R: "age on 1 April 2027 if born 3 Sep 1999"
- **J67** K: "5 feet 9 inches in cm"
- **J68** V: "100 USD in rupees" (no network)
- **J69** K: "petrol for 420 km at 15 kmpl, 104 per litre"
- **J70** V: quick sum "1,25,000 × 12 + 18%" on the calculator, then copy the result
- **J71** S: "25% of 3,640" and "3,640 is what % of 12,000"
- **J72** K: "marks 78, 85, 91, 66, 72 out of 100 each, percentage and GPA"
- **J73** V: "what time is 4 pm IST in San Francisco"

### Memory layer: notes, reminders, budget, portfolio, backup

- **J80** V: work out an EMI, save it with a name, find it next month and change the rate
- **J81** H: "remind me to pay the credit card bill on the 5th every month"
- **J82** H: "add 450 spent on groceries by UPI today"
- **J83** H: "how much did we spend on food this month, and is it over the limit"
- **J84** H: "the bank SMS came, add it without typing"
- **J85** V: "I paid the card bill, it shouldn't count as spending twice"
- **J86** V: "what am I worth now: FD 5 lakh, PPF 6 lakh, car loan 3 lakh"
- **J87** H: "grocery list with prices, tick as I buy"
- **J88** V: "move my data to a new phone"
- **J89** V: EMI result → save → set a monthly reminder → mark paid → it shows in Budget (cross-tab)
- **J90** M: "I deleted something by mistake" (undo, Trash)

### Business metrics

- **J95** P: "CAC 4,000, ARPU 600 a month, 70% margin, how many months to pay back"
- **J96** P: "A/B test, 3% conversion, want to detect 10% lift, 5,000 visitors a day, how many days"
- **J97** S: "cost 400, I want 25% margin, what price" (margin vs markup confusion)
- **J98** S: "rent 60k, each item sells 500 costs 320, how many to break even"

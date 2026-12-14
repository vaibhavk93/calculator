import json,re
src=open("gen_zones.py").read(); exec(src[:src.index("W=3860")]+"W=3860\n"+src[src.index("def html("):src.index("def banner")])
P="project/"
F,R,Wt,PK="FINAL","REVIEW","WAIT","PARK"
rows=[
("1 Start","Budget first run · a limit for the month · a limit for one category · one entry in",F,"First run, set a limit, first expense"),
("2 Add expense","Add expense: kind row, Money in (sheet grows and shrinks), error and repeat states, fixed-total sum",F,"Approved 2026-12-14. Now in Flow 2"),
("2 Add expense","Just after saving · suggestions · new category (the old Add expense states stay until the update is approved)",F,"No open question"),
("3 Home","Every state (settled, last day, refund and money in, long names, first week, after a gap, over the limit, no limit)",F,"The Net worth icon is on every one (D9)"),
("3 Home","Select month · Notifications · bill due in 3 days · bill moved to notifications",F,"Bill nudge moved to final (D6)"),
("4 Read the month","Summary · day · category · entry · search (all) · filters",F,"No open question"),
("5 Limits","All of them · none set yet · below what is spent",F,"Pill at 75% (D1). Set saves at once with Undo"),
("5 Limits","Edit a category",R,"Drawn from the app. Check wording and fields"),
("6 Cards and accounts","What paid for the month (Card bills) · Cards and accounts · none added yet",F,"Section renamed Card bills"),
("6 Cards and accounts","Add a card: bank and card sheets, credit (short and whole page), debit, bank account, wallet. Details shown directly, no accordion",F,"Approved 2026-12-14. Card names must be checked on each bank's site before the build"),
("6 Cards and accounts","Card bill: mark paid, part paid, paid in two, reminder",F,"D2"),
("6 Cards and accounts","Close a card: two ways in, Cards and accounts, card page, confirm, closed card, several closed, delete",F,"Final for design. Build later (D4)"),
("7 Automatic","Recurring list · Add recurring bill",F,"Named Recurring"),
("7 Automatic","Recurring: empty, add errors, after add, edit, paused, after resume, stop, after stop, more repeat choices",F,"Approved 2026-12-14. Now in Flow 7"),
("7 Automatic","Add from messages, decision cards, learned payees, capture off or blocked",F,"No open question"),
("8 Repair","Edit · delete with Undo · undo failed · month turned over · export",F,"No open question"),
("9 Themes","Graphite, Marigold, Aurora · header colour options · Appearance",F,"No open question"),
("Settings","Gear on Calculate · Settings · Reminders · Backup and export · Bank messages",F,"Reviewed by you and moved to final"),
("11 Net worth","The way in (header icon) · first visit · add · add errors · net worth · hidden · owing more · after remove · after saving",R,"New. Check it"),
("11 Net worth","Update old values · could not save · one holding · edit name or kind · past values",R,"New. Check it"),
]
wait=[
"The accent-coloured “In 15 days” pill in Recurring: neutral colour? (recommended yes)",
"Should Recurring also hold one-time reminders, or only repeating payments? (assumed repeating only)",
"A tab row on Bank messages, as on Summary? (assumed not needed)",
"Debit card, bank account and wallet pages: draw their key points?",
]
notdrawn=["Debit card, bank account and wallet pages (the credit card page is drawn)","The 100-holdings limit message and a one-holding Net worth page","200% system font check on every board (outstanding everywhere)","D8-B, one merged Bills screen: to visit after the cards review"]
def board(L):
    t=dict(bg="#081020",ink="#F0F5FE",mu="#B8BEC8",ln="#2C3648",sf="#10192A") if L=="" else dict(bg="#FAFCFE",ink="#111B28",mu="#4A5666",ln="#DADEE5",sf="#F0F5FB")
    chip={F:("FINAL","#1E6B3A","#FFFFFF"),R:("TO REVIEW","#F2B966","#1A1200"),Wt:("WAITING ON YOU","transparent",t["ink"]),PK:("PARKED","#5B6472","#FFFFFF")}
    nF=sum(1 for r in rows if r[2]==F); nP=sum(1 for r in rows if r[2]==PK); nR=len(rows)-nF-nP
    body=f'<div style="position:relative;color:{t["ink"]};font-family:IBM Plex Sans,sans-serif;padding:36px 40px"><div style="font-size:40px;font-weight:600">Review status · all flows</div><div style="font-size:22px;color:{t["mu"]};margin-top:6px;line-height:1.35">Updated 2026-12-14. {nF} groups final, {nR} to review, {nP} parked. All nine decisions (D1 to D9) are decided. Green is final, amber is waiting for your review, grey is parked for later, and the last box is what I need from you.</div>'
    body+=f'<div style="display:flex;padding:22px 0 8px;font-size:18px;color:{t["mu"]};border-bottom:1px solid {t["ln"]};margin-top:14px"><span style="width:170px">Flow</span><span style="flex:1">Screens</span><span style="width:170px">Status</span><span style="width:320px">What is open</span></div>'
    for fl,sc,st,op in rows:
        lab,bgc,fg=chip[st]
        body+=f'<div style="display:flex;align-items:center;padding:13px 0;border-bottom:1px solid {t["ln"]};font-size:20px;line-height:1.3"><span style="width:170px;font-weight:600">{fl}</span><span style="flex:1;padding-right:20px">{sc}</span><span style="width:170px"><span style="display:inline-block;padding:4px 12px;border-radius:14px;font-size:15px;font-weight:600;background:{bgc};color:{fg};{"border:2px solid "+fg if st==Wt else ""}">{lab}</span></span><span style="width:320px;color:{t["mu"]};font-size:18px">{op}</span></div>'
    body+=f'<div style="margin-top:28px;padding:20px 24px;border:3px solid #A63D00;border-radius:14px"><div style="font-size:26px;font-weight:600;color:{"#F2B966" if L=="" else "#A63D00"}">Waiting on you</div>'+''.join(f'<div style="font-size:20px;margin-top:8px">• {w}</div>' for w in wait)+'</div>'
    body+=f'<div style="margin-top:20px;padding:20px 24px;border:2px solid {t["ln"]};border-radius:14px"><div style="font-size:24px;font-weight:600">Not drawn yet</div>'+''.join(f'<div style="font-size:19px;margin-top:6px;color:{t["mu"]}">• {w}</div>' for w in notdrawn)+'</div></div>'
    h=300+len(rows)*68+len(wait)*40+len(notdrawn)*36+300
    return html("Review status",1300,h,body,bg=t["bg"]),h
c=json.load(open(P+"canvas.json"))
for L,fn in (("","V2-Review-Status.dc.html"),("-Light","V2-Review-Status-Light.dc.html")):
    s,h=board(L); open(P+fn,"w").write(s); c["boards"][fn]["h"]=h; c["boards"][fn]["w"]=1300; c["boards"][fn]["title"]="Review status · all flows"+(" · light" if L else "")
json.dump(c,open(P+"canvas.json","w"),ensure_ascii=False)
print(h)

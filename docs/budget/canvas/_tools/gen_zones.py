import json,re
P="project/"
W=3860
ZONES={"START":("#045E8C","START HERE","How this canvas is organised, in the order to read it","Read the guide below. It takes two minutes."),
"DECIDE":("#A63D00","1 · DECISIONS · ALL MADE","D1 to D9 are decided. Each card shows the choice that was made. Kept as the record","Nothing to do. Look only to see what was decided."),
"CHECK":("#7A3E9D","2 · TO CHECK","New work waiting for your review: Net worth (Flow 11)","Look. Say fine, or say what to change."),
"PLAN":("#2B3480","3 · PLAN AND STATUS","Where everything stands, the input-style options we chose from, and the build plan in order","Read. Nothing to decide here."),
"FINAL":("#1E6B3A","4 · FINAL","Reviewed and finished: Flows 1 to 9, Close a card and Settings. This is the real design. Add expense was approved on 2026-12-14 and the updated screens now sit in Flow 2. Add expense, Add a card and the Recurring screens were approved on 2026-12-14 and now sit in Flows 2, 6 and 7 (also placed in Flow 6 for now)","Nothing to do."),
"PAUSED":("#8A5A00","5 · PAUSED · THE SIMPLE FLOW","An alternative you asked to put on hold. Not the current design","Ignore it. Kept in case you want it back."),
"DROPPED":("#5B6472","6 · DROPPED · OPTIONS WE REVIEWED","Older directions, wireframes and evidence. We looked at them and moved on. Not in the build","Ignore it. Kept only for the record.")}
def html(title,w,h,inner,bg="#FFFFFF"):
    return f'<!doctype html><html lang="en"><head><meta charset="utf-8"><title>{title}</title><script src="./support.js"></script></head><body style="margin:0"><x-dc><helmet><link href="https://fonts.googleapis.com/css2?family=IBM+Plex+Sans:wght@400;500;600&display=swap" rel="stylesheet"><style>body{{margin:0}}.z{{width:{w}px;height:{h}px;box-sizing:border-box;background:{bg};font-family:\'IBM Plex Sans\',system-ui,sans-serif;overflow:hidden}}</style></helmet><div class="z">{inner}</div></x-dc><script type="text/x-dc" data-dc-script data-props=\'{{"$preview":{{"width":{w},"height":{h}}}}}\'>class Component extends DCLogic {{ renderVals() {{ return {{}}; }} }}</script></body></html>'
def banner(key):
    c,t,s,a=ZONES[key]
    return html(t,W,320,f'<div style="height:100%;background:{c};color:#fff;padding:44px 72px;box-sizing:border-box"><div style="font-size:76px;font-weight:600;line-height:1.05">{t}</div><div style="font-size:32px;margin-top:14px;line-height:1.3;max-width:3000px">{s}</div><div style="font-size:30px;font-weight:600;margin-top:12px">What you do: {a}</div></div>')
def guide():
    rows=[("DECIDE","All nine decisions (D1 to D9) are made.","Nothing."),("CHECK","New work: Net worth (Flow 11).","Look. Say fine, or what to change."),("PLAN","Status, input options (decided), build plan.","Read."),("FINAL","Flows 1 to 9, Close a card, Settings. Done.","Nothing."),("PAUSED","The simple flow.","Ignore."),("DROPPED","Older options we reviewed.","Ignore.")]
    r=''
    for k,(m,d,a) in zip(["DECIDE","CHECK","PLAN","FINAL","PAUSED","DROPPED"],rows):
        c,t,_,_=ZONES[k]
        r+=f'<div style="display:flex;align-items:center;gap:36px;padding:20px 0;border-top:2px solid #DADEE5"><div style="flex:none;width:700px;height:84px;background:{c};color:#fff;font-size:30px;font-weight:600;display:flex;align-items:center;padding:0 28px;box-sizing:border-box;border-radius:12px">{t}</div><div style="flex:1;font-size:30px;color:#111B28">{d}</div><div style="flex:none;width:820px;font-size:30px;font-weight:600;color:{c}">{a}</div></div>'
    inner=f'<div style="padding:56px 72px;color:#111B28"><div style="font-size:54px;font-weight:600">Read the canvas from top to bottom</div><div style="font-size:30px;color:#5B6777;margin:12px 0 36px">Every zone has a coloured banner. The colour tells you what the zone is.</div>{r}<div style="font-size:30px;margin-top:36px;line-height:1.4"><b>What happens next:</b> you check the boards marked TO REVIEW and answer the four small questions on the status table. Then you say <b>mark for build</b> and the build plan starts with the first item (calmer header colours).</div></div>'
    return html("Start here",W,1000,inner)
DEC=[("D1","Limits: when does “close to limit” start?","The Limits page shows a warning when you are near a limit.",("A","At 75%","matches the bar marks drawn on the page"),("B","At 80%","what the app already does today"),"B","no change to the app's alert"),
("D2","Card bills: three small rules","When you mark a card bill paid.",("A","Entry dated the day you paid; part payment keeps the rest owed; one reminder 3 days before","simple"),("B","Entry dated the due date; two reminders","closer to the bank's statement"),"A","matches how people actually pay"),
("D3","Recurring bill form: follow the app or extend it?","The design shows “Every week” and “Ends on a date”. The app only has monthly, every 3 months, yearly, and “after N payments”.",("A","Change the design to match the app","least to build"),("B","Add weekly and end-date to the app","more to build"),"A","weekly bills are rare; nothing is lost"),
("D4","Closed card: keep or drop?","The design has a Closed card state. The app can only delete a card.",("A","Drop it from the design for now","nothing to build"),("B","Build it later","needs new data and rules"),"A","delete works for the first release"),
("D5","Input style of every form","How a text box looks. See the four options in the PLAN zone.",("A","Boxed fields","clearer where to tap"),("B","Keep the current underline","no change"),"A","easier to see and tap on a phone"),
("D6","The way in to Recurring (recurring bills)","How someone reaches the repeating-bills screen.",("A","A “Coming up” row on Home, plus Paid with","one clear door"),("B","Paid with only","nothing new to draw"),"A","people look on Home first"),
("D7","Notification page: keep it?","Decision D6 sends bills to the notification page (the bell). The app today has only the Home “Needs attention” panel.",("A","Keep the panel only","bills would have nowhere to live"),("B","Keep both: the panel and the notification page","needed for D6"),"B","D6 needs the notification page for bills"),
("D8","Card bills and repeating bills: one screen or two?","Both are “money due soon”.",("A","Keep two screens for now","no change"),("B","Merge into one “Bills” screen later","changes two finished flows"),"A","revisit after the cards review"),
("D9","Net worth: where does it live?","It should show only when you want it.",("A","Always visible: the switch or a row on Budget Home","seen every day"),("D","A small trend icon in the Budget header, opening its own page","hidden until wanted"),"D","chosen by the owner")]
DECIDED={"D9":("D","Decided (2026-12-14): a small trend icon in the Budget header, beside search and the bell. It opens Net worth as its own page with Back and the eye. The Spending / Net worth switch is gone. Boards F10-1e, F10-1, F10-4; the icon is on every Home board."),"D7":("B","Decided: keep both. The Home panel shows limits that need a look. The notification page (the bell) holds bills, limits and bank messages. Same as D6."),"D8":("A","Decided for now: keep two screens (card bills, repeating bills). B, one merged Bills screen, stays an open point to visit after the cards review (build plan, section 10)."),"D1":("A","Decided: at 75%. Bars show four equal quarters (25, 50, 75, 100). “Close to limit” starts at the 75 mark. The app's alert moves from 80% to 75%."),"D6":("A","Decided, in a lighter form. A bill shows on Home only when it is 3 days from due, once, with a dismiss. If dismissed it flies to the bell and stays in notifications. Paid: it never returns. Mark paid and part paid are in the bill page, never on Home. Boards F3-15, F3-16, F3-7b."),"D4":("B","Decided: build it later. A card can be closed only at a balance of ₹0; its past entries stay. Boards F10-8, F10-8d, F10-8b, F10-8c. Not in the first release."),"D5":("A","Decided: boxed fields on every form. The design boards already use them; the app moves from the underline style (build item P1-3). Option board: V3."),"D3":("A","Decided. The form drops “Every week” and “Ends on a date”, and asks for the next due date. Board F7-2 is updated. Weekly bills: use a Due reminder that repeats every 7 days."),"D2":("A","Decided. Covers one payment or part payments: the rest stays owed and the reminder continues. Boards F6-6b, F6-6c, F6-7b, F6-7c show every case.")}
def decide():
    cards=''
    for i,(code,q,why,a,b,rec,rw) in enumerate(DEC):
        col=i%3; row=i//3
        def opt(o,isrec):
            letter,t1,t2=o[0],o[1],o[2]
            bg="#FFF3E0" if isrec else "#F0F5FB"; bd="#A63D00" if isrec else "#DADEE5"
            return f'<div style="border:3px solid {bd};background:{bg};border-radius:12px;padding:14px 20px;margin-top:12px"><div style="font-size:26px;font-weight:600">{letter}  {t1}</div><div style="font-size:22px;color:#4A5666;margin-top:2px">{t2}</div></div>'
        if code in DECIDED:
            dl,dt=DECIDED[code]
            def dopt(o):
                on=o[0]==dl
                bg="#E6F4EA" if on else "#F7F7F7"; bd="#1E6B3A" if on else "#E3E3E3"; fg="#111B28" if on else "#9AA3AF"
                return f'<div style="border:3px solid {bd};background:{bg};border-radius:12px;padding:14px 20px;margin-top:12px;color:{fg}"><div style="font-size:26px;font-weight:600">{o[0]}  {o[1]}</div><div style="font-size:22px;margin-top:2px">{o[2]}</div></div>'
            cards+=f'<div style="position:absolute;left:{72+col*1240}px;top:{150+row*500}px;width:1180px;height:470px;border:3px solid #1E6B3A;border-radius:16px;padding:26px 30px;box-sizing:border-box;background:#fff"><div style="font-size:30px;font-weight:600;color:#1E6B3A">{code} · {q}  ✓ DECIDED</div><div style="font-size:23px;color:#4A5666;margin-top:6px;line-height:1.3">{why}</div>{dopt(a)}{dopt(b)}<div style="font-size:23px;margin-top:14px;line-height:1.3"><b>{dt}</b></div></div>'
            continue
        cards+=f'<div style="position:absolute;left:{72+col*1240}px;top:{150+row*500}px;width:1180px;height:470px;border:2px solid #DADEE5;border-radius:16px;padding:26px 30px;box-sizing:border-box;background:#fff"><div style="font-size:30px;font-weight:600;color:#A63D00">{code} · {q}</div><div style="font-size:23px;color:#4A5666;margin-top:6px;line-height:1.3">{why}</div>{opt(a,rec=="A")}{opt(b,rec=="B")}<div style="font-size:23px;margin-top:14px"><b>My recommendation: {rec}.</b> {rw[0].upper()+rw[1:]}.</div></div>'
    inner=f'<div style="position:relative;height:100%;color:#111B28"><div style="position:absolute;left:72px;top:36px;font-size:44px;font-weight:600">Decisions: 9 decided, 0 open</div><div style="position:absolute;left:72px;top:92px;font-size:26px;color:#5B6777">Answer the open ones by commenting A or B (for example “D2 A, D3 B”). The orange-shaded choice is my recommendation. You can also say “all recommended”. Green means decided.</div>{cards}</div>'
    return html("Decisions",W,1700,inner)
files={}
for k in ZONES: files[f"Z-{k}"]=(banner(k),W,320)
files["Z-Guide"]=(guide(),W,1000)
files["Z-Decisions"]=(decide(),W,1700)
for n,(h,w,hh) in files.items(): open(P+n+".dc.html","w").write(h)
# ---- canvas layout
c=json.load(open(P+"canvas.json")); B=c["boards"]; N=c["notes"]
for n,(h,w,hh) in files.items():
    B[n+".dc.html"]=dict(x=0,y=0,w=w,h=hh,title=n[2:]+" zone" if n!="Z-Guide" and n!="Z-Decisions" else ("Start here" if n=="Z-Guide" else "Decisions"))
    if n+".dc.html" not in c["order"]: c["order"].insert(0,n+".dc.html")
def put(n,y): B[n+".dc.html"]["y"]=y
Y0=-41000
put("Z-START",Y0); put("Z-Guide",Y0+400)
put("Z-DECIDE",Y0+1600); put("Z-Decisions",Y0+2000)
put("Z-CHECK",Y0+3900)
# Flow 10 move
f10=[k for k in B if k.startswith("F10-")]
oldx=4600; oldy=2682
rowsy={}
ys=sorted(set(B[k]["y"] for k in f10))
base=Y0+4500
for k in f10:
    r=ys.index(B[k]["y"]); B[k]["x"]=B[k]["x"]-oldx; B[k]["y"]=base+r*1064
for key in ("ft10","fb10","sec10a","sec10b","sec10c"):
    N[key]["x"]=0
N["ft10"]["y"]=Y0+4100+0; N["fb10"]["y"]=Y0+4100+80
N["sec10a"]["y"]=base-70; N["sec10b"]["y"]=base+1064-70; N["sec10c"]["y"]=base+2128-70
f10end=base+3*1064
put("Z-PLAN",f10end+200)
v=f10end+200+400
for k,x in (("V4-Final-And-Plan.dc.html",0),("V4-Final-And-Plan-Light.dc.html",1600)): B[k]["x"]=x; B[k]["y"]=v
v+=900+200
for k,x in (("V2-Review-Status.dc.html",0),("V2-Review-Status-Light.dc.html",1200)): B[k]["x"]=x; B[k]["y"]=v
N["rs_t"]["x"]=0; N["rs_t"]["y"]=v-80
v+=2900+200
for k,x in (("V3-Input-Variants.dc.html",0),("V3-Input-Variants-Light.dc.html",1500)): B[k]["x"]=x; B[k]["y"]=v
plan_end=v+2300
print("top stack ends",plan_end)
put("Z-FINAL",-25724)
# bottom: paused banner, remove ob notes
put("Z-PAUSED",17120)
for k in ("ob_t","ob_b"):
    N.pop(k,None); c["noteOrder"]=[x for x in c["noteOrder"] if x!=k]
# dropped banner: shift everything at/after V1 block
cut=22000; sh=500
for vv in B.values():
    if vv["y"]>=cut and not (vv["x"]==0 and vv["y"]==22000 and False): vv["y"]+=sh
for vv in N.values():
    if vv["y"]>=cut: vv["y"]+=sh
put("Z-DROPPED",22000)
allb=[(k,v["x"],v["y"],v["w"],v["h"]) for k,v in B.items()]
bad=[(a[0],b[0]) for i,a in enumerate(allb) for b in allb[i+1:] if a[1]<b[1]+b[3] and b[1]<a[1]+a[3] and a[2]<b[2]+b[4] and b[2]<a[2]+a[4]]
print("overlaps",len(bad),bad[:5])
json.dump(c,open(P+"canvas.json","w"),indent=2,ensure_ascii=False)

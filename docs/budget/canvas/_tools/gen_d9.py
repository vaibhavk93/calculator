import json
src=open("gen_zones.py").read(); exec(src[:src.index("# ---- canvas layout")])
def phone(kind):
    bg="#081020";sf="#10192A";ink="#F0F5FE";mu="#999FA8";ac="#59E4F3";ln="#2C3648"
    mono="font-family:IBM Plex Mono,monospace"
    def hdr(extra=""): return f'<div style="display:flex;align-items:center;padding:14px 16px;color:{ink}"><span style="flex:1;font-size:20px;font-weight:600">Budget</span><span style="color:{mu};font-size:13px;letter-spacing:0">{extra}<span style="margin-left:10px">⌕ ◔ Dec ⌄</span></span></div>'
    seg=f'<div style="display:flex;margin:0 16px;border:1px solid {mu};border-radius:10px;overflow:hidden;font-size:14px"><span style="flex:1;text-align:center;padding:9px 0;background:{sf};color:{ink};font-weight:600">Spending</span><span style="flex:1;text-align:center;padding:9px 0;color:{mu}">Net worth</span></div>'
    hero=f'<div style="padding:16px;color:{ink}"><div style="font-size:13px;color:{mu}">December spent</div><div style="font-size:34px;font-weight:500;{mono}">₹48,250</div></div>'
    rows=''.join(f'<div style="display:flex;padding:11px 16px;border-top:1px solid {ln};font-size:15px;color:{ink}"><span style="flex:1">{a}</span><span style="{mono}">{b}</span></div>' for a,b in (("Food","₹8,100"),("Travel","₹5,400")))
    nw=f'<div style="display:flex;align-items:center;margin:0 16px 10px;padding:12px 14px;border:1px solid {ln};border-radius:10px;background:{sf};color:{ink}"><span style="flex:1"><span style="display:block;font-size:12px;color:{mu}">Net worth</span><span style="{mono};font-size:17px">₹18,42,000</span></span><span style="color:{mu}">›</span></div>'
    bar=f'<div style="position:absolute;left:0;right:0;bottom:0;display:flex;border-top:1px solid {ln};background:{sf}">'+''.join(f'<span style="flex:1;text-align:center;padding:12px 0;font-size:12px;color:{ac if x=="Budget" else mu}">{x}</span>' for x in ["Calc","Tools","Notes","Due","Budget"])+'</div>'
    if kind=="A": body=hdr()+seg+hero+rows
    elif kind=="B": body=hdr()+hero+nw+rows
    elif kind=="D": body=hdr('<span style="color:'+ac+'">↗</span>')+hero+rows
    elif kind=="C":
        tile=lambda t,s2,on=False: f'<span style="flex:1;border:{2 if on else 1}px solid {ac if on else ln};border-radius:10px;background:{sf};padding:10px;color:{ink};font-size:12px;font-weight:600;min-height:70px;display:flex;flex-direction:column;justify-content:flex-end">{t}<span style="font-weight:400;color:{mu}">{s2}</span></span>'
        body=hdr()+f'<div style="height:150px;color:{mu};padding:16px;font-size:13px">(Home behind)</div><div style="position:absolute;left:0;right:0;bottom:44px;top:200px;background:{sf};border-radius:18px 18px 0 0;border-top:1px solid {ln};padding:14px 16px;color:{ink}"><div style="font-size:17px;font-weight:600">Select month</div><div style="display:grid;grid-template-columns:repeat(4,1fr);gap:8px;margin:12px 0">'+''.join(f'<span style="border:1px solid {ln};border-radius:14px;padding:9px 0;text-align:center;font-size:12px">{m}</span>' for m in ("Sep","Oct","Nov","Dec"))+f'</div><div style="font-size:12px;color:{mu};margin-bottom:6px">Also in Budget</div><div style="display:flex;gap:8px">{tile("Limits","1 over")}{tile("Cards","3 ways")}{tile("Net worth","₹18.4L",True)}</div></div>'
    else:
        body=f'<div style="padding:14px 16px;font-size:18px;font-weight:600;color:{ink}">← Cards and accounts</div><div style="display:flex;align-items:center;margin:0 16px 10px;padding:12px 14px;border:2px solid {ac};border-radius:10px;background:{sf};color:{ink}"><span style="flex:1"><b style="display:block;font-size:14px">Net worth</b><span style="font-size:12px;color:{mu}">What you own and owe</span></span><span style="color:{mu}">›</span></div>'+''.join(f'<div style="padding:9px 16px;background:{sf};color:{ink};font-size:14px;font-weight:600;margin-top:8px">{t}</div><div style="padding:9px 16px;font-size:14px;color:{ink}">{r}</div>' for t,r in (("Bank accounts","HDFC · 4412"),("Credit cards","Tata Neo · 4412")))
    barx="" if kind=="E" else bar
    return f'<div style="position:relative;width:330px;height:600px;background:{bg};border:2px solid #DADEE5;border-radius:26px;overflow:hidden;font-family:IBM Plex Sans,sans-serif">{body}{barx}</div>'
def col(k,title,tag,lines,x):
    li=''.join(f'<div style="display:flex;gap:14px;padding:9px 0;border-top:1px solid #DADEE5;font-size:22px;line-height:1.3"><b style="flex:none;width:270px;font-weight:600">{a}</b><span style="color:#4A5666">{b}</span></div>' for a,b in lines)
    bd="#A63D00" if k=="C" else "#DADEE5"; bg="#FFF3E0" if k=="C" else "#fff"
    return f'<div style="position:absolute;left:{x}px;top:140px;width:930px;height:1380px;border:3px solid {bd};border-radius:16px;background:{bg};padding:26px 30px;box-sizing:border-box"><div style="font-size:34px;font-weight:600;color:#A63D00">{k} · {title}</div><div style="font-size:23px;color:#4A5666;margin:4px 0 18px">{tag}</div><div style="display:flex;justify-content:center;margin-bottom:20px">{phone(k)}</div>{li}</div>'
C=[
("A","Keep the switch (as built)","Always visible: a Spending / Net worth switch at the top of Budget.",[("How often it is seen","Every time you open Budget"),("Taps to reach it","2"),("Back arrow","None: a view, not a page"),("Fits “only when I want it”","No: always on screen"),("Build size","Smallest: restyle only"),("Risk","The switch sits above your daily spending")]),
("B","A Net worth row on Budget Home","Always visible: a slim row under the hero. Tap: its own page.",[("How often it is seen","Every time you open Budget"),("Taps to reach it","2"),("Back arrow","Yes, a normal page"),("Fits “only when I want it”","No: always on screen"),("Build size","Small"),("Risk","One more thing on the busiest screen")]),
("C","In “Also in Budget” on the month menu","On demand: a third tile next to Limits and Cards and accounts.",[("How often it is seen","Only when you open the month menu"),("Taps to reach it","3: month, tile, page"),("Back arrow","Yes, a normal page"),("Fits “only when I want it”","Yes: hidden until asked, same place as Limits and Cards"),("Build size","Small: one tile, one link"),("Risk","Hard to find the first time; the tile row goes to three columns")]),
("D","A small icon in the Budget header","On demand: a trend icon beside search and the bell.",[("How often it is seen","A small icon, always there, easy to ignore"),("Taps to reach it","2"),("Back arrow","Yes, a normal page"),("Fits “only when I want it”","Mostly: no card or row, just an icon"),("Build size","Small"),("Risk","Header is already full at 200% font: four icons plus the month")]),
("E","A tile on Cards and accounts","On demand: the first tile on the page that lists your accounts.",[("How often it is seen","Only when you open Cards and accounts"),("Taps to reach it","3: Paid with, Cards and accounts, tile"),("Back arrow","Yes, a normal page"),("Fits “only when I want it”","Yes: hidden, and it sits with accounts and cards"),("Build size","Small"),("Risk","Net worth is more than cards (funds, EPF, loans); it can feel misplaced")])]
inner='<div style="position:relative;height:100%;color:#111B28"><div style="position:absolute;left:72px;top:36px;font-size:44px;font-weight:600">D9 variants · where does Net worth live?</div><div style="position:absolute;left:72px;top:92px;font-size:26px;color:#5B6777">You said Net worth should show only when you want it. A and B are always visible, so C, D and E are drawn on real screens (boards F10-1d, F10-1e, F10-1f). Reply with a letter. My recommendation is C (orange). An own tab was dropped: the bar already has 5.</div>'
x=72
for k,t,g,l in C:
    inner+=col(k,t,g,l,x); x+=960
inner+='</div>'
open(P+"Z-D9Variants.dc.html","w").write(html("D9 variants",4944,1600,inner))
c=json.load(open(P+"canvas.json")); B=c["boards"]
B["Z-D9Variants.dc.html"]=dict(x=4060,y=B["Z-Decisions.dc.html"]["y"],w=4944,h=1600,title="D9 variants")
if "Z-D9Variants.dc.html" not in c["order"]: c["order"].insert(0,"Z-D9Variants.dc.html")
json.dump(c,open(P+"canvas.json","w"),ensure_ascii=False)

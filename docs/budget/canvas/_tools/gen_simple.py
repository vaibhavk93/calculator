import re,shutil,json
P="/private/tmp/claude-502/-Users-vaibhavkumawat-Desktop-Personal-Cowork-Calculator/0369fb6b-27c6-4a64-a3fc-2c8bfd41604b/scratchpad/artifact-files/87e3d818-26fa-4833-bda8-9ec790928313/project/"
D="/Users/vaibhavkumawat/Desktop/Personal/Cowork/Calculator/docs/budget/canvas/"
T={"":dict(bg="#081020",surf="#10192A",mut="#B8BEC8",ink="#F0F5FE",lim="#8FE5F2",fill="#1F7E91",trk="#192334",line="#2C3648",acc="#59E4F3",red="#EA6660",amb="#F2B966",field="#10596A"),
   "-Light":dict(bg="#FAFCFE",surf="#F0F5FB",mut="#4A5666",ink="#111B28",lim="#045E8C",fill="#045E8C",trk="#E9EEF5",line="#DADEE5",acc="#045E8C",red="#C52B30",amb="#6B4200",field="#056190")}
chev=lambda t:f'<svg viewBox="0 0 24 24" width="14" height="14" fill="none" aria-hidden="true" style="color:{t["mut"]};flex:none"><path d="M9 6l6 6-6 6" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"></path></svg>'
def nav(L):
    s=open(P+f"F5-1-Limits{L}.dc.html").read(); i=s.index('<nav class="tabs"'); return s[i:s.index('</nav>',i)+6]
def seg(t,sel):
    return '<div class="seg pin" role="tablist" aria-label="Budget views">'+''.join(f'<a role="tab" href="#" aria-selected="{"true" if x==sel else "false"}">{x}</a>' for x in ["Spending","Plan","Insights"])+'</div>'
def hdr(t,L,right=True):
    return f'<div class="hd"><a class="bk" href="#" aria-label="Back">←</a><h1 class="t grow">Budget</h1><a class="ib" href="#" aria-label="Search" style="color:{t["mut"]}"><svg viewBox="0 0 24 24" width="22" height="22" fill="none" aria-hidden="true"><circle cx="11" cy="11" r="6.5" stroke="currentColor" stroke-width="1.8"></circle><path d="M16 16l4.5 4.5" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"></path></svg></a><button class="mo" type="button">Dec 2026 <svg viewBox="0 0 24 24" width="12" height="12" fill="none" aria-hidden="true"><path d="M6 9l6 6 6-6" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"></path></svg></button></div>'
def qbar(t,pct,col):
    g=''.join(f'<b style="position:absolute;top:0;bottom:0;left:{p}%;width:2px;background:{t["bg"]}"></b>' for p in (25,50,75))
    return f'<span aria-hidden="true" style="position:relative;display:block;height:5px;background:{t["trk"]};border-radius:4px;margin:4px 0"><i style="position:absolute;left:0;top:0;bottom:0;width:{min(pct,100)}%;background:{col};border-radius:4px"></i>{g}</span>'
def lrow(t,name,sp,lm,pct,col,meta):
    ac=f' style="color:{col}"' if col!=t["fill"] else ""
    return f'<a class="rw col" href="#"><span style="display:flex;align-items:baseline;gap:10px"><span class="grow">{name}</span><span class="amt mn"{ac}>{sp}<span style="color:{t["lim"]}"> / {lm}</span></span><span class="pct" style="width:auto;{"color:"+col+";font-weight:500" if col!=t["fill"] else ""}">{pct}%</span></span>{qbar(t,pct,col)}<span class="meta">{meta}</span></a>'
def share(t,name,amt,pct):
    return f'<a class="rw col" href="#"><span style="display:flex;align-items:baseline;gap:10px"><span class="grow">{name}</span><span class="amt mn">{amt}</span><span class="pct">{pct}%</span></span><span class="bar" aria-hidden="true"><i style="width:{pct}%"></i></span></a>'
def row2(t,a,b,right):
    return f'<a class="rw" href="#" style="align-items:center"><span class="grow">{a}<span class="meta" style="display:block">{b}</span></span><span class="amt mn">{right}</span>{chev(t)}</a>'
def sec(h,n="",top=16):
    return f'<div class="sec" style="padding-top:{top}px"><h2 class="grow">{h}</h2><span class="meta">{n}</span></div>'
def need(t,name,why,col):
    return f'<a class="rw" href="#" style="align-items:center"><span aria-hidden="true" style="flex:none;width:8px;height:8px;border-radius:50%;background:{col}"></span><span class="grow">{name}<span class="meta" style="display:block">{why}</span></span>{chev(t)}</a>'
def day(t,h,tot,rows):
    r=''.join(f'<div class="e2"><div class="e2in"><span class="grow" style="min-width:0"><span class="en">{a}</span><span class="meta" style="display:block">{b}</span></span><span class="amt mn">{c}</span></div></div>' for a,b,c in rows)
    return f'<div class="dh"><span class="grow">{h}</span><span class="mn">{tot}</span></div>{r}'
def fab(t,L): return f'<a class="fab" href="S4-Add-One-Tap{L}.dc.html" style="bottom:68px"><span aria-hidden="true" style="font-size:19px;line-height:1">+</span>Add expense</a>'
def screens(L,t):
    out={}
    topblock=f'<div class="pad" style="padding-top:4px"><div style="font-size:14px;color:{t["mut"]}">Spent this month</div><div class="mn" style="font-size:30px;font-weight:500;line-height:1.1;margin-top:2px">₹20,100<span style="font-size:20px;color:{t["lim"]}"> / ₹60,000</span></div><div style="font-size:14px;color:{t["mut"]};margin-top:6px">₹39,900 left · <span class="mn">₹3,069</span> a day for 13 days</div><div style="position:relative;height:10px;background:{t["trk"]};border-radius:4px;margin-top:14px"><span style="position:absolute;left:0;top:0;bottom:0;width:33.5%;background:{t["fill"]};border-radius:4px"></span><span style="position:absolute;top:-4px;bottom:-4px;left:58%;width:2px;background:{t["ink"]}"></span></div></div>'
    # S1 Spending
    out["S1-Spending"]=("Spending",hdr(t,L)+seg(t,"Spending")+f'<div style="height:6px"></div>'+topblock+sec("Needs a look","2",20)+need(t,"Food is over its limit","₹8,100 of ₹8,000",t["red"])+need(t,"Tata Neo bill due 5 Jan","₹9,000 so far · reminder 2 Jan",t["amb"])+f'<div class="scroll">{day(t,"Today","₹10,200",[("Nykaa","Shopping · Credit card · Tata Neo","₹9,000"),("Blinkit","Groceries · UPI · HDFC 4412","₹1,200")])}{day(t,"Yesterday","₹2,600",[("Swiggy","Food · UPI · HDFC 4412","₹2,600")])}</div>'+fab(t,L)+nav(L))
    # S2 Plan
    out["S2-Plan"]=("Plan",hdr(t,L)+seg(t,"Plan")+topblock+sec("Categories with a limit","3",20)+lrow(t,"Food","₹8,100","₹8,000",101,t["red"],"Over its ₹8,000 limit by ₹100")+lrow(t,"Shopping","₹9,000","₹10,000",90,t["amb"],"₹1,000 left")+row2(t,"4 categories have no limit","Set ₹2,000 for Transport and more","Set")+sec("Upcoming bills","2",14)+row2(t,"Tata Neo","Due 5 Jan · reminder 2 Jan","₹9,000")+row2(t,"Amazon Pay","Due 20 Jan · reminder 17 Jan","₹2,800")+sec("Every month","5",14)+row2(t,"Rent, EMIs, subscriptions","₹36,400 planned this month","See all")+fab(t,L)+nav(L))
    # S3 Insights
    pills=''.join(f'<a role="tab" href="#" aria-selected="{"true" if x=="Category" else "false"}">{x}</a>' for x in ["Category","Day","Paid with","Biggest","All entries"])
    out["S3-Insights"]=("Insights",hdr(t,L)+seg(t,"Insights")+f'<div class="pad" style="padding-top:10px"><input class="inp" type="text" placeholder="Search entries, amounts, notes" aria-label="Search entries" style="min-height:44px"></div>'+topblock.replace('Spent this month','December so far')+f'<div class="seg pin" role="tablist" aria-label="Jump to a section" style="margin-top:12px">{pills}</div>'+sec("Category","",6)+share(t,"Shopping","₹9,000",45)+share(t,"Food","₹8,100",40)+sec("Paid with","Manage",14)+row2(t,"Credit cards","2 cards","₹11,800")+row2(t,"Bank account and UPI","1 account","₹6,300")+row2(t,"Cash","6 entries","₹2,000")+fab(t,L)+nav(L))
    # S4 Add expense, one tap
    chips=lambda items,sel:'<div class="chips scr">'+''.join(f'<button class="chip" type="button" aria-pressed="{"true" if x==sel else "false"}">{x}</button>' for x in items)+'</div>'
    out["S4-Add-One-Tap"]=("Add expense, the quick way",f'<div class="hd"><a class="bk" href="#" aria-label="Back">←</a><h1 class="t grow">Add expense</h1></div><div class="pad" style="padding-top:2px"><label class="meta" for="a">Amount <span class="req" aria-hidden="true">*</span></label><input class="inp big mn" id="a" value="450" style="margin-top:4px"></div><div class="pgrp"><div class="pglbl"><span class="grow">Category <span class="req" aria-hidden="true">*</span></span><span class="meta">Suggested: Food, from “Swiggy”</span></div>{chips(["Food","Groceries","Transport","Shopping","Bills","Health"],"Food")}</div><div class="pad" style="padding-top:12px"><label class="meta" for="n">Note</label><input class="inp" id="n" value="Swiggy" style="margin-top:4px"></div><a class="rw" href="#" style="align-items:center;margin-top:16px;border-top:1px solid {t["line"]};border-bottom:1px solid {t["line"]}"><span class="grow">Today · UPI · HDFC 4412 · once<span class="meta" style="display:block">Same as your last entry. Tap to change.</span></span><span style="color:{t["acc"]};font-weight:600;font-size:14px">Change</span></a><div style="flex:1"></div><div class="pad" style="padding-top:12px;padding-bottom:16px;border-top:1px solid {t["line"]}"><a class="btn" href="#">Add expense</a></div>')
    return out
src={L:open(P+f"F5-1-Limits{L}.dc.html").read() for L in T}
for L,t in T.items():
    head=src[L][:src[L].index('<div class="ph"')]; tail=src[L][src[L].index('</x-dc>'):]
    head=re.sub(r"\.ph\{width:390px;height:\d+px",".ph{width:390px;height:960px",head,1)
    css=f".dh{{display:flex;align-items:baseline;gap:9px;margin-top:6px;padding:8px 18px;font-size:13px;font-weight:600;color:{t['ink']};background:{t['surf']};border-top:1px solid {t['line']};border-bottom:1px solid {t['line']}}}\n.dh .mn{{font-weight:500;font-size:12px}}\n.e2{{position:relative}}\n.e2+.e2::before{{content:'';position:absolute;left:18px;right:0;top:0;border-top:1px solid {t['line']}}}\n.e2in{{display:flex;align-items:center;gap:10px;padding:10px 18px}}\n.en{{font-size:15px;line-height:1.3}}\n.req{{color:{t['red']};font-weight:600}}\n.chips.scr{{flex-wrap:nowrap;overflow-x:auto;margin:0 -18px;padding:0 18px 4px;scrollbar-width:none}}\n.chips.scr .chip{{flex:none;white-space:nowrap}}\n</style>"
    if ".e2in{" not in head: head=head.replace("</style>",css,1)
    for name,(title,body) in screens(L,t).items():
        h=re.sub(r"<title>.*?</title>",f"<title>{title}{' · light' if L else ''}</title>",head)
        fn=f"{name}{L}.dc.html"; open(P+fn,"w").write(h+f'<div class="ph">{body}</div>\n'+tail); shutil.copy(P+fn,D+fn); print(fn)

ROWS=[("Home","Spending tab","Same list; limit, left and daily amount stay on top"),
("Notifications (bell)","Needs a look, top of Spending","Over-limit and bill-due items show inline; no separate page to visit"),
("Summary","Insights tab","Category, Day, Paid with, Biggest as before"),
("Day sheet, Entry sheet, Category detail","Insights tab, tap a row","Unchanged"),
("All entries, Search, Filters, Paid-with search boards","Insights tab: one search box and filter pills","Search by text, amount, category, card, UPI, credit card"),
("Limits","Plan tab","Overall and category limits, filters and Set suggestions move into one page"),
("Paid with","Insights tab, Paid with section","Groups by credit cards, bank and UPI, cash; Manage stays"),
("Cards and accounts, Add a card, bill screens","Insights, Paid with, Manage; and Plan, Upcoming bills","Add, mark paid and reminders unchanged"),
("Every month (repeating bills)","Plan tab, Every month section","Add, pause, stop unchanged"),
("Add expense","Add expense, quick way","Amount and category first; day, paid with, repeat in one summary row"),
("Month menu","Month button","Month only; Limits, Every month, Cards live in Plan and Insights"),
("Repair, undo, themes, bank messages","Unchanged","No change")]
tr=''.join(f'<tr><td>{a}</td><td>{b}</td><td>{c}</td></tr>' for a,b,c in ROWS)
for L,t in T.items():
    head=src[L][:src[L].index('<div class="ph"')]; tail=src[L][src[L].index('</x-dc>'):]
    head=head.replace("</style>",f"table.mp{{border-collapse:collapse;width:100%;font-size:15px}}table.mp th{{text-align:left;font-size:13px;color:{t['mut']};font-weight:500;padding:8px 14px}}table.mp td{{padding:12px 14px;border-top:1px solid {t['line']};vertical-align:top}}table.mp td:first-child{{font-weight:600;width:28%}}\n</style>",1)
    head=re.sub(r"\.ph\{width:390px;height:\d+px",".ph{width:1000px;height:760px",head,1)
    h=re.sub(r"<title>.*?</title>","<title>Where everything went"+(" · light" if L else "")+"</title>",head)
    body=f'<div class="ph"><div class="hd"><h1 class="t grow">Where everything went</h1></div><div class="pad"><p class="lbl" style="margin:0 0 8px">Nothing was removed. Each screen has one new home.</p><table class="mp"><tr><th>Before</th><th>Now</th><th>What changes</th></tr>{tr}</table></div></div>\n'
    fn=f"S5-Where-Everything-Went{L}.dc.html"; open(P+fn,"w").write(h+body+tail); shutil.copy(P+fn,D+fn); print(fn)

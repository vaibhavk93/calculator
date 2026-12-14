import re,shutil,json
src=open("../gen_msgs.py").read(); exec(src[:src.index("def screens")])
I.update(tick='<path d="m5 12 5 5 9-10"/>',list_='<path d="M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01"/>',trash='<path d="M3 6h18"/><path d="M8 6V4h8v2"/><path d="M6 6l1 14h10l1-14"/><path d="M10 11v5M14 11v5"/>',clock='<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',moon='<path d="M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5z"/>',shield='<path d="M12 3l8 3v6c0 4.5-3.2 8-8 9-4.8-1-8-4.5-8-9V6z"/><path d="m9 12 2 2 4-4"/>',upload='<path d="M12 16V4"/><path d="m7 9 5-5 5 5"/><path d="M5 21h14"/>',download='<path d="M12 4v12"/><path d="m7 11 5 5 5-5"/><path d="M5 21h14"/>',file='<path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z"/><path d="M14 3v5h5"/>',eye='<path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',trend='<path d="m3 17 6-6 4 4 8-8"/><path d="M17 7h4v4"/>',pause='<rect x="6" y="4" width="4" height="16"/><rect x="14" y="4" width="4" height="16"/>',bell='<path d="M6 9.5a6 6 0 0 1 12 0c0 5.5 2 6.5 2 6.5H4s2-1 2-6.5Z"/><path d="M10 19.5a2 2 0 0 0 4 0"/>',save='<path d="M12 3v12"/><path d="m7 10 5 5 5-5"/><path d="M5 21h14"/>',gear='<circle cx="12" cy="12" r="3"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3"/>',msg='<path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/>')
def screens(L,t):
    o={}
    LN=t["line"];SF=t["surf"];MU=t["mut"];AC=t["acc"];FL=t["fill"];INK=t["ink"]
    warn="#F2B966" if L=="" else "#6B4200"; red="#EA6660" if L=="" else "#C52B30"
    chev=f'<svg viewBox="0 0 24 24" width="14" height="14" fill="none" aria-hidden="true" style="color:{MU};flex:none"><path d="M9 6l6 6-6 6" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>'
    def sec(h,d="",first=False,right=""):
        return f'<div style="padding:{14 if first else 22}px 18px 6px"><div style="display:flex;align-items:baseline;gap:8px"><h2 style="margin:0;font-size:16px;font-weight:600" class="grow">{h}</h2>{right}</div>'+(f'<p class="meta" style="margin:3px 0 0;font-size:12.5px;line-height:1.4">{d}</p>' if d else '')+'</div>'
    def row(n,m,r="",go=False,dot=None,danger=False):
        d=f'<span style="flex:none;width:10px;height:10px;border-radius:50%;background:{dot}"></span>' if dot else ''
        return f'<div style="display:flex;align-items:center;gap:12px;padding:{11 if m else 7}px 18px;min-height:{52 if m else 40}px">{d}<span class="grow" style="min-width:0"><span style="display:block;{"color:"+red if danger else ""}">{n}</span>'+(f'<span class="meta" style="display:block">{m}</span>' if m else '')+f'</span><span class="mn" style="font-size:15px">{r}</span>{chev if go else ""}</div>'
    def field(lbl,val,hint="",req=True,mono=False):
        star=("<span style='color:%s'>*</span>"%red) if req else ""
        h=('<div class="meta" style="margin-top:4px;font-size:12px">%s</div>'%hint) if hint else ''
        return '<div class="pad" style="padding-top:12px"><label class="meta">%s %s</label><div class="inp %s" style="margin-top:4px;display:flex;align-items:center;color:%s">%s</div>%s</div>'%(lbl,star,"mn" if mono else "",INK if val else MU,val or "Choose",h)
    def chips(items,sel):
        return '<div style="display:flex;gap:6px;flex-wrap:wrap">'+''.join(f'<span class="chip" style="min-height:38px;pointer-events:none;{("border-color:"+FL+";border-width:2px;color:"+INK+";background:"+SF+";font-weight:500") if x==sel else ""}">{x}</span>' for x in items)+'</div>'
    def tog(on):
        track=f'width:52px;height:32px;border-radius:16px;position:relative;flex:none;box-sizing:border-box;border:2px solid {FL if on else MU};background:{FL if on else "transparent"}'
        thumb=(f'<i style="position:absolute;right:3px;top:3px;width:22px;height:22px;border-radius:50%;background:#fff;display:flex;align-items:center;justify-content:center;color:{FL}">{ic("tick",14)}</i>' if on else f'<i style="position:absolute;left:5px;top:5px;width:18px;height:18px;border-radius:50%;background:{MU}"></i>')
        return f'<span style="display:flex;align-items:center;gap:8px;flex:none;min-height:44px"><span role="switch" aria-checked="{"true" if on else "false"}" style="{track}">{thumb}</span></span>'
    def trow(n,m,on): return f'<div style="display:flex;align-items:center;gap:12px;padding:11px 18px;min-height:56px"><span class="grow" style="min-width:0"><span style="display:block">{n}</span><span class="meta" style="display:block">{m}</span></span>{tog(on)}</div>'
    btn=lambda x,s="btn":f'<a class="{s}" href="#">{x}</a>'
    HOME=f"F3-1-Home-Settled{L}.dc.html"
    # F10-1 net worth
    seg=f'<div style="display:flex;margin:4px 18px 0;border:1px solid {MU};border-radius:10px;overflow:hidden"><span style="flex:1;text-align:center;min-height:40px;line-height:40px;font-size:13px;color:{MU}">Spending</span><span style="flex:1;text-align:center;min-height:40px;line-height:40px;font-size:13px;font-weight:600;background:{SF};color:{INK}">Net worth</span></div>'
    hero=f'<div class="pad" style="padding-top:16px"><div class="meta">Net worth</div><div class="mn" style="font-size:36px;font-weight:500;line-height:1.1;margin-top:2px">₹18,42,000</div><div class="meta" style="margin-top:6px">You own ₹21,90,000 · You owe ₹3,48,000</div><div class="meta" style="margin-top:2px">Includes values from 2 Oct</div></div>'
    bars=''.join(f'<span style="flex:1;display:flex;flex-direction:column;align-items:center;gap:4px"><span style="width:100%;height:{h}px;background:{FL};border-radius:3px 3px 0 0;margin-top:auto"></span><span class="meta" style="font-size:11px">{m}</span></span>' for h,m in ((34,"Jul"),(40,"Aug"),(46,"Sep"),(48,"Oct"),(54,"Nov"),(60,"Dec")))
    body=(seg+hero+sec("Split by kind","")+row("Mutual funds","","₹9,40,000",dot=FL)+row("EPF","","₹4,25,000",dot=AC)+row("Loans","","−₹3,10,000",dot=warn)
      +sec("Last 6 months")+f'<div class="pad" style="display:flex;align-items:flex-end;gap:10px;height:84px;padding-top:6px">{bars}</div>'+sec("Holdings","Tap one to update its value")+row("HDFC Savings","Bank account · updated 2 Oct","₹2,10,000",go=True))
    eye2='<span style="min-width:44px;min-height:44px;display:flex;align-items:center;justify-content:center;color:%s" aria-label="Hide amounts">%s</span>'%(MU,ic("eye",22))
    def nwpage(bd):
        pg=page("Net worth",bd,btn("Add to portfolio","btn2"),"F10-1e-Home-Net-Worth-Icon%s.dc.html"%L,t)
        return pg.replace('<h1 class="t grow">Net worth</h1>','<h1 class="t grow">Net worth</h1>'+eye2,1)
    o["F10-1-Net-Worth"]=("Net worth, a page with Back",nwpage(body.replace(seg,"",1)))
    # F10-2 add holding
    b=field("Name","Mirae Asset Fund","")+field("Kind","","I own this: bank, deposits, stocks, funds, gold, property. I owe this: loan, card due")+field("Value today, in rupees","₹ 1,20,000","For a loan or card due, the amount you owe",mono=True)+field("As of","13 Dec 2026","The day this value is from")
    o["F10-2-Add-Holding"]=("Add to portfolio",page("Add to portfolio",b,btn("Add"),"F10-1-Net-Worth%s.dc.html"%L,t))
    # F10-3 update
    b=(f'<div class="pad" style="padding-top:4px"><b style="font-size:18px;font-weight:600">HDFC Savings</b><div class="meta">Bank account</div></div>'+field("Value of HDFC Savings, in rupees","₹ 2,10,000","Last value was from 2 Oct",mono=True)+field("As of","13 Dec 2026","This day already has a value. Saving replaces it")+field("Kind","Bank account","",req=False)+field("Name","HDFC Savings","")
       +f'<div class="pad" style="padding-top:18px"><a href="#" style="display:flex;min-height:44px;align-items:center;color:{red};font-size:14px;font-weight:600">Remove this from the portfolio</a></div>')
    o["F10-3-Update-Value"]=("Update value",page("Update value",b,btn("Update"),"F10-1-Net-Worth%s.dc.html"%L,t))
    # F10-4 empty
    big=f'<div style="display:flex;justify-content:center"><span style="width:68px;height:68px;border-radius:50%;background:{SF};border:1px solid {LN};display:flex;align-items:center;justify-content:center;color:{AC}">{ic("trend",32)}</span></div>'
    b=f'<div class="pad" style="padding-top:60px;text-align:center">{big}<h2 style="margin:18px 0 0;font-size:20px;font-weight:600">Nothing listed yet</h2><p class="meta" style="margin:6px auto 0;max-width:30ch;font-size:13px">List what you own and what you owe to see your net worth.</p></div>'
    o["F10-4-Net-Worth-Empty"]=("Net worth, empty",nwpage(b))
    # F10-5..7 bills actions
    act=lambda a,c=INK:f'<span style="flex:1;text-align:center;min-height:44px;line-height:44px;font-size:14px;font-weight:600;color:{c}">{a}</span>'
    def bill(n,m,a,open_=False,paused=False,actions=None,confirm=False):
        top=f'<div style="display:flex;align-items:center;gap:12px;padding:11px 18px;min-height:56px"><span class="grow" style="min-width:0"><span style="display:block">{n}</span><span class="meta" style="display:block">{m}</span></span><span class="mn" style="{"color:"+MU if paused else ""}">{a}</span></div>'
        if confirm: return top+f'<div style="margin:0 18px 8px;padding:12px 0"><div style="font-size:15px;font-weight:600">Stop {n}?</div><div class="meta" style="margin:3px 0 10px">Its reminder and future entries stop. Entries already added stay.</div><div style="display:flex;gap:8px"><a class="btn2" href="#" style="flex:1">Keep it</a><a class="btn2" href="#" style="flex:1;color:{red};border-color:{red}">Stop</a></div></div>'
        if open_: return top+f'<div style="display:flex;margin:0 18px 8px;border-top:1px solid {LN};border-bottom:1px solid {LN}">'+''.join(act(x,red if x=="Stop" else INK) for x in actions)+'</div>'
        return top
    hd=lambda tot,sub:f'<div class="pad" style="padding-top:4px"><div class="meta">Planned this month</div><div class="mn" style="font-size:28px;font-weight:500">{tot}</div><div class="meta">{sub}</div></div>'
    b=hd("₹36,749","5 repeating bills")+sec("Coming up","")+bill("Netflix","28 Dec · Every month","₹649",True,False,["Pause","Edit","Stop"])+bill("House rent","1 Jan · Every month","₹22,000")+bill("HDFC Life","5 Jan · Every year","₹12,100")
    o["F10-5-Bill-Actions"]=("Every month, a bill opened",page("Every month",b,btn("Add repeating bill"),"F7-1-Recurring%s.dc.html"%L,t))
    b=hd("₹36,100","5 repeating bills · 1 paused")+sec("Coming up","")+bill("Netflix","Paused · was due 28 Dec","₹649",True,True,["Resume","Edit","Stop"])+bill("House rent","1 Jan · Every month","₹22,000")+bill("HDFC Life","5 Jan · Every year","₹12,100")
    o["F10-6-Bill-Paused"]=("Every month, a paused bill",page("Every month",b,btn("Add repeating bill"),"F7-1-Recurring%s.dc.html"%L,t))
    b=hd("₹36,749","5 repeating bills")+sec("Coming up","")+bill("Netflix","28 Dec · Every month","₹649",confirm=True)+bill("House rent","1 Jan · Every month","₹22,000")+bill("HDFC Life","5 Jan · Every year","₹12,100")
    o["F10-7-Bill-Stop"]=("Stop a bill, in place",page("Every month",b,btn("Add repeating bill"),"F7-1-Recurring%s.dc.html"%L,t))
    # ---- redesign 2026-12-13: bands + card tiles, as in Cards and accounts and Notifications
    def band(icn,h,cnt=""):
        return f'<div style="display:flex;align-items:center;gap:12px;padding:9px 18px;background:{SF};margin-top:10px"><span style="color:{MU};display:flex">{ic(icn,22)}</span><h2 style="margin:0;font-size:16px;font-weight:600" class="grow">{h}</h2><span class="meta">{cnt}</span></div>'
    def tile(inner,dim=False):
        return f'<div style="margin:10px 18px 0;padding:14px 16px;border:1px solid {LN};border-radius:10px;background:{SF};{"opacity:.72" if dim else ""}">{inner}</div>'
    def tbox(lbl,val):
        return f'<span style="flex:1;min-width:0"><span class="meta" style="display:block;margin-bottom:4px">{lbl}</span><span class="inp mn" style="display:flex;align-items:center;color:{INK}">{val}</span></span>'
    def cardtile(name,sub,facts,tag=""):
        fact=lambda a,b2:f'<span style="flex:1;min-width:0"><span class="meta" style="display:block">{a}</span><span class="mn" style="font-size:17px;font-weight:500">{b2}</span></span>'
        tg=f'<span style="flex:none;font-size:12px;font-weight:600;padding:3px 10px;border:1px solid {MU};border-radius:12px;color:{MU}">{tag}</span>' if tag else ''
        return (f'<div style="margin:6px 18px 0;padding:16px;border:1px solid {LN};border-radius:10px;background:{SF}"><div style="display:flex;align-items:center;gap:12px"><span style="flex:none;width:48px;height:48px;border-radius:12px;background:{t["bg"]};border:1px solid {LN};display:flex;align-items:center;justify-content:center;color:{MU}">{ic("card",24)}</span><span style="flex:1;min-width:0"><b style="display:block;font-size:19px;font-weight:600">{name}</b><span class="meta" style="display:block">{sub}</span></span>{tg}</div>'
                f'<div style="display:flex;gap:10px;margin-top:16px;padding-top:14px;border-top:1px solid {LN}">'+''.join(fact(a,b2) for a,b2 in facts)+'</div></div>')
    def deltile(h="Delete card or account",m="",to="F10-8f-Delete-Card%s.dc.html"%L):
        return f'<a href="{to}" style="display:flex;align-items:center;justify-content:center;gap:8px;min-height:44px;margin:14px 18px 0;color:{red};font-size:14px;font-weight:600;text-decoration:none"><span style="display:flex">{ic("trash",18)}</span>{h}</a>'
    # Card page: the hub. Edit, Close and Delete live here; Edit card is only the fields
    def inr(n):
        s=str(int(n)); h=s[-3:]; r=s[:-3]
        while r: h=r[-2:]+','+h; r=r[:-2]
        return h
    def lrow(t_,m_,r_=""):
        return f'<div style="display:flex;align-items:center;gap:12px;margin:10px 18px 0;padding:13px 16px;border:1px solid {LN};border-radius:10px;background:{SF}"><span class="grow" style="min-width:0"><b style="display:block;font-weight:600">{t_}</b><span class="meta" style="display:block">{m_}</span></span><span class="mn" style="font-size:14px">{r_}</span>{chev}</div>'
    def credtile(name,sub,owed,limit,due,days,cycle,remind):
        pct=0 if owed==0 else max(2,round(owed*100/limit))
        avail=limit-owed
        bar=f'<div style="height:6px;border-radius:3px;background:{t["trk"]};margin-top:12px;overflow:hidden"><i style="display:block;height:100%;width:{pct}%;background:{FL}"></i></div>'
        return (f'<div style="margin:6px 18px 0;padding:16px;border:1px solid {LN};border-radius:10px;background:{SF}">'
          f'<div style="display:flex;align-items:center;gap:12px"><span style="flex:none;width:44px;height:44px;border-radius:12px;background:{t["bg"]};border:1px solid {LN};display:flex;align-items:center;justify-content:center;color:{MU}">{ic("card",22)}</span><span class="grow" style="min-width:0"><b style="display:block;font-size:18px;font-weight:600">{name}</b><span class="meta" style="display:block">{sub}</span></span></div>'
          f'<div style="display:flex;gap:10px;margin-top:16px;padding-top:14px;border-top:1px solid {LN}"><span style="flex:1;min-width:0"><span class="meta" style="display:block">Owed</span><span class="mn" style="font-size:24px;font-weight:500">₹{inr(owed)}</span></span><span style="flex:1;min-width:0;text-align:right"><span class="meta" style="display:block">Bill due</span><span class="mn" style="font-size:17px;font-weight:500">{due}</span><span class="meta" style="display:block">{days}</span></span></div>'
          +bar+f'<div class="meta" style="margin-top:6px;display:flex"><span class="grow">₹{inr(owed)} of ₹{inr(limit)} used</span><span>₹{inr(avail)} free</span></div>'
          f'<div class="meta" style="margin-top:12px;padding-top:10px;border-top:1px solid {LN}">{cycle} · {remind}</div></div>')
    def cardpage(name,sub,owed,entries,due):
        ok=(owed==0)
        if ok: ct=credtile(name,sub,0,50000,"Nothing due","Paid in full","Statement on the 12th","Reminder 3 days before")
        else: ct=credtile(name,sub,owed,150000,due,"in 22 days","Statement on the 2nd","Reminder 3 days before")
        if ok: kp=row("Spent this cycle","Cycle closes 12 Jan","₹0")+row("Last payment","12 Nov · paid in full","₹3,100")
        else: kp=row("Spent this cycle","Cycle closes 2 Jan","₹6,400")+row("Last payment","5 Dec · part paid, rest still owed","₹5,000")+row("Recurring on this card","Netflix · every month, next 28 Dec","₹649")+row("Most spent on","Shopping this month","₹3,200")
        kp=band("clock","Key points")+kp
        rows=lrow("See entries","This card's spending","%d"%entries)
        bill='' if ok else lrow("Bill and payments","Mark paid or part paid")
        editrow=lrow("Edit details","Name, bank, limit, bill days, reminder")
        closer=tile(f'<div style="display:flex;align-items:center;gap:12px"><span class="grow" style="min-width:0"><b style="display:block;font-weight:600">Close this card</b><span class="meta" style="display:block">'+("Nothing owed. It will stop showing when you add an entry" if ok else f"Pay the ₹{owed:,} bill first. A card can be closed only at ₹0")+'</span></span>'+(chev if ok else f'<span class="mn" style="font-size:14px;color:{warn}">₹{owed:,} owed</span>')+'</div>',dim=not ok)
        if ok: closer=closer.replace('<div style="margin:10px 18px 0',f'<a href="F10-8b-Close-Card{L}.dc.html" style="display:block;color:inherit;text-decoration:none"><div style="margin:10px 18px 0',1)+'</a>'
        return ct+bill+kp+rows+editrow+closer+deltile()
    o["F10-8e-Card-Page"]=("Card page, can close",page("Flipkart Axis",cardpage("Flipkart Axis",'Credit card · Axis <span class="mn">••1180</span>',0,23,"None"),"","F6-2-Manage-Methods%s.dc.html"%L,t))
    o["F10-8d-Card-Page-Owed"]=("Card page, cannot close yet",page("HDFC Regalia",cardpage("HDFC Regalia",'Credit card · HDFC <span class="mn">••4412</span>',4000,41,"5 Jan"),"","F6-2-Manage-Methods%s.dc.html"%L,t))
    # Edit card: fields only
    o["F10-8-Edit-Card"]=("Edit a card",page("Edit card",
        f'<div class="pad" style="padding-top:8px"><div class="meta" style="margin-bottom:6px">Type</div>{chips(["Credit card","Debit card","Bank account","Wallet"],"Credit card")}</div>'
        +'<div class="pad" style="padding-top:12px"><label class="meta">Bank <span style="color:'+red+'">*</span></label><div class="inp" style="margin-top:4px;display:flex;align-items:center;gap:8px"><span class="grow">HDFC Bank</span><svg viewBox="0 0 24 24" width="18" height="18" fill="none" aria-hidden="true" style="color:'+MU+'"><path d="M6 9l6 6 6-6" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg></div></div>'
        +field("Name","HDFC Regalia","")+field("Last four digits","4412","Calc keeps only the last four, never a full number",mono=True)
        +f'<div style="display:flex;align-items:center;min-height:52px;padding:0 18px;margin-top:10px"><span class="grow">More details</span><span class="meta">Limit, statement day, due day</span><svg viewBox="0 0 24 24" width="18" height="18" fill="none" aria-hidden="true" style="color:{MU};margin-left:8px"><path d="M6 9l6 6 6-6" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg></div>',btn("Save"),"F10-8d-Card-Page-Owed%s.dc.html"%L,t))
    # F10-8b close: a card, only reachable at balance 0
    b8=(cardtile("Flipkart Axis",'Credit card · Axis <span class="mn">••1180</span>',[("Entries","23"),("Owed","₹0"),("Status","Open")])
        +f'<p class="pad" style="margin:14px 0 0;line-height:1.45">After closing, this card no longer shows when you add an entry. Its 23 past entries stay with it.</p>'
        +f'<p class="meta pad" style="margin:8px 0 0">You can reopen it any time from Cards and accounts.</p>')
    foot8=f'<div style="display:flex;gap:8px"><a class="btn2 grow" href="#" style="color:{red};border-color:{red};width:auto;min-width:max-content">Close card</a><a class="btn grow" href="#" style="width:auto;min-width:max-content">Keep it</a></div>'
    o["F10-8b-Close-Card"]=("Close a card, confirm",page("Close this card?",b8,foot8,"F10-8e-Card-Page%s.dc.html"%L,t))
    # F10-8f delete confirm: show what is at stake, offer the safer way, then Delete / Keep
    def lose(icn,a_,sub,val):
        return f'<div style="display:flex;align-items:center;gap:12px;padding:10px 18px;min-height:56px"><span style="color:{MU};display:flex;flex:none">{ic(icn,22)}</span><span class="grow" style="min-width:0"><span style="display:block">{a_}</span><span class="meta" style="display:block">{sub}</span></span><span class="mn" style="font-size:14px;text-align:right">{val}</span></div>'
    def mini(name,sub,tag=""):
        tg=f'<span style="flex:none;font-size:12px;font-weight:600;padding:3px 10px;border:1px solid {MU};border-radius:12px;color:{MU}">{tag}</span>' if tag else ''
        return f'<div style="margin:6px 18px 0;padding:12px 14px;border:1px solid {LN};border-radius:10px;background:{SF};display:flex;align-items:center;gap:12px"><span style="flex:none;width:40px;height:40px;border-radius:10px;background:{t["bg"]};border:1px solid {LN};display:flex;align-items:center;justify-content:center;color:{MU}">{ic("card",20)}</span><span class="grow" style="min-width:0"><b style="display:block;font-weight:600">{name}</b><span class="meta" style="display:block">{sub}</span></span>{tg}</div>'
    fd=f'<div style="display:flex;gap:8px"><a class="btn2 grow" href="#" style="color:{red};border-color:{red};width:auto;min-width:max-content">Delete card</a><a class="btn grow" href="#" style="width:auto;min-width:max-content">Keep it</a></div>'
    alt=tile(f'<div style="display:flex;align-items:center;gap:12px"><span style="color:{AC};display:flex">{ic("shield",22)}</span><span class="grow" style="min-width:0"><b style="display:block;font-weight:600">Keep your history instead</b><span class="meta" style="display:block">Close the card: all 41 entries and totals stay. You need to pay the ₹4,000 bill first</span></span>{chev}</div>')
    bd=(mini("HDFC Regalia",'Credit card · HDFC <span class="mn">••4412</span>')+sec("You will lose","",False)
        +lose("clock","Bill due 5 Jan","Its reminder stops and it leaves Card bills","₹4,000")
        +lose("trend","Credit limit","The limit and the used figure are removed","₹1,50,000")
        +lose("list_","41 entries","They keep their amounts but lose the card, so Paid with totals change","41")
        +lose("send","1 recurring bill","Netflix is charged to this card and keeps going with no card","Netflix")
        +alt+f'<p class="meta pad" style="margin:12px 0 0;line-height:1.4">You can undo this for 6 seconds. After that it is final.</p>')
    o["F10-8f-Delete-Card"]=("Delete a card, confirm",page("Delete this card?",bd,fd,"F10-8d-Card-Page-Owed%s.dc.html"%L,t))
    bd2=(mini("Flipkart Axis",'Credit card · Axis <span class="mn">••1180</span>',"Closed")+sec("You will lose","",False)
        +lose("clock","No bill due","Nothing is owed, so no reminder is lost","₹0")
        +lose("trend","Credit limit","The limit is removed","₹50,000")
        +lose("list_","23 entries","They keep their amounts but lose the card, so Paid with totals change","23")
        +f'<p class="pad" style="margin:14px 0 0;line-height:1.45">It is already closed and hidden when you add an entry. Delete it only if you do not need its history.</p><p class="meta pad" style="margin:8px 0 0">You can undo this for 6 seconds. After that it is final.</p>')
    o["F10-8g-Delete-Closed-Card"]=("Delete a closed card, confirm",page("Delete this card?",bd2,fd,"F10-8c-Closed-Card%s.dc.html"%L,t))
    # F10-8c closed: unchanged
    def tilebig():
        return cardtile("Flipkart Axis",'Credit card · Axis <span class="mn">••1180</span>',[("Entries","23"),("Owed","₹0"),("Closed on","2 Dec")],"Closed")
    b9=(tilebig()+f'<p class="meta pad" style="margin:12px 0 0;line-height:1.4">Not shown when you add an entry. The 23 past entries keep this card.</p>'
        +deltile(to="F10-8g-Delete-Closed-Card%s.dc.html"%L))
    o["F10-8c-Closed-Card"]=("A closed card",page("Closed card",b9,btn("Reopen card"),"F6-2-Manage-Methods%s.dc.html"%L,t))
    # F10-9 reminders
    b=(band("clock","Reminder time")+row("Bills and Due items ring at","Change it any time","09:00",go=True)
       +band("moon","Quiet hours","On")+trow("Keep reminders quiet","One inside these hours waits until they end",True)
       +f'<div style="display:flex;gap:10px;margin:2px 18px 0">{tbox("From","22:00")}{tbox("Until","07:00")}</div>'
       +band("shield","Reliable reminders","Not checked")+row("If your phone stops background apps","Check four settings so reminders still ring","",go=True))
    o["F10-9-Reminders"]=("Settings, Reminders",page("Reminders",b,btn("Done"),"F10-9a-Settings%s.dc.html"%L,t))
    # F10-10 backup
    b=(band("upload","Back up")+field("Passphrase","","One file with everything, locked with a passphrase")+field("Passphrase again","","If you forget it, the file can't be opened")
       +f'<div class="pad" style="padding-top:12px">{btn("Save backup","btn2")}</div>'
       +band("clock","Weekly backup","On")+trow("Back up every week","Last saved 8 Dec · kept on this phone only",True)
       +band("download","Restore")+row("Choose a backup file","Replaces what is on this phone","",go=True)
       +band("file","Export")+row("Notes and expenses","Choose a date range","",go=True))
    o["F10-10-Backup"]=("Settings, Backup and export",page("Backup and export",b,btn("Done"),"F10-9a-Settings%s.dc.html"%L,t))
    # F10-11 bank messages settings
    b=(band("msg","Capture","On")+trow("Read bank messages","Bank-style senders only, on this phone",True)
       +band("check","When a payment arrives")+f'<div class="pad">{chips(["Review first","Auto-add the confident ones"],"Review first")}<p class="meta" style="margin:8px 0 0;font-size:12.5px">Payments wait in your list. Nothing is added until you approve it.</p></div>'
       +band("ban","Ignored","1")+f'<div style="display:flex;align-items:center;gap:12px;padding:11px 18px;min-height:52px"><span class="grow"><span style="display:block">HDFCBK</span><span class="meta" style="display:block">5 messages skipped</span></span><span style="font-size:13px;font-weight:600;color:{AC}">Stop ignoring</span></div>'
       +band("user","Learned payees","4")+row("Calc picks the category for you","See and change what it learned","",go=True)
       +deltile("Delete captured messages","",to="#"))
    o["F10-11-Bank-Messages-Settings"]=("Settings, Bank messages",page("Bank messages",b,btn("Done"),"F10-9a-Settings%s.dc.html"%L,t))
    # F10-12 money in: the Add expense page with fewer fields, not a new design
    bigamt=f'<div class="pad" style="padding-top:12px"><label class="meta">Amount <span style="color:{red}">*</span></label><div class="inp mn" style="margin-top:4px;display:flex;align-items:center;min-height:56px;font-size:28px;font-weight:500">85,000</div></div>'
    day=f'<div class="pad" style="padding-top:14px"><div class="meta" style="margin-bottom:6px">Which day <span style="color:{red}">*</span></div>{chips(["Today","Yesterday","A date…"],"A date…")}<div class="meta" style="margin-top:6px">1 Dec 2026</div></div>'
    b=(f'<div class="pad" style="padding-top:6px">{chips(["Expense","Money in","Refund"],"Money in")}</div>'+bigamt+day+field("Notes","Salary","",req=False)
       +f'<p class="meta pad" style="margin:12px 0 0;font-size:12.5px;line-height:1.4">Money in has no category or card. It is added to this month, and your totals show it apart from spending.</p>')
    o["F10-12-Money-In"]=("Add money in",page("Add money in",b,btn("Add money in"),HOME,t))
    return o
for L,t in T.items():
    s=open(P+f"F6-3-Add-Card{L}.dc.html").read(); head=s[:s.index('<div class="ph"')]; tail=s[s.index('</x-dc>'):]
    head=head.replace("</style>",f".mono-t{{flex:none;display:flex;align-items:center;justify-content:center;color:{t['ink']}}}\n</style>",1)
    for name,(title,body) in screens(L,t).items():
        if name.startswith(("F10-1-","F10-2-","F10-3-","F10-4-")): continue  # replaced by Flow 11 (gen_f11.py)
        h=re.sub(r"<title>.*?</title>",f"<title>{title}{' · light' if L else ''}</title>",head)
        fn=f"{name}{L}.dc.html"; open(P+fn,"w").write(h+body+"\n"+tail); shutil.copy(P+fn,D+fn)
print("ok")

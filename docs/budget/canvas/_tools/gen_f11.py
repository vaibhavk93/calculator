import re,shutil,json
g=open("../gen_f10.py").read()
exec(open("../gen_msgs.py").read()[:open("../gen_msgs.py").read().index("def screens")])
head=g[g.index("I.update("):g.index("    # F10-1 net worth")]          # I.update + def screens + helpers (indented)
band=g[g.index("    def band("):g.index("    # Card page: the hub")]
I.update(trash='<path d="M3 6h18"/><path d="M8 6V4h8v2"/><path d="M6 6l1 14h10l1-14"/><path d="M10 11v5M14 11v5"/>',landmark='<path d="M3 21h18"/><path d="M5 21V10M9 21V10M15 21V10M19 21V10"/><path d="m2 10 10-6 10 6"/>',home='<path d="m3 11 9-8 9 8"/><path d="M5 10v10h14V10"/>',coins='<circle cx="9" cy="9" r="6"/><path d="M15 6.3A6 6 0 1 1 9.5 14.9"/>',list_='<path d="M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01"/>',plus='<path d="M12 5v14M5 12h14"/>',card='<rect width="20" height="14" x="2" y="5" rx="2"/><path d="M2 10h20"/>')
body='''
    eye2='<span style="min-width:44px;min-height:44px;display:flex;align-items:center;justify-content:center;color:%s" aria-label="Hide amounts">%s</span>'%(MU,ic("eye",22))
    def nwpg(title,bd,foot,back):
        pg=page(title,bd,foot,back,t)
        return pg.replace('<h1 class="t grow">%s</h1>'%title,'<h1 class="t grow">%s</h1>'%title+eye2,1)
    def hrow(n,m,a,old=False,neg=False,hide=False):
        am="•••" if hide else a
        return (f'<a href="F11-5-Holding.dc.html" style="display:flex;align-items:center;gap:12px;padding:10px 18px;min-height:54px;color:inherit;text-decoration:none"><span class="grow" style="min-width:0"><span style="display:block">{n}</span><span class="meta" style="display:block;{"color:"+warn if old else ""}">{m}</span></span><span class="mn" style="font-size:15px">{am}</span>{chev}</a>')
    def kband(icn,h,cnt,tot,hide=False):
        return f'<div style="display:flex;align-items:center;gap:12px;padding:9px 18px;background:{SF};margin-top:10px"><span style="color:{MU};display:flex">{ic(icn,22)}</span><h3 style="margin:0;font-size:15px;font-weight:600" class="grow">{h} <span class="meta" style="font-weight:400">{cnt}</span></h3><span class="mn" style="font-size:14px">{"•••" if hide else tot}</span></div>'
    def main(hide=False,neg=False,toast=False,fresh=False):
        total="−₹1,20,000" if neg else ("₹14,42,000" if toast else "₹18,42,000")
        hero=(f'<div class="pad" style="padding-top:6px"><div class="meta">Net worth</div><div class="mn" style="font-size:36px;font-weight:500;line-height:1.15">{"•••••" if hide else total}</div>'
              +(f'<div class="meta" style="margin-top:4px;color:{warn}">What you owe is more than what you own</div>' if neg else '' if hide else f'<div class="meta" style="margin-top:4px">{"Down ₹3,38,000 since 13 Nov" if toast else "Up ₹62,000 since 13 Nov"}</div>')
              +f'<div class="meta" style="margin-top:2px">{"You own ••• · You owe •••" if hide else ("You own ₹4,80,000 · You owe ₹6,00,000" if neg else ("You own ₹17,90,000 · You owe ₹3,48,000" if toast else "You own ₹21,90,000 · You owe ₹3,48,000"))}</div></div>')
        stale='' if fresh else tile(f'<div style="display:flex;align-items:center;gap:12px"><span style="color:{warn};display:flex">{ic("clock",22)}</span><span class="grow" style="min-width:0"><b style="display:block;font-weight:600">{2 if toast else 3} values are older than 30 days</b><span class="meta" style="display:block">The oldest is from 2 Oct</span></span></div>')
        bars=''.join(f'<span style="flex:1;display:flex;flex-direction:column;align-items:center;gap:4px"><span style="width:100%;height:{h}px;background:{FL};border-radius:3px 3px 0 0;margin-top:auto"></span><span class="meta" style="font-size:11px">{m}</span></span>' for h,m in ((34,"Jul"),(40,"Aug"),(46,"Sep"),(48,"Oct"),(54,"Nov"),(60,"Dec")))
        trend='' if hide else (band("trend","Last 6 months")+f'<div class="pad" style="display:flex;align-items:flex-end;gap:10px;height:76px;padding-top:6px">{bars}</div><div class="meta pad" style="margin-top:4px">Up ₹2,52,000 since July</div>')
        if neg:
            own=kband("landmark","Bank accounts","1","₹4,80,000")+hrow("HDFC Savings","updated 12 Dec","₹4,80,000")
            owe=kband("home","Loans","1","−₹6,00,000")+hrow("Home loan","updated 1 Dec","−₹6,00,000")
        else:
            own=(kband("coins","Mutual funds","1" if toast else "2","₹5,40,000" if toast else "₹9,40,000",hide)+hrow("Axis Bluechip","updated 12 Dec","₹5,40,000",hide=hide)+("" if toast else hrow("Mirae Asset","updated 2 Oct · old","₹4,00,000",True,hide=hide))
                 +kband("landmark","Bank accounts","1","₹2,10,000",hide)+hrow("HDFC Savings","updated 2 Oct · old","₹2,10,000",True,hide=hide))
            owe=kband("home","Loans","1","−₹3,10,000",hide)+hrow("Home loan","updated 1 Dec","−₹3,10,000",hide=hide)
        sections=(sec("What you own","",False)+own+sec("What you owe","",False)+owe)
        foot=btn("Add to portfolio","btn2") if fresh else btn("Update %d old values"%(2 if toast else 3))
        pg=nwpg("Net worth",hero+stale+trend+sections,foot,"F10-1e-Home-Net-Worth-Icon%s.dc.html"%L)
        if toast:
            tt=f'<div style="position:absolute;left:12px;right:12px;bottom:92px;z-index:5;display:flex;align-items:center;position:absolute;overflow:hidden;min-height:48px;padding:0 16px;border-radius:10px;background:{INK};color:{t["bg"]};font-size:14px"><span class="grow">Removed Mirae Asset</span><b style="font-weight:600">Undo</b><i style="position:absolute;left:0;bottom:0;height:3px;width:62%;background:{FL}"></i></div>'
            pg=pg[:pg.rfind("</div>")]+tt+"</div>"
        return pg


    def asof(txt="As of today, 14 Dec 2026"):
        return f'<div class="pad" style="padding-top:12px;display:flex;align-items:center;gap:8px;min-height:44px"><span class="meta grow">{txt}</span><a href="#" style="color:{AC};font-size:13px;font-weight:600;min-height:44px;display:flex;align-items:center;text-decoration:none">Change</a></div>'
    OWN=["Bank account","Fixed or recurring deposit","Stocks","Mutual funds","REITs and InvITs","Bonds","Sovereign gold bonds","Gold","Property","NPS","EPF","PPF","Other"]
    OWE=["Loan","Card due"]
    def kc(items,sel):
        return '<div style="display:flex;gap:6px;flex-wrap:wrap">'+''.join(f'<span class="chip" style="min-height:34px;font-size:13px;padding:0 12px;pointer-events:none;{("border-color:"+FL+";border-width:2px;color:"+INK+";background:"+SF+";font-weight:500") if x==sel else ""}">{x}</span>' for x in items)+'</div>'
    def kinds(sel):
        return f'<div class="pad" style="padding-top:6px"><div class="meta" style="margin-bottom:6px">I own</div>{kc(OWN,sel)}<div class="meta" style="margin:10px 0 6px">I owe</div>{kc(OWE,sel)}</div>'
    o["F11-1-Net-Worth-Empty"]=("Net worth, first visit",nwpg("Net worth",
        f'<div class="pad" style="padding-top:34px;text-align:center"><span style="display:inline-flex;width:68px;height:68px;border-radius:50%;background:{SF};border:1px solid {LN};align-items:center;justify-content:center;color:{AC}">{ic("trend",32)}</span><h2 style="margin:16px 0 0;font-size:20px;font-weight:600">What you own, and what you owe</h2><p class="meta" style="margin:8px auto 0;max-width:32ch;font-size:13px;line-height:1.45">Calc does not connect to your banks. You type one value for each thing and update it when you like. Once a month is enough. Kept on this phone.</p></div>'
        +sec("Start with one","Tap a kind. It opens Add with that kind chosen.")+'<div class="pad">'+chips(["Bank account","Fixed deposit","Stocks","Mutual funds","EPF","Gold","Property","Loan","Card due","Something else"],"")+'</div>',btn("Add your first"),"F10-1e-Home-Net-Worth-Icon%s.dc.html"%L))
    o["F11-2-Add-Holding"]=("Add to portfolio",page("Add to portfolio",
        kinds("Mutual funds")
        +field("Name","Mirae Asset Fund","")+field("Value today, in rupees","₹ 1,20,000","",mono=True)+asof(),btn("Add"),"F11-3-Net-Worth%s.dc.html"%L,t))
    o["F11-2b-Add-Holding-Error"]=("Add to portfolio, errors",page("Add to portfolio",
        kinds("Loan")
        +field("Name","","").replace("Choose","e.g. Mirae Asset Fund").replace('margin-top:4px;display:flex;align-items:center;','margin-top:4px;display:flex;align-items:center;border-color:%s;'%warn,1).replace("</div></div>",f'</div><div class="meta" style="margin-top:4px;color:{warn};font-size:12px">⚠ Give it a name</div></div>',1)
        +field("Amount you owe, in rupees","₹ 0","Leave out interest still to come",mono=True).replace('margin-top:4px;display:flex;align-items:center;','margin-top:4px;display:flex;align-items:center;border-color:%s;'%warn,1).replace('<div class="meta" style="margin-top:4px;font-size:12px">','<div class="meta" style="margin-top:4px;font-size:12px;color:%s">⚠ Enter more than ₹0. '%warn,1)
        +asof(),btn("Add"),"F11-3-Net-Worth%s.dc.html"%L,t))
    o["F11-3-Net-Worth"]=("Net worth",main())
    o["F11-3b-Net-Worth-Hidden"]=("Net worth, amounts hidden",main(hide=True))
    o["F11-3c-Net-Worth-Negative"]=("Net worth, owing more than owning",main(neg=True,fresh=True))
    o["F11-3d-Net-Worth-Removed"]=("Net worth, after Remove",main(toast=True))
    def upd(n,m,v,hint=""):
        return tile(f'<b style="display:block;font-weight:600">{n}</b><span class="meta" style="display:block">{m}</span><div class="inp mn" style="margin-top:8px;display:flex;align-items:center">₹ {v}</div>'+(f'<div class="meta" style="margin-top:4px;font-size:12px">{hint}</div>' if hint else ''))
    o["F11-4-Update-Old-Values"]=("Update old values",page("Update old values",
        f'<div class="pad" style="padding-top:2px"><p class="meta" style="margin:0;line-height:1.45">Change what is different. Leave the rest as it is.</p></div>'+asof("Values as of today, 14 Dec 2026")
        +upd("Mirae Asset","Mutual funds · was ₹4,00,000 on 2 Oct","4,35,000","Up ₹35,000")+upd("HDFC Savings","Bank account · was ₹2,10,000 on 2 Oct","2,10,000","Same as before")+upd("Gold","Gold · was ₹6,15,000 on 8 Oct","6,15,000","Same as before"),
        btn("Save 3 values"),"F11-3-Net-Worth%s.dc.html"%L,t))
    o["F11-5-Holding"]=("One holding, update its value",nwpg("Mirae Asset",
        tile(f'<div style="display:flex;align-items:center;gap:12px"><span style="flex:none;width:44px;height:44px;border-radius:12px;background:{t["bg"]};border:1px solid {LN};display:flex;align-items:center;justify-content:center;color:{MU}">{ic("coins",22)}</span><span class="grow"><span class="meta" style="display:block">Mutual funds</span><span class="mn" style="font-size:22px;font-weight:500">₹4,00,000</span></span></div><div class="meta" style="margin-top:8px;color:{warn}">Updated 2 Oct · older than 30 days</div>')
        +field("New value, in rupees","₹ 4,35,000","Up ₹35,000 from the last value",mono=True)+asof()
        +band("clock","Past values","6")+row("2 Oct","","₹4,00,000")+row("1 Sep","","₹3,80,000")+row("3 Aug","","₹3,60,000")+f'<a href="F11-7-Past-Values{L}.dc.html" style="display:flex;align-items:center;min-height:44px;padding:0 18px;color:{AC};font-size:14px;font-weight:600;text-decoration:none">See all 6</a>'
        +f'<a href="F11-6-Edit-Details{L}.dc.html" style="display:flex;align-items:center;min-height:52px;padding:0 18px;color:inherit;text-decoration:none"><span class="grow">Edit name or kind</span>{chev}</a>'
        +f'<a href="#" style="display:flex;align-items:center;justify-content:center;gap:8px;min-height:44px;margin:14px 18px 0;color:{red};font-size:14px;font-weight:600;text-decoration:none"><span style="display:flex">{ic("trash",18)}</span>Remove from portfolio</a>',btn("Update value"),"F11-3-Net-Worth%s.dc.html"%L))
    # --- remaining cases of the flow
    sv=main(fresh=True)
    for a,b in (("₹18,42,000","₹18,77,000"),("Up ₹62,000 since 13 Nov","Up ₹97,000 since 13 Nov"),("You own ₹21,90,000","You own ₹22,25,000"),("₹9,40,000","₹9,75,000"),("₹4,00,000","₹4,35,000"),("Up ₹2,52,000 since July","Up ₹2,87,000 since July")):
        sv=sv.replace(a,b)
    sv=re.sub(r'<span class="meta" style="display:block;color:[^"]*">updated 2 Oct · old</span>','<span class="meta" style="display:block">updated 14 Dec</span>',sv)
    tt=f'<div style="position:absolute;left:12px;right:12px;bottom:92px;z-index:5;display:flex;align-items:center;overflow:hidden;min-height:48px;padding:0 16px;border-radius:10px;background:{INK};color:{t["bg"]};font-size:14px"><span class="grow">Saved 3 values</span><i style="position:absolute;left:0;bottom:0;height:3px;width:62%;background:{FL}"></i></div>'
    sv=sv[:sv.rfind("</div>")]+tt+"</div>"
    o["F11-3e-Net-Worth-Saved"]=("Net worth, after saving values",sv)
    o["F11-4b-Update-Save-Failed"]=("Update old values, could not save",page("Update old values",
        tile(f'<div style="display:flex;align-items:center;gap:12px"><span style="color:{warn};display:flex">{ic("clock",22)}</span><span class="grow" style="min-width:0"><b style="display:block;font-weight:600">Could not save</b><span class="meta" style="display:block">Your values are unchanged. Try again.</span></span></div>')
        +asof("Values as of today, 14 Dec 2026")
        +upd("Mirae Asset","Mutual funds · was ₹4,00,000 on 2 Oct","4,35,000","Up ₹35,000")
        +tile(f'<b style="display:block;font-weight:600">Gold</b><span class="meta" style="display:block">Gold · was ₹6,15,000 on 8 Oct</span><div class="inp mn" style="margin-top:8px;display:flex;align-items:center;border-color:{warn}"><span style="color:{MU}">₹ </span></div><div class="meta" style="margin-top:4px;font-size:12px;color:{warn}">⚠ Enter an amount, or leave it as it was</div>'),
        btn("Try again"),"F11-3-Net-Worth%s.dc.html"%L,t))
    o["F11-6-Edit-Details"]=("Edit name or kind",page("Edit details",kinds("Mutual funds")+field("Name","Mirae Asset Fund","")+f'<div class="meta pad" style="margin-top:10px;line-height:1.4">Changing the kind moves it between lists. Its past values stay.</div>',btn("Save"),"F11-5-Holding%s.dc.html"%L,t))
    def pv(d,v,cur=False):
        return f'<div style="display:flex;align-items:center;gap:12px;padding:10px 18px;min-height:52px;border-bottom:1px solid {LN}"><span class="grow" style="min-width:0"><span style="display:block">{d}</span>'+(f'<span class="meta" style="display:block">Current value</span>' if cur else '')+f'</span><span class="mn" style="font-size:15px">{v}</span>{chev}</div>'
    o["F11-7-Past-Values"]=("Past values",page("Mirae Asset",
        f'<div class="pad" style="padding-top:2px"><p class="meta" style="margin:0 0 6px;line-height:1.4">Tap a value to correct it or remove it.</p></div>'
        +pv("2 Oct 2026","₹4,00,000",True)+pv("1 Sep 2026","₹3,80,000")+pv("3 Aug 2026","₹3,60,000")+pv("2 Jul 2026","₹3,45,000")+pv("4 Jun 2026","₹3,30,000")+pv("2 May 2026","₹3,10,000"),"","F11-5-Holding%s.dc.html"%L,t))
    return o
'''
exec(head+band+body,globals())
exec(g[g.index("for L,t in T.items():"):g.index("print(\"ok\")")].replace("screens(L,t)","screens(L,t)"),globals())
print("ok")

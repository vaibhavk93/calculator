import re,shutil,json
P="/private/tmp/claude-502/-Users-vaibhavkumawat-Desktop-Personal-Cowork-Calculator/0369fb6b-27c6-4a64-a3fc-2c8bfd41604b/scratchpad/artifact-files/87e3d818-26fa-4833-bda8-9ec790928313/project/"
D="/Users/vaibhavkumawat/Desktop/Personal/Cowork/Calculator/docs/budget/canvas/"
T={"":dict(bg="#081020",surf="#10192A",mut="#999FA8",ink="#F0F5FE",line="#2C3648",acc="#59E4F3",red="#EA6660",amb="#F2B966",lbl="#B8BEC8"),
   "-Light":dict(bg="#FAFCFE",surf="#F0F5FB",mut="#5B6777",ink="#111B28",line="#DADEE5",acc="#045E8C",red="#C52B30",amb="#6B4200",lbl="#4A5666")}
def page(L,title,body,footer,back):
    return f'<div class="ph"><div class="hd"><a class="bk" href="{back}" aria-label="Back">←</a><h1 class="t grow">{title}</h1></div><div style="flex:1;min-height:0;overflow:hidden">{body}</div><div class="pad" style="padding-top:12px;padding-bottom:16px;border-top:1px solid VAR_LINE">{footer}</div></div>'
chips=lambda items,sel:'<div class="chips scr">'+''.join(f'<button class="chip" type="button" aria-pressed="{"true" if x==sel else "false"}">{x}</button>' for x in items)+'</div>'
def grp(l,b): return f'<div class="pgrp"><div class="pglbl"><span class="grow">{l}</span></div>{b}</div>'
def screens(L,t):
    o={}
    # messages
    def prow(n,m,a,cat):
        return f'<div class="rw" style="align-items:center;flex-wrap:wrap"><span class="grow">{n}<span class="meta" style="display:block">{m}</span></span><span class="amt mn">{a}</span><div style="width:100%;display:flex;align-items:center;gap:8px;margin-top:6px"><span class="chip" style="min-height:34px;pointer-events:none">{cat}</span><span class="grow"></span><a class="btn2" href="#" style="min-height:40px;width:auto;padding:0 16px">Skip</a><a class="btn" href="#" style="min-height:40px;width:auto;padding:0 18px">Add</a></div></div>'
    o["F7-5-Add-From-Messages"]=("Add from messages",page(L,"Add from messages",f'<div class="pad" style="padding-top:4px"><p class="lbl" style="margin:0">Reads bank messages on this phone. Nothing is added until you tap Add.</p></div><div class="pad" style="padding-top:12px"><a class="btn2" href="#">Scan messages again</a></div><div class="sec" style="padding-top:18px"><h2 class="grow">Found</h2><span class="meta">3 payments</span></div>{prow("Blinkit","HDFC ••4412 · UPI · today","₹1,200","Groceries")}{prow("Uber","Tata Neo ••4412 · 15 Dec","₹320","Transport")}{prow("BigBasket","ICICI ••9007 · 14 Dec","₹2,100","Groceries")}','<a class="btn" href="#">Add all 3</a>',f"F3-7-Notifications{L}.dc.html"))
    # explainer
    def fact(i,x): return f'<div class="rw" style="align-items:flex-start"><span class="mono-t" aria-hidden="true" style="width:34px;height:34px;border-radius:10px;background:{t["surf"]}">{i}</span><span class="grow" style="font-size:15px">{x}</span></div>'
    ic=lambda b:f'<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">{b}</svg>'
    PH=ic('<rect width="14" height="20" x="5" y="2" rx="2"/><path d="M12 18h.01"/>'); LOCK=ic('<rect width="18" height="11" x="3" y="11" rx="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/>'); HAND=ic('<path d="M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20z"/><path d="m9 12 2 2 4-4"/>')
    o["F7-6-Capture-Explainer"]=("Capture bank messages",page(L,"Capture bank messages",f'<div class="pad" style="padding-top:4px"><p style="margin:0;font-size:17px;line-height:1.35">Android will ask to let Calc read your messages. Here is what that means.</p></div>{fact(PH,"Messages are read on this phone only.")}{fact(LOCK,"The text of a message is never stored.")}{fact(HAND,"Nothing is added until you tap Add on each payment.")}','<a class="btn" href="#">Continue</a><a class="btn2" href="#" style="margin-top:8px">Not now</a>',f"F7-4-SMS-Off{L}.dc.html"))
    o["F7-6b-Capture-Blocked"]=("Capture blocked by Android",page(L,"Capture bank messages",f'<div class="pad" style="padding-top:4px"><p style="margin:0;font-size:17px;line-height:1.35">Android blocked this permission.</p><p class="lbl" style="margin:8px 0 0;font-size:15px">Nothing is read. You can turn it on in Android settings: open Calc, tap Permissions, then Messages.</p></div>','<a class="btn" href="#">Open Android settings</a><a class="btn2" href="#" style="margin-top:8px">Back</a>',f"F7-6-Capture-Explainer{L}.dc.html"))
    # rules
    def rule(w,c): return f'<a class="rw" href="#" style="align-items:center"><span class="grow">When the merchant has “{w}”<span class="meta" style="display:block">Suggest {c}</span></span><svg viewBox="0 0 24 24" width="14" height="14" fill="none" aria-hidden="true" style="color:{t["mut"]};flex:none"><path d="M9 6l6 6-6 6" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"></path></svg></a>'
    chev=f'<svg viewBox="0 0 24 24" width="14" height="14" fill="none" aria-hidden="true" style="color:{t["mut"]};flex:none"><path d="M9 6l6 6-6 6" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"></path></svg>'
    def dots(n,tot=2): return ''.join(f'<i style="display:inline-block;width:7px;height:7px;border-radius:50%;margin-right:3px;background:{t["acc"] if k<n else "transparent"};border:1.5px solid {t["acc"] if k<n else t["mut"]}"></i>' for k in range(tot))
    def lrow(n,m,right,go=True,sub=""):
        return f'<a class="rw" href="#" style="align-items:center;min-height:54px;border-top:1px solid {t["line"]}"><span class="grow"><b style="font-weight:600">{n}</b><span class="meta" style="display:block">{m}</span></span><span style="text-align:right;font-size:12px;line-height:1.3">{right}</span>{chev if go else ""}</a>'
    def sbar(h,n,d): return f'<div style="padding:14px 18px 8px"><div style="display:flex;align-items:baseline;gap:8px"><h2 style="margin:0;font-size:15px;font-weight:600" class="grow">{h}</h2><span class="meta">{n}</span></div><p class="meta" style="margin:3px 0 0;font-size:12.5px;line-height:1.4">{d}</p></div>'
    def pill(x,c=""): return f'<span style="display:inline-block;padding:4px 11px;border:1px solid {t["line"]};border-radius:20px;background:{t["surf"]};font-size:13px;{c}">{x}</span>'
    arrow=f'<svg viewBox="0 0 24 24" width="16" height="16" fill="none" aria-hidden="true" style="color:{t["mut"]}"><path d="M5 12h14M13 6l6 6-6 6" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"></path></svg>'
    hero=f'<div class="pad" style="padding-top:4px"><p style="margin:0;font-size:15px;line-height:1.45">When a bank message arrives, Calc picks the category for you. This page shows how it decides.</p><div style="display:flex;align-items:center;gap:10px;margin-top:12px"><span class="meta">Message says</span>{pill("blinkit","font-family:IBM Plex Mono,monospace")}{arrow}<span class="meta">Calc picks</span>{pill("Groceries")}</div></div>'
    learned=(sbar("Learned from you","4","Calc remembers each category you choose. After you confirm a payee twice, it picks for you. Tap one to change or forget it.")
      +lrow("Blinkit","Groceries",f'<span style="color:{t["acc"]};font-weight:600">Picks for you</span><br>{dots(2)}')
      +lrow("Uber","Transport",f'<span style="color:{t["acc"]};font-weight:600">Picks for you</span><br>{dots(2)}')
      +lrow("BigBasket","Groceries",f'<span style="color:{t["mut"]};font-weight:600">Asks you</span><br>{dots(1)}')
      +lrow("Ramesh K","Lent",f'<span style="color:{t["mut"]};font-weight:600">Asks you</span><br>{dots(1)}'))
    built=sbar("Built in","134","Calc already knows Swiggy, Zomato, Amazon, Uber and 130 more, so most payments need nothing from you.")
    own=(sbar("Shops you set","1","Your choice beats what Calc learned. Use it when Calc keeps getting a shop wrong.")+lrow("Name has “blinkit”","Always Groceries","",True))
    empty=(sbar("Learned from you","0","Calc remembers each category you choose. After you confirm a payee twice, it picks for you.")+f'<div class="pad" style="padding:10px 18px 14px;border-top:1px solid {t["line"]}"><p class="meta" style="margin:0;font-size:13px">Nothing yet. Add a payment from your bank messages and it shows up here.</p></div>')
    foot='<a class="btn2" href="#">Set a category for a shop</a>'
    o["F7-7-Rules"]=("Learned payees",page(L,"Learned payees",hero+learned+built+own,foot,f"F7-3-SMS-Review{L}.dc.html"))
    o["F7-7b-Rules-Empty"]=("Learned payees, empty",page(L,"Learned payees",hero+empty+built,foot,f"F7-3-SMS-Review{L}.dc.html"))
    # category edit
    o["F5-4-Category-Edit"]=("Edit a category",page(L,"Food",f'<div class="pad" style="padding-top:4px"><label class="meta" for="cn">Name <span class="req" aria-hidden="true">*</span></label><input class="inp" id="cn" value="Food" style="margin-top:4px"></div>{grp("Limit",chips(["Every month","This month only"],"Every month"))}<div class="pad" style="padding-top:10px"><label class="meta" for="cl">Rupees</label><input class="inp mn" id="cl" value="8,000" style="margin-top:4px"></div>{grp("Available in",chips(["Every month","Pick months"],"Every month"))}<div class="sec" style="padding-top:18px"><h2 class="grow">Sub-categories</h2><span class="meta">2</span></div><div class="rw" style="align-items:center"><span class="grow">Delivery</span></div><div class="rw" style="align-items:center"><span class="grow">Dining out</span></div><div class="pad" style="padding-top:6px"><a class="chip new" href="#" style="min-height:44px"><span aria-hidden="true">+</span> Sub-category</a></div>','<a class="btn" href="#">Save</a>',f"F5-1-Limits{L}.dc.html"))
    # export
    o["F8-5-Export"]=("Export expenses",page(L,"Export expenses",f'<div class="pad" style="padding-top:4px"><p class="lbl" style="margin:0">One spreadsheet file (CSV) that opens in Excel or Sheets.</p></div>{grp("Which dates",chips(["This month","Last month","This year","Pick dates"],"This month"))}<div class="pad" style="padding-top:14px"><div class="rw" style="padding-left:0;padding-right:0;border-top:1px solid {t["line"]}"><span class="grow">Entries included</span><span class="amt mn">6</span></div></div><p class="meta pad" style="margin:4px 0 0">Saved in Download/Calc on this phone. Nothing leaves your phone by itself.</p>','<a class="btn" href="#">Export CSV</a>',f"F8-1-Edit-Entry{L}.dc.html"))
    return o
src={L:open(P+f"F6-3-Add-Card{L}.dc.html").read() for L in T}
made=[]
for L,t in T.items():
    s=src[L]; head=s[:s.index('<div class="ph"')]; tail=s[s.index('</x-dc>'):]
    head=head.replace("</style>",f".mono-t{{flex:none;display:flex;align-items:center;justify-content:center;color:{t['ink']}}}\n</style>",1)
    for name,(title,body) in screens(L,t).items():
        body=body.replace("VAR_LINE",t["line"])
        h=re.sub(r"<title>.*?</title>",f"<title>{title}{' · light' if L else ''}</title>",head)
        fn=f"{name}{L}.dc.html"; open(P+fn,"w").write(h+body+"\n"+tail); shutil.copy(P+fn,D+fn); made.append(fn)
print(len(made))
json.dump(made,open("/tmp/made.json","w"))

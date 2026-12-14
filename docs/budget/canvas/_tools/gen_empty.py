import re,json,shutil
P="/private/tmp/claude-502/-Users-vaibhavkumawat-Desktop-Personal-Cowork-Calculator/0369fb6b-27c6-4a64-a3fc-2c8bfd41604b/scratchpad/artifact-files/87e3d818-26fa-4833-bda8-9ec790928313/project/"
D="/Users/vaibhavkumawat/Desktop/Personal/Cowork/Calculator/docs/budget/canvas/"
T={"":dict(bg="#081020",surf="#10192A",mut="#999FA8",lim="#8FE5F2",ink="#F0F5FE",acc="#59E4F3",line="#2C3648",ctl="#999FA8"),
   "-Light":dict(bg="#FAFCFE",surf="#F0F5FB",mut="#5B6777",lim="#045E8C",ink="#111B28",acc="#045E8C",line="#DADEE5",ctl="#5B6777")}
I=dict(
 card='<rect width="20" height="14" x="2" y="5" rx="2"/><line x1="2" x2="22" y1="10" y2="10"/><path d="M6 14h2"/>',
 gauge='<path d="m12 14 4-4"/><path d="M3.34 19a10 10 0 1 1 17.32 0"/>',
 receipt='<path d="M4 2v20l2-1 2 1 2-1 2 1 2-1 2 1 2-1 2 1V2l-2 1-2-1-2 1-2-1-2 1-2-1-2 1Z"/><path d="M16 8h-6a2 2 0 1 0 0 4h4a2 2 0 1 1 0 4H8"/><path d="M12 17.5v-11"/>',
 search='<circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/>',
 cal='<path d="M8 2v4M16 2v4"/><rect width="18" height="18" x="3" y="4" rx="2"/><path d="M3 10h18"/>')
chev=lambda t:f'<svg viewBox="0 0 24 24" width="14" height="14" fill="none" aria-hidden="true" style="color:{t["mut"]};flex:none"><path d="M9 6l6 6-6 6" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"></path></svg>'
def badge(t,k):
    return f'<span class="mono-t" aria-hidden="true" style="width:56px;height:56px;border-radius:16px;background:{t["surf"]}"><svg viewBox="0 0 24 24" width="28" height="28" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">{I[k]}</svg></span>'
def block(t,icon,head,text,primary,secondary=None):
    sec=f'<a class="btn2" href="{secondary[1]}" style="margin-top:10px">{secondary[0]}</a>' if secondary else ""
    return f'<div class="pad" style="padding-top:34px">{badge(t,icon)}<h2 style="margin:16px 0 0;font-size:20px;font-weight:600;line-height:1.25">{head}</h2><p class="lbl" style="margin:8px 0 0;font-size:15px;line-height:1.45;max-width:32ch">{text}</p><div style="margin-top:20px"><a class="btn" href="{primary[1]}">{primary[0]}</a>{sec}</div></div>'
def label(t,x): return f'<div class="pad" style="padding-top:26px"><div class="meta" style="font-size:13px;font-weight:600;color:{t["ink"]}">{x}</div></div>'
def chips(items):
    return '<div class="pad" style="padding-top:8px"><div class="chips">'+''.join(f'<a class="chip new" href="{h}" style="min-height:44px;font-size:14px"><span aria-hidden="true">+</span> {x}</a>' for x,h in items)+'</div></div>'
def sugg(name,meta,s): return f'<button class="rw" type="button" style="align-items:center"><span class="grow">{name}<span class="meta" style="display:block">{meta}</span></span><span class="chip new" style="min-height:36px;pointer-events:none">Set {s}</span></button>'
def nav(L):
    s=open(P+f"F5-1-Limits{L}.dc.html").read(); i=s.index('<nav class="tabs"'); return s[i:s.index('</nav>',i)+6]
def board(L,t,title,back,body,header_extra="",tabs=True):
    return f'<div class="ph"><div class="hd"><a class="bk" href="{back}" aria-label="Back">←</a><h1 class="t grow">{title}</h1>{header_extra}</div>{body}<div style="flex:1"></div>{nav(L) if tabs else ""}</div>'
mo=lambda t,x:f'<button class="mo" type="button">{x} <svg viewBox="0 0 24 24" width="12" height="12" fill="none" aria-hidden="true"><path d="M6 9l6 6 6-6" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"></path></svg></button>'
def bodies(L,t):
    out={}
    out["F6-4-No-Methods"]=("Paid with · nothing added",board(L,t,"Paid with",f"F4-1-Summary{L}.dc.html",
      block(t,"card","Every entry this month says cash","Add the cards and accounts you pay with, and each entry can say which one. Then this page shows what each one paid for.",("Add a card or account",f"F6-3-Add-Card{L}.dc.html"))
      +label(t,"Add one in a tap")+chips([("Credit card",f"F6-3-Add-Card{L}.dc.html"),("Debit card",f"F6-3-Add-Card{L}.dc.html"),("UPI",f"F6-3-Add-Card{L}.dc.html"),("Bank account",f"F6-3-Add-Card{L}.dc.html")])
      +f'<div class="pad" style="padding-top:22px"><div class="rw" style="border-top:1px solid {t["line"]};padding-left:0;padding-right:0"><span class="grow">Cash<span class="meta" style="display:block">6 entries so far</span></span><span class="amt mn">₹20,100</span></div></div>'))
    out["F5-2-No-Limits"]=("Limits · none set yet",board(L,t,"Limits",f"F3-1-Home-Settled{L}.dc.html",
      block(t,"gauge","No limits yet","A limit tells you what is left to spend each day. Start with one for the whole month.",("Set ₹55,000 for the month",f"F1-2-Set-Limit{L}.dc.html"),("Choose my own amount",f"F1-2-Set-Limit{L}.dc.html"))
      +f'<p class="meta pad" style="margin:8px 0 0">Based on last month: you spent ₹52,400.</p>'
      +label(t,"Or start with one category")
      +sugg("Food","Usually ₹7,400 a month","₹7,500")+sugg("Shopping","Usually ₹9,100 a month","₹9,500")+sugg("Transport","Usually ₹1,900 a month","₹2,000")
      +'<div class="pad" style="padding-top:8px"><button class="chip new" type="button" style="min-height:44px;font-size:14px"><span aria-hidden="true">+</span> New category with a limit</button></div>',mo(t,"Dec 2026")))
    out["F4-9-Nothing-In-Month"]=("A month with nothing in it",board(L,t,"Summary",f"F3-1-Home-Settled{L}.dc.html",
      block(t,"receipt","Nothing logged in November","Add what you spent that month and it will show up here, with the same charts as this month.",("Add an expense for November",f"F2-2-One-Page{L}.dc.html"),("Back to December",f"F4-1-Summary{L}.dc.html"))
      +label(t,"Or fill it faster")+chips([("Read bank messages",f"F4-1-Summary{L}.dc.html"),("Copy last month's repeating bills",f"F4-1-Summary{L}.dc.html")]),mo(t,"Nov 2026")))
    out["F4-10-Search-No-Match"]=("Search · nothing found",board(L,t,"Search",f"F3-1-Home-Settled{L}.dc.html",
      f'<div class="pad" style="padding-top:6px"><input class="inp" type="text" value="pizza" aria-label="Search entries"></div><div class="pad" style="padding-top:12px"><div class="meta" style="margin-bottom:6px">Narrowed by</div><div class="chips"><button class="chip" type="button" aria-pressed="true">Dec 2026 ✕</button><button class="chip" type="button" aria-pressed="true">Food ✕</button></div></div>'
      +block(t,"search","Nothing matches “pizza”","Try a shorter word, or widen the search. Entries in other months and categories are hidden by the filters above.",("Search all months and categories",f"F4-7-Search{L}.dc.html"),("Add “pizza” as an expense",f"F2-2-One-Page{L}.dc.html"))))
    return out
src={L:open(P+f"F6-3-Add-Card{L}.dc.html").read() for L in T}
css='.mono-t{flex:none;display:flex;align-items:center;justify-content:center;color:%s}\n.mo{flex:none;display:flex;align-items:center;gap:6px;height:36px;margin-left:4px;padding:0 10px;box-sizing:border-box;border:0;background:none;color:%s;font:500 14px/1 "IBM Plex Sans",sans-serif}\n</style>'
for L,t in T.items():
    head=src[L][:src[L].index('<div class="ph"')]; tail=src[L][src[L].index('</x-dc>'):]
    head=head.replace("</style>",css%(t["ink"],t["ink"]),1)
    for name,(title,body) in bodies(L,t).items():
        h=re.sub(r"<title>.*?</title>",f"<title>{title}{' · light' if L else ''}</title>",head)
        fn=f"{name}{L}.dc.html"; open(P+fn,"w").write(h+body+"\n"+tail); shutil.copy(P+fn,D+fn); print(fn)

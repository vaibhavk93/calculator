import json,re,shutil
P="/private/tmp/claude-502/-Users-vaibhavkumawat-Desktop-Personal-Cowork-Calculator/0369fb6b-27c6-4a64-a3fc-2c8bfd41604b/scratchpad/artifact-files/87e3d818-26fa-4833-bda8-9ec790928313/project/"
D="/Users/vaibhavkumawat/Desktop/Personal/Cowork/Calculator/docs/budget/canvas/"
T={"":dict(ink="#F0F5FE",mut="#999FA8",line="#2C3648",surf="#10192A",bg="#081020",acc="#59E4F3",fill="#1F7E91",lbl="#B8BEC8",ctl="#999FA8"),
   "-Light":dict(ink="#111B28",mut="#5B6777",line="#DADEE5",surf="#F0F5FB",bg="#FAFCFE",acc="#045E8C",fill="#045E8C",lbl="#4A5666",ctl="#5B6777")}
chev=lambda t:f'<svg viewBox="0 0 24 24" width="14" height="14" fill="none" aria-hidden="true" style="color:{t["mut"]};flex:none"><path d="M9 6l6 6-6 6" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"></path></svg>'
def ico(body,t,sz=20,box=34):
    return f'<span class="mono-t" aria-hidden="true" style="width:{box}px;height:{box}px;border-radius:10px;background:{t["surf"]}"><svg viewBox="0 0 24 24" width="{sz}" height="{sz}" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">{body}</svg></span>'
BELL='<path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9"/><path d="M10.3 21a1.94 1.94 0 0 0 3.4 0"/>'
CAL='<path d="M8 2v4M16 2v4"/><rect width="18" height="18" x="3" y="4" rx="2"/><path d="M3 10h18"/>'
CHECK='<circle cx="12" cy="12" r="10"/><path d="m9 12 2 2 4-4"/>'
HIST='<path d="M3 12a9 9 0 1 0 3-6.7L3 8"/><path d="M3 3v5h5"/><path d="M12 7v5l4 2"/>'
def band(t,name,icon,mt,right=""):
    return f'<div class="sec" style="background:{t["surf"]};margin-top:{mt}px;padding-top:4px;padding-bottom:4px;align-items:center">{ico(icon,t)}<h2 class="grow">{name}</h2>{right}</div>'
def chips(items,sel,t):
    return '<div class="chips scr">'+''.join(f'<button class="chip" type="button" aria-pressed="{"true" if x==sel else "false"}">{x}</button>' for x in items)+'</div>'
hist=lambda t,rows:''.join(f'<div class="rw" style="align-items:center"><span class="grow">{a}<span class="meta" style="display:block">{b}</span></span><span class="amt mn">{c}</span></div>' for a,b,c in rows)
def screen(t,state,L):
    back=f'<div class="hd"><a class="bk" href="F6-1-Paid-With{L}.dc.html" aria-label="Back">←</a><h1 class="t grow">Tata Neo · HDFC · 4412</h1></div>'
    if state=="open":
        top=f'''<div class="pad" style="padding-top:8px"><div class="meta">Bill due 5 January · in 23 days</div>
<div class="mn" style="font-size:30px;font-weight:500;margin-top:2px">₹9,000</div>
<div class="lbl" style="margin-top:4px">so far this cycle · closes 18 December</div></div>'''
        hrows=[("December","Paid 3 Dec · from HDFC · 4412","₹8,250"),("November","Paid 4 Nov · from HDFC · 4412","₹7,100")]
        rem=f'''{band(t,"Reminder",BELL,22)}
<div class="pad" style="padding-top:8px"><div class="pglbl"><span class="grow">Remind me before the due date</span></div>{chips(["On the day","1 day","3 days","5 days","7 days"],"3 days",t)}
<p class="lbl" style="margin:9px 0 0">Next reminder: 2 January, 9:00. It rings once for each bill, and stops when you mark it paid.</p></div>'''
        foot='<a class="btn" href="F6-6-Mark-Paid%s.dc.html">Mark bill as paid</a>'%L
        snack=""
    else:
        top=f'''<div class="pad" style="padding-top:8px"><div class="meta" style="display:flex;align-items:center;gap:6px"><svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">{CHECK}</svg>Paid on 3 January</div>
<div class="mn" style="font-size:30px;font-weight:500;margin-top:2px">₹9,000</div>
<div class="lbl" style="margin-top:4px">from HDFC · 4412 · next bill closes 18 January, due 5 February</div></div>'''
        hrows=[("December","Paid 3 Jan · from HDFC · 4412","₹9,000"),("November","Paid 3 Dec · from HDFC · 4412","₹8,250"),("October","Paid 4 Nov · from HDFC · 4412","₹7,100")]
        rem=f'''{band(t,"Reminder",BELL,22)}
<div class="pad" style="padding-top:8px"><div class="pglbl"><span class="grow">Remind me before the due date</span></div>{chips(["On the day","1 day","3 days","5 days","7 days"],"3 days",t)}
<p class="lbl" style="margin:9px 0 0">This bill is paid, so no reminder is left for it. The next one rings on 2 February, 9:00.</p></div>'''
        foot='<a class="btn2" href="F6-5-Card-Bill%s.dc.html">Undo, mark as not paid</a>'%L
        snack=''
    hist_html=band(t,"Paid bills",HIST,22,f'<span class="meta">{len(hrows)}</span>')+hist(t,hrows)
    sn=f'<div class="snack" style="position:absolute;left:0;right:0;bottom:84px"><span class="grow">Marked paid · ₹9,000</span><button class="undo" type="button">Undo</button></div>' if state=="paid" else ""
    return f'<div class="ph">{back}{top}{rem}{hist_html}<div style="flex:1 0 20px"></div>{sn}<div class="pad" style="padding-top:12px;padding-bottom:15px">{foot}</div></div>'
def sheet(t,L):
    base=screen(t,"open",L)
    base=base.replace('<a class="btn" href="F6-6-Mark-Paid%s.dc.html">Mark bill as paid</a>'%L,'<a class="btn off" href="#">Mark bill as paid</a>')
    base=base[:-len("</div>")]
    s=f'''<div class="scrim"></div><div class="sht"><div class="hd" style="padding-top:13px"><h1 class="t grow">Mark bill as paid</h1><button class="x" type="button" aria-label="Close">✕</button></div>
<div class="pad" style="padding-top:4px"><label class="meta" for="ap">Amount paid <span class="req" aria-hidden="true">*</span></label><input class="inp big mn" id="ap" inputmode="decimal" value="9,000" aria-required="true" style="margin-top:4px"><p class="lbl" style="margin:6px 0 0">Change it if the bank's bill is a different amount.</p></div>
<div class="pgrp"><div class="pglbl"><span class="grow">Paid on</span></div>{chips(["Today","Yesterday","Pick a date"],"Today",t)}</div>
<div class="pgrp"><div class="pglbl"><span class="grow">Paid from</span></div>{chips(["HDFC · 4412","Cash","Another account"],"HDFC · 4412",t)}</div>
<p class="lbl pad" style="margin:12px 0 0">This is a bill payment, not spending, so your month total does not change.</p>
<div class="pad" style="padding-top:13px"><a class="btn" href="F6-7-Bill-Paid{L}.dc.html">Mark as paid</a></div></div></div>'''
    return base+s
src={L:open(P+f"F6-3-Add-Card{L}.dc.html").read() for L in T}
for L,t in T.items():
    head=src[L][:src[L].index('<div class="ph"')]
    tail=src[L][src[L].index('</x-dc>'):]
    for name,title,body in [("F6-5-Card-Bill","A card's bill",screen(t,"open",L)),("F6-6-Mark-Paid","Mark bill as paid",sheet(t,L)),("F6-7-Bill-Paid","Bill paid",screen(t,"paid",L))]:
        h=re.sub(r"<title>.*?</title>",f"<title>{title}{' · light' if L else ''}</title>",head)
        fn=f"{name}{L}.dc.html"
        open(P+fn,"w").write(h+body+"\n"+tail); shutil.copy(P+fn,D+fn)
print("ok")

import re,shutil,json
src=open("gen_msgs.py").read(); exec(src[:src.index("def screens")])
def screens(L,t):
    LN=t["line"];SF=t["surf"];MU=t["mut"];AC=t["acc"];FL=t["fill"];INK=t["ink"]
    red="#EA6660" if L=="" else "#C52B30"; warn="#F2B966" if L=="" else "#6B4200"
    def sec(h,d="",first=False): return f'<div style="padding:{12 if first else 20}px 18px 6px"><h2 style="margin:0;font-size:16px;font-weight:600">{h}</h2>'+(f'<p class="meta" style="margin:3px 0 0;font-size:12.5px">{d}</p>' if d else '')+'</div>'
    def field(lbl,val,hint="",mono=False):
        star="<span style='color:%s'>*</span>"%red
        h=('<div class="meta" style="margin-top:4px;font-size:12px">%s</div>'%hint) if hint else ''
        return '<div class="pad" style="padding-top:12px"><label class="meta">%s %s</label><div class="inp %s" style="margin-top:4px;display:flex;align-items:center;color:%s">%s</div>%s</div>'%(lbl,star,"mn" if mono else "",INK,val,h)
    def chips(items,sel): return '<div style="display:flex;gap:6px;flex-wrap:wrap">'+''.join(f'<span class="chip" style="min-height:38px;pointer-events:none;{("border-color:"+FL+";border-width:2px;color:"+INK+";background:"+SF+";font-weight:500") if x==sel else ""}">{x}</span>' for x in items)+'</div>'
    def kv(a,b,bold=False,c=None): return f'<div style="display:flex;gap:12px;padding:9px 18px;min-height:44px;align-items:center"><span class="grow" style="{"font-weight:600" if bold else ""}">{a}</span><span class="mn" style="{"font-weight:600;" if bold else ""}{("color:"+c) if c else ""}">{b}</span></div>'
    def toast(x): return f'<div style="margin:12px 18px 12px;min-height:48px;border:1px solid {LN};border-radius:10px;background:{SF};display:flex;align-items:center;gap:10px;padding:0 14px"><span class="grow" style="font-size:14px;font-weight:500">{x}</span><span style="font-size:14px;font-weight:600;color:{AC}">Undo</span></div>'
    btn=lambda x,s="btn":f'<a class="{s}" href="#">{x}</a>'
    head=lambda a,b:f'<div class="pad" style="padding-top:4px"><div class="meta">Tata Neo · HDFC · 4412</div><div style="font-size:18px;font-weight:600;margin-top:2px">{a}</div><div class="meta" style="margin-top:2px">{b}</div></div>'
    o={}
    pm=chips(["Today","Yesterday","Pick a date"],"Today"); pf=chips(["HDFC · 4412","Cash","Another account"],"HDFC · 4412")
    form=lambda amt,hint:field("Amount paid",amt,hint,mono=True)+f'<div class="pad" style="padding-top:12px"><div class="meta" style="margin-bottom:6px">Paid on</div>{pm}</div><div class="pad" style="padding-top:12px"><div class="meta" style="margin-bottom:6px">Paid from</div>{pf}</div>'
    # F6-6b part
    b=head("Bill due 5 January","₹9,000 so far this cycle")+form("₹ 5,000","Edit it if the bank's bill is different.")+sec("After this payment")+kv("Bill","₹9,000")+kv("This payment","₹5,000")+kv("Still owed","₹4,000",True,warn)+f'<p class="meta pad" style="margin:4px 0 0">A bill payment is not spending. The reminder carries on for what is still owed.</p>'
    o["F6-6b-Mark-Paid-Part"]=("Mark paid, part payment",page("Mark bill as paid",b,btn("Mark ₹5,000 as paid"),"F6-5-Card-Bill%s.dc.html"%L,t))
    # F6-6c more
    b=head("Bill due 5 January","₹9,000 so far this cycle")+form("₹ 9,500","Edit it if the bank's bill is different.")+sec("After this payment")+kv("Bill","₹9,000")+kv("This payment","₹9,500")+kv("Credit on the card","₹500",True,AC)+f'<p class="meta pad" style="margin:4px 0 0">The extra ₹500 is a credit and is taken off your next bill.</p>'
    o["F6-6c-Mark-Paid-More"]=("Mark paid, more than the bill",page("Mark bill as paid",b,btn("Mark ₹9,500 as paid"),"F6-5-Card-Bill%s.dc.html"%L,t))
    # F6-7b part paid
    b=head("Part paid · 3 January","₹5,000 paid of ₹9,000")+toast("Marked part paid · ₹5,000")+sec("Still owed")+kv("Due 5 January · in 2 days","₹4,000",True,warn)+sec("Payments on this bill")+kv("3 Jan · from HDFC · 4412","₹5,000")+sec("Reminder")+f'<div class="pad"><span class="meta">Next reminder: 3 January, 9:00. It carries on until the rest is paid.</span></div>'
    o["F6-7b-Bill-Part-Paid"]=("Bill part paid",page("Card bill",b,btn("Pay the rest · ₹4,000")+btn("Undo this payment","btn2").replace('class="btn2"','class="btn2" style="margin-top:8px"'),"F6-5-Card-Bill%s.dc.html"%L,t))
    # F6-7c paid in two
    b=head("Paid in full · 4 January","₹9,000 paid in 2 payments")+toast("Marked paid · ₹4,000")+sec("Still owed")+kv("Nothing","₹0",True)+sec("Payments on this bill")+kv("4 Jan · from HDFC · 4412","₹4,000")+kv("3 Jan · from HDFC · 4412","₹5,000")+sec("Reminder")+f'<div class="pad"><span class="meta">No reminder is left for this bill. Next reminder: 2 February, 9:00.</span></div>'
    o["F6-7c-Bill-Paid-In-Two"]=("Bill paid in two payments",page("Card bill",b,btn("Undo last payment","btn2"),"F6-5-Card-Bill%s.dc.html"%L,t))
    return o
for L,t in T.items():
    s=open(P+f"F6-3-Add-Card{L}.dc.html").read(); head=s[:s.index('<div class="ph"')]; tail=s[s.index('</x-dc>'):]
    head=head.replace("</style>",f".mono-t{{flex:none;display:flex;align-items:center;justify-content:center;color:{t['ink']}}}\n</style>",1)
    for name,(title,body) in screens(L,t).items():
        h=re.sub(r"<title>.*?</title>",f"<title>{title}{' · light' if L else ''}</title>",head)
        fn=f"{name}{L}.dc.html"; open(P+fn,"w").write(h+body+"\n"+tail); shutil.copy(P+fn,D+fn)

import re,shutil,json
src=open("gen_msgs.py").read(); exec(src[:src.index("def screens")])
DOCS=D
PAL={"":dict(sf="#10192A",line="#2C3648",ink="#F0F5FE",mut="#999FA8",acc="#59E4F3"),"-Light":dict(sf="#F0F5FB",line="#DADEE5",ink="#111B28",mut="#5B6777",acc="#045E8C")}
def nudge(p,scale=False):
    ic='<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect width="20" height="14" x="2" y="5" rx="2"/><path d="M2 10h20"/></svg>'
    x='<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg>'
    chev='<svg viewBox="0 0 24 24" width="14" height="14" fill="none" aria-hidden="true" style="color:%s;flex:none"><path d="M9 6l6 6-6 6" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>'%p["mut"]
    st="margin:12px 18px 12px;min-height:56px;border:1px solid %s;border-radius:10px;background:%s;display:flex;align-items:center;gap:10px;padding:0 4px 0 12px;color:%s"%(p["line"],p["sf"],p["ink"])
    return '<div style="%s"><span style="color:%s;flex:none">%s</span><span style="flex:1;min-width:0"><span style="display:block;font-size:14px;font-weight:600">HDFC Regalia bill due in 3 days</span><span style="display:block;font-size:12px;color:%s">₹9,000 · due 5 Jan</span></span>%s<span style="flex:none;min-width:44px;min-height:44px;display:flex;align-items:center;justify-content:center;color:%s" aria-label="Move to notifications">%s</span></div>'%(st,p["acc"],ic,p["mut"],chev,p["mut"],x)
for L,p in PAL.items():
    s=open(DOCS+f"F3-1-Home-Settled{L}.dc.html").read()
    k='<div class="scroll">'; assert k in s
    # F3-15: nudge row
    a=s.replace(k,nudge(p)+k,1); a=re.sub(r"<title>.*?</title>","<title>Home, a bill due in 3 days%s</title>"%(" · light" if L else ""),a,1)
    a=a.replace("F3-7-Notifications.dc.html","F3-7-Notifications.dc.html").replace("F3-7-Notifications-Light.dc.html","F3-7-Notifications-Light.dc.html")
    open(P+f"F3-15-Home-Bill-Nudge{L}.dc.html","w").write(a)
    # F3-16: moved to notifications (animation frame)
    snack='<div class="tw"><div style="position:relative;overflow:hidden;margin:12px 18px 12px;min-height:48px;border:1px solid %s;border-radius:10px;background:%s;display:flex;align-items:center;padding:0 14px;font-size:14px;color:%s"><span style="flex:1">Bill reminder moved to notifications</span><span style="font-weight:600;color:%s;min-height:44px;display:flex;align-items:center">Undo</span><i class="tb"></i></div></div>'%(p["line"],p["sf"],p["ink"],p["acc"])
    ghost='<div style="position:absolute;top:12px;right:62px;width:120px;height:18px;border:1px dashed %s;border-radius:9px;background:%s;opacity:.7;display:flex;align-items:center;padding:0 8px;font-size:9px;color:%s;z-index:5;pointer-events:none">HDFC Regalia · 3 days</div><div style="position:absolute;top:30px;right:50px;font-size:10px;color:%s;z-index:5">flies to the bell</div>'%(p["acc"],p["sf"],p["mut"],p["mut"])
    bg="#081020" if L=="" else "#FAFCFE"; tc="#001E2B" if L=="" else "#FFFFFF"
    badge='<span style="position:absolute;top:6px;right:3px;min-width:16px;height:16px;padding:0 1px;border-radius:9px;background:%s;color:%s;font-size:10px;font-weight:600;display:flex;align-items:center;justify-content:center;border:2px solid %s;box-sizing:content-box">3</span>'%(p["acc"],tc,bg)
    b=s.replace(k,snack+k,1).replace('<i class="dot"></i>',badge,1)
    css='.tw{overflow:hidden;animation:tw 6s ease-out infinite}.tb{position:absolute;left:0;right:0;bottom:0;height:3px;background:%s;transform-origin:left;animation:tb 6s linear infinite}@keyframes tw{0%%{max-height:0;opacity:0}4%%{max-height:72px;opacity:1}50%%{max-height:72px;opacity:1}55%%{max-height:0;opacity:0}100%%{max-height:0;opacity:0}}@keyframes tb{0%%{transform:scaleX(0)}4%%{transform:scaleX(0)}50%%{transform:scaleX(1)}100%%{transform:scaleX(1)}}@media (prefers-reduced-motion:reduce){.tw{animation:none;max-height:72px}.tb{animation:none;transform:scaleX(.5)}}'%p["acc"]
    b=b.replace("</style>",css+"</style>",1)
    b=re.sub(r"<title>.*?</title>","<title>Home, moved to notifications%s</title>"%(" · light" if L else ""),b,1)
    b=b.replace("F3-7-Notifications.dc.html","F3-7-Notifications.dc.html").replace("F3-7-Notifications-Light.dc.html","F3-7-Notifications-Light.dc.html")
    open(P+f"F3-16-Home-Nudge-Moved{L}.dc.html","w").write(b)
# F3-7 notifications, Summary-style rows (owner: name, line, amount, chevron on every row)
def screens(L,t):
    LN=t["line"];SF=t["surf"];MU=t["mut"];AC=t["acc"];INK=t["ink"];TRK=t["trk"]
    red="#EA6660" if L=="" else "#C52B30"; warn="#F2B966" if L=="" else "#6B4200"
    chev=f'<svg viewBox="0 0 24 24" width="14" height="14" fill="none" aria-hidden="true" style="color:{MU};flex:none;align-self:center"><path d="M9 6l6 6-6 6" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>'
    def sec(h,n,first=False): return f'<div class="sec" style="padding-top:{6 if first else 22}px"><h2 class="grow">{h}</h2><span class="meta">{n}</span></div>'
    def row(href,name,amt,meta,c=None):
        col=("color:"+c) if c else ""
        return f'<a class="rw" href="{href}" style="align-items:center"><span class="grow" style="min-width:0"><span style="display:block;{col}">{name}</span><span class="meta" style="display:block;{col}">{meta}</span></span><span class="amt mn" style="{col}">{amt}</span>{chev}</a>'
    b=(sec("Needs a look","2",True)
       +row(f"F4-3-Category-Detail{L}.dc.html","Food","₹8,100","Over its ₹8,000 limit by ₹100",red)
       +row(f"F4-3-Category-Detail{L}.dc.html","Shopping","₹9,000","Close to its ₹10,000 limit · ₹1,000 left",warn)
       +sec("Bills","3")
       +row(f"F6-5-Card-Bill{L}.dc.html","HDFC Regalia","₹9,000","Bill due in 3 days · 5 Jan")
       +row(f"F6-7b-Bill-Part-Paid{L}.dc.html","Amazon Pay","₹4,000","Part paid · due 20 Jan")
       +row(f"F7-1-Recurring{L}.dc.html","Netflix","₹649","Every month · due 28 Dec")
       +sec("Bank messages","1")
       +row(f"F7-5-Add-From-Messages{L}.dc.html","To review","3","3 payments waiting"))
    return {"F3-7-Notifications":("Notifications",page("Notifications",b,"",f"F3-1-Home-Settled{L}.dc.html",t))}
for L,t in T.items():
    s=open(P+f"F6-3-Add-Card{L}.dc.html").read(); head=s[:s.index('<div class="ph"')]; tail=s[s.index('</x-dc>'):]
    head=head.replace("</style>",f".mono-t{{flex:none;display:flex;align-items:center;justify-content:center;color:{t['ink']}}}\n</style>",1)
    for name,(title,body) in screens(L,t).items():
        h=re.sub(r"<title>.*?</title>",f"<title>{title}{' · light' if L else ''}</title>",head)
        fn=f"{name}{L}.dc.html"; open(P+fn,"w").write(h+body+"\n"+tail)
for f in ("F3-15-Home-Bill-Nudge","F3-16-Home-Nudge-Moved","F3-7-Notifications"):
    for L in ("","-Light"): shutil.copy(P+f+L+".dc.html",D+f+L+".dc.html")
print("ok")

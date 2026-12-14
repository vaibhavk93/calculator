import re,shutil
P="/private/tmp/claude-502/-Users-vaibhavkumawat-Desktop-Personal-Cowork-Calculator/0369fb6b-27c6-4a64-a3fc-2c8bfd41604b/scratchpad/artifact-files/87e3d818-26fa-4833-bda8-9ec790928313/project/"
D="/Users/vaibhavkumawat/Desktop/Personal/Cowork/Calculator/docs/budget/canvas/"
T={"":dict(bg="#081020",surf="#10192A",mut="#999FA8",ink="#F0F5FE",line="#2C3648",acc="#59E4F3",fill="#1F7E91",trk="#192334",lbl="#B8BEC8",lim="#8FE5F2"),
   "-Light":dict(bg="#FAFCFE",surf="#F0F5FB",mut="#5B6777",ink="#111B28",line="#DADEE5",acc="#045E8C",fill="#045E8C",trk="#E9EEF5",lbl="#4A5666",lim="#045E8C")}
CHK='<circle cx="12" cy="12" r="10"/><path d="m9 12 2 2 4-4"/>'
ic=lambda b,s=14:'<svg viewBox="0 0 24 24" width="%d" height="%d" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">%s</svg>'%(s,s,b)
def build(L,t):
    LN=t["line"];SF=t["surf"];AC=t["acc"];MU=t["mut"]
    def pill(txt,kind):
        if kind=="landed": st="background:%s;color:%s"%(SF,t["lbl"]); i=ic(CHK,13)
        elif kind=="soon": st="border:1px solid %s;color:%s"%(AC,AC); i=""
        else: st="border:1px dashed %s;color:%s"%(MU,t["lbl"]); i=""
        return '<span style="display:inline-flex;align-items:center;gap:4px;min-height:22px;padding:0 9px;border-radius:11px;font:600 11px \'IBM Plex Sans\',sans-serif;white-space:nowrap;%s">%s%s</span>'%(st,i,txt)
    def row(d,mo,name,meta,amt,pl,extra="",expanded=""):
        return ('<div style="border-top:1px solid %s"><div style="display:flex;align-items:center;gap:12px;padding:12px 18px;min-height:60px"><div style="flex:none;width:40px;text-align:center;line-height:1.1"><div class="mn" style="font-size:20px;font-weight:500">%s</div><div class="meta" style="font-size:11px">%s</div></div><div class="grow"><b style="font-weight:600">%s</b><span class="meta" style="display:block">%s</span>%s</div><div style="text-align:right"><div class="amt mn">%s</div><div style="margin-top:4px">%s</div></div></div>%s</div>')%(LN,d,mo,name,meta,extra,amt,pl,expanded)
    dots=''.join('<i style="display:inline-block;width:12px;height:5px;border-radius:3px;background:%s;margin-right:3px"></i>'%(t["fill"] if k<2 else t["trk"]) for k in range(6))
    emi='<span style="display:block;margin-top:5px">%s<span class="meta" style="margin-left:4px">month 2 of 6</span></span>'%dots
    exp=('<div style="background:%s;padding:4px 18px 14px"><div class="meta" style="margin:6px 0 8px">Every month on the 28th · Amazon Pay card</div><div style="display:flex;gap:8px"><a class="btn2" href="#" style="min-height:44px;flex:1">Pause</a><a class="btn2" href="#" style="min-height:44px;flex:1">Edit</a><a class="btn2" href="#" style="min-height:44px;flex:1;color:%s;border-color:%s">Stop</a></div></div>')%(SF,"#EA6660" if L=="" else "#C52B30","#EA6660" if L=="" else "#C52B30")
    bar='<div style="position:relative;height:10px;background:%s;border-radius:5px;margin-top:14px;overflow:hidden" role="img" aria-label="98 percent of this month\'s planned bills have landed"><span style="position:absolute;left:0;top:0;bottom:0;width:98.3%%;background:%s"></span></div>'%(t["trk"],t["fill"])
    top=('<div class="pad" style="padding-top:4px"><div style="font-size:14px;color:%s">Planned this month</div><div class="mn" style="font-size:30px;font-weight:500;line-height:1.1;margin-top:2px">₹36,749<span style="font-size:18px;color:%s"> · 5 bills</span></div>%s<div style="display:flex;justify-content:space-between;margin-top:8px;font-size:13px;color:%s"><span><span class="mn" style="color:%s">₹36,100</span> landed</span><span><span class="mn" style="color:%s">₹649</span> still to come</span></div><div class="meta" style="margin-top:6px">Plus about ₹2,800 estimated · about ₹4.4 lakh a year</div></div>')%(t["lbl"],t["lim"],bar,t["lbl"],t["ink"],t["ink"])
    sec=lambda h,n:'<div class="sec" style="padding-top:18px;padding-bottom:6px"><h2 class="grow">%s</h2><span class="meta">%s</span></div>'%(h,n)
    body=top+sec("Coming up","2")+row("22","Dec","Electricity","Varies, ₹1,900 to ₹4,200","₹2,800",pill("Estimate","est"))+row("28","Dec","Netflix","Amazon Pay card","₹649",pill("In 15 days","soon"),"",exp)+sec("Already landed","3")+row("1","Dec","Rent","HDFC autopay","₹28,000",pill("Landed","landed"))+row("5","Dec","Washing machine EMI","Tata Neo card",  "₹7,000",pill("Landed","landed"),emi)+row("8","Dec","Broadband","HDFC autopay","₹1,100",pill("Landed","landed"))
    return '<div class="ph"><div class="hd"><a class="bk" href="F3-1-Home-Settled%s.dc.html" aria-label="Back">←</a><h1 class="t grow">Every month</h1></div><div style="flex:1;min-height:0;overflow:hidden">%s</div><div class="pad" style="padding-top:12px;padding-bottom:16px;border-top:1px solid %s"><a class="btn" href="F7-2-Add-Recurring%s.dc.html">Add a repeating bill</a></div></div>'%(L,body,LN,L)
src={L:open(P+f"F6-3-Add-Card{L}.dc.html").read() for L in T}
for L,t in T.items():
    s=src[L]; head=s[:s.index('<div class="ph"')]; tail=s[s.index('</x-dc>'):]
    h=re.sub(r"<title>.*?</title>","<title>Every month%s</title>"%(" · light" if L else ""),head)
    fn=f"F7-1-Recurring{L}.dc.html"; open(P+fn,"w").write(h+build(L,t)+"\n"+tail); shutil.copy(P+fn,D+fn)
print("ok")

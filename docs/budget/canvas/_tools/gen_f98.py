import re,shutil,json
src=open("gen_msgs.py").read(); exec(src[:src.index("def screens")])
HDR=[("Ink blue","#0F3D66"),("Midnight","#0B2A4A"),("Slate blue","#34495E"),("Graphite grey","#1E2A3B"),("Indigo","#2B3480"),("Pine green","#14473F"),("Emerald","#0B6B5E")]
def screens(L,t):
    LN=t["line"];SF=t["surf"];MU=t["mut"];AC=t["acc"];FL=t["fill"];INK=t["ink"]
    def sec(h,d=""): return f'<div style="padding:20px 18px 8px"><h2 style="margin:0;font-size:16px;font-weight:600">{h}</h2>'+(f'<p class="meta" style="margin:3px 0 0;font-size:12.5px;line-height:1.4">{d}</p>' if d else '')+'</div>'
    def radio(on): return f'<span style="flex:none;width:22px;height:22px;border-radius:50%;border:2px solid {FL if on else MU};display:flex;align-items:center;justify-content:center">'+(f'<i style="width:10px;height:10px;border-radius:50%;background:{FL}"></i>' if on else '')+'</span>'
    def sw(c,s=14): return f'<i style="display:inline-block;width:{s}px;height:{s}px;border-radius:4px;background:{c};margin-right:3px;border:1px solid {LN}"></i>'
    def trow(n,m,sws,on): return f'<div style="display:flex;align-items:center;gap:12px;padding:10px 18px;min-height:60px">{radio(on)}<span class="grow"><span style="display:block;font-weight:{600 if on else 400}">{n}</span><span class="meta" style="display:block">{m}</span></span><span>{sws}</span></div>'
    themes=trow("Aurora","Deep navy, ice-cyan",sw("#081020")+sw("#10596A")+sw("#59E4F3"),True)+trow("Graphite","Neutral greys, citron",sw("#0A0A0A")+sw("#0F3D66")+sw("#D4DB40"),False)+trow("Marigold","Warm brown, marigold",sw("#120D09")+sw("#4E2F12")+sw("#FFAD51"),False)
    seg=f'<div style="display:flex;margin:0 18px;border:1px solid {MU};border-radius:10px;overflow:hidden">'+''.join(f'<span style="flex:1;text-align:center;min-height:40px;line-height:40px;font-size:13px;{("background:"+SF+";color:"+INK+";font-weight:600") if x=="Dark" else "color:"+MU}">{x}</span>' for x in ("Dark","Light","Follow phone"))+'</div>'
    def tile(n,c,on,default=False):
        bd=f'border:2px solid {FL}' if on else f'border:1px solid {LN}'
        return f'<div style="{bd};border-radius:10px;padding:8px;min-height:84px;box-sizing:border-box;background:{SF};display:flex;flex-direction:column;gap:6px"><span style="display:block;height:34px;border-radius:6px;background:{c}"></span><span style="font-size:12.5px;line-height:1.25;font-weight:{600 if on else 400}">{n}</span></div>'
    tiles=''.join(tile(n,c,n=="Ink blue") for n,c in HDR)
    tiles='<div style="display:grid;grid-template-columns:repeat(4,1fr);gap:8px;padding:0 18px">'+tile("Theme default","#10596A",False)+tiles+'</div>'
    body=sec("Colour theme")+themes+sec("Dark or light")+seg+sec("Header colour","The block at the top of Home and Summary. White text stays readable on every choice.")+tiles+f'<p class="meta pad" style="margin:10px 0 0">A change applies at once. Undo is offered.</p>'
    foot='<a class="btn2" href="#">Done</a>'
    return {"F9-8-Appearance":("Settings, Appearance with header colour",page("Appearance",body,foot,"F9-7-Colour-Options%s.dc.html"%L,t))}
for L,t in T.items():
    s=open(P+f"F6-3-Add-Card{L}.dc.html").read(); head=s[:s.index('<div class="ph"')]; tail=s[s.index('</x-dc>'):]
    head=head.replace("</style>",f".mono-t{{flex:none;display:flex;align-items:center;justify-content:center;color:{t['ink']}}}\n</style>",1)
    for name,(title,body) in screens(L,t).items():
        h=re.sub(r"<title>.*?</title>",f"<title>{title}{' · light' if L else ''}</title>",head)
        fn=f"{name}{L}.dc.html"; open(P+fn,"w").write(h+body+"\n"+tail); shutil.copy(P+fn,D+fn)
c=json.load(open(P+"canvas.json")); B=c["boards"]
for k,tt,x in (("F9-8-Appearance.dc.html","Settings, Appearance with header colour",1880),("F9-8-Appearance-Light.dc.html","Settings, Appearance with header colour · light",2350)):
    B[k]=dict(h=844,w=390,title=tt,x=x,y=B["F9-7-Colour-Options.dc.html"]["y"])
    if k not in c["order"]: c["order"].append(k)
allb=[(k,v["x"],v["y"],v["w"],v["h"]) for k,v in B.items()]
bad=[(a[0],b[0]) for i,a in enumerate(allb) for b in allb[i+1:] if a[1]<b[1]+b[3] and b[1]<a[1]+a[3] and a[2]<b[2]+b[4] and b[2]<a[2]+a[4]]
print("overlaps",bad[:3]); json.dump(c,open(P+"canvas.json","w"),indent=2,ensure_ascii=False)

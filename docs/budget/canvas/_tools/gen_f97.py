import json
H=1260
def L_(h):
    h=h.lstrip('#'); r,g,b=[int(h[i:i+2],16)/255 for i in (0,2,4)]
    f=lambda c:c/12.92 if c<=.03928 else ((c+.055)/1.055)**2.4
    return .2126*f(r)+.7152*f(g)+.0722*f(b)
def cr(a,b):
    x,y=sorted((L_(a),L_(b)),reverse=True); return (x+.05)/(y+.05)
def tint(h,p=.8):
    h=h.lstrip('#'); v=[int(h[i:i+2],16) for i in (0,2,4)]; return '#%02X%02X%02X'%tuple(round(c+(255-c)*p) for c in v)
T={"":dict(bg="#081020",sf="#10192A",ink="#F0F5FE",mut="#999FA8",line="#2C3648",acc="#59E4F3",ok="#8FE5F2",warn="#F2B966"),
"-Light":dict(bg="#FAFCFE",sf="#F0F5FB",ink="#111B28",mut="#5B6777",line="#DADEE5",acc="#045E8C",ok="#045E8C",warn="#6B4200")}
themes=[("Aurora","Deep navy and ice-cyan. Default","#081020","#10192A","#10596A","#59E4F3","#001E2B","Use · default"),
("Graphite","Neutral greys and citron","#0A0A0A","#131313","#0F3D66","#D4DB40","#171802","Use"),
("Marigold","Warm kohl-brown and marigold","#120D09","#1A1511","#4E2F12","#FFAD51","#251304","Use")]
hdr=[("Ink blue","#0F3D66","Chosen","Calm, money and trust"),
("Midnight","#0B2A4A","Use","Darker, quieter"),
("Slate blue","#34495E","Use","Soft and neutral"),
("Graphite grey","#1E2A3B","Use","Quietest"),
("Indigo","#2B3480","Use","More character"),
("Pine green","#14473F","Use","Steadier than emerald"),
("Emerald","#0B6B5E","Use","Money green"),
("Plum","#4A2C5E","Use with care","Not a money colour"),
("Burgundy","#6A1F32","Avoid","Reads as loss"),
("Teal (before)","#10596A","Retire","Harsh with Graphite"),
("Olive (before)","#515908","Retire","The one you disliked")]
for L,t in T.items():
    sw=lambda c,s=22:'<span style="display:inline-block;width:%dpx;height:%dpx;border-radius:6px;background:%s;border:1px solid %s;flex:none"></span>'%(s,s,c,t["line"])
    rows=''
    for n,d,bg,sf,h,ac,ab,v in themes:
        rows+='<div style="padding:12px 18px;border-top:1px solid %s"><div style="display:flex;align-items:center;gap:8px"><b style="font-weight:600;font-size:16px" class="grow">%s</b><span style="font-size:12px;font-weight:600;color:%s">%s</span></div><div class="meta" style="margin:2px 0 8px">%s</div><div style="display:flex;gap:6px">%s%s%s%s<span class="meta" style="margin-left:6px;align-self:center">Text on accent <span class="mn">%.1f:1</span></span></div></div>'%(t["line"],n,t["ok"],v,d,sw(bg),sw(sf),sw(h),sw(ac),cr(ab,ac))
    hr=''
    for n,c,v,w in hdr:
        col=t["ok"] if v in("Chosen","Use") else t["warn"]
        hr+='<div style="display:flex;align-items:center;gap:12px;padding:10px 18px;border-top:1px solid %s">%s<span class="grow" style="min-width:0"><b style="font-weight:600">%s</b><span class="meta" style="display:block">%s · white <span class="mn">%.1f:1</span></span></span><span style="font-size:12px;font-weight:600;color:%s;text-align:right">%s</span></div>'%(t["line"],sw(c,34),n,w,cr("#FFFFFF",c),col,v)
    html=f'''<!doctype html><html lang="en"><head><meta charset="utf-8"><title>Colour options{" · light" if L else ""}</title><script src="./support.js"></script></head><body><x-dc><helmet><link href="https://fonts.googleapis.com/css2?family=IBM+Plex+Mono:wght@400;500&family=IBM+Plex+Sans:wght@400;500;600&display=swap" rel="stylesheet"><style>body{{margin:0}}.ph{{width:390px;height:{H}px;box-sizing:border-box;background:{t["bg"]};color:{t["ink"]};font-family:'IBM Plex Sans',system-ui,sans-serif;font-size:15px;line-height:1.45;display:flex;flex-direction:column;overflow:hidden}}.mn{{font-family:'IBM Plex Mono',monospace;font-variant-numeric:tabular-nums}}.grow{{flex:1;min-width:0}}.meta{{font-size:12px;color:{t["mut"]}}}h1.t{{margin:0;font-size:19px;font-weight:600}}.hd{{display:flex;align-items:center;gap:10px;padding:15px 18px 6px}}.bk{{min-width:44px;min-height:44px;color:{t["mut"]};font-size:17px;display:flex;align-items:center;text-decoration:none}}h2{{margin:0;font-size:16px;font-weight:600;padding:18px 18px 6px}}</style></helmet>
<div class="ph"><div class="hd"><a class="bk" href="F9-1-Graphite-Dark{L}.dc.html" aria-label="Back">←</a><h1 class="t grow">Colour options</h1></div><div style="flex:1;min-height:0;overflow:hidden"><h2>Themes we can use</h2>{rows}<h2 style="padding-top:22px">Header block, for any theme</h2>{hr}</div><div style="padding:12px 18px 16px;border-top:1px solid {t["line"]}" class="meta">White text on every header is 6.4:1 or better; the light label under it is 4.7:1 or better. Swatches show ground, surface, header, accent.</div></div></x-dc><script type="text/x-dc" data-dc-script data-props='{{"$preview":{{"width":390,"height":{H}}}}}'>class Component extends DCLogic {{ renderVals() {{ return {{}}; }} }}</script></body></html>'''
    open(f"project/F9-7-Colour-Options{L}.dc.html","w").write(html)
c=json.load(open("project/canvas.json")); B=c["boards"]
for k in ("F9-7-Colour-Options.dc.html","F9-7-Colour-Options-Light.dc.html"): B[k]["h"]=H
json.dump(c,open("project/canvas.json","w"),indent=2,ensure_ascii=False)
for n,cc,v,w in hdr: print(n,round(cr("#FFFFFF",cc),1),round(cr(tint(cc),cc),1))

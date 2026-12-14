import json
T={"":dict(bg="#081020",sf="#10192A",ink="#F0F5FE",mut="#999FA8",line="#2C3648",acc="#59E4F3",accb="#001E2B",hi="#F2B966"),
"-Light":dict(bg="#FAFCFE",sf="#F0F5FB",ink="#111B28",mut="#5B6777",line="#DADEE5",acc="#045E8C",accb="#FFFFFF",hi="#6B4200")}
W,H=1400,860
# kind: s screen, t state of a screen, y system
N=dict(
 entry=(20,70,"Entry","Home shortcut or Settings","s"),
 expl=(240,70,"F7-6 Messages off","Explainer and Turn on","s"),
 andr=(460,70,"Android permission","System dialog","y"),
 block=(240,190,"F7-6b Blocked","Open Android settings","t"),
 chk=(680,340,"F7-5b Checking","Progress, Stop","t"),
 list=(430,340,"F7-5 Messages list","Status, filters, bulk Add","s"),
 none=(20,340,"F7-5d Nothing new","All caught up","t"),
 ne=(20,200,"F7-5e Not an expense","Add anyway","t"),
 added=(680,520,"F7-5f Added, Undo","Only what needs a look","t"),
 card=(430,500,"F7-3 Decision card","Add, Skip, Not an expense","s"),
 ign=(20,500,"F7-3e Ignore sender","Undo, then Next","t"),
 mi=(240,650,"F7-3b Money in","Refund, Income","t"),
 bill=(430,650,"F7-3c Card bill","Mark bill paid","t"),
 done=(640,650,"F7-3d All reviewed","Counts, Review skipped","t"))
NW,NH=170,58
def build(L,t):
    o=[]
    def box(k):
        x,y,a,b,kind=N[k]
        dash={"s":"","t":'stroke-dasharray="4 4"',"y":'stroke-dasharray="1 4"'}[kind]
        st=t["acc"] if kind=="s" else t["line"]
        sw=2 if kind=="s" else 1.4
        o.append(f'<rect x="{x}" y="{y}" width="{NW}" height="{NH}" rx="10" fill="{t["sf"]}" stroke="{st}" stroke-width="{sw}" {dash}/><text x="{x+12}" y="{y+24}" font-size="13" font-weight="600" fill="{t["ink"]}">{a}</text><text x="{x+12}" y="{y+44}" font-size="11.5" fill="{t["mut"]}">{b}</text>')
    def c(k,side):
        x,y,*_=N[k]
        return {"l":(x,y+NH/2),"r":(x+NW,y+NH/2),"t":(x+NW/2,y),"b":(x+NW/2,y+NH)}[side]
    def arr(a,sa,b,sb,lab="",dx=0,dy=-6,col=None,so=(0,0),eo=(0,0)):
        (x1,y1),(x2,y2)=c(a,sa),c(b,sb); col=col or t["mut"]
        x1+=so[0];y1+=so[1];x2+=eo[0];y2+=eo[1]
        o.append(f'<path d="M{x1} {y1} L{x2} {y2}" stroke="{col}" stroke-width="1.5" fill="none" marker-end="url(#ar{L})"/>')
        if lab: o.append(f'<text x="{(x1+x2)/2+dx}" y="{(y1+y2)/2+dy}" font-size="11" fill="{t["ink"]}" text-anchor="middle">{lab}</text>')
    for k in N: box(k)
    arr("entry","r","expl","l","Open")
    arr("expl","r","andr","l","Continue")
    arr("andr","b","block","r","Deny",dx=30,dy=-4)
    arr("andr","b","chk","t","Allow",dx=-30,dy=40)
    arr("list","r","chk","l","Check again",dy=-8,so=(0,-14),eo=(0,-14))
    arr("chk","l","list","r","Found",dy=16,so=(0,14),eo=(0,14))
    arr("list","l","none","r","Nothing new",dy=-6)
    arr("list","l","ne","r","Not an expense filter",dx=-20,dy=-20)
    arr("list","b","card","t","Review one by one or tap a row",dx=88,dy=0)
    arr("list","b","added","l","Add N recognised",dx=70,dy=-6,so=(60,0))
    arr("card","l","ign","r","Not an expense",dy=-6)
    arr("card","b","bill","t","Card bill",dx=34,dy=0)
    arr("card","b","mi","t","Money in",dx=-50,dy=4)
    arr("card","b","done","t","Last one",dx=48,dy=-14)
    arr("done","t","added","b","Done",dx=24,dy=14)
    arr("block","t","expl","b","Back after allowing",dx=64,dy=4,so=(-40,0),eo=(-40,0))
    # right panel
    px=900
    o.append(f'<line x1="{px-30}" y1="40" x2="{px-30}" y2="{H-40}" stroke="{t["line"]}"/>')
    o.append(f'<text x="{px}" y="64" font-size="18" font-weight="600" fill="{t["ink"]}">Keep it simple</text>')
    o.append(f'<text x="{px}" y="86" font-size="12" fill="{t["mut"]}">3 real screens. Everything else is a state of one of them.</text>')
    items=[("1","One list, not five","Checking, Nothing new, Added and Not an expense are the list in a different state. Status line and filters change; the screen does not.","list"),
           ("2","One card, not four","Spend, money in and card bill are the same card with other chips. Review payment is the same card from a list row.","card"),
           ("3","Explainer carries the off state","Messages off is the explainer with a Turn on button. No separate off page.","expl"),
           ("4","Always one way back","Card closes to the list. Done returns to the list. Blocked returns to the explainer. Never deeper than list, then card.","list"),
           ("5","Fewer buttons","List: Add N recognised. Card: Add, Skip, Not an expense. Everything else is a link or a pill.","card")]
    y=116
    for n,h,d,_ in items:
        o.append(f'<circle cx="{px+12}" cy="{y+10}" r="12" fill="none" stroke="{t["hi"]}" stroke-width="2"/><text x="{px+12}" y="{y+14}" font-size="12" font-weight="600" text-anchor="middle" fill="{t["hi"]}">{n}</text>')
        o.append(f'<text x="{px+36}" y="{y+14}" font-size="14" font-weight="600" fill="{t["ink"]}">{h}</text>')
        words=d.split(); line=""; yy=y+34
        for w in words:
            if len(line)+len(w)>52: o.append(f'<text x="{px+36}" y="{yy}" font-size="12" fill="{t["mut"]}">{line}</text>'); line=w; yy+=17
            else: line=(line+" "+w).strip()
        o.append(f'<text x="{px+36}" y="{yy}" font-size="12" fill="{t["mut"]}">{line}</text>')
        y=yy+34
    # legend
    ly=H-150
    o.append(f'<text x="{px}" y="{ly}" font-size="13" font-weight="600" fill="{t["ink"]}">Legend</text>')
    for i,(lab,st,dash) in enumerate((("Screen",t["acc"],""),("State of a screen",t["line"],'stroke-dasharray="4 4"'),("System dialog",t["line"],'stroke-dasharray="1 4"'))):
        o.append(f'<rect x="{px}" y="{ly+14+i*28}" width="34" height="18" rx="4" fill="{t["sf"]}" stroke="{st}" stroke-width="1.6" {dash}/><text x="{px+46}" y="{ly+28+i*28}" font-size="12" fill="{t["ink"]}">{lab}</text>')
    o.append(f'<text x="30" y="{H-30}" font-size="12" fill="{t["mut"]}">Arrows show where the user goes and what they tap. Every screen returns to the list.</text>')
    o.append(f'<text x="30" y="36" font-size="20" font-weight="600" fill="{t["ink"]}">Add from messages: the flow</text>')
    svg=f'<svg viewBox="0 0 {W} {H}" width="{W}" height="{H}" xmlns="http://www.w3.org/2000/svg" font-family="IBM Plex Sans, sans-serif"><defs><marker id="ar{L}" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0 0L10 5L0 10z" fill="{t["mut"]}"/></marker></defs><rect width="{W}" height="{H}" fill="{t["bg"]}"/>{"".join(o)}</svg>'
    return f'<!doctype html><html lang="en"><head><meta charset="utf-8"><title>Messages flow map{" · light" if L else ""}</title><script src="./support.js"></script></head><body style="margin:0"><x-dc><helmet><link href="https://fonts.googleapis.com/css2?family=IBM+Plex+Sans:wght@400;500;600&display=swap" rel="stylesheet"><style>body{{margin:0}}</style></helmet>{svg}</x-dc><script type="text/x-dc" data-dc-script data-props=\'{{"$preview":{{"width":{W},"height":{H}}}}}\'>class Component extends DCLogic {{ renderVals() {{ return {{}}; }} }}</script></body></html>'
for L,t in T.items(): open(f"W21-Map-Messages{L}.dc.html","w").write(build(L,t))
c=json.load(open("canvas.json")); B=c["boards"]
for k,tt,x in (("W21-Map-Messages.dc.html","Messages flow map",4300),("W21-Map-Messages-Light.dc.html","Messages flow map · light",5800)):
    B[k]=dict(h=H,w=W,title=tt,x=x,y=2400)
    if k not in c["order"]: c["order"].append(k)
bad=[(a,b) for a in B for b in B if a<b and B[a]["x"]<B[b]["x"]+B[b]["w"] and B[b]["x"]<B[a]["x"]+B[a]["w"] and B[a]["y"]<B[b]["y"]+B[b]["h"] and B[b]["y"]<B[a]["y"]+B[a]["h"]]
print("overlaps",bad)
json.dump(c,open("canvas.json","w"),indent=2,ensure_ascii=False)

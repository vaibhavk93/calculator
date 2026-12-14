import json
T={"":dict(bg="#081020",sf="#10192A",ink="#F0F5FE",mut="#999FA8",line="#2C3648",acc="#59E4F3",hi="#F2B966"),
"-Light":dict(bg="#FAFCFE",sf="#F0F5FB",ink="#111B28",mut="#5B6777",line="#DADEE5",acc="#045E8C",hi="#6B4200")}
W,H=1900,860
BW,BH,GAP=190,58,72
J=[("A","Add a repeating bill","3 taps",[("Paid with","Row: Every month","e"),("Every month","Planned, coming up","s"),("Add repeating bill","One page","s"),("Every month","New row on the list","t")],["Open","Add bill","Save"]),
("B1","Bring in bank messages, first time","4 taps",[("Home or Settings","Add from messages","e"),("Messages off","Explainer, Turn on","s"),("Android permission","System dialog","y"),("Messages list","Checking in status line","s"),("Messages list","Undo toast, rest to review","t")],["Open","Turn on","Allow","Add all"]),
("B2","Bring in bank messages, every later visit","2 taps",[("Home shortcut","Count of waiting","e"),("Messages list","Up to date, filters","s"),("Messages list","Undo toast","t")],["Open","Add all"]),
("B3","Review an unclear payee","3 taps each",[("Messages list","Needs a look first","s"),("Decision card","Who, what for","s"),("Messages list","Next, then Done toast","t")],["Tap a row","Add"])]
def build(L,t):
    o=[f'<text x="30" y="44" font-size="22" font-weight="600" fill="{t["ink"]}">Flow 7, happy cases: fewer screens</text>',
       f'<text x="30" y="68" font-size="13" fill="{t["mut"]}">Four journeys, 5 screens. Errors and corner cases stay as states of these.</text>']
    y=104
    for code,name,taps,boxes,labs in J:
        o.append(f'<text x="30" y="{y}" font-size="14" font-weight="600" fill="{t["ink"]}">{code} · {name}</text><text x="1370" y="{y}" font-size="13" font-weight="600" text-anchor="end" fill="{t["hi"]}">{taps}</text>')
        x=30; by=y+14
        for i,(a,b,k) in enumerate(boxes):
            dash={"s":"","t":'stroke-dasharray="4 4"',"e":'stroke-dasharray="4 4"',"y":'stroke-dasharray="1 4"'}[k]
            st=t["acc"] if k=="s" else t["line"]
            o.append(f'<rect x="{x}" y="{by}" width="{BW}" height="{BH}" rx="10" fill="{t["sf"]}" stroke="{st}" stroke-width="{2 if k=="s" else 1.4}" {dash}/><text x="{x+12}" y="{by+24}" font-size="13" font-weight="600" fill="{t["ink"]}">{a}</text><text x="{x+12}" y="{by+44}" font-size="11.5" fill="{t["mut"]}">{b}</text>')
            if i<len(boxes)-1:
                ax=x+BW; ay=by+BH/2
                o.append(f'<line x1="{ax+3}" y1="{ay}" x2="{ax+GAP-5}" y2="{ay}" stroke="{t["mut"]}" stroke-width="1.5" marker-end="url(#h{L})"/><text x="{ax+GAP/2}" y="{ay-7}" font-size="10.5" text-anchor="middle" fill="{t["ink"]}">{labs[i]}</text>')
            x+=BW+GAP
        y+=146
    o.append(f'<line x1="30" y1="{y-18}" x2="1370" y2="{y-18}" stroke="{t["line"]}"/>')
    o.append(f'<text x="30" y="{y+8}" font-size="14" font-weight="600" fill="{t["ink"]}">Happy-case boards that stop being screens</text>')
    rows=[("F7-0a, F7-0b","Entry points, not screens: a tile on screens that already exist"),("F7-5b Checking","Becomes the status line of the list"),("F7-5f Added, Undo","The list after adding, with a toast"),("F7-5c Review payment","Same card as F7-3, opened from a row"),("F7-3d All reviewed","The list with a toast, not a page"),("F7-6 and Rules","Explainer shows once; Rules is settings, not a happy case")]
    for i,(a,b) in enumerate(rows):
        cx=30+(i%2)*680; cy=y+34+(i//2)*34
        o.append(f'<text x="{cx}" y="{cy}" font-size="12.5" font-weight="600" fill="{t["ink"]}">{a}</text><text x="{cx+170}" y="{cy}" font-size="12.5" fill="{t["mut"]}">{b}</text>')
    o.append(f'<text x="30" y="{H-24}" font-size="12" fill="{t["mut"]}">Solid outline = a screen. Dashed = an entry point or a state of the screen. Dotted = system dialog.</text>')
    # tree panel
    px=1430
    o.append(f'<line x1="{px-30}" y1="30" x2="{px-30}" y2="{H-30}" stroke="{t["line"]}"/>')
    o.append(f'<text x="{px}" y="44" font-size="18" font-weight="600" fill="{t["ink"]}">The tree: go in, come back</text>')
    o.append(f'<text x="{px}" y="66" font-size="12" fill="{t["mut"]}">Indent = one tap deeper. Right side = where Back returns.</text>')
    rows=[(0,"Home","Budget","",1),(1,"Every month","via Paid with","Home",1),(2,"Add repeating bill","one page","Every month",1),(1,"Messages off","explainer, first time","Home",1),(2,"Android permission","system dialog","Messages off",0),(1,"Messages list","via Home shortcut","Home",1),(2,"Decision card","Add, Skip, Not an expense","Messages list",1)]
    y0=110; step=64; X0=px
    ys=[]
    for i,(lv,a,b,back,scr) in enumerate(rows):
        cy=y0+i*step; ys.append(cy)
    for i,(lv,a,b,back,scr) in enumerate(rows):
        cy=ys[i]; bx=X0+lv*34
        if lv>0:
            # parent = nearest previous row with lower level
            j=i-1
            while rows[j][0]>=lv: j-=1
            lx=X0+(lv-1)*34+16
            o.append(f'<path d="M{lx} {ys[j]+44} L{lx} {cy+22} L{bx} {cy+22}" fill="none" stroke="{t["mut"]}" stroke-width="1.4"/>')
        st=t["acc"] if scr else t["line"]; dash="" if scr else 'stroke-dasharray="1 4"'
        o.append(f'<rect x="{bx}" y="{cy}" width="190" height="44" rx="10" fill="{t["sf"]}" stroke="{st}" stroke-width="{2 if scr else 1.4}" {dash}/><text x="{bx+12}" y="{cy+19}" font-size="13" font-weight="600" fill="{t["ink"]}">{a}</text><text x="{bx+12}" y="{cy+35}" font-size="11" fill="{t["mut"]}">{b}</text>')
        if back:
            o.append(f'<text x="{bx+200}" y="{cy+26}" font-size="11.5" fill="{t["hi"]}">↩ {back}</text>')
    o.append(f'<text x="{px}" y="{y0+len(rows)*step+16}" font-size="12.5" font-weight="600" fill="{t["ink"]}">Never deeper than 3 screens</text>')
    o.append(f'<text x="{px}" y="{y0+len(rows)*step+36}" font-size="12" fill="{t["mut"]}">Home, then a list, then one item. Back is always one step up.</text>')
    svg=f'<svg viewBox="0 0 {W} {H}" width="{W}" height="{H}" xmlns="http://www.w3.org/2000/svg" font-family="IBM Plex Sans, sans-serif"><defs><marker id="h{L}" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0 0L10 5L0 10z" fill="{t["mut"]}"/></marker></defs><rect width="{W}" height="{H}" fill="{t["bg"]}"/>{"".join(o)}</svg>'
    return f'<!doctype html><html lang="en"><head><meta charset="utf-8"><title>Flow 7 happy cases{" · light" if L else ""}</title><script src="./support.js"></script></head><body style="margin:0"><x-dc><helmet><link href="https://fonts.googleapis.com/css2?family=IBM+Plex+Sans:wght@400;500;600&display=swap" rel="stylesheet"><style>body{{margin:0}}</style></helmet>{svg}</x-dc><script type="text/x-dc" data-dc-script data-props=\'{{"$preview":{{"width":{W},"height":{H}}}}}\'>class Component extends DCLogic {{ renderVals() {{ return {{}}; }} }}</script></body></html>'
for L,t in T.items(): open(f"W22-Flow7-Fewer-Screens{L}.dc.html","w").write(build(L,t))
c=json.load(open("canvas.json")); B=c["boards"]
for k,tt in (("W22-Flow7-Fewer-Screens.dc.html","Flow 7 happy cases, fewer screens"),("W22-Flow7-Fewer-Screens-Light.dc.html","Flow 7 happy cases, fewer screens · light")):
    if k in B: B[k]["title"]=tt; B[k]["w"]=W
B["W22-Flow7-Fewer-Screens-Light.dc.html"]["x"]=B["W22-Flow7-Fewer-Screens.dc.html"]["x"]+W+100
bad=[(a,b) for a in B for b in B if a<b and B[a]["x"]<B[b]["x"]+B[b]["w"] and B[b]["x"]<B[a]["x"]+B[a]["w"] and B[a]["y"]<B[b]["y"]+B[b]["h"] and B[b]["y"]<B[a]["y"]+B[a]["h"]]
print("overlaps",bad)
json.dump(c,open("canvas.json","w"),indent=2,ensure_ascii=False)

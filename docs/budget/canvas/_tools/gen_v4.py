import json
T={"":dict(bg="#081020",sf="#10192A",ink="#F0F5FE",mut="#999FA8",line="#2C3648",acc="#59E4F3",hi="#F2B966"),
"-Light":dict(bg="#FAFCFE",sf="#F0F5FB",ink="#111B28",mut="#5B6777",line="#DADEE5",acc="#045E8C",hi="#6B4200")}
W,H=1500,900
def build(L,t):
    o=[]
    def tx(x,y,s,sz=13,w=400,c=None,a="start"): o.append(f'<text x="{x}" y="{y}" font-size="{sz}" font-weight="{w}" fill="{c or t["ink"]}" text-anchor="{a}">{s}</text>')
    def box(x,y,w,h,st=None,d=""): o.append(f'<rect x="{x}" y="{y}" width="{w}" height="{h}" rx="10" fill="{t["sf"]}" stroke="{st or t["line"]}" stroke-width="1.4" {d}/>')
    tx(30,44,"Budget: final status and build plan",22,600); tx(30,68,"Flows 1 to 9 are final (the simple flow is paused). Flow 10 is drawn for your review. Then the build plan runs.",13,400,t["mut"])
    cols=[("Final","Flows 1 to 9","70 screens, dark and light. Flow 7 is now 5 screens plus Learned payees.",t["acc"]),
          ("To review","Flow 10 (new)","12 screens the app already has: net worth, bill pause and stop, edit card, reminders, backup, bank messages settings, money in.",t["hi"]),
          ("Paused","Flow S","The simple flow. Not for review. Not in the plan.",t["mut"]),
          ("Waiting on you","9 decisions","D1 to D9 in the build plan. Each blocks one item.",t["hi"])]
    x=30
    for h,a,b,c in cols:
        box(x,96,340,128,c); tx(x+16,124,h,12,600,c); tx(x+16,148,a,17,600)
        words=b.split(); line="";yy=170
        for wd in words:
            if len(line)+len(wd)>44: tx(x+16,yy,line,12,400,t["mut"]); line=wd; yy+=16
            else: line=(line+" "+wd).strip()
        tx(x+16,yy,line,12,400,t["mut"]); x+=360
    tx(30,262,"Build plan, in order",16,600)
    ph=[("P1","Foundations","Header colours, full-page forms, section pattern","S to L"),("P2","Bank messages","Off page, list, decision card, learned payees, settings","L"),("P3","Bills and card bills","Every month, repeating bill form, card bill flow","L"),("P4","Limits and empty states","Limits page, add category, empty screens","M"),("P5","Home and search","Home states, optional scan by dates","M to L"),("P6","App-only restyled","Net worth, settings, entry kinds, closed card","M"),("P7","Quality gate","Tests, 200% font, phone pass, signing key","through all")]
    y=282
    for i,(c,n,d,sz) in enumerate(ph):
        box(30,y,1440,60); tx(50,y+26,c,14,600,t["hi"]); tx(110,y+26,n,14,600); tx(110,y+46,d,12,400,t["mut"]); tx(1450,y+36,sz,13,600,t["mut"],"end"); y+=70
    tx(30,y+30,"Every item is covered by the case matrix: happy, error, corner and other cases (docs/budget/26-build-plan.md section 4).",12.5,400,t["mut"])
    tx(30,y+52,"Mark for build when you have reviewed Flow 10 and answered D1 to D9. First item: P1-1, calmer header colours.",12.5,600)
    svg=f'<svg viewBox="0 0 {W} {H}" width="{W}" height="{H}" xmlns="http://www.w3.org/2000/svg" font-family="IBM Plex Sans, sans-serif"><rect width="{W}" height="{H}" fill="{t["bg"]}"/>{"".join(o)}</svg>'
    return f'<!doctype html><html lang="en"><head><meta charset="utf-8"><title>Final status and build plan{" · light" if L else ""}</title><script src="./support.js"></script></head><body style="margin:0"><x-dc><helmet><link href="https://fonts.googleapis.com/css2?family=IBM+Plex+Sans:wght@400;500;600&display=swap" rel="stylesheet"><style>body{{margin:0}}</style></helmet>{svg}</x-dc><script type="text/x-dc" data-dc-script data-props=\'{{"$preview":{{"width":{W},"height":{H}}}}}\'>class Component extends DCLogic {{ renderVals() {{ return {{}}; }} }}</script></body></html>'
for L,t in T.items(): open(f"project/V4-Final-And-Plan{L}.dc.html","w").write(build(L,t))
c=json.load(open("project/canvas.json")); B=c["boards"]
for k,tt,x in (("V4-Final-And-Plan.dc.html","Final status and build plan",9800),("V4-Final-And-Plan-Light.dc.html","Final status and build plan · light",11400)):
    B[k]=dict(h=H,w=W,title=tt,x=x,y=-33200)
    if k not in c["order"]: c["order"].append(k)
allb=[(k,v["x"],v["y"],v["w"],v["h"]) for k,v in B.items()]
bad=[(a[0],b[0]) for i,a in enumerate(allb) for b in allb[i+1:] if a[1]<b[1]+b[3] and b[1]<a[1]+a[3] and a[2]<b[2]+b[4] and b[2]<a[2]+a[4]]
print("overlaps",bad[:3]); json.dump(c,open("project/canvas.json","w"),indent=2,ensure_ascii=False)

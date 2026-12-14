import re,json,shutil
D="/Users/vaibhavkumawat/Desktop/Personal/Cowork/Calculator/docs/budget/canvas/"
TREND='<path d="m3 17 6-6 4 4 8-8"/><path d="M17 7h4v4"/>'
c=json.load(open("canvas.json"))
def title(s,t,L): return re.sub(r"<title>.*?</title>",f"<title>{t}{' · light' if L else ''}</title>",s)
for L,sf,ln,mu in (("","#10192A","#2C3648","#999FA8"),("-Light","#F0F5FB","#DADEE5","#5B6777")):
    # C: month menu, third tile
    s=open(f"F3-13-Month-Menu-Limits{L}.dc.html").read()
    tiles=re.findall(r'<a href="F6-2-Manage-Methods[^"]*" style="display:flex;flex-direction:column.*?</a>',s)
    assert tiles, L
    t=tiles[0]
    n=re.sub(r'<svg.*?</svg>',f'<svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">{TREND}</svg>',t,count=1)
    n=n.replace("F6-2-Manage-Methods%s.dc.html"%L,"F10-1c-Net-Worth-Page%s.dc.html"%L).replace("Cards and accounts","Net worth").replace("3 ways to pay","₹18,42,000")
    s=s.replace(t,t+n,1).replace("grid-template-columns:repeat(2,1fr);gap:10px","grid-template-columns:repeat(3,1fr);gap:8px",1)
    s=title(s,"Month menu with Net worth, variant C",L); fn=f"F10-1d-Month-Menu-Net-Worth{L}.dc.html"; open(fn,"w").write(s); shutil.copy(fn,D+fn)
    # D: header icon
    s=open(f"F3-1-Home-Settled{L}.dc.html").read()
    ib=f'<a class="ib" href="F10-1c-Net-Worth-Page{L}.dc.html" aria-label="Net worth"><svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">{TREND}</svg></a>'
    k='<a class="ib" href="F4-7-Search%s.dc.html"'%L; assert k in s
    s=s.replace(k,ib+k,1); s=title(s,"Budget Home with Net worth icon, variant D",L)
    fn=f"F10-1e-Home-Net-Worth-Icon{L}.dc.html"; open(fn,"w").write(s); shutil.copy(fn,D+fn)
    # E: cards and accounts, a Net worth tile at the top
    s=open(f"F6-2-Manage-Methods{L}.dc.html").read()
    tile=f'<a href="F10-1c-Net-Worth-Page{L}.dc.html" style="display:flex;align-items:center;gap:12px;margin:12px 18px 0;padding:12px 14px;border:1px solid {ln};border-radius:10px;background:{sf};color:inherit;text-decoration:none"><svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="color:{mu};flex:none">{TREND}</svg><span style="flex:1;min-width:0"><span style="display:block;font-weight:600">Net worth</span><span style="display:block;font-size:12px;color:{mu}">What you own and owe · ₹18,42,000</span></span><svg viewBox="0 0 24 24" width="14" height="14" fill="none" aria-hidden="true" style="color:{mu};flex:none"><path d="M9 6l6 6-6 6" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg></a>'
    m=re.search(r'(<div class="ph">\s*<div class="hd">.*?</div>)',s,re.S); assert m
    s=s.replace(m.group(1),m.group(1)+tile,1); s=s.replace('margin-top:14px;padding-top:4px','margin-top:12px;padding-top:4px',1)
    s=title(s,"Cards and accounts with Net worth, variant E",L); fn=f"F10-1f-Cards-Net-Worth{L}.dc.html"; open(fn,"w").write(s); shutil.copy(fn,D+fn)
    for i,(nm,t_) in enumerate((("F10-1d-Month-Menu-Net-Worth","Month menu with Net worth, variant C"),("F10-1e-Home-Net-Worth-Icon","Budget Home with Net worth icon, variant D"),("F10-1f-Cards-Net-Worth","Cards and accounts with Net worth, variant E"))):
        k=f"{nm}{L}.dc.html"; c["boards"][k]=dict(x=6000+i*1000+(470 if L else 0),y=-38628,w=390,h=844,title=t_+(" · light" if L else ""))
        if k not in c["order"]: c["order"].append(k)
json.dump(c,open("canvas.json","w"),ensure_ascii=False)

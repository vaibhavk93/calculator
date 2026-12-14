import re,shutil,json
D="/Users/vaibhavkumawat/Desktop/Personal/Cowork/Calculator/docs/budget/canvas/"
c=json.load(open("canvas.json")); B=c["boards"]
TH={"":dict(bg="#081020",sf="#10192A",ink="#F0F5FE",mu="#999FA8",ln="#2C3648",ac="#59E4F3",fl="#1F7E91",warn="#F2B966"),"-Light":dict(bg="#FAFCFE",sf="#F0F5FB",ink="#111B28",mu="#5B6777",ln="#DADEE5",ac="#045E8C",fl="#045E8C",warn="#6B4200")}
def toast(t,txt,undo=False):
    bg,fg=(t["ink"],t["bg"])
    return f'<div style="position:absolute;left:12px;right:12px;bottom:92px;z-index:5;display:flex;align-items:center;overflow:hidden;min-height:48px;padding:0 16px;border-radius:10px;background:{bg};color:{fg};font:400 14px \'IBM Plex Sans\',sans-serif"><span style="flex:1">{txt}</span>'+('<b style="font-weight:600">Undo</b>' if undo else '')+f'<i style="position:absolute;left:0;bottom:0;height:3px;width:62%;background:{t["fl"]}"></i></div>'
def put(s,tx):
    i=s.rindex("</div>\n</x-dc>"); return s[:i]+tx+s[i:]
def title(s,t,L): return re.sub(r"<title>.*?</title>",f"<title>{t}{' · light' if L else ''}</title>",s)
out={}
for L,t in TH.items():
    f7=open(f"F7-1-Recurring{L}.dc.html").read(); add=open(f"F7-2-Add-Recurring{L}.dc.html").read()
    W=t["warn"]
    # resumed: collapse the opened row, toast
    s=re.sub(r'<div style="background:#\w+;padding:4px 18px 14px">.*?Stop</a></div></div>','',f7,1,flags=re.S)
    out["F10-6b-Bill-Resumed"]=("Recurring, after Resume",put(s,toast(t,"Resumed Netflix · next entry 28 Dec")))
    # after add
    s=re.sub(r'<div style="background:#\w+;padding:4px 18px 14px">.*?Stop</a></div></div>','',f7,1,flags=re.S)
    out["F10-6f-Bill-Added"]=("Recurring, after Add",put(s,toast(t,"Added Netflix · next entry 28 Dec")))
    # edit form
    s=add.replace('<h1 class="t grow">Add recurring bill</h1>','<h1 class="t grow">Edit recurring bill</h1>').replace(">Add recurring bill</a></div>",">Save</a></div>").replace("It repeats from this date","Changes apply from the next entry. Entries already added stay.")
    out["F10-6c-Edit-Bill"]=("Edit a recurring bill",s)
    # errors
    s=add.replace('value="₹649" aria-required="true" style="margin-top:4px"',f'value="₹0" aria-required="true" style="margin-top:4px;border-color:{W}"')
    s=s.replace('type="text" value="Netflix" aria-required="true" style="margin-top:4px"',f'type="text" value="" placeholder="e.g. Netflix" aria-required="true" style="margin-top:4px;border-color:{W}"')
    err=lambda m:f'<div class="meta" style="margin-top:4px;font-size:12px;color:{W}">⚠ {m}</div>'
    s=s.replace('aria-required="true" style="margin-top:4px;border-color:'+W+'"></div>\n    </div>','aria-required="true" style="margin-top:4px;border-color:'+W+'"></div>\n    </div><div class="pad" style="padding-top:0">'+err("Enter more than ₹0")+err("Give it a name")+'</div>',1)
    s=s.replace('<div class="inp mn" style="margin-top:4px;display:flex;align-items:center">28 Dec 2026</div><div class="meta" style="margin-top:4px;font-size:12px">It repeats from this date</div>',f'<div class="inp mn" style="margin-top:4px;display:flex;align-items:center;border-color:{W}">12 Dec 2026</div>'+err("Choose today or a later date"))
    out["F10-6e-Add-Bill-Errors"]=("Add a recurring bill, errors",s)
    # empty
    hd=f7[:f7.index('<div style="flex:1;min-height:0;overflow:hidden">')]
    ft=f7[f7.index('<div class="pad" style="padding-top:12px;padding-bottom:16px;border-top'):]
    chips="".join(f'<span class="chip" style="min-height:36px;pointer-events:none">{x}</span>' for x in ("Rent","EMI","Netflix","Electricity","Insurance","Something else"))
    body=(f'<div style="flex:1;min-height:0;overflow:hidden"><div class="pad" style="padding-top:44px;text-align:center"><span style="display:inline-flex;width:68px;height:68px;border-radius:50%;background:{t["sf"]};border:1px solid {t["ln"]};align-items:center;justify-content:center;color:{t["ac"]}"><svg viewBox="0 0 24 24" width="32" height="32" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M21 12a9 9 0 1 1-3-6.7L21 8"/><path d="M21 3v5h-5"/></svg></span>'
          f'<h2 style="margin:16px 0 0;font-size:20px;font-weight:600">No recurring bills yet</h2><p class="meta" style="margin:8px auto 0;max-width:32ch;font-size:13px;line-height:1.45">Rent, EMIs and subscriptions add themselves each period, and Calc reminds you before they are due.</p></div>'
          f'<div class="pad" style="padding-top:26px"><div style="font-size:16px;font-weight:600">Start with one</div><div class="meta" style="margin:3px 0 10px;font-size:12.5px">Tap one. It opens Add with the name filled in.</div><div style="display:flex;gap:6px;flex-wrap:wrap">{chips}</div></div></div>')
    out["F10-6d-Recurring-Empty"]=("Recurring, nothing yet",hd+body+ft)
    # replace the form back link etc not needed
    for n,(ti,html) in out.items():
        fn=f"{n}{L}.dc.html"; open(fn,"w").write(title(html,ti,L)); shutil.copy(fn,D+fn)
order=["F10-6d-Recurring-Empty","F10-6e-Add-Bill-Errors","F10-6f-Bill-Added","F10-6c-Edit-Bill","F10-6-Bill-Paused","F10-6b-Bill-Resumed","F10-7-Bill-Stop","F10-7b-Bill-Stopped"]
tt={"F10-6d-Recurring-Empty":"1 Recurring, nothing yet","F10-6e-Add-Bill-Errors":"2 Add a recurring bill, errors","F10-6f-Bill-Added":"3 Recurring, after Add","F10-6c-Edit-Bill":"4 Edit a recurring bill","F10-6-Bill-Paused":"5 A paused recurring bill","F10-6b-Bill-Resumed":"6 Recurring, after Resume","F10-7-Bill-Stop":"7 Stop a recurring bill, in place","F10-7b-Bill-Stopped":"8 Recurring, after Stop (Undo)"}
for i,n in enumerate(order):
    for L,dx in (("",0),("-Light",470)):
        k=f"{n}{L}.dc.html"
        if k not in B: B[k]=dict(w=390,h=844)
        B[k].update(x=i*1000+dx,y=-37564,title=tt[n]+(" · light" if L else ""))
        if k not in c["order"]: c["order"].append(k)
c["notes"]["sec10b"].update(w=1800,text="Recurring: the rest of the flow (the list and the Add form are in Flow 7). 1 empty → 2 add errors → 3 after add → 4 edit → 5 paused → 6 resumed → 7 stop → 8 after stop (Undo)")
json.dump(c,open("canvas.json","w"),ensure_ascii=False)
print(json.dumps({f"project/{n}{L}.dc.html":f"project/{n}{L}.dc.html" for n in order for L in ("","-Light")}))

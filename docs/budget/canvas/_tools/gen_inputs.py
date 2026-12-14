import re,shutil,json
P="/private/tmp/claude-502/-Users-vaibhavkumawat-Desktop-Personal-Cowork-Calculator/0369fb6b-27c6-4a64-a3fc-2c8bfd41604b/scratchpad/artifact-files/87e3d818-26fa-4833-bda8-9ec790928313/project/"
D="/Users/vaibhavkumawat/Desktop/Personal/Cowork/Calculator/docs/budget/canvas/"
T={"":dict(bg="#081020",surf="#10192A",mut="#999FA8",ink="#F0F5FE",line="#2C3648",acc="#59E4F3",fill="#1F7E91",warn="#F2B966",req="#EA6660",lbl="#B8BEC8",ok="#7BE495"),
   "-Light":dict(bg="#FAFCFE",surf="#F0F5FB",mut="#5B6777",ink="#111B28",line="#DADEE5",acc="#045E8C",fill="#045E8C",warn="#6B4200",req="#C52B30",lbl="#4A5666",ok="#0B7A3B")}
WARN='<svg viewBox="0 0 24 24" width="13" height="13" fill="none" aria-hidden="true" style="flex:none;margin-top:3px"><path d="M12 4l8.5 15H3.5L12 4Z" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/><path d="M12 10v4" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/><circle cx="12" cy="16.6" r="1" fill="currentColor"/></svg>'
STATES=[("Empty","","Last 4 digits","",None),("Focused","",  "9","focus",None),("Filled","4412","","",None),("Required","","","req",None),("Error","44","","err","Enter all 4 digits."),("Disabled","4412","","dis",None),("₹ prefix","60,000","","pre",None),("Unit suffix","3","","suf",None),("Long text","Salary account at HDFC Bank, Andheri branch, joint with spouse","","",None)]
def field(v,t,label,val,kind,msg):
    req=' <span style="color:%s;font-weight:600">*</span>'%t["req"] if kind in("req","err") else ""
    base=f"width:100%;box-sizing:border-box;color:{t['ink']};font:400 15px 'IBM Plex Sans',sans-serif;"
    ph=f'<span style="color:{t["mut"]}">{label}</span>' if not val else val
    mono=" font-family:'IBM Plex Mono',monospace;" if kind in("pre","suf") or (val and val.replace(',','').isdigit()) else ""
    pre='<span style="color:%s;margin-right:6px">₹</span>'%t["mut"] if kind=="pre" else ""
    suf='<span style="color:%s;margin-left:6px">days</span>'%t["mut"] if kind=="suf" else ""
    caret='<span style="display:inline-block;width:1px;height:18px;background:%s;vertical-align:middle;margin-left:1px"></span>'%t["acc"] if kind=="focus" else ""
    dis=kind=="dis"; op="opacity:.55;" if dis else ""
    bcol=t["warn"] if kind=="err" else t["acc"] if kind=="focus" else t["mut"]
    bw="2px" if kind in("err","focus") else "1px"
    content=f'<div style="display:flex;align-items:center;min-width:0;{mono}"><span style="flex:1;min-width:0;{"overflow:hidden;text-overflow:ellipsis;white-space:nowrap" if "Long" in str(val) or len(val)>30 else ""}">{pre}{ph}{caret}</span>{suf}</div>'
    help_=f'<div style="display:flex;gap:6px;color:{t["warn"]};font-size:13px;margin-top:4px">{WARN}<span>{msg}</span></div>' if msg else ""
    lab=lambda size=12:f'<div style="font-size:{size}px;color:{t["mut"]};margin-bottom:4px">Last 4 digits{req}</div>'
    if v=="A":   # boxed, label above
        return f'{lab(13)}<div style="{base}{op}min-height:48px;border:{bw} solid {bcol};border-radius:10px;background:{t["surf"]};padding:0 12px;display:flex;align-items:center"><div style="flex:1;min-width:0">{content}</div></div>{help_}'
    if v=="B":   # underline
        return f'{lab(12)}<div style="{base}{op}min-height:48px;border-bottom:{bw} solid {bcol};padding:0 2px;display:flex;align-items:center"><div style="flex:1;min-width:0">{content}</div></div>{help_}'
    if v=="C":   # filled
        bd=f"2px solid {bcol}" if kind in("err","focus") else f"1px solid {t['line']}"
        return f'{lab(12)}<div style="{base}{op}min-height:52px;border:{bd};border-radius:10px;background:{t["surf"]};padding:0 12px;display:flex;align-items:center"><div style="flex:1;min-width:0">{content}</div></div>{help_}'
    if v=="D":   # floating label inside
        small=bool(val) or kind in("focus","req","err")
        return f'<div style="{base}{op}min-height:56px;border:{bw} solid {bcol};border-radius:10px;background:{t["surf"]};padding:6px 12px 0;position:relative"><div style="font-size:11px;color:{t["mut"]};line-height:1.2">Last 4 digits{req}</div><div style="min-height:26px;display:flex;align-items:center;min-width:0">{content if val or kind in("focus",) else ""}</div></div>{help_}'
VARS=[("A","Boxed, label above","Today’s style, refined: 48px box, 1px border (2px on focus or error), 13px label"),("B","Underline","Lighter look, like the app’s picker; label above, line only"),("C","Filled, soft edge","52px box with a soft border that turns bold only on focus or error"),("D","Floating label","Label sits inside the box and shrinks when you type")]
COV=[("Required (*) and optional","✓","✓","✓","✓"),("Error: colour + icon + words","✓","⚠ line is thin","✓","✓"),("Disabled is clearly different","✓","⚠ hard to see","✓","✓"),("Prefix ₹ and unit suffix","✓","✓","✓","✓"),("Control border ≥ 3:1 (design rule)","✓","✓","✗ soft border","✓"),("Looks like an input at a glance","✓","⚠ can read as text","✓","✓"),("Long text and long label","✓","✓","✓","✗ label clips"),("200% system font","✓","✓","✓","✗ label overlaps text"),("Touch target 44px or more","✓ 48","✓ 48","✓ 52","✓ 56"),("Multi-line (notes)","✓","⚠","✓","✗"),("Works for chips, pickers and amount field","✓","✓","⚠ needs care","✗ pickers differ"),("Dark and light contrast","✓","✓","✓","✓")]
src={L:open(P+f"F6-3-Add-Card{L}.dc.html").read() for L in T}
for L,t in T.items():
    s=src[L]; head=s[:s.index('<div class="ph"')]; tail=s[s.index('</x-dc>'):]
    head=re.sub(r"\.ph\{width:390px;height:\d+px",".ph{width:1380px;height:auto",head,1)
    head=head.replace("</style>",f".mx{{border-collapse:collapse;width:100%;font-size:13px}}.mx th{{text-align:left;font-weight:600;padding:8px 10px;vertical-align:bottom}}.mx td{{padding:7px 10px;border-top:1px solid {t['line']}}}\n</style>",1)
    h=re.sub(r"<title>.*?</title>","<title>Input field variants"+(" · light" if L else "")+"</title>",head)
    cols=''
    for v,name,desc in VARS:
        rows=''.join(f'<div style="margin-top:14px"><div style="font-size:11px;color:{t["mut"]};margin-bottom:4px;font-weight:600">{st[0]}</div>{field(v,t,st[2] or "Last 4 digits",st[1],st[3],st[4])}</div>' for st in STATES)
        cols+=f'<div style="flex:1;min-width:0;padding:0 10px"><h2 style="margin:0;font-size:17px;font-weight:600">{v}. {name}</h2><p style="margin:4px 0 0;font-size:13px;color:{t["lbl"]};min-height:36px">{desc}</p>{rows}</div>'
    mat='<table class="mx"><tr><th>Case</th>'+''.join(f'<th>{v}</th>' for v,_,_ in VARS)+'</tr>'+''.join('<tr><td>'+r[0]+'</td>'+''.join(f'<td>{x}</td>' for x in r[1:])+'</tr>' for r in COV)+'</table>'
    body=f'<div class="ph" style="border:0"><div class="hd"><h1 class="t grow">Input field: four variants</h1></div><div class="pad"><p class="lbl" style="margin:0 0 6px">Same field in every state, so you can compare: empty, focused, filled, required, error, disabled, ₹ prefix, unit suffix, long text. ✓ covered · ⚠ covered with a weakness · ✗ not covered.</p><div style="display:flex;gap:6px;margin-top:10px">{cols}</div><h2 style="font-size:17px;margin:34px 0 8px">Which cases each variant covers</h2>{mat}<h2 style="font-size:17px;margin:30px 0 8px">My recommendation</h2><p class="lbl" style="font-size:14px;max-width:80ch;margin:0 0 40px">A (boxed, label above). It is the only one that covers every case, including a very large system font and multi-line notes, and it matches the rest of the app. B is lighter but can read as plain text and is weak for error and disabled. C fails the rule that a control’s border must be easy to see. D breaks at large fonts and on pickers.</p></div></div>\n'
    fn=f"V3-Input-Variants{L}.dc.html"; open(P+fn,"w").write(h+body+tail); shutil.copy(P+fn,D+fn)
c=json.load(open(P+"canvas.json")); b=c["boards"]
b["V3-Input-Variants.dc.html"]=dict(h=2300,w=1380,title="Input field: four variants",x=7100,y=-33200); b["V3-Input-Variants-Light.dc.html"]=dict(h=2300,w=1380,title="Input field: four variants · light",x=8600,y=-33200)
c["order"]+=["V3-Input-Variants.dc.html","V3-Input-Variants-Light.dc.html"]
rects=[(k,v["x"],v["y"],v["w"],v["h"]) for k,v in b.items()]
print("overlaps",[(a[0],d[0]) for i,a in enumerate(rects) for d in rects[i+1:] if a[1]<d[1]+d[3] and d[1]<a[1]+a[3] and a[2]<d[2]+d[4] and d[2]<a[2]+a[4]])
json.dump(c,open(P+"canvas.json","w"),indent=2,ensure_ascii=False)

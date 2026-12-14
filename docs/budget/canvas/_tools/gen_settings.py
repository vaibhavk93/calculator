import re,shutil,json
g=open("../gen_f10.py").read()
exec(open("../gen_msgs.py").read()[:open("../gen_msgs.py").read().index("def screens")])
head=g[g.index("I.update("):g.index("    # F10-1 net worth")]
band=g[g.index("    def band("):g.index("    # Card page: the hub")]
body='''
    def srow(n,m,to):
        return f'<a href="{to}" style="display:flex;align-items:center;gap:12px;padding:10px 18px;min-height:56px;color:inherit;text-decoration:none"><span class="grow" style="min-width:0"><span style="display:block">{n}</span><span class="meta" style="display:block">{m}</span></span>{chev}</a>'
    o["F10-9a-Settings"]=("Settings, the page",page("Settings",
        band("msg","Bank messages")+srow("Read bank messages","On · review first","F10-11-Bank-Messages-Settings%s.dc.html"%L)
        +band("clock","Reminders")+srow("Reminder time and quiet hours","09:00 · quiet 22:00 to 07:00","F10-9-Reminders%s.dc.html"%L)
        +band("upload","Backup and export")+srow("Backup, restore and export","Last backup 8 Dec","F10-10-Backup%s.dc.html"%L)
        +band("palette","Appearance")+srow("Colour and theme","Aurora · follows the phone","F9-8-Appearance%s.dc.html"%L)
        +band("list_","More")+srow("Numbers","Indian grouping · 2 decimals","#")+srow("Start on","Calculate","#"),"","F10-9z-Calculator-Gear%s.dc.html"%L,t))
    keys=''.join(f'<span style="height:54px;border-radius:10px;border:1px solid {LN};background:{SF}"></span>' for _ in range(16))
    cg=(f'<div class="meta pad" style="padding-top:2px">The Calculate screen as it is today, shown only for the way in. The gear is already there.</div>'
        f'<div class="pad" style="padding-top:22px;text-align:right"><div class="mn" style="font-size:44px;font-weight:500">12,34,567</div><div class="meta">1,234 × 1,000</div></div>'
        f'<div style="display:grid;grid-template-columns:repeat(4,1fr);gap:8px;padding:28px 18px 0">{keys}</div>')
    pg=page("Calculate",cg,"","F10-9z-Calculator-Gear%s.dc.html"%L,t)
    pg=pg.replace('<a class="bk" href="F10-9z-Calculator-Gear%s.dc.html" aria-label="Back">←</a>'%L,'')
    gear=f'<a href="F10-9a-Settings{L}.dc.html" aria-label="Settings" style="min-width:44px;min-height:44px;display:flex;align-items:center;justify-content:center;color:{AC};border:2px solid {AC};border-radius:22px">{ic("gear",22)}</a>'
    pg=pg.replace('<h1 class="t grow">Calculate</h1>','<h1 class="t grow" style="padding-left:6px">Calculate</h1>'+gear,1)
    o["F10-9z-Calculator-Gear"]=("Way in: the gear on Calculate",pg)
    # Add entry, Spending selected: the default, where Money in is chosen
    b=(f'<div class="pad" style="padding-top:8px"><div class="meta" style="margin-bottom:6px">What is this?</div>{chips(["Spending","Refund","Money in","Card bill","Transfer"],"Spending")}</div>'+field("Amount","","",mono=True)+field("Category","Food","")+field("Paid with","HDFC · 4412","")+field("Date","14 Dec 2026","",req=False))
    o["F10-12a-Add-Spending"]=("Way in: Add entry, Spending (the default)",page("Add entry",b,btn("Add"),HOME,t))
    return o
'''
I.update(gear='<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/>',palette='<circle cx="13.5" cy="6.5" r="1"/><circle cx="17.5" cy="10.5" r="1"/><circle cx="8.5" cy="7.5" r="1"/><circle cx="6.5" cy="12.5" r="1"/><path d="M12 2a10 10 0 0 0 0 20 2 2 0 0 0 2-2v-1a2 2 0 0 1 2-2h2a4 4 0 0 0 4-4 10 10 0 0 0-10-11z"/>')
exec(head+band+body,globals())
exec(g[g.index("for L,t in T.items():"):g.index("print(\"ok\")")],globals())
print("ok")

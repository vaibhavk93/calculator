import re,shutil,json
g=open("../gen_f10.py").read()
exec(open("../gen_msgs.py").read()[:open("../gen_msgs.py").read().index("def screens")])
head=g[g.index("I.update("):g.index("    # F10-1 net worth")]
body='''
    def h2(txt,cnt="",right=""):
        return f'<div style="display:flex;align-items:baseline;gap:8px;padding:20px 18px 6px"><h2 style="margin:0;font-size:16px;font-weight:600" class="grow">{txt} <span class="meta" style="font-weight:400">{cnt}</span></h2>{right}</div>'
    link=lambda x:f'<a href="#" style="font-size:13px;font-weight:600;color:{AC};text-decoration:none;min-height:44px;display:flex;align-items:center">{x}</a>'
    def prow(n,m,st,dots):
        d=''.join(f'<span style="width:8px;height:8px;border-radius:50%;{"background:"+FL if on else "border:1px solid "+MU}"></span>' for on in dots)
        return f'<a href="#" style="display:flex;align-items:center;gap:12px;padding:10px 18px;min-height:56px;border-top:1px solid {LN};color:inherit;text-decoration:none"><span class="grow" style="min-width:0"><b style="display:block;font-weight:600">{n}</b><span class="meta" style="display:block">{m}</span></span><span style="text-align:right"><span style="display:block;font-size:12px;font-weight:600;color:{AC if st=="Picks for you" else MU}">{st}</span><span style="display:flex;gap:4px;justify-content:flex-end;margin-top:3px">{d}</span></span>{chev}</a>'
    status=(f'<div class="pad" style="padding-top:2px"><div style="font-size:13px;font-weight:600">Messages are on</div><div class="meta">Bank senders only · kept on this phone, encrypted</div></div>')
    mode=f'<div class="pad" style="padding-top:2px">{chips(["Review first","Auto-add the confident ones"],"Review first")}<p class="meta" style="margin:8px 0 0;font-size:12.5px;line-height:1.4">Payments wait in your list. Nothing is added until you approve it.</p></div>'
    ign=f'<div style="display:flex;align-items:center;gap:12px;padding:10px 18px;min-height:56px;border-top:1px solid {LN}">{chipb(t,"ban",34,10)}<span class="grow" style="min-width:0"><b style="display:block;font-weight:600">HDFCBK</b><span class="meta" style="display:block">5 messages skipped</span></span>{link("Stop ignoring")}</div>'
    off=f'<div style="display:flex;align-items:center;gap:12px;padding:10px 18px;min-height:56px"><span class="grow" style="min-width:0"><b style="display:block;font-weight:600">Read bank messages</b><span class="meta" style="display:block">Turn off any time. Nothing leaves your phone</span></span>{tog(True)}</div>'
    o["F10-11-Bank-Messages-Settings"]=("Settings, Bank messages",page("Bank messages",
        status+h2("Capture")+off+h2("When a payment arrives")+mode+h2("Ignored","1")+ign
        +h2("Learned payees","4",link("See all"))+prow("Blinkit","Groceries","Picks for you",(True,True))+prow("BigBasket","Groceries","Asks you",(True,False))
        +f'<a href="#" style="display:flex;align-items:center;justify-content:center;gap:8px;min-height:44px;margin:14px 18px 0;color:{red};font-size:14px;font-weight:600;text-decoration:none"><span style="display:flex">{ic("trash",18)}</span>Delete captured messages</a>',
        btn("Done","btn2"),"F10-9a-Settings%s.dc.html"%L,t))
    return o
'''
exec(head+body,globals())
exec(g[g.index("for L,t in T.items():"):g.index("print(\"ok\")")],globals())
print("ok")

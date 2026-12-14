import re,shutil,json
g=open("../gen_f10.py").read()
exec(open("../gen_msgs.py").read()[:open("../gen_msgs.py").read().index("def screens")])
head=g[g.index("I.update("):g.index("    # F10-1 net worth")]
body='''
    # DESIGN-SYSTEM: section heading 16/600 with 28px above; no bands, no rules; rows 13px, a 15px name over a 12px meta line
    def H(txt,cnt="",first=False):
        return f'<div style="display:flex;align-items:baseline;gap:8px;padding:{14 if first else 28}px 18px 4px"><h2 style="margin:0;font-size:16px;font-weight:600" class="grow">{txt}</h2><span class="meta">{cnt}</span></div>'
    def IC(k): return f'<span style="flex:none;display:flex">{chipb(t,k,34,10)}</span>' if k else ''
    def R(n,m,right="",go=False,mono=False,ico=None):
        r=f'<span class="{"mn" if mono else ""}" style="font-size:15px;text-align:right">{right}</span>' if right else ''
        return f'<div style="display:flex;align-items:center;gap:12px;padding:13px 18px;min-height:56px">{IC(ico)}<span class="grow" style="min-width:0"><span style="display:block;font-size:15px">{n}</span><span class="meta" style="display:block">{m}</span></span>{r}{chev if go else ""}</div>'
    def RA(n,m,right,to,mono=False,ico=None):
        return R(n,m,right,True,mono,ico).replace('<div style="display:flex','<a href="%s" style="color:inherit;text-decoration:none;display:flex'%to,1)[:-6]+'</a>'
    def T_(n,m,on=True,ico=None):
        return f'<div style="display:flex;align-items:center;gap:12px;padding:13px 18px;min-height:56px">{IC(ico)}<span class="grow" style="min-width:0"><span style="display:block;font-size:15px">{n}</span><span class="meta" style="display:block">{m}</span></span>{tog(on)}</div>'
    link=lambda x:f'<a href="#" style="font-size:14px;font-weight:600;color:{AC};text-decoration:none;min-height:44px;display:flex;align-items:center">{x}</a>'
    inp=lambda lbl,val:f'<span style="flex:1;min-width:0"><span class="meta" style="display:block;margin-bottom:4px">{lbl}</span><span class="inp mn" style="display:flex;align-items:center;color:{INK}">{val}</span></span>'
    delbtn=lambda x:f'<a href="#" style="display:flex;align-items:center;justify-content:center;gap:8px;min-height:44px;margin:20px 18px 0;color:{red};font-size:14px;font-weight:600;text-decoration:none"><span style="display:flex">{ic("trash",18)}</span>{x}</a>'
    DONE=btn("Done","btn2")
    # Summary page language: a hero block (label, big number, meta, bar with two captions), then sections of name / value / thin bar rows
    TRK=t["trk"]; INK2="#B8BEC8" if L=="" else "#4A5666"; SFX="#8FE5F2" if L=="" else "#045E8C"
    nm=lambda x:f'<span class="mn" style="color:{INK}">{x}</span>'
    def HERO(label,big,acc,sub,bar,l,r):
        return (f'<div class="pad" style="padding-top:4px"><div style="font-size:14px;color:{INK2}">{label}</div><div class="mn" style="font-size:30px;font-weight:500;line-height:1.1;margin-top:2px;color:{INK}">{big}<span style="font-size:20px;color:{SFX}">{acc}</span></div><div style="font-size:14px;color:{INK2};margin-top:6px">{sub}</div>'
                f'{bar}<div style="display:flex;justify-content:space-between;margin-top:8px;font-size:13px;color:{INK2}"><span>{l}</span><span>{r}</span></div></div>')
    pbar=lambda pct:f'<div style="position:relative;height:10px;background:{TRK};border-radius:4px;margin-top:14px"><span style="position:absolute;left:0;top:0;bottom:0;width:{pct}%;background:{FL};border-radius:4px"></span></div>'
    tline=f'<div style="position:relative;height:10px;background:{TRK};border-radius:4px;margin-top:14px;overflow:hidden"><span style="position:absolute;left:0;top:0;bottom:0;width:29.2%;background:{MU};opacity:.5"></span><span style="position:absolute;right:0;top:0;bottom:0;width:8.3%;background:{MU};opacity:.5"></span></div><span style="position:relative;display:block;height:0"><span style="position:absolute;top:-14px;height:18px;left:37.5%;width:2px;background:{INK}"></span></span>'
    def BR(n,m,val,pct):
        return (f'<div style="padding:13px 18px 0"><div style="display:flex;align-items:baseline;gap:8px"><span class="grow" style="font-size:15px">{n}</span><span class="mn" style="font-size:15px;font-weight:500">{val}</span></div>'
                f'<div style="height:5px;background:{TRK};border-radius:4px;margin-top:6px;overflow:hidden"><span style="display:block;height:100%;width:{pct}%;background:{FL}"></span></div><div class="meta" style="margin-top:4px">{m}</div></div>')
    o["F10-9a-Settings"]=("Settings, the page",page("Settings",
        '<div style="height:10px"></div>'
        +RA("Bank messages","Review first, bank senders only","On","F10-11-Bank-Messages-Settings%s.dc.html"%L,ico="msg")
        +RA("Reminders",f'<span style="color:{warn};display:inline-flex;align-items:center;gap:4px">{ic("warn",13)}Not checked: reminders may not ring</span>',"09:00","F10-9-Reminders%s.dc.html"%L,True,"bell")
        +RA("Backup and export","Weekly backup is on","8 Dec","F10-10-Backup%s.dc.html"%L,True,"upload")
        +RA("Appearance","Follows the phone","Aurora","F9-8-Appearance%s.dc.html"%L,ico="palette")
        +R("Numbers","Grouping and decimals","Indian",True,ico="hash"),"","F10-9z-Calculator-Gear%s.dc.html"%L,t))
    o["F10-9-Reminders"]=("Settings, Reminders",page("Reminders",
        HERO("Reminders ring at","09:00","","Quiet 22:00 to 07:00",tline,"Quiet until 07:00","Quiet from 22:00")
        +H("Reminder time")+R("Bills and Due items ring at","Change it any time","09:00",True,True,"clock")
        +H("Quiet hours")+T_("Keep reminders quiet","One inside these hours waits until they end",True,"moon")+f'<div style="display:flex;gap:10px;padding:4px 18px 0">{inp("From","22:00")}{inp("Until","07:00")}</div>'
        +H("Reliable reminders")+R("Phone settings","Four settings so reminders still ring",f'<span style="color:{warn};display:inline-flex;align-items:center;gap:4px">{ic("warn",14)}Not checked</span>',True,False,"shield"),"","F10-9a-Settings%s.dc.html"%L,t))
    o["F10-10-Backup"]=("Settings, Backup and export",page("Backup and export",
        HERO("Last backup","8 Dec"," · 6 days ago","Kept on this phone",pbar(86),"Weekly backup is on","Next in "+nm("1")+" day")
        +H("Back up")+field("Passphrase","","One file with everything, locked with a passphrase").replace("Choose","Type a passphrase")+field("Passphrase again","","If you forget it, the file can't be opened").replace("Choose","Type it again")+f'<div class="pad" style="padding-top:12px">{btn("Save backup","btn2")}</div>'
        +H("Weekly backup")+T_("Back up every week","Kept on this phone only",True,"clock")
        +H("Restore")+R("Choose a backup file","Replaces what is on this phone","",True,False,"download")
        +H("Export")+R("Notes and expenses","Choose a date range","",True,False,"file"),"","F10-9a-Settings%s.dc.html"%L,t))
    o["F10-11-Bank-Messages-Settings"]=("Settings, Bank messages",page("Bank messages",
        HERO("Messages read this month","43"," · 37 recognised","Bank senders only · kept on this phone",pbar(86),nm("37")+" recognised",nm("6")+" need a look")
        +H("Capture")+T_("Read bank messages","Turn off any time. Nothing leaves your phone",True,"msg")
        +H("When a payment arrives")+f'<div class="pad" style="padding-top:4px">{chips(["Review first","Auto-add the confident ones"],"Review first")}<p class="meta" style="margin:8px 0 0;font-size:12.5px;line-height:1.4">Payments wait in your list. Nothing is added until you approve it.</p></div>'
        +H("Learned payees","4",)+BR("Blinkit","Groceries · picks for you","6 times",100)+BR("Uber","Transport · picks for you","4 times",66)+BR("BigBasket","Groceries · asks you","1 time",18)
        +f'<div style="padding:4px 18px 0">{link("See all 4")}</div>'
        +H("Ignored","1")+f'<div style="display:flex;align-items:center;gap:12px;padding:13px 18px;min-height:56px">{IC("ban")}<span class="grow" style="min-width:0"><span style="display:block;font-size:15px">HDFCBK</span><span class="meta" style="display:block">5 messages skipped</span></span>{link("Stop ignoring")}</div>'
        +delbtn("Delete captured messages"),"","F10-9a-Settings%s.dc.html"%L,t))
    return o
'''
I.update(hash='<path d="M4 9h16M4 15h16M10 3 8 21M16 3l-2 18"/>',palette='<circle cx="13.5" cy="6.5" r="1"/><circle cx="17.5" cy="10.5" r="1"/><circle cx="8.5" cy="7.5" r="1"/><circle cx="6.5" cy="12.5" r="1"/><path d="M12 2a10 10 0 0 0 0 20 2 2 0 0 0 2-2v-1a2 2 0 0 1 2-2h2a4 4 0 0 0 4-4 10 10 0 0 0-10-11z"/>',moon='<path d="M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5z"/>',shield='<path d="M12 3l8 3v6c0 4.5-3.2 8-8 9-4.8-1-8-4.5-8-9V6z"/><path d="m9 12 2 2 4-4"/>',upload='<path d="M12 16V4"/><path d="m7 9 5-5 5 5"/><path d="M5 21h14"/>',download='<path d="M12 4v12"/><path d="m7 11 5 5 5-5"/><path d="M5 21h14"/>',file='<path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z"/><path d="M14 3v5h5"/>',warn='<path d="M10.3 3.9 1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0z"/><path d="M12 9v4M12 17h.01"/>')
exec(head+body,globals())
exec(g[g.index("for L,t in T.items():"):g.index("print(\"ok\")")],globals())
print("ok")

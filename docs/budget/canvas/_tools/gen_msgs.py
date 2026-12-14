import re,shutil
P="/private/tmp/claude-502/-Users-vaibhavkumawat-Desktop-Personal-Cowork-Calculator/0369fb6b-27c6-4a64-a3fc-2c8bfd41604b/scratchpad/artifact-files/87e3d818-26fa-4833-bda8-9ec790928313/project/"
D="/Users/vaibhavkumawat/Desktop/Personal/Cowork/Calculator/docs/budget/canvas/"
T={"":dict(trk="#192334",bg="#081020",surf="#10192A",mut="#999FA8",ink="#F0F5FE",line="#2C3648",acc="#59E4F3",fill="#1F7E91",lbl="#B8BEC8",lim="#8FE5F2"),
   "-Light":dict(trk="#E9EEF5",bg="#FAFCFE",surf="#F0F5FB",mut="#5B6777",ink="#111B28",line="#DADEE5",acc="#045E8C",fill="#045E8C",lbl="#4A5666",lim="#045E8C")}
I=dict(user='<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/>',check='<circle cx="12" cy="12" r="10"/><path d="m8 12 3 3 5-6"/>',card='<rect width="20" height="14" x="2" y="5" rx="2"/><path d="M2 10h20"/>',wallet='<path d="M19 7V5a2 2 0 0 0-2-2H5a2 2 0 0 0 0 4h14v12H5a2 2 0 0 1-2-2V5"/><path d="M16 13h2"/>',msg='<path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/>',lock='<rect width="18" height="11" x="3" y="11" rx="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/>',phone='<rect width="14" height="20" x="5" y="2" rx="2"/><path d="M12 18h.01"/>',hand='<path d="M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20z"/><path d="m9 12 2 2 4-4"/>',cart='<circle cx="8" cy="21" r="1"/><circle cx="19" cy="21" r="1"/><path d="M2.05 2.05h2l2.66 12.42a2 2 0 0 0 2 1.58h9.78a2 2 0 0 0 1.95-1.57l1.65-7.43H5.12"/>',car='<path d="M19 17h2c.6 0 1-.4 1-1v-3c0-.9-.7-1.7-1.5-1.9C18.7 10.6 16 10 16 10s-1.3-1.4-2.2-2.3c-.5-.4-1.1-.7-1.8-.7H5c-.6 0-1.1.4-1.4.9l-1.4 2.9A3.7 3.7 0 0 0 2 12v4c0 .6.4 1 1 1h2"/><circle cx="7" cy="17" r="2"/><path d="M9 17h6"/><circle cx="17" cy="17" r="2"/>',send='<path d="m22 2-7 20-4-9-9-4Z"/><path d="M22 2 11 13"/>',ban='<circle cx="12" cy="12" r="10"/><path d="m4.9 4.9 14.2 14.2"/>',scan='<path d="M3 7V5a2 2 0 0 1 2-2h2M17 3h2a2 2 0 0 1 2 2v2M21 17v2a2 2 0 0 1-2 2h-2M7 21H5a2 2 0 0 1-2-2v-2"/><path d="M7 12h10"/>',gear='<circle cx="12" cy="12" r="3"/><path d="M12 2v3M12 19v3M4.9 4.9 7 7M17 17l2.1 2.1M2 12h3M19 12h3M4.9 19.1 7 17M17 7l2.1-2.1"/>')
ic=lambda k,s=20:f'<svg viewBox="0 0 24 24" width="{s}" height="{s}" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">{I[k]}</svg>'
def chipb(t,k,s=34,r=10): return f'<span class="mono-t" aria-hidden="true" style="width:{s}px;height:{s}px;border-radius:{r}px;background:{t["surf"]}">{ic(k,int(s*.58))}</span>'
def page(title,body,footer,back,t):
    return f'<div class="ph"><div class="hd"><a class="bk" href="{back}" aria-label="Back">←</a><h1 class="t grow">{title}</h1></div><div style="flex:1;min-height:0;overflow:hidden">{body}</div><div class="pad" style="padding-top:12px;padding-bottom:16px;border-top:1px solid {t["line"]}">{footer}</div></div>'
def screens(L,t):
    o={}
    chp=lambda x,sel=False,sm=36:'<span class="chip" style="min-height:%dpx;pointer-events:none;%s">%s</span>'%(sm,("border-color:"+t["fill"]+";border-width:2px;color:"+t["ink"]+";background:"+t["surf"]+";font-weight:500") if sel else "",x)
    LN=t["line"]; SF=t["surf"]; FL=t["fill"]; MU=t["mut"]; AC=t["acc"]
    REFRESH='<path d="M21 12a9 9 0 1 1-3-6.7L21 8"/><path d="M21 3v5h-5"/>'; I["REF"]=REFRESH
    amb="#F2B966" if L=="" else "#6B4200"
    chev='<svg viewBox="0 0 24 24" width="14" height="14" fill="none" aria-hidden="true" style="color:%s;flex:none"><path d="M9 6l6 6-6 6" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>'%MU
    def cb(on):
        return '<span style="flex:none;width:22px;height:22px;border-radius:6px;border:2px solid %s;background:%s;display:flex;align-items:center;justify-content:center;color:%s">%s</span>'%(FL if on else MU,FL if on else "transparent","#fff",'<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="m5 12 5 5 9-10"/></svg>' if on else "")
    def rrow(ico,n,m,a,on=True,warn=False):
        mid='<span class="grow" style="min-width:0"><b style="font-weight:600">%s</b><span class="meta" style="display:block;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">%s</span></span>'%(n,m)
        left=cb(on) if not warn else '<span style="flex:none;width:8px;height:8px;border-radius:50%%;background:%s;margin:0 7px"></span>'%amb
        right='<span class="amt mn">%s</span>%s'%(a,chev if warn else "")
        return '<div style="display:flex;align-items:center;gap:12px;padding:11px 18px">%s%s%s</div>'%(left,chipb(t,ico,34,10),mid+right)
    def status(checking):
        if checking:
            return ('<div class="pad" style="padding-top:2px"><div style="display:flex;align-items:center;gap:8px;min-height:44px"><span class="grow" style="font-size:13px;line-height:1.3;font-weight:500">Checking messages: 18 of 41<span class="meta" style="display:block;font-weight:400">Found 1 so far</span></span><a href="#" style="flex:none;min-height:44px;display:flex;align-items:center;padding:0 4px;color:%s;font:600 13px \'IBM Plex Sans\',sans-serif;text-decoration:none">Stop</a></div><div style="height:4px;border-radius:2px;background:%s;overflow:hidden"><i style="display:block;height:100%%;width:44%%;background:%s"></i></div></div>')%(MU,t["trk"],AC)
        return ('<div class="pad" style="display:flex;align-items:center;gap:8px;min-height:48px"><span class="grow" style="min-width:0;font-size:13px;line-height:1.3;font-weight:500">Up to date<span class="meta" style="display:block;font-weight:400">41 messages checked · 2 min ago</span></span><a href="#" style="flex:none;min-height:44px;display:flex;align-items:center;gap:5px;padding:0 4px;color:%s;font:600 13px \'IBM Plex Sans\',sans-serif;text-decoration:none">%s Check again</a></div>')%(AC,ic("REF",15))
    def pills(sel):
        items=[("All","43"),("Needs a look","6"),("Recognised","37"),("Not an expense","4")]
        out=''.join('<span class="chip" style="min-height:40px;pointer-events:none;%s">%s <span class="mn" style="font-size:12px;opacity:.8">%s</span></span>'%(("border-color:"+FL+";border-width:2px;color:"+t["ink"]+";background:"+SF+";font-weight:500") if n==sel else "",n,c) for n,c in items)
        out+='<span class="chip" style="min-height:40px;pointer-events:none;border-style:dashed;color:%s">This month <svg viewBox="0 0 24 24" width="12" height="12" fill="none" aria-hidden="true"><path d="M6 9l6 6 6-6" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg></span>'%AC
        return '<div class="pad" style="padding-top:2px"><div class="chips scr">%s</div></div>'%out
    def secbar(h,n,right=""):
        return '<div style="display:flex;align-items:baseline;gap:8px;padding:24px 18px 6px"><h2 style="margin:0;font-size:16px;font-weight:600" class="grow">%s <span class="meta" style="font-weight:400">%s</span></h2>%s</div>'%(h,n,right)
    def f75(checking):
        body=status(checking)+pills("All")
        body+=secbar("Needs a look","6",'<span style="font-size:13px;color:%s;font-weight:600">Review one by one</span>'%AC)
        body+=rrow("user","Ramesh K","UPI · ramesh.k@okhdfc · today","₹180",warn=True)+rrow("cart","Raju Stores","UPI · 15 Dec · unknown shop","₹420",warn=True)
        body+=secbar("Recognised","37",'<span style="font-size:13px;color:%s;font-weight:600">Select none</span>'%AC)
        body+=rrow("cart","Blinkit","Groceries · HDFC ••4412 · today","₹1,200")+rrow("car","Uber","Transport · Tata Neo ••4412 · 15 Dec","₹2,120")+rrow("cart","BigBasket","Groceries · ICICI ••9007 · 14 Dec","₹2,100")+rrow("cart","Swiggy","Food · HDFC ••4412 · 14 Dec","₹640")
        body+='<div style="padding:10px 18px;border-top:1px solid %s;font-size:13px;color:%s">Show 33 more</div>'%(LN,AC)
        foot='<a class="btn" href="#">Add 37 recognised · ₹41,820</a><p class="meta" style="margin:8px 0 0;text-align:center">Added payments leave this list. You can edit any entry later.</p>'
        return ("Add from messages" if not checking else "Checking messages",page("Add from messages",body,foot,"F3-7-Notifications%s.dc.html"%L,t))
    def f75c():
        card=('<div style="margin:6px 18px 0"><div style="display:flex;align-items:center;gap:12px;padding:6px 0 8px">%s<span class="grow"><b style="font-weight:600;font-size:18px">Ramesh K</b><span class="meta" style="display:block">ramesh.k@okhdfc · UPI</span></span><span class="amt mn" style="font-size:20px">₹180</span></div>'
          '<div class="meta" style="padding:0 0 10px">HDFC ••4412 · today, 1:42 pm · <span style="text-decoration:underline">See the message</span></div>'
          '<div style="padding:10px 0;border-top:1px solid %s"><div class="meta" style="margin-bottom:6px">Who is this?</div><div style="display:flex;gap:6px;flex-wrap:wrap">%s%s%s%s</div></div>'
          '<div style="padding:10px 0;border-top:1px solid %s"><div class="meta" style="margin-bottom:6px">What was it for?</div><div style="display:flex;gap:6px;flex-wrap:wrap">%s%s%s%s%s</div><div style="margin-top:8px;min-height:44px;border:1px solid %s;border-radius:10px;display:flex;align-items:center;padding:0 12px;color:%s;font-size:14px">Note, e.g. samosas</div></div>'
          '<div style="display:flex;align-items:center;gap:10px;padding:10px 0;border-top:1px solid %s"><span class="grow" style="font-size:14px">Use this for Ramesh K next time</span><span style="width:44px;height:26px;border-radius:13px;background:%s;position:relative;flex:none"><i style="position:absolute;right:3px;top:3px;width:20px;height:20px;border-radius:50%%;background:#fff"></i></span></div></div>')%(chipb(t,"hand",44,12),LN,chp("Shop"),chp("Person",True),chp("Bill or service"),chp("My own account"),LN,chp("Food",True),chp("Travel"),chp("Rent"),chp("Lent"),chp("Gift"),MU,MU,LN,FL)
        return ("Review one payment",page("Review payment",card,'<a class="btn" href="#">Add this expense</a><a class="btn2" href="#" style="margin-top:8px;min-height:44px;border:0;color:%s">Not an expense</a>'%MU,"F7-5-Add-From-Messages%s.dc.html"%L,t))
    def pills2(sel,items):
        out=''.join('<span class="chip" style="min-height:40px;pointer-events:none;%s">%s <span class="mn" style="font-size:12px;opacity:.8">%s</span></span>'%(("opacity:.45;" if c=="0" else "")+(("border-color:"+FL+";border-width:2px;color:"+t["ink"]+";background:"+SF+";font-weight:500") if n==sel else ""),n,c) for n,c in items)
        out+='<span class="chip" style="min-height:40px;pointer-events:none;border-style:dashed;color:%s">This month <svg viewBox="0 0 24 24" width="12" height="12" fill="none" aria-hidden="true"><path d="M6 9l6 6 6-6" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg></span>'%AC
        return '<div class="pad" style="padding-top:2px"><div class="chips scr">%s</div></div>'%out
    def status2(a,b):
        return ('<div class="pad" style="display:flex;align-items:center;gap:8px;min-height:48px"><span class="grow" style="min-width:0;font-size:13px;line-height:1.3;font-weight:500">%s<span class="meta" style="display:block;font-weight:400">%s</span></span><a href="#" style="flex:none;min-height:44px;display:flex;align-items:center;gap:5px;padding:0 4px;color:%s;font:600 13px \'IBM Plex Sans\',sans-serif;text-decoration:none">%s Check again</a></div>')%(a,b,AC,ic("REF",15))
    def irow(ico,n,m,a,act="Add anyway"):
        return '<div style="display:flex;align-items:center;gap:12px;padding:11px 18px">%s<span class="grow" style="min-width:0"><b style="font-weight:600">%s</b><span class="meta" style="display:block">%s</span></span><span class="amt mn" style="color:%s">%s</span><span style="flex:none;min-height:44px;display:flex;align-items:center;padding:0 2px;font-size:13px;font-weight:600;color:%s">%s</span></div>'%(chipb(t,ico,34,10),n,m,MU,a,AC,act)
    def toast(txt):
        return '<div style="margin:12px 18px 12px;min-height:48px;border:1px solid %s;border-radius:10px;background:%s;display:flex;align-items:center;gap:10px;padding:0 14px"><span class="grow" style="font-size:14px;font-weight:500">%s</span><span style="font-size:14px;font-weight:600;color:%s;min-height:44px;display:flex;align-items:center">Undo</span></div>'%(LN,SF,txt,AC)
    def f75d():
        big='<div style="display:flex;justify-content:center"><span style="width:68px;height:68px;border-radius:50%%;background:%s;border:1px solid %s;display:flex;align-items:center;justify-content:center;color:%s">%s</span></div>'%(SF,LN,AC,ic("check",34))
        trow=lambda a,b,v,go=False:'<div style="display:flex;align-items:center;gap:12px;padding:11px 18px;min-height:48px"><span class="grow" style="min-width:0"><span style="display:block">%s</span><span class="meta" style="display:block">%s</span></span><span class="amt mn">%s</span>%s</div>'%(a,b,v,chev if go else "")
        c=('<div class="pad" style="padding-top:28px;text-align:center">%s<h2 style="margin:18px 0 0;font-size:22px;font-weight:600">You are all caught up</h2><p class="meta" style="margin:6px 0 0;font-size:13px">41 messages checked</p></div>'
           +secbar("This check","")+trow("Added","37 payments","₹41,820")+trow("Not an expense","Card bills, transfers, ATM, refunds","4",True)+trow("Waiting for you","Nothing to review","0"))%big
        return ("Nothing new",page("Add from messages",status2("Up to date","Checked just now")+pills2("All",[("All","0"),("Needs a look","0"),("Recognised","0"),("Not an expense","4")])+c,'<a class="btn" href="#">Done</a>',"F3-7-Notifications%s.dc.html"%L,t))
    def f75e():
        body=status2("Up to date","41 messages checked · 2 min ago")+pills2("Not an expense",[("All","43"),("Needs a look","6"),("Recognised","37"),("Not an expense","4")])
        body+=secbar("Not an expense","4",'<span class="meta">Not in your spending</span>')
        body+=irow("card","HDFC card bill","HDFC ••4412 · 14 Dec","₹12,400","Mark paid")+irow("send","Self transfer","HDFC to ICICI · 14 Dec","₹5,000","Add")+irow("wallet","ATM withdrawal","HDFC ••4412 · 13 Dec","₹2,000","Add")+irow("send","Refund · Myntra","ICICI ••9007 · 12 Dec","₹899","Add refund")
        body+=secbar("Ignored senders","1",'')
        body+='<div style="display:flex;align-items:center;gap:12px;padding:11px 18px;min-height:48px"><span class="grow" style="min-width:0"><span style="display:block">HDFCBK</span><span class="meta" style="display:block">5 messages skipped</span></span><span style="flex:none;min-height:44px;display:flex;align-items:center;font-size:13px;font-weight:600;color:%s">Stop ignoring</span></div>'%AC
        return ("Not an expense filter",page("Add from messages",body,'<a class="btn2" href="#">Done</a>',"F3-7-Notifications%s.dc.html"%L,t))
    def f75f():
        body=toast("Added 37 · ₹41,820")+status2("Up to date","41 messages checked · just now")+pills2("All",[("All","6"),("Needs a look","6"),("Recognised","0"),("Not an expense","4")])
        body+=secbar("Needs a look","6")
        body+=rrow("user","Ramesh K","UPI · ramesh.k@okhdfc · today","₹180",warn=True)+rrow("cart","Raju Stores","UPI · 15 Dec · unknown shop","₹420",warn=True)+rrow("user","Mahesh T","UPI · 13 Dec","₹300",warn=True)+rrow("cart","Sai Medicals","UPI · 12 Dec · unknown shop","₹760",warn=True)
        body+='<div style="padding:10px 18px;border-top:1px solid %s;font-size:13px;color:%s">Show 2 more</div>'%(LN,AC)
        return ("Added, undo",page("Add from messages",body,'<a class="btn" href="#">Review 6 payments</a><p class="meta" style="margin:8px 0 0;text-align:center">Added payments leave this list.</p>',"F3-7-Notifications%s.dc.html"%L,t))
    o["F7-5d-Nothing-New"]=f75d()
    o["F7-5e-Not-An-Expense"]=f75e()
    o["F7-5f-Added-Undo"]=f75f()
    def cardpage(kind,back,prog=True,pos="1 of 6"):
        P=lambda a,b:'<div style="display:flex;gap:9px;padding:8px 0;border-top:1px solid %s"><span class="meta" style="width:96px;flex:none">%s</span><span class="grow">%s</span></div>'%(LN,a,b)
        progh=('<div class="pad" style="padding-top:2px"><div style="display:flex;align-items:baseline;gap:8px"><span class="grow" style="font-size:13px;font-weight:500">Needs a look</span><span class="mn meta">%s</span></div><div style="height:4px;border-radius:2px;background:%s;overflow:hidden;margin-top:6px"><i style="display:block;height:100%%;width:17%%;background:%s"></i></div></div>'%(pos,t["trk"],AC)) if prog else ''
        def sec(lbl,inner): return '<div style="padding:12px 0;border-top:1px solid %s"><div class="meta" style="margin-bottom:7px">%s</div>%s</div>'%(LN,lbl,inner)
        chips=lambda *a:'<div style="display:flex;gap:6px;flex-wrap:wrap">%s</div>'%''.join(a)
        def head(ico,name,sub,amt,when,tag=""):
            return '<div style="display:flex;align-items:center;gap:12px">%s<span class="grow" style="min-width:0"><b style="font-weight:600;font-size:19px">%s</b><span class="meta" style="display:block">%s</span></span><span class="amt mn" style="font-size:22px">%s</span></div><div class="meta" style="margin:8px 0 12px">%s</div>'%(chipb(t,ico,44,12),name,sub,amt,when)
        msg='<div style="display:flex;align-items:center;min-height:48px;border-top:1px solid %s;font-size:14px"><span class="grow">See the message</span>%s</div>'%(LN,chev)
        if kind=="spend":
            inner=head("user","Ramesh K","UPI · ramesh.k@okhdfc","₹180","HDFC ••4412 · today, 1:42 pm")+sec("Who is this?",chips(chp("Shop"),chp("Person",True),chp("Bill or service"),chp("My own account")))+sec("What was it for?",chips(chp("Food",True),chp("Travel"),chp("Rent"),chp("Lent"),chp("Gift"),chp("+ New")))+msg
            foot=('<div style="display:grid;grid-template-columns:.8fr 1.5fr 1fr;gap:8px"><a class="btn2" href="#" style="padding:0 6px;font-size:14px">Skip</a><a class="btn2" href="#" style="padding:0 6px;font-size:14px;gap:5px;white-space:nowrap">%s Not an expense</a><a class="btn" href="#" style="padding:0 6px">Add</a></div>')%ic("ban",15)
            ttl="Review payments"
        elif kind=="credit":
            inner=head("send","Myntra","Money in · UPI refund","+₹899","ICICI ••9007 · 14 Dec, 11:05 am")+sec("What is this?",chips(chp("Refund",True),chp("Income"),chp("Own account transfer"),chp("Other")))+sec("Refund of",chips(chp("Clothing",True),chp("Shopping"),chp("+ Pick an entry")))+msg
            foot=('<div style="display:grid;grid-template-columns:.8fr 1.5fr 1fr;gap:8px"><a class="btn2" href="#" style="padding:0 6px;font-size:14px">Skip</a><a class="btn2" href="#" style="padding:0 6px;font-size:14px;gap:5px;white-space:nowrap">%s Not money</a><a class="btn" href="#" style="padding:0 6px;white-space:nowrap">Add refund</a></div>')%ic("ban",15)
            ttl="Review payments"
        elif kind=="bill":
            inner=head("card","HDFC card bill","Card payment · not spending","₹12,400","HDFC ••4412 · 14 Dec, 9:10 am")+P("Card","HDFC Regalia ••4412")+P("Bill due","5 Jan")+P("Counted as","Bill paid, not an expense")+msg
            foot=('<div style="display:grid;grid-template-columns:1fr 1.25fr;gap:8px"><a class="btn2" href="#" style="padding:0 6px;font-size:14px">Skip</a><a class="btn" href="#" style="padding:0 6px">Mark bill paid</a></div>')
            ttl="Review payments"
        elif kind=="done":
            c='<div class="pad" style="padding-top:44px;text-align:center">%s<h2 style="margin:16px 0 0;font-size:20px;font-weight:600">6 reviewed</h2></div><div style="margin:18px 0 0">%s%s%s</div>'%(chipb(t,"check",56,16),
              ''.join('<div style="display:flex;align-items:center;gap:12px;padding:12px 18px;border-top:1px solid %s"><span class="grow">%s</span><span class="mn">%s</span></div>'%(LN,a,b) for a,b in (("Added","4 · ₹1,860"),("Not an expense","1"),("Skipped","1"))),'','')
            return ("All reviewed",page("Review payments",c,'<a class="btn" href="#">Done</a><a class="btn2" href="#" style="margin-top:8px">Review the 1 skipped</a>',back,t))
        else: # notexp
            inner=head("user","Ramesh K","UPI · ramesh.k@okhdfc","₹180","HDFC ••4412 · today, 1:42 pm")
            body=progh+toast("Marked not an expense")+'<div style="margin:16px 18px 0;border-top:1px solid %s">'%LN+'<div style="padding:12px 0;font-size:14px">Also ignore future messages from</div>'+chips(chp("HDFCBK"),chp("This payee only",True))+'</div>'
            return ("Not an expense, then ignore",page("Review payments",body,'<a class="btn" href="#">Next payment</a>',back,t))
        card=('<div style="margin:14px 18px 0;border:1px solid %s;border-radius:20px;background:%s;padding:16px 16px 4px">%s</div>'
          '<div style="margin:0 30px;height:7px;border:1px solid %s;border-top:0;border-radius:0 0 10px 10px"></div><div style="margin:0 44px;height:7px;border:1px solid %s;border-top:0;border-radius:0 0 10px 10px;opacity:.6"></div>')%(LN,SF,inner,LN,LN)
        return ("Review one payment",page(ttl,progh+card,foot,back,t))
    o["F7-3-SMS-Review"]=cardpage("spend","F7-5f-Added-Undo%s.dc.html"%L)
    o["F7-3b-Review-Money-In"]=cardpage("credit","F7-5f-Added-Undo%s.dc.html"%L,pos="2 of 6")
    o["F7-3c-Review-Card-Bill"]=cardpage("bill","F7-5f-Added-Undo%s.dc.html"%L,pos="3 of 6")
    o["F7-3d-Review-Done"]=cardpage("done","F7-3-SMS-Review%s.dc.html"%L)
    o["F7-3e-Not-Expense-Ignore"]=cardpage("notexp","F7-3-SMS-Review%s.dc.html"%L)
    o["F7-5c-Review-Payment"]=cardpage("spend","F7-5-Add-From-Messages%s.dc.html"%L,prog=False)
    o["F7-5-Add-From-Messages"]=f75(False)
    o["F7-5b-Checking-Messages"]=f75(True)
    tile=lambda k,h,s:f'<div style="display:flex;flex-direction:column;align-items:flex-start;min-height:112px;padding:12px;box-sizing:border-box;border:1px solid {t["line"]};border-radius:10px;background:{t["surf"]}">{ic(k,26)}<span style="margin-top:auto;font-weight:600;font-size:15px;line-height:1.25">{h}</span><span style="margin-top:2px;font-size:12px;color:{t["mut"]}">{s}</span></div>'
    arrow=f'<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="color:{t["acc"]};flex:none"><path d="M12 5v14"/><path d="m6 13 6 6 6-6"/></svg>'
    prev=f'<div style="margin:0 18px;padding:12px;border:1px solid {t["line"]};border-radius:10px;background:{t["surf"]}"><div style="font-size:12px;color:{t["mut"]}">Your bank sends</div><div style="font-size:13px;margin-top:2px;color:{t["lbl"]}">Rs.1,200 debited from a/c ••4412 to blinkit</div><div style="display:flex;justify-content:center;padding:6px 0">{arrow}</div><div style="display:flex;align-items:center;gap:10px"><span class="grow"><b style="font-weight:600">Blinkit</b><span class="meta" style="display:block">Groceries · UPI · HDFC 4412</span></span><span class="amt mn">₹1,200</span><span class="chip" style="min-height:36px;pointer-events:none;border-color:{t["acc"]};color:{t["acc"]}">Add</span></div></div>'
    def f74():
        st='<div class="pad" style="display:flex;align-items:center;gap:8px;min-height:48px"><span class="grow" style="min-width:0;font-size:13px;line-height:1.3;font-weight:500">Messages are off<span class="meta" style="display:block;font-weight:400">Nothing is being read</span></span></div>'
        c='<div class="pad" style="padding-top:44px;text-align:center">%s<h2 style="margin:18px 0 0;font-size:20px;font-weight:600">Stop typing every payment</h2><p class="meta" style="margin:6px auto 0;max-width:30ch;font-size:13px">Turn on bank messages and your payments wait here, ready to add.</p></div>'%('<div style="display:flex;justify-content:center"><span style="width:68px;height:68px;border-radius:50%%;background:%s;border:1px solid %s;display:flex;align-items:center;justify-content:center;color:%s">%s</span></div>'%(SF,LN,AC,ic("msg",32)))
        return ("Messages off",page("Add from messages",st+c,'<a class="btn" href="#">Turn on bank messages</a><a class="btn2" href="#" style="margin-top:8px">Type payments instead</a>',"F3-1-Home-Settled%s.dc.html"%L,t))
    o["F7-6-Capture-Explainer"]=("Messages off, with the explainer",page("Add from messages",f'<div class="pad" style="display:flex;align-items:center;min-height:44px"><span style="font-size:13px;font-weight:500;line-height:1.3">Messages are off<span class="meta" style="display:block;font-weight:400">Nothing is being read</span></span></div><div class="pad" style="padding-top:4px"><h2 style="margin:0;font-size:22px;font-weight:600;line-height:1.25">Stop typing every payment</h2><p class="lbl" style="margin:6px 0 12px;font-size:15px;max-width:36ch">Calc turns your bank messages into entries. You only tap Add.</p></div>{prev}<div class="pad" style="padding-top:14px"><div style="display:grid;grid-template-columns:1fr 1fr;gap:10px">{tile("phone","Stays on this phone","Encrypted, never sent")}{tile("lock","Only bank senders","Chats and OTPs ignored")}{tile("check","You decide","Each one needs a tap")}{tile("gear","Turn off any time","And delete what it holds")}</div></div><p class="meta pad" style="margin:12px 0 0;text-align:center">Next, Android asks once. Choose Allow.</p>','<a class="btn" href="#">Turn on bank messages</a><a class="btn2" href="#" style="margin-top:8px">Not now, I will type them</a>',f"F3-1-Home-Settled{L}.dc.html",t))
    step=lambda n,x:f'<div class="rw" style="align-items:center"><span class="mono-t" aria-hidden="true" style="width:34px;height:34px;border-radius:17px;background:{t["surf"]};font:600 15px \'IBM Plex Mono\',monospace">{n}</span><span class="grow" style="font-size:15px">{x}</span></div>'
    def bsec(h,d): return '<div style="padding:22px 18px 4px"><h2 style="margin:0;font-size:16px;font-weight:600">%s</h2><p class="meta" style="margin:3px 0 4px;font-size:12.5px">%s</p></div>'%(h,d)
    blk=('<div class="pad" style="padding-top:6px;display:flex;align-items:center;gap:12px">%s<span class="grow"><b style="font-weight:600;font-size:20px;display:block;line-height:1.25">Android did not allow it</b><span class="meta" style="display:block;margin-top:2px">Capture is off · Nothing was read</span></span></div>'%chipb(t,"ban",48,14)
         +bsec("If you tapped Don\'t allow","Android remembers your choice")+step(1,"Open Android settings")+step(2,"Tap Permissions, then SMS")+step(3,"Tap Allow")
         +bsec("If Android says Restricted setting","Phones block this for apps not installed from the Play Store")+step(1,"Open Android settings")+step(2,"Tap the three dots at the top right")+step(3,"Tap Allow restricted settings"))
    o["F7-6b-Capture-Blocked"]=("Capture blocked by Android",page("Add from messages",blk,'<a class="btn" href="#">Open Android settings</a><a class="btn2" href="#" style="margin-top:8px">I have allowed it, check again</a>',f"F7-6-Capture-Explainer{L}.dc.html",t))
    return o
src={L:open(P+f"F6-3-Add-Card{L}.dc.html").read() for L in T}
for L,t in T.items():
    s=src[L]; head=s[:s.index('<div class="ph"')]; tail=s[s.index('</x-dc>'):]
    head=head.replace("</style>",f".mono-t{{flex:none;display:flex;align-items:center;justify-content:center;color:{t['ink']}}}\n</style>",1)
    for name,(title,body) in screens(L,t).items():
        h=re.sub(r"<title>.*?</title>",f"<title>{title}{' · light' if L else ''}</title>",head)
        fn=f"{name}{L}.dc.html"; open(P+fn,"w").write(h+body+"\n"+tail); shutil.copy(P+fn,D+fn)
print("ok")

import re,shutil,json
g=open("../gen_f10.py").read()
exec(open("../gen_msgs.py").read()[:open("../gen_msgs.py").read().index("def screens")])
head=g[g.index("I.update("):g.index("    # F10-1 net worth")]
band=g[g.index("    def band("):g.index("    # Card page: the hub")]
I.update(search='<circle cx="11" cy="11" r="6.5"/><path d="m16 16 4.5 4.5"/>',tick='<path d="m5 12 5 5 9-10"/>',plus='<path d="M12 5v14M5 12h14"/>')
body='''
    down=f'<svg viewBox="0 0 24 24" width="18" height="18" fill="none" aria-hidden="true" style="color:{MU};flex:none"><path d="M6 9l6 6 6-6" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>'
    up=down.replace("M6 9l6 6 6-6","M6 15l6-6 6 6")
    def dd(lbl,val,hint="",req=True,href="#"):
        star=("<span style='color:%s'>*</span>"%red) if req else ""
        h=('<div class="meta" style="margin-top:4px;font-size:12px">%s</div>'%hint) if hint else ''
        return f'<div class="pad" style="padding-top:12px"><label class="meta">{lbl} {star}</label><a href="{href}" class="inp" style="margin-top:4px;display:flex;align-items:center;gap:8px;color:{INK if val else MU};text-decoration:none"><span class="grow">{val or "Choose"}</span>{down}</a>{h}</div>'
    def two(a,b): return f'<div style="display:flex;gap:10px;padding:0 18px">{a}{b}</div>'
    def mini(lbl,val,hint=""):
        return f'<span style="flex:1;min-width:0;padding-top:12px;display:block"><span class="meta" style="display:block">{lbl}</span><span class="inp mn" style="margin-top:4px;display:flex;align-items:center;color:{INK if val else MU}">{val}</span>'+(f'<span class="meta" style="display:block;margin-top:4px;font-size:12px">{hint}</span>' if hint else '')+'</span>'
    kinds=lambda sel:f'<div class="pad" style="padding-top:6px"><div class="meta" style="margin-bottom:6px">What are you adding?</div>{chips(["Credit card","Debit card","Bank account","Wallet"],sel)}</div>'
    def more(open_=True):
        hd=f'<div style="display:flex;align-items:center;min-height:52px;padding:0 18px;margin-top:12px;border-top:1px solid {LN}"><span class="grow"><b style="font-weight:600">More details</b> <span class="meta">Limit, bill days, reminder</span></span>{up if open_ else down}</div>'
        if not open_: return hd
        return (hd+two(mini("Credit limit (optional)","₹ 1,50,000"),mini("Payment due day","20"))+two(mini("Statement day","2"),"<span style='flex:1'></span>")
                +f'<div class="pad" style="padding-top:12px"><div class="meta" style="margin-bottom:6px">Remind me before the due date</div>{chips(["On the day","1 day","3 days","5 days"],"3 days")}</div>')
    NET=lambda sel:f'<div class="pad" style="padding-top:12px"><div class="meta" style="margin-bottom:6px">Network</div>{chips(["Visa","Mastercard","RuPay","Amex","Diners Club","Other"],sel)}</div>'
    BACK="F6-2-Manage-Methods%s.dc.html"%L
    def L_(h,items,sel=None,extra=""):
        out=f'<div class="pad" style="padding-top:2px"><div class="inp" style="display:flex;align-items:center;gap:8px;color:{MU}">{ic("search",18)}<span>Search</span></div></div>'
        for n in items:
            on=(n==sel)
            out+=f'<div style="display:flex;align-items:center;gap:12px;padding:9px 18px;min-height:52px;border-bottom:1px solid {LN}"><span class="grow" style="{"font-weight:600" if on else ""}">{n}</span>'+(f'<span style="color:{AC};display:flex">{ic("tick",20)}</span>' if on else '')+'</div>'
        out+=f'<div style="display:flex;align-items:center;gap:12px;padding:9px 18px;min-height:52px;color:{AC}"><span style="display:flex">{ic("plus",20)}</span><span class="grow" style="font-weight:600">{extra}</span></div>'
        return out
    # credit card, full page
    o["F6-3-Add-Card"]=("Add a card · credit card",page("Add a card or account",kinds("Credit card")
        +dd("Bank","HDFC Bank","Choose your bank",href="F6-3e-Pick-Bank%s.dc.html"%L)+dd("Card","Regalia","Cards from this bank. Not there? Choose “My card isn't listed”",href="F6-3f-Pick-Card%s.dc.html"%L)
        +field("Name it","HDFC Regalia","Filled in for you. Change it if you like",req=False)
        +NET("")+f'<div class="meta pad" style="margin-top:4px;font-size:12px">This card comes in more than one network. Pick yours</div>'
        +field("Last 4 digits","4412","",req=True,mono=True)+more(False),btn("Add"),BACK,t))
    o["F6-3h-Add-Card-More-Details"]=("Add a card · More details open",page("Add a card or account",f'<div class="meta pad" style="padding-top:8px">(the same page, scrolled down)</div>'+NET("Visa")+field("Last 4 digits","4412","",req=True,mono=True)+more(True),btn("Add"),BACK,t))
    o["F6-3e-Pick-Bank"]=("Choose a bank",page("Choose a bank",L_("",["HDFC Bank","ICICI Bank","State Bank of India","Axis Bank","Kotak Mahindra Bank","IDFC FIRST Bank","Yes Bank","IndusInd Bank","RBL Bank","Federal Bank"],"HDFC Bank","My bank isn't listed"),"","F6-3-Add-Card%s.dc.html"%L,t))
    o["F6-3f-Pick-Card"]=("Choose your card",page("Choose your HDFC card",L_("",["Regalia","Millennia","Swiggy HDFC Bank","Tata Neo","Infinia","Pixel"],"Regalia","My card isn't listed"),"","F6-3-Add-Card%s.dc.html"%L,t))
    o["F6-3g-Card-Not-Listed"]=("Add a card · not listed",page("Add a card or account",kinds("Credit card")
        +dd("Bank","HDFC Bank","",href="F6-3e-Pick-Bank%s.dc.html"%L)+dd("Card","My card isn't listed","",href="F6-3f-Pick-Card%s.dc.html"%L)
        +field("Name of the card","HDFC Pixel","Type the name as it is on the card, or your own name for it")+NET("Mastercard")+field("Last 4 digits","4412","",mono=True)+more(False),btn("Add"),BACK,t))
    o["F6-3b-Add-Debit"]=("Add a card · debit card",page("Add a card or account",kinds("Debit card")
        +dd("Bank","ICICI Bank","",href="F6-3e-Pick-Bank%s.dc.html"%L)+field("Name it","ICICI debit","",req=False)+NET("Visa")+field("Last 4 digits","2210","",mono=True)
        +f'<div class="pad" style="padding-top:12px"><div class="meta" style="margin-bottom:6px">Pays from</div>{chips(["HDFC · 4412","ICICI · 9007","+ Add account"],"ICICI · 9007")}</div>',btn("Add"),BACK,t))
    o["F6-3c-Add-Bank"]=("Add a bank account",page("Add a card or account",kinds("Bank account")
        +dd("Bank","HDFC Bank","",href="F6-3e-Pick-Bank%s.dc.html"%L)+field("Name it","HDFC Savings","",req=False)+field("Last 4 digits of the account number","4412","",mono=True),btn("Add"),BACK,t))
    o["F6-3d-Add-Wallet"]=("Add a wallet",page("Add a card or account",kinds("Wallet")
        +f'<div class="pad" style="padding-top:12px"><div class="meta" style="margin-bottom:6px">Wallet</div>{chips(["Paytm","PhonePe","Amazon Pay","Mobikwik","Freecharge","+ Add wallet"],"PhonePe")}</div>'+field("Name it (optional)","","",req=False),btn("Add"),BACK,t))
    return o
'''
exec(head+band+body,globals())
tail=g[g.index("for L,t in T.items():"):g.index("print(\"ok\")")]
exec(tail,globals())
print("ok")

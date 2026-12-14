import re,shutil,json
P="/private/tmp/claude-502/-Users-vaibhavkumawat-Desktop-Personal-Cowork-Calculator/0369fb6b-27c6-4a64-a3fc-2c8bfd41604b/scratchpad/artifact-files/87e3d818-26fa-4833-bda8-9ec790928313/project/"
D="/Users/vaibhavkumawat/Desktop/Personal/Cowork/Calculator/docs/budget/canvas/"
FILES={"credit":"F6-3-Add-Card","debit":"F6-3b-Add-Debit","bank":"F6-3c-Add-Bank","wallet":"F6-3d-Add-Wallet"}
TYPES=[("credit","Credit card"),("debit","Debit card"),("bank","Bank account"),("wallet","Wallet")]
def chips(items,sel,two=True,add=None):
    out=''.join(f'<button class="chip" type="button" aria-pressed="{"true" if x==sel else "false"}">{x}</button>' for x in items)
    if add: out+=f'<button class="chip new" type="button"><span aria-hidden="true">+</span> {add}</button>'
    return f'<div class="chips {"scr2" if two else "scr"}">{out}</div>'
def grp(label,body,opt=False):
    o=' <span style="opacity:.8">(optional)</span>' if opt else ''
    return f'<div class="pgrp"><div class="pglbl"><span class="grow">{label}{o}</span></div>{body}</div>'
def fld(label,id_,val,req=False,opt=False,mono=False,flex=1,ph=""):
    star=' <span class="req" aria-hidden="true">*</span>' if req else ''
    o=' (optional)' if opt else ''
    cls="inp mn" if mono else "inp"
    num='inputmode="numeric" ' if mono else ''
    ar='aria-required="true" ' if req else ''
    return f'<div style="flex:{flex}"><label class="meta" for="{id_}">{label}{o}{star}</label><input class="{cls}" id="{id_}" type="text" {num}value="{val}" {ar}style="margin-top:4px"></div>'
def row(*f): return f'<div class="pad" style="padding-top:10px;display:flex;gap:9px">{"".join(f)}</div>'
BANKS=["HDFC","ICICI","SBI","Axis","Kotak","Yes Bank","IDFC First"]
NETS=["Visa","Mastercard","RuPay","Amex","Diners Club","Other"]
def form(kind,L):
    typ=''.join(f'<a class="chip" href="{FILES[k]}{L}.dc.html" aria-pressed="{"true" if k==kind else "false"}" style="min-height:40px">{n}</a>' for k,n in TYPES)
    b=grp("What are you adding?",f'<div class="chips scr">{typ}</div>')
    if kind=="credit":
        b+=grp("Network",chips(NETS,"Visa"))+grp("Bank",chips(BANKS,"ICICI",add="Add bank"))
        b+=row(fld("Name it","nn","Amazon Pay"))
        b+=row(fld("Last 4 digits","l4","9007",req=True,mono=True),fld("Credit limit","cl","",opt=True,mono=True))
        b+=row(fld("Statement day","bd","2",mono=True),fld("Payment due day","dd","20",mono=True))
        b+=grp("Remind me before the due date",chips(["On the day","1 day","3 days","5 days"],"3 days",two=False))
    elif kind=="debit":
        b+=grp("Network",chips(NETS,"RuPay"))+grp("Bank",chips(BANKS,"HDFC",add="Add bank"))
        b+=row(fld("Name it","nn","HDFC debit"))
        b+=row(fld("Last 4 digits","l4","2210",req=True,mono=True))
        b+=grp("Pays from",chips(["HDFC · 4412","ICICI · 9007"],"HDFC · 4412",two=False,add="Add account"))
    elif kind=="bank":
        b+=grp("Bank",chips(BANKS,"HDFC",add="Add bank"))
        b+=row(fld("Name it","nn","HDFC salary"))
        b+=row(fld("Last 4 digits of the account number","l4","4412",req=True,mono=True))
    else:
        b+=grp("Wallet",chips(["Paytm","PhonePe","Amazon Pay","Mobikwik","Freecharge"],"Paytm",add="Add wallet"))
        b+=row(fld("Name it","nn","Paytm wallet",opt=True))
    return b
src={L:open(P+f"F6-3-Add-Card{L}.dc.html").read() for L in ("","-Light")}
for L in ("","-Light"):
    s=src[L]; head=s[:s.index('<div class="ph"')]; tail=s[s.index('</x-dc>'):]
    for kind,fn in FILES.items():
        title={"credit":"Add a card","debit":"Add a debit card","bank":"Add a bank account","wallet":"Add a wallet"}[kind]
        body=f'''<div class="ph">
  <div class="hd"><a class="bk" href="F6-2-Manage-Methods{L}.dc.html" aria-label="Back">←</a><h1 class="t grow">Cards and accounts</h1></div>
  <div class="pad" style="padding-top:2px;opacity:0.3"></div>
  <div class="scrim"></div>
  <div class="sht">
    <div class="hd" style="padding-top:13px"><h1 class="t grow">Add a card or account</h1>
      <button class="x" type="button" aria-label="Close">✕</button></div>
    {form(kind,L)}
    <div class="pad" style="padding-top:14px">
      <a class="btn" href="F6-2-Manage-Methods{L}.dc.html">Add</a>
    </div>
  </div>
</div>
'''
        h=re.sub(r"<title>.*?</title>",f"<title>{title}{' · light' if L else ''}</title>",head)
        out=P+f"{fn}{L}.dc.html"; open(out,"w").write(h+body+tail); shutil.copy(out,D+f"{fn}{L}.dc.html")
print("ok")

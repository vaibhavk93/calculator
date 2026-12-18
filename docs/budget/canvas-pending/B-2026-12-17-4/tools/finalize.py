import json,shutil,sys,os,re
sys.path.insert(0,'/private/tmp/claude-502/-Users-vaibhavkumawat-Desktop-Personal-Cowork-Calculator/bf733ef5-a8cf-4948-b4f2-0bf4a816b1b1/scratchpad/tools')
from lib import *
excl=sys.argv[1:]   # new board stems to leave out
redir={'F10-13-Privacy':'F10-9a-Settings','F10-10c-Backup-Locked':'F10-10-Backup','F10-9d-Reminders-Test-Sent':'F10-9-Reminders'}
S=json.load(open(SCR+'/out/summary.json'))
full=OUT+'project_full/'
mine=[]
for stem in list(S['changed'])+[s for s,_,_ in S['new_boards']]:
    for th in ('dark','light'):
        mine.append(stem_for(stem,th)+'.dc.html')
for n in mine:
    t=open(full+n).read()
    for e in excl:
        for th,suf in (('dark',''),('light','-Light')):
            t=t.replace(e+suf+'.dc.html', redir[e]+suf+'.dc.html')
    open(OUTP+n,'w').write(t)
c=json.load(open(full+'canvas.json'))
for e in excl:
    for suf in ('','-Light'):
        n=e+suf+'.dc.html'
        c['boards'].pop(n,None)
        if n in c['order']: c['order'].remove(n)
# keep column positions compact? leave gaps
json.dump(c,open(OUTP+'canvas.json','w'),ensure_ascii=False)
keep=[n for n in mine if not any(n.startswith(e+'.') or n.startswith(e+'-Light.') for e in excl)]
for e in excl:
    for suf in ('','-Light'):
        p=OUTP+e+suf+'.dc.html'
        if os.path.exists(p): os.remove(p)
files={'project/'+n:'project/'+n for n in sorted(keep)}
json.dump(files,open(SCR+'/out/files.json','w'))
print(len(files))

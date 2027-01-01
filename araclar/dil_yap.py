import json,os;K=os.path.dirname(os.path.abspath(__file__))
T=json.load(open(K+'/ceviri/temel.json'))
import glob
for f in sorted(glob.glob(K+'/ceviri/ek*.txt')):
    for l in open(f):
        p=l.rstrip('\n').split('|')
        if len(p)==3:T[p[0]]=[p[1],p[2]]
        elif l.strip():print('bozuk',l[:80])
import os;os.makedirs(K+'/../www/dil',exist_ok=True)
for i,k in enumerate(['en','ar']):
    open(K+f'/../www/dil/{k}.js','w').write('window.SOZ='+json.dumps({a:b[i] for a,b in T.items()},ensure_ascii=False,separators=(',',':'))+';\n')
print(len(T),[os.path.getsize(K+f'/../www/dil/{k}.js') for k in('en','ar')])

# Corta o silêncio, nivela e comprime as vozes da rádio: python falas.py <pasta das vozes> <jogo> <falas.json: { quem: [textos] }>
# A pasta tem <chave>.mp3 e lista.json { chave: { t: texto } }; a chave é a de js/musica/locutor.js
import sys,os,json,glob,subprocess,numpy as np
from scipy import signal
from concurrent.futures import ThreadPoolExecutor
from mede import le,peso,env,FF
SR=48000; P=sys.argv[1]; JOGO=sys.argv[2]; L=json.load(open(P+'/lista.json',encoding='utf-8')); Q={t for q in json.load(open(sys.argv[3],encoding='utf-8')).values() for t in q}
def nivela(a,alvo=-18.5):
    p=peso(a,SR)**2; n=int(.05*SR); k=len(p)//n; m=p[:k*n].reshape(k,n).mean(1); v=m[m>m.max()*10**-2.5]; g=10**((alvo-10*np.log10(v.mean()+1e-12))/20); y=a*g
    e=np.abs(y); pk=signal.lfilter([1],[1,-np.exp(-1/(.06*SR))],e*(1-np.exp(-1/(.06*SR)))); T=.8; q=np.where(np.abs(y)>T,np.sign(y)*(T+(1-T)*np.tanh((np.abs(y)-T)/(1-T))*.95),y); return q,20*np.log10(g),20*np.log10(np.abs(y).max()+1e-9)
def faz(k):
    a=le(f'{P}/{k}.mp3'); e=env(a,SR,10); on=np.where(e>e.max()*10**(-38/20))[0]; i=max(0,int((on[0]*.01-.03)*SR)); f=min(len(a),int((on[-1]*.01+.14)*SR)); a=signal.sosfilt(signal.butter(2,75,'highpass',fs=SR,output='sos'),a[i:f]); a[-int(.05*SR):]*=np.linspace(1,0,int(.05*SR)); y,g,p=nivela(a)
    r=subprocess.run([FF,'-v','error','-f','f32le','-ar',str(SR),'-ac','1','-i','-','-ar','24000','-c:a','libmp3lame','-b:a','40k','-write_xing','0','-id3v2_version','0','-map_metadata','-1','-f','mp3','-'],input=y.astype(np.float32).tobytes(),capture_output=True); assert len(r.stdout)>500,(k,r.stderr[:200])
    open(f'{JOGO}/assets/musicas/fala_{k}.mp3','wb').write(r.stdout); d=len(y)/SR; return k,round(d,2),len(r.stdout),g,p,len(L[k]['t'])/d
K=[k for k in L if L[k]['t'] in Q]
for f in glob.glob(JOGO+'/assets/musicas/fala_*.mp3'):
    if os.path.basename(f)[5:-4] not in K: os.remove(f)
with ThreadPoolExecutor(6) as x: R=list(x.map(faz,K))
open(JOGO+'/js/musica/lista_falas.js','w',encoding='utf-8',newline='\n').write('// Feito por ferramentas/falas.py: que frases têm voz gravada (assets/musicas/fala_<chave>.mp3) e quantos segundos duram.\nexport const FALAS = { '+', '.join(f"'{k}': {d}" if not k.isidentifier() else f'{k}: {d}' for k,d,*_ in sorted(R))+' };\n')
v=np.array([r[5] for r in R]); print(len(R),'falas',round(sum(r[2] for r in R)/1e6,2),'MB',round(sum(r[1] for r in R)),'s; ganho',round(min(r[3] for r in R),1),round(max(r[3] for r in R),1),'pico',round(max(r[4] for r in R),1),'letras/s',np.percentile(v,[0,5,50,95,100]).round(1))
for r in sorted(R,key=lambda r:r[5])[:5]+sorted(R,key=lambda r:-r[5])[:5]: print(round(r[5],1),r[1],L[r[0]]['t'][:70])
print('por gravar:',[t for t in Q if t not in {L[k]['t'] for k in L}][:3])

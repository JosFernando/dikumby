# Medir o som: abrir com o ffmpeg (variável FFMPEG), volume sentido e envolvente
import sys,os,json,subprocess,numpy as np
from scipy import signal
from concurrent.futures import ThreadPoolExecutor
FF=os.environ.get('FFMPEG','ffmpeg'); SR=48000
def le(p,sr=SR):
    r=subprocess.run([FF,'-v','error','-i',p,'-ac','1','-ar',str(sr),'-f','f32le','-'],capture_output=True); return np.frombuffer(r.stdout,dtype=np.float32).astype(np.float64)
def peso(a,sr):
    # K-weighting aproximado: prateleira de agudos +4 dB e corte de graves
    f0=1681.97;G=3.99984;Q=0.70717;K=np.tan(np.pi*f0/sr);Vh=10**(G/20);Vb=Vh**0.49967;a0=1+K/Q+K*K
    b=[(Vh+Vb*K/Q+K*K)/a0,2*(K*K-Vh)/a0,(Vh-Vb*K/Q+K*K)/a0];A=[1,2*(K*K-1)/a0,(1-K/Q+K*K)/a0]; x=signal.lfilter(b,A,a)
    f0=38.135;Q=0.50033;K=np.tan(np.pi*f0/sr);d=1+K/Q+K*K; return signal.lfilter([1/d,-2/d,1/d],[1,2*(K*K-1)/d,(1-K/Q+K*K)/d],x)
def nivel(a,sr,j=0.1):
    # volume que se sente: o ponto mais forte numa janela curta (toques) — em dB
    p=peso(a,sr)**2; n=max(1,int(j*sr)); 
    if len(p)<n: p=np.pad(p,(0,n-len(p)))
    c=np.cumsum(np.concatenate([[0],p])); m=(c[n:]-c[:-n]).max()/n; return 10*np.log10(m+1e-12)
def medio(a,sr): p=peso(a,sr)**2; return 10*np.log10(p.mean()+1e-12)
def env(a,sr,ms=5):
    n=int(sr*ms/1000); k=len(a)//n; return np.sqrt((a[:k*n].reshape(k,n)**2).mean(1)+1e-14)
def toques(a,sr,db=-22,junta=0.09):
    # instantes em que começa cada pancada
    e=env(a,sr,4); E=20*np.log10(e); pk=E.max(); L=[]; ult=-9
    for i in range(3,len(E)):
        t=i*0.004
        if E[i]>pk+db and E[i]-E[max(0,i-5):i-1].min()>9 and t-ult>junta: L.append(round(t,3)); ult=t
    return L
def tom(a,sr,lo,hi):
    x=signal.decimate(a,4) if sr>30000 else a; s=sr/4 if sr>30000 else sr; n=len(x); x=x-x.mean(); F=np.fft.rfft(x,2*n); r=np.fft.irfft(np.abs(F)**2)[:n]; r/=r[0]+1e-12; r=r/(1-np.arange(n)/n*0.98); i0,i1=int(s/hi),min(n-2,int(s/lo)); i=i0+int(np.argmax(r[i0:i1])); return s/i, r[i]
if __name__=='__main__':
    P=S+'musicas/sfx/mp3/'; N=sorted(f[:-4] for f in os.listdir(P) if f.endswith('.mp3'))
    with ThreadPoolExecutor(6) as x: A=dict(zip(N,x.map(lambda n:le(P+n+'.mp3'),N)))
    V=json.load(open(S+'musicas/sfx/velho/_.json')); W={}
    for n,v in V.items(): a=np.fromfile(S+'musicas/sfx/velho/'+n+'.f32',dtype=np.float32).astype(float); W[n]={'nv':round(nivel(a,v['sr']),1),'md':round(medio(a,v['sr']),1),'pk':round(float(np.abs(a).max()),2),'d':v['d']}
    json.dump(W,open(S+'musicas/sfx/velho/medidas.json','w'))
    for n in N:
        a=A[n]; e=env(a,SR); lim=e.max()*10**(-46/20); on=np.where(e>lim)[0]; ini,fim=on[0]*0.005,(on[-1]+1)*0.005; X=np.abs(np.fft.rfft(a*np.hanning(len(a))))**2; f=np.fft.rfftfreq(len(a),1/SR); cen=(X*f).sum()/X.sum(); T=toques(a,SR); w=W.get(n) or W.get(n+'1') or {}
        print(f"{n:11}{len(a)/SR:5.1f}s {ini:4.2f}-{fim:4.2f} pk{np.abs(a).max():4.2f} nv{nivel(a,SR):6.1f} md{medio(a,SR):6.1f} c{cen:6.0f} t{len(T)} {str(T[:9])[:56]:57}| {w.get('nv','')} {w.get('d','')}")

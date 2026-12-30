# Corta, nivela e empacota os efeitos gravados: python sons.py <pasta dos mp3 brutos> <jogo>
import sys,os,json,subprocess,hashlib,re,numpy as np
from scipy import signal
from concurrent.futures import ThreadPoolExecutor
from mede import le,peso,nivel,medio,env,FF
SR=48000; P=sys.argv[1]; JOGO=sys.argv[2]; V=json.load(open(os.path.dirname(os.path.abspath(__file__))+'/niveis.json'))
# pacote a: o que se ouve logo; b: a cidade; c: o que é raro
# tipo s=toque (corte máximo em s), v=série (quantos, duração máxima), l=laço (duração; 0 = o ficheiro inteiro já dá a volta)
T='''a s_alc v 4 .3|a s_ter v 4 .3|a s_are v 4 .3|a s_mos v 4 .3|a d_abre s .7|a d_fecha s .8|a m_arranca s 1.3|a m_caixa s .5|a v_chapa1 s .9|a v_chapa2 s 1.2|a g_soco v 4 .35|a g_ar s .35|a a_buzina s .5
a u_toque s .25|a u_abre s .6|a u_fecha s .5|a u_erro s .6|a u_kumbu s .8|a u_ganha s 1.8|a u_perde s 2|a n_ks s 1.1|a n_mr s 1|a b_sino l .3|a b_quad l .25|a o_tique s .16|a o_toque s .3|a o_baque s .4|a o_pano s .5|a o_papel s .7|a o_sopro s .8|a o_metal s .6
a e_carro_r l 2.6|a e_carro l 2.6|a e_carro_a l 2.6|a z_carro l .8|a p_rola l 3|a p_vento l 3|a a_transito l 0|a a_vento l 0|a a_mar l 0|a a_povo l 0|a p_chia l 2.6
b s_erv v 3 .3|b s_mad v 4 .3|b s_met v 4 .35|b s_agu v 4 .4|b g_pontape v 3 .45|b g_bastao s .35|b g_ferro s .5|b g_guarda s .3|b g_queda s .8|b v_chapa3 s 1.6|b v_vidro s 1.4|b w_esf v 4 .5|b w_dor v 4 .6|b w_susto s 1|b w_riso s 1.6|b w_claque s 3|b w_apito s .7|b w_assobio s 1.6
b t_pistola s .8|b t_cano s 1|b t_longo s .7|b t_vazio s .2|b t_cauda s 1.8|b x_boom s 2.4|b d_pau s .8|b d_pauf s .5|b d_chapa s 1.1|b d_loja s 1.4|b d_cofre s 1|b m_ar s .8|b m_turbo s .5|b m_estalo s .25
b o_chaves s 1|b o_agua s .7|b o_terra s .6|b o_foto s .5|b o_fecho s .7|b o_verte s 1.8|b o_pneu s 1.2|b o_chave s 1.4|b o_come s 1.4|b o_bebe s 1.4|b u_telefone s 1.5|b u_chiado l 3
b e_velho_r l 2.6|b e_velho l 2.6|b e_diesel_r l 2.8|b e_diesel_a l 2.6|b e_mota_r l 2.4|b e_mota l 2.4|b e_mota_a l 2.4|b e_bici l 2|b z_camiao l .8|b z_mota l .8|b r_sirene l 0|b p_terra l 3|b p_agua l 3
b a_grilo l 4|b a_cigarra l 3|b a_gerador l 2.6|b a_chuva l 4|b a_chapa l 4|b a_miudos l 0|b a_sala l 0|b a_onda s 4.2|b a_gaivota s 1.4|b a_cao s .4|b a_galo s 2|b a_passaro s 1.6|b a_martelo s .4|b a_rebarba s 1.6|b a_sino s 2.4|b l_teclas l 0|b l_frita l 3|b l_banho l 3
c e_desp_r l 2.6|c e_desp l 2.6|c e_desp_a l 2.6|c e_barco l 2.6|c e_aviao l 2.6|c e_rotor l 0|c e_electrico l 3|c f_navio s 3.6|c f_sobe s 1.6|c f_abre s 2.6|c f_crepita s 1.8|c x_trov1 s 3.4|c x_trov2 s 4.6|c a_obra l 0|c a_bebe s 2|c r_alarme l 2.4
b d_bate s 1.1|b g_palma1 s .3|b g_palma2 s .3|b w_murm_f s 2.6|b w_murm_m s 2.6|b a_pregao1 s 4|b a_pregao2 s 4|c a_cabra s 1.1|c a_rosna s 1.3|c b_bombo s .4|c l_maquina l 2.6|c l_betao l 3|c d_portao l 2.6'''
FINO={'a_cigarra','a_grilo','a_chuva','l_banho','l_frita','v_vidro','u_kumbu','o_metal','g_ferro','m_ar','e_bici','a_passaro','w_apito','s_agu','o_agua','a_onda','a_mar','o_papel','o_chaves'}
def corta_vazio(a,db=-45,antes=.004):
    e=env(a,SR,2); pk=e.max(); on=np.where(e>pk*10**(-26/20))[0]; i=max(0,int(on[0]*.002*SR-antes*SR)); viv=np.where(e>pk*10**(db/20))[0]; return a[i:int((viv[-1]+1)*.002*SR)]
def apaga(a,seg): n=min(len(a)//2,int(seg*SR)); a=a.copy(); a[-n:]*=np.cos(np.linspace(0,np.pi/2,n))**2; k=int(.0015*SR); a[:k]*=np.linspace(0,1,k); return a
def pancadas(a,junta):
    e=env(a,SR,5); L=20*np.log10(e/e.max()); O=[]
    for i in range(2,len(L)):
        if L[i]>-24 and L[i]-L[max(0,i-6):max(1,i-1)].min()>8 and (not O or (i-O[-1])*.005>junta): O.append(i)
    return [i*.005 for i in O]
def serie(a,n,mx,junta=.27):
    O=pancadas(a,junta); C=[]
    for j,t in enumerate(O):
        f=min(t+mx,(O[j+1]-.02) if j+1<len(O) else 9,len(a)/SR); 
        if f-t<.07: continue
        x=a[max(0,int((t-.012)*SR)):int(f*SR)]; C.append((nivel(x,SR),t,x))
    if not C: return []
    med=np.median([c[0] for c in C]); C.sort(key=lambda c:abs(c[0]-med)); return [apaga(c[2],.05) for c in sorted(C[:n],key=lambda c:c[1])]
def volta(a,T):
    # laço próprio: procura o par de sítios que mais se parecem e cose-os
    N=int(T*SR); j=int(.06*SR); mel=None; x=signal.decimate(a,6); s=SR//6; w=int(.12*s); base=int(.2*s)
    for t0 in range(base,max(base+1,min(len(x)-int(T*1.25*s)-w,int(2.2*s))),int(.05*s)):
        r=x[t0:t0+w]; er=np.sqrt((r*r).sum())+1e-9; ini=t0+int(T*.8*s); fim=min(len(x)-w,t0+int(T*1.2*s)); b=x[ini:fim+w]
        if len(b)<=w: continue
        c=signal.correlate(b,r,'valid'); q=np.sqrt(np.convolve(b*b,np.ones(w),'valid'))*er+1e-9; k=c/q; i=int(np.argmax(k)); 
        if mel is None or k[i]>mel[0]: mel=(k[i],t0*6,(ini+i)*6)
    k,i0,i1=mel; r=a[i0:i0+j]; best=max(range(-9,10),key=lambda d:(a[i1+d:i1+d+j]*r).sum()); i1+=best; n=i1-i0; y=a[i0:i1].copy(); f=np.linspace(0,1,j); 
    if k>.5: g,h=f,1-f
    else: g,h=np.sin(f*np.pi/2),np.cos(f*np.pi/2)
    y[:j]=a[i0:i0+j]*g+a[i1:i1+j]*h; return y,k
def alarga(y): n=len(y); a=int(.1*SR); b=int(.16*SR); R=np.concatenate([y,y,y]) if n<b+a else np.concatenate([y[-a:],y,y[:b]]); return R if n>=b+a else np.tile(y,2+int(np.ceil((a+b)/n)))[(-a)%n:][:n+a+b] if n>a else np.tile(y,9)[(-a)%n:][:n+a+b]
def salto(a):
    # o ficheiro já dá a volta? compara a costura com o resto
    j=int(.03*SR); d=np.abs(np.diff(np.concatenate([a[-j:],a[:j]]))); m=np.abs(np.diff(a)); e=env(a,SR,50); return d[j-3:j+3].max()/(np.percentile(m,99.9)+1e-9), 20*np.log10((e[-2:].mean()+1e-9)/(e[:2].mean()+1e-9))
NOVO_NV={}
def bruto(n):
    if n=='g_ar': a=le(P+'/o_sopro.mp3'); a=signal.resample_poly(a,10,17); return signal.sosfilt(signal.butter(2,250,'highpass',fs=SR,output='sos'),a)
    if n=='m_estalo': a=corta_vazio(le(P+'/t_pistola.mp3')); return signal.sosfilt(signal.butter(2,1900,fs=SR,output='sos'),signal.resample_poly(a,6,5))[:int(.24*SR)]
    if n=='a_buzina': a=le(P+'/z_carro.mp3'); return a[SR:SR+int(.5*SR)]
    return le(P+'/'+n+'.mp3')
def alvo(n):
    for k in (n,n+'1',n.rstrip('1234')): 
        if k in V and k!='r_branco': return V[k]['nv']
    return -20 if re.match('[ezrpl]_|a_',n) else -21.5
def codifica(a,fino,laco):
    pk=np.abs(a).max()+1e-9; a=a/pk*.8; sr,kb=(32000,56) if fino else (32000,48) if not laco else (24000,32)
    r=subprocess.run([FF,'-v','error','-f','f32le','-ar',str(SR),'-ac','1','-i','-','-ar',str(sr),'-c:a','libmp3lame','-b:a',f'{kb}k','-write_xing','0','-id3v2_version','0','-map_metadata','-1','-f','mp3','-'],input=a.astype(np.float32).tobytes(),capture_output=True); assert not r.returncode,r.stderr[:200]; return r.stdout,sr
def volta_de(m): r=subprocess.run([FF,'-v','error','-f','mp3','-i','-','-ac','1','-ar',str(SR),'-f','f32le','-'],input=m,capture_output=True); return np.frombuffer(r.stdout,dtype=np.float32).astype(float)
def faz(q):
    pac,n,t,*o=q.split(); a=bruto(n); R=[]; inf=''
    if t=='s': R=[(n,apaga(corta_vazio(a)[:int(float(o[0])*SR)],min(.12,float(o[0])*.3)),None)]
    elif t=='v': X=serie(a,int(o[0]),float(o[1])); R=[(n+str(i+1),x,None) for i,x in enumerate(X)]; inf=f'{len(X)} variantes'
    else:
        d=float(o[0])
        if d: y,k=volta(a,d); inf=f'costura {k:.2f} em {len(y)/SR:.2f}s'
        else: y=a; q1,q2=salto(a); inf=f'inteiro {len(y)/SR:.2f}s salto {q1:.2f} nível {q2:+.1f}dB'
        R=[(n,alarga(y),(.1,.1+len(y)/SR))]
    S_=[]
    for m,x,l in R:
        mp,sr=codifica(x,n in FINO,bool(l)); z=volta_de(mp); nv=nivel(z,SR); g=10**((alvo(m)-nv)/20); S_.append((pac,m,mp,round(g,3),l,sr,len(x)/SR,inf,round(20*np.log10(np.abs(z).max()*g+1e-9),1)))
    return S_
if __name__=='__main__':
    Q=[q for l in T.split('\n') for q in l.split('|')]; so=set(sys.argv[3:])
    with ThreadPoolExecutor(6) as ex: R=[r for L in ex.map(faz,[q for q in Q if not so or q.split()[1] in so]) for r in L]
    for r in R: print(f'{r[0]} {r[1]:11}{r[6]:5.2f}s {len(r[2])/1024:5.1f}k g{r[3]:7.3f} pico{r[8]:6.1f}dB {r[7]}')
    if so: sys.exit()
    fora=os.path.join(JOGO,'assets/musicas'); LI=[]; PAC={}
    for f in os.listdir(fora):
        if f.startswith('sons_'): os.remove(os.path.join(fora,f))
    for p in 'abc':
        B=b''; 
        for r in R:
            if r[0]!=p: continue
            LI.append(f"{r[1]}: ['{p}', {len(B)}, {len(r[2])}, {r[3]:g}, {r[5]//1000}"+(f', {r[4][0]:g}, {r[4][1]:.5f}' if r[4] else '')+']'); B+=r[2]
        h=hashlib.sha1(B).hexdigest()[:8]; PAC[p]=f'sons_{p}_{h}.mp3'; open(os.path.join(fora,PAC[p]),'wb').write(B); print(p,len(B)//1024,'KB')
    open(os.path.join(JOGO,'js/musica/lista_sons.js'),'w',encoding='utf-8',newline='\n').write("// Feito por ferramentas/sons.py: não se escreve à mão. Os efeitos gravados vêm em três pacotes; cada nome diz onde está o seu.\nexport const PACOTES = { "+', '.join(f"{p}: 'assets/musicas/{f}'" for p,f in PAC.items())+" };\n// nome: [pacote, começo, tamanho, ganho, kHz, laço de, laço até]\nexport const SONS = {\n  "+',\n  '.join(', '.join(LI[i:i+5]) for i in range(0,len(LI),5))+',\n};\n')

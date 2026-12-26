import numpy as np,subprocess,os,sys
S='0ad/';D='../../aventura/recursos';R=44100;rng=np.random.default_rng(7)
def lee(f,c=1):return np.frombuffer(subprocess.run(['ffmpeg','-v','error','-i',S+f+'.ogg','-f','f32le','-ac',str(c),'-ar',str(R),'-'],capture_output=True).stdout,'<f4').reshape(-1,c).astype(float)
def fil(a,lo,hi):
    F=np.fft.rfft(a,axis=0);f=np.fft.rfftfreq(len(a),1/R);w=1/(1+(lo/np.maximum(f,1e-3))**6)/(1+(f/hi)**8);return np.fft.irfft(F*w[:,None],len(a),axis=0)
db=lambda a:20*np.log10(np.sqrt((a**2).mean())+1e-9)
def nivel(a,d,tope=.97):
    a=a*10**((d-db(a))/20);p=np.abs(a).max();return np.tanh(a/tope)*tope if p>tope else a
def cose(a,s=1.):
    n=int(s*R);L=len(a)-n;r=a[:L].copy();u=np.linspace(0,1,n)[:,None];r[:n]=a[:n]*np.sqrt(u)+a[L:]*np.sqrt(1-u);return r
def guarda(a,n,k):   # el bucle lleva un poco de su propio principio al final: así no se nota el hueco que deja el mp3
    a=a.astype('<f4');f=f'{D}/{n}.mp3';subprocess.run(['ffmpeg','-v','error','-y','-f','f32le','-ac',str(a.shape[1]),'-ar',str(R),'-i','-','-c:a','libmp3lame','-b:a',f'{k}k','-ar','44100',f],input=a.tobytes(),check=True);print(n,a.shape[1],'canales',round(len(a)/R,2),'s',round(db(a),1),'dB pico',round(np.abs(a).max(),2),os.path.getsize(f)//1024,'KB')
def bucle(a,n,k):guarda(np.concatenate([a[-R//10:],a,a[:R//2]]),n,k)
# --- fondos: se superponen muchos trozos de la grabación en un círculo, con distinto trozo a cada lado
def nube(fuentes,dura,trozo,cuantos):
    N=int(dura*R);o=np.zeros((N,2))
    for c in range(2):
        for i in range(cuantos):
            a=fuentes[rng.integers(len(fuentes))];n=min(len(a),int(trozo*R));k=rng.integers(0,len(a)-n+1);b=a[k:k+n,0]*np.sin(np.linspace(0,np.pi,n))**2;b=b/(np.sqrt((b**2).mean())+1e-6);t=int((i/cuantos+rng.uniform(-.02,.02))*N)%N
            idx=(t+np.arange(n))%N;o[idx,c]+=b;o[idx,1-c]+=b*.25
    e=np.sqrt(np.convolve(np.concatenate([(o**2).mean(1)]*3),np.ones(R)/R,'same')[N:2*N]);return o/(e[:,None]**.7+1e-6)
ho=[lee('windleaves_10'),lee('windleaves_11')];bucle(nivel(nube(ho,24,4.7,22),-18.5),'hojas',112)
vi=lee('wind_11');vi=[vi[int(a*R):int((a+9)*R)] for a in (1,8,16,24,39,46,52)];bucle(nivel(fil(nube(vi,26,8,16),45,5000),-15.8),'viento',96)
# --- agua: se pone en un punto del mapa, así que va en un canal
ar=.75*lee('river_med_21')[:int(23*R)]/10**(db(lee('river_med_21'))/20);bucle(nivel(fil(cose(ar),110,14000),-24.5),'arroyo',80)
oi=lee('river_slow_21')[:int(22*R)];bucle(nivel(fil(cose(oi),120,9000),-27),'orilla',64)
sa=lee('waterfall_31');sr=lee('river_raging_21')[:len(sa)];n=min(len(sa),len(sr));bucle(nivel(fil(cose(sa[:n]/10**(db(sa)/20)+.5*sr[:n]/10**(db(sr)/20)),55,15000),-14.5),'salto',96)
# --- pasos: uno por casilla de 0,6 s
def pasos(l,n,rms,k=96,lo=60,hi=16000):
    o=np.zeros((int(len(l)*.6*R),1))
    for i,a in enumerate(l):
        a=fil(a,lo,hi);p=np.abs(a).max();j=np.argmax(np.abs(a)>p*.06);a=a[max(0,j-60):][:int(.52*R)].copy();a[-800:]*=np.linspace(1,0,800)[:,None][-len(a[-800:]):];a[:40]*=np.linspace(0,1,40)[:,None];q=a[:int(.15*R)];a=a*10**((rms-db(q))/20);a=np.tanh(a/.95)*.95;o[int((i*.6+.03)*R):][:len(a)]+=a
    guarda(o,n,k)
hi=[lee(f'fs_grass{i}') for i in range(1,9)];gr=[lee(f'fs_gravel{i}') for i in range(1,9)];ar=[lee(f'fs_sand{i}') for i in range(1,9)];ro=[lee(f'fs_rock{i}') for i in range(1,9)]
def mez(*p):
    n=max(len(a) for a,_ in p);o=np.zeros((n,1))
    for a,g in p:o[:len(a)]+=a/10**(db(a[:int(.2*R)])/20)*g
    return o
# paso-tierra se rehízo después (v57): sonaba al doble que los demás y muy agudo. Ahora: dos golpes blandos (talón y punta, 75-110 Hz), polvo de 180-900 Hz y, muy por debajo,
# estas mismas tomas de grava y de hierba sin nada por encima de 2,6 kHz. Mismo reparto en casillas de 0,6 s; 50 ms más fuertes a .10 de media cuadrática
pasos(hi,'paso-hierba',-21);pasos([mez((a,1),(b,.35)) for a,b in zip(ar,gr)],'paso-tierra',-19.5);pasos(ro,'paso-roca',-22)
# hojarasca: los crujidos de recoger hojas, cortados en trozos, sobre un paso de hierba
le=[fil(lee(f'fleaves_{i:02d}'),300,16000) for i in range(1,12)];tr=[]
for a in le:
    e=np.convolve((a[:,0]**2),np.ones(int(.16*R)),'same');k=np.argmax(e);b=a[max(0,k-int(.1*R)):][:int(.36*R)].copy();b*=np.exp(-np.linspace(0,1,len(b))*2.2)[:,None];b[:300]*=np.linspace(0,1,300)[:,None];tr.append(b)
pasos([mez((tr[i],1),(hi[i%8],.45)) for i in range(8)],'paso-hojarasca',-18.5)
# --- pájaro: frases sueltas, limpias, de una grabación de bosque templado
F=[]
for f in('day_temperate_11','day_temperate_12','day_temperate_13','day_temperate_14'):
    a=fil(lee(f),1700,14000)[:,0];h=441;e=np.sqrt(np.convolve(a**2,np.ones(882)/882,'same')[::h]);on=e>e.max()*.10;i=0;ini=None;cal=0
    for i,v in enumerate(on):
        if v:
            ini=i if ini is None else ini;cal=0
        elif ini is not None:
            cal+=1
            if cal>34:
                x=a[max(0,ini*h-900):(i-14)*h].copy()
                if .35*R<len(x)<2.5*R:F.append(x)
                ini=None
F.sort(key=len);print('frases',len(F),[round(len(x)/R,2) for x in F]);el=F[::max(1,len(F)//8)][:8];H=2.6;o=np.zeros((int(len(el)*H*R),1))
for i,x in enumerate(el):
    x=x/np.abs(x).max()*.5;m=min(len(x)//3,1500);x[:m//3]*=np.linspace(0,1,m//3);x[-m:]*=np.linspace(1,0,m);o[int((i*H+.03)*R):][:len(x),0]+=x
guarda(o,'pajaro',80)

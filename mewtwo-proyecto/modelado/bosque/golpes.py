# Sonidos grabados de la pelea y fondos largos del bosque, a partir de las grabaciones de 0 A.D. (carpeta 0ad/). Cada golpe tiene varias tomas distintas,
# una por casilla de un mismo archivo, hechas con capas: el contacto, el cuerpo y lo que cae después. Uso: python golpes.py <carpeta de salida>
import numpy as np,subprocess,sys,json,os
S='0ad/';D=sys.argv[1];R=44100;rng=np.random.default_rng(39);CAJA={}
def lee(f,c=1):
    k=(f,c)
    if k not in CAJA:CAJA[k]=np.frombuffer(subprocess.run(['ffmpeg','-v','error','-i',S+f+'.ogg','-f','f32le','-ac',str(c),'-ar',str(R),'-'],capture_output=True).stdout,'<f4').reshape(-1,c).astype(float)
    return CAJA[k]
def fil(a,lo=30,hi=18000):F=np.fft.rfft(a,axis=0);f=np.fft.rfftfreq(len(a),1/R);w=1/(1+(lo/np.maximum(f,1e-3))**4)/(1+(f/hi)**6);return np.fft.irfft(F*(w if a.ndim==1 else w[:,None]),len(a),axis=0)
def ritmo(a,k):n=int(len(a)/k);return np.interp(np.arange(n)*k,np.arange(len(a)),a)   # más lento suena más grande
def ataca(a,u=.12):   # empieza justo donde empieza a sonar
    p=np.abs(a).max();i=np.argmax(np.abs(a)>p*u);return a[max(0,i-40):]
def capa(fs,g=1,k=(.95,1.06),lo=30,hi=18000,cae=0,dura=9,t=0,trozo=None,entra=0):
    f=fs[rng.integers(len(fs))];a=lee(f)[:,0]
    if trozo:   # de una grabación larga, un pedazo cualquiera
        n=int(trozo*R);i=rng.integers(0,max(1,len(a)-n));a=a[i:i+n]
    else:a=ataca(a)
    a=fil(ritmo(a,rng.uniform(*k)),lo,hi)[:int(dura*R)].copy();a/=np.abs(a).max()+1e-9;x=np.arange(len(a))/R
    if cae:a*=np.exp(-x*cae)
    if entra:a*=np.minimum(1,x/entra)
    m=min(len(a)//4,1200);a[-m:]*=np.linspace(1,0,m);return np.concatenate([np.zeros(int(t*R)),a*g])
def tomas(n,casilla,cuantas,hace,k=112,techo=.9):
    L=int(casilla*R);o=np.zeros(L*cuantas)
    for i in range(cuantas):
        l=hace();m=max(map(len,l));a=np.zeros(m)
        for q in l:a[:len(q)]+=q
        a=a[:L-2200];b=min(1500,len(a)//3);a[-b:]*=np.linspace(1,0,b);a/=np.abs(a).max()+1e-9;a=np.tanh(a*1.5)/np.tanh(1.5)*techo;o[i*L+90:][:len(a)]=a
    guarda(o[:,None],n,k);INDICE[n]={'casilla':casilla,'n':cuantas}
def guarda(a,n,k):
    subprocess.run(['ffmpeg','-v','error','-y','-f','f32le','-ac',str(a.shape[1]),'-ar',str(R),'-i','-','-c:a','libmp3lame','-b:a',f'{k}k',f'{D}/{n}.mp3'],input=a.astype('<f4').tobytes(),check=True);print(n,a.shape[1],round(len(a)/R,1),'s',os.path.getsize(f'{D}/{n}.mp3')//1024,'KB')
INDICE={};r=lambda n,a,b,d=2:[f'{n}{i:0{d}d}' for i in range(a,b+1)]
CARNE=r('fleshimp_',10,12);MADERA=r('shield_wood_',1,16);METAL=r('shield_metal_',1,15);PIEDRA=r('siegeprojectilehit_',1,4);PICO=r('mine_stone_',1,25);SILBA=r('sling_attack_',1,6);LANZA=r('jav_attack_',1,4);CON=r('con_stone_',1,4);ARBOL=r('lumber_treeexpire_',2,4);HOJAS=r('fleaves_',1,11);CAE=['building_collapse_large_01','building_collapse_large_02'];BOLA=['explode_debris_20'];LENA=r('c_',11,19);CHISPA=r('sp_',11,19);SISEA=r('sz',11,15);TRUENO=['thunder_10','thunder_11'];OLA=['wavecrash_21','waverocky_21'];NIEVE=r('fs_snow_',11,18);TALA=r('lumber_tree_',1,26)
if __name__=='__main__':
    # golpes con el cuerpo: contacto seco, carne y peso
    tomas('pelea-leve',.45,8,lambda:[capa(CARNE,1,(.95,1.2)),capa(MADERA,.35,(.6,.85),80,3500,18),capa(PICO,.12,(1.1,1.4),900,9000,30)])
    tomas('pelea-media',.7,8,lambda:[capa(CARNE,1,(.72,.92)),capa(PIEDRA,.6,(1.2,1.5),40,4500,11),capa(MADERA,.35,(.5,.7),60,2600,14)])
    tomas('pelea-fuerte',1.3,8,lambda:[capa(PIEDRA,1,(.85,1.05),30,9000,3.2),capa(CARNE,.9,(.55,.7)),capa(CAE,.22,(.9,1.1),60,6000,3,1.1,.05,1.2),capa(MADERA,.4,(.42,.55),40,2200,9)])
    tomas('pelea-aire',.4,8,lambda:[capa(LANZA,1,(1.15,1.5),250,9000,5,.34)])
    tomas('pelea-aireGrande',.65,6,lambda:[capa(LANZA,1,(.6,.78),120,5200,3,.6),capa(SILBA,.4,(.8,1),150,4000,0,.6)])
    tomas('pelea-guardia',.5,8,lambda:[capa(MADERA,1,(.72,.95),70,7000,9),capa(CARNE,.6,(.8,1)),capa(PICO,.2,(.8,1),500,7000,18)])
    tomas('pelea-guardiaPerfecta',1.1,5,lambda:[capa(METAL,1,(1.05,1.25),300,15000,2.2),capa(MADERA,.5,(.9,1.1),80,6000,12)])
    tomas('pelea-rota',1.3,5,lambda:[capa(ARBOL,1,(1.1,1.35),60,12000,2.4,1.2),capa(MADERA,.8,(.5,.65),50,4000,8),capa(TALA,.5,(.8,1.1))])
    tomas('pelea-explosion',2.6,6,lambda:[capa(BOLA,1,(.85,1.15),25,9000,.9),capa(PIEDRA,.9,(.55,.75),25,7000,2),capa(CAE,.35,(.8,1),50,7000,1.2,2,.12,2)])
    tomas('pelea-choque',1.5,5,lambda:[capa(['ram_attack'],1,(.95,1.2),40,9000,2.2),capa(METAL,.3,(.55,.7),200,8000,3),capa(PIEDRA,.6,(.9,1.1),30,6000,4)])
    tomas('pelea-roca',1.5,8,lambda:[capa(PIEDRA,1,(1,1.3),50,11000,2.4),capa(CON,.6,(.6,.85),80,9000,4),capa(CAE,.4,(1.1,1.35),120,9000,2.4,1.4,.06,1.3),capa(PICO,.35,(.7,.9),200,9000,6,1,.09)])
    tomas('pelea-suelo',.8,6,lambda:[capa(PIEDRA,1,(.75,.95),30,3000,7),capa(CARNE,.6,(.5,.65)),capa(CAE,.15,(1,1.2),200,5000,6,.7,.03,.7)])
    tomas('pelea-tierra',2.4,5,lambda:[capa(CAE,1,(.62,.8),28,5000,.9,2.3,0,2.3,.06),capa(PIEDRA,.7,(.5,.65),25,3500,2.2),capa(CON,.25,(.5,.7),100,6000,3,2,.25),capa(PICO,.25,(.55,.75),150,6000,4,2,.5)])
    tomas('pelea-fuego',1.5,8,lambda:[capa(BOLA,.55,(1.5,2),60,9000,3.4),capa(LENA,.9,(.8,1.1),120,14000,2.2,1.4,.02,1.4,.03),capa(CHISPA,.7,(.7,.9),60,7000,2.4,1.4,0,1.4,.04)])
    tomas('pelea-agua',1.3,8,lambda:[capa(OLA,1,(1.1,1.5),90,13000,2.6,1.2,0,1.2,.02),capa(['river_raging_21'],.6,(1.1,1.5),200,12000,4,1,0,1,.01),capa(CARNE,.35,(.6,.8),40,1500)])
    tomas('pelea-hielo',1.1,6,lambda:[capa(NIEVE,1,(1.05,1.4),500,16000,3),capa(PICO,.8,(1.5,2),1200,16000,7),capa(METAL,.35,(1.7,2.2),1800,16000,5),capa(PICO,.4,(1.6,2.1),1500,16000,8,1,.08)])
    tomas('pelea-rayo',1.1,6,lambda:[capa(['thunder_10'],1,(1.5,2),120,15000,3.2,1.1,0,1.1),capa(SISEA,.7,(1.2,1.6),900,16000,5,.9,0,.9),capa(MADERA,.4,(1.4,1.8),600,14000,22)])
    tomas('pelea-hoja',.8,6,lambda:[capa(HOJAS,1,(1.15,1.5),700,15000,4,.75,0,.75,.02),capa(LANZA,.45,(1.3,1.6),500,11000,6,.4)])
    tomas('pelea-viento',1.6,5,lambda:[capa(['windgust_11','windstorm_11'],1,(1.2,1.7),110,7000,1,1.5,0,1.5,.18),capa(LANZA,.4,(.5,.65),150,4500,3,1)])
    tomas('pelea-sombra',1.6,5,lambda:[capa(['windstorm_11'],1,(.55,.75),40,1500,1.6,1.5,0,1.5,.05),capa(TRUENO,.6,(.6,.8),28,900,1.6,1.5,0,1.5,.04)])
    tomas('pelea-trueno',4.2,4,lambda:[capa(['thunder_10'],1,(.9,1.1),28,9000,.35,4,0,4),capa(['thunder_11'],.6,(.8,1),28,5000,.4,4,.1,4)],96)
    tomas('pelea-esquiva',.45,6,lambda:[capa(LANZA,1,(1.5,1.9),500,12000,6,.35),capa(HOJAS,.25,(1.2,1.5),900,12000,8,.3,.05,.3)])
    # chorros: vueltas de cuatro segundos que empalman
    def vuelta(n,l,s=4,k=96):
        N=int(s*R);X=int(.5*R);a=np.zeros(N+X)
        for fs,g,v,lo,hi in l:
            b=ritmo(lee(fs[rng.integers(len(fs))])[:,0],v);i=rng.integers(0,max(1,len(b)-N-X));b=fil(b[i:i+N+X],lo,hi);b=np.pad(b,(0,N+X-len(b)),'wrap');a+=g*b/(np.sqrt((b**2).mean())+1e-9)
        u=np.linspace(0,1,X);o=a[:N].copy();o[:X]=o[:X]*np.sqrt(u)+a[N:]*np.sqrt(1-u);o=np.tanh(o/np.abs(o).max()*1.6)*.85;guarda(np.concatenate([o[-R//10:],o,o[:R//2]])[:,None],n,k)
    vuelta('chorro-fuego',[(LENA,.7,.85,90,13000),(CHISPA,.9,.75,40,5000),(['windstorm_11'],.6,1.3,90,2500)]);vuelta('chorro-agua',[(['river_raging_21'],1,1.05,120,13000),(['waterfall_31'],.6,1.3,80,9000)]);vuelta('chorro-hielo',[(['windstorm_11'],1,1.9,500,14000),(SISEA,.4,1.3,2500,16000)]);vuelta('chorro-viento',[(['windstorm_11'],1,1.3,90,6000),(['windgust_11'],.5,1.4,200,6000)]);vuelta('chorro-rayo',[(SISEA,1,1.5,700,16000),(CHISPA,.5,1.6,120,6000)]);vuelta('chorro-tierra',[(CAE,1,.75,40,5000)],3)
    # fondos largos, en estéreo: un bosque de verdad, el vendaval de arriba, la lluvia y la ventisca
    def bucle(f,n,ini,s,lo,hi,rms,k,x=3.,doble=0):
        a=lee(f,2);a=a[:-int(doble*R)]+a[int(doble*R):,::-1] if doble else a;   # doble: otra vez encima, más tarde, para tapar los silencios
        N=int(s*R);X=int(x*R);a=fil(a[int(ini*R):][:N+X],lo,hi);u=np.linspace(0,1,X)[:,None];o=a[:N].copy();o[:X]=o[:X]*np.sqrt(u)+a[N:N+X]*np.sqrt(1-u);o*=10**(rms/20)/np.sqrt((o**2).mean());p=np.abs(o).max();o=np.tanh(o/.95)*.95 if p>.95 else o;guarda(np.concatenate([o[-R//10:],o,o[:R//2]]),n,k)
    bucle('day_temperate_gen_01','aves-bosque',2,88,900,16000,-27,96);bucle('day_temperate_gen_03','aves-altura',4,60,1100,16000,-27,80);bucle('windstorm_11','vendaval',12,48,45,9000,-17,80);bucle('rain_11','lluvia',10,40,120,16000,-19,112);bucle('snowstorm_11','ventisca',20,44,60,11000,-18,80,3.,31)
    print(json.dumps(INDICE))

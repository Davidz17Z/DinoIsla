# Música de la aventura, compuesta aquí: un tema de cuatro notas que vuelve en todas las piezas. Suena con el banco MuseScore General (licencia MIT).
# Uso: python musica.py <pieza>  →  <pieza>.mid
import sys,random,mido
T=480;NOT={'C':0,'D':2,'E':4,'F':5,'G':7,'A':9,'B':11}
def n(s):
    if s in('r',None):return None
    a=NOT[s[0]];i=1
    while s[i] in'#b':a+=1 if s[i]=='#' else -1;i+=1
    return a+12*(int(s[i:])+1)
AC={'':(0,4,7),'m':(0,3,7),'maj7':(0,4,7,11),'m7':(0,3,7,10),'m9':(0,3,7,10,14),'add9':(0,4,7,14),'sus':(0,5,7),'sus2':(0,2,7),'7':(0,4,7,10),'7sus':(0,5,7,10),'6':(0,4,7,9),'l':(0,4,7,11,18)}
def ac(s):   # «Gmaj7/B» → (bajo, notas)
    b=None
    if '/' in s:s,b=s.split('/')
    i=2 if len(s)>1 and s[1] in'#b' else 1;r=n(s[:i]+'0')%12;return ((n(b+'0')%12) if b else r),[(r+k) for k in AC[s[i:]]]
class Pieza:
    def __init__(s,bpm,sem=1):s.ev=[];s.bpm=bpm;s.can={};s.r=random.Random(sem);s.fin=0
    def ins(s,k,prog,vol=90,pan=64,rev=70,banco=0):
        c=len(s.can);c+=c>=9;s.can[k]=c
        for cc,v in((0,banco),(7,vol),(10,pan),(91,rev),(11,110)):s.ev.append((0,1,mido.Message('control_change',channel=c,control=cc,value=v)))
        s.ev.append((0,2,mido.Message('program_change',channel=c,program=prog)))
    def nota(s,k,t,d,p,v,suelto=.012,leg=.96):
        if p is None:return
        c=9 if k=='bat' else s.can[k];t=max(0,t+s.r.gauss(0,suelto)*s.bpm/60);v=int(max(12,min(124,v+s.r.gauss(0,3.2))));s.ev.append((t,4,mido.Message('note_on',channel=c,note=p,velocity=v)));s.ev.append((t+d*leg,3,mido.Message('note_off',channel=c,note=p)));s.fin=max(s.fin,t+d)
    def mel(s,k,t,texto,v=70,oct=0,leg=.98,sube=6):   # «A4:1 D5:1 | E5:1.5 …»; una voz que respira: crece hacia el agudo
        for w in texto.replace('|',' ').split():
            p,d=w.split(':');d=float(d);q=n(p)
            if q is not None:s.nota(k,t,d,q+12*oct,v+(q-70)*.55*sube/6,.010,leg)
            t+=d
        return t
    def ola(s,k,t,d,a,b,c=None):   # expresión: de a a b (y a c) durante d tiempos
        c=b if c is None else c
        for i in range(17):u=i/16;x=a+(b-a)*min(1,u*2) if u<=.5 else b+(c-b)*(u*2-1);s.ev.append((t+d*u,2,mido.Message('control_change',channel=s.can[k],control=11,value=int(max(1,min(127,x))))))
    def cuerdas(s,k,t,d,acorde,v=52,centro=62,voces=4,prev=[None]):   # voces que se mueven lo menos posible
        b,ns=ac(acorde);pcs=[x%12 for x in ns][:max(3,voces)];cand=sorted(p for p in range(centro-10,centro+13) if p%12 in pcs);pr=prev[0]
        if pr and len(pr)==voces:
            r=[];libre=list(cand)
            for q in pr:
                if not libre:break
                m=min(libre,key=lambda p:(abs(p-q),p));r.append(m);libre.remove(m)
        else:
            i=min(range(len(cand)),key=lambda i:abs(cand[i]-(centro-6)));r=cand[i:i+voces]
        prev[0]=sorted(r)
        for p in r:s.nota(k,t,d,p,v,.02,1.02)
    def bajo(s,k,t,d,acorde,v=60,oct=2):b,_=ac(acorde);p=b+12*(oct+1);p+=12 if p<33 else 0;s.nota(k,t,d,p,v,.012,1.0)
    def arpa(s,k,t,acorde,v=56,pasos=8,dur=.5,base=45,forma=(0,2,4,5,7,5,4,2)):
        b,ns=ac(acorde);pcs=sorted({x%12 for x in ns});esc=[p for p in range(base,96) if p%12 in pcs];i0=min(range(len(esc)),key=lambda i:(esc[i]%12!=b%12)*50+abs(esc[i]-base));
        for i in range(pasos):s.nota(k,t+i*dur,dur*3.2,esc[i0+forma[i%len(forma)]],v+(7 if i==0 else 0)-(3 if i%2 else 0),.014,1)
    def guarda(s,f,tempo=None):
        m=mido.MidiFile(ticks_per_beat=T);tr=mido.MidiTrack();m.tracks.append(tr);ev=[(0,0,mido.MetaMessage('set_tempo',tempo=mido.bpm2tempo(s.bpm)))]+s.ev
        for t,b in tempo or []:ev.append((t,0,mido.MetaMessage('set_tempo',tempo=mido.bpm2tempo(b))))
        ev.sort(key=lambda e:(e[0],e[1]));a=0
        for t,_,x in ev:q=round(t*T);x.time=max(0,q-a);a=max(a,q);tr.append(x)
        m.save(f);print(f,'tiempos',round(s.fin,1),'s',round(s.fin*60/s.bpm,1))

def portada():
    P=Pieza(62,3);P.ins('piano',0,96,58,88);P.ins('cu',49,84,70,90);P.ins('ce',42,80,80,80);P.ins('arpa',46,84,40,90);P.ins('cel',8,84,92,100);P.ins('tr',60,62,44,100)
    A=['Dadd9','A/C#','Bm7','Gmaj7','D/F#','Gadd9','Asus','A'];B=['Bm','Gmaj7','D','A/C#','Em7','Gmaj7','Asus','Dadd9'];t=4;pv=[None]
    P.arpa('arpa',0,'Dadd9',40,8,.5,50)
    for i,c in enumerate(A+B):
        P.arpa('piano',t+i*4,c,42,8,.5,43,(0,2,3,4,5,4,3,2));P.cuerdas('cu',t+i*4,4,c,46 if i<8 else 56,64,4,pv);P.ola('cu',t+i*4,4,70 if i<4 else 84,104,78)
        if i>=4:P.bajo('ce',t+i*4,4,c,50)
        if i>=8:P.arpa('arpa',t+i*4,c,40,8,.5,57,(0,1,2,3,4,5,6,7))
    P.mel('piano',t,'A4:2 D5:2 | E5:3 C#5:1 | F#5:2 D5:2 | B4:4 | A4:2 D5:2 | G5:2 F#5:1 D5:1 | E5:4 | r:4',74)
    P.mel('piano',t+32,'F#5:2 B5:2 | A5:1 G5:1 D5:2 | F#5:2 E5:1 D5:1 | E5:3 C#5:1 | G5:2 F#5:1 E5:1 | D5:2 B4:2 | A4:2 E5:2 | D5:4',80)
    P.mel('tr',t+32,'F#4:4 | D4:4 | A4:4 | E4:4 | G4:4 | D4:4 | E4:2 A4:2 | A4:4',50)
    P.mel('cel',t+28,'A5:.5 D6:.5 E6:.5 F#6:2.5',46);P.mel('cel',t+61,'A5:.5 D6:.5 E6:.5 F#6:4',48);P.guarda('portada.mid',[(t+58,56),(t+60,46)])
def bosque():
    P=Pieza(76,5);P.ins('arpa',46,84,44,80);P.ins('fl',73,76,74,92);P.ins('ob',71,80,52,90);P.ins('cu',49,80,66,92);P.ins('ce',42,74,82,80);P.ins('piz',45,92,90,70);P.ins('cel',8,84,30,100)
    A=['Dadd9','Bm7','Gmaj7','Asus','D','F#m7','Gadd9','A'];A2=['Dadd9','Bm7','Em7','Gmaj7','D/F#','Gadd9','Em9' if 'm9' in AC else 'Em7','Dadd9'];B=['Bm','F#m7','Gmaj7','D/F#','Em7','Bm7','Gadd9','Asus'];t=8;pv=[None]
    for i in range(2):P.arpa('arpa',i*4,'Dadd9',44+4*i,8,.5,45)
    todo=A+A2+B+A2
    for i,c in enumerate(todo):
        s=i//8;q=t+i*4;P.arpa('arpa',q,c,50 if s!=2 else 42,8,.5,43,(0,2,3,5,4,3,2,3) if i%2 else (0,2,3,4,5,4,3,2))
        if s>0:P.cuerdas('cu',q,4,c,44 if s<3 else 54,64,4,pv);P.ola('cu',q,4,66,98,72)
        if s in(1,3):P.bajo('ce',q,4,c,48)
        if s==2:P.bajo('ce',q,4,c,44);b,x=ac(c);[P.nota('piz',q+j+.5*(j==3),.5,60+(x[k]%12),42) for j,k in((1,1),(2,2),(3,0))]
    m1='A4:1 D5:1 E5:1 F#5:1 | E5:1.5 D5:.5 B4:2 | D5:1 E5:.5 F#5:.5 A5:1 F#5:1 | E5:3 r:1 | A4:1 D5:1 E5:1 F#5:1 | A5:1.5 F#5:.5 C#5:2 | D5:1 B4:1 G4:1 B4:1 | A4:3 r:1'
    m2='A4:1 D5:1 E5:1 F#5:1 | E5:1.5 D5:.5 B4:2 | E5:1 G5:1 F#5:1 E5:1 | D5:2 B4:2 | F#5:1 E5:1 D5:1 A4:1 | B4:1.5 D5:.5 G5:2 | E5:1 D5:1 E5:1 C#5:1 | D5:4'
    mb='F#4:1.5 E4:.5 D4:1 B3:1 | C#4:3 A3:1 | B3:1 D4:1 G4:1.5 F#4:.5 | F#4:1 E4:1 D4:2 | E4:1.5 F#4:.5 G4:1 B4:1 | A4:1 F#4:1 D4:2 | B3:1 D4:1 E4:1 G4:1 | E4:4'
    P.mel('fl',t,m1,62);P.mel('fl',t+32,m2,70);P.mel('ob',t+64,mb,66,0);P.mel('fl',t+96,m2,74);P.mel('ob',t+96,'F#4:4 | D4:4 | G4:4 | F#4:4 | A4:4 | G4:4 | B4:2 A4:2 | F#4:4',46)
    P.mel('cel',t+93,'D6:.5 E6:.5 F#6:.5 A6:1',40);P.mel('cel',t+125,'A5:.5 D6:.5 E6:.5 F#6:4',44);P.nota('arpa',t+128,6,38,40);P.guarda('bosque.mid',[(t+122,70),(t+124,60)])
def niebla():
    P=Pieza(56,7);P.ins('cel',8,82,40,110);P.ins('vib',11,96,88,110);P.ins('coro',52,72,64,110);P.ins('cu',49,80,72,110);P.ins('bj',43,64,60,90);P.ins('cl',71,68,54,105);P.ins('arpa',46,84,96,110)
    C=['Dm9','Bbmaj7','Gm9','Dm7','Bbmaj7','Fmaj7','Ebl','Asus','Dm9','Gm9','Bbmaj7','Am7','Gm7','Ebmaj7','Asus','Dm9'];t=4;pv=[None];pc=[None]
    for i,c in enumerate(C):
        q=t+i*4;P.cuerdas('cu',q,4,c,40,60,4,pv);P.ola('cu',q,4,52,92,56);P.bajo('bj',q,4,c,46,2 if i%2 else 1)
        if 3<i<16:P.cuerdas('coro',q,4,c,38,67,3,pc);P.ola('coro',q,4,40,84,44)
        if i%2:P.arpa('arpa',q+2,c,34,4,.5,62,(0,1,2,4))
    P.mel('cel',2,'A4:.75 D5:.75 E5:.75 F5:3',52);P.mel('vib',t+4,'r:2 D5:1 F5:1 | A5:3 G5:1 | F5:4',44);P.mel('cel',t+16,'A4:1 D5:1 E5:1 F5:1 | E5:2 C5:2 | D5:1 G4:1 A4:1 Bb4:1 | A4:4',54)
    P.mel('cl',t+32,'F4:2 E4:1 D4:1 | Bb3:3 A3:1 | D4:1.5 F4:.5 A4:2 | G4:1 E4:1 C4:2 | D4:2 Bb3:1 G3:1 | G4:2 F4:1 Eb4:1 | D4:2 E4:2 | D4:4',62);P.mel('cel',t+62,'A5:.5 D6:.5 E6:.5 F6:3',38);P.guarda('niebla.mid',[(t+60,46)])
def altura():
    P=Pieza(72,9);P.ins('cu',48,74,70,95);P.ins('tr',60,74,46,100);P.ins('arpa',46,82,96,90);P.ins('ce',42,74,84,85);P.ins('fl',73,66,34,100);P.ins('tim',47,84,60,100);P.ins('vi',49,84,40,100)
    A=['Gadd9','A/G','Gadd9','D/F#','Em7','Cmaj7','G/B','Dsus'];B=['Cmaj7','D/C','Bm7','Em7','Am7','Cadd9','Dsus','D'];F=['Gadd9','A/G','Cmaj7','Gadd9'];t=4;pv=[None]
    P.arpa('arpa',0,'Gadd9',46,8,.5,43)
    for i,c in enumerate(A+B+A[:4]+F):
        q=t+i*4;P.arpa('arpa',q,c,46,8,.5,43,(0,2,3,4,5,4,3,2));P.cuerdas('cu',q,4,c,50 if i<8 else 60,62,4,pv);P.ola('cu',q,4,76,110,84);P.bajo('ce',q,4,c,56)
        if i in(8,16):[P.nota('tim',q-1+j*.25,.3,43,30+8*j) for j in range(4)];P.nota('tim',q,2,43,62)
    P.mel('tr',t,'D4:1 G4:1 A4:1 B4:1 | A4:3 E4:1 | D4:1 G4:1 B4:1 D5:1 | A4:4 | B4:1.5 A4:.5 G4:1 E4:1 | G4:2 E4:2 | D4:1 G4:1 B4:2 | A4:4',72)
    m='E5:1.5 D5:.5 C5:1 G4:1 | A4:2 F#5:2 | D5:1.5 F#5:.5 B5:2 | G5:2 E5:2 | C5:1 E5:1 A5:1.5 G5:.5 | E5:2 D5:2 | G5:1 A5:1 D5:2 | F#5:4';P.mel('vi',t+32,m,66);P.mel('fl',t+32,m,56,1)
    P.mel('tr',t+64,'D4:1 G4:1 A4:1 B4:1 | A4:3 E4:1 | D4:1 G4:1 B4:1 D5:1 | A4:4',78);P.mel('vi',t+64,'B4:4 | C#5:4 | D5:2 G5:2 | F#5:4',60);P.mel('fl',t+80,'D5:1 G5:1 A5:1 B5:1 | A5:4 | G5:2 E5:2 | D5:4',58);P.guarda('altura.mid',[(t+92,62),(t+94,52)])
def pelea():
    P=Pieza(144,11);P.ins('bajos',48,92,74,45);P.ins('spi',45,116,86,45);P.ins('met',61,92,56,60);P.ins('tr',60,80,46,60);P.ins('vi',48,98,38,55);P.ins('tim',47,76,64,55);P.ins('taiko',116,84,64,50);P.ins('fl',73,74,30,60);P.ins('xil',13,100,98,55);P.ev.append((0,2,mido.Message('program_change',channel=9,program=48)));P.ev.append((0,1,mido.Message('control_change',channel=9,control=7,value=84)))
    C=['Dm','Dm','Bb','C','Dm','Dm','Gm','A', 'Dm','C','Bb','F','Gm','Dm','Eb','A', 'Bb','C','Dm','F','Gm','Bb','C','A', 'Dm','C','Bb','F','Gm','Dm','A','Dm']
    for rep in range(2):   # la segunda vuelta existe para que el bucle entre y salga dentro del sonido
        t=4+rep*128
        for i,c in enumerate(C if rep==0 else C[:3]):
            s=i//8;q=t+i*4;b,x=ac(c);r=36+b%12;r-=12 if r>43 else 0;ter=60+x[1]%12;qui=60+x[2]%12
            for j,d in enumerate((0,0,12,0,7,0,12,7)):P.nota('bajos',q+j*.5,.42,r+d,(74 if j%2==0 else 62)+(10 if j in(0,3,6) else 0),.004,.8)
            esc=[60+x[0]%12,ter,qui,ter]
            for j in range(8):P.nota('spi',q+j*.5,.3,esc[j%4]+(12 if j%8>3 else 0),56+(10 if j in(0,3,6) else 0),.004,.8)
            for j,v in((0,104),(1.5,82),(2,70),(3,92),(3.5,74)):
                if s>0 or j in(0,3):P.nota('taiko',q+j,.5,45 if j in(0,3) else 50,v,.004)
            if i%4==0:P.nota('tim',q,1,r+12 if r<36 else r,92,.004)
            if i%8==7:[P.nota('tim',q+2+j*.25,.24,r+12 if r<33 else r,48+j*7,.003) for j in range(8)]
            if i%8==0:P.nota('bat',q,3,49,84,.002)
            for j in range(8):P.nota('bat',q+j*.5,.2,54 if s in(1,3) else 42,34+(12 if j%2 else 0),.004)
            if s!=0:
                for j in(0,1.5,3):P.nota('met',q+j,.4,ter-12,58,.005,.8);P.nota('met',q+j,.4,qui-12,58,.005,.8)
        P.mel('spi',t,'',0)
        if rep==0:
            h='A4:1 D5:1 E5:.5 F5:1.5 | E5:1.5 C5:.5 G4:2 | D5:1 F5:.5 Bb5:1.5 A5:1 | A5:1 F5:1 C5:2 | Bb4:1 D5:1 G5:1 F5:1 | F5:1 E5:.5 D5:1.5 A4:1 | G5:1 F5:1 Eb5:1 G5:1 | E5:3 C#5:1'
            P.mel('tr',t+32,h,88,-1,.92);P.mel('vi',t+32,h,72);v='D5:.5 F5:.5 Bb5:1 A5:.5 G5:.5 F5:1 | E5:.5 G5:.5 C6:1 Bb5:.5 A5:.5 G5:1 | F5:.5 A5:.5 D6:1.5 C6:.5 A5:1 | C6:2 A5:1 F5:1 | Bb5:.5 A5:.5 G5:1 D5:.5 G5:.5 Bb5:1 | A5:.5 G5:.5 F5:1 D5:1 F5:1 | G5:1 A5:.5 Bb5:.5 C6:1 E5:1 | A5:3 r:1'
            P.mel('vi',t+64,v,80,0,.92);P.mel('fl',t+64,v,66,0,.9);h2=h.replace('G5:1 F5:1 Eb5:1 G5:1 | E5:3 C#5:1','E5:1 A5:1 G5:1 E5:1 | D5:4');P.mel('tr',t+96,h2,94,-1,.92);P.mel('vi',t+96,h2,84,0);P.mel('xil',t+96,h2,52,1,.6)
            P.mel('vi',t+16,'A4:.5 D5:.5 E5:.5 F5:2.5 | r:4 | Bb4:.5 D5:.5 G5:.5 Bb5:2.5 | A5:2 C#5:2',70)
    [P.nota('tim',j*.25,.24,38,44+j*4,.003) for j in range(16)];P.mel('tr',2,'A3:.5 D4:.5 E4:.5 F4:.5',86);P.guarda('pelea.mid')
def victoria():
    P=Pieza(104,13);P.ins('tr',61,84,56,80);P.ins('cor',60,84,44,80);P.ins('cu',48,84,72,85);P.ins('arpa',46,88,94,85);P.ins('tim',47,80,64,80);P.ins('cel',8,70,30,100)
    P.mel('tr',0,'A4:.5 D5:.5 E5:.5 F#5:1.5 E5:.5 G5:.5 | A5:4',84);P.mel('cor',0,'F#4:1.5 A4:1.5 G4:1 | D5:4',74)
    for t,d,c in((0,1.5,'D'),(1.5,1.5,'Bm'),(3,1,'G'),(4,5,'Dadd9')):P.cuerdas('cu',t,d,c,70,64,4,[None])
    [P.nota('arpa',3+i*.09,3,p,58+i) for i,p in enumerate(p for p in range(50,87) if p%12 in(2,4,6,9))];P.nota('tim',0,1,38,78);[P.nota('tim',3+i*.25,.2,45,50+i*9) for i in range(4)];P.nota('tim',4,3,38,92);P.mel('cel',5,'A5:.5 D6:.5 E6:.5 F#6:3',58);P.guarda('victoria.mid')
def lugar():
    P=Pieza(84,15);P.ins('arpa',46,88,50,95);P.ins('cel',8,80,80,105);P.ins('cu',49,60,64,100);P.ins('fl',73,60,72,100)
    P.arpa('arpa',0,'Dadd9',58,8,.25,50,(0,1,2,3,4,5,6,7));P.mel('cel',.5,'A5:.5 D6:.5 E6:.5 F#6:3',64);P.mel('fl',.5,'A4:.5 D5:.5 E5:.5 F#5:3.5',56);P.cuerdas('cu',0,5,'Dadd9',46,64,4,[None]);P.ola('cu',0,5,60,104,20);P.guarda('lugar.mid')
for q in sys.argv[1:]:globals()[q]()

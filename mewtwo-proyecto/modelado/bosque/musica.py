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
# ---- segunda tanda: más piezas por sitio, para que no se repita siempre la misma, y dos peleas más ----
AC.update({'maj9':(0,4,7,11,14),'m6':(0,3,7,9),'dim':(0,3,6),'5':(0,7,12)})
def junta(*l):return ' | '.join(l)
def claro():   # bosque: un vals de guitarra y flauta
    P=Pieza(92,21);P.ins('gui',24,88,50,82);P.ins('fl',73,80,76,92);P.ins('ci',69,82,48,90);P.ins('cu',49,80,66,92);P.ins('ce',42,78,82,82);P.ins('cel',8,78,30,100);P.ins('piz',45,84,92,72)
    A=['G','Cmaj7','G/B','D','Em7','Cmaj7','Am7','Dsus','G','Cmaj7','G/B','D','Em7','Am7','D7sus','G'];B=['Em','Bm7','Cadd9','G/B','Am7','Em7','Cadd9','Dsus','Em','Bm7','Cadd9','G/B','Am7','Bm7','Cadd9','D'];t=12;pv=[None]
    for i,c in enumerate(['Gadd9','Cmaj7']*2):P.arpa('gui',i*3,c,46+2*i,6,.5,43,(0,2,3,4,3,2))
    for i,c in enumerate(A+A+B+A+['Cadd9','G/B','Am7','Gadd9']):
        s=i//16;q=t+i*3;P.arpa('gui',q,c,(48,48,42,50,40)[s],6,.5,43,(0,2,3,5,4,3) if i%2 else (0,2,3,4,3,2))
        if s>0:P.cuerdas('cu',q,3,c,(0,42,46,52,44)[s],64,4,pv);P.ola('cu',q,3,62,94,68)
        if s in(1,3):P.bajo('ce',q,3,c,46)
        if s==3:b,x=ac(c);[P.nota('piz',q+j,.4,60+x[1+j%2]%12,38) for j in(1,2)]
    m='D5:1 G5:1 A5:1 | B5:2 G5:1 | D5:1 G5:1 B5:1 | A5:3 | B5:1.5 A5:.5 G5:1 | E5:2 G5:1 | C5:1 E5:1 A5:1 | G5:2 A5:1 | D5:1 G5:1 A5:1 | B5:2 G5:1 | D6:1 B5:1 G5:1 | A5:2 F#5:1 | G5:1.5 F#5:.5 E5:1 | C5:1 E5:1 G5:1 | A5:1 G5:1 C5:1 | G5:3'
    b='E4:1 G4:1 B4:1 | D5:2 B4:1 | E5:1.5 D5:.5 C5:1 | B4:3 | C5:1 B4:1 A4:1 | G4:2 B4:1 | E4:1 G4:1 C5:1 | D5:3 | E5:1 D5:1 B4:1 | F#4:2 A4:1 | G4:1 C5:1 E5:1 | D5:2 G4:1 | A4:1 C5:1 E5:1 | D5:2 F#5:1 | E5:1.5 D5:.5 C5:1 | D5:3'
    P.mel('gui',t,m,64);P.mel('fl',t+48,m,66);P.mel('ci',t+96,b,68);P.mel('ce',t+120,'E3:3 | F#3:3 | G3:3 | G3:3 | A3:3 | B3:3 | C4:3 | A3:3',52)
    P.mel('fl',t+144,m,74);P.mel('ci',t+144,'B4:3 | G4:3 | G4:3 | F#4:3 | G4:3 | G4:3 | E4:3 | D4:2 F#4:1 | B4:3 | G4:3 | B4:3 | F#4:3 | E4:3 | E4:3 | F#4:3 | D4:3',48)
    P.mel('cel',t+93,'D6:.5 G6:.5 A6:2',38);P.mel('fl',t+192,'E5:1 G5:1 C6:1 | B5:2 G5:1 | A5:1.5 G5:.5 E5:1 | G5:3',60);P.mel('cel',t+201,'D5:.5 G5:.5 A5:.5 B5:4',42);P.nota('gui',t+204,6,43,44);P.guarda('claro.mid',[(t+198,80),(t+202,62)])
def sendero():   # bosque: andar sin prisa, con maderas y pizzicato
    P=Pieza(100,23);P.ins('piz',45,100,44,64);P.ins('mar',12,84,86,66);P.ins('cl',71,82,58,82);P.ins('fag',70,86,80,74);P.ins('fla',74,72,40,88);P.ins('cu',49,74,66,88);P.ins('baj',43,86,64,60);P.ins('glo',9,56,96,90);P.ev.append((0,2,mido.Message('program_change',channel=9,program=0)));P.ev.append((0,1,mido.Message('control_change',channel=9,control=7,value=58)));P.ev.append((0,1,mido.Message('control_change',channel=9,control=91,value=80)))
    A=['D','C','G/B','D','Em7','G','Asus','A'];A2=['D','C','G/B','D','Em7','G','A7sus','D'];B=['Bm7','F#m7','G','D/F#','Em7','Bm7','Cadd9','A'];C=['Gmaj7','A/G','F#m7','Bm7','Em7','A7sus','Dadd9','D'];t=8;pv=[None]
    todo=A+A2+B+A2+C+A2
    for i,c in enumerate(['D','D']+todo+['C','D']):
        q=i*4;s=(i-2)//8;b,x=ac(c);pc=[60+k%12 for k in x[:3]]
        for j,k in((0,0),(1.5,1),(2,2),(3,1)):P.nota('piz',q+j,.4,pc[k],50+8*(j==0),.008)
        if i%2==0 or s in(3,5):
            for j in(.5,1,2.5,3.5):P.nota('mar',q+j,.4,pc[int(j*2)%3]+12*(j>2),36,.01)
        P.nota('baj',q,1.4,36+b%12 if b%12>3 else 48+b%12-12*0,58,.008);P.nota('baj',q+2,1.2,(43 if (b%12)>4 else 36)+(b+7)%12*0+0+((b%12)-7 if (b%12)>4 else b%12),46,.01)
        if i>=2:
            for j in range(8):P.nota('bat',q+j*.5,.2,70,20+10*(j%2==0)+6*(j==3),.006)
            if s in(1,3,5):P.nota('bat',q,.3,64,40,.006);P.nota('bat',q+1.5,.3,62,34,.006);P.nota('bat',q+3,.3,63,36,.006)
        if s in(2,4,5):P.cuerdas('cu',q,4,c,44,64,4,pv);P.ola('cu',q,4,64,92,70)
    m='A4:.5 D5:.5 E5:.5 F#5:1 E5:.5 D5:1 | E5:.5 D5:.5 C5:.5 G4:1.5 r:1 | B4:.5 D5:.5 G5:1 F#5:.5 E5:.5 D5:1 | A4:1.5 D5:.5 F#5:2 | G5:.5 F#5:.5 E5:1 B4:.5 D5:.5 E5:1 | D5:.5 B4:.5 G4:1 B4:.5 D5:.5 G5:1 | E5:1 D5:.5 E5:.5 A5:1 G5:1 | E5:3 r:1'
    m2=m.rsplit('|',2)[0]+'| E5:.5 G5:.5 F#5:.5 E5:1 D5:.5 E5:1 | D5:3 r:1'
    b='F#4:1 B4:.5 C#5:.5 D5:1.5 C#5:.5 | A4:2 C#5:1 E5:1 | D5:1 B4:.5 A4:.5 G4:1 B4:1 | A4:3 r:1 | G4:.5 A4:.5 B4:1 E5:1 D5:1 | B4:1.5 A4:.5 F#4:2 | G4:1 C5:1 E5:1 D5:1 | C#5:3 r:1'
    c='B4:1 D5:1 F#5:1.5 E5:.5 | E5:2 C#5:2 | A4:1 C#5:1 E5:1.5 D5:.5 | D5:3 r:1 | G5:1 F#5:.5 E5:.5 B4:1 E5:1 | D5:1 E5:1 G5:2 | F#5:1.5 E5:.5 D5:1 A4:1 | A4:3 r:1'
    P.mel('cl',t,m,66,0,.85);P.mel('fla',t+32,m2,62,0,.85);P.mel('fag',t+32,'F#3:2 A3:2 | G3:2 E3:2 | D3:2 G3:2 | F#3:4 | G3:2 B3:2 | B3:2 G3:2 | A3:2 G3:2 | F#3:3 r:1',50,0,.9);P.mel('fag',t+64,b,72,-1,.92);P.mel('cl',t+64,b,54,0,.92)
    P.mel('cl',t+96,m2,70,0,.85);P.mel('glo',t+96,m2,34,0,.6);P.mel('fla',t+128,c,64,0,.95);P.mel('cl',t+128,'G4:4 | A4:4 | F#4:4 | F#4:4 | G4:4 | G4:4 | F#4:4 | F#4:3 r:1',46);P.mel('fla',t+160,m2,70,0,.85);P.mel('cl',t+160,m2,62,-1,.85);P.mel('fag',t+160,'F#3:2 A3:2 | G3:2 E3:2 | D3:2 G3:2 | F#3:4 | G3:2 B3:2 | B3:2 G3:2 | A3:2 G3:2 | F#3:3 r:1',54,0,.9)
    P.mel('glo',t+194,'A5:.5 D6:.5 E6:.5 F#6:3',36);P.guarda('sendero.mid',[(t+196,90),(t+198,72)])
def velo():   # niebla: caña y violonchelo, casi parados
    P=Pieza(54,25);P.ins('cana',77,70,52,112);P.ins('vce',42,72,78,100);P.ins('vib',11,92,30,112);P.ins('tre',44,58,70,110);P.ins('coro',53,66,60,112);P.ins('baj',43,66,64,92);P.ins('arpa',46,82,100,110);P.ins('pia',0,74,44,112)
    C=['Am9','Fmaj7','Dm9','Em7','Am9','Cmaj7/G','Fmaj9','E7sus','Dm9','Am7','Bbmaj7','Fmaj7','Dm9','Bbl','E7sus','Am9','Fmaj9','Cmaj7/G','Dm9','Am9','Bbmaj7','E7sus','Am9','Am9'];t=4;pv=[None];pc=[None]
    for i,c in enumerate(C):
        q=t+i*4;P.cuerdas('tre',q,4,c,34,72,3,pv);P.ola('tre',q,4,30,74,34);P.bajo('baj',q,4,c,44,2 if i%4 else 1)
        if 7<i<22:P.cuerdas('coro',q,4,c,40,64,3,pc);P.ola('coro',q,4,40,86,46)
        P.arpa('pia' if i%2 else 'arpa',q+(1 if i%2 else 0),c,34,4,.75,55,(0,2,3,5))
    P.mel('vib',0,'E5:1 A5:1 B5:1 C6:2',42);P.mel('cana',t+4,'r:1 E4:1 A4:1 B4:1 | C5:3 A4:1 | B4:3.5 r:.5 | E4:1 A4:1 B4:1 E5:1 | D5:2 B4:2 | C5:1.5 B4:.5 A4:2 | B4:4',58)
    P.mel('vce',t+32,'D3:1 F3:1 A3:1 E4:1 | C4:3 A3:1 | D4:1.5 C4:.5 Bb3:2 | A3:3 C4:1 | F4:1.5 E4:.5 D4:1 A3:1 | Bb3:2 E4:2 | D4:2 B3:2 | A3:4',66);P.mel('vib',t+48,'r:2 A5:1 C6:1 | r:2 F5:1 E5:1 | r:4 | r:1 E5:1 A5:1 B5:1',36)
    P.mel('cana',t+64,'C5:1 A4:1 G4:2 | E5:3 D5:1 | F5:1.5 E5:.5 D5:1 A4:1 | C5:4 | D5:2 Bb4:2 | B4:4 | A4:4',62);P.mel('vce',t+64,'A3:4 | G3:4 | A3:2 F3:2 | E3:4 | F3:4 | E3:4 | A3:4',50);P.mel('vib',t+88,'E5:1 A5:1 B5:1 C6:1 | E6:4',38);P.guarda('velo.mid',[(t+88,48),(t+92,40)])
def cumbre():   # altura: trompas y cuerdas, mucho aire
    P=Pieza(76,27);P.ins('tr',60,84,48,98);P.ins('cu',48,82,70,95);P.ins('ce',42,82,86,86);P.ins('cb',43,78,64,80);P.ins('arpa',46,84,98,90);P.ins('tim',47,84,60,98);P.ins('ob',68,74,54,94);P.ins('fl',73,72,36,98);P.ins('met',61,64,76,98);P.ins('coro',52,64,64,105)
    A=['Cadd9','D/C','Cadd9','G/B','Am7','Fmaj7','C/E','Gsus'];B=['Fmaj7','G/F','Em7','Am7','Dm7','Fmaj7','Gsus','G'];C=['Ab','Bb/Ab','Gm7','Cm7','Ab','Fm7','Gsus','G'];t=8;pv=[None];pc=[None]
    P.arpa('arpa',0,'Cadd9',44,16,.5,43);P.mel('tr',2,'G3:1 C4:1 D4:1 E4:3',52)
    todo=A+B+C+A+['Fmaj7','C/E','Fmaj7','Cadd9']
    for i,c in enumerate(todo):
        q=t+i*4;s=i//8;P.arpa('arpa',q,c,44+4*(s==3),8,.5,48,(0,2,3,4,5,4,3,2));P.cuerdas('cu',q,4,c,(50,58,56,68,48)[s],64,4,pv);P.ola('cu',q,4,72,(104,112,108,120,96)[s],80);P.bajo('ce',q,4,c,56+6*(s==3));P.bajo('cb',q,4,c,48,1)
        if s in(2,3):P.cuerdas('coro',q,4,c,46+10*(s==3),67,3,pc)
        if s==3:P.cuerdas('met',q,4,c,50,57,3,[None])
        if i in(8,16,24):[P.nota('tim',q-2+j*.25,.3,43,24+8*j) for j in range(8)];P.nota('tim',q,2,36+ac(c)[0]%12 if ac(c)[0]%12>4 else 48+ac(c)[0]%12,78)
    m='G3:1 C4:1 D4:1 E4:1 | F#4:2 D4:2 | G4:1.5 F4:.5 E4:1 C4:1 | D4:4 | E4:1 D4:.5 C4:.5 A3:1 C4:1 | A4:2.5 G4:.5 F4:1 | E4:1 G4:1 C5:2 | D5:2 C5:1 D5:1'
    P.mel('tr',t,m,70);P.mel('ob',t+32,'A4:1 C5:1 E5:1.5 D5:.5 | D5:2 B4:2 | G4:1 B4:1 E5:1.5 D5:.5 | C5:3 E5:1 | F5:1.5 E5:.5 D5:1 A4:1 | C5:1 E5:1 A5:2 | G5:2 F5:1 E5:1 | D5:4',66);P.mel('fl',t+48,'C5:4 | E5:2 A5:2 | C6:2 A5:1 G5:1 | B5:4',48)
    P.mel('tr',t+64,'C4:1 Eb4:1 Ab4:1.5 G4:.5 | F4:2 D4:2 | Bb3:1 D4:1 G4:1.5 F4:.5 | Eb4:3 G4:1 | Ab4:1.5 G4:.5 Eb4:2 | F4:1 Ab4:1 C5:2 | D5:2 C5:2 | B4:4',74);P.mel('fl',t+64,'Eb5:4 | D5:4 | D5:4 | C5:4 | C5:2 Eb5:2 | Ab5:4 | G5:4 | G5:4',50)
    P.mel('tr',t+96,m,86);P.mel('cu',t+96,m,64,1);P.mel('fl',t+96,'E5:4 | D5:4 | G5:4 | D5:4 | E5:4 | F5:4 | G5:2 E5:2 | D5:4',52);P.mel('ob',t+128,'A4:1 C5:1 E5:2 | G5:2 E5:2 | A4:1 C5:1 F5:1 E5:1 | D5:1 E5:3',60);P.guarda('cumbre.mid',[(t+136,66),(t+140,52)])
def agua():   # junto al río: todo corre
    P=Pieza(80,29);P.ins('pia',0,84,56,90);P.ins('arpa',46,82,90,92);P.ins('ob',68,78,70,94);P.ins('fl',73,70,42,96);P.ins('cu',49,78,64,92);P.ins('ce',42,78,84,86);P.ins('cel',8,72,28,102)
    A=['Aadd9','E/G#','F#m7','Dmaj7','A/C#','Bm7','Dmaj7','Esus'];B=['F#m','C#m7','Dmaj7','A/C#','Bm7','F#m7','Dl','E'];t=4;pv=[None];P.arpa('pia',0,'Aadd9',40,8,.5,45,(0,1,2,3,4,5,6,7))
    F=((0,2,3,4,5,4,3,2,3,4,5,6,5,4,3,2),(0,3,2,4,3,5,4,6,5,4,3,4,2,3,1,2))
    for i,c in enumerate(A+A+B+A+['Dmaj7','A/C#','Dmaj7','Aadd9']):
        q=t+i*4;s=i//8;P.arpa('pia',q,c,(40,42,38,44,36)[s],16,.25,45,F[i%2]);
        if s:P.cuerdas('cu',q,4,c,(0,44,48,54,42)[s],64,4,pv);P.ola('cu',q,4,60,98,66);P.bajo('ce',q,4,c,48)
        if s in(2,3):P.arpa('arpa',q+2,c,38,8,.25,69,(0,1,2,3,4,3,2,1))
    m='E4:1 A4:1 B4:1 C#5:1 | B4:3 G#4:1 | A4:1 C#5:1 E5:1.5 C#5:.5 | D5:2 A4:2 | C#5:1.5 B4:.5 A4:1 E5:1 | D5:2 B4:2 | F#4:1 A4:1 D5:1 C#5:1 | B4:4';m2=m.rsplit('|',2)[0]+'| F#5:1.5 E5:.5 D5:1 C#5:1 | B4:2 E5:2'
    b='A4:1 C#5:1 F#5:1.5 E5:.5 | E5:2 C#5:1 G#4:1 | A4:1 D5:1 F#5:1.5 E5:.5 | C#5:3 E5:1 | D5:1.5 C#5:.5 B4:1 F#4:1 | A4:2 C#5:2 | D5:1 E5:1 G#5:1 F#5:1 | E5:4'
    P.mel('ob',t,m,64);P.mel('fl',t+32,m2,66,1);P.mel('ce',t+64,b,62,-1);P.mel('ob',t+64,b,62);P.mel('fl',t+96,m2,72,1);P.mel('ob',t+96,'C#5:4 | B4:4 | A4:4 | A4:4 | A4:4 | F#4:4 | A4:4 | G#4:4',46)
    P.mel('cel',t+62,'E5:.5 A5:.5 B5:1',38);P.mel('ob',t+128,'F#4:1 A4:1 D5:2 | E5:2 C#5:2 | A4:1 D5:1 F#5:1 E5:1 | C#5:4',56);P.mel('cel',t+140,'E5:.5 A5:.5 B5:.5 C#6:4',42);P.guarda('agua.mid',[(t+136,70),(t+140,54)])
def hondo():   # la cueva: gotas, eco y algo muy grave
    P=Pieza(50,31);P.ins('cb',43,80,64,100);P.ins('vib',11,94,34,120);P.ins('cel',8,78,96,120);P.ins('coro',53,62,64,120);P.ins('pia',0,84,58,120);P.ins('tre',44,50,70,115);P.ins('vce',42,58,80,110)
    C=['Em9','Em9','Cl','Cl','Am9','Am9','B7sus','B7sus','Em9','G5','Cmaj7','Am9','Fl','Fl','B7sus','Em9','Cl','Am9','B7sus','Em9','Em9'];t=4;pv=[None];pc=[None]
    for i,c in enumerate(C):
        q=t+i*4;b,x=ac(c);
        if i%2==0:P.nota('cb',q,8,28+(b-4)%12 if (b-4)%12<8 else 16+(b-4)%12,50,.02,1);P.ola('cb',q,8,50,104,46)
        if i>3:P.cuerdas('coro',q,4,c,34,62,3,pc);P.ola('coro',q,4,30,78,34)
        if i%4 in(2,3):P.cuerdas('tre',q,4,c,30,76,2,pv);P.ola('tre',q,4,20,62,20)
        R=P.r;pcs=sorted({p%12 for p in x})
        for j in range(R.choice((1,2,2,3))):P.nota(R.choice(('vib','cel')),q+R.choice((.5,1,1.75,2.5,3,3.5)),2.5,72+R.choice(pcs)+12*(R.random()<.3),30+R.random()*16,.03)
        if i%4==0:P.nota('pia',q,5,40+(b-4)%12 if (b-4)%12<8 else 28+(b-4)%12,46,.02,1)
    P.mel('vib',t+8,'B4:1 E5:1 F#5:1 G5:3',46);P.mel('vce',t+32,'E3:1 B3:1 F#3:2 | D4:3 B3:1 | C4:2 B3:1 G3:1 | A3:4 | F3:1 A3:1 B3:2 | C4:2 E4:2 | D4:2 E4:2 | B3:4',56);P.mel('pia',t+64,'B4:1 E5:1 F#5:1 G5:1 | E5:4 | A4:1 B4:1 E5:2 | B4:4',40);P.guarda('hondo.mid',[(t+76,42)])
def despues():   # al acabar una pelea: se respira
    P=Pieza(66,33);P.ins('pia',0,90,56,92);P.ins('cu',49,80,68,94);P.ins('ce',42,80,84,86);P.ins('ci',69,72,46,94);P.ins('cel',8,74,96,104);pv=[None];t=2
    for i,c in enumerate(['Dadd9','Gmaj7','Bm7','Asus','Gadd9','D/F#','Em7','Asus','Gmaj7','Dadd9','Dadd9']):
        q=t+i*4;P.arpa('pia',q,c,38,8,.5,45,(0,2,3,4,5,4,3,2));P.cuerdas('cu',q,4,c,44,64,4,pv);P.ola('cu',q,4,60,96,64);i>3 and P.bajo('ce',q,4,c,46)
    P.mel('pia',t,'A4:1 D5:1 E5:1 F#5:1 | D5:4 | F#5:1 E5:1 D5:1 A4:1 | E5:4',62);P.mel('ci',t+16,'B4:1 D5:1 G5:1.5 F#5:.5 | A4:2 D5:2 | G4:1 B4:1 E5:1 D5:1 | E5:4 | D5:2 B4:2 | A4:4',60);P.mel('cel',t+36,'A5:.5 D6:.5 E6:.5 F#6:4',44);P.guarda('despues.mid',[(t+36,54),(t+40,44)])
def bate(P,q,r,s,i,fuerte=0):   # tambores de pelea: s, sección
    for j,v in((0,104),(.75,64),(1.5,86),(2.5,78),(3,94),(3.5,66)):
        if s>0 or j in(0,1.5,3):P.nota('taiko',q+j,.5,45 if j in(0,1.5,3) else 52,v+fuerte,.004)
    if i%8==7:[P.nota('tim',q+2+j*.25,.24,r,46+j*8,.003) for j in range(8)]
    if i%8==0:P.nota('bat',q,3,49,82,.002)
    for j in range(8):P.nota('bat',q+j*.5,.2,42,30+(12 if j in(0,3,6) else 0),.004)
def pelea2():   # pelea ligera: el ritmo va de tres en tres
    P=Pieza(156,35);P.ins('spi',45,112,84,45);P.ins('cue',48,96,46,55);P.ins('cor',48,100,80,50);P.ins('baj',43,104,64,45);P.ins('tr',60,82,42,62);P.ins('fl',72,70,30,64);P.ins('ob',68,78,96,64);P.ins('tim',47,78,64,55);P.ins('taiko',116,82,64,50);P.ins('xil',13,92,100,55);P.ins('met',61,86,56,60);P.ev.append((0,2,mido.Message('program_change',channel=9,program=48)));P.ev.append((0,1,mido.Message('control_change',channel=9,control=7,value=80)))
    C=['Em','Em','C','D','Em','Em','Am','B', 'Em','D','C','G','Am','Em','C','B', 'C','D','Em','G','Am','C','D','B', 'Em','D','C','G','Am','Em','B','Em', 'Am','Am','Em','Em','F','F','B','B', 'C','D','G','Em','Am','C','B','B', 'Em','D','C','G','Am','C','B','Em'];L=len(C)*4
    for rep in range(2):
        t=4+rep*L
        for i,c in enumerate(C if rep==0 else C[:3]):
            s=i//8;q=t+i*4;b,x=ac(c);r=28+(b-4)%12;ter=60+x[1]%12;qui=60+x[2]%12;fu=60+x[0]%12;suave=s==4
            for j,d in((0,0),(1.5,0),(3,7),(3.5,12)) if suave else ((0,0),(.5,12),(1.5,0),(2,12),(3,7),(3.5,12)):P.nota('baj',q+j,.42,r+d,76-14*suave,.004,.8)
            if not suave:
                for j in range(8):P.nota('cor',q+j*.5,.34,(fu,qui,ter,fu,qui,ter,fu,qui)[j]-(12 if fu>66 else 0),58+(14 if j in(0,3,6) else 0),.004,.75)
            for j in range(8):P.nota('spi',q+j*.5,.3,(fu,ter,qui,fu+12,ter,qui,fu+12,qui)[j],(50 if suave else 44)+(10 if j in(0,3,6) else 0),.004,.8)
            if suave:P.cuerdas('cue',q,4,c,46,66,4,[None])
            else:bate(P,q,r+12,s,i)
            if s in(1,3,5,6):[P.nota('met',q+j,.45,n-12,60,.005,.8) for j in(0,1.5,3) for n in(ter,qui)]
        if rep==0:
            h='B4:.5 E5:1 F#5:.5 G5:1.5 F#5:.5 | F#5:1.5 E5:.5 D5:2 | E5:1 G5:.5 C6:1.5 B5:1 | B5:1 G5:1 D5:2 | C5:1 E5:1 A5:1 G5:1 | G5:1 F#5:.5 E5:1.5 B4:1 | E5:1 F#5:1 G5:1 A5:1 | F#5:2 D#5:2';h2=h.rsplit('|',2)[0]+'| A5:1 F#5:1 D#5:1 F#5:1 | E5:4'
            v='G5:.5 E5:.5 C5:1 E5:.5 G5:.5 C6:1 | A5:.5 F#5:.5 D5:1 F#5:.5 A5:.5 D6:1 | B5:1.5 A5:.5 G5:1 E5:1 | D6:2 B5:1 G5:1 | C6:.5 B5:.5 A5:1 E5:.5 A5:.5 C6:1 | B5:.5 A5:.5 G5:1 E5:1 G5:1 | A5:1 B5:.5 C6:.5 D6:1 F#5:1 | B5:3 r:1'
            P.mel('cue',t+16,'B4:.5 E5:.5 F#5:.5 G5:2.5 | r:4 | C5:.5 E5:.5 A5:.5 C6:2.5 | B5:2 D#5:2',72);P.mel('cue',t+32,h,82,0,.9);P.mel('tr',t+32,h,84,-1,.9);P.mel('fl',t+64,v,66,0,.88);P.mel('ob',t+64,v,72,0,.88);P.mel('xil',t+64,v,44,0,.6);P.mel('tr',t+96,h2,92,-1,.9);P.mel('cue',t+96,h2,86,0,.9);P.mel('fl',t+96,h2,62,1,.8)
            P.mel('ob',t+128,'E5:3 D5:1 | C5:2 A4:2 | B4:4 | G4:2 B4:2 | C5:3 B4:1 | A4:2 F5:2 | F#5:4 | D#5:4',72);P.mel('cue',t+160,v.replace('B5:1.5 A5:.5 G5:1 E5:1 | D6:2 B5:1 G5:1','D6:2 B5:1 G5:1 | B5:1.5 A5:.5 G5:1 E5:1'),84,0,.9);P.mel('tr',t+192,h2.replace('G5:1 F#5:.5 E5:1.5 B4:1','G5:1 E5:.5 C5:1.5 E5:1'),96,-1,.9);P.mel('cue',t+192,h2.replace('G5:1 F#5:.5 E5:1.5 B4:1','G5:1 E5:.5 C5:1.5 E5:1'),90,0,.9);P.mel('xil',t+192,h2,48,1,.6)
    [P.nota('tim',j*.25,.24,40,40+j*4,.003) for j in range(16)];P.guarda('pelea2.mid')
def coloso():   # pelea contra alguien mucho más fuerte: pesa
    P=Pieza(126,37);P.ins('bajos',48,106,76,55);P.ins('baj',43,108,64,50);P.ins('tro',57,92,50,66);P.ins('tr',60,94,40,68);P.ins('cue',48,100,46,62);P.ins('coro',52,92,64,92);P.ins('tim',47,92,64,66);P.ins('taiko',116,100,64,62);P.ins('trm',44,84,84,72);P.ins('cam',14,84,30,96);P.ins('spi',45,96,90,52);P.ev.append((0,2,mido.Message('program_change',channel=9,program=48)));P.ev.append((0,1,mido.Message('control_change',channel=9,control=7,value=92)))
    C=['Cm','Cm','Ab','G','Cm','Cm','Fm','G', 'Cm','Bb','Ab','Eb','Fm','Cm','Db','G', 'Ab','Bb','Cm','Eb','Fm','Ab','Db','G', 'Cm','Bb','Ab','Eb','Fm','Db','G','Cm', 'Fm','Fm','Cm','Cm','Db','Db','G','G', 'Cm','Bb','Ab','Eb','Fm','Db','G','Cm'];L=len(C)*4;pc=[None]
    for rep in range(2):
        t=4+rep*L
        for i,c in enumerate(C if rep==0 else C[:3]):
            s=i//8;q=t+i*4;b,x=ac(c);r=24+b%12;r+=12 if r<28 else 0;fu=48+x[0]%12;ter=48+x[1]%12;qui=48+x[2]%12;hueco=s==4
            for j in(0,.75,1.5,2,2.75,3.5):P.nota('bajos',q+j,.5,r+12+(1 if j==3.5 and i%2 else 0),(84 if j in(0,1.5) else 68)-16*hueco,.004,.8)
            P.nota('baj',q,3.8,r,84,.004,1)
            for j in range(16):P.nota('spi',q+j*.25,.2,(fu,qui,ter,qui)[j%4]+12,(40 if hueco else 48)+(12 if j%4==0 else 0),.003,.8)
            if s>0:P.cuerdas('coro',q,4,c,(0,58,62,74,64,80)[s],64,4,pc);P.ola('coro',q,4,84,118,90)
            if s in(1,3,5):[P.nota('tro',q+j,d,n,(80 if j==0 else 66),.005,.9) for j,d in((0,1.4),(1.5,1.4),(3,.9)) for n in(fu-(12 if fu>55 else 0),qui)]
            for j,v in((0,116),(1.5,88),(2,100),(3.5,80)) if not hueco else ((0,100),(3,60),(3.5,74)):P.nota('taiko',q+j,.7,41 if j in(0,2) else 47,v,.004);P.nota('tim',q+j,.5,r+12,v-24,.004)
            if i%8==0:P.nota('bat',q,4,49,96,.002);P.nota('cam',q,4,60+b%12,66,.004)
            if i%8==7:[P.nota('tim',q+2+j*.25,.24,r+12,50+j*8,.003) for j in range(8)];[P.nota('taiko',q+2+j*.5,.4,47,64+j*12,.003) for j in range(4)]
            if hueco:P.cuerdas('trm',q,4,c,58,70,4,[None]);P.ola('trm',q,4,50,110,60)
        if rep==0:
            h='G4:1 C5:1 D5:1 Eb5:1 | D5:2.5 C5:.5 Bb4:1 | C5:1 Eb5:1 Ab5:2 | G5:2 Eb5:1 Bb4:1 | Ab4:1 C5:1 F5:1.5 Eb5:.5 | Eb5:1 D5:1 C5:1 G4:1 | Ab4:1 Db5:1 F5:2 | D5:2 B4:2';h2='G4:1 C5:1 D5:1 Eb5:1 | F5:2.5 Eb5:.5 D5:1 | C5:1 Eb5:1 Ab5:2 | Bb5:2 G5:1 Eb5:1 | F5:1 Ab5:1 C6:1.5 Bb5:.5 | Ab5:2 F5:1 Db5:1 | D5:1 G5:1 F5:1 D5:1 | C5:4'
            v='C5:1.5 Eb5:.5 Ab5:1 G5:1 | F5:1.5 D5:.5 Bb4:2 | Eb5:1.5 D5:.5 C5:1 G5:1 | Bb5:2 G5:2 | Ab5:1.5 G5:.5 F5:1 C5:1 | Eb5:1.5 F5:.5 Ab5:2 | F5:1 Ab5:1 Db6:2 | B5:4'
            P.mel('tr',t+16,'G3:.5 C4:.5 D4:.5 Eb4:2.5 | r:4 | Ab3:.5 C4:.5 F4:.5 Ab4:2.5 | G4:4',88);P.mel('tr',t+32,h,94,-1,.95);P.mel('cue',t+32,h,78,0,.95);P.mel('cue',t+64,v,90,0,.95);P.mel('tr',t+64,v,70,-1,.95);P.mel('tr',t+96,h2,104,-1,.95);P.mel('tro',t+96,h2,84,-1,.95);P.mel('cue',t+96,h2,92,0,.95)
            P.mel('cam',t+128,'C5:4 | Ab4:4 | G4:4 | Eb5:4 | F5:4 | Db5:4 | D5:4 | B4:4',58);P.mel('tr',t+144,'F4:2 Ab4:2 | Db5:4 | D5:2 G4:2 | B4:4',84,-1);P.mel('cue',t+160,h2,100,1,.95);P.mel('tr',t+160,h2,106,-1,.95);P.mel('tro',t+160,h2,88,-1,.95)
    [P.nota('taiko',j*.5,.4,41,60+j*7,.003) for j in range(8)];P.nota('tim',0,4,36,90);P.guarda('coloso.mid')
for q in sys.argv[1:]:globals()[q]()

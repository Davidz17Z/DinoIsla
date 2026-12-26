# Hace un mapa de prueba grande (640 m) en el formato de los mapas dibujados fuera: altura.png, zonas.png y mapa.json.
# Sirve para probar el importador y medir el juego con ese tamaño. No es ningún sitio de la historia.
# Uso: python modelado/mapa/ejemplo.py carpeta   (numpy, scipy y pillow)
import sys,os,json
import numpy as np
from PIL import Image
from scipy import ndimage as nd
C=sys.argv[1];os.makedirs(C,exist_ok=True)
L=640;n=1121;A0,A1=-20,80;g=np.linspace(-L/2,L/2,n);X,Y=np.meshgrid(g,g);rng=np.random.default_rng(5)
def ruido(paso,sem):
    r=np.random.default_rng(sem);k=int(L/paso)+4;a=nd.zoom(r.random((k,k)),(n+40)/k,order=3);return a[20:20+n,20:20+n]-.5
fino=ruido(9,3)*.5+ruido(4.5,4)*.25
suave=lambda t:np.clip(t,0,1)**2*(3-2*np.clip(t,0,1))
def dist(lineas):
    m=np.ones((n,n),bool)
    for l in lineas:
        for a,b in zip(l,l[1:]):
            q=max(2,int(np.hypot(b[0]-a[0],b[1]-a[1])/.3));t=np.linspace(0,1,q);i=np.round((a[0]+(b[0]-a[0])*t+L/2)/L*(n-1)).astype(int);j=np.round((a[1]+(b[1]-a[1])*t+L/2)/L*(n-1)).astype(int);ok=(i>=0)&(i<n)&(j>=0)&(j<n);m[j[ok],i[ok]]=False
    return nd.distance_transform_edt(m)*L/(n-1)
def curva(p,k=5):
    o=[p[0]]
    for i in range(1,len(p)):
        a,b,c,d=(np.array(p[max(0,i-2)]),np.array(p[i-1]),np.array(p[i]),np.array(p[min(len(p)-1,i+1)]))
        for t in np.linspace(0,1,k+1)[1:]:o.append([round(float(v),1) for v in .5*(2*b+(c-a)*t+(2*a-5*b+4*c-d)*t*t+(3*b-a-3*c+d)*t**3)])
    return o
rio=curva([[20,-330],[34,-270],[8,-200],[-18,-140],[6,-80],[30,-20],[12,50],[-14,110],[4,180],[30,250],[22,330]])
cam={'Camino del este':curva([[250,196],[222,176],[196,150],[172,112],[136,86],[96,70],[56,44],[21,26]]),
 'Camino del oeste':curva([[21,26],[-22,20],[-66,34],[-112,26],[-158,-6],[-204,-24],[-246,-18],[-276,-30]]),
 'Camino de las colinas':curva([[-66,34],[-84,-14],[-70,-64],[-96,-112],[-84,-158],[-112,-196],[-100,-234]])}
sen={'Senda de la loma':curva([[136,86],[150,40],[132,-10],[156,-56],[140,-104],[108,-140]]),'Senda del bosquete':curva([[-112,26],[-128,76],[-160,116],[-196,150]])}
peleas=[[172,96,11],[84,40,11],[-52,4,11],[-150,18,11],[-70,-134,11],[134,-30,11],[-176,128,11]]
dr=dist([rio]);dc=dist(cam.values());ds=dist(sen.values());orilla=6.2
borde=np.maximum(np.abs(X)-272,np.abs(Y)-232)
h=5+ruido(120,1)*15+ruido(46,2)*7+22*np.exp(-(((X+96)/120)**2+((Y+205)/80)**2))+15*np.exp(-(((X-150)/70)**2+((Y+90)/90)**2))+12*np.exp(-(((X-255)/70)**2+((Y-200)/60)**2))
h=np.maximum(h,2.8+.3*fino)
h+=46*suave(borde/46)*(.75+.7*ruido(30,8))
h+=fino*1.5*suave(dc/8)
for x,y,r in peleas:
    d=np.hypot(X-x,Y-y);k=1-suave((d-r)/14);h=h*(1-k)+h[d<r].mean()*k
liso=nd.gaussian_filter(h,9);k=1-suave((dc-1.6)/6);h=h*(1-k)+liso*k
liso=nd.gaussian_filter(h,4);k=1-suave((ds-1)/3);h=h*(1-k)+liso*k
niv=1.6;seco=suave((Y-60)/30)   # al sur, el cauce va seco
an=5+1.6*ruido(24,9);k=1-suave((dr-an*.55)/(9+4*ruido(30,12)+26*np.exp(-(np.hypot(X-21,Y-26)/34)**2)));h=h*(1-k)+(niv-1.15+.95*seco)*k
vado=np.exp(-(dc/4)**4)*np.exp(-(np.hypot(X-21,Y-26)/22)**6);h=np.maximum(h,(niv-.16)*vado+h*(1-vado))
lago=np.hypot((X+190)/26,(Y-60)/17)+.25*ruido(12,14);k=1-suave((lago-.8)/.75);h=h*(1-k)+(6.6-1.9*(1-suave(lago/.95)))*k;nivl=7
gy,gx=np.gradient(h,L/(n-1));P=np.hypot(gx,gy)
z=np.zeros((n,n),int)   # pradera
r1,r2,r3=ruido(34,21),ruido(17,22),ruido(52,23)
z[(r1+.5*r2>.17)]=1;z[(r2+.6*r1<-.36)]=2;z[(r3+.4*r2>.3)]=4
bos=(np.hypot((X+190)/44,(Y-150)/36)+.5*r2<1)|((borde>-16)&(r1<.05))|(np.hypot((X-60)/28,(Y+170)/24)+.5*r2<1);z[bos]=3
agua=((dr<14)&(h<niv-.04)&(seco<.5))|((lago<1.5)&(h<nivl-.04))
z[(dr<13)&(h<niv+.9)]=8;z[(dr<13)&(seco>.45)&(h<2.6)]=6;z[(lago<1.5)&(h<nivl+.4)]=8
z[P>.95]=9;z[(dc<1.25)|(ds<.5)]=5;z[agua]=7
COL=np.array([(122,168,74),(201,178,74),(200,120,170),(47,96,48),(110,120,60),(169,131,89),(140,100,75),(60,120,200),(217,200,150),(140,140,130)],'u1')
Image.fromarray(((h-A0)/(A1-A0)*65535).round().clip(0,65535).astype(np.uint16)).save(C+'/altura.png');Image.fromarray(COL[z]).save(C+'/zonas.png')
cam_=[dict(nombre=k,tipo='principal',ancho=2.4,puntos=v) for k,v in cam.items()]+[dict(nombre=k,tipo='senda',ancho=.8,puntos=v) for k,v in sen.items()]
lug=[('llegada','La entrada',246,194,10),('vado','El vado',21,26,8),('loma','La loma',-100,-222,10),('laguna','La charca',-164,58,8),('bosquete','El bosquete',-190,146,14),('piedras','Las piedras',108,-140,9),('cauce','El cauce seco',10,190,9),('mirador','El alto',150,-70,8)]
piezas=[dict(que='hito',x=x,z=y,alto=a,giro=int(rng.integers(0,360))) for x,y,a in [(108,-146,4),(113,-138,3),(102,-136,3.4),(-94,-216,6),(60,52,2),(-60,40,2),(150,-64,3)]]
hall=[dict(que=q,x=x,z=y) for q,x,y in [('tronco',206,120),('tronco',-20,70),('rocas',-220,40),('rocas',80,-60),('rocas',30,-120),('tronco',-150,-90),('rocas',180,10),('tronco',90,150),('rocas',-80,150),('rocas',-190,-120),('tronco',200,-120),('rocas',60,-200),('tronco',-40,-190),('rocas',-20,220),('tronco',120,200),('rocas',-250,-90),('tronco',-240,190),('rocas',230,-190),('tronco',-110,210)]]
json.dump(dict(id='llanura-prueba',nombre='Llanura de prueba',lado=L,altura_min=A0,altura_max=A1,jugable=dict(x=[-280,280],z=[-240,240]),inicio=[244,192],mira=[150,60],caminos=cam_,rios=[dict(nombre='El río',nivel=niv,ancho=8,puntos=[p for p in rio if -330<p[1]<72]),dict(nombre='La charca',nivel=nivl,ancho=30,puntos=[[-198,60],[-184,60]])],puentes=[dict(x=21,z=26,largo=30,que='vado')],
 lugares=[dict(id=a,nombre=b,x=c,z=d,r=e) for a,b,c,d,e in lug],peleas=peleas,piezas=piezas,hallazgos=hall,lejanias=[dict(tipo='nieve',rumbo=-14,lejos=620,ancho=470,alto=230),dict(tipo='nieve',rumbo=22,lejos=680,ancho=420,alto=190),dict(tipo='volcan',rumbo=-82,lejos=640,ancho=400,alto=200)]),open(C+'/mapa.json','w'),ensure_ascii=False)

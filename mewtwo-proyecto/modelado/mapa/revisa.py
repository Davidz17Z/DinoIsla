# Revisa los archivos del mapa antes de entregarlos. Uso: python revisa.py carpeta      (necesita numpy, scipy y pillow)
# La carpeta lleva altura.png, zonas.png y mapa.json. Escribe revision.png: el mapa visto desde arriba con todo lo del json encima.
import sys,json,os
import numpy as np
from PIL import Image,ImageDraw,ImageFont
from scipy import ndimage as nd
Image.MAX_IMAGE_PIXELS=None
C=sys.argv[1] if len(sys.argv)>1 else '.';mal=[];ojo=[];bien=[]
def di(ok,t,grave=True):(bien if ok else mal if grave else ojo).append(t)
ZONAS={'pradera':(122,168,74),'pasto_alto':(201,178,74),'flores':(200,120,170),'arboleda':(47,96,48),'matorral':(110,120,60),'camino':(169,131,89),'barro_seco':(140,100,75),'orilla':(217,200,150),'agua':(60,120,200),'roca':(140,140,130),'grava':(235,235,230)}
M=json.load(open(os.path.join(C,'mapa.json'),encoding='utf8'));LADO=float(M['lado']);A0,A1=M['altura_min'],M['altura_max']
im=Image.open(os.path.join(C,'altura.png'));a=np.asarray(im)
di(a.ndim==2 and a.dtype in (np.uint16,np.int32),f'altura.png es de grises de 16 bits (modo {im.mode})')
if a.ndim>2:a=a[...,0].astype(float)*257
a=a.astype(float);n=a.shape[0];di(a.shape==(n,n),f'altura.png es cuadrada: {a.shape}');PX=LADO/(n-1);H=A0+a/65535*(A1-A0)
niveles=len(np.unique(a));di(niveles>1500 or niveles>(A1-A0)*20,f'la altura no va a escalones: {niveles} valores distintos')
z=np.asarray(Image.open(os.path.join(C,'zonas.png')).convert('RGB')).astype(int);di(z.shape[:2]==a.shape,f'zonas.png mide lo mismo que altura.png: {z.shape[:2]}')
nom=list(ZONAS);pal=np.array([ZONAS[k] for k in nom]);dist=((z[:,:,None,:]-pal[None,None])**2).sum(-1);Z=dist.argmin(-1);raro=(dist.min(-1)>27).mean()
di(raro<.002,f'zonas.png solo usa los colores de la tabla (fuera: {raro*100:.2f} %)')
es=lambda k:Z==nom.index(k)
pix=lambda x,y:(int(round(np.clip((y/LADO+.5)*(n-1),0,n-1))),int(round(np.clip((x/LADO+.5)*(n-1),0,n-1))))
gz,gx=np.gradient(H,PX);P=np.hypot(gx,gz)
k=max(1,int(round(1.15/PX)));P=nd.uniform_filter(P,k) if k>1 else P
# --- por dónde se anda: cuesta de menos de 45° y sin agua (nadar vale, pero no puede hacer falta)
dentro=np.zeros_like(H,bool);x0,x1=M['jugable']['x'];y0,y1=M['jugable']['z'];(j0,i0),(j1,i1)=pix(x0,y0),pix(x1,y1);dentro[j0:j1+1,i0:i1+1]=True
pisa=(P<1.0)&~es('agua')&dentro
def linea(l,paso=.8):
    o=[]
    for (xa,za,*_),(xb,zb,*_) in zip(l,l[1:]):
        q=max(1,int(np.hypot(xb-xa,zb-za)/paso));o+=[(xa+(xb-xa)*t/q,za+(zb-za)*t/q) for t in range(q)]
    return o+[tuple(l[-1][:2])]
puentes=M.get('puentes',[])
for q in puentes:
    j,i=pix(q['x'],q['z']);r=int(q.get('largo',6)/2/PX)+2;yy,xx=np.ogrid[:n,:n];pisa|=(yy-j)**2+(xx-i)**2<=r*r
et,_=nd.label(pisa);ini=M['inicio'];j,i=pix(*ini);di(x0<ini[0]<x1 and y0<ini[1]<y1,f'el inicio {ini} está dentro de la parte jugable')
v=et[max(0,j-3):j+4,max(0,i-3):i+4];v=v[v>0];di(v.size>0,f'en el inicio {ini} se puede estar de pie');base=np.bincount(v).argmax() if v.size else -1;llega=et==base
m2=llega.sum()*PX*PX;bien.append(f'se puede andar por {m2:,.0f} m² (el bosque tiene unos 26.900)'.replace(',','.'))
def alcanza(x,y,r=3):
    j,i=pix(x,y);q=max(1,int(r/PX));return llega[max(0,j-q):j+q+1,max(0,i-q):i+q+1].any()
ids=set()
for l in M['lugares']:
    di(l['id'] not in ids,f"el id «{l['id']}» no se repite") if l['id'] in ids else ids.add(l['id'])
    di(alcanza(l['x'],l['z'],l['r']),f"se llega andando a «{l['nombre']}»",not l.get('secreto'))
for c in M['caminos']:
    t=linea(c['puntos']);h=np.array([H[pix(*p)] for p in t]);s=np.array([.8]*(len(t)-1));cu=np.abs(np.diff(nd.uniform_filter1d(h,5)))/s if len(t)>6 else np.zeros(1);g=np.degrees(np.arctan(cu.max()));tope=30 if c.get('tipo','principal')=='principal' else 38
    di(g<=tope,f"«{c['nombre']}»: cuesta de {g:.0f}° como mucho (tope {tope}°)",g>tope+8)
    f=sum(not alcanza(*p,1.6) for p in t if x0<p[0]<x1 and y0<p[1]<y1);di(f<=2,f"«{c['nombre']}» no se corta" if f<=2 else f"«{c['nombre']}» se corta en {f} puntos (agua sin puente o pared)")
    rec=max((np.hypot(b[0]-a[0],b[1]-a[1]) for a,b in zip(c['puntos'],c['puntos'][1:])),default=0);di(rec<45,f"«{c['nombre']}» tiene curvas (tramo recto más largo: {rec:.0f} m)",False)
for x,y,r in M['peleas']:
    j,i=pix(x,y);q=int(r/PX);yy,xx=np.ogrid[-q:q+1,-q:q+1];D=(yy**2+xx**2<=q*q);J=slice(max(0,j-q),j+q+1);I=slice(max(0,i-q),i+q+1);t=H[J,I];D=D[:t.shape[0],:t.shape[1]];w=es('agua')[J,I][D].mean();d=np.ptp(t[D])
    di(d<4.5 and w<.12,f'zona de pelea ({x}, {y}): desnivel {d:.1f} m, agua {w*100:.0f} %',d>8 or w>.4)
# --- agua: por debajo de su nivel; y ríos que no suben
for r in M.get('rios',[]):
    q=[H[pix(*p)] for p in linea(r['puntos'],2)];
    if 'nivel' in r:
        f=np.mean(np.array(q)>r['nivel']-.1);di(f<.06,f"«{r['nombre']}»: el fondo queda bajo su nivel de agua ({r['nivel']} m)"+('' if f<.06 else f' (falla en el {f*100:.0f} %)'))
# --- vacío: de cualquier sitio que se pisa a algo con interés
pun=np.ones_like(H,bool)
for o in M['lugares']+M.get('piezas',[])+M.get('hallazgos',[]):pun[pix(o['x'],o['z'])]=False
de=nd.distance_transform_edt(pun)*PX;va=de[llega];mx=va.max() if va.size else 0;di(np.percentile(va,95)<60 if va.size else False,f'casi todo está a menos de 60 m de algo (el 95 %: {np.percentile(va,95):.0f} m; lo más lejano: {mx:.0f} m)',False)
seg=sum(np.hypot(b[0]-a[0],b[1]-a[1]) for c in M['caminos'] for a,b in zip(c['puntos'],c['puntos'][1:]));bien.append(f'caminos: {seg:.0f} m, unos {seg/3.6/60:.1f} minutos corriendo')
for l in M['lugares']+M.get('piezas',[]):
    if not(x0<=l['x']<=x1 and y0<=l['z']<=y1):di(False,f"«{l.get('nombre',l.get('que'))}» está fuera de la parte jugable",False)
f=[k for k in nom if es(k).any()];bien.append('zonas usadas: '+', '.join(f'{k} {es(k)[dentro].mean()*100:.0f} %' for k in f))
# --- dibujo
try:LETRA=ImageFont.load_default(size=15)
except TypeError:LETRA=ImageFont.load_default()
L=np.clip(.72+(gx*.6+gz*.6)*-.5,.35,1.25)[...,None];im=Image.fromarray((pal[Z]*L).clip(0,255).astype('u1')).resize((1400,1400));d=ImageDraw.Draw(im);e=1400/LADO;q=lambda x,y:((x+LADO/2)*e,(y+LADO/2)*e)
for c in M['caminos']:d.line([q(*p[:2]) for p in c['puntos']],fill=(255,240,200),width=4 if c.get('tipo','principal')=='principal' else 2)
for x,y,r in M['peleas']:a_,b_=q(x-r,y-r),q(x+r,y+r);d.ellipse([a_,b_],outline=(230,60,50),width=3)
for l in M['lugares']:
    x,y=q(l['x'],l['z']);d.ellipse([x-7,y-7,x+7,y+7],fill=(255,255,255),outline=(0,0,0));d.text((x+10,y-8),l['nombre'],font=LETRA,fill=(255,255,255),stroke_width=2,stroke_fill=(0,0,0))
a_,b_=q(x0,y0),q(x1,y1);d.rectangle([a_,b_],outline=(255,255,255));im.save(os.path.join(C,'revision.png'))
for t in bien:print('  bien ',t)
for t in ojo:print('  OJO  ',t)
for t in mal:print('  MAL  ',t)
print(f'\n{len(mal)} fallos y {len(ojo)} avisos. '+('Se puede entregar.' if not mal else 'Arregla los fallos antes de entregar.'));sys.exit(bool(mal))

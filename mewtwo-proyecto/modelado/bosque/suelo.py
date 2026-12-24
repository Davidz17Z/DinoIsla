# Texturas del suelo del bosque, hechas con Blender: hojas, briznas, guijarros y tierra colocados uno a uno en un cuadro que se repite sin
# costuras, vistos desde arriba. Uso: python suelo.py <capa> <lado> <muestras> <salida>  →  <capa>-color.png (color con su sombra) y <capa>-forma.png (normal y altura)
import sys,numpy as np,bpy
from PIL import Image
capa,S,SPP,OUT=sys.argv[1],int(sys.argv[2]),int(sys.argv[3]),sys.argv[4]
rng=np.random.default_rng({'hierba':11,'hojarasca':12,'tierra':13,'roca':14,'arena':15,'musgo':16}[capa])
L={'hierba':1.6,'hojarasca':2.0,'tierra':2.4,'roca':3.0,'arena':2.2,'musgo':1.0}[capa]   # metros que mide el cuadro
P,F,C=[],[],[];nv=0
def pon(p,f,c):
    global nv
    P.append(p);F.append(f+nv);C.append(np.broadcast_to(c,(len(p),3)));nv+=len(p)
def repite(p,f,c):   # lo que se sale por un lado entra por el otro; y un margen para que la sombra también case
    lo,hi=p[:,:2].min(0),p[:,:2].max(0);m=.12*L
    for a in(-1,0,1):
        for b in(-1,0,1):
            if lo[0]+a*L<L+m and hi[0]+a*L>-m and lo[1]+b*L<L+m and hi[1]+b*L>-m:pon(p+[a*L,b*L,0],f,c)
def srgb(h):v=np.array([h>>16&255,h>>8&255,h&255])/255;return np.where(v<.04045,v/12.92,((v+.055)/1.055)**2.4)
# ruido que se repite cada L
class Ruido:
    def __init__(s,n=0):s.g=np.random.default_rng(900+n).random((128,128))*6.2832
    def __call__(s,x,y,f):
        x=x/L*f;y=y/L*f;i=np.floor(x).astype(int);j=np.floor(y).astype(int);u=x-i;v=y-j;U=u*u*u*(u*(u*6-15)+10);V=v*v*v*(v*(v*6-15)+10)
        def g(a,b):t=s.g[((j+b)%f)%128,((i+a)%f)%128];return np.cos(t)*(u-a)+np.sin(t)*(v-b)
        return np.clip(.5+.78*((g(0,0)*(1-U)+g(1,0)*U)*(1-V)+(g(0,1)*(1-U)+g(1,1)*U)*V),0,1)
def fbm(x,y,f,o,n=0):
    s=0;a=.5;t=0
    for k in range(o):s=s+a*Ruido(n+k)(x,y,f*2**k);t+=a;a*=.52
    return s/t
def base(alto,color,n=700):   # suelo de tierra: una malla con relieve
    m=.12*L;q=np.linspace(-m,L+m,n);X,Y=np.meshgrid(q,q);Z=alto(X,Y);p=np.c_[X.ravel(),Y.ravel(),Z.ravel()]
    i=np.arange(n*n).reshape(n,n);a,b,c,d=i[:-1,:-1].ravel(),i[:-1,1:].ravel(),i[1:,1:].ravel(),i[1:,:-1].ravel()
    pon(p,np.r_[np.c_[a,b,c],np.c_[a,c,d]],color(X.ravel(),Y.ravel(),Z.ravel()))
def tira(q,w,nor=None):   # cinta por los puntos q con medio ancho w
    d=np.gradient(q,axis=0);lado=np.c_[-d[:,1],d[:,0],0*d[:,0]];lado/=np.linalg.norm(lado,axis=1,keepdims=True)+1e-9
    p=np.concatenate([q-lado*w[:,None],q+[0,0,0]-0*lado+np.c_[0*w,0*w,-.25*w],q+lado*w[:,None]]);n=len(q);f=[]
    for k in range(n-1):
        for s in(0,1):a=s*n+k;f+=[[a,a+1,a+n+1],[a,a+n+1,a+n]]
    return p,np.array(f)
def hoja(tipo,l,x,y,z,giro,tx,ty,riza):   # hoja con lóbulos, nervio hundido y borde rizado; tumbada
    n=13;t=np.linspace(0,1,n);s=np.linspace(-1,1,7)
    if tipo=='roble':an=.30*np.sin(np.pi*t**.75)*(1+.32*np.cos(t*np.pi*7.2))
    elif tipo=='abedul':an=.36*np.sin(np.pi*t**.62)**1.1*(1+.05*np.cos(t*60))
    elif tipo=='larga':an=.17*np.sin(np.pi*t**.8)
    else:an=.42*np.sin(np.pi*t**.7)
    an[0]=.012;an[-1]=.004
    T_,Sg=np.meshgrid(t,s,indexing='ij');X=(T_-.5)*l+0*Sg;Y=an[:,None]*Sg*l;ven=np.abs(np.sin((T_*9-np.abs(Sg)*1.6)*np.pi))**6
    Z=l*(riza*.5*np.abs(Sg)**2*an[:,None]*2+riza*.35*(T_-.5)**2-.02*np.exp(-(Sg/.16)**2)-.008*ven)
    p=np.stack([X,Y,Z],-1).reshape(-1,3);q=np.arange(n*7).reshape(n,7);a,b,c,d=q[:-1,:-1].ravel(),q[1:,:-1].ravel(),q[1:,1:].ravel(),q[:-1,1:].ravel();f=np.r_[np.c_[a,b,c],np.c_[a,c,d]]
    cx,sx,cy,sy,cz,sz=np.cos(tx),np.sin(tx),np.cos(ty),np.sin(ty),np.cos(giro),np.sin(giro)
    R=np.array([[cz,-sz,0],[sz,cz,0],[0,0,1]])@np.array([[cy,0,sy],[0,1,0],[-sy,0,cy]])@np.array([[1,0,0],[0,cx,-sx],[0,sx,cx]])
    tono=(1-.22*np.exp(-(Sg/.13)**2)*.9-.10*ven+.10*(np.abs(Sg)-.5)).reshape(-1,1)
    return p@R.T+[x,y,z],f,tono
ICO=None
def piedra(r,x,y,z,ap=.6,rugo=.16):
    global ICO
    if ICO is None:
        bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=3);o=bpy.context.object;v=np.zeros(len(o.data.vertices)*3);o.data.vertices.foreach_get('co',v);f=np.zeros(len(o.data.polygons)*3,int);o.data.polygons.foreach_get('vertices',f);ICO=(v.reshape(-1,3),f.reshape(-1,3));bpy.data.objects.remove(o)
    v,f=ICO;w=v.copy()
    for _ in range(6):   # caras aplanadas, como un canto partido
        d=rng.normal(size=3);d/=np.linalg.norm(d);h=rng.uniform(.62,.9);k=np.maximum(0,w@d-h);w-=np.outer(k*.85,d)
    fa=rng.uniform(0,6,3);w*=1+rugo*.5*np.sin(w[:,:1]*3+fa[0])*np.sin(w[:,1:2]*3.4+fa[1])*np.sin(w[:,2:]*3+fa[2]);a=rng.uniform(0,6.28);c,s=np.cos(a),np.sin(a)
    w=w*[rng.uniform(.8,1.25),1,ap];return w@np.array([[c,s,0],[-s,c,0],[0,0,1]])*r+[x,y,z],f
def esparce(n,d):   # puntos bien repartidos, sin costura
    q=[]
    for _ in range(n*8):
        p=rng.random(2)*L
        if all((min(abs(p[0]-a),L-abs(p[0]-a))**2+min(abs(p[1]-b),L-abs(p[1]-b))**2)>d*d for a,b in q):
            q.append(p)
            if len(q)>=n:break
    return np.array(q)
def brizna(x,y,l,w,col,z0=0,tumba=1.):
    a=rng.uniform(0,6.28);k=np.linspace(0,1,7);cur=rng.normal(0,.9);an=a+cur*k;st=l/6;q=np.c_[x+np.cumsum(np.cos(an))*st,y+np.cumsum(np.sin(an))*st,z0+l*(.55*np.sin(k*np.pi*.62)*(1.25-tumba*.55))]
    p,f=tira(q,w*(1-k**1.7)+.0004);c=np.tile((.45+.68*k),3)[:,None]*col;c[7:14]*=.86;repite(p,f,c)
def ramita(x,y,l,r,col,z):
    a=rng.uniform(0,6.28);k=np.linspace(0,1,9);an=a+np.cumsum(rng.normal(0,.13,9));q=np.c_[x+np.cumsum(np.cos(an))*l/9,y+np.cumsum(np.sin(an))*l/9,z+r*.6+0*k];t=np.linspace(0,2*np.pi,8)[:-1];p=[];d=np.gradient(q,axis=0)
    for i in range(9):n=np.array([-d[i,1],d[i,0],0]);n/=np.linalg.norm(n);rr=r*(1-.55*k[i])*(1+.12*np.sin(i*2.1+x*50));p.append(q[i]+np.outer(np.cos(t),n)*rr+np.outer(np.sin(t),[0,0,1])*rr)
    f=[];
    for i in range(8):
        for j in range(7):A=i*7+j;B=i*7+(j+1)%7;f+=[[A,B,B+7],[A,B+7,A+7]]
    p=np.concatenate(p);repite(p,np.array(f),col*(.8+.4*rng.random((len(p),1))))
mezcla=lambda a,b,t:a*(1-np.asarray(t)[...,None])+b*np.asarray(t)[...,None] if np.ndim(t) else a*(1-t)+b*t
if capa=='hierba':
    base(lambda x,y:.02*fbm(x,y,6,4),lambda x,y,z:mezcla(srgb(0x33301a),srgb(0x4a4a22),fbm(x,y,14,4,3)),400)
    V=[srgb(h) for h in(0x4f7a2c,0x5f8f34,0x74a23e,0x8bb04a,0x6d8c36,0x9aa552)]
    for q in range(9000):
        x,y=rng.random(2)*L;k=q/9000;m=fbm(np.array([x]),np.array([y]),5,3,8)[0];brizna(x,y,rng.uniform(.05,.12)*(1+.4*m),rng.uniform(.0016,.0036),V[int(rng.integers(6))]*rng.uniform(.6,1.1)*(.6+.55*k),.004+.022*k,1)
    for x,y in esparce(46,.08):   # tréboles y hojitas redondas
        g=rng.uniform(0,6.28);l=rng.uniform(.018,.03);z=rng.uniform(.045,.06);col=srgb(0x6d9440)*rng.uniform(.62,.95)
        for i in range(3):a=g+i*2.094;p,f,t=hoja('redonda',l,x+np.cos(a)*l*.5,y+np.sin(a)*l*.5,z,a,rng.normal(0,.12),-.2,.25);repite(p,f,col*t)
    for _ in range(26):x,y=rng.random(2)*L;brizna(x,y,rng.uniform(.08,.14),.002,srgb(0xb7a867)*rng.uniform(.8,1.1),.05)
elif capa=='hojarasca':
    base(lambda x,y:.03*fbm(x,y,7,5),lambda x,y,z:mezcla(srgb(0x2c2115),srgb(0x4a3822),fbm(x,y,18,5,3)),600)
    V=[srgb(h) for h in(0x8a5a2b,0x96703f,0xa58252,0x7a4a26,0x6b4226,0xb58d4e,0x8f7a3c,0x6f6a35,0x94603a)]
    for _ in range(1500):x,y=rng.random(2)*L;brizna(x,y,rng.uniform(.04,.08),.0009,srgb([0x7a5530,0x93703c,0x5f4427][int(rng.integers(3))]),.02,1.6)   # agujas de pino
    N=2100
    for q in range(N):
        x,y=rng.random(2)*L;k=q/N;l=rng.uniform(.055,.115);p,f,t=hoja(['roble','roble','abedul','larga'][int(rng.integers(4))],l,x,y,.024+.05*k,rng.uniform(0,6.28),rng.normal(0,.22),rng.normal(0,.2),rng.normal(.2,.35));p[:,2]=np.maximum(p[:,2],.02+.02*k);repite(p,f,V[int(rng.integers(9))]*rng.uniform(.62,1.15)*(.66+.42*k)*t)
    for _ in range(26):x,y=rng.random(2)*L;ramita(x,y,rng.uniform(.1,.38),rng.uniform(.003,.007),srgb(0x6e5a44)*rng.uniform(.7,1.2),.05)
    for x,y in esparce(12,.2):p,f=piedra(rng.uniform(.008,.02),x,y,.05);repite(p,f,srgb(0x8d857a)*rng.uniform(.7,1.))
    for _ in range(150):x,y=rng.random(2)*L;brizna(x,y,rng.uniform(.04,.08),.002,srgb(0x6f8f3a)*rng.uniform(.7,1.1),.045)
elif capa=='tierra':
    def al(x,y):
        a=fbm(x,y,4,3);b=np.abs(fbm(x,y,12,3,20)*2-1);c=np.abs(fbm(x,y,34,3,30)*2-1);return .06*a+.05*np.sqrt(b)*fbm(x,y,6,2,50)+.02*np.sqrt(c)+.012*fbm(x,y,70,2,9)
    base(al,lambda x,y,z:mezcla(mezcla(srgb(0x6b4c30),srgb(0xa07a50),np.clip(fbm(x,y,6,5,3)*2.6-.8,0,1)),srgb(0xb8976a),np.clip(fbm(x,y,34,3,14)*3-1.6,0,1)*.6),1400)
    h=lambda x,y:al(np.array([x]),np.array([y]))[0]
    for _ in range(1500):
        x,y=rng.random(2)*L;r=.0035+.012*rng.random()**3;p,f=piedra(r,x,y,h(x,y)+r*.12,.62);repite(p,f,srgb([0x8f7a5e,0x9a8d7c,0x7a6a58,0xb39d7c][int(rng.integers(4))])*rng.uniform(.65,1.1))
    for x,y in esparce(34,.17):r=rng.uniform(.018,.046);p,f=piedra(r,x,y,h(x,y)-r*.12,.5);repite(p,f,srgb([0x8c8476,0x9c9384,0x786f63][int(rng.integers(3))])*rng.uniform(.75,1.08))
    for _ in range(16):x,y=rng.random(2)*L;ramita(x,y,rng.uniform(.06,.2),rng.uniform(.0025,.004),srgb(0x5f4a34),h(x,y))
    for _ in range(90):x,y=rng.random(2)*L;brizna(x,y,rng.uniform(.03,.07),.0014,srgb([0xa08a50,0x7d8a3e][int(rng.integers(2))]),h(x,y)+.002,1.7)
    for _ in range(20):x,y=rng.random(2)*L;p,f,t=hoja('abedul',rng.uniform(.045,.08),x,y,h(x,y)+.009,rng.uniform(0,6.28),rng.normal(0,.15),rng.normal(0,.12),.2);repite(p,f,srgb([0x8a6a34,0x7a4f2a][int(rng.integers(2))])*t)
elif capa=='arena':
    def al(x,y):
        d=.35*fbm(x,y,3,3,40);return .03*fbm(x,y,3,3)+.007*np.sin((y/L+d)*2*np.pi*13+1.6*fbm(x,y,6,2,7))*np.clip(fbm(x,y,4,2,11)*2-.5,0,1)+.004*fbm(x,y,60,2,9)
    base(al,lambda x,y,z:mezcla(mezcla(srgb(0xa8925f),srgb(0xcfba85),np.clip(fbm(x,y,5,5,3)*2.4-.7,0,1)),srgb(0x7f6e4a),np.clip(fbm(x,y,60,2,17)*2.4-1.5,0,1)*.6),1400)
    h=lambda x,y:al(np.array([x]),np.array([y]))[0]
    for _ in range(1100):x,y=rng.random(2)*L;r=.003+.02*rng.random()**4;p,f=piedra(r,x,y,h(x,y)+r*.1,.6,.05);repite(p,f,srgb([0xb9ab8c,0x8f8b80,0x9a7c5c,0xd6cdb4,0x6f6b62][int(rng.integers(5))])*rng.uniform(.7,1.1))
    for x,y in esparce(22,.2):r=rng.uniform(.018,.04);p,f=piedra(r,x,y,h(x,y)-r*.05,.5,.06);repite(p,f,srgb([0x8d8a7e,0xa39a84,0x75746c][int(rng.integers(3))])*rng.uniform(.8,1.08))
elif capa=='roca':
    def al(x,y):
        e=fbm(x,y,5,4,60);z=0
        for k,(f,a) in enumerate(((3,.20),(6,.10),(12,.045))):   # lajas: planos inclinados que se pisan unos a otros
            G=np.random.default_rng(70+k).random((f*f,5));best=np.full(x.shape,9.);h=np.zeros(x.shape);X=x/L*f+(e-.5)*.7;Y=y/L*f+(fbm(x,y,5,4,80)-.5)*.7;i=np.floor(X).astype(int);j=np.floor(Y).astype(int)
            for b in(-1,0,1):
                for c in(-1,0,1):
                    q=G[((j+c)%f)*f+(i+b)%f];dx=X-(i+b+q[...,0]);dy=Y-(j+c+q[...,1]);d=dx*dx*.55+dy*dy*1.5;m=d<best;best=np.where(m,d,best);h=np.where(m,q[...,2]+(q[...,3]-.5)*dx*.9+(q[...,4]-.5)*dy*.9,h)
            z=z+a*h
        return z+.10*fbm(x,y,9,5,30)+.03*np.abs(fbm(x,y,26,3,35)*2-1)+.016*fbm(x,y,60,3,33)
    base(al,lambda x,y,z:mezcla(mezcla(srgb(0x6f6d66),srgb(0xa3a096),np.clip(fbm(x,y,6,5,3)*2.6-.8,0,1)),srgb(0xb3ac8c),np.clip(fbm(x,y,12,5,14)*6-3.5,0,1)*.6),1200)
elif capa=='musgo':
    c=np.random.default_rng(5).random((420,3))
    def al(x,y):
        z=np.zeros(x.shape)
        for a,b,r in c:
            dx=np.abs(x-a*L);dy=np.abs(y-b*L);dx=np.minimum(dx,np.abs(L-dx));dy=np.minimum(dy,np.abs(L-dy));R=.022+.075*r**2.2;z=np.maximum(z,(.02*(1-r)+R*.72)*np.sqrt(np.clip(1-(dx*dx+dy*dy)/(R*R),0,1)))
        return z+.012*fbm(x,y,30,3)
    base(al,lambda x,y,z:mezcla(srgb(0x33431a),srgb(0x6b8a33),np.clip(z/.07,0,1)),900)
    V=[srgb(h) for h in(0x5d7c2a,0x7a9a38,0x93ad48,0x4b6a26)];q=rng.random((15000,2))*L;zz=al(q[:,0],q[:,1])
    for (x,y),z in zip(q,zz):brizna(x,y,rng.uniform(.010,.02),.0011,V[int(rng.integers(4))]*rng.uniform(.75,1.15)*(.55+6*z),z,.6)
P=np.concatenate(P);F=np.concatenate(F);C=np.concatenate(C);print(capa,len(P),len(F),flush=True)
Zmin,Zmax=np.percentile(P[:,2],[.5,99.8])
for o in list(bpy.data.objects):bpy.data.objects.remove(o)
me=bpy.data.meshes.new('m');me.vertices.add(len(P));me.vertices.foreach_set('co',P.astype('f4').ravel());me.loops.add(len(F)*3);me.loops.foreach_set('vertex_index',F.astype('i4').ravel());me.polygons.add(len(F));me.polygons.foreach_set('loop_start',np.arange(0,len(F)*3,3,dtype='i4'));me.polygons.foreach_set('use_smooth',np.ones(len(F),bool));me.update()
a=me.attributes.new('c','FLOAT_COLOR','POINT');a.data.foreach_set('color',np.c_[np.clip(C,0,1),np.ones(len(C))].astype('f4').ravel())
ob=bpy.data.objects.new('m',me);sc=bpy.context.scene;sc.collection.objects.link(ob)
cam=bpy.data.objects.new('c',bpy.data.cameras.new('c'));cam.data.type='ORTHO';cam.data.ortho_scale=L;cam.location=(L/2,L/2,5);sc.collection.objects.link(cam);sc.camera=cam
sc.render.engine='CYCLES';sc.cycles.device='CPU';sc.render.resolution_x=sc.render.resolution_y=S;sc.view_settings.view_transform='Raw';sc.cycles.use_denoising=False;sc.cycles.max_bounces=0;sc.render.film_transparent=False;sc.cycles.pixel_filter_type='BLACKMAN_HARRIS';sc.render.threads_mode='FIXED';sc.render.threads=2
sc.render.image_settings.file_format='PNG';sc.render.image_settings.color_depth='16'
mat=bpy.data.materials.new('m');mat.use_nodes=True;nt=mat.node_tree;nt.nodes.clear();N=nt.nodes.new;out=N('ShaderNodeOutputMaterial');em=N('ShaderNodeEmission');nt.links.new(em.outputs[0],out.inputs[0]);me.materials.append(mat)
at=N('ShaderNodeAttribute');at.attribute_name='c'
def lanza(n,spp,f):sc.cycles.samples=spp;sc.render.filepath=f'{OUT}/{capa}-{n}.png';bpy.ops.render.render(write_still=True)
# color con la sombra de los rincones (dos tamaños)
ao=N('ShaderNodeAmbientOcclusion');ao.inputs['Distance'].default_value=.05*L/2 if capa not in('roca',) else .16;ao.samples=4;mm=N('ShaderNodeMath');mm.operation='POWER';mm.inputs[1].default_value=1.0;nt.links.new(ao.outputs['AO'],mm.inputs[0])
mul=N('ShaderNodeVectorMath');mul.operation='SCALE';nt.links.new(at.outputs['Color'],mul.inputs[0]);nt.links.new(mm.outputs[0],mul.inputs['Scale']);ga=N('ShaderNodeGamma');ga.inputs[1].default_value=1/2.2;nt.links.new(mul.outputs[0],ga.inputs[0]);nt.links.new(ga.outputs[0],em.inputs[0]);lanza('color',SPP,0)
ge=N('ShaderNodeNewGeometry');se=N('ShaderNodeSeparateXYZ');nt.links.new(ge.outputs['Normal'],se.inputs[0]);sp=N('ShaderNodeSeparateXYZ');nt.links.new(ge.outputs['Position'],sp.inputs[0]);co=N('ShaderNodeCombineXYZ')
def rango(a,lo,hi):m=N('ShaderNodeMapRange');m.inputs[1].default_value=lo;m.inputs[2].default_value=hi;nt.links.new(a,m.inputs[0]);return m.outputs[0]
nt.links.new(rango(se.outputs[0],-1,1),co.inputs[0]);nt.links.new(rango(se.outputs[1],-1,1),co.inputs[1]);nt.links.new(rango(sp.outputs[2],Zmin,Zmax),co.inputs[2]);nt.links.new(co.outputs[0],em.inputs[0]);lanza('forma',max(8,SPP//3),0);print('fin',capa,L,Zmax-Zmin)

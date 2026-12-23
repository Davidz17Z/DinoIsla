# De un .glb de Meshy a una base limpia para herramientas/arma-astreo.mjs: malla ligera, a qué color pertenece cada punto (con los bordes
# alisados y los ojos y mofletes hasta su surco), los brazos de Astreo separados del cuerpo y la sombra de los pliegues.
# Necesita Blender como módulo de Python (pip install bpy). Uso:
#   python herramientas/base-meshy.py modelo.glb salida.bin altura_en_unidades astreo|astraver
import bpy,sys,os,numpy as np,time,json
from mathutils.bvhtree import BVHTree
from mathutils import Vector
f,out,alto,quien=sys.argv[-4],sys.argv[-3],float(sys.argv[-2]),sys.argv[-1];t0=time.time();tic=lambda s:print(f'{time.time()-t0:5.1f} s',s,flush=True)
bpy.ops.wm.read_factory_settings(use_empty=True);bpy.ops.import_scene.gltf(filepath=f)
o=[x for x in bpy.context.scene.objects if x.type=='MESH'][0];bpy.context.view_layer.objects.active=o;o.select_set(True)
bpy.ops.object.mode_set(mode='EDIT');bpy.ops.mesh.select_all(action='SELECT');bpy.ops.mesh.remove_doubles(threshold=1e-6);bpy.ops.object.mode_set(mode='OBJECT')
m=o.modifiers.new('d','DECIMATE');m.ratio=150000/len(o.data.polygons);m.use_collapse_triangulate=True;bpy.ops.object.modifier_apply(modifier='d')
d=o.data;n=len(d.vertices);T=np.zeros(len(d.polygons)*3,np.int32);d.loops.foreach_get('vertex_index',T);T=T.reshape(-1,3)
V=np.zeros(n*3,np.float32);d.vertices.foreach_get('co',V);V=V.reshape(-1,3);V=np.c_[V[:,0],V[:,2],-V[:,1]].astype(np.float64)   # Blender (z arriba) -> juego (y arriba)
uv=np.zeros(len(d.loops)*2,np.float32);d.uv_layers.active.data.foreach_get('uv',uv);uv=uv.reshape(-1,2);tic(f'{n} puntos, {len(T)} triángulos')
im=[i for i in bpy.data.images if i.colorspace_settings.name=='sRGB'][0];w,h=im.size;px=np.zeros(w*h*4,np.float32);im.pixels.foreach_get(px);px=px.reshape(h,w,4)[:,:,:3]
V[:,1]-=V[:,1].min();e=alto/V[:,1].max();V*=e
L=T.ravel();Nf=np.cross(V[T[:,1]]-V[T[:,0]],V[T[:,2]]-V[T[:,0]]);N0=np.stack([np.bincount(L,np.repeat(Nf[:,k],3),n) for k in range(3)],1);N0/=np.linalg.norm(N0,axis=1,keepdims=True)+1e-12
E=np.unique(np.sort(np.r_[T[:,:2],T[:,1:],T[:,[2,0]]],1),axis=0);a,b=E.T;gr=np.bincount(E.ravel(),minlength=n).astype(float)
dv=V[b]-V[a];kk=((N0[b]-N0[a])*dv).sum(1)/((dv**2).sum(1)+1e-9);curva=(np.bincount(a,kk,n)+np.bincount(b,kk,n))/gr;curva=.5*curva+.5*(np.bincount(a,curva[b],n)+np.bincount(b,curva[a],n))/gr
def rodea(p,lim,ensancha): # la zona que rodea a un punto, hasta los surcos del modelo (donde la superficie se hunde)
    lejos=np.linalg.norm(V-p,axis=1);ok=(curva[a]>-2)&(curva[b]>-2)&(lejos[a]<lim);A,B=a[ok],b[ok];d=np.zeros(n,bool);d[np.argmin(lejos)]=1
    while True:
        c0=d.sum();d[B[d[A]]]=1;d[A[d[B]]]=1
        if d.sum()==c0:break
    for r in range(ensancha):e=d.copy();e[b[d[a]]]=1;e[a[d[b]]]=1;d=e
    print('zona de',p,c0,V[d].min(0).round(2),V[d].max(0).round(2));return d
# color de cada punto: la mediana de sus esquinas, un poco hacia dentro del triángulo para no caer en las costuras
cen=uv.reshape(-1,3,2).mean(1,keepdims=True);q=(uv.reshape(-1,3,2)*.8+cen*.2).reshape(-1,2);c=px[np.clip((q[:,1]*h).astype(int),0,h-1),np.clip((q[:,0]*w).astype(int),0,w-1)]
L=T.ravel();orden=np.argsort(L,kind='stable');cnt=np.bincount(L,minlength=n);ini=np.r_[0,np.cumsum(cnt)[:-1]]
C=np.zeros((n,3));
for k in range(3):
    s=np.lexsort((c[:,k],L));C[:,k]=c[s,k][ini+cnt//2]
S=(C*255)
semillas=np.array([[45,95,180],[250,240,225],[235,185,30],[12,22,60]],float)
for r in range(4):
    D=((S[:,None]-semillas)**2*[1,1,.8]).sum(2);lab=D.argmin(1)
    for k in range(4):
        cerca=(lab==k)&(D[:,k]<2500);
        if cerca.sum()>50:semillas[k]=np.median(S[cerca],0)
print('colores',semillas.round().tolist(),'cuántos',np.bincount(lab,minlength=4).tolist())
E=np.unique(np.sort(np.r_[T[:,:2],T[:,1:],T[:,[2,0]]],1),axis=0);a,b=E.T;gr=np.bincount(E.ravel(),minlength=n).astype(float)
def media(F):return np.stack([np.bincount(a,F[b,k],n)+np.bincount(b,F[a,k],n) for k in range(F.shape[1])],1)/gr[:,None]
OJ=json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)),'ojos-astreo.json')))[quien]
def poli(P,x,y):
    d=np.full(len(x),1e9);den=np.zeros(len(x),bool);P=np.array(P)
    for i in range(len(P)):
        A,B=P[i-1],P[i];u=B-A;t=np.clip(((x-A[0])*u[0]+(y-A[1])*u[1])/(u@u),0,1);d=np.minimum(d,np.hypot(x-A[0]-t*u[0],y-A[1]-t*u[1]))
        den^=((A[1]>y)!=(B[1]>y))&(x<(B[0]-A[0])*(y-A[1])/(B[1]-A[1]+1e-12)+A[0])
    return np.where(den,d,-d)
x=np.abs(V[:,0]);zona=(V[:,2]>.1)&(poli(OJ['contorno'],x,V[:,1])>-OJ.get('margen',.07))
def grupos(ok):
    raiz=np.arange(n);u=ok[a]&ok[b];A,B=a[u],b[u]
    while True:
        m=np.minimum(raiz[A],raiz[B]);r2=raiz.copy();np.minimum.at(r2,A,m);np.minimum.at(r2,B,m);np.minimum.at(r2,raiz[A],m);np.minimum.at(r2,raiz[B],m);r2=r2[r2]
        if (r2==raiz).all():return raiz
        raiz=r2
ancho=(V[:,2]>.1)&(poli(OJ['contorno'],x,V[:,1])>-(.3 if quien=='astreo' else .09));centro=(V[:,2]>.1)&(poli(OJ['contorno'],x,V[:,1])>.05)
cand=ancho&((lab==3)|((lab==2)|(D[:,2]<9000))|centro);g=grupos(cand);ojo=ancho&(cand&np.isin(g,np.unique(g[centro]))|centro)
D.sort(1);duda=(D[:,0]>5200)|(D[:,1]<D[:,0]*2.2)|((lab==3)&~ojo)
lab4=np.where(ojo,3,np.where(lab==3,0,lab));sabe=~duda|ojo
F=np.eye(4)[lab4]*sabe[:,None];S1=F.copy();W=sabe.astype(float)[:,None]
for r in range(80):
    M=media(np.c_[S1,W]);S1=np.where(sabe[:,None],F,M[:,:4]);W=np.where(sabe[:,None],1,M[:,4:])
lab5=S1.argmax(1)
def limpia(lab,minimo):
    for vuelta in range(3):
        raiz=np.arange(n);igual=lab[a]==lab[b];A,B=a[igual],b[igual]
        while True:
            m=np.minimum(raiz[A],raiz[B]);r2=raiz.copy();np.minimum.at(r2,A,m);np.minimum.at(r2,B,m);np.minimum.at(r2,raiz[A],m);np.minimum.at(r2,raiz[B],m);r2=r2[r2]
            if (r2==raiz).all():break
            raiz=r2
        tam=np.bincount(raiz,minlength=n)[raiz];mal=tam<minimo
        if not mal.any():break
        G=np.eye(4)[lab]*(~mal)[:,None];w=(~mal).astype(float)[:,None];G0,w0=G.copy(),w.copy()
        for r in range(60):
            M=media(np.c_[G0,w0]);G0=np.where(mal[:,None],M[:,:4],G);w0=np.where(mal[:,None],M[:,4:],w)
        lab=np.where(mal,G0.argmax(1),lab)
    return lab,tam
lab6,tam=limpia(lab5,int(OJ.get('minimo',90)))
def rellena(vale,val):
    G=np.c_[val*vale,vale.astype(float)];G0=G.copy()
    for r in range(120):M=media(G0);G0=np.where(vale[:,None],G,M)
    return np.where(vale,val,np.where(G0[:,1]>1e-9,G0[:,0]/(G0[:,1]+1e-12),1)>.5).astype(float)
def alisa(f,k):
    f=f.astype(float)[:,None]
    for r in range(k):f=f*.45+media(f)*.55
    return f[:,0]
crudo=rellena(lab6<2,(lab6==1).astype(float));poco,mucho=alisa(crudo,9),alisa(crudo,200 if quien=='astreo' else 70)
sv=lambda t:np.clip(t,0,1)**2*(3-2*np.clip(t,0,1));y,z=V[:,1],V[:,2];campo=lambda d:np.clip(.5+d*2.5,0,1)
if quien=='astreo':
    cr=mucho
    # frente: curva limpia, a juego por los dos lados
    fx=[0,.08,.16,.285,.41,.51,.61,.73,.89,1.06];fy=[3.69,3.785,3.87,3.98,4.065,4.125,4.17,4.2,4.21,4.195]
    w=sv((z-.25)/.25)*sv((1.12-x)/.2)*sv((y-3.45)/.1)*sv((4.75-y)/.15);cr=cr*(1-w)+campo(np.interp(x,fx,fy)-y)*w
    # babero de tres puntas
    w=sv((z-.05)/.15)*sv((2.62-y)/.12)*sv((.85-x)/.1)*sv((y-1.2)/.15);cr=cr*(1-w)+campo(poli([[.31,3.1],[.33,2.55],[.4,2.28],[.53,1.98],[.27,2.09],[.15,1.78],[0,1.47],[-.15,1.78],[-.27,2.09],[-.53,1.98],[-.4,2.28],[-.33,2.55],[-.31,3.1]],V[:,0],y))*w
    # borde de la cara por detrás de la mejilla
    w=sv((x-.45)/.15)*sv((y-2.6)/.06)*sv((3.8-y)/.15)*sv((z+.4)/.12)*sv((.55-z)/.12);cr=cr*(1-w)+campo(z-np.interp(y,[2.6,2.8,3.0,3.2,3.4,3.6,3.85],[.37,.3,.2,.1,.025,-.03,-.15]))*w
    # alrededor de los ojos siempre es crema; los mofletes son la bolita entera, hasta su surco
    w=sv((poli(OJ['contorno'],x,y)+.12)/.05)*(z>.1);cr=cr*(1-w)+w
    for sg in (1,-1):cr=np.where(alisa(rodea([.95*sg,2.95,.96],.55,2),2)>.5,0,cr)
    cr=alisa(cr,2)
else:
    w=np.maximum(sv((x-.42)/.15)*sv((y-5.95)/.2),np.maximum(sv((x-1.1)/.2)*sv((4.4-y)/.2),sv((1-y)/.3)));cr=poco*(1-w)+mucho*w
pj=np.where(V[:,2]>.1,np.clip(.5+poli(OJ['contorno'],x,V[:,1])*4,0,1),0)
if quien=='astreo':
    g=rodea([OJ['x'],OJ['y'],V[(np.hypot(V[:,0]-OJ['x'],V[:,1]-OJ['y'])<.03),2].max()],.7,2)|rodea([-OJ['x'],OJ['y'],V[(np.hypot(V[:,0]+OJ['x'],V[:,1]-OJ['y'])<.03),2].max()],.7,2);ojos=alisa(g|(pj>.5),3)
else:ojos=pj
F=np.c_[1-cr,cr,alisa(lab6==2,4),ojos]
# la lámina de Astreo no tiene agujeros en la nariz: se alisan
if quien=='astreo':
    w=(sv((.24-x)/.07)*sv((y-3.0)/.04)*sv((3.3-y)/.06)*(z>.8))[:,None]
    for r in range(150):V=V+(media(V)-V)*w*.7
brazo=np.zeros(n)
if quien=='astreo': # Meshy le hizo los brazos pegados a la barriga: se cortan por el pliegue y se tapan los dos lados
    for sg in (1,-1):
        X0=V[:,0]*sg;ok=(curva>-4)&(X0>.8)&(V[:,1]<2.6);l=np.linalg.norm(V-[1.5*sg,1.4,.2],axis=1);l[~ok]=9;d=np.zeros(n,bool);d[np.argmin(l)]=1;u=ok[a]&ok[b];A,B=a[u],b[u]
        while True:
            c0=d.sum();d[B[d[A]]]=1;d[A[d[B]]]=1
            if d.sum()==c0:break
        e=d.copy();u=(X0[a]>.8)&(X0[b]>.8);e[b[d[a]&u]]=1;e[a[d[b]&u]]=1;d=e
        cb=d[T].all(1);sig={}
        for t in T[cb]:
            for k in range(3):sig[(t[k],t[(k+1)%3])]=1
        sig=[k for k in sig if (k[1],k[0]) not in sig];nx={}
        for p,q in sig:nx.setdefault(p,[]).append(q)
        mejor=[]
        while nx:
            p0=p=next(iter(nx));c1=[p]
            while p in nx:
                q=nx[p].pop()
                if not nx[p]:del nx[p]
                p=q
                if p==p0:break
                c1.append(p)
            if len(c1)>len(mejor):mejor=c1
        c1=mejor;bajo=[V[p,1]<2.02 for p in c1];i0=next(i for i in range(len(c1)) if bajo[i] and not bajo[i-1]);tramo=[]
        for i in range(len(c1)):
            p=c1[(i0+i)%len(c1)]
            if not bajo[(i0+i)%len(c1)]:break
            tramo.append(p)
        print('corte del brazo',sg,'borde',len(c1),'tramo',len(tramo),'de',V[tramo[0]].round(2),'a',V[tramo[-1]].round(2),'fuera del tramo por debajo',sum(bajo)-len(tramo))
        # el brazo se queda con copias de los puntos del corte (menos los dos extremos, que siguen unidos en la axila)
        copia={p:n+i for i,p in enumerate(tramo[1:-1])};m0=n;V=np.r_[V,V[tramo[1:-1]]];F=np.r_[F,F[tramo[1:-1]]];TB=T[cb];mapa=np.arange(m0)
        for p,q in copia.items():mapa[p]=q
        T=np.r_[T[~cb],mapa[TB]];n=len(V);brazo=np.r_[np.where(d,1,brazo),np.ones(n-m0)]
        def tapa(P,hacia,color,br,alreves):
            global V,F,T,n,brazo
            c=V[P].mean(0);ant=P;k=len(P);nuevos=[]
            for t in (.3,.6,.85):
                Q=V[P]*(1-t)+c*t;Q[:,0]+=sg*hacia*np.sin(t*np.pi/2);ids=np.arange(n,n+k);V=np.r_[V,Q];F=np.r_[F,np.tile(color,(k,1))] if color is not None else np.r_[F,F[P]];n+=k
                for i in range(k-1 if t<0 else k):
                    j=(i+1)%k;nuevos+=[[ant[j],ant[i],ids[i]],[ant[j],ids[i],ids[j]]]
                ant=list(ids)
            V=np.r_[V,[c+[sg*hacia,0,0]]];F=np.r_[F,[color if color is not None else F[P].mean(0)]];ce=n;n+=1
            nuevos+=[[ant[(i+1)%k],ant[i],ce] for i in range(k)];nuevos=np.array(nuevos)
            if alreves:nuevos=nuevos[:,::-1]
            T=np.r_[T,nuevos];brazo=np.r_[brazo,np.full(n-len(brazo),br)]
        PA=[tramo[0]]+[copia[p] for p in tramo[1:-1]]+[tramo[-1]]
        tapa(PA,-.07,None,1.,False);tapa(tramo,.05,np.array([1,0,0,0.]),0.,True)
        E=np.unique(np.sort(np.r_[T[:,:2],T[:,1:],T[:,[2,0]]],1),axis=0);a,b=E.T;gr=np.bincount(E.ravel(),minlength=n).astype(float);curva=np.r_[curva,np.zeros(n-len(curva))]
        # ya cortado, por debajo de la axila el brazo es todo lo que cuelga de la mano (también los pliegues de los dedos)
        bajo=V[:,1]<1.96;l=np.linalg.norm(V-[1.5*sg,1.4,.2],axis=1);l[~bajo]=9;m=np.zeros(n,bool);m[np.argmin(l)]=1;u=bajo[a]&bajo[b];A,B=a[u],b[u]
        while True:
            c0=m.sum();m[B[m[A]]]=1;m[A[m[B]]]=1
            if m.sum()==c0:break
        brazo=np.where(bajo&(V[:,0]*sg>0),m,brazo).astype(float);print('corte: puntos del brazo',c0,V[m].min(0).round(2),V[m].max(0).round(2))
        # se redondean las dos tapas: la barriga queda lisa y azul, y el brazo, crema por dentro
        zb=np.zeros(n,bool);zb[tramo[1:-1]]=1;zb[np.arange(m0+len(tramo)-2,n)]=1;cu=zb&(brazo<.5);ar=(np.arange(n)>=m0)&(brazo>.5)
        for q,vueltas,anillos in ((cu,160,5),(ar,25,1)):
            w=q.astype(float);g=q.copy()
            for k in range(anillos):
                h2=g.copy();u=brazo[a]==brazo[b];h2[b[g[a]&u]]=1;h2[a[g[b]&u]]=1;w[h2&~g]=1-(k+1)/(anillos+1);g=h2
            w[[tramo[0],tramo[-1]]]=0
            for k in range(vueltas):V=V+(media(V)-V)*w[:,None]*.8
            if q is cu:F[g&(brazo<.5)]=[1,0,0,0]
            else:c=np.clip(.5+((np.abs(V[:,0])-1.)*.74+(2.12-V[:,1])*.6)*2.5,0,1);F[g&(brazo>.5)]=np.c_[1-c,c,0*c,0*c][g&(brazo>.5)]
    L=T.ravel()
# normales y sombra
Nf=np.cross(V[T[:,1]]-V[T[:,0]],V[T[:,2]]-V[T[:,0]]);N=np.stack([np.bincount(L,np.repeat(Nf[:,k],3),n) for k in range(3)],1);N/=np.linalg.norm(N,axis=1,keepdims=True)+1e-12;tic('color limpio')
bvh=BVHTree.FromPolygons(V.tolist(),T.tolist());rng=np.random.default_rng(1);R=rng.normal(size=(14,3));R/=np.linalg.norm(R,axis=1,keepdims=True);alc=.17*alto;AO=np.zeros(n)
for i in range(n):
    p=Vector(V[i]+N[i]*.02);s=0
    for r in R:
        v=N[i]*1.02+r;h=bvh.ray_cast(p,Vector(v),alc)[3]
        if h is not None:s+=1-(h/alc)
    AO[i]=s/len(R)
for r in range(4):AO=AO*.4+media(AO[:,None])[:,0]*.6
if brazo.any():
    for r in range(12):AO=np.where((np.abs(V[:,0])>.75)&(V[:,1]>1.1)&(V[:,1]<2.3),.4*AO+.6*media(AO[:,None])[:,0],AO)
tic('sombra')
with open(out,'wb') as g:
    np.array([n,len(T)],np.uint32).tofile(g);V.astype(np.float32).tofile(g);N.astype(np.float32).tofile(g);F.astype(np.float32).tofile(g);AO.astype(np.float32).tofile(g);brazo.astype(np.float32).tofile(g);T.astype(np.uint32).tofile(g)
tic('listo')

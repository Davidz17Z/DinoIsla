# Atlas de las plantas, hecho con Blender: ramillete de hojas, rama de abeto, helecho y corteza (en gris casi neutro: el color lo pone cada árbol).
# Uso: python hojas.py <hojas|pino|helecho> <lado> <muestras> <salida>. Cuadro de 1×1, con el pie abajo.
import sys,numpy as np,bpy
que,S,SPP,OUT=sys.argv[1],int(sys.argv[2]),int(sys.argv[3]),sys.argv[4]
rng=np.random.default_rng({'hojas':3,'pino':4,'helecho':5}[que]);U=rng.uniform;P,F,C=[],[],[];nv=0
def pon(p,f,c):
    global nv
    P.append(p);F.append(f+nv);C.append(np.broadcast_to(np.atleast_2d(c),(len(p),3)));nv+=len(p)
def hoja(l,x,y,z,giro,cae,ladea,tono,ancho=.33,riza=.3,lob=.16,punta=.72):
    n=15;m=9;t=np.linspace(0,1,n);s=np.linspace(-1,1,m);an=ancho*np.sin(np.pi*t**punta)**.9*(1+lob*np.cos(t*np.pi*7.4+.4)*np.sin(np.pi*t)**.4);an[0]=.014;an[-1]=.006
    T,G=np.meshgrid(t,s,indexing='ij');X=T*l;Y=an[:,None]*G*l+.05*l*np.sin(T*3);nervio=np.exp(-(G/.12)**2);ven=np.clip(1-np.abs(((T*7-np.abs(G)*1.15)%1)-.5)*7,0,1)*(np.abs(G)<.93)
    Z=l*(riza*np.abs(G)*an[:,None]-cae*T**2-.03*nervio+.012*ven)
    p=np.stack([X,Y,Z],-1).reshape(-1,3);q=np.arange(n*m).reshape(n,m);a,b,c,d=q[:-1,:-1].ravel(),q[1:,:-1].ravel(),q[1:,1:].ravel(),q[:-1,1:].ravel();f=np.r_[np.c_[a,b,c],np.c_[a,c,d]]
    cx,sx,cz,sz=np.cos(ladea),np.sin(ladea),np.cos(giro),np.sin(giro);R=np.array([[cz,-sz,0],[sz,cz,0],[0,0,1]])@np.array([[1,0,0],[0,cx,-sx],[0,sx,cx]])
    k=(tono*(1-.30*nervio+.13*ven)*(.86+.2*T)*(1-.10*np.abs(G)**3)).reshape(-1,1);calor=np.array([1.02,1.0,.90])*(1-T.reshape(-1,1))+np.array([1.05,1.02,.84])*T.reshape(-1,1);pon(p@R.T+[x,y,z],f,k*calor)
def palo(q,r,c):
    q=np.array(q,float);d=np.gradient(q,axis=0);t=np.linspace(0,2*np.pi,9)[:-1];p=[];n=len(q)
    for i in range(n):
        u=np.array([-d[i,1],d[i,0],0]);u/=np.linalg.norm(u)+1e-9;p.append(q[i]+np.outer(np.cos(t),u)*r[i]+np.outer(np.sin(t),[0,0,1])*r[i])
    f=[[i*8+j,i*8+(j+1)%8,i*8+8+(j+1)%8] for i in range(n-1) for j in range(8)]+[[i*8+j,i*8+8+(j+1)%8,i*8+8+j] for i in range(n-1) for j in range(8)];pon(np.concatenate(p),np.array(f),c)
MAD=np.array([.30,.25,.19])
if que=='hojas':
    for capa,(n,z0,lum) in enumerate(((9,-.16,.40),(10,-.06,.62),(11,.05,.92))):
        for i in range(n):
            a=i/n*6.2832+U(-.22,.22)+capa*.35;l=U(.29,.40)*(1-.06*capa);cu=U(-.6,.6);k=np.linspace(0,1,8);an=a+cu*k;q=np.c_[.5+np.cos(an)*l*k,.5+np.sin(an)*l*k,z0+.05*k];palo(q,.0065*(1-.7*k),MAD*lum*1.1)
            for j in range(1,8):
                f=j/7;g=a+cu*f;x,y=.5+np.cos(g)*l*f,.5+np.sin(g)*l*f
                for s in((-1,1) if j<7 else (0,)):hoja(U(.095,.132)*(1-.12*f),x,y,z0+.05*f+U(0,.02),g+s*U(.55,1.1),U(-.05,.35),U(-.5,.5),lum*U(.82,1.05)*(.82+.2*f),U(.30,.37),U(.1,.5),.09,.62)
    for i in range(46):a=i*2.39996;r=np.sqrt(i/46)*.27;hoja(U(.10,.135),(g:=a+U(-1.2,1.2),.5+np.cos(a)*r-.055*np.cos(g))[1],.5+np.sin(a)*r-.055*np.sin(g),.12+U(0,.05),g,U(0,.4),U(-.5,.5),U(.84,1.06),U(.31,.37),U(.1,.5),.09,.62)
elif que=='pino':
    def agujas(q,l,lum,paso=.0042):
        q=np.array(q);d=np.diff(q,axis=0);L=np.linalg.norm(d,axis=1);tot=L.sum();n=int(tot/paso);cs=np.r_[0,np.cumsum(L)]
        for i in range(n):
            t=(i+U(0,1))*paso;k=min(len(L)-1,np.searchsorted(cs,t)-1 if t>0 else 0);u=(t-cs[k])/L[k];p=q[k]+d[k]*u;g=np.arctan2(d[k,1],d[k,0]);e=t/tot
            for s in(-1,1):
                a=g+s*U(.28,1.18);ll=l*U(.55,1.2)*(1-.35*e**3);z=p[2]+U(-.006,.012);x2=p[:2]+np.array([np.cos(a),np.sin(a)])*ll;w=.0023;nn=np.array([-np.sin(a),np.cos(a)])*w;m=(p[:2]+x2)/2+nn*0
                v=np.array([[*(p[:2]-nn*.6),z],[*(p[:2]+nn*.6),z],[*(m-nn),z+.006],[*(m+nn),z+.006],[*x2,z+U(-.006,.008)]]);b=lum*U(.80,1.06)*(.72+.34*e);pon(v,np.array([[0,1,2],[1,3,2],[2,3,4]]),np.array([[1.,1.,.93]])*b*np.array([[.72],[.72],[.95],[.95],[1.12]]))
        e=g=0
        # yema clara en la punta
        a=np.arctan2(d[-1,1],d[-1,0])
        for _ in range(9):g=a+U(-.4,.4);x2=q[-1,:2]+np.array([np.cos(g),np.sin(g)])*l*U(.7,1.05);nn=np.array([-np.sin(g),np.cos(g)])*.002;zz=q[-1,2]+.006+.0025*_;pon(np.array([[*(q[-1,:2]-nn),zz],[*(q[-1,:2]+nn),zz],[*x2,zz+.004]]),np.array([[0,1,2]]),np.array([[1.,1.,.88]])*lum*1.1)
    def ramo(x,y,a,l,lum,cu,z):
        k=np.linspace(0,1,9);an=a-cu*k;q=np.c_[x+np.cumsum(np.r_[0,np.cos(an[1:])])*l/8,y+np.cumsum(np.r_[0,np.sin(an[1:])])*l/8,z+.015*k];palo(q,.0042*(1-.7*k)+.001,MAD*lum);agujas(q,.036,lum);return q
    for capa in(0,1):
        n=10 if capa==0 else 13
        for i in range(n):
            f=i/(n-1);y=.035+f*.80+(.025 if capa==0 else 0);l=(.42-.33*f**.9)*U(.70,1.08)*(1 if capa else .86)
            for s in(-1,1):
                a=np.pi/2-s*U(.72,1.22);ll=l*U(.72,1.1);q=ramo(.5,y+U(-.022,.022),a,ll,.98 if capa else .46,s*U(.06,.40)*-1,(.03 if capa else -.03))
                if capa and ll>.17:
                    for t in((2,4,6) if ll>.27 else (3,5)):
                        for s2 in(-1,1):
                            if U(0,1)<.8:ramo(q[t,0],q[t,1],a+s2*U(.5,.75),ll*U(.24,.34),.9,0,.02)
    ramo(.5,.84,np.pi/2,.11,1.,0,.03);palo(np.c_[.5+0*np.linspace(0,1,9),np.linspace(.005,.86,9),0*np.linspace(0,1,9)],np.linspace(.009,.003,9),MAD*.95)
else:
    k=np.linspace(0,1,30);palo(np.c_[.5+.012*np.sin(k*3),.008+k*.90,0*k],.0065*(1-.8*k)+.0008,np.array([.62,.60,.42]))
    N=20
    for i in range(N):
        f=i/(N-1);y=.05+f**.93*.80;l=.45*min(1,.62+f*2.2)*(1-f**1.25)**.85*U(.92,1.05)+.014
        for s in(-1,1):
            a=np.pi/2-s*(1.32-.62*f+U(-.05,.05));cu=s*U(.12,.3);t=np.linspace(0,1,10);an=a+cu*t;x0=.5+.012*np.sin(f*3);z=U(-.01,.02);q=np.c_[x0+np.cumsum(np.r_[0,np.cos(an[1:])])*l/9,y+np.cumsum(np.r_[0,np.sin(an[1:])])*l/9,z+.03*t-.05*t*t];palo(q,.0024*(1-.75*t)+.0005,np.array([.7,.68,.45]));m=max(4,int(l/.0155));b=U(.80,1.02)
            for j in range(m):   # foliolos
                e=(j+.6)/m;p=np.array([np.interp(e,t,q[:,c]) for c in range(3)]);g=a+cu*e;w=.0315*(1-.72*e**1.6)*(.6+.4*l/.4)*(1-.35*f)
                for r in(-1,1):hoja(max(.007,w),*p,g+r*(1.12-.35*e),.2,r*.25,b*(.78+.24*e),.34,.25,.0,.6)
P=np.concatenate(P);F=np.concatenate(F);C=np.concatenate(C);print(que,len(P),len(F),flush=True)
bpy.ops.wm.read_factory_settings(use_empty=True);me=bpy.data.meshes.new('m');me.vertices.add(len(P));me.vertices.foreach_set('co',P.astype('f4').ravel());me.loops.add(len(F)*3);me.loops.foreach_set('vertex_index',F.astype('i4').ravel());me.polygons.add(len(F));me.polygons.foreach_set('loop_start',np.arange(0,len(F)*3,3,dtype='i4'));me.polygons.foreach_set('use_smooth',np.ones(len(F),bool));me.update()
a=me.attributes.new('c','FLOAT_COLOR','POINT');a.data.foreach_set('color',np.c_[np.clip(C,0,1.3),np.ones(len(C))].astype('f4').ravel())
ob=bpy.data.objects.new('m',me);sc=bpy.context.scene;sc.collection.objects.link(ob);cam=bpy.data.objects.new('c',bpy.data.cameras.new('c'));cam.data.type='ORTHO';cam.data.ortho_scale=1;cam.location=(.5,.5,3);sc.collection.objects.link(cam);sc.camera=cam
sc.render.engine='CYCLES';sc.render.resolution_x=sc.render.resolution_y=S;sc.view_settings.view_transform='Raw';sc.cycles.use_denoising=False;sc.cycles.max_bounces=0;sc.render.film_transparent=True;sc.render.threads_mode='FIXED';sc.render.threads=2;sc.cycles.samples=SPP
sc.render.image_settings.file_format='PNG';sc.render.image_settings.color_mode='RGBA';sc.render.image_settings.color_depth='16'
mat=bpy.data.materials.new('m');mat.use_nodes=True;nt=mat.node_tree;nt.nodes.clear();N=nt.nodes.new;out=N('ShaderNodeOutputMaterial');em=N('ShaderNodeEmission');nt.links.new(em.outputs[0],out.inputs[0]);me.materials.append(mat)
at=N('ShaderNodeAttribute');at.attribute_name='c';ao=N('ShaderNodeAmbientOcclusion');ao.inputs['Distance'].default_value=.07;ao.samples=4
# luz suave desde arriba-izquierda: cada hoja tiene un lado claro
ge=N('ShaderNodeNewGeometry');do=N('ShaderNodeVectorMath');do.operation='DOT_PRODUCT';do.inputs[1].default_value=(-.35,.45,.82);nt.links.new(ge.outputs['Normal'],do.inputs[0]);mr=N('ShaderNodeMapRange');mr.inputs[1].default_value=-.2;mr.inputs[2].default_value=1;mr.inputs[3].default_value=.62;mr.inputs[4].default_value=1.12;nt.links.new(do.outputs['Value'],mr.inputs[0])
m1=N('ShaderNodeMath');m1.operation='MULTIPLY';nt.links.new(ao.outputs['AO'],m1.inputs[0]);nt.links.new(mr.outputs[0],m1.inputs[1]);mul=N('ShaderNodeVectorMath');mul.operation='SCALE';nt.links.new(at.outputs['Color'],mul.inputs[0]);nt.links.new(m1.outputs[0],mul.inputs['Scale']);nt.links.new(mul.outputs[0],em.inputs[0])
sc.render.filepath=f'{OUT}/{que}.png';bpy.ops.render.render(write_still=True)

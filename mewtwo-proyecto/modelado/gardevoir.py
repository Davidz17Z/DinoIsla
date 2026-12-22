# -*- coding: utf-8 -*-
"""Gardevoir. Ejecutar con Python 3 para los GLB o blender -b -P gardevoir.py para incluir el .blend.
Metros. Coordenadas de diseño x, altura, frente. En Blender el frente es -Y."""
from math import sin, cos, pi, sqrt, exp, atan2, floor, acos
import os, json, struct
from array import array
base=os.path.dirname(os.path.abspath(__file__))
dest=os.path.join(base,'..','datos','modelos')
tau=2*pi
def sat(a): return min(1,max(0,a))
def lerp(a,b,t):return a+(b-a)*t
def s(a,b,t):
    u=sat((t-a)/(b-a));return u*u*(3-2*u)
def add(a,b):return tuple(x+y for x,y in zip(a,b))
def sub(a,b):return tuple(x-y for x,y in zip(a,b))
def mul(a,v):return tuple(x*v for x in a)
def mix(a,b,t):return add(mul(a,1-t),mul(b,t))
def cross(a,b):return (a[1]*b[2]-b[1]*a[2],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-b[0]*a[1])
def dot(a,b):return sum(x*y for x,y in zip(a,b))
def unit(a):return mul(a,1/max(1e-12,sqrt(dot(a,a))))
def curve(P,u):
    x=sat(u)*(len(P)-1);i=min(len(P)-2,int(x));t=x-i
    a,b,c,d=[P[min(len(P)-1,max(0,i+j))] for j in (-1,0,1,2)]
    return tuple(B+.5*t*(C-A+t*(2*A-5*B+4*C-D+t*(3*(B-C)+D-A))) for A,B,C,D in zip(a,b,c,d))
def linear(h):return [((int(h[i:i+2],16)/255+.055)/1.055)**2.4 for i in (0,2,4)]
pal=[('Porcelana','fffaff'),('Jade','91dc8e'),('Copa','9de7a2'),('Umbria','479769'),('Coral','ff5268'),('Seda','fcfaff'),('Forro','72c58a'),('Tinta','282033'),('Iris','eb3854'),('Luz','ffffff'),('Boca','824452'),('Lagrimal','ffac9b')]
def blend(a,b,t):return {a:1-t,b:t}
def bone(name,parent,p):
    order.append(name);bones[name]=(parent,p)
def point(p,w,tint=1):
    if type(w)==str:w={w:1}
    if type(tint) in (int,float):tint=(tint,tint,tint)
    verts.append((p,{k:v for k,v in w.items() if v>1e-7},tint));return len(verts)-1
def face(mat,i,j,k,rev=False):
    if rev:j,k=k,j
    if dot(sub(verts[i][0],verts[j][0]),sub(verts[i][0],verts[j][0]))<1e-17:return
    faces[mat].append((i,j,k))
def grid(mat,nu,nv,fun,wrap=True,rev=False):
    n=nu if wrap else nu+1
    a=[[fun(i/nu,j/nv) for i in range(n)] for j in range(nv+1)]
    for v in range(nv):
        for u in range(nu):
            k=(u+1)%n;i,j,l,m=a[v][u],a[v][k],a[v+1][k],a[v+1][u]
            face(mat,i,j,l,rev);face(mat,i,l,m,rev)
    return a
def N(a,b=None):return (b or max(4,round(a*.58))) if mobile else a
def loft(mat,keys,wt,nu=24,nv=20,ao=lambda u,t:1):
    # y, semiancho, profundidad, z, x
    def f(u,t):
        y,rx,rz,z,x=curve(keys,t)
        return point((x+max(.00003,rx)*sin(tau*u),y,z+max(.00003,rz)*cos(tau*u)),wt(y) if callable(wt) else wt,ao(u,t))
    return grid(mat,N(nu),N(nv),f,True,keys[0][0]>keys[-1][0])
def sweep(mat,keys,wt,n=12,m=12,axis=(0,0,1),ao=lambda u,t:1):
    def f(u,t):
        p=curve(keys,t);d=unit(sub(curve(keys,t+.0002)[:3],curve(keys,t-.0002)[:3]))
        a=unit(cross(axis,d));b=cross(d,a)
        return point(add(p[:3],add(mul(a,p[3]*cos(tau*u)),mul(b,p[4]*sin(tau*u)))),wt(t) if callable(wt) else wt,ao(u,t))
    return grid(mat,N(n),N(m),f)
def model():
    bone('Raiz',None,(0,.934,0));bone('Torso','Raiz',(0,.95,0));bone('Cuello','Torso',(0,1.153,0));bone('Cabeza','Cuello',(0,1.257,.012))
    for sign,l in [(-1,'D'),(1,'I')]:
        bone('Ojo'+l,'Cabeza',(.078*sign,1.342,.156));bone('Punta'+l,'Cabeza',(.144*sign,1.315,-.085))
        bone('Brazo'+l,'Torso',(sign*.114,1.125,0));bone('Codo'+l,'Brazo'+l,(sign*.119,.865,0));bone('Mano'+l,'Codo'+l,(sign*.12,.672,.003))
        bone('Dedos'+l,'Mano'+l,(sign*.12,.595,.008))
        bone('Pierna'+l,'Raiz',(sign*.037,.866,0));bone('Rodilla'+l,'Pierna'+l,(sign*.042,.46,.006));bone('Pie'+l,'Rodilla'+l,(sign*.043,.112,-.01))
    for j in range(1,4):
        for i in range(15):
            bone('Velo%d_%02d'%(j,i),'Raiz',skirt(i/14,j/3,0))
    # Talle de una sola curva y pechera blanca montada sobre el corpiño.
    def body(y):return blend('Raiz','Torso',s(.925,.992,y)) if y<1.1 else blend('Torso','Cuello',s(1.14,1.21,y))
    loft(0,[(.886,.048,.039,0,0),(.928,.060,.049,0,0),(.974,.070,.055,0,0),(1.035,.085,.071,.003,0),(1.096,.092,.077,.004,0),(1.129,.078,.066,0,0),(1.158,.044,.043,0,0),(1.20,.030,.031,0,0),(1.27,.036,.035,.012,0),(1.302,.043,.041,.02,0)],body,32,34,lambda u,t:.81+.19*sin(t*pi))
    def collar(u,t):
        a=tau*u;w=abs(sin(a));b=s(.05,.83,w)
        y=.982+.009*w+t*(.047+.135*b+.087*max(0,-cos(a))**3)
        r=curve([(.075,.062),(.094,.079),(.108,.085),(.131,.059),(.114,.036)],(y-.982)/.19)
        return point((r[0]*sin(a),y,r[1]*cos(a)),body(y),.78+.2*t)
    grid(1,N(52),N(18),collar)
    for sg,l in [(-1,'D'),(1,'I')]:
        # Mangas continuas con pesos a través de hombro, codo y muñeca.
        def arm(y):
            if y>1.04:return blend('Torso','Brazo'+l,s(1.172,1.079,y))
            if y>.747:return blend('Brazo'+l,'Codo'+l,s(.916,.814,y))
            if y>.632:return blend('Codo'+l,'Mano'+l,s(.719,.634,y))
            return blend('Mano'+l,'Dedos'+l,s(.625,.561,y))
        rows=[(1.17,.001,.002,0,.098),(1.162,.024,.027,0,.103),(1.136,.034,.037,0,.11),(1.089,.029,.028,0,.115),(1.022,.024,.024,0,.118),(.921,.0205,.0205,0,.119),(.864,.019,.018,0,.119),(.81,.021,.019,0,.119),(.724,.032,.024,.001,.12),(.66,.042,.027,.003,.12),(.614,.043,.022,.006,.12),(.587,.036,.016,.008,.12),(.571,.014,.006,.009,.12)]
        loft(1,[(y,r,zr,z,x*sg) for y,r,zr,z,x in rows],arm,20,34,lambda u,t:.86+.14*sin(pi*t))
        for k in (-1,0,1):
            x=sg*.12
            sweep(1,[(x+.024*k,.612,.006,.016,.017),(x+.027*k,.58,.01,.015,.014),(x+.031*k,.55+.009*abs(k),.015,.010,.009),(x+.036*k,.525+.013*abs(k),.025,.0006,.0006)],'Dedos'+l,12,10)
        def leg(y):return blend('Pierna'+l,'Rodilla'+l,s(.52,.398,y)) if y>.25 else blend('Rodilla'+l,'Pie'+l,s(.17,.07,y))
        loft(0,[(.894,.028,.027,0,.037*sg),(.784,.033,.031,0,.039*sg),(.48,.022,.023,.005,.042*sg),(.334,.025,.022,-.002,.043*sg),(.13,.017,.016,-.012,.043*sg),(.06,.016,.02,.003,.043*sg),(0,.001,.001,.041,.044*sg)],leg,16,22)
    # Aletas en forma de cuarto de disco, punta convexa y filo continuo.
    for sg,k in [(1,.91),(-1,.68)]:
        def horn(u,t):
            a=tau*u;reach=.192*k
            y=1.106+k*(.025-.185*(1-t)**1.12)
            z=.029+reach*(.04+.96*(1-(1-t)**2)**.64)
            r=.029*(k**.69)*(.06+.94*sin(t*pi*.91)**.53)
            return point((r*sin(a),y,sg*(.035+(z-.035)*(.5+.5*cos(a)))), 'Torso',.72+.28*max(0,cos(a*.77))**2)
        ring=grid(4,N(26),N(18),horn,True,sg<0)
        for i,v in enumerate(ring[-1]):face(4,ring[-1][(i+1)%len(ring[-1])],v,point((0,1.133 if sg>0 else 1.126,sg*.115),'Torso'),sg<0)
    head()
    dress()
def head():
    H='Cabeza'
    def radii(y):
        t=(y-1.381)/.146
        r=sqrt(max(.000001,1-t*t))
        return (.157*r*(1-.14*s(-.25,-1,t)),.141*r,.033-.039*min(t,0))
    def skin(x,y,off=0):
        r,d,z=radii(y)
        return (x,y,z+d*sqrt(max(.001,1-(x/r)**2))+off)
    def cranium(u,t):
        y=1.381-.146*cos(pi*t);r,d,z=radii(y)
        return point((sin(tau*u)*r,y,z+d*cos(tau*u)),H,.99-.23*s(1.35,1.46,y))
    grid(0,N(56,36),N(34,24),cranium)
    for sg,l in [(-1,'D'),(1,'I')]:
        E='Ojo'+l
        # La esclera, el iris y los reflejos siguen la misma superficie del rostro.
        def ellipt(mat,x,y,rx,ry,off,angle=0,tone=lambda v:1):
            def f(u,t):
                a=tau*u;ax=rx*cos(a)*t;ay=ry*sin(a)*t
                return point(skin(sg*(x+ax),y+ay+angle*ax-.007,off+.001*(1-t*t)),E,tone(ay/ry))
            grid(mat,N(32,22),N(6,4),f,True,sg>0)
        ellipt(7,.081,1.362,.055,.052,.002,.39)
        ellipt(9,.081,1.361,.0527,.0495,.004,.39,lambda v:1-.22*s(.05,1,v))
        ellipt(7,.074,1.359,.0305,.047,.006,.24)
        ellipt(8,.074,1.359,.0278,.044,.008,.24,lambda v:(.99-.67*s(-.34,.84,v),.87-.64*s(-.3,.99,v),.94-.43*s(-.21,.8,v)))
        ellipt(7,.073,1.367,.0126,.033,.010,.23)
        ellipt(9,.082,1.382,.008,.012,.012)
        ellipt(9,.064,1.334,.0033,.0045,.012)
        ellipt(11,.078,1.321,.009,.0028,.011,.1)
        # Pómulo continuo con tres puntas de espesor decreciente.
        edge=[(.105,1.297,.089),(.152,1.311,.088),(.191,1.321,.087),(.169,1.345,.095),(.228,1.377,.080),(.182,1.389,.1),(.239,1.454,.078),(.165,1.424,.104),(.124,1.403,.105),(.102,1.339,.111)]
        center=(.145,1.366,.107)
        for side in (1,-1):
            def cheek(u,t):
                a=u*len(edge);i=int(a);b=mix(edge[i],edge[(i+1)%len(edge)],a-i)
                x,y,z=mix(center,b,t)
                return point((x*sg,y,z+(.005 if side==1 else -.035)*(1-t**1.65)),H,1-.12*(1-t))
            grid(0,len(edge)*N(6,3),N(8,5),cheek,True,sg*side>0)
    sweep(10,[skin(x,1.267+.0024*(1-(x/.021)**2),.0016)+(.0011 if abs(x)<.021 else .0001,)*2 for x in (-.021,-.015,0,.015,.021)],H,8,12)
    # Melena: la curva de corte sube sobre el ojo izquierdo, se recoge detrás de las púas y gira en la nuca.
    def hair(a,t,inset=0):
        theta=a+.43*(1-t)**1.45-.167
        angle=abs(a)
        side=s(1.42,2.09,angle)
        back=s(2.06,pi,angle)
        peak=1.222+.23*(sin(min(1,angle/1.36)*pi/2)**.80)
        low=lerp(peak,1.192+.025*back,side)
        y=1.6-(1.6-low)*(1-cos(1.65*t))/(1-cos(1.65))
        yy=(max(y,1.221)-1.397)/.203
        r=sqrt(max(.000001,1-yy*yy))
        curl=s(1.27,1.19,y)*side
        deep=s(.8,1,t)
        width=.215*r+.018*deep*(1-side)+.026*curl
        front=.209*r+.042*deep*(1-side)+.009*s(.28,.92,t)*(1-side)+.018*curl
        # Sutiles canales longitudinales, curvos, entre mechones.
        seam=(.5+.5*cos(10*a))**17*s(0,.4,t)
        radius=1-.026*seam-.055*abs(sin(5*a))**2*deep-inset
        x=sin(theta)*width*radius
        z=cos(theta)*front*radius-.013-.036*side+.037*curl
        return (x,y+.006*seam*deep,z),seam
    def hf(u,t,inn=0):
        a=(u-.5)*tau;p,d=hair(a,t,inn)
        w=blend(H,'Punta'+('D' if p[0]<0 else 'I'),s(1.343,1.174,p[1])*s(1.15,2,abs(a)))
        return point(p,w,(.63+.37*s(1.203,1.57,p[1]))*(1-.35*d))
    cols=N(120,80)
    outside=grid(2,cols,N(32,21),hf,True,True)
    inside=grid(3,cols,N(12,7),lambda u,t:hf(u,.49+.51*t,.096))
    for i in range(cols):
        j=(i+1)%cols
        a,b,c,d=outside[-1][i],outside[-1][j],inside[-1][j],inside[-1][i]
        face(2,b,a,d);face(2,d,c,b)
    # Mechones de la nuca con puntas que se abren hacia fuera.
    for sg,l in [(-1,'D'),(1,'I')]:
        sweep(2,[(sg*.125,1.443,-.084,.044,.045),(sg*.148,1.344,-.083,.055,.087),(sg*.139,1.253,-.059,.052,.081),(sg*.14,1.193,.002,.029,.044),(sg*.195,1.186,.099,.0005,.0006)],lambda t:blend(H,'Punta'+l,s(.32,1,t)),20,19,ao=lambda u,t:.67+.29*t)
    for j in range(-4,6):
        path=[]
        for h in range(21):
            t=.08+.918*h/20
            p,d=hair(j*tau/10,t,-.002)
            size=.00128*sin(pi*(.01+.98*h/20))**.38
            path.append(p+(size,size))
        sweep(3,path,H,6,26,(1,0,0) if abs(j) in [0,1,4,5] else (0,0,1))
# Vestido. Las costuras de unión conservan los mismos pesos en el exterior y el forro.
def skirt(u,t,inset):
    a=u*tau
    openness=.026*s(.015,.27,t)+.22*s(.29,1,t)
    ang=lerp(openness,tau-openness,u)
    back=(1-cos(a))*.5
    ripple=sin(3*a)**2
    folds=(.017*cos(6*a+.55*t)+.011*sin(10*a-t))*(t**1.65)
    r=.063+.256*t**1.55+folds-inset
    x=r*sin(ang)*(1+.064*t)
    z=(r-.011+.039*t)*cos(ang)-.41*back**3*t**3
    y=.947-.889*t+t**3*(.044*ripple+.058*back**3+.044*(1-back)**8+.025*cos(6*a))
    y+=.032*t**5*back**6+.013*sin(9*a)*t**3
    return (x,y,z)
def dress():
    def weight(u,t):
        i=min(13,int(u*14));j=min(2,int(t*3));a=u*14-i;b=t*3-j;d={}
        for n,v in [(i,1-a),(i+1,a)]:
            for level,k in [(j,1-b),(j+1,b)]:
                key='Velo%d_%02d'%(level,n) if level else 'Raiz'
                d[key]=d.get(key,0)+v*k
        return d
    # Seis gajos de seda. A partir de la rodilla cada borde se independiza.
    for k in range(6):
        def petal(u,t,inside):
            cut=s(.42,.99,t);v=(k+u)/6
            extra=.003*cut*sin(2*pi*u)
            if k==0 and u<.5 or k==5 and u>.5:extra=0
            v+=extra
            a=pi*u
            rolled=(.009+.009*t)*abs(cos(a))**8*s(.17,.77,t)
            x,y,z=skirt(v,t,rolled)
            lip=.013*cut*cos(a)
            y+=.016*t**3*cos(a*2)-.027*t**4*sin(a)+lip
            if inside:
                # Desplazamiento normal, también en el borde casi horizontal del arrastre.
                du=sub(skirt(v+.0001,t,0),skirt(v-.0001,t,0))
                dt=sub(skirt(v,t+.0001,0),skirt(v,max(0,t-.0001),0))
                x,y,z=add((x,y,z),mul(unit(cross(du,dt)),.004))
            return point((x,y,z),weight(v,t),(.67+.33*sin(a)**.47)*(.79+.21*s(0,.55,t)))
        w=N(16,10);h=N(25,14)
        f=grid(5,w,h,lambda u,t:petal(u,t,False),False,True)
        b=grid(6,w,h,lambda u,t:petal(u,t,True),False)
        for A,B,flip in [(f[-1],b[-1],False),([r[0] for r in f],[r[0] for r in b],False),([r[-1] for r in f],[r[-1] for r in b],True)]:
            for i in range(len(A)-1):
                face(5,A[i],A[i+1],B[i],flip);face(5,A[i+1],B[i+1],B[i],flip)
def normals():
    ns=[(0.,0.,0.)]*len(verts)
    for group in faces:
        for i,j,k in group:
            a,b,c=verts[i][0],verts[j][0],verts[k][0]
            n=cross(sub(b,a),sub(c,a))
            for h in (i,j,k):ns[h]=add(ns[h],n)
    return [unit(v) if dot(v,v)>1e-23 else (0,1,0) for v in ns]
def export(file):
    data=bytearray();views=[];acc=[];prims=[];nodes=[];mats=[];ns=normals()
    def buf(vals,typ,code,bounds=False):
        while len(data)%4:data.append(0)
        nums=array(code,[i for v in vals for i in v])
        raw=nums.tobytes()
        a=dict(bufferView=len(views),componentType={'B':5121,'H':5123,'f':5126}[code],count=len(vals),type=typ)
        if bounds:
            a['min']=list(map(min,zip(*vals)));a['max']=list(map(max,zip(*vals)))
        views.append(dict(buffer=0,byteOffset=len(data),byteLength=len(raw)))
        data.extend(raw);acc.append(a);return len(acc)-1
    for i,(label,col) in enumerate(pal):
        color=linear(col)
        mats.append(dict(name=label,pbrMetallicRoughness=dict(baseColorFactor=color+[1],metallicFactor=0,roughnessFactor=.68),doubleSided=True,emissiveFactor=mul(color,.12)))
        idx={};coords=[];norm=[];joints=[];weights=[];colors=[];tri=[]
        for face0 in faces[i]:
            for id in face0:
                if id not in idx:
                    idx[id]=len(coords);p,w,col=verts[id]
                    coords.append(p);norm.append(ns[id]);colors.append(col)
                    assert len(w)<=4 and abs(sum(w.values())-1)<1e-5
                    joints.append([order.index(k) for k in w]+[0]*(4-len(w)))
                    weights.append(list(w.values())+[0]*(4-len(w)))
                tri.append([idx[id]])
        if not coords:continue
        att=dict(POSITION=buf(coords,'VEC3','f',True),NORMAL=buf(norm,'VEC3','f'),COLOR_0=buf(colors,'VEC3','f'),JOINTS_0=buf(joints,'VEC4','B'),WEIGHTS_0=buf(weights,'VEC4','f'))
        prims.append(dict(attributes=att,indices=buf(tri,'SCALAR','H'),material=i))
    inv=[]
    for key in order:
        par,p=bones[key];x,y,z=p
        n=dict(name=key,translation=sub(p,bones[par][1]) if par else p)
        kids=[i for i,k in enumerate(order) if bones[k][0]==key]
        if kids:n['children']=kids
        nodes.append(n);inv.append((1,0,0,0,0,1,0,0,0,0,1,0,-x,-y,-z,1))
    skin=dict(inverseBindMatrices=buf(inv,'MAT4','f'),joints=list(range(len(order))),skeleton=0)
    nodes.append(dict(name='Gardevoir',skin=0,mesh=0))
    g=dict(asset=dict(version='2.0',generator='Gardevoir / Astra'),scene=0,scenes=[dict(nodes=[0,len(order)])],nodes=nodes,skins=[skin],meshes=[dict(name='Gardevoir',primitives=prims)],materials=mats,buffers=[dict(byteLength=len(data))],bufferViews=views,accessors=acc)
    head=json.dumps(g,separators=(',',':')).encode('utf-8');head+=b' '*(-len(head)%4)
    with open(os.path.join(dest,file),'wb') as f:
        f.write(struct.pack('<4sIIII',b'glTF',2,28+len(head)+len(data),len(head),0x4e4f534a));f.write(head);f.write(struct.pack('<II',len(data),0x004e4942));f.write(data)
    print(file,len(verts),sum(map(len,faces)),len(order))
def blendfile():
    import bpy
    sc=bpy.context.scene
    modern=bpy.app.version>=(2,80,0)
    def addobj(name,data):
        o=bpy.data.objects.new(name,data)
        if modern:sc.collection.objects.link(o)
        else:sc.objects.link(o)
        return o
    def tr(p):return (p[0],-p[2],p[1])
    for o in list(sc.objects):
        if modern:bpy.data.objects.remove(o,do_unlink=True)
        else:sc.objects.unlink(o)
    if modern:bpy.context.preferences.filepaths.save_version=0
    else:bpy.context.user_preferences.filepaths.save_version=0
    m=bpy.data.meshes.new('Gardevoir')
    m.from_pydata([tr(x[0]) for x in verts],[],[v for g in faces for v in g])
    m.update(calc_edges=True);obj=addobj('Gardevoir',m);start=0
    for i,(name,col) in enumerate(pal):
        mat=bpy.data.materials.new(name)
        mat.diffuse_color=linear(col)+([1] if modern else [])
        if not modern:mat.specular_intensity=.13;mat.emit=.2
        obj.data.materials.append(mat)
        for j in range(start,start+len(faces[i])):
            m.polygons[j].material_index=i;m.polygons[j].use_smooth=True
        start+=len(faces[i])
    arm=bpy.data.armatures.new('Controles');rig=addobj('Esqueleto',arm)
    if modern:bpy.context.view_layer.objects.active=rig;rig.select_set(True)
    else:sc.objects.active=rig;rig.select=True
    bpy.ops.object.mode_set(mode='EDIT')
    for name in order:
        parent,p=bones[name];b=arm.edit_bones.new(name);b.head=tr(p)
        children=[k for k in order if bones[k][0]==name and not k.startswith('Velo')]
        if len(children)==1:b.tail=tr(bones[children[0]][1])
        else:b.tail=tr(add(p,(0,-.053 if name.startswith(('Velo','Pie','Dedos')) else .055,0)))
        if parent:b.parent=arm.edit_bones[parent]
    bpy.ops.object.mode_set(mode='OBJECT')
    groups={k:obj.vertex_groups.new(name=k) for k in order}
    for i,(_,w,_) in enumerate(verts):
        for key,v in w.items():groups[key].add([i],v,'REPLACE')
    mod=obj.modifiers.new('Deformacion','ARMATURE');mod.object=rig
    obj.parent=rig;sc.unit_settings.system='METRIC'
    if modern:arm.display_type='STICK';rig.select_set(False);bpy.context.view_layer.objects.active=obj
    else:arm.draw_type='STICK';rig.select=False;sc.objects.active=obj;sc.update()
    from mathutils import Vector
    def aim(o,p):o.rotation_euler=(Vector(p)-o.location).to_track_quat('-Z','Y').to_euler()
    cam=addobj('Retrato',bpy.data.cameras.new('Retrato'));cam.location=(2,-4,1.68);aim(cam,(0,.09,.8));cam.data.type='ORTHO';cam.data.ortho_scale=1.97;sc.camera=cam
    sc.render.resolution_x=840;sc.render.resolution_y=1000;sc.render.resolution_percentage=100
    for name,p,energy in [('Principal',(2,-3,4),.95),('Relleno',(-3,-2,1.5),.48),('Borde',(0,3,3),.85)]:
        d=(bpy.data.lights if modern else bpy.data.lamps).new(name,'SUN');d.energy=energy*(1.7 if modern else 1);o=addobj(name,d);o.location=p;aim(o,(0,0,1))
    for screen in bpy.data.screens:
        for area in screen.areas:
            if area.type=='VIEW_3D':
                sp=area.spaces.active;sp.region_3d.view_perspective='CAMERA'
                if modern:sp.overlay.show_overlays=False;sp.shading.color_type='MATERIAL'
                else:sp.show_only_render=True;sp.viewport_shade='SOLID'
    bpy.ops.wm.save_as_mainfile(filepath=os.path.join(base,'gardevoir.blend'))
os.makedirs(dest,exist_ok=True)
for mobile in (True,False):
    verts=[];faces=[[] for x in pal];order=[];bones={}
    model();export('gardevoir-'+('movil' if mobile else 'pc')+'.glb')
try:import bpy
except ImportError:pass
else:blendfile()


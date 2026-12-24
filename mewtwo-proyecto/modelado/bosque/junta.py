import numpy as np,os
from PIL import Image
C='hierba hojarasca tierra roca arena musgo'.split();D='../../aventura/recursos';os.makedirs(D,exist_ok=True)
lin=lambda v:np.where(v<.04045,v/12.92,((v+.055)/1.055)**2.4);sr=lambda v:np.where(v<.0031308,v*12.92,1.055*np.clip(v,1e-9,9)**(1/2.4)-.055)
col=[];fo=[]
for c in C:
    # cada capa queda con la misma media (0,28): el color de cada sitio lo pone el mapa, y la capa pone lo suyo encima
    a=lin(np.asarray(Image.open(f'f/{c}-color.png').convert('RGB'),float)/255);a=a/a.mean((0,1))*.28;col.append((sr(np.clip(a,0,1))*255).round().astype('u1'))
    f=np.asarray(Image.open(f'f/{c}-forma.png').convert('RGB'),float);f[...,:2]-=f[...,:2].mean((0,1))-127.5
    h=f[...,2];h=(h-np.percentile(h,2))/(np.percentile(h,98)-np.percentile(h,2));f[...,2]=np.clip(h,0,1)*255;fo.append(np.clip(f,0,255).round().astype('u1'))
def sale(v,n,q):
    for s,l,k in(('pc',1024,q),('movil',512,q-3)):
        im=Image.fromarray(np.concatenate([np.asarray(Image.fromarray(x).resize((l,l),Image.BOX)) for x in v]) if len(v)>1 else np.asarray(Image.fromarray(v[0]).resize((l,l),Image.BOX)));f=f'{D}/{n}-{s}.webp';im.save(f,quality=k,method=6);print(n,s,im.size,os.path.getsize(f)//1024,'KB')
sale(col,'suelo-color',88);sale(fo,'suelo-forma',90);sale([np.asarray(Image.open('f/corteza.png'))],'corteza',92)
# plantas: tres cuadros (hojas, abeto, helecho) en gris y su silueta aparte, para que los bordes no se manchen
from scipy import ndimage as nd
V=[]
for c in('hojas','pino','helecho'):
    a=np.asarray(Image.open(f'h/{c}.png').convert('RGBA'),float)/255;al=a[...,3];g=a[...,:3]/np.maximum(al,.02)[...,None];m=al>.6;_,i=nd.distance_transform_edt(~m,return_indices=True);g=np.where(m[...,None],g,g[i[0],i[1]]);V.append((np.clip(g,0,1),al))
    print(c,'media',(g[m].mean(0)*255).round(),'cubre',al.mean().round(2))
np.save('h/planta.npy',np.array([np.dstack([g,al]) for g,al in V],'f4'))
Image.fromarray((np.concatenate([V[0][0],V[1][0],V[2][0]])*255).astype('u1')).save('h/pl.png')
Q=[]
for (g,al),(me,de) in zip(V,((159,41),(172,42),(192,32))):
    m=al>.6;L=(g*[.3,.59,.11]).sum(-1);M=L[m].mean();De=L[m].std();L2=np.clip(me+(L-M)*de/De,46,254)/255;tinte=g/np.maximum(L,.02)[...,None];tinte=tinte/tinte[m].mean(0);tinte=.4+.6*tinte
    Q.append(np.clip(L2[...,None]*tinte*[1.01,1.0,.97],0,1));Q[-1]=(Q[-1]*255).astype('u1')
A=[np.repeat((al*255).astype('u1')[...,None],3,2) for g,al in V]
for s,l,k in(('pc',1024,86),('movil',512,84)):
    r=lambda x:np.asarray(Image.fromarray(x).resize((l,l),Image.BOX));im=Image.fromarray(np.concatenate([r(x) for x in Q+A]));f=f'{D}/plantas-{s}.webp';im.save(f,quality=k,method=6);print('plantas',s,im.size,os.path.getsize(f)//1024,'KB')

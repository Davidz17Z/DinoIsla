# Corteza: placas alargadas que se cruzan, con grietas hondas, fibra y escamas. RG normal, B altura. Se repite sin costuras.
import numpy as np;from PIL import Image
S=1024;y,x=np.mgrid[0:S,0:S]/S
def R(n):return np.random.default_rng(300+n).random((256,256))*6.2832
def per(u,v,fu,fv,n):
    g=R(n);u=u*fu;v=v*fv;i=np.floor(u).astype(int);j=np.floor(v).astype(int);a=u-i;b=v-j;U=a*a*a*(a*(a*6-15)+10);V=b*b*b*(b*(b*6-15)+10)
    def k(p,q):t=g[((j+q)%fv)%256,((i+p)%fu)%256];return np.cos(t)*(a-p)+np.sin(t)*(b-q)
    return ((k(0,0)*(1-U)+k(1,0)*U)*(1-V)+(k(0,1)*(1-U)+k(1,1)*U)*V)*1.5
def f(u,v,fu,fv,o,n):
    s=0;a=1;t=0
    for q in range(o):s=s+a*per(u,v,fu*2**q,fv*2**q,n+q);t+=a;a*=.55
    return s/t
w0=f(x,y,5,3,4,1)*.05;u=x+w0;v=y
sur=lambda fase,n,am:np.abs(np.sin(np.pi*(u*9+fase+am*f(x,y,3,3,3,n))))
h1=sur(0,10,1.25);h2=sur(.5,20,1.25);m=np.minimum(h1**.62,.25+h2**.62*1.0)
pl=1-np.exp(-(m/.34)**1.7)                                   # placa con el borde redondeado
corte=np.abs(f(x+.03*f(x,y,14,14,2,60),y,5,13,2,30));pl*=.8+.2*np.clip(corte/.05,0,1)**.7   # grietas atravesadas
fib=f(x+w0*.6,y,46,5,4,40);fin=f(x,y,120,26,2,50);esc=np.abs(f(x,y,16,20,3,70));al=pl*(.70+.16*f(x,y,6,5,2,80)+.17*fib*(.4+.6*pl)+.05*fin+.22*np.clip(esc,0,.4))+.03*fib+.015*fin
al=(al-np.percentile(al,.3))/(np.percentile(al,99.7)-np.percentile(al,.3));al=np.clip(al,0,1)
F=11.;dx=(np.roll(al,-1,1)-np.roll(al,1,1))*F;dy=(np.roll(al,-1,0)-np.roll(al,1,0))*F;l=1/np.sqrt(dx*dx+dy*dy+1);im=np.stack([127.5-127*dx*l,127.5-127*dy*l,255*al],-1).clip(0,255).astype('u1')
Image.fromarray(im).save('f/corteza.png')
L=np.array([-.5,-.5,.7]);n=np.stack([-dx*l,-dy*l,l],-1);sh=(n@L).clip(0)*(.35+.65*al);b=(np.stack([sh*1.0,sh*.82,sh*.66],-1)*255/sh.max()*.95).clip(0,255).astype('u1');Image.fromarray(np.tile(b,(1,2,1))[:,:1600]).save('h/cor.jpg')

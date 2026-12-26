// La luz del bosque, ya calculada: qué puntos del suelo están al sol y cuánto cielo ve cada uno, con las hojas de verdad de todos los árboles
// (herramientas/hornea-luz.mjs, cada punto mirado desde 128 sitios). Al jugar solo se lee el dibujo. En calidad baja, que no tiene sombras, va
// dentro del color del suelo y no cuesta nada; en las demás sigue donde acaban las sombras dibujadas, para que de lejos el bosque también las tenga.
const horno=(()=>{
 // Las plantas con las que se calculó: cuántas son y la suma de sus sitios. Si el mapa cambia no coincide, y la luz se hace como antes
 const HECHO={'bosque-inicial':mobile?[2123,14548.3,25808.5,18521.3]:[2314,12922.5,26993.3,18906.2]}[MAPA.id];
 const cuenta=capas=>{let n=0,x=0,y=0,z=0;for(const k of capas)if(k.sombra)for(const o of k.items){n++;x+=o.x;y+=o.m.elements[13];z+=o.z}return [n,x,y,z].map(v=>+v.toFixed(1))};
 const O={listo:false,censo:null,suelo:null,cuenta,aplica,sol:null,soltar(){s=c=null}};let s=null,c=null,Q=0;
 // Luz del cielo y del sol en el suelo, en rojo, verde y azul (las de bosque.js, ya con la inclinación del sol)
 const CIELO=[1.27,1.58,1.76],SOL=[2.58,2.04,1.39],VACIO=[.2,.27,.26],LLENO=[1.12,1.13,1.17],claro=x=>x*(1.6-.6*x);
 // censo: la cuenta de lo sembrado antes de cambiar nada de sitio (MAPA.remata)
 function aplica(capas,carta,censo=cuenta(capas)){
  const g=pixelesDe('luz-sol'),h=pixelesDe('luz-cielo');if(!g||!h||!HECHO||censo.some((v,i)=>Math.abs(v-HECHO[i])>(i?2:0)))return false;
  const G=g.width;Q=LIGERO&&!mobile?2048:G;s=new Uint8Array(Q*Q);c=new Uint8Array(Q*Q);const R=h.width,e=R/Q,paso=G/Q;
  if(paso===1)for(let k=0;k<Q*Q;k++)s[k]=g.data[k*4];
  else for(let j=0;j<Q;j++){const y=(j+.5)*paso-.5,j0=y|0,b=y-j0;for(let i=0;i<Q;i++){const x=(i+.5)*paso-.5,i0=x|0,a=x-i0,k=(j0*G+i0)*4,d=g.data;s[j*Q+i]=(d[k]*(1-a)+d[k+4]*a)*(1-b)+(d[k+G*4]*(1-a)+d[k+G*4+4]*a)*b}}
  for(let j=0;j<Q;j++){const y=clamp((j+.5)*e-.5,0,R-1.001),j0=y|0,b=y-j0;for(let i=0;i<Q;i++){const x=clamp((i+.5)*e-.5,0,R-1.001),i0=x|0,a=x-i0,k=(j0*R+i0)*4,d=h.data;c[j*Q+i]=(d[k]*(1-a)+d[k+4]*a)*(1-b)+(d[k+R*4]*(1-a)+d[k+R*4+4]*a)*b}}
  // Algo de luz atraviesa las hojas y rebota en el suelo: ni el sol ni el cielo llegan a cero bajo los árboles (en la cueva, sí)
  {const K=256,ek=K/Q,sube=Uint8Array.from({length:256},(_,v)=>255*(.4+.6*Math.pow(v/255,.6)));
   for(let j=0;j<Q;j++){const y=clamp((j+.5)*ek-.5,0,K-1.001),j0=y|0,b=y-j0;for(let i=0;i<Q;i++){const x=clamp((i+.5)*ek-.5,0,K-1.001),i0=x|0,a=x-i0,k=(j0*K+i0)*4,n=j*Q+i,q=ramp(((carta[k]*(1-a)+carta[k+4]*a)*(1-b)+(carta[k+K*4]*(1-a)+carta[k+K*4+4]*a)*b)/255,.06,.3);s[n]+=(255-s[n])*.16*q;c[n]+=(sube[c[n]]-c[n])*q}}}
  for(const n of ['luz-sol','luz-cielo'])delete window.IMAGENES_AVENTURA[n];
  terreno.aclara();   // las manchas oscuras al pie de los árboles ya no hacen falta
  if(mobile){const C=T.ShaderChunk,q=C.lights_fragment_begin.replaceAll('smoothstep('+luz.LEJOS+',length(vFogVista))','1.');if(q===C.lights_fragment_begin)console.error('horno.js: no encuentra dónde acaban las sombras');C.lights_fragment_begin=q}   // no hay sombras de plantas de cerca: vale la calculada desde el primer paso
  if(LIGERO)funde(carta);
  else{const px=new Uint8Array(Q*Q*2);for(let k=0;k<Q*Q;k++){px[k*2]=s[k];px[k*2+1]=c[k]}
   const t=new T.DataTexture(px,Q,Q,T.RGFormat);t.magFilter=T.LinearFilter;t.minFilter=T.LinearMipMapLinearFilter;t.generateMipmaps=true;t.anisotropy=mobile?1:Math.min(ANISO,8);t.needsUpdate=true;O.suelo=sueltaDatos(t)}
  // media de un círculo de 1 m, para los personajes: cuánto sol les da
  const W=256,m=new Float32Array(W*W),q=Q/W;for(let j=0;j<W;j++)for(let i=0;i<W;i++){let t=0;for(let b=0;b<q;b++)for(let a=0;a<q;a++)t+=s[(j*q+b)*Q+i*q+a];m[j*W+i]=t/(q*q*255)}
  O.sol=(x,z)=>{const G=terreno.LADO,u=clamp((x/G+.5)*W-.5,0,W-1.001),v=clamp((z/G+.5)*W-.5,0,W-1.001),i=u|0,j=v|0,a=u-i,b=v-j,k=j*W+i;return (m[k]*(1-a)+m[k+1]*a)*(1-b)+(m[k+W]*(1-a)+m[k+W+1]*a)*b};
  return O.listo=true
 }
 // Calidad baja: el color del suelo, con más puntos, multiplicado por la luz de cada sitio entre la que ya le pone el sombreado
 function funde(carta){
  const t=terreno.mapaColor,b=t.image.data,M=t.image.width,o=new Uint8Array(Q*Q*4),K=256,pot=new Float32Array(1025);for(let i=0;i<=1024;i++)pot[i]=Math.pow(i/256,1/2.2);
  const den=[0,1,2].map(q=>Float32Array.from({length:K*K},(_,k)=>{const x=carta[k*4]/255;return 1/(CIELO[q]*lerp(VACIO[q],LLENO[q],claro(x))+SOL[q]*lerp(1,ramp(x,.18,.8),.8))}));
  const deCielo=[0,1,2].map(q=>Float32Array.from({length:256},(_,v)=>CIELO[q]*lerp(VACIO[q],LLENO[q],claro(v/255)))),deSol=SOL.map(v=>v*1.22/255),em=M/Q,ek=K/Q;
  for(let j=0;j<Q;j++){
   const y=clamp((j+.5)*em-.5,0,M-1.001),j0=y|0,fb=y-j0,yk=clamp((j+.5)*ek-.5,0,K-1.001),jk=yk|0,fk=yk-jk;
   for(let i=0;i<Q;i++){
    const x=clamp((i+.5)*em-.5,0,M-1.001),i0=x|0,fa=x-i0,k=(j0*M+i0)*4,w0=(1-fa)*(1-fb),w1=fa*(1-fb),w2=(1-fa)*fb,w3=fa*fb,p=j*Q+i,xk=clamp((i+.5)*ek-.5,0,K-1.001),ik=xk|0,ga=xk-ik,r=jk*K+ik,v0=(1-ga)*(1-fk),v1=ga*(1-fk),v2=(1-ga)*fk,v3=ga*fk,ss=s[p],cc=c[p];
    for(let q=0;q<3;q++){const d=den[q],f=(deCielo[q][cc]+deSol[q]*ss)*(d[r]*v0+d[r+1]*v1+d[r+K]*v2+d[r+K+1]*v3);o[p*4+q]=Math.min(255,(b[k+q]*w0+b[k+4+q]*w1+b[k+M*4+q]*w2+b[k+M*4+4+q]*w3)*pot[Math.min(1024,f*256|0)])}
    o[p*4+3]=b[k+3]*w0+b[k+7]*w1+b[k+M*4+3]*w2+b[k+M*4+7]*w3
   }
  }
  t.dispose();t.image={data:o,width:Q,height:Q};t.needsUpdate=true
 }
 return O
})();

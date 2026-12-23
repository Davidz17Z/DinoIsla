// Terreno del bosque: alturas, caminos, río, colores y por dónde se puede andar. Alturas en metros; el agua está a 0.
const vegetacionSol={value:vec(0,1,0)};   // hacia dónde está el sol: lo comparten suelo y plantas (lo pone ambiente.js)
const terreno=(()=>{
 const LADO=184,N=160,PASO=LADO/N,RADIO=79,V=N+1,SUBE=.34,PENDIENTE=1.02;
 // ---- azar con semilla (el bosque es siempre el mismo) y ruido suave ----
 let sem=90210;
 const azar=()=>{sem=sem+0x6D2B79F5|0;let t=Math.imul(sem^sem>>>15,1|sem);t=t+Math.imul(t^t>>>7,61|t)^t;return ((t^t>>>14)>>>0)/4294967296};
 const hash=(i,j)=>{let h=Math.imul(i,374761393)+Math.imul(j,668265263)|0;h=Math.imul(h^h>>>13,1274126177);return ((h^h>>>16)>>>0)/4294967296};
 // «periodo»: para texturas que se repiten sin costuras
 function ruido(x,z,periodo=0){
  const i=Math.floor(x),j=Math.floor(z),u=x-i,v=z-j,a=u*u*(3-2*u),b=v*v*(3-2*v);
  if(!periodo)return lerp(lerp(hash(i,j),hash(i+1,j),a),lerp(hash(i,j+1),hash(i+1,j+1),a),b);
  const q=n=>((n%periodo)+periodo)%periodo;
  return lerp(lerp(hash(q(i),q(j)),hash(q(i+1),q(j)),a),lerp(hash(q(i),q(j+1)),hash(q(i+1),q(j+1)),a),b)
 }
 function fbm(x,z,o=4){let s=0,a=.5,t=0;for(;o--;){s+=a*ruido(x,z);t+=a;a*=.5;x=x*2.03+17.1;z=z*2.03+9.2}return s/t}

 // ---- lugares y caminos ----
 const LUGARES=[
  {id:'claro',nombre:'El claro',x:0,z:0,r:9},
  {id:'vado',nombre:'El vado',x:34,z:20,r:7},
  {id:'laguna',nombre:'La laguna',x:21,z:-44,r:19},
  {id:'mirador',nombre:'El mirador',x:-44,z:-26,r:7},
  {id:'arbol',nombre:'El árbol viejo',x:-34,z:36,r:11},
  {id:'circulo',nombre:'El círculo de piedras',x:56,z:4,r:10}];
 const CAMINOS=[
  [[0,0],[9,7],[18,15],[27,19.5],[34,20],[42,17],[49,10],[56,4]],
  [[0,0],[6,-10],[10,-19],[9,-29],[10,-36]],
  [[0,0],[-10,-3],[-20,-3],[-31,-7],[-38,-15],[-44,-26]],
  [[0,0],[-7,9],[-16,16],[-22,26],[-34,34]],
  [[6,-10],[13,-7],[20.6,-4.6],[31.4,-13.4],[41,-10],[49,-2],[56,4]]];
 const rioX=z=>27+8*Math.sin(z*.047+.3)+4*Math.sin(z*.113+1);
 const dRio=(x,z)=>{const p=(rioX(z+.5)-rioX(z-.5));return Math.abs(x-rioX(z))/Math.sqrt(1+p*p)};
 const eLaguna=(x,z)=>Math.hypot((x-21)/15,(z+44)/12);
 function alSegmento(x,z,a,b){
  const ux=b[0]-a[0],uz=b[1]-a[1],t=clamp(((x-a[0])*ux+(z-a[1])*uz)/(ux*ux+uz*uz));
  return {d:Math.hypot(x-a[0]-ux*t,z-a[1]-uz*t),t}
 }
 // Se llama un millón de veces al cargar: los tramos van seguidos en una lista y la raíz se hace una sola vez, al final
 const TRAMOS=new Float64Array(CAMINOS.flatMap(c=>c.slice(1).flatMap((b,i)=>{const a=c[i],x=b[0]-a[0],z=b[1]-a[1];return [a[0],a[1],x,z,x*x+z*z]})));
 function dCamino(x,z){
  let m=1e18,mx=0,mz=0;
  for(let i=0;i<TRAMOS.length;i+=5){
   const px=x-TRAMOS[i],pz=z-TRAMOS[i+1],ux=TRAMOS[i+2],uz=TRAMOS[i+3];let t=(px*ux+pz*uz)/TRAMOS[i+4];t=t<0?0:t>1?1:t;
   const dx=px-ux*t,dz=pz-uz*t,d=dx*dx+dz*dz;if(d<m){m=d;mx=dx;mz=dz}
  }
  return Math.hypot(mx,mz)
 }

 function calcula(x,z){
  let h=2+(fbm(x/34+3,z/34)-.5)*8+(fbm(x/9+40,z/9)-.5)*1.1;
  h=.6+Math.log(1+Math.exp((h-.6)*1.6))/1.6;                       // sin charcos sueltos
  const llano=(cx,cz,r0,r1,y)=>{h=lerp(h,y,1-ramp(Math.hypot(x-cx,z-cz),r0,r1))};
  llano(0,0,6,19,1.5);llano(56,4,8,18,2.5);llano(-34,36,5,18,3.3);llano(-44,-26,4,34,16);
  const r=Math.hypot(x,z),borde=ramp(r,70,78);
  const vado=1-ramp(Math.abs(z-20),1.8,5.5),angosto=1-ramp(Math.abs(z+9),4,11),lecho=lerp(-1.15,-.12,vado);
  h=lerp(h,lecho,(1-ramp(dRio(x,z),2.3-1.1*angosto,9.5-4.7*angosto))*(1-borde));
  const e=eLaguna(x,z);h=lerp(h,-.35-2.1*(1-ramp(e,.1,.95)),1-ramp(e,.72,1.4));
  if(r>68)h+=Math.min(30,((r-68)/10)**2*5.5*(.7+.6*fbm(x/14,z/14,2)));
  return h
 }
 const H=new Float32Array(V*V);
 for(let j=0;j<V;j++)for(let i=0;i<V;i++)H[j*V+i]=calcula(i*PASO-LADO/2,j*PASO-LADO/2);
 // Altura exacta de la malla que se ve (mismos triángulos)
 function altura(x,z){
  const gx=clamp((x+LADO/2)/PASO,0,N-.001),gz=clamp((z+LADO/2)/PASO,0,N-.001),i=Math.floor(gx),j=Math.floor(gz),u=gx-i,v=gz-j,k=j*V+i;
  const a=H[k],b=H[k+1],c=H[k+V],d=H[k+V+1];
  return u+v<=1?a+u*(b-a)+v*(c-a):d+(1-u)*(c-d)+(1-v)*(b-d)
 }
 const gradiente=(x,z,e=.6)=>({x:(altura(x+e,z)-altura(x-e,z))/(2*e),z:(altura(x,z+e)-altura(x,z-e))/(2*e)});

 // ---- cosas sólidas: troncos, rocas y árboles ----
 // {x,z,r,alto?,tope?}: círculo; con «alto» se puede subir encima; volando por encima de «tope» no estorba. {a,b,r,altoA,altoB}: tronco caído.
 const casillas=new Map(),clave=(i,j)=>i*1000+j,TAM=4;
 function solido(s){
  const x0=(s.a?Math.min(s.a[0],s.b[0]):s.x)-s.r-1.2,x1=(s.a?Math.max(s.a[0],s.b[0]):s.x)+s.r+1.2,z0=(s.a?Math.min(s.a[1],s.b[1]):s.z)-s.r-1.2,z1=(s.a?Math.max(s.a[1],s.b[1]):s.z)+s.r+1.2;
  for(let i=Math.floor(x0/TAM);i<=Math.floor(x1/TAM);i++)for(let j=Math.floor(z0/TAM);j<=Math.floor(z1/TAM);j++){const k=clave(i,j);if(!casillas.has(k))casillas.set(k,[]);casillas.get(k).push(s)}
 }
 const cerca=(x,z)=>casillas.get(clave(Math.floor(x/TAM),Math.floor(z/TAM)))||[];
 // Distancia al sólido, dirección para salir y altura de su parte de arriba
 function contacto(s,x,z){
  if(!s.a){const dx=x-s.x,dz=z-s.z,d=Math.hypot(dx,dz)||1e-6;return {d,nx:dx/d,nz:dz/d,alto:s.alto}}
  const {d,t}=alSegmento(x,z,s.a,s.b),cx=lerp(s.a[0],s.b[0],t),cz=lerp(s.a[1],s.b[1],t),m=d||1e-6;
  return {d,nx:(x-cx)/m,nz:(z-cz)/m,alto:lerp(s.altoA,s.altoB,t)}
 }
 // Suelo que pisa alguien cuyos pies están a la altura y (puede ser la parte de arriba de una roca o de un tronco)
 function suelo(x,z,y,sobreAgua){
  let h=altura(x,z);if(sobreAgua)h=Math.max(h,.02);
  for(const s of cerca(x,z)){const c=contacto(s,x,z);if(c.alto!==undefined&&c.d<s.r&&y>=c.alto-SUBE)h=Math.max(h,c.alto)}
  return h
 }

 // ---- el cráter ----
 // Donde cae el protagonista. Se hace cuando ya está sembrado el bosque, para no cambiar el sitio de nada más
 const CRATER={x:12,z:-14.8,r:2.5};
 const hoyo=d=>d>5.2?0:-.62*(1-smooth(d/2.45))+.3*Math.exp(-(((d-2.95)/.72)**2));
 function abreCrater(){
  for(let j=0;j<V;j++)for(let i=0;i<V;i++)H[j*V+i]+=hoyo(Math.hypot(i*PASO-LADO/2-CRATER.x,j*PASO-LADO/2-CRATER.z));
  for(let i=0;i<H.length;i++)alturas.image.data[i]=T.DataUtils.toHalfFloat(H[i]);alturas.needsUpdate=true;
  for(const [k,l] of casillas)casillas.set(k,l.filter(s=>s.a||Math.hypot(s.x-CRATER.x,s.z-CRATER.z)>6.6))
 }

 // ---- texturas del terreno ----
 // detalle: R hierba, G tierra, B roca, A manchas suaves. Se repite sin costuras.
 const detalle=(()=>{
  const n=256,px=new Uint8Array(n*n*4),f=(x,y,p,o)=>{let s=0,a=.5,t=0;for(;o--;p*=2,a*=.55){s+=a*ruido(x*p/n,y*p/n,p);t+=a}return s/t};
  for(let y=0;y<n;y++)for(let x=0;x<n;x++){
   const k=(y*n+x)*4,g=f(x,y+n*7,32,3)*.6+f(x+n*3,y,64,2)*.4,piedras=ruido(x*26/n,y*26/n,26);
   px[k]=255*clamp((g-.5)*2.1+.5);
   px[k+1]=255*clamp((f(x+n,y+n*2,10,4)-.5)*1.6+.45+(piedras>.8?.3:0));
   const v=f(x+n*5,y+n*3,6,5),grieta=1-Math.abs(f(x+n*9,y+n,5,4)-.5)*2;
   px[k+2]=255*clamp((v-.5)*1.9+.58-Math.max(0,grieta-.9)*4.5);
   px[k+3]=255*clamp((f(x+n*11,y+n*4,4,4)-.5)*1.7+.5)
  }
  const t=new T.DataTexture(px,n,n);t.wrapS=t.wrapT=T.RepeatWrapping;t.magFilter=T.LinearFilter;t.minFilter=T.LinearMipMapLinearFilter;t.generateMipmaps=true;
  t.anisotropy=Math.min(gfx.aniso,renderer.capabilities.getMaxAnisotropy());t.needsUpdate=true;return t
 })();
 const alturas=(()=>{const d=new Uint16Array(V*V);for(let i=0;i<d.length;i++)d[i]=T.DataUtils.toHalfFloat(H[i]);
  const t=new T.DataTexture(d,V,V,T.RedFormat,T.HalfFloatType);t.magFilter=t.minFilter=T.LinearFilter;t.needsUpdate=true;return t})();
 const M=512,color=new Uint8Array(M*M*4),mezcla=new Uint8Array(M*M*4);
 const hex=h=>[h>>16&255,h>>8&255,h&255],mix3=(a,b,t)=>[lerp(a[0],b[0],t),lerp(a[1],b[1],t),lerp(a[2],b[2],t)];
 const C={hierba:hex(0x6a9440),clara:hex(0x9cb04f),musgo:hex(0x47743d),hojarasca:hex(0x786a3c),tierra:hex(0xa98359),arena:hex(0xb9a679),roca:hex(0x8d8c80),fondo:hex(0x5b6a50),quemado:hex(0x3b3029)};
 // sombras: [{x,z,r,f}] manchas oscuras al pie de los árboles
 function pinta(sombras){
  const oscuro=new Float32Array(M*M).fill(1),e=M/LADO;
  for(const s of sombras){
   const cx=(s.x+LADO/2)*e,cz=(s.z+LADO/2)*e,r=s.r*e;
   for(let j=Math.max(0,Math.floor(cz-r));j<=Math.min(M-1,cz+r);j++)for(let i=Math.max(0,Math.floor(cx-r));i<=Math.min(M-1,cx+r);i++){
    const d=Math.hypot(i-cx,j-cz)/r;if(d<1)oscuro[j*M+i]*=1-s.f*(1-d*d)**2
   }
  }
  for(let j=0;j<M;j++)for(let i=0;i<M;i++){
   const x=(i+.5)/e-LADO/2,z=(j+.5)/e-LADO/2,k=(j*M+i)*4,h=altura(x,z),g=gradiente(x,z,.8),m=Math.hypot(g.x,g.z);
   const n1=fbm(x/13+7,z/13,3),n2=fbm(x/3.1,z/3.1+50,2),o=oscuro[j*M+i];
   let c=mix3(C.hierba,C.clara,ramp(n1,.45,.75));c=mix3(c,C.musgo,ramp(n1,.52,.27)*.85);
   c=mix3(c,C.hojarasca,clamp((1-o)*1.5)*ramp(n2,.3,.7));
   const camino=1-ramp(dCamino(x,z)+(n2-.5)*1.15,.42,1.05),claro=(1-ramp(Math.hypot(x,z)+(n2-.5)*5,1.2,4))*.45;
   const tierra=Math.max(camino*(h>.05?1:.5),claro),roca=ramp(m+(n2-.5)*.5,.74,1.05)*(1-.72*ramp(Math.hypot(x,z),66,74)*ramp(n1,.2,.42)),orilla=1-ramp(h+(n2-.5)*.3,.16,.62);
   c=mix3(c,C.tierra,tierra);c=mix3(c,C.arena,orilla*.9);c=mix3(c,C.roca,roca);
   const dc=Math.hypot(x-CRATER.x,z-CRATER.z),rayas=dc>8?.5:fbm(Math.atan2(x-CRATER.x,z-CRATER.z)*4+9,dc*.35,2),quema=1-ramp(dc+(rayas-.5)*3.4,2.4,4.3);   // tierra removida y quemada, en rayos
   c=mix3(c,mix3(C.quemado,C.tierra,ramp(dc+(n2-.5),1.2,3.2)*.62),quema);
   c=mix3(c,C.fondo,ramp(-h,0,.7));const luz=o*(.9+.2*n2)*(h<.1?.82:1);
   for(let q=0;q<3;q++)color[k+q]=clamp(c[q]*luz,0,255);
   color[k+3]=255*clamp((1-quema*1.5)*(1-tierra*1.25)*(1-roca*1.3)*(1-orilla*1.5)*(.35+.65*ramp(n2,.2,.5))*(.45+.55*o));   // densidad de hierba
   mezcla[k]=255*Math.max(tierra,quema,orilla*.8);mezcla[k+1]=255*roca;mezcla[k+2]=255*orilla;mezcla[k+3]=255
  }
  mapaColor.needsUpdate=mapaMezcla.needsUpdate=true
 }
 const mapa=(d,srgb)=>{const t=new T.DataTexture(d,M,M);if(srgb)t.colorSpace=T.SRGBColorSpace;t.magFilter=T.LinearFilter;t.minFilter=T.LinearMipMapLinearFilter;t.generateMipmaps=true;t.anisotropy=Math.min(gfx.aniso,8);return t};
 const mapaColor=mapa(color,true),mapaMezcla=mapa(mezcla);

 // ---- malla, en 64 trozos para no dibujar lo que queda fuera de la vista ----
 const trozos=[];   // {malla,x,z,r,tope}: vegetacion.js esconde los que tapa una loma
 function construye(grupo){
  const mat=new T.MeshLambertMaterial();
  mat.onBeforeCompile=s=>{
   Object.assign(s.uniforms,{mapaColor:{value:mapaColor},mapaMezcla:{value:mapaMezcla},detalle:{value:detalle},haciaSol:vegetacionSol});
   s.vertexShader='varying vec3 vP;varying vec3 vN;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvP=position;vN=normal;');
   s.fragmentShader='varying vec3 vP;varying vec3 vN;uniform sampler2D mapaColor,mapaMezcla,detalle;uniform vec3 haciaSol;\n'+s.fragmentShader.replace('#include <map_fragment>',`
    vec2 uvm=vP.xz/${LADO.toFixed(1)}+.5;vec4 m=texture2D(mapaMezcla,uvm);
    vec4 d1=texture2D(detalle,vP.xz*.27),d2=texture2D(detalle,vP.xz*.061+.37);
    vec3 lados=abs(vN);lados/=lados.x+lados.z+.001;
    // roca: grano y capas horizontales; musgo donde hay repisas
    float r=mix(texture2D(detalle,vP.xy*.19).b,texture2D(detalle,vP.zy*.19).b,lados.x);
    float capas=mix(texture2D(detalle,vec2(vP.x*.045,vP.y*.3)).b,texture2D(detalle,vec2(vP.z*.045,vP.y*.3)).b,lados.x);
    r=clamp((mix(r,capas,.55)-.5)*1.7+.52,0.,1.);
    // En las cuestas, la hierba y la tierra se miran de lado: así no salen estiradas
    float emp=smoothstep(.86,.62,normalize(vN).y);
    if(emp>.01){d1=mix(d1,mix(texture2D(detalle,vP.xy*.27),texture2D(detalle,vP.zy*.27),lados.x),emp);d2=mix(d2,mix(texture2D(detalle,vP.xy*.061+.37),texture2D(detalle,vP.zy*.061+.37),lados.x),emp);}
    float tie=smoothstep(.25,.75,m.r+(d1.g-.5)*.5),k=mix(mix(d1.r,d1.g,tie),r,m.g);
    // de cerca: grano fino con relieve, según de dónde viene el sol
    float cer=exp(-length(vViewPosition)*.11);
    if(cer>.04){
     vec2 u3=vP.xz*1.3+.13;vec4 a3=texture2D(detalle,u3),b3=texture2D(detalle,u3+haciaSol.xz*.02),c3=texture2D(detalle,vP.xz*3.7);
     float h3=mix(a3.r,a3.g,tie),s3=mix(b3.r,b3.g,tie);
     k+=cer*((h3-.5)*.42+(mix(c3.r,c3.g,tie)-.5)*.2+(h3-s3)*1.2)*(1.-.7*m.g);
    }
    // De lejos: manchas de matorral y claros, donde ya no se dibujan ni la hierba ni las plantas pequeñas
    float lej=smoothstep(12.,34.,length(vViewPosition));vec3 sue=texture2D(mapaColor,uvm).rgb;
    if(lej>.01){
     vec2 pl=mix(vP.xz,mix(vP.xy,vP.zy,step(.5,lados.x)),step(.5,emp));vec4 g1=texture2D(detalle,pl*.115),g2=texture2D(detalle,pl*.31+.2);
     float mata=smoothstep(.42,.62,g1.r*.62+g2.r*.38+(d2.a-.5)*.35)*(1.-tie)*(1.-m.g*.75);
     k+=lej*((g1.r-.5)*.5+(g2.r-.5)*.45)*(1.-.5*tie);
     sue=mix(sue,sue*vec3(.5,.66,.42)+vec3(.0,.012,.0),mata*lej*.75);sue=mix(sue,sue*vec3(1.12,1.1,.8),(1.-mata)*lej*(1.-tie)*(1.-m.g)*.6);
    }
    diffuseColor.rgb=sue*(.58+.84*max(k,0.))*mix(.8+.4*d2.a,1.,m.g*.8);
    diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.10,.17,.05)*(.6+.8*d1.r),m.g*smoothstep(.5,.72,d1.a*.45+capas*.35+vN.y*.35)*.75);`)
  };
  const tr=20;
  for(let cj=0;cj<N;cj+=tr)for(let ci=0;ci<N;ci+=tr){
   const p=new Float32Array((tr+1)**2*3),n=new Float32Array(p.length),ix=[];
   for(let j=0;j<=tr;j++)for(let i=0;i<=tr;i++){
    const gi=ci+i,gj=cj+j,k=(j*(tr+1)+i)*3,h=(a,b)=>H[clamp(gj+b,0,N)*V+clamp(gi+a,0,N)];
    p[k]=gi*PASO-LADO/2;p[k+1]=h(0,0);p[k+2]=gj*PASO-LADO/2;
    const nx=h(-1,0)-h(1,0),nz=h(0,-1)-h(0,1),l=Math.hypot(nx,2*PASO,nz);n[k]=nx/l;n[k+1]=2*PASO/l;n[k+2]=nz/l;
    if(i<tr&&j<tr){const a=j*(tr+1)+i;ix.push(a,a+tr+1,a+1,a+1,a+tr+1,a+tr+2)}
   }
   const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(p,3));g.setAttribute('normal',new T.BufferAttribute(n,3));g.setIndex(ix);
   const o=mesh(g,mat,grupo);o.receiveShadow=true;o.renderOrder=2;let tope=-9;for(let k=1;k<p.length;k+=3)tope=Math.max(tope,p[k]);
   trozos.push({malla:o,x:(ci+tr/2)*PASO-LADO/2,z:(cj+tr/2)*PASO-LADO/2,r:tr*PASO*.708,tope})
  }
 }
 return {LADO,N,PASO,RADIO,SUBE,PENDIENTE,LUGARES,CAMINOS,azar,ruido,fbm,altura,gradiente,suelo,solido,cerca,contacto,dCamino,dRio,rioX,eLaguna,pinta,construye,CRATER,abreCrater,trozos,detalle,alturas,mapaColor}
})();

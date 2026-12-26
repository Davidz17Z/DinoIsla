// Terreno del mapa elegido: alturas, agua, colores y por dónde se puede andar. Alturas en metros. La forma de cada mapa está en aventura/mapas/.
const MAPA=(()=>{let id='';try{id=localStorage.getItem(GUARDA_MAPA)}catch{}return MAPAS[id]?.forma?MAPAS[id]:MAPAS['bosque-inicial']})();
const DENTRO=!!MAPA.dentro;   // un sitio cerrado (la cueva): sin cielo ni sol, con su techo y su propia luz calculada
// De noche: lo dice la partida (nota «noche») y se decide al cargar, así no cuesta nada mientras se juega. La luna ocupa el sitio del sol y sus sombras valen
const NOCHE=!DENTRO&&(()=>{try{const q=sessionStorage.getItem('aventura-noche');return q?q==='1':!!JSON.parse(localStorage.getItem('aventura-partida'+(MAPA.id==='bosque-prueba'?'':'-'+MAPA.id)))?.historia?.noche}catch{return false}})();
const vegetacionSol={value:vec(0,1,0)};   // hacia dónde está el sol: lo comparten suelo y plantas (lo pone ambiente.js)
const terreno=(()=>{
 const {LADO,N,LUGARES,CAMINOS,CRATER}=MAPA,PASO=LADO/N,V=N+1,SUBE=.34,PENDIENTE=1.02;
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

 function alSegmento(x,z,a,b){
  const ux=b[0]-a[0],uz=b[1]-a[1],t=clamp(((x-a[0])*ux+(z-a[1])*uz)/(ux*ux+uz*uz));
  return {d:Math.hypot(x-a[0]-ux*t,z-a[1]-uz*t),t}
 }
 const dCamino=quebradas(CAMINOS),forma=MAPA.forma({ruido,fbm,dCamino}),{limite}=forma;
 // Nivel del agua en cada punto de la rejilla: 0 si el mapa solo tiene un nivel; SECO donde no hay agua cerca
 const SECO=-99,W=new Float32Array(V*V);if(forma.nivel)for(let j=0;j<V;j++)for(let i=0;i<V;i++)W[j*V+i]=forma.nivel(i*PASO-LADO/2,j*PASO-LADO/2)??SECO;
 const nivel=(x,z)=>W[clamp(Math.round((z+LADO/2)/PASO),0,N)*V+clamp(Math.round((x+LADO/2)/PASO),0,N)];
 const H=new Float32Array(V*V);
 for(let j=0;j<V;j++)for(let i=0;i<V;i++)H[j*V+i]=forma.altura(i*PASO-LADO/2,j*PASO-LADO/2);
 // Altura exacta de la malla que se ve (mismos triángulos)
 function altura(x,z){
  const gx=clamp((x+LADO/2)/PASO,0,N-.001),gz=clamp((z+LADO/2)/PASO,0,N-.001),i=Math.floor(gx),j=Math.floor(gz),u=gx-i,v=gz-j,k=j*V+i;
  const a=H[k],b=H[k+1],c=H[k+V],d=H[k+V+1];
  return u+v<=1?a+u*(b-a)+v*(c-a):d+(1-u)*(c-d)+(1-v)*(b-d)
 }
 const hondo=(x,z)=>nivel(x,z)-altura(x,z);   // cuánta agua hay encima del suelo (negativo: seco)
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
  let h=altura(x,z);if(sobreAgua)h=Math.max(h,nivel(x,z)+.02);
  for(const s of cerca(x,z)){const c=contacto(s,x,z);if(c.alto!==undefined&&c.d<s.r&&y>=c.alto-SUBE&&!(s.bajo&&y>1e8))h=Math.max(h,c.alto)}
  return h
 }

 // ---- tallar ----
 // El relieve fino de un mapa (forma.talla) se da después de sembrar: así ninguna planta cambia de sitio, solo sube o baja con el suelo.
 // Devuelve cuánto ha subido cada punto, para mover lo que ya estaba puesto
 function esculpe(){
  const D=new Float32Array(V*V);for(let j=0;j<V;j++)for(let i=0;i<V;i++){const k=j*V+i,h=H[k];H[k]=forma.talla(i*PASO-LADO/2,j*PASO-LADO/2,h);D[k]=H[k]-h}
  const sube=(x,z)=>{const a=clamp((x+LADO/2)/PASO,0,N-.001),b=clamp((z+LADO/2)/PASO,0,N-.001),i=a|0,j=b|0,u=a-i,v=b-j,k=j*V+i;return lerp(lerp(D[k],D[k+1],u),lerp(D[k+V],D[k+V+1],u),v)};
  for(const s of new Set([...casillas.values()].flat())){if(s.a){s.altoA+=sube(...s.a);s.altoB+=sube(...s.b)}else{const d=sube(s.x,s.z);for(const q of ['alto','tope','bajo'])if(s[q]!==undefined)s[q]+=d}}
  return sube
 }
 // Quita lo sólido de un sitio (para abrir un claro)
 const despeja=(x,z,r)=>{for(const [k,l] of casillas)casillas.set(k,l.filter(s=>s.a?Math.min(Math.hypot(s.a[0]-x,s.a[1]-z),Math.hypot(s.b[0]-x,s.b[1]-z))>r:Math.hypot(s.x-x,s.z-z)>r))};

 // ---- el cráter ----
 // Donde cae el protagonista. Se hace cuando ya está sembrado el bosque, para no cambiar el sitio de nada más
 const hoyo=d=>d>5.2?0:-.62*(1-smooth(d/2.45))+.3*Math.exp(-(((d-2.95)/.72)**2));
 function abreCrater(){
  for(let j=0;j<V;j++)for(let i=0;i<V;i++)H[j*V+i]+=hoyo(Math.hypot(i*PASO-LADO/2-CRATER.x,j*PASO-LADO/2-CRATER.z));
  for(let i=0;i<H.length;i++)alturas.image.data[i*2]=T.DataUtils.toHalfFloat(H[i]);alturas.needsUpdate=true;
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
  t.anisotropy=Math.min(ANISO,renderer.capabilities.getMaxAnisotropy());t.needsUpdate=true;return t
 })();
 // R, altura del suelo; G, nivel del agua
 const alturas=(()=>{const d=new Uint16Array(V*V*2);for(let i=0;i<H.length;i++){d[i*2]=T.DataUtils.toHalfFloat(H[i]);d[i*2+1]=T.DataUtils.toHalfFloat(W[i])}
  const t=new T.DataTexture(d,V,V,T.RGFormat,T.HalfFloatType);t.magFilter=t.minFilter=T.LinearFilter;t.needsUpdate=true;return t})();
 // ---- las capas del suelo (aventura/recursos/): hierba, hojarasca, tierra, roca, arena y musgo, dibujadas con su relieve. Todas tienen la misma
 // claridad media (.28): el color de cada sitio lo pone el mapa y la capa pone encima el dibujo. Sin esos archivos se usa «detalle», como antes ----
 const capas=(()=>{
  const listo=t=>{t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=Math.min(ANISO,mobile?2:4,renderer.capabilities.getMaxAnisotropy());return {value:t}},C1=comprimida('suelo-color'),C2=C1&&comprimida('suelo-forma');if(C2)return {color:listo(C1),forma:listo(C2)};
  const a=pixelesDe('suelo-color'),b=pixelesDe('suelo-forma');if(!a||!b)return null;const n=a.width,k=a.height/n,q=a.data,f=b.data;
  for(let i=0;i<q.length;i+=4)q[i+3]=f[i+2];   // la altura, con el color
  const hace=(d,srgb)=>{const t=new T.DataArrayTexture(d,n,n,k),nombre=srgb?'suelo-color':'suelo-forma';if(srgb)t.colorSpace=T.SRGBColorSpace;t.format=T.RGBAFormat;t.wrapS=t.wrapT=T.RepeatWrapping;t.magFilter=T.LinearFilter;t.minFilter=T.LinearMipMapLinearFilter;t.generateMipmaps=true;t.anisotropy=Math.min(ANISO,mobile?2:4,renderer.capabilities.getMaxAnisotropy());t.needsUpdate=true;return {value:sueltaDatos(t,nombre)}};
  return {color:hace(q,true),forma:hace(f)}
 })();
 // capaC: color (rgb, 1 = la media) y altura (a); capaN: hacia dónde mira, en los ejes de la textura (x a la derecha, y hacia abajo)
 const CAPAS=`precision highp sampler2DArray;uniform sampler2DArray capasColor,capasForma;
  vec4 capaC(float l,vec2 p){vec4 c=texture(capasColor,vec3(p,l));return vec4(c.rgb*3.571,c.a);}
  vec2 capaN(float l,vec2 p){vec2 n=texture(capasForma,vec3(p,l)).rg*2.-1.;return vec2(n.x,-n.y);}\n`;
 // Viste con una de las capas (3, roca; 2, tierra) un material de piedras repetidas: por tres lados y pegado a cada piedra, aunque ruede
 const viste=(mat,capa,lado=.5)=>{
  if(!capas)return mat;mat.customProgramCacheKey=()=>'viste'+capa+'/'+lado;
  mat.onBeforeCompile=s=>{
   s.uniforms.capasColor=capas.color;s.uniforms.capasForma=capas.forma;s.vertexShader='varying vec3 vQ,vR;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvQ=position*length(instanceMatrix[0].xyz)+vec3(float(gl_InstanceID)*.37);vR=normal;');
   s.fragmentShader='varying vec3 vQ,vR;\n'+CAPAS+s.fragmentShader.replace('#include <map_fragment>',`{vec3 w=pow(abs(normalize(vR)),vec3(4.));w/=w.x+w.y+w.z;vec3 q=vQ/${lado.toFixed(2)};
    vec4 c=capaC(${capa}.,q.zy)*w.x+capaC(${capa}.,q.xz)*w.y+capaC(${capa}.,q.xy)*w.z;diffuseColor.rgb*=c.rgb*(.55+.75*c.a);}`)
  };return mat
 };
 const M=MAPA.M||512,color=new Uint8Array(M*M*4),mezcla=new Uint8Array(M*M*4);
 const hex=h=>[h>>16&255,h>>8&255,h&255],mix3=(a,b,t)=>[lerp(a[0],b[0],t),lerp(a[1],b[1],t),lerp(a[2],b[2],t)];
 const C={hierba:hex(0x6a9440),clara:hex(0x9cb04f),musgo:hex(0x47743d),hojarasca:hex(0x786a3c),tierra:hex(0xa98359),arena:hex(0xb9a679),roca:hex(0x8d8c80),fondo:hex(0x5b6a50),quemado:hex(0x3b3029)};
 let oscuro=null;
 // sombras: [{x,z,r,f}] manchas oscuras al pie de los árboles
 function pinta(sombras){
  const e=M/LADO;oscuro=new Float32Array(M*M).fill(1);
  for(const s of sombras){
   const cx=(s.x+LADO/2)*e,cz=(s.z+LADO/2)*e,r=s.r*e;
   for(let j=Math.max(0,Math.floor(cz-r));j<=Math.min(M-1,cz+r);j++)for(let i=Math.max(0,Math.floor(cx-r));i<=Math.min(M-1,cx+r);i++){
    const d=Math.hypot(i-cx,j-cz)/r;if(d<1)oscuro[j*M+i]*=1-s.f*(1-d*d)**2
   }
  }
  for(let j=0;j<M;j++)for(let i=0;i<M;i++){
   const x=(i+.5)/e-LADO/2,z=(j+.5)/e-LADO/2,k=(j*M+i)*4,h=-hondo(x,z),g=gradiente(x,z,.8),m=Math.hypot(g.x,g.z);
   const n1=fbm(x/13+7,z/13,3),n2=fbm(x/3.1,z/3.1+50,2),o=oscuro[j*M+i];
   if(forma.pinta){forma.pinta(x,z,n2,k,color,mezcla,{n1,sombra:o,cuesta:m,seco:h});continue}
   let c=mix3(C.hierba,C.clara,ramp(n1,.45,.75));c=mix3(c,C.musgo,ramp(n1,.52,.27)*.85);
   c=mix3(c,C.hojarasca,clamp((1-o)*1.5)*ramp(n2,.3,.7));
   const camino=1-ramp(dCamino(x,z)+(n2-.5)*1.15+(n1-.5)*(forma.talla?1.5:0),.42,1.05),claro=forma.pelado(x,z,n2);
   const tierra=Math.max(camino*(h>.05?1:.5),claro),roca=ramp(m+(n2-.5)*.5,.74,1.05)*(1-.72*forma.monte(x,z)*ramp(n1,.2,.42)),orilla=1-ramp(h+(n2-.5)*.3,.16,.62);
   c=mix3(c,C.tierra,tierra);c=mix3(c,C.arena,orilla*.9);c=mix3(c,C.roca,roca);
   const dc=Math.hypot(x-CRATER.x,z-CRATER.z),rayas=dc>8?.5:fbm(Math.atan2(x-CRATER.x,z-CRATER.z)*4+9,dc*.35,2),quema=Math.max(1-ramp(dc+(rayas-.5)*3.4,2.4,4.3),forma.quema?forma.quema(x,z,n2):0);   // tierra removida y quemada, en rayos
   c=mix3(c,mix3(C.quemado,C.tierra,ramp(dc+(n2-.5),1.2,3.2)*.62),quema);
   c=mix3(c,C.fondo,ramp(-h,0,.7));const luz=o*(.9+.2*n2)*(h<.1?.82:1),q3=forma.tinte?.(x,z);
   for(let q=0;q<3;q++)color[k+q]=clamp(c[q]*luz*(q3?q3[q]:1),0,255);
   color[k+3]=255*clamp((1-quema*1.5)*(1-tierra*1.25)*(1-roca*1.3)*(1-orilla*1.5)*(.35+.65*ramp(n2,.2,.5))*(.45+.55*o));   // densidad de hierba
   mezcla[k]=255*Math.max(tierra,quema,orilla*.8);mezcla[k+1]=255*roca;mezcla[k+2]=255*orilla;mezcla[k+3]=255*clamp((1-o)*2.3)*ramp(n2,.22,.55)*(1-ramp(m,.6,.9))
  }
  mapaColor.needsUpdate=mapaMezcla.needsUpdate=true
 }
 // Quita casi todo lo que oscurecen esas manchas: la luz calculada (horno.js) ya trae las sombras de verdad
 function aclara(){for(let k=0;k<M*M;k++){const o=oscuro[k];if(o<1){const f=Math.pow(o,-.8);for(let q=0;q<3;q++)color[k*4+q]=Math.min(255,color[k*4+q]*f)}}mapaColor.needsUpdate=true}
 // qué hay en el suelo: [tierra, roca, orilla], de 0 a 1 (para los pasos)
 const piso=(x,z)=>{const k=(clamp(Math.floor((z/LADO+.5)*M),0,M-1)*M+clamp(Math.floor((x/LADO+.5)*M),0,M-1))*4;return [mezcla[k]/255,mezcla[k+1]/255,mezcla[k+2]/255]};
 const mapa=(d,srgb)=>{const t=new T.DataTexture(d,M,M);if(srgb)t.colorSpace=T.SRGBColorSpace;t.magFilter=T.LinearFilter;t.minFilter=T.LinearMipMapLinearFilter;t.generateMipmaps=true;t.anisotropy=mobile?1:Math.min(ANISO,8);return t};
 const mapaColor=mapa(color,true),mapaMezcla=mapa(mezcla);

 // ---- malla, en 64 trozos para no dibujar lo que queda fuera de la vista ----
 const cesped={value:null};   // la pinta luz.js
 const copas={value:null};   // R: hasta dónde llegan las copas de los árboles (0 a 1 = 0 a 40 m); lo usa el reflejo del agua. La llena vegetacion.js
 const trozos=[];   // {malla,x,z,r,tope}: vegetacion.js esconde los que tapa una loma
 function construye(grupo){
  const mat=new T.MeshLambertMaterial();
  mat.onBeforeCompile=s=>{
   Object.assign(s.uniforms,{mapaColor:{value:mapaColor},mapaMezcla:{value:mapaMezcla},mapaHorno:{value:horno.suelo},detalle:{value:detalle},cesped,lejania,haciaSol:vegetacionSol,...capas&&{capasColor:capas.color,capasForma:capas.forma}});
   s.vertexShader='varying vec3 vP;varying vec3 vN;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvP=position;vN=normal;');
   // calidad baja: cuatro lecturas y nada más (color del sitio, qué hay, el dibujo de la capa que manda y manchas grandes)
   if(LIGERO&&capas){s.fragmentShader='varying vec3 vP;varying vec3 vN;uniform sampler2D mapaColor,mapaMezcla,detalle;\n'+CAPAS+s.fragmentShader.replace('#include <map_fragment>',`
    vec2 uvm=vP.xz/${LADO.toFixed(1)}+.5,p=vN.y>.6?vP.xz:abs(vN.x)>abs(vN.z)?vec2(vP.z,-vP.y):vec2(vP.x,-vP.y);vec4 m=texture2D(mapaMezcla,uvm),d2=texture2D(detalle,p*.061+.37),d3=texture2D(detalle,p*.61);
    vec4 mm=m;m.rga+=(d3.b-.5)*.6;float ca=m.g>.45?3.:m.b>.5?4.:m.r-m.b*.8>.45?2.:${DENTRO?'2.':'m.a>.5?1.:0.'},suave=(1.-mm.r)*(1.-mm.g);vec4 c=capaC(ca,p*.5);
    diffuseColor.rgb=texture2D(mapaColor,uvm).rgb*c.rgb*(.82+.36*d2.a)*mix(vec3(1.),mix(vec3(.86,1.,.9),vec3(1.1,1.02,.86),d2.r),suave);
    diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.105,.165,.045)*c.rgb,${DENTRO?'mm.a*':''}mm.g*smoothstep(.5,.72,d2.a*.55+c.a*.3+vN.y*.3)*.8);`);return}
   s.fragmentShader=(horno.suelo?'#define HORNO\nuniform sampler2D mapaHorno;vec2 luzHorno;\n':'')+'varying vec3 vP;varying vec3 vN;uniform sampler2D mapaColor,mapaMezcla,detalle,cesped;uniform vec3 haciaSol;uniform float lejania;vec3 nSuelo;\n'+(capas?CAPAS:'')+s.fragmentShader.replace('#include <map_fragment>',`
    vec2 uvm=vP.xz/${LADO.toFixed(1)}+.5;vec4 m=texture2D(mapaMezcla,uvm);${horno.suelo?'luzHorno=texture2D(mapaHorno,uvm).rg;':''}
    vec4 d2=texture2D(detalle,vP.xz*.061+.37);
    vec3 lados=abs(vN);lados/=lados.x+lados.z+.001;
    ${capas?`float emp=smoothstep(.86,.62,normalize(vN).y),vd=length(vViewPosition)*lejania,tie=m.r;vec3 dib=vec3(1.);nSuelo=normalize(vN);bool pared=false,deX=false;vec2 mp;
    // Los sitios se funden por la altura del dibujo: la hierba asoma entre las hojas y las piedras salen de la tierra. Se leen solo las dos capas que más pesan
    {vec3 aN=nSuelo;
     // el lado por el que se pinta sale de la cara de verdad, no de la normal suavizada: así no se estira en las paredes
     vec3 cara=abs(normalize(cross(dFdx(vP),dFdy(vP))));deX=cara.x>cara.z;bool deLado=cara.y<.62||emp>.5&&cara.y<.8;vec2 p=deLado?(deX?vec2(vP.z,-vP.y):vec2(vP.x,-vP.y)):vP.xz;pared=deLado;
     mp=p*.8;tie=max(0.,m.r-m.g);
     // de lejos el dibujo ya no se distingue (su media es 1): no se lee
     float le=smoothstep(${mobile?'17.,25.':'26.,36.'},vd);if(le<1.){float w3=m.g,w4=m.b*(1.-m.g),w2=max(0.,m.r-m.b*.8)*(1.-m.g),w1=m.a*max(0.,1.-m.r-m.g),w0=max(0.,1.-w1-w2-w3-w4);${DENTRO?'w2+=w0+w1;w0=w1=0.;':''}
     // las dos que más pesan, sin tabla: elegir de una tabla con un número que cambia en cada punto es lentísimo en las gráficas de móvil
     vec2 A=vec2(0.,w0),B=vec2(1.,w1),N;if(w1>w0){N=A;A=B;B=N;}
     N=vec2(2.,w2);if(N.y>A.y){B=A;A=N;}else if(N.y>B.y)B=N;N=vec2(3.,w3);if(N.y>A.y){B=A;A=N;}else if(N.y>B.y)B=N;N=vec2(4.,w4);if(N.y>A.y){B=A;A=N;}else if(N.y>B.y)B=N;
     int a=int(A.x),b=int(B.x);float wa=A.y,wb=B.y;
     ${mobile?`// móvil: todas las capas al mismo tamaño, relieve solo de la que manda y nada más
     vec2 q=p*.53,na=vec2(0.);vec4 ca=texture(capasColor,vec3(q,float(a)),-.6);ca.rgb*=3.571;tie=a==2||a==4?1.:0.;
     float cerN=smoothstep(14.,5.,vd),t=0.;
     if(wb>.04){vec4 cb=texture(capasColor,vec3(q,float(b)),-.6);cb.rgb*=3.571;t=clamp((wb-wa+.55*(cb.a-ca.a))/.22+.5,0.,1.)*smoothstep(.04,.2,wb);ca=mix(ca,cb,t);tie=mix(tie,b==2||b==4?1.:0.,t);}   // la segunda, solo donde pesa
     if(cerN>0.){na=texture(capasForma,vec3(q,float(a))).rg*2.-1.;na.y=-na.y;na*=1.-t;}dib=ca.rgb;`:`float ea=deLado?2.9:1.8;
     vec4 ca=capaC(float(a),p/ea);vec2 na=vec2(0.);float cerN=smoothstep(24.,7.,vd);if(cerN>0.)na=capaN(float(a),p/ea);
     if(wb>.04){vec4 cb=capaC(float(b),p/ea);float ha=wa+.55*ca.a,hb=wb+.55*cb.a,t=clamp((hb-ha)/.22+.5,0.,1.)*smoothstep(.04,.2,wb);if(cerN>0.)na=mix(na,capaN(float(b),p/ea),t);ca=mix(ca,cb,t);tie=mix(a==2||a==4?1.:0.,b==2||b==4?1.:0.,t);}else tie=a==2||a==4?1.:0.;
     // la misma capa, más grande y girada: rompe la repetición
     vec2 pg=mat2(.8,.6,-.6,.8)*p/(ea*4.3)+.31;float gr=vd>16.?1.:capaC(float(a),pg).g;
     dib=mix(vec3(dot(ca.rgb,vec3(.3,.5,.2))),ca.rgb,.8)*mix(1.,gr,.45*smoothstep(16.,11.,vd));`}
     dib=mix(dib,vec3(1.),le);na*=cerN*(a==3?1.:a==2?.55:.85);nSuelo=normalize(deLado?(deX?aN+vec3(0.,-na.y,na.x):aN+vec3(na.x,-na.y,0.)):aN+vec3(na.x,0.,na.y));}}
    float k=.5;vec4 d1=texture2D(detalle,mp*.34);float capas=.5;if(m.g>.02)capas=mix(texture2D(detalle,vec2(vP.x*.045,vP.y*.3)).b,texture2D(detalle,vec2(vP.z*.045,vP.y*.3)).b,lados.x)${MAPA.grande?';float lj=smoothstep(22.,60.,vd);if(lj>.01){capas=mix(capas,.5,lj);d1=mix(d1,texture2D(detalle,vP.xz*.013+vP.y*.004)*.6+.2,lj);}':''};
    if(emp>.03){d2=mix(d2,mix(texture2D(detalle,vP.xy*.061+.37),texture2D(detalle,vP.zy*.061+.37),lados.x),emp);}`:`    // roca: grano y capas horizontales; musgo donde hay repisas
    float r=.5,capas=.5;if(m.g>.02){r=mix(texture2D(detalle,vP.xy*.19).b,texture2D(detalle,vP.zy*.19).b,lados.x);
    capas=mix(texture2D(detalle,vec2(vP.x*.045,vP.y*.3)).b,texture2D(detalle,vec2(vP.z*.045,vP.y*.3)).b,lados.x);
    r=clamp((mix(r,capas,.55)-.5)*1.7+.52,0.,1.);}
    // En las cuestas, la hierba y la tierra se miran de lado: así no salen estiradas
    float emp=smoothstep(.86,.62,normalize(vN).y);
    vec4 d1=texture2D(detalle,vP.xz*.27);if(emp>.03){d1=mix(d1,mix(texture2D(detalle,vP.xy*.27),texture2D(detalle,vP.zy*.27),lados.x),emp);d2=mix(d2,mix(texture2D(detalle,vP.xy*.061+.37),texture2D(detalle,vP.zy*.061+.37),lados.x),emp);}
    float tie=smoothstep(.25,.75,m.r+(d1.g-.5)*.5);
    // hierba: briznas vistas desde arriba, a dos tamaños para que no se note que se repiten; se van apagando con la distancia
    vec2 pc=mix(vP.xz,mix(vP.xy,vP.zy,step(.5,lados.x)),step(.5,emp));float vd=length(vViewPosition),ce=.5,ce2=.5;if(vd<30.&&tie<.98&&m.g<.98){ce=texture2D(cesped,pc*.62).r;ce2=texture2D(cesped,mat2(.8,.6,-.6,.8)*pc*.235).r;}
    float hie=mix(ce*.62+ce2*.38,.42+(d1.r-.5)*.35,smoothstep(7.,30.,vd)),k=mix(mix(hie+.08,d1.g,tie),r,m.g);
    // de cerca: grano fino con relieve, según de dónde viene el sol
    float cer=exp(-length(vViewPosition)*.11);
    if(cer>.04&&max(tie,m.g)>.03){   // solo tierra y roca: la hierba ya tiene sus briznas
     vec2 u3=vP.xz*1.3+.13;vec4 a3=texture2D(detalle,u3),b3=texture2D(detalle,u3+haciaSol.xz*.02),c3=texture2D(detalle,vP.xz*3.7);
     float h3=mix(a3.r,a3.g,tie),s3=mix(b3.r,b3.g,tie);
     k+=cer*((h3-.5)*.42+(mix(c3.r,c3.g,tie)-.5)*.2+(h3-s3)*1.2)*(1.-.7*m.g)*mix(.22,1.,tie);
    }`}
    // De lejos: manchas de matorral y claros, donde ya no se dibujan ni la hierba ni las plantas pequeñas
    float lej=${DENTRO?'0.':'smoothstep(12.,34.,length(vViewPosition))'};vec3 sue=texture2D(mapaColor,uvm).rgb;
    if(lej>.01){
     vec2 pl=mix(vP.xz,mix(vP.xy,vP.zy,step(.5,lados.x)),step(.5,emp));vec4 g1=texture2D(detalle,pl*.115),g2=texture2D(detalle,pl*.31+.2);
     float mata=smoothstep(.42,.62,g1.r*.62+g2.r*.38+(d2.a-.5)*.35)*(1.-tie)*(1.-m.g*.75);
     k+=lej*((g1.r-.5)*.5+(g2.r-.5)*.45)*(1.-.5*tie);
     sue=mix(sue,sue*vec3(.5,.66,.42)+vec3(.0,.012,.0),mata*lej*.75);sue=mix(sue,sue*vec3(1.12,1.1,.8),(1.-mata)*lej*(1.-tie)*(1.-m.g)*.6);
    }
    diffuseColor.rgb=sue*(.5+1.*max(k,0.))*mix(.8+.4*d2.a,1.,m.g*.8);diffuseColor.rgb*=mix(vec3(1.),mix(vec3(.86,1.,.9),vec3(1.1,1.02,.86),d2.r),(1.-tie)*(1.-m.g));
    ${capas?`float claro=clamp(dot(diffuseColor.rgb,vec3(.3,.6,.1))*7.,.35,1.);diffuseColor.rgb*=dib;{float mu=${DENTRO?'m.a*':''}m.g*smoothstep(.46,.74,d1.a*.5+texture2D(detalle,mp*${MAPA.grande?'.023':'.11'}+.3).a*.22+capas*.14+vN.y*.35);if(mu>.02){vec4 c=capaC(5.,mp);float t=smoothstep(.22,.8,mu+.9*(c.a-.62));diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.105,.165,.045)*claro*c.rgb,t*.88);${mobile?'':`vec2 n=capaN(5.,mp);nSuelo=normalize(mix(nSuelo,normalize(vN)+(!pared?vec3(n.x,0.,n.y):deX?vec3(0.,-n.y,n.x):vec3(n.x,-n.y,0.)),t));`}}}`
     :'diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.10,.17,.05)*(.6+.8*d1.r),m.g*smoothstep(.5,.72,d1.a*.45+capas*.35+vN.y*.35)*.75);'}`)
    .replace('#include <normal_fragment_begin>','#include <normal_fragment_begin>\n'+(capas?'normal=normalize((viewMatrix*vec4(nSuelo,0.)).xyz);':''))
  };
  const tr=MAPA.grande?mobile?56:40:mobile?40:20;   // en el móvil, menos trozos: cada uno es una orden más para el procesador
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
   o.matrixAutoUpdate=false;trozos.push({malla:o,i:ci/tr,j:cj/tr,x:(ci+tr/2)*PASO-LADO/2,z:(cj+tr/2)*PASO-LADO/2,r:tr*PASO*.708,tope})
  }
 }
 const lejania={value:1};   // con menos calidad, el detalle fino se deja de leer antes (vegetacion.js)
 return {...forma,lejania,LADO,N,PASO,SUBE,PENDIENTE,LUGARES,CAMINOS,azar,ruido,fbm,altura,nivel,hondo,SECO,gradiente,limite,suelo,solido,cerca,contacto,dCamino,piso,pinta,aclara,construye,CRATER,abreCrater,esculpe,despeja,trozos,cesped,copas,get semilla(){return sem},set semilla(v){sem=v|0},detalle,alturas,mapaColor,capas,CAPAS,viste}
})();

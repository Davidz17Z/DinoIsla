// Vegetación del bosque: árboles, arbustos, helechos, rocas, troncos caídos y hierba. Todo se genera al cargar, sin archivos. Qué crece y dónde lo dice cada mapa (aventura/mapas/, «siembra»).
// Cada árbol tiene tres versiones de la misma forma: completa, sencilla y, lejos, una imagen plana retratada desde ocho lados. «refresca»
// decide cuál se dibuja, de cerca a lejos, y deja fuera lo que la cámara no ve; de una versión a otra se pasa fundiéndolas, sin salto. «alivia» baja el detalle si el equipo no llega.
const vegetacion=(()=>{
 const {azar,ruido,fbm,altura,gradiente,LADO,N,PASO}=terreno;
 const U={hora:{value:0},jugador:{value:vec()},talla:{value:.6},rivalV:{value:new T.Vector4(0,0,0,0)},haciaSol:vegetacionSol,soplo:{value:0},detalle:{value:terreno.detalle},pasos:{value:new T.Vector4(1,1,1,1)},sobre:{value:0},corteRoca:{value:26},racha:{value:.3},golpe:{value:new T.Vector4(0,0,0,0)},lejania:terreno.lejania};
 const entre=(a,b)=>a+(b-a)*azar(),tono=h=>new T.Color(h),mezclaC=(a,b,t)=>a.clone().lerp(b,clamp(t));

 // ---- calidad: c = hasta dónde llega la malla completa, m = la sencilla; h = matas de hierba por m²; r = radio de la hierba ----
 const preset=gfx.presets[gfx.preset]?gfx.preset:gfx.shadows?gfx.base:'baja';
 const CAL=(mobile?{baja:{c:9,m:17,h:2.5,r:9},media:{c:12,m:24,h:4.5,r:11},alta:{c:16,m:31,h:6.5,r:13},ultra:{c:20,m:38,h:8,r:14}}
  :{baja:{c:13,m:25,h:4,r:14},media:{c:22,m:40,h:9,r:18},alta:{c:34,m:56,h:13,r:21},ultra:{c:62,m:104,h:18,r:30}})[preset];
 const NIVELES=[[1,1],[.78,.65],[.6,.4],[.42,.2]],GUARDA='aventura-detalle';   // [distancias, hierba]
 let nivel=0;try{const g=JSON.parse(localStorage.getItem(GUARDA));if(g?.preset===gfx.preset)nivel=clamp(g.nivel|0,0,3)}catch{}

 // ---- atlas: hojas, rama de pino, helecho y corteza (en grises: el color lo pone cada planta) ----
 const atlas=(()=>{
  const n=1024,q=512,lienzo=document.createElement('canvas');lienzo.width=lienzo.height=n;const c=lienzo.getContext('2d',{willReadFrequently:true});
  const gris=v=>`rgb(${v},${v},${v})`;
  c.lineCap='round';
  // Estos dibujos usan sus propios números al azar; los del bosque se gastan igual que siempre, para que ningún árbol cambie de sitio
  for(let i=0;i<370+3315;i++)azar();
  {const t=comprimida('plantas');if(t){t.anisotropy=Math.min(gfx.aniso,2);return t}}
  let sa=20117;const az=()=>(sa=sa*16807%2147483647)/2147483647,en=(a,b)=>a+(b-a)*az();
  // hojas: ramitas que salen del centro, con hojas pequeñas a los lados; las de debajo, en sombra
  c.save();c.translate(256,256);
  const hoja=(x,y,a,l,v)=>{
   c.save();c.translate(x,y);c.rotate(a);const g=c.createLinearGradient(0,-l*.3,0,l*.3);g.addColorStop(0,gris(Math.min(255,Math.round(v*1.08))));g.addColorStop(.5,gris(Math.round(v*.96)));g.addColorStop(.52,gris(Math.round(v*.84)));g.addColorStop(1,gris(Math.round(v*.76)));
   c.fillStyle=g;c.beginPath();c.moveTo(0,0);c.bezierCurveTo(l*.22,-l*.38,l*.66,-l*.34,l,0);c.bezierCurveTo(l*.66,l*.34,l*.22,l*.38,0,0);c.fill();
   c.strokeStyle=gris(Math.round(v*.7));c.lineWidth=1.8;c.beginPath();c.moveTo(0,0);c.lineTo(l*.9,0);c.stroke();c.restore()};
  for(let i=0;i<96;i++){const a=az()*TAU,r=Math.sqrt(az())*176;hoja(Math.cos(a)*r,Math.sin(a)*r,a+en(-1.1,1.1),en(36,58),Math.round(en(104,150)))}
  for(let i=0;i<13;i++){
   const a=i/13*TAU+en(-.2,.2),l=en(150,205),cu=en(-.5,.5);
   for(let k=1;k<=7;k++){const f=k/7,g=a+cu*f,x=Math.cos(g)*l*f,y=Math.sin(g)*l*f,v=Math.round(lerp(158,250,f)*en(.9,1.02));for(const q of k<7?[-1,1]:[0])hoja(x,y,g+q*en(.6,1.05),en(34,54)*(1-.18*f),v)}
  }
  c.restore();
  // rama de abeto: nace abajo y termina arriba. Ramitas desiguales, cada una cubierta de agujas cortas
  c.save();c.translate(q+256,506);
  const aguja=(x,y,a,l,v,w=2.6)=>{c.strokeStyle=gris(v);c.lineWidth=w;c.beginPath();c.moveTo(x,y);c.lineTo(x+Math.sin(a)*l,y-Math.cos(a)*l);c.stroke()};
  const ramita=(x,y,a,l,claro,curva)=>{
   const n=Math.max(4,Math.round(l/6.5));let px=x,py=y;
   for(let k=0;k<=n;k++){const f=k/n,g=a-curva*f;px+=Math.sin(g)*l/n;py-=Math.cos(g)*l/n;for(const t of [-1,1])aguja(px,py,g+t*en(.55,1),en(11,19)*(1-.3*f),Math.round(lerp(118,248,claro*(.35+.65*f))*en(.88,1.02)));if(k%3===0)aguja(px,py,g+en(-.3,.3),18,Math.round(lerp(150,255,claro)),2.2)}
  };
  for(const capa of [0,1])for(let i=0;i<(capa?11:9);i++){
   const y=-14-i*(capa?39:46)-(capa?0:22),l=(lerp(212,46,(i/(capa?10:8))**.9))*en(.7,1.1)*(capa?1:.8);
   for(const s of [-1,1]){const a=s*en(.8,1.12),m=l*en(.88,1.08);ramita(0,y+en(-6,6),a,m,capa?1:.42,s*en(.1,.42));
    if(capa&&m>90)for(const f of [.45,.7]){const g=a-s*.12;ramita(Math.sin(g)*m*f,y-Math.cos(g)*m*f,a+s*(f>.5?-.62:.5),m*.3,.85,0)}}
  }
  ramita(0,-430,0,58,1,0);
  c.strokeStyle=gris(92);c.lineWidth=7;c.beginPath();c.moveTo(0,0);c.lineTo(0,-430);c.stroke();c.restore();
  // helecho
  c.save();c.translate(256,q+506);
  for(let i=0;i<24;i++){
   const y=-14-i*20,l=205*Math.sin(Math.PI*clamp(.16+.84*(1-i/24)))**.8*(i<3?.7:1)*(1-i/29);
   for(const s of [-1,1]){c.fillStyle=gris(Math.round(entre(165,250)));c.beginPath();c.moveTo(0,y+7);c.quadraticCurveTo(s*l*.55,y-30,s*l,y-34);c.quadraticCurveTo(s*l*.5,y+9,0,y-9);c.fill()}
  }
  c.strokeStyle=gris(150);c.lineWidth=7;c.beginPath();c.moveTo(0,0);c.lineTo(0,-484);c.stroke();c.restore();
  // corteza
  c.fillStyle=gris(168);c.fillRect(q,q,q,q);c.save();c.beginPath();c.rect(q,q,q,q);c.clip();
  for(let i=0;i<620;i++){const x=q+azar()*q,y=q+azar()*q-60,l=entre(40,170);c.strokeStyle=i%3?`rgba(48,44,40,${entre(.1,.4)})`:`rgba(255,250,240,${entre(.06,.24)})`;c.lineWidth=entre(2,8);c.beginPath();c.moveTo(x,y);c.bezierCurveTo(x+entre(-9,9),y+l*.3,x+entre(-9,9),y+l*.7,x+entre(-7,7),y+l);c.stroke()}
  c.restore();
  // Los píxeles transparentes toman un gris medio: así el borde de las hojas no se ve negro de lejos
  const d=c.getImageData(0,0,n,n).data,px=new Uint8Array(d.length);
  for(let i=0;i<d.length;i+=4){const v=d[i+3]<12?178:d[i];px[i]=px[i+1]=px[i+2]=v;px[i+3]=d[i+3]}
  // Con el dibujo grande (aventura/recursos/plantas): hojas, abeto y helecho en gris, y debajo sus siluetas. La corteza de lejos se queda la de aquí
  const g=pixelesDe('plantas');let N2=n,todo=px;
  if(g){
   const l=g.width;N2=l*2;todo=new Uint8Array(N2*N2*4);[[0,0],[l,0],[0,l]].forEach(([x0,y0],i)=>{for(let y=0;y<l;y++)for(let x=0;x<l;x++){const a=((y+i*l)*l+x)*4,b=((y+(i+3)*l)*l+x)*4,k=((y0+y)*N2+x0+x)*4;todo[k]=g.data[a];todo[k+1]=g.data[a+1];todo[k+2]=g.data[a+2];todo[k+3]=g.data[b]}});
   for(let y=0;y<l;y++)for(let x=0;x<l;x++){const a=((q+(y*q/l|0))*n+q+(x*q/l|0))*4,k=((l+y)*N2+l+x)*4;todo[k]=px[a];todo[k+1]=px[a+1];todo[k+2]=px[a+2];todo[k+3]=255}
  }
  const t=new T.DataTexture(todo,N2,N2);t.colorSpace=T.SRGBColorSpace;t.magFilter=T.LinearFilter;t.minFilter=T.LinearMipMapLinearFilter;t.generateMipmaps=true;
  t.anisotropy=Math.min(gfx.aniso,mobile?2:4);t.needsUpdate=true;return sueltaDatos(t,'plantas')
 })();

 // ---- corteza de verdad: placas alargadas con grietas hondas entre ellas, y vetas finas encima. R y G, hacia dónde mira cada punto (relieve);
 // B, altura (1 placa, 0 fondo de la grieta); A, manchas suaves (para el musgo). Se repite sin costuras ----
 const RELIEVE=preset!=='baja';
 const cortezaTex=(()=>{
  {const t=comprimida('corteza');if(t){t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=Math.min(gfx.aniso,2);return t}}
  const pone=(px,n)=>{const t=new T.DataTexture(px,n,n);t.wrapS=t.wrapT=T.RepeatWrapping;t.magFilter=T.LinearFilter;t.minFilter=T.LinearMipMapLinearFilter;t.generateMipmaps=true;t.anisotropy=Math.min(gfx.aniso,mobile?2:8);t.needsUpdate=true;return sueltaDatos(t,'corteza')},g=pixelesDe('corteza');
  const n=mobile?256:512,al=new Float32Array(n*n),man=new Float32Array(n*n),px=new Uint8Array(n*n*4);
  const h=(i,j,k)=>{let t=Math.imul(i*374761393+j*668265263+k*974634533^0x5bf03635,1274126177);t^=t>>>15;t=Math.imul(t,2246822519);return ((t^t>>>13)>>>0)/4294967296};
  const mod=(a,b)=>(a%b+b)%b,val=(x,y,px,py,k)=>{const i=Math.floor(x),j=Math.floor(y),u=smooth(x-i),v=smooth(y-j),i0=mod(i,px),i1=mod(i+1,px),j0=mod(j,py),j1=mod(j+1,py);return lerp(lerp(h(i0,j0,k),h(i1,j0,k),u),lerp(h(i0,j1,k),h(i1,j1,k),u),v)};
  // la del archivo, con las manchas del musgo hechas aquí
  if(g){const n=g.width,d=new Uint8Array(g.data.buffer);for(let y=0;y<n;y++)for(let x=0;x<n;x++){const u=x/n,v=y/n;d[(y*n+x)*4+3]=255*(val(u*4,v*4,4,4,10)*.55+val(u*11,v*11,11,11,11)*.3+val(u*37,v*37,37,37,12)*.15)}return pone(d,n)}
  const CX=11,CY=4;
  for(let y=0;y<n;y++)for(let x=0;x<n;x++){
   const u=x/n,v=y/n,X=u*CX+(val(u*6,v*5,6,5,1)-.5)*.6+(val(u*31,v*23,31,23,2)-.5)*.42,Y=v*CY+(val(u*13,v*5,13,5,3)-.5)*.6,i=Math.floor(X),j=Math.floor(Y);
   let d1=9,d2=9,cual=0;for(let b=-1;b<=1;b++)for(let a=-1;a<=1;a++){const ci=mod(i+a,CX),cj=mod(j+b,CY),dx=i+a+.15+.7*h(ci,cj,4)-X,dy=(j+b+.1+.8*h(ci,cj,5)-Y)*.62,d=Math.sqrt(dx*dx+dy*dy);if(d<d1){d2=d1;d1=d;cual=ci*7+cj}else if(d<d2)d2=d}
   const grieta=smooth(clamp((d2-d1)/.2)),veta=val(u*42,v*7,42,7,6)*.6+val(u*88,v*15,88,15,7)*.4,escama=val(u*20,v*26,20,26,8);
   al[y*n+x]=clamp(grieta*(.6+.2*h(cual,1,9)+.42*(veta-.4)+.26*(escama-.5))+.14*veta);man[y*n+x]=val(u*4,v*4,4,4,10)*.55+val(u*11,v*11,11,11,11)*.3+val(u*37,v*37,37,37,12)*.15
  }
  const F=n/512*5.2;for(let y=0;y<n;y++)for(let x=0;x<n;x++){
   const k=y*n+x,dx=(al[y*n+(x+1)%n]-al[y*n+(x+n-1)%n])*F,dy=(al[(y+1)%n*n+x]-al[(y+n-1)%n*n+x])*F,l=1/Math.hypot(dx,dy,1);px[k*4]=127.5-127*dx*l;px[k*4+1]=127.5-127*dy*l;px[k*4+2]=255*al[k];px[k*4+3]=255*man[k]
  }
  return pone(px,n)
 })();
 U.corteza={value:cortezaTex};

 // ---- materiales ----
 // Lo que se interpone entre la cámara y el personaje se deshace en puntos, para no perderlo de vista.
 // El hueco es un cono, no un tubo: justo lo que tapa y nada más, algo más abierto junto a la cámara, y con el borde limpio (el punteado, solo en el filo)
 const DESPEJA=`
  {vec3 rj=jugador-cameraPosition,ap=vMundo-cameraPosition;float lj=length(rj),lim=(rivalV.w>0.?max(lj,length(rivalV.xyz-cameraPosition)):lj)+talla+1.,la=dot(ap,ap);if(la<lim*lim){rj/=lj;la=sqrt(la);float tj=dot(ap,rj),kj=tj/lj;
  float an=talla*(rivalV.w>0.?1.05*kj+.5*(1.-kj):1.)*clamp((lj-tj)*(rivalV.w>0.?1.6:.6),0.,1.),tapa=an>.12*talla?1.-smoothstep(.84*an,1.1*an,length(ap-rj*tj)):0.;tapa=max(tapa,1.-smoothstep(.45,.8,la));
  if(rivalV.w>0.){vec3 r2=rivalV.xyz-cameraPosition;float l2=length(r2);r2/=l2;float t2=dot(ap,r2),k2=t2/l2,r3=rivalV.w*k2+.55*(1.-k2);if(l2-t2>.5)tapa=max(tapa,1.-smoothstep(.9*r3,1.12*r3,length(ap-r2*t2)));tapa=max(tapa,1.02*(1.-smoothstep(1.7,2.1,la)));}   // en una pelea, tampoco se pierde de vista al rival
  if(tapa>fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))+.004)discard;}}`;   // lo que queda detrás de los dos no puede taparlos: ahí no se calcula
 // Corteza en el árbol: los tubos llevan coordenadas mayores que 2, y el corte de la madera, mayores que 200 (radio en la segunda)
 const MADERA=`
   vec2 gU=dFdx(vMapUv),gV=dFdy(vMapUv);vec4 hj=texture2D(map,vMapUv),kor0=texture2D(corteza,vMapUv),kor=vec4(.5,.5,1.,.5);bool madera=vMapUv.x>1.5;
   if(madera){
    if(vMapUv.y>150.){float rr=vMapUv.y-200.;kor.a=textureGrad(corteza,vec2(vMapUv.x*.3,rr*.4),gU*.3,gV*.3).a;float an=.5+.5*sin(rr*75.+kor.a*5.);diffuseColor.rgb*=mix(.62,1.08,an)*mix(1.05,.72,smoothstep(.0,.06,.05-rr))*(.85+.3*kor.a);}
    else{
     float blanca=smoothstep(.3,.45,vColor.b);
     kor=kor0;
     if(blanca>.5){   // abedul: lisa y blanca, con rayas oscuras de lado y parches negros
      vec4 r2=textureGrad(corteza,vMapUv.yx*vec2(.8,.45),gU.yx*vec2(.8,.45),gV.yx*vec2(.8,.45));float raya=smoothstep(.34,.12,r2.b)*smoothstep(.42,.6,r2.a+.12),parche=smoothstep(.68,.76,kor.a);
      diffuseColor.rgb*=mix(1.02,.17,max(raya*.85,parche*.8))*(.94+.12*kor.b);kor.rg=mix(vec2(.5),kor.rg,.16);
     }else diffuseColor.rgb*=mix(vec3(.3,.26,.23),vec3(1.36,1.31,1.24),kor.b*kor.b*.5+kor.b*.5)*(.66+.68*kor.a);
     // musgo: abajo, en lo que mira hacia arriba y a manchas; llena antes las placas que las grietas
     vec3 nM=normalize((vec4(vNormal,0.)*viewMatrix).xyz);
     float mus=smoothstep(.5,.72,kor.a*.62+.36*exp(-max(0.,vAlto)*1.35)+.3*max(0.,nM.y)+.1*nM.z+.1*kor.b+.05)*(1.-.8*blanca);
     diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.135,.215,.05)*(.6+.95*kor.b),mus*.85);
     diffuseColor.rgb*=mix(.55,1.,smoothstep(-.05,.55,vAlto+vPlano));
    }
   }else{diffuseColor*=hj;diffuseColor.a*=1.+max(0.,.5*log2(max(dot(gU,gU),dot(gV,gV))*${(atlas.image.width**2).toFixed(1)}))*.3;}`;
 // En el móvil, lo primero es la hoja: lo que es hueco se deja enseguida, y la corteza solo se lee en la madera
 const MADERA_=mobile?(t=>{const r=t.replace(',kor0=texture2D(corteza,vMapUv)','').replace('bool madera=vMapUv.x>1.5;','bool madera=vMapUv.x>1.5;if(!madera){diffuseColor*=hj;diffuseColor.a*=1.+max(0.,.5*log2(max(dot(gU,gU),dot(gV,gV))*'+(atlas.image.width**2).toFixed(1)+'))*.3;if(diffuseColor.a<.42)discard;}').replace('kor=kor0;','kor=textureGrad(corteza,vMapUv,gU,gV);').replace(/\}else\{diffuseColor\*=hj;[^}]*\}$/,'}');if(/kor0/.test(r)||r.split('*=hj').length!==2)console.error('vegetacion.js: la corteza del móvil no encaja');return r})(MADERA):MADERA;
 const RUGOSA=RELIEVE?`
   {vec3 pX=dFdx(-vViewPosition),pY=dFdy(-vViewPosition);if(madera&&vMapUv.y<150.){vec3 qa=cross(pY,normal),qb=cross(normal,pX),tg=qa*gU.x+qb*gV.x,bt=qa*gU.y+qb*gV.y;float de=max(dot(tg,tg),dot(bt,bt));
    vec2 nk=(kor.rg*2.-1.)*smoothstep(26.,8.,(length(vViewPosition)*lejania));if(de>0.)normal=normalize((tg*nk.x+bt*nk.y)*inversesqrt(de)+normal*max(.35,sqrt(max(0.,1.-dot(nk,nk)))));}}`:'';
 const NORMAL='vec3 normal=normalize(vNormal);vec3 nonPerturbedNormal=normal;float faceDirection=1.;';
 // Paso de una versión a otra: se reparten los puntos de la pantalla, así que entre las dos siempre hacen un árbol entero. El reparto depende
 // de la distancia al jugador. pasos: hasta dónde llegan la completa y la sencilla, y en cuántos metros se funde cada una
 const PUNTO='fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))';
 const FUNDE=`{float dh=length((modelMatrix*vec4(instanceMatrix[3].xyz,1.)).xz-jugador.xz);
   vFunde=1.-smoothstep(pasos.xy-pasos.zw,pasos.xy,vec2(length(vec2(dh,sobre)),dh));}`;
 const conFundido=(s,paso,vertice=FUNDE)=>{
  if(!paso)return;
  s.vertexShader='uniform vec4 pasos;uniform float sobre,corteRoca;uniform vec3 jugador;varying vec2 vFunde;\n'+s.vertexShader.replace('#include <project_vertex>','#include <project_vertex>\n'+vertice);
  s.fragmentShader='varying vec2 vFunde;\n'+s.fragmentShader.replace('void main() {',`void main() {\n{float pf=${PUNTO};if(${['','pf>=vFunde.x','pf<vFunde.x||pf>=vFunde.y'][paso]})discard;}`)
 };
 const CABEZA='varying vec3 vMundo;uniform vec3 jugador,haciaSol;uniform float talla,hora,lejania;uniform vec4 rivalV;\n';
 // paso: 0, sin fundido; 1, versión completa; 2, sencilla
 const hazFollaje=paso=>{
 const follaje=new T.MeshLambertMaterial({map:atlas,vertexColors:true,side:T.DoubleSide,alphaTest:.42});follaje.customProgramCacheKey=()=>'follaje'+paso;
 follaje.onBeforeCompile=s=>{
  Object.assign(s.uniforms,U);
  s.vertexShader='attribute float viento;varying vec3 vMundo;varying float vHoja,vAlto,vPlano;uniform float hora,racha;uniform vec4 golpe;\n'+s.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
   vHoja=step(.001,viento);vAlto=position.y;vPlano=step(.6,abs(instanceMatrix[1].x)+abs(instanceMatrix[1].z))+step(1.,abs(position.x)*step(position.y,.9));
   {float f=instanceMatrix[3].x*.21+instanceMatrix[3].z*.17;
   transformed.xz+=viento*(vec2(sin(hora*1.1+f),cos(hora*.83+f*1.3))*.07+vec2(sin(hora*2.9+position.y*1.7+position.x*2.+f),cos(hora*2.5+position.z*2.3+f))*(.014+.062*racha))*(.62+1.3*racha);
   if(golpe.w>0.){float gd=distance(instanceMatrix[3].xz,golpe.xy)-golpe.z;transformed.xz+=viento*golpe.w*exp(-gd*gd*.1)*vec2(sin(hora*23.+f*9.+position.y*2.),cos(hora*19.+f*7.+position.y*2.4))*.3;}}`)
   .replace('#include <project_vertex>','#include <project_vertex>\nvMundo=(modelMatrix*instanceMatrix*vec4(transformed,1.)).xyz;');
  s.fragmentShader='varying float vHoja,vAlto,vPlano;uniform sampler2D corteza;\n'+CABEZA+s.fragmentShader
   .replace('#include <map_fragment>',LIGERO?`vec2 gU=dFdx(vMapUv),gV=dFdy(vMapUv);vec4 hj=texture2D(map,vMapUv),kor=texture2D(corteza,vMapUv);   // las dos lecturas sueltas cuestan menos que una con derivadas a mano
   if(vMapUv.x>1.5){float blanca=smoothstep(.3,.45,vColor.b),mus=smoothstep(.5,.72,kor.a*.62+.36*exp(-max(0.,vAlto)*1.35)+.12+.1*kor.b)*(1.-.8*blanca);
    diffuseColor.rgb*=vMapUv.y>150.?vec3(.85):mix(mix(vec3(.3,.26,.23),vec3(1.36,1.31,1.24),kor.b*kor.b*.5+kor.b*.5)*(.66+.68*kor.a),vec3(mix(1.02,.3,smoothstep(.62,.76,kor.a))),step(.5,blanca));
    if(vMapUv.y<150.)diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.135,.215,.05)*(.6+.95*kor.b),mus*.85)*mix(.55,1.,smoothstep(-.05,.55,vAlto+vPlano));
   }else{diffuseColor*=hj;diffuseColor.a*=1.+max(0.,.5*log2(max(dot(gU,gU),dot(gV,gV))*${(atlas.image.width**2).toFixed(1)}))*.3;if(diffuseColor.a<.42)discard;}
`+DESPEJA:mobile?MADERA_+DESPEJA:DESPEJA+`
`+MADERA+``)
   .replace('#include <normal_fragment_begin>',NORMAL+RUGOSA)
   .replace('#include <opaque_fragment>',`outgoingLight+=diffuseColor.rgb*${NOCHE?'vec3(.10,.17,.20)':'vec3(1.,.93,.55)'}*vHoja*vAire.y*(.1+1.15*pow(max(0.,dot(normalize(vMundo-cameraPosition),haciaSol)),5.));
   #include <opaque_fragment>`);
  conFundido(s,paso)
 };return follaje};
 const follaje=hazFollaje(0);follaje.versiones=[hazFollaje(1),hazFollaje(2)];
 const sombraHojas=new T.MeshDepthMaterial({depthPacking:T.RGBADepthPacking,map:atlas,alphaTest:.5,side:T.DoubleSide});
 const L=LIGERO?null:terreno.capas,hazRoca=paso=>{
 const roca=new T.MeshLambertMaterial({vertexColors:true});roca.customProgramCacheKey=()=>'roca'+paso;
 roca.onBeforeCompile=s=>{
  Object.assign(s.uniforms,U,L&&{capasColor:L.color,capasForma:L.forma});
  s.vertexShader='varying vec3 vMundo;varying vec3 vPd;varying vec3 vNd;\n'+s.vertexShader.replace('#include <project_vertex>',`#include <project_vertex>
   vMundo=(modelMatrix*instanceMatrix*vec4(transformed,1.)).xyz;vPd=(instanceMatrix*vec4(transformed,1.)).xyz;vNd=normalize(mat3(instanceMatrix)*objectNormal);`);
  s.fragmentShader='varying vec3 vPd;varying vec3 vNd;uniform sampler2D detalle;float bulto=.5;vec3 nRoca;\n'+(L?terreno.CAPAS:'')+CABEZA+s.fragmentShader.replace('#include <map_fragment>',DESPEJA+`
   vec3 w3=pow(abs(vNd),vec3(3.));w3/=w3.x+w3.y+w3.z;
   float pr=texture2D(detalle,vPd.zy*.37).b*w3.x+texture2D(detalle,vPd.xz*.37).b*w3.y+texture2D(detalle,vPd.xy*.37).b*w3.z;
   ${L&&mobile||LIGERO?'':'pr=pr*.62+.38*(texture2D(detalle,vPd.zy*1.7).g*w3.x+texture2D(detalle,vPd.xz*1.7).g*w3.y+texture2D(detalle,vPd.xy*1.7).g*w3.z);'}
   // grano fino, grietas y manchas de liquen
   vec2 uf=w3.y>.5?vPd.xz:w3.x>.5?vPd.zy:vPd.xy;float fi=.5,lq=.5;${LIGERO?'':'if((length(vViewPosition)*lejania)<20.)'}{${LIGERO?'':'fi=texture2D(detalle,uf*4.3).g;'}lq=texture2D(detalle,uf*.83+.41).a;}
   pr=clamp(pr*.8+.2*fi+.02,0.,1.);bulto=pr;
   ${L&&mobile?`vec3 dib=vec3(0.);vec4 mus=vec4(1.,1.,1.,.5);{vec3 q=vPd*.42;dib=capaC(3.,vec2(q.z,-q.y)).rgb*w3.x+capaC(3.,q.xz).rgb*w3.y+capaC(3.,vec2(q.x,-q.y)).rgb*w3.z;bulto=dot(dib,vec3(.3));pr=mix(.52,pr,.55);}`:L?`vec3 dib=vec3(0.);nRoca=vNd;vec4 mus=vec4(1.,1.,1.,.5);{vec3 q=vPd*.42;float ce=smoothstep(20.,6.,(length(vViewPosition)*lejania)),pe=0.;vec3 nn=vec3(0.);
     // tres lados, y solo se leen los que cuentan
     if((length(vViewPosition)*lejania)>34.)dib=vec3(pe=1.);else{if(w3.x>.12){dib+=capaC(3.,vec2(q.z,-q.y)).rgb*w3.x;pe+=w3.x;if(ce>0.){vec2 n=capaN(3.,vec2(q.z,-q.y));nn+=vec3(0.,-n.y,n.x)*w3.x;}}
     if(w3.y>.12){dib+=capaC(3.,q.xz).rgb*w3.y;pe+=w3.y;if(ce>0.){vec2 n=capaN(3.,q.xz);nn+=vec3(n.x,0.,n.y)*w3.y;}}
     if(w3.z>.12){dib+=capaC(3.,vec2(q.x,-q.y)).rgb*w3.z;pe+=w3.z;if(ce>0.){vec2 n=capaN(3.,vec2(q.x,-q.y));nn+=vec3(n.x,-n.y,0.)*w3.z;}}}
     dib/=pe;pr=mix(.52,pr,.55);if(vNd.y>.05){mus=capaC(5.,vPd.xz*.8);if(ce>0.){vec2 n=capaN(5.,vPd.xz*.8);nn=mix(nn/pe,vec3(n.x,0.,n.y),smoothstep(.42,.72,vNd.y+(texture2D(detalle,vPd.xz*.23).a-.5)*.9));}}nRoca=normalize(vNd+nn*ce*1.1);}`:''}
   float mu=smoothstep(.42,.72,vNd.y+(texture2D(detalle,vPd.xz*.23).a-.5)*.9);
   ${L?'mu=smoothstep(.3,.62,mu+(mus.a-.5)*.45);':''}diffuseColor.rgb*=.42+1.1*pr;${L?'diffuseColor.rgb*=mix(vec3(1.),dib,.95);':''}diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(1.22,1.2,.86)+.02,smoothstep(.62,.7,lq)*.75);
   diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.13,.23,.055)*${L?'mus.rgb*(.8+.4*texture2D(detalle,vPd.xz*.6).r)':'(.6+.9*texture2D(detalle,vPd.xz*.6).r)'},mu*.88);`).replace('#include <normal_fragment_begin>',L&&!mobile?'#include <normal_fragment_begin>\nnormal=normalize((viewMatrix*vec4(nRoca,0.)).xyz);':RELIEVE?`#include <normal_fragment_begin>
   {vec3 pX=dFdx(-vViewPosition),pY=dFdy(-vViewPosition),r1=cross(pY,normal),r2=cross(normal,pX);float dt=dot(pX,r1)*faceDirection,al=.055*smoothstep(22.,5.,(length(vViewPosition)*lejania));vec3 gr=sign(dt)*(dFdx(bulto)*r1+dFdy(bulto)*r2)*al;normal=normalize(abs(dt)*normal-gr);}`:'#include <normal_fragment_begin>');
  conFundido(s,paso,'vFunde=vec2(1.-smoothstep(corteRoca*.82,corteRoca,length((modelMatrix*vec4(instanceMatrix[3].xyz,1.)).xz-jugador.xz)),1.);')
 };return roca};
 const roca=hazRoca(0);roca.versiones=[hazRoca(1),hazRoca(2)];

 // ---- taller de mallas ----
 const CUADRO={hojas:[0,0],pino:[.5,0],helecho:[0,.5],corteza:[.5,.5]};
 function taller(){
  const p=[],n=[],u=[],c=[],w=[],ix=[];
  const punto=(x,y,z,nx,ny,nz,q,a,b,col,v=0)=>{p.push(x,y,z);n.push(nx,ny,nz);u.push(CUADRO[q][0]+.004+a*.492,CUADRO[q][1]+.004+b*.492);c.push(col.r,col.g,col.b);w.push(v);return w.length-1};
  // carta: centro, medio ancho (R), medio alto (A), normal para la luz
  const carta=(o,R,A,nor,q,col,v)=>{const k=w.length;for(const [a,b] of [[-1,1],[1,1],[1,-1],[-1,-1]])punto(o.x+R.x*a+A.x*b,o.y+R.y*a+A.y*b,o.z+R.z*a+A.z*b,nor.x,nor.y,nor.z,q,a*.5+.5,.5-b*.5,col,v);ix.push(k,k+1,k+2,k,k+2,k+3)};
  // tubo de corteza por los puntos {x,y,z,r}. «raiz» ensancha la base en gajos, como las raíces al entrar en la tierra; «fino», cuántos
  // anillos se ponen entre punto y punto (y el tronco deja de ser un cilindro perfecto). Un punto «corte» es la madera cortada
  const tubo=(pts,lados,col,raiz=0,largo=0,fino=1)=>{
   if(fino>1){const q=[];pts.forEach((o,i)=>{if(!i){q.push(o);return}const a=pts[i-1],z=pts[Math.max(0,i-2)],w=pts[Math.min(pts.length-1,i+1)];for(let k=1;k<=fino;k++){const u=k/fino,u2=u*u,u3=u2*u,f=c=>u===1?o[c]:.5*(2*a[c]+(o[c]-z[c])*u+(2*z[c]-5*a[c]+4*o[c]-w[c])*u2+(3*a[c]-z[c]-3*o[c]+w[c])*u3);q.push({x:f('x'),y:f('y'),z:f('z'),r:Math.max(.004,f('r')),col:u>.5?o.col:a.col,corte:o.corte})}});pts=q}
   const eje=vec(),X=vec(),Y=vec(),d=vec(),a1=vec(),a2=vec();let s=0;const base=w.length,gordo=Math.max(...pts.map(o=>o.r)),vueltas=Math.max(1,Math.round(TAU*gordo/.95)),pasoV=TAU*gordo/vueltas,sm=pts[0].x*3.1+pts[0].z*5.3+gordo*17;
   pts.forEach((o,i)=>{
    const a=pts[Math.max(0,i-1)],b=pts[Math.min(pts.length-1,i+1)];eje.set(b.x-a.x,b.y-a.y,b.z-a.z).normalize();
    X.set(Math.abs(eje.x)>.9?0:1,0,Math.abs(eje.x)>.9?1:0);X.addScaledVector(eje,-X.dot(eje)).normalize();Y.crossVectors(eje,X);
    if(i)s+=Math.hypot(o.x-a.x,o.y-a.y,o.z-a.z);
    for(let k=0;k<=lados;k++){
     const t=k%lados/lados*TAU,al=Math.max(0,o.y),g=(raiz?1+raiz*Math.exp(-al/(gordo*1.15))*(.4+.95*Math.max(0,Math.cos(t*5+1+Math.sin(sm)))**1.4):1)*(fino>1?1+.055*Math.sin(2*t+al*1.6+sm)+.04*Math.sin(3*t-al*2.4+sm*2):1),r=o.r*g;
     d.copy(X).multiplyScalar(Math.cos(t)).addScaledVector(Y,Math.sin(t));
     punto(o.x+d.x*r,o.y+d.y*r,o.z+d.z*r,d.x,d.y,d.z,'corteza',0,0,o.col||col);const j=w.length-1;u[j*2]=2+k/lados*vueltas;u[j*2+1]=o.corte?200+o.r:2+s/pasoV
    }
    if(i)for(let k=0;k<lados;k++){const q=base+(i-1)*(lados+1)+k,m=q+lados+1;ix.push(q,q+1,m,q+1,m+1,m)}
   });
   // hacia dónde mira cada punto, según la forma que ha quedado
   if(raiz||fino>1)for(let i=0;i<pts.length;i++)for(let k=0;k<=lados;k++){
    if(pts[i].corte)continue;const q=(i,k)=>(base+i*(lados+1)+(k+lados)%lados)*3,j=(base+i*(lados+1)+k)*3,A=q(i,k-1),B=q(i,k+1),C=q(Math.max(0,i-1),k),D=q(Math.min(pts.length-1,i+1),k);
    a1.set(p[B]-p[A],p[B+1]-p[A+1],p[B+2]-p[A+2]);a2.set(p[D]-p[C],p[D+1]-p[C+1],p[D+2]-p[C+2]);d.crossVectors(a1,a2);if(d.x*n[j]+d.y*n[j+1]+d.z*n[j+2]<0)d.negate();if(d.lengthSq()<1e-12)continue;d.normalize();n[j]=d.x;n[j+1]=d.y;n[j+2]=d.z
   }
  };
  // copa: bolas de hojas {x,y,z,r}
  const copa=(bolas,cartas,tam,oscuro,claro,v=1)=>{
   const m=vec();bolas.forEach(b=>m.add(b));m.multiplyScalar(1/bolas.length);
   const y0=Math.min(...bolas.map(b=>b.y-b.r)),y1=Math.max(...bolas.map(b=>b.y+b.r)),d=vec(),o=vec(),nor=vec(),f=vec(),R=vec(),A=vec();
   for(const b of bolas)for(let i=0;i<cartas;i++){
    const y=1-(i+.5)/cartas*1.72,s=Math.sqrt(Math.max(0,1-y*y)),a=i*2.39996+b.x*3;
    d.set(Math.cos(a)*s+entre(-.18,.18),y+entre(-.12,.12),Math.sin(a)*s+entre(-.18,.18)).normalize();
    o.set(b.x,b.y,b.z).addScaledVector(d,b.r*entre(.7,1));
    nor.copy(o).sub(m).normalize().multiplyScalar(.7).addScaledVector(d,.75);nor.y+=.3;nor.normalize();
    f.set(d.x+entre(-.75,.75),d.y+entre(-.75,.75),d.z+entre(-.75,.75)).normalize();
    R.set(azar()-.5,azar()-.5,azar()-.5).cross(f).normalize();A.crossVectors(f,R);const q=tam*entre(.42,.6);R.multiplyScalar(q);A.multiplyScalar(q);
    const k=.5*clamp(.5+.6*d.y)+.5*ramp(o.y,y0,y1);
    carta(o,R,A,nor,'hojas',mezclaC(oscuro,claro,k*entre(.8,1.15)),v)
   }
  };
  // rama de abeto en dos tramos: la punta cae por su peso y se levanta un poco al final
  const rama=(y,f,l,R,nor,col,v,dobla)=>{const k=w.length;for(let i=0;i<3;i++){const q=i/2,b=-dobla*l*(i===1?.42:.75),m=col.clone().multiplyScalar(lerp(.72,1.12,q));for(const a of [-1,1])punto(f.x*l*q+R.x*a,y+f.y*l*q+b*q+R.y*a,f.z*l*q+R.z*a,nor.x+R.x*a*.25,nor.y,nor.z+R.z*a*.25,'pino',a*.5+.5,q,m,v*q*1.3);if(i)ix.push(k+i*2-2,k+i*2+1,k+i*2-1,k+i*2-2,k+i*2,k+i*2+1)}};
  const fin=()=>{const g=new T.BufferGeometry();for(const [k,a,t] of [['position',p,3],['normal',n,3],['uv',u,2],['color',c,3],['viento',w,1]])g.setAttribute(k,new T.Float32BufferAttribute(a,t));g.setIndex(ix);return g};
  return {carta,tubo,copa,rama,fin}
 }
 // Raíces que asoman alrededor del tronco y se meten en la tierra
 const raices=(t,n,r,l,col,lados=5)=>{for(let i=0;i<n;i++){const a=i/n*TAU+ge(-.3,.3),q=l*ge(.7,1.15),g=ge(-.45,.45),k=r*ge(.8,1.1);t.tubo([{x:Math.cos(a)*r*.7,y:r*1.05,z:Math.sin(a)*r*.7,r:k*.42},{x:Math.cos(a)*r*1.75,y:r*.24,z:Math.sin(a)*r*1.75,r:k*.34},{x:Math.cos(a+g*.5)*q*.72,y:.02,z:Math.sin(a+g*.5)*q*.72,r:k*.2},{x:Math.cos(a+g)*q,y:-.13,z:Math.sin(a+g)*q,r:k*.07}],lados,col)}};
 const FINO=mobile||preset==='baja'?2:3,LADOS=mobile?10:preset==='baja'?10:14;let sg=4099;const gz=()=>(sg=sg*48271%2147483647)/2147483647,ge=(a,b)=>a+(b-a)*gz();   // al azar solo para adornos: no gasta los números del bosque
 const corteza=tono(0x9c8064),cortezaPino=tono(0x94694f),abedul=tono(0xe9e4d6);

 // La versión sencilla recibe la forma de la completa. Aun así saca los mismos números al azar, para que el resto del bosque no cambie de sitio
 function roble(forma){
  const lejos=!!forma,t=taller();let alto=entre(3.4,4.2),dx=entre(-.5,.5),dz=entre(-.5,.5),bolas=[vec(dx*1.2,alto+2.9,dz*1.2)];bolas[0].r=2.25;
  const nb=6,g0=azar()*TAU;
  for(let i=0;i<nb;i++){const a=g0+i/nb*TAU+entre(-.25,.25),r=entre(1.8,2.5),b=vec(dx+Math.cos(a)*r,alto+entre(.5,1.9),dz+Math.sin(a)*r);b.r=entre(1.45,1.95);bolas.push(b)}
  if(lejos)({alto,dx,dz,bolas}=forma);
  t.tubo([{x:0,y:-.4,z:0,r:.36},{x:0,y:.25,z:0,r:.32},{x:dx*.12,y:1,z:dz*.12,r:.28},{x:dx*.6,y:alto*.65,z:dz*.6,r:.235},{x:dx,y:alto+.7,z:dz,r:.15}].filter((o,i)=>!lejos||i!==2),lejos?5:LADOS,corteza,lejos?0:.62,0,lejos?1:FINO);
  if(!lejos)raices(t,5,.33,1.15,corteza);
  for(const b of bolas.slice(1,lejos?5:7))t.tubo([{x:dx*.6,y:alto*.6,z:dz*.6,r:.12},{x:lerp(dx*.7,b.x,.5),y:lerp(alto*.7,b.y,.42),z:lerp(dz*.7,b.z,.5),r:.085},{x:b.x,y:b.y,z:b.z,r:.03}],lejos?3:6,corteza,0,0,lejos||mobile?1:2);
  if(!lejos&&!mobile)for(const b of bolas.slice(1))for(let i=0;i<3;i++){const a=ge(0,TAU),k=ge(.45,.8);t.tubo([{x:lerp(dx*.7,b.x,k),y:lerp(alto*.75,b.y,k),z:lerp(dz*.7,b.z,k),r:.035},{x:b.x+Math.cos(a)*b.r*.7,y:b.y+ge(-.2,.6)*b.r,z:b.z+Math.sin(a)*b.r*.7,r:.01}],3,corteza)}
  t.copa(bolas,lejos?11:mobile||preset==='baja'?30:44,lejos?2.22:1.28,tono(0x2f5a28),tono(0x9fc552));return Object.assign(t.fin(),{forma:{alto,dx,dz,bolas}})
 }
 function pino(forma){
  const lejos=!!forma,t=taller(),alto=11,pisos=mobile?12:15,o=vec(),R=vec(),A=vec(),nor=vec(),f=vec(),osc=tono(0x3d6b4c),cla=tono(0x9cc472),ramas=forma?.ramas||[];
  t.tubo([{x:0,y:-.4,z:0,r:.3},{x:0,y:.25,z:0,r:.26},{x:0,y:1,z:0,r:.23},{x:.05,y:5.5,z:0,r:.13,col:tono(0x5d5340)},{x:0,y:alto-.4,z:0,r:.015,col:tono(0x4d6f42)}].filter((q,i)=>!lejos||i!==2),lejos?5:LADOS,cortezaPino,lejos?0:.55,0,lejos?1:FINO);if(!lejos)raices(t,4,.25,.85,cortezaPino);
  // Relleno: siluetas de pino de arriba abajo, cruzadas y oscuras. Sin ellas, de lejos los pisos de ramas parecen una escalera
  for(let i=0;i<4;i++){
   const a=i/4*PI+.4,an=i%2?1.75:2.05,y0=2.15+.25*(i%2),y1=alto-.1;R.set(Math.cos(a)*an,0,Math.sin(a)*an);A.set(0,(y1-y0)/2,0);
   t.carta(o.set(0,(y0+y1)/2,0),R,A,nor.set(-Math.sin(a)*.35,.8,Math.cos(a)*.35).normalize(),'pino',mezclaC(osc,cla,.16),.35)
  }
  if(lejos)for(let i=0;i<8;i++){azar();for(let j=Math.round(lerp(6,3,i/7))*4;j>0;j--)azar()}   // los números al azar que gastaba antes: el resto del bosque sigue en su sitio
  else for(let i=0;i<pisos;i++){
   const k=i/(pisos-1),y=lerp(2.7,alto-.35,k**.93),l=lerp(2.75,.86,k**.85)*entre(.9,1.08),n=Math.round(lerp(9,4,k)),g=i*1.31;
   for(let j=0;j<n;j++)ramas.push({i,j,k,y,l,n,a:g+j/n*TAU+entre(-.14,.14),cae:lerp(.46,-.24,k)+entre(-.07,.07),claro:.15+.75*k*entre(.7,1.15)+.12*azar()});
   // cada rama, a su altura y con su largo: sin escalones
   for(const r of ramas.slice(-n)){r.y+=ge(-.34,.34)*(1-.6*k);r.l*=ge(.78,1.14);r.dobla=ge(.12,.34)*(1-.5*k)}
  }
  for(const {i,j,k,y,l,n,a,cae,claro,dobla} of ramas){
   f.set(Math.cos(a)*Math.cos(cae),-Math.sin(cae),Math.sin(a)*Math.cos(cae));
   A.copy(f).multiplyScalar(l*.5);o.set(0,y,0).addScaledVector(f,l*.5);nor.set(f.x*.7,.62,f.z*.7).normalize();
   // dos mitades en tejado: la rama tiene volumen vista desde cualquier lado. En la versión sencilla, una sola, inclinada a un lado o al otro
   const lado=vec(-Math.sin(a),0,Math.cos(a)),col=mezclaC(osc,cla,claro);
   for(const s of lejos?[(i+j)%2?.8:-.8]:[-1,1]){R.copy(lado).multiplyScalar(l*(lejos?.45:.4));R.y+=s*l*.17;if(lejos||mobile||preset==='baja')t.carta(o,R,A,nor,'pino',col,.35+.5*k);else t.rama(y,f,l,R,nor,col,.35+.5*k,dobla)}
   // ramas cortas entre medias, más oscuras: tapan el tronco y dan cuerpo, también desde arriba (sin azar(): no cambia el resto del bosque)
   if(!lejos){
    const a2=a+PI/n,c2=cae+.13,l2=l*.72;f.set(Math.cos(a2)*Math.cos(c2),-Math.sin(c2),Math.sin(a2)*Math.cos(c2));
    A.copy(f).multiplyScalar(l2*.5);o.set(0,y+.3*(1-k*.6),0).addScaledVector(f,l2*.5);nor.set(f.x*.6,.7,f.z*.6).normalize();R.set(-Math.sin(a2),0,Math.cos(a2)).multiplyScalar(l2*.56);
    t.carta(o,R,A,nor,'pino',mezclaC(osc,cla,.08+.6*k),.3+.45*k)
   }
  }
  return Object.assign(t.fin(),{forma:{ramas}})
 }
 function abedulAlto(forma){
  const lejos=!!forma,t=taller();let dx=entre(-.7,.7),dz=entre(-.4,.4),bolas=[];
  for(let i=0;i<6;i++){const k=i/5,b=vec(dx*(.5+k*.5)+entre(-.8,.8)*(1-k*.6),4+k*3.6,dz+entre(-.8,.8)*(1-k*.6));b.r=lerp(1.25,.8,k);bolas.push(b)}
  if(lejos)({dx,dz,bolas}=forma);
  t.tubo([0,.25,.9,2.4,4.6,7.4].filter((y,i)=>!lejos||i!==2).map((y,i,l)=>({x:dx*(y/7.4)**1.5,y:i?y:-.4,z:dz*(y/7.4)**1.5,r:lerp(.17,.03,i/(l.length-1)),col:i<1?tono(0x8d857a):abedul})),lejos?5:LADOS-2,abedul,lejos?0:.45,0,lejos?1:FINO);
  t.copa(bolas,lejos?8:mobile||preset==='baja'?22:32,lejos?1.64:.98,tono(0x4f8436),tono(0xbfd968),1.25);return Object.assign(t.fin(),{forma:{dx,dz,bolas}})
 }
 function arbolViejo(){
  const t=taller(),bolas=[],col=tono(0x7f6a55);
  const pts=[{x:0,y:-.8,z:0,r:1.75},{x:0,y:.5,z:0,r:1.55},{x:.1,y:1.9,z:0,r:1.3},{x:.35,y:4.4,z:.2,r:1.12},{x:.1,y:7.2,z:.5,r:.95},{x:-.5,y:10,z:.3,r:.6}];
  t.tubo(pts,mobile?20:30,col,.6,0,mobile?2:4);
  for(let i=0;i<9;i++){
   const a=i/9*TAU+entre(-.2,.2),y=lerp(5.2,9.4,(i*4%9)/9),l=entre(4.4,6.6),e=vec(Math.cos(a)*l,y+entre(2,3.6),Math.sin(a)*l);
   t.tubo([{x:.1,y,z:.3,r:.44},{x:e.x*.42,y:y+.75,z:e.z*.42,r:.33},{x:e.x*.75,y:lerp(y,e.y,.62),z:e.z*.75,r:.2},{x:e.x,y:e.y,z:e.z,r:.07}],8,col,0,0,2);
   const b=e.clone();b.r=entre(2.1,2.9);bolas.push(b)
  }
  for(let i=0;i<5;i++){const a=i/5*TAU,b=vec(Math.cos(a)*2.4-.3,12.4+entre(-.4,1.1),Math.sin(a)*2.4);b.r=2.7;bolas.push(b)}
  // raíces que salen del suelo
  for(let i=0;i<8;i++){const a=i/8*TAU+entre(-.2,.2),l=entre(3,4.6);t.tubo([{x:Math.cos(a)*1.1,y:.9,z:Math.sin(a)*1.1,r:.42},{x:Math.cos(a)*2.1,y:.22,z:Math.sin(a)*2.1,r:.27},{x:Math.cos(a+.15)*l*.8,y:.03,z:Math.sin(a+.15)*l*.8,r:.17},{x:Math.cos(a+.3)*l,y:-.22,z:Math.sin(a+.3)*l,r:.06}],7,col)}
  t.copa(bolas,mobile?44:72,1.75,tono(0x2c5530),tono(0xa9c65a),1.1);return t.fin()
 }
 function arbusto(){const t=taller(),b=[vec(0,.42,0),vec(.48,.32,.12),vec(-.4,.3,.24)];b[0].r=.52;b[1].r=.4;b[2].r=.38;t.copa(b,13,.68,tono(0x35612c),tono(0x8fb94c),.5);return t.fin()}
 function helecho(){
  const t=taller(),R=vec(),A=vec(),o=vec(),nor=vec(),n=8;
  for(let i=0;i<n;i++){
   const a=i/n*TAU+entre(-.25,.25),l=entre(.62,.85),dir=vec(Math.cos(a),0,Math.sin(a)),sube=entre(.5,.75);
   A.copy(dir).multiplyScalar(l*.5);A.y=l*.5*sube;o.copy(A);o.y+=.02;R.set(-dir.z,0,dir.x).multiplyScalar(l*.215);nor.set(dir.x*.35,.9,dir.z*.35).normalize();
   t.carta(o,R,A,nor,'helecho',mezclaC(tono(0x3e6d2c),tono(0x93bd4d),azar()),.4)
  }
  return t.fin()
 }
 function tronco(l,r){   // caído a lo largo de X
  const t=taller(),pts=[];for(let i=0;i<=8;i++)pts.push({x:(i/8-.5)*l,y:Math.sin(i*1.7)*r*.05,z:Math.sin(i*1.1)*r*.09,r:r*(1+.07*Math.sin(i*2.3))*(i%8?1:.94)});
const q=tono(0xc9a274);t.tubo([{...pts[0],r:.01,col:q,corte:1},{...pts[0],col:q,corte:1}],LADOS,q);t.tubo(pts,LADOS,tono(0xa88d6e),0,0,mobile?1:2);t.tubo([{...pts[8],col:q,corte:1},{...pts[8],r:.01,col:q,corte:1}],LADOS,q);return t.fin()
 }
 // piedra: icosaedro deformado; «plana» recorta la parte de arriba para poder subirse
 function piedra(det,sem,sx,sy,sz,plana=9){
  const g=new T.IcosahedronGeometry(1,det),p=g.attributes.position,col=[],v=vec(),w=vec();
  for(let i=0;i<p.count;i++){
   v.fromBufferAttribute(p,i);w.copy(v);
   const k=1+(ruido(v.x*1.5+sem,v.y*1.5+v.z*1.7+sem)-.5)*.62+(ruido(v.x*3.7+sem*2,v.z*3.7-v.y*3)-.5)*.2;
   v.multiplyScalar(k);v.set(v.x*sx,Math.min(v.y*sy,plana+.03*w.x),v.z*sz);p.setXYZ(i,v.x,v.y,v.z);
   const q=.36+.1*w.y+.07*ruido(w.x*4+sem,w.z*4);col.push(q,q*.985,q*.93)
  }
  // Normales suaves: los vértices del icosaedro vienen repetidos en cada cara
  g.computeVertexNormals();const nn=g.attributes.normal,junta=new Map();
  for(let i=0;i<p.count;i++){const k=[p.getX(i),p.getY(i),p.getZ(i)].map(x=>x.toFixed(3)).join();const s=junta.get(k)||vec();s.add(w.fromBufferAttribute(nn,i));junta.set(k,s)}
  for(let i=0;i<p.count;i++){w.copy(junta.get([p.getX(i),p.getY(i),p.getZ(i)].map(x=>x.toFixed(3)).join())).normalize().multiplyScalar(.6).add(v.fromBufferAttribute(nn,i).multiplyScalar(.4)).normalize();nn.setXYZ(i,w.x,w.y,w.z)}
  g.setAttribute('color',new T.Float32BufferAttribute(col,3));return g
 }

 // ---- capas: cada una dibuja de golpe todas sus plantas ----
 const grupo=new T.Group(),capas=[],PO=new T.Object3D();
 function capa(cerca,lejos,mat,{corte=0,arbol=false,sombra=true}){
  const k={cerca,lejos,mat,corte,arbol,sombra,items:[]};capas.push(k);
  k.pon=(x,y,z,giro,esc,tinte,rx=0,rz=0,ey=esc)=>{PO.position.set(x,y,z);PO.rotation.set(rx,giro,rz,'YXZ');PO.scale.set(esc,ey,esc);PO.updateMatrix();k.items.push({x,z,m:PO.matrix.clone(),c:tinte||new T.Color(1,1,1)})};
  return k
 }
 const par=hace=>{const cerca=hace();return capa(cerca,hace(cerca.forma),follaje,{arbol:true})};
 const robles=DENTRO?[]:[0,1,2].map(()=>par(roble)),pinos=DENTRO?[]:[0,1].map(()=>par(pino)),abedules=DENTRO?[]:[0,1].map(()=>par(abedulAlto));   // en un sitio cerrado no hay árboles: ni se hacen
 const viejo=DENTRO?null:capa(arbolViejo(),null,follaje,{corte:1e9}),arbustos=capa(arbusto(),null,follaje,{corte:Math.min(60,CAL.m*1.15)}),helechos=capa(helecho(),null,follaje,{corte:Math.min(40,CAL.c*1.3),sombra:false});
 const troncos=DENTRO?null:capa(tronco(4.2,.34),null,follaje,{corte:80}),puente=DENTRO?null:capa(tronco(13,.52),null,follaje,{corte:1e9});
 const rocas=(DENTRO?[]:[1,2,3]).map(i=>capa(piedra(mobile||preset==='baja'?2:3,i*7.3,1,.8,.9,.6),piedra(1,i*7.3,1,.8,.9,.6),roca,{corte:26})),menhires=(DENTRO?[]:[1,2]).map(i=>capa(piedra(mobile||preset==='baja'?3:4,i*3.9+20,.52,1.55,.36),null,roca,{corte:1e9}));

 // ---- siembra ----
 const sombras=[],hue=(a,b)=>new T.Color().setRGB(entre(a,b),entre(.86,1.08),entre(.75,1.05));
 if(MAPA.semilla)terreno.semilla=MAPA.semilla;   // el mismo bosque en todas las calidades, aunque los modelos sean más finos
 MAPA.siembra({capa,taller,tono,mezclaC,entre,hue,piedra,follaje,roca,U,CAL,preset,robles,pinos,abedules,viejo,arbustos,helechos,troncos,puente,rocas,menhires,sombras,capas});
 if(terreno.talla){const sube=terreno.esculpe();for(const k of capas)for(const o of k.items)o.m.elements[13]+=sube(o.x,o.z);for(const l of MAPA.luces||[])l[1]+=sube(l[0],l[2])}
 // Lo que se añade encima del bosque de siempre: con sus propios números al azar, para no mover nada (naturaleza.js)
 if(MAPA.detalla){const q=terreno.semilla;MAPA.detalla({capa,taller,tono,mezclaC,piedra,follaje,roca,U,CAL,preset,robles,pinos,abedules,viejo,arbustos,helechos,troncos,rocas,sombras,capas});terreno.semilla=q}

 // Lo que se labra al final. No cambia la luz calculada: se cuenta lo que había antes (horno.js)
 const censo=horno.censo=horno.cuenta(capas);if(MAPA.remata){const q=terreno.semilla;MAPA.remata({capa,hazRoca,follaje,capas,helechos,arbustos});terreno.semilla=q}

 // ---- árboles lejanos: cada tipo se retrata desde cuatro lados (del revés, valen para los otros cuatro) y de lejos se dibuja como una sola
 // tarjeta que mira a la cámara, con el retrato del lado por el que se le ve: así es el mismo árbol que aparece al acercarse ----
 const tarjetas=DENTRO?null:(()=>{
  const lista=capas.filter(k=>k.arbol),W=mobile?2048:4096,H=W/2,rt=new T.WebGLRenderTarget(W,H,{samples:4,generateMipmaps:true,minFilter:T.LinearMipMapLinearFilter,magFilter:T.LinearFilter});
  const foto=new T.Scene(),ojo=new T.OrthographicCamera(0,8,4,0,-60,60),tinta=new T.MeshBasicMaterial({map:atlas,vertexColors:true,alphaTest:.42,side:T.DoubleSide});
  lista.forEach((k,i)=>{
   k.cerca.computeBoundingBox();const b=k.cerca.boundingBox,geo=k.cerca.clone(),cc=geo.attributes.color,nr=geo.attributes.normal,pp=geo.attributes.position,ancho=Math.max(-b.min.x,b.max.x,-b.min.z,b.max.z);
   // Se retrata con volumen: la copa clara por arriba, y oscura por dentro y por debajo. El lado del sol lo pone la luz del bosque
   for(let j=0;j<cc.count;j++){
    const alt=clamp((pp.getY(j)-b.min.y)/(b.max.y-b.min.y)),fuera=clamp(Math.hypot(pp.getX(j),pp.getZ(j))/(ancho*.8)),l=(.6+.32*Math.max(0,nr.getY(j)))*(.74+.34*alt)*(.72+.34*fuera)*(pinos.includes(k)?1.4:1.24);   // medido: así la tarjeta tiene la misma luz que el árbol

    cc.setXYZ(j,cc.getX(j)*l,cc.getY(j)*l,cc.getZ(j)*l)
   }
   const uu=geo.attributes.uv,dob=x=>1-Math.abs((x%2+2)%2-1);for(let j=0;j<uu.count;j++)if(uu.getX(j)>1.5)uu.setXY(j,.504+.49*dob(uu.getX(j)),.504+.49*dob(Math.min(uu.getY(j),90)*.35));
   let w=0;for(let j=0;j<pp.count;j++)w=Math.max(w,Math.hypot(pp.getX(j),pp.getZ(j)));
   const y0=b.min.y,y1=b.max.y+.1,u=i%2*4,v=i>>1;
   for(let q=0;q<4;q++){const o=new T.Mesh(geo.clone().rotateY(-q*PI/4),tinta);o.scale.set(.47/w,.96/(y1-y0),1);o.position.set(u+q+.5,v+.02-y0*o.scale.y,0);foto.add(o)}
   const g=new T.BufferGeometry(),p=[],nn=[],uv=[];
   for(const [a,c] of [[-1,0],[1,0],[1,1],[-1,1]]){p.push(a*w,c?y1:y0,0);nn.push(a,c,0);uv.push((u+.5)/8,(v+.02+c*.96)/4)}
   g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('normal',new T.Float32BufferAttribute(nn,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex([0,1,2,0,2,3]);k.tarjeta=g
  });
  const fondo=renderer.getClearColor(new T.Color()),alfa=renderer.getClearAlpha();
  renderer.setClearColor(0,0);renderer.setRenderTarget(rt);renderer.render(foto,ojo);renderer.setRenderTarget(null);renderer.setClearColor(fondo,alfa);tinta.dispose();foto.children.forEach(o=>o.geometry.dispose());
  const m=new T.MeshLambertMaterial({map:rt.texture,alphaTest:.26,side:T.DoubleSide});
  m.onBeforeCompile=s=>{
   Object.assign(s.uniforms,U);
   s.vertexShader='varying vec3 vMundo;varying vec4 vLados;varying float vMez;\n'+s.vertexShader.replace('#include <beginnormal_vertex>',`
    vec3 pie=(modelMatrix*vec4(instanceMatrix[3].xyz,1.)).xyz,alOjo=normalize(cameraPosition-pie),der=normalize(cross(vec3(0.,1.,0.),alOjo)),arr=normalize(mix(vec3(0.,1.,0.),cross(alOjo,der),.5));
    {float lado=atan(dot(alOjo.xz,normalize(instanceMatrix[0].xz)),dot(alOjo.xz,normalize(instanceMatrix[2].xz)))/.7853982+8.,l0=mod(floor(lado),8.),l1=mod(l0+1.,8.);
    vMez=smoothstep(.3,.7,fract(lado));vec2 q=vec2(l0,l1),rev=step(3.5,q);q-=rev*4.;q=(q+normal.x*.47*(1.-2.*rev))/8.;vLados=vec4(uv.x+q.x,uv.y,uv.x+q.y,uv.y);${LIGERO?'if(vMez>.5)vLados.xy=vLados.zw;':''}}
    vec3 objectNormal=normalize(der*normal.x*.75+arr*mix(-.1,.8,normal.y)+alOjo*.36);`)
    .replace('#include <defaultnormal_vertex>','vec3 transformedNormal=(viewMatrix*vec4(objectNormal,0.)).xyz;')
    .replace('#include <project_vertex>',`vMundo=pie+der*position.x*length(instanceMatrix[0].xyz)+arr*position.y*length(instanceMatrix[1].xyz);
    vec4 mvPosition=viewMatrix*vec4(vMundo,1.);gl_Position=projectionMatrix*mvPosition;\n`+FUNDE);
   s.fragmentShader='varying vec3 vMundo;varying vec4 vLados;varying float vMez;uniform vec3 haciaSol;\n'+s.fragmentShader.replace('#include <map_fragment>',`
    {vec2 dx=dFdx(vLados.xy),dy=dFdy(vLados.xy),tx=dx*vec2(${W}.,${H}.),ty=dy*vec2(${W}.,${H}.);
    float pm=fract(52.9829189*fract(dot(gl_FragCoord.yx+17.,vec2(.06711056,.00583715))));vec4 f=${LIGERO?'texture2D(map,vLados.xy)':'textureGrad(map,pm<vMez?vLados.zw:vLados.xy,dx,dy)'};
    diffuseColor.rgb*=f.rgb/max(f.a,.04);diffuseColor.a=f.a*(1.+max(0.,.5*log2(max(dot(tx,tx),dot(ty,ty))))*.25);}`)
    .replace('#include <normal_fragment_begin>',NORMAL)
    .replace('#include <opaque_fragment>',`outgoingLight+=diffuseColor.rgb*${NOCHE?'vec3(.10,.17,.20)':'vec3(1.,.93,.55)'}*(.1+1.15*pow(max(0.,dot(normalize(vMundo-cameraPosition),haciaSol)),5.));
    #include <opaque_fragment>`);
   s.vertexShader='uniform vec4 pasos;uniform float sobre;uniform vec3 jugador;varying vec2 vFunde;\n'+s.vertexShader;
   s.fragmentShader='varying vec2 vFunde;\n'+s.fragmentShader.replace('void main() {',`void main() {\n if(${PUNTO}<vFunde.y)discard;`)
  };
  return m
 })();

 // ---- mallas repetidas ----
 const conSombra=gfx.shadows>0,sombraFina=!mobile&&(preset==='alta'||preset==='ultra'),LADO_SOMBRA=mobile?13:preset==='ultra'?28:21,SOMBRA_FINA=preset==='ultra'?19:9;
 // En un mapa grande, las plantas se guardan por casillas de 32 m: así de un vistazo se descartan todas las de una casilla que no se ve
 const CASILLA=32,casillaDe=q=>Math.floor((q.z+LADO/2)/CASILLA)*1000+Math.floor((q.x+LADO/2)/CASILLA);
 for(const k of capas){
  if(MAPA.grande)k.items.sort((a,b)=>casillaDe(a)-casillaDe(b));k.n=k.items.length;k.mat4=new Float32Array(k.n*16);k.col=new Float32Array(k.n*3);k.items.forEach((q,i)=>{k.mat4.set(q.m.elements,i*16);q.c.toArray(k.col,i*3)});
  const hace=(g,mat,orden)=>{const o=new T.InstancedMesh(g,mat,Math.max(1,k.n));o.frustumCulled=false;o.count=0;o.instanceMatrix.setUsage(T.DynamicDrawUsage);o.setColorAt(0,new T.Color(1,1,1));o.receiveShadow=mat!==tarjetas&&!(mobile&&(mat===follaje||follaje.versiones.includes(mat)));o.renderOrder=orden;o.matrixAutoUpdate=false;grupo.add(o);return o};
  const [mA,mB]=k.lejos?k.mat.versiones:[k.mat];k.a=hace(k.cerca,mA,0);if(k.lejos)k.b=hace(k.lejos,mB,3);if(k.tarjeta)k.t=hace(k.tarjeta,tarjetas,4);
  // Malla que solo existe para el mapa de sombras: así lo que está fuera de la vista también da sombra, y con menos triángulos
  const deSombra=g=>{const o=hace(g,k.mat,0);o.castShadow=true;if(k.mat===follaje)o.customDepthMaterial=sombraHojas;o.cuantas=0;o.onBeforeShadow=()=>{o.count=o.cuantas};o.onAfterShadow=()=>{o.count=0};return o};
  if(k.sombra&&conSombra){k.s=deSombra(!sombraFina&&k.lejos||k.cerca);if(sombraFina&&k.lejos)k.s2=deSombra(k.lejos)}   // s2: la de los que están algo más lejos
 }
 function sube(o,n){
  for(const [at,t] of [[o.instanceMatrix,16],[o.instanceColor,3]]){at.clearUpdateRanges();if(n){at.addUpdateRange(0,n*t);at.needsUpdate=true}}
 }
 // Copia la planta i de la capa k al sitio j de la malla o
 function copia(k,i,o,j,esc=1){
  const m=o.instanceMatrix.array,c=o.instanceColor.array,a=i*16,b=j*16;for(let q=0;q<16;q++)m[b+q]=q<12?k.mat4[a+q]*esc:k.mat4[a+q];
  c[j*3]=k.col[i*3];c[j*3+1]=k.col[i*3+1];c[j*3+2]=k.col[i*3+2]
 }

 // ---- copas vistas desde arriba, para que el agua las refleje ----
 {
  const Q=256,px=new Uint8Array(Q*Q),e=Q/LADO,deLuz=[];
  for(const k of capas)if(k.arbol)for(const q of k.items){
   const M=q.m.elements,ey=Math.hypot(M[4],M[5],M[6]),ex=Math.hypot(M[0],M[1],M[2]);k.cerca.computeBoundingBox();const b=k.cerca.boundingBox,r=Math.max(b.max.x,b.max.z)*ex*.9,h=b.max.y*ey,cx=(q.x+LADO/2)*e,cz=(q.z+LADO/2)*e,R=Math.max(1,r*e);deLuz.push({x:q.x,z:q.z,r,alto:M[13]+h});
   for(let j=Math.max(0,Math.floor(cz-R));j<=Math.min(Q-1,cz+R);j++)for(let i=Math.max(0,Math.floor(cx-R));i<=Math.min(Q-1,cx+R);i++){const d=Math.hypot(i+.5-cx,j+.5-cz)/R;if(d<1){const y=(M[13]+h*(1-.62*d*d))/40*255;if(y>px[j*Q+i])px[j*Q+i]=Math.min(255,y)}}
  }
  const t=new T.DataTexture(px,Q,Q,T.RedFormat);t.unpackAlignment=1;t.magFilter=t.minFilter=T.LinearFilter;t.needsUpdate=true;terreno.copas.value=t
  horno.aplica(capas,luz.traza(deLuz),censo)
 }

 // ---- qué se ve ----
 // Solo se manda dibujar lo que entra en la pantalla y no queda detrás de una loma. La lista se rehace en cuanto la cámara gira unos
 // grados o anda un paso, y lleva justo ese margen: lo que aparece ya estaba puesto, y lo que se deja de mirar desaparece.
 const GIRO=.1,ANDA=.8,SUBE=.5,MUCHOS=65536,orden=new Float64Array(Math.max(4096,...capas.map(k=>k.n))),MIRA=vec(),V={x:1e9,y:1e9,z:1e9,giro:9,ancho:0,alto:0,extra:0,dx:0,dz:1,cos:0,sin:1};
 const raiz2=(a,b,c=0)=>Math.sqrt(a*a+b*b+c*c);   // Math.hypot tarda el doble, y aquí se hacen miles por cuadro
 // ¿Entra en la vista un círculo de radio r? (visto desde arriba)
 function seVe(x,z,r){const a=x-V.x,b=z-V.z;return Math.abs(a*V.dz-b*V.dx)*V.cos-(a*V.dx+b*V.dz)*V.sin<=r+ANDA}
 // Horizonte: en cada dirección, lo que levanta el terreno hasta cada distancia (tangente del ángulo). Los árboles no cuentan: tienen huecos
 const RUMBOS=128,TRAMO=2.5,TRAMOS=38,horizonte=new Float32Array(RUMBOS*TRAMOS);
 function mideHorizonte(){
  for(let s=0;s<RUMBOS;s++){
   const a=(s+.5)/RUMBOS*TAU,sx=Math.sin(a),sz=Math.cos(a);if(sx*V.dx+sz*V.dz<V.cos-.12)continue;
   let m=-9;for(let i=0;i<TRAMOS;i++){const d=(i+1)*TRAMO;m=Math.max(m,(altura(V.x+sx*d,V.z+sz*d)-.35-V.y-SUBE)/d);horizonte[s*TRAMOS+i]=m}
  }
 }
 // ¿Lo tapa entero una loma? Círculo de radio r que llega hasta la altura «tope»
 function tapado(x,z,r,tope){
  if(DENTRO&&CUEVA_.oculto(x,z))return true;
  const dx=x-V.x,dz=z-V.z,d=raiz2(dx,dz),i=Math.min(TRAMOS,Math.floor((d-r-ANDA)/TRAMO))-1;if(i<1)return false;
  const sube=(tope-V.y+SUBE)/(tope>V.y?d-r-ANDA:d+r),a=Math.atan2(dx,dz),e=Math.asin(Math.min(1,(r+ANDA)/d));
  for(let s=Math.floor((a-e)/TAU*RUMBOS),f=Math.floor((a+e)/TAU*RUMBOS);s<=f;s++)if(horizonte[((s%RUMBOS)+RUMBOS)%RUMBOS*TRAMOS+i]<sube)return false;
  return true
 }
 // Sombra de algo de altura h: del pie hacia el lado contrario al sol
 let SX=0,SZ=0;
 function sombraSeVe(x,z,r,h){
  const ox=SX*h*1.2,oz=SZ*h*1.2,q=r+raiz2(ox,oz)/4;return seVe(x+ox*.25,z+oz*.25,q)||seVe(x+ox*.75,z+oz*.75,q)
 }
 // Para personajes y objetos: ¿se le ve a él o a su sombra?
 const enVista=(x,z,r,y,h,sombra)=>(seVe(x,z,r)||sombra&&conSombra&&sombraSeVe(x,z,r,h))&&!tapado(x,z,r,y+h);
 for(const k of capas){   // hasta dónde llega cada planta: radio, altura del pie y de la punta
  k.cerca.computeBoundingBox();const b=k.cerca.boundingBox,ancho=Math.max(-b.min.x,b.max.x,-b.min.z,b.max.z),todo=raiz2(ancho,Math.max(-b.min.y,b.max.y));k.r=new Float32Array(k.n);k.pie=new Float32Array(k.n);k.punta=new Float32Array(k.n);
  for(let i=0;i<k.n;i++){
   const m=i*16,M=k.mat4,ex=raiz2(M[m],M[m+1],M[m+2]),ey=raiz2(M[m+4],M[m+5],M[m+6]),recto=M[m+5]/ey>.985,e=Math.max(ex,ey);
   k.r[i]=recto?ancho*1.08*ex+.1*b.max.y*ey:todo*e;k.pie[i]=M[m+13]+(recto?0:-todo*e);k.punta[i]=M[m+13]+(recto?b.max.y*ey+.3:todo*e)
  }
  // casillas: [primera planta, la de después de la última, x, z, radio]
  k.casillas=[];if(MAPA.grande)for(let i=0;i<k.n;){let j=i,r=0;const c=casillaDe(k.items[i]),x=(c%1000+.5)*CASILLA-LADO/2,z=(Math.floor(c/1000)+.5)*CASILLA-LADO/2;for(;j<k.n&&casillaDe(k.items[j])===c;j++)r=Math.max(r,k.r[j]);k.casillas.push([i,j,x,z,CASILLA*.708+r]);i=j}else k.casillas.push([0,k.n,0,0,1e9]);
 }
 // El detalle automático no cambia de golpe: «suave» va hacia «nivel» en un segundo o poco más
 const ultima={t:-1,giro:0,x:0,z:0,dg:0,da:0};
 let suave=nivel,suaveLista=nivel,relojSuave=0;
 let menos=1;const entreNiveles=q=>{const i=Math.min(NIVELES.length-2,Math.floor(suave));return lerp(NIVELES[i][q],NIVELES[i+1][q],suave-i)*(q?DETALLE.hierba*Math.min(1,menos*1.4):menos*DETALLE.lejos)};
 // Al pelear hay otro cuerpo más, efectos y cámara abierta: en los equipos justos, el bosque cede parte del sitio. Se cambia con la pantalla en negro
 const poda=k=>{if(k!==menos){menos=k;suaveLista=-9}};
 DETALLE.oye(()=>{suaveLista=-9});
 // Hasta dónde llega cada versión, volando a esa altura (desde arriba las tarjetas engañan menos si están más lejos), y en cuántos metros se funde
 const mide=(f,alto)=>{const sobre=Math.max(0,alto-4),C=CAL.c*f,M=CAL.m*f+sobre*.6;return {sobre,C,M,bC:Math.min(3.5,C*.25),bM:Math.min(6,M*.2)}};
 function refresca(fuerza=false){
  cam.getWorldDirection(MIRA);
  const base=-(grupo.parent?.position.y||0),cy=cam.position.y+base,seno=Math.min(1,Math.abs(MIRA.y)),tv=Math.tan(cam.fov*PI/360),giro=Math.atan2(MIRA.x,MIRA.z),ancho=Math.atan2(tv*cam.aspect,Math.sqrt(1-seno*seno)-seno*tv),alto=pos.y;
  const entre2=(a,b)=>Math.abs(Math.atan2(Math.sin(a-b),Math.cos(a-b))),dg=entre2(giro,V.giro);
  // Lo que ha girado y andado la cámara en este cuadro lo hará también en el siguiente: se cuenta con ello, y nada llega tarde al borde
  if(simTime!==ultima.t){ultima.dg=Math.min(.6,entre2(giro,ultima.giro));ultima.da=Math.min(3,raiz2(cam.position.x-ultima.x,cam.position.z-ultima.z));Object.assign(ultima,{t:simTime,giro,x:cam.position.x,z:cam.position.z})}
  // (al dejar de girar, la lista vuelve a quedarse en lo justo)
  if(!fuerza&&V.extra<ultima.dg+.06&&dg+ultima.dg<GIRO&&Math.abs(ancho-V.ancho)<.03&&Math.abs(alto-V.alto)<1&&Math.abs(cy-V.y)<SUBE&&raiz2(cam.position.x-V.x,cam.position.z-V.z)+ultima.da<ANDA)return;
  const a=Math.min(PI,ancho+GIRO+.035+ultima.dg);Object.assign(V,{x:cam.position.x,y:cy,z:cam.position.z,giro,ancho,alto,extra:ultima.dg,dx:Math.sin(giro),dz:Math.cos(giro),cos:Math.cos(a),sin:Math.sin(a)});
  mideHorizonte();if(!DENTRO)for(const t of terreno.trozos)t.malla.visible=!tapado(t.x,t.z,t.r,t.tope);
  if(conSombra&&!(mobile&&horno.listo)){   // en el móvil, la de las plantas ya viene calculada en el suelo (horno.js): solo se dibujan las de los personajes
   // Dan sombra las plantas cuya sombra cae en el cuadro que se calcula alrededor del jugador y a la vista de la cámara
   const L=U.haciaSol.value,l=raiz2(L.x,L.z),rx=L.z/l,rz=-L.x/l;SX=-L.x/L.y;SZ=-L.z/L.y;
   for(const k of capas)if(k.s){
    let n=0,n2=0;if(nivel<2||k.arbol)for(const [i0,i1,cx,cz,cr] of k.casillas)if(raiz2(cx-pos.x,cz-pos.z)<cr+50)for(let i=i0;i<i1;i++){
     const x=k.mat4[i*16+12],z=k.mat4[i*16+14],dx=x-pos.x,dz=z-pos.z;if(Math.abs(dx)>50||Math.abs(dz)>50)continue;
     const h=k.punta[i]-k.pie[i],r=k.r[i],dy=k.pie[i]+h/2-base,R=raiz2(r,h/2)+ANDA+LADO_SOMBRA;
     if(Math.abs(dx*rx+dz*rz)>r+ANDA+LADO_SOMBRA||Math.abs(dy*l-(dx*L.x+dz*L.z)*L.y/l)>R||!sombraSeVe(x,z,r,h))continue;
     if(k.s2&&raiz2(dx+SX*h*.6,dz+SZ*h*.6)>SOMBRA_FINA)copia(k,i,k.s2,n2++);else copia(k,i,k.s,n++)   // según dónde cae la sombra
    }
    k.s.cuantas=n;sube(k.s,n);if(k.s2){k.s2.cuantas=n2;sube(k.s2,n2)}
   }
  }
  // Las listas llevan un margen (el fundido usa la distancia exacta de cada cuadro): junto a cada paso, un árbol está en las dos
  const f=entreNiveles(0),MAR=ANDA+.5,{C,M,bC,bM}=mide(f,alto),lejosDe=mide(f,alto+1),cercaDe=mide(f,alto-1);suaveLista=suave;
  for(const k of capas){
   let n=0,na=0,nb=0,nt=0;
   for(const [i0,i1,cx,cz,cr] of k.casillas)if(cr>1e8||seVe(cx,cz,cr)&&(k.lejos||raiz2(cx-pos.x,cz-pos.z)<k.corte*f+cr))for(let i=i0;i<i1;i++){
    const x=k.mat4[i*16+12],z=k.mat4[i*16+14];if(!seVe(x,z,k.r[i]))continue;
    if(!k.lejos&&raiz2(x-pos.x,z-pos.z)>k.corte*f||tapado(x,z,k.r[i],k.punta[i]))continue;
    orden[n++]=Math.floor(raiz2(x-V.x,z-V.z)*10)*MUCHOS+i
   }
   orden.subarray(0,n).sort();
   for(let j=0;j<n;j++){
    const i=orden[j]%MUCHOS,d=raiz2(k.mat4[i*16+12]-pos.x,k.mat4[i*16+14]-pos.z);
    if(!k.lejos)copia(k,i,k.a,na++,k.corte>1e8?1:1-ramp(d,k.corte*f*.8,k.corte*f)*.98);   // encoge antes de desaparecer
    else if(k.arbol){
     if(raiz2(d,cercaDe.sobre)<C+MAR)copia(k,i,k.a,na++);
     if(raiz2(d,lejosDe.sobre)>C-bC-MAR&&d<lejosDe.M+MAR)copia(k,i,k.b,nb++);
     if(d>cercaDe.M-bM-MAR)copia(k,i,k.t,nt++)
    }else{const c=26*f;if(d<c+MAR)copia(k,i,k.a,na++);if(d>c*.82-MAR)copia(k,i,k.b,nb++)}
   }
   for(const [o,c] of [[k.a,na],[k.b,nb],[k.t,nt]])if(o){o.count=c;o.visible=c>0;sube(o,c)}
  }
  hierba.reparte()
 }

 // ---- hierba: casillas de matas alrededor del jugador; la tarjeta gráfica las coloca sobre el terreno ----
 const hierba=(()=>{
  const HOJAS=mobile?7:8,C=4,R=CAL.r,CERCA=mobile?5.5:6.5,porCasilla=Math.max(12,Math.round(CAL.h*C*C)),MAX=(2*Math.ceil(R/C)+3)**2;
  const matas=Array.from({length:porCasilla},()=>({s:[azar(),azar(),azar(),azar()],hojas:Array.from({length:HOJAS},(_,b)=>({a:b/HOJAS*TAU+entre(-.4,.4),r:entre(.02,.2),g:azar()*TAU,an:entre(.0065,.0125),al:entre(.14,.33),cu:entre(.06,.2)}))}));
  const centro={value:new T.Vector2()},alto={value:0};
  // De cerca, siete u ocho hojas curvas por mata; de lejos, cuatro triángulos más anchos
  function malla(lejos){
   const p=[],dato=[],sem=[],ix=[],pon=(x,y,z,t,q,s)=>{p.push(x,y,z);dato.push(t,q);sem.push(...s)};
   matas.forEach(({s,hojas},i)=>{
    for(const h of lejos?hojas.slice(0,4):hojas){
     const x=Math.cos(h.a)*h.r,z=Math.sin(h.a)*h.r,cx=Math.cos(h.g),cz=Math.sin(h.g),an=h.an*(lejos?2:1),k=p.length/3;
     for(const [t,q] of lejos?[[0,-1],[0,1],[1,0]]:[[0,-1],[0,1],[.55,-.8],[.55,.8],[1,0]])pon(x+cx*an*q-cz*h.cu*t*t,h.al*t,z+cz*an*q+cx*h.cu*t*t,t,0,s);
     if(lejos)ix.push(k,k+1,k+2);else ix.push(k,k+1,k+2,k+1,k+3,k+2,k+2,k+3,k+4)
    }
    if(i%15)return;
    const k=p.length/3,y=.29;for(let j=0;j<10;j++){const a=j/10*TAU,r=j%2?.009:.024;pon(Math.cos(a)*r,y+(j%2?0:.008),Math.sin(a)*r,1,1,s)}   // una flor, con su tallo
    pon(0,y-.003,0,.4,1,s);for(let j=0;j<10;j++)ix.push(k+10,k+(j+1)%10,k+j);
    for(const [x,t] of [[-.005,0],[.005,0],[.003,1],[-.003,1]])pon(x,t*y,0,t,2,s);ix.push(k+11,k+12,k+13,k+11,k+13,k+14)
   });
   const g=new T.InstancedBufferGeometry(),c=new T.InstancedBufferAttribute(new Float32Array(MAX*2),2);c.setUsage(T.DynamicDrawUsage);
   g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('dato',new T.Float32BufferAttribute(dato,2));g.setAttribute('semilla',new T.Float32BufferAttribute(sem,4));g.setAttribute('casilla',c);g.setIndex(ix);g.instanceCount=0;
   const o=new T.Mesh(g,m);o.frustumCulled=false;o.receiveShadow=true;o.renderOrder=1;grupo.add(o);return {o,g,c,total:ix.length,n:0}
  }
  const m=new T.MeshLambertMaterial({side:T.DoubleSide});
  m.onBeforeCompile=q=>{
   Object.assign(q.uniforms,U,{centro,alto,alturas:{value:terreno.alturas},mapaColor:{value:terreno.mapaColor},mapaHorno:{value:horno.suelo}});
   const HO=horno.suelo?'#define HORNO\nvarying vec2 luzHorno;\n':'';q.vertexShader=HO+(HO&&'uniform sampler2D mapaHorno;\n')+`attribute vec2 dato,casilla;attribute vec4 semilla;uniform vec2 centro;uniform sampler2D alturas,mapaColor;uniform float hora,talla,alto,soplo,racha;uniform vec4 golpe;uniform vec3 haciaSol;varying vec3 vCol;\n`+q.vertexShader
    .replace('#include <beginnormal_vertex>',`
     const float R=${R.toFixed(2)};float az=fract(sin(dot(casilla,vec2(12.9898,78.233)))*43758.5453),gz=floor(az*4.)*1.570796,sw=fract(semilla.w+az*7.);
     vec2 w=(casilla+.5+mat2(cos(gz),sin(gz),-sin(gz),cos(gz))*(semilla.xy-.5))*${C.toFixed(1)},rel=w-centro,g=clamp((w/${LADO.toFixed(1)}+.5)*${N.toFixed(1)},0.,${(N-.01).toFixed(2)}),fr=fract(g);
     ivec2 i0=ivec2(floor(g));float a=texelFetch(alturas,i0,0).r,b=texelFetch(alturas,i0+ivec2(1,0),0).r,c=texelFetch(alturas,i0+ivec2(0,1),0).r,d=texelFetch(alturas,i0+ivec2(1,1),0).r;
     float h=fr.x+fr.y<=1.?a+fr.x*(b-a)+fr.y*(c-a):d+(1.-fr.x)*(c-d)+(1.-fr.y)*(b-d);
     vec4 suelo=textureLod(mapaColor,w/${LADO.toFixed(1)}+.5,0.);float dl=length(rel);
     float e=(.62+.75*sw)*smoothstep(.12,.6,suelo.a)*step(fract(sw*7.3+.13),suelo.a*1.25)*(1.-smoothstep(.72*R,.98*R,dl))*(1.-smoothstep(8.,15.,alto))*(dato.y>.5?step(.55,suelo.a):1.);${MAPA.pastoAlto?'\n     float alta=smoothstep(.6,.95,suelo.a);e*=mix(1.,2.3,alta);':''}
     e*=smoothstep(.35,1.4,length(vec3(w.x,h+.15+modelMatrix[3].y,w.y)-cameraPosition));   // que no tape la cámara
     float t=dato.x,co=cos(semilla.z*6.283),si=sin(semilla.z*6.283);vec3 q=position;q.xz=mat2(co,si,-si,co)*q.xz;q*=vec3(1.15,1.,1.15)*e;${MAPA.pastoAlto?'q.xz*=mix(1.,.5,alta);':''}
     float ola=(sin(hora*1.3+w.x*.35+w.y*.22)*.5+.5)*(.45+1.5*racha);
     q.xz+=t*t*e*(vec2(.05,.03)*ola*1.6+vec2(sin(hora*4.1+w.x*3.+sw*9.),cos(hora*3.7+w.y*3.))*.012);
     // se aparta y se aplasta al pasar
     float pisa=(1.-smoothstep(.12,.62*max(.7,talla),dl))*(1.-smoothstep(.5,1.5,alto));q.xz+=normalize(rel+.0001)*pisa*.13*t;q.y*=1.-.62*pisa;
     // aire de quien pasa volando bajo: círculos que se abren
     q.xz+=normalize(rel+.0001)*soplo*exp(-dl*dl*.3)*(1.-smoothstep(.8,4.,alto))*(.13+.05*sin(hora*11.-dl*5.))*t;
     if(golpe.w>0.){vec2 gq=w-golpe.xy;float gd=length(gq)-golpe.z;q.xz+=normalize(gq+.001)*golpe.w*exp(-gd*gd*.8)*.34*t;q.y*=1.-.35*min(1.,golpe.w)*exp(-gd*gd*.8);}
     vec3 objectNormal=normalize(vec3(a-b,${PASO.toFixed(3)},a-c)+vec3(q.x,0.,q.z)*.9);
     ${horno.suelo?`luzHorno=textureLod(mapaHorno,w/${LADO.toFixed(1)}+.5,1.).rg;`:''}
     vCol=suelo.rgb*mix(.5,1.62,t)*(.86+.3*fract(sw*13.7));
     if(dato.y>.5&&dato.y<1.5){float f=fract(sw*91.);vCol=mix(vec3(1.,.78,.2),f<.4?vec3(.95,.93,.88):f<.7?vec3(.98,.83,.25):vec3(.6,.46,.92),smoothstep(.5,.9,t));}
     vec3 lugar=vec3(w.x,h-.01,w.y)+q;
     // a contraluz las puntas dejan pasar el sol, y las rachas de viento se ven correr por el prado
     vCol*=1.+t*(.17*ola-.05+.8*pow(max(0.,dot(normalize(lugar+modelMatrix[3].xyz-cameraPosition),haciaSol)),4.));`)
    .replace('#include <begin_vertex>','vec3 transformed=lugar;');
   q.fragmentShader=HO+'varying vec3 vCol;\n'+q.fragmentShader.replace('#include <map_fragment>','diffuseColor.rgb=vCol;').replace('#include <normal_fragment_begin>',NORMAL)
  };
  const mallas=[malla(false),malla(true)];
  function reparte(){
   const i0=Math.floor((pos.x-R)/C)-1,i1=Math.floor((pos.x+R)/C)+1,j0=Math.floor((pos.z-R)/C)-1,j1=Math.floor((pos.z+R)/C)+1,parte=entreNiveles(1);let n=0;for(const q of mallas)q.n=0;
   if(pos.y<17)for(let i=i0;i<=i1;i++)for(let j=j0;j<=j1;j++){const x=(i+.5)*C,z=(j+.5)*C,d=Math.hypot(x-pos.x,z-pos.z);if(d<R+4&&seVe(x,z,3.2))orden[n++]=Math.floor(d*10)*4096+(i-i0)*64+j-j0}
   orden.subarray(0,n).sort();
   for(let k=0;k<n;k++){const v=orden[k]%4096,q=mallas[orden[k]/40960<CERCA?0:1];if(q.n<MAX)q.c.setXY(q.n++,(v>>6)+i0,(v&63)+j0)}
   for(const q of mallas){q.g.instanceCount=q.n;q.o.visible=q.n>0;q.g.setDrawRange(0,Math.min(q.total,Math.ceil(q.total*parte/3)*3));q.c.needsUpdate=true}
  }
  return {centro,alto,reparte,get matas(){return Math.round((mallas[0].n+mallas[1].n)*porCasilla*entreNiveles(1))}}
 })();
 // El equipo no llega (d = 1) o va sobrado (d = −1). Se recuerda para la próxima vez.
 function alivia(d){
  const n=clamp(nivel+d,0,NIVELES.length-1);if(n===nivel)return false;nivel=n;
  try{localStorage.setItem(GUARDA,JSON.stringify({preset:gfx.preset,nivel}))}catch{}
  return true
 }
 // Un golpe fuerte (0 a 1,2) manda una onda por la hierba y las copas de alrededor
 let tG=9,kG=0;function sacude(x,z,k){if(k<kG*Math.exp(-tG*3))return;tG=0;kG=Math.min(1.2,k);U.golpe.value.set(x,z,0,kG)}
 function actualiza(){
  U.hora.value=simTime%3600;U.racha.value=luz.racha;U.talla.value=Math.max(.6,fichaJugador().altura*.62);U.jugador.value.copy(pos);U.jugador.value.y+=fichaJugador().altura*.6;U.rivalV.value.w=0;if(PELEA.activa){const a=PELEA.yo,r=PELEA.rival;U.talla.value=Math.max(.75,a.alto*.75);U.jugador.value.set(a.p.x,a.p.y+a.alto*.5-bosque.base,a.p.z);U.rivalV.value.set(r.p.x,r.p.y+r.alto*.5-bosque.base,r.p.z,Math.max(.6,r.alto*.6))}
  U.soplo.value=fichaJugador().capacidades.levita?.35+clamp(vel.length()/6)*.9:0;
  hierba.centro.value.set(pos.x,pos.z);hierba.alto.value=pos.y;
  const dt=clamp(simTime-relojSuave,0,.1);relojSuave=simTime;suave+=clamp(nivel-suave,-dt*.8,dt*.8);if(tG<1.6){tG+=dt;U.golpe.value.z=tG*11;U.golpe.value.w=tG<1.6?kG*Math.exp(-tG*2.6):0}
  const f=entreNiveles(0),{C,M,bC,bM,sobre}=mide(f,pos.y);U.pasos.value.set(C,M,bC,bM);U.sobre.value=sobre;U.corteRoca.value=26*f;terreno.lejania.value=(1+(mobile?.2:.75)*suave)*(menos<1?1.7:1);refresca(Math.abs(suave-suaveLista)>.04)
 }
 return {grupo,U,poda,piedra,mata:arbustos.cerca,follaje,actualiza,sacude,refresca,alivia,capas,hierba,enVista,seVe,tapado,LADO_SOMBRA,get nivel(){return nivel}}
})();

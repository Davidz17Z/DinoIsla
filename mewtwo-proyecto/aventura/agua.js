// Agua del río y la laguna. Alrededor del jugador es una simulación de olas de verdad: el agua se aparta, sube, rebota en las orillas
// y se calma sola. Todo está en coordenadas del bosque (el agua en reposo, al nivel que diga el mapa en cada sitio: NV es el de donde está el jugador).
const agua=(()=>{
 const {altura,nivel,LADO,N}=terreno,{SOL,COL,DENSIDAD,hora,grupo}=ambiente;
 // ---- olas: rejilla de n×n casillas de D metros que sigue al jugador ----
 const n=mobile?88:120,D=mobile?.18:.16,L=n*D,PASO=1/60,ORILLA=.1;   // ORILLA: hasta dónde sube el agua por la arena
 const h=new Float32Array(n*n),v=new Float32Array(n*n),espuma=new Float32Array(n*n),moja=new Float32Array(n*n),K=new Float32Array(n*n),borde=new Float32Array(n*n),fondo=new Float32Array(n*n),copiaH=new Float32Array(n*n);
 for(let j=0;j<n;j++)for(let i=0;i<n;i++)borde[j*n+i]=ramp(Math.min(i,j,n-1-i,n-1-j),0,9);   // las olas mueren antes de llegar al borde de la rejilla
 let NV=0;const nivelDe=(x,z)=>MAPA.AGUA?MAPA.AGUA[terreno.zona(x,z)]:0;
 let ox=1e9,oz=1e9,mojadas=0,vida=0,resto=0;
 const datos=new Uint16Array(n*n*2),mapa=new T.DataTexture(datos,n,n,T.RGFormat,T.HalfFloatType);mapa.magFilter=mapa.minFilter=T.LinearFilter;mapa.needsUpdate=true;
 // Paso rápido a números de 16 bits, mirando los bits (todos los valores están entre −1 y 1)
 const bitsH=new Int32Array(h.buffer),bitsE=new Int32Array(espuma.buffer),medio=b=>{const e=b&0x7fffffff;return e<0x38800000?0:b>>16&0x8000|e-0x38000000>>13};

 function centra(x,z,fuerza=false){
  const nx=Math.round(x/D)-n/2,nz=Math.round(z/D)-n/2,dx=nx-ox,dz=nz-oz,nv=nivelDe(x,z);
  if(nv!==NV){NV=nv;fuerza=true;ox=oz=1e9;return centra(x,z,true)}   // otra altura: es otra agua
  if(!fuerza&&Math.abs(dx)<10&&Math.abs(dz)<10)return;
  for(const a of [h,v,espuma,moja,K,fondo]){   // lo que ya se movía sigue en su sitio; el fondo solo se mira en las casillas nuevas
   copiaH.set(a);a.fill(a===moja?-1:0);
   if(Math.abs(dx)<n&&Math.abs(dz)<n)for(let j=Math.max(0,-dz);j<Math.min(n,n-dz);j++){const i0=Math.max(0,-dx),i1=Math.min(n,n-dx);a.set(copiaH.subarray((j+dz)*n+i0+dx,(j+dz)*n+i1+dx),j*n+i0)}
  }
  ox=nx;oz=nz;mojadas=0;
  for(let j=0;j<n;j++)for(let i=0;i<n;i++){
   const k=j*n+i;if(moja[k]>=0){mojadas+=moja[k];continue}
   const wx=(ox+i+.5)*D,wz=(oz+j+.5)*D,hondo=nivel(wx,wz)===NV?NV-altura(wx,wz):-1,w=hondo>-ORILLA?1:0;moja[k]=w;mojadas+=w;
   K[k]=Math.min(.42,9.8*clamp(hondo+.14,.16,.8)*(PASO/D)**2);fondo[k]=-Math.min(.55,Math.max(.02,hondo*.72));   // en lo hondo las olas corren más
   if(!w)h[k]=v[k]=espuma[k]=0
  }
  U.rect.value.set(ox*D,oz*D,L,1/L);malla.position.set(ox*D+L/2,NV,oz*D+L/2)
 }
 function onda(){
  let m=0;const inv=1/PASO;
  for(let j=1;j<n-1;j++)for(let k=j*n+1,f=j*n+n-1;k<f;k++){
   if(!moja[k])continue;const c=h[k];
   const l=moja[k-1]*(h[k-1]-c)+moja[k+1]*(h[k+1]-c)+moja[k-n]*(h[k-n]-c)+moja[k+n]*(h[k+n]-c);
   v[k]=(v[k]+K[k]*inv*l)*.9965;copiaH[k]=c+.007*l
  }
  for(let j=1;j<n-1;j++)for(let k=j*n+1,f=j*n+n-1;k<f;k++){
   if(!moja[k])continue;
   let y=(copiaH[k]+v[k]*PASO)*.999*borde[k];if(y>.7)y=.7;else if(y<fondo[k]){y=fondo[k];if(v[k]<0)v[k]*=.6}h[k]=y;v[k]*=borde[k];
   const a=y<0?-y:y;if(a>m)m=a;
   const b=(v[k]<0?-v[k]:v[k])-.95;espuma[k]=Math.min(1,espuma[k]*.986+(b>0?b*.075:0))
  }
  return m
 }
 function cadaCasilla(x,z,r,fn){
  const i=x/D-ox-.5,j=z/D-oz-.5,q=r/D*2.4;if(i<-q||j<-q||i>n+q||j>n+q)return;
  for(let b=Math.max(1,Math.ceil(j-q));b<=Math.min(n-2,j+q);b++)for(let a=Math.max(1,Math.ceil(i-q));a<=Math.min(n-2,i+q);a++)if(moja[b*n+a]){const dx=(a-i)*D/r,dz=(b-j)*D/r,d=dx*dx+dz*dz;fn(b*n+a,dx,dz,Math.exp(-d),d)}
 }
 const talla=r=>Math.max(r,D*1.5);
 // Golpe: hunde el agua en el centro y la levanta alrededor; no crea ni quita agua. f en m/s
 function golpe(x,z,r,f,blanca=0){r=talla(r);vida=7;cadaCasilla(x,z,r,(k,dx,dz,g,d)=>{v[k]-=f*(1-d)*g;if(blanca)espuma[k]=Math.min(1,espuma[k]+blanca*g)})}
 // Cuerpo que avanza dentro del agua: la amontona delante y deja un hueco detrás. (vx,vz) en m/s
 function aparta(x,z,r,vx,vz,f){r=talla(r);vida=7;cadaCasilla(x,z,r,(k,dx,dz,g)=>{h[k]+=(dx*vx+dz*vz)*g*f*PASO})}

 // ---- gotas ----
 const MAX=mobile?130:280,gotas=Array.from({length:MAX},()=>({x:0,y:0,z:0,vx:0,vy:0,vz:0,t:0,s:0})),gp=new Float32Array(MAX*4);let turno=0;
 const gg=new T.BufferGeometry(),ga=new T.InterleavedBuffer(gp,4).setUsage(T.DynamicDrawUsage);gg.setAttribute('position',new T.InterleavedBufferAttribute(ga,3,0));gg.setAttribute('talla',new T.InterleavedBufferAttribute(ga,1,3));gg.setDrawRange(0,0);
 const nubeGotas=new T.Points(gg,new T.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{alto:{value:500}},
  vertexShader:'uniform float alto;attribute float talla;varying float nube;void main(){nube=smoothstep(.09,.13,talla);vec4 m=modelViewMatrix*vec4(position,1.);gl_PointSize=min(mix(40.,150.,nube),alto*talla/max(.3,-m.z));gl_Position=projectionMatrix*m;}',
  fragmentShader:'varying float nube;const float OSC='+(DENTRO?'.5':NOCHE?'.2':'1.')+';void main(){vec2 p=gl_PointCoord*2.-1.;float r=dot(p,p);if(r>1.)discard;gl_FragColor=vec4(OSC*mix(vec3(.62,.78,.78),vec3(1.),smoothstep(.5,-.6,p.y+p.x*.4)),mix((1.-r*r)*.85,(1.-r)*(1.-r)*.34,nube));\n#include <colorspace_fragment>\n}'}));
 nubeGotas.frustumCulled=false;nubeGotas.renderOrder=4;grupo.add(nubeGotas);
 // Salpica: c gotas en corona, a f m/s; (vx,vz) las arrastra
 function salpica(x,z,r,c,f,vx=0,vz=0,tam=1){
  if(mobile)c=Math.ceil(c*.55);
  for(let i=0;i<c;i++){const q=gotas[turno++%MAX],a=Math.random()*TAU,s=.35+.65*Math.random();q.x=x+Math.cos(a)*r;q.z=z+Math.sin(a)*r;q.y=NV+.02;q.vx=Math.cos(a)*f*.42*s+vx*.5;q.vz=Math.sin(a)*f*.42*s+vz*.5;q.vy=f*(.45+.6*Math.random());q.t=2;q.s=(.012+.022*Math.random())*tam;if(tam>1.1&&i%4===0){q.s=(.07+.07*Math.random())*tam;q.vx*=.55;q.vz*=.55;q.vy*=.75}}
 }
 // Gotas que suelta alguien al sacudirse, a la altura y del bosque
 function sacudida(x,y,z,r,c){for(let i=0;i<c;i++){const q=gotas[turno++%MAX],a=Math.random()*TAU,f=1.1+1.9*Math.random();q.x=x+Math.cos(a)*r*.7;q.z=z+Math.sin(a)*r*.7;q.y=y+(Math.random()-.4)*r;q.vx=Math.cos(a)*f;q.vz=Math.sin(a)*f;q.vy=.4+1.7*Math.random();q.t=1.4;q.s=.007+.012*Math.random()}}
 function mueveGotas(dt){
  let c=0;
  for(const q of gotas){
   if(q.t<=0)continue;q.t-=dt;q.vy-=9.8*dt;const a=Math.exp(-dt*.7);q.vx*=a;q.vz*=a;q.x+=q.vx*dt;q.y+=q.vy*dt;q.z+=q.vz*dt;
   if(q.y<NV&&q.vy<0){const t=altura(q.x,q.z);if(t<NV){q.t=0;if(q.s<.07)golpe(q.x,q.z,.1,.2+q.s*5);continue}if(q.y<t){q.t=0;continue}}else if(q.vy<0&&q.y<altura(q.x,q.z)){q.t=0;continue}
   gp.set([q.x,q.y,q.z,q.s*1.7],c++*4)
  }
  gg.setDrawRange(0,c);if(c)ga.needsUpdate=true;nubeGotas.visible=c>0
 }

 // ---- dibujo: lejos, un plano; en la rejilla, una malla que sube y baja con las olas. Las dos con el mismo color ----
 const U={hora,lejania:terreno.lejania,sol:{value:DENTRO?vec(0,-1,0):SOL},horizonte:{value:COL.horizonte},cenit:{value:COL.cenit},niebla:{value:COL.niebla},bruma:{value:DENSIDAD},cartaDentro:luz.L.luzCarta,...DENTRO&&{luzOjos:luz.L.luzOjos,luzOjosColor:luz.L.luzOjosColor},alturas:{value:terreno.alturas},detalle:{value:terreno.detalle},copas:terreno.copas,mapaColor:{value:terreno.mapaColor},olas:{value:mapa},rect:{value:new T.Vector4(0,0,L,1/L)},viva:{value:0},base:{value:0},caidas:{value:(MAPA.cascadas||[]).map(c=>new T.Vector4(c.x,c.z+2,c.ancho,c.a))}};
 const tinta=cerca=>LIGERO||mobile?tintaLigera(cerca):new T.ShaderMaterial({transparent:true,depthWrite:false,uniforms:U,
  vertexShader:`varying vec3 w;varying vec2 q;varying float niv;uniform float base;uniform sampler2D olas;uniform vec4 rect;
   void main(){vec4 m=modelMatrix*vec4(position,1.);q=m.xz;niv=m.y+base;${cerca?'m.y+=texture2D(olas,(q-rect.xy)*rect.w).r;':''}w=m.xyz;gl_Position=projectionMatrix*viewMatrix*m;}`,
  fragmentShader:`varying vec3 w;varying vec2 q;varying float niv;${DENTRO?'uniform sampler2D cartaDentro;uniform vec4 luzOjos;uniform vec3 luzOjosColor;':''}uniform vec3 sol,horizonte,cenit,niebla;${U.caidas.value.length?`uniform vec4 caidas[${U.caidas.value.length}];`:''}uniform float hora,bruma,viva,lejania;uniform sampler2D alturas,detalle,olas,copas,mapaColor;uniform vec4 rect;
   // Lo que se refleja en la dirección r: se avanza a saltos hasta dar con la orilla, la pared o un árbol (a: cuánto lo tapa)
   vec4 orillas(vec3 r){
    vec4 s=vec4(0.);float t=.8;
    for(int i=0;i<${mobile?7:8};i++){
     vec2 p=q+r.xz*t,u=p/${LADO.toFixed(1)}+.5;float y=niv+max(r.y,.02)*t,su=texture2D(alturas,(u*${N.toFixed(1)}+.5)/${(N+1).toFixed(1)}).r,ar=texture2D(copas,u).r*40.,h=max(su,ar);
     float a=smoothstep(-.05-.05*t,.1+.09*t,h-y)*(1.-s.a);
     if(a>.01){float ho=smoothstep(.0,1.2,h-su);vec3 k=mix(texture2D(mapaColor,u).rgb*.75,vec3(.035,.085,.035)*(.7+.9*texture2D(detalle,vec2(p.x+p.y,y*1.6)*.12).r),ho);s.rgb+=mix(k,niebla,1.-exp(-t*t*bruma*bruma*1.5))*a;s.a+=a;}
     if(s.a>.97)break;t*=1.62;}
    return s;}
   float ola(vec2 p){return texture2D(detalle,p*.085+vec2(hora*.004,-hora*.021)).a+.6*texture2D(detalle,p*.21+vec2(-hora*.013,-hora*.034)).a+.3*texture2D(detalle,p*.55+vec2(hora*.03,-hora*.06)).a;}
   void main(){
    vec2 fondo=texture2D(alturas,(((q/${LADO.toFixed(1)})+.5)*${N.toFixed(1)}+.5)/${(N+1).toFixed(1)}).rg;if(abs(fondo.g-niv)>.6)discard;
    float hondo=niv-fondo.r;
    vec2 cuesta=vec2(0.);float blanca=0.,junta=0.;
    ${cerca?`{vec2 u=(q-rect.xy)*rect.w;float e=${(1/n).toFixed(6)};vec2 c=texture2D(olas,u).rg;
     float a=texture2D(olas,u-vec2(e,0.)).r,b=texture2D(olas,u+vec2(e,0.)).r,f=texture2D(olas,u-vec2(0.,e)).r,g=texture2D(olas,u+vec2(0.,e)).r;
     cuesta=vec2(b-a,g-f)*${(.5/D).toFixed(4)};junta=(4.*c.r-a-b-f-g)*${(1/D).toFixed(4)};hondo+=c.r;blanca=c.g;}`
     :'if(viva>.5){vec2 u=(q-rect.xy)*rect.w;if(u.x>0.&&u.y>0.&&u.x<1.&&u.y<1.)discard;}'}
    if(hondo<-.04)discard;
    vec3 v=cameraPosition-w;float dist=length(v);v/=dist;
    float o=ola(q),ox=ola(q+vec2(.12,0.)),oz=ola(q+vec2(0.,.12));vec3 n=normalize(vec3(vec2(o-ox,o-oz)*.75/(1.+dist*.02)-cuesta*1.7,1.).xzy);
    vec3 r=reflect(-v,n);float fres=.07+.93*pow(1.-max(dot(v,normalize(vec3(n.x*.5,n.y,n.z*.5))),0.),3.);
    vec3 reflejo=mix(vec3(.10,.17,.10),mix(horizonte*vec3(.62,.84,.92),cenit,pow(clamp(r.y,0.,1.),.42))*.95,smoothstep(.1,.46,r.y+(o-.95)*.12));
    vec3 n2=normalize(vec3(n.x*.35,1.,n.z*.35)),r2=reflect(-v,n2);float oc=.11*lejania*lejania;vec4 orl=fres>oc?orillas(normalize(r2)):vec4(0.);if(lejania>1.01)orl*=smoothstep(oc,oc+.09*(lejania-1.),fres);   // mirando hacia abajo casi no hay reflejo: no se busca
    reflejo=mix(mix(horizonte*vec3(.72,.88,.95),cenit,pow(clamp(r2.y,0.,1.),.5)),orl.rgb/max(orl.a,.001)${NOCHE?'*vec3(.10,.15,.22)':''},orl.a);
    vec3 c=mix(vec3(.23,.46,.35),vec3(.015,.135,.155),smoothstep(0.,1.6,hondo))${NOCHE?'*vec3(.10,.15,.24)':''};
    // luz que se junta en el fondo bajo las crestas, y la cara de la ola que da al sol
    float red=1.-abs(texture2D(detalle,q*.33+vec2(hora*.02,-hora*.045)).a+texture2D(detalle,q*.27-vec2(hora*.024,hora*.03)).a-1.)*5.;
    c+=vec3(.5,.62,.42)*${NOCHE?'.12':'1.'}*(max(0.,red)*.16+clamp(junta,0.,1.2)*.34)*exp(-max(hondo,0.)*1.7);
    // cada ola tiene una cara que refleja el cielo y otra que deja ver el fondo oscuro
    vec2 mira=v.xz/(length(v.xz)+.05);float cara=dot(cuesta,mira)*1.5+dot(cuesta,sol.xz)*.8;
    c*=1.-clamp(-cara,0.,.62);
    c=mix(c,reflejo,clamp(fres,0.,1.));c=mix(c,mix(horizonte,cenit,.35)*.92,clamp(cara,0.,.62));
    c+=${NOCHE?'vec3(.42,.55,.72)':'vec3(1.,.86,.6)'}*(pow(max(dot(r,sol),0.),240.)*2.6+pow(max(dot(r,sol),0.),22.)*.16);
    float orla=texture2D(detalle,q*.4+vec2(0.,-hora*.05)).a,fina=texture2D(detalle,q*1.6+cuesta*.2).a;
    float esp=smoothstep(.1,.02,hondo+(orla-.5)*.12)*.5+smoothstep(.72,.86,orla)*smoothstep(.45,.1,hondo)*.35;
    esp=max(esp,smoothstep(.86-blanca*.8,1.2-blanca*.8,fina*.75+orla*.35)*min(1.,blanca*2.4)*.92);
    ${U.caidas.value.length?`for(int i=0;i<${U.caidas.value.length};i++){vec4 k=caidas[i];if(abs(k.w-niv)<.5){float d=length((q-k.xy)/vec2(k.z*.72,k.z*.62));esp=max(esp,smoothstep(1.35,.35,d+(texture2D(detalle,q*.55+vec2(0.,-hora*.16)).a-.5)*1.5)*(.55+.45*fina));}}`:''}
    c=mix(c,${NOCHE?'vec3(.15,.20,.28)':'vec3(.93,.97,.93)'},esp);${DENTRO?`{vec3 lz=texture2D(cartaDentro,q/${LADO.toFixed(1)}+.5).rgb;c*=min(lz*lz*4.*${luz.CLARO}+.02+luzOjosColor*luzOjos.w*.11*pow(max(0.,1.-distance(w,luzOjos.xyz)/12.),2.),vec3(1.3));}`:''}
    c=mix(c,niebla,1.-exp(-dist*dist*bruma*bruma));
    gl_FragColor=vec4(c,smoothstep(-.03,.05,hondo)*max(esp,mix(.42,.95,max(smoothstep(0.,1.1,hondo),fres))));
    #include <colorspace_fragment>
   }`});
// calidad baja y todas las del móvil (ahí el agua entera costaba la mitad de la imagen): la misma agua con un tercio de lecturas. El reflejo de la orilla se mira en un solo punto
 function tintaLigera(cerca){const k=U.caidas.value.length;return new T.ShaderMaterial({transparent:true,depthWrite:false,uniforms:U,
  vertexShader:`varying vec3 w;varying vec2 q;varying float niv;uniform float base;uniform sampler2D olas;uniform vec4 rect;
   void main(){vec4 m=modelMatrix*vec4(position,1.);q=m.xz;niv=m.y+base;${cerca?'m.y+=texture2D(olas,(q-rect.xy)*rect.w).r;':''}w=m.xyz;gl_Position=projectionMatrix*viewMatrix*m;}`,
  fragmentShader:`varying vec3 w;varying vec2 q;varying float niv;${DENTRO?'uniform sampler2D cartaDentro;uniform vec4 luzOjos;uniform vec3 luzOjosColor;':''}uniform vec3 sol,horizonte,cenit,niebla;${k?`uniform vec4 caidas[${k}];`:''}uniform float hora,viva,bruma;uniform sampler2D alturas,detalle,olas,copas;uniform vec4 rect;
   void main(){
    vec2 u=(q-rect.xy)*rect.w;${cerca?'':'if(viva>.5&&u.x>0.&&u.y>0.&&u.x<1.&&u.y<1.)discard;'}
    const float A=${(N/(N+1)).toFixed(6)},B=${(.5/(N+1)).toFixed(6)};vec2 fondo=texture2D(alturas,(q/${LADO.toFixed(1)}+.5)*A+B).rg;float hondo=niv-fondo.r;if(abs(fondo.g-niv)>.6||hondo<-.04)discard;
    vec2 cuesta=vec2(0.);float blanca=0.;
    ${cerca?`{const float e=${(1/n).toFixed(6)};vec2 c=texture2D(olas,u).rg;cuesta=vec2(texture2D(olas,u+vec2(e,0.)).r-c.r,texture2D(olas,u+vec2(0.,e)).r-c.r)*${(1/D).toFixed(4)};hondo+=c.r;blanca=c.g;}`:''}
    vec4 t1=texture2D(detalle,q*.11+vec2(hora*.005,-hora*.025)),t2=texture2D(detalle,q*.37+vec2(-hora*.02,-hora*.045));
    vec3 v=cameraPosition-w;float nie=1.-exp(-dot(v,v)*bruma*bruma);v=normalize(v);vec3 n=normalize(vec3((t1.ra-.5)*.22+(t2.ar-.5)*.13-cuesta*1.7,1.).xzy),r=reflect(-v,n);
    float fr=1.-max(dot(v,vec3(n.x*.5,n.y,n.z*.5)),0.),fres=.07+.93*fr*fr*fr;
    vec3 al=vec3(texture2D(copas,(q+r.xz*3.)/${LADO.toFixed(1)}+.5).r,texture2D(copas,(q+r.xz*9.)/${LADO.toFixed(1)}+.5).r,texture2D(copas,(q+r.xz*22.)/${LADO.toFixed(1)}+.5).r)*40.-niv-max(r.y,.02)*vec3(3.,9.,22.);float tapa=smoothstep(${LIGERO?'-.6,2.2':'-2.5,5.5'},max(al.x,max(al.y,al.z)));
    vec3 reflejo=mix(mix(horizonte*vec3(.72,.88,.95),cenit,sqrt(clamp(r.y,0.,1.))),vec3(.03,.085,.045)*${NOCHE?'vec3(.2,.25,.5)':'1.'}*(.7+.6*t2.r),tapa*.85);
    vec3 c=mix(vec3(.23,.46,.35),vec3(.015,.135,.155),smoothstep(0.,1.6,hondo))${NOCHE?'*vec3(.10,.15,.24)':''};c+=vec3(.5,.62,.42)*${NOCHE?'.12':'1.'}*max(0.,t1.a+t2.a-1.05)*.3*(1.-min(1.,hondo));
    vec2 mira=v.xz;float cara=dot(cuesta,mira)*1.5+dot(cuesta,sol.xz)*.8;c*=1.-clamp(-cara,0.,.62);c=mix(c,reflejo,fres);c=mix(c,mix(horizonte,cenit,.35)*.92,clamp(cara,0.,.62));
    float br=max(dot(r,sol),0.);br*=br;br*=br;br*=br;br*=br;c+=${NOCHE?'vec3(.42,.55,.72)':'vec3(1.,.86,.6)'}*(br*.2+br*br*br*br*br*br*br*br*2.);
    float esp=smoothstep(.1,.02,hondo+(t1.a-.5)*.12)*.5;esp=max(esp,smoothstep(.86-blanca*.8,1.2-blanca*.8,t2.a*.75+t1.a*.35)*min(1.,blanca*2.4)*.92);
    ${k?`for(int i=0;i<${k};i++){vec4 k=caidas[i];if(abs(k.w-niv)<.5){float d=length((q-k.xy)/vec2(k.z*.72,k.z*.62));esp=max(esp,smoothstep(1.35,.35,d+(t2.a-.5)*1.5)*.8);}}`:''}
    c=mix(c,${NOCHE?'vec3(.15,.20,.28)':'vec3(.93,.97,.93)'},esp);${DENTRO?`{vec3 lz=texture2D(cartaDentro,q/${LADO.toFixed(1)}+.5).rgb;c*=min(lz*lz*4.*${luz.CLARO}+.02+luzOjosColor*luzOjos.w*.11*pow(max(0.,1.-distance(w,luzOjos.xyz)/12.),2.),vec3(1.3));}`:''}c=mix(c,niebla,nie);
    gl_FragColor=vec4(${LIGERO?'sqrt(max(c,0.))*1.1-c*.1':'c'},smoothstep(-.03,.05,hondo)*max(esp,mix(.42,.95,max(smoothstep(0.,1.1,hondo),fres))));
    ${LIGERO?'':'#include <colorspace_fragment>'}
   }`})}
 const plano=(g,m)=>{g.rotateX(-PI/2);const o=mesh(g,m,grupo);o.renderOrder=2;return o};
 // Si el agua está a varias alturas, cada una es una malla con solo las casillas que tienen agua
 const deNivel=nv=>{const {PASO:P}=terreno,V=N+1,p=[],ix=[],d=terreno.alturas.image.data,de=T.DataUtils.fromHalfFloat;for(let j=0;j<N;j++)for(let i=0;i<N;i++){let moja=false;for(const k of [j*V+i,j*V+i+1,j*V+V+i,j*V+V+i+1])moja||=Math.abs(de(d[k*2+1])-nv)<.1&&de(d[k*2])<nv+.3;if(!moja)continue;const a=p.length/3,x=i*P-LADO/2,z=j*P-LADO/2;p.push(x,nv,z,x+P,nv,z,x,nv,z+P,x+P,nv,z+P);ix.push(a,a+2,a+1,a+1,a+2,a+3)}
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setIndex(ix);return g};
 if(MAPA.AGUA){const m=tinta(false);for(const nv of MAPA.AGUA)mesh(deNivel(nv),m,grupo).renderOrder=2}else plano(new T.PlaneGeometry(LADO-2,LADO-2),tinta(false));
 const malla=plano(new T.PlaneGeometry(L,L,n/2,n/2),tinta(true));malla.geometry.boundingSphere=new T.Sphere(vec(),L*.72+1);

 // ---- lo que le hace el jugador al agua ----
 let ultimoPaso=0,enAire=false,cae=0,gotea=0,sopla=0;const pie=vec();
 function pisadas(dt,base){
  const f=fichaJugador(),c=f.capacidades,y=base+pos.y,suelo=altura(pos.x,pos.z),hay=nivel(pos.x,pos.z),hondo=Math.min(hay-suelo,f.altura),va=vel.length(),R=f.cuerpo.radio*.62,peso=Math.cbrt((c.masa||8.5)/8.5),A=R*lerp(1,1.75,clamp((peso-1)/2.6)),mole=clamp((peso-1)/2.6);   // mole: 0 pequeño, 1 gigante
  const dentro=y<hay+.03&&hondo>.03&&!c.levita,paso=Math.floor(phase/PI);
  if(dentro){
   const s=.3+.7*clamp(hondo/(f.altura*.3));gotea-=dt;
   if(va>.15)aparta(pos.x+vel.x*.05,pos.z+vel.z*.05,A,vel.x,vel.z,(.6+.75*s)*clamp(.5+R)*(1-.45*mundo.nado*mole-.25*mundo.nado)*(mundo.nado>.5?Math.min(1,1.5/va):1));
   if(mundo.nado>.4&&!enAire){   // nada: el pecho abre el agua, las patas la remueven por debajo y deja estela
    const veloz=clamp((va-1.6)/2.4);
    if(veloz>0){sopla+=dt;const co=Math.cos(face),se=Math.sin(face);golpe(pos.x-se*R*2.2,pos.z-co*R*2.2,A*.9,-.22*veloz*dt*30,.05*veloz);
     for(const l of [1,-1])golpe(pos.x+co*l*R*1.15+se*R*.6,pos.z-se*l*R*1.15+co*R*.6,A*.5,.08*veloz*dt*30,.05*veloz);
     if(sopla>.055){sopla=0;const l=Math.random()<.5?1:-1;salpica(pos.x+co*l*R+se*R*1.3,pos.z-se*l*R+co*R*1.3,A*.35,1+3*veloz,.7+.75*veloz,vel.x*.45+co*l*1.3,vel.z*.45-se*l*1.3,.75);if(Math.random()<.4)hiss(.22,1100,420,.02+.035*veloz)}}
    const f2=phase/TAU,ola=Math.sin(phase);golpe(pos.x-Math.sin(face)*R,pos.z-Math.cos(face)*R,A*1.1,.34*ola*dt*20,0);
    if(paso!==ultimoPaso){const l=paso%2?1:-1,q=clamp(va/1.4,.25,1);pie.set(pos.x+Math.cos(face)*l*R+Math.sin(face)*R*1.1,0,pos.z-Math.sin(face)*l*R+Math.cos(face)*R*1.1);golpe(pie.x,pie.z,A*.7,(.35+.55*q)*(.6+.4*peso),.1+.22*q);if(Math.random()<.35+.4*q)salpica(pie.x,pie.z,A*.4,2+2*q,.55+.6*q,vel.x*.6,vel.z*.6,.6);hiss(.2,900,300,.012+.02*q)}
   }else if(enAire){   // cae al agua
    const k=clamp(cae/6,.25,1.3);golpe(pos.x,pos.z,A*1.25,(1.7+1.5*peso)*k*(.45+.55*s),1);if(mole>.5)golpe(pos.x,pos.z,A*2.1,1.6*k,.7);salpica(pos.x,pos.z,A*.9,16+26*peso,(1.5+1.15*peso)*k,vel.x,vel.z,.8+.35*peso);
    hiss(.35+.12*peso,1500/peso,260/peso,.2+.1*peso);
   }else if(paso!==ultimoPaso&&va>.3){
    const l=paso%2?1:-1,m=clamp(va/(f.velocidad||2),.4,1.2);pie.set(pos.x+Math.cos(face)*l*R*.6+Math.sin(face)*R*.8,0,pos.z-Math.sin(face)*l*R*.6+Math.cos(face)*R*.8);
    golpe(pie.x,pie.z,A*.85,(.75+.95*(peso-.6))*m*(.4+.6*s),.14+.86*mole);salpica(pie.x,pie.z,A*.55,4+9*peso,(.9+.98*peso)*m,vel.x,vel.z,.7+.4*peso);
    hiss(.14+.05*peso,1500/peso,560/peso,.035+.045*peso)
   }
  }
  // Flotando encima: la fuerza que lo sostiene hunde el agua y la hace latir en círculos; más cuanto más cerca
  const sobre=y-Math.max(hay,suelo),alcance=1.6+f.altura*1.4;
  if(c.levita&&suelo<hay&&sobre<alcance){
   const k=(1-sobre/alcance)**1.4*(.7+.3*peso/3);sopla+=dt;
   golpe(pos.x,pos.z,.26+.16*f.altura,k*(4+36*Math.max(0,Math.sin(sopla*8))**3)*dt*(.65+.35*Math.min(1,hondo*3)));
   if(va>.6)aparta(pos.x,pos.z,.2+.14*f.altura,vel.x,vel.z,.6*k);
   if(va>3.5&&(gotea-=dt)<0){gotea=.045;salpica(pos.x-vel.x*.04,pos.z-vel.z*.04,.2,k>.45?2:1,1.3+k,vel.x*.5,vel.z*.5,.75)}
  }
  ultimoPaso=paso;enAire=!c.levita&&y>hay+.03&&pos.y>.06;if(enAire)cae=Math.max(0,-vy)
 }
 // Lo que remueve otro que nada cerca (gente.js)
 function estela(v,dt,c){
  const R=v.radio*.8,s=Math.sin(v.cara),k=Math.cos(v.cara),n=Math.floor(c.fasePaso/PI),q=clamp(v.va/2.5);if(v.va>.12)aparta(v.x,v.z,R*1.2,s*v.va,k*v.va,.5);
  if(n!==v.brazada){v.brazada=n;const l=n%2?1:-1,x=v.x+k*l*R-s*R*.4,z=v.z-s*l*R-k*R*.4;golpe(x,z,R*.8,.22+.5*q,.05+.4*q);if(q>.35)salpica(x,z,R*.5,2+4*q,.6+.7*q,s*v.va*.5,k*v.va*.5,.7)}
 }
 function actualiza(dt,base){
  U.base.value=base;centra(pos.x,pos.z);U.bruma.value=scene.fog?.density??DENSIDAD;nubeGotas.material.uniforms.alto.value=canvas.height;
  if(!mojadas){vida=0;U.viva.value=0;malla.visible=false;mueveGotas(dt);return}
  resto=Math.min(resto+dt,PASO*4);let algo=0;
  while(resto>=PASO){resto-=PASO;pisadas(PASO,base);if(vida>0){vida-=PASO;algo=onda();if(algo>.004)vida=Math.max(vida,.5)}}
  mueveGotas(dt);
  if(vida<=0&&!U.viva.value)return;
  if(vida<=0){h.fill(0);v.fill(0);espuma.fill(0)}
  for(let k=0;k<n*n;k++){datos[k*2]=medio(bitsH[k]);datos[k*2+1]=medio(bitsE[k])}
  mapa.needsUpdate=true;U.viva.value=vida>0?1:0;malla.visible=vida>0
 }
 const mide=()=>{let a=0,s=0;for(let k=0;k<n*n;k++){a=Math.max(a,Math.abs(h[k]));s+=h[k]*h[k]}return {alto:a,energia:s*D*D,gotas:gotas.filter(q=>q.t>0).length}};
 centra(pos.x,pos.z,true);malla.visible=false;
 return {actualiza,estela,golpe,salpica,sacudida,mide,get viva(){return vida>0}}
})();

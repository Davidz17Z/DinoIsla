// El color final de la aventura: niebla que se aclara hacia el sol y se posa en lo bajo, y un ajuste de color como el de una película, para que
// lo que está al sol no se queme. Va dentro de cada material, sin pasadas extra: cuesta casi nada, también en el móvil.
// También la claridad de cada sitio («carta»): cuánto cielo se ve desde allí (bajo los árboles, al pie de una pared o en la cueva, poco), el brillo
// de los hongos y las sombras de las nubes que pasan. Se calcula una vez al cargar y se lee por vértice. Y el ojo: tarda un momento en hacerse
// a la oscuridad de la cueva, y al salir deslumbra.
const luz=(()=>{
 const [Y0,Y1]=MAPA.alto||[-8,40],ALTO_=(Y1-Y0).toFixed(1)+(Y0<0?'-':'+')+Math.abs(Y0).toFixed(1);   // entre qué alturas va el mapa: la carta las guarda de 0 a 1
 const S=vec(...(MAPA.sol||[-.5,.6,-.64])).normalize(),n=x=>x.toFixed(4),C=T.ShaderChunk;
 renderer.toneMapping=T.CustomToneMapping;renderer.toneMappingExposure=1;
 // Lo que comparten todos los materiales. three copia los valores de cada material; aquí se meten sin copiar, para cambiarlos una vez para todos
 const L={luzCarta:{value:null},luzManchas:{value:terreno.detalle},luzBase:{value:0},luzHora:{value:0},luzNubes:{value:1},...DENTRO&&{luzOjos:{value:new T.Vector4(0,-99,0,0)},luzOjosHacia:{value:vec(0,0,1)},luzOjosColor:{value:vec(1,.62,.24)}}},LADO=terreno.LADO.toFixed(1);
 {const U=T.UniformsUtils,copia=U.clone,suyos=new Set(['lambert','standard','physical','phong','toon'].map(k=>T.ShaderLib[k].uniforms));U.clone=u=>{const r=copia(u);if(suyos.has(u))Object.assign(r,L);return r}}
 // cuánto sol dejan pasar las nubes en un punto del mapa (xz) a una altura (1, todo). La misma cuenta está en «sol», para el sonido y los rayos
 const NUBES=`float solNube(vec2 q,float y){q-=vec2(${n(S.x/S.y)},${n(S.z/S.y)})*y;q-=vec2(1.9,.7)*luzHora;return 1.-luzNubes*.62*smoothstep(.57,.72,textureLod(luzManchas,q*.0052,0.).a*.72+textureLod(luzManchas,q*.017+.3,0.).a*.28);}`;
 const CURVA=`vec3 CustomToneMapping(vec3 c){
   c=max(c*toneMappingExposure,0.);c*=(c+.055)/(c+.1)*1.09;float l=dot(c,vec3(.2126,.7152,.0722)),ve=clamp((c.g-max(c.r,c.b))/(c.g+.02),0.,1.);
   c=mix(c,vec3(l)*vec3(1.03,1.,.82),ve*.28);   // los verdes, menos chillones
   c*=mix(vec3(.93,1.,1.1),vec3(1.03,1.,.95),smoothstep(.0,.5,l));
   float p=max(c.r,max(c.g,c.b))+1e-5,q=p<.55?p:.55+(p-.55)/(1.+(p-.55)*.85);
   vec3 u=c*(q/p),v=mix(c,.55+(c-.55)/(1.+(c-.55)*.85),step(.55,c));      // por brillo (guarda el tono) y por canal (aclara lo muy brillante)
   return clamp(mix(u,v,.45),0.,1.);
  }`;
 const HACIA_SOL=DENTRO?'vec3(1.)':NOCHE?'mix(vec3(.94,.98,1.04),vec3(1.5,1.62,1.8),smoothstep(.35,1.,fs))':'mix(vec3(.88,.97,1.06),vec3(1.38,1.14,.82),smoothstep(.0,.95,fs))';   // la niebla, más dorada hacia el sol
 const ULTRA=!mobile&&gfx.preset==='ultra',LEJOS=mobile?'8.,15.':ULTRA?'20.,32.':'14.,24.';   // dónde acaban las sombras dibujadas
 const antes=C.tonemapping_pars_fragment;C.tonemapping_pars_fragment=antes.replace(/vec3 CustomToneMapping\(\s*vec3 color\s*\)\s*\{\s*return color;\s*\}/,CURVA);
 if(C.tonemapping_pars_fragment===antes)console.error('luz.js: no encuentra dónde poner el ajuste de color');
 const CON_LUZ='#if defined(LAMBERT)||defined(STANDARD)||defined(PHONG)||defined(TOON)\n';
 // En el móvil, el borde de las sombras se suaviza con 4 lecturas y no con 16: es lo que más se repite en cada punto de la pantalla
 if(mobile){const q=C.shadowmap_pars_fragment.replace('if ( frustumTest ) {',`if ( frustumTest ) {
   vec2 su=shadowCoord.xy*shadowMapSize-.5,sf=fract(su),sp=1./shadowMapSize,sb=(floor(su)+.5)*sp;
   return mix(mix(texture2DCompare(shadowMap,sb,shadowCoord.z),texture2DCompare(shadowMap,sb+vec2(sp.x,0.),shadowCoord.z),sf.x),mix(texture2DCompare(shadowMap,sb+vec2(0.,sp.y),shadowCoord.z),texture2DCompare(shadowMap,sb+sp,shadowCoord.z),sf.x),sf.y);`);if(q===C.shadowmap_pars_fragment)console.error('luz.js: no encuentra las sombras');C.shadowmap_pars_fragment=q}
 // En un sitio cerrado no hay cielo ni sol: vAire es la luz de ese punto (roja, verde y azul), calculada de antemano con todos sus rebotes (modelado/cueva/luz.py)
 const CLARO='2.5',DE_DENTRO='max(vAire,vec3(.004))*3.14159*'+CLARO;
 // La luz que sale de los ojos del personaje: un cono suave hacia donde mira y un poco alrededor. Se calcula en el propio material, sin focos ni sombras
 const OJOS=DENTRO?'uniform vec4 luzOjos;uniform vec3 luzOjosHacia,luzOjosColor;vec3 deOjos(vec3 p,vec3 n){vec3 d=(viewMatrix*vec4(luzOjos.xyz,1.)).xyz-p;float l=length(d);d/=max(l,.001);float c=dot(-d,(viewMatrix*vec4(luzOjosHacia,0.)).xyz),f=max(0.,1.-l/13.);return luzOjosColor*luzOjos.w*max(0.,dot(n,d)*.75+.25)*(smoothstep(.25,.97,c)+.20)*f*f/(1.5+.06*l*l);}\n':'';
 // vAire: cuánto cielo se ve, cuánto sol dejan las nubes y cuánta luz llega de los hongos
 C.fog_pars_vertex='#ifdef USE_FOG\nvarying vec3 vFogVista;varying float vPiel;\n'+CON_LUZ+'varying vec3 vAire;uniform sampler2D luzCarta,luzManchas;uniform float luzBase,luzHora,luzNubes;\n'+NUBES+'\n#if defined(USE_FOG)\n'+OJOS+'\n#endif\n#endif\n#endif';
 C.fog_vertex='#ifdef USE_FOG\nvFogVista=mvPosition.xyz;\n#ifdef USE_SKINNING\nvPiel=1.;\n#else\nvPiel=0.;\n#endif\n'+CON_LUZ+`{vec3 lm=mvPosition.xyz*mat3(viewMatrix)+cameraPosition;float ly=lm.y+luzBase;vec4 lc=textureLod(luzCarta,lm.xz/${LADO}+.5,0.);
   ${DENTRO?'vAire=lc.rgb*lc.rgb*4.;}':''}${DENTRO?'//':''}vAire=vec3(mix(1.,lc.r,smoothstep(-.6,4.2,lc.g*${ALTO_}-ly)),solNube(lm.xz,ly),lc.b*exp(-max(0.,ly-(lc.a*${ALTO_}))*.42));}\n#endif\n#endif`;
 C.fog_pars_fragment='#ifdef USE_FOG\nuniform vec3 fogColor;varying vec3 vFogVista;varying float vPiel;\n'+CON_LUZ+'varying vec3 vAire;\n'+OJOS+'#endif\n#ifdef FOG_EXP2\nuniform float fogDensity;\n#else\nuniform float fogNear;uniform float fogFar;\n#endif\n#endif';
 C.fog_fragment='';C.tonemapping_fragment='';
 // El sol: lo tapan las nubes y, donde ya no llegan las sombras dibujadas, también las copas. El cielo: llega menos bajo los árboles, y más verde
 {
  const f=C.lights_fragment_begin,g=f.replace('getDirectionalLightInfo( directionalLight, directLight );',`getDirectionalLightInfo( directionalLight, directLight );
  #ifdef USE_FOG
  ${DENTRO?`#ifdef ROCA_CUEVA
  directLight.color=vec3(0.);   // la piedra ya trae su luz en cada punto
  #else
  directLight.color*=dot(vAire,vec3(.3333))*${CLARO};
  #endif`:''}
  #ifdef HORNO
  directLight.color*=vAire.y*mix(smoothstep(.0,.12,luzHorno.x),luzHorno.x,smoothstep(${LEJOS},length(vFogVista)));   // cero solo en la cueva: ahí no entra el sol
  #elif ${DENTRO?0:1}
  directLight.color*=vAire.y*mix(1.,smoothstep(.18,.8,vAire.x),smoothstep(${LEJOS},length(vFogVista)));
  #endif
  #endif`);if(g===f)console.error('luz.js: no encuentra la luz del sol');
  C.lights_fragment_begin=g+`
  #if defined(USE_FOG)&&defined(RE_IndirectDiffuse)
  #ifdef HORNO
  float cieloAqui=luzHorno.y;   // solo el suelo y la hierba (horno.js)
  #else
  float cieloAqui=vAire.x;
  #endif
  ${DENTRO?`
  #ifdef ROCA_CUEVA
  irradiance=vRoca*3.14159*${CLARO};
  #else
  irradiance*=${DE_DENTRO}*(vPiel>.5?1.25:1.);if(vPiel>.5)irradiance+=vec3(.10,.125,.165);
  #endif
  if(vPiel<.5)irradiance+=deOjos(vFogVista,geometryNormal);`:`irradiance*=mix(vec3(.20,.27,.26),vec3(1.12,1.13,1.17),cieloAqui*(1.6-.6*cieloAqui))*(.84+.16*vAire.y);
  irradiance+=vec3(.10,.95,1.25)*vAire.z*(1.35-.35*geometryNormal.y);`}
  #endif`
 }
 // La niebla se mezcla con la luz de verdad (lineal) y antes del ajuste de color, igual que en el cielo
 C.colorspace_fragment=`gl_FragColor.rgb=clamp(gl_FragColor.rgb,0.,64.);
  #if defined(USE_FOG)&&defined(FOG_EXP2)
  {float fd=length(vFogVista);vec3 fv=vFogVista/fd,fl=(viewMatrix*vec4(${n(S.x)},${n(S.y)},${n(S.z)},0.)).xyz;
   #if defined(LAMBERT)||defined(STANDARD)
   if(vPiel>.5){float rb=pow(clamp(1.-abs(dot(fv,normal)),0.,1.),3.);gl_FragColor.rgb+=(gl_FragColor.rgb*1.4+.03)*rb*${DENTRO?'(vec3(.16,.20,.26)+min(vAire,vec3(1.)))*(.5+.5*dot(normal,viewMatrix[1].xyz))':'(.2+.8*vAire.x)*('+(NOCHE?'vec3(.10,.15,.23)':'vec3(.30,.40,.50)')+'*(.5+.5*dot(normal,viewMatrix[1].xyz))+'+(NOCHE?'vec3(.5,.7,1.05)':'vec3(1.5,1.15,.72)')+'*vAire.y*max(dot(normal,fl)+.25,0.))'};}   // borde de luz de los personajes
   #endif
   float fs=max(dot(fv,fl),0.),fy=dot(viewMatrix[1].xyz,vFogVista)+cameraPosition.y;
   vec3 fc=fogColor;
   #ifdef TONE_MAPPING
   fc*=fc*(fc*.3053+.6822)+.0125;   // de sRGB a lineal
   #endif
   fc*=${HACIA_SOL};
   float fk=fogDensity*fd;fk=1.-exp(-fk*fk*mix(1.25,.55,smoothstep(-2.,14.,fy)));gl_FragColor.rgb=mix(gl_FragColor.rgb,fc,fk);}
  #endif
  #ifdef TONE_MAPPING
  gl_FragColor.rgb=toneMapping(gl_FragColor.rgb);
  #endif
  gl_FragColor=linearToOutputTexel(gl_FragColor);`;

 // ---- en el móvil (y en «Baja»), la niebla se calcula en cada vértice y no en cada punto de la pantalla: cambia tan despacio que no se nota ----
 if(LIGERO||mobile){
  C.fog_pars_vertex='#ifdef USE_FOG\nvarying vec3 vFogVista;varying float vPiel;varying vec4 vNie;\n#ifdef FOG_EXP2\nuniform vec3 fogColor;uniform float fogDensity;\n#endif\n'+CON_LUZ+'varying vec3 vAire;uniform sampler2D luzCarta,luzManchas;uniform float luzBase,luzHora,luzNubes;\n'+NUBES+'\n'+OJOS+'#endif\n#endif';
  C.fog_vertex=C.fog_vertex.replace('vFogVista=mvPosition.xyz;',`vFogVista=mvPosition.xyz;
   #ifdef FOG_EXP2
   {float fd=length(vFogVista),fs=max(dot(vFogVista/fd,(viewMatrix*vec4(${n(S.x)},${n(S.y)},${n(S.z)},0.)).xyz),0.),fy=dot(viewMatrix[1].xyz,vFogVista)+cameraPosition.y,fk=fogDensity*fd;
    vNie=vec4(fogColor*(fogColor*(fogColor*.3053+.6822)+.0125)*${HACIA_SOL},1.-exp(-fk*fk*mix(1.25,.55,smoothstep(-2.,14.,fy))));}
   #endif`);
  C.fog_pars_fragment=C.fog_pars_fragment.replace('varying float vPiel;','varying float vPiel;varying vec4 vNie;');
 }
 if(mobile&&!LIGERO){const antes=C.colorspace_fragment,q=antes.replace('float fd=length(vFogVista);vec3 fv=vFogVista/fd,fl=','vec3 fv=normalize(vFogVista),fl=').replace(/float fs=max\(dot\(fv,fl\)[\s\S]*?gl_FragColor\.rgb=mix\(gl_FragColor\.rgb,fc,fk\);\}/,'gl_FragColor.rgb=mix(gl_FragColor.rgb,vNie.rgb,vNie.a);}');if(!/vNie/.test(q)||/fs=max|fd=/.test(q))console.error('luz.js: no encuentra la niebla');C.colorspace_fragment=q}
 // ---- calidad baja, para gráficas muy flojas: la luz y la niebla se calculan en cada vértice y no en cada punto de la pantalla ----
 if(LIGERO){
  C.colorspace_fragment=C.colorspace_fragment.replace(/\{float fd=length[\s\S]*?gl_FragColor\.rgb=mix\(gl_FragColor\.rgb,fc,fk\);\}/,'gl_FragColor.rgb=mix(gl_FragColor.rgb,vNie.rgb,vNie.a);');
  C.colorspace_pars_fragment=C.colorspace_pars_fragment.replace(/(vec4 LinearTosRGB\([^)]*\)\s*\{)[\s\S]*?\}/,'$1return vec4(sqrt(max(value.rgb,0.))*1.1-value.rgb*.1,value.a);}');   // casi igual que sRGB, sin potencias
  const B=T.ShaderLib.lambert;
  B.vertexShader=B.vertexShader.replace('void main() {','#include <lights_pars_begin>\nvarying vec3 vLuz;\nvoid main() {').replace('#include <fog_vertex>',`#include <fog_vertex>
   {vec3 nL=normalize(transformedNormal),ir=getAmbientLightIrradiance(ambientLightColor);IncidentLight li;
   #if NUM_HEMI_LIGHTS>0
   for(int i=0;i<NUM_HEMI_LIGHTS;i++)ir+=getHemisphereLightIrradiance(hemisphereLights[i],nL);
   #endif
   #ifdef USE_FOG
   ${DENTRO?`ir*=${DE_DENTRO};
   #ifdef ROCA_CUEVA
   ir=claro.rgb*claro.rgb*4.*3.14159*${CLARO};
   #elif defined(USE_SKINNING)
   ir=ir*1.25+vec3(.10,.125,.165);
   #endif
   #ifndef USE_SKINNING
   ir+=deOjos(mvPosition.xyz,nL);
   #endif`:'ir*=mix(vec3(.20,.27,.26),vec3(1.12,1.13,1.17),vAire.x*(1.6-.6*vAire.x))*(.84+.16*vAire.y);ir+=vec3(.10,.95,1.25)*vAire.z*(1.35-.35*nL.y);'}
   #endif
   #if NUM_DIR_LIGHTS>0
   for(int i=0;i<NUM_DIR_LIGHTS;i++){vec3 di=directionalLights[i].color*max(0.,dot(nL,directionalLights[i].direction));
    #ifdef USE_FOG
    di*=${DENTRO?`
    #ifdef ROCA_CUEVA
    0.*
    #endif
    dot(vAire,vec3(.3333))*${CLARO}`:'vAire.y*mix(1.,smoothstep(.18,.8,vAire.x),.8)'};
    #endif
    ir+=di;}
   #endif
   #if NUM_POINT_LIGHTS>0
   for(int i=0;i<NUM_POINT_LIGHTS;i++){getPointLightInfo(pointLights[i],mvPosition.xyz,li);ir+=li.color*max(0.,dot(nL,li.direction));}
   #endif
   vLuz=ir*.3183099;}`);
  B.fragmentShader=`#define LAMBERT
uniform vec3 diffuse,emissive;uniform float opacity;varying vec3 vLuz;varying vec3 vViewPosition;
#ifndef FLAT_SHADED
varying vec3 vNormal;
#endif
${['common','color_pars_fragment','uv_pars_fragment','map_pars_fragment','alphamap_pars_fragment','alphatest_pars_fragment','emissivemap_pars_fragment','fog_pars_fragment','clipping_planes_pars_fragment'].map(k=>'#include <'+k+'>').join('\n')}
void main() {
#include <clipping_planes_fragment>
vec4 diffuseColor=vec4(diffuse,opacity);vec3 totalEmissiveRadiance=emissive;
#ifdef FLAT_SHADED
vec3 normal=normalize(cross(dFdx(vViewPosition),dFdy(vViewPosition)));
#else
vec3 normal=normalize(vNormal);
#endif
${['map_fragment','color_fragment','alphamap_fragment','alphatest_fragment','emissivemap_fragment'].map(k=>'#include <'+k+'>').join('\n')}
vec3 outgoingLight=diffuseColor.rgb*vLuz+totalEmissiveRadiance;
${['opaque_fragment','tonemapping_fragment','colorspace_fragment'].map(k=>'#include <'+k+'>').join('\n')}
}`;
 }

 // ---- césped visto desde arriba: briznas pintadas una a una, que se repiten sin costuras (gris: el color lo pone el mapa) ----
 const cesped=(()=>{
  const q=mobile?256:512,l=document.createElement('canvas');l.width=l.height=q;const c=l.getContext('2d');let s=7;const az=()=>(s=(s*16807)%2147483647)/2147483647;
  c.fillStyle='rgb(58,58,58)';c.fillRect(0,0,q,q);c.lineCap='round';const total=2600;
  for(let i=0;i<total;i++){
   const f=i/total,x=az()*q,y=az()*q,a=az()*TAU,g=(.045+.05*az())*q,cu=(az()-.5)*g*.7,v=Math.round((66+142*f**1.25)*(.82+.3*az())),dx=Math.cos(a)*g,dy=Math.sin(a)*g;
   c.lineWidth=q/512*(1.6+2.6*az());c.strokeStyle=`rgb(${v},${v},${v})`;
   for(const ox of [-q,0,q])for(const oy of [-q,0,q]){if(x+ox<-g||x+ox>q+g||y+oy<-g||y+oy>q+g)continue;c.beginPath();c.moveTo(x+ox,y+oy);c.quadraticCurveTo(x+ox+dx*.5-dy/g*cu,y+oy+dy*.5+dx/g*cu,x+ox+dx,y+oy+dy);c.stroke()}
  }
  const t=new T.CanvasTexture(l);t.wrapS=t.wrapT=T.RepeatWrapping;t.minFilter=T.LinearMipMapLinearFilter;t.anisotropy=Math.min(ANISO,renderer.capabilities.getMaxAnisotropy());return t
 })();
 terreno.cesped.value=cesped;

 // ---- la carta: R, cuánto cielo se ve; G, hasta qué altura cuenta; B, brillo de los hongos; A, altura del suelo (G y A: de −8 a 40 m) ----
 const Q=MAPA.grande?512:256,E=Q/terreno.LADO,{altura}=terreno;let carta=null;
 // copas: [{x,z,r,alto}] de los árboles
 function traza(copas){
  if(DENTRO){const t=new T.DataTexture(carta=MAPA.luzDentro,Q,Q);t.magFilter=t.minFilter=T.LinearFilter;t.needsUpdate=true;L.luzCarta.value=t;return carta}
  const {N,LADO:G}=terreno,V=N+1,de=T.DataUtils.fromHalfFloat,al=terreno.alturas.image.data,H=new Float32Array(V*V);for(let i=0;i<H.length;i++)H[i]=de(al[i*2]);
  const cielo=new Float32Array(Q*Q).fill(1),tope=new Float32Array(Q*Q),brillo=new Float32Array(Q*Q),suelo=new Float32Array(Q*Q),DIR=[[1,0],[.7,.7],[0,1],[-.7,.7],[-1,0],[-.7,-.7],[0,-1],[.7,-.7]];
  // paredes y lomas de alrededor
  for(let j=0;j<Q;j++)for(let i=0;i<Q;i++){
   const gx=(i+.5)/Q*N,gz=(j+.5)/Q*N,h0=H[Math.round(gz)*V+Math.round(gx)],k=j*Q+i;let tapa=0,sube=0;
   for(const [a,b] of DIR){let m=0;for(const d of [2,4.5,9]){const h=H[clamp(Math.round(gz+b*d),0,N)*V+clamp(Math.round(gx+a*d),0,N)]-h0,t=h/(d*G/N);if(t>m)m=t;if(h>sube)sube=h}tapa+=m/Math.hypot(1,m)}
   suelo[k]=h0;cielo[k]=1-.8*tapa/8;tope[k]=h0+Math.min(sube+1,9)
  }
  const mancha=(x,z,r,hace)=>{const cx=(x+G/2)*E,cz=(z+G/2)*E,R=Math.max(1.2,r*E);for(let j=Math.max(0,Math.floor(cz-R));j<=Math.min(Q-1,cz+R);j++)for(let i=Math.max(0,Math.floor(cx-R));i<=Math.min(Q-1,cx+R);i++){const d=Math.hypot(i+.5-cx,j+.5-cz)/R;if(d<1)hace(j*Q+i,1-d*d)}};
  for(const c of copas)mancha(c.x,c.z,c.r*1.35,(k,q)=>{cielo[k]*=1-.58*q;tope[k]=Math.max(tope[k],c.alto*(.4+.6*q)+suelo[k]*(.6-.6*q))});
  if(terreno.enCueva)mancha(MAPA.CUEVA.x,MAPA.CUEVA.z,12,k=>{const x=(k%Q+.5)/E-G/2,z=(Math.floor(k/Q)+.5)/E-G/2,q=1-ramp(terreno.enCueva(x,z),.62,1.25);cielo[k]*=1-.97*q;if(q>.02)tope[k]=Math.max(tope[k],15)});
  for(const [x,,z,e] of MAPA.luces||[])mancha(x,z,1.6+e*3.6,(k,q)=>{brillo[k]=Math.min(1,brillo[k]+q*q*(.2+.42*e))});
  // difuminado: la luz no tiene bordes
  const suaviza=a=>{const b=new Float32Array(a.length);for(const [p,o] of [[1,Q],[Q,1]]){for(let j=0;j<Q;j++)for(let i=0;i<Q;i++){const k=j*o+i*p;let s=0;for(let d=-2;d<=2;d++)s+=a[j*o+clamp(i+d,0,Q-1)*p]*[.12,.24,.28,.24,.12][d+2];b[k]=s}a.set(b)}};
  suaviza(cielo);suaviza(tope);
  const px=new Uint8Array(Q*Q*4),m=y=>255*clamp((y-Y0)/(Y1-Y0));for(let k=0;k<Q*Q;k++){px[k*4]=255*clamp(cielo[k]);px[k*4+1]=m(tope[k]);px[k*4+2]=255*brillo[k];px[k*4+3]=m(suelo[k])}
  const t=new T.DataTexture(px,Q,Q);t.magFilter=t.minFilter=T.LinearFilter;t.needsUpdate=true;L.luzCarta.value=t;carta=px;return px
 }
 // ---- lo mismo, para preguntarlo desde el juego ----
 const lee=(x,z)=>(clamp(Math.floor((z+terreno.LADO/2)*E),0,Q-1)*Q+clamp(Math.floor((x+terreno.LADO/2)*E),0,Q-1))*4;
 const deDentro=vec(),luzEn=(x,z)=>{const k=lee(x,z);return deDentro.set(carta[k]/255,carta[k+1]/255,carta[k+2]/255).multiply(deDentro).multiplyScalar(4)};
 const cielo=(x,z,y)=>{if(!carta)return 1;if(DENTRO)return 0;const k=lee(x,z);return lerp(1,carta[k]/255,ramp(lerp(Y0,Y1,carta[k+1]/255)-y,-.6,4.2))},brillo=(x,z)=>carta&&!DENTRO?carta[lee(x,z)+2]/255:0;
 const det=terreno.detalle.image,mancha=(u,v)=>{const w=det.width,x=(u-Math.floor(u))*w-.5,y=(v-Math.floor(v))*w-.5,i=Math.floor(x),j=Math.floor(y),a=x-i,b=y-j,g=(p,q)=>det.data[(((q%w+w)%w)*w+(p%w+w)%w)*4+3]/255;return lerp(lerp(g(i,j),g(i+1,j),a),lerp(g(i,j+1),g(i+1,j+1),a),b)};
 function sol(x,z,y){const h=L.luzHora.value,a=x-S.x/S.y*y-1.9*h,b=z-S.z/S.y*y-.7*h;return 1-L.luzNubes.value*.62*ramp(mancha(a*.0052,b*.0052)*.72+mancha(a*.017+.3,b*.017+.3)*.28,.57,.72)}

 // ---- los personajes con su propia manera de pintarse (todos menos Astreo) no saben nada de las luces del bosque: se les da hecha la del sitio donde están ----
 const CINE_NOCHE=vec(.46,.56,.80),vestidos=new WeakMap(),UNO={value:vec(1,1,1)},BLANCO=vec(1,1,1);
 // La paleta del juego, igual para todos: blancos crema, negros de tinta, verdes musgo, amarillos ocre y rojos granate, con un grano como de pincel
 // y el color del suelo subiendo por los pies. fuerza: 0 nada, 1 del todo (el protagonista ya nació con esta paleta y lleva menos)
 const PALETA=`uniform vec3 luzActor,medidaActor;uniform float paletaActor;varying vec3 vActor;
float azarActor(vec3 p){p=fract(p*.3183+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float ruidoActor(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(azarActor(i),azarActor(i+vec3(1,0,0)),f.x),mix(azarActor(i+vec3(0,1,0)),azarActor(i+vec3(1,1,0)),f.x),f.y),mix(mix(azarActor(i+vec3(0,0,1)),azarActor(i+vec3(1,0,1)),f.x),mix(azarActor(i+vec3(0,1,1)),azarActor(i+vec3(1,1,1)),f.x),f.y),f.z);}
vec3 pintaActor(vec3 c){
 c=max(c,vec3(0.));
 float M=max(c.r,max(c.g,c.b)),s=M>.0001?(M-min(c.r,min(c.g,c.b)))/M:0.,L=dot(c,vec3(.2126,.7152,.0722));vec3 o=c;
 float verde=M>.0001?clamp((c.g-max(c.r,c.b))/M*2.2,0.,1.):0.,oro=M>.0001?clamp((min(c.r,c.g)-c.b)/M*1.3,0.,1.)*(1.-verde):0.,rojo=M>.0001?clamp((c.r-max(c.g,c.b))/M*1.3,0.,1.):0.;
 o=mix(vec3(L),o,1.-.2*s*s);
 o*=mix(vec3(1.),vec3(1.01,.95,.83),1.-smoothstep(.1,.42,s));
 o*=mix(vec3(1.),vec3(1.12,.9,.74),verde);o*=mix(vec3(1.),vec3(.97,.86,.9),oro);o*=mix(vec3(1.),vec3(.88,.92,1.04),rojo);
 o+=vec3(.010,.013,.024)*(1.-smoothstep(0.,.05,L));
 vec3 p=(vActor-vec3(0.,medidaActor.y,0.))*medidaActor.x;
 float ancho=length(fwidth(p)),pelo=ruidoActor(p*vec3(74.,24.,74.)+ruidoActor(p*9.)*3.)-.5,mancha=ruidoActor(p*6.5)*.65+ruidoActor(p*15.)*.35-.5;
 o*=1.+.2*pelo*(1.-smoothstep(.006,.022,ancho));o*=1.+mancha*vec3(.15,.19,.25);
 float pie=1.-smoothstep(-.04,.42,p.y);o*=mix(vec3(1.),vec3(.86,.8,.68),pie*.75);
 return mix(c,o,paletaActor);
}
`;
 const vMain=/void\s+main\s*\(\s*(?:void)?\s*\)\s*\{/;
 function viste(raiz){
  const u={value:vec(1,1,1)},mallas=[];raiz.traverse(o=>{if(o.isMesh)mallas.push(o)});
  // altura del cuerpo en las medidas de su propia malla: el grano sale igual de fino en un pajarito que en un coloso
  let alto=0,base=0;for(const o of mallas){const g=o.geometry;if(!g.boundingBox)g.computeBoundingBox();const h=g.boundingBox.max.y-g.boundingBox.min.y;if(h>alto&&h<1e6){alto=h;base=g.boundingBox.min.y}}
  const medida={value:vec(1/(alto||1),base,0)},fuerza={value:/astr/.test(raiz.userData.quien||'')?.45:1};
  const pon=(s,llama)=>{
   s.uniforms.luzActor=u;if(s.fragmentShader.includes('luzActor'))return;
   const pinta=vMain.test(s.vertexShader)&&!/gl_Position\s*=\s*vec4/.test(s.vertexShader);
   if(pinta){s.uniforms.medidaActor=medida;s.uniforms.paletaActor=fuerza;s.vertexShader='varying vec3 vActor;\n'+s.vertexShader.replace(vMain,t=>t+'vActor=position;')}
   s.fragmentShader=(pinta?PALETA:'uniform vec3 luzActor;\n')+s.fragmentShader.replace('#include <colorspace_fragment>',(llama?'if(type<.94)':'')+'gl_FragColor.rgb='+(pinta?'pintaActor(gl_FragColor.rgb)':'gl_FragColor.rgb')+'*luzActor;\n#include <colorspace_fragment>')
  };
  for(const o of mallas)for(const m of [o.material].flat()){
   if(!m||m.transparent||m.blending!==T.NormalBlending||m.userData.luzActor)continue;
   m.userData.luzActor=1;
   if(m.isShaderMaterial){pon(m,o.name==='Charmander');m.needsUpdate=true}
   else if(DENTRO){const antes=m.onBeforeCompile,clave='luzd/'+antes.toString();m.onBeforeCompile=(s,r)=>{antes(s,r);pon(s);s.uniforms.luzActor=UNO};m.customProgramCacheKey=()=>clave;m.needsUpdate=true}   // a estos ya les da la luz del sitio
   else{const antes=m.onBeforeCompile,clave='luz/'+antes.toString();m.onBeforeCompile=(s,r)=>{antes(s,r);pon(s)};m.customProgramCacheKey=()=>clave;m.needsUpdate=true}
  }
  vestidos.set(raiz,u);return u
 }
 // y: altura en el mapa. Se llama en cada fotograma con cada personaje que se ve
 const tono=vec(),DE_NOCHE=vec(.46,.56,.80);
 function alumbra(raiz,x,y,z,dt){
  const nuevo=!vestidos.has(raiz),u=vestidos.get(raiz)||viste(raiz);if(mundo.cine){u.value.copy(NOCHE?CINE_NOCHE:BLANCO);if(NOCHE)raiz.userData.noche=.8;return}
  if(DENTRO){const q=luzEn(x,z),l=f=>clamp(f,0,1)**.55;raiz.userData.noche=1-ramp(q.y,.05,.45);const o=L.luzOjos.value,d=raiz===actorJugador()?.raiz?0:Math.hypot(o.x-x,o.z-z),e=d?o.w*.08*clamp(1-d/11)**2/(1+.04*d*d):0;tono.set(.17+.72*l(q.x)+e,.20+.72*l(q.y)+e*.7,.26+.7*l(q.z)+e*.4);u.value.lerp(tono,nuevo||snapCamera?1:1-Math.exp(-dt*3));return}
  const c=cielo(x,z,y+.6),d=(horno.listo?lerp(horno.sol(x,z),ramp(c,.35,.85),ramp(y-altura(x,z),1,4)):ramp(c,.35,.85))*ramp(sol(x,z,y),.38,1),b=brillo(x,z)*Math.exp(-Math.max(0,y-altura(x,z))*.42);
  tono.set(lerp(.15,.5,c)+.5*d+.05*b,lerp(.2,.56,c)+.44*d+.3*b,lerp(.23,.62,c)+.37*d+.4*b);if(mundo.simula)tono.lerp(BLANCO,.3);if(NOCHE){tono.multiply(DE_NOCHE);raiz.userData.noche=.8}u.value.lerp(tono,nuevo||snapCamera?1:1-Math.exp(-dt*5))
 }

 // ---- el viento: un solo valor (0 a 1) para los árboles, la hierba, las hojas que vuelan y el sonido. A ratos viene una racha ----
 const golpe=t=>{const i=Math.floor(t),f=t-i,a=k=>{const s=Math.sin(k*127.1+31.7)*43758.5453;return s-Math.floor(s)};return lerp(a(i),a(i+1),f*f*(3-2*f))};
 let racha=.3,ojo=1,aqui=1,suSol=1;
 // se empieza con sol: de entre varios momentos del cielo, el que deja más rato despejado el principio
 let desfase=null;const despeja=()=>{const [x,z]=MAPA.inicio||[0,0],y=altura(x,z);let mejor=-1;for(let k=0;k<40;k++){let s=0;for(let i=0;i<8;i++){L.luzHora.value=k*37+i*14;s+=sol(x,z,y)}if(s>mejor){mejor=s;desfase=k*37}}};
 // Los de Astreo y Astraver son ámbar y alumbran más; con otro personaje, una claridad tenue para no ir a ciegas. En una pelea alcanza más, para ver al rival
 const mira=vec();function ojos(dt,base){
  const a=actorJugador(),u=a?.raiz.userData,d=u?.ojos,o=L.luzOjos.value,k=1-Math.exp(-dt*(snapCamera?1e3:9)),pelea=typeof PELEA!=='undefined'&&PELEA.activa,noche=u?.noche??1,EC=mundo.cine?mundo.ojosEnCine:null,quiere=EC?EC.fuerza:mundo.cine?0:(d?5.2*(1-.9*(d.cierre||0)):2.8)*(.35+.65*noche)*(pelea?1.6:1);
  if(d)o.set(d.p.x,d.p.y,d.p.z,lerp(o.w,quiere,k));else o.set(pos.x,pos.y+(fichaJugador()?.altura||1)*.85,pos.z,lerp(o.w,quiere,k));
  mira.set(d?d.v.x:Math.sin(face),(d?d.v.y:0)-.16,d?d.v.z:Math.cos(face)).normalize();if(EC?.hacia)mira.copy(EC.hacia);const h=L.luzOjosHacia.value;h.lerp(mira,k);if(h.lengthSq()<.01)h.copy(mira);h.normalize();if(d)L.luzOjosColor.value.set(1,.62,.24);else L.luzOjosColor.value.set(.72,.80,.92)
 }
 function actualiza(dt,base){
  if(desfase===null)DENTRO?desfase=0:despeja();const t=simTime;L.luzBase.value=base;L.luzHora.value=(t+desfase)%5400;
  racha=.16+.24*golpe(t*.31)+.6*ramp(golpe(t*.085+7),.52,.95)*(.75+.25*golpe(t*.9+3));
  {const a=actorJugador();if(a)alumbra(a.raiz,pos.x,base+pos.y,pos.z,dt)}
  aqui=cielo(pos.x,pos.z,base+pos.y+.4);suSol=sol(pos.x,pos.z,base+pos.y);
  if(DENTRO){ojo=1;renderer.toneMappingExposure=1;ojos(dt,base);return}
  // el ojo: se abre despacio en lo oscuro y se cierra deprisa al salir a la luz
  const quiere=mundo.cine?1:lerp(1.75,1,ramp(aqui,.02,.42))*lerp(1.1,1,ramp(aqui,.3,.85))*lerp(1.07,1,suSol),k=snapCamera||dt>=1?1:1-Math.exp(-dt*(quiere>ojo?.75:1.5));
  ojo=lerp(ojo,quiere,mundo.cine?1:k);renderer.toneMappingExposure=ojo
 }
 return {CLARO,LEJOS,cesped,traza,luzEn,alumbra,cielo,brillo,sol,actualiza,L,NUBES,get racha(){return racha},get aqui(){return aqui},get suSol(){return suSol}}
})();

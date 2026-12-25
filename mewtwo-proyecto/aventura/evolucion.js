// La evolución: una escena de cine en el mismo sitio donde está el Pokémon. La luz le sube por el cuerpo hasta dejarlo en silueta, la silueta se
// funde, crece y vuelve a tomar forma —ya la nueva—, y la luz se rompe. Quién se convierte en quién sale de los datos de su especie («evoluciona»).
//   EVOLUCION.de('ralts') → [{a:'kirlia',nivel:20}] · EVOLUCION.empieza('kirlia',{fin}) · En el guion: [evoluciona kirlia]
const EVOLUCION=(()=>{
 const {toma,velo,di,nota,soplo}=cine,suave=(t,a,b)=>{const k=clamp((t-a)/(b-a));return k*k*(3-2*k)};
 const de=id=>(COMBATE.DATOS.especies[id]?.evoluciona||[]).filter(e=>DATOS.pokemon[e.a]);
 // Lo que comparten todas las piezas de luz. fundido: 0, su forma; 1, una gota de luz. talla: lo que mide ahora la silueta. frente: hasta qué altura (0 a 1) lo cubre la luz
 const U={hora:{value:0},talla:{value:1},ancho:{value:.3},fundido:{value:0},frente:{value:0},rompe:{value:0},fuerza:{value:0},estalla:{value:9},sube:{value:0},rayos:{value:0},anillos:{value:0}};
 // La gota: su ancho según la altura, con un temblor que la recorre
 const GOTA=`uniform float hora,talla,ancho,fundido;
  float perfil(float t){return sqrt(max(0.,1.-(2.*t-1.)*(2.*t-1.)))*(1.12-.34*t);}
  vec3 gota(vec3 d,float t){float a=atan(d.z,d.x);return vec3(normalize(d.xz+vec2(1e-5,0.))*ancho*perfil(t)*(1.+.07*sin(a*3.+hora*5.+t*9.)+.05*sin(t*14.-hora*9.)),t*talla).xzy;}`;
 // La piel de luz: la misma malla del Pokémon, en blanco. «aSitio» pasa del mundo al sitio del personaje (los pies en el suelo, mirando al frente)
 function luzDe(alto,flota,nuevo){
  return new T.ShaderMaterial({uniforms:{...U,aSitio:{value:new T.Matrix4()},alSitio:{value:new T.Matrix4()},alto:{value:alto},flota:{value:flota},nuevo:{value:nuevo?1:0}},side:T.DoubleSide,
   vertexShader:`#include <common>
   #include <skinning_pars_vertex>
   ${GOTA}
   uniform mat4 aSitio,alSitio;uniform float alto,flota,frente,rompe,nuevo;varying float vT;varying vec3 vQ,vN,vV;
   void main(){
    #include <beginnormal_vertex>
    #include <skinbase_vertex>
    #include <skinnormal_vertex>
    #include <begin_vertex>
    #include <skinning_vertex>
    vec3 q=(aSitio*modelMatrix*vec4(transformed,1.)).xyz,n=normalize(mat3(aSitio)*mat3(modelMatrix)*objectNormal);
    float t=clamp((q.y-flota)/alto,0.,1.);vQ=q/alto;vT=t;
    if(fundido>0.||abs(talla-alto)>.0001){
     float k=talla/alto;vec3 s=vec3(q.x*k,flota+(q.y-flota)*k,q.z*k);
     float lejos=clamp(length(s.xz)/(ancho*2.4),0.,1.),r=.4*(1.-lejos),f=smoothstep(r,r+.6,fundido);   // primero se recogen los brazos, el pelo y la ropa
     vec3 g=gota(s,t);g.xz*=.965;g.y=flota+talla*(.5+(t-.5)*.97);s=mix(s,g,f);n=normalize(mix(n,normalize(vec3(s.x,(t-.5)*ancho,s.z)+1e-5),f));q=s;
    }else q+=n*alto*.0035;
    vec4 p=viewMatrix*alSitio*vec4(q,1.);vV=-p.xyz;vN=mat3(viewMatrix)*mat3(alSitio)*n;gl_Position=projectionMatrix*p;gl_Position.z-=.0006*gl_Position.w;
   }`,
   fragmentShader:`uniform float hora,frente,rompe,nuevo;varying float vT;varying vec3 vQ,vN,vV;
   float azar3(vec3 p){return fract(sin(dot(p,vec3(127.1,311.7,74.7)))*43758.5453);}
   // cristales: a cada trozo de luz le toca romperse en un momento
   vec2 trozos(vec3 p){vec3 c=floor(p),f=fract(p);float a=9.,b=9.,s=0.;for(int i=-1;i<=1;i++)for(int j=-1;j<=1;j++)for(int k=-1;k<=1;k++){vec3 o=vec3(i,j,k),h=c+o;vec3 q=o+vec3(azar3(h),azar3(h+3.1),azar3(h+7.7))-f;float d=dot(q,q);if(d<a){b=a;a=d;s=azar3(h+1.3);}else if(d<b)b=d;}return vec2(s,sqrt(b)-sqrt(a));}
   void main(){
    float borde=0.;
    if(rompe>0.){vec2 z=trozos(vQ*9.);float cae=z.x*.62+(1.-vT)*.3-rompe*1.05;if(cae<0.)discard;borde=smoothstep(.10,.0,cae)+smoothstep(.09,.02,z.y)*min(1.,rompe*5.);}
    else if(frente<1.2){float o=vT+.035*sin(vQ.x*31.+hora*6.)*sin(vQ.z*27.-hora*4.)+.03*sin(vQ.y*40.-hora*11.);if(o>frente)discard;borde=smoothstep(.13,.0,frente-o);}
    float canto=1.-abs(dot(normalize(vN),normalize(vV)));
    vec3 c=mix(vec3(.93,.975,1.),vec3(.40,.74,1.),pow(canto,1.5)*.9);c=mix(c,vec3(.74,.9,1.),.3*(.5+.5*sin(vT*17.-hora*8.)));
    c=mix(c,vec3(.45,.93,1.),clamp(borde,0.,1.)*.75);gl_FragColor=vec4(c,1.);
   }`})
 }
 let P=null;const piso=vec();   // dónde tiene los pies, en metros del mapa
 // ---- lo que hay alrededor: resplandor, rayos, columna, anillos en el suelo y motas ----
 function montaLuces(){
  const g=new T.Group(),suma=(o)=>new T.ShaderMaterial({uniforms:U,depthWrite:false,blending:T.AdditiveBlending,...o});
  const cara=new T.PlaneGeometry(2,2),CARTEL=esc=>`uniform float talla,ancho;varying vec2 v;void main(){v=position.xy;vec4 c=viewMatrix*modelMatrix*vec4(0.,talla*.5,0.,1.);c.xy+=position.xy*(${esc});gl_Position=projectionMatrix*c;}`;
  // Detrás del cuerpo: se pinta antes que él, pero después del terreno y del cielo
  const halo=new T.Mesh(cara,suma({depthTest:false,vertexShader:CARTEL('vec2(talla*2.1+ancho)'),fragmentShader:`uniform float hora,fuerza,rayos;varying vec2 v;
   void main(){float r=length(v),a=atan(v.y,v.x);float s=max(0.,1.-r),h=s*s*s*(.55+.25*exp(-r*r*16.));
    float y=pow(.5+.5*sin(a*7.+hora*.9+1.7*sin(a*3.-hora*.5)),5.)*.7+pow(.5+.5*sin(a*11.-hora*1.3),9.)*.6;
    gl_FragColor=vec4(vec3(.42,.78,1.)*h*fuerza+vec3(.62,.88,1.)*y*s*s*smoothstep(.02,.22,r)*rayos,1.);}`}));
  halo.renderOrder=8;
  const bruma=new T.Mesh(cara,suma({depthTest:false,vertexShader:CARTEL('vec2(talla*1.15+ancho*.5)'),fragmentShader:`uniform float fuerza;varying vec2 v;void main(){float s=max(0.,1.-length(v*vec2(1.35,1.)));gl_FragColor=vec4(vec3(.5,.8,1.)*s*s*.2*fuerza,1.);}`}));bruma.renderOrder=14;bruma.material.transparent=true;
  const columna=new T.Mesh(new T.CylinderGeometry(1,1,1,40,1,true).translate(0,.5,0),suma({side:T.DoubleSide,transparent:true,vertexShader:'uniform float talla,ancho;varying vec2 v;varying float c;void main(){v=uv;vec4 p=modelViewMatrix*vec4(position.x*ancho*2.,position.y*talla*5.,position.z*ancho*2.,1.);c=abs(normalize(normalMatrix*normal).z);gl_Position=projectionMatrix*p;}',
   fragmentShader:'uniform float hora,rayos;varying vec2 v;varying float c;void main(){float y=1.-v.y;gl_FragColor=vec4(vec3(.45,.8,1.)*y*y*smoothstep(0.,.09,v.y)*c*c*(.5+.5*sin(v.x*50.+sin(v.y*9.-hora*7.)*1.5))*rayos*.5,1.);}'}));columna.renderOrder=13;
  const suelo=new T.Mesh(new T.PlaneGeometry(2,2).rotateX(-PI/2).translate(0,.03,0),suma({depthTest:false,vertexShader:'uniform float talla,ancho;varying vec2 v;void main(){v=position.xz;vec4 p=modelViewMatrix*vec4(position.x*talla*2.3,position.y,position.z*talla*2.3,1.);gl_Position=projectionMatrix*p;}',
   fragmentShader:`uniform float hora,fuerza,anillos,estalla;varying vec2 v;
   float aro(float r,float q,float g){return smoothstep(g,0.,abs(r-q));}
   void main(){float r=length(v),a=atan(v.y,v.x),f=max(0.,1.-r);float l=f*f*.42*fuerza;
    for(int i=0;i<3;i++){float u=fract(hora*.42+float(i)/3.);l+=aro(r,1.-u*.92,.012+.02*u)*u*(1.-u)*2.4*anillos;}   // los que se recogen hacia él
    l+=aro(r,.46,.011)*step(.24,fract(a*.4775+hora*.13))*anillos*.75+aro(r,.56,.007)*step(.4,fract(a*.3183-hora*.09))*anillos*.6;
    float o=1.-exp(-estalla*2.6);l+=aro(r,o,.05+.07*o)*exp(-estalla*2.4)*1.7;
    gl_FragColor=vec4(vec3(.42,.8,1.)*l*smoothstep(1.,.8,r),1.);}`}));suelo.renderOrder=8;
  const N=mobile||LIGERO?130:260,az=new Float32Array(N*4),mal=mulberry(7);for(let i=0;i<az.length;i++)az[i]=mal();
  const mg=new T.BufferGeometry();mg.setAttribute('position',new T.BufferAttribute(new Float32Array(N*3),3));mg.setAttribute('az',new T.BufferAttribute(az,4));
  const motas=new T.Points(mg,suma({transparent:true,vertexShader:`attribute vec4 az;uniform float hora,talla,ancho,sube,estalla,pantalla;varying float b;varying float g;
   void main(){float a=az.x*6.2832,p=fract(az.y+hora*(.22+.3*az.w)),t=.0;vec3 q;
    if(estalla<4.){float e=1.-exp(-estalla*(1.5+2.*az.w)),y=az.y*2.-1.,r=sqrt(1.-y*y);q=vec3(cos(a)*r,y,sin(a)*r)*e*(.5+1.3*az.z)*talla;q.y+=talla*.5-estalla*estalla*.16*talla*az.w;b=exp(-estalla*(.7+.9*az.z))*(.65+.35*sin(hora*13.+az.w*40.));}
    else{float w=a+p*5.+hora*.5,r=mix(1.05,.2,p*p)*(.45+.75*az.z)*max(ancho*3.2,talla*.62);q=vec3(cos(w)*r,p*talla*1.18,sin(w)*r);b=sin(3.1416*p)*sube;}
    g=az.w;vec4 m=modelViewMatrix*vec4(q,1.);gl_Position=projectionMatrix*m;gl_PointSize=min(64.,(.6+az.z)*talla*.062*pantalla/max(.05,-m.z));}`,
   fragmentShader:'varying float b,g;void main(){vec2 p=abs(gl_PointCoord*2.-1.);float e=max(0.,1.-length(p)),s=max(0.,1.-(p.x*p.y*26.+max(p.x,p.y)));float l=e*e*.5+s*s;if(l*b<.01)discard;gl_FragColor=vec4(mix(vec3(.5,.85,1.),vec3(1.,.97,.86),g)*l*b*1.5,1.);}'}));
  motas.material.uniforms={...U,pantalla:{value:900}};motas.renderOrder=15;
  const semilla=new T.Mesh(new T.SphereGeometry(1,mobile?28:44,mobile?22:34),new T.ShaderMaterial({uniforms:U,vertexShader:`${GOTA}
   varying vec3 vN,vV;varying float vT;void main(){float t=position.y*.5+.5,k=smoothstep(.25,.95,fundido);vec3 q=gota(position,t);q.xz*=k*.99;vT=t;vec4 p=modelViewMatrix*vec4(q,1.);vV=-p.xyz;vN=normalMatrix*normalize(vec3(position.x,position.y*.6,position.z));gl_Position=projectionMatrix*p;}`,
   fragmentShader:'uniform float hora;varying vec3 vN,vV;varying float vT;void main(){float c=1.-abs(dot(normalize(vN),normalize(vV)));vec3 o=mix(vec3(.93,.975,1.),vec3(.40,.74,1.),pow(c,1.5)*.9);gl_FragColor=vec4(mix(o,vec3(.74,.9,1.),.3*(.5+.5*sin(vT*17.-hora*8.))),1.);}'}));
  semilla.renderOrder=11;const todo=[halo,suelo,semilla,columna,bruma,motas];for(const o of todo)o.frustumCulled=false;g.add(...todo);return {g,semilla,motas}
 }
 const mulberry=s=>()=>{s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return ((t^t>>>14)>>>0)/4294967296};
 // Un Pokémon de la escena, con su piel de luz
 function actor(id,forma,nuevo){
  const ficha=FICHA(id,forma??undefined),cap=ficha.capacidades,c=cuerpoNuevo(),sitio=new T.Group(),x=creaPersonaje(id,forma??Object.keys(DATOS.pokemon[id].formas||{})[0]??null,{dueño:'rival',alPaso(){}});
  x.setForma?.(forma??null);x.raiz.removeFromParent();sitio.add(x.raiz);x.raiz.visible=true;c.vuelo=cap.levita?1:0;const flota=cap.levita?ficha.altura*.1:0,mat=luzDe(ficha.altura,flota,nuevo),pieles=[],suyas=[];
  x.raiz.traverse(o=>{if(o.isMesh)suyas.push(o)});
  for(const o of suyas){if(o.visible&&!o.material.transparent&&o.material.blending===T.NormalBlending&&(o.userData.conLuz||o.isSkinnedMesh)){let l;if(o.isSkinnedMesh){l=new T.SkinnedMesh(o.geometry,mat);l.bind(o.skeleton,o.bindMatrix)}else l=new T.Mesh(o.geometry,mat);l.position.copy(o.position);l.quaternion.copy(o.quaternion);l.scale.copy(o.scale);l.frustumCulled=false;l.renderOrder=12;l.visible=false;o.parent.add(l);pieles.push(l)}o.renderOrder=10}
  scene.add(sitio);return {id,ficha,x,c,sitio,mat,flota,pieles,suyas:suyas.map(o=>({o,v:o.visible})),t:Math.random()*5,saluda:0,
   ve(cuerpo,luz){for(const {o,v} of this.suyas)o.visible=cuerpo&&v;for(const l of pieles)l.visible=luz},
   listo(){return this.suyas.every(({o,v})=>!v||o.material.visible)}}
 }
 function vive(a,dt){
  const c=a.c;a.t+=dt;c.tiempo=a.t;c.pos.set(0,a.flota+(a.flota?.02*Math.sin(a.t*1.3):0),0);c.cara=0;c.adelante.set(0,0,1);
  if(a.saluda>0){a.saluda=Math.max(0,a.saluda-dt);c.saludo=Math.sin(PI*clamp(1-a.saluda/2.4))**.55}else c.saludo=0;
  a.x.animate(c,dt);a.x.updateAttack?.(dt,c);a.sitio.updateMatrixWorld(true);a.mat.uniforms.alSitio.value.copy(a.sitio.matrixWorld);a.mat.uniforms.aSitio.value.copy(a.sitio.matrixWorld).invert()
 }
 // Hacia dónde mirar para que la cámara tenga sitio: sin árboles, rocas ni cuestas por medio. Si da igual, hacia donde ya mira la cámara
 function despejado(x,z,lejos){
  let mejor=0,nota=-1e9;const y0=terreno.altura(x,z),ya=Math.atan2(cam.position.x-x,cam.position.z-z);
  for(let i=0;i<16;i++){const a=ya+i/16*TAU;let n=-.25*Math.min(i,16-i)/8;
   for(const [ab,pe] of [[-.7,.5],[-.35,.8],[0,1],[.35,.8],[.7,.5]])for(let k=1;k<=6;k++){const r=lejos*k/6,px=x+Math.sin(a+ab)*r,pz=z+Math.cos(a+ab)*r;
    const sube=terreno.altura(px,pz)-y0-.16*r;if(sube>0)n-=pe*Math.min(2,sube*2.5);for(const s of terreno.cerca(px,pz)){const d=Math.hypot(px-s.x,pz-s.z)-(s.r||.3);if(d<.35)n-=pe*1.2}}
   if(n>nota){nota=n;mejor=a}}
  return mejor
 }
 // ---- la cámara: ángulo desde el frente, distancia y altura en veces lo que mide, y a qué altura mira ----
 function plano(ang,lejos,alto,mira,talla=U.talla.value){
  if(talla<.7)alto+=(.7-talla)*.9;   // a los muy pequeños, desde más arriba: la hierba les llega a la cabeza
  const a=P.cara+ang,r=talla*lejos,x=piso.x+Math.sin(a)*r,z=piso.z+Math.cos(a)*r,sube=k=>piso.y+(terreno.altura(lerp(piso.x,x,k),lerp(piso.z,z,k))+.05-piso.y)/k;
  let s=Math.max(terreno.altura(x,z),terreno.nivel(x,z))+Math.max(.12,talla*.09);for(let k=.25;k<.99;k+=.12)s=Math.max(s,Math.min(piso.y+talla*2.2,sube(k)));   // que ninguna cuesta le tape los pies
  toma.ojo.set(x,Math.max(s,piso.y+talla*alto),z);toma.mira.set(piso.x,piso.y+talla*mira,piso.z)
 }
 const acorde=(l,v,dura,tarda=0)=>l.forEach((f,i)=>nota(f,[[0,0],[.02+tarda*i,0],[.05+tarda*i,v],[dura*.5,v*.45],[dura,0]],{tipo:i%2?'sine':'triangle'}));
 // Pone al jugador en su nueva forma, donde estaba. Se hace en pleno destello: preparar al personaje puede tardar un momento
 function cambia(){
  if(!P||P.hecho)return;P.hecho=true;const {x,z}=P;eligePersonaje(P.a,P.forma);pos.set(x,floorY(),z);vel.set(0,0,0);vy=0;face=P.cara;player.visible=false
 }
 const T0=2.3,T1=2.1,T2=4.6,T3=1.9,T4=3.7;
 function haz(a,forma=null){
  const id=idJugador(),y=Math.max(terreno.altura(pos.x,pos.z),terreno.nivel(pos.x,pos.z));
  P={a,forma,x:pos.x,z:pos.z,hecho:false,de:id,nombre:prota.esProta(id)?prota.nombre:DATOS.pokemon[id].nombre};piso.set(pos.x,y,pos.z);
  const A=P.A=actor(id,seleccion.forma??null,false),B=P.B=actor(a,forma,true),hA=A.ficha.altura,hB=B.ficha.altura,rA=A.ficha.cuerpo.radio*1.15,rB=B.ficha.cuerpo.radio*1.15;
  P.cara=despejado(pos.x,pos.z,hB*3.4);P.luces=montaLuces();
  const pisa=()=>{for(const o of [A.sitio,B.sitio,P.luces.g])o.position.set(piso.x,piso.y-bosque.base,piso.z)};pisa();   // el mapa sube y baja para que el jugador esté siempre a la misma altura
  for(const o of [A.sitio,B.sitio,P.luces.g])o.rotation.y=P.cara;scene.add(P.luces.g);A.ve(true,false);B.ve(false,false);
  const talla=(h,r)=>{U.talla.value=h;U.ancho.value=r},va=(dt)=>{pisa();U.hora.value+=dt;P.luces.motas.material.uniforms.pantalla.value=canvas.height;vive(A,dt);if(P.nace)vive(B,dt)};
  Object.assign(U.hora,{value:0});talla(hA,rA);for(const k of ['fundido','frente','rompe','fuerza','sube','rayos','anillos'])U[k].value=0;U.estalla.value=9;P.luces.semilla.visible=false;
  const ini=[0,T0,T0+T1,T0+T1+T2,T0+T1+T2+T3];
  const planos=[
   {dura:T0,entra(){velo.negro=1;player.visible=false;di('',P.nombre?'¿Qué le pasa a '+P.nombre+'?':'…')},va(t,u,dt){va(dt);
    velo.negro=1-suave(t,0,.45);P.oscuro=.45*suave(t,.7,T0);U.sube.value=suave(t,.9,T0)*.8;U.fuerza.value=.22*suave(t,1,T0);U.anillos.value=.5*suave(t,1.2,T0);toma.fov=34;plano(.42-.1*u,lerp(2.9,2.55,u),.62,.44)}},
   {dura:T1,entra(){A.ve(true,true)},va(t,u,dt){va(dt);
    const k=suave(t,.05,T1-.25);U.frente.value=lerp(-.06,1.25,k);P.oscuro=lerp(.45,.72,k);U.sube.value=.8+.2*k;U.fuerza.value=.22+.6*k;U.anillos.value=.5+.5*k;U.rayos.value=.25*k;toma.fov=32;plano(-.5+.24*u,lerp(2.5,2.75,u),lerp(.18,.3,u),lerp(.4,.52,u));toma.tiembla=.15*k}},
   {dura:T2,entra(){di();U.frente.value=2;A.ve(false,true);P.luces.semilla.visible=true},va(t,u,dt){
    va(dt);const f=suave(t,.35,1.55),n=suave(t,2.35,4.1),late=.03*Math.sin(t*9)*f*(1-n),g=suave(t,1.05,2.75),h=lerp(hA,hB,g)*(1+late)+.06*hB*Math.sin(PI*suave(t,2.5,3.6));
    if(t>1.9&&!P.nace){P.nace=true;vive(B,dt)}
    if(P.nace){A.ve(false,false);B.ve(false,true)}
    talla(h,lerp(rA,rB,g)*(1+.12*Math.sin(PI*g)));U.fundido.value=P.nace?1-n:f;P.luces.semilla.visible=U.fundido.value>.05;
    P.oscuro=.72+.06*f;U.fuerza.value=.82+.35*f+.15*Math.sin(t*7)*f;U.rayos.value=.25+.75*suave(t,.6,2.2);U.anillos.value=1;U.sube.value=1;
    toma.fov=lerp(32,36,u);plano(-.26+1.0*suave(t,0,T2),lerp(2.75,2.9,u),lerp(.3,.42,u),.5,lerp(hA,hB,suave(t,.7,3)));toma.tiembla=.2+.5*suave(t,1,3.2)}},
   {dura:T3,entra(){P.nace=true;A.ve(false,false);B.ve(true,true);U.fundido.value=0;talla(hB,rB);P.luces.semilla.visible=false;U.estalla.value=0;velo.blanco=.92},va(t,u,dt){
    if(t>.03)cambia();P.rotos=(P.rotos||0)+Math.min(dt,.05);const q=P.rotos;va(Math.min(dt,.05));U.estalla.value=q;velo.blanco=.92*(1-suave(q,.06,.6));U.rompe.value=.0001+suave(q,.3,1.55);if(U.rompe.value>=.999)B.ve(true,false);
    P.oscuro=.78*(1-suave(q,.2,1.7));U.fuerza.value=1.2*(1-suave(q,.2,1.6));U.rayos.value=1.3*(1-suave(q,.1,1.3));U.anillos.value=1-suave(q,0,.5);U.sube.value=0;
    toma.fov=38;plano(.34-.12*u,lerp(2.25,2.5,u),lerp(.16,.24,u),lerp(.5,.54,u));toma.tiembla=.9*Math.exp(-q*3.4)}},
   {dura:T4,entra(){cambia();B.ve(true,false);U.fuerza.value=U.rayos.value=U.anillos.value=0;P.oscuro=0;velo.blanco=0;B.saluda=2.4;B.x.playVoice?.('saludo',.7);const n=FICHERO_(a,forma);di('',P.nombre&&P.nombre!==n?'¡'+P.nombre+' evolucionó a '+n+'!':'¡Ahora es '+n+'!')},va(t,u,dt){
    va(dt);P.rotos+=dt;U.estalla.value=P.rotos;toma.fov=36;plano(-.28+.16*u,lerp(2.9,2.6,u),.6,.46);
    const m=suave(t,T4-1.05,T4);toma.mezcla=1-m;velo.barras=1-m;if(m>0&&!P.suelta){P.suelta=true;di();player.visible=true;B.ve(false,false);U.estalla.value=9}}}
  ];
  // Una subida que se va llenando, el silencio, y el acorde abierto cuando la luz se rompe. Todo son notas hechas aquí
  const D=[293.66,369.99,440,554.37,587.33,739.99,880,1108.73];
  const sonidos=[
   [.05,()=>{ambiente.volumen=.35}],[.9,()=>{nota(146.8,[[0,0],[1.2,.07],[T0+T1,.13],[T0+T1+1,0]],{tipo:'triangle',vibra:[4.5,7]});soplo([[0,0],[1.6,.1],[T1+T0-.9,.24],[T1+T0,0]],[[0,300],[T1+T0-1,1900]],{ritmo:.5})}],
   ...[0,1,2,3,4,5].map(i=>[1.05+i*.21,()=>nota(D[i%4]*2,[[0,0],[.01,.03+.004*i],[.7,0]])]),
   ...[0,1,2,3,4,5,6,7].map(i=>[T0+.1+i*.22,()=>nota(D[i],[[0,0],[.02,.075],[.9,0]],{tipo:'triangle'})]),
   [ini[2],()=>{nota(73.4,[[0,0],[.1,.3],[1.6,.22],[T2,0]],{hasta:146.8,vibra:[6,10]});nota(220,[[0,0],[1.4,.05],[T2-.35,.17],[T2-.02,0]],{hasta:880,tipo:'triangle',vibra:[7,14]});nota(329.6,[[0,0],[1.8,.03],[T2-.35,.1],[T2-.02,0]],{hasta:1318.5,vibra:[7.5,14]});soplo([[0,.06],[T2-.4,.5],[T2-.02,0]],[[0,260],[T2,5200]],{ritmo:.7})}],
   ...Array.from({length:14},(_,i)=>{const t=.3+3.9*(1-(1-i/14)**1.55);return [ini[2]+t,()=>nota(D[(i*3)%8]*(i>8?2:1),[[0,0],[.008,.035+.003*i],[.45,0]])]}),
   [ini[3]+.02,()=>{nota(62,[[0,0],[.012,.8],[.4,.35],[1.9,0]],{hasta:30});soplo([[0,0],[.01,.9],[.35,.3],[1.6,0]],[[0,7000],[1.5,500]],{ritmo:1});acorde([293.66,440,587.33,739.99,880,1174.66],.1,4.6,.035)}],
   ...[0,1,2,3,4,5,6].map(i=>[ini[3]+.3+i*.13,()=>nota(1174.66*[1,1.26,1.5,1.89,2,2.52,3][i],[[0,0],[.006,.035],[.8,0]],{ladea:i%2?.5:-.5})]),
   [ini[4]+.05,()=>{for(const [i,f,q] of [[0,587.33,.16],[.17,587.33,.12],[.34,739.99,.16],[.51,880,.2],[.85,739.99,.14],[1.02,1174.66,.9]])for(const [m,v] of [[1,.12],[.5,.07],[1.5,.035]])nota(f*m,[[0,0],[i+.001,0],[i+.02,v],[i+q+.1,v*.6],[i+q+.75,0]],{tipo:'triangle'});ambiente.volumen=.7}]
  ];
  return {planos,sonidos,
   monta(){P.nace=false;P.suelta=false;vive(B,.016);vive(A,.016);B.ve(true,true);A.ve(true,true);P.luces.semilla.visible=true;try{renderer.compile(scene,cam)}catch{}B.ve(false,false);A.ve(true,false);P.luces.semilla.visible=false;player.visible=false},
   salta(){cambia()},
   desmonta(){cambia();player.visible=true;const q=P;P=null;for(const o of [q.A,q.B]){o.x.stopEffects?.();for(const l of o.pieles)l.removeFromParent();o.mat.dispose();scene.remove(o.sitio);o.x.dispose?.()}
    q.luces.g.traverse(o=>{o.geometry?.dispose();o.material?.dispose()});scene.remove(q.luces.g);renderer.shadowMap.needsUpdate=true;pos.set(q.x,floorY(),q.z);face=q.cara;camYaw=q.cara+.35;pitch=camPitch=.14;camTarget=null;resetOrbit()}}
 }
 const FICHERO_=(id,forma)=>{const f=FICHA(id,forma??undefined);return f.nombreForma||f.nombre};
 // El bosque se apaga un poco para que la luz mande (después de luz.js, que pone la exposición en cada cuadro)
 const dibuja=santuario.actualiza;santuario.actualiza=dt=>{dibuja(dt);if(P?.oscuro)renderer.toneMappingExposure*=1-P.oscuro};
 function empieza(a,{forma=null,fin}={}){
  if(cine.activa||mundo.simula||mundo.pelea||!DATOS.pokemon[a]||a===idJugador())return false;
  partida.espera(true);let e;try{e=haz(a,forma)}catch(x){console.error('Evolución: '+x.message);P=null;partida.espera(false);return false}
  return cine.empieza(e,()=>{partida.espera(false);mundo.alCambiar?.(fichaJugador());fin?.()})
 }
 return {de,empieza,get activa(){return !!P}}
})();

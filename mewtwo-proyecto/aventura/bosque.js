// El bosque: une terreno, plantas y ambiente, y pone las reglas para moverse por él (ver src/nucleo/mundo.js).
const LUGARES_VISTOS='aventura-lugares'+(MAPA.id==='bosque-prueba'?'':'-'+MAPA.id);
const bosque=(()=>{
 const {altura,nivel,hondo,gradiente,limite,suelo,cerca,contacto,SUBE,PENDIENTE,LUGARES}=terreno;
 // Fuera la sala: aquí manda el bosque
 for(const o of scene.children)if(o.userData.salaInterior)o.visible=false;
 ground.visible=false;if(gfx.shadows>0)pools.forEach(o=>o.visible=false);
 const grupo=new T.Group();scene.add(grupo);
 terreno.construye(grupo);grupo.add(vegetacion.grupo,ambiente.grupo);
 scene.background=ambiente.COL.niebla.clone();scene.fog=new T.FogExp2(ambiente.COL.niebla,ambiente.DENSIDAD);
 cam.near=.07;cam.far=420;cam.updateProjectionMatrix();
 // Luz: sol de la mañana, muy inclinado, y la del cielo
 for(const o of scene.children)if(o.isDirectionalLight&&o!==keyLight)o.visible=false;else if(o.isHemisphereLight){o.color.set(0xcfe4ee);o.groundColor.set(0x6d7a45);o.intensity=2.05}
 keyLight.color.set(0xffe6c2);keyLight.intensity=4.3;
 const SOL=ambiente.SOL,LEJOS=45;
 if(gfx.shadows>0){
  const s=keyLight.shadow,r=vegetacion.LADO_SOMBRA;s.mapSize.setScalar(mobile?1024:gfx.shadows>2?gfx.preset==='ultra'&&renderer.capabilities.maxTextureSize>=8192?6144:4096:2048);
  Object.assign(s.camera,{left:-r,right:r,top:r,bottom:-r,near:4,far:95});s.camera.updateProjectionMatrix();s.bias=-.0006;s.normalBias=.035;
  renderer.shadowMap.autoUpdate=false   // las pide «actualiza»
 }

 // ---- el suelo bajo el jugador está siempre a 0: lo que se mueve es el bosque ----
 const levita=()=>fichaJugador().capacidades.levita,previo=vec(),seco=vec();
 let base=terreno.suelo(pos.x,pos.z,1e9,fichaJugador().capacidades.levita),bajo=.2,aqui=null,aparece=false;
 grupo.position.y=-base;
 const frena=(nx,nz,p,vs)=>{const c=(p.x-previo.x)*nx+(p.z-previo.z)*nz;if(c>0){p.x-=nx*c;p.z-=nz*c}quita(nx,nz,vs)};
 const quita=(nx,nz,vs)=>{for(const v of vs){const c=v.x*nx+v.z*nz;if(c>0){v.x-=nx*c;v.z-=nz*c}}};
 // ---- nadar: quien tiene «calado» en su ficha flota con los pies a esa profundidad. El agua empuja como un muelle: al caer se hunde y vuelve a subir ----
 const flota={y:0,v:0,cae:0,t:0,moja:0};
 const calado=()=>{const c=fichaJugador().capacidades;return c.levita?0:c.calado||0};
 // Suelo que pisa el jugador: el de verdad o, donde el agua lo cubre, la altura a la que flota (la de un salto de agua de arriba no cuenta desde abajo)
 function apoyo(x,z,y,lev){
  const h=suelo(x,z,y,lev),c=calado();if(!c)return h;const n=nivel(x,z)-c;return n>h&&(y>1e8||n<y+.8)?Math.max(h,n+flota.y):h
 }
 function flotar(dt,enPie){
  const c=calado(),n=nivel(pos.x,pos.z),agua_=n-base,h=c?hondo(pos.x,pos.z):0,dentro=c>0&&h>0&&n-base<c+1.2&&base+pos.y<n;
  if(dentro&&enPie&&flota.cae<-1.2&&h>c*.7){flota.v+=flota.cae*.62;flota.cae=0}
  flota.cae=enPie?0:vy;
  if(dentro&&h>c*.8){flota.t+=dt;const pasos=Math.max(1,Math.ceil(dt*120)),k=dt/pasos;for(let i=0;i<pasos;i++){flota.v+=(-30*flota.y-5.2*flota.v)*k;flota.y+=flota.v*k}flota.y=clamp(flota.y,-Math.max(.12,Math.min(h-c,c*1.5)),.12*c)}
  else flota.y=flota.v=0;
  // Quien nada de verdad («velocidadNado») sale del agua como un delfín: en ese salto sigue siendo nado
  const q=dentro&&enPie?ramp(h,c*.86,c*1.12):!enPie&&h>c&&mundo.nado>.5&&fichaJugador().capacidades.velocidadNado&&n-base<c+.3?1:0;mundo.nado=lerp(mundo.nado,q,1-Math.exp(-dt*12));if(mundo.nado<.002)mundo.nado=0;mundo.agua=Math.max(0,agua_);
  flota.moja=mundo.nado>.5?1:Math.max(0,flota.moja-dt/40);return mundo.nado
 }
 // Se sacude el agua: gotas en todas direcciones, y cada vez queda menos
 mundo.sacude=()=>{if(flota.moja<.05)return;const f=fichaJugador();agua.sacudida(pos.x,base+pos.y+f.altura*.42,pos.z,f.cuerpo.radio,Math.ceil(5*flota.moja));if(simTime-flota.ruido>.09){flota.ruido=simTime;hiss(.07,2600,900,.05*flota.moja)}flota.moja-=.012};flota.ruido=0;
 function limita(p,_,...vs){
  const f=fichaJugador(),radio=f.cuerpo.radio*.8,y=base+p.y,dx=p.x-previo.x,dz=p.z-previo.z;
  if(p===pos&&(aparece||dx*dx+dz*dz>4)){previo.copy(p);aparece=true;return}   // apareció en otro sitio: «paso» lo pone sobre lo que haya allí
  if(dx*dx+dz*dz<4&&(dx||dz)){
   const h=altura(p.x,p.z),g=gradiente(p.x,p.z),m=Math.hypot(g.x,g.z);
   if(y<h+.3&&(hondo(p.x,p.z)<.15||hondo(p.x,p.z)<calado()*1.1||!calado()||nivel(p.x,p.z)>y+calado()+.8)){
    if(m>PENDIENTE)frena(g.x/m,g.z/m,p,vs);                                                    // cuesta demasiado empinada
    if(!f.capacidades.levita&&!f.capacidades.calado&&hondo(p.x,p.z)>f.altura*.42&&m>.02)frena(-g.x/m,-g.z/m,p,vs)                 // agua honda
   }
  }
  for(const s of cerca(p.x,p.z)){
   const c=contacto(s,p.x,p.z);if(c.alto!==undefined&&y>=c.alto-SUBE||y>=s.tope||c.d>=s.r+radio||y+f.altura<s.bajo)continue;   // bajo: se pasa por debajo (el techo de una cueva)
   p.x+=c.nx*(s.r+radio-c.d);p.z+=c.nz*(s.r+radio-c.d);const golpe=p===pos?-(vel.x*c.nx+vel.z*c.nz):0;quita(-c.nx,-c.nz,vs);
   if(golpe>2.4){vel.x+=c.nx*golpe*.28;vel.z+=c.nz*golpe*.28;sueltos.choque(s.x??p.x,y,s.z??p.z,golpe,!s.a&&c.alto===undefined&&s.bajo===undefined&&s.tope>base+2.5)}   // choca de frente: rebota un poco
  }
  for(const [nx,nz] of limite(p)||[])quita(nx,nz,vs);
  if(p===pos)previo.copy(p)
 }
 // El mundo sube o baja d metros respecto al jugador
 function mueveMundo(d,conJugador){
  base+=d;grupo.position.y=-base;look.y-=d;camAntes.y-=d;for(const q of fx)q.o.position.y-=d;for(const q of embers)q.pos.y-=d;
  if(conJugador)pos.y-=d
 }
 // ---- volar: mantener Espacio sube, Q (o su botón) baja, y dos toques de Espacio (o el botón de levitar) bajan hasta el suelo; por encima de 2,6 m se queda flotando al soltar ----
 const TECHO=MAPA.techo||38;   // metros sobre el agua
 let meta=null,sube=0,bajando=false,posando=false,ritmo=1.35;
 mundo.posa=()=>meta!==null&&(posando=true);
 const minimo=()=>clamp(fichaJugador().altura*3.5,.7,2.05);   // a qué altura se queda al empezar a volar: un pájaro pequeño, más bajo
 function vuelo(dt,volando){
  const m=minimo();if(!volando){meta=null;sube=0;posando=false;return m}
  if(keys.Space)posando=false;const abajo=bajando||posando;
  const fl=floorY();if(meta===null)meta=base+Math.max(m,pos.y);
  if(keys.Space&&pos.y>m+.55&&!levitate){levitate=true;$('levitate')?.classList.add('on')}
  sube=lerp(sube,(keys.Space&&pos.y>(m<2?.12:m*.83)?m<2?5:7.5:0)-(abajo?m<2?5:8:0),1-Math.exp(-dt*(pos.y<m+.55?5:2.8)));   // sube y baja con impulso: no arranca ni para en seco
  meta=Math.min(TECHO,meta+sube*dt);
  if(!abajo)meta=Math.max(meta,(m<2?Math.max(base,altura(pos.x+vel.x*.36,pos.z+vel.z*.36)):base)+m*.63);   // el que vuela bajo mira adelante para no rozar las cuestas
  else if(pos.y<fl+Math.min(.45,m*.35)){levitate=posando=false;$('levitate')?.classList.remove('on')}   // llegó al suelo
  meta=Math.max(meta,base+fl);return meta-base+.13*Math.sin(simTime*1.15)*clamp((pos.y-2.2)/3)   // flotando arriba, el aire lo mece
 }
 const baja=v=>{bajando=v&&!paused};
 addEventListener('keydown',e=>{if(e.code==='KeyQ')baja(true)},true);addEventListener('keyup',e=>{if(e.code==='KeyQ')baja(false)},true);addEventListener('blur',()=>baja(false));
 let ultimo=vec();
 function paso(dt){
  const f=fichaJugador(),lev=levita(),fl=floorY(),enPie=pos.y<=fl+.005&&vy<=0,salto=Math.hypot(pos.x-ultimo.x,pos.z-ultimo.z)>2;ultimo.copy(pos);aparece=false;
  const nada=flotar(dt,enPie),d=apoyo(pos.x,pos.z,salto?1e9:base+pos.y,lev)-base;
  if(salto){mueveMundo(d,false);snapCamera=true}
  else if(d<0)mueveMundo(d,!enPie||-d>(nada>.3?.5:0)+Math.max(.03,vel.length()*dt*1.25+.012));   // borde de una roca: se cae; cuesta abajo: se pisa
  else if(d>0){mueveMundo(d,true);pos.y=Math.max(fl,pos.y)}
  const h=altura(pos.x,pos.z),g=gradiente(pos.x,pos.z),m=Math.hypot(g.x,g.z),encima=base>h+.05&&nada<.02&&!(calado()&&base<nivel(pos.x,pos.z)-.02);
  if(nada>.5&&vy>0){const tope=(f.capacidades.velocidadNado?4.3+.35*vel.length():2.1)*Math.sqrt(f.altura)*(sprintMix>.5?1.25:1);if(vy>tope)vy=tope}   // desde el agua no hay de dónde saltar: solo un brinco
  // En una pared casi vertical no se aguanta de pie: resbala
  if(enPie&&!encima&&m>PENDIENTE*1.12){pos.x-=g.x/m*dt*2.4;pos.z-=g.z/m*dt*2.4}
  // Cuánto corre y cuánto responde: cuesta arriba y con agua por las piernas va más despacio; cuesta abajo, algo más deprisa. En un
  // salto apenas se cambia de rumbo. Volando alto hay inercia: tarda en coger velocidad, sigue un poco al soltar y gira en curvas
  // amplias; en picado gana velocidad y al subir la pierde.
  const alado=!lev&&f.capacidades.vuela&&pos.y>fl+.3,aire=lev||alado,arriba=lev?clamp((pos.y-1.2)/3.5):alado?.8*clamp((pos.y-.4)/1.6):0,v=vel.length(),A=mundo.agarre,N=f.capacidades.velocidadNado;let quiere=1.35;
  if(aire)quiere*=lerp(1,1.5,clamp((pos.y-2)/8))*(1+arriba*(vy<0?-.045*Math.max(vy,-8):-.018*Math.min(vy,8)));
  else if(nada>.02)quiere*=lerp(1-.4*clamp(hondo(pos.x,pos.z)/(f.altura*.4)),N?N/f.velocidad:.43,nada);
  else if(enPie&&v>.2)quiere*=clamp(1-(encima?0:.42*(g.x*vel.x+g.z*vel.z)/v),.62,1.16)*(encima?1:1-.4*clamp(hondo(pos.x,pos.z)/(f.altura*.4)));
  ritmo=lerp(ritmo,quiere,1-Math.exp(-dt*(arriba?1.6:5)));mundo.ritmo=ritmo;
  A.acelera=aire?lerp(.7,.27,arriba):enPie?lerp(.72,N?.4:.24,nada):.28;A.frena=aire?lerp(.6,.26,arriba):enPie?lerp(.8,N?.16:.13,nada):.1;A.gira=aire?lerp(1,.3,arriba*clamp(v/5)):enPie?lerp(1,N?.62:.42,nada):.5;
  // Cuerpo inclinado con la cuesta
  const c=Math.cos(face),s=Math.sin(face),k=encima||nada>.3||!enPie&&!lev?0:lev?.25:.6,sua=1-Math.exp(-dt*9);
  mundo.cuesta.x=lerp(mundo.cuesta.x,-Math.atan(clamp(g.x*s+g.z*c,-1,1))*k,sua);mundo.cuesta.z=lerp(mundo.cuesta.z,Math.atan(clamp(g.x*c-g.z*s,-1,1))*k,sua);
  // Si cae en lo hondo, vuelve a la orilla (las olas y salpicaduras están en agua.js)
  const agua_=hondo(pos.x,pos.z);
  if(!lev&&!f.capacidades.calado&&agua_>.02&&!encima&&enPie){
   if(agua_>f.altura*.8){pos.copy(seco);vel.set(0,0,0);say('Demasiado hondo',1.4);hiss(.5,900,240,.3)}
  }else if(agua_<-.05&&enPie)seco.copy(pos);
  visita()
 }

 // ---- lugares por descubrir ----
 const vistos=new Set((()=>{try{return JSON.parse(localStorage.getItem(LUGARES_VISTOS))||[]}catch{return []}})().filter(i=>LUGARES.some(l=>l.id===i)));
 const recuerda=()=>{aqui=null;try{localStorage.setItem(LUGARES_VISTOS,JSON.stringify([...vistos]))}catch{}};
 function visita(){
  if(mundo.cine||mundo.simula)return;
  const l=LUGARES.find(l=>pos.y<14&&Math.hypot(pos.x-l.x,pos.z-l.z)<l.r&&!(base>l.tope));
  if(!l){if(aqui&&Math.hypot(pos.x-aqui.x,pos.z-aqui.z)>aqui.r+3)aqui=null;return}
  if(l===aqui)return;const nuevo=!vistos.has(l.id);
  if(nuevo){vistos.add(l.id);recuerda();if(!musica.frase(true))[523.25,783.99,1046.5].forEach((q,i)=>tone(q,q,.7,.045,'sine',i*.13));espacio.tiembla(18)}
  aqui=l;mundo.alDescubrir?.(vistos.size,LUGARES.length);mundo.alLlegar?mundo.alLlegar(l.nombre,nuevo):say(l.nombre,1.6)
 }

 // ---- cámara para explorar: más atrás, centrada y sin mira ----
 const encuadres=new WeakMap();
 function encuadre(v){
  if(!encuadres.has(v)){const k=lerp(1.6,1.12,clamp((v.tamaño-.5)/1.42));encuadres.set(v,{...v,tamaño:v.tamaño*k,radio:v.radio*1.15,mira:v.mira*1.12+.04,miraVertical:v.miraVertical*1.12+.04,hombro:[0,0],hombroVertical:[0,0]})}
  return MAPA.paredes?junto(encuadres.get(v)):encuadres.get(v)
 }
 // Al pie de una pared, o dentro de una cueva, la cámara se acerca en lugar de meterse en la roca o subir por encima
 let brazo=1,relojBrazo=0;const corto={};
 function junto(v){
  const r=Math.max(v.radio,camZoom*v.tamaño*1.06),cp=Math.cos(camPitch),sp=Math.sin(camPitch),sx=Math.sin(camYaw)*cp,sz=Math.cos(camYaw)*cp,techos=base+look.y<11.6?cerca(look.x,look.z).filter(s=>s.bajo!==undefined):[];let libre=r;
  for(let i=1;i<=16;i++){
   const t=i/16*r,x=look.x+sx*t,z=look.z+sz*t,y=look.y+sp*t;
   if(altura(x,z)-base-look.y>t*.85+.12||techos.some(s=>base+y>s.bajo-.9&&Math.hypot(x-s.x,z-s.z)<s.r+1.6)){libre=Math.max(.62,t-r/16-.12);break}
  }
  const dt=clamp(simTime-relojBrazo,0,.1);relojBrazo=simTime;const k=libre/r;brazo=snapCamera?k:lerp(brazo,k,1-Math.exp(-dt*(k<brazo?16:2.6)));if(brazo>.995)return v;
  Object.assign(corto,v);for(const c of ['tamaño','radio','radioVertical'])corto[c]=v[c]*brazo;return corto
 }
 function bajoCamara(s,c,r,dt,ya){
  let m=-r,tope=-r;for(let i=1;i<=7;i++){const t=i/7,x=look.x+s*r*t,z=look.z+c*r*t,h=Math.max(altura(x,z),nivel(x,z))-base-look.y;m=Math.max(m,(h+.1+.2*t)/t);tope=Math.max(tope,(h+.05)/t)}
  m=Math.min(m,r*.92);bajo=ya?m:Math.max(Math.min(tope,m),lerp(bajo,m,1-Math.exp(-dt*(m>bajo?14:5))));   // suave, pero nunca bajo tierra
  return look.y+bajo
 }
 // Polvo que levantan los pies al despegar y al caer: más cuanto más fuerte (v, en m/s). En el agua no: ahí salpica (agua.js)
 function polvo(v){
  if(hondo(pos.x,pos.z)>-.03&&base<nivel(pos.x,pos.z)+.06)return;
  const f=fichaJugador(),r=f.cuerpo.radio,k=clamp(v/8,.2,1.4)*Math.cbrt((f.capacidades.masa||9)/9),n=Math.round((mobile?4:7)*clamp(k+.4,.7,1.6)),giro=Math.random()*TAU;
  for(let i=0;i<n;i++){
   const a=giro+i/n*TAU+.5*Math.random(),t=(.1+.1*Math.random())*(.6+k*.7),d=r*(1.1+1.7*k*Math.random()),x=pos.x+Math.cos(a)*r*.6,z=pos.z+Math.sin(a)*r*.6,o=pinta(toma('humo',()=>new T.Sprite(new T.SpriteMaterial({map:glowTex,transparent:true,depthWrite:false}))),i%3?0xa8946c:0x8d8a5c,0),y0=floorY()+t*.35;
   o.position.set(x,y0,z);o.scale.setScalar(t);scene.add(o);
   fade(o,.45+.35*Math.random(),u=>{const s=1-(1-u)**3;o.position.x=x+Math.cos(a)*d*s;o.position.z=z+Math.sin(a)*d*s;o.scale.setScalar(t*(1+1.6*s));o.material.opacity=.34*(1-u)*Math.min(1,u*12+.3)})
  }
 }
 Object.assign(mundo,{abierto:true,sueloEn:(x,z)=>suelo(x,z,base+.12,false)-base,polvo,limita,paso,vuelo,alivia:vegetacion.alivia,informe:()=>'bosque, detalle reducido '+vegetacion.nivel+' de 3, altura '+Math.round(base+pos.y)+' m',ritmo:1.35,encuadre,bajoCamara,fov:9,sol:[SOL.x*LEJOS,SOL.y*LEJOS,SOL.z*LEJOS],centro:MAPA.centro,inicio:MAPA.inicio,alto:()=>base});
 // Las teclas del combate no hacen nada aquí
 const SIN_USO=new Set(['KeyT','KeyI','KeyQ','KeyE','KeyR','KeyX','KeyJ','KeyK','KeyL','KeyN','KeyO']);
 addEventListener('keydown',e=>{if(mundo.tecla?.(e)){e.preventDefault();e.stopImmediatePropagation();return}if(SIN_USO.has(e.code)&&!(mundo.pelea&&e.code==='KeyJ')&&!(paused&&e.code==='KeyE'&&$('overlay').dataset.pagina==='MAPA')&&!e.ctrlKey&&!e.metaKey)e.stopImmediatePropagation()},true);
 addEventListener('mousedown',e=>{if(e.target===canvas){e.preventDefault();e.stopImmediatePropagation();if(mundo.boton?.(e))return;if(mundo.pelea&&!paused&&!e.button){unlock();lockMouse();attack(0)}}},true);

 // Las sombras se rehacen en todos los cuadros: con la del cuadro anterior, la sombra del cuerpo sobre sí mismo queda fuera de sitio y
 // parpadea (se nota mucho a 90 o 120 Hz). Si el equipo no llega, dan sombra menos plantas (vegetacion.js)
 function actualiza(dt){
  renderer.shadowMap.needsUpdate=true;
  luz.actualiza(dt,base);vegetacion.actualiza();paisaje.actualiza(dt,base);scene.fog.density=ambiente.DENSIDAD*paisaje.densidad*lerp(1,.72,clamp((base+pos.y-4)/26));ambiente.actualiza(dt);agua.actualiza(dt,base);vida.actualiza(dt,base);sueltos.actualiza(dt,base);espacio.actualiza(dt,base)
 }
 look.y=.6;resetOrbit();updateCamera(1/60);snapCamera=true;vegetacion.refresca(true);renderer.compile(scene,cam);
 return {grupo,actualiza,situa:y=>mueveMundo(y-base,false),limita,vistos,recuerda,baja,TECHO,get base(){return base},total:LUGARES.length}
})();
// El protagonista de la aventura. El selector (tecla B o tocar el nombre) empieza por él.
seleccion={id:'astreo',forma:null};
// El juego trata al bosque como su escenario (en la sala, este papel lo hace src/escena/santuario.js)
const santuario={actualiza:bosque.actualiza,reinicia(){},impacto(){},cambiar(){},activo:false,rotas:()=>0};

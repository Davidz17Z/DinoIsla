// La pelea dentro del juego (BattleManager, lado visible): prepara el sitio, los cuerpos y los mandos, avanza el núcleo y dibuja lo que pasa.
//   PELEA.empieza({yo:'astraver',rival:'mewtwo',lugar:'claro',clima:'despejado',nivel:'normal',personalidad:null,movs:null,movsRival:null,mira:false})
//   De la historia: además fuerza, puestos:[{x,z},{x,z}], lugar:{id,x,z,objetos}, movs:[] (sin poderes), nombre, tutorial y alAcabar(gana): acaba donde estén, sin menú.
//   Niveles: nivelYo, nivelRival (50 si no se dice), individuo, individuoRival {nivel, iv, ev, naturaleza, habilidad}; cuenta:true → pelea el ejemplar guardado y gana experiencia.
//   PELEA.cambia({yo:'mewtwo'}) cambia a alguien (o cualquier otra cosa) y vuelve a montar la pelea al momento · PELEA.repite() · PELEA.acaba() · PELEA.alAcabar(gana)
// Mientras hay pelea, mundo.simula sustituye a la simulación normal: el resto del juego espera y no se guarda nada.
const PELEA=(()=>{
 const V=COMBATE.V,cuerpos=new Map(),luces={k:0,p:V.de(),c:new T.Color()},GUARDA='mewtwo-pelea';let b=null,o=null,antes=null,actores=[],base0=0,tension=0,lenta=0,tFin=0,calma=1,cuadro=0,coste=0;
 const solidos=new WeakMap(),frenos=[()=>MANDOS_PELEA.calma];   // quién puede pedir que todo vaya más despacio
 // El escenario tal como lo ve el núcleo: el mismo terreno y los mismos árboles que en el resto del juego
 const sitio={altura:DENTRO?(x,z)=>MAPA.dPared(x,z)<-.35?99:terreno.altura(x,z):(x,z)=>terreno.altura(x,z),techo:DENTRO?(x,z)=>CUEVA_.techo(x,z):undefined,agua:(x,z)=>terreno.nivel(x,z),base(x,z){const [t,r,ag]=terreno.piso(x,z);return DENTRO?ag>.5?'arena':t>.62&&t>r?'tierra':'roca':r>.5?'roca':ag>.45||terreno.hondo(x,z)>-.05?'arena':t>.45?'tierra':luz.cielo(x,z,terreno.altura(x,z))<.5?'hojarasca':'hierba'},
  solidos:(x,z)=>terreno.cerca(x,z).filter(s=>!s.gente).map(s=>{let q=solidos.get(s);if(!q)solidos.set(s,q={r:s.r,get tope(){return s.tope??1e9},get bajo(){return s.bajo??-1e9},material:s.r>.9?'una roca':'un árbol',toca:(x,z)=>terreno.contacto(s,x,z)});return q}),
  limite(p,v,r=.4){if(DENTRO){for(const [nx,nz] of terreno.limite(p,r)||[]){const c=v.x*nx+v.z*nz;if(c>0){v.x-=nx*c;v.z-=nz*c}}return}const L=terreno.LADO/2-3;for(const e of ['x','z'])if(Math.abs(p[e])>L){p[e]=Math.sign(p[e])*L;v[e]=0}}};
 const lugares=()=>COMBATE.DATOS.escenarios[MAPA.id]||[],especies=()=>Object.keys(COMBATE.DATOS.especies).filter(e=>DATOS.pokemon[e]);
 const libre=(x,z,r)=>(!DENTRO||MAPA.dPared(x,z)>r+.35)&&terreno.hondo(x,z)<.35&&terreno.cerca(x,z).every(s=>{const c=terreno.contacto(s,x,z);return !c||c.d>r||s.bajo>terreno.altura(x,z)+2.6})&&Math.hypot(terreno.gradiente(x,z).x,terreno.gradiente(x,z).z)<.45;
 let lista=false;   // con cada cuerpo nuevo se preparan sus materiales antes de empezar, para que no dé un tirón
 // Un sitio sin coordenadas busca el llano más despejado cerca de donde se empieza
 function centroDe(l){if(l.x!==undefined)return l;const [ix,iz]=MAPA.inicio;let m=null,n=1e9;for(let r=0;r<34;r+=3)for(let k=0;k<12;k++){const x=ix+Math.sin(k*.524)*r,z=iz+Math.cos(k*.524)*r;let q=r*.02;for(let i=0;i<16;i++){const a=i*2.4,d=9*Math.sqrt(i/16),X=x+Math.sin(a)*d,Z=z+Math.cos(a)*d;if(!libre(X,Z,.6))q++;q+=Math.abs(terreno.altura(X,Z)-terreno.altura(x,z))*.25}if(q<n){n=q;m={x,z}}}return m}
 function reparte(l,c,semilla){
  const az=COMBATE.creaAzar(semilla),D=COMBATE.DATOS.objetos,puestos=[],q=[];for(let i=0;i<4;i++){const a=i*PI/2,d=COMBATE.REGLAS.arena.separacion/2;puestos.push({x:c.x+Math.sin(a)*d,z:c.z+Math.cos(a)*d,r:1.6})}
  for(const tipo of l.objetos||[]){const d=D[tipo];for(let i=0;i<40;i++){const a=az()*TAU,r=2.6+az()*10,x=c.x+Math.sin(a)*r,z=c.z+Math.cos(a)*r;if(!libre(x,z,d.radio+.35)||puestos.some(p=>Math.hypot(p.x-x,p.z-z)<p.r+d.radio+.9))continue;puestos.push({x,z,r:d.radio});q.push({tipo,x,z,k:.85+.35*az()});break}}
  return q
 }
 // Hacia dónde se ponen al empezar: donde haya menos troncos cerca de cada uno, entre los dos y detrás del jugador (ahí va la cámara)
 function despejado(c,s,ob=[]){let m=0,n=1e9;for(let i=0;i<16;i++){const g=i*TAU/16;let q=0;for(let k=-1.9;k<=1.3;k+=.2)for(const [l,p] of [[0,1.4],[1.6,.5],[-1.6,.5]]){const x=c.x+Math.sin(g)*s*k+Math.cos(g)*l,z=c.z+Math.cos(g)*s*k-Math.sin(g)*l;if(!libre(x,z,.7))q+=p;if(k<-.45)for(const o of ob)if(Math.hypot(o.x-x,o.z-z)<COMBATE.DATOS.objetos[o.tipo].radio*o.k+.4)q+=p*.8}if(q<n){n=q;m=g}}return m}
 function cuerpo(l){const k=l.especie+'/'+(actores.some(a=>a.l.especie===l.especie)?1:0);let a=cuerpos.get(k);if(a)a.nuevo(l);else{cuerpos.set(k,a=ACTORES.crea(l));a.nuevo(l);lista=false}return a}

 function monta(){
  const l=typeof o.lugar==='object'?o.lugar:lugares().find(q=>q.id===o.lugar)||lugares()[0],c=centroDe(l),semilla=o.semilla??(Math.random()*1e9|0);o.semillaUsada=semilla;for(const a of actores)a.suelta();actores=[];
  const uno=(id,control,movs,x={})=>({especie:id,ficha:FICHA(id,Object.keys(DATOS.pokemon[id].formas||{})[0]??null),control,individuo:x.equipo?{nivel:+o.nivelRival||50,...o.individuoRival}:{...(o.cuenta?PROGRESO.individuo:{}),...(o.nivelYo?{nivel:+o.nivelYo}:{}),...o.individuo},movimientos:movs||undefined,nivel:o.nivel,...x});
  const cosas=reparte(l,c,o.semillaObjetos??77),mueve=q=>libre(q.x,q.z,1)?q:[...Array(24)].map((_,i)=>({x:q.x+Math.sin(i*2.4)*(.6+i*.16),z:q.z+Math.cos(i*2.4)*(.6+i*.16)})).find(p=>libre(p.x,p.z,1))||q,s=COMBATE.REGLAS.arena.separacion/2,g=o.giro??(o.puestos?0:despejado(c,s,cosas));
  const p1=o.puestos?.[0]||mueve({x:c.x-Math.sin(g)*s,z:c.z-Math.cos(g)*s}),p2=o.puestos?.[1]||mueve({x:c.x+Math.sin(g)*s,z:c.z+Math.cos(g)*s}),mira=(p,q)=>Math.atan2(q.x-p.x,q.z-p.z);
  b=COMBATE.creaBatalla({sitio,centro:{x:c.x,z:c.z},luchadores:[uno(o.yo,o.mira?'ia':'jugador',o.movs,{equipo:0,id:'yo',p:V.de(p1.x,0,p1.z),cara:mira(p1,p2),nombre:o.nombre,ajustes:o.ajustes}),uno(o.rival,o.quieto?'nada':'ia',o.movsRival,{equipo:1,id:'rival',p:V.de(p2.x,0,p2.z),cara:mira(p2,p1),personalidad:o.personalidad||undefined,ajustes:o.ajustesRival})],objetos:cosas,clima:o.clima||'despejado',semilla});
  if(o.cuenta)PROGRESO.pelea(b);b.sinFin=!!o.sinFin;b.velocidad=o.velocidad||1;REACCIONES.conecta(b);base0=terreno.altura(c.x,c.z);bosque.situa(base0);for(const l of b.luchadores)actores.push(cuerpo(l));
  EFECTOS.limpia();ATAQUES.limpia();SUELO.pega(c.x,c.z);SUELO.tiempo(b.entorno.climaId,b.entorno.vientoDir);SONIDO_PELEA.calla();CAMARA_PELEA.empieza();MANDOS_PELEA.suelta();
  camYaw=Math.atan2(p1.x-p2.x,p1.z-p2.z)+.32;pitch=camPitch=.1;camTarget=null;tension=.3;lenta=tFin=0;calma=1;luces.k=0;api.mira=api.objetivo=null;situa()
 }
 function situa(){const p=actores[0].P;pos.set(p.x,Math.max(0,p.y-base0),p.z);vel.set(0,0,0);vy=0;face=p.cara;fwd.set(Math.sin(face),0,Math.cos(face))}

 function empieza(op={}){
  if(!op.fuerza&&!api.puede)return false;o={lugar:lugares()[0]?.id,yo:'astraver',rival:'mewtwo',nivel:'normal',clima:'despejado',...op};
  if(!b){antes={p:pos.clone(),base:bosque.base,cara:face,giro:camYaw,alza:pitch,lejos:dist,fov:cam.fov};clearControls();partida.guarda?.();RENDIMIENTO.cambia(true)}
  monta();EFECTOS.grupo.visible=true;player.visible=false;mundo.simula=simula;document.body.classList.add('pelea');document.body.classList.toggle('historia',!!o.alAcabar);mundo.pelea=false;
  if(!lista){lista=true;renderer.compile(scene,cam)}SONIDO_PELEA.prepara(null,b.luchadores.map(l=>l.especie));for(let i=0;i<2;i++)pinta(1/60);api.alEmpezar?.(b);return true
 }
 function cambia(op){if(!b)return;for(const [q,m] of [['yo','movs'],['rival','movsRival']])if(op[q]&&op[q]!==o[q]&&!(m in op))o[m]=null;Object.assign(o,op);repite()}
 const repite=()=>{if(!b)return;monta();for(let i=0;i<2;i++)pinta(1/60);api.alEmpezar?.(b)};
 // queda: se sigue desde donde ha acabado la pelea, no desde donde se estaba antes
 function acaba(queda=false){
  if(!b)return;mundo.simula=null;RENDIMIENTO.cambia(false);for(const a of actores)a.suelta();actores=[];b=null;SUELO.limpia();EFECTOS.limpia();ATAQUES.limpia();EFECTOS.grupo.visible=false;SONIDO_PELEA.calla();CAMARA_PELEA.acaba();flash.intensity=0;flash.distance=5;
  document.body.classList.remove('pelea','historia');player.visible=true;if(!queda){bosque.situa(antes.base);pos.copy(antes.p);face=antes.cara;camYaw=antes.giro}vel.set(0,0,0);vy=0;fwd.set(Math.sin(face),0,Math.cos(face));pitch=camPitch=antes.alza;dist=antes.lejos;resetOrbit();snapCamera=true;clearControls();api.mira=api.objetivo=null;api.alSalir?.()
 }
 // ---- cada cuadro ----
 function simula(dt){
  const t0=performance.now();simTime+=dt;MANDOS_PELEA.lee(dt);calma=lerp(calma,Math.min(...frenos.map(f=>f())),1-Math.exp(-dt*16));b.velocidad=(o.velocidad||1)*calma;if(lenta>0){lenta-=dt;b.velocidad*=lenta>.25?.22:lerp(1,.22,clamp(lenta/.25))}
  b.avanza(dt);if(b.fase==='fin'){tFin+=dt;if(tFin>2.6){tFin=-.6;const gana=b.ganador===0,f=o.alAcabar;if(f){const r=api.rival.p;acaba(true);f(gana,r);return}api.alAcabar?.(gana)}}
  pinta(dt);updateFX(dt);sparks(dt);coste=lerp(coste,performance.now()-t0,.05);cuadro++
 }
 function pinta(dt){
  const d=b.quieta?0:dt*b.lento*b.velocidad;luces.k*=Math.exp(-dt*11);EFECTOS.empieza(d);
  for(const a of actores)a.muestra(d,b.alfa);situa();ATAQUES.dibuja(b,d);REACCIONES.pasa(b,d);SUELO.actualiza(b,d);api.alDibujar?.(b,d);EFECTOS.acaba(d);SONIDO_PELEA.sigue(b,dt);tension=Math.max(b.luchadores.some(l=>l.rec.vida<l.max.vida*.3)?.65:.25,tension-dt*.05);
  flash.position.set(luces.p.x,luces.p.y-base0,luces.p.z);flash.color.copy(luces.c);flash.distance=11;flash.intensity=Math.min(7.5,luces.k*3);   // más que esto borra del todo a quien recibe el golpe
  api.alPintar?.(dt)
 }
 const api={
  empieza,repite,cambia,acaba,lugares,especies,get activa(){return !!b},get b(){return b},get o(){return o},get yo(){return b?.luchadores[0]},get rival(){return b?.luchadores.find(l=>l.equipo!==0&&!l.ko)||b?.luchadores[1]},actor:l=>actores.find(a=>a.l===l),get actores(){return actores},
  // en mitad de una escena, de una charla o de un combate de la historia, no
  get puede(){return !!b||!(duelo.activo||mundo.cine||dialogo.con)},
  mira:null,objetivo:null,get sigue(){return MANDOS_PELEA.sigue},frena:f=>frenos.push(f),get calma(){return calma},get tension(){return clamp(tension)},get coste(){return coste},
  // Una sola luz de verdad para toda la pelea: la lleva lo más brillante que haya
  luz(p,c,k){if(k>luces.k){luces.k=k;V.pon(luces.p,p);luces.c.copy(EFECTOS.tono(c))}},destello(p,c,k){api.luz(p,c,k*(EFECTOS.CALMA?.4:1))},
  tiembla:(k,p)=>CAMARA_PELEA.sacude(k*clamp(1.6-V.dist(p,api.yo.p)/14)),anima:k=>{tension=Math.min(1,tension+k)},pausa:t=>{lenta=Math.max(lenta,t)},
  di:q=>api.alDecir?.(q),alDecir:null,alEmpezar:null,alAcabar:null,alSalir:null,alPintar:null,alDibujar:null,tecla:null,panel:null,
  lee(){try{return JSON.parse(localStorage.getItem(GUARDA))||{}}catch{return {}}},guarda(q){try{localStorage.setItem(GUARDA,JSON.stringify(q))}catch{}}
 };
 const otro=mundo.plano;mundo.plano=(dt,foco)=>{if(b)CAMARA_PELEA.plano(dt,foco);else otro?.(dt,foco)};
 // La luz y la niebla del tiempo que hace van después de las del bosque
 const pinta0=santuario.actualiza;santuario.actualiza=dt=>{pinta0(dt);if(b)SUELO.luz(dt,true)};
 renderer.compile(EFECTOS.grupo,cam,scene);   // los efectos se preparan en la pantalla de carga, no al empezar la primera pelea
 return api
})();

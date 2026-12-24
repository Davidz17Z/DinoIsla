// Guardar la partida. Se guarda sola en el navegador (localStorage) cada pocos segundos, al descubrir un lugar, al cambiar de personaje,
// al pausar y al salir; también se puede llevar a otro sitio como texto o archivo. Las pantallas están en interfaz-partida.js.
const partida=(()=>{
 const VERSION=1,COLA=MAPA.id==='bosque-prueba'?'':'-'+MAPA.id,CLAVE='aventura-partida'+COLA,ANTERIOR='aventura-partida-anterior'+COLA,CADA=8;   // cada mapa guarda su partida
 const num=(v,a,b,d)=>typeof v==='number'&&Number.isFinite(v)?clamp(v,a,b):d,red=(v,n=2)=>+v.toFixed(n);
 const almacen={
  lee(k){try{return localStorage.getItem(k)}catch{return null}},
  pon(k,v){try{localStorage.setItem(k,v);return localStorage.getItem(k)===v}catch{return false}},
  quita(k){try{localStorage.removeItem(k)}catch{}}
 };
 // Copia en IndexedDB. Al abrir el juego como archivo (file://), Chrome da a veces un localStorage vacío o atrasado; esta copia no falla.
 // Se lee al arrancar y tarda un instante: por eso no sustituye al otro, lo completa
 const copia=(()=>{
  const abre=new Promise(ok=>{try{const q=indexedDB.open('aventura',1);q.onupgradeneeded=()=>q.result.createObjectStore('partidas');q.onsuccess=()=>{q.result.onversionchange=()=>q.result.close();ok(q.result)};q.onerror=q.onblocked=()=>ok(null)}catch{ok(null)}});
  const haz=(modo,f)=>abre.then(b=>b&&new Promise(ok=>{try{const t=b.transaction('partidas',modo),r=f(t.objectStore('partidas'));t.oncomplete=()=>ok(r.result);t.onabort=t.onerror=()=>ok(null)}catch{ok(null)}}));
  return {lee:k=>haz('readonly',s=>s.get(k)),pon:(k,v)=>haz('readwrite',s=>s.put(v,k))}
 })();
 const aparta=t=>{almacen.pon(ANTERIOR,t);copia.pon(ANTERIOR,t)};
 // Revisa una partida que viene de fuera (navegador, texto o archivo): lo que falte o no valga se cambia por algo seguro.
 // Devuelve null si no es una partida; {futura:true} si es de una versión del juego más nueva.
 function revisa(d){
  if(typeof d==='string')try{d=JSON.parse(d.trim())}catch{return null}
  if(!d||typeof d!=='object'||d.juego!=='aventura'||!Number.isInteger(d.version)||d.version<1)return null;
  if(d.version>VERSION)return {futura:true};
  const op=opcionesPersonajes().filter(o=>prota.permite(o.id,d.historia,typeof d.prueba==='boolean'?d.prueba:prota.prueba)),quien=op.find(o=>o.id===d.personaje&&(o.forma??null)===(d.forma??null))||op.find(o=>o.id===d.personaje)||op.find(o=>o.id==='astreo')||op[0],historia=d.historia&&typeof d.historia==='object'&&!Array.isArray(d.historia)?d.historia:{};
  const x=num(d.x,-1e4,1e4,0),z=num(d.z,-1e4,1e4,0),cabe=d.mapa===MAPA.id&&!terreno.limite({x,z}),texto=JSON.stringify(historia);
  return {juego:'aventura',version:VERSION,id:typeof d.id==='string'?d.id.slice(0,40):nuevoId(),creada:num(d.creada,0,1e14,Date.now()),guardada:num(d.guardada,0,1e14,Date.now()),tiempo:num(d.tiempo,0,1e9,0),
   mapa:MAPA.id,x:cabe?x:MAPA.inicio[0],z:cabe?z:MAPA.inicio[1],cara:num(d.cara,-1e3,1e3,-.19),camara:{giro:num(d.camara?.giro,-1e3,1e3,.19),alza:num(d.camara?.alza,-1.2,1.3,.12),lejos:num(d.camara?.lejos,1,12,4.14)},
   personaje:quien.id,forma:quien.forma??null,energia:num(d.energia,0,100,100),
   lugares:Array.isArray(d.lugares)?[...new Set(d.lugares)].filter(i=>terreno.LUGARES.some(l=>l.id===i)):[],
   ...(typeof d.prueba==='boolean'?{prueba:d.prueba}:{}),historia:texto.length<2e5?JSON.parse(texto):{}}
 }
 const nuevoId=()=>Date.now().toString(36)+'-'+Math.floor(Math.random()*1e9).toString(36);
 // ---- la partida en curso ----
 let id=nuevoId(),creada=Date.now(),tiempo=0,historia={},activa=true,desde=0,ultima=0,vistos=bosque.vistos.size,quien='',fallo=false,elegida=false,copiada=null;
 const segura={x:MAPA.inicio[0],z:MAPA.inicio[1]};   // último sitio donde se puede estar de pie: nunca se guarda en el aire ni en lo hondo
 const foto=()=>({juego:'aventura',version:VERSION,id,creada,guardada:Date.now(),tiempo:Math.round(tiempo),mapa:MAPA.id,x:red(segura.x),z:red(segura.z),cara:red(Math.atan2(Math.sin(face),Math.cos(face)),3),
  camara:{giro:red(Math.atan2(Math.sin(camYaw),Math.cos(camYaw)),3),alza:red(camPitch,3),lejos:red(dist)},personaje:idJugador(),forma:seleccion.forma??null,energia:Math.round(energy),lugares:[...bosque.vistos],prueba:prota.prueba,historia});
 function guarda(){
  if(!activa)return false;
  desde=0;const t=JSON.stringify(foto()),ok=almacen.pon(CLAVE,t);copiada=copia.pon(CLAVE,t);if(ok)ultima=Date.now();fallo=!ok;api.alGuardar?.(ok);return ok
 }
 // Pone el juego como dice la partida (ya revisada)
 function aplica(d){
  prota.lee(d);id=d.id;creada=d.creada;tiempo=d.tiempo;historia=d.historia;
  bosque.vistos.clear();for(const l of d.lugares)bosque.vistos.add(l);vistos=bosque.vistos.size;bosque.recuerda();
  if(!eligePersonaje(d.personaje,d.forma))seleccion={id:d.personaje,forma:d.forma};   // al arrancar, el selector aún no existe: empezará por este
  quien=d.personaje+'/'+d.forma;pos.set(d.x,floorY(),d.z);segura.x=d.x;segura.z=d.z;vel.set(0,0,0);vy=preparaSalto=0;
  face=d.cara;camYaw=d.camara.giro;pitch=camPitch=d.camara.alza;dist=d.camara.lejos;energy=d.energia;resetOrbit();snapCamera=true;api.alAplicar?.()
 }
 function actualiza(dt){
  if(!activa||mundo.simula)return;
  const lev=fichaJugador().capacidades.levita,hondo=terreno.hondo(pos.x,pos.z);tiempo+=dt;desde+=dt;
  if((lev||pos.y<=floorY()+.02)&&mundo.nado<.05&&(hondo<-.03||!lev&&bosque.base>terreno.altura(pos.x,pos.z)+.05)){segura.x=pos.x;segura.z=pos.z}
  const ahora=idJugador()+'/'+(seleccion.forma??null);
  if(desde>CADA||bosque.vistos.size!==vistos||ahora!==quien){vistos=bosque.vistos.size;quien=ahora;guarda()}
 }
 const dibuja=santuario.actualiza;santuario.actualiza=dt=>{dibuja(dt);actualiza(dt)};
 addEventListener('pagehide',()=>guarda());document.addEventListener('visibilitychange',()=>{if(document.hidden)guarda()});
 const api={
  guarda,revisa,foto,aplica,alGuardar:null,alAplicar:null,
  get activa(){return activa},get tiempo(){return tiempo},get ultima(){return ultima},get fallo(){return fallo},get copiada(){return copiada},
  // Lo que recuerde la historia (cuando exista) se guarda con la partida: partida.anota('clave',valor) y partida.recuerda('clave')
  anota(k,v){v===undefined?delete historia[k]:historia[k]=v;guarda()},recuerda:k=>Object.hasOwn(historia,k)?historia[k]:undefined,
  // Guarda la partida que hubiera como «anterior» y sigue con la que se da (o con una nueva)
  cambia(d){
   elegida=true;const vieja=almacen.lee(CLAVE);if(vieja&&revisa(vieja)?.id!==d?.id)aparta(vieja);
   d=d||{...revisa({juego:'aventura',version:1,mapa:MAPA.id,x:terreno.CRATER.x,z:terreno.CRATER.z,cara:-.5,camara:{giro:-.5+PI,alza:.27}}),id:nuevoId(),creada:Date.now()};aplica(d);activa=true;guarda()
  },
  continua(){elegida=activa=true;guarda()},
  espera(si){activa=!si;if(!si)guarda()},   // mientras dura una escena no se guarda nada
  get anterior(){const d=revisa(almacen.lee(ANTERIOR)??'');return d&&!d.futura&&d.id!==id?d:null},
  hayGuardada:null,   // lo que había al abrir el juego
  alLlegar:null,lista:null   // la copia traía una partida más nueva · promesa: ya se ha mirado la copia
 };
 const texto=almacen.lee(CLAVE),d=texto&&revisa(texto);
 if(d&&!d.futura){activa=false;aplica(d);ultima=d.guardada;api.hayGuardada=d}   // no se escribe nada hasta que el jugador elija continuar o empezar
 else if(texto)almacen.pon(ANTERIOR+(d?.futura?'-nueva':'-rota'),texto);        // no se entiende: se aparta sin borrarla
 // Manda la más nueva de las dos. Si ya se eligió empezar otra, la que llega queda como «anterior»: nunca se pierde
 const fecha=t=>{const r=t&&revisa(t);return r&&!r.futura?r.guardada:0};
 api.lista=Promise.all([copia.lee(CLAVE),copia.lee(ANTERIOR)]).then(([t,a])=>{
  if(fecha(a)>fecha(almacen.lee(ANTERIOR)))almacen.pon(ANTERIOR,a);
  if(fecha(t)<=(d&&!d.futura?d.guardada:0))return;
  const r=revisa(t);if(elegida&&r.id!==id){aparta(t);return}
  if(!elegida){activa=false;almacen.pon(CLAVE,t)}
  aplica(r);ultima=r.guardada;api.hayGuardada=r;if(!elegida)api.alLlegar?.()
 });
 return api
})();

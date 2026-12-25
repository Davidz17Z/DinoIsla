// Hablar con personajes y mirar objetos: a quién se puede, qué línea toca, qué se contesta y desde dónde lo ve la cámara.
// Lo que se dice sale del guion (guion.txt); la caja de texto está en interfaz-dialogo.js.
const dialogo=(()=>{
 const lugar=vec(),mira=vec(),cerquita=vec(),alSuelo=(x,z)=>Math.max(terreno.altura(x,z),terreno.nivel(x,z))-bosque.base;
 let comoSeLlamaba='',con=null,ve=null,cerca=null,escena=null,i=0,linea=null,letras=0,avance=0,pausa=0,opciones=null,elegida=0,listo=0,descanso=0,mezcla=0,lado=1,haciaQuien=.5,primer=0,varios=false,hueco=.68;
 const SIN='???';   // quien aún no tiene nombre
 // «{prota}» en una frase: su nombre o, si no tiene, nada (y sin dejar comas sueltas)
 const texto=s=>{const n=prota.nombre;return n?s.replace(/\{prota\}/gi,n):s.replace(/(^|[.!?¡¿]\s*)\{prota\},\s*(\S)/gi,(_,a,b)=>a+b.toUpperCase()).replace(/,?\s*\{prota\}/gi,'')},aProta=()=>Math.atan2(ve.x-pos.x,ve.z-pos.z);
 // Quien habla sale en pantalla: si es otro de los que están cerca, la cámara cambia a él. ve: a quién se mira ahora
 const di=(quien,s)=>{const v=quien&&gente.lista.find(o=>o.esta&&o.nombre===quien&&Math.hypot(o.x-pos.x,o.z-pos.z)<7);if(v){if(v!==ve){ve.voz=0;ve=v;primer=1;lado=eligeLado()}if(v.actor?.habla)v.actor.playVoice('habla',.42)}linea={quien:quien&&(/^\{?prota\}?$/i.test(quien)?prota.nombre||SIN:texto(quien)),texto:texto(s)};letras=avance=pausa=0};
 // Avanza por la escena hasta algo que enseñar
 function sigue(){
  opciones=null;
  for(let k=0;k<400&&con;k++){
   const p=GUION.escenas[escena].pasos[i++];
   if(!p)return cierra(true);
   if(p.t==='dice')return di(p.quien,p.texto);
   if(p.t==='narra')return di('',p.texto);
   if(p.t==='opciones'){opciones=p.lista.filter(o=>cumple(o.si)).map(o=>({texto:texto(o.texto),a:o.a}));elegida=0;listo=.22;return opciones.length?undefined:cierra(true)}
   if(p.t==='recuerda')partida.anota(p.clave,p.valor);
   else if(p.t==='olvida')partida.anota(p.clave,undefined);
   else if(p.t==='meta')SABER.meta(p.texto,p.sitio);
   else if(p.t==='acompaña')COMPAÑIA.pon(p.si?p.quien:null);
   else if(p.t==='evoluciona'){partida.anota('evolucion',true);const v=con,e=escena,n=i;cierra(true);EVOLUCION.empieza(p.a,{fin(){if(GUION.escenas[e].pasos[n]&&abre(v,e,n))return}});return}
   else if(p.t==='pelea'){const v=gente.busca(p.quien)||con;cierra(true);SALVAJES.pelea(v,p);return}
   else if(p.t==='suma')partida.anota(p.clave,(Number(partida.recuerda(p.clave))||0)+p.valor);
   else if(p.t==='gesto'||p.t==='cara'){const o=gente.busca(p.quien)?.actor;if(p.t==='gesto')o?.gesto?.(p.cual);else if(o)o.cara=p.cual||null}
   else if(p.t==='ir'&&cumple(p.si)&&!va(p.a))return
  }
  cierra(true)
 }
 const usa=v=>{if(!v||paused)return false;if(v.usa){v.usa();return true}return abre(v)};   // hablar, mirar o lo que haga ese objeto
 const va=a=>{if(a==='fin'){cierra(true);return false}escena=a;i=0;varios||=new Set(GUION.escenas[a].pasos.map(p=>p.quien).filter(q=>q&&gente.busca(q))).size>1;return true};
 function abre(v,cual=v.d.habla,desde=0){
  if(con||!GUION.escenas[cual])return false;
  clearControls();comoSeLlamaba=prota.nombre;con=ve=v;cerca=null;varios=false;primer=1;linea=opciones=null;va(cual);i=desde;lado=eligeLado();mundo.mira=aProta();document.body.classList.add('hablando');tone(330,440,.16,.028);sigue();return true
 }
 function cierra(entera=false){
  if(!con)return;const v=con,e=escena;ve.voz=0;con=ve=linea=opciones=null;mundo.mira=null;descanso=.35;document.body.classList.remove('hablando');
  for(const k of aguanta)keys[k]=true;   // si ya estaba pulsando para andar, anda
  api.alTerminar?.(v,e,entera);const n=prota.nombre;if(n!==comoSeLlamaba&&n)mundo.alNombrar?.(n)
 }
 function pulsa(){
  if(!con)return;
  if(opciones)return elige(elegida);
  if(letras<linea.texto.length)letras=linea.texto.length;else{tone(520,560,.05,.014);sigue()}
 }
 function elige(k){
  const o=opciones?.[k];if(!o||listo>0)return;tone(440,587,.11,.026);opciones=null;if(va(o.a))sigue()
 }
 const mueve=d=>{if(opciones){elegida=(elegida+d+opciones.length)%opciones.length;tone(480,480,.03,.01)}};

 // ---- a quién se le puede hablar: el más cercano de los que tiene delante ----
 function busca(){
  const lleva=!paused&&partida.activa&&mundo.lleva||null;if(lleva&&!lleva.cede)return lleva;   // con una piedra en la mano, el mismo botón la lanza (lanzar.js); la chispa cede el sitio a lo que se pueda tocar (chispa.js)
  if(paused||!partida.activa||action||descanso>0||pos.y>floorY()+.3)return lleva;
  let mejor=null,nota=1e9;const f=fichaJugador().cuerpo.radio;
  for(const v of gente.lista){
   if(!v.esta||lleva&&v.compaña||v.mando&&!v.compaña||v.usable&&!v.usable()||v.alza>.1||v.talla<.9||v.lejos>v.alcance+f+1.3||Math.abs(v.y-bosque.base)>1.3+v.alto*.3)continue;
   const frente=((v.x-pos.x)*fwd.x+(v.z-pos.z)*fwd.z)/(v.lejos||1);if(frente<(v.compaña?.5:-.35)||v.compaña&&vel.length()>.4)continue;   // con quien va contigo, solo si te paras y lo miras
   const n=v.lejos-v.alcance-.9*frente+(v.compaña?1.4:0);if(n<nota){nota=n;mejor=v}
  }
  return mejor||lleva
 }
 function actualiza(dt){
  gente.actualiza(dt,con);if(mundo.simula){cerca=null;return}descanso=Math.max(0,descanso-dt);listo=Math.max(0,listo-dt);
  if(!con){cerca=busca();return}
  if(con.lejos>7){cierra();return}   // algo se ha llevado al jugador lejos
  mundo.mira=aProta();
  let habla=false;
  if(linea&&letras<linea.texto.length){
   habla=true;pausa-=dt;
   if(pausa<=0)for(avance+=dt*GUI.cfg.texto;avance>=1&&pausa<=0&&letras<linea.texto.length;avance--){   // respira en los puntos y las comas
    const c=linea.texto[letras++];if(linea.texto[letras]===' ')pausa=/[.!?…]/.test(c)?.2:/[,;:]/.test(c)?.07:0
   }
  }else if(!opciones&&GUION.escenas[escena].pasos[i]?.t==='opciones')sigue();   // las respuestas salen solas al acabar la frase
  const suyo=linea?.quien===ve.nombre;ve.voz=lerp(ve.voz,habla&&suyo&&pausa<=0?.35+.3*Math.sin(simTime*23)*Math.sin(simTime*9.7):0,1-Math.exp(-dt*22));
  hueco=lerp(hueco,clamp(api.hueco,.4,.8),1-Math.exp(-dt*5));
  primer=lerp(primer,suyo&&!opciones?1:0,1-Math.exp(-dt*3.2));
  haciaQuien=lerp(haciaQuien,!linea?.quien?.5:suyo?.7:.3,1-Math.exp(-dt*2.4))
 }

 // ---- cámara: de lado y un poco por detrás del protagonista, con los dos a la vista y sitio abajo para el texto ----
 // Hasta dónde llega (0..1) sin meterse en un tronco o una roca
 function alcance(ax,az,bx,bz,y){
  for(let k=3;k<=12;k++){
   const t=k/12,x=lerp(ax,bx,t),z=lerp(az,bz,t);
   for(const s of terreno.cerca(x,z)){if(s===ve.choca)continue;const c=terreno.contacto(s,x,z);if(c.d<s.r+.22&&y<(c.alto??s.tope)+.15)return (k-1.5)/12}
  }
  return 1
 }
 function plano(l){
  const f=fichaJugador(),alto=Math.max(f.altura,ve.alto),dx=ve.x-pos.x,dz=ve.z-pos.z,L=Math.hypot(dx,dz)||1,ux=dx/L,uz=dz/L,mx=pos.x+dx*.5,mz=pos.z+dz*.5;
  // «hueco»: parte de la pantalla que deja libre la caja de texto. Los dos van en medio de ese hueco
  const tan=Math.tan(cam.fov*PI/360),estrecho=cam.aspect<1,a=estrecho?.5:.8,b=Math.sqrt(1-a*a),porAlto=Math.max(1.5,alto/(2*tan*hueco*.6)),porAncho=(L*.5*a+f.cuerpo.radio+.25)/(tan*cam.aspect*.78);
  const D=Math.max(porAlto,Math.min(porAncho,porAlto*2)),cx=uz*l*a-ux*b,cz=-ux*l*a-uz*b,suelo=(pos.y+ve.y+ve.alza-bosque.base)/2,y=suelo+alto*.72+.1*D;
  const t=alcance(mx,mz,mx+cx*D,mz+cz*D,y+bosque.base);
  lugar.set(mx+cx*D*t,y,mz+cz*D*t);lugar.y=Math.max(lugar.y,alSuelo(lugar.x,lugar.z)+.4);
  mira.set(pos.x+dx*lerp(.38,.62,haciaQuien),suelo+alto*.5-D*t*tan*(1-hueco)*.96,pos.z+dz*lerp(.38,.62,haciaQuien));
  // Si hablan varios, a quien es pequeño se le perdería: mientras habla, la cámara se le acerca
  const k=!varios?0:primer*clamp((f.altura-ve.alto)/f.altura)*.95;if(k>.02){const y=ve.y+ve.alza-bosque.base+ve.alto*.62;cerquita.set(ve.x,y,ve.z);lugar.lerp(cerquita,k);lugar.y=Math.max(lugar.y,alSuelo(lugar.x,lugar.z)+.16);cerquita.y-=lugar.distanceTo(cerquita)*tan*(1-hueco)*.85;mira.lerp(cerquita,Math.min(1,k*1.8))}
  return t
 }
 function eligeLado(){   // el lado con más sitio; si dan igual, el que ya mira la cámara
  const ya=((cam.position.x-pos.x)*(ve.z-pos.z)-(cam.position.z-pos.z)*(ve.x-pos.x))>0?1:-1,t=plano(ya);
  return t>.95||plano(-ya)<=t+.05?ya:-ya
 }
 mundo.plano=(dt,haciaDonde)=>{
  mezcla=clamp(mezcla+(con?dt:-dt)*1.9);if(mezcla<=0)return;
  if(con)plano(lado);
  const k=mezcla*mezcla*(3-2*mezcla);cam.position.lerp(lugar,k);haciaDonde.lerp(mira,k)
 };

 // ---- mandos ----
 const ANDAR=new Set(['KeyW','KeyA','KeyS','KeyD','ArrowUp','ArrowDown','ArrowLeft','ArrowRight']),aguanta=new Set();
 // bosque.js pregunta aquí antes que nadie. true: la tecla ya está usada
 mundo.tecla=e=>{
  if(paused||!partida.activa||e.ctrlKey||e.metaKey||e.altKey)return false;const k=e.code;
  if(!con){if(k!=='KeyE'||e.repeat||!cerca)return false;unlock();lockMouse();return usa(cerca)}
  if(['Escape','KeyG','KeyH','KeyM','KeyP','Tab'].includes(k)||/^F\d+$/.test(k))return false;   // pausa, gráficos, sonido y FPS siguen igual
  if(ANDAR.has(k)&&!e.repeat)aguanta.add(k);
  if(k==='ArrowUp'||k==='KeyW')mueve(-1);else if(k==='ArrowDown'||k==='KeyS')mueve(1);
  else if(/^(Digit|Numpad)[1-6]$/.test(k)){if(!e.repeat)elige(+k.at(-1)-1)}
  else if(!e.repeat&&['KeyE','Space','Enter','NumpadEnter'].includes(k))pulsa();
  return true
 };
 addEventListener('keyup',e=>aguanta.delete(e.code),true);addEventListener('blur',()=>aguanta.clear());
 addEventListener('pointerdown',e=>{
  if(!con||paused||!partida.activa)return;const caja=e.target.closest?.('#dialogo');if(e.target!==canvas&&!caja||e.target.closest?.('button'))return;
  e.preventDefault();e.stopImmediatePropagation();if(e.button)return;unlock();const fijo=!!document.pointerLockElement;if(!mobile&&!opciones)lockMouse();
  if(!opciones||fijo)pulsa()   // con el cursor o el dedo sueltos, las respuestas se eligen tocándolas
 },true);
 addEventListener('pointermove',e=>{if(con&&!paused&&e.target===canvas)e.stopImmediatePropagation()},true);
 addEventListener('wheel',e=>{if(!con||paused)return;e.stopImmediatePropagation();if(opciones&&Math.abs(e.deltaY)>3&&performance.now()-rueda>130){rueda=performance.now();mueve(Math.sign(e.deltaY))}},{capture:true,passive:true});let rueda=0;

 const api={
  abre,usa,cierra,pulsa,elige,señala:k=>{if(opciones&&k<opciones.length)elegida=k},
  get con(){return con},get ve(){return ve},get cerca(){return cerca},get escena(){return con&&escena},get punto(){return [escena,Math.max(0,i-1)]},   // la frase por la que va, para retomarla (punto.js)
  get linea(){return linea},get letras(){return letras},get opciones(){return opciones},get elegida(){return elegida},
  hueco:.68,          // lo pone la caja de texto: parte de la pantalla que deja libre por arriba
  alPintar:null,      // la caja de texto (interfaz-dialogo.js)
  alTerminar:null     // (con quién, última escena, si llegó al final): para lo que venga después
 };
 partida.alAplicar=()=>cierra();
 const antes=santuario.actualiza;santuario.actualiza=dt=>{antes(dt);actualiza(dt);api.alPintar?.()};
 renderer.compile(scene,cam);
 return api
})();

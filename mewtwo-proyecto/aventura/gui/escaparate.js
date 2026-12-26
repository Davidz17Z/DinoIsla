// El escaparate: un sitio aparte donde los Pokémon se ven vivos dentro de los menús (Personaje y Pokédex), y el taller de retratos, que hace la cara
// que sale en la pelea, los diálogos y las listas. Usa el mismo lienzo y el mismo modelo que el juego: no hay imágenes guardadas.
//   ESCAPARATE.abre(caja) · .pon(id,forma,color) · .cierra() · ESCAPARATE.retrato(id,forma) → <canvas>
const ESCAPARATE=(()=>{
 let E=null;const actores=new Map(),caras=new Map(),V=vec();
 const sinPelea={hitSphere:()=>false,damage:()=>false,ray:()=>1e9,beamTick(){},ringHit:()=>false,target:()=>null};
 // Aquí siempre hay la misma luz: ni las nubes que pasan, ni los árboles, ni la cueva donde esté el jugador
 function dibujaLimpio(s,c){const L=luz.L,a=[L.luzBase.value,L.luzNubes.value,renderer.toneMappingExposure];L.luzBase.value=200;L.luzNubes.value=0;renderer.toneMappingExposure=1;try{renderer.render(s,c)}finally{[L.luzBase.value,L.luzNubes.value,renderer.toneMappingExposure]=a}}
 function monta(){
  if(E)return E;const s=new T.Scene(),noche=new T.Color(ESTILO.C.noche);s.background=noche;s.fog=new T.FogExp2(ESTILO.C.noche,.0001);s.environment=scene.environment;
  // Las mismas clases de luz que el bosque (así no hay que preparar otra vez los materiales), con otra intención: una cálida de frente y un borde celeste
  const luces=[];let n=0;for(const o of scene.children){if(!o.isLight||!o.visible)continue;const l=o.clone(false);if(o.isDirectionalLight){l.color.set(['#ffe9c8','#9fb8ff','#c9b3ff'][n%3]);l.intensity=[4.6,2.6,1.6][n%3];l.position.set(...[[-2.6,4.2,3.6],[3.4,2.8,-3.2],[-3.6,1.6,-2.8]][n%3]);n++;if(o.castShadow){l.castShadow=true;l.shadow.mapSize.setScalar(1024);l.shadow.bias=-.0006;l.shadow.normalBias=.03}s.add(l.target)}else if(o.isHemisphereLight){l.color.set('#cdd9f2');l.groundColor.set('#3a3a55');l.intensity=2.1}else l.intensity=0;luces.push(l);s.add(l)}
  // Fondo pintado: noche, un astro que asoma y su cielo
  const w=1024,h=640,c=document.createElement('canvas');c.width=w;c.height=h;const g=c.getContext('2d'),gr=g.createRadialGradient(w*.62,h*.56,20,w*.62,h*.56,w*.62);gr.addColorStop(0,'#2b3a66');gr.addColorStop(.42,'#18233f');gr.addColorStop(1,ESTILO.C.noche);g.fillStyle=gr;g.fillRect(0,0,w,h);
  g.fillStyle='#efe5cc66';g.fill(new Path2D(ESTILO.cielo(120,w,h,11)));g.fillStyle='#0f1933';g.beginPath();g.arc(w*.95,h*1.18,h*.92,0,7);g.fill();g.fillStyle='#efe5cc1f';g.fill(new Path2D(TRAZO.pincel(TRAZO.arco(w*.95,h*1.18,h*.94,h*.94,176,282,16),4,'h')));
  const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;const fondo=new T.Mesh(new T.PlaneGeometry(1,1),new T.MeshBasicMaterial({map:t,fog:false,depthWrite:false,toneMapped:false}));fondo.renderOrder=-9;s.add(fondo);
  // El suelo: un claro de luz y tres órbitas grabadas
  const cs=document.createElement('canvas');cs.width=cs.height=512;const q=cs.getContext('2d'),gs=q.createRadialGradient(256,256,8,256,256,256);gs.addColorStop(0,'#46527c');gs.addColorStop(.45,'#28345a');gs.addColorStop(1,'#28345a00');q.fillStyle=gs;q.fillRect(0,0,512,512);
  const ts=new T.CanvasTexture(cs);ts.colorSpace=T.SRGBColorSpace;const suelo=new T.Mesh(new T.CircleGeometry(1,48),new T.MeshLambertMaterial({map:ts,transparent:true,depthWrite:false}));suelo.rotation.x=-PI/2;suelo.receiveShadow=true;s.add(suelo);
  const anillos=[];for(const [r,de,a,gr] of [[.62,20,250,.012],[.78,200,480,.018],[.95,60,330,.01]]){const o=document.createElement('canvas');o.width=o.height=512;const x=o.getContext('2d');x.fillStyle='#fff';x.fill(new Path2D(TRAZO.pincel(TRAZO.arco(256,256,r*250,r*250,de,a,24),gr*420,'h',3)));const an=a*PI/180;x.fill(new Path2D(TRAZO.estrella(256+r*250*Math.cos(an),256+r*250*Math.sin(an),11)));
   const m=new T.Mesh(new T.PlaneGeometry(2,2),new T.MeshBasicMaterial({map:new T.CanvasTexture(o),transparent:true,depthWrite:false,color:ESTILO.C.oro,opacity:.75,toneMapped:false}));m.rotation.x=-PI/2;m.position.y=.004;s.add(m);anillos.push(m)}
  const camara=new T.PerspectiveCamera(28,1,.05,80);s.add(camara);return E={s,camara,fondo,suelo,anillos,luces}
 }
 const clave=(id,f)=>id+'/'+(f??'');
 function actor(id,forma){
  const k=clave(id,forma);if(actores.has(k))return actores.get(k);const sitio=new T.Group(),c=cuerpoNuevo(),ficha=FICHA(id,forma??undefined),cap=ficha.capacidades;
  const x=creaPersonaje(id,forma??Object.keys(DATOS.pokemon[id].formas||{})[0]??null,{dueño:'rival',alPaso(){},fuego:id==='charmander'?{pos:()=>sitio.position.clone(),fwd:()=>c.adelante,aim:()=>null,melee(){},ataque:q=>ficha.ataques[q],voice(){},loop:'fire2',shake:0,light:{position:vec(),intensity:0},foe:sinPelea}:undefined});
  x.setForma(forma??null);sitio.add(x.raiz);x.raiz.visible=true;sitio.visible=false;c.vuelo=cap.levita?1:0;c.adelante.set(0,0,1);
  const a={id,forma,x,c,ficha,sitio,flota:cap.levita?ficha.altura*.1:0,t:Math.random()*9,saluda:0};monta().s.add(sitio);actores.set(k,a);return a
 }
 function vive(a,dt){
  const c=a.c;a.t+=dt;c.tiempo=a.t;c.pos.set(0,a.flota+(a.flota?.02*Math.sin(a.t*1.3):0),0);c.cara=0;c.adelante.set(0,0,1);if(a.saluda>0){a.saluda=Math.max(0,a.saluda-dt);c.saludo=Math.sin(PI*clamp(1-a.saluda/2))**.6}else c.saludo=0;
  a.x.animate(c,dt);a.x.updateAttack?.(dt,c)
 }
 // ---- el retrato: solo la cabeza, sobre un color liso, en una esquina del lienzo; se copia y se vuelve a dibujar el juego ----
 function cabeza(a){let h=null;a.x.raiz.updateMatrixWorld(true);a.x.raiz.traverse(o=>{if(!h&&/^(head|cabeza|skull)/i.test(o.name||''))h=o});if(h){h.getWorldPosition(V);if(V.y>a.ficha.altura*.25&&V.y<a.ficha.altura*1.3)return {x:V.x,y:V.y,z:V.z}}return {x:0,y:a.flota+a.ficha.altura*.76,z:0}}
 function retrato(id,forma=null){
  const k=clave(id,forma);if(caras.has(k))return copia(caras.get(k));const N=256,o=document.createElement('canvas');o.width=o.height=N;
  try{
   const {s,camara,fondo,suelo,anillos}=monta(),a=actor(id,forma),ven=[...actores.values()].filter(q=>q.sitio.visible),bg=s.background;for(const q of ven)q.sitio.visible=false;a.sitio.visible=true;a.sitio.rotation.y=0;for(let i=0;i<26;i++)vive(a,1/30);   // lo que tarda en acabar el primer parpadeo
   for(const m of [fondo,suelo,...anillos])m.visible=false;s.background=new T.Color(ESTILO.C.azul);const p=cabeza(a),h=a.ficha.altura,W=canvas.width,H=canvas.height,n=Math.min(N,W,H),lejos=h*(RETRATO_LEJOS[id]||a.ficha.retrato||1.75),sombras=renderer.shadowMap.enabled;
   camara.clearViewOffset();camara.aspect=1;camara.fov=26;camara.updateProjectionMatrix();camara.position.set(p.x+lejos*.42,p.y+h*.1,p.z+lejos*.9);camara.lookAt(p.x,p.y+h*(RETRATO_SUBE[id]||0),p.z);
   renderer.setScissorTest(true);renderer.setViewport(0,0,n,n);renderer.setScissor(0,0,n,n);renderer.shadowMap.needsUpdate=true;dibujaLimpio(s,camara);o.getContext('2d').drawImage(canvas,0,H-n,n,n,0,0,N,N);
   renderer.setScissorTest(false);renderer.setViewport(0,0,W,H);a.sitio.visible=false;for(const q of ven)q.sitio.visible=true;for(const m of [fondo,suelo,...anillos])m.visible=true;s.background=bg;devuelve();caras.set(k,o)
  }catch(e){console.warn('Retrato de '+id+': '+e.message)}
  return copia(o)
 }
 const RETRATO_LEJOS={regigigas:1.9,mewtwo:1.02,astraver:1.1,gardevoir:1.05,astreo:2.15,cubone:2.05,ralts:2.05,rookidee:2.9,squirtle:1.9,charmander:1.6,arceus:.95,bulbasaur:2,kirlia:1.75,poochyena:2.1,hoothoot:2.3,shroomish:2.7},RETRATO_SUBE={regigigas:.16,ralts:-.04,arceus:.03};
 const copia=o=>{const c=document.createElement('canvas');c.width=c.height=o.width;c.getContext('2d').drawImage(o,0,0);c.className='cara';return c};
 function devuelve(){renderer.shadowMap.needsUpdate=true;viewportDirty=true;if(!paused)mundo.dibuja?mundo.dibuja():renderer.render(scene,cam)}
 // ---- el escaparate ----
 let caja=null,quien=null,giro=.5,gira=0,zoom=1,antes=0,cuadro=0,tinte=new T.Color(ESTILO.C.oro),lado=.2,alto=0,entra=1;const dedos=new Map();
 function pinta(ya){
  if(!caja)return;cuadro=requestAnimationFrame(pinta);if(!paused||lost||document.hidden||!quien){antes=ya;return}
  const dt=clamp((ya-antes)/1000,0,.05);antes=ya;const {s,camara,fondo,suelo,anillos}=E,f=quien.ficha,h=f.altura,W=stage.clientWidth,A=stage.clientHeight;
  if(!dedos.size){gira*=Math.exp(-dt*3);giro+=gira*dt}entra=Math.max(0,entra-dt*3.2);vive(quien,dt);quien.sitio.rotation.y=giro+entra*entra*1.6;quien.sitio.scale.setScalar(1-.12*entra);
  const talla=Math.max(h,f.cuerpo.radio*2.6),d=talla*2.9*zoom/Math.min(1,W/A*(W>A?.8:1.04)),y=quien.flota+h*.47;camara.fov=28;camara.aspect=W/A;camara.position.set(0,y+h*.16,d);camara.lookAt(0,y,0);camara.setViewOffset(W,A,-W*lado,A*alto,W,A);camara.updateMatrixWorld();
  const k=2*Math.tan(14*PI/180)*60;fondo.position.set(0,y,-60+d).applyQuaternion(camara.quaternion);fondo.position.copy(camara.position).add(V.set(0,0,-60).applyQuaternion(camara.quaternion));fondo.quaternion.copy(camara.quaternion);const an=Math.max(k*W/A,k*1.6)*1.9;fondo.scale.set(an,an*.625,1);
  const R=Math.max(f.cuerpo.radio*3.4,h*.72);suelo.scale.setScalar(R*1.7);suelo.position.y=0;anillos.forEach((m,i)=>{m.scale.setScalar(R);m.rotation.z+=dt*[.1,-.07,.045][i];m.material.color.lerp(tinte,1-Math.exp(-dt*5))});
  for(const l of E.luces)if(l.castShadow){const r=R*1.3;Object.assign(l.shadow.camera,{left:-r,right:r,top:r*1.6,bottom:-r,near:.1,far:h*8+6});l.shadow.camera.updateProjectionMatrix();l.position.set(-1.4,2.4,1.9).multiplyScalar(h+.4)}
  renderer.shadowMap.needsUpdate=true;dibujaLimpio(s,camara)
 }
 function pon(id,forma,color=ESTILO.C.oro){monta();if(quien)quien.sitio.visible=false;quien=actor(id,forma??null);quien.sitio.visible=true;entra=GUI.calma?0:1;giro=.5;gira=0;zoom=1;tinte.set(color)}
 function abre(donde,{x=.2,y=0}={}){
  monta();lado=x;alto=y;if(caja===donde)return;cierra();caja=donde;antes=performance.now();cuadro=requestAnimationFrame(pinta);
  donde.onpointerdown=e=>{dedos.set(e.pointerId,[e.clientX,e.clientY]);try{donde.setPointerCapture(e.pointerId)}catch{}};
  donde.onpointermove=e=>{const p=dedos.get(e.pointerId);if(!p)return;const dx=e.clientX-p[0];if(dedos.size>1){const [a,b]=[...dedos.values()],l0=Math.hypot(a[0]-b[0],a[1]-b[1]);p[0]=e.clientX;p[1]=e.clientY;const l1=Math.hypot(a[0]-b[0],a[1]-b[1]);zoom=clamp(zoom*l0/(l1||1),.55,1.35);return}p[0]=e.clientX;p[1]=e.clientY;giro+=dx*.011;gira=lerp(gira,dx*.011*60,.4)};
  donde.onpointerup=donde.onpointercancel=e=>dedos.delete(e.pointerId);donde.onwheel=e=>{zoom=clamp(zoom*(1+Math.sign(e.deltaY)*.08),.55,1.35)};donde.ondblclick=()=>saluda()
 }
 const saluda=()=>{if(quien&&quien.saluda<=0){quien.saluda=2;try{quien.x.playVoice?.('saludo',.6)}catch{}}};
 function cierra(){if(!caja)return;cancelAnimationFrame(cuadro);dedos.clear();caja=null;if(quien)quien.sitio.visible=false;quien=null;E?.camara.clearViewOffset();renderer.shadowMap.needsUpdate=true;viewportDirty=true}
 return {dibuja:dibujaLimpio,abre,pon,cierra,saluda,retrato,encuadra(x,y){lado=x;alto=y},gira:v=>{gira=v},get activo(){return !!caja},get quien(){return quien}}
})();

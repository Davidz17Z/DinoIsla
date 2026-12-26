// Enseñar las cosas al jugador, sin que tenga que adivinarlas:
//  · El paseo de un puzle: con «enseña: sí» en un ENIGMA, al llegar por primera vez la cámara recorre sus estrellas una por una y acaba en la losa.
//  · «Nuevo ataque»: al aprender uno, el protagonista se mira la mano y un cartel dice qué es y cómo se usa, fuera y dentro de las peleas.
// Las dos cosas salen una sola vez por partida (notas «vio-<enigma>» y «ataque-<movimiento>») y se pueden saltar.
//   ENSEÑA.recorre(ENIGMAS.lista['luces']) · ENSEÑA.ataque('chispa-astral') · ENSEÑA.cierra()
const ENSEÑA=(()=>{
 const {toma,velo,nota}=cine,LEJOS=11,NOTAS=[587.3,739.99,880,987.8,1174.7,1318.5],listo=()=>partida.activa&&!paused&&!cine.activa&&!mundo.simula&&!PELEA.activa&&!dialogo.con&&!CHISPA.sube&&!CHISPA.vuelan.length&&!LANZA.lleva&&!action&&pos.y<floorY()+.06&&mundo.nado<.3&&!levitate&&$('partida')?.hidden!==false&&!mundo.leyendo?.();
 const pon=(v,x,y,z)=>v.set(x,y,z),alza=(v,m=.5)=>{v.y=Math.max(v.y,terreno.altura(v.x,v.z)+m,terreno.nivel(v.x,v.z)+m);return v};
 // Cuánto estorba lo que hay entre la cámara y lo que se mira: suelo, troncos y rocas
 function tapa(a,b){
  let n=0;for(let i=1;i<16;i++){const u=i/16*.9,x=lerp(a.x,b.x,u),y=lerp(a.y,b.y,u),z=lerp(a.z,b.z,u);if(y<terreno.altura(x,z)+.12)n+=2;for(const c of terreno.cerca(x,z)){if(c.gente||c.r<=0)continue;const w=terreno.contacto(c,x,z),alto=w.alto??c.tope;if(w.d<c.r+.12&&!(alto!==undefined&&y>alto)&&!(c.bajo>y))n++}}return n
 }
 // El mejor sitio para mirar algo, empezando por el que se pide: [ángulo, distancia, alto]
 const ojo=vec(),blanco=vec();function busca(x,y,z,giro,d,h,todo=false){
  let m=null,n=1e9;for(const k of [1,1.25,.8])for(const g of todo?[0,.4,-.4,.8,-.8,1.2,-1.2,1.6,-1.6,2.1,-2.1,2.6,-2.6,PI]:[0,.3,-.3,.6,-.6,.95,-.95,1.35,-1.35]){pon(ojo,x+Math.sin(giro+g)*d*k,y+h,z+Math.cos(giro+g)*d*k);alza(ojo);const q=tapa(ojo,pon(blanco,x,y,z))+Math.abs(g)*(todo?.12:.45)+(1-luz.cielo(ojo.x,ojo.z,ojo.y))*(todo?5:2)+Math.abs(k-1)*.8;if(q<n){n=q;m={a:giro+g,d:d*k,h}}}return m
 }
 // En una escena solo sale quien está en ella: los de alrededor se quedan, y con ellos las piedras del puzle
 const reune=()=>{const l=gente.lista.filter(v=>v.esta&&!v.enEscena&&v.lejos<34);for(const v of l)v.enEscena=true;return ()=>{for(const v of l)v.enEscena=false}};
 const gira=(p,x,y,z,da,k=1,dy=0)=>{alza(pon(toma.ojo,x+Math.sin(p.a+da)*p.d*k,y+p.h+dy,z+Math.cos(p.a+da)*p.d*k),.4);pon(toma.mira,x,y,z)};

 // ---- el paseo por las estrellas de un puzle ----
 function recorre(E,fin){
  const S=[...E.sellos].sort((a,b)=>(b.d.responde==='mano')-(a.d.responde==='mano')),L=E.losas[0],todos=[...S,...E.losas];if(!S.length||cine.activa)return false;
  const C={x:0,y:0,z:0};for(const v of todos){C.x+=v.x/todos.length;C.y+=v.y/todos.length;C.z+=v.z/todos.length}const R=Math.max(3,...todos.map(v=>Math.hypot(v.x-C.x,v.z-C.z))),aqui=Math.atan2(pos.x-C.x,pos.z-C.z);
  let suelta;const vistas=new Set(),brilla=k=>{for(const v of vistas)v.k=Math.max(v.k,k)};
  // Encendidas de verdad: un destello delante de cada una, que a pleno sol la piedra sola casi no se nota
  const luces=dt=>{EFECTOS.grupo.visible=true;EFECTOS.empieza(dt);const t=EFECTOS.hora;for(const v of vistas){const g=v.d.mira??0,k=v.k,x=v.x+Math.sin(g)*.12,z=v.z+Math.cos(g)*.12,y=v.y+.3;EFECTOS.una('brillo',x,y,z,.62*k,'#6fc4ff','#d8f2ff',.32*k);EFECTOS.una('estrella',x,y,z,(.36+.03*Math.sin(t*3+v.x))*k,'#8fd2ff','#ffffff',.42*k)}EFECTOS.acaba(dt)},frente=v=>v.d.mira??Math.atan2(C.x-v.x,C.z-v.z);
  const todo=busca(C.x,C.y+1.1,C.z,aqui,R+2.6,1.9,true),planos=[{dura:2.7,entra(){velo.negro=.0},va(t,u){velo.barras=smooth(clamp(t/.5));toma.fov=48;toma.mezcla=smooth(clamp(t/1.1));gira(todo,C.x,C.y+1.2,C.z,.2-.3*u,1.08-.1*u,.5*(1-u))}}],sonidos=[[.2,()=>nota(146.8,[[0,0],[1.2,.05],[4,0]],{tipo:'triangle'})]];let T=2.7;
  S.forEach((v,i)=>{
   const y=v.y+.3,p=busca(v.x,y,v.z,frente(v)+(v.d.alza>1.2?0:-.6),v.d.alza>1.2?2.5:1.9,v.d.alza>1.2?-.25:.85),s=i%2?-1:1,D=1.95;
   planos.push({dura:D,va(t,u,dt){velo.barras=1;toma.fov=40;gira(p,v.x,y,v.z,s*(.16-.32*u),1.14-.2*smooth(u));if(t>.45)vistas.add(v);brilla(.95+.05*Math.sin(simTime*3));luces(dt)}});
   sonidos.push([T+.45,()=>{const f=NOTAS[i]||880;nota(f,[[0,0],[.015,.13],[1.6,0]]);nota(f*2,[[0,0],[.01,.04],[.9,0]]);burst(vec(v.x,y-bosque.base,v.z),0xa8dcff,mobile?6:12,1.2)}]);T+=D
  });
  // Al final, la losa del centro con todas encendidas alrededor
  const q=L||C,alto=busca(q.x,q.y+.9,q.z,aqui,R+2.4,1.7,true),D=3.1;sonidos.push([T+.1,()=>S.forEach((_,i)=>nota(NOTAS[i]||880,[[0,0],[.3+i*.1,.045],[2.6,0]],{tipo:'triangle'}))]);
  planos.push({dura:D,va(t,u,dt){luces(dt);toma.fov=50;gira(alto,q.x,q.y+.9,q.z,-.12+.3*u,1.05-.08*u);brilla(.9);if(L)E.brillo=Math.max(E.brillo,.55*smooth(clamp((t-.3)/1)))}},
   {dura:1.1,va(t,u){const m=1-smooth(u);toma.fov=50;toma.mezcla=m;velo.barras=m;gira(alto,q.x,q.y+.9,q.z,.18,.97);brilla(.9*m)}});
  return cine.empieza({planos,sonidos,monta(){velo.negro=0;velo.barras=0;player.visible=true;ambiente.volumen=.6;suelta=reune()},desmonta(){suelta();EFECTOS.limpia();EFECTOS.grupo.visible=false}},()=>{partida.anota('vio-'+E.id,true);fin?.()})
 }

 // ---- «Nuevo ataque» ----
 document.head.insertAdjacentHTML('beforeend',`<style>
 #nuevoAtaque{position:absolute;z-index:7;right:max(clamp(18px,5vw,84px),calc(env(safe-area-inset-right) + 10px));top:50%;transform:translateY(-50%);width:min(500px,49vw);max-height:92%;overflow:auto;scrollbar-width:none;box-sizing:border-box;padding:clamp(12px,3.6vh,30px) clamp(20px,3vw,38px);background:linear-gradient(100deg,#0b1226d9,#0b1226f2 30%);border-left:3px solid var(--c,var(--oro));color:var(--crema);font:500 calc(clamp(15px,2.5vh,19px)*var(--k))/1.28 var(--texto);text-shadow:none;pointer-events:auto;animation:nuevoA .34s cubic-bezier(.2,1,.4,1) both}#nuevoAtaque[hidden]{display:none}@keyframes nuevoA{from{opacity:0;transform:translate(26px,-50%)}}
 #nuevoAtaque small{display:block;color:var(--oro);font:700 .95em/1.2 var(--texto)}#nuevoAtaque h2{margin:.06em 0 .1em;color:var(--crema);font:400 calc(clamp(27px,5.6vh,46px)*var(--k))/1.04 var(--titulo)}#nuevoAtaque>p{margin:0 0 .7em;color:var(--mineral)}
 #nuevoAtaque dl{margin:0;display:grid;gap:clamp(5px,1.5vh,13px)}#nuevoAtaque dt{color:var(--c,var(--oro));font:400 1.2em/1.15 var(--titulo)}#nuevoAtaque dd{margin:0}#nuevoAtaque b{color:var(--oro)}
 #nuevoAtaque button{display:block;min-width:190px;height:48px;margin:clamp(9px,2.6vh,22px) 0 0 -6px;padding:0 38px 0 30px;border:0;border-radius:0;background:var(--gota-crema);color:var(--noche);font:700 19px/1 var(--texto);cursor:pointer}#nuevoAtaque button:is(:hover,:focus-visible){background:var(--gota-oro)}
 .aprendiendo #cineSalta{display:none}
 @media(orientation:portrait){#nuevoAtaque{right:0;left:0;top:auto;bottom:0;transform:none;width:auto;max-height:62%;border-left:0;border-top:3px solid var(--c,var(--oro));padding-bottom:max(22px,env(safe-area-inset-bottom))}@keyframes nuevoA{from{opacity:0}}}
 </style>`);
 const caja=document.createElement('div');caja.id='nuevoAtaque';caja.hidden=true;caja.setAttribute('role','dialog');caja.setAttribute('aria-label','Nuevo ataque');$('stage').append(caja);
 let abierta=null,desde=0;
 // Cómo se usa, con las palabras de lo que se esté usando: dedos, teclado o mando
 function usos(id){
  const a=ENTRADAS.aparato,N=q=>'<b>'+ENTRADAS.nombre(q)+'</b>',m=COMBATE.DATOS.movimientos[id],k=Math.max(0,movimientos().indexOf(id)),corto='<b>'+(m.boton||m.nombre)+'</b>',l=[];
  if(id==='chispa-astral')l.push(['Explorando',a==='tactil'?'Apunta con la cámara a una estrella de piedra y toca <b>Chispa</b>.':a==='mando'?'Apunta con la cámara a una estrella de piedra y pulsa '+N('hablar')+'.':'Apunta con el ratón a una estrella de piedra y haz <b>clic</b>.']);
  l.push(['En las peleas',(a==='tactil'?ENTRADAS.cfg.modo==='pocos'?'Toca <b>Poder</b> y después '+corto+'.':'Toca '+corto+'.':'Pulsa '+N('mov'+k)+'.')+(m.carga?' Si lo mantienes pulsado, sale más fuerte.':'')]);
  if(m.coste?.energia)l.push(['Gasta energía','Es la barra que hay bajo la vida. Lejos del rival y quieto, la recuperas.']);return l
 }
 const movimientos=()=>partida.recuerda('sabe-chispa')?['chispa-astral']:[];
 function ataque(id,fin){
  const m=COMBATE.DATOS.movimientos[id];if(!m||cine.activa)return false;
  let suelta;const X=pos.x,Z=pos.z,Y=()=>pos.y+bosque.base,h=fichaJugador().altura||1,e=COMBATE.elemento(m.tipo),p=busca(X,Y()+h*.62,Z,face+.3,1.05+h*1.75,h*.12),alto=innerHeight>innerWidth;
  const plano=(da,k)=>{const y=Y()+h*.6;gira(p,X,y,Z,da,k);const d=p.d*k,s=Math.sin(p.a+da),c=Math.cos(p.a+da);if(alto)toma.mira.y-=d*.24;else{toma.mira.x+=c*d*.3;toma.mira.z-=s*d*.3}toma.fov=40},mano=vec();
  const luce=(dt,u)=>{EFECTOS.grupo.visible=true;EFECTOS.empieza(dt);const {x,y,z}=CHISPA.mano(mano),t=EFECTOS.hora;EFECTOS.una('nebulosa',x,y,z,.07*u*h/.7,e.color,e.claro,u,1,0,.3);EFECTOS.una('estrella',x,y,z,(.13+.015*Math.sin(t*5))*u*h/.7,e.color,e.claro,.8*u,1,0,0,t*1.4);EFECTOS.una('brillo',x,y,z,.26*u*h/.7,e.color,e.claro,.2*u);
   if(Math.random()<dt*9*u)EFECTOS.suelta('estrella',{x,y,z},.028,e.color,e.claro,{v:{x:(Math.random()-.5)*.5,y:.25+.3*Math.random(),z:(Math.random()-.5)*.5},vida:.9,frena:1.2,gira:2});EFECTOS.acaba(dt)};
  const quieto={dura:1e9,entra(){abre(id,m)},va(t,u,dt){toma.mezcla=1;velo.barras=0;plano(.1*Math.sin(t*.22),1);luce(dt,1)}};
  abierta={quieto};document.body.classList.add('aprendiendo');
  const va=cine.empieza({planos:[{dura:.8,va(t,u,dt){toma.mezcla=smooth(u);velo.barras=0;plano(0,1.2-.2*smooth(u));luce(dt,u)}},quieto,{dura:.7,va(t,u,dt){toma.mezcla=1-smooth(u);velo.barras=0;plano(0,1);luce(dt,1-u)}}],
   sonidos:[[.15,()=>[587.3,739.99,880,1174.7].forEach((f,i)=>nota(f,[[0,0],[.09*i+.001,0],[.09*i+.02,.09],[.09*i+1.1,0]],{tipo:'triangle'}))]],
   monta(){velo.negro=0;velo.barras=0;player.visible=true;suelta=reune()},salta(){},desmonta(){suelta();caja.hidden=true;abierta=null;document.body.classList.remove('aprendiendo');EFECTOS.limpia();EFECTOS.grupo.visible=false}},
   ()=>{partida.anota('ataque-'+id,true);if(!mobile&&!paused)lockMouse();fin?.()});
  if(!va){abierta=null;document.body.classList.remove('aprendiendo')}return va
 }
 function abre(id,m){
  desde=performance.now();caja.style.setProperty('--c',FICHERO.color(m.tipo));caja.innerHTML='<small>Nuevo ataque</small><h2></h2><p></p><dl></dl><button type="button">Entendido</button>';caja.querySelector('h2').textContent=m.nombre;caja.querySelector('p').textContent=m.ayuda||'';
  caja.querySelector('dl').innerHTML=usos(id).map(([t,q])=>'<div><dt>'+t+'</dt><dd>'+q+'</dd></div>').join('');caja.hidden=false;const b=caja.querySelector('button');b.onclick=ev=>{ev.stopPropagation();cierra()};b.focus({preventScroll:true})
 }
 function cierra(){if(!abierta||caja.hidden)return false;caja.hidden=true;tone(520,560,.05,.014);abierta.quieto.dura=0;return true}
 for(const t of ['pointerdown','mousedown'])caja.addEventListener(t,e=>e.stopPropagation());
 // Con el ratón atrapado por el juego no hay flecha con la que ir al botón: vale un clic en cualquier parte
 addEventListener('mousedown',e=>{if(abierta&&!caja.hidden&&!paused&&!mobile&&performance.now()-desde>700&&!caja.contains(e.target)){e.stopImmediatePropagation();e.preventDefault();cierra()}},true);
 const tecla=mundo.tecla;mundo.tecla=e=>{if(abierta&&!paused&&['KeyE','Enter','NumpadEnter','Space'].includes(e.code)){e.preventDefault?.();if(!e.repeat)cierra();return true}return tecla?.(e)};

 // ---- cuándo: el ataque, en cuanto acaba la charla en la que se aprende; el paseo, al llegar ----
 let reloj=0;const dibuja=santuario.actualiza;santuario.actualiza=dt=>{
  dibuja(dt);if((reloj-=dt)>0)return;reloj=.25;if(!listo())return;
  if(idJugador()==='astreo')for(const id of movimientos())if(!partida.recuerda('ataque-'+id)&&!COMPAÑIA.hablando){ataque(id);return}
  for(const E of Object.values(ENIGMAS.lista))if(E.e.ensena&&!partida.recuerda('vio-'+E.id)&&ENIGMAS.activo(E)&&!E.sellos.some(v=>v.queda>0)&&[...E.sellos,...E.losas].some(v=>v.esta&&v.lejos<LEJOS)){recorre(E);return}
 };
 return {recorre,ataque,cierra,movimientos,get abierta(){return !!abierta&&!caja.hidden}}
})();

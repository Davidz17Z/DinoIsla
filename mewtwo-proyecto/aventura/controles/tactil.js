// Los mandos de la pantalla táctil: la palanca (flotante o fija), dónde va cada botón y el editor para moverlos. Lo que hace cada botón de la pelea está
// en combate/vista/interfaz.js (hazPad); aquí, las posiciones, que se cuentan desde la esquina de abajo, en unidades de una pantalla de 412 de alto.
const TACTIL=(()=>{
 const {cfg}=ENTRADAS;
 // [x, y, ancho, alto] del centro. «pocos»: cuatro botones con más de un uso. «todos»: uno para cada cosa
 const SITIOS={
  pocos:{ligero:[76,78,112,112],poder:[152,184,96,96],guardia:[197,68,88,88],salta:[52,190,78,78]},
  todos:{ligero:[76,74,112,112],guardia:[184,50,78,78],salta:[170,138,78,78],esquiva:[262,96,78,78],mov0:[210,214,130,52],mov1:[72,214,130,52],mov2:[210,274,130,52],mov3:[72,274,130,52],concentra:[72,332,112,44]}
 },NOMBRE={ligero:'Golpear',poder:'Poder',guardia:'Defensa',salta:'Saltar',esquiva:'Esquivar',mov0:'Ataque 1',mov1:'Ataque 2',mov2:'Ataque 3',mov3:'Ataque 4',concentra:'Lento',palanca:'Palanca'};
 // Tamaño físico parecido en todas las pantallas: crece poco en las tabletas, y todo queda pegado a la esquina, al alcance del pulgar
 let AN=innerWidth,AL=innerHeight;addEventListener('resize',()=>{AN=innerWidth;AL=innerHeight},{capture:true});   // preguntarlo por cada botón obligaba a recolocar la página cada vez
 const u=()=>clamp(Math.min(AN,AL)/412,.82,1.3)*cfg.tam*(cfg.modo==='todos'&&AN<AL?.88:1),lado=()=>cfg.mano==='izq'?'left':'right',otro=()=>cfg.mano==='izq'?'right':'left';
 function sitio(q,modo=cfg.modo){const [x,y,w,h]=SITIOS[modo][q],s=cfg.sitios[modo]?.[q]||{},k=s.k||1;return {x:s.x??x,y:s.y??y,w:w*k,h:h*k}}
 function pon(o,q,modo){const s=sitio(q,modo),k=u();o.style.setProperty('--u',(k*s.h/SITIOS[modo||cfg.modo][q][3]).toFixed(3));Object.assign(o.style,{width:s.w*k+'px',height:s.h*k+'px',left:'auto',right:'auto',bottom:(s.y-s.h/2)*k+'px'});o.style[lado()]=(s.x-s.w/2)*k+'px'}
 // Los de explorar comparten sitio con los de pelear: esquivar siempre está donde la defensa. Van dentro de #hud, así que se dan en píxeles desde arriba
 function ponEn(o,q){const s=sitio(q),k=u(),h=$('hud').getBoundingClientRect(),m=margen(),x=cfg.mano==='izq'?m.izq+s.x*k:h.width-m.der-s.x*k,y=h.height-m.abajo-s.y*k,d=s.h*k;Object.assign(o.style,{width:d+'px',height:d+'px',left:x-d/2+'px',top:y-d/2+'px'})}
 const regla=document.createElement('i');regla.style.cssText='position:fixed;visibility:hidden;pointer-events:none;width:0;height:0;padding:0 env(safe-area-inset-right) env(safe-area-inset-bottom) env(safe-area-inset-left)';document.body.append(regla);
 function margen(){const s=getComputedStyle(regla);return {der:parseFloat(s.paddingRight)||0,izq:parseFloat(s.paddingLeft)||0,abajo:parseFloat(s.paddingBottom)||0}}
 // ---- cada dedo es suyo: un botón solo escucha al dedo que lo pulsó, aunque salga de sus bordes ----
 const dedos=new Map();
 function boton(o,nombre,{baja,mueve,sube}){
  let id=null,x0=0,y0=0,lx=0,ly=0;const fin=(e,corta)=>{if(e.pointerId!==id)return;id=null;dedos.delete(e.pointerId);o.classList.remove('pressed');sube?.(corta,{x:e.clientX-x0,y:e.clientY-y0})};
  o.onpointerdown=e=>{e.preventDefault();if(paused||id!==null)return;id=e.pointerId;dedos.set(id,nombre);try{o.setPointerCapture(id)}catch{}x0=lx=e.clientX;y0=ly=e.clientY;o.classList.add('pressed');unlock();ENTRADAS.vibra(6,.15);baja?.(e)};
  o.onpointermove=e=>{if(e.pointerId!==id||paused)return;const dx=e.clientX-lx,dy=e.clientY-ly;lx=e.clientX;ly=e.clientY;mueve?.({x:e.clientX-x0,y:e.clientY-y0,dx,dy,origen(){x0=e.clientX;y0=e.clientY}})};
  o.onpointerup=e=>fin(e,false);o.onpointercancel=o.onlostpointercapture=e=>fin(e,true)
 }
 const api={SITIOS,NOMBRE,u,lado,otro,sitio,pon,ponEn,margen,boton,dedos,suelta(){},coloca(){},edita(){}};
 if(!mobile)return api;
 document.head.insertAdjacentHTML('beforeend',`<style>
 #stick{opacity:var(--alfa,1);transition:opacity .2s}#pad,#peleaPad{opacity:var(--alfa,1)}#stick.flota{opacity:calc(var(--alfa,1)*.5)}#stick.toca{opacity:var(--alfa,1);transition:none}
 .zurdo.touch #stick{left:auto;right:var(--left)}.zurdo #peleaPad{right:auto;left:env(safe-area-inset-left)}.con-mando :is(#stick,#peleaPad,#pad),.con-teclas :is(#stick,#peleaPad,#pad){opacity:0}
 :is(#peleaPad,#pad) button:after{content:'';position:absolute;inset:calc(-7px*var(--toque,1));border-radius:inherit}
 #colocaBotones{position:fixed;inset:0;z-index:85;background:#0b1226f0;color:var(--crema);font:500 17px/1.2 var(--texto);touch-action:none;user-select:none;-webkit-user-select:none}#colocaBotones[hidden]{display:none}
 #colocaBotones.rejilla:before{content:'';position:absolute;inset:0;background:repeating-linear-gradient(90deg,#efe5cc24 0 1px,transparent 1px var(--g)),repeating-linear-gradient(#efe5cc24 0 1px,transparent 1px var(--g))}
 #colocaBotones .pieza{position:absolute;display:grid;place-items:center;touch-action:none;cursor:grab;opacity:max(.35,var(--alfa,1))}#colocaBotones .pieza.ya .f{stroke:var(--oro);stroke-width:6;stroke-dasharray:none}#colocaBotones .pieza.ya{--ct:var(--oro)}#colocaBotones .pieza.ya .b{fill:#3a3322;fill-opacity:1}#colocaBotones .pieza.choca .b{fill:#8c2f2f;fill-opacity:.95}#colocaBotones .pieza.choca{--ct:var(--crema)}
 #colocaBarra{position:absolute;left:50%;top:max(10px,env(safe-area-inset-top));transform:translateX(-50%);z-index:2;display:flex;flex-wrap:wrap;justify-content:center;gap:6px 8px;width:min(560px,66vw)}
 #colocaBarra :is(button,select){width:auto;height:44px;min-width:44px;padding:0 26px 0 20px;border:0;border-radius:0;background:var(--hoja-azul);color:var(--crema);font:700 16px/1 var(--texto)}#colocaBarra .si{background:var(--gota-crema);color:var(--noche)}#colocaBarra .on{background:var(--hoja-oro);color:var(--noche)}#colocaBarra p{flex:1 0 100%;margin:2px 0 0;text-align:center;font-size:16px}
 </style>`);
 // ---- la palanca ----
 const pad=$('stick'),nub=$('nub');let id=null,ox=0,oy=0,rad=1,t0=0,lejos=0;
 const pinta=(x,y)=>{nub.style.transform='translate3d('+x.toFixed(1)+'px,'+y.toFixed(1)+'px,0)'},corre=si=>{if(!!stick.corre===si)return;stick.corre=si;pad.classList.toggle('corre',si);if(!PELEA.activa)keys.ShiftLeft=si;if(si)ENTRADAS.vibra(10,.2)};
 function suelta(){if(id!==null)dedos.delete(id);id=null;stick.x=stick.z=0;corre(false);pad.classList.remove('toca');pad.style.transform='';nub.style.transition='transform .1s ease-out';pinta(0,0)}
 function empieza(e,x,y){id=e.pointerId;t0=performance.now();lejos=0;ox=x;oy=y;rad=pad.offsetWidth*.34*cfg.radio;dedos.set(id,'palanca');nub.style.transition='none';pad.classList.add('toca');try{pad.setPointerCapture(id)}catch{}}
 function mueve(e){
  if(e.pointerId!==id)return;let x=e.clientX-ox,y=e.clientY-oy;const d=Math.hypot(x,y)||1,r=d/rad;lejos=Math.max(lejos,d);
  // si el dedo se va muy lejos, la palanca flotante lo sigue: al volver no hay que deshacer todo el camino
  if(cfg.palanca==='flota'&&r>1.9){const s=(r-1.9)*rad/d;ox+=x*s;oy+=y*s;situa(ox,oy);x=e.clientX-ox;y=e.clientY-oy}
  const n=Math.hypot(x,y)||1,q=n/rad,m=clamp((q-cfg.muerta)/(1-cfg.muerta));stick.x=x/n*m;stick.z=-y/n*m;corre(q>(stick.corre?1.15:1.35));const t=Math.min(n,rad);pinta(x/n*t,y/n*t)
 }
 function situa(x,y){pad.style.transform='';const r=pad.getBoundingClientRect(),k=r.width/2;x=clamp(x,k*.75,innerWidth-k*.75);y=clamp(y,k*.75,innerHeight-k*.75);pad.style.transform='translate('+(x-r.x-k).toFixed(1)+'px,'+(y-r.y-k).toFixed(1)+'px)'}
 pad.onpointerdown=e=>{e.preventDefault();if(paused||id!==null)return;unlock();const r=pad.getBoundingClientRect();empieza(e,r.x+r.width/2,r.y+r.height/2);mueve(e)};
 pad.onpointermove=mueve;pad.onpointerup=pad.onpointercancel=pad.onlostpointercapture=e=>{if(e.pointerId!==id)return;if(e.type==='pointerup'&&lejos<9&&performance.now()-t0<230)api.toque?.(e.clientX,e.clientY);suelta()};
 // Flotante: aparece donde se apoya el pulgar, en su mitad de la pantalla
 addEventListener('pointerdown',e=>{
  if(e.isPrimary&&id!==null)suelta();   // el navegador perdió el aviso de que se levantó
  if(cfg.palanca!=='flota'||id!==null||paused||e.pointerType==='mouse'||e.target!==canvas||mundo.cine||dialogo.con||mundo.leyendo?.())return;const x=cfg.mano==='izq'?innerWidth-e.clientX:e.clientX;if(x>innerWidth*.42||e.clientY<innerHeight*.3)return;
  e.preventDefault();e.stopImmediatePropagation();unlock();situa(e.clientX,e.clientY);empieza(e,e.clientX,e.clientY);mueve(e)
 },true);
 const antes=releaseTouch;releaseTouch=()=>{antes();suelta();dedos.clear()};
 // ---- colocar todo según los ajustes ----
 const oyentes=[];
 function coloca(){
  const r=document.documentElement.style;r.setProperty('--alfa',cfg.alfa);r.setProperty('--toque',cfg.toque);document.body.classList.toggle('zurdo',cfg.mano==='izq');pad.classList.toggle('flota',cfg.palanca==='flota');
  const s=cfg.sitios[cfg.modo]?.palanca;pad.style.left=pad.style.right=pad.style.bottom=pad.style.width='';if(s){const k=u();pad.style.width=132*(s.k||1)*k+'px';pad.style.bottom=(s.y-66*(s.k||1))*k+'px';pad.style[otro()]=(s.x-66*(s.k||1))*k+'px';pad.style[lado()]='auto'}
  for(const f of oyentes)f()
 }
 // ---- perfiles y editor ----
 const PERFIL={normal:['Normal',{modo:'pocos',mano:'der',tam:1}],chicas:['Manos pequeñas',{modo:'pocos',mano:'der',tam:.87}],grandes:['Manos grandes',{modo:'pocos',mano:'der',tam:1.14}],zurdo:['Zurdos',{modo:'pocos',mano:'izq',tam:1}],varios:['Varios dedos (un botón para cada cosa)',{modo:'todos',mano:'der',tam:1}]},SUYO=['modo','mano','tam','alfa','sitios','palanca','radio','muerta','toque'];
 function perfil(p){if(p.startsWith('mio')){const m=cfg.mios[p];if(m)Object.assign(cfg,structuredClone(m))}else Object.assign(cfg,PERFIL[p][1],{sitios:{}});cfg.perfil=p;ENTRADAS.guarda('tactil')}
 const guardaMio=p=>{cfg.mios[p]=structuredClone(Object.fromEntries(SUYO.map(k=>[k,cfg[k]])));cfg.perfil=p;ENTRADAS.guarda('tactil')};
 const opciones=()=>[...Object.entries(PERFIL).map(([i,q])=>[i,q[0]]),...['mio1','mio2'].filter(p=>cfg.mios[p]).map(p=>[p,'Mi perfil '+p.at(-1)])];
 document.body.insertAdjacentHTML('beforeend','<div id="colocaBotones" hidden role="dialog" aria-label="Colocar los botones"><div id="colocaBarra"></div></div>');const ed=$('colocaBotones'),barra=$('colocaBarra');let elegida='ligero',alCerrar=null;
 function piezas(){
  ed.querySelectorAll('.pieza').forEach(o=>o.remove());const k=u(),m=margen(),l=[];ed.style.setProperty('--g',20*k+'px');
  for(const q of [...Object.keys(SITIOS[cfg.modo]),'palanca']){
   const o=document.createElement('div'),mio=q==='palanca';o.className='pieza'+(q===elegida?' ya':'');const F={ligero:['zarpa','golpear'],poder:['astro','poder'],guardia:['escudo','defensa'],salta:['hoja','saltar'],esquiva:['huella','esquivar'],palanca:['huella','controles']}[q];if(F)BOTONES.viste(o,{forma:F[0],icono:F[1],texto:NOMBRE[q],primero:q==='ligero'});else{o.classList.add('bt','placaB');o.innerHTML=BOTONES.cuerpo(TRAZO.placa.proyectil||TRAZO.placa.defensa,'0 0 140 56',true)+'<span class="rotulo">'+NOMBRE[q]+'</span>'}let s=mio?null:sitio(q);
   if(mio){const g=cfg.sitios[cfg.modo]?.palanca,r=pad.getBoundingClientRect(),w=r.width/k||132;s=g?{x:g.x,y:g.y,w:132*(g.k||1),h:132*(g.k||1)}:{x:w/2+18,y:w/2+18,w,h:w}}
   const L=mio?otro():lado(),situar=()=>{Object.assign(o.style,{width:s.w*k+'px',height:s.h*k+'px',bottom:m.abajo+(s.y-s.h/2)*k+'px'});o.style[L]=(L==='left'?m.izq:m.der)+(s.x-s.w/2)*k+'px'};situar();
   const guardaS=()=>{(cfg.sitios[cfg.modo]??={})[q]={...(cfg.sitios[cfg.modo]?.[q]),x:Math.round(s.x),y:Math.round(s.y)}};let dedo=null,x=0,y=0;
   o.onpointerdown=e=>{e.preventDefault();e.stopPropagation();dedo=e.pointerId;try{o.setPointerCapture(dedo)}catch{}x=e.clientX;y=e.clientY;elegida=q;ed.querySelectorAll('.pieza').forEach(z=>z.classList.toggle('ya',z===o))};
   o.onpointermove=e=>{if(e.pointerId!==dedo)return;const dx=(e.clientX-x)/k*(L==='left'?1:-1),dy=-(e.clientY-y)/k;x=e.clientX;y=e.clientY;s.x=clamp(s.x+dx,s.w/2+2,innerWidth/k-s.w/2-2);s.y=clamp(s.y+dy,s.h/2+2,innerHeight/k-s.h/2-2);situar();choques(l)};
   o.onpointerup=o.onpointercancel=e=>{if(e.pointerId!==dedo)return;dedo=null;if(ed.classList.contains('rejilla')){s.x=Math.round(s.x/10)*10;s.y=Math.round(s.y/10)*10;situar()}guardaS();cfg.perfil='';ENTRADAS.guarda('tactil');choques(l)};
   l.push(o);ed.append(o)
  }
  choques(l)
 }
 // En rojo, los que se pisan: ahí un toque sería dudoso
 function choques(l){const R=l.map(o=>o.getBoundingClientRect());l.forEach((o,i)=>o.classList.toggle('choca',R.some((b,j)=>{if(i===j)return false;const a=R[i],r1=Math.min(a.width,a.height)/2,r2=Math.min(b.width,b.height)/2,x=Math.max(0,Math.abs(a.x+a.width/2-b.x-b.width/2)-(a.width/2-r1)-(b.width/2-r2)),y=Math.max(0,Math.abs(a.y+a.height/2-b.y-b.height/2)-(a.height/2-r1)-(b.height/2-r2));return Math.hypot(x,y)<r1+r2-2})))}
 function tamaño(d){const m=cfg.sitios[cfg.modo]??={},s=elegida==='palanca'?{x:84,y:84,...m.palanca}:{...sitio(elegida),...m[elegida]};m[elegida]={x:Math.round(s.x),y:Math.round(s.y),k:clamp(Math.round(((s.k||1)+d)*100)/100,.7,1.6)};cfg.perfil='';ENTRADAS.guarda('tactil');piezas()}
 function edita(fin){
  alCerrar=fin||null;ed.hidden=false;const b=(t,f,c='')=>{const o=document.createElement('button');o.type='button';o.textContent=t;o.className=c;o.onclick=()=>f(o);return o},s=document.createElement('select');s.setAttribute('aria-label','Perfil');
  const llena=()=>{s.replaceChildren(new Option('Perfil…',''),...opciones().map(([i,t])=>new Option(t,i)));s.value=cfg.perfil||''};llena();s.onchange=()=>{if(s.value){perfil(s.value);piezas()}};const nota=document.createElement('p');nota.textContent='Arrastra cada botón a donde te quede cómodo.';
  barra.replaceChildren(s,b('Más pequeño',()=>tamaño(-.1)),b('Más grande',()=>tamaño(.1)),b('Rejilla',o=>o.classList.toggle('on',ed.classList.toggle('rejilla'))),b('Guardar en 1',()=>{guardaMio('mio1');llena();nota.textContent='Guardado en «Mi perfil 1».'}),b('Guardar en 2',()=>{guardaMio('mio2');llena();nota.textContent='Guardado en «Mi perfil 2».'}),b('Restaurar',()=>{perfil('normal');Object.assign(cfg,{alfa:1,radio:1,muerta:ENTRADAS.BASE.muerta,toque:1,palanca:'flota'});ENTRADAS.guarda('tactil');llena();piezas()}),b('Listo',cierra,'si'),nota);piezas()
 }
 function cierra(){ed.hidden=true;coloca();alCerrar?.()}
 addEventListener('keydown',e=>{if(!ed.hidden&&e.code==='Escape'){e.stopImmediatePropagation();cierra()}},true);
 ENTRADAS.alCambiar(q=>{if(q!=='aparato'&&q!=='teclas')coloca()});addEventListener('resize',()=>{coloca();if(!ed.hidden)piezas()});
 return Object.assign(api,{suelta,coloca,edita,cierra,perfil,opciones,alColocar:f=>oyentes.push(f)})
})();

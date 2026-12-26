// Aprender a pelear peleando: mientras dura el combate van saliendo indicaciones cortas, de una en una, y no se pasa a la siguiente hasta hacer lo que
// dice (o tras un rato, para no atascar a nadie). En cada una el rival hace lo justo para practicarla; entre unas y otras se pelea de verdad.
//   PELEA.empieza({…,tutorial:true}) · TUTORIAL.termina() lo salta · TUTORIAL.suelto(op) prepara uno para «Combate de prueba»
const TUTORIAL=(()=>{
 const V=COMBATE.V,tactil=()=>ENTRADAS.aparato==='tactil',pocos=()=>tactil()&&ENTRADAS.cfg.modo==='pocos',N=q=>'<b>'+ENTRADAS.nombre(q)+'</b>',DEDO={ligero:'Golpear',salta:'Saltar'};
 const como=q=>tactil()?'<b>'+(DEDO[q]||(pocos()?'Defensa':{guardia:'Bloquear',esquiva:'Esquivar'}[q]))+'</b>':N(q),toca=q=>(tactil()?'toca ':'pulsa ')+como(q),manten=q=>'mantén '+como(q),may=t=>t.replace(/^(<b>)?./,x=>x.toUpperCase());
 const andar=()=>tactil()?'la <b>palanca</b>':ENTRADAS.aparato==='mando'?'la <b>palanca izquierda</b>':'<b>'+['adelante','izquierda','atras','derecha'].map(q=>ENTRADAS.nombre(q)).join(' ')+'</b>',directo=()=>ENTRADAS.cfg.largo==='sigue';
 // rival: qué hace mientras tanto (cerca/lejos, a qué distancia se pone; ataca, con qué y cada cuánto). botones: cuáles se iluminan en el móvil
 const PASOS=[
  {id:'anda',texto:()=>tactil()?'Mueve '+andar()+' para andar':may(andar())+' para andar',rival:{cerca:2,lejos:7}},
  {id:'golpea',texto:()=>'Acércate y '+toca('ligero'),botones:'ligero',rival:{}},
  {id:'combo',texto:()=>may(toca('ligero'))+' tres veces seguidas',botones:'ligero',cuenta:3,rival:{}},
  {libre:7},
  {id:'bloquea',texto:()=>'Te va a pegar: '+manten('guardia'),botones:'guardia',pide:'guardia',rival:{cerca:.5,lejos:1.1,ataca:'ligero',cada:1.5}},
  {id:'esquiva',texto:()=>'Va a embestir: '+toca('esquiva')+' para apartarte',botones:'guardia esquiva',pide:'esquiva',rival:{cerca:2.6,lejos:4.2,ataca:'ataque-rapido',cada:1.7}},
  {libre:8},
  {id:'salta',texto:()=>'Va a golpear el suelo: '+toca('salta'),botones:'salta',pide:'salta',rival:{cerca:2.4,lejos:4,ataca:'terremoto',cada:1.8}},
  {id:'fuerte',texto:()=>may(directo()&&!tactil()?toca('fuerte'):manten('ligero'))+': un golpe fuerte que lo levanta',botones:'ligero',rival:{},vale:()=>!(directo()&&tactil())},
  {id:'aire',texto:()=>may(toca('salta'))+' y, en el aire, '+toca('ligero'),botones:'ligero salta',rival:{}},
  {id:'persigue',texto:()=>'De lejos, '+toca('salta')+' y, en el aire, '+(tactil()?'<b>Perseguir</b>':como('salta')+' otra vez')+': vas hacia él',botones:'salta',rival:{cerca:3.2,lejos:4.8}},
  {fin:2.6,texto:()=>'Ya sabes pelear. ¡A por él!'}
 ],
 // La primera pelea en la que ya se tiene un ataque: lanzarlo, cargarlo y saber que gasta. PELEA.empieza({…,tutorial:'ataque'})
 nuevo=()=>COMBATE.DATOS.movimientos[yo().movs[0]],corto=()=>'<b>'+(nuevo().boton||nuevo().nombre)+'</b>',sacar=()=>tactil()?pocos()?'toca <b>Poder</b> y después '+corto():'toca '+corto():'pulsa '+N('mov0'),
 ATAQUE=[
  {id:'lanza',texto:()=>'Tienes un ataque nuevo: '+sacar(),botones:'poder mov0 op0',rival:{cerca:2.4,lejos:5}},
  {id:'carga',texto:()=>'Otra vez, pero <b>sin soltar</b>: se carga y sale más fuerte',botones:'poder mov0 op0',rival:{cerca:2.4,lejos:5},vale:()=>!!nuevo().carga},
  {fin:3.4,texto:()=>'Gasta energía: lejos y quieto, la recuperas. ¡A por él!'}
 ],TOPE=26;let L=PASOS;
 document.head.insertAdjacentHTML('beforeend',`<style>
 #peleaGuia{position:absolute;left:50%;top:calc(max(3.6vh,env(safe-area-inset-top)) + clamp(48px,11.5vh,84px));transform:translateX(-50%);display:flex;align-items:center;gap:14px;max-width:min(640px,86vw);box-sizing:border-box;padding:10px 44px 10px 32px;background:var(--hoja-azul);font:500 calc(clamp(18px,3.1vh,24px)*var(--k))/1.2 var(--texto);text-shadow:none;transition:background .2s,color .2s}#peleaGuia[hidden]{display:none}#peleaGuia.entra{animation:peleaGuia .3s cubic-bezier(.2,1.2,.4,1)}@keyframes peleaGuia{from{opacity:0;transform:translate(-50%,-14px)}}
 #peleaGuia b{color:var(--oro)}#peleaGuia.bien{background:var(--hoja-oro);color:var(--noche)}#peleaGuia.bien b{color:inherit}#peleaGuia em{display:flex;gap:6px}#peleaGuia em:empty{display:none}#peleaGuia i{width:18px;height:18px;background:currentColor;-webkit-mask:var(--est1) center/100% 100%;mask:var(--est1) center/100% 100%;opacity:.35;transition:opacity .12s}#peleaGuia i.si{opacity:1}
 .guiado #peleaDi{top:37%}.guiado #peleaPista{display:none}.touch #peleaGuia{top:calc(max(3.6vh,env(safe-area-inset-top)) + 48px)}#peleaPad .guia .onda{animation:guiaBoton 1s infinite ease-out}@keyframes guiaBoton{from{opacity:1}to{opacity:0;transform:scale(1.4)}}
 @media(orientation:portrait){.touch #peleaGuia{top:calc(max(70px,env(safe-area-inset-top) + 64px) + 52px);width:max-content}}@media(prefers-reduced-motion:reduce){#peleaGuia.entra,#peleaPad .guia .onda{animation:none}#peleaPad .guia .onda{opacity:1}}
 </style>`);
 $('pelea').insertAdjacentHTML('beforeend','<div id="peleaGuia" role="status" hidden><span></span><em></em></div>');const guia=$('peleaGuia'),letra=guia.firstChild,puntos=guia.lastChild;
 let b=null,i=-1,t=0,bien=0,n=0,tP=0,tUlt=-9,anda=0,intento=null,viejo=null,casi=0;const paso=()=>b&&L[i],yo=()=>PELEA.yo,rival=()=>b.luchadores[1];
 const listo=()=>{if(bien)return;bien=.75;n=paso().cuenta||0;pinta();guia.classList.add('bien');SONIDOS.toca('elige');ENTRADAS.vibra(14,.3)};
 function pinta(){
  const p=paso(),ve=!!p?.texto;guia.hidden=!ve;document.body.classList.toggle('guiado',ve);if(ve){letra.innerHTML=p.texto();puntos.replaceChildren(...Array.from({length:p.cuenta||0},(_,k)=>{const o=document.createElement('i');o.className=k<n?'si':'';return o}))}
  const q=ve&&!bien?(p.botones||'').split(' '):[];document.querySelectorAll('#peleaPad button').forEach(o=>o.classList.toggle('guia',o.dataset.q!==undefined&&o.dataset.q.split(' ').some(x=>q.includes(x))))
 }
 function va(k){
  while(L[k]?.vale&&!L[k].vale())k++;if(k>=L.length)return termina();i=k;t=bien=n=anda=casi=0;tP=.9;intento=null;tUlt=-9;const p=paso(),r=rival();
  r.sinMente=!!p.rival;if(p.rival)Object.assign(r.orden,COMBATE.ordenNueva());if(p.fin)suelta();pinta();guia.classList.remove('bien','entra');void guia.offsetWidth;guia.classList.add('entra')
 }
 // Se acaban las redes: desde aquí la pelea cuenta entera, y se empieza con fuerzas
 function suelta(){const l=yo();l.rec.vida=Math.max(l.rec.vida,l.max.vida*.85);l.rec.aguante=l.max.aguante;rival().sinMente=false;PELEA.o.tutorial='hecho'}
 function termina(){if(!b)return;if(L===ATAQUE)PELEA.o.alAprender?.();if(PELEA.o.tutorial!=='hecho')suelta();b=null;i=-1;guia.hidden=true;document.body.classList.remove('guiado');document.querySelectorAll('#peleaPad .guia').forEach(o=>o.classList.remove('guia'))}
 // El rival, mientras dura una indicación
 function lleva(p,dt){
  const l=yo(),r=rival(),o=r.orden,q=p.rival,d=V.plano(l.p,r.p)-l.radio-r.radio,u=V.norm(V.de(l.p.x-r.p.x,0,l.p.z-r.p.z));Object.assign(o,{mx:0,mz:0,corre:false,guardia:false});if(!intento?.hecho||p.id!=='esquiva')o.apunta=COMBATE.centro(l);   // si ya se ha apartado, la embestida va a donde estaba
  if(r.accion||r.pose!=='pie'||bien)return;const k=q.lejos!==undefined&&d>q.lejos?.8:q.cerca!==undefined&&d<q.cerca?-.55:0;o.mx=u.x*k;o.mz=u.z*k;
  if(q.ataca&&l.pose==='pie'&&(tP+=dt)>q.cada&&k<=0&&d<q.lejos+.6){tP=0;r.recargas={};r.rec.energia=r.max.energia;r.rec.aguante=r.max.aguante;o.mov=q.ataca}
 }
 function cuadro(dt){
  const p=paso();if(!p||b.fase!=='lucha'){if(b&&b.fase!=='lucha')termina();return}if(b.quieta)return;const l=yo(),r=rival(),v=dt*b.velocidad;t+=dt;
  if(p.fin){if(t>p.fin)termina();return}
  // nadie cae mientras se aprende: hay un suelo de vida, y el del rival baja según avanza la pelea
  if(!l.ko){l.rec.vida=Math.max(l.rec.vida,l.max.vida*.5);l.rec.aguante=Math.max(l.rec.aguante,l.max.aguante*.35);l.agotado=false;if(L===ATAQUE){l.rec.energia=Math.max(l.rec.energia,l.max.energia*.5);l.recargas={}}}if(!r.ko)r.rec.vida=Math.max(r.rec.vida,r.max.vida*(1-.5*i/L.length));
  if(p.libre){if(t>p.libre&&!r.accion&&r.pose==='pie')va(i+1);return}
  lleva(p,v);
  if(bien){if((bien-=dt)<=0)va(i+1);return}
  if(p.id==='anda'&&(anda+=Math.hypot(l.v.x,l.v.z)*v)>2.2&&l.suelo)return listo();
  // esquivar y saltar valen si ese ataque no le ha dado: se mira cuando ha pasado del todo
  if(p.id==='esquiva'||p.id==='salta'){
   const a=r.accion;if(a&&a.mov.id===p.rival.ataca&&intento?.a!==a&&a!==viejo)intento={a,hecho:false,daño:false,cae:!l.suelo};
   if(intento){if(intento.hecho&&p.id==='esquiva')intento.a.persigue=false;if(p.id==='salta'&&!l.suelo)intento.hecho=true;if(!a&&!b.ataques.some(o=>o.equipo===r.equipo&&!o.fin)){const q=intento;viejo=q.a;intento=null;if(q.hecho&&(!q.daño||++casi>1))return listo();if(q.daño)PELEA.di('Casi. Otra vez')}}
  }
  if(t>TOPE)va(i+1)
 }
 function escucha(){
  const O=(q,f)=>b.avisos.oye(q,x=>{if(b&&!bien&&paso()?.id)f(x,paso().id)});
  O('impacto',({l,de,h},id)=>{
   if(l===yo()){if(intento)intento.daño=true;else if(id==='bloquea'){if(++casi>2)listo();else PELEA.di('Casi. Otra vez')}return}if(de!==yo())return;
   if(id==='golpea')listo();else if(id==='combo'){n=b.t-tUlt<1.6?n+1:1;tUlt=b.t;if(n>=3)listo();else pinta()}else if(id==='fuerte'&&h.mov?.id===yo().perfil.fuerte)listo();else if(id==='aire'&&!yo().suelo)listo()
  });
  O('lanza',({l,mov},id)=>{if(l!==yo()||mov.id!==yo().movs[0])return;if(id==='lanza'||id==='carga'&&l.accion?.carga>.35)listo();else if(id==='carga')PELEA.di('Mantén pulsado un poco más')});
  for(const q of ['guardia','guardiaPerfecta'])O(q,({l},id)=>{if(l===yo()&&id==='bloquea')listo()});
  O('persigueFin',({l,llega},id)=>{if(l===yo()&&id==='persigue'&&(llega||++casi>1))listo()});
  O('esquiva',({l})=>{if(l===yo()&&intento&&!intento.hecho){intento.hecho=true;intento.a.persigue=false}})
 }
 // Lo que viene se ve despacio la primera vez, para que dé tiempo a leerlo y a hacerlo
 PELEA.frena(()=>{const p=paso(),a=p?.pide&&!bien&&rival().accion;if(!a)return b&&p?.id==='salta'&&!bien&&b.ataques.some(o=>o.forma==='onda')?.6:1;return a.mov.forma!=='golpe'||a.fase<2?a.fase<2?.42:a.fase===2?.6:1:1});
 const antes=PELEA.alPintar;PELEA.alPintar=dt=>{antes?.(dt);if(b)cuadro(dt)};
 const empieza=PELEA.alEmpezar;PELEA.alEmpezar=q=>{empieza?.(q);if(b)termina0();if(PELEA.o.tutorial===true||PELEA.o.tutorial==='ataque'){L=PELEA.o.tutorial===true?PASOS:ATAQUE;b=q;escucha();va(0)}};
 const termina0=()=>{b=null;i=-1;guia.hidden=true;document.body.classList.remove('guiado')};
 const sale=PELEA.alSalir;PELEA.alSalir=()=>{sale?.();termina0()};
 ENTRADAS.alCambiar(()=>{if(b)pinta()});TACTIL.alColocar?.(()=>{if(b)pinta()});
 // Uno suelto, para aprender o repasar cuando se quiera
 const suelto=op=>{const e=PELEA.especies(),yo=e.includes('astreo')?'astreo':op.yo,rival=e.find(x=>x==='charmander'&&x!==yo)||op.rival;return {yo,rival,lugar:op.lugar,movs:[],movsRival:['ataque-rapido','terremoto'],nivel:'novato',tutorial:true}};
 return {termina,suelto,get activo(){return !!b},get paso(){return paso()?.id||(paso()?.libre?'libre':paso()?.fin?'fin':'')},get pide(){return !bien&&paso()?.pide||''},PASOS,ATAQUE}
})();

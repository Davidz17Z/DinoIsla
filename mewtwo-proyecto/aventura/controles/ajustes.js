// La página «Controles» del menú: cómo se juega, botones del móvil, sensibilidad, ayudas, teclas y mando. Todo se guarda al momento y no hay que recargar.
const AJUSTES_MANDOS=(()=>{
 const {cfg,LISTA}=ENTRADAS;$('mandos').insertAdjacentHTML('beforebegin','<div id="mandosArriba" hidden></div>');$('mandos').insertAdjacentHTML('afterend','<div id="mandosBox" hidden></div>');const box=$('mandosBox'),arriba=$('mandosArriba');
 document.head.insertAdjacentHTML('beforeend',`<style>
 #mandosBox{color:var(--crema);margin-top:14px}#mandosBox[hidden]{display:none!important}#mandosBox h3{margin:22px 0 6px;font:400 25px/1.2 var(--titulo);color:var(--oro)}#mandosBox p{margin:6px 0 8px!important;font-size:17px!important}
 #mandosBox .rows{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(300px,100%),1fr));gap:2px 38px;margin:0 0 8px}#mandosBox label,#mandosBox .cambio{display:flex;min-height:46px;align-items:center;justify-content:space-between;gap:10px;font:500 19px/1.2 var(--texto);border-bottom:1px solid #f6efdc33}
 #mandosBox select{appearance:none;-webkit-appearance:none;max-width:56%;height:44px;padding:0 6px;border:0;border-radius:0;background:none;color:var(--oro);font:700 19px/1 var(--texto);text-align:right;text-align-last:right;cursor:pointer}#mandosBox option{background:var(--hondo);color:var(--crema)}#mandosBox :is(select,button):focus-visible{outline:2px solid var(--oro)}
 #mandosArriba[hidden]{display:none}#mandosArriba{margin-bottom:12px}:is(#mandosBox,#mandosArriba) .fila{display:flex;flex-wrap:wrap;gap:8px 10px;margin:8px 0}#mandosBox .fila button,#mandosArriba .fila button{width:auto;height:48px;padding:0 24px;border:0;border-radius:4px;background:var(--azul);color:var(--crema);font:700 18px/1 var(--texto);cursor:pointer}#mandosArriba .fila .si{background:var(--crema);color:var(--noche)}
 #mandosBox .cambio span{flex:1}#mandosBox .cambio button{width:auto;min-width:74px;height:40px;padding:0 10px;border:0;border-radius:4px;background:#0c1738b3;color:var(--crema);font:700 16px/1 var(--texto);cursor:pointer}#mandosBox .cambio .oye{background:var(--oro);color:var(--noche)}#mandosBox summary{min-height:46px;display:flex;align-items:center;font:500 19px/1 var(--texto);text-decoration:underline;text-underline-offset:6px;cursor:pointer;list-style:none}
 </style>`);
 const nodo=(t,x='',c='')=>{const o=document.createElement(t);o.textContent=x;if(c)o.className=c;return o},boton=(t,f,c='')=>{const b=nodo('button',t,c);b.type='button';b.onclick=f;return b},rejilla=(...x)=>{const d=nodo('div','','rows');d.append(...x);return d},grupo=(...x)=>{const d=nodo('div','','fila');d.append(...x);return d};
 function elige(t,lista,valor,hace){
  const l=nodo('label',t),s=document.createElement('select');for(const [v,n] of lista)s.add(new Option(n,v));s.value=String(valor);if(s.selectedIndex<0){const c=lista.map(q=>q[0]).filter(v=>typeof v==='number');s.value=String(c.length?c.sort((a,b)=>Math.abs(a-valor)-Math.abs(b-valor))[0]:lista[0][0])}s.onchange=()=>hace(s.value);l.append(s);return l
 }
 const num=(t,k,lista,que='ajustes')=>elige(t,lista,cfg[k],v=>{cfg[k]=typeof ENTRADAS.BASE[k]==='number'?+v:v;if(que==='tactil')cfg.perfil='';ENTRADAS.guarda(que)}),SN=[[1,'Sí'],[0,'No']],SENS=[[.45,'Muy baja'],[.7,'Baja'],[1,'Normal'],[1.35,'Alta'],[1.8,'Muy alta'],[2.4,'Máxima']];
 let oye=null,abre=false;
 function deja(){if(oye){ENTRADAS.captura(null);MANDO.captura(null);oye=null}}
 function cambios(){
  const d=document.createElement('details');d.open=abre;d.ontoggle=()=>{abre=d.open};d.append(nodo('summary','Cambiar teclas y botones del mando'));const nota=nodo('p','Toca una casilla y pulsa la tecla, el botón del ratón o el del mando que quieras. Escape la deja como estaba.'),r=nodo('div','','rows');
  for(const a of LISTA){
   const f=nodo('div','','cambio'),pinta=()=>{f.replaceChildren(nodo('span',a.nombre+(a.donde==='p'?' (pelea)':'')),...tecla?[tecla]:[],...pad?[pad]:[])},escucha=(b,modo)=>{
    deja();document.querySelectorAll('.cambio .oye').forEach(o=>o.classList.remove('oye'));oye=b;b.classList.add('oye');b.textContent=modo==='mando'?'Botón…':'Tecla…';b.blur();
    const fin=(v,f)=>{oye=null;let quita=[];if(v!=null)quita=f(v);rehaz(quita.length?'Ahora «'+quita.join('» y «')+'» se queda sin esa tecla: elígele otra.':'')};if(modo==='mando')MANDO.captura(n=>fin(n,n=>ENTRADAS.cambiaBoton(a.id,n)));ENTRADAS.captura(c=>fin(modo==='mando'?null:c,c=>ENTRADAS.cambia(a.id,c)))};
   const t=ENTRADAS.teclas(a.id),tecla=a.id==='pausa'?nodo('b','Esc'):boton(t.length?t.slice(0,2).map(ENTRADAS.tecla).join(' · '):'—',()=>escucha(tecla,'tecla')),n=ENTRADAS.boton(a.id),pad=['adelante','atras','izquierda','derecha'].includes(a.id)||/^mov/.test(a.id)?null:boton(n==null?'—':ENTRADAS.nombreBoton(n),()=>escucha(pad,'mando'));
   if(tecla.tagName==='BUTTON')tecla.setAttribute('aria-label','Tecla para '+a.nombre);pad?.setAttribute('aria-label','Botón del mando para '+a.nombre);pinta();r.append(f)
  }
  d.append(nota,r,grupo(boton('Teclas y botones como al principio',()=>{ENTRADAS.restaura('teclas');rehaz()})));d.nota=nota;return d
 }
 function rehaz(aviso=''){const y=$('menuRollo').scrollTop;pagina(aviso);$('menuRollo').scrollTop=y}
 function pagina(aviso=''){
  deja();const l=[],tactil=typeof TACTIL.edita==='function'&&mobile;
  arriba.replaceChildren(grupo(boton('Probar los mandos',()=>LABORATORIO.prueba(),'si'),...(tactil?[boton('Colocar los botones',()=>{TACTIL.edita(()=>rehaz())})]:[]),boton('Cambiar ajustes',()=>box.scrollIntoView({block:'start'}))));if(!PELEA.puede){const b=arriba.querySelector('button');b.disabled=true;b.style.opacity=.45}
  if(tactil)l.push(nodo('h3','Botones'),rejilla(
   elige('Perfil',[['','El tuyo'],...TACTIL.opciones()],cfg.perfil||'',v=>{if(v){TACTIL.perfil(v);rehaz()}}),
   elige('En las peleas',[['pocos','4 botones'],['todos','9 botones']],cfg.modo,v=>{cfg.modo=v;cfg.perfil='';ENTRADAS.guarda('tactil')}),elige('Mano de los botones',[['der','Derecha'],['izq','Izquierda']],cfg.mano,v=>{cfg.mano=v;cfg.perfil='';ENTRADAS.guarda('tactil')}),
   num('Tamaño','tam',[[.8,'Pequeños'],[.9,'Algo pequeños'],[1,'Normal'],[1.12,'Grandes'],[1.25,'Muy grandes']],'tactil'),num('Se ven','alfa',[[1,'Del todo'],[.75,'Un poco menos'],[.5,'A medias'],[.3,'Apenas']],'tactil'),num('Zona de toque','toque',[[.4,'Justa'],[1,'Normal'],[1.8,'Amplia']],'tactil'),
   num('Palanca','palanca',[['flota','Donde pongas el dedo'],['fija','Fija']],'tactil'),num('Recorrido de la palanca','radio',[[.75,'Corto'],[1,'Normal'],[1.35,'Largo']],'tactil'),num('Zona muerta de la palanca','muerta',[[.05,'Mínima'],[.12,'Normal'],[.22,'Grande']],'tactil')));
  l.push(nodo('h3','Cámara'),rejilla(num('Velocidad de lado a lado','sensX',SENS),num('Velocidad de arriba abajo','sensY',SENS),num('Invertir izquierda y derecha','invX',[[0,'No'],[1,'Sí']]),elige('Invertir arriba y abajo',[[0,'No'],[1,'Sí']],camCfg.invert?1:0,v=>{camCfg.invert=+v;saveCamCfg()}),elige('Temblor de la cámara',[[0,'No'],[.5,'Poco'],[1,'Normal']],camCfg.shake,v=>{camCfg.shake=+v;saveCamCfg()})));
  l.push(nodo('h3','Ayudas en las peleas'),rejilla(num('Ayuda para apuntar','apunta',SN),num('Acercarse solo al golpear','acerca',SN),num('La cámara busca al rival','sigue',SN),num('Tiempo lento al elegir ataque','lento',SN),num('Avisos de peligro','amenaza',SN),
   num('Bloquear y cargar','alterna',[[0,'Manteniendo'],[1,'Con un toque']]),num('Mantener «Golpear»','largo',[['fuerte','Golpe fuerte'],['sigue','Sigue golpeando']]),num('Vibración','vibra',[[0,'No'],[.5,'Suave'],[1,'Normal']])));
  l.push(nodo('h3','Mando'),nodo('p',MANDO.actual?'Conectado: '+MANDO.actual.id.replace(/\(.*$/,'').trim():'Conecta uno por cable o Bluetooth y pulsa cualquier botón: se detecta solo.'),rejilla(num('Velocidad de la cámara','mandoSens',SENS),num('Zona muerta de las palancas','mandoMuerta',[[.08,'Pequeña'],[.16,'Normal'],[.26,'Grande']]),num('Respuesta de la cámara','mandoCurva',[[1,'Directa'],[1.7,'Fina en el centro'],[2.4,'Muy fina']])));
  const c=cambios();if(aviso){c.open=true;c.nota.textContent=aviso;c.nota.style.color='var(--oro)'}l.push(c,grupo(boton('Restaurar todos los controles',()=>{ENTRADAS.restaura();rehaz()})));box.replaceChildren(...l)
 }
 return {pagina,deja}
})();

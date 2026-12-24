// Laboratorio de pruebas del combate: se abre con N (o con el botón del móvil) en mitad de una pelea. Enseña lo que normalmente no se ve (cajas de
// golpe, trayectorias, estados, qué piensa la IA), deja parar el tiempo y cambiar cualquier número en marcha. No forma parte del juego final.
const LABORATORIO=(()=>{
 const V=COMBATE.V,H=$('hud'),D=COMBATE.DATOS;let abierto=false,reloj=0,datosOriginales=null;
 const S={cajas:false,golpes:false,rutas:false,estados:false,ia:false,daño:false,rinde:false,mandos:false,medidas:false,fuerza:false,practica:'',yoInmortal:false,rivalInmortal:false,sinCoste:false,iaQuieta:false,velocidad:1,parado:false};
 document.head.insertAdjacentHTML('beforeend',`<style>
 #labo{position:absolute;left:max(14px,env(safe-area-inset-left));top:14px;bottom:14px;width:min(350px,46vw);z-index:6;display:none;flex-direction:column;background:#0b1226f0;color:var(--crema);font:500 15px/1.3 var(--texto);pointer-events:auto;text-shadow:none;box-sizing:border-box;padding:10px 12px;overflow:auto;overscroll-behavior:contain;touch-action:pan-y;scrollbar-width:thin}.pelea.labo #labo{display:flex}.en-menu #labo{display:none!important}
 #labo h4{margin:10px 0 3px;color:var(--oro);font:400 18px/1.2 var(--titulo)}#labo h4:first-child{margin-top:0}#labo label{display:flex;align-items:center;justify-content:space-between;gap:8px;min-height:30px}#labo input[type=checkbox]{width:20px;height:20px;accent-color:var(--oro)}#labo :is(select,input[type=number]){min-height:30px;max-width:58%;background:var(--hondo);color:var(--crema);border:0;padding:0 6px;font:500 15px/1 var(--texto)}#labo input[type=number]{width:84px}
 #labo .fila{display:flex;flex-wrap:wrap;gap:6px;margin:4px 0}#labo button{min-height:36px;width:auto;height:auto;padding:0 24px 0 18px;border:0;border-radius:0;background:var(--hoja-azul);color:var(--crema);font:700 15px/1 var(--texto);cursor:pointer}#labo button:focus-visible{outline:2px solid var(--oro)}
 #labo table{width:100%;border-collapse:collapse;font-variant-numeric:tabular-nums}#labo :is(th,td){padding:1px 2px;text-align:right;font-weight:500}#labo th:first-child{text-align:left}#labo td input[type=number]{width:54px;max-width:none;padding:0 2px}#labo .banco p{margin:3px 0;color:#c3c8d2}#labo summary{min-height:32px;display:flex;align-items:center;cursor:pointer;color:var(--oro)}
 #laboTexto{position:absolute;right:14px;top:14px;max-width:min(430px,44vw);white-space:pre-wrap;font:12px/1.35 ui-monospace,Consolas,monospace;color:#e9f0ff;background:#0b1226c4;padding:8px 10px;max-height:calc(100% - 28px);overflow:hidden;box-sizing:border-box;pointer-events:none;display:none;text-shadow:none}.pelea.laboT #laboTexto{display:block}
 </style>`);
 H.insertAdjacentHTML('beforeend','<div id="labo"></div><div id="laboTexto"></div>');const caja=$('labo'),texto=$('laboTexto');
 // ---- líneas: cajas, golpes y trayectorias ----
 const NL=1600,pos3=new Float32Array(NL*6),col3=new Float32Array(NL*6),geo=new T.BufferGeometry();geo.setAttribute('position',new T.BufferAttribute(pos3,3));geo.setAttribute('color',new T.BufferAttribute(col3,3));const lineas=new T.LineSegments(geo,new T.LineBasicMaterial({vertexColors:true,depthTest:false,transparent:true,fog:false,toneMapped:false}));lineas.frustumCulled=false;lineas.renderOrder=20;lineas.visible=false;EFECTOS.grupo.add(lineas);let n=0;
 const CO={cuerpo:[.3,1,.45],golpe:[1,.25,.2],vuela:[1,.75,.15],onda:[1,.5,1],barrera:[.3,.7,1],objeto:[.8,.8,.8]};
 const linea=(a,b,c)=>{if(n>=NL)return;const i=n++*6;pos3[i]=a.x;pos3[i+1]=a.y;pos3[i+2]=a.z;pos3[i+3]=b.x;pos3[i+4]=b.y;pos3[i+5]=b.z;for(let k=0;k<2;k++)col3.set(c,i+k*3)};
 const aro=(p,r,c,e1,e2,m=16)=>{let a=null;for(let i=0;i<=m;i++){const g=i/m*TAU,q=V.suma(V.suma(p,e1,Math.cos(g)*r),e2,Math.sin(g)*r);if(a)linea(a,q,c);a=q}},X=V.de(1,0,0),YY=V.de(0,1,0),Z=V.de(0,0,1),bola=(p,r,c)=>{aro(p,r,c,X,YY);aro(p,r,c,X,Z);aro(p,r,c,Z,YY)};
 const capsula=(a,b,r,c)=>{aro(a,r,c,X,Z);aro(b,r,c,X,Z);for(const [e,s] of [[X,1],[X,-1],[Z,1],[Z,-1]])linea(V.suma(a,e,r*s),V.suma(b,e,r*s),c)};
 const rutas=[];
 function dibuja(b){
  n=0;
  if(S.cajas)for(const l of b.luchadores){for(const c of COMBATE.cajas(l))capsula(c.a,c.b,c.r,CO.cuerpo);linea(COMBATE.centro(l),V.suma(COMBATE.centro(l),COMBATE.adelante(l),.9),CO.cuerpo);if(l.orden.apunta)linea(COMBATE.centro(l),l.orden.apunta,CO.objeto)}
  if(S.golpes){for(const l of b.luchadores)if(l.accion?.fase===2){if(l.accion.punta)bola(l.accion.punta,l.accion.mov.radio,CO.golpe);if(l.accion.mov.forma==='carga')bola(COMBATE.centro(l),l.radio+l.accion.mov.radio,CO.golpe)}
   for(const o of b.ataques){if(o.forma==='proyectil')bola(o.p,o.r,CO.vuela);else if(o.forma==='flujo')capsula(V.suma(o.o,o.d,o.cola),V.suma(o.o,o.d,o.largo),o.r,CO.vuela);else if(o.forma==='onda')aro(V.suma(o.p,YY,.1),o.radio,CO.onda,X,Z,40);else if(o.forma==='barrera'||o.forma==='campo')bola(o.p,o.r,CO.barrera)}for(const o of b.entorno.objetos)capsula(V.de(o.p.x,o.p.y,o.p.z),V.de(o.p.x,o.p.y+o.alto,o.p.z),o.r,CO.objeto)}
  if(S.rutas){for(const o of b.ataques)if(o.forma==='proyectil')rutas.push([V.copia(o.antes||o.p),V.copia(o.p),b.t]);for(const l of b.luchadores)rutas.push([V.suma(l.antes,YY,.1),V.suma(l.p,YY,.1),b.t,1]);while(rutas.length&&(b.t-rutas[0][2]>2.5||rutas[0][2]>b.t||rutas.length>700))rutas.shift();for(const [a,c,,q] of rutas)linea(a,c,q?CO.cuerpo:CO.vuela)}
  lineas.visible=n>0;geo.setDrawRange(0,n*2);geo.attributes.position.needsUpdate=geo.attributes.color.needsUpdate=true
 }
 // ---- texto ----
 const n1=x=>(+x).toFixed(1),n0=x=>Math.round(x);
 function escribe(b){
  const t=[];
  if(S.medidas)t.push(...BANCO.medidas(b));if(S.fuerza)t.push(...BANCO.fuerza(b));
  if(S.rinde)t.push('RENDIMIENTO',`${diagnostico.fps?n0(diagnostico.fps):'…'} cuadros/s · simular y animar ${n1(PELEA.coste)} ms · dibujos ${renderer.info.render.calls} · triángulos ${n0(renderer.info.render.triangles/1000)} mil`,`partículas ${EFECTOS.usadas}/${EFECTOS.TOPE} · ataques ${b.ataques.length} · casillas ${b.entorno.casillas.size} · voces ${SONIDO_PELEA.voces} · escala ${renderScale.toFixed(2)}`,'');
  if(S.estados)for(const l of b.luchadores){const a=l.accion;t.push(l.nombre.toUpperCase()+' '+l.pose+(l.suelo?'':' en el aire')+(l.guardia?' guardia':'')+(l.esquiva?' esquiva':''),`vida ${n1(l.rec.vida)}/${n0(l.max.vida)} energía ${n0(l.rec.energia)} aguante ${n0(l.rec.aguante)} concentr. ${n0(l.rec.concentracion)} equilibrio ${n0(l.rec.estabilidad)}`,`cansancio ${l.cansado.toFixed(2)} vel ${n1(Math.hypot(l.v.x,l.v.z))} m/s vertical ${n1(l.v.y)} · ${a?a.mov.nombre+' fase '+['anticipa','prepara','ejecuta','recupera'][a.fase]+' '+a.t.toFixed(2)+'/'+a.dura.toFixed(2)+(a.carga?' carga '+a.carga.toFixed(2):''):'sin acción'}`,'estados: '+(Object.keys(l.estados).filter(k=>l.estados[k]?.activa).join(', ')||'—')+' · llenando: '+(Object.entries(l.llenan).filter(([,v])=>v>.02).map(([k,v])=>k+' '+v.toFixed(2)).join(', ')||'—'),'')}
  if(S.ia)t.push('LO QUE DECIDE LA IA',...decisiones.slice(-8),'');
  if(S.daño)t.push('DAÑO',...b.registro.slice(-9).map(r=>`${n1(r.t)} ${r.de?.nombre||'—'} → ${r.a.nombre}: ${n1(r.n)} ${r.por}${r.golpes>1?' ×'+r.golpes:''}${r.nota?' ('+r.nota+')':''}`));
  if(S.mandos){
   const l=PELEA.yo,o=l.orden,a=l.accion,M=MANDOS_PELEA,r=Math.hypot(stick.x,stick.z),g=MANDO.actual,fase=a&&['anticipa','prepara','ejecuta','recupera'][a.fase],sale=!a?'libre':a.fase<2?'finta o esquiva':a.fase===3?'esquiva'+(b.enlaza(l)?', golpe o andar':''):a.sostiene?'esquiva o soltar':'nada: está golpeando';
   t.push('CONTROLES · '+{tactil:'dedos',teclado:'teclado y ratón',mando:'mando '+ENTRADAS.marca}[ENTRADAS.aparato],'pulsado: '+([...M.pulsado].map(([f,q])=>q+' ['+f+']').join(' · ')||'nada'),'dedos: '+([...TACTIL.dedos].map(([i,q])=>'#'+i+' '+q).join(' · ')||'ninguno'),
    `palanca ${n0(r*100)} % · quiere ir a ${n0(Math.atan2(o.mx,o.mz)*57.3)}° (${o.mx.toFixed(2)}, ${o.mz.toFixed(2)}) · ${o.corre?'corre':r>.6?'trota':r?'anda':'quieto'}`,`velocidad de verdad ${Math.hypot(l.v.x,l.v.z).toFixed(1)} m/s · vertical ${l.v.y.toFixed(1)}`,`de pulsar a verse ${n0(M.retardo)} ms (sin contar la pantalla)`,'guardado: '+(l.cola?l.cola.que+' '+n0(l.cola.t*1000)+' ms':'nada'),`acción: ${a?a.mov.nombre+' ('+fase+')':'ninguna'} · se puede cortar con: ${sale}`,
    `objetivo: ${PELEA.objetivo?PELEA.objetivo.l.nombre+' a '+n1(COMBATE.V.dist(l.p,PELEA.objetivo.p))+' m':'nadie'}${M.fijo?' · FIJADO':''} · Poder ${M.menu||M.rueda?(M.rueda?.ya?'lanzado '+(M.rueda.i+1):'eligiendo'):'cerrado'}`,`cámara: ${n0(camYaw*57.3)}° / ${n0(pitch*57.3)}° · sigue ${M.sigue?'sí':'no'} · la mueves tú: ${performance.now()-lastManual<300?'sí':'no'}`,g?`mando: ${g.id.slice(0,40)} · ejes ${[...g.axes].map(x=>x.toFixed(2)).join(' ')}`:'','')
  }
  texto.textContent=t.join('\n');document.body.classList.toggle('laboT',t.length>0)
 }
 let decisiones=[];
 // ---- el panel ----
 const boton=(t,f)=>{const b=document.createElement('button');b.type='button';b.textContent=t;b.onclick=()=>{f();b.blur()};return b},titulo=t=>{const h=document.createElement('h4');h.textContent=t;return h},grupo=(...x)=>{const d=document.createElement('div');d.className='fila';d.append(...x);return d};
 const marca=(t,k,hace)=>{const l=document.createElement('label'),i=document.createElement('input');i.type='checkbox';i.checked=S[k];i.onchange=()=>{S[k]=i.checked;hace?.(S[k]);aplica()};l.append(t,i);return l},elige=(t,o,v,f)=>{const l=document.createElement('label'),s=document.createElement('select');for(const [a,b] of o)s.add(new Option(b,a));s.value=v;s.onchange=()=>f(s.value);l.append(t,s);return l};
 function aplica(){const b=PELEA.b;if(!b)return;const [yo,r]=b.luchadores;yo.inmortal=S.yoInmortal;r.inmortal=S.rivalInmortal;yo.sinCoste=r.sinCoste=S.sinCoste;r.sinMente=S.iaQuieta||!!S.practica;if(S.iaQuieta)Object.assign(r.orden,COMBATE.ordenNueva());PELEA.o.velocidad=S.velocidad;b.quieta=S.parado}
 // Cualquier número de los datos se puede cambiar en marcha: se elige el archivo, la ficha y sale una casilla por número
 let que='movimientos',cual='';const numeros=(o,ruta=[])=>Object.entries(o).flatMap(([k,v])=>typeof v==='number'?[[[...ruta,k],v]]:v&&typeof v==='object'?numeros(v,[...ruta,k]):[]);
 function parametros(){
  const d=document.createElement('div'),pinta=()=>{d.className='numeros';d.replaceChildren();if(que==='movimientos'&&!D.movimientos[cual])cual=PELEA.yo?.movs[0]||Object.keys(D.movimientos)[0];if(!D[que][cual])cual=Object.keys(D[que])[0];
   d.append(elige('Archivo',['movimientos','reglas','intensidad','estadisticas','habilidades','materiales','especies','anatomias','estados','elementos','objetos'].map(x=>[x,x]),que,x=>{que=x;cual='';pinta()}),elige('Ficha',Object.keys(D[que]).map(x=>[x,D[que][x].nombre||x]),cual,x=>{cual=x;pinta()}));
   for(const [ruta,v] of numeros(D[que][cual])){const l=document.createElement('label'),i=document.createElement('input');i.type='number';i.step='any';i.value=v;i.onkeydown=e=>e.stopPropagation();i.onchange=()=>{const x=+i.value;if(!Number.isFinite(x))return;let o=D[que][cual];for(const k of ruta.slice(0,-1))o=o[k];o[ruta.at(-1)]=x};l.append(ruta.join(' · '),i);d.append(l)}
  };pinta();return d
 }
 function escenario(){const E=PELEA.b.entorno;return [elige('Tiempo que hace',Object.entries(D.climas).map(([i,q])=>[i,q.nombre]),E.climaId,x=>E.ponClima(x)),grupo(boton('Poner roca',()=>pone('roca')),boton('Poner tronco',()=>pone('tronco')),boton('Poner monolito',()=>pone('monolito',4)),boton('Mojar',()=>baña('Agua')),boton('Quemar',()=>baña('Fuego')),boton('Helar',()=>baña('Hielo')))]}
 const delante=k=>V.suma(PELEA.yo.p,COMBATE.adelante(PELEA.yo),k),pone=(t,k=2.4)=>{const p=delante(k);PELEA.b.entorno.pon(t,p.x,p.z,1)},baña=t=>{const p=delante(2.6);p.y=terreno.altura(p.x,p.z)+.1;PELEA.b.entorno.toca(COMBATE.elemento(t),p,22,2.2,PELEA.yo)};
 const estado=(l,id)=>COMBATE.estados.empieza?COMBATE.estados.empieza(PELEA.b,l,id):COMBATE.estados.llena(PELEA.b,l,id,1.01);
 function copia(t){const f=()=>prompt('Copia el texto:',t);navigator.clipboard?.writeText(t).then(()=>PELEA.di('Copiado'),f)??f()}
 const cambios=()=>{const r={};for(const k of Object.keys(datosOriginales)){const a=new Map(numeros(datosOriginales[k]).map(([p,v])=>[p.join('/'),v]));for(const [p,v] of numeros(D[k]))if(a.get(p.join('/'))!==v)(r[k]??={})[p.join('/')]=v}return r};
 function monta(){
  datosOriginales??=JSON.parse(JSON.stringify(D));const yo=PELEA.yo,r=PELEA.b.luchadores[1];
  caja.replaceChildren(titulo('Laboratorio'),grupo(boton('Cerrar',()=>abre(false)),boton('Repetir',()=>PELEA.repite()),boton('Misma pelea',()=>{PELEA.o.semilla=PELEA.o.semillaUsada;PELEA.repite();delete PELEA.o.semilla})),
   ...BANCO.editor({titulo,elige,grupo,boton}),
   titulo('Ver'),marca('Medidas de cada ataque','medidas'),marca('Fuerza de los dos','fuerza'),marca('Cajas del cuerpo','cajas'),marca('Golpes y ataques','golpes'),marca('Trayectorias','rutas'),marca('Estados y recursos','estados'),marca('Qué decide la IA','ia'),marca('Registro de daño','daño'),marca('Rendimiento','rinde'),marca('Mandos: qué se pulsa y qué pasa','mandos'),
   titulo('Tiempo'),marca('Parado','parado'),grupo(boton('Un paso',()=>{PELEA.b.paso();PELEA.b.alfa=1}),boton('Diez pasos',()=>{for(let i=0;i<10;i++)PELEA.b.paso();PELEA.b.alfa=1})),elige('Velocidad',[[1,'Normal'],[.5,'Mitad'],[.25,'Un cuarto'],[.1,'Un décimo'],[2,'Doble']],S.velocidad,x=>{S.velocidad=+x;aplica()}),
   titulo('Reglas'),marca('Tú, invulnerable','yoInmortal'),marca('Rival, invulnerable','rivalInmortal'),marca('Nada cuesta energía','sinCoste'),marca('Rival quieto','iaQuieta'),elige('Practicar contra',PRACTICA,S.practica,x=>{S.practica=x;tP=0;Object.assign(PELEA.b.luchadores[1].orden,COMBATE.ordenNueva());aplica()}),grupo(boton('Recuperar todo',()=>{for(const l of PELEA.b.luchadores)if(!l.ko){Object.assign(l.rec,l.max);l.agotado=false}})),
   elige('Que el rival use',[['','…'],...[...new Set([...r.movs,'ligero','fuerte'])].map(m=>[m,D.movimientos[m]?.nombre||m])],'',x=>{if(x){r.orden.apunta=COMBATE.centro(yo);r.orden.mov=x}}),
   elige('Estado al rival',[['','…'],...Object.keys(D.estados).map(i=>[i,D.estados[i].nombre||i])],'',x=>x&&estado(r,x)),elige('Estado a ti',[['','…'],...Object.keys(D.estados).map(i=>[i,D.estados[i].nombre||i])],'',x=>x&&estado(yo,x)),
   titulo('Escenario'),...escenario(),titulo('Números'),parametros(),grupo(boton('Copiar cambios',()=>copia(JSON.stringify(cambios(),null,1))),boton('Copiar daño',()=>copia(PELEA.b.registro.map(r=>[n1(r.t),r.de?.nombre||'',r.a.nombre,n1(r.n),r.por,r.nota].join(';')).join('\n')))))
 }
 function abre(si=!abierto){if(!PELEA.activa||PELEA.o.alAcabar)return;abierto=si;document.body.classList.toggle('labo',si);if(si){monta();if(document.pointerLockElement){sueltaRaton=false;suelto=true;paraRaton()}}else if(!mobile)lockMouse()}
 // Para probar los mandos sin prisa: el rival hace siempre lo mismo
 const PRACTICA=[['','(pelea normal)'],['quieto','Quieto'],['anda','Se mueve de lado'],['vuela','En el aire'],['dispara','Dispara cada 3 segundos'],['cubre','Se cubre siempre'],['barrera','Levanta barreras']];let tP=0;
 function practica(b,dt){
  const l=PELEA.yo,r=b.luchadores[1],o=r?.orden;if(!S.practica||!r||r.ko||b.quieta)return;tP+=dt;const d=V.norm(V.de(l.p.x-r.p.x,0,l.p.z-r.p.z)),lejos=V.plano(l.p,r.p);o.apunta=COMBATE.centro(l);r.rec.energia=r.max.energia;o.mx=o.mz=0;o.sube=false;
  if(S.practica==='anda'){const s=Math.sin(tP*.9)>0?1:-1,k=lejos<4?-.5:lejos>8?.5:0;o.mx=-d.z*s+d.x*k;o.mz=d.x*s+d.z*k}
  else if(S.practica==='vuela'){if(r.vuela){if(r.suelo&&tP>.6){o.salta=true;tP=0}else if(!r.suelo)o.sube=r.p.y-r.flota-terreno.altura(r.p.x,r.p.z)<2.4}else if(r.suelo&&tP>1.5){o.salta=true;tP=0}else o.sube=!r.suelo&&r.v.y>0}
  else if(S.practica==='cubre')o.guardia=true;else if(S.practica==='barrera'&&tP>2.5){const m=['barrera','pantalla-luz','proteccion'].find(m=>D.movimientos[m])||Object.keys(D.movimientos).find(m=>D.movimientos[m].forma==='barrera');tP=0;if(m)o.mov=m}
  else if(S.practica==='dispara'&&tP>3){tP=0;o.mov=r.movs.find(m=>D.movimientos[m].forma==='proyectil')||r.movs.find(m=>D.movimientos[m].forma==='flujo')||r.movs[0]}
 }
 // Desde el menú de Controles: se entra a pelear contra un rival de práctica con esta parte abierta
 function prueba(que='quieto'){const v={yo:PELEA.o?.yo||PANTALLA_PELEA.op.yo,rival:'gardevoir'};if(!PELEA.especies().includes(v.rival))v.rival=PANTALLA_PELEA.op.rival;S.practica=que;S.mandos=true;PANTALLA_PELEA.arranca({...v,lugar:PANTALLA_PELEA.op.lugar,sinFin:true,nivel:'facil'})}
 // Campo de pruebas de poder: el otro no se mueve ni cae, hay rocas de todos los tamaños y se mide todo. Se cambia de criatura desde el panel sin salir
 function campo(v={}){const g=PELEA.lugares().find(x=>x.id===v.lugar)||PELEA.lugares()[0];Object.assign(S,{medidas:true,fuerza:!mobile,practica:'quieto',rivalInmortal:true,sinCoste:true,campo:true});abierto=true;PANTALLA_PELEA.arranca({...v,lugar:{...g,objetos:['monolito','penasco','roca','roca','monolito','penasco','tronco','roca','losa']},sinFin:true,tutorial:false,campo:true});document.body.classList.add('labo');if(document.pointerLockElement){sueltaRaton=false;suelto=true;paraRaton()}}
 // El ratón se suelta sin que salte la pausa
 let suelto=false;function paraRaton(){wasLocked=false;document.exitPointerLock()}
 PELEA.panel=()=>abierto;
 addEventListener('keydown',e=>{if(e.code!=='KeyN'||e.repeat||e.ctrlKey||e.metaKey||!PELEA.activa||paused||/INPUT|SELECT|TEXTAREA/.test(document.activeElement?.tagName))return;e.preventDefault();e.stopImmediatePropagation();abre()},true);
 caja.addEventListener('pointerdown',e=>e.stopPropagation());
 const antes=PELEA.alPintar;PELEA.alPintar=dt=>{antes?.(dt);const b=PELEA.b;if(!b)return;MANDOS_PELEA.medido();BANCO.sigue(b);practica(b,dt);dibuja(b);if((reloj+=dt)>.12){reloj=0;escribe(b)}};
 const empieza=PELEA.alEmpezar;PELEA.alEmpezar=b=>{empieza?.(b);decisiones=[];BANCO.oye(b);if(S.campo&&!PELEA.o.campo)Object.assign(S,{medidas:false,fuerza:false,practica:'',rivalInmortal:false,sinCoste:false,campo:false});b.avisos.oye('decide',({l,que,nota,extra})=>{decisiones.push(n1(b.t)+' '+l.nombre+': '+que+' ('+n1(nota)+')'+(extra?' '+extra:''));if(decisiones.length>40)decisiones.shift()});aplica();if(abierto)monta()};
 const sale=PELEA.alSalir;PELEA.alSalir=()=>{sale?.();abierto=false;document.body.classList.remove('labo','laboT');lineas.visible=false;S.parado=false;S.velocidad=1;S.practica='';S.mandos=S.medidas=S.fuerza=S.rivalInmortal=S.sinCoste=S.campo=false};
 return {S,abre,campo,aplica,prueba,cambios,get abierto(){return abierto}}
})();

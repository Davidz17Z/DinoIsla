// Ajustes → «Prueba de esfuerzo (1 min)»: siempre las mismas escenas, en el aparato de verdad, y al final cuánto tardó cada cuadro en cada una. Sirve para
// comparar versiones, calidades y teléfonos sin fiarse del ojo. El juego se adapta como siempre mientras tanto (rendimiento.js): se mide lo que se vería jugando.
//   ESFUERZO.corre(avisa) → {fecha,…,escenas:[{que,fps,medio,p95,p99,peor,…}]} · ESFUERZO.texto() para el diagnóstico
const ESFUERZO=(()=>{
 const GUARDA='aventura-esfuerzo',espera=s=>new Promise(f=>setTimeout(f,s*1000)),r1=x=>Math.round(x*10)/10;let marcha=false,para=false,alPaso=null;
 {const antes=santuario.actualiza;santuario.actualiza=dt=>{antes(dt);alPaso?.(dt)}}
 const pelea=(op,cada)=>({entra(){PELEA.empieza({yo:'astreo',rival:'astraver',semilla:7,nivel:'dificil',clima:'despejado',mira:true,sinFin:true,fuerza:true,...op()});PANTALLA_PELEA.cierra?.()},cada(){for(const l of PELEA.b?.luchadores||[]){l.rec.vida=Math.max(l.rec.vida,l.max.vida*.7);cada?.(l)}}});
 const ESCENAS=[
  ['Bosque, mirando alrededor',6,{cada:dt=>{camYaw+=dt*.9}}],
  ['Bosque, corriendo',9,{entra(){keys.KeyW=keys.ShiftLeft=true},cada:dt=>{keys.KeyW=keys.ShiftLeft=true;camYaw+=dt*.8},sale(){keys.KeyW=keys.ShiftLeft=false}}],
  ['Pelea normal',10,pelea(()=>({}))],
  ['Pelea, ataques sin parar',10,pelea(()=>({clima:'lluvia'}),l=>{l.rec.energia=l.max.energia;l.rec.aguante=l.max.aguante;l.agotado=false})],
  ...(Object.keys(COMBATE.DATOS.jefes||{}).filter(hayJefe).slice(0,1).map(id=>['Pelea contra un jefe',12,(()=>{const p=pelea(()=>JEFE.opciones(id));return {...p,cada(dt){p.cada(dt);PELEA.b?.jefe?.salta?.()}}})()])),
  ['Entrar y salir de peleas',8,{t:0,cada(dt){this.t-=dt;if(this.t>0)return;this.t=1.3;if(PELEA.activa)PELEA.acaba();else pelea(()=>({})).entra()}}]
 ];
 function hayJefe(id){const j=COMBATE.DATOS.jefes[id];return PELEA.especies().includes(j.rival)&&PELEA.especies().includes(j.yo)}
 async function corre(avisa){
  if(marcha)return null;if(!PELEA.puede||PELEA.activa||DENTRO)throw Error(DENTRO?'Sal de la cueva primero':'Acaba primero lo que estás haciendo');
  marcha=true;para=false;const antes={p:pos.clone(),base:bosque.base,cara:face,giro:camYaw,alza:pitch},escenas=[],R=RENDIMIENTO;let falla=null;
  try{for(const [i,[que,s,E]] of ESCENAS.entries()){
   avisa?.(i,ESCENAS.length,que);const l=[],c=[],g=[];let dentro=false;R.oye=ms=>{if(paused||document.hidden||mundo.cine){para=true;return}if(ms>1500)return;l.push(ms);if(dentro){c.push(R.procesador);if(R.grafica)g.push(R.grafica)}};
   if(mundo.cine||dialogo.con)throw Error('Empezó una escena de la historia');E.entra?.();alPaso=dt=>E.cada?.(dt);await espera(.6);dentro=true;const arranque=Math.max(0,...l);if(!/Entrar/.test(que))l.length=0;
   for(let t=0;t<s&&!para;t+=.25)await espera(.25);
   alPaso=null;R.oye=null;E.sale?.();const paso=R.paso,tam=canvas.width+'×'+canvas.height;if(PELEA.activa)PELEA.acaba();if(para)throw Error('Se interrumpió: hay que dejar el juego a la vista y sin tocarlo');
   const o=[...l].sort((a,b)=>a-b),q=k=>r1(o[Math.min(o.length-1,Math.floor(o.length*k))]||0),media=a=>a.length?r1(a.reduce((x,y)=>x+y,0)/a.length):null;
   escenas.push({que,fps:Math.round(1000*o.length/Math.max(1,o.reduce((a,b)=>a+b,0))),medio:q(.5),p95:q(.95),p99:q(.99),peor:r1(o.at(-1)||0),arranque:r1(arranque),tirones:o.filter(x=>x>50).length,cuadros:o.length,procesador:media(c),grafica:media(g),paso,imagen:tam});await espera(.3)
  }}catch(e){falla=e}
  finally{alPaso=null;R.oye=null;keys.KeyW=keys.ShiftLeft=false;if(PELEA.activa)PELEA.acaba();if(!mundo.cine){bosque.situa(antes.base);pos.copy(antes.p);face=antes.cara;camYaw=antes.giro;pitch=camPitch=antes.alza;vel.set(0,0,0);vy=0;fwd.set(Math.sin(face),0,Math.cos(face));resetOrbit();snapCamera=true;clearControls()}marcha=false;partida.guarda()}
  if(falla)throw falla;const m=performance.memory,r={fecha:Date.now(),calidad:(PERFILES.nombre(PERFILES.puesto)?PERFILES.nombre(PERFILES.puesto)+', ':'')+gfx.preset,limite:gfx.fps||0,calor:R.calor??null,memoria:m?Math.round(m.usedJSHeapSize/1048576):null,escenas};
  try{localStorage.setItem(GUARDA,JSON.stringify([r,...lista()].slice(0,3)))}catch{}return r
 }
 const lista=()=>{try{const l=JSON.parse(localStorage.getItem(GUARDA));return Array.isArray(l)?l:[]}catch{return []}};
 const texto=()=>lista().map(r=>'Prueba de esfuerzo del '+new Date(r.fecha).toLocaleString('es',{day:'numeric',month:'numeric',hour:'2-digit',minute:'2-digit'})+' · '+r.calidad+(r.limite?' · límite '+r.limite:'')+(r.calor!=null?' · calor '+r.calor+'/6':'')+(r.memoria?' · '+r.memoria+' MB':'')+'\n'+r.escenas.map(e=>'- '+e.que+': '+e.fps+' FPS · cuadro '+e.medio+' ms, 5 % peor '+e.p95+', 1 % peor '+e.p99+', el peor '+e.peor+' (al entrar '+e.arranque+') · tirones '+e.tirones+' de '+e.cuadros+' · procesador '+e.procesador+(e.grafica!=null?', gráfica '+e.grafica:'')+' · escalón '+e.paso+' · '+e.imagen).join('\n')).join('\n');
 {const antes=mundo.informe;mundo.informe=()=>(antes?.()||'')+(lista().length?'\n'+texto():'')}
 // ---- el botón y lo que se ve al acabar ----
 const b=document.createElement('button');b.id='pruebaEsfuerzo';b.type='button';b.className='texto';b.textContent='Prueba de esfuerzo (1 min)';$('mideEquipo').after(b);
 document.head.insertAdjacentHTML('beforeend','<style>.aventura #gfxBox #pruebaEsfuerzo{width:auto;font-size:18px;margin:0 0 10px -10px}#esfuerzoSale{margin:4px 0 14px;color:var(--crema);font:500 calc(16px*var(--k))/1.4 var(--texto);font-variant-numeric:tabular-nums}#esfuerzoSale table{border-collapse:collapse;width:100%;max-width:640px}#esfuerzoSale :is(td,th){padding:5px 10px 5px 0;text-align:right;font-weight:500}#esfuerzoSale :is(td,th):first-child{text-align:left}#esfuerzoSale th{color:var(--oro)}</style>');
 const sale=document.createElement('div');sale.id='esfuerzoSale';sale.setAttribute('role','status');b.after(sale);
 function pinta(aviso){
  const [r,v]=lista();sale.replaceChildren();if(aviso){sale.textContent=aviso;return}if(!r)return;const t=document.createElement('table'),pon=(l,c)=>{const f=document.createElement('tr');for(const x of l){const q=document.createElement(c);q.textContent=x;f.append(q)}t.append(f)};
  pon(['Escena','FPS','1 % peor','Tirones',...(v?['FPS antes']:[])],'th');for(const e of r.escenas)pon([e.que,e.fps,e.p99+' ms',e.tirones,...(v?[v.escenas.find(q=>q.que===e.que)?.fps??'–']:[])],'td');sale.append(t);const p=document.createElement('p');p.textContent='Para enviarlo entero, pulsa «Copiar diagnóstico».';sale.append(p)
 }
 b.onclick=async()=>{
  togglePause(false);if(paused)return;const nota=$('midiendo');nota.hidden=false;let mal='';
  try{await corre((i,n,q)=>{nota.textContent='Prueba '+(i+1)+' de '+n+': '+q+'. No toques nada'})}catch(e){mal=e.message}finally{nota.hidden=true}
  if(!paused)togglePause(true,'GRÁFICOS');for(const c of document.querySelectorAll('.capitulos button'))if(c.textContent==='Pruebas')c.click();pinta(mal&&'No se hizo la prueba. '+mal+'.');setTimeout(()=>sale.scrollIntoView({block:'start'}),300)
 };
 pinta();
 return {corre,texto,lista,ESCENAS,get marcha(){return marcha}}
})();

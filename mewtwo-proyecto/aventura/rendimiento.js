// Que vaya fluido en cualquier equipo. Mira cuántos cuadros salen de verdad y sube o baja por una escalera de calidad: primero lo que casi no se
// nota (distancias, reflejos, relieve de lejos) y después la nitidez. Lo que mide la pantalla no sirve de vara: si el equipo ya arranca a 30, la
// pantalla parece de 30 y nadie bajaría nada. Si abajo del todo sigue lento, se compara: se devuelve la calidad un momento, y si va peor se vuelve abajo;
// si va igual, lo que frena no es el dibujo (se deja la calidad y se dice). Nada es para siempre: cada cierto tiempo se vuelve a comparar, porque
// al abrir el juego el teléfono está ocupado y entonces nada parece ayudar.
const RENDIMIENTO=(()=>{
 const GUARDA='aventura-ritmo-6',PASOS=[[0,0],[1,0],[1,.22],[2,.4],[2,.6],[3,.8],[3,1],[3,1.4]];   // [detalle reducido, cuánto se baja la nitidez]
 if(mobile)PASOS.push([3,1.4]);   // en el móvil, un último escalón sin hierba
 const alto=(mobile?.3:.42)*1e6,ventana=900,E={paso:0,grafica:0,procesador:0,ajeno:false,cuadros:0,tirones:0,peor:0};
 const escala=p=>{if(!gfx.dyn)return 1;const lleno=canvas.width*canvas.height/renderScale**2,min=Math.min(1,Math.max(.3,Math.sqrt(alto/lleno)));return Math.pow(mobile?Math.max(.6,min):Math.min(.62,min),PASOS[p][1])};
 const FONDO=PASOS.length-1,MEDIO=2;let desde=0,l=[],bueno=0,espera=3,subio=-1e9,quieto=0,abajo=0,mejor=0,compara=null,calma=3,toca=0;
 function pon(p){
  E.paso=clamp(p,0,PASOS.length-1);while(vegetacion.nivel<PASOS[E.paso][0]&&vegetacion.alivia(1));while(vegetacion.nivel>PASOS[E.paso][0]&&vegetacion.alivia(-1));
  ahorra();
  const e=escala(E.paso);if(Math.abs(e-renderScale)>.004){renderScale=e;resize()}
  try{localStorage.setItem(GUARDA,JSON.stringify({preset:gfx.preset,paso:E.paso}))}catch{}
 }
 // Lo que ahorra procesador sin que casi se vea, en el móvil desde media escalera: las sombras se mueven un cuadro sí y otro no (dibuja), los demás
 // personajes a la mitad de cuadros (gente.js) y el ambiente sin eco ni sonidos menudos (espacio.js). Si bajar la calidad no ayuda, se queda puesto
 const matas=()=>vegetacion.grupo.children.filter(o=>o.geometry?.isInstancedBufferGeometry);
 function ahorra(){mundo.ahorro=mobile&&(E.paso>=4||E.ajeno);for(const o of matas())o.layers.mask=mobile&&E.paso===PASOS.length-1?0:1}
 // Cada cuadro que da la pantalla: ms desde el anterior
 function regula(ms,now){
  if(E.mide){E.mide(ms);return}
  kStep=kBase;   // con límite de FPS, bucle.js puede empezar saltándose cuadros si el arranque fue lento; aquí nunca se saltan: se baja la calidad
  if(paused||now<transitionUntil||ms>1000){desde=now;l=[];return}
  E.cuadros++;if(ms>50){E.tirones++;E.peor=Math.max(E.peor,ms)}
  l.push(ms);const T=now-desde;if(T<ventana||l.length<8)return;
  // dos cuadros malos sueltos (algo que se prepara la primera vez) no cuentan
  const n=l.length,o=l.sort((a,b)=>a-b).slice(0,n-2),fps=1000*o.length/o.reduce((a,b)=>a+b,0),tarde=o.filter(x=>x>19.5).length/n,meta=Math.min(60,gfx.fps||60);
  diagnostico.fps=n*1000/T;diagnostico.peor=Math.min(diagnostico.peor,diagnostico.fps);desde=now;l=[];if(now<quieto)return;
  if(fps<meta*.92||!gfx.fps&&tarde>.12){
   bueno=0;
   if(compara){   // un rato con la calidad devuelta («arriba») o quitada («abajo»): ¿cambia algo?
    const c=compara;compara=null;calma=Math.min(120,calma*2);toca=now+calma*1000;
    if(c.va==='arriba'){if(fps<c.fps*.9){pon(FONDO);toca=now+3e5;quieto=now+500}else{E.ajeno=true;ahorra()}}
    else if(fps>c.fps*1.12){E.ajeno=false;abajo=mejor=0}else{pon(MEDIO);quieto=now+500}
    return
   }
   if(E.ajeno){if(now>toca){compara={va:'abajo',fps};pon(FONDO);quieto=now+600}return}
   if(now-subio<6000)espera=Math.min(90,espera*2);
   if(E.paso<FONDO){abajo=mejor=0;pon(E.paso+(fps<meta*.4?3:fps<meta*.65?2:1));quieto=now+500}
   else{mejor=Math.max(mejor,fps);if(++abajo>=3&&now>toca){compara={va:'arriba',fps:mejor};abajo=mejor=0;pon(MEDIO);quieto=now+600}}
  }else{
   abajo=mejor=0;compara=null;calma=3;if(E.ajeno){E.ajeno=false;return}
   const sobra=E.grafica&&E.grafica<7&&espera<10;   // va muy sobrado: no hace falta esperar tanto
   bueno+=T/1000;if(!E.paso||bueno<(sobra?1.5:espera))return;
   // con el tiempo de la tarjeta se sabe si cabe el siguiente; sin él, se prueba, cada vez con más calma si no cabía
   const mas=(escala(E.paso-1)/renderScale)**2*1.12;if(E.grafica&&E.grafica*mas>13){bueno=0;return}
   pon(E.paso-1);subio=now;bueno=0;quieto=now+300
  }
 }
 // Las mallas de copias que en este momento no tienen ninguna no se preparan: antes costaban lo mismo que las llenas
 {const pinta=renderer.renderBufferDirect;renderer.renderBufferDirect=(c,f,g,m,o,q)=>{if(o.isInstancedMesh&&!o.count||g.isInstancedBufferGeometry&&!g.instanceCount)return;pinta(c,f,g,m,o,q)}}
 // Cuánto trabaja la tarjeta gráfica (si el navegador lo deja medir) y cuánto el procesador, en ms por cuadro
 const gl=renderer.getContext(),ext=mobile?null:gl.getExtension('EXT_disjoint_timer_query_webgl2');let q=null,mira=false,k=0,t0=0,turno=0;
 // Los materiales se terminan de preparar en la pantalla de carga, y no la primera vez que cada uno se ve
 const listos=new WeakSet(),prepara=n=>{for(const p of renderer.info.programs)if(!listos.has(p)){listos.add(p);p.getUniforms();p.getAttributes();if(--n<=0)return}};
 function dibuja(){
  prepara(E.vistos?1:1e3);E.vistos=true;for(const o of scene.children)o.matrixWorldAutoUpdate=o.visible;   // lo escondido no se recoloca
  const mide=ext&&!q&&++k%12===0;if(mide){q=gl.createQuery();gl.beginQuery(ext.TIME_ELAPSED_EXT,q)}
  if(E.sinSombra||mundo.ahorro&&++turno%2)renderer.shadowMap.needsUpdate=false;
  if(!E.ciego)renderer.render(scene,cam);
  if(mide){gl.endQuery(ext.TIME_ELAPSED_EXT);mira=true}
  else if(q&&mira&&gl.getQueryParameter(q,gl.QUERY_RESULT_AVAILABLE)){if(!gl.getParameter(ext.GPU_DISJOINT_EXT)){const ms=gl.getQueryParameter(q,gl.QUERY_RESULT)/1e6;if(ms>0&&ms<1000)E.grafica=E.grafica?lerp(E.grafica,ms,.3):ms}gl.deleteQuery(q);q=null;mira=false}
  if(t0)E.procesador=lerp(E.procesador,performance.now()-t0,.08);t0=0
 }
 Object.assign(mundo,{dibuja,regula(ms,now){t0=now?performance.now():0;regula(ms,now)}});
 // Gráficas de móvil sencillas: se empieza a media escalera y se sube si puede, en vez de empezar a tirones
 const nombre=gl.getExtension('WEBGL_debug_renderer_info'),FLOJA=mobile&&/mali-(g31|g5\d|t\d)|adreno.{0,8} [3-6]\d\d\b|powervr/i.test(nombre?gl.getParameter(nombre.UNMASKED_RENDERER_WEBGL):'')?4:0;
 // La última vez ya se vio qué aguanta este equipo: se empieza por ahí
 try{const g=JSON.parse(localStorage.getItem(GUARDA));pon(g?.preset===gfx.preset?g.paso|0:FLOJA)}catch{pon(FLOJA)}
 // «Medir mi equipo»: se quita una cosa cada vez y se mira cuánto baja el tiempo de un cuadro. Lo que sale va en el diagnóstico
 async function mideEquipo(avisa){
  if(E.mide)return E.medida;const vistas=f=>{const l=[];scene.traverseVisible(o=>{if(o.isMesh&&f(o))l.push(o)});return l},mat=o=>[].concat(o.material)[0],plantas=new Set(vegetacion.capas.flatMap(k=>[k.a,k.b,k.t,k.s,k.s2].filter(Boolean)));
  const quita=f=>()=>{const l=vistas(f).map(o=>[o,o.layers.mask]);l.forEach(([o])=>o.layers.mask=0);return ()=>l.forEach(([o,m])=>o.layers.mask=m)},escalaA=e=>()=>{renderScale=e;resize();return ()=>{renderScale=1;resize()}};
  const PRUEBAS=[['todo',()=>()=>{}],['mitad de nitidez',escalaA(.5)],['sin sombras',()=>{E.sinSombra=true;return ()=>{E.sinSombra=false}}],['sin árboles ni plantas',quita(o=>plantas.has(o))],['sin hierba',quita(o=>o.geometry.isInstancedBufferGeometry&&!plantas.has(o))],['sin suelo',quita(o=>terreno.trozos.some(t=>t.malla===o))],['sin personajes',quita(o=>o.isSkinnedMesh)],['sin agua ni brillos',quita(o=>mat(o).transparent)],['sin sonido',()=>{const a=audio?.state==='running';if(a)audio.suspend();return ()=>{if(a)audio.resume()}}],['sin dibujar nada',()=>{E.ciego=true;return ()=>{E.ciego=false}}],['todo otra vez',()=>()=>{}]];
  const espera=async T=>{let n=0,t=0;await new Promise(f=>{E.mide=ms=>{if(ms>1000)return;n++;t+=ms;if(t>=T&&n>4){E.mide=()=>{};f()}}});return t/n},r=[],paso=E.paso;pon(0);renderScale=1;resize();
  try{for(const [i,[q,f]] of PRUEBAS.entries()){avisa?.(i,PRUEBAS.length,q);const deja=f();try{await espera(500);const c0=E.procesador;r.push(q+' '+(await espera(1200)).toFixed(1)+' ms (procesador '+((E.procesador+c0)/2).toFixed(1)+')')}finally{deja()}}}
  finally{E.mide=null;E.ciego=false;desde=performance.now();l=[];pon(paso)}
  return E.medida=r.join(' · ')
 }
 const informe=mundo.informe;mundo.informe=()=>informe()+' · escalón '+E.paso+' de '+(PASOS.length-1)+' · tarjeta '+(E.grafica?E.grafica.toFixed(1)+' ms':'sin medir')+', procesador '+E.procesador.toFixed(1)+' ms'+(E.ajeno?' · bajar la calidad no ayuda':'')+(mundo.ahorro?' · ahorrando':'')+' · tirones de más de 50 ms: '+E.tirones+' en '+E.cuadros+' cuadros'+(E.tirones?', el peor '+Math.round(E.peor)+' ms':'')+(E.medida?'\nMedida, ms por cuadro: '+E.medida:'');
 return Object.assign(E,{pon,PASOS,mideEquipo,reinicia(){pon(0);bueno=0;espera=3;abajo=mejor=toca=0;calma=3;compara=null;E.ajeno=false}})
})();

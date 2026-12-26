// Que vaya fluido en cualquier equipo. Mira cuántos cuadros salen de verdad y sube o baja por una escalera de calidad: primero lo que casi no se
// nota (distancias, reflejos, relieve de lejos) y después la nitidez. Lo que mide la pantalla no sirve de vara: si el equipo ya arranca a 30, la
// pantalla parece de 30 y nadie bajaría nada. Si abajo del todo sigue lento, se compara: se devuelve la calidad un momento, y si va peor se vuelve abajo;
// si va igual, lo que frena no es el dibujo (se deja la calidad y se dice). Nada es para siempre: cada cierto tiempo se vuelve a comparar, porque
// al abrir el juego el teléfono está ocupado y entonces nada parece ayudar.
const RENDIMIENTO=(()=>{
 const GUARDA='aventura-ritmo-9',PASOS=mobile&&!LIGERO?[[0,0],[0,.22],[0,.4],[0,.6],[0,.8],[3,.8],[3,1],[3,1.2],[3,1.4]]:[[0,0],[1,0],[1,.22],[2,.4],[2,.6],[3,.8],[3,1],[3,1.2],[3,1.4]];   // [detalle reducido, cuánto se baja la nitidez]
 // En el móvil mandan los puntos de la pantalla: con la mitad de nitidez, un Mali-G57 tarda menos de la mitad. Y acortar un poco los árboles sale más caro (la
 // versión sencilla tapa más, y mientras se funden se dibujan las dos): solo compensa cuando se acortan del todo
 const alto=(mobile?.3:.42)*1e6,ventana=900,E={paso:0,grafica:0,procesador:0,ajeno:false,cuadros:0,tirones:0,peor:0};
 const escala=p=>{if(!gfx.dyn)return 1;const lleno=canvas.width*canvas.height/renderScale**2,min=Math.min(1,Math.max(.3,Math.sqrt(alto/lleno)));return Math.pow(mobile?Math.max(.6,min):Math.min(.62,min),PASOS[p][1])};
 const FONDO=PASOS.length-1,MEDIO=2;let desde=0,l=[],ocio=[],bueno=0,espera=3,subio=-1e9,quieto=0,abajo=0,mejor=0,compara=null,calma=3,toca=0,golpes=0,ensayo=null,sordo=0,busca=null,tope=0;
 // Lo mínimo son 60. Con «Sin límite», en «Baja» (en el móvil, también en «Media») y con una pantalla más rápida, se busca lo que dé la pantalla (90, 120…): se prueba una vez con
 // la escalera casi abajo (LIMITE: sin perder mucha nitidez); si así no sube, quien frena es el teléfono y no el dibujo: se devuelve la calidad y no se insiste
 const LIMITE=PASOS.findIndex(p=>p[1]>=.8),rapido=()=>!gfx.fps&&(gfx.preset==='baja'||mobile&&gfx.preset==='media'),TRAMOS=[10,14,19.5,28,1e9],reparto={paseo:[0,0,0,0,0],pelea:[0,0,0,0,0]};
 // Teléfono caliente: Android va frenando el procesador y la gráfica hasta que todo va a tirones. Mejor bajar antes, y poco a poco. 0, normal; 2, tibio; 3, caliente; 4 o más, muy caliente
 let piso=0;const FRIO=[0,0,1,3,5,6,6];
 if(window.AppAndroid?.calor)setInterval(()=>{if(document.hidden)return;let c=0;try{c=window.AppAndroid.calor()|0}catch{}E.calor=c;const q=E.cuida===false?0:FRIO[clamp(c,0,6)];if(q!==piso){piso=q;if(E.paso<q)pon(E.paso)}},1e4);
 function pon(p){
  E.paso=clamp(Math.max(p,piso),0,PASOS.length-1);LIGERAS.justo=E.paso>=MEDIO;LIGERAS.paso=E.paso;LIGERAS.limites();while(vegetacion.nivel<PASOS[E.paso][0]&&vegetacion.alivia(1));while(vegetacion.nivel>PASOS[E.paso][0]&&vegetacion.alivia(-1));
  const e=escala(E.paso);if(Math.abs(e-renderScale)>.004){renderScale=e;resize()}
  try{localStorage.setItem(E.pelea?GUARDA+'-pelea':GUARDA,JSON.stringify({preset:gfx.preset,paso:E.paso}))}catch{}
 }
 // Pelear y pasear cuestan distinto: cada cosa recuerda su escalón. Así la pelea ya empieza con el que le va bien, en vez de empezar a tirones, y al acabar vuelve la calidad
 // La primera vez, un equipo que ya va justo paseando empieza la pelea dos escalones más abajo. Lo que se aprende peleando se guarda para otro día
 let paseo=0,lucha=null;try{const g=JSON.parse(localStorage.getItem(GUARDA+'-pelea'));if(g?.preset===gfx.preset)lucha=g.paso|0}catch{}
 function pelea(si){if(si===!!E.pelea)return;const p=E.paso;E.pelea=LIGERAS.pelea=si;busca=null;vegetacion.poda(si&&(LIGERO||FLOJA)?.55:1);if(si){paseo=p;pon(lucha===null?p+(p||LIGERO||FLOJA?2:0):Math.max(p,lucha))}else{lucha=p;pon(paseo)}l=[];golpes=bueno=abajo=mejor=0;ensayo=compara=null;desde=performance.now();quieto=desde+600}
 // Cada cuadro que da la pantalla: ms desde el anterior
 function regula(ms,now){
  if(E.mide){E.mide(ms);return}E.oye?.(ms,now);
  kBase=Math.max(1,Math.floor(1/((gfx.fps||1e3)*vsync)+.08));kStep=kBase;   // con límite de FPS, bucle.js puede empezar saltándose cuadros si el arranque fue lento; aquí nunca se saltan: se baja la calidad
  // En pausa no se dibuja nada: lo que tarda entonces un cuadro es lo que deja el aparato. Si ahí tampoco pasa de 60, el tope no lo pone el juego
  if(paused){if(ms<200)ocio.push(ms);if(ocio.length>=70){const o=ocio.slice(10).sort((a,b)=>a-b);ocio=[];E.libre=1000/o[30];E.alMedir?.()}}else ocio=[];
  if(paused||now<transitionUntil||ms>1000){desde=now;l=[];return}
  E.cuadros++;reparto[E.pelea?'pelea':'paseo'][TRAMOS.findIndex(t=>ms<=t)]++;if(ms>50){E.tirones++;E.peor=Math.max(E.peor,ms)}
  l.push(ms);const T=now-desde;if(l.length===30&&!E.pelea){const o=[...l].sort((a,b)=>a-b);E.rapido=Math.max(E.rapido||0,1000/o[15])}if(T<ventana||l.length<8)return;
  // dos cuadros malos sueltos (algo que se prepara la primera vez) no cuentan
  const flojos=l.filter(x=>x>19.5&&x<50).length,n=l.length,o=l.sort((a,b)=>a-b).slice(0,n-2),fps=1000*o.length/o.reduce((a,b)=>a+b,0),tarde=o.filter(x=>x>19.5).length/n,meta=Math.min(60,gfx.fps||60);
  diagnostico.fps=n*1000/T;diagnostico.peor=Math.min(diagnostico.peor,diagnostico.fps);desde=now;l=[];if(now<quieto)return;
  // Tres o cuatro cuadros tarde por segundo casi no bajan la cuenta (56 de 60), pero se ven como golpecitos del cuerpo. «golpes» son los de los
  // últimos 4 s, más o menos: si son muchos se baja un escalón, y si así no se reducen a la mitad, no es el dibujo: se devuelve y se deja un rato
  golpes=golpes*.78+flojos;
  if(ensayo&&++ensayo.n>=6){const e=ensayo;ensayo=null;if(golpes>e.golpes*.55&&E.paso===e.paso+1&&fps>=meta*.92){pon(e.paso);sordo=now+12e4;golpes=0;quieto=now+500;return}}
  if(!gfx.fps&&golpes>6&&!ensayo&&now>sordo&&fps>=meta*.92&&tarde<=.12&&E.paso<FONDO&&!E.ajeno&&!compara){
   ensayo={golpes,paso:E.paso,n:0};espera=Math.min(90,Math.max(25,now-subio<20000?espera*2:espera));bueno=0;pon(E.paso+1);quieto=now+500;return
  }
  if(fps<meta*.92||!gfx.fps&&tarde>.12){
   bueno=0;ensayo=busca=null;
   if(compara){   // un rato con la calidad devuelta («arriba») o quitada («abajo»): ¿cambia algo?
    const c=compara;compara=null;calma=Math.min(120,calma*2);toca=now+calma*1000;
    if(c.va==='arriba'){if(fps<c.fps*.9){pon(FONDO);toca=now+3e5;quieto=now+500}else E.ajeno=true}
    else if(fps>c.fps*1.12){E.ajeno=false;abajo=mejor=0}else{pon(MEDIO);quieto=now+500}
    return
   }
   if(E.ajeno){if(now>toca){compara={va:'abajo',fps};pon(FONDO);quieto=now+600}return}
   if(now-subio<6000)espera=Math.min(90,espera*2);
   if(E.paso<FONDO){abajo=mejor=0;pon(E.paso+(fps<meta*.4?3:fps<meta*.65?2:1));quieto=now+500}
   else{mejor=Math.max(mejor,fps);if(++abajo>=3&&now>toca){compara={va:'arriba',fps:mejor};abajo=mejor=0;pon(MEDIO);quieto=now+600}}
  }else{
   abajo=mejor=0;compara=null;calma=3;if(E.ajeno){E.ajeno=false;return}
   const alta=rapido()?Math.min(144,1/vsync):60;
   if(alta>75){
    if(tope&&now>tope)tope=0;
    if(busca&&!busca.lista){if(++busca.n<2)return;busca.lista=true;if(fps<busca.fps*1.1){if(gfx.preset==='baja'&&E.paso<FONDO){busca.lista=false;busca.n=0;pon(FONDO);quieto=now+500;return}tope=now+18e4;pon(busca.paso);busca=null;quieto=now+500;return}}
    if(!tope&&fps<alta*.9){bueno=0;if(!busca&&E.paso<LIMITE){busca={paso:E.paso,fps,n:0};pon(LIMITE);quieto=now+500}if(E.paso<=LIMITE||busca)return}
   }
   const sobra=E.grafica&&E.grafica<7&&espera<10;   // va muy sobrado: no hace falta esperar tanto
   bueno+=T/1000;if(!E.paso||bueno<(E.pelea?Math.max(espera,15):sobra?1.5:espera))return;   // peleando se sube con mucha calma: cada cambio de nitidez se nota, y tras un ataque grande suele venir otro
   // con el tiempo de la tarjeta se sabe si cabe el siguiente; sin él, se prueba, cada vez con más calma si no cabía
   const mas=(escala(E.paso-1)/renderScale)**2*1.12;if(E.grafica&&E.grafica*mas>13){bueno=0;return}
   pon(E.paso-1);subio=now;bueno=0;quieto=now+300
  }
 }
 // Para saber si un cuerpo entra en la vista, el motor recorría sus 20.000 a 50.000 puntos la primera vez que se veía (y cada estela de una pelea es
 // un cuerpo nuevo): un parón de hasta una décima. Con unos cientos de puntos y algo de margen sale lo mismo
 T.SkinnedMesh.prototype.computeBoundingSphere=function(){
  const n=this.geometry.attributes.position.count,s=Math.max(1,Math.floor(n/240)),v=vec(),c=new T.Box3();for(let i=0;i<n;i+=s)c.expandByPoint(this.getVertexPosition(i,v));
  this.boundingSphere=c.getBoundingSphere(this.boundingSphere||new T.Sphere());this.boundingSphere.radius*=1.08
 };
 // Las mallas de copias que en este momento no tienen ninguna no se preparan: antes costaban lo mismo que las llenas
 {const pinta=renderer.renderBufferDirect;renderer.renderBufferDirect=(c,f,g,m,o,q)=>{if(o.isInstancedMesh&&!o.count||g.isInstancedBufferGeometry&&!g.instanceCount)return;pinta(c,f,o.isSkinnedMesh||o.userData.trozo?LIGERAS.elige(c,o,g):g,m,o,q)}}
 // Cuánto trabaja la tarjeta gráfica (si el navegador lo deja medir) y cuánto el procesador, en ms por cuadro
 const gl=renderer.getContext(),ext=mobile?null:gl.getExtension('EXT_disjoint_timer_query_webgl2');let q=null,mira=false,k=0,t0=0;
 // Los materiales se terminan de preparar en la pantalla de carga, y no la primera vez que cada uno se ve
 const listos=new WeakSet(),prepara=n=>{for(const p of renderer.info.programs)if(!listos.has(p)){listos.add(p);p.getUniforms();p.getAttributes();if(--n<=0)return}};
 function dibuja(){
  prepara(E.vistos?1:1e3);E.vistos=true;
  const mide=ext&&!q&&++k%12===0;if(mide){q=gl.createQuery();gl.beginQuery(ext.TIME_ELAPSED_EXT,q)}
  if(E.sinSombra)renderer.shadowMap.needsUpdate=false;
  if(E.destino){renderer.setRenderTarget(E.destino);renderer.render(scene,cam);renderer.setRenderTarget(null);renderer.clear()}else renderer.render(scene,cam);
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
  // en un lienzo aparte del mismo tamaño, con y sin suavizar los bordes: en el de la pantalla eso no se puede cambiar sin volver a abrir el juego
  const aparte=n=>()=>{const r=new T.WebGLRenderTarget(canvas.width,canvas.height,{samples:n});r.texture.colorSpace=T.SRGBColorSpace;r.texture.internalFormat='RGBA8';r.isXRRenderTarget=true;E.destino=r;return ()=>{E.destino=null;r.dispose()}};   // «isXR»: que use los mismos materiales que la pantalla
  const nada=()=>()=>{},tarjetas=new Set(vegetacion.capas.map(k=>k.t).filter(Boolean)),PRUEBAS=[['todo',nada],['mitad de nitidez',escalaA(.5)],['sin árboles de cerca',quita(o=>plantas.has(o)&&!tarjetas.has(o))],['todo',nada],['sin árboles de lejos',quita(o=>tarjetas.has(o))],['sin suelo',quita(o=>terreno.trozos.some(t=>t.malla===o))],['todo',nada],['sin hierba ni agua',quita(o=>o.geometry.isInstancedBufferGeometry&&!plantas.has(o)||mat(o).transparent)],['aparte, sin suavizar bordes',aparte(0)],['aparte, suavizando',aparte(4)],['todo',nada]];
  const espera=async T=>{let n=0,t=0;await new Promise(f=>{E.mide=ms=>{if(ms>1000)return;n++;t+=ms;if(t>=T&&n>4){E.mide=()=>{};f()}}});return t/n},r=[],paso=E.paso;pon(0);renderScale=1;resize();
  try{for(const [i,[q,f]] of PRUEBAS.entries()){avisa?.(i,PRUEBAS.length,q);const deja=f();try{await espera(500);const c0=E.procesador;r.push(q+' '+(await espera(1200)).toFixed(1)+' ms (procesador '+((E.procesador+c0)/2).toFixed(1)+')')}finally{deja()}}}
  finally{E.mide=null;desde=performance.now();l=[];pon(paso)}
  return E.medida=r.join(' · ')
 }
 const informe=mundo.informe;mundo.informe=()=>informe()+' · escalón '+E.paso+' de '+(PASOS.length-1)+' · tarjeta '+(E.grafica?E.grafica.toFixed(1)+' ms':'sin medir')+', procesador '+E.procesador.toFixed(1)+' ms'+(E.ajeno?' · bajar la calidad no ayuda':'')+' · tirones de más de 50 ms: '+E.tirones+' en '+E.cuadros+' cuadros'+(E.tirones?', el peor '+Math.round(E.peor)+' ms':'')+Object.entries(reparto).map(([q,l])=>{const n=l.reduce((a,b)=>a+b,0);return n<60?'':'\nCuadros '+(q==='pelea'?'peleando':'paseando')+' ('+n+'): '+l.map((x,i)=>['8 ms','11 ms','16 ms','25 ms','más'][i]+' '+Math.round(100*x/n)+' %').join(' · ')}).join('')+(E.libre?'\nSin dibujar nada (en pausa): '+Math.round(E.libre)+' FPS':'')+(E.rapido?'\nLo más rápido que ha ido: '+Math.round(E.rapido)+' FPS':'')+(tope?' · ni con la calidad al mínimo pasa de 60':'')+(window.AppAndroid?.pantalla?'\nPantalla: '+window.AppAndroid.pantalla():'')+(E.medida?'\nMedida, ms por cuadro: '+E.medida:'');
 return Object.assign(E,{pon,PASOS,despierta(){tope=0;busca=null;bueno=0},cambia:pelea,mideEquipo,reinicia(){pon(0);bueno=0;espera=3;golpes=0;ensayo=null;sordo=0;abajo=mejor=toca=0;calma=3;compara=busca=null;tope=0;E.ajeno=false}})
})();

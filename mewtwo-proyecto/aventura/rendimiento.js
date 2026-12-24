// Que vaya fluido en cualquier equipo. Mira cuántos cuadros salen de verdad y sube o baja por una escalera de calidad: primero lo que casi no se
// nota (distancias, reflejos, relieve de lejos) y después la nitidez. Lo que mide la pantalla no sirve de vara: si el equipo ya arranca a 30, la
// pantalla parece de 30 y nadie bajaría nada. Si al llegar abajo no va mejor, lo que frena no es el dibujo: se devuelve la calidad y se dice.
const RENDIMIENTO=(()=>{
 const GUARDA='aventura-ritmo-3',PASOS=[[0,0],[1,0],[1,.22],[2,.4],[2,.6],[3,.8],[3,1],[3,1.4]];   // [detalle reducido, cuánto se baja la nitidez]
 const alto=(mobile?.3:.42)*1e6,ventana=900,E={paso:0,grafica:0,procesador:0,ajeno:false};
 const escala=p=>{if(!gfx.dyn)return 1;const lleno=canvas.width*canvas.height/renderScale**2,min=Math.min(1,Math.max(.3,Math.sqrt(alto/lleno)));return Math.pow(mobile?Math.max(.6,min):Math.min(.62,min),PASOS[p][1])};
 let desde=0,l=[],bueno=0,espera=5,subio=-1e9,quieto=0,partida0=null;
 function pon(p){
  E.paso=clamp(p,0,PASOS.length-1);while(vegetacion.nivel<PASOS[E.paso][0]&&vegetacion.alivia(1));while(vegetacion.nivel>PASOS[E.paso][0]&&vegetacion.alivia(-1));
  const e=escala(E.paso);if(Math.abs(e-renderScale)>.004){renderScale=e;resize()}
  try{localStorage.setItem(GUARDA,JSON.stringify({preset:gfx.preset,paso:E.paso}))}catch{}
 }
 // Cada cuadro que da la pantalla: ms desde el anterior
 function regula(ms,now){
  kStep=kBase;   // con límite de FPS, bucle.js puede empezar saltándose cuadros si el arranque fue lento; aquí nunca se saltan: se baja la calidad
  if(paused||now<transitionUntil||ms>1000){desde=now;l=[];return}
  l.push(ms);const T=now-desde;if(T<ventana||l.length<8)return;
  // dos cuadros malos sueltos (algo que se prepara la primera vez) no cuentan
  const n=l.length,o=l.sort((a,b)=>a-b).slice(0,n-2),fps=1000*o.length/o.reduce((a,b)=>a+b,0),tarde=o.filter(x=>x>19.5).length/n,meta=Math.min(60,gfx.fps||60);
  diagnostico.fps=n*1000/T;diagnostico.peor=Math.min(diagnostico.peor,diagnostico.fps);desde=now;l=[];if(now<quieto)return;
  if(fps<meta*.92||!gfx.fps&&tarde>.12){
   bueno=0;if(E.ajeno)return;if(now-subio<6000)espera=Math.min(90,espera*2);
   partida0??={fps,paso:E.paso};
   if(E.paso<PASOS.length-1){pon(E.paso+(fps<meta*.4?3:fps<meta*.65?2:1));quieto=now+500}
   else if(partida0.paso<4&&fps<partida0.fps*1.15){E.ajeno=true;pon(Math.min(2,partida0.paso));quieto=now+500}
  }else{
   partida0=null;if(E.ajeno){E.ajeno=false;return}
   const sobra=E.grafica&&E.grafica<7&&espera<10;   // va muy sobrado: no hace falta esperar tanto
   bueno+=T/1000;if(!E.paso||bueno<(sobra?1.5:espera))return;
   // con el tiempo de la tarjeta se sabe si cabe el siguiente; sin él, se prueba, cada vez con más calma si no cabía
   const mas=(escala(E.paso-1)/renderScale)**2*1.12;if(E.grafica&&E.grafica*mas>13){bueno=0;return}
   pon(E.paso-1);subio=now;bueno=0;quieto=now+300
  }
 }
 // Cuánto trabaja la tarjeta gráfica (si el navegador lo deja medir) y cuánto el procesador, en ms por cuadro
 const gl=renderer.getContext(),ext=mobile?null:gl.getExtension('EXT_disjoint_timer_query_webgl2');let q=null,mira=false,k=0,t0=0;
 function dibuja(){
  const mide=ext&&!q&&++k%12===0;if(mide){q=gl.createQuery();gl.beginQuery(ext.TIME_ELAPSED_EXT,q)}
  renderer.render(scene,cam);
  if(mide){gl.endQuery(ext.TIME_ELAPSED_EXT);mira=true}
  else if(q&&mira&&gl.getQueryParameter(q,gl.QUERY_RESULT_AVAILABLE)){if(!gl.getParameter(ext.GPU_DISJOINT_EXT)){const ms=gl.getQueryParameter(q,gl.QUERY_RESULT)/1e6;if(ms>0&&ms<1000)E.grafica=E.grafica?lerp(E.grafica,ms,.3):ms}gl.deleteQuery(q);q=null;mira=false}
  if(t0)E.procesador=lerp(E.procesador,performance.now()-t0,.08);t0=0
 }
 Object.assign(mundo,{dibuja,regula(ms,now){t0=now?performance.now():0;regula(ms,now)}});
 // La última vez ya se vio qué aguanta este equipo: se empieza por ahí
 try{const g=JSON.parse(localStorage.getItem(GUARDA));if(g?.preset===gfx.preset)pon(g.paso|0);else pon(0)}catch{pon(0)}
 const informe=mundo.informe;mundo.informe=()=>informe()+' · escalón '+E.paso+' de '+(PASOS.length-1)+' · tarjeta '+(E.grafica?E.grafica.toFixed(1)+' ms':'sin medir')+', procesador '+E.procesador.toFixed(1)+' ms'+(E.ajeno?' · bajar la calidad no ayuda':'');
 return Object.assign(E,{pon,PASOS,reinicia(){pon(0);bueno=0;espera=5;partida0=null;E.ajeno=false}})
})();

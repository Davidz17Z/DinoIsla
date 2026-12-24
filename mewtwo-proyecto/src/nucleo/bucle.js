let camTouchAt=0,camFov=41,camRoll=0,camRanged=0;let camTarget=null,tiltTarget=0;let nextHud=0,yawRate=0,landingTime=10,fuerzaCaida=1;let last=performance.now();
// Ritmo de fotogramas: primero se mide el refresco real de la pantalla; luego se dibuja cada k refrescos
// con un paso de tiempo fijo. Sin límite de FPS (lo normal) va a todo lo que dé la pantalla; la calidad solo se recorta
// para llegar a 60, nunca para perseguir 90 o 120. Con límite, si el equipo no llega se queda en 30 estables.
const calib=[],recent=[];let vsync=1/60,kBase=1,kStep=1,ready=false,acc=0,frames=0,misses=0,windowStart=0,lastChange=0,goodTime=0,need=6,upgradedAt=-1e9;
const fpsCap=gfx.fps||1e3,minScale=gfx.dyn?(mobile?.72:.67):1,median=a=>[...a].sort((x,y)=>x-y)[a.length>>1];
function setVsync(v){const interval=kStep*vsync;vsync=clamp(v,1/500,1/24);kBase=Math.max(1,Math.floor((1/fpsCap)/vsync+.08));kStep=ready&&gfx.fps?Math.max(kBase,Math.round(interval/vsync)):kBase}
function measure(raw){
 if(raw<=0||raw>.1)return;
 if(!ready){calib.push(raw);if(calib.length>=30){setVsync(median(calib.slice(6)));ready=true;windowStart=performance.now()}return}
 // La pantalla puede ir más deprisa de lo medido al abrir (entonces todo va cargado). Nunca llegan cuadros antes de un refresco, así
 // que basta con que uno de cada cinco sea más corto; no hace falta que lo sean todos.
 recent.push(raw);if(recent.length<25)return;
 const corto=[...recent].sort((x,y)=>x-y)[5];recent.length=0;if(corto<vsync*.8)setVsync(corto)
}
function govern(missed,now){
 frames++;if(missed)misses++;
 if(now-windowStart<(mundo.abierto?1200:2000))return;
 const rate=misses/Math.max(1,frames);
 diagnostico.fps=frames*1000/(now-windowStart);if(!paused&&now>transitionUntil&&now-windowStart<4000)diagnostico.peor=Math.min(diagnostico.peor,diagnostico.fps);
 frames=misses=0;windowStart=now;
 if(now<transitionUntil||paused||now-lastChange<(mundo.abierto?1200:2500))return;
 if(rate>(mundo.abierto?.07:.12)){
  if(now-upgradedAt<5000)need=Math.min(48,need*2);
  const menos=mundo.alivia?.(1),minimo=mundo.abierto?minScale-.12:minScale;   // en una zona abierta se quita detalle antes que nitidez
  if(renderScale>minimo+.01&&(!menos||rate>.5)){renderScale=Math.max(minimo,renderScale*.88);resize()}
  else if(!menos&&gfx.fps&&(kStep+1)*vsync<=.035)kStep++;
  lastChange=now;goodTime=0
 }else if(rate<(mundo.abierto?.02:.03)){
  goodTime+=2;
  if(goodTime>=need){
   if(kStep>kBase)kStep--;else if(renderScale<1){renderScale=Math.min(1,renderScale/.88);resize()}else if(!mundo.alivia?.(-1))return;
   lastChange=upgradedAt=now;goodTime=0
  }
 }else goodTime=0
}
function loop(now){
 requestAnimationFrame(loop);
 const raw=(now-last)/1000;last=now;measure(raw);
 if(!ready||lost||document.hidden){acc=0;return}
 acc+=Math.min(raw,.1);
 if(acc<(gfx.fps?(kStep-.5)*vsync:.002))return;   // sin límite no se salta ningún cuadro
 const n=Math.max(1,Math.round(acc/vsync)),tarde=gfx.fps?n>kStep:acc>Math.max(1/60,vsync)*1.17;let dt=Math.abs(acc-n*vsync)<vsync*.1?n*vsync:acc;acc=clamp(acc-dt,-.002,.002);   // el tiempo real, sin la imprecisión del reloj
 if(mundo.regula)mundo.regula(raw*1000,now);else govern(tarde,now);dt=Math.min(dt,.0833);
 if(paused){if(viewportDirty){mundo.dibuja?mundo.dibuja():renderer.render(scene,cam);viewportDirty=false}return}
 viewportDirty=false;
 if(mundo.simula){hitStop=slowMo=0;mundo.simula(dt);updateCamera(dt);santuario.actualiza(dt);followLighting();mundo.dibuja?mundo.dibuja():renderer.render(scene,cam);return}
 // Efectos de tiempo: congelado breve al impactar (hit-stop) y cámara lenta en los K.O.
 const scale=hitStop>0?(mobile?.55:.2):slowMo>0?.3+.7*ramp(1.4-slowMo,1.1,1.4):1;hitStop=Math.max(0,hitStop-dt);slowMo=Math.max(0,slowMo-dt);
 // La física no depende del tamaño del paso (fisica.js): a 60 fps basta un paso por cuadro.
 const count=Math.max(1,Math.ceil(dt*scale*(mobile?30:60)-.05));for(let i=0;i<count;i++)advance(dt*scale/count);
 updateCamera(dt);santuario.actualiza(dt*scale);followLighting();if(now-nextHud>(mobile?110:50)){hud();nextHud=now}mundo.dibuja?mundo.dibuja():renderer.render(scene,cam)
}
renderer.compile(scene,cam);   // compila ahora todos los programas, también los de efectos que aún no se ven
requestAnimationFrame(loop);


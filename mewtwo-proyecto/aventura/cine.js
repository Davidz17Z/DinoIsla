// El director de las escenas de cine: pone un plano detrás de otro, mueve la cámara, tapa la pantalla, da la entrada a los sonidos y al
// acabar devuelve la cámara al jugador sin cortes. No sabe nada de ninguna escena concreta: ver caida.js.
// Una escena: {planos:[{dura, entra(), va(t,u,dt), fuera}], sonidos:[[segundo, fn]], monta(), desmonta()}. «fuera»: () => dibuja otro lugar.
// Cada plano pone la cámara en cine.toma: ojo y mira en metros del mapa (la altura, sobre el agua), giro, fov, tiembla y mezcla.
const cine=(()=>{
 const DIBUJA=mundo.dibuja;   // el de rendimiento.js, que además mide: al acabar una escena se devuelve, o el juego se queda sin saber cuánto tarda
 const toma={ojo:vec(),mira:vec(),giro:0,fov:45,tiembla:0,mano:.25,mezcla:1},velo={negro:0,blanco:0,parpado:0,borroso:0,barras:1,quien:'',texto:''};
 let escena=null,n=-1,t=0,total=0,cola=[],alFinal=null,bus=null,ruidoT=0;const eje=vec(),arriba=vec(),frente=vec();
 // En una pantalla en vertical se abre el plano para que quepa lo mismo de ancho
 const abre=f=>{const a=cam.aspect;return a>1.25?f:Math.min(96,2*Math.atan(Math.tan(f*PI/360)*Math.min(1.75,1.25/a))*180/PI)};
 // Temblor suave (no salta de un cuadro a otro)
 const vaiven=(k,s)=>Math.sin(ruidoT*k+s)*.6+Math.sin(ruidoT*k*2.3+s*1.7)*.3+Math.sin(ruidoT*k*4.1+s*2.9)*.1;
 function apunta(c,ojo,mira){
  c.position.copy(ojo);frente.copy(mira).sub(ojo);const d=frente.length()||1;frente.divideScalar(d);
  const q=(toma.mano*.0045+(camCfg.shake?toma.tiembla*.035:0))*d,v=toma.tiembla>.02?17:1;
  frente.multiplyScalar(d);frente.x+=vaiven(v,1)*q;frente.y+=vaiven(v,2.4)*q;frente.z+=vaiven(v,5.1)*q;
  mira.copy(ojo).add(frente);frente.normalize();eje.copy(frente);arriba.copy(toma.arriba||UP).applyAxisAngle(eje,toma.giro);c.up.copy(arriba)
 }
 // Otro sitio con su propia cámara (el espacio, las nubes)
 const ojo2=new T.PerspectiveCamera(45,1,.02,3000);
 function dibujaFuera(){const p=escena?.planos[n];if(!p?.fuera)return;p.fuera(ojo2)}
 function encuadraFuera(){ojo2.aspect=cam.aspect;ojo2.fov=abre(toma.fov);ojo2.updateProjectionMatrix();apunta(ojo2,toma.ojo,toma.mira);ojo2.lookAt(toma.mira);ojo2.updateMatrixWorld(true)}

 function pasa(){
  n++;t=0;const p=escena.planos[n];if(!p)return acaba();
  toma.giro=toma.tiembla=0;toma.mezcla=1;toma.mano=.25;toma.arriba=null;mundo.dibuja=p.fuera?dibujaFuera:DIBUJA;di();transitionUntil=performance.now()+1500;p.entra?.();api.alPasar?.(n)
 }
 function acaba(){
  const e=escena,f=alFinal;if(!e)return;escena=null;n=-1;cola=[];mundo.cine=false;mundo.dibuja=DIBUJA;cam.up.set(0,1,0);Object.assign(velo,{negro:0,blanco:0,parpado:0,borroso:0,barras:0});di();
  ambiente.volumen=1;document.body.classList.remove('cine');e.desmonta?.();transitionUntil=performance.now()+1500;api.alPintar?.();f?.()
 }
 // desde: el plano por el que se retoma (punto.js). Los de antes pasan de golpe y callados, para que todo quede en su sitio
 function empieza(e,fin,desde=0){
  if(escena)return false;
  escena=e;alFinal=fin;n=-1;total=0;cola=[...(e.sonidos||[])].sort((a,b)=>a[0]-b[0]);mundo.cine=true;clearControls();dialogo.cierra();vel.set(0,0,0);vy=0;levitate=false;document.body.classList.add('cine');
  Object.assign(velo,{negro:1,blanco:0,parpado:0,borroso:0,barras:1});e.monta?.();
  const hasta=Math.min(desde,e.planos.length-1);if(hasta>0){const m=muted;muted=true;velo.negro=0;try{while(n<hasta){pasa();if(n<hasta){const p=e.planos[n];p.va(p.dura*.999,.999,p.dura);total+=p.dura}}}finally{muted=m}cola=cola.filter(q=>q[0]>=total)}else pasa();
  api.alPintar?.();return true
 }
 // Lo que dice alguien durante el plano: sale abajo hasta que cambia el plano o se dice otra cosa
 function di(quien='',texto=''){velo.quien=quien;velo.texto=texto}

 // Saltarla: se corta a negro, se deja todo como al final y se abre
 function salta(){if(!escena)return;corta(.25);velo.negro=1;api.alPintar?.();escena.salta?.();acaba();snapCamera=true}

 const otroPlano=mundo.plano,otraTecla=mundo.tecla,donde=vec(),aDonde=vec();
 mundo.plano=(dt,foco)=>{
  if(!escena){otroPlano?.(dt,foco);return}
  dt=Math.min(dt,.06);ruidoT+=dt;t+=dt;total+=dt;
  while(cola.length&&cola[0][0]<=total)cola.shift()[1]();
  while(escena&&t>=escena.planos[n].dura){const sobra=t-escena.planos[n].dura;pasa();t=sobra}
  if(!escena)return;
  const p=escena.planos[n];p.va(t,clamp(t/p.dura),dt);api.alPintar?.();
  if(p.fuera){encuadraFuera();transitionUntil=performance.now()+1500;return}
  // Del mapa al mundo: el suelo bajo el jugador está siempre a 0
  donde.copy(toma.ojo);donde.y-=bosque.base;aDonde.copy(toma.mira);aDonde.y-=bosque.base;
  const k=toma.mezcla,f=lerp(camFov,abre(toma.fov),k);apunta(k<1?{position:donde,up:cam.up}:cam,donde,aDonde);
  if(k<1){cam.up.lerp(UP,1-k).normalize();cam.position.lerp(donde,k);foco.lerp(aDonde,k)}else foco.copy(aDonde);
  if(Math.abs(cam.fov-f)>.001){cam.fov=f;cam.updateProjectionMatrix()}
 };
 // Coloca al jugador (y con él las sombras) en un punto del mapa
 function sitio(x,z,visible=false){
  pos.set(x,0,z);vel.set(0,0,0);vy=0;player.visible=visible;mundo.paso(1/240);pos.y=floorY();snapCamera=true
 }

 // ---- mandos: solo pausa, sonido y saltar ----
 mundo.tecla=e=>{
  if(!escena)return otraTecla?.(e);
  if(paused||['Escape','KeyM','KeyP'].includes(e.code)||/^F\d+$/.test(e.code)||e.ctrlKey||e.metaKey)return false;
  if(e.code==='KeyE'&&!e.repeat){unlock();salta()}return true
 };
 for(const tipo of ['mousemove','pointermove','wheel','pointerdown'])addEventListener(tipo,e=>{if(escena&&!paused&&e.target===canvas)e.stopImmediatePropagation()},{capture:true,passive:true});

 // ---- sonido: todo pasa por un canal propio, para poder cortarlo de golpe ----
 const vivos=new Set();
 // Con un limitador, para que los golpes no saturen
 function canal(){if(!audio||!master)return null;if(!bus||bus.context!==audio){bus=audio.createGain();bus.gain.value=.8;const l=audio.createDynamicsCompressor();l.threshold.value=-14;l.knee.value=6;l.ratio.value=16;l.attack.value=.002;l.release.value=.18;bus.connect(l);l.connect(master)}return bus}
 function corta(seg=.05){if(!canal())return;const a=audio.currentTime;for(const o of vivos){try{o.g.gain.cancelScheduledValues(a);o.g.gain.setTargetAtTime(0,a,seg/3);o.f.stop(a+seg*2)}catch{}}vivos.clear()}
 // volumen: [[segundo, valor]…]; el último apaga
 function suena(fuente,vol,filtro,ladea=0){
  const b=canal();if(!b)return;const a=audio.currentTime,g=audio.createGain();let sale=fuente;
  if(filtro){const f=audio.createBiquadFilter();f.type=filtro.tipo||'lowpass';f.Q.value=filtro.q||.6;f.frequency.setValueAtTime(filtro.f[0][1],a);for(const [s,v] of filtro.f.slice(1))f.frequency.exponentialRampToValueAtTime(v,a+s);sale.connect(f);sale=f}
  g.gain.setValueAtTime(vol[0][1],a);for(const [s,v] of vol.slice(1))g.gain.linearRampToValueAtTime(v,a+s);sale.connect(g);
  if(ladea&&audio.createStereoPanner){const p=audio.createStereoPanner();p.pan.value=ladea;g.connect(p);p.connect(b)}else g.connect(b);
  const fin=vol.at(-1)[0]+.05,o={g,f:fuente};vivos.add(o);fuente.onended=()=>vivos.delete(o);fuente.start(a);fuente.stop(a+fin);return fuente
 }
 function nota(f,vol,{tipo='sine',hasta,filtro,ladea,vibra}={}){
  if(!canal())return;const o=audio.createOscillator(),fin=vol.at(-1)[0];o.type=tipo;o.frequency.setValueAtTime(f,audio.currentTime);if(hasta)o.frequency.exponentialRampToValueAtTime(hasta,audio.currentTime+fin);
  if(vibra){const l=audio.createOscillator(),g=audio.createGain();l.frequency.value=vibra[0];g.gain.value=vibra[1];l.connect(g);g.connect(o.detune);l.start();l.stop(audio.currentTime+fin+.1)}
  suena(o,vol,filtro,ladea)
 }
 function soplo(vol,f,{ritmo=.42,tipo='lowpass',q=.6,ladea}={}){if(!canal())return;const s=audio.createBufferSource();s.buffer=noise;s.loop=true;s.playbackRate.value=ritmo;suena(s,vol,{tipo,f,q},ladea)}

 const api={
  toma,velo,di,empieza,salta,sitio,nota,soplo,corta,alPintar:null,alPasar:null,
  get activa(){return !!escena},get plano(){return n},get segundo(){return total},get dura(){return escena?escena.planos.reduce((s,p)=>s+p.dura,0):0}
 };
 return api
})();

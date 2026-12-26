// Sonido de la pelea (AudioManager). Los sonidos se fabrican una vez y se guardan; cada uno suena desde su sitio: más flojo y más apagado cuanto más
// lejos, y a un lado u otro según dónde quede en la pantalla. Los golpes llevan varias capas (aire, cuerpo y grave) para que se note el peso.
const SONIDO_PELEA=(()=>{
 const HZ=mobile?22050:32000,hechos=new Map(),bucles=new Map();let sale=null,filtro=null,voces=0;
 // Cada receta recibe el tiempo (s) y devuelve la muestra. r: ruido; g(f): ruido filtrado a esa frecuencia; o(f): tono cuya frecuencia puede cambiar
 const R={
  leve:[.2,(t,k)=>k.g(1900)*Math.exp(-t*42)*1.1+k.o(150*Math.exp(-t*14)+55)*Math.exp(-t*24)*.8],
  media:[.34,(t,k)=>k.g(1500*Math.exp(-t*9)+260)*Math.exp(-t*21)*1.5+k.o(128*Math.exp(-t*11)+46)*Math.exp(-t*13)],
  fuerte:[.75,(t,k)=>k.g(2400*Math.exp(-t*8)+150)*Math.exp(-t*9)*1.7+k.o(118*Math.exp(-t*7)+34)*Math.exp(-t*6)*1.15+k.r()*Math.exp(-t*90)*.7],
  aire:[.24,(t,k)=>k.b(700+2300*Math.sin(PI*t/.24))*Math.sin(PI*t/.24)**2*1.5],
  aireGrande:[.42,(t,k)=>k.b(280+900*Math.sin(PI*t/.42))*Math.sin(PI*t/.42)**2*1.9],
  esquiva:[.26,(t,k)=>k.b(2600-7000*t)*Math.sin(PI*t/.26)**1.5*1.1],
  perfecta:[.9,(t,k)=>(k.o(1318)+.6*k.o2(1976)+.3*k.o3(2637))*Math.exp(-t*5.5)*.32+k.b(4200)*Math.exp(-t*20)*.5],
  guardia:[.24,(t,k)=>k.g(900)*Math.exp(-t*26)*1.2+k.o(210*Math.exp(-t*6))*Math.exp(-t*19)*.7],
  guardiaPerfecta:[.8,(t,k)=>(k.o(880)+.7*k.o2(1320)+.4*k.o3(2217))*Math.exp(-t*7)*.35+k.r()*Math.exp(-t*70)*.6+k.o4(90)*Math.exp(-t*16)*.6],
  rota:[.8,(t,k)=>k.g(3000*Math.exp(-t*5)+200)*Math.exp(-t*6)*(1+.6*Math.sin(t*160))*.95+k.o(300*Math.exp(-t*5)+60)*Math.exp(-t*7)*.6],
  explosion:[1.5,(t,k)=>k.g(3200*Math.exp(-t*4.5)+90)*Math.exp(-t*3.4)*2.1+k.o(82*Math.exp(-t*3)+26)*Math.exp(-t*3.2)*1.1+k.r()*Math.exp(-t*60)*.8],
  choque:[.9,(t,k)=>k.b(1800*Math.exp(-t*3)+300)*Math.exp(-t*6)*1.5+k.o(520*Math.exp(-t*4))*Math.exp(-t*7)*.45+k.o2(66)*Math.exp(-t*6)*.8],
  roca:[.8,(t,k)=>k.g(900*Math.exp(-t*3)+160)*Math.exp(-t*6)*1.9*(.45+.9*Math.max(0,Math.sin(t*88+4*Math.sin(t*31))))+k.o(74*Math.exp(-t*5)+30)*Math.exp(-t*8)*.7],
  suelo:[.5,(t,k)=>k.g(420*Math.exp(-t*6)+70)*Math.exp(-t*9)*1.9+k.o(70*Math.exp(-t*8)+30)*Math.exp(-t*10)],
  fuego:[.6,(t,k)=>k.g(760+500*Math.sin(t*23))*Math.min(1,t*30)*Math.exp(-t*5.5)*2.1+(Math.random()<.004?k.r()*.8:0)*Math.exp(-t*4)],
  agua:[.55,(t,k)=>k.b(1100+900*Math.sin(t*47))*Math.exp(-t*7)*1.4+k.o(380+260*Math.sin(t*38))*Math.exp(-t*12)*.28],
  rayo:[.6,(t,k)=>k.r()*(Math.sin(t*690+9*Math.sin(t*97))>.55?1:.12)*Math.exp(-t*8)*.85+k.o(118)*Math.sign(Math.sin(t*760))*Math.exp(-t*11)*.32],
  hielo:[.75,(t,k)=>(k.o(2093)+.7*k.o2(2794)+.5*k.o3(3520))*Math.exp(-t*8)*.2*(1+.8*Math.sin(t*61))+k.b(5200)*Math.exp(-t*13)*.8],
  mente:[.7,(t,k)=>(k.o(330+90*Math.sin(t*39))+.7*k.o2(495+130*Math.sin(t*31)))*Math.sin(PI*Math.min(1,t/.7))**.6*Math.exp(-t*2.5)*.33],
  sombra:[.85,(t,k)=>k.o(92-34*t+7*Math.sin(t*33))*Math.min(1,t*18)*Math.exp(-t*3.6)*.7+k.b(420+200*Math.sin(t*9))*Math.exp(-t*3.4)*.95],
  astral:[1.2,(t,k)=>(k.o(523)+.8*k.o2(784)+.55*k.o3(1175)+.3*k.o4(1568))*Math.min(1,t*26)*Math.exp(-t*3.3)*.2*(1+.3*Math.sin(t*26))+k.o5(65)*Math.exp(-t*5)*.6],
  tierra:[1.3,(t,k)=>k.g(210+90*Math.sin(t*29))*Math.min(1,t*20)*Math.exp(-t*2.7)*2.6+k.o(46+6*Math.sin(t*25))*Math.exp(-t*2.6)*.95],
  hoja:[.4,(t,k)=>k.b(3300+1200*Math.sin(t*71))*Math.exp(-t*9)*1],
  viento:[.9,(t,k)=>k.b(500+420*Math.sin(t*11))*Math.sin(PI*t/.9)*1.7],
  luz:[.6,(t,k)=>(k.o(700*Math.exp(-t*2)+240)+.5*k.o2(1400*Math.exp(-t*2)))*Math.exp(-t*7)*.36+k.b(3000)*Math.exp(-t*12)*.7],
  carga:[.8,(t,k)=>(k.o(180+520*t*t)+.5*k.o2(270+780*t*t))*Math.min(1,t*5)*Math.min(1,(.8-t)*20)*.2+k.b(900+2600*t)*t*.45],
  barrera:[.7,(t,k)=>(k.o(440+180*Math.min(1,t*8))+.6*k.o2(660+270*Math.min(1,t*8)))*Math.exp(-t*5)*.33+k.b(2500)*Math.exp(-t*14)*.5],
  trueno:[2.6,(t,k)=>k.g(1700*Math.exp(-t*5)+70)*(Math.exp(-t*1.7)*(.75+.4*Math.sin(t*17+3*Math.sin(t*7))))*2.5+k.r()*Math.exp(-t*36)*.9+k.o(40)*Math.exp(-t*2)*.55],
  concentra:[1.1,(t,k)=>k.o(240*Math.exp(-t*1.6)+42)*Math.exp(-t*2.4)*.75+k.g(500*Math.exp(-t*2))*Math.exp(-t*3)*1.1],
  vuelve:[.5,(t,k)=>k.o(60+260*t)*Math.sin(PI*t/.5)*.5+k.b(500+2600*t)*t*1.3],
  jadeo:[.42,(t,k)=>k.b(620+520*Math.sin(PI*t/.42))*Math.sin(PI*t/.42)**1.6*.8],
  corazon:[.5,(t,k)=>k.o(54)*(Math.exp(-((t-.06)**2)*900)+.7*Math.exp(-((t-.25)**2)*900))*1.1]
 };
 // Los chorros suenan sin parar mientras duran: un segundo que empalma consigo mismo
 const B={fuego:(t,k)=>k.g(700+240*Math.sin(t*TAU*5))*2.1,agua:(t,k)=>k.b(1500+500*Math.sin(t*TAU*7))*1.25,rayo:(t,k)=>k.r()*(Math.sin(t*TAU*113+5*Math.sin(t*TAU*13))>.45?.75:.08)+.2*Math.sign(Math.sin(t*TAU*110)),
  hielo:(t,k)=>k.b(4300+900*Math.sin(t*TAU*6))*.85+.09*Math.sin(t*TAU*1760)*(1+Math.sin(t*TAU*9)),mente:(t,k)=>.24*Math.sin(t*TAU*330+3*Math.sin(t*TAU*8))+.16*Math.sin(t*TAU*495+3*Math.sin(t*TAU*6)),
  sombra:(t,k)=>.4*Math.sin(t*TAU*78+2*Math.sin(t*TAU*5))+k.b(500)*.7,astral:(t,k)=>.17*(Math.sin(t*TAU*262)+Math.sin(t*TAU*392)+.6*Math.sin(t*TAU*587))*(1+.4*Math.sin(t*TAU*8))+.3*Math.sin(t*TAU*65)+k.b(2400)*.25,luz:(t,k)=>.3*Math.sin(t*TAU*146)+.17*Math.sin(t*TAU*441+2*Math.sin(t*TAU*12))+k.b(1700)*.55};
 function herramientas(){
  let a=0,b1=0,b2=0,f=[0,0,0,0,0];const r=()=>Math.random()*2-1,osc=i=>hz=>Math.sin(f[i]+=TAU*hz/HZ);
  return {r,g(hz){a+=(r()-a)*Math.min(.95,TAU*hz/HZ);return a},b(hz){const w=Math.min(.9,TAU*Math.max(40,hz)/HZ),e=r()-b1-b2*.75;b2+=e*w;b1+=b2*w;return clamp(b2*.9,-1.5,1.5)},o:osc(0),o2:osc(1),o3:osc(2),o4:osc(3),o5:osc(4)}
 }
 // Los sonidos se hacen por trozos (yield): de una vez si hacen falta ya, o a ratos mientras se pasea, para que al pelear estén todos hechos
 const entero=g=>{let r;do r=g.next();while(!r.done);return r.value},espera=ms=>new Promise(f=>setTimeout(f,ms));
 async function aRatos(g){for(;;){const t=performance.now();do{const r=g.next();if(r.done)return r.value}while(performance.now()-t<1.5);await espera(24)}}
 function* muestras(n,bucle){
  const [dura,f]=bucle?[1,B[n]]:R[n],mezcla=bucle?.12:0,N=Math.floor(dura*HZ),X=Math.floor(mezcla*HZ),k=herramientas(),d=new Float32Array(N+X);let pico=0;
  for(let i=0;i<N+X;i++){if(i%400===399)yield;d[i]=f(i/HZ,k)*(bucle?1:Math.min(1,(N-i)/(HZ*.02)));pico=Math.max(pico,Math.abs(d[i]))}
  for(let i=0;i<X;i++)d[i]=d[i]*(i/X)+d[N+i]*(1-i/X);
  const q=pico>.95?.95/pico:1,s=d.slice(0,N);for(let i=0;i<N;i++)s[i]*=q;return s
 }
 // Los fabrica otro hilo desde que se abre el juego: hacerlos aquí paraba el principio de la primera pelea. Si no se puede, aquí, a ratos, como siempre
 const crudos=new Map();
 const guarda=(c,d)=>{const b=audio.createBuffer(1,d.length,HZ);b.getChannelData(0).set(d);crudos.delete(c);hechos.set(c,b);return b};
 try{
  const lista=(o,f)=>'{'+Object.entries(o).map(([n,x])=>JSON.stringify(n)+':'+f(x)).join(',')+'}';
  const w=new Worker(URL.createObjectURL(new Blob(['const HZ='+HZ+',PI=Math.PI,TAU=PI*2,clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v)),R='+lista(R,([d,f])=>'['+d+','+f+']')+',B='+lista(B,f=>''+f)+';'+herramientas+muestras+'for(const [l,q] of [[R,false],[B,true]])for(const n in l){const g=muestras(n,q);let r;do r=g.next();while(!r.done);postMessage([(q?"~":"")+n,r.value],[r.value.buffer])}postMessage(null)'],{type:'text/javascript'})));
  w.onmessage=({data})=>{if(!data){w.terminate();return}if(!hechos.has(data[0]))crudos.set(...data)};w.onerror=e=>{e.preventDefault?.();w.terminate()}
 }catch{}
 // Grabaciones de verdad (aventura/recursos/pelea-*.mp3): varias tomas de cada golpe en un archivo, una por casilla (segundos). Se mezclan con lo que se
 // fabrica aquí, que pone el grave y el color; así ningún golpe suena dos veces igual y no cuesta ni una voz más. GRABA: casilla, tomas, cuánto de cada parte
 const GRABA={leve:[.45,8,1,.4],media:[.7,8,1,.4],fuerte:[1.3,8,1,.45],aire:[.4,8,1,.35],aireGrande:[.65,6,1,.4],esquiva:[.45,6,.9,.5],guardia:[.5,8,1,.35],guardiaPerfecta:[1.1,5,.7,.8],rota:[1.3,5,1,.35],explosion:[2.6,6,1,.5],choque:[1.5,5,.9,.55],
  roca:[1.5,8,1,.3],suelo:[.8,6,1,.4],tierra:[2.4,5,1,.5],fuego:[1.5,8,1,.4],agua:[1.3,8,1,.35],hielo:[1.1,6,.8,.65],rayo:[1.1,6,.8,.65],hoja:[.8,6,1,.3],viento:[1.6,5,1,.35],sombra:[1.6,5,.7,.75],trueno:[4.2,4,1,.4]},CHORRO={fuego:4,agua:4,hielo:4,viento:4,rayo:4,tierra:3};
 const tomas=new Map(),dado=new Map();let graba=null;
 const media=(d,n)=>{let s=0;n=Math.min(n,d.length);for(let i=0;i<n;i++)s+=d[i]*d[i];return Math.sqrt(s/Math.max(1,n))||1e-4};
 function* mezcla(rec,sin,gr,gs,q,vuelta){   // «sin» viene a HZ muestras por segundo y «rec» a q
  const N=vuelta?rec.length:Math.max(rec.length,Math.ceil(sin.length*q/HZ)),b=audio.createBuffer(1,N,q),s=b.getChannelData(0),paso=HZ/q,L=sin.length,ini=vuelta?.1*q:0;let pico=0;
  for(let i=0;i<N;i++){if(i%2000===1999)yield;let x=(i-ini)*paso;if(vuelta)x=(x%L+L)%L;const j=x|0,f=x-j,y=j<L?sin[j]+(sin[vuelta?(j+1)%L:Math.min(j+1,L-1)]-sin[j])*f:0,v=(i<rec.length?rec[i]*gr:0)+y*gs;s[i]=v;const a=Math.abs(v);if(a>pico)pico=a}
  const k=!gs?.8/pico:Math.min(.95/pico,clamp(media(sin,HZ*.3)/media(s,q*.3),.5,1.3));for(let i=0;i<N;i++)s[i]*=k;return b
 }
 // De uno en uno y sin prisa: mientras tanto suena lo fabricado
 async function abreGrabaciones(){
  const hz=mobile?24000:32000,descansa=()=>espera(24);
  for(const [n,[casilla,cuantas,gr,gs]] of Object.entries(GRABA))try{
   if(!hayArchivo('pelea-'+n))continue;const b=await sonidoDe('pelea-'+n,{hz}),q=b.sampleRate,d=b.getChannelData(0),l=[],sin=dame(n,false,true).getChannelData(0);
   for(let i=0;i<cuantas;i++){const a=i*casilla*q|0,z=Math.min(d.length,a+casilla*q|0);let m=0,k=a,f=z;for(let j=a;j<z;j++)m=Math.max(m,Math.abs(d[j]));if(m<.05)continue;while(Math.abs(d[k])<m*.06)k++;while(f>k&&Math.abs(d[f-1])<m*.004)f--;l.push(await aRatos(mezcla(d.subarray(Math.max(a,k-q*.001|0),f),sin,gr,gs,q)));await descansa()}
   if(l.length)tomas.set(n,l);await descansa()
  }catch(e){console.warn('No se abre el golpe '+n,e)}
  for(const [n,s] of Object.entries(CHORRO))try{
   if(!hayArchivo('chorro-'+n))continue;const b=await sonidoDe('chorro-'+n,{hz}),m=await aRatos(mezcla(b.getChannelData(0),B[n]?dame(n,true,true).getChannelData(0):new Float32Array(HZ),1,B[n]?.45:0,b.sampleRate,true));m.vuelta=[.1,.1+s];tomas.set('~'+n,[m]);await descansa()
  }catch(e){console.warn('No se abre el chorro '+n,e)}
 }
 function abre(){if(!audio||!master||audio.state!=='running')return false;if(!sale){sale=audio.createGain();sale.gain.value=1.5;filtro=audio.createBiquadFilter();filtro.type='lowpass';filtro.frequency.value=19000;sale.connect(filtro);filtro.connect(master)}return true}
 const dame=(n,bucle,solo)=>{const c=(bucle?'~':'')+n,l=!solo&&tomas.get(c);if(l){let i=l.length>1?Math.random()*(l.length-1)|0:0;if(l.length>1&&i>=(dado.get(c)??l.length))i++;dado.set(c,i);return l[i]}let b=hechos.get(c);return b||guarda(c,crudos.get(c)||entero(muestras(n,bucle)))};
 // Dónde queda en la pantalla: lado (−1 a 1), volumen y cuánto se apaga
 function sitio(p){if(!p)return {lado:0,k:1,hz:18000};const x=p.x-cam.position.x,y=p.y-bosque.base-cam.position.y,z=p.z-cam.position.z,d=Math.hypot(x,y,z);return {lado:clamp((x*Math.cos(camYaw)-z*Math.sin(camYaw))/Math.max(2.5,d))*.8,k:1/(1+Math.pow(d/8,1.7)),hz:clamp(20000*Math.exp(-d/16),900,18000)}}
 function toca(n,p,vol=1,ritmo=1,espera=0){
  if(muted||!abre()||voces>(mobile?18:34)||!R[n])return;const {lado,k,hz}=sitio(p),v=vol*k;if(v<.012)return;
  const s=audio.createBufferSource(),g=audio.createGain(),f=audio.createBiquadFilter(),t=audio.createStereoPanner?.();s.buffer=dame(n);s.playbackRate.value=ritmo*(.95+.1*Math.random())*(PELEA.b?lerp(.55,1,clamp((PELEA.b.lento-.25)/.75)):1);g.gain.value=v*.62;f.type='lowpass';f.frequency.value=hz;
  s.connect(f);f.connect(g);if(t){t.pan.value=lado;g.connect(t);t.connect(sale)}else g.connect(sale);voces++;s.onended=()=>{voces--;g.disconnect();t?.disconnect();f.disconnect()};s.start(audio.currentTime+espera)
 }
 // Cada cuadro: qué chorros están sonando
 let turno=0,tapado=null;
 function sigue(b,dt){
  if(!abre())return;const vivos=new Set();
  for(const o of b.ataques)if(o.forma==='flujo'&&!o.fin){vivos.add(o.id);let q=bucles.get(o.id);if(!q&&!muted){const n=B[o.e.estilo]||tomas.has('~'+o.e.estilo)?o.e.estilo:'luz',s=audio.createBufferSource(),g=audio.createGain(),t=audio.createStereoPanner?.();s.buffer=dame(n,true);s.loop=true;if(s.buffer.vuelta)[s.loopStart,s.loopEnd]=s.buffer.vuelta;g.gain.value=0;s.connect(g);if(t){g.connect(t);t.connect(sale)}else g.connect(sale);s.start();bucles.set(o.id,q={s,g,t})}
   if(q&&!(turno%4)){const {lado,k}=sitio(o.punta||o.o);q.g.gain.setTargetAtTime(muted?0:k*(.24+.012*Math.min(40,o.potencia))*(o.lucha?1.4:1),audio.currentTime,.05);q.t?.pan.setTargetAtTime(lado,audio.currentTime,.06);q.s.playbackRate.setTargetAtTime((o.lucha?1.1+.05*o.lucha.tension:1)*lerp(.6,1,b.lento),audio.currentTime,.08)}}
  for(const [id,q] of bucles)if(!vivos.has(id)){q.g.gain.setTargetAtTime(0,audio.currentTime,.07);q.s.stop(audio.currentTime+.4);bucles.delete(id)}
  turno++;if(tapado!==!!b.concentrado){tapado=!!b.concentrado;filtro.frequency.setTargetAtTime(tapado?1500:19000,audio.currentTime,.12)}musica.animo?.(b.concentrado?.12:PELEA.tension);
 }
 function calla(){for(const q of bucles.values())try{q.s.stop()}catch{}bucles.clear();if(filtro)filtro.frequency.value=19000;tapado=null;musica.animo?.(null)}
 // Fabricarlos lleva un momento: se hace mientras se pasea, a ratos muy cortos, y lo que falte al preparar la pelea; nunca en mitad de un golpe
 const voz=()=>{for(const k in MEW_VOZ)mewVoiceSample(k)};
 function prepara(que,quien){if(!audio||!master)return;for(const n of que||Object.keys(R))dame(n,false,true);for(const n in B)dame(n,true,true);if(!quien||quien.includes('mewtwo'))voz();graba??=abreGrabaciones()}
 (async()=>{
  while(!audio||!master||audio.state!=='running')await espera(1500);await espera(4000);
  for(const [l,q] of [[R,false],[B,true]])for(const n in l){const c=(q?'~':'')+n;if(hechos.has(c))continue;const d=crudos.get(c)||await aRatos(muestras(n,q));if(!hechos.has(c))guarda(c,d);await espera(20)}
  for(const k in MEW_VOZ){mewVoiceSample(k);await espera(40)}
  graba??=abreGrabaciones()
 })();
 const DE={fuego:'fuego',agua:'agua',rayo:'rayo',hielo:'hielo',mente:'mente',sombra:'sombra',astral:'astral',tierra:'tierra',hoja:'hoja',viento:'viento',luz:'luz'};
 return {toca,sigue,calla,prepara,elemento:(t,...a)=>toca(DE[COMBATE.elemento(t).estilo]||'luz',...a),sonidos:Object.keys(R),tomas,get voces(){return voces}}
})();

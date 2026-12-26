// Música de la aventura: piezas propias, hechas para el juego, que comparten un mismo tema (la-re-mi-fa#). Cada una vive en aventura/recursos/
// (musica-*.mp3). Cada sitio tiene varias (SITIOS) y no se repite la última que sonó; las peleas, tres: dos que se turnan y otra para quien es mucho más
// fuerte. Entre pieza y pieza hay un buen rato de silencio, para que se oiga el bosque. En las escenas se calla. Se quita, o se cambia su volumen, en Ajustes.
const musica=(()=>{
 const lee=(k,d)=>{try{return localStorage.getItem('aventura-'+k)??d}catch{return d}},guarda=(k,v)=>{try{localStorage.setItem('aventura-'+k,v)}catch{}};
 const VOL={portada:.5,bosque:.38,niebla:.46,altura:.36,pelea:.95,victoria:.85,lugar:.42,claro:.38,sendero:.38,velo:.46,cumbre:.36,agua:.38,hondo:.5,despues:.42,pelea2:.95,coloso:.95,jefe:.95},BUCLE={pelea:[10/3,170/3],pelea2:[40/13,1160/13],coloso:[80/21,2000/21]},CORTAS=new Set(['victoria','lugar']),SITIOS={bosque:['bosque','claro','sendero','portada'],niebla:['niebla','velo'],altura:['altura','cumbre'],cueva:['hondo'],agua:['agua']};   // BUCLE: segundos en que empieza y acaba la vuelta. Un compás es el primer número. jefe: va por trozos (musica-viva.js)
 let si=lee('musica','1')!=='0',fuerte=clamp(+lee('musica-volumen','1')||1,.3,1.8),sale=null,entra=null,baja=null,ahora=null,viene='',vez=0,silencio=5,distinta=0,ultima='',aparta=0,frases=0;
 const abiertas=new Map(),falta=new Set(),flujos=new Map();let sinFlujo=false,sonadas=[],peleas=0,respira=false;
 function abre(){
  if(sale)return true;if(!audio||!master||!mezcla)return false;sale=audio.createGain();sale.gain.value=0;// La música no pasa por el compresor de los golpes: antes, cada golpe la hundía. Se juntan al final, con un tope que solo actúa en los picos
  const tope=audio.createDynamicsCompressor(),deja=audio.createGain();tope.threshold.value=-3;tope.knee.value=0;tope.ratio.value=20;tope.attack.value=.001;tope.release.value=.08;deja.gain.value=.82;
  try{mezcla.limitador.disconnect(audio.destination)}catch{}mezcla.limitador.connect(tope);sale.connect(tope);tope.connect(deja);deja.connect(audio.destination);baja=audio.createGain();baja.connect(sale);
  // aire para las notas de los hongos: dos retardos cruzados que se van apagando
  const a=audio.createDelay(1),b=audio.createDelay(1),r=audio.createGain(),l=audio.createBiquadFilter(),m=audio.createGain(),pa=audio.createStereoPanner?.()||audio.createGain(),pb=audio.createStereoPanner?.()||audio.createGain();a.delayTime.value=.43;b.delayTime.value=.61;r.gain.value=.42;m.gain.value=.4;l.type='lowpass';l.frequency.value=2100;if(pa.pan){pa.pan.value=-.6;pb.pan.value=.6}
  entra=audio.createGain();entra.connect(sale);entra.connect(a);a.connect(pa);a.connect(b);b.connect(pb);b.connect(l);l.connect(r);r.connect(a);pa.connect(m);pb.connect(m);m.connect(sale);return true
 }
 // una nota de cuerda golpeada con fieltro: los armónicos altos se apagan antes
 function toca(hz,v=.06,dura=3.5,lado=0,cuando=0){
  if(muted||!abre())return;const t=audio.currentTime+.01+cuando,g=audio.createGain(),p=audio.createStereoPanner?.()||audio.createGain();if(p.pan)p.pan.value=lado;g.connect(p);p.connect(entra);
  for(const [m,a,d] of [[1,1,1],[2.002,.34,.55],[3.006,.13,.3],[4.02,.05,.18]]){const o=audio.createOscillator(),e=audio.createGain();o.frequency.value=hz*m;e.gain.setValueAtTime(0,t);e.gain.linearRampToValueAtTime(v*a,t+.012);e.gain.exponentialRampToValueAtTime(1e-4,t+dura*d);o.connect(e);e.connect(g);o.start(t);o.stop(t+dura*d+.05);if(m===1)o.onended=()=>setTimeout(()=>p.disconnect(),100)}
 }
 // Abiertas ocupan mucha memoria: solo se guardan las últimas (y las cortas)
 function busca(n){
  const p=abiertas.get(n)||sonidoDe('musica-'+n,{hz:mobile?24000:44100}).catch(e=>{console.warn('No se abre la música '+n,e);return null});abiertas.delete(n);abiertas.set(n,p);
  for(const k of [...abiertas.keys()].filter(k=>!CORTAS.has(k)).slice(0,mobile?-2:-3))abiertas.delete(k);return p
 }
 // Las piezas de pasear se leen mientras suenan; las que dan vueltas (peleas) y las cortas se abren enteras, para que empalmen justas
 async function lee1(n){
  if(sinFlujo||BUCLE[n]||MUSICA_VIVA[n]||CORTAS.has(n))return null;let f=flujos.get(n);if(!f)f=await flujoDe('musica-'+n);if(!f)return null;flujos.delete(n);flujos.set(n,f);
  for(const k of [...flujos.keys()].slice(0,-3))if(ahora?.n!==k){flujos.get(k).cierra();flujos.delete(k)}return f
 }
 // Lo que se ha abierto así tiene los mismos botones que un trozo de memoria: start, stop y onended
 function tocadisco({a,nodo}){
  const s={onended:null,connect:g=>nodo.connect(g),start(){a.currentTime=0;return a.play()},stop(t=0){const m=Math.max(0,(t-audio.currentTime)*1000);clearTimeout(s.r);s.r=setTimeout(fin,m)}},fin=()=>{clearTimeout(s.r);a.onended=null;a.pause();try{nodo.disconnect()}catch{}s.onended?.();s.onended=null};
  a.onended=fin;return s
 }
 function corta(seg=2){vez++;viene='';if(!ahora)return;const {s,g}=ahora,t=audio.currentTime;ahora=null;g.gain.cancelScheduledValues(t);g.gain.setTargetAtTime(0,t,seg/3);try{s.stop(t+seg*1.6)}catch{}}
 function suelta(b,n,sube,donde){
  if(MUSICA_VIVA[n]){const g=audio.createGain(),t=audio.currentTime;g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(VOL[n],t+sube);g.connect(donde);const v=musicaViva(MUSICA_VIVA[n],b,g);return {n,g,t,v,s:{stop(f){v.para(f);setTimeout(()=>g.disconnect(),Math.max(0,f-audio.currentTime)*1000+300)}}}}
  const deFlujo=!!b.nodo,s=deFlujo?tocadisco(b):audio.createBufferSource(),g=audio.createGain(),t=audio.currentTime;if(!deFlujo)s.buffer=b;if(BUCLE[n]){s.loop=true;[s.loopStart,s.loopEnd]=BUCLE[n]}
  g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(VOL[n],t+sube);s.connect(g);g.connect(donde);const va=s.start();s.onended=()=>{g.disconnect();if(ahora?.s===s){ahora=null;silencio=n==='portada'?14:30+Math.random()*35}};
  va?.catch?.(()=>{if(ahora?.s!==s)return;sinFlujo=true;ahora=null;silencio=1});return {n,s,g,t}   // si el navegador no la deja sonar así, se abre entera
 }
 async function pone(n,sube=2.5){
  if(falta.has(n))return;corta(sube<1?.5:2.5);const yo=++vez;viene=n;const b=await lee1(n)||await busca(n);if(yo!==vez)return;viene='';if(!b){falta.add(n);return}
  ultima=n;sonadas=[...sonadas.filter(q=>q!==n),n].slice(-4);distinta=0;frases++;ahora=suelta(b,n,sube,baja)
 }
 // Una frase corta por encima de lo que suene, que mientras tanto se aparta
 async function remate(n){const b=await busca(n);if(!b)return;aparta=n==='lugar'?6:9;suelta(b,n,.02,sale)}
 const puede=()=>si&&!muted&&!!audio&&audio.state==='running'&&abre(),zona=()=>{const {media,alta}=paisaje.peso;return espacio.cueva>.5?'cueva':media>.5?'niebla':alta>.5?'altura':'bosque'};
 // ¿Pega esta pieza aquí? La del agua empieza junto a un río o una laguna, y luego acompaña por todo el bosque
 const pega=(n,z)=>n==='portada'?z!=='cueva':n==='despues'||SITIOS[z].includes(n)||n==='agua'&&(z==='bosque'||z==='altura');
 // La siguiente: la que hace más que no suena, con algo de azar entre las dos primeras
 function elige(z){
  let l=SITIOS[z];if(z!=='cueva'&&z!=='niebla'&&terreno.dAgua(pos.x,pos.z)<9)l=[...SITIOS.agua,...l];l=l.filter(n=>hayArchivo('musica-'+n)&&!falta.has(n)&&n!==ultima);if(!l.length)return z==='cueva'?'hondo':z;
  l=l.map((n,i)=>[n,sonadas.indexOf(n)*10+i]).sort((a,b)=>a[1]-b[1]).map(q=>q[0]);return l[l.length>2&&sonadas.length&&Math.random()<.35?1:0]
 }
 // Contra alguien mucho más fuerte, o de los que se notan al llegar, suena la que pesa; si no, se turnan las otras dos
 const deJefe=()=>{const n=mundo.simula&&typeof PELEA!=='undefined'&&PELEA.b?.jefe?.D.musica;return n&&hayArchivo('musica-'+n)&&!falta.has(n)?n:null};
 function dePelea(){
  if(deJefe())return deJefe();
  const P=mundo.simula&&typeof PELEA!=='undefined'?PELEA:null,r=P?.rival;let n=peleas++%2?'pelea2':'pelea';if(r&&(r.nivel-P.yo.nivel>=10||P.b?.presencia?.(r)>=.5))n='coloso';
  return hayArchivo('musica-'+n)&&!falta.has(n)?n:'pelea'
 }
 const deLucha=n=>n==='coloso'||n==='pelea'||n==='pelea2'||n==='jefe';
 const enPortada=()=>{const e=document.getElementById('partida');return !!e&&!e.hidden&&e.classList.contains('portada')};
 const P=.25;let animo=null,herido=false,late=0,pum=null;
 // El corazón, cuando a uno le queda poca vida: dos golpes por pulso de la pieza que suene, a su compás. Hecho con números; con armónicos, para que se oiga en un teléfono
 function corazon(){
  const n=ahora?.n;if(!herido||!(ahora?.v||BUCLE[n])){late=0;return}
  if(!pum){const q=audio.sampleRate,b=audio.createBuffer(1,q*.7,q),d=b.getChannelData(0);for(const [t0,f0,v] of [[0,58,1],[.27,50,.7]]){let f=0;for(let i=0;i<q*.36;i++){const t=i/q;f+=TAU*f0*(1+.7*Math.exp(-t*26))/q;d[(t0*q|0)+i]+=v*Math.tanh(1.5*(Math.sin(f)+.55*Math.sin(2*f)+.6*Math.sin(3*f)+.45*Math.sin(5*f)+.3*Math.sin(7*f))*Math.exp(-t*13))*Math.min(1,t/.005,(.36-t)/.05)*.8}}pum=b}
  const u=(ahora.v?ahora.v.compas:BUCLE[n][0])/4,o=ahora.v?ahora.v.origen:ahora.t,t=audio.currentTime;if(late<t)late=o+Math.ceil((t+.05-o)/u)*u;
  for(;late<t+.5;late+=u){const s=audio.createBufferSource(),g=audio.createGain();s.buffer=pum;g.gain.value=.8;s.connect(g);g.connect(sale);s.onended=()=>g.disconnect();s.start(late)}
 }
 function tic(){
  if(!audio||audio.state!=='running'||document.hidden||!abre())return;const t=audio.currentTime;aparta=Math.max(0,aparta-P);
  sale.gain.setTargetAtTime(si&&!muted?fuerte:0,t,.3);baja.gain.setTargetAtTime((dialogo.con?.5:1)*(aparta?.15:1)*(ahora?.v&&animo!=null?Math.max(.75,Math.min(1,animo+.1)):animo??1),t,aparta?.12:.8);if(!si||muted)return;ahora?.v?.pasa();corazon();
  const n=ahora?.n;
  if(mundo.pelea||mundo.simula){const j=deJefe(),q=viene||n;if(!q&&j&&PELEA.b.luchadores.some(l=>l.ko))return;if(!deLucha(q)||(j?q!==j:q==='jefe'))pone(dePelea(),.15);return}
  if(deLucha(n)||deLucha(viene)){corta(1.4);if(mobile)abiertas.delete('jefe');silencio=8;respira=true;return}
  if(enPortada()){if(!n&&!viene&&(silencio-=P)<=4.5)pone('portada',1);return}
  if(mundo.cine){if(n||viene)corta(2.5);silencio=4;return}
  const z=zona();
  if(n){if(!pega(n,z)){if((distinta+=P)>5){corta(5);silencio=3}}else distinta=0;return}
  if(!viene&&(silencio-=P)<=0){pone(respira&&hayArchivo('musica-despues')?'despues':elige(z));respira=false}
 }
 setInterval(tic,P*1000);
 // En la portada, el primer toque o tecla ya despierta el sonido
 for(const e of ['pointerdown','keydown'])addEventListener(e,()=>{if(enPortada())unlock()},{capture:true,once:true});
 // frase(true): al descubrir un lugar. frase(): que empiece ya la pieza de este sitio
 function frase(corta){if(!puede()||mundo.pelea)return false;if(corta){if(!hayArchivo('musica-lugar'))return false;remate('lugar')}else pone(elige(zona()));return true}
 document.addEventListener('visibilitychange',()=>{const a=ahora&&flujos.get(ahora.n)?.a;if(a&&!a.ended)document.hidden?a.pause():a.play().catch(()=>{})});
 // Cuánto aprieta la pelea (0 a 1): la música sube con ella. null: como siempre
 return {toca,frase,animo(k){animo=k==null?null:.8+.3*k;if(k==null)herido=false},
  // herido(true): poca vida, suena el corazón. Con una pieza por trozos: pide({momento,tambores}), sube(segundos) y rompe() en los cambios de fase
  herido(v){herido=!!v},pide(o){ahora?.v?.pide(o)},sube(seg){ahora?.v?.sube(seg)},rompe(){ahora?.v?.rompe()},get trozo(){return ahora?.v?.trozo||''},calla(seg=2.5){corta(seg)},
  // La música de un jefe: se abre antes de empezar, arranca desde el principio y se puede preguntar por qué segundo va
  prepara:n=>hayArchivo('musica-'+n)&&si&&!muted&&abre()?busca(n):Promise.resolve(null),pone(n){aparta=0;herido=false;if(si&&!muted&&abre()&&hayArchivo('musica-'+n))pone(n,.05)},get segundo(){if(!ahora)return -1;if(ahora.v)return ahora.v.segundo;const [a,z]=BUCLE[ahora.n]||[0,1e9],t=audio.currentTime-ahora.t;return t<z?t:a+(t-a)%(z-a)},
  victoria(){if(puede())remate('victoria')},get suena(){return ahora?.n||''},get frases(){return frases},
  get si(){return si},set si(v){si=v;guarda('musica',v?'1':'0');if(v)silencio=Math.min(silencio,2);else if(ahora)corta(.8)},
  get volumen(){return fuerte},set volumen(v){fuerte=clamp(+v||1,.3,1.8);guarda('musica-volumen',fuerte)}}
})();

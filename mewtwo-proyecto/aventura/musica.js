// Música de la aventura: piezas propias, hechas para el juego, que comparten un mismo tema (la-re-mi-fa#). Cada una vive en aventura/recursos/
// (musica-*.mp3): portada, bosque, niebla, altura, pelea, victoria y lugar (al descubrir un sitio). Entre pieza y pieza hay un buen rato de silencio,
// para que se oiga el bosque. En las escenas y dentro de la cueva se calla. Se quita, o se cambia su volumen, en Ajustes.
const musica=(()=>{
 const lee=(k,d)=>{try{return localStorage.getItem('aventura-'+k)??d}catch{return d}},guarda=(k,v)=>{try{localStorage.setItem('aventura-'+k,v)}catch{}};
 const VOL={portada:.5,bosque:.38,niebla:.46,altura:.36,pelea:.46,victoria:.5,lugar:.42},BUCLE={pelea:[10/3,170/3]},CORTAS=new Set(['victoria','lugar']);   // BUCLE: segundos en que empieza y acaba la vuelta
 let si=lee('musica','1')!=='0',fuerte=clamp(+lee('musica-volumen','1')||1,.3,1.8),sale=null,entra=null,baja=null,ahora=null,viene='',vez=0,silencio=5,distinta=0,ultima='',aparta=0,frases=0;
 const abiertas=new Map(),falta=new Set();
 function abre(){
  if(sale)return true;if(!audio||!master||!mezcla)return false;sale=audio.createGain();sale.gain.value=0;sale.connect(mezcla.limitador);baja=audio.createGain();baja.connect(sale);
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
 function corta(seg=2){vez++;viene='';if(!ahora)return;const {s,g}=ahora,t=audio.currentTime;ahora=null;g.gain.cancelScheduledValues(t);g.gain.setTargetAtTime(0,t,seg/3);try{s.stop(t+seg*1.6)}catch{}}
 function suelta(b,n,sube,donde){
  const s=audio.createBufferSource(),g=audio.createGain(),t=audio.currentTime;s.buffer=b;if(BUCLE[n]){s.loop=true;[s.loopStart,s.loopEnd]=BUCLE[n]}
  g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(VOL[n],t+sube);s.connect(g);g.connect(donde);s.start();s.onended=()=>{g.disconnect();if(ahora?.s===s){ahora=null;silencio=n==='portada'?14:35+Math.random()*45}};return {n,s,g}
 }
 async function pone(n,sube=2.5){
  if(falta.has(n))return;corta(sube<1?.5:2.5);const yo=++vez;viene=n;const b=await busca(n);if(yo!==vez)return;viene='';if(!b){falta.add(n);return}
  ultima=n;distinta=0;frases++;ahora=suelta(b,n,sube,baja)
 }
 // Una frase corta por encima de lo que suene, que mientras tanto se aparta
 async function remate(n){const b=await busca(n);if(!b)return;aparta=n==='lugar'?6:9;suelta(b,n,.02,sale)}
 const puede=()=>si&&!muted&&!!audio&&audio.state==='running'&&abre(),zona=()=>{const {media,alta}=paisaje.peso;return media>.5?'niebla':alta>.5?'altura':'bosque'};
 const enPortada=()=>{const e=document.getElementById('partida');return !!e&&!e.hidden&&e.classList.contains('portada')};
 const P=.25;let animo=null;
 function tic(){
  if(!audio||audio.state!=='running'||document.hidden||!abre())return;const t=audio.currentTime;aparta=Math.max(0,aparta-P);
  sale.gain.setTargetAtTime(si&&!muted?fuerte:0,t,.3);baja.gain.setTargetAtTime((dialogo.con?.5:1)*(aparta?.15:1)*(animo??1),t,aparta?.12:.8);if(!si||muted)return;
  const n=ahora?.n;
  if(mundo.pelea||mundo.simula){if(n!=='pelea'&&viene!=='pelea')pone('pelea',.15);return}
  if(n==='pelea'||viene==='pelea'){corta(1.4);silencio=14;return}
  if(enPortada()){if(!n&&!viene&&(silencio-=P)<=4.5)pone('portada',1);return}
  if(mundo.cine){if(n||viene)corta(2.5);silencio=4;return}
  if(espacio.cueva>.5){if(n||viene)corta(4);silencio=Math.max(silencio,6);return}
  const z=zona();
  if(n){if(n!=='portada'&&n!==z){if((distinta+=P)>5){corta(5);silencio=3}}else distinta=0;return}
  if(!viene&&(silencio-=P)<=0)pone(z===ultima&&z==='bosque'?'portada':z)
 }
 setInterval(tic,P*1000);
 // En la portada, el primer toque o tecla ya despierta el sonido
 for(const e of ['pointerdown','keydown'])addEventListener(e,()=>{if(enPortada())unlock()},{capture:true,once:true});
 // frase(true): al descubrir un lugar. frase(): que empiece ya la pieza de este sitio
 function frase(corta){if(!puede()||mundo.pelea)return false;if(corta){if(!hayArchivo('musica-lugar'))return false;remate('lugar')}else pone(zona());return true}
 // Cuánto aprieta la pelea (0 a 1): la música sube con ella. null: como siempre
 return {toca,frase,animo(k){animo=k==null?null:.62+.5*k},victoria(){if(puede())remate('victoria')},get suena(){return ahora?.n||''},get frases(){return frases},
  get si(){return si},set si(v){si=v;guarda('musica',v?'1':'0');if(v)silencio=Math.min(silencio,2);else if(ahora)corta(.8)},
  get volumen(){return fuerte},set volumen(v){fuerte=clamp(+v||1,.3,1.8);guarda('musica-volumen',fuerte)}}
})();

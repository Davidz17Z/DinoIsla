// Música de la aventura: muy poca y muy suave. Unas notas sueltas y un acorde de fondo cada mucho rato, con silencio en medio, para que se oiga el
// bosque. Cada altura del mapa tiene sus acordes. No hay archivos: se compone sola y nunca sale igual. Se quita en Ajustes → Música.
const musica=(()=>{
 let si=(()=>{try{return localStorage.getItem('aventura-musica')!=='0'}catch{return true}})(),sale=null,falta=16,frases=0;
 const f=n=>440*2**((n-69)/12);
 // acordes (graves) y las notas que se pueden tocar encima
 const LUGAR={baja:{acordes:[[50,57,64,66],[55,62,66,69],[47,54,62,66]],notas:[62,64,66,69,71,74,76,78]},media:{acordes:[[50,57,60,65],[46,53,62,65],[48,55,62,67]],notas:[62,65,67,69,72,74,77]},alta:{acordes:[[43,50,59,66],[50,57,64,69],[52,59,66,71]],notas:[66,67,71,74,76,78,81,83]}};
 function abre(){
  if(sale)return true;if(!audio||!master||!mezcla)return false;sale=audio.createGain();sale.gain.value=si?1:0;sale.connect(mezcla.limitador);
  // aire: dos retardos cruzados que se van apagando
  const a=audio.createDelay(1),b=audio.createDelay(1),r=audio.createGain(),l=audio.createBiquadFilter(),m=audio.createGain(),pa=audio.createStereoPanner?.()||audio.createGain(),pb=audio.createStereoPanner?.()||audio.createGain();a.delayTime.value=.43;b.delayTime.value=.61;r.gain.value=.42;m.gain.value=.4;l.type='lowpass';l.frequency.value=2100;if(pa.pan){pa.pan.value=-.6;pb.pan.value=.6}
  entra=audio.createGain();entra.connect(sale);entra.connect(a);a.connect(pa);a.connect(b);b.connect(pb);b.connect(l);l.connect(r);r.connect(a);pa.connect(m);pb.connect(m);m.connect(sale);return true
 }
 let entra=null;
 // una nota de cuerda golpeada con fieltro: los armónicos altos se apagan antes
 function toca(hz,v=.06,dura=3.5,lado=0,cuando=0){
  if(muted||!abre())return;const t=audio.currentTime+.01+cuando,g=audio.createGain(),p=audio.createStereoPanner?.()||audio.createGain();if(p.pan)p.pan.value=lado;g.connect(p);p.connect(entra);
  for(const [m,a,d] of [[1,1,1],[2.002,.34,.55],[3.006,.13,.3],[4.02,.05,.18]]){const o=audio.createOscillator(),e=audio.createGain();o.frequency.value=hz*m;e.gain.setValueAtTime(0,t);e.gain.linearRampToValueAtTime(v*a,t+.012);e.gain.exponentialRampToValueAtTime(1e-4,t+dura*d);o.connect(e);e.connect(g);o.start(t);o.stop(t+dura*d+.05);if(m===1)o.onended=()=>setTimeout(()=>p.disconnect(),100)}
 }
 function acorde(notas,v,dura){
  const t=audio.currentTime+.02,l=audio.createBiquadFilter(),g=audio.createGain();l.type='lowpass';l.frequency.setValueAtTime(240,t);l.frequency.linearRampToValueAtTime(900,t+dura*.45);l.frequency.linearRampToValueAtTime(260,t+dura);
  g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(v,t+dura*.4);g.gain.linearRampToValueAtTime(0,t+dura);l.connect(g);g.connect(entra);
  for(const n of notas)for(const d of [-4,5]){const o=audio.createOscillator();o.type='triangle';o.frequency.value=f(n);o.detune.value=d;o.connect(l);o.start(t);o.stop(t+dura+.05);if(d>0&&n===notas[0])o.onended=()=>g.disconnect()}
 }
 function frase(corta){
  if(!si||muted||!abre()||audio.state!=='running')return false;const {media,alta}=paisaje.peso,L=LUGAR[media>.5?'media':alta>.5?'alta':'baja'];let i=Math.random()*L.notas.length|0,t=corta?.1:2+Math.random()*1.5;
  if(!corta)acorde(L.acordes[frases%L.acordes.length],.028,12+Math.random()*4);frases++;
  for(let k=0,n=corta?3:3+Math.random()*4|0;k<n;k++){toca(f(L.notas[i]),(corta?.045:.05)*(.75+.4*Math.random()),4.5,(Math.random()-.5)*.7,t);if(Math.random()<.22)toca(f(L.notas[i]-12),.03,5,0,t+.02);i=clamp(i+[-2,-1,1,1,2,3][Math.random()*6|0],0,L.notas.length-1);t+=corta?.34:[.7,.7,1.05,1.4,2.1][Math.random()*5|0]}
  return true
 }
 function actualiza(dt){
  if(!si||dt>=1||mundo.cine||espacio.cueva>.5)return;falta-=dt;if(falta<=0)falta=frase()?38+Math.random()*52:4
 }
 return {actualiza,toca,frase,get frases(){return frases},get si(){return si},set si(v){si=v;try{localStorage.setItem('aventura-musica',v?'1':'0')}catch{}if(sale)sale.gain.setTargetAtTime(v?1:0,audio.currentTime,.3);if(v)falta=Math.min(falta,2)}}
})();

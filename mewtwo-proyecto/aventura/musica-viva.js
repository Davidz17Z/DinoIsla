// Una pieza partida en trozos que cambia con lo que pasa. Cada trozo da la vuelta solo y todos van al mismo compás: se pasa de uno a otro al empezar un
// compás, así que siempre cae a tiempo. Lo usa musica.js; quién decide qué toca es la pelea (combate/vista/jefe.js). Los trozos, su orden y su
// duración salen de modelado/musica/jefe.py. «de»: en qué compás de la pieza entera estaba (la fuerza de cada momento, «curva», va con esa cuenta).
const MUSICA_VIVA={
 jefe:{compas:10/3,margen:.5,
  trozos:[['tema',6,10],['ritmo',8,16],['peligro',10,24],['subida',8,34],['final',6,42],['tambores',2],['crece',1]],
  // Qué trozos suenan en cada momento, uno tras otro y vuelta a empezar. Siempre se entra por el primero, a todo
  momentos:{lucha:['tema','ritmo','subida'],fuerte:['subida','tema','ritmo'],peligro:['peligro'],final:['final','tema']}}
};
function musicaViva(D,buffer,salida){
 const T={},A=.4;{let c=0;for(const [n,k,de] of D.trozos){const a=c+D.margen,l=k*D.compas;T[n]={a,l,de:(de||0)*D.compas};c=a+l+D.margen}}
 let momento='lucha',puesto=0,ahora=null,luego=null,capa=null,tambores=0,crece=null,muerta=false;
 function suena(n,t,vol){
  const s=audio.createBufferSource(),g=audio.createGain(),{a,l}=T[n];s.buffer=buffer;s.loop=true;s.loopStart=a;s.loopEnd=a+l;
  g.gain.setValueAtTime(0,t-.03);g.gain.linearRampToValueAtTime(vol,t);s.connect(g);g.connect(salida);s.start(t-.03,a-.03);s.onended=()=>g.disconnect();return {n,s,g,t,l,vol}
 }
 const quita=(o,t,seg=.09)=>{if(!o)return;o.g.gain.cancelScheduledValues(t);o.g.gain.setTargetAtTime(0,t,seg);try{o.s.stop(t+seg*7)}catch{}};
 // Entra un trozo en el instante t: el que sonaba se apaga por debajo, y los tambores vuelven a empezar con él
 function entra(n,t){if(ahora)quita(ahora,t);if(capa)quita(capa,t,.03);capa=null;ahora=suena(n,t,1);if(tambores)capa=suena('tambores',t,tambores)}
 function pasa(){
  if(muerta)return;const t=audio.currentTime;
  if(crece){if(t>crece.fin+2)rompe();return}
  if(!ahora){entra(D.momentos[momento][0],t+.06);puesto=0;return}
  if(ahora.t>t+.02)return;   // el siguiente ya está puesto y aún no ha empezado
  const lista=D.momentos[momento],toca=lista.includes(ahora.n),fin=ahora.t+Math.max(1,Math.ceil((t+.08-ahora.t)/ahora.l))*ahora.l;
  if(!toca){const c=ahora.t+Math.ceil((t+.08-ahora.t)/D.compas)*D.compas;if(t-ahora.t>D.compas&&c-t<=A){puesto=0;entra(lista[0],c)}}
  else if(lista.length>1&&fin-t<=A){puesto=(lista.indexOf(ahora.n)+1)%lista.length;entra(lista[puesto],fin)}
  // los tambores entran en un compás par; después solo cambian de fuerza
  if(tambores&&!capa){const q=2*D.compas,c=ahora.t+Math.ceil((t+.08-ahora.t)/q)*q;if(c-t<=A)capa=suena('tambores',c,tambores)}
  else if(capa&&capa.vol!==tambores&&capa.t<t){capa.vol=tambores;if(tambores)capa.g.gain.setTargetAtTime(tambores,t,.3);else{quita(capa,t,.4);capa=null}}
 }
 // Un cambio de fase: lo que suena se aparta, un redoble crece durante «seg» y, con rompe(), entra de golpe lo siguiente
 function sube(seg){if(muerta||crece)return;const t=audio.currentTime+.03,{a,l}=T.crece,s=Math.min(seg,l),q=audio.createBufferSource(),g=audio.createGain();q.buffer=buffer;g.gain.value=1.35;q.connect(g);g.connect(salida);q.start(t,a+l-s,s);q.onended=()=>g.disconnect();if(ahora)ahora.g.gain.setTargetAtTime(.3,t,.25);if(capa){quita(capa,t,.2);capa=null}crece={fin:t+s,q,g}}
 function rompe(){if(!crece)return;crece.g.gain.setTargetAtTime(0,audio.currentTime,.02);crece=null;puesto=0;entra(D.momentos[momento][0],audio.currentTime+.04)}
 pasa();
 return {pasa,sube,rompe,
  pide({momento:m=momento,tambores:k=tambores}){if(D.momentos[m])momento=m;tambores=k},
  para(t){muerta=true;for(const o of [ahora,capa])if(o)try{o.s.stop(t)}catch{}if(crece)try{crece.q.stop(t)}catch{}},
  get trozo(){return crece?'crece':ahora?.n||''},get momento(){return momento},get origen(){return ahora?.t||0},compas:D.compas,
  get segundo(){const t=audio.currentTime;return ahora?T[ahora.n].de+((t-ahora.t)%ahora.l+ahora.l)%ahora.l:0}}
}

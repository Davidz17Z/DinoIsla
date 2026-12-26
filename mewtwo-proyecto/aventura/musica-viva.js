// Una pieza partida en trozos que cambia con lo que pasa. Cada trozo da la vuelta solo y está hecho a varias velocidades (con el mismo tono), una por
// archivo: musica-<pieza>-<trozo>-<velocidad>. Se pasa de un trozo a otro, y de una velocidad a otra, al empezar un compás y sin perder el sitio: así
// siempre cae a tiempo. No se le pone ningún sonido encima. Lo usa musica.js; quién decide qué toca y a qué velocidad es la pelea
// (combate/vista/jefe.js). Los trozos y sus velocidades salen de modelado/musica/jefe.py. «de»: en qué compás de la pieza entera estaba.
const MUSICA_VIVA={
 jefe:{compas:10/3,margen:.5,velocidad:[1,1.08,1.17,1.27],
  // nombre: [compases, de, velocidades que hay]
  trozos:{tema:[6,10,[0,1,2]],ritmo:[8,16,[0,1,2]],peligro:[10,24,[0,1,2]],subida:[8,34,[0,1,2]],final:[6,42,[1,2,3]]},
  // Qué trozos suenan en cada momento, uno tras otro y vuelta a empezar. Siempre se entra por el primero, a todo
  momentos:{lucha:['tema','ritmo','subida'],fuerte:['subida','tema','ritmo'],peligro:['peligro'],final:['final','tema']}},
 // Cuerdas y coro sin un pulso marcado: corre menos y las partes se funden más despacio (funde, segundos). «entra» suena una vez, al empezar, y acaba en
 // un silencio justo antes de que rompa el tema. cero: a qué segundo de la pieza entera empieza el primer compás
 cielo:{compas:10/3,cero:.867,margen:.5,funde:.35,entra:'llega',velocidad:[1,1.06,1.13,1.2],
  trozos:{llega:[2,2,[0]],tema:[7,4,[0,1,2]],ritmo:[5,12,[0,1,2]],peligro:[6,19,[0,1]],subida:[7,26,[0,1,2]],final:[6,33,[1,2,3]]},
  momentos:{lucha:['tema','ritmo','subida'],fuerte:['subida','tema','ritmo'],peligro:['peligro'],final:['final','tema']}}
};
// «abre(nombre)» da el sonido ya abierto. Solo se guardan los que hacen falta: el que suena, el que viene y los mismos a la velocidad de al lado
// «salta»: compases de la entrada que se pasan por alto
function musicaViva(pieza,abre,salida,salta=0){
 const D=MUSICA_VIVA[pieza],F=D.funde||.03,A=.42+F,K=mobile?4:6,hechos=new Map(),filtro=audio.createBiquadFilter(),cuerpo=audio.createGain();filtro.type='lowpass';filtro.frequency.value=20000;filtro.Q.value=.4;filtro.connect(cuerpo);cuerpo.connect(salida);
 let momento='lucha',ahora=null,nivel=0,meta=0,tNivel=-9,aparte=0,muerta=false;
 const vel=(n,k)=>{const v=D.trozos[n][2];return Math.max(v[0],Math.min(v[v.length-1],k))},clave=(n,k)=>pieza+'-'+n+'-'+vel(n,k);
 // El sonido, si ya está abierto; si no, se pide y estará dentro de un momento (mientras, lo que suena sigue dando vueltas)
 function ten(n,k){const c=clave(n,k);let q=hechos.get(c);hechos.delete(c);if(!q){q={b:null};q.p=abre(c).then(b=>q.b=b).catch(()=>null)}hechos.set(c,q);for(const x of [...hechos.keys()].slice(0,-K))if(x!==ahora?.c)hechos.delete(x);return q.b}
 function suena(n,k,t,desde=0,f=.03){   // desde: en qué compás del trozo entra
  const b=ten(n,k);if(!b)return null;const i=vel(n,k),v=D.velocidad[i],s=audio.createBufferSource(),g=audio.createGain(),compas=D.compas/v,l=D.trozos[n][0]*compas,a=D.margen,e=desde*compas;s.buffer=b;s.loop=true;s.loopStart=a;s.loopEnd=a+l;
  g.gain.setValueAtTime(0,t-f);g.gain.linearRampToValueAtTime(1,t);s.connect(g);g.connect(filtro);s.start(t-f,a+e-f);s.onended=()=>g.disconnect();return {n,i,v,c:clave(n,k),s,g,t,t0:t-e,l,compas}
 }
 const quita=(o,t,seg=.03)=>{if(!o)return;o.g.gain.cancelScheduledValues(t);o.g.gain.setTargetAtTime(0,t,seg);try{o.s.stop(t+seg*8)}catch{}};
 function entra(n,k,t,desde,seco){const lenta=ahora&&ahora.n!==D.entra&&!seco,o=suena(n,k,t,desde,lenta?F:.03);if(!o)return false;if(ahora)quita(ahora,t-(lenta?F*.6:.01),o.n===ahora.n?Math.max(.025,F/4):Math.max(.08,F/2.5));ahora=o;return true}
 const sigue=()=>{const l=D.momentos[momento],i=l.indexOf(ahora?.n);return l[(i+1)%l.length]};
 function pasa(){
  if(muerta)return;const t=audio.currentTime;
  if(aparte){if(t>aparte+2)rompe();return}
  if(!ahora){if(D.entra)ten(D.momentos[momento][0],nivel);if(entra(D.entra||D.momentos[momento][0],nivel,t+.06,salta)&&D.entra)ahora.t0=ahora.t-salta*ahora.compas;return}
  if(ahora.t>t+.02)return;   // el siguiente ya está puesto y aún no ha empezado
  // la velocidad va de una en una y aguanta al menos dos compases: así se nota como un empujón, no como un temblor
  if(meta!==nivel&&t-tNivel>2*ahora.compas){nivel+=Math.sign(meta-nivel);tNivel=t}
  const n=ahora.n,m=Math.ceil((t+.1-ahora.t0)/ahora.compas),c=ahora.t0+m*ahora.compas,k=D.trozos[n][0],toca=D.momentos[momento].includes(n);let q=n,desde=m%k;
  if(n===D.entra){if(!desde)q=D.momentos[momento][0]}
  else if(!toca){if(t-ahora.t>ahora.compas){q=D.momentos[momento][0];desde=0}}else if(!desde)q=sigue();
  ten(sigue(),nivel);ten(q,nivel);if(ahora&&!hechos.has(ahora.c))ten(n,ahora.i);
  if(c-t<=A&&(q!==n||vel(n,nivel)!==ahora.i))entra(q,nivel,c,desde)
 }
 // Un cambio de fase: lo que suena se aleja, como si se tapara, y con rompe() vuelve de golpe por la parte más fuerte
 function sube(seg){if(muerta||aparte)return;const t=audio.currentTime;aparte=t+seg;filtro.frequency.cancelScheduledValues(t);filtro.frequency.setTargetAtTime(420,t,.22);cuerpo.gain.cancelScheduledValues(t);cuerpo.gain.setTargetAtTime(.6,t,.3);ten(D.momentos[momento][0],nivel)}
 function rompe(){if(!aparte)return;aparte=0;const t=audio.currentTime;filtro.frequency.cancelScheduledValues(t);filtro.frequency.setTargetAtTime(20000,t+.03,.015);cuerpo.gain.cancelScheduledValues(t);cuerpo.gain.setTargetAtTime(1,t+.03,.02);nivel=meta;tNivel=t;entra(D.momentos[momento][0],nivel,t+.05,0,true)}
 pasa();
 return {pasa,sube,rompe,
  // ritmo: de 0 (en calma) a 3 (a lo que más)
  pide({momento:m=momento,ritmo=meta}){if(D.momentos[m]&&m!==momento){momento=m;if(!aparte)ten(D.momentos[m][0],nivel)}meta=Math.max(0,Math.min(D.velocidad.length-1,ritmo|0));if(aparte)ten(D.momentos[momento][0],meta)},
  para(t){muerta=true;if(ahora)try{ahora.s.stop(t)}catch{}hechos.clear()},
  get trozo(){return ahora?.n||''},get momento(){return momento},get velocidad(){return ahora?.v||1},
  get segundo(){const t=audio.currentTime;return ahora?(D.cero||0)+D.trozos[ahora.n][1]*D.compas+((t-ahora.t0)%ahora.l+ahora.l)%ahora.l*ahora.v:0}}
}

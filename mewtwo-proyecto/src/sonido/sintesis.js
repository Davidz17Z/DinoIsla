const library=new Map();
let master,noise,mezcla=null;   // mezcla: {limitador, eco}, para que una zona abierta ponga su propio eco (aventura/espacio.js)
function initMix(){
 if(!audio||master)return;
 master=audio.createGain();master.gain.value=.74;
 let limiter=audio.createDynamicsCompressor();limiter.threshold.value=-11;limiter.ratio.value=5;limiter.attack.value=.003;limiter.release.value=.145;
 master.connect(limiter);limiter.connect(audio.destination);mezcla={limitador:limiter,eco:null};
 try{const sr=audio.sampleRate,len=Math.floor(sr*1.5),ir=audio.createBuffer(2,len,sr);for(let c=0;c<2;c++){const d=ir.getChannelData(c);for(let i=0;i<len;i++){const t=i/sr;d[i]=(Math.random()*2-1)*Math.exp(-t*4.6)*(t<.006?t/.006:1)*.55}for(const [ms,g] of [[11,.7],[23,.5],[37,.42],[52,.3],[71,.22]]){const j=Math.floor(sr*(ms+(c?4:0))/1000);d[j]+=g*(c?-1:1)}}const verb=audio.createConvolver();verb.buffer=ir;const wet=audio.createGain();wet.gain.value=mobile?.2:.26;const tone_=audio.createBiquadFilter();tone_.type='highpass';tone_.frequency.value=160;master.connect(tone_);mezcla.eco=tone_;tone_.connect(verb);verb.connect(wet);wet.connect(limiter)}catch{}
 noise=audio.createBuffer(1,33075,22050);let samples=noise.getChannelData(0);for(let i=0;i<samples.length;i++)samples[i]=Math.random()*2-1
}
function soundSample(kind){
 if(library.has(kind))return library.get(kind);
 const hz=22050,b=audio.createBuffer(1,Math.floor(hz*1.45),hz),arr=b.getChannelData(0);
 function layer(offset,duration,freq,end,level,noiseAmount,decay,attack=.003){
  let z=0,phase=0,filter=0;
  for(let j=0;j<duration*hz;j++){
   let t=j/hz,p=t/duration,f=end+(freq-end)*(1-p)**3;
   phase+=Math.PI*2*f/hz;
   filter+=(Math.random()*2-1-filter)*Math.min(.93,f*6.28/hz);
   z+=(filter-z)*Math.min(.6,f*1.6/hz);
   let body=Math.sin(phase)+.16*Math.sin(phase*2.017);
   let env=Math.min(1,t/attack)*Math.exp(-decay*p)*Math.min(1,(1-p)*9);
   arr[Math.floor(offset*hz)+j]+=env*level*(body*(1-noiseAmount)+(filter-z)*noiseAmount*2)
  }
 }
 // Voces de energía. Se sintetiza cada muestra una sola vez y se reutiliza el búfer.
 if(kind==='lunaSale'){
  layer(0,.26,128,42,.31,.19,4,.006);layer(0,.39,3700,420,.17,.97,3,.019);
  layer(.008,.35,360,910,.15,.08,3,.026);
  for(const [i,f] of [523.25,783.99,1046.5,1567.98].entries())layer(.026*i,.78,f*1.028,f,.071,.012,4,.008)
 }else if(kind==='lunaCae'){
  layer(0,.087,4700,690,.28,.89,5,.001);layer(.005,.5,218,48,.46,.21,5,.004);
  layer(.02,.64,1100,95,.38,.99,3,.019);
  for(const [i,f] of [1568,1174.66,783.99,587.33].entries())layer(.04+i*.048,.89,f*1.014,f,.086,.04,4.8,.007)
 }else if(kind==='psiSale'){
  layer(0,.34,196,784,.19,.09,2,.024);layer(.02,.49,2900,525,.21,.94,2,.019);
  for(const f of [291,297,441])layer(.04,.65,f*2,f,.092,.07,2.6,.03)
 }else if(kind==='psiContacto'){
  layer(0,.22,260,96,.26,.38,4,.006);layer(.008,.28,2180,720,.14,.96,3,.026);
  for(const f of [293.66,440,446])layer(.006,.56,f*1.05,f,.115,.034,2.1,.03)
 }else if(kind==='brilloAbre'){
  layer(0,.61,204,49,.39,.19,4,.009);layer(.008,.67,3850,290,.29,.95,3,.016);
  for(const [i,f] of [523.25,659.26,783.99,987.77,1318.51,1567.98,2093].entries())layer(.034*i,.91,f*1.004,f,.077,.012,3.7,.009)
 }else if(kind==='brilloCae'){
  layer(.0,.34,420,88,.34,.47,4,.003);layer(.005,.37,3260,341,.21,.98,3,.007);
  layer(.03,.51,1318,1310,.074,.04,4);layer(.072,.65,988,981,.082,.06,4)
 }else if(kind==='step'||kind==='land'){
  const hard=kind==='land'?1.42:.84;
  layer(0,.12,920,178,.37*hard,.97,6);layer(.01,.16,142,49,.32*hard,.45,6);
  layer(.033,.09,2800,1070,.084,.95,5);layer(.049,.19,733,715,.043,.17,8);
  if(kind==='land')layer(.025,.41,105,33,.41,.23,5)
 }else if(kind==='stepS'){
  // Pasito de Charmander: toque corto y agudo con el roce de las garritas.
  layer(0,.055,1900,560,.17,.95,7,.001);layer(.003,.075,330,150,.12,.4,7);
  layer(.001,.022,4600,3200,.045,1,6,.001);layer(.024,.04,3900,2600,.022,1,6,.001)
 }else if(kind==='zarpa'){
  // Arañazo: tres raspados rápidos de ruido agudo, sin resonancias metálicas
  for(let i=0;i<3;i++)layer(i*.034,.075,5200-i*600,1900,.2-.04*i,1,5,.002);
  layer(0,.09,260,120,.1,.5,6)
 }else if(kind==='chomp'){
  // Mordisco: dos chasquidos secos de dientes y un golpe corto y blando
  layer(0,.03,2600,1400,.2,.9,6,.001);layer(.05,.035,2300,1200,.26,.9,6,.001);
  layer(.05,.12,190,85,.3,.4,6)
 }else if(kind==='golpeS'){
  // Golpe de Charmander: sordo, de cuerpo pequeño, sin campanas
  layer(0,.07,1300,300,.22,.95,6,.001);layer(0,.16,170,60,.38,.35,6)
 }else if(kind==='stepH'){
  // Pisada de Mewtwo blindado: golpe grave y el choque metálico de la armadura.
  layer(0,.24,118,36,.56,.32,5);layer(0,.13,760,150,.33,.96,6);
  for(let f of [520,870,1340,2150])layer(.008,.34,f,f*.988,.032,.05,7);
  layer(.03,.1,2700,950,.07,.95,5)
 }else if(['jab','cross','upper','kick','tail','wall'].includes(kind)){
  let power={jab:.73,cross:.85,upper:1,kick:1.12,tail:.93,wall:1.2}[kind];
  layer(0,.081,3700,570,.34,.97,6,.001);
  layer(.003,.103,462,93,.43,.86,5);
  layer(.006,.224,151/power,42,.54*power,.22,5);
  layer(.017,.24,1290,182,.24,1,4);
  if(kind==='tail')layer(.024,.19,2300,320,.25,.93,4);
  if(kind==='wall'){layer(.03,.47,93,38,.52,.33,4);for(let f of [375,663,904,1613])layer(.014,.43,f,f*.984,.052,.13,6)}
 }else if(kind==='ray'){
  for(let i=0;i<4;i++)layer(i*.008,.63,890+i*37,116+i*4,.087,.18,1.8,.028);
  layer(.008,.69,3600,490,.31,.99,1.5,.047);layer(.04,.69,99,58,.24,.22,1.9);
  for(let i=0;i<9;i++)layer(.053*i,.073,3820,1500,.104,1,4)
 }else if(kind==='launch'||kind==='wave'){
  layer(0,.54,157,31,.55,.15,4);layer(0,.72,2430,125,.49,1,3,.014);
  layer(.02,.48,490,58,.15,.43,3);
  if(kind==='wave'){layer(.046,1.08,84,28,.53,.24,4);layer(.12,.93,1250,89,.51,1,4);layer(.076,.95,330,110,.094,.31,4)}
 }else if(kind==='whoosh'){
  layer(0,.26,520,140,.2,1,2.4,.05);layer(.02,.2,180,70,.16,.6,3,.02)
 }else if(kind==='charge'){
  for(let i=0;i<3;i++)layer(0,.47,83+i*2,320+i*7,.109,.08,1.37,.142);
  layer(0,.39,250,2450,.142,1,.65,.24)
 }else{
  layer(0,.239,340,1720,.255,1,1.6,.103);layer(.048,.17,950,162,.034,.71,2,.048)
 }
 for(let i=1024;i<arr.length;i++)arr[i]=Math.tanh(arr[i]+.158*arr[i-1024]+(i>1893?.083*arr[i-1893]:0));
 library.set(kind,b);return b
}
function play(kind,volume=1,rate=1,at=null){
 if(!audio||muted)return;
 initMix();let o=audio.createBufferSource(),g=audio.createGain();o.buffer=soundSample(kind);
 o.playbackRate.value=rate*(.958+.084*Math.random());g.gain.value=volume;o.connect(g);
 if(at&&audio.createStereoPanner){const v=at.clone().project(cam),p=audio.createStereoPanner();p.pan.value=clamp(v.x*.8,-.85,.85);g.gain.value=volume/(1+.035*at.distanceTo(cam.position));g.connect(p);p.connect(master)}else g.connect(master);o.start()
}
const loops={};
function loopSample(kind){
 const sr=22050,L=sr*2,N=2205,b=audio.createBuffer(1,L,sr),out=b.getChannelData(0),raw=new Float32Array(L+N);let f1=0,f2=0,f3=0;
 for(let i=0;i<L+N;i++){const t=i/sr,n=Math.random()*2-1;f1+=(n-f1)*.09;f2+=(f1-f2)*.09;f3+=(n-f3)*.5;
  if(kind.startsWith('fire'))raw[i]=((f1-f2)*2.7+f3*.158+f2*1.71)*(.82+.13*Math.sin(TAU*6*t)+.08*Math.sin(TAU*12.5*t))+(n>.996?.28:0);else if(kind==='beam')raw[i]=.3*Math.sin(TAU*110*t)*(1+.35*Math.sin(TAU*7*t))+.18*Math.sin(TAU*221*t+.6*Math.sin(TAU*3*t))+.09*Math.sin(TAU*663*t)*(1+Math.sin(TAU*13*t))+.22*(f3-f1)*(1+.6*Math.sin(TAU*11*t));
  else if(kind==='aura')raw[i]=.62*(f1-f2)*(1+.45*Math.sin(TAU*2.4*t))+.16*Math.sin(TAU*55*t+.5*Math.sin(TAU*1.2*t))+.08*Math.sin(TAU*110*t)+.06*Math.sin(TAU*331*t)*(1+Math.sin(TAU*5*t))+(n>.994?.22*n:0);
  else if(kind==='hover')raw[i]=.55*(f1-f2)*(1+.4*Math.sin(TAU*1.5*t))+.12*Math.sin(TAU*146*t+.4*Math.sin(TAU*2*t))+.07*Math.sin(TAU*219*t);
  else raw[i]=.5*f2+.05*Math.sin(TAU*50*t)+.025*Math.sin(TAU*100*t)+.015*Math.sin(TAU*1450*t)*(1+Math.sin(TAU*.5*t))}
 for(let i=0;i<L;i++)out[i]=i<N?raw[i]*(i/N)+raw[L+i]*(1-i/N):raw[i];return b
}
function loopSound(kind,level,rate=1){
 if(!audio||!master)return;let l=loops[kind];
 if(!l){if(level<.002)return;const s=audio.createBufferSource(),g=audio.createGain();s.buffer=loopSample(kind);s.loop=true;g.gain.value=0;s.connect(g);g.connect(master);s.start();l=loops[kind]={s,g,v:0,r:1}}
 if(Math.abs(l.v-level)>.004){l.g.gain.setTargetAtTime(level,audio.currentTime,level>l.v?.03:.09);l.v=level}
 if(Math.abs(l.r-rate)>.01){l.s.playbackRate.setTargetAtTime(rate,audio.currentTime,.12);l.r=rate}
}

// Voz de Mewtwo (sintetizada): pulsos glotales con temblor natural + aliento, filtrados por los formantes
// de una voz grave. Esfuerzos cortos en los golpes, gritos en los especiales y un gruñido al cargar.
// Si llega una grabación real de su voz se puede cambiar por clips, como la de Charmander.
const MEW_VOZ={
 hm:{dur:.22,f0:[108,92],vowel:[[520,90],[980,110],[2350,160]],breath:.55,level:.5},
 ha:{dur:.3,f0:[128,96],vowel:[[680,90],[1100,110],[2450,170]],breath:.38,level:.6},
 hah:{dur:.42,f0:[140,104],vowel:[[700,90],[1150,120],[2500,170]],breath:.3,level:.65},
 grito:{dur:.78,f0:[118,152,104],vowel:[[720,95],[1180,120],[2550,180]],breath:.22,level:.62},
 carga:{dur:1.05,f0:[78,104,96],vowel:[[480,90],[900,110],[2300,160]],breath:.4,level:.55,rough:1}
};
function mewVoiceSample(kind){
 const key='mew:'+kind;if(library.has(key))return library.get(key);
 const v=MEW_VOZ[kind],sr=22050,n=Math.floor(sr*(v.dur+.25)),b=audio.createBuffer(1,n,sr),out=b.getChannelData(0);
 const res=v.vowel.map(([f,bw])=>{const r=Math.exp(-Math.PI*bw/sr);return {a1:-2*r*Math.cos(TAU*f/sr),a2:r*r,g:1-r,y1:0,y2:0}});
 let ph=0,jit=0,br=0,peak=0;
 for(let i=0;i<n;i++){
  const t=i/sr,p=Math.min(1,t/v.dur),k=v.f0,seg=p*(k.length-1),j=Math.min(k.length-2,Math.floor(seg));
  jit+=((Math.random()*2-1)*.02-jit)*.002;
  const f0=(k[j]+(k[j+1]-k[j])*(seg-j))*(1+jit+.012*Math.sin(TAU*5.3*t));
  ph=(ph+f0/sr)%1;
  const glot=ph<.42?Math.sin(Math.PI*ph/.42)**2:0,noise=Math.random()*2-1;br+=(noise-br)*.35;
  const env=Math.min(1,t/.025)*Math.pow(Math.max(0,1-p),.55)*(p<1?1:0)*(v.rough?1-.35*(.5+.5*Math.sin(TAU*31*t)):1);
  const src=(glot-.3)*(1-v.breath)+br*v.breath*1.6;
  let s=0;for(const q of res){const y=q.g*src-q.a1*q.y1-q.a2*q.y2;q.y2=q.y1;q.y1=y;s+=y}
  out[i]=s*env;peak=Math.max(peak,Math.abs(out[i]))
 }
 const gain=v.level/Math.max(1e-4,peak);for(let i=0;i<n;i++)out[i]*=gain;
 library.set(key,b);return b
}
let mewVoiceAt=-1;
function mewVoz(kind,volume=.5,chance=1){
 if(!audio||muted||Math.random()>chance)return;
 const now=audio.currentTime;if(now-mewVoiceAt<.4)return;mewVoiceAt=now;
 initMix();const buf=mewVoiceSample(kind),rate=.96+.07*Math.random();
 // voz principal y una capa una octava más grave, muy baja, que le da el tono telepático
 for(const [r,g] of [[rate,volume],[rate*.5,volume*.2]]){
  const o=audio.createBufferSource(),gn=audio.createGain();o.buffer=buf;o.playbackRate.value=r;gn.gain.value=g;o.connect(gn);gn.connect(master);o.start()
 }
}

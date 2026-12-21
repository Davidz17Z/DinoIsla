// Voz de Charmander: frases recortadas de una grabación (recursos/sonidos/charmander-voz.mp3).
// Cada frase lleva su envolvente cada 25 ms ('a' silencio … 'z' máximo) para mover la boca al hablar.
const voz=(()=>{
 const CLIPS={
  saludo1:[0.26,1.1,'anwyzxyyyzyxwprryyxxyxxxvuvwwtxxwxxwxwvtrige'],
  saludo2:[14.92,1.36,'qwvyyxxyzyxyxywsuvuyyzzyyyyyyvqrryxyyyyxxyxwvuqqpnaaaa'],
  saludo3:[20.83,1.57,'yyyyyzyyyysqsttzyyyyxxxxvpqqomwxxxxxxxxyxxxxxxxxxwxwvwvqpiaaaa'],
  corto1:[1.46,0.82,'apyzzyyyyyyyyyyxyxyxwwwvwvusnlha'],
  corto2:[10.86,0.84,'mwyyyzyyyyzzzyyyyyyzxwutrqpnmmiec'],
  corto3:[11.71,0.84,'swyzzyyyzyyyzyyyyyyxxxwwuqnmlkjgc'],
  fuerte:[12.55,0.97,'pxyzyyyyyzzzzzzzyyzyyyzxxwwwwwwvrnlcaa'],
  curioso:[3.66,1.39,'atxyyxyyyyyyxyyyyywpqsqrzyxxxxxxxxxxxxwwwwvwwvvvutqmeaa'],
  carga:[6.41,2.74,'bswwyyyxyyzyyyxyyyyyyyyzyyyxyyzzzzzzzzzzzzyxvqrtvuzzyyyyyyzzzvpqrvzyyyyyyyxyyzxyyyyyzyzzzzyyyyyxxwxxxwwvurlaa'],
  ataque:[6.41,1.11,'bswwyyyxyyzyyyxyyyyyyyyzyyyxyyzzzzzzzzzzzzyx'],
  jugueton:[17.29,1.37,'wyzyyyyyyyyywwvtrppomkkkwyzyyyyyyyyxyyxxwvwvwwuqlmliif'],
  suspiro:[18.67,1.05,'wzzyyyyyyyyostyyyxyyyxxxyyyxxxxwwwvurmcaaa']
 };
 let buffer=null,decoding=false,current=null,lastEnd=-99,last='';
 function prepare(){
  if(buffer||decoding||!audio)return;
  decoding=true;
  try{
   const bytes=Uint8Array.from(atob('__VOZ_CHARMANDER__'),c=>c.charCodeAt(0));
   const p=audio.decodeAudioData(bytes.buffer,b=>{buffer=b},()=>{decoding=false});
   if(p&&p.catch)p.catch(()=>{decoding=false})
  }catch{decoding=false}
 }
 function stop(fade=.08){
  if(!current||!audio)return;
  const now=audio.currentTime,g=current.g.gain;
  if(now<current.end){g.cancelScheduledValues(now);g.setValueAtTime(g.value,now);g.linearRampToValueAtTime(0,now+fade);try{current.src.stop(now+fade+.02)}catch{}current.end=now+fade;lastEnd=current.end}
 }
 // prio: 0 ambiente, 1 ataques, 2 recarga, 3 saludo. Una voz a la vez: la nueva solo entra si pesa más.
 function say(names,{vol=.62,prio=1,chance=1,delay=0,rest=.35,tag=''}={}){
  if(!audio||muted)return false;
  if(!buffer){prepare();return false}
  if(Math.random()>chance)return false;
  const now=audio.currentTime;
  if(current&&now<current.end){if(prio<=current.prio)return false;stop(.07)}
  else if(now<lastEnd+(prio>=2?0:rest))return false;
  let list=[].concat(names);if(list.length>1)list=list.filter(n=>n!==last);
  const name=list[Math.floor(Math.random()*list.length)],[t0,d,env]=CLIPS[name];
  const rate=1+(Math.random()-.5)*.055,at=now+delay,end=at+d/rate;
  const src=audio.createBufferSource(),g=audio.createGain();
  src.buffer=buffer;src.playbackRate.value=rate;
  g.gain.setValueAtTime(0,at);g.gain.linearRampToValueAtTime(vol,at+.012);g.gain.setValueAtTime(vol,end-.07);g.gain.linearRampToValueAtTime(0,end);
  src.connect(g);g.connect(master);src.start(at,t0,d+.02);
  current={src,g,start:at,end,rate,env,prio,tag};lastEnd=end;last=name;return true
 }
 // Apertura de la boca (0..1) según la frase que suena
 function level(){
  if(!current||!audio)return 0;
  const k=Math.floor((audio.currentTime-current.start)*current.rate/.025);
  if(k<0||k>=current.env.length||audio.currentTime>current.end)return 0;
  return (current.env.charCodeAt(k)-97)/25
 }
 const busy=()=>!!(current&&audio&&audio.currentTime<current.end);
 // Qué dice en cada ataque: no siempre, y cerca del momento del golpe
 function ataque(id,a){
  const golpe=a.hit*a.dur*.8;
  if(id==='jab'||id==='cross')say(['corto1','corto2','corto3'],{chance:.3,delay:golpe*.6,rest:.6});
  else if(id==='upper')say(['corto3','fuerte'],{chance:.55,delay:golpe*.5});
  else if(id==='kick')say(['corto2','fuerte'],{chance:.5,delay:golpe*.5});
  else if(id==='tail')say('fuerte',{chance:.75,delay:golpe*.4,vol:.68});
  else if(id==='ray')say('ataque',{prio:2,vol:.66,delay:.05,tag:'rayo'});
  else if(id==='wave')say(['curioso','jugueton'],{chance:.8,delay:.08,vol:.64})
 }
 // Frase suelta para otro Charmander (el rival): no corta la voz del jugador; out = nodo de salida (panorama)
 function free(names,{vol=.55,chance=1,out=null,rate=1}={}){
  if(!audio||muted||!buffer||Math.random()>chance){if(!buffer)prepare();return false}
  const list=[].concat(names),name=list[Math.floor(Math.random()*list.length)],[t0,d]=CLIPS[name];
  const r=rate*(1+(Math.random()-.5)*.05),now=audio.currentTime,end=now+d/r,src=audio.createBufferSource(),g=audio.createGain();
  src.buffer=buffer;src.playbackRate.value=r;g.gain.setValueAtTime(0,now);g.gain.linearRampToValueAtTime(vol,now+.012);g.gain.setValueAtTime(vol,end-.07);g.gain.linearRampToValueAtTime(0,end);
  src.connect(g);g.connect(out||master);src.start(now,t0,d+.02);return true
 }
 return {prepare,say,stop,level,busy,ataque,free,current:()=>current}
})();

// Sonidos de los menús y los diálogos, hechos con notas (sin archivos). Van en su propia salida: en pausa, el sonido del juego se para y el
// de los menús no. Con «Sonido: No» tampoco suenan. Uso: SONIDOS.toca('elige').
const SONIDOS=(()=>{
 let ac=null,sale=null,ruido=null,ultimo={},siesta=0;
 const NOTAS=[587.33,659.25,739.99,880,987.77,1174.66,1318.51,1479.98,1760];   // re mayor pentatónica: cualquier orden suena bien
 function abre(){
  if(ac){if(ac.state==='suspended')ac.resume().catch(()=>{});return true}
  try{ac=new AudioContext()}catch{return false}
  sale=ac.createGain();sale.gain.value=.85*GUI.cfg.vol;sale.connect(ac.destination);
  // Un eco corto y suave les da aire
  const eco=ac.createDelay(.5),vuelve=ac.createGain(),moja=ac.createGain(),filtro=ac.createBiquadFilter();eco.delayTime.value=.115;vuelve.gain.value=.34;moja.gain.value=.26;filtro.type='lowpass';filtro.frequency.value=2600;
  sale.connect(eco);eco.connect(filtro);filtro.connect(vuelve);vuelve.connect(eco);filtro.connect(moja);moja.connect(ac.destination);
  ruido=ac.createBuffer(1,ac.sampleRate*.6|0,ac.sampleRate);const d=ruido.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;return true
 }
 // Una lámina golpeada, como una kalimba: la nota y un armónico alto que se apaga enseguida
 function nota(f,v=.1,dura=.5,cuando=0,brillo=.22){
  const t=ac.currentTime+cuando+.004;for(const [m,g,d] of [[1,1,dura],[3.01,brillo,dura*.32],[5.4,brillo*.3,dura*.14]]){
   const o=ac.createOscillator(),a=ac.createGain();o.frequency.value=f*m;a.gain.setValueAtTime(0,t);a.gain.linearRampToValueAtTime(v*g,t+.004);a.gain.exponentialRampToValueAtTime(1e-4,t+d);o.connect(a);a.connect(sale);o.start(t);o.stop(t+d+.02)}
 }
 function aire(de,a,v,dura){   // un soplo que pasa
  const t=ac.currentTime,s=ac.createBufferSource(),f=ac.createBiquadFilter(),g=ac.createGain();s.buffer=ruido;s.loop=true;f.type='bandpass';f.Q.value=.9;f.frequency.setValueAtTime(de,t);f.frequency.exponentialRampToValueAtTime(a,t+dura);
  g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(v,t+dura*.4);g.gain.linearRampToValueAtTime(0,t+dura);s.connect(f);f.connect(g);g.connect(sale);s.start(t);s.stop(t+dura+.02)
 }
 const HACE={
  mueve:k=>nota(NOTAS[Math.min(k|0,NOTAS.length-1)],.05,.16,0,.12),             // pasar por una lista: sube con cada opción
  elige:()=>{nota(NOTAS[3],.1,.42);nota(NOTAS[5],.085,.6,.06)},
  vuelve:()=>{nota(NOTAS[3],.08,.3);nota(NOTAS[1],.075,.42,.06)},
  abre:()=>{aire(320,1500,.11,.32);nota(NOTAS[0]/2,.11,.7,.03,.1);nota(NOTAS[3]/2,.08,.8,.1,.12)},
  cierra:()=>{aire(1400,300,.09,.26);nota(NOTAS[3]/2,.07,.35,0,.1);nota(NOTAS[0]/2,.09,.5,.06,.08)},
  marca:()=>nota(NOTAS[5],.07,.2,0,.3),                                         // cambiar un ajuste
  mal:()=>{nota(196,.12,.22,0,.05);nota(185,.12,.32,.09,.05)},
  guarda:()=>[4,6,8].forEach((n,i)=>nota(NOTAS[n],.032,.5,i*.055,.1)),
  cerca:()=>nota(NOTAS[4],.045,.35,0,.1),                                       // hay alguien con quien hablar
  empieza:()=>{aire(240,2400,.15,.55);[0,3,5,7].forEach((n,i)=>nota(NOTAS[n],.09,1.3-i*.1,i*.085,.16))},
  categoria:()=>{nota(NOTAS[2],.06,.24,0,.1);nota(NOTAS[4],.05,.3,.04,.1)},           // cambiar de capítulo
  confirma:()=>{nota(NOTAS[0],.09,.5,0,.12);nota(NOTAS[3],.08,.7,.05,.12);nota(NOTAS[5],.05,.9,.1,.1)},
  descubre:()=>{aire(500,2600,.06,.9);[0,2,4,7].forEach((n,i)=>nota(NOTAS[n]/2,.075,1.6,.12*i,.14));nota(NOTAS[7],.03,2,.5,.08)},   // un lugar nuevo
  recibe:()=>{nota(NOTAS[5],.06,.7,0,.1);nota(NOTAS[7],.05,.9,.09,.1)},                    // una nota nueva en el diario o la Pokédex
  completa:()=>{[0,3,5,8].forEach((n,i)=>nota(NOTAS[n],.07,1.2,i*.075,.14));aire(300,1800,.05,.7)},
  aviso:()=>{nota(NOTAS[3]/2,.09,.25,0,.05);nota(NOTAS[3]/2,.09,.4,.14,.05)},
  poder:()=>{aire(700,3000,.05,.2);nota(NOTAS[4],.05,.35,.02,.2)},                          // abrir los poderes
  habla:f=>nota(f,.032,.07,0,.05)                                               // letras de un diálogo
 };
 function toca(que,dato){
  if(muted||!GUI.cfg.vol||document.hidden||!HACE[que])return;const t=performance.now();if(t-(ultimo[que]??-1e9)<(que==='habla'?42:30))return;ultimo[que]=t;if(abre()){HACE[que](dato);clearTimeout(siesta);siesta=setTimeout(()=>ac.suspend().catch(()=>{}),4500)}   // sin nada que sonar, su salida se apaga: encendida gasta procesador todo el rato
 }
 // Cada uno habla con su tono: sale de su nombre, así que siempre es el mismo
 const voz=n=>{let h=7;for(const c of n||'')h=(h*31+c.charCodeAt(0))%997;return 190+h%14*22};
 GUI.alCambiar(k=>{if(k==='vol'&&sale)sale.gain.value=.85*GUI.cfg.vol});
 return {toca,voz}
})();

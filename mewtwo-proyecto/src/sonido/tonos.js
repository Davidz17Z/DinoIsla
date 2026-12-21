let audio=null,muted=false;
function unlock(){if(!audio)try{audio=new AudioContext()}catch{}initMix();if(audio?.state==='suspended')audio.resume().catch(()=>{});if(audio&&!library.has('step'))setTimeout(()=>['step','stepS','stepH','land','swish','wall','zarpa','chomp','golpeS'].forEach(soundSample),0);voz.prepare();aura.prepare()}
function tone(start,end,duration,amp=.12,type='sine',delay=0){
 if(!audio||muted)return;const t=audio.currentTime+delay,g=audio.createGain(),o=audio.createOscillator();
 o.type=type;o.frequency.setValueAtTime(start,t);o.frequency.exponentialRampToValueAtTime(end,t+duration);
 g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(amp,t+.017);g.gain.exponentialRampToValueAtTime(.0001,t+duration);
 o.connect(g);g.connect(master);o.start(t);o.stop(t+duration+.01)
}
function hiss(seconds,f0,f1,gain=.23){
 if(!audio||muted)return;let t=audio.currentTime,b=noise;
 let s=audio.createBufferSource(),f=audio.createBiquadFilter(),g=audio.createGain();s.buffer=b;f.type='bandpass';f.frequency.setValueAtTime(f0,t);f.frequency.exponentialRampToValueAtTime(f1,t+seconds);f.Q.value=.8;
 g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(gain,t+seconds*.13);g.gain.exponentialRampToValueAtTime(.0001,t+seconds);s.connect(f);f.connect(g);g.connect(master);s.start(t,Math.random()*.27,seconds)
}

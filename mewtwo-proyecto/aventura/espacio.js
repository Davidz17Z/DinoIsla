// El sonido del lugar. Cada cosa suena desde donde está: a un lado o al otro, más apagada cuanto más lejos, tapada si hay una loma en medio y con
// el eco del sitio (bosque o cueva). El viento, las hojas, el agua, los pasos y un pájaro son grabaciones (aventura/recursos/); lo demás, y también
// eso si falta el archivo, se sintetiza aquí. Todo se prepara poco a poco, para no dar tirones.
// Tres clases: fondos (viento y hojas, que siguen la misma racha que mueve los árboles), fuentes fijas (cascadas, arroyo, hongos, grillos) y
// sueltos (pájaros, búho, ranas, gotas, crujidos) que salen de un punto al azar alrededor. Uso: espacio.suena('cruje',{x,y,z,vol}).
const espacio=(()=>{
 const HZ=22050,{altura,dAgua}=terreno,{sin,cos,exp,random}=Math,rnd=(a=0,b=1)=>a+(b-a)*random(),uno=l=>l[random()*l.length|0];
 const lee=(k,d)=>{try{return localStorage.getItem('aventura-'+k)??d}catch{return d}},guarda=(k,v)=>{try{localStorage.setItem('aventura-'+k,v)}catch{}};
 let cascos=lee('cascos','0')==='1',vibra=lee('vibra','1')==='1';

 // ================= los sonidos =================
 const lienzo=s=>new Float32Array(Math.ceil(s*HZ));
 // nota que resbala de f0 a f1: con armónicos (arm) y temblor (vib Hz, prof)
 function silbo(o,t0,dura,f0,f1,amp,{arm=.12,vib=0,prof=0,sube=.18,curva=1,aire=0}={}){
  const n=dura*HZ|0,i0=t0*HZ|0;let ph=0;for(let i=0;i<n&&i0+i<o.length;i++){
   const u=i/n,f=(f0+(f1-f0)*u**curva)*(1+prof*sin(TAU*vib*i/HZ));ph+=TAU*f/HZ;const e=Math.min(1,u/sube)*Math.min(1,(1-u)/.35);
   o[i0+i]+=amp*e*e*(sin(ph)+arm*sin(2*ph)+arm*.4*sin(3*ph)+aire*(random()*2-1))
  }
 }
 // una burbuja: seno que sube un poco y se apaga. Con «vuelta», lo que se sale por el final entra por el principio (para bucles)
 function burbuja(o,t0,f,amp,cae,sube=.12,vuelta=false){
  const n=Math.min(o.length,6.5/cae*HZ|0),i0=t0*HZ|0;let ph=0;for(let i=0;i<n;i++){const t=i/HZ,k=i0+i;if(k>=o.length&&!vuelta)break;ph+=TAU*f*(1+sube*t*cae)/HZ;o[k%o.length]+=amp*Math.min(1,i/(f<200?90:14))*exp(-t*cae)*sin(ph)}
 }
 // ruido entre dos frecuencias, con su forma en el tiempo: env(u)
 function soplo(o,t0,dura,grave,agudo,amp,env=u=>sin(PI*u)){
  const a=1-exp(-TAU*agudo/HZ),b=1-exp(-TAU*grave/HZ),n=dura*HZ|0,i0=t0*HZ|0;let x=0,x2=0,y=0;for(let i=0;i<n&&i0+i<o.length;i++){x+=(random()*2-1-x)*a;x2+=(x-x2)*a;y+=(x2-y)*b;o[i0+i]+=amp*env(i/n)*(x2-y)}
 }
 const pico=o=>{let m=0;for(const v of o)m=Math.max(m,Math.abs(v));if(m>.95)for(let i=0;i<o.length;i++)o[i]*=.95/m;return o};
 // bucle sin costura: el final se funde con el principio
 const cose=(o,s=.35)=>{const n=s*HZ|0,L=o.length-n,r=o.slice(0,L);for(let i=0;i<n;i++){const u=i/n;r[i]=o[i]*Math.sqrt(u)+o[L+i]*Math.sqrt(1-u)}return r};
 const golpe=(o,t,f,amp,cae)=>burbuja(o,t,f,amp,cae,0);
 const grano=(o,t,grave,agudo,amp,ms)=>soplo(o,t,ms/1000,grave,agudo,amp,u=>(1-u)**2);
 const HACE={
  // ---- fondos y fuentes ----
  viento(){const o=lienzo(7.35);let a=0,b=0;for(let i=0;i<o.length;i++){a+=(random()*2-1-a)*.10;b+=(a-b)*.10;o[i]=(b+(a-b)*.12)*1.7}return cose(o)},
  hojas(){const o=lienzo(6.35);soplo(o,0,6.35,1500,6200,.42,()=>1);for(let i=0;i<420;i++)grano(o,rnd(0,6.2),2200,7600,rnd(.05,.5)**1.6,rnd(6,26));return cose(o)},
  salto(){const o=lienzo(6.35);let a=0,b=0,c=0,m=0;for(let i=0;i<o.length;i++){const w=random()*2-1;a+=(w-a)*.035;b+=(w-b)*.22;c+=(w-c)*.62;m+=((random()*2-1)*7-m)*.0009;o[i]=(a*2.1+(b-a)*.62+(w-c)*.1)*(1+m*.55)}
   for(let i=0;i<150;i++)burbuja(o,rnd(0,6.2),rnd(140,520),rnd(.02,.09),rnd(16,45),.2,true);return pico(cose(o))},
  arroyo(){const o=lienzo(7);for(let i=0;i<620;i++)burbuja(o,rnd(0,7),380*2**rnd(0,2.7),.018+.17*random()**5,rnd(22,95),rnd(.05,.4),true);const r=lienzo(7.35);soplo(r,0,7.35,500,2600,.10,()=>1);const s=cose(r);for(let i=0;i<o.length&&i<s.length;i++)o[i]+=s[i];return pico(o)},
  orilla(){const o=lienzo(8.35);for(let i=0;i<4;i++)soplo(o,i*2+rnd(.0,.35),1.5,260,1500,.42,u=>u**.7*(1-u)**1.6*2.4);for(let i=0;i<60;i++)burbuja(o,rnd(0,8),rnd(420,1300),rnd(.01,.06),rnd(28,70),.25);return cose(o)},
  hongo(){const L=8,o=lienzo(L);for(const [f,a,v] of [[294,.22,1],[441,.16,2],[587.5,.11,3],[882,.05,5],[1322,.025,4]]){const q=Math.round(f*L)/L;for(let i=0;i<o.length;i++){const t=i/HZ;o[i]+=a*sin(TAU*q*t+.6*sin(TAU*v/L*t))*(.62+.38*sin(TAU*v/L*t+f))}}return o},
  grillo(){const o=lienzo(3.2);for(let r=0;r<4;r++)for(let k=0;k<3;k++)silbo(o,r*.8+k*.047,.032,4350,4250,.24,{arm:.05,sube:.3});return o},
  // el aire al volar: grave y redondo, que respira despacio; nada de siseo
  vuelo(){const L=9,o=lienzo(L+.5);let a=0,b=0,c=0;for(let i=0;i<o.length;i++){const t=i/HZ;a+=(random()*2-1-a)*.075;b+=(a-b)*.075;c+=(b-c)*.02;o[i]=(b-c)*3.1*(.72+.18*sin(TAU*2/L*t)+.1*sin(TAU*5/L*t+1))}return cose(o,.5)},
  // el cuerpo al tocar suelo: un golpe sordo y blando, sin chasquido
  cuerpo(){const o=lienzo(.5);soplo(o,0,.24,50,330,1.5,u=>Math.min(1,u*9)*(1-u)**2.4);golpe(o,.004,rnd(58,68),.5,17);return pico(o)},
  cueva(){const L=8,o=lienzo(L);for(const [f,a] of [[46,.2],[69.25,.13],[92.5,.06]])for(let i=0;i<o.length;i++){const t=i/HZ;o[i]+=a*sin(TAU*f*t)*(.7+.3*sin(TAU*2/L*t+f))}const r=lienzo(L+.35);soplo(r,0,L+.35,90,420,.5,()=>1);const s=cose(r);for(let i=0;i<o.length;i++)o[i]+=s[i];return o},
  // ---- pájaros: cada uno con su frase; ninguna sale igual ----
  mirlo(){const o=lienzo(2.6);let t=.02;const n=4+random()*3|0;for(let i=0;i<n;i++){const f=rnd(1650,2500),d=rnd(.13,.3);silbo(o,t,d,f,f*rnd(.86,1.18),.34,{arm:.09,vib:rnd(5,9),prof:.012});t+=d+rnd(.03,.11)}for(let i=0;i<4;i++){silbo(o,t,.045,rnd(4200,5600),rnd(3600,5200),.1);t+=.055}return o},
  carbonero(){const o=lienzo(1.9),f=rnd(3500,4000),r=rnd(.72,.8),n=3+random()*3|0;for(let i=0;i<n;i++){silbo(o,.02+i*.31,.12,f,f*1.02,.24,{arm:.07});silbo(o,.17+i*.31,.12,f*r,f*r*.98,.27,{arm:.07})}return o},
  petirrojo(){const o=lienzo(2.1);let t=.02,f=rnd(5000,6000);for(let i=0;i<16&&t<1.9;i++){const d=rnd(.03,.11);silbo(o,t,d,f*rnd(.92,1.12),f*rnd(.8,1.05),.17+.05*random(),{arm:.05,vib:rnd(20,45),prof:.03});f*=rnd(.9,1.01);t+=d+rnd(.012,.06)}return o},
  mosquitero(){const o=lienzo(2.4);for(let i=0;i<8;i++){const f=random()<.5?rnd(4300,4600):rnd(3500,3800);silbo(o,.02+i*.27,.1,f*1.22,f,.2,{arm:.08,curva:.4})}return o},
  cuco(){const o=lienzo(3.1);for(let i=0;i<2;i++){silbo(o,.05+i*1.45,.2,690,672,.4,{arm:.07,aire:.02});silbo(o,.42+i*1.45,.3,552,530,.42,{arm:.07,aire:.02})}return o},
  buho(){const o=lienzo(3.4);for(const [t,d,f] of [[.05,.5,322],[1.35,.14,318],[1.58,.14,322],[1.85,.95,330]])silbo(o,t,d,f*.97,f*.93,.5,{arm:.16,vib:d>.6?6.5:0,prof:.014,aire:.05,sube:.25});return o},
  carpintero(){const o=lienzo(1.1);for(let i=0;i<13;i++){const t=.02+i*.056,a=.55*sin(PI*(i+2)/15);golpe(o,t,rnd(880,960),a,120);golpe(o,t,rnd(1700,1900),a*.5,190);grano(o,t,900,5000,a*.7,7)}return o},
  pajaro(){return HACE.mirlo()},
  aleteo(){const o=lienzo(2.4);for(let b=0;b<4;b++){const r=rnd(9,12.5),t0=rnd(0,.3);for(let i=0;i<20;i++){const t=t0+i/r;if(t<2.2)soplo(o,t,.05,420,2600,.62*exp(-t*1.25),u=>(1-u)*Math.min(1,u*9))}}return pico(o)},
  rana(){const o=lienzo(1.2),f=rnd(620,900),n=1+random()*3|0;for(let c=0;c<n;c++)for(let i=0;i<13;i++){const t=.02+c*.36+i*.0165,a=.34*sin(PI*(i+.7)/14);golpe(o,t,f*(1+i*.012),a,190);golpe(o,t,f*2.35,a*.55,240)}return pico(o)},
  // ---- cosas ----
  // dos golpes graves y apagados, con algo de cuerpo para que también se oigan en el altavoz de un móvil
  pulso(){const o=lienzo(1.1);for(const [t,f,v] of [[.01,58,1],[.31,49,.66]]){silbo(o,t,.42,f*1.25,f*.62,.62*v,{arm:.42,sube:.05,curva:.5});silbo(o,t,.2,f*2.6,f*1.5,.16*v,{arm:.2,sube:.06,curva:.5})}return o},
  gota(){const o=lienzo(.5),f=rnd(700,1500);burbuja(o,.01,f,.5,rnd(26,42),.5);burbuja(o,.05,f*1.5,.16,50,.6);grano(o,.005,2000,8000,.2,4);return o},
  plop(){const o=lienzo(.7),f=rnd(260,420);burbuja(o,.01,f,.6,17,.55);for(let i=0;i<7;i++)burbuja(o,rnd(.03,.35),rnd(500,1500),rnd(.05,.16),rnd(30,70),.3);soplo(o,.0,.2,500,3000,.7,u=>(1-u)**3);return pico(o)},
  cruje(){const o=lienzo(1.5);let t=.03,p=rnd(.022,.034);while(t<1.25){const a=.34*sin(PI*t/1.3)*rnd(.5,1);for(const [f,g,c] of [[310,1,70],[640,.5,95],[1150,.22,150]])golpe(o,t,f*rnd(.97,1.03),a*g,c);t+=p;p*=rnd(.94,1.075)}return pico(o)},
  brinco(){const o=lienzo(.8);let t=.02;for(let i=0;i<5;i++){for(let k=0;k<9;k++)grano(o,t+rnd(0,.05),1600,7600,rnd(.1,.5),rnd(4,16));t+=rnd(.09,.17)}return pico(o)},
  // ---- pasos: el suelo cambia el sonido ----
  hierba(){const o=lienzo(.34);soplo(o,0,.17,900,4600,.5,u=>Math.min(1,u*5)*(1-u)**1.6);for(let i=0;i<14;i++)grano(o,rnd(0,.15),1800,7000,rnd(.05,.3),rnd(5,18));golpe(o,.004,rnd(82,96),.34,34);return o},
  hojarasca(){const o=lienzo(.42);soplo(o,0,.2,900,5200,.34,u=>Math.min(1,u*6)*(1-u)**1.5);for(let i=0;i<34;i++)grano(o,.2*random()**1.4,1300,9000,rnd(.1,.85),rnd(2,11));golpe(o,.004,rnd(80,92),.32,36);return pico(o)},
  tierra(){const o=lienzo(.28);soplo(o,0,.075,120,900,1.5,u=>Math.min(1,u*8)*(1-u)**2);golpe(o,.002,rnd(98,118),.52,42);for(let i=0;i<8;i++)grano(o,rnd(.01,.1),1200,5200,rnd(.05,.26),rnd(3,10));return pico(o)},
  roca(){const o=lienzo(.26);golpe(o,.001,rnd(1050,1250),.3,150);golpe(o,.001,rnd(2300,2700),.13,210);golpe(o,.001,150,.42,60);grano(o,0,700,6000,.55,16);soplo(o,.03,.07,1800,7000,.22,u=>(1-u)**2);return o},
  barro(){const o=lienzo(.42);soplo(o,0,.13,160,1300,1.1,u=>Math.min(1,u*5)*(1-u)**2);burbuja(o,.05,rnd(230,320),.42,24,1.1);for(let i=0;i<5;i++)burbuja(o,rnd(.06,.24),rnd(420,1100),rnd(.05,.16),rnd(40,80),.5);golpe(o,.003,86,.4,36);return pico(o)}
 };
 const VARIAS={hierba:4,hojarasca:4,tierra:4,roca:4,pajaro:3,barro:3,gota:4,rana:3,mirlo:3,petirrojo:3,carbonero:2,mosquitero:2,cruje:2,brinco:2,plop:2},hechos=new Map();
 // Grabaciones. Con segundos, un bucle (lleva un poco de sí mismo antes y después, para que no se note la vuelta); con casillas, varias tomas sueltas en
 // un mismo archivo: cada una empieza justo donde empieza a sonar
 const GRABADO={'aves-bosque':{s:88,hz:32000},'aves-altura':{s:60,hz:32000},vendaval:{s:48,hz:24000},lluvia:{s:40,hz:32000},ventisca:{s:44,hz:24000},viento:{s:26},hojas:{s:24},arroyo:{s:22},orilla:{s:21},salto:{s:25.486},hierba:{f:'paso-hierba',casilla:.6,n:8,dura:.5},tierra:{f:'paso-tierra',casilla:.6,n:8,dura:.5},roca:{f:'paso-roca',casilla:.6,n:8,dura:.5},hojarasca:{f:'paso-hojarasca',casilla:.6,n:8,dura:.5},pajaro:{casilla:2.6,n:8,dura:1}};
 let abriendo=0;
 function graba(q){
  const o=GRABADO[q];if(!o||o.mal||!hayArchivo(o.f||q))return false;if(o.va)return true;o.va=true;abriendo++;
  sonidoDe(o.f||q,{hz:mobile?Math.min(o.hz||32000,24000+8000*!o.hz):o.hz||0}).then(b=>{
   if(o.s){if(mobile&&o.s>34)b=corta(b,30);b.vuelta=[.1,.1+Math.min(o.s,b.duration-.15)];hechos.set(q,[b]);return}
   const R=b.sampleRate,d=b.getChannelData(0),l=[];for(let i=0;i<o.n;i++){
    const a=i*o.casilla*R|0,z=Math.min(d.length,a+o.casilla*R|0);let m=0,k=a;for(let j=a;j<z;j++)m=Math.max(m,Math.abs(d[j]));if(m<.01)continue;while(Math.abs(d[k])<m*.05)k++;k=Math.max(a,k-R*.002|0);
    const c=audio.createBuffer(1,Math.min(z-k,o.dura*R|0),R);c.getChannelData(0).set(d.subarray(k,k+c.length));l.push(c)}
   if(!l.length)throw Error('vacío');l.fijo=true;hechos.set(q,l)
  }).catch(e=>{console.warn('No se abre el sonido '+q,e);o.mal=true;if(HACE[q])cola.push(q)}).finally(()=>abriendo--);return true
 }
 // De un fondo largo, 30 s que vuelven a empezar sin que se note: abierto entero ocupaba 17 MB
 function corta(b,S){const R=b.sampleRate,L=S*R|0,F=.6*R|0,z=.1*R+L|0,k0=R,o=audio.createBuffer(b.numberOfChannels,z+(.05*R|0),R);for(let c=0;c<b.numberOfChannels;c++){const d=b.getChannelData(c),s=o.getChannelData(c);for(let i=0;i<s.length;i++){const u=clamp((i-z+F)/F);s[i]=u<=0?d[k0+i]:u>=1?d[k0+i-L]:d[k0+i]*Math.sqrt(1-u)+d[k0+i-L]*Math.sqrt(u)}}return o}
 // Los sonidos se fabrican aparte, en otro hilo: hacerlos aquí paraba el juego hasta un cuarto de segundo. Si no se puede, aquí, como siempre
 const encargos=new Set();let taller=null;
 const guardaHecho=(q,d)=>{const b=audio.createBuffer(1,d.length,HZ);b.getChannelData(0).set(d);const l=hechos.get(q);if(l){if(!l.fijo)l.push(b)}else hechos.set(q,[b])};
 try{
  const fijas={rnd,uno,lienzo,pico,cose,golpe,grano,clamp,lerp,smooth,ramp},texto='const HZ='+HZ+',PI=Math.PI,TAU=PI*2,{sin,cos,exp,random}=Math;'+Object.entries(fijas).map(([n,f])=>/^function/.test(f)?f:'const '+n+'='+f).join(';\n')+';\n'+[silbo,burbuja,soplo].join('\n')+'\nconst HACE={'+Object.values(HACE).join(',\n')+'};onmessage=e=>{const d=HACE[e.data]();postMessage([e.data,d],[d.buffer])}';
  const u=URL.createObjectURL(new Blob([texto],{type:'text/javascript'}));taller=new Worker(u);
  taller.onmessage=({data:[q,d]})=>{encargos.delete(q);guardaHecho(q,d)};
  taller.onerror=e=>{e.preventDefault?.();console.warn('Los sonidos se fabrican sin ayuda:',e.message);taller=null;for(const q of encargos)cola.push(q);encargos.clear()}
 }catch{taller=null}
 const encarga=q=>{if(encargos.has(q))return;if(taller){encargos.add(q);taller.postMessage(q)}else guardaHecho(q,HACE[q]())};
 function hecho(q){const b=hechos.get(q);if(!b.fijo&&b.length<(VARIAS[q]||1)&&random()<.4)encarga(q);return uno(b)}

 // ================= la mezcla =================
 let bus=null,ecos=null,lento=0;const cola=[];
 // eco del bosque: rebotes sueltos en los troncos, corto y sin graves. El de la cueva: largo, denso y oscuro
 function respuesta(s,cae,rebotes,oscuro){const R=audio.sampleRate,n=s*R|0,b=audio.createBuffer(2,n,R);for(let c=0;c<2;c++){const d=b.getChannelData(c);let z=0;for(let i=0;i<n;i++){const t=i/R,k=oscuro*(1-.6*i/n)*Math.min(1,44100/R);z+=((random()*2-1)*exp(-t*cae)-z)*k;d[i]=z*(rebotes?.35:1)}
  for(let i=0;i<rebotes;i++){const t=.012+.42*random()**1.5,j=t*R|0;if(j<n)d[j]+=(random()<.5?-1:1)*exp(-t*7)*.55}}return b}
 function prepara(){
  if(bus||!audio||!master||!mezcla)return !!bus;
  bus=audio.createGain();bus.gain.value=0;const cuerpo=audio.createGain();bus.connect(mezcla.limitador);
  const eco=(buffer,grave,vol)=>{const e=audio.createGain(),f=audio.createBiquadFilter(),c=audio.createConvolver(),g=audio.createGain();f.type='highpass';f.frequency.value=grave;c.buffer=buffer;g.gain.value=0;e.connect(f);c.connect(g);g.connect(mezcla.limitador);return {e,f,c,g,vol,puesto:false}};
  ecos={bosque:eco(respuesta(.75,6.5,26,.55),420,mobile?.5:.62),cueva:eco(respuesta(mobile?1.7:2.3,2.1,0,.34),90,mobile?.85:1)};
  // el eco de sala de la arena no pinta nada al aire libre: lo que hace el jugador pasa por el eco del sitio
  if(mezcla.eco)try{master.disconnect(mezcla.eco)}catch{}
  cuerpo.gain.value=.34;master.connect(cuerpo);for(const k in ecos)cuerpo.connect(ecos[k].e);
  cola.push('hierba','tierra','viento','cuerpo','hojas','hojarasca','arroyo','roca','salto','orilla','pajaro','mirlo','carbonero','petirrojo','vuelo','hongo','aleteo','mosquitero','grillo','barro','gota','cruje','buho','carpintero','rana','cueva','brinco','plop','cuco');
  return true
 }
 // ---- de dónde viene: el oído está en el jugador, y mira a donde mira la cámara ----
 const aqui=vec(),dir=vec(),giro=new T.Quaternion();
 const tapa=(x,y,z,d)=>{   // cuánto suelo hay en medio (0 a 1); y dentro de la cueva, lo de fuera se oye apagado
  let m=0;if(d>4)for(let i=1;i<7;i++){const t=i/7;m=Math.max(m,altura(lerp(aqui.x,x,t),lerp(aqui.z,z,t))-lerp(aqui.y+.4,y+.5,t))}
  if(DENTRO){let n=0;if(d>3)for(let i=1;i<10;i++)n+=MAPA.dPared(lerp(aqui.x,x,i/10),lerp(aqui.z,z,i/10))<0;return .8*ramp(n,0,5)}   // cuánta roca hay en medio
  const en=(a,b)=>terreno.enCueva?1-ramp(terreno.enCueva(a,b),.7,1.35):0,c=Math.abs(en(aqui.x,aqui.z)*(aqui.y<12?1:0)-en(x,z)*(y<12?1:0));return Math.max(ramp(m,0,3.2)*.85,c*.78)
 };
 function canal(alcance,vol,moja=1){
  const e=audio.createGain(),f=audio.createBiquadFilter(),g=audio.createGain(),w=audio.createGain(),p=cascos?audio.createPanner():audio.createStereoPanner?.()||audio.createGain();
  f.type='lowpass';f.Q.value=.2;g.gain.value=0;w.gain.value=0;if(cascos){p.panningModel='HRTF';p.rolloffFactor=0}
  e.connect(f);f.connect(g);g.connect(p);p.connect(bus);f.connect(w);for(const k in ecos)w.connect(ecos[k].e);
  const c={e,f,g,w,p,alcance,vol,moja,tapa:0,suelta(){for(const n of [e,f,g,w,p])n.disconnect()}};return c
 }
 // nivel: lo que suena ahora (0 a 1); tc: lo que tarda en cambiar
 function ubica(c,x,y,z,nivel=1,tc=.12){
  dir.set(x-aqui.x,y-aqui.y,z-aqui.z);const d=dir.length();if(d>.01)dir.divideScalar(d);dir.applyQuaternion(giro);
  if(tc===0||random()<.25)c.tapa=d<c.alcance?tapa(x,y,z,d):0;
  const cerca=ramp(d,.4,3),v=c.vol*nivel*Math.max(0,1-d/c.alcance)**1.7*(1-.55*c.tapa),detras=.5+.5*Math.max(0,dir.z)*cerca,corte=(17000*exp(-d*.034)+600)*(1-.9*c.tapa)*(1.25-.5*detras),t=audio.currentTime,ya=(p,q)=>tc?p.setTargetAtTime(q,t,tc):p.value=q;
  ya(c.g.gain,v);ya(c.f.frequency,Math.max(180,corte));ya(c.w.gain,v*c.moja*(.16+.6*Math.min(1,d/30)));
  if(cascos){const q=lerp(.15,1,cerca);if(c.p.positionX){ya(c.p.positionX,dir.x*q);ya(c.p.positionY,dir.y*q);ya(c.p.positionZ,dir.z*q-(1-q)*.4)}else c.p.setPosition(dir.x*q,dir.y*q,dir.z*q-(1-q)*.4)}
  else if(c.p.pan)ya(c.p.pan,clamp(dir.x*.86*cerca,-.9,.9));
  return v
 }
 // ---- un sonido suelto en un punto del mapa (y: altura del mapa) ----
 let vivos=0;const TOPE=mobile?7:14;
 function suena(q,{x=aqui.x,y=aqui.y,z=aqui.z,vol=.5,ritmo=1,alcance=40,moja=1,espera=0}={}){
  if(muted||!bus||vivos>=TOPE||audio.state!=='running')return false;
  if(!hechos.has(q)){cola.unshift(q);return false}
  const c=canal(alcance,vol,moja),s=audio.createBufferSource();s.buffer=hecho(q);s.playbackRate.value=ritmo;if(ubica(c,x,y,z,1,0)<.0008){c.suelta();return false}
  s.connect(c.e);vivos++;s.onended=()=>{vivos--;setTimeout(()=>c.suelta(),2600)};s.start(audio.currentTime+espera);cuenta[q]=(cuenta[q]||0)+1;return true
 }
 const cuenta={};
 // ---- lo que suena siempre: fondo (por los dos lados, sin sitio) o fuente en un punto ----
 const fondos={},fuentes={},gira=(s,b)=>{const [a,z]=b.vuelta||[0,b.duration];s.loop=true;s.loopStart=a;s.loopEnd=z;s.start(0,a+random()*(z-a))};
 function fondo(q,nivel,corte=18000,ritmo=1){
  let o=fondos[q];if(!o){if(nivel<.003)return;if(!hechos.has(q)){if(!cola.includes(q))cola.push(q);return}
   o=fondos[q]={f:audio.createBiquadFilter(),g:audio.createGain(),s:[],v:0};o.f.type='lowpass';o.g.gain.value=0;const b=hechos.get(q)[0],ancho=b.numberOfChannels>1,j=ancho?audio.createGain():audio.createChannelMerger(2);   // si no viene ya en estéreo, dos copias a distinto paso: ancho y sin que se note la repetición
   for(const [i,r] of ancho?[[0,1]]:[[0,1],[1,.937]]){const s=audio.createBufferSource();s.buffer=b;s.playbackRate.value=r;s.connect(j,0,i);gira(s,b);o.s.push([s,r])}j.connect(o.f);o.f.connect(o.g);o.g.connect(bus)}
  if(o.v<.002&&nivel<.002)return;o.v=nivel;const t=audio.currentTime;o.g.gain.setTargetAtTime(nivel,t,.22);o.f.frequency.setTargetAtTime(corte,t,.25);for(const [s,r] of o.s)s.playbackRate.setTargetAtTime(ritmo*r,t,.25)
 }
 function fuente(id,q,x,y,z,vol,alcance,nivel=1,ritmo=1){
  let o=fuentes[id];const d=Math.hypot(x-aqui.x,y-aqui.y,z-aqui.z);
  if(d>alcance+4||nivel<.004){if(o){o.fuera=(o.fuera||0)+1;if(o.fuera===1)o.c.g.gain.setTargetAtTime(0,audio.currentTime,.15),o.c.w.gain.setTargetAtTime(0,audio.currentTime,.15);if(o.fuera>12){o.s.stop();o.c.suelta();delete fuentes[id]}}return}
  if(!o){if(!hechos.has(q)){if(!cola.includes(q))cola.push(q);return}const s=audio.createBufferSource(),b=hechos.get(q)[0],c=canal(alcance,vol);s.buffer=b;s.playbackRate.value=ritmo;s.connect(c.e);gira(s,b);o=fuentes[id]={s,c}}
  o.fuera=0;ubica(o.c,x,y,z,nivel,.14)
 }

 // ================= qué suena en cada sitio =================
 let calma=0,pajaro=2.5,otro=6,gota=1,cueva=0,rx=0,rz=0,ultima=0;const nota={};
 const cascadas=MAPA.cascadas||[],setas=(MAPA.HONGOS||[]).map(([x,z])=>[x,altura(x,z)+.5,z]),grandes=(MAPA.luces||[]).filter(l=>l[3]>.5);
 // un punto con árbol cerca, a cierta distancia; sin él, cualquiera
 function rama(min,max){for(let i=0;i<9;i++){const a=random()*TAU,d=rnd(min,max),x=aqui.x+cos(a)*d,z=aqui.z+sin(a)*d,y=altura(x,z);if(luz.cielo(x,z,y+1)<.72&&Math.abs(y-aqui.y)<9)return [x,y+rnd(3,8),z]}return null}
 function orillaCerca(d){   // hacia dónde queda el agua más próxima
  const e=.6,gx=dAgua(aqui.x+e,aqui.z)-dAgua(aqui.x-e,aqui.z),gz=dAgua(aqui.x,aqui.z+e)-dAgua(aqui.x,aqui.z-e),l=Math.hypot(gx,gz)||1,q=Math.max(0,d);rx=aqui.x-gx/l*q;rz=aqui.z-gz/l*q
 }
 const TIEMPO={lluvia:{lluvia:.4},tormenta:{lluvia:.42,vendaval:.16},nieve:{ventisca:.4},arena:{vendaval:.34},viento:{vendaval:.42}};
 function lugar(dt){
  const {media,alta}=paisaje.peso,r=luz.racha,dentro=cueva,fuera=1-.86*dentro,bosqueCerca=1-luz.cielo(aqui.x,aqui.z,aqui.y),v=vel.length(),aire=Math.max(0,pos.y-1.5);
  calma=Math.max(0,calma-dt);
  // viento: grave siempre, y las hojas cuando sopla y hay árboles
  fondo('viento',(.13+.34*r)*(.75+.55*alta-.25*media)*fuera*lerp(1,.6,dentro),260+900*r+500*alta,.8+.35*r);
  fondo('hojas',(.012+.17*r**1.6)*lerp(.45,1.15,clamp(bosqueCerca*1.4))*clamp(1-aire/16)*(1-dentro),3200+7000*r,.82+.3*r);
  fondo('vuelo',(fichaJugador().capacidades.levita||fichaJugador().capacidades.vuela&&aire>.4)&&v>2?ramp(v,2,13)*.3*clamp(aire/3):ramp(-vy,8,20)*.26,320+45*Math.min(v+Math.max(0,-vy),14),.85+.02*Math.min(v,14));
  fondo('cueva',.34*dentro);
  // el bosque de verdad, a lo lejos: pájaros que cantan a la vez por todas partes. Se callan con los de cerca; en la niebla, casi nada
  {const c=(calma?.25:1)*(1-dentro)*clamp(1-aire/30);fondo('aves-bosque',.5*Math.max(0,1-.9*media-alta)*c,1200+9000*clamp(1.2-.5*r));fondo('aves-altura',.42*alta*c,9000)}
  // arriba, en lo abierto, el viento es otra cosa. Y en las peleas, el tiempo que hace
  const E=mundo.simula&&typeof PELEA!=='undefined'&&PELEA.b?.entorno.climaId,W=TIEMPO[E]||{};
  fondo('vendaval',Math.max(alta*ramp(r,.3,.95)*.34*(1-bosqueCerca*.6)*(1-dentro),W.vendaval||0),500+2600*Math.max(r,W.vendaval||0),.85+.25*r);fondo('lluvia',W.lluvia||0,9000+7000*luz.cielo(aqui.x,aqui.z,aqui.y));fondo('ventisca',W.ventisca||0,7000);
  // agua
  cascadas.forEach((s,i)=>{fuente('salto'+i,'salto',s.x,s.a+1,s.z+2,.8,58)});
  const d=dAgua(aqui.x,aqui.z);if(d<26){orillaCerca(d);const rio=terreno.dRio?1-ramp(terreno.dRio(rx,rz)-(terreno.dRio.punto??2.3),.6,4):1,y=terreno.nivel(rx,rz);fuente('arroyo','arroyo',rx,y,rz,.95,24,rio);fuente('orilla','orilla',rx,y,rz,.75,14,1-rio)}else{fuente('arroyo','arroyo',0,1e4,0,.42,24);fuente('orilla','orilla',0,1e4,0,.2,14)}
  setas.forEach(([x,y,z],i)=>fuente('hongo'+i,'hongo',x,y,z,.13,13,1,[1,.75,1.125,.5,1.5][i%5]));
  // grillos: en lo oscuro, entre la hierba; se callan si uno se acerca
  for(let i=0;i<2;i++){const n=nota['g'+i]??={x:1e5,z:0};if(Math.hypot(n.x-aqui.x,n.z-aqui.z)>22){const a=random()*TAU;n.x=aqui.x+cos(a)*rnd(8,17);n.z=aqui.z+sin(a)*rnd(8,17)}const c=Math.hypot(n.x-aqui.x,n.z-aqui.z);fuente('grillo'+i,'grillo',n.x,altura(n.x,n.z)+.2,n.z,.06,20,Math.max(media,.25*bosqueCerca)*ramp(c,2.5,5)*(1-dentro),1-.07*i)}
  if(ambiente.volumen<.4||aire>26)return;
  // pájaros: abajo y arriba muchos, en la niebla pocos. Uno canta y a veces otro le contesta desde otro lado
  pajaro-=dt*(calma?.12:1);if(pajaro<=0){
   pajaro=rnd(1.2,5.5)*(1+2.6*media+.5*alta)+2*dentro;const p=dentro<.5&&rama(7,30);if(p){const quien=random()<.05?'cuco':random()<.07?'carpintero':media>.5?uno(['mirlo','petirrojo','petirrojo']):alta>.5?uno(['carbonero','mosquitero','pajaro','petirrojo']):uno(['mirlo','pajaro','pajaro','carbonero','petirrojo','mosquitero']),lejos=quien==='cuco'||quien==='carpintero',al=lejos?70:44,vol=lejos?.6:.5;
    if(suena(quien,{x:p[0],y:p[1],z:p[2],vol,ritmo:rnd(.94,1.07),alcance:al})&&!lejos&&random()<.45){const q=rama(10,30);if(q)suena(quien,{x:q[0],y:q[1],z:q[2],vol:vol*.8,ritmo:rnd(.9,1.1),alcance:al,espera:rnd(1.4,2.6)})}}
  }
  // y lo que solo pasa a veces: búho y ranas en la niebla, crujidos con el viento, algo que se mueve entre las matas
  otro-=dt;if(otro<=0){
   otro=rnd(5,14);const pan=MAPA.id==='bosque-inicial'?terreno.LUGARES.find(l=>l.id==='pantano'):null,cerca=pan&&Math.hypot(pan.x-aqui.x,pan.z-aqui.z)<34;
   if(cerca&&random()<.75){otro=rnd(1.5,5);const n=1+random()*3|0;for(let i=0;i<n;i++)suena('rana',{x:pan.x+rnd(-13,13),y:7.1,z:pan.z+rnd(-7,7),vol:.3,ritmo:rnd(.82,1.2),alcance:42,espera:i*rnd(.4,.9)})}
   else if(dentro<.5){const p=rama(8,24);if(p){if(media>.5&&random()<.4)suena('buho',{x:p[0],y:p[1],z:p[2],vol:.34,ritmo:rnd(.94,1.04),alcance:60});else if(r>.42||random()<.3)suena('cruje',{x:p[0],y:p[1]-2,z:p[2],vol:.2+.2*r,ritmo:rnd(.8,1.15),alcance:32});else suena('brinco',{x:p[0],y:altura(p[0],p[2])+.2,z:p[2],vol:.17,ritmo:rnd(.85,1.2),alcance:24})}}
  }
  gota-=dt;if(gota<=0&&DENTRO){   // gotas aquí y allá, sin compás: muchas donde el agua se filtra, casi ninguna en lo seco
   const q=[.5,1.9,1.2,.75,.8,.22,.35,1.4,.4][MAPA.zonaDe(aqui.x,aqui.z)];gota=rnd(.25,1)**2*7/q;for(let i=0;i<6;i++){const a=random()*TAU,d=rnd(2.5,15),x=aqui.x+cos(a)*d,z=aqui.z+sin(a)*d;if(MAPA.dPared(x,z)<.2)continue;const y=altura(x,z),agua_=terreno.nivel(x,z)>y;suena(agua_&&random()<.4?'plop':'gota',{x,y:Math.max(y,agua_?terreno.nivel(x,z):y)+.1,z,vol:rnd(.2,.5),ritmo:rnd(.7,1.35),alcance:24,moja:3.4});if(agua_)agua.golpe(x,z,.1,.5);break}
  }else if(gota<=0){gota=rnd(.5,2.8);if(terreno.enCueva&&Math.hypot(MAPA.CUEVA.x-aqui.x,MAPA.CUEVA.z-aqui.z)<13){const x=MAPA.CUEVA.x+rnd(-3,3),z=MAPA.CUEVA.z+rnd(-4,3);suena('gota',{x,y:altura(x,z)+.1,z,vol:.42,ritmo:rnd(.8,1.3),alcance:18,moja:3})}}
 }
 // ---- lo que hace el jugador ----
 // De qué es el suelo donde pisa
 function piso(){
  const x=pos.x,z=pos.z,h=altura(x,z);if(bosque.base>h+.05)return 'roca';if(DENTRO){const [t,r,o]=terreno.piso(x,z);return o>.5||terreno.hondo(x,z)>-.05?'barro':t>.62&&t>r?'tierra':'roca'}if(cueva>.5)return 'roca';
  const [tierra,roca,orilla]=terreno.piso(x,z);if(roca>.5)return 'roca';if(orilla>.35||terreno.hondo(x,z)>-.12)return 'barro';if(tierra>.45)return 'tierra';return luz.cielo(x,z,h)<.5?'hojarasca':'hierba'
 }
 // fuerza v (0 a 1); k, qué pie. Devuelve true si ya ha sonado
 function pisada(v,k){
  if(!prepara()||muted)return false;const q=piso();if(!hechos.has(q))return false;
  const m=Math.cbrt((fichaJugador().capacidades.masa||8.5)/8.5),s=audio.createBufferSource(),g=audio.createGain();s.buffer=hecho(q);s.playbackRate.value=(k?.95:1.05)*rnd(.92,1.09)/lerp(1,m,.5);g.gain.value=Math.min(1,v*rnd(.85,1.1)*(q==='roca'?1.1:1.5)*(.7+.3*m));s.connect(g);g.connect(master);s.start();cuenta.paso=(cuenta.paso||0)+1;ultima=q;return true
 }
 // caer: suena más fuerte, el móvil vibra y los pájaros se callan
 function caida(v){if(mundo.nado>.3||fichaJugador().capacidades.calado&&terreno.hondo(pos.x,pos.z)>fichaJugador().altura*.5)return;const k=clamp(v/9,.15,1);pisada(.22+.2*k,0);if(k>.3&&prepara()&&!muted&&hechos.has('cuerpo')){const m=Math.cbrt((fichaJugador().capacidades.masa||8.5)/8.5),s=audio.createBufferSource(),g=audio.createGain();s.buffer=hecho('cuerpo');s.playbackRate.value=rnd(.94,1.06)/lerp(1,m,.45);g.gain.value=(.12+.4*k)*(.7+.3*m);s.connect(g);g.connect(master);s.start()}if(k>.45)calma=Math.max(calma,4+6*k);tiembla(Math.round(8+34*k*k))}
 const tiembla=ms=>{if(mobile&&vibra&&!mundo.cine)try{navigator.vibrate?.(ms)}catch{}};
 function asusta(x,y,z){calma=8;for(let i=0;i<2;i++)suena('aleteo',{x:x+i*2-1,y:y+1.5+i,z,vol:.6,ritmo:rnd(.9,1.12),alcance:45,espera:i*.16});suena('petirrojo',{x,y:y+2,z,vol:.3,ritmo:1.25,alcance:40,espera:.1})}
 // Los hongos grandes responden al pasar rozándolos: una nota, más grave cuanto más grande
 const ESCALA=[293.66,349.23,440,523.25,587.33,698.46];
 function campanas(){
  for(let i=0;i<grandes.length;i++){const [x,y,z,e]=grandes[i],d=Math.hypot(x-aqui.x,z-aqui.z);if(d>4){nota[i]=0;continue}if(d<.75+e*.4&&!nota[i]&&Math.abs(y-aqui.y)<2){nota[i]=1;const f=ESCALA[Math.floor(x*7.3+z*3.1+900)%6]*(e>1?.5:1);musica.toca(f,.05,2.6,clamp((x-aqui.x)*cos(camYaw)-(z-aqui.z)*sin(camYaw),-1,1)*.6);tiembla(10)}}
 }
 let roto=false;   // si el sonido falla en algún equipo, el juego sigue sin él
 function actualiza(dt,base){if(!roto)try{sigue(dt,base)}catch(e){roto=true;console.error('espacio.js:',e)}}
 function sigue(dt,base){
  if(!prepara())return;
  lento+=dt;if(dt>=1||audio.state!=='running')return;
  if(cola.length&&lento>(mobile?.25:.07)&&(!mobile||!abriendo)){const q=cola.shift();if(!hechos.has(q)&&!graba(q)&&HACE[q])encarga(q);lento=0;return}   // uno por turno
  aqui.set(pos.x,base+pos.y+fichaJugador().altura*.8,pos.z);giro.copy(cam.quaternion).invert();
  turno+=dt;if(turno<.085)return;const t=turno;turno=0;
  const c=DENTRO?+!mundo.cine:terreno.enCueva&&aqui.y<12&&!mundo.cine?1-ramp(terreno.enCueva(aqui.x,aqui.z),.55,1.3):0;cueva=lerp(cueva,c,1-exp(-t*5));
  if(DENTRO)sala_=lerp(sala_,lerp(.32,1.25,ramp(MAPA.techoEn(aqui.x,aqui.z)-altura(aqui.x,aqui.z),2.2,11)),.12);   // el eco, según lo grande que sea la sala
  bus.gain.setTargetAtTime(muted?0:(mobile?.95:.85)*ambiente.volumen*(typeof dialogo!=='undefined'&&dialogo.con?.55:1)*(mundo.simula&&musica.si?.6:1),audio.currentTime,ambiente.volumen?.25:.05);
  for(const [k,v] of [['bosque',1-cueva],['cueva',cueva]]){const e=ecos[k],hay=v>.02&&!muted;if(hay!==e.puesto){e.puesto=hay;hay?e.f.connect(e.c):e.f.disconnect()}e.g.gain.setTargetAtTime(hay?e.vol*v*(DENTRO?sala_:.35+.65*(1-luz.aqui)):0,audio.currentTime,.2)}
  lugar(t);if(!mundo.cine)campanas()
 }
 let turno=0,sala_=.6;
 mundo.pisada=pisada;mundo.caida=caida;
 return {actualiza,suena,asusta,tiembla,piso,cuenta,hechos,get listo(){return !!bus&&!cola.length&&!abriendo&&!encargos.size},get enTaller(){return !!taller},get cueva(){return cueva},get fuentes(){return Object.keys(fuentes)},get fondos(){return Object.fromEntries(Object.entries(fondos).map(([k,o])=>[k,+o.v.toFixed(3)]))},get pisa(){return ultima},HACE,
  get cascos(){return cascos},set cascos(v){cascos=v;guarda('cascos',v?'1':'0');if(bus)for(const k in fuentes){fuentes[k].s.stop();fuentes[k].c.suelta();delete fuentes[k]}},get vibra(){return vibra},set vibra(v){vibra=v;guarda('vibra',v?'1':'0');if(v)tiembla(25)}}
})();

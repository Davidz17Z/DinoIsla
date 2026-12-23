// Rival controlado por una IA.
// El rival se elige del mismo registro de personajes y formas que el jugador.
// Cada uno usa su propio esqueleto y animador (makeRig + createCombat, o createCharmander + makePyro con dueño
// propio), así que se mueve y ataca con las mismas animaciones y efectos que el jugador.
//
// La IA:
//  · percibe con retraso (tiempo de reacción según la dificultad) tus ataques y los proyectiles que vienen;
//  · responde esquivando (impulso con invulnerabilidad, de lado o en vertical si vuela), con Barrera,
//    contraatacando o teletransportándose (Mewtwo);
//  · cada poco elige un plan por utilidad: cuerpo a cuerpo, a distancia, retirada o recargar;
//  · recuerda cuánto daño hace y recibe de cerca y de lejos y se inclina por lo que le funciona contra ti;
//  · Mewtwo siempre levita, sube a tu altura antes de golpear (nunca golpea desde abajo) y a distancia cambia de
//    altura para tener ventaja; Charmander, si vuelas alto, te ataca con fuego y salta cuando estás a poca altura;
//  · castiga tus ataques fallados, apunta a donde vas a estar, rodea en vez de ir recto y evita las esquinas.
const rival=(()=>{
 // Dificultades y perfiles salen de la base de datos (datos/combate.json y datos/pokemon/*.json).
 const DIFF=Object.fromEntries(Object.entries(DATOS.combate.rival.dificultades).map(([k,d])=>[k,{name:d.nombre,react:d.reaccion,think:d.pensar,dodge:d.esquiva,block:d.bloqueo,aggr:d.agresividad,aim:d.error,combo:d.combo,dmg:d.daño,hp:d.vida,tele:d.teleporte,punish:d.castigo,speed:d.velocidad,track:d.seguimiento}]));
 const MELEE=['jab','cross','upper','kick','tail'];
 function perfil(id,forma){
  const f=fichaCon(id,forma,'rival'),ia=f.ia||{},at=f.ataques,por=k=>Object.fromEntries(MELEE.map(m=>[m,at[m][k]]));
  return {tipo:f.tipo,fx:efectosDe(f),limite:ia.limiteSala??f.cuerpo.limiteSala,sombra:f.cuerpo.sombra.rival,pid:id,forma:forma||null,name:(ia.nombre||f.nombre).toUpperCase(),label:ia.nombre||f.nombre,ataques:at,vidaContra:ia.vidaContra||{},cap:{...f.capacidades,...ia.capacidades},distanciaBajo:ia.distanciaBajo??ia.distanciaCuerpo,
   rad:f.cuerpo.radio,tall:f.cuerpo.alto,chest:f.cuerpo.pecho,hp:(ia.vida??100)/100,speed:ia.velocidad??f.velocidad,speedAir:(ia.velocidad??f.velocidad)+(f.velocidadAire??f.velocidad)-f.velocidad,speedRef:f.velocidad,engage:ia.distanciaCuerpo,band:ia.distanciaLejos,
   waveR:at.wave.radioIA??at.wave.radio,reach:por('alcance'),hurt:Object.fromEntries(MELEE.map(m=>[m,at[m].dañoIA??at[m].daño])),col:colorDatos(ia.color||f.color),
   orb:[at.orb.dañoIA??at.orb.daño,at.orb.dañoCargaIA??at.orb.dañoCarga],ray:at.ray.dpsIA??at.ray.dps,wave:at.wave.dañoIA??at.wave.daño,height:f.altura}
 }
 const CHARS=Object.fromEntries(opcionesPersonajes().map(({id,forma,clave})=>[clave,perfil(id,forma)]));
 let level='normal',charKey='clasico';
 try{const c=JSON.parse(localStorage.getItem('mewtwoRival'));if(c&&DIFF[c.level])level=c.level;if(c&&CHARS[c.char])charKey=c.char}catch{}
 let D=DIFF[level],C=CHARS[charKey];
 const vertical=()=>C.cap.levita&&C.cap.esquivaVertical;
 const COMBO=['jab','cross','upper','kick','tail'],QUICK={jab:1.14,cross:1.14,upper:1.12,kick:1.24,tail:1.26,orb:1,ray:1,wave:1,dash:1};
 const IDX={jab:0,cross:0,upper:0,kick:1,tail:2,orb:3,ray:4,wave:5,dash:-1};
 const coste=id=>IDX[id]>=3?C.ataques[id].coste||0:0;
 let active=false;
 const S={pos:vec(4.5,0,4.5),vel:vec(),knock:vec(),fwdV:vec(0,0,1),face:0,yawRate:0,turn:0,phase:0,run:0,flight:0,vy:0,land:0,landT:10,altGoal:0,altT:0,bankX:0,bankZ:0,
  hp:100,max:100,energy:100,a:null,cd:{orb:0,ray:0,wave:0,dash:0,tele:0,block:0,act:0,jump:0},flinch:0,ko:false,koT:0,hidden:0,tele:null,block:0,charging:false,chargeMix:0,pitch:0,
  plan:'neutral',think:0,strafe:1,strafeT:0,comboLeft:0,comboIdx:0,react:null,seen:null,pressure:0,lastHitT:-9,wins:0,losses:0};
 const P={hp:100,max:100,knock:vec(),ko:false,koT:0,hurtT:-9,inv:0,combo:0,comboT:-9,beamT:-1,jetT:-1,tickT:-1,golpes:{melee:0,distancia:0},estado:estadoNuevo()};S.estado=estadoNuevo();
 const mem={mDealt:0,mTaken:0,rDealt:0,rTaken:0};
 const shots=[],tmp=vec(),tmp2=vec(),tmp3=vec(),tangV=vec(),vt=vec();
 const hielos=[],hieloG=new T.IcosahedronGeometry(1,1);   // bloque de hielo de cada uno: jugador y rival
 let held=null,beamG=null,shield=null,blob=null,prevTip=null;

 // ---------- utilidades ----------
 const flat=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
 const pR=()=>fichaJugador().cuerpo.radio,pH=()=>fichaJugador().cuerpo.alto,pChest=()=>pos.y+fichaJugador().cuerpo.pecho;
 const chest=(o=vec())=>o.set(S.pos.x,S.pos.y+C.chest,S.pos.z);
 const rFloor=()=>flotaDe(C.cap);
 function inCapsule(p,r,base,rad,h){return Math.hypot(p.x-base.x,p.z-base.z)<rad+r&&p.y>base.y-.05-r&&p.y<base.y+h+r}
 function rayCyl(o,d,base,rad,h,max){
  const ox=o.x-base.x,oz=o.z-base.z,a=d.x*d.x+d.z*d.z;if(a<1e-6)return Infinity;
  const b=ox*d.x+oz*d.z,c=ox*ox+oz*oz-rad*rad,disc=b*b-a*c;if(disc<0)return Infinity;
  const sq=Math.sqrt(disc);
  for(const t of [(-b-sq)/a,(-b+sq)/a]){if(t<0||t>max)continue;const y=o.y+d.y*t;if(y>base.y-.05&&y<base.y+h)return t}
  return c<0&&o.y>base.y&&o.y<base.y+h?0:Infinity
 }
 const playerDodging=()=>action&&action.id==='dash'&&action.p<.6;
 const yawTo=(from,to)=>Math.atan2(to.x-from.x,to.z-from.z);
 const angDiff=(a,b)=>Math.atan2(Math.sin(a-b),Math.cos(a-b));
 const wallRoom=p=>Math.min(C.limite-Math.abs(p.x),C.limite-Math.abs(p.z));
 // ¿llegan los golpes del rival al cuerpo del jugador en vertical? (evita golpear desde abajo)
 function vertOk(margin=0){const lo=S.pos.y+C.tall*(C.cap.golpesBajos?0:.22),hi=S.pos.y+C.tall*.88;return Math.min(hi,pos.y+pH())-Math.max(lo,pos.y)>.12-margin}

 // ---------- construcción ----------
 // Cada personaje del rival es una instancia de la interfaz común (src/personaje/registro.js y adaptadores.js),
 // independiente de la del jugador. Se crea la primera vez que se elige y se guarda para no rehacerla.
 const actores={},cuerpo=cuerpoNuevo();
 const actor=()=>actores[C.pid];
 // dueño del fuego del Charmander rival: apunta y daña al jugador
 const fuegoRival=()=>({pos:()=>S.pos,fwd:()=>S.fwdV,aim:()=>null,
  melee:(a,pt)=>{if(prevTip&&a.p>a.hit*.45&&a.p<a.hit+.13&&pt.distanceTo(prevTip)>.008)trail(prevTip,pt,C.fx.golpe,.045);prevTip=pt.clone()},
  ataque:id=>C.ataques[id],voice:()=>cvoice(['corto1','corto2'],.5,.6),loop:'fire2',shake:.45,light:{position:vec(),intensity:0},foe:playerFoe});
 function ensureActor(){
  if(!actores[C.pid])actores[C.pid]=creaPersonaje(C.pid,C.forma,{dueño:'rival',alPaso:(v,k)=>play(C.fx.sonidos.paso,.6*v,k?.96:1.05,S.pos),fuego:C.pid==='charmander'?fuegoRival():undefined});
  actores[C.pid].setForma(C.forma)
 }
 function buildShared(){
  held=orbModel();
  beamG=new T.Group();scene.add(beamG);beamG.visible=false;
  for(let i=0;i<3;i++){let q=mesh(rodG,shine([0xffeeff,0xad5bff,0x833bff][i],[1,.42,.113][i],{side:T.DoubleSide}),beamG);q.scale.set([.032,.077,.128][i],1,[.046,.105,.18][i])}
  shield=mesh(orbG,new T.ShaderMaterial({transparent:true,depthWrite:false,blending:T.AdditiveBlending,uniforms:{alpha:{value:0},age:{value:0}},
   vertexShader:'varying vec3 N;varying vec3 P;void main(){N=normalMatrix*normal;P=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
   fragmentShader:'varying vec3 N;varying vec3 P;uniform float alpha,age;void main(){float f=pow(1.-abs(normalize(N).z),2.4);float h=pow(.5+.5*sin(P.y*30.+age*6.+sin(P.x*12.)*2.),10.);gl_FragColor=vec4(vec3(.62,.82,1.)*(f*.9+h*.25)+vec3(1.)*f*f*.4,alpha*(.05+f*.85+h*.12));}'}));
  shield.visible=false;
  blob=mesh(new T.CircleGeometry(1,24),basic(0x0a0618,{transparent:true,opacity:.34,map:glowTex,depthWrite:false}));blob.rotation.x=-PI/2;blob.visible=false;
  for(let i=0;i<2;i++){const g=new T.Group();g.visible=false;scene.add(g);mesh(hieloG,shine(white,.42),g);mesh(hieloG,shine(white,.5,{wireframe:true}),g);hielos.push(g)}
 }
 function ensure(){
  const nuevo=!held||!actores[C.pid];
  if(!held)buildShared();
  colorRayo(beamG,C.fx);
  ensureActor();
  if(nuevo)renderer.compile(scene,cam)   // sus programas se compilan al aparecer, no en el primer golpe
 }
 function showModel(){
  for(const [k,x] of Object.entries(actores))x.raiz.visible=active&&k===C.pid&&!S.ko&&S.hidden<=0
 }

 // ---------- a quién daña el fuego del Charmander rival: al jugador ----------
 const playerFoe={
  hitSphere:(p,r)=>active&&!P.ko&&inCapsule(p,r,pos,pR(),pH()),
  damage:(dmg,kind,pt,dir,kb,tick,q)=>hurtPlayer(dmg,dir,kb,pt,kind,C.fx.sonidos.pared,q),
  ray:(o,d,m)=>active&&!P.ko?rayCyl(o,d,pos,pR(),pH(),m):Infinity,
  beamTick:(pt,d,dps,q)=>playerTick(pt,d,dps,q),
  ringHit:(c,r,top)=>active&&!P.ko&&pos.y<top&&Math.abs(flat(c,pos)-r)<.45,
  target:()=>vec(pos.x,pChest(),pos.z)
 };

 // ---------- HUD y menú ----------
 const css=document.createElement('style');css.textContent=`
 #rivalHud{position:absolute;top:calc(max(12px,env(safe-area-inset-top)) + 6px);left:50%;transform:translateX(-50%);width:min(44vw,420px);text-align:center;pointer-events:none}
 #rivalHud:before{content:'';position:absolute;inset:-5px -16px;z-index:-1;border-radius:9px;background:#0b1026b0}
 #rivalHud .rvName{font:900 italic 14px Arial;letter-spacing:1.5px;color:#fff3ea;text-shadow:0 2px 6px #1a0710,0 0 14px #ff5a7a88;margin-bottom:4px}
 #rivalHud .rvName span{font:bold 10px Arial;letter-spacing:2px;color:#ffb3c2;margin-left:6px}
 .rvBar,#hpMeter{position:relative;height:9px;background:#26304a;transform:skew(-20deg);overflow:hidden;box-shadow:0 0 0 1px #ffc0d033}
 #rvFill,#rvChip,#hpFill,#hpChip{position:absolute;inset:0;transform-origin:left}
 #rvFill{background:linear-gradient(90deg,#ff3d6b,#ffc2a8)}#rvChip,#hpChip{background:#fff8}
 #rivalHud.low #rvFill{background:linear-gradient(90deg,#c4102e,#ff6a6a)}
 #rvScore{font:bold 10px Arial;letter-spacing:1.5px;color:#c1c5df;margin-top:4px}
 #hpMeter{height:6px;width:190px;box-shadow:none;background:#383e60}#hpFill{background:linear-gradient(90deg,#2fd27b,#c4ffd9)}#hpMeter.low #hpFill{background:linear-gradient(90deg,#ff2f4f,#ffb2a6)}
 #hpBox[hidden],#rivalHud[hidden]{display:none}#hpBox .micro{margin-top:6px}#hpAmount{float:right;letter-spacing:.5px;color:white}
 .touch #hpMeter{width:139px;height:4px}.touch #rivalHud{width:min(40vw,300px)}.touch #rivalHud .rvName{font-size:11px}
 .avisos{position:absolute;display:flex;gap:6px;height:15px;font:bold 10px/15px Arial;letter-spacing:1px;text-transform:uppercase;white-space:nowrap}.avisos b{padding:0 6px;border-radius:3px;color:#14101f}.avisos i{font-style:normal;color:#fff;text-shadow:0 1px 4px #000}
 .avisos b:empty{display:none}#rivalHud .avisos{left:0;right:0;top:100%;margin-top:3px;justify-content:center}#hpBox{position:relative}#hpBox .avisos{left:0;top:100%;margin-top:10px}
 #hurtFx{position:absolute;inset:0;pointer-events:none;background:radial-gradient(ellipse at center,transparent 50%,#ff1f3f99);opacity:0;transition:opacity .4s}
 #rivalBox{margin:10px 0 14px}#rivalBox .row{display:flex;flex-wrap:wrap;gap:6px;margin-top:6px}#rivalBox button{padding:7px 12px;font:bold 12px Arial;letter-spacing:.5px}
 #rivalBox button.on{background:#c23a5c;color:#fff}#rivalBtn.on{background:#a3304e}`;
 document.head.appendChild(css);
 $('hud').insertAdjacentHTML('beforeend','<div id="rivalHud" hidden><div class="rvName"><b id="rvName"></b> <span id="rvLv"></span></div><div class="rvBar"><div id="rvChip"></div><div id="rvFill"></div></div><div id="rvScore"></div><div class="avisos" id="rvAvisos"><b></b><i></i></div></div><div id="hurtFx"></div>');
 $('meter').insertAdjacentHTML('afterend','<div id="hpBox" hidden><div class="micro">VIDA <span id="hpAmount">100 / 100</span></div><div id="hpMeter"><div id="hpChip"></div><div id="hpFill"></div></div><div class="avisos" id="hpAvisos"><b></b><i></i></div></div>');
 $('help').insertAdjacentHTML('beforebegin','<button id="rivalBtn" title="Rival (T)" aria-label="Rival"><svg viewBox="0 0 24 24"><path d="M4 4l10 10M20 4L10 14M6 15l-2 2 3 3 2-2M18 15l2 2-3 3-2-2M3 3l2 0 0 2M21 3l-2 0 0 2"/></svg></button>');
 $('swap').insertAdjacentHTML('afterend','<div id="rivalBox"><div class="micro">COMBATE CONTRA UN RIVAL</div><div class="row"><button id="rivalToggle" type="button"></button></div><div class="row" id="rivalChars">'+Object.keys(CHARS).map(k=>'<button type="button" data-c="'+k+'">'+CHARS[k].label+'</button>').join('')+'</div><div class="row" id="rivalLevels">'+Object.keys(DIFF).map(k=>'<button type="button" data-l="'+k+'">'+DIFF[k].name+'</button>').join('')+'</div></div>');
 // Junto a cada barra de vida: el estado y si el último ataque fue muy o poco eficaz
 function avisos(caja,x){
  const d=datosEstado(x.estado),estado=d?d.nombre:'',txt=simTime<(x.avisoT??-1)?x.aviso:'',clave=estado+'|'+txt;
  if(caja.dataset.v===clave)return;caja.dataset.v=clave;
  const [b,i]=caja.children;b.textContent=estado;if(d)b.style.background=d.color;i.textContent=txt
 }
 const avisaEficacia=(x,m)=>{const t=textoEficacia(m);if(t){x.aviso=t;x.avisoT=simTime+.9}};
 let shown={rv:-1,rc:-1,hp:-1,hc:-1,low:null,plow:null};const chips={rv:100,hp:100};
 function save(){try{localStorage.setItem('mewtwoRival',JSON.stringify({level,char:charKey}))}catch{}}
 function refreshMenu(){
  $('rivalToggle').textContent=(active?'Quitar rival':'Aparecer rival')+(mobile?'':' (T)');$('rivalToggle').classList.toggle('on',active);
  $('rivalBtn').classList.toggle('on',active);
  for(const b of $('rivalLevels').children)b.classList.toggle('on',b.dataset.l===level);
  for(const b of $('rivalChars').children)b.classList.toggle('on',b.dataset.c===charKey);
  $('rvLv').textContent=D.name.toUpperCase();$('rvName').textContent=C.name
 }
 function hud(){
  $('rivalHud').hidden=!active;$('hpBox').hidden=!active;if(!active)return;
  const rv=Math.max(0,S.hp/S.max),hp=Math.max(0,P.hp/P.max);
  chips.rv=Math.max(rv,chips.rv-.012);chips.hp=Math.max(hp,chips.hp-.012);
  const q=x=>Math.round(x*300)/300;
  if(q(rv)!==shown.rv){shown.rv=q(rv);$('rvFill').style.transform='scaleX('+shown.rv+')'}
  if(q(chips.rv)!==shown.rc){shown.rc=q(chips.rv);$('rvChip').style.transform='scaleX('+shown.rc+')'}
  if(q(hp)!==shown.hp){shown.hp=q(hp);$('hpFill').style.transform='scaleX('+shown.hp+')';$('hpAmount').textContent=Math.ceil(P.hp)+' / '+P.max}
  if(q(chips.hp)!==shown.hc){shown.hc=q(chips.hp);$('hpChip').style.transform='scaleX('+shown.hc+')'}
  if((rv<.25)!==shown.low){shown.low=rv<.25;$('rivalHud').classList.toggle('low',shown.low)}
  if((hp<.25)!==shown.plow){shown.plow=hp<.25;$('hpMeter').classList.toggle('low',shown.plow)}
  const score='VICTORIAS '+S.wins+'  ·  DERROTAS '+S.losses;if($('rvScore').textContent!==score)$('rvScore').textContent=score;
  avisos($('rvAvisos'),S);avisos($('hpAvisos'),P);
  const hurt=simTime-P.hurtT<.12?'1':'0';if($('hurtFx').style.opacity!==hurt)$('hurtFx').style.opacity=hurt
 }

 // ---------- sonido situado en el rival ----------
 let voiceAt=-1;
 function panOut(){
  const g=audio.createGain();g.gain.value=1/(1+.06*cam.position.distanceTo(S.pos));g.connect(master);
  if(!audio.createStereoPanner)return g;
  chest(vt).project(cam);const p=audio.createStereoPanner();p.pan.value=clamp(vt.x*.8,-.85,.85);p.connect(g);return p
 }
 function cvoice(names,vol=.5,chance=1){if(!audio||muted)return;initMix();voz.free(names,{vol,chance,out:panOut(),rate:.97})}
 function voice(kind,vol=.5,chance=1){
  if(!audio||muted||Math.random()>chance)return;const now=audio.currentTime;if(now-voiceAt<.45)return;voiceAt=now;initMix();
  actor().playVoice(kind,vol,panOut())   // el personaje elige el clip; aquí solo la probabilidad, el espaciado y el paneo
 }

 // ---------- aparecer / desaparecer ----------
 function spawnPoint(){
  let best=null,score=-1e9;
  for(let k=0;k<12;k++){const a=k/12*TAU,p=vec(Math.sin(a)*5.6,0,Math.cos(a)*5.6);const s=flat(p,pos)+.8*wallRoom(p)+Math.random()*.4;if(s>score){score=s;best=p}}
  return best
 }
 function teleFx(p){const c=vec(p.x,p.y+C.chest,p.z),col=C.col;flare(c,col,C.cap.levita?3.2:1.6,.32);flare(c,white,1.4,.2);ring(vec(p.x,.03,p.z),UP,col,C.cap.levita?1.3:.7,.4);burst(c,col,16,.9);play(C.fx.sonidos.impulso,.55,1.35,c)}
 function maxHp(){return Math.round(100*D.hp*C.hp*(C.vidaContra[idJugador()]??1))}
 function spawn(){
  guardia.reinicia();santuario.reinicia();
  limpiaEstado(S.estado);S.avisoT=-1;
  S.max=maxHp();S.hp=S.max;S.energy=100;S.a=null;S.ko=false;S.koT=0;S.hidden=0;S.block=0;S.flinch=0;S.vel.set(0,0,0);S.knock.set(0,0,0);S.vy=0;S.chargeMix=0;S.charging=false;
  for(const k in S.cd)S.cd[k]=0;S.cd.act=.9;S.plan='neutral';S.comboLeft=0;S.react=null;S.seen=action;S.pressure=0;S.altT=0;
  S.pos.copy(spawnPoint());S.pos.y=rFloor();S.altGoal=S.pos.y;S.face=yawTo(S.pos,pos);
  cuerpo.bajo=0;cuerpo.objetivo=null;cuerpo.impactoAterrizaje=0;
  for(const x of Object.values(actores)){x.raiz.rotation.set(0,S.face,0);x.reset()}
  showModel();chips.rv=1;teleFx(S.pos);voice('hah',.5)
 }
 function clearShots(){shots.splice(0).forEach(s=>remove(s.o));if(held)held.visible=false;if(beamG)beamG.visible=false;if(shield)shield.visible=false;for(const x of Object.values(actores))x.stopEffects()}
 function setActive(v){
  if(v===active)return;
  if(v)ensure();
  active=v;guardia.reinicia();limpiaEstado(P.estado);P.avisoT=-1;
  if(v){P.max=fichaJugador().vida??100;P.hp=P.max;P.ko=false;chips.hp=1;spawn();say('¡Aparece '+C.label+'! · '+D.name,1.6)}
  else{showModel();if(blob)blob.visible=false;clearShots();P.hp=P.max;P.ko=false;player.rotation.x=0;say('Rival retirado',1)}
  refreshMenu();hud()
 }
 function setChar(k){
  if(!CHARS[k]||k===charKey)return;charKey=k;C=CHARS[k];save();
  if(active){clearShots();ensure();spawn();say('Rival: '+C.label,1.2)}
  showModel();refreshMenu()
 }
 function setLevel(l){if(!DIFF[l])return;level=l;D=DIFF[l];save();refreshMenu();if(active){const f=S.hp/S.max;S.max=maxHp();S.hp=S.max*f;say('Dificultad: '+D.name,1)}}
 // Ruta opcional. Las claves proceden del registro de personajes y formas.
 const ruta=(()=>{
  const rivales=Object.keys(CHARS).sort((a,b)=>CHARS[a].tall-CHARS[b].tall);
  let fase=-1,vidas=0,previo=null,mejor=0,tiempo=0;
  const record='arena17-ruta';
  try{mejor=clamp(+localStorage.getItem(record)||0,0,rivales.length)}catch{}
  $('rivalBox').insertAdjacentHTML('beforebegin','<div id="rutaBox"><div><strong>Ruta del Alba</strong><span id="rutaTexto"></span></div><button id="rutaBtn" type="button"></button></div>');
  function pinta(){
   const encendida=fase>=0;
   $('rutaTexto').textContent=encendida?'Duelo '+(fase+1)+' de '+rivales.length+' · '+vidas+' vidas':rivales.length+' duelos · 3 vidas · Récord '+mejor+'/'+rivales.length;
   $('rutaBtn').textContent=encendida?'Salir de la ruta':'Jugar ruta';
   $('rivalBox').hidden=encendida;
   $('swap').disabled=encendida;
   if(encendida)$('rvLv').textContent=(fase+1)+'/'+rivales.length+'  ·  '+vidas+' ♥'
  }
  function duelo(){
   setActive(false);charKey=rivales[fase];C=CHARS[charKey];reset();
   P.knock.set(0,0,0);P.inv=0;P.tickT=-1;P.hurtT=-9;
   setActive(true);pinta();tiempo=simTime;
   say('Duelo '+(fase+1)+' / '+rivales.length+' · '+C.label,1.74)
  }
  function salir(mensaje='Ruta finalizada'){
   if(fase<0)return;
   fase=-1;setActive(false);charKey=previo;C=CHARS[charKey];
   reset();refreshMenu();pinta();say(mensaje,4.7)
  }
  function resolver(gana){
   if(fase<0||simTime-tiempo<.1)return false;
   if(gana){
    fase++;mejor=Math.max(mejor,fase);
    try{localStorage.setItem(record,String(mejor))}catch{}
    if(fase>=rivales.length){salir('¡Ruta del Alba completada! · '+mejor+' victorias');tone(523,1046,.52,.11);tone(784,1568,.62,.09,'sine',.15);return true}
   }else if(--vidas<=0){salir('Fin de la ruta · '+fase+' de '+rivales.length+' duelos ganados');return true}
   duelo();return true
  }
  $('rutaBtn').onclick=()=>{
   unlock();
   if(fase>=0){salir();return}
   previo=charKey;vidas=3;fase=0;duelo();togglePause(false)
  };
  pinta();
  return {resolver,salir,activa:()=>fase>=0}
 })();

 $('rivalToggle').onclick=$('rivalBtn').onclick=()=>{unlock();if(ruta.activa()){ruta.salir();return}setActive(!active)};
 for(const b of $('rivalLevels').children)b.onclick=()=>setLevel(b.dataset.l);
 for(const b of $('rivalChars').children)b.onclick=()=>{unlock();setChar(b.dataset.c)};
 addEventListener('keydown',e=>{if(!e.repeat&&e.code==='KeyT'&&!e.ctrlKey&&!e.metaKey){unlock();if(ruta.activa()){ruta.salir();return}setActive(!active)}});
 refreshMenu();

 // ---------- estados ----------
 function infecta(jugador,id){
  const x=jugador?P:S,d=ponEstado(x.estado,id,jugador?fichaJugador():C);if(!d)return;
  const c=jugador?vec(pos.x,pChest(),pos.z):chest(vec()),col=colorDatos(d.color);
  say((jugador?fichaJugador().nombre:C.label)+' · '+d.nombre,1);ring(c,UP,col,1.1,.4);burst(c,col,16,.9);tone(d.quieto?900:420,d.quieto?1500:210,.25,.08,'triangle');
  if(!d.quieto)return;
  if(jugador){action=null;queue=null}
  else{S.a=null;S.react=null;S.block=0;S.charging=false;S.comboLeft=0;held.visible=beamG.visible=false}
 }
 const quieto=x=>!!datosEstado(x.estado)?.quieto,ritmo=x=>datosEstado(x.estado)?.velocidad??1,golpes=x=>datosEstado(x.estado)?.golpes??1;
 function estados(dt){
  if(!P.ko&&!S.ko){const d=pasaEstado(P.estado,dt)*D.dmg;if(d){P.hp=Math.max(0,P.hp-d);if(P.hp<=0)playerKO()}}
  if(!S.ko&&S.hidden<=0){const d=pasaEstado(S.estado,dt);if(d){S.hp=Math.max(0,S.hp-d);if(S.hp<=0)rivalKO()}}
  adornaEstado(P,hielos[0],pos,pR(),pH(),dt,!P.ko);adornaEstado(S,hielos[1],S.pos,C.rad,C.tall,dt,!S.ko&&S.hidden<=0)
 }
 // Lo que se ve: motas del color del estado que suben por el cuerpo y, si no puede moverse, un bloque de hielo.
 function adornaEstado(x,hielo,base,rad,alto,dt,vivo){
  const d=vivo?datosEstado(x.estado):null;hielo.visible=!!d?.quieto;if(!d)return;
  const col=colorDatos(d.color);
  if(d.quieto){hielo.position.set(base.x,base.y+alto*.5,base.z);hielo.scale.set(rad*1.9+.1,alto*.68,rad*1.9+.1);hielo.children.forEach((o,i)=>{o.material.color.setHex(i?white:col)})}
  x.estado.pulso-=dt;if(x.estado.pulso>0)return;x.estado.pulso=.11;
  const a=Math.random()*TAU,s=sprite(col,.09+alto*.09),y=base.y+alto*(.15+Math.random()*.65);s.position.set(base.x+Math.sin(a)*rad,y,base.z+Math.cos(a)*rad);
  fade(s,.55,(t,q)=>{s.position.y+=q*alto*.7;s.material.opacity=1-t});
  if(d.velocidad<1&&Math.random()<.5)burst(vec(base.x,y,base.z),col,3,.45)
 }

 // ---------- daño al jugador ----------
 // Ataques que drenan (Gigadrenado): quien pega recupera una parte del daño hecho.
 let curaT=0;
 function cura(jugador,vida){
  if(jugador){if(P.ko)return;P.hp=Math.min(P.max,P.hp+vida)}else{if(S.ko)return;S.hp=Math.min(S.max,S.hp+vida)}
  if(simTime<curaT)return;curaT=simTime+.12;
  const c=jugador?vec(pos.x,pChest(),pos.z):chest(vec());flare(c,0x7dffa0,.8,.3);burst(c,0x9dffb8,3,.5)
 }
 function hurtPlayer(dmg,dir,kb,point,kind,snd,q){
  if(P.ko||!active)return false;
  if(playerDodging()||P.inv>0){if(playerDodging()&&simTime-P.hurtT>.4){say('¡Esquivado!',.45);P.hurtT=simTime-1}return false}
  const ef=eficacia(q?.tipo,fichaJugador());avisaEficacia(P,ef);
  const bloqueo=guardia.recibe(point,dir,dmg);
  if(!bloqueo){P.inv=.14;S.comboLeft=0;S.cd.act=Math.max(S.cd.act,.36);return true}
  kb*=bloqueo;dmg*=bloqueo*ef*(kind==='melee'?golpes(S):1)*D.dmg*(fichaJugador().capacidades?.dañoRecibido??1);P.hp=Math.max(0,P.hp-dmg);if(q?.drena)cura(false,dmg*q.drena);P.golpes[kind==='melee'?'melee':'distancia']++;P.hurtT=simTime;P.inv=.1;
  tmp.copy(dir).setY(0);if(tmp.lengthSq()<1e-6)tmp.set(Math.sin(S.face),0,Math.cos(S.face));tmp.normalize();P.knock.addScaledVector(tmp,kb*(fichaJugador().capacidades?.retroceso??1));
  actorJugador().hit?.({daño:dmg,dir:tmp,punto:point,tipo:kind,empuje:kb});
  if(kind==='melee'&&actor().impacto){actor().impacto(vec(pos.x,.008,pos.z));hitStop=Math.max(hitStop,.06)}
  burst(point,C.col,12+dmg,.75+dmg*.03);flare(point,C.col,.9+dmg*.08,.2);ring(point,tmp.clone().negate(),white,.35+dmg*.03,.22);
  play(snd||'jab',.8,.95+.1*Math.random(),point);tone(110,46,.16,.1+dmg*.006);
  shake=Math.max(shake,.035+dmg*.0045);camKick=Math.max(camKick,.35+dmg*.05);if(dmg>=6)hitStop=Math.max(hitStop,.035+Math.min(.04,dmg*.003));
  actorJugador().playVoice('dolor');
  if(dmg>=7.5&&!fichaJugador().capacidades?.resisteInterrupciones&&action&&action.i>=0&&action.p<action.hit){action=null;queue=null}
  if(kind==='melee')mem.mDealt+=dmg;else mem.rDealt+=dmg;
  if(P.hp<=0)playerKO();else if(dejaEstado(q))infecta(true,q.estado);
  return true
 }
 function playerTick(point,dir,dps,q){
  if(!active||P.ko||playerDodging())return;
  const last=P.tickT;P.tickT=simTime;const dt=last>0?Math.min(.05,simTime-last):0;if(dt<=0)return;
  const ef=eficacia(q?.tipo,fichaJugador());avisaEficacia(P,ef);
  const bloqueo=guardia.recibe(point,dir,dps*dt,true);
  if(!bloqueo)return;
  const d=bloqueo*dps*ef*D.dmg*dt*(fichaJugador().capacidades?.dañoRecibido??1);P.hp=Math.max(0,P.hp-d);if(q?.drena)cura(false,d*q.drena);P.hurtT=simTime;tmp.copy(dir).setY(0);if(tmp.lengthSq()>1e-6)P.knock.addScaledVector(tmp.normalize(),dt*3*bloqueo);mem.rDealt+=d;
  camKick=Math.max(camKick,.15);if(Math.random()<dt*12)burst(point,white,3,.6);
  if(P.hp<=0)playerKO();else if(dejaEstado(q,dt))infecta(true,q.estado)
 }
 function playerKO(){
  guardia.reinicia();
  limpiaEstado(P.estado);P.ko=true;P.koT=0;action=queue=null;S.losses++;S.a=null;S.block=0;levitate=false;
  say('K.O. · Te ganó '+C.label,2.6);play('wave',.6,.62);voice('grito',.5);
  shake=.1;hitStop=.12;slowMo=1.4;camKick=1
 }

 // ---------- daño al rival ----------
 function damage(dmg,kind,point,dir,kb=1.5,tick=false,q,dt){
  if(!active||S.ko||S.hidden>0)return false;
  if(S.a&&S.a.id==='dash'&&S.a.p<.55){if(!tick&&simTime-S.lastHitT>.3){say('¡Lo esquivó!',.45);S.lastHitT=simTime}return false}
  if(kind!=='melee')dmg*=fichaJugador().capacidades?.multiplicadorEspeciales??1;
  const ef=eficacia(q?.tipo,C);avisaEficacia(S,ef);dmg*=ef*(kind==='melee'?golpes(P):1);
  let m=1;
  if(S.block>0){m=.22;S.energy=Math.max(0,S.energy-dmg*.7);if(!tick||Math.random()<.2){ring(point,dir.clone().negate(),0x9fd0ff,.6,.25);play('wall',.35,1.5,point)}}
  const d=dmg*m;S.hp=Math.max(0,S.hp-d);if(q?.drena)cura(true,d*q.drena);S.pressure+=d;
  if(kind==='melee')mem.mTaken+=d;else mem.rTaken+=d;
  if(!tick){
  actor().hit?.({daño:d,dir,punto:point,tipo:kind,empuje:kb});
   S.flinch=Math.min(1,S.flinch+(C.cap.tambaleo??1)*(.45+d*.05));tmp.copy(dir).setY(0);if(tmp.lengthSq()>1e-6)S.knock.addScaledVector(tmp.normalize(),kb*(C.cap.retroceso??1)*(S.block>0?.3:1));
   if(d>=6&&!C.cap.resisteInterrupciones&&S.a&&S.a.i>=0&&S.a.p<S.a.hit&&S.a.id!=='wave'){S.a=null;if(held)held.visible=false}
   voice('hm',.42,.55);camKick=Math.max(camKick,.2+d*.035);if(d>=5)hitStop=Math.max(hitStop,.03+Math.min(.05,d*.004));
   if(simTime-P.comboT<1.3)P.combo++;else P.combo=1;P.comboT=simTime;if(P.combo>=2)say('Combo ×'+P.combo,.8)
  }else S.flinch=Math.min(.5,S.flinch+.04);
  if(S.hp<=0)rivalKO();else if(S.block<=0&&dejaEstado(q,dt))infecta(false,q.estado);   // la barrera también protege de los estados
  return true
 }
 function rivalKO(){
  limpiaEstado(S.estado);S.ko=true;S.koT=0;S.a=null;S.block=0;S.wins++;if(held)held.visible=false;if(beamG)beamG.visible=false;
  say('¡K.O.! · ¡Ganaste!',2.4);voice('grito',.55);play('wave',.5,.7);shake=.1;hitStop=.12;slowMo=1.4;camKick=1
 }
 // golpes cuerpo a cuerpo del jugador (se llama desde kinetic)
 function melee(a,point){
  if(!active||S.ko||a.i<0||a.i>2||a.hitRival)return;
  const p=a.p,h=a.hit;if(p<h*.6||p>h+.16)return;
  const r=ATQ(a.id).alcance||1,d=flat(pos,S.pos);
  if(d>r+C.rad)return;
  if(a.id!=='tail'&&Math.abs(angDiff(yawTo(pos,S.pos),face))>1.15)return;
  const lo=pos.y+pH()*(fichaJugador().capacidades?.golpesBajos?0:.15),hi=pos.y+pH()*.9;if(Math.min(hi,S.pos.y+C.tall)-Math.max(lo,S.pos.y)<.05)return;
  a.hitRival=true;
  const at=chest(vec());at.y=clamp(point.y,S.pos.y+C.tall*.15,S.pos.y+C.tall*.85);at.lerp(point,.35);
  const dir=vec(S.pos.x-pos.x,0,S.pos.z-pos.z);if(dir.lengthSq()<1e-6)dir.set(Math.sin(face),0,Math.cos(face));dir.normalize();
  const dmg=(ATQ(a.id).daño??0)*(a.contra?1.45:1);
  if(damage(dmg,'melee',at,dir,1.3+dmg*.2,false,ATQ(a.id))){
  if(a.contra){ring(at,dir,0xffd779,1.04,.29);burst(at,0xffc459,15,1.1);say('¡Contraataque!',.74);hitStop=Math.max(hitStop,.058)}
   if(actorJugador().impacto){actorJugador().impacto(vec(S.pos.x,.008,S.pos.z));hitStop=Math.max(hitStop,.07+dmg*.002)}
   burst(at,efectosJugador().golpe,14+dmg,.85);flare(at,efectosJugador().destello,1+dmg*.08,.2);ring(at,dir.clone().negate(),white,.3+dmg*.03,.22);
   play(efectosJugador().sonidos[a.id],efectosJugador().impacto.volumen,(efectosJugador().impacto.tono[0]+efectosJugador().impacto.tono[1])/2,at);
   tone(95,42,.16,.12,'sine');shake=Math.max(shake,.04+dmg*.004);a.rebound=.35;a.normal=dir.clone().negate()
  }
 }
 const alive=()=>active&&!S.ko&&S.hidden<=0;
 const hitSphere=(p,r)=>alive()&&inCapsule(p,r,S.pos,C.rad,C.tall);
 const ray=(o,d,max)=>alive()?rayCyl(o,d,S.pos,C.rad,C.tall,max):Infinity;
 function beamTick(point,dir,dps,key,q){
  const last=P[key];P[key]=simTime;const dt=last>0?Math.min(.05,simTime-last):0;
  if(dt>0&&damage(dps*dt,'ranged',point,dir,0,true,q,dt)&&Math.random()<dt*14)burst(point,efectosJugador().chispa,3,.6)
 }
 function blast(center,range,dmg,q){
  if(!alive())return;const d=flat(center,S.pos);if(d>range||S.pos.y>center.y+2.5)return;
  const dir=vec(S.pos.x-center.x,0,S.pos.z-center.z);if(dir.lengthSq()<1e-4)dir.set(0,0,1);dir.normalize();
  const sitio=chest(vec());
  if(damage(dmg*(1-.55*d/range),'ranged',sitio,dir,(3+4*(1-d/range))*(q?.empuje??1),false,q)&&efectosJugador().onda?.hada){
   magiaHada.impacto(sitio,5,.92);play('brilloCae',.77,1,sitio)
  }
 }
 function ringHit(center,r,top){if(!alive()||S.pos.y>top)return false;return Math.abs(flat(center,S.pos)-r)<.45}
 function target(){if(!alive()||P.ko)return null;const t=chest(vec());return flat(t,pos)<15?t:null}
 function assist(a){
  const t=target();if(!t||aim)return;
  const d=flat(t,pos),yaw=yawTo(pos,t),view=Math.abs(angDiff(yaw,camYaw+PI)),body=Math.abs(angDiff(yaw,face));
  if(a.i>=3&&(view<.6||(d<8&&body<1.05))){a.lock=true;a.goal=t;a.gyaw=yaw}
  else if(a.i>=0&&a.i<3&&d<3.4&&(body<1.9||view<.9))a.gyaw=yaw
 }
 function lock(a){if(!a.lock)return;const t=target();if(!t){a.lock=false;return}a.goal=t;a.gyaw=yawTo(pos,t)}

 // ---------- acciones del rival ----------
 function start(id,extra={}){
  if(S.a||S.ko||S.hidden>0)return false;
  const gasta=coste(id);if(gasta&&S.energy<gasta)return false;
  S.energy-=gasta;
  const i=IDX[id];
  S.a=Object.assign({i,id,p:0,age:0,c:0,dur:C.ataques[id].duracion??moves[id][0]/QUICK[id],hit:moves[id][1],propio:i<3||efectoPropio(actor(),C.ataques[id]),fired:false,struck:false,hold:0,rayLeft:0,sustain:0,dir:null,err:vec(Math.random()-.5,(Math.random()-.5)*.4,Math.random()-.5)},extra);
  S.block=0;S.charging=false;prevTip=null;
  actor().attack(id,S.a,voice);   // voz y sonidos propios del personaje al empezar el ataque
  if(i>=3){if(!(actor().efectosPropios&&S.a.propio))play(C.fx.sonidos.carga,.5,1.02-i*.025,chest(vt))}
  else if(i>=0)play(C.fx.sonidos.aire,.7,{jab:1.43,cross:1.3,upper:1,kick:.88,tail:.74}[id]*C.fx.impacto.tonoAire,chest(vt));
  else play(C.fx.sonidos.impulso,.45,1.2,chest(vt));
  return true
 }
 function dodge(dir){
  if(S.ko||S.hidden>0||S.cd.dash>0)return false;
  if(S.a&&S.a.id!=='dash'&&S.a.p>S.a.hit*.7)return false;
  S.a=null;if(held)held.visible=false;
  start('dash',{dir:dir.clone().setY(0).normalize()});S.cd.dash=.6;return true
 }
 // esquiva en vertical (solo Mewtwo, que vuela)
 function vdodge(){
  if(!vertical()||S.cd.dash>0||S.ko||S.hidden>0)return false;S.cd.dash=.6;
  const up=S.pos.y<1.2||Math.random()<.6;S.vy+=up?6.5:-5;S.altGoal=clamp(S.pos.y+(up?1.4:-1.2),rFloor(),5);S.altT=1.2;
  flare(chest(vec()),C.col,1.2,.18);ring(chest(vec()),UP,C.col,.8,.25);play(C.fx.sonidos.impulso,.45,1.5,chest(vt));return true
 }
 function teleport(behind){
  if(!C.cap.teletransporte||S.cd.tele>0||S.energy<15||S.ko)return false;
  let dest;
  if(behind){const f=vec(Math.sin(face),0,Math.cos(face));dest=pos.clone().addScaledVector(f,-1.5)}
  else{let best=null,sc=-1e9;for(let k=0;k<10;k++){const a=k/10*TAU,p=pos.clone().add(vec(Math.sin(a)*5.2,0,Math.cos(a)*5.2));p.x=clamp(p.x,-C.limite+.8,C.limite-.8);p.z=clamp(p.z,-C.limite+.8,C.limite-.8);const s=flat(p,pos)+wallRoom(p)*.9+Math.random()*.5-flat(p,S.pos)*.1;if(s>sc){sc=s;best=p}}dest=best}
  dest.x=clamp(dest.x,-C.limite+.4,C.limite-.4);dest.z=clamp(dest.z,-C.limite+.4,C.limite-.4);dest.y=C.cap.levita?Math.max(rFloor(),behind?pos.y:S.pos.y):0;
  teleFx(S.pos);S.a=null;if(held)held.visible=false;S.hidden=.2;S.tele=dest;S.cd.tele=6.5-D.tele*2.5;S.energy-=15;S.block=0;S.altGoal=dest.y;return true
 }
 function guard(t){if(S.energy<10||S.ko)return false;if(S.a&&S.a.id!=='dash'&&S.a.p>.15)return false;S.a=null;if(held)held.visible=false;S.block=Math.max(S.block,t);S.cd.block=1.2;return true}
 function jump(){if(C.cap.levita||S.pos.y>.02||S.cd.jump>0)return false;S.vy=C.cap.salto;S.cd.jump=.9;play(C.fx.sonidos.aire,.5,.85,S.pos);return true}
 function sideStep(threat){
  const side=vec(-threat.z,0,threat.x).normalize(),a=S.pos.clone().addScaledVector(side,1.6),b=S.pos.clone().addScaledVector(side,-1.6);
  return wallRoom(a)+Math.random()*.6>wallRoom(b)?side:side.negate()
 }

 // ---------- percepción y reacciones ----------
 function perceive(dist){
  if(action!==S.seen){
   S.seen=action;const a=action;
   if(a&&a.i>=0&&!P.ko){
    let resp=null;const roll=Math.random();
    if(a.i<=2&&dist<(ATQ(a.id).alcance||1.4)+1.4){
     if(roll<D.dodge*.75)resp=vertical()&&Math.random()<.3?'vertical':'dodgeBack';else if(roll<D.dodge*.75+D.block)resp='block';else if(Math.random()<D.punish*.45&&dist<1.8)resp='counter'
    }else if(a.i===4&&dist<11)resp=roll<D.dodge?(vertical()&&Math.random()<.4?'vertical':'strafe'):roll<D.dodge+D.block*.6?'block':null;
    else if(a.i===5&&dist<(ATQ('wave').radio??2.6)+.8)resp=roll<D.dodge*.6?(vertical()?'vertical':'away'):roll<D.dodge*.6+D.tele*.5?'tele':roll<D.dodge*.6+D.tele*.5+D.block?'block':null;
    if(resp)S.react={t:simTime+D.react*(.75+.5*Math.random()),resp,a}
   }
  }
  if(S.react&&simTime>=S.react.t){
   const {resp,a}=S.react;S.react=null;
   if(a===action||resp==='counter'){
    const from=vec(S.pos.x-pos.x,0,S.pos.z-pos.z);if(from.lengthSq()<1e-6)from.set(1,0,0);from.normalize();
    if(resp==='dodgeBack')dodge(from.clone().add(sideStep(from).multiplyScalar(.8)));
    else if(resp==='block')guard(.55+.3*Math.random());
    else if(resp==='counter'){if(!S.a&&vertOk())start('jab')}
    else if(resp==='strafe')dodge(sideStep(from));
    else if(resp==='vertical'){if(!vdodge())dodge(sideStep(from))}
    else if(resp==='away'){if(!dodge(from))guard(.7)}
    else if(resp==='tele'){if(!teleport(false)&&!dodge(from))guard(.7)}
   }
  }
  const c=chest(tmp2);
  const check=(p,v,r,tag)=>{
   if(tag.aiSeen)return;const rx=p.x-c.x,ry=p.y-c.y,rz=p.z-c.z,vv=v.x*v.x+v.y*v.y+v.z*v.z;if(vv<1e-4)return;
   const t=-(rx*v.x+ry*v.y+rz*v.z)/vv;if(t<0||t>.9)return;
   const mx=rx+v.x*t,my=ry+v.y*t,mz=rz+v.z*t;if(Math.hypot(mx,mz)>C.rad+r+.35||Math.abs(my)>C.tall*.7)return;
   tag.aiSeen=true;if(t<D.react*.6)return;
   const roll=Math.random();
   if(roll<D.dodge){if(vertical()&&Math.random()<.35)vdodge();else{vt.set(v.x,0,v.z);if(vt.lengthSq()<1e-6)vt.set(1,0,0);dodge(sideStep(vt.normalize()))}}
   else if(roll<D.dodge+D.tele*.35)teleport(Math.random()<D.aggr*.5);
   else if(roll<D.dodge+D.tele*.35+D.block)guard(.6)
  };
  for(const b of balls)check(b.o.position,tmp3.copy(b.d).multiplyScalar((9+8*b.c)*b.v),b.o.scale.x,b);
  for(const b of pyro.embers())if(!(b.delay>0))check(b.pt,tmp3.copy(b.d).multiplyScalar(9+9*b.c),b.r,b);
  // Giro Fuego del jugador: Mewtwo sube, Charmander salta
  for(const s of pyro.storms()){if(s.aiSeen)continue;const r=.26+2.1*clamp(s.life/1.29),d=flat(s.center,S.pos);if(d-r<1.2&&d>r-.3){s.aiSeen=true;if(Math.random()<D.dodge+.15){if(C.cap.levita){S.altGoal=1.8;S.altT=1.6}else jump()}}}
 }

 // ---------- decisión: plan por utilidad ----------
 function choosePlan(dist){
  const hpF=S.hp/S.max,pF=P.hp/P.max,press=Math.min(1.5,S.pressure/18);
  const mEff=(mem.mDealt+6)/(mem.mDealt+mem.mTaken+12),rEff=(mem.rDealt+6)/(mem.rDealt+mem.rTaken+12);
  // un Charmander no alcanza a quien vuela alto: entonces prefiere el fuego
  const reachable=C.cap.levita||pos.y<1.05;
  const U={
   melee:D.aggr*1.25*(.5+mEff)*(dist<3.5?1.25:1)*(hpF<.3?.7:1)*(pF<.3?1.3:1)*(reachable?1:.05),
   ranged:(1.15-D.aggr*.55)*(.5+rEff)*(S.energy>18?1:.2)*(dist>3.5?1.2:.85)*(reachable?1:1.8),
   retreat:hpF<.35?.25+press*.9:press*.3,
   charge:S.energy<30?(dist>5.5?1:.3)*(1-Math.min(1,press)):0
  };
  let best='melee',bv=-1;
  for(const k in U){const v=U[k]*(.85+.3*Math.random())*(k===S.plan?1.15:1);if(v>bv){bv=v;best=k}}
  if(best!==S.plan){S.plan=best;S.comboLeft=0}
  // altura (Mewtwo): para golpear se pone a tu altura; a distancia busca ventaja; huyendo sube
  if(C.cap.levita&&S.altT<=0){
   if(S.plan==='melee')S.altGoal=Math.max(rFloor(),pos.y-(pH()<1?.25:0));
   else if(S.plan==='ranged'){const r=Math.random(),hi=pos.y>1?pos.y+.6:0;S.altGoal=clamp(Math.max(hi,r<.35?rFloor():r<.7?1.4:2.5),rFloor(),5.2);S.altT=2.5+Math.random()*2}
   else if(S.plan==='retreat'){S.altGoal=Math.random()<.6?2.4:rFloor();S.altT=2}
   else S.altGoal=rFloor()
  }
 }

 // ---------- intención de movimiento y ataques según el plan ----------
 const want=vec();
 function act(dt,dist,dirP){
  want.set(0,0,0);let speed=0;
  if(P.ko){S.charging=false;return 0}
  S.strafeT-=dt;if(S.strafeT<=0){S.strafe=Math.random()<.5?-1:1;S.strafeT=.9+Math.random()*1.6}
  const tang=tangV.set(-dirP.z,0,dirP.x).multiplyScalar(S.strafe);
  const engage=(C.cap.golpesBajos&&pH()<1.2?C.distanciaBajo:C.engage)+pR()*.3,canHit=vertOk();
  // en cuerpo a cuerpo Mewtwo sigue tu altura de forma continua (no golpea desde abajo)
  if(C.cap.levita&&(S.plan==='melee'||S.plan==='neutral')&&S.altT<=0)S.altGoal=Math.max(rFloor(),pos.y-(pH()<1?.25:0));
  if(S.a&&S.a.i>=0&&S.a.i<3&&S.comboLeft>0&&S.a.p>=peel(S.a)&&dist<engage+.6&&canHit){S.a=null;start(COMBO[S.comboIdx++%5]);if(--S.comboLeft<=0)S.cd.act=.35+Math.random()*.45*(1.2-D.aggr)}
  const busy=!!S.a||S.block>0;
  // castigo: el jugador falla un ataque o se queda vendido
  if(!busy&&action&&dist<2.6&&action.i>=0&&action.p>action.hit+.08&&!action.contact&&!action.hitRival&&!action.punished){
   action.punished=true;if(Math.random()<D.punish){if(dist>1.5||!canHit)dodge(dirP);else{S.comboLeft=1+Math.floor(Math.random()*D.combo);S.comboIdx=0;start(COMBO[S.comboIdx++]);S.comboLeft--}}
  }
  if(S.plan==='charge'){
   S.charging=!busy&&dist>4&&!(action&&action.i>=3);
   if(S.charging){S.energy=Math.min(100,S.energy+dt*30);if(S.energy>=95)S.plan='neutral'}
   else if(dist<4)S.plan='ranged';
   want.copy(tang).multiplyScalar(.15);speed=.2
  }else S.charging=false;
  if(S.plan==='melee'||S.plan==='neutral'){
   if(dist>engage+.15){
    want.copy(dirP);if(dist>2.6)want.addScaledVector(tang,.5).normalize();
    speed=1;
    if(!busy&&dist>2.4&&dist<5&&S.cd.act<=0&&Math.random()<.4*D.aggr){dodge(dirP);S.cd.act=.6}
   }else if(dist<engage*.62){want.copy(dirP).negate();speed=.5}
   else{want.copy(tang).multiplyScalar(.35);speed=.45}
   // Charmander: si estás a poca altura, salta para alcanzarte
   if(!C.cap.levita&&!busy&&pos.y>.18&&pos.y<1.05&&dist<1.7)jump();
   if(!busy&&dist<=engage+.25&&S.cd.act<=0&&canHit){
    if(S.comboLeft<=0){
     if(Math.random()<.18*(1-D.aggr)+.04){S.cd.act=.25+Math.random()*.3;want.copy(dirP).negate();speed=.7}// amago
     else{S.comboLeft=1+Math.floor(Math.random()*D.combo);S.comboIdx=0}
    }
    if(S.comboLeft>0){start(COMBO[S.comboIdx++%5]);if(--S.comboLeft<=0)S.cd.act=.35+Math.random()*.45*(1.2-D.aggr)}
   }
  }
  if(S.plan==='ranged'){
   const [lo,hi]=C.band,radial=dist<lo?-1:dist>hi?1:0;
   want.copy(dirP).multiplyScalar(radial).addScaledVector(tang,.9);speed=dist<2.6?1:.75;
   if(!busy&&S.cd.act<=0){
    // cuenta con las ventajas de tipo: usa más el especial que más daño te hace
    const gana=id=>clamp(eficacia(C.ataques[id].tipo,fichaJugador()),.3,1.5);
    const r=Math.random(),waveOk=C.cap.levita?Math.abs(pos.y-S.pos.y)<2.5:pos.y<1.2;
    if(dist<C.waveR*.85&&S.energy>=coste('wave')&&S.cd.wave<=0&&r<.55*gana('wave')&&waveOk){start('wave');S.cd.wave=5}
    else if(S.energy>=coste('orb')&&S.cd.orb<=0&&r<.6*gana('orb')){start('orb',{hold:clamp(.15+Math.random()*.6+(dist>6?.3:0))*(1.2-D.aim)});S.cd.orb=1+Math.random()*1}
    else if(S.energy>=coste('ray')&&S.cd.ray<=0&&dist>2&&dist<9.5&&r<.85*gana('ray')){start('ray',{rayLeft:.3+Math.random()*1.1*D.aggr});S.cd.ray=2.6+Math.random()*2}
    S.cd.act=.22+Math.random()*.4
   }
  }
  if(S.plan==='retreat'){
   want.copy(dirP).negate().addScaledVector(tang,.6);speed=dist<4?1:.6;
   if(!busy&&dist<2.3){
    const r=Math.random();
    if(S.energy>=coste('wave')&&S.cd.wave<=0&&r<.45){start('wave');S.cd.wave=5}
    else if(!(r<.45+D.tele*.4&&teleport(false))&&S.cd.block<=0)guard(.6)
   }
   if(dist>6.5&&S.energy<60)S.plan='charge'
  }
  // paredes: se aparta y, si le acorralan, escapa
  const edge=6.1;
  for(const k of ['x','z'])if(Math.abs(S.pos[k])>edge)want[k]-=Math.sign(S.pos[k])*(Math.abs(S.pos[k])-edge)*1.4;
  if(wallRoom(S.pos)<.9&&dist<2.2&&!busy&&Math.random()<dt*3){if(!(Math.random()<D.tele&&teleport(Math.random()<D.aggr)))dodge(vt.set(-S.pos.x,0,-S.pos.z).normalize().add(tang).normalize())}
  if(want.lengthSq()>1)want.normalize();
  return speed
 }

 // ---------- proyectiles del Mewtwo rival ----------
 function aimPoint(t,err){
  const p=vec(pos.x,pChest(),pos.z).addScaledVector(vel,t*.8);
  const e=D.aim*(.4+flat(p,S.pos)*.12);if(err)p.addScaledVector(err,e);return p
 }
 function updateShots(dt){
  for(let j=shots.length-1;j>=0;j--){
   const b=shots[j],o=b.o;
   if(b.espera>0){b.espera-=dt;if(b.espera>0)continue;o.visible=true}
   guia(b,P.ko?null:vec(pos.x,pChest(),pos.z),dt);
   const ds=Math.min(b.distance,b.v*(8+8*b.c)*1.2*(1+.51*ramp(b.elapsed,0,.193))*dt);b.elapsed+=dt;o.position.addScaledVector(b.d,ds);b.distance-=ds;b.life+=dt;spin(o,simTime,C.fx.esfera);
   if(C.fx.esfera.lunar){if(b.life>(mobile?.044:.024)){magiaHada.estela(o.position,o.scale.x);b.life=0}}else if(b.life>.035){flare(o.position,C.fx.esfera.estela,.9+.6*b.c,.22);b.life=0}
   if(!P.ko&&inCapsule(o.position,o.scale.x*.85,pos,pR(),pH())){
    if(hurtPlayer(C.orb[0]+C.orb[1]*b.c,b.d,(2.5+3*b.c)*(b.q.empuje??1),o.position.clone(),'ranged',C.fx.sonidos.pared,b.q)){if(C.fx.esfera.lunar)golpeLunar(o.position,b.d.clone().negate(),.86+b.c*.76);else impact(o.position.clone(),b.d.clone().negate(),C.fx.esfera.impacto,.8+b.c*.7,C.fx);remove(o);shots.splice(j,1);continue}
   }
   if(b.distance<.001){if(C.fx.esfera.lunar)golpeLunar(b.wall,b.n,.94+.93*b.c);else impact(b.wall,b.n,C.fx.esfera.impacto,.9+b.c,C.fx);remove(o);shots.splice(j,1)}
  }
 }

 // ---------- bucle principal ----------
 function update(dt){
  if(!held)return;
  updateShots(dt);
  if(!active){hielos.forEach(h=>h.visible=false);return}
  estados(dt);
  P.inv=Math.max(0,P.inv-dt);
  empujaFisica(pos,P.knock,dt);enSala(pos,fichaJugador().cuerpo.limiteSala,P.knock);
  if(P.ko){
   P.koT+=dt;player.rotation.x=-1.25*Math.pow(ramp(P.koT,0,.6),2)*(1-ramp(P.koT,2.6,3));
   if(P.koT>3){if(ruta.resolver(false))return;P.ko=false;player.rotation.x=0;P.hp=P.max;chips.hp=1;limpiaEstado(P.estado);limpiaEstado(S.estado);S.hp=S.max;S.energy=100;teleFx(S.pos);S.pos.copy(spawnPoint());S.pos.y=rFloor();S.vy=0;S.altGoal=S.pos.y;S.a=null;say('¡Otra ronda!',1.2)}
  }
  for(const k in S.cd)S.cd[k]=Math.max(0,S.cd[k]-dt);S.altT=Math.max(0,S.altT-dt);
  S.pressure*=Math.exp(-dt/1.6);for(const k in mem)mem[k]*=Math.exp(-dt/30);
  S.energy=Math.min(100,S.energy+dt*(S.a?2.5:9));
  if(S.ko)return koUpdate(dt);
  if(S.hidden>0){S.hidden-=dt;showModel();if(blob)blob.visible=false;if(S.hidden<=0){S.pos.copy(S.tele);S.face=yawTo(S.pos,pos);S.vy=0;teleFx(S.pos);showModel();S.vel.set(0,0,0)}else return}
  const toP=tmp2.set(pos.x-S.pos.x,0,pos.z-S.pos.z),dist=Math.max(.001,toP.length()),dirP=toP.clone().divideScalar(dist);
  const helado=quieto(S);
  if(!helado)perceive(dist);
  S.think-=dt;if(S.think<=0&&!helado){S.think=D.think*(.75+.5*Math.random());choosePlan(dist)}
  const a=S.a;
  if(a){
   a.age+=dt;
   if(a.id==='orb'&&a.p>=.265&&a.hold>0){a.c=Math.min(1,a.c+.72*dt);a.hold-=dt}
   else if(a.id==='ray'&&a.p>=.6&&a.rayLeft>0&&S.energy>1.5){a.rayLeft-=dt;a.sustain+=dt;S.energy-=dt*.875*(C.ataques.ray.gasto??16)}
   else a.p=Math.min(1,a.p+dt/a.dur);
   if(actor().efectosPropios&&a.propio&&(a.i===3||a.i===4)){
    // el fuego del Charmander rival apunta a ti (Ascuas: a donde vas a estar; Lanzallamas: te sigue con giro limitado)
    const mouth=actor().getAttachments().boca();
    if(a.i===3)a.goal=aimPoint(flat(mouth,pos)/12,a.err);
    else{const w=vec(pos.x,pChest(),pos.z).sub(mouth).normalize();if(!a.dir)a.dir=w.clone();a.dir.lerp(w,1-Math.exp(-dt*D.track*.9)).normalize();a.goal=mouth.clone().addScaledVector(a.dir,10)}
   }
  }
  let speed=helado?0:act(dt,dist,dirP);
  if(S.block>0){S.block-=dt;S.energy=Math.max(0,S.energy-dt*14);speed*=.3;if(S.energy<=0)S.block=0}
  // movimiento (mismas velocidades que el jugador)
  const slow=a?pulse(a.p,0,a.i===-1?.084:.235,a.i===-1?.75:.82,1):0;
  const fl=rFloor(),alt=clamp((S.pos.y-fl)*1.2);
  let top=lerp(1,a?.i===3?.95:a?.i===4?.82:a?.i===5?.55:a?.i===-1?0:.5,slow)*(C.cap.levita?lerp(C.speed,C.speedAir,alt):C.speed)*D.speed*ritmo(S)*(speed>.95&&dist>4?1.25:1);
  if(S.charging)top=0;
  S.vel.lerp(tmp.copy(want).multiplyScalar(top*speed),1-Math.exp(-dt*(want.lengthSq()>.01?C.cap.aceleracion:C.cap.frenado)));
  S.pos.addScaledVector(S.vel,dt);
  S.fwdV.set(Math.sin(S.face),0,Math.cos(S.face));
  if(a&&a.i===-1)S.pos.addScaledVector(a.dir,(C.cap.velocidadEsquiva??12.6)*pulse(a.p,0,.184,.53,.95)*dt);
  else if(a&&a.i>=0&&a.i<3)S.pos.addScaledVector(S.fwdV,[2.14,1.73,1.35][a.i]*pulse(a.p,.12,a.hit-.061,a.hit,a.hit+.144)*dt*(dist>C.rad+pR()+.25?1:0)*(C.cap.avanceGolpe?.[a.i]??1));
  empujaFisica(S.pos,S.knock,dt);enSala(S.pos,C.limite,S.vel,S.knock);
  // los cuerpos no se atraviesan: el más ligero se aparta más (masa de la ficha)
  const mio=fichaJugador();
  separaCuerpos({pos:S.pos,radio:C.rad,alto:C.tall,masa:C.cap.masa??50,limite:C.limite},{pos,radio:pR(),alto:pH(),masa:mio.capacidades?.masa??50,limite:mio.cuerpo.limiteSala},dt);
  // altura: Mewtwo flota siempre y sube o baja con un muelle suave; Charmander salta con gravedad
  cuerpo.impactoAterrizaje=0;
  if(C.cap.levita){const q=muelleFisica(S.pos.y,S.vy,Math.max(fl,S.altGoal),26,7.5,dt);S.pos.y=q.y;S.vy=q.vy;if(S.pos.y<fl){S.pos.y=fl;if(S.vy<0)S.vy=0}if(S.pos.y>5.6){S.pos.y=5.6;S.vy=Math.min(0,S.vy)}}
  else{const q=caeFisica(S.pos.y,S.vy,dt);S.pos.y=q.y;S.vy=q.vy;if(S.pos.y<=0){if(S.vy<-2.1){S.landT=0;cuerpo.impactoAterrizaje=-S.vy;if(C.fx.sonidos.caida)play(C.fx.sonidos.caida,.6,.85,S.pos)}S.pos.y=S.vy=0}}
  S.flight=C.cap.levita?1:lerp(S.flight,clamp(S.pos.y*2.8),1-Math.exp(-10*dt));S.landT+=dt;S.land=pulse(S.landT,0,.086,.093,.36);
  // orientación
  const fleeing=S.plan==='retreat'&&speed>.75&&dist>3&&!a;
  const goalYaw=helado?S.face:fleeing?Math.atan2(want.x,want.z):a&&a.i===-1?S.face:yawTo(S.pos,pos);
  const diff=angDiff(goalYaw,S.face),rate=a&&a.i===4?D.track:13;
  const giro=C.cap.velocidadGiro??13.5,acel=(C.cap.aceleracionGiro??110)*dt,des=clamp(diff*rate,-giro,giro);S.yawRate+=clamp(des-S.yawRate,-acel,acel);if(S.yawRate*diff>=0&&Math.abs(S.yawRate*dt)>Math.abs(diff))S.yawRate=diff/dt;
  S.face+=S.yawRate*dt;S.turn=lerp(S.turn,clamp(S.yawRate*.112,-1,1),1-Math.exp(-9*dt));
  S.pitch=lerp(S.pitch,clamp(Math.atan2(pChest()-(S.pos.y+C.chest+.1),dist),-.6,.5),1-Math.exp(-dt*8));
  const pace=Math.hypot(S.vel.x,S.vel.z);S.run=lerp(S.run,clamp(pace/C.speedRef),1-Math.exp(-dt*12));
  S.chargeMix=lerp(S.chargeMix,S.charging?1:0,1-Math.exp(-dt*5));
  S.flinch=Math.max(0,S.flinch-dt*3.2);
  animateActor(dt,a,pace);
  if(blob){blob.visible=true;blob.scale.setScalar(C.sombra);blob.position.set(S.pos.x,.012,S.pos.z);blob.material.opacity=.34/(1+1.4*S.pos.y)}
  effects(dt,dist,dirP);
  shield.visible=S.block>0;if(S.block>0){chest(shield.position);shield.scale.setScalar(C.tall*.6);shield.material.uniforms.alpha.value=Math.min(1,S.block*4);shield.material.uniforms.age.value=simTime}
  if(S.charging&&C.cap.levita&&Math.floor(simTime*9)!==Math.floor((simTime-dt)*9)){const c=chest(vec());c.x+=(Math.random()-.5)*.7;c.z+=(Math.random()-.5)*.7;c.y-=.9;const s=sprite(C.col,.12);s.position.copy(c);fade(s,.5,(t,d)=>{s.position.y+=d*2.4;s.material.opacity=1-t});if(Math.random()<.25)ring(vec(S.pos.x,.03,S.pos.z),UP,C.col,1.1,.45,.6)}
  if(C.cap.levita&&Math.floor(simTime*5)!==Math.floor((simTime-dt)*5))flare(vec(S.pos.x,Math.max(.03,S.pos.y-.08),S.pos.z),C.col,.5+.3*S.run,.25);
  if(S.a&&S.a.p>=1)S.a=null
 }
 // Rellena el estado del cuerpo con el del rival y anima su instancia (un solo reloj de pasos: S.phase).
 function animateActor(dt,a,pace){
  const x=actor(),c=cuerpo,cad=x.cadence(pace,S.yawRate);S.phase+=dt*cad;
  c.tiempo=simTime;c.pos.copy(S.pos);c.vel.copy(S.vel);c.adelante.copy(S.fwdV);c.cara=S.face;c.giro=S.yawRate;c.viraje=S.turn;c.rapidez=pace;
  c.correr=S.run;c.vuelo=S.flight;c.aterrizaje=S.land;c.velocidadVertical=S.vy;c.enSuelo=S.pos.y<=rFloor()+.005;c.fasePaso=S.phase;c.cadencia=cad;
  c.inclinacion=S.pitch;c.accion=a;c.carga=S.chargeMix;c.saludo=0;c.aturdido=S.flinch;c.vozNivel=0;c.objetivo=C.cap.golpesBajos?vec(pos.x,pChest(),pos.z):null;
  c.bajo=lerp(c.bajo,c.objetivo&&pH()<1.2&&flat(S.pos,pos)<4.6?1:0,1-Math.exp(-dt*5));c.ko=0;
  x.animate(c,dt);x.updateAttack(dt,c)
 }
 // Un solo contacto físico por ataque. Los efectos propios (p. ej. fuego) ya los anima updateAttack.
 function effects(dt,dist,dirP){
  const a=S.a;if(!a){held.visible=false;beamG.visible=false;return}
  const {i,id,p,hit}=a,x=actor(),propios=x.efectosPropios&&a.propio;
  if(i>=0&&i<3){
   const tip=x.getContact(id,a)[0]?.punto;if(!tip)return;
   if(!propios){
    if(prevTip&&p>hit*.45&&p<hit+.13&&tip.distanceTo(prevTip)>.012)trail(prevTip,tip,C.col,.06);
    prevTip=tip
   }
   if(a.struck||p<hit)return;
   a.struck=true;
   const ang=Math.abs(angDiff(yawTo(S.pos,pos),S.face)),margen=propios?.05:.1;
   if(dist<C.reach[id]+pR()&&(id==='tail'||ang<(propios?1.1:1.05))&&vertOk(propios?.08:.05)){
    const pt=vec(pos.x,clamp(tip.y,pos.y+margen,pos.y+pH()-margen),pos.z).lerp(tip,.4);
    const fuerza=propios?1.1+C.hurt[id]*.17:1.4+C.hurt[id]*.2;
    hurtPlayer(C.hurt[id],dirP,fuerza,pt,'melee',C.fx.sonidos[id],C.ataques[id])
   }else if(!propios)play(C.fx.sonidos.aire,.35,[1.32,.82,.71][i],tip);
   return
  }
  if(propios)return;
  const ap=x.getAttachments(),sale=i>=3&&ap.disparo?.(),hands=sale?[sale,sale]:[ap.manoD(),ap.manoI()];
  if(i===-1&&p<.84&&Math.random()<.5)flare(chest(vec()),C.col,1.1,.14);
  if(i===3){
   if(p<hit){
    const size=(radioEsfera(C.fx,a.c))*ramp(p,0,.21),o=hands[0].clone().addScaledVector(dirP,.245+.226*a.c);o.y=Math.max(.1,o.y);
    held.visible=true;held.position.copy(o);held.scale.setScalar(size*(1+.026*Math.sin(simTime*13)));spin(held,simTime,C.fx.esfera);
    if(Math.random()<.4){const s=sprite(C.fx.esfera.carga,.1);const st=o.clone().add(vec(Math.random()-.5,Math.random()-.5,Math.random()-.5).multiplyScalar(.8));s.position.copy(st);fade(s,.22,t=>{s.position.lerpVectors(st,o,t);s.material.opacity=Math.sin(PI*t)})}
   }else if(!a.fired){
    a.fired=true;const q=C.ataques.orb,from=hands[0].clone().addScaledVector(dirP,.245+.226*a.c);from.y=Math.max(.12,from.y);
    const sp=(8+8*a.c)*1.2*(q.velocidad??1),t=flat(from,pos)/sp,d=aimPoint(t,a.err).sub(from).normalize();
    reparte(q,d,(dir,espera)=>{held.scale.setScalar(radioEsfera(C.fx,a.c));shots.push(proyectil(held,from,dir,a.c,q,espera));held=orbModel()});
    ring(from,d,C.fx.esfera.salida,.42+a.c*.35,.23,.7);play(C.fx.sonidos.orb,.7+.2*a.c,1.1-a.c*.35,from);voice(a.c>.6?'grito':'hah',.45);shake=Math.max(shake,.02)
   }
  }else held.visible=false;
  if(i===4&&p>=hit&&(p<.82||a.rayLeft>0)){
   const from=hands[0].clone().lerp(hands[1],.5);
   const w0=vec(pos.x,pChest(),pos.z).sub(from).normalize();
   if(!a.dir){a.dir=w0.clone().lerp(aimPoint(.1,a.err).sub(from).normalize(),.5).normalize();play(C.fx.sonidos.ray,.7,1,from);voice('grito',.38,.7)}
   a.dir.lerp(w0,1-Math.exp(-dt*D.track*.9)).normalize();
   const w=wallHit(from,a.dir);let len=w.dist,end=w.point;
   const hitP=rayCyl(from,a.dir,pos,pR(),pH(),len);
   if(hitP<len&&!P.ko){len=hitP;end=from.clone().addScaledVector(a.dir,len);playerTick(end,a.dir,C.ray,C.ataques.ray)}
   const v=Math.min(1,(p-hit)*30,a.rayLeft>0?1:(.82-p)*25)*(.98+.12*Math.sin(simTime*76));
   beamG.visible=v>.02;beamG.position.lerpVectors(from,end,.5);beamG.quaternion.setFromUnitVectors(UP,a.dir);beamG.scale.set(v*C.fx.rayo.ancho,len,v*C.fx.rayo.ancho);
   if(C.fx.rayo.mental)magiaHada.haz(from,a.dir,len,v,beamG.userData);else if(Math.random()<dt*12){burst(end,white,3,.6);flare(end,C.fx.rayo.impacto,1.1,.15)}
  }else beamG.visible=false;
  if(i===5&&!a.fired&&p>=hit){
   a.fired=true;const c=a.propio&&actor().quake?actor().quake():chest(vec()),q=C.ataques.wave,tono=C.fx.onda?.impacto??C.col;
   if(C.fx.onda?.hada)magiaHada.onda(c,C.waveR);
   for(let j=0;j<(C.fx.onda?.hada&&mobile?1:3);j++)ring(vec(c.x,Math.max(.06,S.pos.y),c.z),UP,j%2?white:tono,C.waveR-j*.4,.7+j*.08);
   const shell=mesh(orbG,shine(tono,.35));shell.position.copy(c);fade(shell,.55,t=>{shell.scale.setScalar(.2+C.waveR*(1-(1-t)**2));shell.material.opacity=.35*(1-t)});
   if(!C.fx.onda?.hada){burst(c,tono,40,1.5);flare(c,white,4,.4)}play(C.fx.sonidos.wave,.8,.95,c);voice('grito',.55);shake=Math.max(shake,.08);camKick=Math.max(camKick,.5);
   const pc=vec(pos.x,pChest(),pos.z),d=c.distanceTo(pc);if(d<C.waveR&&hurtPlayer(C.wave*(1-.5*d/C.waveR),dirP,5.5*(1-.4*d/C.waveR)*(q.empuje??1),pc,'ranged',C.fx.onda?.hada?'brilloCae':C.fx.sonidos.pared,q)&&C.fx.onda?.hada)magiaHada.impacto(pc,5,.92)
  }
  if(i===5&&p<hit&&Math.random()<.5){const c=chest(vec()),s=sprite(C.fx.onda?.impacto??C.col,.12),st=c.clone().add(vec(Math.random()-.5,Math.random()-.5,Math.random()-.5).multiplyScalar(2.2));s.position.copy(st);fade(s,.25,t=>{s.position.lerpVectors(st,c,t);s.material.opacity=Math.sin(PI*t)})}
 }
 function koUpdate(dt){
  S.koT+=dt;const fall=ramp(S.koT,0,.55);
  if(held)held.visible=false;if(beamG)beamG.visible=false;shield.visible=false;
  const x=actor();if(S.pos.y>0){const q=caeFisica(S.pos.y,S.vy,dt);S.pos.y=Math.max(0,q.y);S.vy=S.pos.y>0?q.vy:0}   // cae al suelo desde donde esté
  empujaFisica(S.pos,S.knock,dt);enSala(S.pos,C.limite,S.knock);if(blob){blob.position.x=S.pos.x;blob.position.z=S.pos.z}
  x.raiz.position.copy(S.pos);x.raiz.rotation.set(-1.4*fall*fall,S.face,0);cuerpo.accion=null;cuerpo.carga=0;x.updateAttack(dt,cuerpo)
  if(S.koT>1.6&&S.koT<2.2&&Math.random()<.6){const c=chest(vec());c.y=.3;const s=sprite(C.col,.14);s.position.copy(c).add(vec((Math.random()-.5)*1.4,0,(Math.random()-.5)*1.4));fade(s,.7,(t,d)=>{s.position.y+=d*2;s.material.opacity=1-t})}
  if(S.koT>2.2&&Object.values(actores).some(x=>x.raiz.visible)){for(const x of Object.values(actores))x.raiz.visible=false;if(blob)blob.visible=false;flare(chest(vec()),C.col,2.5,.3)}
  if(S.koT>4.2&&!ruta.resolver(true))spawn()
 }
 // vista de K.O. para la cámara: a quién mirar mientras dura
 function koView(){
  if(!active)return null;
  if(P.ko&&P.koT<2.7)return vec(pos.x,pos.y+fichaJugador().cuerpo.pecho*.85,pos.z);
  if(S.ko&&S.koT<2.3)return vec(S.pos.x,S.pos.y+C.chest*.85,S.pos.z);
  return null
 }
 return {ruta:ruta.activa,update,hud,melee,damage,hitSphere,ray,beamTick,blast,ringHit,target,assist,lock,koView,
  down:()=>active&&(P.ko||quieto(P)),ritmo:()=>active?ritmo(P):1,active:()=>active,toggle:()=>setActive(!active),
  // Para las pruebas automáticas (herramientas/probar.mjs): ver el estado del combate y hacer daño al jugador.
  estado:()=>({activo:active,personaje:charKey,nivel:level,hp:S.hp,max:S.max,ko:S.ko,pos:S.pos.toArray(),accion:S.a?.id||null,estado:S.estado.id,jugador:{estado:P.estado.id,hp:P.hp,max:P.max,ko:P.ko,golpes:{...P.golpes}}}),
  actor:()=>actor()||null,
  // Ataques elegidos en el menú (ui/ataques.js): quién es el rival y volver a leer sus especiales
  elegido:()=>({id:C.pid,forma:C.forma}),
  recarga(id){for(const [k,c] of Object.entries(CHARS))if(c.pid===id)CHARS[k]=perfil(id,c.forma);C=CHARS[charKey];if(active){S.a=null;clearShots();colorRayo(beamG,C.fx)}},
  golpeaJugador:(d,q)=>hurtPlayer(d,vec(0,0,1),1,vec(pos.x,pChest(),pos.z),'ranged',C.fx.sonidos.pared,q),
  reset(){if(active&&!S.ko&&!P.ko){limpiaEstado(P.estado);limpiaEstado(S.estado);S.pos.copy(spawnPoint());S.pos.y=rFloor();S.vy=0;S.altGoal=S.pos.y;S.a=null;S.vel.set(0,0,0);cuerpo.bajo=0;cuerpo.objetivo=null;actor().reset();clearShots()}}}
})();

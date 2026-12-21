// Rival: Mewtwo variocolor controlado por una IA.
// Usa su propio esqueleto (makeRig), su propio animador de golpes (createCombat) y su propia mirada, así que se
// mueve y ataca con las mismas animaciones que Mewtwo. Se activa con T, el botón de la barra o el menú de pausa.
//
// La IA:
//  · percibe con retraso (tiempo de reacción según la dificultad) los ataques que empiezas y los proyectiles que vienen;
//  · responde esquivando (impulso lateral con invulnerabilidad), con Barrera, contraatacando o teletransportándose;
//  · cada poco elige un plan por utilidad: cuerpo a cuerpo, a distancia, retirada o recargar energía;
//  · recuerda cuánto daño hace y recibe de cerca y de lejos, y se va inclinando por lo que le funciona contra ti;
//  · castiga tus ataques fallados, apunta la Bola Sombra a donde vas a estar, sigue con el Psicorrayo,
//    usa la Onda cuando le agobias, rodea en vez de ir en línea recta y evita quedarse en las esquinas.
const rival=(()=>{
 const DIFF={
  facil:{name:'Fácil',react:.45,think:.34,dodge:.22,block:.12,aggr:.42,aim:.55,combo:2,dmg:.65,hp:.85,tele:.15,punish:.25,speed:.86,track:1.1},
  normal:{name:'Normal',react:.3,think:.24,dodge:.45,block:.3,aggr:.58,aim:.3,combo:3,dmg:.9,hp:1,tele:.45,punish:.55,speed:1,track:1.6},
  dificil:{name:'Difícil',react:.19,think:.16,dodge:.68,block:.48,aggr:.7,aim:.14,combo:4,dmg:1.05,hp:1.2,tele:.7,punish:.8,speed:1.07,track:2.3},
  maestro:{name:'Maestro',react:.12,think:.11,dodge:.85,block:.62,aggr:.8,aim:.06,combo:5,dmg:1.2,hp:1.45,tele:.92,punish:1,speed:1.13,track:3.1}
 };
 let level='normal';try{const c=JSON.parse(localStorage.getItem('mewtwoRival'));if(c&&DIFF[c.level])level=c.level}catch{}
 let D=DIFF[level];
 const GREEN=0x55ffae,PALE=0xd9ffef,ROOM=7.72,RAD=.38,TALL=2.02;
 const COMBO=['jab','cross','upper','kick','tail'],QUICK={jab:1.14,cross:1.14,upper:1.12,kick:1.24,tail:1.26,orb:1,ray:1,wave:1,dash:1};
 const IDX={jab:0,cross:0,upper:0,kick:1,tail:2,orb:3,ray:4,wave:5,dash:-1},COST={orb:18,ray:12,wave:35};
 const REACH={jab:1.35,cross:1.42,upper:1.3,kick:1.55,tail:1.72};
 const HURT={jab:5,cross:6,upper:9,kick:10,tail:11};
 // daño que hace el jugador (Mewtwo / Charmander) con cada golpe
 const PLAYER_HIT={jab:[4,3.5],cross:[5,4],upper:[8,7],kick:[9,8.5],tail:[10,9]},PLAYER_REACH={jab:[1.35,.82],cross:[1.42,.82],upper:[1.3,.78],kick:[1.55,.95],tail:[1.72,1.02]};
 let R=null,active=false;
 const S={pos:vec(4.5,0,4.5),vel:vec(),knock:vec(),face:0,yawRate:0,turn:0,phase:0,run:0,flight:0,vy:0,land:0,landT:10,hoverY:0,
  hp:100,max:100,energy:100,a:null,cd:{orb:0,ray:0,wave:0,dash:0,tele:0,block:0,act:0},flinch:0,ko:false,koT:0,hidden:0,block:0,charging:false,pitch:0,
  plan:'neutral',planT:0,think:0,strafe:1,strafeT:0,comboLeft:0,comboIdx:0,spaceT:0,react:null,seen:null,pressure:0,stepNo:0,lastHitT:-9,wins:0,losses:0};
 const P={hp:100,max:100,knock:vec(),ko:false,koT:0,hurtT:-9,inv:0,combo:0,comboT:-9,beamT:-1,jetT:-1};
 const mem={mDealt:0,mTaken:0,rDealt:0,rTaken:0};
 const shots=[],tmp=vec(),tmp2=vec(),tmp3=vec(),tangV=vec(),vt=vec();
 let held=null,beamG=null,shield=null,blob=null,blink=null,fight=null,prevTip=null;

 // ---------- construcción (la primera vez que aparece) ----------
 function recolor(attr){
  for(let i=0;i<attr.count;i++){const r=attr.getX(i),g=attr.getY(i),b=attr.getZ(i),p=clamp(((r+b)/2-g)*6);attr.setXYZ(i,lerp(r,g*1.1,p),lerp(g,(r+b)*.62,p),lerp(b,g*.92,p))}
  attr.needsUpdate=true
 }
 function build(){
  const was=classic;classic=true;
  const rig=makeRig(mallaClasica,true);
  rig.neck.scale.setScalar(CABEZA);rig.body.position.y+=CINTURA;rig.neck.position.y+=CUELLO;
  fight=createCombat(rig);classic=was;
  // variocolor: lo morado pasa a verde y el cuerpo queda blanco verdoso (también la cola)
  recolor(rig.geo.attributes.color);
  rig.rig.children.forEach(o=>{if(o.isMesh&&!o.isSkinnedMesh&&o.geometry.attributes.color)recolor(o.geometry.attributes.color)});
  rig.rig.rotation.order='YXZ';rig.rig.scale.setScalar(metersFor(rig.geo,2));scene.add(rig.rig);
  blink=crearParpadeo(rig.geo,mobile);
  held=orbModel();
  beamG=new T.Group();scene.add(beamG);beamG.visible=false;
  for(let i=0;i<3;i++){let q=mesh(rodG,shine([0xeefff7,GREEN,0x18c97f][i],[1,.42,.12][i],{side:T.DoubleSide}),beamG);q.scale.set([.032,.077,.128][i],1,[.046,.105,.18][i])}
  shield=mesh(orbG,new T.ShaderMaterial({transparent:true,depthWrite:false,blending:T.AdditiveBlending,uniforms:{alpha:{value:0},age:{value:0}},
   vertexShader:'varying vec3 N;varying vec3 P;void main(){N=normalMatrix*normal;P=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
   fragmentShader:'varying vec3 N;varying vec3 P;uniform float alpha,age;void main(){float f=pow(1.-abs(normalize(N).z),2.4);float h=pow(.5+.5*sin(P.y*30.+age*6.+sin(P.x*12.)*2.),10.);gl_FragColor=vec4(vec3(.35,1.,.7)*(f*.9+h*.25)+vec3(.8,1.,.9)*f*f*.5,alpha*(.05+f*.85+h*.12));}'}));
  shield.visible=false;
  blob=mesh(new T.CircleGeometry(.85,24),basic(0x0a0618,{transparent:true,opacity:.34,map:glowTex,depthWrite:false}));blob.rotation.x=-PI/2;
  R=rig
 }

 // ---------- utilidades de geometría ----------
 const flat=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
 const pR=()=>isCharm?.24:.36,pH=()=>isCharm?.62:2.0,pChest=()=>pos.y+(isCharm?.32:1.12);
 const chest=(o=vec())=>o.set(S.pos.x,S.pos.y+1.15,S.pos.z);
 function inCapsule(p,r,base,rad,h){return Math.hypot(p.x-base.x,p.z-base.z)<rad+r&&p.y>base.y-.05-r&&p.y<base.y+h+r}
 // rayo contra un cilindro vertical (base, radio, altura); devuelve la distancia o Infinity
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
 const wallRoom=p=>Math.min(ROOM-Math.abs(p.x),ROOM-Math.abs(p.z));

 // ---------- HUD ----------
 const css=document.createElement('style');css.textContent=`
 #rivalHud{position:absolute;top:calc(max(12px,env(safe-area-inset-top)) + 6px);left:50%;transform:translateX(-50%);width:min(44vw,420px);text-align:center;pointer-events:none}
 #rivalHud .rvName{font:900 italic 14px Arial;letter-spacing:1.5px;color:#eafff4;text-shadow:0 2px 6px #031a10,0 0 14px #2cff9a88;margin-bottom:4px}
 #rivalHud .rvName span{font:bold 10px Arial;letter-spacing:2px;color:#8fe9bf;margin-left:6px}
 .rvBar,#hpMeter{position:relative;height:9px;background:#26304a;transform:skew(-20deg);overflow:hidden;box-shadow:0 0 0 1px #9fffd033}
 #rvFill,#rvChip,#hpFill,#hpChip{position:absolute;inset:0;transform-origin:left}
 #rvFill{background:linear-gradient(90deg,#14c779,#b8ffdd)}#rvChip,#hpChip{background:#fff8}
 #rivalHud.low #rvFill{background:linear-gradient(90deg,#ff3d55,#ffb0a0)}
 #rvScore{font:bold 10px Arial;letter-spacing:1.5px;color:#c1c5df;margin-top:4px}
 #hpMeter{height:6px;width:190px;box-shadow:none;background:#383e60}#hpFill{background:linear-gradient(90deg,#2fd27b,#c4ffd9)}#hpMeter.low #hpFill{background:linear-gradient(90deg,#ff2f4f,#ffb2a6)}
 #hpBox[hidden],#rivalHud[hidden]{display:none}#hpBox .micro{margin-top:6px}#hpAmount{float:right;letter-spacing:.5px;color:white}
 .touch #hpMeter{width:139px;height:4px}.touch #rivalHud{width:min(40vw,300px)}.touch #rivalHud .rvName{font-size:11px}
 #hurtFx{position:absolute;inset:0;pointer-events:none;background:radial-gradient(ellipse at center,transparent 50%,#ff1f3f99);opacity:0;transition:opacity .4s}
 #rivalBox{margin:10px 0 14px}#rivalBox .row{display:flex;flex-wrap:wrap;gap:6px;margin-top:6px}#rivalBox button{padding:7px 12px;font:bold 12px Arial;letter-spacing:.5px}
 #rivalBox button.on{background:#2fa874;color:#fff}#rivalBtn.on{background:#1f7f58}`;
 document.head.appendChild(css);
 $('hud').insertAdjacentHTML('beforeend','<div id="rivalHud" hidden><div class="rvName">MEWTWO VARIOCOLOR <span id="rvLv"></span></div><div class="rvBar"><div id="rvChip"></div><div id="rvFill"></div></div><div id="rvScore"></div></div><div id="hurtFx"></div>');
 $('meter').insertAdjacentHTML('afterend','<div id="hpBox" hidden><div class="micro">VIDA <span id="hpAmount">100 / 100</span></div><div id="hpMeter"><div id="hpChip"></div><div id="hpFill"></div></div></div>');
 $('help').insertAdjacentHTML('beforebegin','<button id="rivalBtn" title="Rival (T)" aria-label="Rival"><svg viewBox="0 0 24 24"><path d="M4 4l10 10M20 4L10 14M6 15l-2 2 3 3 2-2M18 15l2 2-3 3-2-2M3 3l2 0 0 2M21 3l-2 0 0 2"/></svg></button>');
 $('swap').insertAdjacentHTML('afterend','<div id="rivalBox"><div class="micro">COMBATE CONTRA UN RIVAL</div><div class="row"><button id="rivalToggle" type="button"></button></div><div class="row" id="rivalLevels">'+Object.keys(DIFF).map(k=>'<button type="button" data-l="'+k+'">'+DIFF[k].name+'</button>').join('')+'</div></div>');
 let shown={rv:-1,rc:-1,hp:-1,hc:-1,low:null,plow:null};const chips={rv:100,hp:100};
 function refreshMenu(){
  $('rivalToggle').textContent=active?'Quitar rival'+(mobile?'':' (T)'):'Aparecer rival'+(mobile?'':' (T)');$('rivalToggle').classList.toggle('on',active);
  $('rivalBtn').classList.toggle('on',active);
  for(const b of $('rivalLevels').children)b.classList.toggle('on',b.dataset.l===level);
  $('rvLv').textContent=D.name.toUpperCase();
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
  const hurt=simTime-P.hurtT<.12?'1':'0';if($('hurtFx').style.opacity!==hurt)$('hurtFx').style.opacity=hurt
 }

 // ---------- sonido: voz del rival (más grave que la de Mewtwo y situada en el espacio) ----------
 let voiceAt=-1;
 function voice(kind,vol=.5,chance=1){
  if(!audio||muted||Math.random()>chance)return;const now=audio.currentTime;if(now-voiceAt<.45)return;voiceAt=now;initMix();
  const buf=mewVoiceSample(kind),rate=.82+.05*Math.random(),dist=cam.position.distanceTo(S.pos),g0=vol/(1+.07*dist);let out=master;
  if(audio.createStereoPanner){chest(vt).project(cam);const p=audio.createStereoPanner();p.pan.value=clamp(vt.x*.8,-.85,.85);p.connect(master);out=p}
  for(const [r,g] of [[rate,g0],[rate*.5,g0*.25]]){const o=audio.createBufferSource(),gn=audio.createGain();o.buffer=buf;o.playbackRate.value=r;gn.gain.value=g;o.connect(gn);gn.connect(out);o.start()}
 }

 // ---------- aparecer / desaparecer ----------
 function spawnPoint(){
  let best=null,score=-1e9;
  for(let k=0;k<12;k++){const a=k/12*TAU,p=vec(Math.sin(a)*5.6,0,Math.cos(a)*5.6);const s=flat(p,pos)+.8*wallRoom(p)+Math.random()*.4;if(s>score){score=s;best=p}}
  return best
 }
 function teleFx(p){const c=vec(p.x,p.y+1.1,p.z);flare(c,GREEN,3.2,.32);flare(c,PALE,1.6,.2);ring(vec(p.x,.03,p.z),UP,GREEN,1.3,.4);burst(c,GREEN,16,.9);play('whoosh',.55,1.35,c)}
 function spawn(){
  S.max=Math.round(100*D.hp*(isCharm?.85:1));S.hp=S.max;S.energy=100;S.a=null;S.ko=false;S.koT=0;S.hidden=0;S.block=0;S.flinch=0;S.vel.set(0,0,0);S.knock.set(0,0,0);S.vy=0;S.hoverY=0;
  for(const k in S.cd)S.cd[k]=0;S.cd.act=.9;S.plan='neutral';S.comboLeft=0;S.react=null;S.seen=action;S.pressure=0;
  S.pos.copy(spawnPoint());S.face=yawTo(S.pos,pos);R.rig.visible=true;R.rig.rotation.set(0,S.face,0);fight.reset();
  chips.rv=1;teleFx(S.pos);voice('hah',.5)
 }
 function clearShots(){shots.splice(0).forEach(s=>remove(s.o));if(held)held.visible=false;if(beamG)beamG.visible=false;if(shield)shield.visible=false}
 function setActive(v){
  if(v===active)return;
  if(v&&!R)build();
  active=v;
  if(v){P.hp=P.max;P.ko=false;chips.hp=1;spawn();say('¡Aparece Mewtwo variocolor! · '+D.name,1.6)}
  else{R.rig.visible=false;blob.visible=false;clearShots();P.hp=P.max;P.ko=false;say('Rival retirado',1)}
  refreshMenu();hud()
 }
 function setLevel(l){if(!DIFF[l])return;level=l;D=DIFF[l];try{localStorage.setItem('mewtwoRival',JSON.stringify({level:l}))}catch{}refreshMenu();if(active){const f=S.hp/S.max;S.max=Math.round(100*D.hp*(isCharm?.85:1));S.hp=S.max*f;say('Dificultad: '+D.name,1)}}
 $('rivalToggle').onclick=$('rivalBtn').onclick=()=>{unlock();setActive(!active)};
 for(const b of $('rivalLevels').children)b.onclick=()=>setLevel(b.dataset.l);
 addEventListener('keydown',e=>{if(!e.repeat&&e.code==='KeyT'&&!e.ctrlKey&&!e.metaKey){unlock();setActive(!active)}});
 refreshMenu();

 // ---------- daño al jugador ----------
 function hurtPlayer(dmg,dir,kb,point,kind,snd){
  if(P.ko||!active)return false;
  if(playerDodging()||P.inv>0){if(playerDodging()&&simTime-P.hurtT>.4){say('¡Esquivado!',.45);P.hurtT=simTime-1}return false}
  dmg*=D.dmg*(isCharm?.92:1);P.hp=Math.max(0,P.hp-dmg);P.hurtT=simTime;P.inv=.1;
  tmp.copy(dir).setY(0).normalize();P.knock.addScaledVector(tmp,kb);
  burst(point,GREEN,12+dmg,.75+dmg*.03);flare(point,GREEN,.9+dmg*.08,.2);ring(point,tmp.clone().negate(),PALE,.35+dmg*.03,.22);
  play(snd||'jab',.8,.95+.1*Math.random(),point);tone(110,46,.16,.1+dmg*.006);
  shake=Math.max(shake,.035+dmg*.0045);
  if(isCharm)voz.say(['corto3','fuerte'],{prio:1,chance:.55,vol:.6});else mewVoz('hm',.4,.65);
  if(dmg>=7.5&&action&&action.i>=0&&action.p<action.hit){action=null;queue=null}
  if(kind==='melee')mem.mDealt+=dmg;else mem.rDealt+=dmg;
  if(P.hp<=0)playerKO();
  return true
 }
 function playerKO(){
  P.ko=true;P.koT=0;action=queue=null;S.losses++;S.a=null;S.block=0;
  say('K.O. · Te ganó Mewtwo variocolor',2.6);play('wave',.6,.62);voice('grito',.5);shake=.12
 }

 // ---------- daño al rival ----------
 function damage(dmg,kind,point,dir,kb=1.5,tick=false){
  if(!active||S.ko||S.hidden>0)return false;
  if(S.a&&S.a.id==='dash'&&S.a.p<.55){if(!tick&&simTime-S.lastHitT>.3){say('¡Lo esquivó!',.45);S.lastHitT=simTime}return false}
  let m=1;
  if(S.block>0){m=.22;S.energy=Math.max(0,S.energy-dmg*.7);if(!tick||Math.random()<.2){ring(point,dir.clone().negate(),GREEN,.6,.25);play('wall',.35,1.5,point)}}
  const d=dmg*m;S.hp=Math.max(0,S.hp-d);S.pressure+=d;
  if(kind==='melee')mem.mTaken+=d;else mem.rTaken+=d;
  if(!tick){
   S.flinch=Math.min(1,S.flinch+.45+d*.05);tmp.copy(dir).setY(0).normalize();S.knock.addScaledVector(tmp,kb*(S.block>0?.3:1));
   if(d>=6&&S.a&&S.a.i>=0&&S.a.p<S.a.hit&&S.a.id!=='wave'){S.a=null;held.visible=false}
   voice('hm',.42,.55);
   if(simTime-P.comboT<1.3)P.combo++;else P.combo=1;P.comboT=simTime;if(P.combo>=2)say('Combo ×'+P.combo,.8)
  }else S.flinch=Math.min(.5,S.flinch+.04);
  if(S.hp<=0)rivalKO();
  return true
 }
 function rivalKO(){
  S.ko=true;S.koT=0;S.a=null;S.block=0;S.wins++;held.visible=false;beamG.visible=false;
  say('¡K.O.! · ¡Ganaste!',2.4);voice('grito',.55);play('wave',.5,.7);shake=.1
 }
 // golpes cuerpo a cuerpo del jugador (se llama desde kinetic)
 function melee(a,point){
  if(!active||S.ko||a.i<0||a.i>2||a.hitRival)return;
  const p=a.p,h=a.hit;if(p<h*.6||p>h+.16)return;
  const r=PLAYER_REACH[a.id]?.[isCharm?1:0]||1,d=flat(pos,S.pos);
  if(d>r+RAD)return;
  if(a.id!=='tail'&&Math.abs(angDiff(yawTo(pos,S.pos),face))>1.15)return;
  if(pos.y>S.pos.y+1.9||pos.y+pH()<S.pos.y+.1)return;
  a.hitRival=true;
  const at=chest(vec());at.y=clamp(point.y,S.pos.y+.25,S.pos.y+1.7);at.lerp(point,.35);
  const dir=tmp2.set(S.pos.x-pos.x,0,S.pos.z-pos.z).normalize().clone();
  const dmg=PLAYER_HIT[a.id][isCharm?1:0];
  if(damage(dmg,'melee',at,dir,1.2+dmg*.18)){
   burst(at,isCharm?0xffa334:mint,14+dmg,.85);flare(at,isCharm?0xff9a3c:0xc9a6ff,1+dmg*.08,.2);ring(at,dir.clone().negate(),white,.3+dmg*.03,.22);
   if(isCharm){play({jab:'zarpa',cross:'zarpa',upper:'chomp',kick:'golpeS',tail:'golpeS'}[a.id],.9,1,at)}else play(a.id,.82,1.02,at);
   tone(95,42,.16,.12,'sine');shake=Math.max(shake,.04+dmg*.004);a.rebound=.35;a.normal=dir.clone().negate()
  }
 }
 const hitSphere=(p,r)=>active&&!S.ko&&S.hidden<=0&&inCapsule(p,r,S.pos,RAD,TALL);
 const ray=(o,d,max)=>active&&!S.ko&&S.hidden<=0?rayCyl(o,d,S.pos,RAD,TALL,max):Infinity;
 function beamTick(point,dir,dps,key){
  const last=P[key];P[key]=simTime;const dt=last>0?Math.min(.05,simTime-last):0;
  if(dt>0&&damage(dps*dt,'ranged',point,dir,0,true)&&Math.random()<dt*14)burst(point,isCharm?0xffb763:mint,3,.6)
 }
 function blast(center,range,dmg){
  if(!active||S.ko)return;const d=flat(center,S.pos);if(d>range||S.pos.y>center.y+2.5)return;
  const dir=vec(S.pos.x-center.x,0,S.pos.z-center.z);if(dir.lengthSq()<1e-4)dir.set(0,0,1);dir.normalize();
  damage(dmg*(1-.55*d/range),'ranged',chest(vec()),dir,3+4*(1-d/range))
 }
 function ringHit(center,r,top){if(!active||S.ko||S.pos.y>top)return false;return Math.abs(flat(center,S.pos)-r)<.45}
 // ayuda de apuntado: si el rival está delante, los ataques van hacia él
 function target(){if(!active||S.ko||S.hidden>0||P.ko)return null;const t=chest(vec());return flat(t,pos)<15?t:null}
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
  if(COST[id]&&S.energy<COST[id])return false;
  if(COST[id])S.energy-=COST[id];
  const i=IDX[id];
  S.a=Object.assign({i,id,p:0,age:0,c:0,dur:moves[id][0]/QUICK[id],hit:moves[id][1],fired:false,hold:0,sustain:0,dir:null},extra);
  S.block=0;S.charging=false;prevTip=null;
  if(i>=3){play('charge',.5,1.02-i*.025,chest(vt));if(i===5)voice('carga',.35,.6)}
  else if(i>=0){play('swish',.7,{jab:1.43,cross:1.3,upper:1,kick:.88,tail:.74}[id],chest(vt));const v={jab:['hm',.3,.4],cross:['hm',.32,.45],upper:['ha',.4,.75],kick:['ha',.42,.75],tail:['hah',.45,.85]}[id];if(v)voice(...v)}
  else play('whoosh',.45,1.2,chest(vt));
  return true
 }
 function dodge(dir){
  if(S.ko||S.hidden>0||S.cd.dash>0)return false;
  if(S.a&&S.a.id!=='dash'&&S.a.p>S.a.hit*.7)return false;
  S.a=null;held.visible=false;
  start('dash',{dir:dir.clone().setY(0).normalize()});S.cd.dash=.75;return true
 }
 function teleport(behind){
  if(S.cd.tele>0||S.energy<15||S.ko)return false;
  let dest;
  if(behind){const f=vec(Math.sin(face),0,Math.cos(face));dest=pos.clone().addScaledVector(f,-1.5)}
  else{let best=null,sc=-1e9;for(let k=0;k<10;k++){const a=k/10*TAU,p=pos.clone().add(vec(Math.sin(a)*5.2,0,Math.cos(a)*5.2));p.x=clamp(p.x,-ROOM+.8,ROOM-.8);p.z=clamp(p.z,-ROOM+.8,ROOM-.8);const s=flat(p,pos)+wallRoom(p)*.9+Math.random()*.5-flat(p,S.pos)*.1;if(s>sc){sc=s;best=p}}dest=best}
  dest.x=clamp(dest.x,-ROOM+.4,ROOM-.4);dest.z=clamp(dest.z,-ROOM+.4,ROOM-.4);dest.y=0;
  teleFx(S.pos);S.a=null;held.visible=false;S.hidden=.2;S.tele=dest;S.cd.tele=6.5-D.tele*2.5;S.energy-=15;S.block=0;return true
 }
 function guard(t){if(S.energy<10||S.ko)return false;if(S.a&&S.a.id!=='dash'&&S.a.p>.15)return false;S.a=null;held.visible=false;S.block=Math.max(S.block,t);S.cd.block=1.2;return true}
 // dirección de esquiva: perpendicular a la amenaza, hacia el lado con más espacio
 function sideStep(threat){
  const side=vec(-threat.z,0,threat.x).normalize(),a=S.pos.clone().addScaledVector(side,1.6),b=S.pos.clone().addScaledVector(side,-1.6);
  return wallRoom(a)+Math.random()*.6>wallRoom(b)?side:side.negate()
 }

 // ---------- percepción y reacciones ----------
 function perceive(dist,dirP){
  // ataque nuevo del jugador: se decide la respuesta ahora y se ejecuta tras el tiempo de reacción
  if(action!==S.seen){
   S.seen=action;const a=action;
   if(a&&a.i>=0&&!P.ko){
    let resp=null;const roll=Math.random();
    if(a.i<=2&&dist<(PLAYER_REACH[a.id]?.[isCharm?1:0]||1.4)+1.4){
     if(roll<D.dodge*.75)resp='dodgeBack';else if(roll<D.dodge*.75+D.block)resp='block';else if(Math.random()<D.punish*.45&&dist<1.8)resp='counter'
    }else if(a.i===4&&dist<11)resp=roll<D.dodge?'strafe':roll<D.dodge+D.block*.6?'block':null;
    else if(a.i===5&&dist<(isCharm?3.4:5.6))resp=roll<D.dodge*.6?'away':roll<D.dodge*.6+D.tele*.5?'tele':roll<D.dodge*.6+D.tele*.5+D.block?'block':null;
    if(resp)S.react={t:simTime+D.react*(.75+.5*Math.random()),resp,a}
   }
  }
  if(S.react&&simTime>=S.react.t){
   const {resp,a}=S.react;S.react=null;
   if(a===action||resp==='counter'){
    const from=tmp.set(S.pos.x-pos.x,0,S.pos.z-pos.z).normalize();
    if(resp==='dodgeBack')dodge(from.clone().add(sideStep(from).multiplyScalar(.8)));
    else if(resp==='block')guard(.55+.3*Math.random());
    else if(resp==='counter'){if(!S.a)start('jab')}
    else if(resp==='strafe')dodge(sideStep(from));
    else if(resp==='away'){if(!dodge(from))guard(.7)}
    else if(resp==='tele'){if(!teleport(false))guard(.7)}
   }
  }
  // proyectiles que vienen: momento de máxima aproximación
  const c=chest(tmp2);
  const check=(p,v,r,tag)=>{
   if(tag.aiSeen)return;const rx=p.x-c.x,ry=p.y-c.y,rz=p.z-c.z,vv=v.x*v.x+v.y*v.y+v.z*v.z;if(vv<1e-4)return;
   const t=-(rx*v.x+ry*v.y+rz*v.z)/vv;if(t<0||t>.9)return;
   const mx=rx+v.x*t,my=ry+v.y*t,mz=rz+v.z*t;if(Math.hypot(mx,mz)>RAD+r+.35||Math.abs(my)>1.2)return;
   tag.aiSeen=true;if(t<D.react*.6)return;// demasiado tarde para reaccionar
   const roll=Math.random();
   if(roll<D.dodge)dodge(sideStep(tmp3.set(v.x,0,v.z).normalize()));
   else if(roll<D.dodge+D.tele*.35)teleport(Math.random()<D.aggr*.5);
   else if(roll<D.dodge+D.tele*.35+D.block)guard(.6)
  };
  for(const b of balls)check(b.o.position,tmp3.copy(b.d).multiplyScalar(9+8*b.c),b.o.scale.x,b);
  if(pyro.embers)for(const b of pyro.embers())if(!(b.delay>0))check(b.pt,tmp3.copy(b.d).multiplyScalar(9+9*b.c),b.r,b);
  // Giro Fuego de Charmander: saltar o levitar por encima
  if(pyro.storms)for(const s of pyro.storms()){if(s.aiSeen)continue;const r=.26+2.1*clamp(s.life/1.29),d=flat(s.center,S.pos);if(d-r<1.2&&d>r-.3){s.aiSeen=true;if(Math.random()<D.dodge+.15)S.hoverY=1.6}}
 }

 // ---------- decisión: plan por utilidad ----------
 function choosePlan(dist){
  const hpF=S.hp/S.max,pF=P.hp/P.max,press=Math.min(1.5,S.pressure/18);
  const mEff=(mem.mDealt+6)/(mem.mDealt+mem.mTaken+12),rEff=(mem.rDealt+6)/(mem.rDealt+mem.rTaken+12);
  const U={
   melee:D.aggr*1.25*(.5+mEff)*(dist<3.5?1.25:1)*(hpF<.3?.7:1)*(pF<.3?1.3:1),
   ranged:(1.15-D.aggr*.55)*(.5+rEff)*(S.energy>18?1:.2)*(dist>3.5?1.2:.85)*(isCharm?.9:1),
   retreat:hpF<.35?.25+press*.9:press*.3,
   charge:S.energy<30?(dist>5.5?1:.3)*(1-Math.min(1,press)):0
  };
  let best='melee',bv=-1;
  for(const k in U){const v=U[k]*(.85+.3*Math.random())*(k===S.plan?1.15:1);if(v>bv){bv=v;best=k}}
  if(best!==S.plan){S.plan=best;S.planT=0;S.comboLeft=0}
 }

 // ---------- intención de movimiento y ataques según el plan ----------
 const want=vec();
 function act(dt,dist,dirP){
  want.set(0,0,0);let speed=0;
  if(P.ko){S.charging=false;return 0}
  S.strafeT-=dt;if(S.strafeT<=0){S.strafe=Math.random()<.5?-1:1;S.strafeT=1.1+Math.random()*1.8}
  const tang=tangV.set(-dirP.z,0,dirP.x).multiplyScalar(S.strafe);
  const engage=1.2+(isCharm?.05:.12);
  // encadena el combo como el jugador: el siguiente golpe sale al terminar la parte útil del anterior
  if(S.a&&S.a.i>=0&&S.a.i<3&&S.comboLeft>0&&S.a.p>=peel(S.a)&&dist<engage+.6){S.a=null;start(COMBO[S.comboIdx++%5]);if(--S.comboLeft<=0)S.cd.act=.45+Math.random()*.6*(1.2-D.aggr)}
  const busy=!!S.a||S.block>0;
  // castigo: el jugador falla un ataque grande o se queda vendido tras un golpe
  if(!busy&&action&&dist<2.6&&action.i>=0&&action.p>action.hit+.08&&!action.contact&&!action.hitRival&&!action.punished){
   action.punished=true;if(Math.random()<D.punish){if(dist>1.5)dodge(dirP);else{S.comboLeft=1+Math.floor(Math.random()*D.combo);S.comboIdx=0;start(COMBO[S.comboIdx++]);S.comboLeft--}}
  }
  if(S.plan==='charge'){
   S.charging=!busy&&dist>4&&!(action&&action.i>=3);
   if(S.charging){S.energy=Math.min(100,S.energy+dt*30);if(S.energy>=95)S.plan='neutral'}
   else if(dist<4){S.plan='ranged'}
   want.copy(tang).multiplyScalar(.15);speed=.2
  }else S.charging=false;
  if(S.plan==='melee'||S.plan==='neutral'){
   if(dist>engage+.15){
    want.copy(dirP);if(dist>2.8)want.addScaledVector(tang,.55).normalize();
    speed=dist>2.2?1:.55;
    if(!busy&&dist>2.6&&dist<4.6&&S.cd.act<=0&&Math.random()<.35*D.aggr){dodge(dirP);S.cd.act=.8}
   }else if(dist<.85){want.copy(dirP).negate();speed=.4}
   else{want.copy(tang).multiplyScalar(.25);speed=.3}
   if(!busy&&dist<=engage+.25&&S.cd.act<=0){
    if(S.comboLeft<=0){
     if(Math.random()<.2*(1-D.aggr)+.05){S.cd.act=.35+Math.random()*.4;want.copy(dirP).negate();speed=.6}// amago: se aparta
     else{S.comboLeft=1+Math.floor(Math.random()*D.combo);S.comboIdx=0}
    }
    if(S.comboLeft>0){start(COMBO[S.comboIdx++%5]);if(--S.comboLeft<=0)S.cd.act=.45+Math.random()*.6*(1.2-D.aggr)}
   }
  }
  if(S.plan==='ranged'){
   const lo=4.2,hi=7.2,radial=dist<lo?-1:dist>hi?1:0;
   want.copy(dirP).multiplyScalar(radial).addScaledVector(tang,.85);speed=dist<2.6?1:.55;
   if(!busy&&S.cd.act<=0){
    const r=Math.random();
    if(dist<3&&S.energy>=35&&S.cd.wave<=0&&r<.55){start('wave');S.cd.wave=5}
    else if(S.energy>=18&&S.cd.orb<=0&&r<.6){start('orb',{hold:clamp(.15+Math.random()*.6+(dist>6?.3:0))*(1.2-D.aim)});S.cd.orb=1.3+Math.random()*1.2}
    else if(S.energy>=12&&S.cd.ray<=0&&dist>2.4&&dist<9&&r<.85){start('ray',{sustain:.3+Math.random()*1.1*D.aggr});S.cd.ray=3+Math.random()*2}
    S.cd.act=.3+Math.random()*.5
   }
  }
  if(S.plan==='retreat'){
   want.copy(dirP).negate().addScaledVector(tang,.6);speed=dist<4?1:.5;
   if(!busy&&dist<2.3){
    const r=Math.random();
    if(S.energy>=35&&S.cd.wave<=0&&r<.45){start('wave');S.cd.wave=5}
    else if(r<.45+D.tele*.4)teleport(false);
    else if(S.cd.block<=0)guard(.6)
   }
   if(dist>6.5&&S.energy<60)S.plan='charge'
  }
  // paredes: se aparta de ellas y, si le acorralan, escapa
  const edge=6.1;
  for(const k of ['x','z'])if(Math.abs(S.pos[k])>edge){want[k]-=Math.sign(S.pos[k])*(Math.abs(S.pos[k])-edge)*1.4}
  if(wallRoom(S.pos)<.9&&dist<2.2&&!busy&&Math.random()<dt*3){if(!(Math.random()<D.tele&&teleport(Math.random()<D.aggr)))dodge(tmp2.set(-S.pos.x,0,-S.pos.z).normalize().add(tang).normalize())}
  if(want.lengthSq()>1)want.normalize();
  return speed
 }

 // ---------- proyectiles del rival ----------
 function aimPoint(t){
  // apunta a donde estará el jugador, con un error que depende de la dificultad
  const p=vec(pos.x,pChest(),pos.z).addScaledVector(vel,t*(.55+.5*Math.random()));
  const e=D.aim*(.4+flat(p,S.pos)*.12);p.x+=(Math.random()-.5)*e;p.z+=(Math.random()-.5)*e;p.y+=(Math.random()-.5)*e*.4;return p
 }
 function updateShots(dt){
  for(let j=shots.length-1;j>=0;j--){
   const b=shots[j],o=b.o,ds=Math.min(b.distance,(8+8*b.c)*(1+.51*ramp(b.elapsed,0,.193))*dt);b.elapsed+=dt;o.position.addScaledVector(b.d,ds);b.distance-=ds;b.life+=dt;spin(o,simTime);
   if(b.life>.035){flare(o.position,0x3dff9e,.9+.6*b.c,.22);b.life=0}
   if(!P.ko&&inCapsule(o.position,o.scale.x*.85,pos,pR(),pH())){
    if(hurtPlayer(9+11*b.c,b.d,2.5+3*b.c,o.position.clone(),'ranged','wall')){impact(o.position.clone(),b.d.clone().negate(),purple,.8+b.c*.7);remove(o);shots.splice(j,1);continue}
   }
   if(b.distance<.001){impact(b.wall,b.n,purple,.9+b.c);burst(b.wall,GREEN,14,.9+b.c,b.n);remove(o);shots.splice(j,1)}
  }
 }

 // ---------- bucle principal del rival ----------
 function update(dt){
  if(!R)return;
  updateShots(dt);
  if(!active)return;
  // empuje sobre el jugador y su invulnerabilidad breve tras un golpe
  P.inv=Math.max(0,P.inv-dt);
  if(P.knock.lengthSq()>1e-4){pos.addScaledVector(P.knock,dt);P.knock.multiplyScalar(Math.exp(-dt*7));const e=isCharm?8.441:7.72;pos.x=clamp(pos.x,-e,e);pos.z=clamp(pos.z,-e,e)}
  if(P.ko){P.koT+=dt;if(P.koT>3){P.ko=false;P.hp=P.max;chips.hp=1;S.hp=S.max;S.energy=100;teleFx(S.pos);S.pos.copy(spawnPoint());S.a=null;say('¡Otra ronda!',1.2)}}
  for(const k in S.cd)S.cd[k]=Math.max(0,S.cd[k]-dt);
  S.pressure*=Math.exp(-dt/1.6);for(const k in mem)mem[k]*=Math.exp(-dt/30);
  S.energy=Math.min(100,S.energy+dt*(S.a?2.5:9));
  if(S.ko)return koUpdate(dt);
  if(S.hidden>0){S.hidden-=dt;R.rig.visible=false;blob.visible=false;if(S.hidden<=0){S.pos.copy(S.tele);S.face=yawTo(S.pos,pos);teleFx(S.pos);R.rig.visible=true;S.vel.set(0,0,0)}else return}
  const toP=tmp2.set(pos.x-S.pos.x,0,pos.z-S.pos.z),dist=Math.max(.001,toP.length()),dirP=toP.clone().divideScalar(dist);
  perceive(dist,dirP);
  S.think-=dt;if(S.think<=0){S.think=D.think*(.75+.5*Math.random());choosePlan(dist)}
  S.planT+=dt;
  // acción en curso
  const a=S.a;
  if(a){
   a.age+=dt;
   if(a.id==='orb'&&a.p>=.265&&a.hold>0){a.c=Math.min(1,a.c+.72*dt);a.hold-=dt}
   else if(a.id==='ray'&&a.p>=.6&&a.sustain>0&&S.energy>1.5){a.sustain-=dt;S.energy-=dt*14}
   else a.p=Math.min(1,a.p+dt/a.dur);
  }
  let speed=act(dt,dist,dirP);
  if(S.block>0){S.block-=dt;S.energy=Math.max(0,S.energy-dt*14);speed*=.25;if(S.energy<=0)S.block=0}
  // movimiento
  const slow=a?pulse(a.p,0,a.i===-1?.084:.235,(a.i===-1?.75:.82),1):0;
  let top=lerp(1,a?.i===3?.37:a?.i===4?.224:a?.i===-1?0:.1,slow)*lerp(3.67,5.2,S.flight)*D.speed;
  if(S.charging)top=0;
  const gait=speed>.75?1:.42;
  S.vel.lerp(tmp.copy(want).multiplyScalar(top*gait*Math.min(1,speed/(gait>.5?.75:.42))),1-Math.exp(-dt*(want.lengthSq()>.01?8.6:10.4)));
  S.pos.addScaledVector(S.vel,dt);
  if(a&&a.i===-1)S.pos.addScaledVector(a.dir,10.17*pulse(a.p,0,.184,.53,.95)*dt);
  else if(a&&a.i>=0&&a.i<3){const f=tmp.set(Math.sin(S.face),0,Math.cos(S.face));S.pos.addScaledVector(f,[2.14,1.73,1.35][a.i]*pulse(a.p,.12,a.hit-.061,a.hit,a.hit+.144)*dt*(dist>1.05?1:0))}
  if(S.knock.lengthSq()>1e-4){S.pos.addScaledVector(S.knock,dt);S.knock.multiplyScalar(Math.exp(-dt*7))}
  // cuerpos sólidos: no se atraviesan
  const minD=RAD+pR(),dd=flat(S.pos,pos);
  if(dd<minD&&Math.abs(S.pos.y-pos.y)<1.6){const push=tmp.set(S.pos.x-pos.x,0,S.pos.z-pos.z);if(push.lengthSq()<1e-6)push.set(1,0,0);push.normalize().multiplyScalar(minD-dd);S.pos.addScaledVector(push,.75);pos.addScaledVector(push,-.25)}
  S.pos.x=clamp(S.pos.x,-ROOM,ROOM);S.pos.z=clamp(S.pos.z,-ROOM,ROOM);
  // salto / levitación para esquivar por arriba
  if(S.hoverY>0){S.vy+=(S.hoverY+.2-S.pos.y)*22*dt;S.vy*=Math.exp(-6*dt);S.hoverY=Math.max(0,S.hoverY-dt*.9);if(S.hoverY<.2)S.hoverY=0}
  else S.vy-=14.8*dt*(S.vy<0?1.3:1);
  S.pos.y+=S.vy*dt;if(S.pos.y<=0){if(S.vy<-2.1){S.landT=0;play('land',.6,1,S.pos)}S.pos.y=S.vy=0}
  S.flight=lerp(S.flight,clamp(S.pos.y*2.8),1-Math.exp(-10*dt));S.landT+=dt;S.land=pulse(S.landT,0,.086,.093,.36);
  // orientación: siempre hacia el jugador salvo al huir corriendo
  const fleeing=S.plan==='retreat'&&speed>.75&&dist>3&&!a;
  const goalYaw=fleeing?Math.atan2(want.x,want.z):a&&a.i===-1?S.face:yawTo(S.pos,pos);
  const diff=angDiff(goalYaw,S.face),rate=a&&a.i===4?D.track:12;
  let des=clamp(diff*rate,-12.7,12.7);S.yawRate+=clamp(des-S.yawRate,-96*dt,96*dt);if(S.yawRate*diff>=0&&Math.abs(S.yawRate*dt)>Math.abs(diff))S.yawRate=diff/dt;
  S.face+=S.yawRate*dt;S.turn=lerp(S.turn,clamp(S.yawRate*.112,-1,1),1-Math.exp(-9*dt));
  S.pitch=lerp(S.pitch,clamp(Math.atan2(pChest()-(S.pos.y+1.25),dist),-.6,.5),1-Math.exp(-dt*8));
  const pace=flat(S.vel,{x:0,z:0});S.run=lerp(S.run,clamp(pace/3.67),1-Math.exp(-dt*12));
  const cadence=(6.15+1.68*pace)*ramp(pace,.01,.62);S.phase+=dt*cadence;
  const k=Math.floor((S.phase+1.07)/PI);if(k!==S.stepNo&&pace>.58&&S.flight<.18)play('step',.2+.06*pace,k%2?.9:1,S.pos);S.stepNo=k;
  // pose
  const rig=R.rig;rig.position.copy(S.pos);rig.rotation.set(0,S.face,0);
  S.flinch=Math.max(0,S.flinch-dt*3.2);
  R.pose(simTime,S.phase,S.run,S.flight,S.vy,S.land,a?.id,a?.p,a?.c,S.turn,{dt,vel:S.vel,pace,cadence,face:S.face,yawRate:S.yawRate,aim:false});
  const was=classic;classic=true;fight.animate(a,dt,simTime,S.run,S.flight,S.pitch);classic=was;
  if(S.flinch>0){R.body.rotation.x-=.35*S.flinch;R.neck.rotation.x-=.25*S.flinch;R.rig.updateMatrixWorld(true)}
  blink(simTime,dt,a,true);
  blob.visible=true;blob.position.set(S.pos.x,.012,S.pos.z);blob.material.opacity=.34/(1+1.4*S.pos.y);
  // efectos y golpes de la acción en curso
  effects(dt,dist,dirP);
  // barrera y recarga
  shield.visible=S.block>0;if(S.block>0){chest(shield.position);shield.scale.setScalar(1.18);shield.material.uniforms.alpha.value=Math.min(1,S.block*4);shield.material.uniforms.age.value=simTime}
  if(S.charging&&Math.floor(simTime*9)!==Math.floor((simTime-dt)*9)){const c=chest(vec());c.x+=(Math.random()-.5)*.7;c.z+=(Math.random()-.5)*.7;c.y-=.9;const s=sprite(GREEN,.12);s.position.copy(c);fade(s,.5,(t,d)=>{s.position.y+=d*2.4;s.material.opacity=1-t});if(Math.random()<.25)ring(vec(S.pos.x,.03,S.pos.z),UP,GREEN,1.1,.45,.6)}
  if(S.a&&S.a.p>=1)S.a=null
 }
 function effects(dt,dist,dirP){
  const a=S.a;if(!a){held.visible=false;beamG.visible=false;return}
  const {i,id,p,hit}=a,hands=R.paw.map(b=>b.getWorldPosition(vec()));
  if(i>=0&&i<3){
   const tip=fight.contact(a);
   if(prevTip&&p>hit*.45&&p<hit+.13&&tip.distanceTo(prevTip)>.012)trail(prevTip,tip,GREEN,.06);
   prevTip=tip;
   if(!a.fired&&p>=hit){
    a.fired=true;
    const reach=REACH[id],ang=Math.abs(angDiff(yawTo(S.pos,pos),S.face));
    const yOk=pos.y<S.pos.y+1.85&&pos.y+pH()>S.pos.y+.15;
    if(dist<reach+pR()&&(id==='tail'||ang<1.05)&&yOk){
     const pt=vec(pos.x,clamp(tip.y,pos.y+.1,pos.y+pH()-.1),pos.z).lerp(tip,.4);
     hurtPlayer(HURT[id],dirP,1.4+HURT[id]*.2,pt,'melee',id)
    }else play('swish',.35,[1.32,.82,.71][i],tip)
   }
  }
  if(i===-1&&p<.84&&Math.random()<.5)flare(chest(vec()),GREEN,1.1,.14);
  if(i===3){
   const shoot=a.dir||aimPoint(.4).sub(hands[0]).normalize();
   if(p<hit){
    const size=(.151+.204*a.c)*ramp(p,0,.21),o=hands[0].clone().addScaledVector(dirP,.245+.226*a.c);o.y=Math.max(.1,o.y);
    held.visible=true;held.position.copy(o);held.scale.setScalar(size*(1+.026*Math.sin(simTime*13)));spin(held,simTime);
    if(Math.random()<.4){const s=sprite(0x9dffd0,.1);const st=o.clone().add(vec(Math.random()-.5,Math.random()-.5,Math.random()-.5).multiplyScalar(.8));s.position.copy(st);fade(s,.22,t=>{s.position.lerpVectors(st,o,t);s.material.opacity=Math.sin(PI*t)})}
   }else if(!a.fired){
    a.fired=true;const o=held,from=hands[0].clone().addScaledVector(dirP,.245+.226*a.c);from.y=Math.max(.12,from.y);
    const sp=(8+8*a.c)*1.2,t=flat(from,pos)/sp,d=aimPoint(t).sub(from).normalize(),w=wallHit(from,d);
    o.position.copy(from);o.scale.setScalar(.151+.204*a.c);o.visible=true;
    shots.push({o,d,distance:Math.max(0,w.dist-o.scale.x),wall:w.point,n:w.n,c:a.c,life:0,elapsed:0});held=orbModel();
    ring(from,d,0xbfffe4,.42+a.c*.35,.23,.7);play('launch',.7+.2*a.c,1.1-a.c*.35,from);voice(a.c>.6?'grito':'hah',.45);shake=Math.max(shake,.02)
   }
  }else held.visible=false;
  if(i===4&&p>=hit&&(p<.82||a.sustain>0)){
   const from=hands[0].clone().lerp(hands[1],.5);
   const goal=vec(pos.x,pChest(),pos.z),want=goal.sub(from).normalize();
   if(!a.dir){a.dir=want.clone().lerp(aimPoint(.1).sub(from).normalize(),.5).normalize();play('ray',.7,1,from);voice('grito',.38,.7)}
   a.dir.lerp(want,1-Math.exp(-dt*D.track*.9)).normalize();
   const w=wallHit(from,a.dir);let len=w.dist,end=w.point;
   const hitP=rayCyl(from,a.dir,pos,pR(),pH(),len);
   if(hitP<len){len=hitP;end=from.clone().addScaledVector(a.dir,len);
    if(!playerDodging()&&!P.ko){const dtk=Math.min(.05,dt);P.hp=Math.max(0,P.hp-16*D.dmg*dtk);P.hurtT=simTime;P.knock.addScaledVector(tmp.copy(a.dir).setY(0).normalize(),dtk*3);if(Math.random()<dtk*10){burst(end,GREEN,4,.7);mem.rDealt+=1}if(P.hp<=0)playerKO()}}
   const v=Math.min(1,(p-hit)*30,a.sustain>0?1:(.82-p)*25)*(.98+.12*Math.sin(simTime*76));
   beamG.visible=v>.02;beamG.position.lerpVectors(from,end,.5);beamG.quaternion.setFromUnitVectors(UP,a.dir);beamG.scale.set(v,len,v);
   if(Math.random()<dt*12){burst(end,PALE,3,.6);flare(end,GREEN,1.1,.15)}
  }else beamG.visible=false;
  if(i===5&&!a.fired&&p>=hit){
   a.fired=true;const c=chest(vec());
   for(let j=0;j<3;j++)ring(vec(c.x,.06,c.z),UP,j%2?PALE:GREEN,3.6-j*.4,.7+j*.08);
   const shell=mesh(orbG,shine(GREEN,.35));shell.position.copy(c);fade(shell,.55,t=>{shell.scale.setScalar(.2+3.6*(1-(1-t)**2));shell.material.opacity=.35*(1-t)});
   burst(c,GREEN,40,1.5);flare(c,PALE,4,.4);play('wave',.8,.95,c);voice('grito',.55);shake=Math.max(shake,.08);
   const d=flat(c,pos);if(d<3.8&&pos.y<c.y+2.5)hurtPlayer(15*(1-.5*d/3.8),dirP,5.5*(1-.4*d/3.8),vec(pos.x,pChest(),pos.z),'ranged','wall')
  }
  if(i===5&&p<hit&&Math.random()<.5){const c=chest(vec()),s=sprite(GREEN,.12),st=c.clone().add(vec(Math.random()-.5,Math.random()-.5,Math.random()-.5).multiplyScalar(2.2));s.position.copy(st);fade(s,.25,t=>{s.position.lerpVectors(st,c,t);s.material.opacity=Math.sin(PI*t)})}
 }
 function koUpdate(dt){
  S.koT+=dt;const fall=ramp(S.koT,0,.55);
  held.visible=beamG.visible=shield.visible=false;
  R.rig.position.copy(S.pos);R.rig.rotation.set(-1.4*fall*fall,S.face,0);
  if(S.koT<1.6){R.pose(simTime,S.phase,0,0,0,0,'',0,0,0,{dt,vel:vec(),pace:0,cadence:0,face:S.face,yawRate:0,aim:false})}
  if(S.koT>1.6&&S.koT<2.2&&Math.random()<.6){const c=chest(vec());c.y=.4;const s=sprite(GREEN,.14);s.position.copy(c).add(vec((Math.random()-.5)*1.4,0,(Math.random()-.5)*1.4));fade(s,.7,(t,d)=>{s.position.y+=d*2;s.material.opacity=1-t})}
  if(S.koT>2.2&&R.rig.visible){R.rig.visible=false;blob.visible=false;flare(chest(vec()),GREEN,2.5,.3)}
  if(S.koT>4.2)spawn()
 }
 return {update,hud,melee,damage,hitSphere,ray,beamTick,blast,ringHit,target,assist,lock,
  down:()=>active&&P.ko,active:()=>active,toggle:()=>setActive(!active),
  reset(){if(active&&!S.ko&&!P.ko){S.pos.copy(spawnPoint());S.a=null;S.vel.set(0,0,0);clearShots()}}}
})();

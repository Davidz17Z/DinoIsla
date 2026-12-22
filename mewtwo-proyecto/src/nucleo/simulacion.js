function advance(dt){
 simTime+=dt;energy=Math.min(100,energy+dt*(action?3.1:13));dashCD-=dt;
 // Recarga de energía (mantener X o Cargar): quieto, sin atacar; Charmander solo en el suelo
 const charging=chargeHeld&&!action&&!(isCharm&&pos.y>.05)&&!rival.down();
 chargeMix+=((charging?1:0)-chargeMix)*(1-Math.exp(-dt*(charging?6:4.5)));if(!charging&&chargeMix<.002)chargeMix=0;
 if(isCharm){
  if(charging&&!wasCharging){chargeVoiceAt=simTime+3.4;voz.say('carga',{prio:2,vol:.66,tag:'carga'})}
  else if(charging&&simTime>chargeVoiceAt&&!voz.busy()){chargeVoiceAt=simTime+4.6;voz.say(['curioso','suspiro','jugueton'],{prio:2,chance:.6,vol:.55})}
  if(!charging&&wasCharging&&voz.current()?.tag==='carga')voz.stop(.25)
 }else if(charging&&!wasCharging)mewVoz('carga',.34);
 wasCharging=charging;
 if(charging){const before=energy;energy=Math.min(100,energy+dt*40);if(energy>=100&&before<100){say(isTitan?'¡Energía al máximo!':isCharm?'¡Fuego al máximo!':'¡Energía PSI al máximo!',1.1);mewVoz('hah',.4)}}
 for(let i=0;i<6;i++)cd[i]=Math.max(0,cd[i]-dt);
 if(action&&action.p>=peel(action)){
  let next=queue&&queue.until>=simTime?queue.i:(keys.KeyJ||mouseStrike)?0:null;
  if(next!==null&&(next<0?dashCD<=0:cd[next]<=.01&&energy>=skills[next][3])){
   queue=null;action=null;attack(next)
  }
 }
 if(!action&&queue){let q=queue;queue=null;if(q.until>=simTime)attack(q.i)}
 if(!action&&(keys.KeyJ||mouseStrike))attack(0);
 let a=action;
 if(a){
  a.age+=dt;if(a.rebound){pos.addScaledVector(a.normal,1.53*a.rebound*dt);a.rebound*=Math.exp(-dt*13)}
  if(a.id==='orb'&&holdQ&&a.p>=.265){const old=a.c;a.c=Math.min(1,a.c+.72*dt);say(ATQ('orb').nombre+' · '+Math.round(100*a.c)+' %',.27);if(Math.floor(old*9)!==Math.floor(a.c*9))tone(280+340*a.c,390+340*a.c,.152,.054)}
  else if(a.id==='ray'&&(holdE||mouseRay)&&a.p>=.6&&energy>1.5){energy=Math.max(0,energy-dt*16);a.sustain=(a.sustain||0)+dt;if(Math.floor(a.sustain*2)!==Math.floor((a.sustain-dt)*2))say((ATQ('ray').nombre+' · ')+Math.round(energy)+(isCharm||isTitan?'':' PSI'),.6)}
  else a.p=Math.min(1,a.p+dt/a.dur*(1-.73*(a.rebound||0)));
  rival.lock(a);
  // La mira es la predeterminada: Bola Sombra / Ascuas y Psicorrayo / Lanzallamas siguen a la mira mientras te mueves
  if((a.i===3||a.i===4)&&!a.lock&&a.p<.95){const d=aimVector();a.goal=wallHit(cam.position,d).point;a.gyaw=Math.atan2(d.x,d.z)}
 }
 // Teclado: corre como siempre; con Mayús mantenida hace sprint. El joystick táctil gradúa la velocidad con la inclinación.
 const sprint=keys.ShiftLeft||keys.ShiftRight?1:0,gait=1;sprintMix=lerp(sprintMix,sprint&&!a?1:0,1-Math.exp(-dt*8));
 let kx=+(keys.KeyD||keys.ArrowRight||0)-(keys.KeyA||keys.ArrowLeft||0),kz=+(keys.KeyW||keys.ArrowUp||0)-(keys.KeyS||keys.ArrowDown||0);
 const kl=Math.hypot(kx,kz);if(kl>1){kx/=kl;kz/=kl}
 const dx=stick.x+kx*gait,dz=stick.z+kz*gait;
 let c=Math.cos(camYaw),s=Math.sin(camYaw);dir.set(dx*c-dz*s,0,-dz*c-dx*s).clampLength(0,1);if(charging||rival.down())dir.set(0,0,0);
 const {cuerpo:medidas,capacidades:cap}=fichaJugador(),lim=cap.velocidadGiro??12.7;
 const limiteGiro=(cap.aceleracionGiro??96)*dt,roomEdge=medidas.limiteSala,sombra=medidas.sombra,efecto=efectosJugador();
 const moving=dir.lengthSq()>.003;
 if(moving)$('hint').style.opacity=0;
 let target=a&&a.gyaw!==undefined&&a.p<.92?a.gyaw:moving&&(!a||a.p<.23||a.p>peel(a))?Math.atan2(dir.x,dir.z):face;
 let diff=Math.atan2(Math.sin(target-face),Math.cos(target-face));
 let desired=clamp(diff*(a&&a.i>=3?16:12),-lim,lim);
 yawRate+=clamp(desired-yawRate,-limiteGiro,limiteGiro);
 if(yawRate*diff>=0&&Math.abs(yawRate*dt)>Math.abs(diff))yawRate=diff/dt;
 face+=yawRate*dt;turn=lerp(turn,clamp(yawRate*.112,-1,1),1-Math.exp(-9*dt));
 fwd.copy(faceDir());
 // Mewtwo levita: se inclina hacia donde acelera y se ladea al girar, como si planeara
 const fl=floorY();
 if(cap.levita){const fwdSpeed=vel.x*fwd.x+vel.z*fwd.z,side=vel.x*fwd.z-vel.z*fwd.x;bankX=lerp(bankX,clamp(fwdSpeed*.032,-.12,.2),1-Math.exp(-dt*6));bankZ=lerp(bankZ,clamp(-yawRate*Math.min(1,vel.length()/4)*.06+side*.02,-.3,.3),1-Math.exp(-dt*6))}else bankX=bankZ=0;
 player.rotation.set(bankX,face,bankZ,'YXZ');
 const slow=a?pulse(a.p,0,a.i===-1?.084:.235,peel(a)-.054,1):0;
 let speed=lerp(1,a?.i===3?.95:a?.i===4?.82:a?.i===5?.55:a?.i===-1?0:.5,slow)*(cap.levita?lerp(fichaJugador().velocidad,fichaJugador().velocidadAire??fichaJugador().velocidad,clamp((pos.y-fl)*1.2)):fichaJugador().velocidad)*(1+.32*sprintMix);
 vel.lerp(dir.multiplyScalar(speed),1-Math.exp(-dt*(moving?cap.aceleracion??10:cap.frenado??8)));
 if(Math.abs(pos.x)>roomEdge-.001&&vel.x*pos.x>0)vel.x=0;
 if(Math.abs(pos.z)>roomEdge-.001&&vel.z*pos.z>0)vel.z=0;
 let pace=vel.length();run=lerp(run,clamp(pace/fichaJugador().velocidad),1-Math.exp(-dt*12));
 const cadence=actorJugador().cadence(pace,yawRate);phase+=dt*cadence;
 pos.addScaledVector(vel,dt);
 if(a){
  let lunge=a.i<0?12.6*pulse(a.p,0,.184,.53,.95):a.i<3?[2.14,1.73,1.35][a.i]*pulse(a.p,.12,a.hit-.061,a.hit,a.hit+.144):0;
  if(a.contact)lunge=0;
  pos.addScaledVector(fwd,lunge*dt*(isTitan?(a.i<0?.43:.72):isCharm?(a.i===1?1.1:.51):1))
 }
 pos.x=clamp(pos.x,-roomEdge,roomEdge);pos.z=clamp(pos.z,-roomEdge,roomEdge);
 if(pos.y>fl+.005||vy>0)airTime+=dt;
 if(jumpHold&&(vy<=0||!keys.Space)){if(vy>0&&!keys.Space)vy*=.45;jumpHold=false}
 if(levitate&&pos.y<fl+.012&&vy<=0&&!(a&&a.i===-1)){vy=4.3;airTime=.27}
 const hover=cap.vuela&&(keys.Space||levitate)&&airTime>.261&&(pos.y>fl+.05||vy>0);
 if(hover){vy+=(2.05-pos.y)*27*dt;vy*=Math.exp(-8.3*dt)}else vy-=14.8*dt*(vy<0?1.3:1);
 pos.y+=vy*dt;
 const impacto=pos.y<=fl&&vy<(isTitan?-1.05:-2.1)?-vy:0;
 if(pos.y<=fl){if(impacto&&!isTitan){landingTime=0;if(isCharm)play(efecto.sonidos.caida,.75,.82);else if(classic)play(efecto.sonidos.caida,.94);else{play(efecto.sonidos.caida,1,.82);play(efecto.sonidos.paso,.55,.9)}ring(vec(pos.x,.019,pos.z),UP,efecto.salto,.89,.33,.58);camKick=Math.max(camKick,.5)}if(isTitan&&impacto)landingTime=0;pos.y=fl;vy=airTime=0}
 flight=!cap.levita?lerp(flight,clamp(pos.y*2.8),1-Math.exp(-10*dt)):1;landingTime+=dt;land=pulse(landingTime,0,.086,.093,.36);
 let k=Math.floor((phase+1.07)/PI);if(k!==stepNo&&cap.levita&&pace>.58&&flight<.18){classic?play(efecto.sonidos.paso,.26+.083*pace,k%2?.948:1.07):play(efecto.sonidos.paso,.34+.1*pace,(k%2?.93:1.02)*(.98+.04*Math.random()))}stepNo=k;
 fightPitch=lerp(fightPitch,a&&(a.i===3||a.i===4)?clamp(-camPitch+.12,-.66,.51):0,1-Math.exp(-dt*11));
 
 let saludo=0;
 if(isCharm){
  const q=simTime-joyTime;
  if(run>.1||pos.y>.05)joyTime=-100;
  const cyc=simTime%6.29;if(!a&&run<.13&&pos.y<.02&&!chargeMix&&cyc>=2.49&&cyc-dt<2.49)voz.say(['jugueton','suspiro','curioso'],{prio:0,chance:.3,vol:.4,rest:9});
  saludo=q>=0&&q<2.54&&!a&&run<.1?Math.pow(Math.sin(PI*q/2.54),.6):0
 }
 // Anima la instancia del personaje con el estado del cuerpo del jugador (interfaz común: src/personaje/registro.js).
 const cj=cuerpoJugador;
 cj.impactoAterrizaje=impacto;
 cj.objetivo=cap.golpesBajos?rival.target():null;
 const tg=cj.objetivo;
 cj.bajo=lerp(cj.bajo,tg&&tg.y<1.1&&Math.hypot(tg.x-pos.x,tg.z-pos.z)<4.6?1:0,1-Math.exp(-dt*5));
 if(isTitan){
  if(a||run>.19||pos.y>.03)joyTime=-100;
  const u=(simTime-joyTime)/2.05;
  saludo=u>=0&&u<1?Math.sin(PI*u)**.8:0
 }
 cj.tiempo=simTime;cj.pos.copy(pos);cj.vel.copy(vel);cj.adelante.copy(fwd);cj.cara=face;cj.giro=yawRate;cj.viraje=turn;cj.rapidez=pace;
 cj.correr=run;cj.vuelo=flight;cj.aterrizaje=land;cj.velocidadVertical=vy;cj.enSuelo=pos.y<=fl+.005;cj.fasePaso=phase;cj.cadencia=cadence;
 cj.inclinacion=fightPitch;cj.accion=a;cj.carga=chargeMix;cj.saludo=saludo;cj.vozNivel=isCharm?voz.level():0;cj.aturdido=0;
 actorJugador().animate(cj,dt);
 const center=pos.clone().add(vec(0,isTitan?fichaJugador().cuerpo.pecho:1.087,0));
 const ap=actorJugador().getAttachments(),hands=isCharm?null:[ap.manoD(),ap.manoI()],boots=[ap.pieD(),ap.pieI()];
 let prevFlash=flash.intensity;flash.intensity=prevFlash*Math.exp(-14*dt);held.visible=beamGroup.visible=false;
 if(isTitan)actorJugador().updateAttack(dt,cj);
 aura.update(dt,isCharm||isTitan?0:chargeMix,simTime,pos);
 if(isCharm){actorJugador().updateAttack(dt,cuerpoJugador);if(a&&a.p>=1)action=null}else if(a){
  const {i,id,p,hit}=a,spec=i>=3;
  const fisico=i>=0&&i<3;
  const contacto=fisico?actorJugador().getContact(id,a)[0]:null;
  let at=contacto?.punto||hands[0].clone();
  if(isTitan&&i>=3)at=ap.palmas().addScaledVector(fwd,.46);
  else if(i===4)at.lerp(hands[1],.5);
  let target=a.goal||null;
  const shoot=target&&target.clone().sub(at).dot(fwd)>.12?target.clone().sub(at).normalize():fwd.clone();
  if(i===3&&p<hit)chargeSurface(a,at,shoot);
  if(i===4&&p<hit){
   let strength=ramp(p,0,hit);flare(at,efecto.rayo.carga,strength*.57,.083);drawIn(at,.45,0xadeaff)
  }
  if(i===4&&p>=hit&&p<.82){
   beam(at.clone().addScaledVector(shoot,.082),shoot,Math.min(1,(p-hit)*30,(.82-p)*25)*(.98+.12*Math.sin(simTime*76)));flash.position.copy(at);flash.intensity=2.6
  }
  if(!isTitan&&i===5&&p<hit){flash.position.copy(center).addScaledVector(fwd,.62);flash.intensity=p*6;drawIn(center,1.24-.65*p,efecto.onda.impacto);flare(center,efecto.onda.impacto,p*2.2,.106)}
  if(contacto)kinetic(a,at,dt);
  if(!isTitan&&i<0&&p<.84){if(a.prev)trail(a.prev,center,purple,.29);flare(center,purple,1.32,.143)}
  a.prev=(i<0?center:at).clone();
  if(!a.fired&&p>=hit){
   a.fired=true;
   if(i===3||i===4){const r=$('reticle');r.classList.add('fire');setTimeout(()=>r.classList.remove('fire'),130)}
   if(i===3){let p0=castOrigin(center,at,shoot,a.c);held.position.copy(p0);held.scale.setScalar(radioEsfera(efecto,a.c));launch(p0,shoot,a.c);shake=.038+.034*a.c;mewVoz(a.c>.6?'grito':'hah',.42+.12*a.c)}
   if(i===4){play(efecto.sonidos.ray);mewVoz('grito',.36)}
   if(i===5){isTitan?actorJugador().quake():pressureWave(center);mewVoz('grito',.52)}

  }
  if(p>=1)action=null
 }
 for(let i=0;i<3;i++){
  let o=pools[i],pt=i?boots[i-1]:pos;o.position.x=pt.x;o.position.z=pt.z;let r=i?sombra.pie:sombra.base+pos.y*sombra.expansion;o.scale.set(r,r*(i?.86:.72),1);o.material.opacity=(i?.84:.56)/(1+1.52*pos.y)*(i?1-ramp(pt.y,sombra.inicio,sombra.fin):1)
 }
 if(cap.levita&&pos.y<fl+.05&&Math.floor(simTime*5)!==Math.floor((simTime-dt)*5)){const p=vec(pos.x,.03,pos.z);flare(p,0x9b7bff,.5+.3*run,.3)}
 if(hover&&pos.y>1.33&&Math.floor(simTime*7)!==Math.floor((simTime-dt)*7)){
   const foot=boots[Math.floor(simTime*7)%2],p=foot.clone().add(vec(0,-.2,0));flare(p,0xa17bff,.85,.26);
   let s=sprite(0xa983ff,.107);s.position.copy(p);fade(s,.38,(t,d)=>{s.position.y-=d*.91;s.material.opacity=1-t})
 }
 rival.update(dt);
 updateFX(dt);fractures.update(dt);sparks(dt);updateRibbon();
 if(balls.length){let shot=balls[balls.length-1];flash.position.copy(shot.o.position);flash.intensity=2+3.2*shot.c}
 else if(beamGroup.visible){flash.position.copy(beamGroup.position);flash.intensity=4.1}
}

// Cámara en tercera persona. Ajustes del jugador (se guardan y se aplican al momento):
// sens = sensibilidad, invert = invertir eje vertical, shake = temblor (1, .5 o 0), follow = seguir la espalda al correr (móvil).
const camCfg=(()=>{let c={};try{c=JSON.parse(localStorage.getItem('mewtwoCamara'))||{}}catch{}return Object.assign({sens:1,invert:0,shake:1,follow:1},c)})();
function saveCamCfg(){try{localStorage.setItem('mewtwoCamara',JSON.stringify(camCfg))}catch{}}
let cinematic=0,sideShot=1,aimMix=0,camZoom=dist,camR=0,reticleHidden=null,speedFxShown=-1,koMix=0,koAngle=0;
// Líneas de velocidad (sprint, esquiva y vuelo rápido): capa CSS que solo se toca cuando cambia
document.head.insertAdjacentHTML('beforeend','<style>#speedFx{position:absolute;inset:-12%;pointer-events:none;opacity:0;background:repeating-conic-gradient(from 0deg at 50% 50%,#fff0 0deg,#fff0 3.6deg,#ffffff4d 4deg,#fff0 4.6deg);-webkit-mask:radial-gradient(circle at 50% 50%,transparent 36%,#000 78%);mask:radial-gradient(circle at 50% 50%,transparent 36%,#000 78%);mix-blend-mode:screen}</style>');
$('hud').insertAdjacentHTML('afterbegin','<div id="speedFx"></div>');
const camGoal=vec(),camOff=vec(),camFocus=vec(),tmpCam=vec();
function updateCamera(dt){
 // seguridad: si algo deja la cámara con valores no válidos, se recoloca detrás del personaje
 if(!Number.isFinite(look.x+look.y+look.z))look.set(pos.x,pos.y+1,pos.z);if(!Number.isFinite(camR))camR=0;if(!Number.isFinite(camYaw))camYaw=0;if(!Number.isFinite(pitch))pitch=.12;
 camKick=Math.max(0,camKick-dt*3.2);
 // Móvil: al correr, la cámara se coloca poco a poco detrás (sin pelear con el dedo y sin girar si viene de frente)
 if(mobile&&camCfg.follow&&!aim&&!paused&&performance.now()-camTouchAt>1100&&(stick.x||stick.z)&&run>.3){const d=Math.atan2(Math.sin(face-PI-camYaw),Math.cos(face-PI-camYaw));if(Math.abs(d)<2.1){camYaw+=d*Math.min(1,dt*.55*run);camTarget=null}}
 // PC sin ratón capturado: girar acercando el cursor a los bordes
 if(!mobile&&!paused&&!document.pointerLockElement&&hoverX!==null&&hoverY>.12&&hoverY<.8){const edge=ramp(hoverX,.08,0)-ramp(hoverX,.92,1);if(edge){camTarget=null;camYaw+=edge*2.4*camCfg.sens*dt}}
 if(camTarget!==null){let delta=Math.atan2(Math.sin(camTarget-camYaw),Math.cos(camTarget-camYaw));camYaw+=delta*(1-Math.exp(-dt*8));if(Math.abs(delta)<.002)camTarget=null}
 camPitch=lerp(camPitch,pitch,1-Math.exp(-dt*17));
 // Transiciones suaves: apuntar, zoom (rueda o pellizco) y plano lateral de la Onda
 aimMix=lerp(aimMix,aim?1:0,1-Math.exp(-dt*11));if(Math.abs(aimMix-(aim?1:0))<.002)aimMix=aim?1:0;
 camZoom=lerp(camZoom,dist,1-Math.exp(-dt*10));
 const A=aimMix,k=action?.i,shooting=!aim&&k===5;
 if(shooting&&cinematic<.05)sideShot=Math.sin(face-camYaw)>.13?-1:1;
 cinematic=lerp(cinematic,shooting?1:0,1-Math.exp(-dt*(shooting?6.3:3.84)));
 const cin=cinematic,portrait=mobile&&cam.aspect<1,angle=camYaw+(portrait?.19:.412)*cin*sideShot;
 const s=Math.sin(angle),c=Math.cos(angle),facing=Math.cos(face-camYaw);
 let r=lerp(camZoom+.69*cin,4.35,A)*(portrait?clamp(.72/cam.aspect,1.395,1.94):mobile?1.06:1);
 if(isCharm)r*=.435+.217*cin+.043*run;
 // La mira solo se oculta con Charmander de frente a la cámara; se toca el DOM solo cuando cambia
 const hideReticle=isCharm&&!aim&&!(action&&action.i>=3)&&facing>.22;
 if(hideReticle!==reticleHidden){reticleHidden=hideReticle;$('reticle').style.visibility=hideReticle?'hidden':'visible'}
 const yN=isCharm?(portrait?.274:.294+cin*.078):portrait?.59:.835+cin*.21,yA=isCharm?.383:portrait?.91:1.042;
 const shiftA=isCharm?(portrait?-.128:-.346):(portrait?-.41:-.81);
 // el lado del plano lateral se decide con un paso suave (antes saltaba de golpe al girar el personaje)
 const shiftN=cin*(isCharm?(portrait?.09:.232):(portrait?.21:.56))*sideShot*-clamp(facing*3,-1,1)+(portrait?0:-((isCharm?.141:.62)+(isCharm?.141:.24)*camRanged)*(1-cin));
 camRanged=lerp(camRanged,action&&(action.i===3||action.i===4)?1:0,1-Math.exp(-dt*4));
 const bias=portrait?(isCharm?-.068:-.171)*facing*(1-cin)*(1-A):0,shift=lerp(shiftN,shiftA,A)+bias;
 camGoal.copy(pos);camGoal.y+=lerp(yN,yA,A);camGoal.x+=shift*c;camGoal.z-=shift*s;
 const edgeCam=isCharm?8.32:7.91;camGoal.x=clamp(camGoal.x,-edgeCam,edgeCam);camGoal.z=clamp(camGoal.z,-edgeCam,edgeCam);
 camGoal.y-=(isCharm?.035:.12)*land;
 const lagH=1-Math.exp(-dt*lerp(12,18,A)),lagV=1-Math.exp(-dt*lerp(6.5,15,A));look.x=lerp(look.x,camGoal.x,lagH);look.z=lerp(look.z,camGoal.z,lagH);look.y=lerp(look.y,camGoal.y,lagV);
 const dashing=action?.i===-1?pulse(action.p,0,.12,.45,.9):0,fovGoal=41+4.2*run*(1-A)+1.6*flight+6*sprintMix*run*(1-A)+9*dashing-5*A-(beamGroup.visible?1.4:0)-(action?.id==='orb'?2.2*action.c:0)+7*camKick;
 camFov=lerp(camFov,fovGoal,1-Math.exp(-dt*(dashing>.1||camKick>.1?16:5)));if(Math.abs(cam.fov-camFov)>.01){cam.fov=camFov;cam.updateProjectionMatrix()}
 // Choque con paredes, suelo y techo: se acerca al instante (nunca atraviesa) y se aleja con suavidad.
 // Antes la distancia podía salir negativa pegado a la pared y la cámara pasaba al otro lado.
 const cp=Math.cos(camPitch);camOff.set(s*cp,Math.sin(camPitch),c*cp);
 const want=Math.min(Math.max(.3,wallHit(look,camOff).dist-.144),r);
 camR=camR<=0||want<camR?want:lerp(camR,want,1-Math.exp(-dt*4.5));
 cam.position.copy(look).addScaledVector(camOff,camR);
 if(camR<r-.001)cam.position.y+=Math.min(.81*r,Math.sqrt(Math.max(0,r*r-camR*camR))*.68)*ramp(r-camR,0,1.2)*(1-A);
 cam.position.y=clamp(cam.position.y,.183,6.7);if(A>0&&!isCharm&&camR<2.07)cam.position.y=Math.min(6.76,cam.position.y+2.75*ramp(2.07-camR,0,1.3)*A);
 camFocus.copy(look);
 // K.O.: la cámara se va despacio a rodear al que ha caído y luego vuelve sola
 const ko=rival.koView();koMix=lerp(koMix,ko?1:0,1-Math.exp(-dt*(ko?2.2:3.5)));
 if(koMix>.002){
  if(ko){koAngle+=dt*.45;camGoal.copy(ko)}else camGoal.copy(look);
  const ang=camYaw+koAngle,kr=isCharm&&ko&&ko.y<1?2.4:3.6;camOff.set(Math.sin(ang),.42,Math.cos(ang)).normalize();
  const lim=Math.max(.6,wallHit(camGoal,camOff).dist-.2);tmpCam.copy(camGoal).addScaledVector(camOff,Math.min(kr,lim));
  cam.position.lerp(tmpCam,koMix);camFocus.lerp(camGoal,koMix)
 }else koAngle=0;
 if(!Number.isFinite(cam.position.x+cam.position.y+cam.position.z)){cam.position.set(pos.x,pos.y+2,pos.z+4);camR=0}
 // líneas de velocidad
 const sp=Math.max(dashing,clamp((vel.length()/(isCharm?2.5:4.7)-.95)*2.2)*sprintMix,clamp((vel.length()-5.4)*.5));
 const sq=Math.round(sp*10)/10;if(sq!==speedFxShown){speedFxShown=sq;$('speedFx').style.opacity=String(sq*.85)}
 if(sq>0)$('speedFx').style.transform='rotate('+(Math.random()*6).toFixed(1)+'deg)';
 if((shake>.0003||camKick>.01)&&camCfg.shake)camFocus.add(camOff.set(Math.sin(simTime*64),Math.cos(simTime*54),Math.sin(simTime*43)).multiplyScalar((shake+camKick*.03)*.38*camCfg.shake));
 shake*=Math.exp(-dt*13);cam.lookAt(camFocus);
 camRoll=lerp(camRoll,aim||!camCfg.shake?0:clamp(-yawRate*run*.0065,-.045,.045)*camCfg.shake,1-Math.exp(-dt*5));cam.rotateZ(camRoll);cam.updateMatrixWorld()
}

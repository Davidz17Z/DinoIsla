// Cámara en tercera persona. Ajustes del jugador (se guardan y se aplican al momento):
// sens = sensibilidad, invert = invertir eje vertical, shake = temblor (1, .5 o 0), follow = seguir la espalda al correr (móvil).
// Ya no hay modo apuntar: la cámara va siempre por encima del hombro con la mira en el centro, y los ataques a
// distancia salen hacia la mira aunque te muevas. Encuadre fijo y estable, sin planos laterales ni balanceo.
const camCfg=(()=>{let c={};try{c=JSON.parse(localStorage.getItem('mewtwoCamara'))||{}}catch{}return Object.assign({sens:1,invert:0,shake:1,follow:1},c)})();
function saveCamCfg(){try{localStorage.setItem('mewtwoCamara',JSON.stringify(camCfg))}catch{}}
let camZoom=dist,camR=0,speedFxShown=-1,koMix=0,koAngle=0,camShoulder=0;
// Líneas de velocidad (sprint y esquiva): capa CSS que solo se toca cuando cambia
document.head.insertAdjacentHTML('beforeend','<style>#speedFx{position:absolute;inset:-12%;pointer-events:none;opacity:0;background:repeating-conic-gradient(from 0deg at 50% 50%,#fff0 0deg,#fff0 3.6deg,#ffffff40 4deg,#fff0 4.6deg);-webkit-mask:radial-gradient(circle at 50% 50%,transparent 40%,#000 80%);mask:radial-gradient(circle at 50% 50%,transparent 40%,#000 80%);mix-blend-mode:screen}</style>');
$('hud').insertAdjacentHTML('afterbegin','<div id="speedFx"></div>');
$('reticle').style.visibility='visible';
const camGoal=vec(),camOff=vec(),camFocus=vec(),tmpCam=vec();
function updateCamera(dt){
 // seguridad: si algo deja la cámara con valores no válidos, se recoloca detrás del personaje
 if(!Number.isFinite(look.x+look.y+look.z))look.set(pos.x,pos.y+1,pos.z);if(!Number.isFinite(camR))camR=0;if(!Number.isFinite(camYaw))camYaw=0;if(!Number.isFinite(pitch))pitch=.12;
 camKick=Math.max(0,camKick-dt*3.2);
 // Móvil: al correr sin atacar, la cámara se coloca poco a poco detrás (sin pelear con el dedo y sin girar si viene de frente)
 if(mobile&&camCfg.follow&&!action&&!paused&&performance.now()-camTouchAt>1100&&(stick.x||stick.z)&&run>.3){const d=Math.atan2(Math.sin(face-PI-camYaw),Math.cos(face-PI-camYaw));if(Math.abs(d)<2.1){camYaw+=d*Math.min(1,dt*.55*run);camTarget=null}}
 // PC sin ratón capturado: girar acercando el cursor a los bordes
 if(!mobile&&!paused&&!document.pointerLockElement&&hoverX!==null&&hoverY>.12&&hoverY<.8){const edge=ramp(hoverX,.08,0)-ramp(hoverX,.92,1);if(edge){camTarget=null;camYaw+=edge*2.4*camCfg.sens*dt}}
 if(camTarget!==null){let delta=Math.atan2(Math.sin(camTarget-camYaw),Math.cos(camTarget-camYaw));camYaw+=delta*(1-Math.exp(-dt*8));if(Math.abs(delta)<.002)camTarget=null}
 camPitch=lerp(camPitch,pitch,1-Math.exp(-dt*20));
 camZoom=lerp(camZoom,dist,1-Math.exp(-dt*10));
 // al lanzar Bola Sombra o Psicorrayo (o sus equivalentes) se acerca un poco al hombro
 camRanged=lerp(camRanged,action&&(action.i===3||action.i===4)?1:0,1-Math.exp(-dt*5));
 const portrait=mobile&&cam.aspect<1,s=Math.sin(camYaw),c=Math.cos(camYaw);
 let r=camZoom*(portrait?clamp(.72/cam.aspect,1.395,1.94):mobile?1.06:1)*(1-.1*camRanged);
 if(isCharm)r*=.5;
 // encuadre por encima del hombro derecho: el personaje queda a un lado y la mira libre en el centro
 const yN=isCharm?(portrait?.3:.36):portrait?.78:1.0;
 const shiftGoal=isCharm?(portrait?-.1:-.27-.05*camRanged):(portrait?-.3:-.62-.12*camRanged);
 camShoulder=lerp(camShoulder,shiftGoal,1-Math.exp(-dt*6));
 camGoal.copy(pos);camGoal.y+=yN-(isCharm?.03:.08)*land;camGoal.x+=camShoulder*c;camGoal.z-=camShoulder*s;
 const edgeCam=isCharm?8.32:7.91;camGoal.x=clamp(camGoal.x,-edgeCam,edgeCam);camGoal.z=clamp(camGoal.z,-edgeCam,edgeCam);
 const lagH=1-Math.exp(-dt*15),lagV=1-Math.exp(-dt*9);look.x=lerp(look.x,camGoal.x,lagH);look.z=lerp(look.z,camGoal.z,lagH);look.y=lerp(look.y,camGoal.y,lagV);
 // FOV: se abre un poco al correr, esprintar y esquivar; nada brusco
 const dashing=action?.i===-1?pulse(action.p,0,.12,.45,.9):0,fovGoal=42+2.4*run+3.2*sprintMix*run+5*dashing-2*camRanged+3*camKick;
 camFov=lerp(camFov,fovGoal,1-Math.exp(-dt*(dashing>.1||camKick>.1?10:4)));if(Math.abs(cam.fov-camFov)>.01){cam.fov=camFov;cam.updateProjectionMatrix()}
 // Choque con paredes, suelo y techo: se acerca al instante (nunca atraviesa) y se aleja con suavidad.
 const cp=Math.cos(camPitch);camOff.set(s*cp,Math.sin(camPitch),c*cp);
 const want=Math.min(Math.max(.3,wallHit(look,camOff).dist-.144),r);
 camR=camR<=0||want<camR?want:lerp(camR,want,1-Math.exp(-dt*4.5));
 cam.position.copy(look).addScaledVector(camOff,camR);
 if(camR<r-.001)cam.position.y+=Math.min(.81*r,Math.sqrt(Math.max(0,r*r-camR*camR))*.68)*ramp(r-camR,0,1.2);
 cam.position.y=clamp(cam.position.y,.183,6.7);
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
 // líneas de velocidad (sprint y esquiva)
 const sp=Math.max(dashing,clamp((vel.length()/fichaJugador().velocidad-.95)*2.2)*sprintMix);
 const sq=mobile?0:Math.round(sp*10)/10;if(sq!==speedFxShown){speedFxShown=sq;$('speedFx').style.opacity=String(sq*.6)}
 if(sq>0)$('speedFx').style.transform='rotate('+(Math.random()*6).toFixed(1)+'deg)';
 if((shake>.0003||camKick>.01)&&camCfg.shake)camFocus.add(camOff.set(Math.sin(simTime*64),Math.cos(simTime*54),Math.sin(simTime*43)).multiplyScalar((shake+camKick*.025)*.34*camCfg.shake));
 shake*=Math.exp(-dt*13);cam.lookAt(camFocus);cam.updateMatrixWorld()
}

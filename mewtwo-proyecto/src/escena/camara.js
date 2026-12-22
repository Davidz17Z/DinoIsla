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
// Orbita estable: la altura limitada por el suelo no cambia el zoom.
// El corte visual de una pared solo afecta al decorado. La sala física sigue a 8,68 m.
let snapCamera=true, followUsed=false, followBudget=0, lastManual=-1e6;
function resetOrbit(){
 snapCamera=true;camTarget=null;camRanged=koMix=koAngle=camKick=0;
 camPitch=pitch;camZoom=dist;followBudget=0;followUsed=false;lastManual=performance.now();
}
function steerCamera(dx,dy,h,v){
 if(!Number.isFinite(dx+dy)||(!dx&&!dy))return;
 camTouchAt=lastManual=performance.now();camTarget=null;followBudget=0;followUsed=true;
 const sens=clamp(Number(camCfg.sens)||1,.3,2.2);
 camYaw-=dx*h*sens;
 pitch=clamp(pitch+dy*v*sens*(camCfg.invert?-1:1),-.49,1.04)
}
function updateCamera(dt){
 const now=performance.now();
 dt=clamp(dt,0,.085);
 if(!Number.isFinite(camYaw))camYaw=0;
 if(!Number.isFinite(pitch))pitch=.12;
 if(!Number.isFinite(dist))dist=4.14;
 if(!Number.isFinite(look.x+look.y+look.z+camZoom+camPitch+camShoulder+camR))resetOrbit();
 camKick=Math.max(0,camKick-dt*3.2);
 // La dirección de marcha depende del giro. Tomar una sola referencia por avance
 // evita la realimentación al desplazarse lateralmente o en diagonal.
 if(mobile){
  const forward=stick.z>.49&&Math.abs(stick.x)<.16;
  if(!forward){followUsed=false;followBudget=0}
  else if(camCfg.follow&&!action&&!paused&&camTarget===null&&now-lastManual>1150){
   if(!followUsed){
    const d=Math.atan2(Math.sin(face-PI-camYaw),Math.cos(face-PI-camYaw));
    followBudget=Math.abs(d)<1.6?clamp(d,-.38,.38):0;followUsed=true
   }
   const step=followBudget*(1-Math.exp(-dt*3.4));camYaw+=step;followBudget-=step
  }else followBudget=0
 }
 if(camTarget!==null){
  const delta=Math.atan2(Math.sin(camTarget-camYaw),Math.cos(camTarget-camYaw));
  camYaw+=delta*(1-Math.exp(-dt*8));
  if(Math.abs(delta)<.002)camTarget=null
 }
 camPitch=lerp(camPitch,pitch,1-Math.exp(-dt*20));
 camZoom=lerp(camZoom,dist,1-Math.exp(-dt*10));
 camRanged=lerp(camRanged,action&&(action.i===3||action.i===4)?1:0,1-Math.exp(-dt*5));
 const portrait=mobile&&cam.aspect<1,s=Math.sin(camYaw),c=Math.cos(camYaw);
 const size=isTitan?1.92:isCharm?.5:1,base=camZoom*size*(portrait?(isTitan?clamp(.94/cam.aspect,1.39,2.52):clamp(.72/cam.aspect,1.395,1.94)):mobile?1.06:1);
 const radius=Math.max(isTitan?(portrait?Math.min(18,8.55/cam.aspect):6.37):isCharm?1.12:2.94,base*(1-.085*camRanged));
 const yN=isTitan?1.87:isCharm?(portrait?.31:.36):portrait?.89:1.0;
 const shiftGoal=(isTitan?(portrait?-.025-.95*camRanged:-.45-2.29*camRanged):isCharm?(portrait?-.1:-.27-.05*camRanged):(portrait?-.3:-.62-.12*camRanged))*Math.min(1,radius/(size*3.93));
 camShoulder=snapCamera?shiftGoal:lerp(camShoulder,shiftGoal,1-Math.exp(-dt*8));
 camGoal.copy(pos);camGoal.y+=yN-(isCharm?.03:.08)*land;
 camGoal.x+=camShoulder*c;camGoal.z-=camShoulder*s;
 const lagH=snapCamera?1:1-Math.exp(-dt*19),lagV=snapCamera?1:1-Math.exp(-dt*13);
 look.x=lerp(look.x,camGoal.x,lagH);look.z=lerp(look.z,camGoal.z,lagH);look.y=lerp(look.y,camGoal.y,lagV);
 const lag=Math.min(size*.39,.105*radius);
 look.x=clamp(look.x,camGoal.x-lag,camGoal.x+lag);look.z=clamp(look.z,camGoal.z-lag,camGoal.z+lag);
 look.y=clamp(look.y,camGoal.y-lag,camGoal.y+lag);
 // El rayo de la mira debe pasar por el interior aunque el hombro se pegue a un muro.
 look.x=clamp(look.x,-8.59,8.59);look.z=clamp(look.z,-8.59,8.59);
 const dashing=action?.i===-1?pulse(action.p,0,.12,.45,.9):0,fovGoal=42+2.4*run+3.2*sprintMix*run+5*dashing-2*camRanged+3*camKick;
 camFov=lerp(camFov,fovGoal,1-Math.exp(-dt*(dashing>.1||camKick>.1?10:4)));
 if(Math.abs(cam.fov-camFov)>.01){cam.fov=camFov;cam.updateProjectionMatrix()}
 camR=radius;
 snapCamera=false;
 const low=.115,high=6.61;
 // Conservar la longitud del brazo. Tras tocar el suelo se puede seguir
 // elevando la mira, dentro de la zona que mantiene al personaje en pantalla.
 const dy=clamp(radius*Math.sin(camPitch),low-look.y,high-look.y);
 const flat=Math.sqrt(Math.max(.001,radius*radius-dy*dy));
 cam.position.set(look.x+s*flat,look.y+dy,look.z+c*flat);
 camFocus.copy(look);
 const arc=camPitch-Math.atan2(dy,flat);
 const extra=arc<0?-.128*Math.tanh(-arc/.16):.083*Math.tanh(arc/.105);
 camFocus.y=cam.position.y-flat*Math.tan(Math.atan2(dy,flat)+extra);
 const ko=rival.koView();
 koMix=lerp(koMix,ko?1:0,1-Math.exp(-dt*(ko?2.2:3.5)));
 if(koMix>.002){
  if(ko){koAngle+=dt*.45;camGoal.copy(ko)}else camGoal.copy(look);
  const ang=camYaw+koAngle*koMix,kr=lerp(radius,ko&&ko.y<1?2.4:3.6,koMix);
  camFocus.lerp(camGoal,koMix);
  const theta=lerp(Math.atan2(dy,flat)+extra,.39,koMix),offset=kr*Math.cos(theta);
  cam.position.set(camFocus.x+Math.sin(ang)*offset,clamp(camFocus.y+kr*Math.sin(theta),low,high),camFocus.z+Math.cos(ang)*offset)
 }else koAngle=0;
 updateRoomView(cam.position);
 // líneas de velocidad (sprint y esquiva)
 const sp=Math.max(dashing,clamp((vel.length()/fichaJugador().velocidad-.95)*2.2)*sprintMix);
 const sq=mobile?0:Math.round(sp*10)/10;if(sq!==speedFxShown){speedFxShown=sq;$('speedFx').style.opacity=String(sq*.6)}
 if(sq>0)$('speedFx').style.transform='rotate('+(Math.random()*6).toFixed(1)+'deg)';
 if((shake>.0003||camKick>.01)&&camCfg.shake)camFocus.add(camOff.set(Math.sin(simTime*64),Math.cos(simTime*54),Math.sin(simTime*43)).multiplyScalar((shake+camKick*.025)*.34*camCfg.shake));
 shake*=Math.exp(-dt*13);cam.lookAt(camFocus);cam.updateMatrixWorld()
}

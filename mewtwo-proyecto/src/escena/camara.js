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
const camAntes=vec(),camGoal=vec(),camOff=vec(),camFocus=vec(),tmpCam=vec();
// Orbita estable: la altura limitada por el suelo no cambia el zoom.
// El corte visual de una pared solo afecta al decorado. La sala física sigue a 8,68 m.
const SIGUE=[['x',19],['y',13],['z',19]];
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
 pitch=clamp(pitch+dy*v*sens*(camCfg.invert?-1:1),-(mundo.miraAlto??.49),1.04)   // miraAlto: al aire libre se puede mirar hasta arriba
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
 const v=mundo.encuadre(camaraDe(fichaJugador())),size=v.tamaño,[zoomK,zoomMin,zoomMax]=v.zoomVertical;
 const base=camZoom*size*(portrait?clamp(zoomK/cam.aspect,zoomMin,zoomMax):mobile?1.06:1);
 const radius=Math.max(portrait?Math.max(v.radio,Math.min(18,v.radioVertical/cam.aspect)):v.radio,base*(1-.085*camRanged));
 const yN=portrait?v.miraVertical:v.mira,[hombro,alApuntar]=portrait?v.hombroVertical:v.hombro;
 const shiftGoal=(hombro+alApuntar*camRanged)*Math.min(1,radius/(size*3.93));
 camShoulder=snapCamera?shiftGoal:lerp(camShoulder,shiftGoal,1-Math.exp(-dt*8));
 camGoal.copy(pos);camGoal.y+=yN-v.agacha*land;
 camGoal.x+=camShoulder*c;camGoal.z-=camShoulder*s;
 // Solución exacta de seguir a algo que se mueve: la distancia a la que se queda la cámara no depende de lo que dure el cuadro. Si no, con
 // cuadros desiguales el personaje da saltitos en la pantalla, sobre todo volando.
 if(snapCamera)look.copy(camGoal);
 else if(dt>0)for(const [e,k] of SIGUE){const v=(camGoal[e]-camAntes[e])/dt/k;look[e]=camGoal[e]-v+(look[e]-camAntes[e]+v)*Math.exp(-dt*k)}
 camAntes.copy(camGoal);
 const lag=Math.min(size*.39,.105*radius);
 look.x=clamp(look.x,camGoal.x-lag,camGoal.x+lag);look.z=clamp(look.z,camGoal.z-lag,camGoal.z+lag);
 look.y=clamp(look.y,camGoal.y-lag,camGoal.y+lag);
 // El rayo de la mira debe pasar por el interior aunque el hombro se pegue a un muro.
 if(!mundo.abierto){look.x=clamp(look.x,-8.59,8.59);look.z=clamp(look.z,-8.59,8.59)}
 const dashing=action?.i===-1?pulse(action.p,0,.12,.45,.9):0,fovGoal=42+mundo.fov+2.4*run+3.2*sprintMix*run+5*dashing-2*camRanged+3*camKick;
 camFov=lerp(camFov,fovGoal,1-Math.exp(-dt*(dashing>.1||camKick>.1?10:4)));
 if(Math.abs(cam.fov-camFov)>.01){cam.fov=camFov;cam.updateProjectionMatrix()}
 camR=radius;
 const low=mundo.bajoCamara(s,c,radius,dt,snapCamera),high=mundo.abierto?look.y+radius:6.61;
 snapCamera=false;
 // Conservar la longitud del brazo. Tras tocar el suelo se puede seguir
 // elevando la mira, dentro de la zona que mantiene al personaje en pantalla.
 const dy=clamp(radius*Math.sin(camPitch),low-look.y,high-look.y);
 const flat=Math.sqrt(Math.max(.001,radius*radius-dy*dy));
 cam.position.set(look.x+s*flat,look.y+dy,look.z+c*flat);
 camFocus.copy(look);
 const arc=camPitch-Math.atan2(dy,flat);
 const extra=arc<0?mundo.miraAlto?arc:-.128*Math.tanh(-arc/.16):.083*Math.tanh(arc/.105);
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
 if(!mundo.abierto)updateRoomView(cam.position);
 // líneas de velocidad (sprint y esquiva)
 const sp=Math.max(dashing,clamp((vel.length()/fichaJugador().velocidad-.95)*2.2)*sprintMix);
 const sq=mobile?0:Math.round(sp*10)/10;if(sq!==speedFxShown){speedFxShown=sq;$('speedFx').style.opacity=String(sq*.6)}
 if(sq>0)$('speedFx').style.transform='rotate('+(Math.random()*6).toFixed(1)+'deg)';
 mundo.plano?.(dt,camFocus);
 if((shake>.0003||camKick>.01)&&camCfg.shake)camFocus.add(camOff.set(Math.sin(simTime*64),Math.cos(simTime*54),Math.sin(simTime*43)).multiplyScalar((shake+camKick*.025)*.34*camCfg.shake));
 shake*=Math.exp(-dt*13);cam.lookAt(camFocus);cam.updateMatrixWorld()
}

// Encuadre según la altura del Pokémon, entre estas tres referencias. «camara» en la ficha cambia lo que haga falta.
// tamaño: escala de la distancia; radio: distancia mínima; mira: altura a la que apunta; hombro: [desvío lateral, extra al apuntar];
// «Vertical»: móvil en vertical; agacha: cuánto baja al aterrizar; inicio: [orientación, giro de la cámara, inclinación].
const CAMARAS=[
 {altura:.6,tamaño:.5,radio:1.12,radioVertical:0,zoomVertical:[.72,1.395,1.94],mira:.36,miraVertical:.31,hombro:[-.27,-.05],hombroVertical:[-.1,0],agacha:.03,inicio:[-.19,.19,.123]},
 {altura:2,tamaño:1,radio:2.94,radioVertical:0,zoomVertical:[.72,1.395,1.94],mira:1,miraVertical:.89,hombro:[-.62,-.12],hombroVertical:[-.3,0],agacha:.08,inicio:[.137,-.27,.176]},
 {altura:3.7,tamaño:1.92,radio:6.37,radioVertical:8.55,zoomVertical:[.94,1.39,2.52],mira:1.87,miraVertical:1.87,hombro:[-.45,-2.29],hombroVertical:[-.025,-.95],agacha:.08,inicio:[.137,-.27,.176]}];
const encuadres=new WeakMap();
function camaraDe(f){
 if(encuadres.has(f))return encuadres.get(f);
 const k=f.altura>CAMARAS[1].altura?1:0,a=CAMARAS[k],b=CAMARAS[k+1],t=clamp((f.altura-a.altura)/(b.altura-a.altura));
 const v={};for(const c in a)v[c]=Array.isArray(a[c])?a[c].map((x,i)=>lerp(x,b[c][i],t)):lerp(a[c],b[c],t);
 Object.assign(v,f.camara);encuadres.set(f,v);return v
}

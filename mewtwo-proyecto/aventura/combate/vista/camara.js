// Cámara de la pelea (CinematicCameraController). Manda siempre el jugador: el ratón o el dedo la giran y esto solo encuadra. Se pone detrás del
// Pokémon, algo a un lado, y mira entre él y el rival; se aleja si se separan, se acerca y se inclina un instante en los golpes grandes y en los
// choques, y nunca cambia hacia dónde se mueve el jugador. En Ajustes de la pelea se puede suavizar o quitar del todo.
const CAMARA_PELEA=(()=>{
 const foco=vec(),mira=vec(),A=vec(),D=vec(),B=vec();let lejos=0,alza=0,mole=0,entra=0,golpe=0,ladea=0,ladeaA=0,libre=9,nueva=true,tiembla=0,fov=0,guia=1,anda=0;
 const guardada=()=>{try{return localStorage.getItem('mewtwo-pelea-camara')||''}catch{return ''}};let modo=['cine','suave','quieta'].includes(guardada())?guardada():matchMedia('(prefers-reduced-motion:reduce)').matches?'suave':'cine';
 const fuerza=()=>modo==='cine'?1:modo==='suave'?.35:0,ang=a=>Math.atan2(Math.sin(a),Math.cos(a));
 function golpea(k,lado=0){golpe=Math.max(golpe,k*.6*fuerza());ladeaA=clamp(lado,-1,1)*.045*k*fuerza()}
 const sacude=k=>{tiembla=Math.min(.3,Math.max(tiembla,k*.5*fuerza()*(camCfg.shake??1)))};
 function plano(dt,camFocus){
  const b=PELEA.b,yo=PELEA.yo,x=yo&&PELEA.actor(yo);if(!x)return;const base=bosque.base,ver=PELEA.o.mira,ve=ver&&PELEA.rival?COMBATE.centro(PELEA.rival):PELEA.mira,fin=b.fase==='fin',f=fuerza();
  // ayuda suave: solo si el jugador no la está moviendo. Va hacia el rival cuando se sale de la vista
  const quieto=performance.now()-lastManual>(mobile?700:900);let d=0,h=0,dv=0;
  if(ve){const ex=ve.x-x.P.x,ez=ve.z-x.P.z;d=Math.hypot(ex,ez);dv=Math.abs(ve.y-(x.P.y+yo.alto*.6));h=Math.atan2(-ex,-ez);
   const q=ang(h-camYaw),orilla=mobile?.2:.28;guia=lerp(guia,quieto&&!fin?1:0,1-Math.exp(-dt*4));if(Math.abs(q)>orilla&&d>.6&&PELEA.sigue&&!ver)camYaw+=(q-Math.sign(q)*orilla)*(1-Math.exp(-dt*3.1*guia*(modo==='quieta'?.6:1)))}
  // al mirar una pelea sin jugar: de lado, con los dos a la vista
  if(ver&&ve&&!fin&&d>.8){const a=ang(h+PI/2-camYaw),c=ang(h-PI/2-camYaw),q=Math.abs(a)<Math.abs(c)?a:c;camYaw+=clamp(q,-.9,.9)*(1-Math.exp(-dt*1.6));if(quieto)camPitch=lerp(camPitch,.0,1-Math.exp(-dt))}
  if(fin){anda+=dt;camYaw+=dt*.16*f}else anda=0;
  const alto=yo.alto,otro=PELEA.rival,portrait=cam.aspect<1,ancho=clamp(dist/3.93,.62,1.7);
  // Distancia: según el tamaño de los dos y lo separados que estén, sin que el rival se haga diminuto
  const tam=Math.max(alto,otro?otro.alto*.62:0,.8),quiere=(ver?1.75+1.46*tam+Math.min(3.1,d*.27)+Math.min(3.2,Math.max(0,dv-.5))+(otro?Math.max(0,otro.alto-1.9)*.7:0):1.5+1.32*tam+Math.min(1.2,d*.14)+Math.min(1.8,Math.max(0,dv-.5)*.6)+(otro?Math.max(0,otro.alto-1.9)*.5:0))*ancho*(portrait?1.45:1)*(ver?1+Math.min(.7,d*.045):1)*(b.concentrado?.92:1)*(b.forcejeos.length?1.12:1)+(ver&&otro?Math.max(0,dv+.5*(yo.alto+otro.alto)-2.2)*1.1:0);
  lejos=nueva?quiere:lerp(lejos,quiere,1-Math.exp(-dt*2.6));
  // Punto al que mira: el jugador. Se corre hacia el rival solo un poco (como mucho, medio cuerpo): quien pelea no se sale nunca del centro
  const cerca=clamp(1-(d-1)/3),k=ve?ver?.5:Math.min(.3,(.2+.24*tam)/Math.max(1,d))*(1-.25*cerca):0;A.set(x.P.x,x.P.y-base+yo.alto*(mobile?.6:.7)+.1,x.P.z);if(ve)B.set(ve.x,ve.y-base,ve.z);if(k){const y=A.y;A.lerp(B,k);A.y=ver?lerp(y,B.y,Math.max(k,Math.min(.48,dv*.2))):y+clamp((B.y-y)*Math.max(k,Math.min(.34,dv*.16)),-.2-.2*alto,.25+.3*alto)}A.y=Math.max(A.y,x.P.y-base+yo.alto*.5);
  if(nueva)foco.copy(A);else foco.lerp(A,1-Math.exp(-dt*(ver?9:10+16*Math.min(2,foco.distanceTo(A)))));   // cuanto más se aleja (una embestida, un golpe que lo lanza), más deprisa va detrás
  const s=Math.sin(camYaw),c=Math.cos(camYaw),tapa=otro&&!ver?clamp((alto-otro.alto*.8-Math.max(0,dv-.6))/alto)*clamp(1.5-d*.16):0,hombro=ver?0:(portrait?.14:.44)*Math.sqrt(tam)*Math.max(clamp(d/2.2,.45,1),.45+.95*tapa);   // si el rival es más bajo, el propio cuerpo lo taparía: más a un lado y más desde arriba
  mira.copy(foco);
  // Un rival enorme no cabe mirando al frente: la cámara baja un poco y mira hacia arriba (más mientras baja del cielo)
  {const q=otro&&!ver?.17*clamp((otro.alto-3.4)/2)+.12*clamp((b.jefe?.llega||0)*1.2):0;mole=nueva?q:lerp(mole,q,1-Math.exp(-dt*2.2))}
  alza=nueva?tapa:lerp(alza,tapa,1-Math.exp(-dt*3));const pi=clamp(camPitch+.09+.12*cerca*(1-4*mole)+.24*alza-mole,-.4,1.1);mira.y+=mole*3.4;D.set(s*Math.cos(pi),Math.sin(pi),c*Math.cos(pi));let L=lejos*(1-.1*golpe);
  const lado=hombro*(nueva||ver?1:clamp(libre/L,.3,1));mira.x+=c*lado;mira.z-=s*lado;   // si algo obliga a acercar la cámara, también se arrima menos a un lado
  // El jugador no sale de la parte central de la pantalla, pase lo que pase: si se escaparía, la mira va con él
  if(!ver){const l=nueva?L:Math.min(L,libre),q=Math.tan(cam.fov*Math.PI/360)*l,sp=Math.sin(pi),cp=Math.cos(pi),ex=mira.x-x.P.x,ey=mira.y-(x.P.y-base+alto*.55),ez=mira.z-x.P.z,de=ex*c-ez*s,ar=ey*cp-(ex*s+ez*c)*sp,m=q*cam.aspect*(portrait?.42:.34),a=clamp(de,-m,m)-de,h=clamp(ar,-q*.3,q*.42)-ar;mira.x+=c*a-s*sp*h;mira.z+=-s*a-c*sp*h;mira.y+=cp*h}
  // Nada entre la cámara y el jugador: si hay un tronco o una roca en medio, se acerca
  let L2=L;
  // las rocas del sitio también tapan: la cámara se pone por delante de ellas
  for(const o of PELEA.b.entorno.objetos){if(o.vuela||o.blando||o.alto<alto*.45)continue;for(let i=2;i<=12;i++){const u=L*i/12;if(Math.hypot(mira.x+D.x*u-o.p.x,mira.z+D.z*u-o.p.z)<o.r+.18&&mira.y+D.y*u+base<o.p.y+o.alto+.12){L2=Math.min(L2,Math.max(alto*.9+.5,u-L/12));break}}}
  for(const q of terreno.cerca(mira.x,mira.z)){if(q.r<.18)continue;for(let i=3;i<=10;i++){const u=L*i/10,px=mira.x+D.x*u,pz=mira.z+D.z*u,py=mira.y+D.y*u+base,m=terreno.contacto(q,px,pz);if(m&&m.d<.16&&py<(q.tope??m.alto??1e9)&&py>(q.bajo??-1e9)){L2=Math.min(L2,Math.max(alto*.9+.5,u-L/10));break}}}
  if(DENTRO)for(let i=2;i<=14;i++){const u=L*i/14,px=mira.x+D.x*u,pz=mira.z+D.z*u;if(MAPA.dPared(px,pz)<.36||mira.y+D.y*u+base>CUEVA_.techo(px,pz)-.3){L2=Math.min(L2,Math.max(alto*.9+.5,u-L/14));break}}   // paredes y techo
  libre=nueva?L2:L2<libre?lerp(libre,L2,1-Math.exp(-dt*14)):lerp(libre,L2,1-Math.exp(-dt*2.2));const l=Math.min(L,libre);
  cam.position.copy(mira).addScaledVector(D,l);
  const y=Math.max(terreno.altura(cam.position.x,cam.position.z),terreno.nivel(cam.position.x,cam.position.z))-base+.22;if(cam.position.y<y)cam.position.y=y;
  camFocus.copy(mira);
  // efectos cortos: acercarse, ladearse y temblar. No mueven el punto al que se apunta
  golpe*=Math.exp(-dt*6);ladeaA*=Math.exp(-dt*7);ladea=lerp(ladea,ladeaA,1-Math.exp(-dt*16));cam.up.set(Math.sin(ladea)*c,Math.cos(ladea),-Math.sin(ladea)*s);
  const meta=(portrait?50:46)-7*golpe-(b.concentrado?5*f:0)+(yo.corre?3*f:0)+(b.forcejeos.length?-3*f:0);fov=nueva?meta:lerp(fov,meta,1-Math.exp(-dt*(golpe>.2?14:5)));if(Math.abs(cam.fov-fov)>.02){cam.fov=fov;cam.updateProjectionMatrix()}
  if(tiembla>.002){const t=EFECTOS.hora;A.set(Math.sin(t*71),Math.cos(t*63),Math.sin(t*57)).multiplyScalar(tiembla*.16);camFocus.add(A);cam.position.addScaledVector(A,.6);tiembla*=Math.exp(-dt*9)}
  nueva=false
 }
 // Desde la cámara hacia delante, en el mapa: con esto se apunta
 function rayo(){const d=cam.getWorldDirection(A);return {o:{x:cam.position.x,y:cam.position.y+bosque.base,z:cam.position.z},d:{x:d.x,y:d.y,z:d.z}}}
 return {plano,golpea,sacude,rayo,empieza(){nueva=true;golpe=tiembla=ladea=ladeaA=0;libre=99},acaba(){cam.up.set(0,1,0);camFov=cam.fov},get modo(){return modo},set modo(m){modo=m;try{localStorage.setItem('mewtwo-pelea-camara',m)}catch{}}}
})();

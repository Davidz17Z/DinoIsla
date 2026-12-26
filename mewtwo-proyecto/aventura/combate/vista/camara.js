// Cámara de la pelea (CinematicCameraController). Manda siempre el jugador: el ratón o el dedo la giran y esto solo encuadra. Se pone detrás del
// Pokémon, algo a un lado, y mira entre él y el rival; se aleja si se separan, se acerca y se inclina un instante en los golpes grandes y en los
// choques, y nunca cambia hacia dónde se mueve el jugador. En Ajustes de la pelea se puede suavizar o quitar del todo.
const CAMARA_PELEA=(()=>{
 const foco=vec(),mira=vec(),A=vec(),D=vec(),B=vec();let echado=0,rodea=0,ladoR=1,cruza=false,tCruce=9,lejos=0,alza=0,mole=0,entra=0,golpe=0,ladea=0,ladeaA=0,libre=9,nueva=true,tiembla=0,fov=0,guia=1,anda=0,sube=0;const O=vec(),N=vec(),Y=vec(),tiron=vec(),tironV=vec();
 // Lo que se prueba, en orden: [cuánto más arriba, cuánto hacia un lado]. Sigue primero por el lado que ya llevaba, para no ir y venir
 const PRUEBA=(k=>[[[0,0]],k(1),k(-1)])(s=>[[0,0],[.16,0],[.3,0],[.1,.42*s],[.1,-.42*s],[.18,.8*s],[.18,-.8*s],[.46,0],[.3,1.15*s],[.3,-1.15*s],[.64,0]]);
 const guardada=()=>{try{return localStorage.getItem('mewtwo-pelea-camara')||''}catch{return ''}};let modo=['cine','suave','quieta'].includes(guardada())?guardada():matchMedia('(prefers-reduced-motion:reduce)').matches?'suave':'cine';
 const fuerza=()=>modo==='cine'?1:modo==='suave'?.35:0,ang=a=>Math.atan2(Math.sin(a),Math.cos(a));
 function golpea(k,lado=0){golpe=Math.max(golpe,k*.6*fuerza());ladeaA=clamp(lado,-1,1)*.045*k*fuerza()}
 const sacude=k=>{tiembla=Math.min(.5,Math.max(tiembla,k*.62*fuerza()*(camCfg.shake??1)))};
 // Un golpe con dirección: la cámara se va un poco hacia donde va el golpe y vuelve. Se nota mucho más que temblar, y marea menos
 const empuja=(d,k)=>{if(!d)return;const f=k*fuerza()*(camCfg.shake??1);tironV.x+=d.x*f*2.6;tironV.y+=((d.y||0)*.6+.25)*f*2.6;tironV.z+=d.z*f*2.6;tironV.clampLength(0,3.4)};
 // Cuánto se puede alejar la cámara desde «mira» hacia D sin que nada tape el cuerpo del jugador (Y, su centro) y sin meterse en una roca, un tronco grueso, una pared o el terreno. Se mira toda la línea, no solo el
 // principio. Los troncos finos y las copas no cuentan: esos se abren solos (DESPEJA, en vegetacion.js), que es mejor que dar tirones con la cámara
 function hueco(L,min,bajo,base){
  const n=14,du=L/n,OB=PELEA.b.entorno.objetos;
  for(let i=1;i<=n;i++){
   const u=du*i,k=i/n,px=Y.x+(mira.x+D.x*L-Y.x)*k,pz=Y.z+(mira.z+D.z*L-Y.z)*k,py=Y.y+(mira.y+D.y*L-Y.y)*k+base;let mal=false;
   if(DENTRO)mal=MAPA.dPared(px,pz)<.36||py>CUEVA_.techo(px,pz)-.3;else mal=py<terreno.altura(px,pz)+.12+.13*i/n;
   if(!mal)for(const o of OB)if(!o.vuela&&!o.blando&&o.alto>=bajo&&Math.hypot(px-o.p.x,pz-o.p.z)<o.r+.2&&py<o.p.y+o.alto+.14){mal=true;break}
   if(!mal)for(const q of terreno.cerca(px,pz)){if(q.r<.62&&!q.a)continue;const m=terreno.contacto(q,px,pz);if(m.d<q.r+.2&&py<(q.tope??m.alto??1e9)+.12&&py>(q.bajo??-1e9)){mal=true;break}}
   if(mal)return Math.max(min,(u-du)*.96)
  }
  return L
 }
 function plano(dt,camFocus){
  const b=PELEA.b,yo=PELEA.yo,x=yo&&PELEA.actor(yo);if(!x)return;const base=bosque.base,ver=PELEA.o.mira,ve=ver&&PELEA.rival?COMBATE.centro(PELEA.rival):PELEA.mira,fin=b.fase==='fin',f=fuerza();
  // ayuda suave: solo si el jugador no la está moviendo. Va hacia el rival cuando se sale de la vista
  const quieto=performance.now()-lastManual>(mobile?700:900);let d=0,h=0,dv=0;
  if(ve){const ex=ve.x-x.P.x,ez=ve.z-x.P.z;d=Math.hypot(ex,ez);dv=Math.abs(ve.y-(x.P.y+yo.alto*.6));h=Math.atan2(-ex,-ez);
   const q=ang(h-camYaw),orilla=mobile?.2:.28;guia=lerp(guia,quieto&&!fin?1:0,1-Math.exp(-dt*4));
   // Se han cruzado: la cámara no da el latigazo. Espera un momento, por si vuelven a cruzarse, y luego gira despacio. Y con el rival encima o pegado, su dirección no dice nada: tampoco gira
   if(Math.abs(q)>1.9){if(!cruza){cruza=true;tCruce=0}}else if(Math.abs(q)<.7)cruza=false;tCruce+=dt;const pegado=clamp((d-.7)/1.1),espera=cruza?clamp((tCruce-.35)/.3):1;
   if(Math.abs(q)>orilla&&PELEA.sigue&&!ver){const g=(q-Math.sign(q)*orilla)*(1-Math.exp(-dt*3.1*guia*(modo==='quieta'?.6:1)))*pegado*espera;camYaw+=clamp(g,-2.7*dt,2.7*dt)}}
  // al mirar una pelea sin jugar: de lado, con los dos a la vista
  if(ver&&ve&&!fin&&d>.8){const a=ang(h+PI/2-camYaw),c=ang(h-PI/2-camYaw),q=Math.abs(a)<Math.abs(c)?a:c;camYaw+=clamp(q,-.9,.9)*(1-Math.exp(-dt*1.6));if(quieto)camPitch=lerp(camPitch,.0,1-Math.exp(-dt))}
  if(fin){anda+=dt;camYaw+=dt*.16*f}else anda=0;
  echado=nueva?0:lerp(echado,['volando','suelo','levanta'].includes(yo.pose)&&!ver?1:0,1-Math.exp(-dt*(yo.pose==='volando'?14:4)));   // lanzado o en el suelo: se le enfoca a él y se deja más aire
  const alto=yo.alto,otro=PELEA.rival,portrait=cam.aspect<1,ancho=clamp(dist/3.93,.62,1.7);
  // Distancia: manda el tamaño de quien juega, para que no se vea nunca diminuto. Un rival enorme solo la alarga un poco, y sobre todo cuando está encima:
  // lo que no cabe se gana bajando la cámara y mirando hacia arriba
  const tam=ver?Math.max(alto,otro?otro.alto*.62:0,.8):Math.max(alto,otro?Math.min(otro.alto*.62,alto*1.12):0,.8),gigante=otro&&!ver?clamp((otro.alto-Math.max(2.6,alto*1.5))/2):0,pega_=clamp(1-(d-2)/5),enAire=gigante&&otro&&!otro.suelo?clamp((otro.p.y-b.entorno.suelo(otro.p.x,otro.p.z))/3):0,quiere=1.1*echado+(ver?1.75+1.46*tam+Math.min(3.1,d*.27)+Math.min(3.2,Math.max(0,dv-.5))+(otro?Math.max(0,otro.alto-1.9)*.7:0):1.5+1.32*tam+Math.min(1.2,d*.14)+Math.min(1.8,Math.max(0,dv-.5)*.6)*(1-.72*gigante)+(otro?Math.max(0,otro.alto-1.9)*lerp(.5,.08+.2*pega_,gigante):0))*ancho*(portrait?1.45:1)*(ver?1+Math.min(.7,d*.045):1)*(b.concentrado?.92:1)*(b.forcejeos.length?1.12:1)+(ver&&otro?Math.max(0,dv+.5*(yo.alto+otro.alto)-2.2)*1.1:0);
  lejos=nueva?quiere:lerp(lejos,quiere,1-Math.exp(-dt*2.6));
  // Punto al que mira: el jugador. Se corre hacia el rival solo un poco (como mucho, medio cuerpo): quien pelea no se sale nunca del centro
  const cerca=clamp(1-(d-1)/3),k=ve?ver?.5:Math.min(.3,(.2+.24*tam)/Math.max(1,d))*(1-.25*cerca):0;A.set(x.P.x,x.P.y-base+yo.alto*(mobile?.6:.7)+.1,x.P.z);if(ve)B.set(ve.x,ve.y-base,ve.z);if(k){const y=A.y;A.lerp(B,k);A.y=ver?lerp(y,B.y,Math.max(k,Math.min(.48,dv*.2))):y+clamp((B.y-y)*Math.max(k,Math.min(.34,dv*.16)),-.2-.2*alto,.25+.3*alto)}A.y=Math.max(A.y,x.P.y-base+yo.alto*.5);
  if(nueva)foco.copy(A);else foco.lerp(A,1-Math.exp(-dt*(ver?9:10+16*Math.min(2,foco.distanceTo(A)))));   // cuanto más se aleja (una embestida, un golpe que lo lanza), más deprisa va detrás
  const s=Math.sin(camYaw),c=Math.cos(camYaw),encima=otro&&!ver?clamp((dv-1.2)/1.6)*clamp(1.9-d*.45):0,tapa=otro&&!ver?clamp((alto-otro.alto*.8-Math.max(0,dv-.6))/alto)*clamp(1.5-d*.16):0,hombro=ver?0:(portrait?.14:.44)*Math.sqrt(tam)*Math.max(clamp(d/2.2,.45,1),.45+.95*tapa,.45+1.5*encima);   // si el rival es más bajo, el propio cuerpo lo taparía: más a un lado y más desde arriba
  mira.copy(foco);
  // Un rival enorme no cabe mirando al frente: la cámara baja un poco y mira hacia arriba (más mientras baja del cielo)
  {const q=otro&&!ver?.17*clamp((otro.alto-3.4)/2)+.12*clamp((b.jefe?.llega||0)*1.2)+.1*enAire:0;mole=nueva?q:lerp(mole,q,1-Math.exp(-dt*2.2))}
  alza=nueva?tapa:lerp(alza,tapa,1-Math.exp(-dt*3));const pi=clamp(camPitch+.09+.12*cerca*(1-4*mole)+.24*alza-mole,-.4,1.1);mira.y+=mole*3.4;D.set(s*Math.cos(pi),Math.sin(pi),c*Math.cos(pi));let L=lejos*(1-.1*golpe);
  const lado=hombro*(nueva||ver?1:clamp(libre/L,.3,1));mira.x+=c*lado;mira.z-=s*lado;   // si algo obliga a acercar la cámara, también se arrima menos a un lado
  // El jugador no sale de la parte central de la pantalla, pase lo que pase: si se escaparía, la mira va con él
  if(!ver){const l=nueva?L:Math.min(L,libre),q=Math.tan(cam.fov*Math.PI/360)*l,sp=Math.sin(Math.min(1.15,pi+sube)),cp=Math.cos(Math.min(1.15,pi+sube)),ex=mira.x-x.P.x,ey=mira.y-(x.P.y-base+alto*lerp(.55,.16,echado)),ez=mira.z-x.P.z,de=ex*c-ez*s,ar=ey*cp-(ex*s+ez*c)*sp,m=q*cam.aspect*(portrait?.42:.34),a=clamp(de,-m,m)-de,h=clamp(ar,-q*(.3+.24*gigante)*(1-.75*echado),q*.42)-ar;mira.x+=c*a-s*sp*h;mira.z+=-s*a-c*sp*h;mira.y+=cp*h}
  // Nada entre la cámara y el jugador: si hay un tronco o una roca en medio, se acerca
  // Si no hay sitio detrás, antes de pegarse a la nuca prueba a mirar desde un poco más arriba y, si no basta, rodeándolo por un lado: casi siempre se ve por encima o al lado de lo que estorba
  let L2=L;Y.set(x.P.x,x.P.y-base+alto*.42,x.P.z);{const min=alto*1.1+.7,bajo=alto*.45;let mejor=-1,alt=0,rod=0;const gira=(a,r)=>{const g=camYaw+r;D.set(Math.sin(g)*Math.cos(a),Math.sin(a),Math.cos(g)*Math.cos(a))};
   for(const [q,r] of ver?PRUEBA[0]:PRUEBA[ladoR>0?1:2]){gira(Math.min(1.15,pi+q),r);const l=hueco(L,min,bajo,base);if(l>mejor+L*.06){mejor=l;alt=q;rod=r}if(l>=L*.86)break}if(rod)ladoR=Math.sign(rod);
   sube=nueva?alt:lerp(sube,alt,1-Math.exp(-dt*(alt>sube?7:1.6)));rodea=nueva?rod:lerp(rodea,rod,1-Math.exp(-dt*(Math.abs(rod)>Math.abs(rodea)?5:1.4)));gira(Math.min(1.15,pi+sube),rodea);L2=hueco(L,min,bajo,base)}
  libre=nueva?L2:L2<libre?lerp(libre,L2,1-Math.exp(-dt*14)):lerp(libre,L2,1-Math.exp(-dt*2.2));const l=Math.min(L,libre);
  cam.position.copy(mira).addScaledVector(D,l);
  {const X=cam.position.x,Z=cam.position.z,y=Math.max(terreno.altura(X,Z),terreno.altura(X+.3,Z),terreno.altura(X-.3,Z),terreno.altura(X,Z+.3),terreno.altura(X,Z-.3),terreno.nivel(X,Z))-base+.26;if(cam.position.y<y)cam.position.y=y}
  camFocus.copy(mira);O.copy(cam.position);N.copy(mira).sub(O).normalize();   // desde aquí se apunta: lo que tiembla la cámara no mueve la puntería
  // efectos cortos: acercarse, ladearse y temblar. No mueven el punto al que se apunta
  golpe*=Math.exp(-dt*6);ladeaA*=Math.exp(-dt*7);ladea=lerp(ladea,ladeaA,1-Math.exp(-dt*16));cam.up.set(Math.sin(ladea)*c,Math.cos(ladea),-Math.sin(ladea)*s);
  const meta=(portrait?50:46)-7*golpe-(b.concentrado?5*f:0)+(yo.corre?3*f:0)+(b.forcejeos.length?-3*f:0);fov=nueva?meta:lerp(fov,meta,1-Math.exp(-dt*(golpe>.2?14:5)));if(Math.abs(cam.fov-fov)>.02){cam.fov=fov;cam.updateProjectionMatrix()}
  if(tiembla>.002){const t=EFECTOS.hora;A.set(Math.sin(t*71),Math.cos(t*63),Math.sin(t*57)).multiplyScalar(tiembla*.034*l);camFocus.add(A);cam.position.addScaledVector(A,.45);tiembla*=Math.exp(-dt*8)}
  if(tiron.lengthSq()+tironV.lengthSq()>1e-6){for(let i=Math.max(1,Math.ceil(dt/.01)),h=dt/i;i--;){tironV.addScaledVector(tiron,-240*h).multiplyScalar(Math.exp(-17*h));tiron.addScaledVector(tironV,h)}camFocus.add(tiron);cam.position.addScaledVector(tiron,.5)}
  nueva=false
 }
 // Desde la cámara hacia delante, en el mapa: con esto se apunta
 function rayo(){return {o:{x:O.x,y:O.y+bosque.base,z:O.z},d:{x:N.x,y:N.y,z:N.z}}}
 return {plano,golpea,sacude,empuja,rayo,get cruza(){return cruza},empieza(){nueva=true;rodea=0;cruza=false;tCruce=9;golpe=tiembla=ladea=ladeaA=sube=0;libre=99;tiron.set(0,0,0);tironV.set(0,0,0)},acaba(){cam.up.set(0,1,0);camFov=cam.fov},get modo(){return modo},set modo(m){modo=m;try{localStorage.setItem('mewtwo-pelea-camara',m)}catch{}}}
})();

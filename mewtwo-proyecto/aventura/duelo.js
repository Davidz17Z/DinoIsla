// Peleas dentro del mundo: el jugador contra un personaje del guion, sin salir del mapa. Quién pelea, cuándo y qué pasa después lo dice
// la escena que la empieza: duelo.empieza(gente.busca('Fulano'),{vida,daño,x,z,radio,alGanar,alPerder}). Lo que se ve encima: interfaz-duelo.js.
// El rival encadena golpes, salta encima, barre el suelo, embiste y, si su arma se puede lanzar (actor.arma), la tira y vuelve. Todo avisa antes.
// El jugador puede cortar un golpe con otro (choque), devolver el arma, lanzarlo por los aires y seguirlo, y esquivar en el último momento.
const duelo=(()=>{
 let D=null,lento=0,corteC=null,juntos=0;
 const J={vida:100,max:100,golpe:0,cae:0,combo:0,reloj:0,vuela:false,suelo:0,libre:0,vx:0,vz:0,ang:0,gira:0,ex:1,ez:0},A=vec(),B=vec(),C=vec(),Q=new T.Quaternion(),EJE=vec();
 const angulo=(a,b)=>Math.atan2(Math.sin(a-b),Math.cos(a-b)),altoJ=()=>pos.y-floorY(),G=13,azar=l=>l[Math.floor(Math.random()*l.length)];
 const suyo=(h=.5)=>vec(D.v.x,D.v.y-bosque.base+D.v.alza+D.v.alto*h,D.v.z),mio=()=>vec(pos.x,pos.y+fichaJugador().cuerpo.pecho,pos.z);
 const hacia=()=>{const v=D.v,dx=pos.x-v.x,dz=pos.z-v.z,d=Math.hypot(dx,dz)||1;return {d,ux:dx/d,uz:dz/d,a:Math.atan2(dx,dz)}};
 const TAJOS={
  jab:{i:0,id:'jab',avisa:.36,pega:.42,golpe:.32,alcance:.84,daño:9,corre:3.4},
  cross:{i:1,id:'cross',avisa:.22,pega:.4,golpe:.32,alcance:.86,daño:9,corre:3.2},
  kick:{i:3,id:'kick',avisa:.34,pega:.46,golpe:.34,alcance:.98,daño:13,corre:3,lanza:true},
  upper:{i:2,id:'upper',avisa:.6,pega:.55,golpe:.36,alcance:.6,daño:16,corre:0,lanza:true}
 };

 // ---- tierra, polvo y piedrecillas ----
 const PIEDRAS=mobile?18:36,trozos=Array.from({length:PIEDRAS},()=>({p:vec(),v:vec(),g:vec(),t:0,s:0})),malla=new T.InstancedMesh(new T.DodecahedronGeometry(1,0),new T.MeshLambertMaterial({color:0x6b5540}),PIEDRAS),pose=new T.Object3D();let turno=0;
 malla.frustumCulled=false;malla.count=0;scene.add(malla);
 function tierra(x,z,k=1,alto=null){
  const y=(alto??terreno.altura(x,z)-bosque.base),n=Math.round((mobile?5:9)*Math.min(1.5,k+.3));
  if(terreno.hondo(x,z)>-.03)return;
  for(let i=0;i<n;i++){
   const a=(i+Math.random())/n*TAU,t=(.12+.16*Math.random())*(.6+k*.6),d=(.3+.75*Math.random())*k,o=pinta(toma('humo',()=>new T.Sprite(new T.SpriteMaterial({map:glowTex,transparent:true,depthWrite:false}))),i%3?0xa8946c:0x8d7a56,0);
   o.scale.setScalar(t);scene.add(o);fade(o,.5+.5*Math.random(),u=>{const s=1-(1-u)**3;o.position.set(x+Math.cos(a)*d*s,y+t*.4+.22*k*s*(1-.4*u),z+Math.sin(a)*d*s);o.scale.setScalar(t*(1+2*s));o.material.opacity=.42*(1-u)*Math.min(1,u*14+.2)})
  }
  for(let i=0;i<n;i++){const o=trozos[turno++%PIEDRAS],a=Math.random()*TAU,s=(1+1.8*Math.random())*Math.sqrt(k);o.p.set(x+Math.cos(a)*.15,y+.05,z+Math.sin(a)*.15);o.v.set(Math.cos(a)*s,1.6+2.6*Math.random()*k,Math.sin(a)*s);o.g.set(Math.random()*9,Math.random()*9,0);o.t=.8+.7*Math.random();o.s=.014+.03*Math.random()*k}
 }
 function vuelanPiedras(dt){
  let n=0;for(const o of trozos){if(o.t<=0)continue;o.t-=dt;o.v.y-=G*dt;o.p.addScaledVector(o.v,dt);const y=terreno.altura(o.p.x,o.p.z)-bosque.base+.01;if(o.p.y<y){o.p.y=y;o.v.y*=-.35;o.v.x*=.5;o.v.z*=.5}
   pose.position.copy(o.p);pose.rotation.set(o.g.x*o.t,o.g.y*o.t,0);pose.scale.setScalar(o.s*clamp(o.t*4));pose.updateMatrix();malla.setMatrixAt(n++,pose.matrix)}
  malla.count=n;if(n)malla.instanceMatrix.needsUpdate=true
 }
 // ---- estelas: una cinta que mira a la cámara, se afina y se apaga por la cola ----
 function creaEstela(color,ancho,dura=.22){
  const N=mobile?14:22,P=[],pos3=new Float32Array(N*6),tono=new Float32Array(N*6),g=new T.BufferGeometry(),c=new T.Color(color),i=[],a=vec(),b=vec();for(let k=0;k<N-1;k++)i.push(k*2,k*2+1,k*2+2,k*2+1,k*2+3,k*2+2);
  g.setAttribute('position',new T.BufferAttribute(pos3,3));g.setAttribute('color',new T.BufferAttribute(tono,3));g.setIndex(i);const m=new T.Mesh(g,new T.MeshBasicMaterial({vertexColors:true,transparent:true,depthWrite:false,blending:T.AdditiveBlending,side:T.DoubleSide,fog:false}));m.frustumCulled=false;m.visible=false;scene.add(m);
  return {pon(p){const u=P[0];if(u&&u.p.distanceTo(p)>1.4)P.length=0;P.unshift({p:p.clone(),t:dura});if(P.length>N)P.length=N},
   mueve(dt){for(const q of P)q.t-=dt;while(P.length&&P.at(-1).t<=0)P.pop();m.visible=P.length>1;if(!m.visible)return;
    for(let k=0;k<N;k++){const n=Math.min(k,P.length-1),q=P[n],s=P[Math.min(n+1,P.length-1)],e=P[Math.max(0,n-1)],u=clamp(q.t/dura);a.copy(e.p).sub(s.p);b.copy(cam.position).sub(q.p);a.cross(b).normalize().multiplyScalar(ancho*u*.5);
     for(const [o,z] of [[0,1],[3,-1]]){const j=k*6+o;pos3[j]=q.p.x+a.x*z;pos3[j+1]=q.p.y+a.y*z;pos3[j+2]=q.p.z+a.z*z;const l=u*u*.62;tono[j]=c.r*l;tono[j+1]=c.g*l;tono[j+2]=c.b*l}}
    g.attributes.position.needsUpdate=g.attributes.color.needsUpdate=true}}
 }
 const estelaR=creaEstela(0xffdca4,.23),estelaA=creaEstela(0xfff0cf,.16,.2),estelaJ=creaEstela(0x9fc0ff,.34,.2);
 const metal=(p,k=1)=>{play('golpeS',.5*k,1.65,p);tone(1750,1320,.2,.07*k,'triangle');tone(2630,2300,.13,.035*k,'sine')};
 const seco=(p,k=1)=>{play('golpeS',.55+.2*k,1.02-.2*k,p);tone(105,42,.13+.08*k,.14+.09*k,'sine')};
 function pega(p,u,k,col=0xfff3d0){B.set(u.x,.25,u.z);burst(p,col,Math.round(8+9*k),.5+.35*k,B);flare(p,0xfff6dc,.38+.36*k,.17);ring(p,B,col,.3+.32*k,.2,.75);if(k>.8)ring(p,UP,0xffffff,.9*k,.32,.4)}
 const sacude=(k)=>{shake=Math.max(shake,.05*k);camKick=Math.max(camKick,.75*k);hitStop=Math.max(hitStop,.03+.075*k)};
 const corte=(o)=>{corteC={t:0,mezcla:.12,...o}};   // un plano corto de cámara en mitad de la pelea
 const lateral=(cerca,alto,centro)=>{   // de lado a los dos, por el lado en que ya está la cámara
  const h=hacia(),s=((cam.position.x-D.v.x)*h.uz-(cam.position.z-D.v.z)*h.ux)>0?1:-1;return (ojo,mira,u)=>{centro(mira);ojo.set(mira.x+h.uz*s*cerca+h.ux*.25*cerca*(1-u),mira.y+alto,mira.z-h.ux*s*cerca+h.uz*.25*cerca*(1-u))}
 };
 const medio=m=>m.copy(suyo()).add(mio()).multiplyScalar(.5);

 // ---- empezar y acabar ----
 function empieza(v,{vida=120,daño=1,x=v.x,z=v.z,radio=8,alGanar=null,alPerder=null}={}){
  if(D||!v)return false;gente.crea(v);
  D={v,vida,max:vida,daño,x,z,radio,alGanar,alPerder,fase:'mira',acto:null,t:0,lado:Math.random()<.5?1:-1,vx:0,vz:0,ang:0,gira:0,ex:1,ez:0,furia:0,abierto:0,choques:0,forcejeo:-20,golpes:0,insiste:0,aereos:0,antes:'',arma:null,vistos:new Set(),fin:false,rebota:0,pulso:.5};
  Object.assign(J,{vida:J.max,golpe:0,cae:0,combo:0,reloj:0,vuela:false,suelo:0,libre:0,ang:0,gira:0});corteC=null;v.mando=lleva;v.forzado=true;v.accion=null;if(v.actor.animo)Object.assign(v.actor.animo,{alerta:1,miedo:0});
  mundo.pelea=true;document.body.classList.add('duelo');D.acto=ronda(1.1);return true
 }
 function corta(){
  if(!D)return;const v=D.v;recoge();v.sitio.quaternion.identity();D=null;corteC=null;mundo.pelea=false;mundo.aturdido=0;cuerpoJugador.ko=0;J.vuela=false;J.suelo=J.ang=0;const b=actorJugador().raiz;b.position.set(0,0,0);b.quaternion.identity();v.mando=null;v.accion=null;v.aturdido=v.alza=v.vy=0;v.salta=false;if(v.actor?.animo)v.actor.animo.alerta=0;document.body.classList.remove('duelo');api.alPintar?.()
 }
 const aviso=(k,s)=>{if(D.vistos.has(k))return;D.vistos.add(k);api.alAviso?.(s)};

 // ---- lo que hace el rival: cada acción es una función que va soltando un cuadro cada vez ----
 function* espera(t,f){for(let s=0;s<t;){const dt=yield;s+=dt;f?.(Math.min(1,s/t),dt)}}
 const encara=(dt,gira=7)=>gente.guia(D.v,{mira:{x:pos.x,z:pos.z},gira},dt);
 const salta=(vy,vx,vz)=>{const v=D.v;v.salta=true;v.vy=vy;v.alza=Math.max(v.alza,.03);D.vx=vx;D.vz=vz};
 const voz=(t,q=.6)=>D.v.actor.playVoice(t,q);
 const prisa=()=>D.furia?.8:1;
 function arma(id){const v=D.v,g=TAJOS[id];v.accion={i:g.i,btn:g.i,id:g.id,p:0,hit:g.golpe,dur:g.pega,age:0};v.actor.attack(g.id,v.accion,(t,q,p=1)=>{if(Math.random()<p)v.actor.playVoice(t,q)});return g}
 function brilla(col,tono){const v=D.v,p=v.actor.getContact('jab',{i:0,p:0,hit:.3})[0]?.punto||suyo(.8);flare(p,col,.5,.28);ring(p,UP,col,.35,.22,.6);tone(tono,tono*1.32,.12,.055,'sine')}

 // Rodea, amaga y elige
 function* ronda(t){
  const v=D.v;D.fase='mira';v.accion=null;let brinco=.5+.8*Math.random();
  yield* espera(t*prisa(),(u,dt)=>{
   const h=hacia(),a=h.a+PI+D.lado*.62,r=1.75+.25*Math.sin(simTime*1.9);
   if((brinco-=dt)<0&&!v.salta){brinco=.7+Math.random();if(Math.random()<.4)D.lado*=-1;const s=D.lado*(1.7+Math.random()),k=h.d>2.6?1.7:h.d<1.2?-1.9:0;salta(2.1,h.uz*s+h.ux*k,-h.ux*s+h.uz*k);tierra(v.x,v.z,.35)}
   gente.guia(v,v.salta?{mira:pos,gira:9}:{x:pos.x+Math.sin(a)*r,z:pos.z+Math.cos(a)*r,vel:h.d>3?3.3:1.6,mira:pos,gira:9},dt)
  });
  while(J.vuela||J.suelo>0||D.v.salta||J.libre>.35)encara(yield);
  const d=hacia().d,l=d>2?['asalto','salto','embiste',v.actor.arma?'lanza':'salto']:['cadena','cadena','barrido','salto',v.actor.arma?'lanza':'embiste'],k=azar(l.filter(x=>x!==D.antes));D.antes=k;D.acto=ACTOS[k]()
 }
 // Un golpe con aviso. Devuelve si ha dado
 function* tajo(id,{lento=1,col=0xffe08a,mult=1}={}){
  const v=D.v,g=arma(id);D.fase='avisa';let ya=false;
  yield* espera(g.avisa*lento*prisa(),(u,dt)=>{const h=hacia();v.accion.p=g.golpe*.56*Math.min(1,u/.7);if(!ya&&u>.25){ya=true;brilla(col,930)}gente.guia(v,h.d>.9?{x:pos.x-h.ux*.8,z:pos.z-h.uz*.8,vel:2.4,mira:pos,gira:8}:{mira:pos,gira:8},dt)});
  D.fase='pega';let dado=false;const ux=Math.sin(v.cara),uz=Math.cos(v.cara);hiss(.15,1700,420,.2);
  yield* espera(g.pega*prisa(),(u,dt)=>{
   const p=v.accion.p=lerp(g.golpe*.56,1,u),h=hacia();if(p<g.golpe+.03&&h.d>.46){v.x+=ux*g.corre*dt;v.z+=uz*g.corre*dt}
   if(!dado&&p>g.golpe-.12&&p<g.golpe+.14&&alcanza(g.alcance,1.05)){dado=true;if(cruza())return;if(encaja(g.daño*mult,h,g.lanza))D.dio=true}
  });
  v.accion=null;return dado
 }
 const alcanza=(r,ang=9,alto=.62)=>{const h=hacia();return h.d<r+D.v.radio*.4&&Math.abs(angulo(h.a,D.v.cara))<ang&&Math.abs(altoJ()-D.v.alza)<alto};
 const ACTOS={
  // Entra de un salto y encadena
  *asalto(){
   const v=D.v,h=hacia();D.fase='avisa';v.cae=1;brilla(0xffe08a,760);yield* espera(.24*prisa(),(u,dt)=>encara(dt,12));
   tierra(v.x,v.z,.6);voz('ha',.45);const T0=.34,L=Math.max(0,h.d-.85);salta(G*T0/2,h.ux*L/T0,h.uz*L/T0);D.fase='pega';
   while(v.salta){encara(yield,12);const a=suyo();estelaR.pon(a)}
   yield* ACTOS.cadena()
  },
  *cadena(){
   D.dio=false;const l=D.furia?['jab','cross','jab','kick']:azar([['jab','cross','kick'],['cross','jab','kick'],['jab','kick']]);
   for(const id of l){yield* tajo(id);if(J.vida<=0)break}
   yield* cansa(D.dio?.5:.95)
  },
  // Salta muy alto y cae con todo el peso donde estabas
  *salto(){
   const v=D.v;D.fase='avisa';v.cae=1;brilla(0xff9d6a,520);aviso('salto','¡Va a caer encima! Apártate o golpéalo en el aire');yield* espera(.34*prisa(),(u,dt)=>{v.cae=1;encara(dt,10)});
   tierra(v.x,v.z,.9);voz('grito',.5);hiss(.3,500,1500,.2);arma('jab');D.fase='cae';const T0=.98,x0=v.x,z0=v.z;let tx=pos.x,tz=pos.z,t=0;salta(G*T0/2,0,0);
   while(v.salta&&D.fase==='cae'){
    const dt=yield;t+=dt;const u=Math.min(1,t/T0);if(u<.62){tx=lerp(tx,pos.x+vel.x*.25,1-Math.exp(-dt*7));tz=lerp(tz,pos.z+vel.z*.25,1-Math.exp(-dt*7))}
    v.x=lerp(x0,tx,u);v.z=lerp(z0,tz,u);gente.guia(v,{mira:{x:tx+(tx-x0)*.2,z:tz+(tz-z0)*.2},gira:12},dt);v.accion.p=u<.8?v.accion.hit*.56:lerp(v.accion.hit*.56,v.accion.hit+.03,(u-.8)/.2);
    if(Math.floor(t*11)!==Math.floor((t-dt)*11))ring(vec(tx,terreno.altura(tx,tz)-bosque.base+.04,tz),UP,0xff8a5a,.72,.2,.55);const a=suyo();if(u>.5)estelaR.pon(a)
   }
   if(D.fase!=='cae')return;
   const h=hacia();tierra(v.x,v.z,1.6);ring(vec(v.x,v.y-bosque.base+.05,v.z),UP,0xffe2b0,2.3,.42,.8);ring(vec(v.x,v.y-bosque.base+.05,v.z),UP,0xffffff,1.4,.3,.6);play('wall',.5,.8,suyo());seco(suyo(),1.3);sacude(.75);espacio.tiembla?.(18);
   if(h.d<1.15&&altoJ()<.32)encaja(16,h,true);D.fase='pega';yield* espera(.22,(u,dt)=>{v.accion.p=lerp(v.accion.hit+.03,1,u)});v.accion=null;yield* cansa(1.05)
  },
  // Gira con el arma a ras de suelo: hay que saltar
  *barrido(){
   const v=D.v,g=arma('kick');D.fase='avisa';aviso('barrido','¡Barre el suelo! Salta');let ya=false;
   yield* espera(.5*prisa(),(u,dt)=>{v.accion.p=g.golpe*.56*Math.min(1,u/.6);v.cae=Math.max(v.cae,.5*u);if(!ya&&u>.2){ya=true;brilla(0x8fd0ff,620)}encara(dt,8)});
   D.fase='pega';voz('ha',.45);let vuelta=0,ultima=-1;const V=D.furia?3:2;
   yield* espera(.36*V,(u,dt)=>{const h=hacia();vuelta+=dt/.36;v.accion.p=g.golpe;v.cara+=TAU*dt/.36;v.casa=v.cara;if(h.d>.55){v.x+=h.ux*2.1*dt;v.z+=h.uz*2.1*dt}
    const n=Math.floor(vuelta);if(n!==ultima){ultima=n;hiss(.2,1300,500,.2);ring(vec(v.x,v.y-bosque.base+.12,v.z),UP,0xbfe4ff,1.05,.28,.6)}
    if(h.d<1.02&&altoJ()<.2)encaja(11,h,true)});
   v.accion=null;yield* cansa(.95)
  },
  // Rasca el suelo y embiste con la cabeza en línea recta. Si choca con una roca o un árbol se queda atontado
  *embiste(){
   const v=D.v;D.fase='avisa';aviso('embiste','¡Embiste! Esquiva hacia un lado');const g=arma('upper');let pie=0;
   if(hacia().d<1.6){const h=hacia();salta(2.4,-h.ux*3.4,-h.uz*3.4);while(v.salta)encara(yield)}
   yield* espera(.62*prisa(),(u,dt)=>{v.accion.p=g.golpe*.5*u;encara(dt,10);if((pie-=dt)<0){pie=.17;tierra(v.x-Math.sin(v.cara)*.15,v.z-Math.cos(v.cara)*.15,.32);play('stepS',.3,.7,suyo())}});
   brilla(0xff9d6a,480);voz('grito',.55);D.fase='pega';let rumbo=v.cara,dado=false,topa=false,s=0;
   while(s<.85&&!dado&&!topa){
    const dt=yield;s+=dt;const h=hacia();rumbo+=clamp(angulo(h.a,rumbo),-1.1*dt,1.1*dt);v.cara=v.casa=rumbo;v.accion.p=g.golpe*.95;v.va=5;v.x+=Math.sin(rumbo)*7*dt;v.z+=Math.cos(rumbo)*7*dt;const a=suyo();estelaR.pon(a);
    if(Math.floor(s*14)!==Math.floor((s-dt)*14))tierra(v.x,v.z,.35);
    if(h.d<.62&&altoJ()<.5){if(cruza())return;dado=encaja(17,{ux:Math.sin(rumbo),uz:Math.cos(rumbo)},true)||J.libre<=0}
    for(const q of terreno.cerca(v.x,v.z))if(q!==v.choca&&q.r>.12&&terreno.contacto(q,v.x,v.z).d<q.r+v.radio*.7&&v.y<(q.alto??q.tope)-.1)topa=true;
    if(Math.hypot(v.x-D.x,v.z-D.z)>D.radio-.1)s=9
   }
   v.va=0;v.accion=null;
   if(topa){sacude(.7);seco(suyo(),1.2);play('wall',.6,1,suyo());tierra(v.x,v.z,1.1);v.aturdido=1;D.vida=Math.max(1,D.vida-5);D.vx=-Math.sin(rumbo)*2.4;D.vz=-Math.cos(rumbo)*2.4;api.alAviso?.('¡Se ha estrellado!');yield* atontado(1.9);return}
   D.vx=Math.sin(rumbo)*2.6;D.vz=Math.cos(rumbo)*2.6;tierra(v.x,v.z,.6);yield* cansa(dado?.6:1.15)
  },
  // Lanza el arma, que hace una curva y vuelve. Se esquiva, se salta… o se le devuelve de un golpe
  *lanza(){
   const v=D.v;let h=hacia();D.fase='avisa';aviso('lanza','¡Lanza el hueso! Golpéalo para devolverlo');if(h.d<2.6){tierra(v.x,v.z,.5);salta(3,-h.ux*4.2,-h.uz*4.2);D.gira=-9;while(v.salta)encara(yield);D.gira=D.ang=0}
   const g=arma('cross');yield* espera(.5*prisa(),(u,dt)=>{v.accion.p=g.golpe*.56*Math.min(1,u/.7);encara(dt,10)});brilla(0xffe9c0,840);voz('ha',.5);
   for(let n=0;n<(D.furia?2:1);n++){
    if(n){arma('jab');yield* espera(.2,(u,dt)=>{v.accion.p=g.golpe*.56*u;encara(dt,12)})}
    D.fase='pega';v.accion.p=g.golpe;const a=v.actor.arma(true);h=hacia();D.arma={o:a.malla,a,u:0,T:1.35*prisa(),de:suyo(.62),L:Math.min(5.2,h.d+1.1),f:vec(h.ux,0,h.uz),s:vec(h.uz,0,-h.ux).multiplyScalar(D.lado*(n?-1:1)*.75),dado:false,vuelve:false,alto:mio().y+.02,sopla:0};scene.add(a.malla);hiss(.25,900,1900,.22);
    yield* espera(.26,(u,dt)=>{v.accion.p=lerp(g.golpe,1,u)});v.accion=null;D.fase='sinArma';
    while(D.arma){const dt=yield;encara(dt,8)}
    v.cae=.4;metal(suyo(.7),.4);if(D.fase!=='sinArma')return
   }
   yield* cansa(.6)
  }
 };
 function vuelaArma(dt){
  const w=D?.arma;if(!w)return;const antes=C.copy(w.o.position).clone();
  if(w.vuelve){const m=suyo(.55),d=m.distanceTo(w.o.position),k=Math.min(d,13*dt);w.o.position.addScaledVector(m.sub(w.o.position).normalize(),k);if(d<.3){const h=hacia();recoge();pega(suyo(.7),{x:h.ux,z:h.uz},1.1,0xffd25e);metal(suyo(.7));seco(suyo(.7),1);sacude(.8);api.alAviso?.('¡Devuelto!');voz('dolor',.7);daña(12);if(D&&!D.fin){D.v.aturdido=1;D.v.accion=null;lanzaRival(-h.ux*2.6,3,-h.uz*2.6)}return}}
  else{
   w.u+=dt/w.T;if(w.u>=1){recoge();return}const s=Math.sin(PI*w.u),fin=clamp((w.u-.75)*4),m=suyo(.62);w.o.position.copy(w.de).lerp(m,fin).addScaledVector(w.f,w.L*s*(1-.0*fin)).addScaledVector(w.s,Math.sin(TAU*w.u)*1.25);w.o.position.y=lerp(lerp(w.de.y,w.alto,clamp(w.u*3)),m.y,fin);
   const p=mio(),d=p.distanceTo(w.o.position);if(w.u>.5&&w.dado===1)w.dado=2;
   if(d<.95&&action&&action.i>=0&&action.i<3&&action.p>action.hit*.35&&action.p<action.hit+.2){w.vuelve=true;hitStop=Math.max(hitStop,.12);metal(w.o.position);burst(w.o.position.clone(),0xffe9b0,18,1);flare(w.o.position,0xffffff,.9,.2);camKick=Math.max(camKick,.7);action.contact=true;return}
   if(d<.36&&w.dado!==1&&w.dado!==3){w.dado=w.dado===2?3:1;const h=w.o.position.clone().sub(antes).normalize();encaja(10,{ux:h.x,uz:h.z},false)}
  }
  w.o.rotation.set(.25,w.o.rotation.y+dt*19,.2);estelaA.pon(w.o.position);if((w.sopla-=dt)<0){w.sopla=.17;play('swish',.32,1.25,w.o.position)}
 }
 function recoge(){const w=D?.arma;if(!w)return;scene.remove(w.o);w.a.oculta(false);D.arma=null}
 // El momento de atacarle
 function* cansa(t){const v=D.v;D.fase='respira';v.accion=null;D.abierto=t;let s=0;yield* espera(t*(D.furia?.78:1),(u,dt)=>{encara(dt,2.4);if((s-=dt)<0){s=.45;const p=suyo(1);tone(300,240,.09,.012,'sine');flare(p,0xcfe6ff,.16,.3)}});D.acto=ronda(D.furia?.35+.35*Math.random():.6+.6*Math.random())}
 function* atontado(t){const v=D.v;D.fase='respira';v.accion=null;D.abierto=t;let s=0;yield* espera(t,(u,dt)=>{v.aturdido=Math.max(v.aturdido,.55);if((s-=dt)<0){s=.12;const a=simTime*5,p=suyo(1.12);for(const k of [0,PI]){flare(vec(p.x+Math.cos(a+k)*.17,p.y,p.z+Math.sin(a+k)*.17),0xffe27a,.13,.22)}}});D.acto=ronda(.4)}
 function* herido(t){D.fase='herido';D.v.accion=null;yield* espera(t,(u,dt)=>encara(dt,3));contesta()}
 function contesta(){const h=hacia(),v=D.v;if(Math.random()<.55){D.acto=vuelta(h)}else D.acto=h.d<1.6?ACTOS[azar(['cadena','barrido'])]():ACTOS.asalto()}
 // Voltereta hacia atrás para quitarse de encima
 function* vuelta(h){const v=D.v;D.fase='atras';tierra(v.x,v.z,.5);hiss(.16,900,300,.16);voz('ha',.35);salta(3.3,-h.ux*5,-h.uz*5);girar(-h.ux,-h.uz,-TAU/.51);while(v.salta)encara(yield,12);D.ang=D.gira=0;tierra(v.x,v.z,.4);D.acto=Math.random()<.6?ACTOS[azar(['asalto','salto',v.actor.arma?'lanza':'embiste'])]():ronda(.4)}
 // Se tapa y contesta
 function* cubre(){const v=D.v;D.fase='cubre';v.accion=null;yield* espera(.26,(u,dt)=>encara(dt,14));D.acto=Math.random()<.5?ACTOS.cadena():ACTOS.barrido()}
 function* enfada(){
  const v=D.v;D.furia=1;D.fase='enfada';v.accion=null;const h=hacia();v.actor.gesto?.('amenaza');voz('grito',1);slowMo=Math.max(slowMo,.6);corte({dura:1.25,ojo:lateral(0,0,m=>m.copy(suyo(.6))),fn:(ojo,mira,u)=>{mira.copy(suyo(.62));ojo.set(mira.x+Math.sin(v.cara+.35)*(.95-.12*u),mira.y+.05,mira.z+Math.cos(v.cara+.35)*(.95-.12*u))},fov:44});
  let s=0;yield* espera(1.2,(u,dt)=>{encara(dt,6);if((s-=dt)<0){s=.13;ring(vec(v.x,v.y-bosque.base+.05,v.z),UP,0xff8a4a,1.7,.35,.5);burst(suyo(.4),0xff9a50,mobile?3:6,.6,UP);shake=Math.max(shake,.02)}});
  if(hacia().d<1.6){vel.x+=h.ux*5;vel.z+=h.uz*5}D.acto=ACTOS[azar(['asalto','salto'])]()
 }
 // ---- por los aires ----
 const girar=(x,z,w)=>{const l=Math.hypot(x,z)||1;D.ex=z/l;D.ez=-x/l;D.gira=w};
 function lanzaRival(vx,vy,vz){const v=D.v;recoge();v.accion=null;salta(vy,vx,vz);girar(vx,vz,-(3.5+Math.hypot(vx,vz)*1.2));D.rebota=0;D.fase='aire';D.acto=enAire()}
 // Tras varios golpes seguidos en el aire se rehace, se aparta y contesta
 function* rehace(h){const v=D.v;D.aereos=0;D.fase='atras';voz('hah',.5);hiss(.2,700,1500,.2);v.vy=clamp(v.vy,1.6,2.4);D.vx=-h.ux*5.2;D.vz=-h.uz*5.2;D.gira=0;const a=D.ang%TAU;let s=0;while(v.salta){const dt=yield;s+=dt;encara(dt,12);D.ang=lerp(a,-TAU,smooth(clamp(s/.4)))}D.ang=0;tierra(v.x,v.z,.6);D.acto=ACTOS[azar(['asalto','salto',v.actor.arma?'lanza':'embiste'])]()}
 function* enAire(){
  const v=D.v;while(v.salta)yield;D.aereos=0;
  D.fase='suelo';D.gira=0;D.ang=-PI/2;yield* espera(D.fin?1.5:.42,(u,dt)=>{v.aturdido=1;D.ang=lerp(D.ang,-PI/2,1-Math.exp(-dt*20))});if(D.fin){D.acto=acaba();return}
  if(!D.furia&&D.vida<D.max*.5){D.acto=levanta(true);return}D.acto=levanta(false)
 }
 function* levanta(furia){const v=D.v;D.fase='atras';voz('ha',.35);salta(2.7,D.vx*.2,D.vz*.2);const a=D.ang;let s=0;while(v.salta){s+=yield;D.ang=lerp(a,-TAU,smooth(clamp(s/.38)))}D.ang=0;tierra(v.x,v.z,.45);if(furia)D.acto=enfada();else contesta()}
 function* acaba(){const v=D.v,a=D.ang;D.fase='vencido';if(v.actor.animo)Object.assign(v.actor.animo,{alerta:0,miedo:1});yield* espera(.7,u=>{D.ang=lerp(a,0,smooth(u));v.aturdido=1-u});yield* espera(.9,(u,dt)=>encara(dt,3));const f=D.alGanar;corta();f?.()}
 function* gana(){const v=D.v;D.fase='fin';v.accion=null;yield* espera(2.4,(u,dt)=>encara(dt,4));const f=D.alPerder;corta();f?.()}

 function lleva(v,dt){
  D.t+=dt;D.insiste=Math.max(0,D.insiste-dt*.5);D.abierto=Math.max(0,D.abierto-dt);v.aturdido=Math.max(0,v.aturdido-dt*3.2);
  const f=Math.exp(-dt*(v.salta?.5:6.5));v.x+=D.vx*dt;v.z+=D.vz*dt;D.vx*=f;D.vz*=f;D.ang+=D.gira*dt;
  if(v.salta){
   v.vy-=G*dt;v.alza+=v.vy*dt;
   if(v.alza<=0&&v.vy<0){const cae=-v.vy;v.alza=0;
    if(D.fase==='aire'&&cae>2.6&&D.rebota++<2){v.vy=cae*.36;v.alza=.01;D.vx*=.72;D.vz*=.72;D.gira*=.7;tierra(v.x,v.z,clamp(cae/5,.6,1.7));seco(suyo(.2),clamp(cae/6));sacude(clamp(cae/11,.2,.7));if(cae>5)ring(vec(v.x,v.y-bosque.base+.05,v.z),UP,0xffe2b0,1.6,.34,.7)}
    else{v.vy=0;v.salta=false;v.cae=1;tierra(v.x,v.z,clamp(cae/8,.25,.8));play('stepS',.35,.75,suyo())}}
  }
  if(J.vida<=0&&!D.fin&&D.fase!=='fin'&&!v.salta){D.acto=gana()}
  const n=D;D.acto.next(dt);if(D!==n)return;
  dentro(v);const h=hacia(),s=v.radio+fichaJugador().cuerpo.radio*.8;if(h.d<s&&Math.abs(v.alza-altoJ())<.45){v.x-=h.ux*(s-h.d);v.z-=h.uz*(s-h.d)}
 }
 function dentro(p,vs){const dx=p.x-D.x,dz=p.z-D.z,d=Math.hypot(dx,dz);if(d<=D.radio)return;p.x=D.x+dx/d*D.radio;p.z=D.z+dz/d*D.radio;if(vs){const c=(vs.x*dx+vs.z*dz)/d;if(c>0){vs.x-=dx/d*c;vs.z-=dz/d*c}}}
 // Tumbado o dando vueltas: gira alrededor de su centro
 function voltea(o,ang,ex,ez,h,alza,radio,suelo){Q.setFromAxisAngle(EJE.set(ex,0,ez),-ang);C.set(0,alza+h,0);A.copy(C).applyQuaternion(Q);o.position.add(C).sub(A);if(suelo)o.position.y-=(h-radio)*Math.abs(Math.sin(ang))}

 // ---- el jugador le da (contacto.js pregunta en cada momento del golpe) ----
 function daña(n){D.vida=Math.max(0,D.vida-n);J.combo++;J.reloj=1.6;api.alCombo?.(J.combo);if(D.vida<=0&&!D.fin)remata()}
 function remata(){
  const h=hacia();D.fin=true;D.vida=0;hitStop=.2;slowMo=1.5;sacude(1.2);api.alImpacto?.(1);voz('dolor',.9);const c=lateral(1.75,.12,medio);corte({dura:2.1,fn:c,fov:46});lanzaRival(-h.ux*4.6,4.4,-h.uz*4.6)
 }
 function golpea(a){
  if(!D||a.dado||a.i<0||a.i>2||a.p<a.hit*.8||a.p>a.hit+.26||D.fin||D.fase==='fin'||D.fase==='forcejeo'||J.vida<=0)return;
  const v=D.v,h=hacia(),aire=v.alza>.25;if(h.d>(ATQ(a.id).alcance||.8)+v.radio+(aire?.3:.14)||-(h.ux*fwd.x+h.uz*fwd.z)<.25||Math.abs(v.alza-altoJ())>(aire?.7:.55)||D.fase==='suelo'||D.fase==='atras')return;
  a.dado=a.contact=true;const p=suyo(.55);p.x+=h.ux*v.radio*.7;p.z+=h.uz*v.radio*.7;const u={x:h.ux,z:h.uz};
  if(D.fase==='cubre'||D.fase==='enfada'){metal(p,.8);pega(p,u,.35,0xbfd8ff);D.vx=-h.ux*1.6;D.vz=-h.uz*1.6;vel.x+=h.ux*2.6;vel.z+=h.uz*2.6;hitStop=Math.max(hitStop,.05);return}
  // En pleno ataque no se le corta: aguanta el golpe
  const firme=D.fase==='avisa'||D.fase==='pega',abierto=D.abierto>0||D.fase==='respira',fuerte=a.id==='upper'||a.id==='kick'||a.id==='tail';
  const n=(ATQ(a.id).daño||4)*(abierto?1.3:firme?.3:aire?1.05:.7);v.aturdido=firme?.3:1;
  pega(p,u,fuerte&&!firme?1:.45,abierto?0xffd25e:0xfff3d0);seco(p,fuerte?.9:.35);sacude(fuerte&&!firme?.75:.32);if(!firme||Math.random()<.4)voz('dolor',fuerte?.7:.45);if(fuerte&&!firme)api.alImpacto?.(.6);
  daña(n);if(!D||D.fin)return;
  if(firme&&D.fase!=='cae'){D.insiste+=.4;return}
  if(D.fase==='cae'){api.alAviso?.('¡Derribado en el aire!');lanzaRival(-h.ux*3.2,1.5,-h.uz*3.2);hitStop=Math.max(hitStop,.14);return}
  if(aire){
   if(++D.aereos>3&&a.id!=='kick'&&a.id!=='tail'){D.acto=rehace(h);return}
   if(a.id==='kick'){v.vy=-8;D.vx=-h.ux*1.2;D.vz=-h.uz*1.2;D.gira=-14;D.rebota=0;api.alImpacto?.(.8)}
   else if(a.id==='tail')lanzaRival(-h.ux*7,2.6,-h.uz*7);
   else{v.vy=Math.max(2.5,v.vy);D.vx=-h.ux*.7;D.vz=-h.uz*.7;D.gira*=.5}
   return
  }
  // Solo sale por los aires si se le pilla cansado o desprevenido; en guardia aguanta y contesta
  if(!abierto&&fuerte&&a.id!=='tail'){D.vx=-h.ux*3;D.vz=-h.uz*3;D.acto=Math.random()<.6?ACTOS[azar(['cadena','barrido'])]():vuelta(h);return}
  if(a.id==='upper'){lanzaRival(-h.ux*.8,5.7,-h.uz*.8);D.gira=-5;slowMo=Math.max(slowMo,.35);if(!D.vistos.has('aire'))corte({dura:.75,fn:lateral(1.7,-.05,medio),fov:48});aviso('aire','¡Al aire! Sigue golpeando');return}
  if(a.id==='tail'){lanzaRival(-h.ux*6.2,2.7,-h.uz*6.2);return}
  D.vx=-h.ux*(a.id==='kick'?2.6:1.3);D.vz=-h.uz*(a.id==='kick'?2.6:1.3);D.golpes++;
  // Si está cansado aguanta poco más; si no, se rehace enseguida
  if(abierto){D.abierto=Math.max(D.abierto,.75);D.acto=herido(.62)}else D.acto=herido(.24)
 }
 // Los dos golpes se encuentran. A la tercera, forcejeo
 function cruza(){
  const a=action;if(!a||a.i<0||a.i>2||a.dado||a.p<a.hit*.45||a.p>a.hit+.12)return false;
  const h=hacia();if(-(h.ux*fwd.x+h.uz*fwd.z)<.3)return false;a.dado=a.contact=true;D.v.accion=null;const p=medio(vec());metal(p,1.2);pega(p,{x:0,z:0},1.1,0xffe9a8);sacude(.8);api.alImpacto?.(.7);D.choques++;aviso('choque','¡Choque!');J.libre=Math.max(J.libre,.3);
  if(D.choques>=2&&D.t-D.forcejeo>16){D.acto=forcejeo();return true}
  vel.x+=h.ux*4.6;vel.z+=h.uz*4.6;action=queue=null;const s=D.lado;salta(1.7,-h.ux*3.6,-h.uz*3.6);D.fase='atras';D.acto=(function*(){while(D.v.salta)encara(yield,12);D.acto=Math.random()<.5?ACTOS.asalto():ronda(.35)})();return true
 }
 function* forcejeo(){
  const v=D.v,h=hacia(),c=medio(vec());D.forcejeo=D.t;D.choques=0;D.fase='forcejeo';D.pulso=.5;action=queue=null;arma('jab');api.alAviso?.(mobile?'¡Toca golpear sin parar!':'¡Clic sin parar!');corte({dura:4,fn:lateral(1.35,.06,medio),fov:42});let s=0,t=0;
  while(t<3.4&&D.pulso>0&&D.pulso<1){
   const dt=yield;t+=dt;D.pulso-=dt*(D.furia?.34:.28);const k=(D.pulso-.5)*.5,x=c.x-h.ux*k,z=c.z-h.uz*k;v.x=x-h.ux*.36;v.z=z-h.uz*.36;v.cara=v.casa=h.a;v.accion.p=v.accion.hit*(.9+.05*Math.sin(simTime*50));
   pos.x=x+h.ux*.34;pos.z=z+h.uz*.34;vel.set(0,0,0);mundo.mira=h.a+PI;shake=Math.max(shake,.012);if((s-=dt)<0){s=.09;const p=medio(vec());p.y+=.08;burst(p,0xffe0a0,mobile?3:5,.6);flare(p,0xfff2c8,.35,.12);tone(1500+500*Math.random(),1300,.05,.02,'triangle')}
  }
  corteC=null;mundo.mira=null;v.accion=null;sacude(1);api.alImpacto?.(1);metal(suyo(),1.3);tierra(c.x,c.z,1.2);
  if(D.pulso>=.5){voz('dolor',.8);daña(14);if(D&&!D.fin)lanzaRival(-h.ux*7,3,-h.uz*7)}else{voz('grito',.6);J.libre=0;encaja(15,h,true);D.acto=ronda(1.2)}
 }
 let pulsado=0;mundo.pulsa=i=>{if(D?.fase!=='forcejeo')return false;const n=performance.now();if(i===0&&n-pulsado>(keys.KeyJ?150:60)){pulsado=n;D.pulso+=.085;camKick=Math.max(camKick,.12)}return true};
 // Ve venir el golpe del jugador: se tapa o salta atrás. Cuanto más se insiste sin pausa, más atento está
 function atento(a){if(D.fase!=='mira'||D.v.salta)return;D.insiste+=.34;const p=Math.min(.95,.55+.22*D.insiste);if(hacia().d<1.7&&Math.random()<p)D.acto=Math.random()<.6?cubre():vuelta(hacia())}

 // ---- el jugador recibe. Devuelve si le ha dado ----
 function encaja(n,h,lanza=false){
  if(J.libre>0||J.vuela||J.suelo>0||J.vida<=0)return false;
  if(action&&action.i===-1&&action.p<.78){esquivada(action.p<.4);return false}
  J.vida=Math.max(0,J.vida-n*D.daño);J.golpe=1;J.combo=0;api.alCombo?.(0);action=queue=null;preparaSalto=0;J.libre=lanza?.2:.16;
  const u={x:-h.ux,z:-h.uz},p=mio();pega(p,u,lanza?1:.6,0xffffff);seco(p,lanza?1.1:.6);actorJugador().playVoice('dolor',lanza?.75:.55);sacude(lanza?1:.6);espacio.tiembla?.(lanza?45:25);api.alGolpe?.();if(lanza)api.alImpacto?.(.6);
  if(lanza||J.vida<=0){J.vuela=true;J.vx=h.ux*5.4;J.vz=h.uz*5.4;vy=3.3;pos.y=Math.max(pos.y,floorY()+.03);const l=Math.hypot(h.ux,h.uz)||1;J.ex=h.uz/l;J.ez=-h.ux/l;J.gira=-8.5;J.ang=0}else{vel.x=h.ux*4.4;vel.z=h.uz*4.4}
  if(J.vida<=0){slowMo=1.4;clearControls();corte({dura:1.6,fn:lateral(1.8,.15,medio),fov:46})}return true
 }
 function esquivada(perfecta){
  J.libre=.35;ring(vec(pos.x,pos.y+.3,pos.z),UP,0xbfe0ff,.6,.3,.5);tone(740,1180,.16,.06,'sine');lento=perfecta?.5:.18;
  if(perfecta&&D.fase!=='sinArma'&&!D.v.salta){api.alAviso?.('¡Esquiva perfecta!');D.v.accion=null;D.acto=cansa(1.35)}
 }

 // ---- el combate de la sala pregunta a «rival»; aquí contesta el duelo ----
 const {melee,down,assist,ritmo,target}=rival;
 rival.melee=(a,p)=>D?golpea(a):melee(a,p);
 rival.down=()=>D?J.vida<=0||J.vuela||J.suelo>0||J.golpe>.55||D.fase==='forcejeo':down();
 rival.ritmo=()=>D?1-.35*J.golpe:ritmo();
 rival.target=()=>D?suyo():target();
 // Al golpear se gira hacia él y cubre la distancia: de un acelerón por el suelo o de un salto si está en el aire
 rival.assist=a=>{
  if(!D){assist(a);return}if(a.i<0)return;atento(a);const h=hacia(),v=D.v,sube=v.alza-altoJ();if(h.d>2.7)return;a.gyaw=h.a+PI;const falta=h.d-(.42+v.radio);
  if(falta>.02){const q=Math.min(13,falta*(v.alza>.3?11:9));vel.x=-h.ux*q;vel.z=-h.uz*q;if(q>5){tierra(pos.x,pos.z,.45);J.estela=.16;hiss(.12,700,1600,.14)}}
  if(v.alza>.35&&D.fase!=='cae'||v.salta&&D.fase==='cae'){vy=clamp(sube*7+1.3,.8,6.4);jumpHold=false;levitate=false;pos.y=Math.max(pos.y,floorY()+.03);if(airTime<.02)tierra(pos.x,pos.z,.4)}
 };
 function actualiza(dt){
  vuelanPiedras(dt);if(D&&(J.estela>0||J.vuela)){J.estela-=dt;estelaJ.pon(mio())}if(D?.v.salta&&D.fase==='aire'&&Math.hypot(D.vx,D.vz,D.v.vy)>3)estelaR.pon(suyo());for(const e of [estelaR,estelaA,estelaJ])e.mueve(dt);if(!D)return;const v=D.v;
  J.golpe=Math.max(0,J.golpe-dt*2.8);J.libre=Math.max(0,J.libre-dt);if((J.reloj-=dt)<0&&J.combo){J.combo=0;api.alCombo?.(0)}
  if(J.vuela){
   vel.set(J.vx,0,J.vz);J.ang+=J.gira*dt;const suelo=altoJ()<=.012&&vy<=0;
   if(suelo){J.vuela=false;J.suelo=J.vida<=0?9:.5;J.gira=0;tierra(pos.x,pos.z,1);seco(mio(),.7);sacude(.4)}
  }else if(J.suelo>0){J.suelo-=dt;const q=Math.exp(-dt*6);J.vx*=q;J.vz*=q;vel.set(J.vx,0,J.vz);J.ang=lerp(J.ang,J.vida>0&&J.suelo<.2?0:-PI/2,1-Math.exp(-dt*18));if(J.suelo<=0){J.ang=0;J.libre=.85}}
  mundo.aturdido=J.vuela||J.suelo>0?1:J.golpe;cuerpoJugador.ko=0;
  const cuerpo=actorJugador().raiz;if(J.ang||J.girado){   // el cuerpo da vueltas dentro del jugador: la posición de verdad no se toca
   const c=Math.cos(face),s=Math.sin(face);cuerpo.position.set(0,0,0);cuerpo.quaternion.identity();J.girado=!!J.ang;
   if(J.ang){voltea(cuerpo,J.ang,J.ex*c-J.ez*s,J.ex*s+J.ez*c,fichaJugador().altura*.45,0,fichaJugador().cuerpo.radio*.55,J.suelo>0);cuerpo.quaternion.copy(Q)}cuerpo.updateMatrixWorld(true)}
  if(lento>0){lento-=dt;slowMo=Math.max(slowMo,.5)}
  vuelaArma(dt);if(!D)return;
  if(D.ang){voltea(v.sitio,D.ang,D.ex,D.ez,v.alto*.45,v.alza,v.radio*.6,D.fase==='suelo'||D.fase==='vencido');v.sitio.quaternion.copy(Q)}else v.sitio.quaternion.identity();
  dentro(pos,vel);
  // la cámara ayuda a no perderle de vista, sin quitar el mando a quien la mueve: de cerca, casi de perfil
  const h=hacia();if(camTarget===null&&performance.now()-lastManual>700){const l=angulo(camYaw,h.a)>0?1:-1,q=angulo(h.a+l*lerp(1.02,.5,clamp((h.d-1)/2.5)),camYaw),f=clamp((Math.abs(q)-.1)/.6);camYaw+=q*f*(1-Math.exp(-dt*2.5));pitch=lerp(pitch,.2,1-Math.exp(-dt*1.1))}
  api.alPintar?.()
 }
 const ojo=vec(),mira=vec(),otro=mundo.plano;
 mundo.plano=(dt,foco)=>{
  otro?.(dt,foco);juntos=clamp(juntos+(D&&!mundo.cine?dt:-dt)*1.6);if(!D){return}
  // Encuadra a los dos y se aleja si se separan
  const m=medio(mira.clone()),d=hacia().d,k=smooth(juntos)*.62,dx=(m.x-foco.x)*k,dz=(m.z-foco.z)*k,dy=(m.y+.12-foco.y)*k*.8,l=clamp((d-3.5)*.17+D.v.alza*.13+altoJ()*.08,-.42,.36)*smooth(juntos);
  cam.position.x+=dx+(cam.position.x-foco.x)*l;cam.position.z+=dz+(cam.position.z-foco.z)*l;cam.position.y+=Math.max(0,dy)+.1*l;foco.x+=dx;foco.y+=dy;foco.z+=dz;
  if(corteC){corteC.t+=dt;const c=corteC,u=c.t/c.dura;if(u>=1)corteC=null;else{mira.copy(foco);c.fn(ojo,mira,u);const q=smooth(clamp(c.t/c.mezcla))*smooth(clamp((c.dura-c.t)/.35));cam.position.lerp(ojo,q);foco.lerp(mira,q)}}
  const y=Math.max(terreno.altura(cam.position.x,cam.position.z),terreno.nivel(cam.position.x,cam.position.z))-bosque.base+.16;if(cam.position.y<y)cam.position.y=y
 };
 const antes=santuario.actualiza;santuario.actualiza=dt=>{antes(dt);actualiza(dt)};
 const aplica=partida.alAplicar;partida.alAplicar=()=>{aplica?.();corta()};
 const api={empieza,corta,tierra,alPintar:null,alGolpe:null,alCombo:null,alAviso:null,alImpacto:null,get activo(){return !!D},get rival(){return D&&{nombre:D.v.nombre,vida:D.vida,max:D.max,fase:D.fase,furia:!!D.furia,pulso:D.fase==='forcejeo'?D.pulso:null,abierto:D.abierto>0,cerca:hacia().d<1.9,alza:D.v.alza,arma:!!D.arma}},jugador:J,prueba:k=>{if(D)D.acto=ACTOS[k]()},actos:Object.keys(ACTOS),hiere:n=>D&&encaja(n,{ux:0,uz:1})};
 return api
})();

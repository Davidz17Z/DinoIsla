// El cuerpo de cada luchador (AnimationStateMachine, AnimationEventController): convierte lo que decide el núcleo en movimiento.
// Hay tres capas: la animación de su especie (la misma que en el resto del juego), el cuerpo entero (salir despedido, dar vueltas, quedar tumbado,
// inclinarse al esquivar) y una capa por huesos que se suma encima: por dónde ha entrado el golpe, la guardia, la mirada y el cansancio.
const ACTORES=(()=>{
 const V=COMBATE.V,{creaEstela,suelta,echa,CALMA}=EFECTOS,vecinos=new T.Group();vecinos.updateMatrixWorld=()=>{};   // su sitio se pone a mano (ver «copias»): si el motor lo recalculara, irían todas al centro del mapa
 const RANURA={jab:0,cross:0,upper:0,kick:1,tail:2,orb:3,ray:4,wave:5,dash:-1},HIT={jab:.412,cross:.429,upper:.455,kick:.495,tail:.566,orb:.547,ray:.319,wave:.469,dash:.19};
 const sinPelea={hitSphere:()=>false,damage:()=>false,ray:()=>1e9,beamTick(){},ringHit:()=>false,target:()=>null};
 // Cómo llama cada esqueleto a las partes que mueve la capa de encima. Si a una especie le falta una, esa parte no se mueve y ya está
 const PARTES={torso:/^(Torso|Columna|Spine1?|Pecho|Cuerpo)$/i,pecho:/^(Pecho|Spine2|Torso)$/i,cabeza:/^(Cabeza|Head)$/i,brazoI:/^(BrazoI|Brazo_I|Hombro_I|LArm)$/,brazoD:/^(BrazoD|Brazo_D|Hombro_D|RArm)$/,anteI:/^(AnteI|CodoI|Codo_I|LForeArm|AntebrazoI)$/,anteD:/^(AnteD|CodoD|Codo_D|RForeArm|AntebrazoD)$/,
  manoI:/^(ManoI|Mano_I|MunecaI|LHand)$/,manoD:/^(ManoD|Mano_D|MunecaD|RHand)$/,musloI:/^(MusloI|Muslo_I|Cadera_I|PiernaI|LThigh)$/,musloD:/^(MusloD|Muslo_D|Cadera_D|PiernaD|RThigh)$/,pantI:/^(PantI|Rodilla_I|RodillaI|LLeg)$/,pantD:/^(PantD|Rodilla_D|RodillaD|RLeg)$/,pieI:/^(PieI|Pie_I|LFoot)$/,pieD:/^(PieD|Pie_D|RFoot)$/,cola:/^(Cola|Tail1)$/},
  APARTA={t:[.28,0,0],c:[-.15,0,0],p:.8,D:[[.4,-.55,.6],[-.35,.35,.8]],I:[[.4,-.55,.6],[-.35,.35,.8]]};
 const APARTA4={t:[.05,0,0],k:[.25,0,0],p:1};
 const suave=(a,b,k,dt)=>a+(b-a)*(1-Math.exp(-k*dt)),onda=u=>u*u*(3-2*u),ang=a=>Math.atan2(Math.sin(a),Math.cos(a));
 const p0=l=>l.ko?'ko':l.pose;
 const Q=new T.Quaternion(),Q2=new T.Quaternion(),Q3=new T.Quaternion(),EJE=vec(),C=vec(),A=vec(),M=new T.Matrix4(),M2=new T.Matrix4(),W=vec(),UNO=vec(1,1,1),W2=vec(),W3=vec(),QUIETO=new T.Quaternion();

 function crea(l){
  const ficha=l.ficha,id=l.especie,forma=l.forma??Object.keys(DATOS.pokemon[id].formas||{})[0]??null,sitio=new T.Group(),inclina=new T.Group(),c=cuerpoNuevo();sitio.add(inclina);
  const x=creaPersonaje(id,forma,{dueño:'rival',alPaso(){if(l.suelo&&!l.flota)PISADAS.en(P.x,P.y,P.z,clamp(c.rapidez/6,.1,1.2),l.v.x,l.v.z,clamp((l.alto/.7)**.6,.7,2.4))},fuego:id==='charmander'?{pos:()=>sitio.position.clone(),fwd:()=>c.adelante,aim:()=>null,melee(){},ataque:k=>ficha.ataques[k],voice(){},loop:'fire2',shake:0,light:{position:vec(),intensity:0},foe:sinPelea}:undefined});
  x.setForma(forma);inclina.add(x.raiz);x.raiz.visible=true;bosque.grupo.add(sitio);if(!vecinos.parent)scene.add(vecinos);
  const mallas=[],huesos={};x.raiz.traverse(o=>{if(o.isMesh&&o.visible&&o.geometry.index?.count>150)mallas.push(o);if(o.isBone||o.isObject3D){const n=(o.name||'').replace(/_\d+$/,'');for(const p in PARTES)if(!huesos[p]&&PARTES[p].test(n))huesos[p]=o}});
  if(huesos.pecho===huesos.torso)delete huesos.pecho;if(!huesos.brazoI){const b=n=>x.raiz.getObjectByName(n);huesos.brazoI=b('LShoulder');huesos.brazoD=b('RShoulder');huesos.anteI=huesos.manoI;huesos.anteD=huesos.manoD}   // un ave: el ala es hombro y mano
  // Un cuerpo que se anima él solo durante la pelea (los cuadrúpedos): aquí se le dice qué giros se suman y qué postura toca, y él la pone antes de apoyar las patas
  const CAPA=x.capa||null;if(CAPA){for(const p in huesos)delete huesos[p];Object.assign(huesos,{torso:CAPA.torso,pecho:CAPA.pecho,cabeza:CAPA.cabeza})}
  const LARGO=/^astr/.test(id);   // el protagonista flexiona las piernas con los pies clavados en el suelo; los demás, con el gesto de antes de saltar
  let sombra=null;const LEVE=gfx.shadows?.62:1;{sombra=new T.Mesh(new T.CircleGeometry(1,20),basic(0x0a0618,{transparent:true,opacity:.42,map:glowTex,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-4,polygonOffsetUnits:-8}));sombra.rotation.x=-PI/2;bosque.grupo.add(sombra)}
  const E={flota:l.flota,ang:0,meta:0,ex:1,ez:0,vuelta:0,lado:0,lx:0,lz:0,aplasta:0,cae:0,guardia:0,mira:0,miraP:0,p0:0,pf:0,fase:-1,accion:null,golpe:null,parte:null,copias:[],espera:0,giraY:0,tocado:0,roto:0,fatiga:0,soplo:0,paso:0},P={x:l.p.x,y:l.p.y,z:l.p.z,cara:l.cara};
  const estela=[creaEstela(),creaEstela(),...(LARGO?[creaEstela(),creaEstela()]:[])],guardados=[],poseV=creaPose(huesos,gira,apuntaA),deC=(m)=>POSES.de(m,l.especie,l.perfil.anatomia);
  const yo={astral:LARGO,l,x,sitio,inclina,c,E,P,mallas,huesos,muestra,punto,centro,sale,suelta:quita,lanzaCopias,limpia,get accion(){return E.accion}};

  // Punto del cuerpo (mano, boca, pecho…) en el mapa
  let puntos=null;
  function punto(n){const f=puntos?.[n];if(!f)return centro();const p=f();return V.de(p.x,p.y+bosque.base,p.z)}
  const deMundo=n=>{const f=puntos?.[n],p=f?f():huesos[n]?.getWorldPosition(vec());return p&&V.de(p.x,p.y+bosque.base,p.z)};
  // Su postura para este movimiento. Quien no puede escupir por la boca lanza con las manos lo que otros escupen
  function mia(id){const q=deC(id);return q?.sale==='boca'&&!puntos?.boca&&huesos.manoD?deC('pulso-astral'):q}
  // De dónde sale a la vista este movimiento: de las manos, de la boca… (el núcleo lo lanza desde delante del pecho; el dibujo se junta con él enseguida)
  function sale(m){
   const q=mia(m.id)?.sale,f=c.adelante,al=l.alto,mas=(p,k,y=0)=>p&&V.de(p.x+f.x*k*al,p.y+y*al,p.z+f.z*k*al);if(q==='pecho')return centro();if(q==='estrella')return punto('pecho');
   if(q==='manos'||q==='arriba'){const a=deMundo('manoD'),b=deMundo('manoI');if(a&&b)return mas(V.mez(a,b,.5),q==='arriba'?0:.09,q==='arriba'?.16:0)}
   if(q==='manoD'||q==='manoI')return mas(deMundo(q),.05,.03)||punto('disparo');
   if(q==='bulbo'&&puntos?.bulbo)return mas(deMundo('bulbo'),.05,.06);
   if(q==='cabeza')return mas(deMundo('cabeza'),.3,.06)||punto('disparo');
   return puntos?.boca?mas(deMundo('boca'),.12):punto('disparo')
  }
  function centro(){return V.de(P.x,P.y+l.pecho,P.z)}

  // ---- qué parte de la animación toca según la fase del movimiento ----
  function acciona(dt){
   const a=l.accion;
   if(!a){if(E.accion){E.pf+=dt*4;E.accion.p=Math.min(1,E.accion.p+dt*4);if(E.accion.p>=1)E.accion=null}E.fase=-1;E.parte=null;return}
   if(E.de!==a){   // empieza uno nuevo
    E.de=a;E.fase=-1;const id=a.mov.anim,i=RANURA[id],po=mia(a.mov.id);
    // si el movimiento tiene su propia postura entera, la animación genérica de su especie no se usa: solo sirve de base la de estar de pie
    if(po&&!po.base){E.accion={i:-1,btn:-1,id:'',p:0,hit:.5,c:0,dur:1,age:0,propio:false};E.parte=null;E.suya=true;return}
    E.suya=false;E.accion={i,btn:i,id,p:0,hit:HIT[id],c:0,dur:a.mov.tiempos.reduce((s,t)=>s+t,0),age:0,propio:false};E.parte=null;x.attack(id,E.accion,(t,q,p=1)=>{if(Math.random()<p*.7)x.playVoice(t,q)})
   }
   const e=E.accion;if(!e)return;if(E.suya){e.c=a.carga||0;e.p=.5;if(a.mov.salto||CAPA)pega(a);return}const h=e.hit,m=a.mov,T0=m.tiempos[0],T1=m.tiempos[1],u=clamp(a.t/Math.max(.01,a.dura));if(E.fase!==a.fase){E.fase=a.fase;E.p0=e.p}e.age+=dt;e.c=a.carga||0;
   const orbe=e.id==='orb',antes=orbe?.262:e.id==='ray'?h*.9:e.id==='dash'?.1:h*.84;
   if(a.fase<2){const g=a.fase?(T0+T1*u)/(T0+T1):T0*u/(T0+T1);e.p=Math.max(E.p0*(1-g),antes*(orbe||e.id==='ray'?onda(g):Math.pow(g,.8)))}
   else if(a.fase===2){
    if(m.forma==='golpe')e.p=lerp(E.p0,h*1.14,Math.min(1,u*1.25));
    else if(e.id==='ray')e.p=Math.min(.62,lerp(E.p0,.46,clamp(a.t/.09))+(u>.1?.04*Math.sin(a.t*9):0));
    else if(e.id==='dash')e.p=lerp(.12,.8,u);
    else if(m.vueltas)e.p=h+.05*Math.sin(a.t*20);
    else e.p=lerp(E.p0,h*(orbe?1.04:1),clamp(a.t/.08))
   }else e.p=lerp(E.p0,1,Math.pow(u,.9));
   e.p=clamp(e.p,0,1);
   // el puño o el pie que está más cerca de donde pega el golpe: de ahí salen la estela y el destello
   pega(a)
  }
  const pega=a=>{if(a.fase===2&&a.mov.forma==='golpe'&&a.punta){let d=1e9;for(const n of CAPA?['manoD','manoI']:['manoD','manoI','pieD','pieI'])if(puntos?.[n]){const q=V.dist(punto(n),a.punta);if(q<d){d=q;E.parte=n}}}};

  // ---- la postura propia de cada movimiento (poses.js): se elige aquí y la llevan los muelles ----
  function posa(dt){
   const a=l.accion,b=PELEA.b;let q=null,f=1,w=9,z=.95;E.vuelo=E.gira2=0;
   // el salto: despega, sube, se queda arriba, baja y cae. Se elige por cómo va de rápido hacia arriba, así vale para saltos cortos, largos y caídas
   const aire=l.pose==='pie'&&!l.ko&&!l.suelo&&!l.volando&&l.aire>.015,S=POSES.SALTO[l.perfil.anatomia]||POSES.SALTO.bipedo;let salto=null;
   if(aire){const sn=Math.sin(P.cara),cs=Math.cos(P.cara),vf=l.v.x*sn+l.v.z*cs,vs=l.v.x*cs-l.v.z*sn,k=l.v.y/l.salto,o={t:l.aire,k};salto={...(E.volt?S.giro:l.aire<.1&&k>.5?S.despega:k>.34?S.sube:k>-.3?S.cima:S.baja)(o)};
    const g=salto.g||[0,0,0];salto.g=[g[0]+clamp(vf*.05,-.26,.3),g[1],g[2]-clamp(vs*.055,-.3,.3)];E.alto=Math.max(E.alto||0,P.y)}
   if(E.ater>0)E.ater-=dt;
   if(a){
    const po=mia(a.mov.id),T=a.mov.tiempos,T01=T[0]+T[1];
    if(po){const o={u:a.fase<2?clamp(a.total/T01/a.alarga):clamp(a.t/Math.max(.01,a.dura)),t:a.t,carga:a.carga||0},v=x=>typeof x==='function'?x(o):x;
     if(a.fase<2){q=v(po.pre);w=clamp(5.2/T01/a.alarga,9,30);z=.9}else if(a.fase===2){q=v(po.da);w=a.mov.forma==='golpe'?46:36;z=.6}else if(a.vendido&&a.t<a.dura*.8){q=v(deC('vendido')?.pre||po.fin||po.da);w=9;z=.6}else if(a.t<a.dura*.45){q=v(po.fin||po.da);w=15;z=.8}else w=8;
     // en el aire las piernas siguen saltando, si el ataque no las usa
     if(aire&&salto&&a.mov.anim!=='kick'&&!po.vuelta){q=q?{...q}:{};if(!q.N&&!q.M){q.N=salto.N;q.M=salto.M}}
     if((po.vuelta||po.giro)&&a.fase>=1&&a.fase<3&&!CALMA){const g=onda(clamp((a.fase===1?a.t:T[1]+a.t)/(T[1]+Math.min(T[2],.24))));if(po.vuelta)E.vuelo=TAU*g;else E.gira2=TAU*g}
    }
   }else if(b.fase==='fin'&&!l.ko&&b.ganador===l.equipo){const p=deC('gana').pre({t:b.t-b.tFin});q=p;w=11}
   else if(l.pose!=='pie'||l.ko)w=16;
   else if(l.esquiva){q=CAPA?APARTA4:APARTA;w=26}else if(salto&&!l.impulso){q=salto;w=E.volt?24:l.aire<.1?26:13;z=.82}
   else if(l.impulso){const d=l.impulso.d;q={...(S.persigue||S.sube)({t:l.impulso.t}),g:[clamp(.95-1.1*(d?.y||0),-.2,1.1),0,0]};w=30;z=.8}
   else if(E.ater>0){q=S.cae({t:E.ater});f=E.aterK;w=E.ater>.12?30:13;z=.8}
   else if(!l.guardia&&!l.respirando&&!x.conClip){q=POSES.ESPERA[l.perfil.anatomia]?.(c.tiempo)||null;f=(1-.92*clamp(c.rapidez/1.1))*(1-.55*clamp(E.fatiga*1.3))}
   poseV.avanza(q,f,w,z,dt)
  }

  // ---- el cuerpo entero ----
  const suelo=()=>PELEA.b.entorno.suelo(P.x,P.z,P.y+.4);
  // Un cuerpo largo cae de costado, hacia el lado que le empujan
  function costado(){const sn=Math.sin(l.cara),cs=Math.cos(l.cara),k=E.ex*sn+E.ez*cs<0?-1:1;E.ex=sn*k;E.ez=cs*k}
  function tumba(dt){
   const p=l.pose,g=l.golpeDir;
   if(CAPA?.digno)E.ang=0;   // el suyo sabe caer: se dobla él, no se tumba el cuerpo entero
   else if(p==='volando'){
    if(E.pose!=='volando'){const h=Math.hypot(l.v.x,l.v.z);let dx=g?.x??0,dz=g?.z??1;if(h>.6){dx=l.v.x/h;dz=l.v.z/h}E.ex=dz;E.ez=-dx;if(CAPA)costado();E.meta=1.42;E.vuelta=!CALMA&&(g?.fuerza>9||Math.hypot(h,l.v.y)>9.5)?1:0}
    const q=E.vuelta?Math.min(TAU+1.45,E.meta+dt*8.4):1.42;if(E.vuelta)E.meta=q;E.ang=E.vuelta?suave(E.ang,E.meta,16,dt):suave(E.ang,1.42,9,dt)
   }else if(p==='suelo'||p==='ko'){if(E.pose==='pie'||E.pose==='tocado'||E.pose==='roto'){E.ex=g?g.z:Math.cos(l.cara+PI);E.ez=g?-g.x:-Math.sin(l.cara+PI);if(CAPA)costado()}
    const v=Math.max(0,Math.round((E.ang-PI/2)/TAU)),m=PI/2+v*TAU;E.ang=suave(E.ang,m,p==='ko'?5.5:15,dt)}
   else if(E.ang){const v=Math.round(E.ang/TAU)*TAU;E.ang=suave(E.ang,E.ang>PI?v:0,p==='levanta'?7.5:12,dt);if(Math.abs(E.ang-v)<.02)E.ang=0}
   E.pose=p;if(E.volt&&((E.volt.t+=dt*(l.accion?2:1))>.46||p!=='pie'||l.suelo))E.volt=null;
   // al esquivar se echa hacia ese lado; al correr y frenar, el peso va detrás
   const q=l.esquiva,k=q?Math.sin(PI*clamp(q.t/.42))*.5:0,rc=E.recula;let gx=q?q.x*k:0,gz=q?q.z*k:0,gk=18;
   // un golpe echa el cuerpo entero hacia donde va: rápido al recibirlo, más despacio al rehacerse
   if(rc){rc.t+=dt;const u=rc.t/.42;if(u>=1||p==='volando')E.recula=null;else{const w=rc.k*(CALMA?.5:1)*(1-u)*(1-u);gx+=rc.x*w;gz+=rc.z*w;gk=rc.t<.09?46:14}}
   E.lx=suave(E.lx,gx,gk,dt);E.lz=suave(E.lz,gz,gk,dt);
   inclina.position.set(0,0,0);inclina.quaternion.identity();
   const h=l.alto*.46;
   if(E.volt){Q.setFromAxisAngle(EJE.set(E.volt.z,0,-E.volt.x),TAU*onda(clamp(E.volt.t/.46)));C.set(0,l.alto*.5,0);A.copy(C).applyQuaternion(Q);inclina.position.add(C).sub(A);inclina.quaternion.copy(Q)}
   if(E.ang){Q.setFromAxisAngle(EJE.set(E.ex,0,E.ez).normalize(),E.ang);C.set(0,h,0);A.copy(C).applyQuaternion(Q);inclina.position.add(C).sub(A);inclina.quaternion.copy(Q);if(p!=='volando'||l.p.y-suelo()<h)inclina.position.y-=(h-l.radio*.62)*Math.abs(Math.sin(E.ang))*(p==='volando'?clamp(1-(l.p.y-suelo())/h):1)}
   const li=Math.hypot(E.lx,E.lz);if(li>.005){Q.setFromAxisAngle(EJE.set(E.lz/li,0,-E.lx/li),li*.95);inclina.quaternion.premultiply(Q);if(q&&l.suelo&&!l.flota)inclina.position.y+=.13*l.alto*Math.sin(PI*clamp(q.t/.42))*(q.t>.05?1:0)}
   const a=l.accion;if(a?.mov.vueltas&&a.fase>=1&&a.fase<3)E.giraY+=dt*(a.fase===2?24:9);else if(E.giraY){E.giraY%=TAU;E.giraY=suave(E.giraY,E.giraY>PI?TAU:0,14,dt);if(E.giraY<.03||E.giraY>TAU-.03)E.giraY=0}
   if(E.giraY){Q.setFromAxisAngle(UP,E.giraY);inclina.quaternion.multiply(Q)}
   {const g=poseV.C.g.x,m=poseV.C.b.x,al=l.alto,sn=Math.sin(P.cara),cs=Math.cos(P.cara);
    if(E.gira2){Q.setFromAxisAngle(UP,E.gira2);inclina.quaternion.multiply(Q)}
    const pi=g[0]+(E.vuelo||0);if(Math.abs(pi)>.004||Math.abs(g[2])>.004){const hh=E.vuelo?al*.5:al*.12;C.set(0,hh,0);Q.setFromAxisAngle(EJE.set(cs,0,-sn),pi);Q2.setFromAxisAngle(EJE.set(sn,0,cs),g[2]);Q.multiply(Q2);A.copy(C).applyQuaternion(Q);inclina.position.add(C).sub(A);inclina.quaternion.multiply(Q)}
    if(g[1]){Q.setFromAxisAngle(UP,g[1]);inclina.quaternion.multiply(Q)}
    E.sube=suave(E.sube||0,l.accion?.fase===2&&l.accion.dy>.05?l.accion.dy*.7:0,14,dt);inclina.position.x+=(m[0]*cs+m[2]*sn)*al;inclina.position.z+=(m[2]*cs-m[0]*sn)*al;inclina.position.y+=m[1]*al+E.sube}
   E.aplasta=suave(E.aplasta,0,11,dt);const s=E.aplasta;inclina.scale.set(1+s*.5,1-s,1+s*.5)
  }

  // ---- la capa por huesos ----
  // Gira un hueso alrededor de un eje del cuerpo (x izquierda, y arriba, z delante), sea cual sea su postura de partida
  function gira(o,ex,ey,ez,a){
   if(!o||Math.abs(a)<.002)return;if(o.suma){o.suma.x+=ex*a;o.suma.y+=ey*a;o.suma.z+=ez*a;return}Q.identity();for(let p=o.parent;p&&p!==x.raiz;p=p.parent)Q.premultiply(p.quaternion);
   Q2.setFromAxisAngle(EJE.set(ex,ey,ez).normalize(),a);Q3.copy(Q).invert().multiply(Q2).multiply(Q);o.quaternion.premultiply(Q3)
  }
  // Lleva un hueso a que su hijo quede hacia «dir» (en el cuerpo: x izquierda, y arriba, z delante), «k» de 0 a 1
  function apuntaA(o,h,dir,k){
   h=h||o.children.find(q=>q.isBone);if(!h||h.parent!==o&&!o.getObjectById(h.id))return;Q.identity();for(let p=o.parent;p&&p!==x.raiz;p=p.parent)Q.premultiply(p.quaternion);
   A.copy(h.position);for(let p=h.parent;p&&p!==o;p=p.parent)A.applyQuaternion(p.quaternion).add(p.position);A.applyQuaternion(Q2.copy(Q).multiply(o.quaternion)).normalize();C.copy(dir).normalize();
   if(A.dot(C)<-.985)C.x+=.18*(C.x<0?-1:1),C.normalize();Q2.setFromUnitVectors(A,C);if(k<1)Q2.slerp(QUIETO,1-k);Q3.copy(Q).invert().multiply(Q2).multiply(Q);o.quaternion.premultiply(Q3)
  }
  // El puño o el pie que golpea va a donde da el golpe de verdad: así un Pokémon alto se agacha y alcanza a uno pequeño
  function alcanza(){
   const a=l.accion;if(!a||a.fase!==2||a.mov.forma!=='golpe'||!a.punta||!E.parte||['tail','upper'].includes(a.mov.anim))return;const s=E.parte.slice(-1),pi=E.parte.startsWith('pie'),h1=huesos[(pi?'muslo':'brazo')+s],h2=huesos[(pi?'pant':'ante')+s],h3=huesos[(pi?'pie':'mano')+s];if(!h1)return;
   const f=Math.min(1,a.t/.05)*.8;for(const [o,h] of [[h1,h2],[h2,h3]]){if(!o||!(h||o.children[0]))continue;x.raiz.updateMatrixWorld(true);o.getWorldPosition(W2);W2.set(a.punta.x-W2.x,a.punta.y-bosque.base-W2.y,a.punta.z-W2.z);const r=Math.cos(-P.cara),q=Math.sin(-P.cara),X=W2.x*r+W2.z*q,Z=W2.z*r-W2.x*q;apuntaA(o,h,W2.set(X,W2.y,Z),f)}
  }
  function encima(dt){
   const H=huesos,g=l.golpeDir,b=PELEA.b,t=c.tiempo,anda=clamp(c.rapidez/2);
   for(const k in H){const o=H[k];if(o&&!o.suma)guardados.push(o,o.quaternion.clone())}
   if(!CAPA)poseV.aplica(t);alcanza();
   // por dónde ha entrado el golpe: el pecho cede, la cabeza llega después y se pasa un poco
   if(g){const s=b.t-g.t;if(s<.7){const f=({leve:.24,media:.46,fuerte:.72}[g.clase]||.3)*(CALMA?.5:1),r=l.cara,lx=g.x*Math.cos(r)-g.z*Math.sin(r),lz=g.x*Math.sin(r)+g.z*Math.cos(r),en=s=>s<=0?0:Math.min(1,s/.045)*Math.exp(-s*6.2)*Math.cos(s*11);
     gira(H.torso,lz,0,-lx,f*en(s)*.75);gira(H.pecho,lz,0,-lx,f*en(s)*.5);gira(H.cabeza,lz,0,-lx,f*en(s-.035)*1.15);gira(H.torso,0,1,0,-lx*f*en(s)*.7);gira(H.brazoI,lz,0,-lx,-f*en(s-.02)*1.1);gira(H.brazoD,lz,0,-lx,-f*en(s-.02)*1.1)}else l.golpeDir=null}
   // guardia: brazos delante, barbilla abajo. Al parar un golpe cede y vuelve
   E.guardia=suave(E.guardia,l.guardia?1:0,l.guardia?22:12,dt);E.clip=suave(E.clip||0,x.conClip&&!l.accion?1:0,14,dt);const G=E.guardia*(1-.22*E.tocado)*(1-E.clip);if(G>.01){for(const [n,s] of [['I',1],['D',-1]]){gira(H['brazo'+n],1,0,0,-.95*G);gira(H['brazo'+n],0,1,0,-.38*s*G);gira(H['ante'+n],1,0,0,-1.15*G);gira(H['ante'+n],0,1,0,-.4*s*G)}gira(H.torso,1,0,0,.16*G);gira(H.cabeza,1,0,0,.12*G)}
   E.tocado=suave(E.tocado,0,8,dt);
   // cansancio: se encorva y respira fuerte. Sin aliento, los brazos cuelgan
   // Y la vida se ve en el cuerpo: por debajo de la mitad resuella; por debajo de un cuarto se encoge y se tambalea. Los mandos responden igual
   const FA=INTENSIDAD.D.fatiga,vi=l.rec.vida/l.max.vida,he=l.ko?0:.42*clamp((FA.resuella-vi)/(FA.resuella-FA.tambalea))+.4*clamp((FA.tambalea-vi)/FA.tambalea+(vi<FA.tambalea?.3:0));E.fatiga=suave(E.fatiga,Math.max(l.cansado,he,.6*l.cansado+he),3,dt);
   const f=E.fatiga,re=l.respirando,s0=E.soplo;E.soplo+=dt*lerp(FA.ritmo[0],FA.ritmo[1],f);const al=.5+.5*Math.sin(E.soplo);if(f>.38&&!l.ko&&!l.accion&&Math.floor(s0/TAU)!==Math.floor(E.soplo/TAU))SONIDO_PELEA.toca('jadeo',centro(),(l===PELEA.yo?.3:.42)*f*clamp(.5+.4*l.alto,.5,1.2),clamp(1.5-.28*l.alto,.6,1.4));
   if(!l.ko&&(f>.12||re>.05)&&!l.accion){const k=(f-.1)*(1-.7*G);if(he>.5&&!l.guardia){const z=(he-.4)*(CALMA?.3:1);gira(H.torso,0,0,1,.16*z*Math.sin(t*1.7));gira(H.cabeza,0,0,1,-.2*z*Math.sin(t*1.7-.5));gira(H.brazoD,1,0,0,.5*z);gira(H.brazoI,1,0,0,.4*z)}gira(H.torso,1,0,0,.3*k+.1*al*(k+re*.7));gira(H.cabeza,1,0,0,.26*k-.14*al*(k+re))}
   E.roto=suave(E.roto,l.pose==='roto'?1:0,10,dt);if(E.roto>.01){gira(H.torso,1,0,0,.42*E.roto);gira(H.torso,0,0,1,.16*Math.sin(t*5)*E.roto);gira(H.cabeza,1,0,0,.4*E.roto);gira(H.cabeza,0,0,1,.3*Math.sin(t*5-.6)*E.roto)}
   // mira al rival mientras puede
   const o=l.ve||l.orden.apunta;let my=0,mp=0;if(o&&l.pose==='pie'&&!l.accion&&!l.ko){const d=ang(Math.atan2(o.x-l.p.x,o.z-l.p.z)-l.cara);if(Math.abs(d)<2){my=clamp(d,-.95,.95);mp=clamp(Math.atan2(l.p.y+l.alto*.85-o.y,V.plano(l.p,o)),-.5,.5)}}
   E.mira=suave(E.mira,my,9,dt);E.miraP=suave(E.miraP,mp,9,dt);gira(H.pecho||H.torso,0,1,0,E.mira*.25);gira(H.cabeza,0,1,0,E.mira*.5);gira(H.cabeza,1,0,0,E.miraP*.55);
   if(l.estados.paralisis?.activa&&!CALMA){const z=Math.max(0,Math.sin(t*3.1))**8;gira(H.torso,0,0,1,.12*z*Math.sin(t*61));gira(H.brazoI,1,0,0,.25*z*Math.sin(t*53));gira(H.brazoD,1,0,0,.25*z*Math.sin(t*47))}
  }

  // ---- cada cuadro. dt: lo que ha pasado dentro de la pelea (a cámara lenta, menos) ----
  function muestra(dt,k){
   for(let i=0;i<guardados.length;i+=2)guardados[i].quaternion.copy(guardados[i+1]);guardados.length=0;
   P.x=lerp(l.antes.x,l.p.x,k);P.y=lerp(l.antes.y,l.p.y,k);P.z=lerp(l.antes.z,l.p.z,k);P.cara=l.caraAntes+ang(l.cara-l.caraAntes)*k;
   const helado=l.estados.congelacion?.activa,parado=l.congela>0||helado,d=parado?dt*.02:dt;
   E.flota=suave(E.flota,l.pose==='pie'?l.flota:0,8,dt);let sx=0;if(l.congela>0&&l.golpeDir&&PELEA.b.t-l.golpeDir.t<.25&&!CALMA)sx=.035*Math.sin(EFECTOS.hora*95)*Math.min(1,l.alto);
   sitio.position.set(P.x+sx,P.y-E.flota,P.z);
   const rv=Math.hypot(l.v.x,l.v.z),aire=!l.suelo&&l.aire>.05,pie=l.pose==='pie';
   c.tiempo+=d;c.pos.set(0,E.flota+(l.flota&&pie?.03*Math.sin(c.tiempo*1.3):0),0);c.vel.set(l.v.x,l.v.y,l.v.z);if(!pie)c.vel.set(0,l.v.y,0);c.cara=P.cara;c.adelante.set(Math.sin(P.cara),0,Math.cos(P.cara));c.giro=pie?l.giro:0;c.viraje=suave(c.viraje,clamp(c.giro*.112,-1,1),9,d);
   const ve=pie&&!l.esquiva?rv:0;c.rapidez=suave(c.rapidez,ve,18,d);c.correr=suave(c.correr,clamp(ve/ficha.velocidad,0,1.2)*(l.avanza?.25:1),12,d);c.enSuelo=l.flota?false:!aire;
   c.vuelo=l.flota?suave(c.vuelo,1,6,d):suave(c.vuelo,l.volando?1:aire&&pie?clamp((l.p.y-suelo())*2.8):0,12,d);
   c.impactoAterrizaje=0;if(E.cayo){c.impactoAterrizaje=E.cayo;if(E.cayo>1.8&&pie){E.ater=.16+.02*Math.min(9,E.cayo);E.aterK=clamp(E.cayo/6.5,.35,1)}E.cae=clamp(E.cayo/6,.35,1);E.cayo=0}E.cae=Math.max(0,E.cae-d*4.2);c.aterrizaje=.8*E.cae;c.velocidadVertical=pie?l.v.y:0;
   c.prepara=suave(c.prepara,l.pose==='levanta'?.8:0,10,d);if(c.prepara<.01)c.prepara=0;   // a cero de verdad: con un resto diminuto, el protagonista seguía agachado el resto de la pelea
   if(LARGO){const M=c.marcha||(c.marcha={x:0,z:1});if(ve>.12){const sn=Math.sin(P.cara),cs=Math.cos(P.cara),k=1-Math.exp(-d*11);M.x+=((l.v.x*cs-l.v.z*sn)/rv-M.x)*k;M.z+=((l.v.x*sn+l.v.z*cs)/rv-M.z)*k}}   // hacia dónde anda, visto desde su cuerpo: de lado y hacia atrás los pies van con el suelo
   const cad=x.cadence?x.cadence(c.rapidez,c.giro):6;c.cadencia=cad;if(!aire||l.flota)c.fasePaso+=d*cad;
   const ob=l.orden.apunta,ac=l.accion;let inc=0,bajo=0;c.objetivo=null;if(ac&&ob){const dy=ob.y-(P.y+l.pecho),dp=Math.max(.3,Math.hypot(ob.x-P.x,ob.z-P.z));inc=clamp(Math.atan2(dy,dp),-.9,.9);if(ac.mov.forma==='golpe'&&dp<4){bajo=clamp((l.alto*.55-(ob.y-P.y))/(l.alto*.35));c.objetivo=W.set(ob.x-sitio.position.x,ob.y-sitio.position.y,ob.z-sitio.position.z)}}
   c.inclinacion=suave(c.inclinacion,inc,10,d);c.bajo=suave(c.bajo,bajo,12,d);
   const g=l.golpeDir,s=g?PELEA.b.t-g.t:9;c.aturdido=l.ko?.75:l.pose==='volando'||l.pose==='suelo'?.6:l.pose==='roto'?.5:s<.5?({leve:.3,media:.6,fuerte:1}[g.clase]||.4)*(1-s/.5):0;
   c.carga=suave(c.carga,Math.max(l.respirando*.75,PELEA.b.concentrado===l?.35:0),7,d);c.vozNivel=x.vozNivel();
   acciona(d);posa(d);{const p=clamp(poseV.C.p.x[0]);if(LARGO)c.carga=Math.max(c.carga,p*.75);else c.prepara=Math.max(c.prepara,p*.75)}c.accion=LARGO&&E.suya?null:E.accion;tumba(d);
   if(LARGO){c.quieto=l.pose==='pie'&&!l.ko&&!ac&&!l.esquiva&&!l.impulso&&l.suelo&&!(E.ater>0)&&!l.respirando;c.defensa=!!l.guardia}   // Astraver tiene su guardia grabada: aquí se le dice cuándo toca
   if(CAPA){encima(d);const po=ac&&mia(ac.mov.id);CAPA.C=poseV.C;CAPA.L=poseV.L;CAPA.anatomia=l.perfil.anatomia;CAPA.gana=PELEA.b.fase==='fin'&&!l.ko&&PELEA.b.ganador===l.equipo;CAPA.mov=ac?{vendido:!!ac.vendido,id:ac.mov.id,fase:ac.fase,u:clamp(ac.t/Math.max(.01,ac.dura)),u01:clamp((ac.total||0)/(ac.mov.tiempos[0]+ac.mov.tiempos[1]))}:null;CAPA.guardia=E.guardia*(1-.22*E.tocado);CAPA.caido=!pie||l.ko;CAPA.ko=l.ko;CAPA.pose=p0(l);CAPA.mano=E.parte?.slice(-1)||'';c.poder=CAPA.poder=Math.max(l.respirando*.5,ac&&!['golpe','carga'].includes(ac.mov.forma)&&ac.fase<3?.35+.65*clamp((ac.total||0)/(ac.mov.tiempos[0]+ac.mov.tiempos[1])):0);
    CAPA.punta=ac&&ac.fase===2&&ac.mov.forma==='golpe'&&ac.punta&&!po?.pre?.call&&ac.mov.anim!=='upper'?W3.set(ac.punta.x,ac.punta.y-bosque.base,ac.punta.z):null;const ap=l.orden.apunta;CAPA.blanco=ap?(CAPA.blanco||vec()).set(ap.x,ap.y-bosque.base,ap.z):null;if(CAPA.punta)CAPA.punta.k=.75*Math.min(1,ac.t/.05)}
   if(!CAPA)c.poder=ac&&!['golpe','carga'].includes(ac.mov.forma)&&ac.fase<3?.35+.65*clamp((ac.total||0)/(ac.mov.tiempos[0]+ac.mov.tiempos[1])):0;x.animate(c,Math.max(d,1e-4));if(!CAPA)encima(d);
   sitio.updateMatrixWorld(true);puntos=x.getAttachments();x.updateAttack(d,c);luz.alumbra(x.raiz,P.x,P.y,P.z,dt);
   if(sombra){const h=suelo(),y=Math.max(0,P.y-E.flota-h);sombra.position.set(P.x,h+.045,P.z);sombra.scale.setScalar(l.radio*lerp(2.5,3.6,clamp(y/6)));sombra.material.opacity=lerp(.62*LEVE,.3,clamp(y/5));sombra.visible=!l.ko||E.ang<1}   // también con sombras de verdad: dice dónde toca el suelo, y dónde va a caer quien está en el aire
   // quien pesa de verdad se nota al andar
   {const PS=INTENSIDAD.D.pasos;if(l.masa>=PS.masa&&l.suelo&&!l.flota&&pie&&rv>.5&&!l.ko&&(E.paso+=rv*d)>PS.zancada*l.alto*.5){E.paso=0;const p=V.de(P.x,P.y+.05,P.z);SONIDO_PELEA.toca('suelo',p,.5,.62);PELEA.tiembla(PS.temblor*(l.corre?1.5:1),p);echa('Tierra',p,V.de(0,1,0),1.4,.35,l.radio*.7)}}
   // estelas del golpe y del cuerpo lanzado
   const e=ac&&COMBATE.elemento(ac.tipo),pega=ac&&ac.fase===2&&ac.mov.forma==='golpe'&&E.parte;if(pega&&LARGO&&/^mano/.test(E.parte)){const p=punto(E.parte),sn=Math.sin(P.cara),cs=Math.cos(P.cara),g=.05*l.alto;[0,2,3].forEach((k,i)=>estela[k].pon(V.de(p.x+cs*g*(i-1)*.4,p.y+g*(i-1),p.z-sn*g*(i-1)*.4),.06+.02*(i===1),i===1?0xfff0c0:0x7f9bff,.19))}   // la zarpa deja tres hilos, uno por garra
   else if(pega)estela[0].pon(punto(E.parte),((.1+.22*l.radio)*INTENSIDAD.de(l,true).tamaño+.05*(ac.mov.interrumpe||1))*(LARGO?.75:1),LARGO?0x8fa8ff:e.color,.17);
   if(LARGO&&ac&&ac.fase===2&&ac.mov.forma==='carga'){const q=centro(),sn=Math.sin(P.cara),cs=Math.cos(P.cara),w=c.tiempo*15,g=l.radio*.95;estela[1].pon(q,l.radio*1.15,0x5f7dff,.3);[2,3].forEach((k,i)=>{const a=w+i*PI;estela[k].pon(V.de(q.x+cs*Math.cos(a)*g,q.y+Math.sin(a)*g,q.z-sn*Math.cos(a)*g),.075,0xffe9a8,.34)})}
   else if(ac&&ac.fase===2&&ac.mov.forma==='carga')estela[1].pon(centro(),l.radio*1.7,e.color,.3);else if(l.esquiva)estela[1].pon(V.de(P.x,P.y+l.alto*.4,P.z),l.radio*.8,0xdfeaff,.16);else if(l.pose==='volando'&&Math.hypot(rv,l.v.y)>5)estela[1].pon(centro(),l.radio*1.1,0xfff2d8,.24);
   for(const q of estela)q.mueve(dt);
   if(helado&&Math.random()<dt*14)echa('Hielo',V.de(P.x+(Math.random()-.5)*l.radio*2,P.y+Math.random()*l.alto,P.z+(Math.random()-.5)*l.radio*2),V.de(0,.5,0),.6,.25,.2);
   copias(dt)
  }

  // ---- copias: las ilusiones de Doble Equipo (iguales al original) y las sombras que deja una carrera ----
  // Comparten esqueleto con el cuerpo de verdad: no cuestan animación, solo dibujo
  // La malla ligera la pone ligeras.js al dibujar: a una sombra de carrera (borrosa y de un cuarto de segundo), la más sencilla
  function copia(material){
   const g=[];for(const o of mallas){const ge=o.geometry,m=o.isSkinnedMesh?new T.SkinnedMesh(ge,material||o.material):new T.Mesh(ge,material||o.material);if(o.isSkinnedMesh){m.bind(o.skeleton,o.bindMatrix);m.bindMode='detached'}m.morphTargetInfluences=o.morphTargetInfluences;m.matrixAutoUpdate=m.matrixWorldAutoUpdate=false;m.frustumCulled=false;m.visible=false;m.userData.de=o;m.userData.borrosa=!!material;m.userData.luzActor=1;vecinos.add(m);g.push(m)}return g
  }
  function pon(g,p,cara){
   const b=bosque.base;M.compose(A.set(p.x,p.y-b,p.z),Q.setFromAxisAngle(UP,cara-P.cara),UNO);M.multiply(M2.makeTranslation(-P.x,-(P.y-b),-P.z));
   for(const m of g){const o=m.userData.de;m.visible=o.visible;m.matrixWorld.multiplyMatrices(M,o.matrixWorld);if(m.isSkinnedMesh)m.bindMatrixInverse.copy(o.matrixWorld).invert()}
  }
  // La sombra de cada copia: sin ella se notaría cuál es la de verdad
  const ilus=[],rastro=[],manchas=[],mancha=i=>manchas[i]??=(()=>{const m=new T.Mesh(new T.CircleGeometry(1,20),basic(0x0a0618,{transparent:true,opacity:gfx.shadows?.3:.42,map:glowTex,depthWrite:false}));m.rotation.x=-PI/2;m.scale.setScalar(l.radio*2.3);bosque.grupo.add(m);return m})();
  function otraSombra(){const m=new T.MeshBasicMaterial({color:0xffffff,transparent:true,blending:T.AdditiveBlending,depthWrite:false,fog:false}),q={m,g:copia(m),t:0};rastro.push(q);return q}
  function lanzaCopias(n=3,col=0x9fb4ff,dura=.24){if(CALMA)return;E.rastro={n:mobile?Math.min(2,n):n,t:0,col,dura}}
  function copias(dt){
   const b=PELEA.b,suyas=b.ilusiones.filter(i=>i.de===l);while(ilus.length<suyas.length)ilus.push(copia());
   ilus.forEach((g,i)=>{const s=suyas[i],so=mancha(i);so.visible=!!s;if(s){const h=b.entorno.suelo(s.p.x,s.p.z,s.p.y+.4);so.position.set(s.p.x,h+.04,s.p.z)}if(s)pon(g,s.antes?{x:lerp(s.antes.x,s.p.x,b.alfa),y:lerp(s.antes.y,s.p.y,b.alfa),z:lerp(s.antes.z,s.p.z,b.alfa)}:s.p,s.cara);else for(const m of g)m.visible=false});
   const r=E.rastro;if(r&&r.n>0&&(r.t-=dt)<=0){r.t=.045;r.n--;let q=rastro.find(q=>q.t<=0);if(!q&&rastro.length<3)q=otraSombra();if(q){q.t=q.dura=r.dura;q.p=V.de(P.x,P.y,P.z);q.cara=P.cara;q.m.color.set(r.col)}}
   for(const q of rastro){if(q.t<=0)continue;q.t-=dt;if(q.t<=0){for(const m of q.g)m.visible=false;continue}pon(q.g,q.p,q.cara);q.m.opacity=.38*q.t/q.dura}
  }
  function limpia(){for(const m of manchas)m.visible=false;for(const g of [...ilus,...rastro.map(r=>r.g)])for(const m of g)m.visible=false;for(const r of rastro)r.t=0;for(const e of estela)e.limpia()}
  function quita(){for(let i=0;i<guardados.length;i+=2)guardados[i].quaternion.copy(guardados[i+1]);guardados.length=0;limpia();for(const g of [...ilus,...rastro.map(r=>r.g)])for(const m of g)vecinos.remove(m);for(const m of manchas)m.removeFromParent();manchas.length=0;for(const r of rastro)r.m.dispose();ilus.length=rastro.length=0;sitio.removeFromParent();sombra?.removeFromParent();x.stopEffects?.();x.reset?.();sitio.visible=false}
  // Vuelve a empezar con el mismo cuerpo
  yo.nuevo=n=>{yo.l=l=n;limpia();poseV.cero();Object.assign(E,{flota:l.flota,ang:0,meta:0,vuelta:0,lx:0,lz:0,aplasta:0,cae:0,cayo:0,guardia:0,fase:-1,accion:null,de:null,parte:null,giraY:0,tocado:0,roto:0,pose:'pie',rastro:null,volt:null,recula:null,ater:0});c.accion=null;sitio.visible=true;bosque.grupo.add(sitio);if(sombra)bosque.grupo.add(sombra);if(!rastro.length&&!CALMA)otraSombra()};   // la primera sombra de la carrera, ya hecha: a mitad de pelea daba un tirón
  return yo
 }
 return {crea,HIT}
})();

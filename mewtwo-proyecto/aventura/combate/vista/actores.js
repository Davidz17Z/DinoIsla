// El cuerpo de cada luchador (AnimationStateMachine, AnimationEventController): convierte lo que decide el núcleo en movimiento.
// Hay tres capas: la animación de su especie (la misma que en el resto del juego), el cuerpo entero (salir despedido, dar vueltas, quedar tumbado,
// inclinarse al esquivar) y una capa por huesos que se suma encima: por dónde ha entrado el golpe, la guardia, la mirada y el cansancio.
const ACTORES=(()=>{
 const V=COMBATE.V,{creaEstela,suelta,echa,CALMA}=EFECTOS,vecinos=new T.Group();vecinos.matrixWorldAutoUpdate=false;
 const RANURA={jab:0,cross:0,upper:0,kick:1,tail:2,orb:3,ray:4,wave:5,dash:-1},HIT={jab:.412,cross:.429,upper:.455,kick:.495,tail:.566,orb:.547,ray:.319,wave:.469,dash:.19};
 const sinPelea={hitSphere:()=>false,damage:()=>false,ray:()=>1e9,beamTick(){},ringHit:()=>false,target:()=>null};
 // Cómo llama cada esqueleto a las partes que mueve la capa de encima. Si a una especie le falta una, esa parte no se mueve y ya está
 const PARTES={torso:/^(Torso|Columna|Spine1?|Pecho|Cuerpo)$/i,pecho:/^(Pecho|Spine2|Torso)$/i,cabeza:/^(Cabeza|Head)$/i,brazoI:/^(BrazoI|Brazo_I|Hombro_I|LArm)$/,brazoD:/^(BrazoD|Brazo_D|Hombro_D|RArm)$/,anteI:/^(AnteI|CodoI|Codo_I|LForeArm|AntebrazoI)$/,anteD:/^(AnteD|CodoD|Codo_D|RForeArm|AntebrazoD)$/};
 const suave=(a,b,k,dt)=>a+(b-a)*(1-Math.exp(-k*dt)),onda=u=>u*u*(3-2*u),ang=a=>Math.atan2(Math.sin(a),Math.cos(a));
 const Q=new T.Quaternion(),Q2=new T.Quaternion(),Q3=new T.Quaternion(),EJE=vec(),C=vec(),A=vec(),M=new T.Matrix4(),M2=new T.Matrix4(),W=vec(),UNO=vec(1,1,1);

 function crea(l){
  const ficha=l.ficha,id=l.especie,forma=l.forma??Object.keys(DATOS.pokemon[id].formas||{})[0]??null,sitio=new T.Group(),inclina=new T.Group(),c=cuerpoNuevo();sitio.add(inclina);
  const x=creaPersonaje(id,forma,{dueño:'rival',alPaso(){yo.pisa?.()},fuego:id==='charmander'?{pos:()=>sitio.position.clone(),fwd:()=>c.adelante,aim:()=>null,melee(){},ataque:k=>ficha.ataques[k],voice(){},loop:'fire2',shake:0,light:{position:vec(),intensity:0},foe:sinPelea}:undefined});
  x.setForma(forma);inclina.add(x.raiz);x.raiz.visible=true;bosque.grupo.add(sitio);if(!vecinos.parent)scene.add(vecinos);
  const mallas=[],huesos={};x.raiz.traverse(o=>{if(o.isMesh&&o.visible&&o.geometry.index?.count>150)mallas.push(o);if(o.isBone||o.isObject3D){const n=(o.name||'').replace(/_\d+$/,'');for(const p in PARTES)if(!huesos[p]&&PARTES[p].test(n))huesos[p]=o}});if(huesos.pecho===huesos.torso)delete huesos.pecho;
  let sombra=null;if(!gfx.shadows){sombra=new T.Mesh(new T.CircleGeometry(1,20),basic(0x0a0618,{transparent:true,opacity:.42,map:glowTex,depthWrite:false}));sombra.rotation.x=-PI/2;sombra.scale.setScalar(l.radio*2.3);bosque.grupo.add(sombra)}
  const E={flota:l.flota,ang:0,meta:0,ex:1,ez:0,vuelta:0,lado:0,lx:0,lz:0,aplasta:0,cae:0,guardia:0,mira:0,miraP:0,p0:0,pf:0,fase:-1,accion:null,golpe:null,parte:null,copias:[],espera:0,giraY:0,tocado:0,roto:0},P={x:l.p.x,y:l.p.y,z:l.p.z,cara:l.cara};
  const estela=[creaEstela(),creaEstela()],guardados=[];
  const yo={l,x,sitio,inclina,c,E,P,mallas,huesos,muestra,punto,centro,suelta:quita,lanzaCopias,limpia,get accion(){return E.accion}};

  // Punto del cuerpo (mano, boca, pecho…) en el mapa
  let puntos=null;
  function punto(n){const f=puntos?.[n];if(!f)return centro();const p=f();return V.de(p.x,p.y+bosque.base,p.z)}
  function centro(){return V.de(P.x,P.y+l.pecho,P.z)}

  // ---- qué parte de la animación toca según la fase del movimiento ----
  function acciona(dt){
   const a=l.accion;
   if(!a){if(E.accion){E.pf+=dt*4;E.accion.p=Math.min(1,E.accion.p+dt*4);if(E.accion.p>=1)E.accion=null}E.fase=-1;E.parte=null;return}
   if(E.de!==a){   // empieza uno nuevo
    E.de=a;E.fase=-1;const id=a.mov.anim,i=RANURA[id];E.accion={i,btn:i,id,p:0,hit:HIT[id],c:0,dur:a.mov.tiempos.reduce((s,t)=>s+t,0),age:0,propio:false};E.parte=null;x.attack(id,E.accion,(t,q,p=1)=>{if(Math.random()<p*.7)x.playVoice(t,q)})
   }
   const e=E.accion;if(!e)return;const h=e.hit,m=a.mov,T0=m.tiempos[0],T1=m.tiempos[1],u=clamp(a.t/Math.max(.01,a.dura));if(E.fase!==a.fase){E.fase=a.fase;E.p0=e.p}e.age+=dt;e.c=a.carga||0;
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
   if(a.fase===2&&m.forma==='golpe'&&a.punta){let d=1e9;for(const n of ['manoD','manoI','pieD','pieI'])if(puntos?.[n]){const q=V.dist(punto(n),a.punta);if(q<d){d=q;E.parte=n}}}
  }

  // ---- el cuerpo entero ----
  const suelo=()=>PELEA.b.entorno.suelo(P.x,P.z,P.y+.4);
  function tumba(dt){
   const p=l.pose,g=l.golpeDir;
   if(p==='volando'){
    if(E.pose!=='volando'){const h=Math.hypot(l.v.x,l.v.z);let dx=g?.x??0,dz=g?.z??1;if(h>.6){dx=l.v.x/h;dz=l.v.z/h}E.ex=dz;E.ez=-dx;E.meta=1.42;E.vuelta=!CALMA&&(g?.fuerza>9||Math.hypot(h,l.v.y)>9.5)?1:0}
    const q=E.vuelta?Math.min(TAU+1.45,E.meta+dt*8.4):1.42;if(E.vuelta)E.meta=q;E.ang=E.vuelta?suave(E.ang,E.meta,16,dt):suave(E.ang,1.42,9,dt)
   }else if(p==='suelo'||p==='ko'){if(E.pose==='pie'||E.pose==='tocado'||E.pose==='roto'){E.ex=g?g.z:Math.cos(l.cara+PI);E.ez=g?-g.x:-Math.sin(l.cara+PI)}
    const v=Math.max(0,Math.round((E.ang-PI/2)/TAU)),m=PI/2+v*TAU;E.ang=suave(E.ang,m,p==='ko'?5.5:15,dt)}
   else if(E.ang){const v=Math.round(E.ang/TAU)*TAU;E.ang=suave(E.ang,E.ang>PI?v:0,p==='levanta'?7.5:12,dt);if(Math.abs(E.ang-v)<.02)E.ang=0}
   E.pose=p;
   // al esquivar se echa hacia ese lado; al correr y frenar, el peso va detrás
   const q=l.esquiva,k=q?Math.sin(PI*clamp(q.t/.42))*.5:0;E.lx=suave(E.lx,q?q.x*k:0,18,dt);E.lz=suave(E.lz,q?q.z*k:0,18,dt);
   inclina.position.set(0,0,0);inclina.quaternion.identity();
   const h=l.alto*.46;
   if(E.ang){Q.setFromAxisAngle(EJE.set(E.ex,0,E.ez).normalize(),E.ang);C.set(0,h,0);A.copy(C).applyQuaternion(Q);inclina.position.add(C).sub(A);inclina.quaternion.copy(Q);if(p!=='volando'||l.p.y-suelo()<h)inclina.position.y-=(h-l.radio*.62)*Math.abs(Math.sin(E.ang))*(p==='volando'?clamp(1-(l.p.y-suelo())/h):1)}
   const li=Math.hypot(E.lx,E.lz);if(li>.005){Q.setFromAxisAngle(EJE.set(E.lz/li,0,-E.lx/li),li*.95);inclina.quaternion.premultiply(Q);if(q&&l.suelo&&!l.flota)inclina.position.y+=.13*l.alto*Math.sin(PI*clamp(q.t/.42))*(q.t>.05?1:0)}
   const a=l.accion;if(a?.mov.vueltas&&a.fase>=1&&a.fase<3)E.giraY+=dt*(a.fase===2?24:9);else if(E.giraY){E.giraY%=TAU;E.giraY=suave(E.giraY,E.giraY>PI?TAU:0,14,dt);if(E.giraY<.03||E.giraY>TAU-.03)E.giraY=0}
   if(E.giraY){Q.setFromAxisAngle(UP,E.giraY);inclina.quaternion.multiply(Q)}
   E.aplasta=suave(E.aplasta,0,11,dt);const s=E.aplasta;inclina.scale.set(1+s*.5,1-s,1+s*.5)
  }

  // ---- la capa por huesos ----
  // Gira un hueso alrededor de un eje del cuerpo (x izquierda, y arriba, z delante), sea cual sea su postura de partida
  function gira(o,ex,ey,ez,a){
   if(!o||Math.abs(a)<.002)return;Q.identity();for(let p=o.parent;p&&p!==x.raiz;p=p.parent)Q.premultiply(p.quaternion);
   Q2.setFromAxisAngle(EJE.set(ex,ey,ez).normalize(),a);Q3.copy(Q).invert().multiply(Q2).multiply(Q);o.quaternion.premultiply(Q3)
  }
  function encima(dt){
   const H=huesos,g=l.golpeDir,b=PELEA.b,t=c.tiempo,anda=clamp(c.rapidez/2);
   for(const k in H){const o=H[k];guardados.push(o,o.quaternion.clone())}
   // por dónde ha entrado el golpe: el pecho cede, la cabeza llega después y se pasa un poco
   if(g){const s=b.t-g.t;if(s<.7){const f=({leve:.24,media:.46,fuerte:.72}[g.clase]||.3)*(CALMA?.5:1),r=l.cara,lx=g.x*Math.cos(r)-g.z*Math.sin(r),lz=g.x*Math.sin(r)+g.z*Math.cos(r),en=s=>s<=0?0:Math.min(1,s/.045)*Math.exp(-s*6.2)*Math.cos(s*11);
     gira(H.torso,lz,0,-lx,f*en(s)*.75);gira(H.pecho,lz,0,-lx,f*en(s)*.5);gira(H.cabeza,lz,0,-lx,f*en(s-.035)*1.15);gira(H.torso,0,1,0,-lx*f*en(s)*.7);gira(H.brazoI,lz,0,-lx,-f*en(s-.02)*1.1);gira(H.brazoD,lz,0,-lx,-f*en(s-.02)*1.1)}else l.golpeDir=null}
   // guardia: brazos delante, barbilla abajo. Al parar un golpe cede y vuelve
   E.guardia=suave(E.guardia,l.guardia?1:0,l.guardia?22:12,dt);const G=E.guardia*(1-.22*E.tocado);if(G>.01){for(const [n,s] of [['I',1],['D',-1]]){gira(H['brazo'+n],1,0,0,-.95*G);gira(H['brazo'+n],0,1,0,-.38*s*G);gira(H['ante'+n],1,0,0,-1.15*G);gira(H['ante'+n],0,1,0,-.4*s*G)}gira(H.torso,1,0,0,.16*G);gira(H.cabeza,1,0,0,.12*G)}
   E.tocado=suave(E.tocado,0,8,dt);
   // cansancio: se encorva y respira fuerte. Sin aliento, los brazos cuelgan
   const f=l.cansado,re=l.respirando,al=.5+.5*Math.sin(t*(3.4+4.5*f));if(!l.ko&&(f>.12||re>.05)&&!l.accion){const k=(f-.1)*(1-.7*G);gira(H.torso,1,0,0,.3*k+.1*al*(k+re*.7));gira(H.cabeza,1,0,0,.26*k-.14*al*(k+re))}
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
   c.impactoAterrizaje=0;if(E.cayo){c.impactoAterrizaje=E.cayo;E.cae=clamp(E.cayo/6,.35,1);E.cayo=0}E.cae=Math.max(0,E.cae-d*4.2);c.aterrizaje=.8*E.cae;c.velocidadVertical=pie?l.v.y:0;
   c.prepara=suave(c.prepara,l.pose==='levanta'?.8:0,10,d);
   const cad=x.cadence?x.cadence(c.rapidez,c.giro):6;c.cadencia=cad;if(!aire||l.flota)c.fasePaso+=d*cad;
   const ob=l.orden.apunta,ac=l.accion;let inc=0,bajo=0;c.objetivo=null;if(ac&&ob){const dy=ob.y-(P.y+l.pecho),dp=Math.max(.3,Math.hypot(ob.x-P.x,ob.z-P.z));inc=clamp(Math.atan2(dy,dp),-.9,.9);if(ac.mov.forma==='golpe'&&dp<4){bajo=clamp((l.alto*.55-(ob.y-P.y))/(l.alto*.35));c.objetivo=W.set(ob.x-sitio.position.x,ob.y-sitio.position.y,ob.z-sitio.position.z)}}
   c.inclinacion=suave(c.inclinacion,inc,10,d);c.bajo=suave(c.bajo,bajo,12,d);
   const g=l.golpeDir,s=g?PELEA.b.t-g.t:9;c.aturdido=l.ko?.75:l.pose==='volando'||l.pose==='suelo'?.6:l.pose==='roto'?.5:s<.5?({leve:.3,media:.6,fuerte:1}[g.clase]||.4)*(1-s/.5):0;
   c.carga=suave(c.carga,Math.max(l.respirando*.75,PELEA.b.concentrado===l?.35:0),7,d);c.vozNivel=x.vozNivel();
   acciona(d);c.accion=E.accion;tumba(d);x.animate(c,Math.max(d,1e-4));encima(d);
   sitio.updateMatrixWorld(true);puntos=x.getAttachments();x.updateAttack(d,c);luz.alumbra(x.raiz,P.x,P.y,P.z,dt);
   if(sombra){const h=suelo();sombra.position.set(P.x,h+.04,P.z);sombra.material.opacity=.42*clamp(1-(P.y-h)/4);sombra.visible=!l.ko||E.ang<1}
   // estelas del golpe y del cuerpo lanzado
   const e=ac&&COMBATE.elemento(ac.tipo),pega=ac&&ac.fase===2&&ac.mov.forma==='golpe'&&E.parte;if(pega)estela[0].pon(punto(E.parte),.1+.22*l.radio+.05*(ac.mov.interrumpe||1),e.color,.17);
   if(ac&&ac.fase===2&&ac.mov.forma==='carga')estela[1].pon(centro(),l.radio*1.7,e.color,.3);else if(l.esquiva)estela[1].pon(V.de(P.x,P.y+l.alto*.4,P.z),l.radio*.8,0xdfeaff,.16);else if(l.pose==='volando'&&Math.hypot(rv,l.v.y)>5)estela[1].pon(centro(),l.radio*1.1,0xfff2d8,.24);
   for(const q of estela)q.mueve(dt);
   if(helado&&Math.random()<dt*14)echa('Hielo',V.de(P.x+(Math.random()-.5)*l.radio*2,P.y+Math.random()*l.alto,P.z+(Math.random()-.5)*l.radio*2),V.de(0,.5,0),.6,.25,.2);
   copias(dt)
  }

  // ---- copias: las ilusiones de Doble Equipo (iguales al original) y las sombras que deja una carrera ----
  // Comparten esqueleto con el cuerpo de verdad: no cuestan animación, solo dibujo
  function copia(material){
   const g=[];for(const o of mallas){const m=o.isSkinnedMesh?new T.SkinnedMesh(o.geometry,material||o.material):new T.Mesh(o.geometry,material||o.material);if(o.isSkinnedMesh){m.bind(o.skeleton,o.bindMatrix);m.bindMode='detached'}m.morphTargetInfluences=o.morphTargetInfluences;m.matrixAutoUpdate=m.matrixWorldAutoUpdate=false;m.frustumCulled=false;m.visible=false;m.userData.de=o;m.userData.luzActor=1;vecinos.add(m);g.push(m)}return g
  }
  function pon(g,p,cara){
   const b=bosque.base;M.compose(A.set(p.x,p.y-b,p.z),Q.setFromAxisAngle(UP,cara-P.cara),UNO);M.multiply(M2.makeTranslation(-P.x,-(P.y-b),-P.z));
   for(const m of g){const o=m.userData.de;m.visible=o.visible;m.matrixWorld.multiplyMatrices(M,o.matrixWorld);if(m.isSkinnedMesh)m.bindMatrixInverse.copy(o.matrixWorld).invert()}
  }
  const ilus=[],rastro=[];
  function lanzaCopias(n=3,col=0x9fb4ff,dura=.24){if(CALMA)return;E.rastro={n:mobile?Math.min(2,n):n,t:0,col,dura}}
  function copias(dt){
   const b=PELEA.b,suyas=b.ilusiones.filter(i=>i.de===l);while(ilus.length<suyas.length)ilus.push(copia());
   ilus.forEach((g,i)=>{const s=suyas[i];if(s)pon(g,s.antes?{x:lerp(s.antes.x,s.p.x,b.alfa),y:lerp(s.antes.y,s.p.y,b.alfa),z:lerp(s.antes.z,s.p.z,b.alfa)}:s.p,s.cara);else for(const m of g)m.visible=false});
   const r=E.rastro;if(r&&r.n>0&&(r.t-=dt)<=0){r.t=.045;r.n--;let q=rastro.find(q=>q.t<=0);if(!q&&rastro.length<3){const m=new T.MeshBasicMaterial({color:0xffffff,transparent:true,blending:T.AdditiveBlending,depthWrite:false,fog:false});rastro.push(q={m,g:copia(m),t:0})}if(q){q.t=q.dura=r.dura;q.p=V.de(P.x,P.y,P.z);q.cara=P.cara;q.m.color.set(r.col)}}
   for(const q of rastro){if(q.t<=0)continue;q.t-=dt;if(q.t<=0){for(const m of q.g)m.visible=false;continue}pon(q.g,q.p,q.cara);q.m.opacity=.38*q.t/q.dura}
  }
  function limpia(){for(const g of [...ilus,...rastro.map(r=>r.g)])for(const m of g)m.visible=false;for(const r of rastro)r.t=0;for(const e of estela)e.limpia()}
  function quita(){for(let i=0;i<guardados.length;i+=2)guardados[i].quaternion.copy(guardados[i+1]);guardados.length=0;limpia();for(const g of [...ilus,...rastro.map(r=>r.g)])for(const m of g)vecinos.remove(m);for(const r of rastro)r.m.dispose();ilus.length=rastro.length=0;sitio.removeFromParent();sombra?.removeFromParent();x.stopEffects?.();x.reset?.();sitio.visible=false}
  // Vuelve a empezar con el mismo cuerpo
  yo.nuevo=n=>{yo.l=l=n;limpia();Object.assign(E,{flota:l.flota,ang:0,meta:0,vuelta:0,lx:0,lz:0,aplasta:0,cae:0,cayo:0,guardia:0,fase:-1,accion:null,de:null,parte:null,giraY:0,tocado:0,roto:0,pose:'pie',rastro:null});c.accion=null;sitio.visible=true;bosque.grupo.add(sitio);if(sombra)bosque.grupo.add(sombra)};
  return yo
 }
 return {crea,HIT}
})();

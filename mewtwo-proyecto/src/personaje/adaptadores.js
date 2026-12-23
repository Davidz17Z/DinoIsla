// Charmander y Mewtwo con la interfaz común (paso 1 de la migración; ver INTERFAZ-PERSONAJES.md).
// Mismo comportamiento que antes: las instancias llaman a las mismas funciones (makeRig, createCombat, createCharmander,
// makePyro) con los mismos valores.
//  · La instancia del jugador envuelve las piezas que ya crea heroe.js (hero, fight, dragon, pyro); su posición la pone la
//    simulación (el grupo «player»).
//  · La del rival crea las suyas y coloca su raíz a partir del cuerpo.
// getMesh(): la malla con esqueleto de la instancia (para pruebas y herramientas; no cambiarla desde fuera).
// opciones: {forma, dueño: 'jugador' | 'rival', alPaso(v, k), fuego (dueño del fuego de Charmander), aura}
registraPersonaje('mewtwo',(ficha,opc={})=>{
 const rival=opc.dueño==='rival';
 const planeo=creaPlaneo(ficha.velocidad);
 let rig,combate,mirada,geoClasica,geoBlindada=null,forma=null,bx=0,bz=0;
 if(rival){
  const was=classic;classic=true;
  rig=makeRig(mallaClasica,true);
  rig.neck.scale.setScalar(CABEZA);rig.body.position.y+=CINTURA;rig.neck.position.y+=CUELLO;
  combate=createCombat(rig);classic=was;
  rig.rig.rotation.order='YXZ';scene.add(rig.rig);rig.rig.visible=false;
  mirada=crearParpadeo(rig.geo,mobile);geoClasica=rig.geo
 }else{rig=hero;combate=fight;mirada=actualizarMirada}
 const mundo=b=>()=>b.getWorldPosition(vec());
 const VOZ_ATAQUE=rival?{jab:['hm',.3,.4],cross:['hm',.32,.45],upper:['ha',.4,.75],kick:['ha',.42,.75],tail:['hah',.45,.85],wave:['carga',.35,.6]}
  :{jab:['hm',.3,.45],cross:['hm',.32,.5],upper:['ha',.4,.8],kick:['ha',.42,.8],tail:['hah',.45,.9],dash:['hm',.26,.35]};
 // Golpes bajos (capacidades.golpesBajos): contra un objetivo pequeño cerca, cuerpo.bajo (0..1, ya suavizado por quien lo
 // rellena) inclina el torso, y durante el golpe el brazo o la pierna que golpea se orienta hacia cuerpo.objetivo.
 const ultimo=vec(),v1=vec(),v2=vec(),v3=vec(),q1=new T.Quaternion(),q2=new T.Quaternion(),q3=new T.Quaternion(),Q0=new T.Quaternion();
 function apunta(hueso,punta,objetivo,w){
  hueso.updateWorldMatrix(true,true);
  const o=hueso.getWorldPosition(v1),actual=punta.getWorldPosition(v2).sub(o).normalize(),quiere=v3.copy(objetivo).sub(o).normalize();
  q2.copy(Q0).slerp(q1.setFromUnitVectors(actual,quiere),w);   // giro en el mundo, en parte w
  hueso.parent.getWorldQuaternion(q3);
  hueso.quaternion.premultiply(q3.clone().invert().multiply(q2).multiply(q3))   // local' = padre⁻¹ · giro · padre · local
 }
 function golpeBajo(c,a){
  const k=c.bajo,golpe=a&&a.i>=0&&a.i<3,h=a?.hit||.5,env=golpe?pulse(a.p,h*.25,h*.8,h+.1,h+.32):0;
  rig.body.rotation.x+=k*(.12+.42*env);
  if(env>.001){rig.rig.updateMatrixWorld(true);
   if(a.i===0){const j=a.id==='cross'?1:0;apunta(rig.parts[j].arm,rig.parts[j].hand,ultimo,k*env)}
   else if(a.i===1)apunta(rig.parts[1].thigh,rig.parts[1].foot,ultimo,.85*k*env)}
  rig.rig.updateMatrixWorld(true)
 }
 const yo={
  id:'mewtwo',raiz:rig.rig,getMesh:()=>rig.obj,
  get forma(){return forma},
  // Cambia entre clásico y blindado. La geometría blindada se comparte (no cambia); el esqueleto es de cada instancia.
  setForma(f){
   const cl=f==='clasico';if(forma===f)return;forma=f;
   if(!cl&&!formGeo[0]){const o=originalHero();formGeo[0]=o.geo;o.obj.material.dispose();o.obj.skeleton.dispose()}
   if(rival){
    if(!cl&&!geoBlindada)geoBlindada=formGeo[0];
    rig.obj.geometry=cl?geoClasica:geoBlindada;
    rig.rig.scale.setScalar(metersFor(rig.obj.geometry,FICHA('mewtwo',f).altura));rig.rig.updateMatrixWorld(true);
    const was=classic;classic=cl;rig.rig.userData.matchTail?.();classic=was
   }else hero.geo=hero.obj.geometry=formGeo[+cl]
  },
  escala:()=>metersFor(rig.geo,FICHA('mewtwo',forma).altura),
  ajusta(){const was=classic;classic=forma==='clasico';rig.rig.userData.matchTail?.();classic=was},
  entra(){opc.aura?.prepare()},
  aterriza(){
   const s=efectosJugador().sonidos;
   if(forma==='clasico')play(s.caida,.94);else{play(s.caida,1,.82);play(s.paso,.55,.9)}
  },
  cadence:pace=>(6.15+1.68*pace)*ramp(pace,.01,.62),
  animate(c,dt){
   const a=c.accion;
   if(rival){
    const fwdSpeed=c.vel.x*c.adelante.x+c.vel.z*c.adelante.z,side=c.vel.x*c.adelante.z-c.vel.z*c.adelante.x;
    bx=lerp(bx,clamp(fwdSpeed*.032,-.12,.2),1-Math.exp(-dt*6));bz=lerp(bz,clamp(-c.giro*Math.min(1,c.rapidez/4)*.06+side*.02,-.3,.3),1-Math.exp(-dt*6));
    rig.rig.position.copy(c.pos);rig.rig.rotation.set(bx,c.cara,bz)
   }
   rig.pose(c.tiempo,c.fasePaso,c.correr,c.vuelo,c.velocidadVertical,c.aterrizaje,a?.id,a?.p,a?.c,c.viraje,{dt,vel:c.vel,pace:c.rapidez,cadence:c.cadencia,face:c.cara,yawRate:c.giro,aim:false,planeo:planeo.paso(c,dt)});
   const was=classic;classic=forma==='clasico';combate.animate(a,dt,c.tiempo,c.correr,c.vuelo,c.inclinacion);classic=was;
   if(c.objetivo)ultimo.copy(c.objetivo);
   if(c.bajo>.001)golpeBajo(c,a);   // si el objetivo desaparece, la pose vuelve poco a poco con el último punto
   if(c.aturdido>0){rig.body.rotation.x-=.35*c.aturdido;rig.neck.rotation.x-=.25*c.aturdido;rig.rig.updateMatrixWorld(true)}
   if(opc.aura)opc.aura.pose(c.carga,c.tiempo);
   mirada(c.tiempo,dt,a,forma==='clasico')
  },
  // Voz al empezar un ataque: [tipo, volumen, probabilidad]. decir() lo da quien controla al actor (probabilidad, espaciado
  // y salida de sonido) y acaba llamando a playVoice.
  attack(ranura,a,decir){const v=VOZ_ATAQUE[ranura];if(v&&decir)decir(...v)},
  // tipo: hm, ha, hah, grito, carga o dolor. salida: nodo de audio con el paneo del rival; sin salida suena como el jugador.
  playVoice(tipo,vol=.5,salida){
   if(tipo==='dolor')return mewVoz('hm',.4,.65);
   if(!salida)return mewVoz(tipo,vol);
   const buf=mewVoiceSample(tipo),rate=(forma==='clasico'?.9:.8)+.05*Math.random();
   for(const [r,g] of [[rate,vol],[rate*.5,vol*.25]]){const o=audio.createBufferSource(),gn=audio.createGain();o.buffer=buf;o.playbackRate.value=r;gn.gain.value=g;o.connect(gn);gn.connect(salida);o.start()}
  },
  avisa(evento,d){
   if(evento==='cargaInicio')mewVoz('carga',.34);
   else if(evento==='energiaLlena')mewVoz('hah',.4);
   else if(evento==='suelta')d.ranura==='orb'?mewVoz(d.carga>.6?'grito':'hah',.42+.12*d.carga):mewVoz('grito',d.ranura==='ray'?.36:.52)
  },
  updateAttack(dt,c){opc.aura?.update(dt,c.carga,c.tiempo,c.pos)},
  getContact(ranura,a){return a&&a.i>=0&&a.i<3?[{punto:combate.contact(a),radio:.12,parte:a.i===1?'pie':a.i===2?'cola':'mano'}]:[]},
  getAttachments:()=>({pecho:mundo(rig.body),cabeza:mundo(rig.neck),manoD:mundo(rig.paw[0]),manoI:mundo(rig.paw[1]),pieD:mundo(rig.ankle[0]),pieI:mundo(rig.ankle[1])}),
  reset(){combate.reset();planeo.reset();opc.aura?.reset()},
  dispose(){if(rival){scene.remove(rig.rig);rig.obj.material.dispose();rig.obj.skeleton.dispose();if(rig.obj.geometry===geoClasica)geoClasica.dispose()}}
 };
 yo.setForma(opc.forma||'clasico');
 return yo
});

registraPersonaje('charmander',(ficha,opc={})=>{
 const rival=opc.dueño==='rival';
 let d,raiz,fuego,otraVoz=0;
 if(rival){
  d=createCharmander(T,mallaCharmander,salamanderSkin);d.rig.scale.setScalar(metersFor(d.geo,ficha.altura));
  raiz=new T.Group();raiz.rotation.order='YXZ';raiz.add(d.rig);scene.add(raiz);raiz.visible=false;
  fuego=makePyro(d,opc.fuego)
 }else{d=dragon;raiz=dragon.rig;fuego=pyro}
 return {
  efectosPropios:true,sabe:['llamas'],id:'charmander',raiz,getMesh:()=>d.obj,
  vozNivel:()=>rival?0:voz.level(),
  entra(){voz.say(['saludo1','saludo3'],{prio:3,vol:.55,delay:.12})},sale(){voz.stop(.1)},
  aterriza(){if(!mundo.abierto)play(efectosJugador().sonidos.caida,.75,.82)},
  saludo:{nombre:'Saludo',ayuda:'Saluda mientras estás quieto.',duracion:2.54,curva:.6,
   icono:'<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><path d="M8 14Q12 20 16 14M8 9v1m8-1v1"/></svg>',
   hace(){voz.say(['saludo1','saludo2','saludo3'],{prio:3,vol:.7});tone(514,758,.116,.061);tone(752,984,.179,.051,'sine',.124)}},
  cadence:(pace,giro)=>d.cadence(pace,giro),
  animate(c,dt){
   if(rival){raiz.position.copy(c.pos);raiz.rotation.set(c.aturdido>0?-.3*c.aturdido:0,c.cara,0)}
   d.animate(c.tiempo,c.fasePaso,c.correr,c.vuelo,c.aterrizaje,c.accion,c.viraje,dt,c.inclinacion,c.saludo,{charge:c.carga,yawRate:c.giro,pace:c.rapidez,step:opc.alPaso,voice:c.vozNivel,vy:c.velocidadVertical})
  },
  // Voz y siseo al empezar un ataque (el jugador usa su voz con prioridades; el rival, voces sueltas con paneo).
  attack(ranura,a,decir){
   if(!rival){if(a.i>=3&&a.propio){hiss(.312,622,1911,.13);tone(132,292,.22,.054)}return voz.ataque(ranura,a)}
   if(a.i>=3){if(a.propio){hiss(.312,622,1911,.1);tone(132,292,.22,.04)}if(a.i===4)decir(['ataque'],.55);else if(a.i===5)decir(['curioso','jugueton'],.5,.8)}
   else{const v={jab:['hm',.3,.4],cross:['hm',.32,.45],upper:['ha',.4,.75],kick:['ha',.42,.75],tail:['hah',.45,.85]}[ranura];if(v)decir(...v)}
  },
  // tipo: hm, ha, hah, grito, carga, dolor o una lista de clips de la voz de Charmander.
  playVoice(tipo,vol=.5,salida){
   if(tipo==='dolor')return voz.say(['corto3','fuerte'],{prio:1,chance:.55,vol:.6});
   const n=Array.isArray(tipo)?tipo:{hm:['corto1','corto2','corto3'],ha:['corto3','fuerte'],hah:['fuerte'],grito:['ataque','fuerte'],carga:['carga']}[tipo]||['corto1'];
   if(salida)voz.free(n,{vol,chance:1,out:salida,rate:.97});else voz.say(n,{prio:1,vol})
  },
  avisa(evento){
   if(evento==='cargaInicio'){otraVoz=simTime+3.4;voz.say('carga',{prio:2,vol:.66,tag:'carga'})}
   else if(evento==='cargando'&&simTime>otraVoz&&!voz.busy()){otraVoz=simTime+4.6;voz.say(['curioso','suspiro','jugueton'],{prio:2,chance:.6,vol:.55})}
   else if(evento==='cargaFin'&&voz.current()?.tag==='carga')voz.stop(.25);
   else if(evento==='reposo')voz.say(['jugueton','suspiro','curioso'],{prio:0,chance:.3,vol:.4,rest:9})
  },
  // brasas, lanzallamas y Giro Fuego del ataque en curso; si el ataque no es de llamas, lo dibujan los efectos comunes
  updateAttack(dt,c){fuego.update(dt,c.accion&&!c.accion.propio?null:c.accion,c.carga)},
  stopEffects(){fuego.reset()},
  getContact(ranura,a){return a&&a.i>=0&&a.i<3?[{punto:d.contact(a),radio:.1,parte:a.i===2?'cola':a.i===1?'cabeza':a.id==='upper'?'boca':'mano'}]:[]},
  getAttachments:()=>({boca:()=>d.mouth(),disparo:()=>d.mouth(),cola:()=>d.fire(),pieD:()=>d.feet()[0],pieI:()=>d.feet()[1]}),
  reset(){d.reset();fuego.reset()},
  dispose(){if(rival){fuego.reset();scene.remove(raiz)}}
 }
},{clase:'fire-mode',
 insignia:'<path fill="#fa5421" d="M33 2C34 17 17 20 21 34Q13 32 12 22C1 43 16 61 32 61C58 61 63 35 45 19Q46 31 41 32C44 16 39 9 33 2Z"/><path fill="#ffad32" d="M32 22C28 33 12 42 23 55C29 63 45 58 46 47Q47 39 40 32L38 41Q33 37 32 22Z"/><path fill="#fff0a4" d="M31 42Q17 59 33 60Q44 58 37 47L35 52Z"/>',
 iconos:['M4 24Q6 11 16 5Q8 16 4 24M10 26Q13 12 24 4Q14 17 10 26M17 26Q20 16 27 11L17 26','','','M13 27C1 23 5 14 9 10Q8 15 12 15Q11 9 17 2Q16 10 22 13L23 8Q31 26 17 27Q22 22 16 15Q10 22 13 27','M3 21Q10 8 20 6L16 11Q27 9 28 15Q22 13 19 19L22 20Q12 26 3 21ZM4 21L16 15','M5 11Q6 3 18 5Q26 6 26 14Q24 24 13 22Q5 19 11 13Q17 9 20 14Q17 12 15 16M3 16Q5 29 22 25L27 20']
});

// Instancias del jugador: envuelven las piezas de heroe.js. El selector cambia de forma con setForma.
const actoresJugador={charmander:creaPersonaje('charmander',null,{dueño:'jugador',alPaso:pasoJugador}),mewtwo:creaPersonaje('mewtwo','clasico',{dueño:'jugador',aura})};
// Los demás se construyen cuando se eligen por primera vez.
const actorJugador=()=>actoresJugador[idJugador()]??(actoresJugador[idJugador()]=creaPersonaje(idJugador(),seleccion.forma,{dueño:'jugador',alPaso:pasoJugador}));
const cuerpoJugador=cuerpoNuevo();

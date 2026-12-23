// Quién vive en el mundo: los personajes y objetos del guion (guion.txt). Aquí se colocan, se mueven y chocan; lo que dicen está en dialogo.js.
const GUION=leeGuion(/*GUION*/__GUION__/*FIN-GUION*/,Object.keys(DATOS.pokemon));
// ¿Se cumple «si nota», «si no nota» o «si nota = valor»? Las notas se guardan con la partida.
const cumple=si=>{if(!si)return true;const v=partida.recuerda(si.clave);return (si.valor===null?!!v:String(v)===si.valor)!==si.no};
const gente=(()=>{
 const CREA=55,VE=62;   // metros: a menos de CREA se prepara su modelo; a más de VE no se dibuja
 const anguloDe=(a,b)=>Math.atan2(Math.sin(a-b),Math.cos(a-b)),madera=new T.MeshLambertMaterial({color:0x7a5a3a}),tabla=new T.MeshLambertMaterial({color:0xa98256}),roca=new T.MeshLambertMaterial({color:0x8b8f88,flatShading:true});
 const caja=(m,x,y,z,ancho,alto,fondo)=>{const o=new T.Mesh(new T.BoxGeometry(ancho,alto,fondo),m);o.position.set(x,y,z);o.castShadow=o.receiveShadow=true;return o};
 function objeto(aspecto){
  const g=new T.Group();
  if(aspecto==='cartel'){g.add(caja(madera,-.3,.42,0,.07,.94,.07),caja(madera,.3,.42,0,.07,.94,.07),caja(tabla,0,.66,.045,.86,.44,.045));g.rotation.z=.02}
  else if(aspecto==='piedra'){
   const geo=new T.IcosahedronGeometry(.36,1),p=geo.attributes.position;   // las esquinas repetidas se mueven igual: no se abre
   for(let i=0;i<p.count;i++){const x=p.getX(i),y=p.getY(i),z=p.getZ(i),k=1+.13*Math.sin(x*11+z*7)+.09*Math.sin(y*13-x*5);p.setXYZ(i,x*k*1.15,y*k*1.25,z*k)}
   geo.computeVertexNormals();const o=new T.Mesh(geo,roca);o.position.y=.24;o.castShadow=o.receiveShadow=true;g.add(o)
  }
  return g
 }
 const sinPelea={hitSphere:()=>false,damage:()=>false,ray:()=>1e9,beamTick(){},ringHit:()=>false,target:()=>null};
 function crea(v){
  const id=v.d.pokemon,forma=v.d.forma??Object.keys(DATOS.pokemon[id].formas||{})[0]??null;
  // Va como el rival (con su propio esqueleto), pero colgado de «sitio»: así pisa el suelo a la altura que tenga el bosque ahí
  const x=v.actor=creaPersonaje(id,forma,{dueño:'rival',alPaso(){},fuego:id==='charmander'?{pos:()=>v.sitio.position.clone().setY(v.y-bosque.base),fwd:()=>v.cuerpo.adelante,aim:()=>null,melee(){},ataque:k=>v.ficha.ataques[k],voice(){},loop:'fire2',shake:0,light:{position:vec(),intensity:0},foe:sinPelea}:undefined});
  x.setForma(forma);v.sitio.add(x.raiz);x.raiz.visible=true;
  if(!gfx.shadows){const o=new T.Mesh(new T.CircleGeometry(1,20),basic(0x0a0618,{transparent:true,opacity:.4,map:glowTex,depthWrite:false}));o.rotation.x=-PI/2;o.position.y=.025;o.scale.setScalar(v.radio*2.1);v.sitio.add(o)}
  anima(v,1/60)
 }
 const lista=GUION.gente.map(d=>{
  const ficha=d.pokemon?FICHA(d.pokemon,d.forma??undefined):null,cap=ficha?.capacidades,y=Math.max(terreno.suelo(d.x,d.z,1e9,!!cap?.levita),-.05),cara=d.mira??Math.atan2(-d.x,-d.z);
  const alto=ficha?ficha.altura:d.aspecto==='cartel'?.9:d.aspecto==='piedra'?.65:.5,radio=ficha?ficha.cuerpo.radio:d.aspecto==='cartel'?.36:d.aspecto==='piedra'?.4:.1;
  const v={d,nombre:d.nombre,x:d.x,z:d.z,y,ficha,alto,radio,flota:cap?.levita?flotaDe(cap):0,cara,casa:cara,giro:0,lejos:1e9,esta:false,talla:0,espera:0,pendiente:0,actor:null,cuerpo:null,voz:0,sitio:new T.Group(),
   choca:{x:d.x,z:d.z,r:-9,tope:y+alto}};   // r negativo: mientras no está, no estorba
  v.sitio.position.set(d.x,y,d.z);v.sitio.visible=false;bosque.grupo.add(v.sitio);
  terreno.solido(Object.assign(v.choca,{r:radio}));v.choca.r=-9;
  if(ficha){v.cuerpo=cuerpoNuevo();v.cuerpo.vuelo=cap.levita?1:0}else{const o=objeto(d.aspecto);o.rotation.y=cara;v.sitio.add(o)}
  return v
 });
 function anima(v,dt){
  const c=v.cuerpo,x=v.actor,cad=x.cadence?.(0,v.giro)??0;
  c.tiempo=simTime;c.pos.set(0,v.flota+(v.flota?.03*Math.sin(simTime*1.3+v.x):0),0);c.cara=v.cara;c.adelante.set(Math.sin(v.cara),0,Math.cos(v.cara));c.giro=v.giro;c.viraje=clamp(v.giro*.112,-1,1);
  c.fasePaso+=dt*cad;c.cadencia=cad;c.vozNivel=v.voz;c.enSuelo=true;
  x.animate(c,dt);x.updateAttack(dt,c)
 }
 // «habla»: con quién se está hablando ahora (o null)
 function actualiza(dt,habla){
  let creado=false;
  for(const v of lista){
   const dx=pos.x-v.x,dz=pos.z-v.z,toca=cumple(v.d.aparece);v.lejos=Math.hypot(dx,dz);
   if(toca!==v.esta){v.esta=toca;v.choca.r=toca?v.radio:-9}
   v.talla=v.lejos>VE?+toca:clamp(v.talla+(toca?dt:-dt)*2.6);
   if(v.ficha&&!v.actor&&toca&&v.lejos<CREA&&!creado){crea(v);renderer.compile(v.sitio,cam,scene);creado=true}
   const se=v.talla>0&&v.lejos<VE&&(!v.ficha||!!v.actor);
   if(se!==v.sitio.visible){v.sitio.visible=se;if(!se)v.actor?.stopEffects()}
   if(!se)continue;
   v.sitio.scale.setScalar(Math.max(.001,v.talla*v.talla*(3-2*v.talla)));
   if(!v.actor)continue;
   // Mira a quien le habla y a quien se le acerca; cuando se va, vuelve a como estaba
   const cerca=habla===v||v.lejos<3.4+v.radio&&pos.y<3;v.espera=cerca?2.5:Math.max(0,v.espera-dt);
   const falta=anguloDe(v.espera>0&&(cerca||v.lejos<9)?Math.atan2(dx,dz):v.casa,v.cara),holgura=habla===v?.04:.4;
   v.gira=Math.abs(falta)>holgura||v.gira&&Math.abs(falta)>.04;
   const quiere=v.gira?clamp(falta*5,-3.4,3.4):0;v.giro+=clamp(quiere-v.giro,-14*dt,14*dt);v.cara+=Math.abs(v.giro*dt)>Math.abs(falta)&&v.giro*falta>0?falta:v.giro*dt;
   v.pendiente+=dt;if(v.lejos>32&&v.pendiente<.075||v.lejos>16&&v.pendiente<.03)continue;   // de lejos no hace falta moverlo en cada cuadro
   anima(v,Math.min(v.pendiente,.1));v.pendiente=0
  }
 }
 for(const v of lista){v.lejos=Math.hypot(pos.x-v.x,pos.z-v.z);if(cumple(v.d.aparece)){v.talla=1;if(v.ficha&&v.lejos<CREA)crea(v)}}   // los de cerca, durante la carga
 return {lista,actualiza,busca:nombre=>lista.find(v=>v.nombre===nombre)}
})();

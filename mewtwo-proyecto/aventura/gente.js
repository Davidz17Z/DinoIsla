// Quién vive en el mundo: los personajes y objetos del guion (guion.txt). Aquí se colocan, se mueven y chocan; lo que dicen está en dialogo.js.
const GUION=leeGuion(/*GUION*/__GUION__/*FIN-GUION*/,Object.keys(DATOS.pokemon));
// ¿Se cumple «si nota», «si no nota» o «si nota = valor»? Las notas se guardan con la partida.
const cumple=si=>{if(!si)return true;const v=partida.recuerda(si.clave);return (si.valor===null?!!v:String(v)===si.valor)!==si.no};
// Triángulos de una malla juntando los vértices que caen en la misma celda. Usa los mismos vértices: solo cambia qué triángulos se dibujan.
// «partes»: celdas a lo alto del cuerpo. Los colores y las dos caras de una tela no se mezclan.
function juntaVertices(pos,nor,col,indice,partes){
 const n=pos.length/3,min=[1e9,1e9,1e9],max=[-1e9,-1e9,-1e9];for(let i=0;i<n*3;i++){const v=pos[i],k=i%3;if(v<min[k])min[k]=v;if(v>max[k])max[k]=v}
 const lado=Math.max(max[0]-min[0],max[1]-min[1],max[2]-min[2])/partes,vistos=new Map(),es=new Uint32Array(n),q=v=>Math.min(511,Math.floor(v/lado)),pc=col?col.length/n:0;
 for(let i=0;i<n;i++){
  const a=i*3;let k=q(pos[a]-min[0])+512*(q(pos[a+1]-min[1])+512*q(pos[a+2]-min[2]));
  if(nor)k=k*8+(nor[a]>0?1:0)+(nor[a+1]>0?2:0)+(nor[a+2]>0?4:0);
  if(col){const c=i*pc,t=v=>Math.max(0,Math.min(3,Math.floor(Math.sqrt(Math.max(0,v))*3.99)));k=k*64+t(col[c])+4*t(col[c+1])+16*t(col[c+2])}
  const ya=vistos.get(k);if(ya===undefined){vistos.set(k,i);es[i]=i}else es[i]=ya
 }
 const sale=[],total=indice?indice.length:n;
 for(let i=0;i<total;i+=3){const a=es[indice?indice[i]:i],b=es[indice?indice[i+1]:i+1],c=es[indice?indice[i+2]:i+2];if(a!==b&&b!==c&&a!==c)sale.push(a,b,c)}
 return sale
}
const gente=(()=>{
 const CREA=55,VE=62;   // metros: a menos de CREA se prepara su modelo; a más de VE no se dibuja
 const anguloDe=(a,b)=>Math.atan2(Math.sin(a-b),Math.cos(a-b)),madera=new T.MeshLambertMaterial({color:0x7a5a3a}),tabla=new T.MeshLambertMaterial({color:0xa98256}),roca=new T.MeshLambertMaterial({color:0x8b8f88,flatShading:true});
 const caja=(m,x,y,z,ancho,alto,fondo)=>{const o=new T.Mesh(new T.BoxGeometry(ancho,alto,fondo),m);o.position.set(x,y,z);o.castShadow=o.receiveShadow=true;return o};
 function objeto(aspecto){
  const g=new T.Group();
  if(aspecto==='cartel'){g.add(caja(madera,-.3,.42,0,.07,.94,.07),caja(madera,.3,.42,0,.07,.94,.07),caja(tabla,0,.66,.045,.86,.44,.045),...[.78,.68,.58].map((y,i)=>caja(madera,i===2?-.12:0,y,.07,i===2?.38:.62,.028,.01)));g.rotation.z=.02}
  else if(aspecto==='piedra'){
   const geo=new T.IcosahedronGeometry(.36,1),p=geo.attributes.position;   // las esquinas repetidas se mueven igual: no se abre
   for(let i=0;i<p.count;i++){const x=p.getX(i),y=p.getY(i),z=p.getZ(i),k=1+.13*Math.sin(x*11+z*7)+.09*Math.sin(y*13-x*5);p.setXYZ(i,x*k*1.15,y*k*1.25,z*k)}
   geo.computeVertexNormals();const o=new T.Mesh(geo,roca);o.position.y=.24;o.castShadow=o.receiveShadow=true;g.add(o)
  }
  return g
 }
 // De cerca, la malla entera; más lejos, o si el equipo no llega, otras cada vez más ligeras
 const PARTES=[0,110,50,28],HASTA=[3.4,5,11],ligeras=new WeakMap();
 function ligera(geo,k){
  if(!k||geo.groups.length)return geo;
  let l=ligeras.get(geo);if(!l)ligeras.set(geo,l=[]);
  if(!l[k]){
   const lee=n=>{const a=geo.attributes[n];if(!a)return null;const s=a.itemSize,r=new Float32Array(a.count*s);for(let i=0;i<a.count;i++)for(let j=0;j<s;j++)r[i*s+j]=a.getComponent(i,j);return r};
   const g=l[k]=new T.BufferGeometry();for(const n in geo.attributes)g.setAttribute(n,geo.attributes[n]);g.setIndex(juntaVertices(lee('position'),lee('normal'),lee('color'),geo.index?.array,PARTES[k]))
  }
  return l[k]
 }
 function detalle(v,habla){
  const justo=vegetacion.nivel>0,d=(v.lejos-v.radio)*(justo?2.2:1),n=HASTA.findIndex(h=>d<h),k=habla?+justo:n<0?3:Math.max(n,+justo);
  if(k!==v.nivel&&(v.nivel===undefined||k<v.nivel||d>HASTA[k-1]+.3)){v.nivel=k;for(const [m,geo] of v.mallas){m.geometry=ligera(geo,k);if(m.material.side===T.BackSide)m.visible=!k}}   // el contorno, a más de unos pasos, no llega a un píxel
  const sombra=v.lejos<12;if(sombra!==v.sombra){v.sombra=sombra;for(const [m,,da] of v.mallas)m.castShadow=da&&sombra}
  // detrás de la cámara no se dibuja (si está cerca sí, por su sombra)
  const dx=v.x-cam.position.x,dz=v.z-cam.position.z,e=cam.matrixWorld.elements;v.actor.raiz.visible=v.lejos<6||-dx*e[8]-dz*e[10]>-v.alto*1.5
 }
 const sinPelea={hitSphere:()=>false,damage:()=>false,ray:()=>1e9,beamTick(){},ringHit:()=>false,target:()=>null};
 function crea(v){
  const id=v.d.pokemon,forma=v.d.forma??Object.keys(DATOS.pokemon[id].formas||{})[0]??null;
  // Va como el rival (con su propio esqueleto), pero colgado de «sitio»: así pisa el suelo a la altura que tenga el bosque ahí
  const x=v.actor=creaPersonaje(id,forma,{dueño:'rival',alPaso(){},fuego:id==='charmander'?{pos:()=>v.sitio.position.clone().setY(v.y-bosque.base),fwd:()=>v.cuerpo.adelante,aim:()=>null,melee(){},ataque:k=>v.ficha.ataques[k],voice(){},loop:'fire2',shake:0,light:{position:vec(),intensity:0},foe:sinPelea}:undefined});
  x.setForma(forma);v.sitio.add(x.raiz);x.raiz.visible=true;
  v.mallas=[];x.raiz.traverse(o=>{if(o.isMesh&&(o.geometry.index?.count??o.geometry.attributes.position.count)>9000)v.mallas.push([o,o.geometry,o.castShadow])});
  if(!gfx.shadows){const o=new T.Mesh(new T.CircleGeometry(1,20),basic(0x0a0618,{transparent:true,opacity:.4,map:glowTex,depthWrite:false}));o.rotation.x=-PI/2;o.position.y=.025;o.scale.setScalar(v.radio*2.1);v.sitio.add(o)}
  detalle(v,false);anima(v,1/60)
 }
 // El sitio del guion o, si ahí hay una roca, un tronco o agua, el hueco más cercano (el bosque no es igual en PC y en móvil)
 const puestos=[];
 function hueco(x,z,radio,flota){
  const cabe=(x,z)=>(flota||terreno.altura(x,z)>.08)&&terreno.cerca(x,z).every(s=>s.r<=0||terreno.contacto(s,x,z).d>=s.r+radio+.25)&&puestos.every(p=>Math.hypot(p.x-x,p.z-z)>p.r+radio+.3);
  for(let r=0;r<=4;r+=.25)for(let k=0;k<(r?16:1);k++){const a=k/16*TAU,u=x+Math.sin(a)*r,w=z+Math.cos(a)*r;if(cabe(u,w)){puestos.push({x:u,z:w,r:radio});return [u,w]}}
  return [x,z]
 }
 const lista=GUION.gente.map(d=>{
  const ficha=d.pokemon?FICHA(d.pokemon,d.forma??undefined):null,cap=ficha?.capacidades;
  const alto=ficha?ficha.altura:d.aspecto==='cartel'?.9:d.aspecto==='piedra'?.65:.5,radio=ficha?ficha.cuerpo.radio:d.aspecto==='cartel'?.36:d.aspecto==='piedra'?.4:.1;
  const [x,z]=!ficha&&d.aspecto==='nada'?[d.x,d.z]:hueco(d.x,d.z,radio,!!cap?.levita),y=Math.max(terreno.suelo(x,z,1e9,!!cap?.levita),-.05),cara=d.mira??Math.atan2(-x,-z);
  // Algo invisible puesto en un árbol o una roca se alcanza desde fuera
  const dentro=d.aspecto==='nada'&&!ficha?Math.max(0,...terreno.cerca(x,z).map(s=>{const c=terreno.contacto(s,x,z);return s.r>0&&c.d<s.r?s.r+c.d:0})):0;
  const v={d,alcance:Math.max(radio,dentro),nombre:d.nombre,x,z,y,ficha,alto,radio,flota:cap?.levita?flotaDe(cap):0,cara,casa:cara,giro:0,lejos:1e9,esta:false,talla:0,espera:0,pendiente:0,actor:null,cuerpo:null,voz:0,sitio:new T.Group(),
   choca:{x,z,r:-9,tope:y+alto}};   // r negativo: mientras no está, no estorba
  v.sitio.position.set(x,y,z);v.sitio.visible=false;bosque.grupo.add(v.sitio);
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
   detalle(v,habla===v);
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

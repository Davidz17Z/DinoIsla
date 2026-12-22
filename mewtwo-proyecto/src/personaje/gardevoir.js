// Gardevoir. Malla continua con esqueleto glTF, piel, mirada y seis paños articulados.
// Se comparte la geometría inmutable. Cada instancia tiene su pose y su simulación.
const patronesGardevoir=new Map();
function patronGardevoir(modelo){
 const clave=modelo[mobile?'movil':'pc'];
 if(patronesGardevoir.has(clave))return patronesGardevoir.get(clave);
 const u=archivoDe(modelo),fin=20+new DataView(u.buffer,u.byteOffset).getUint32(12,true);
 const g=JSON.parse(new TextDecoder().decode(u.subarray(20,fin))),bin=u.byteOffset+fin+8;
 function datos(i){
  const a=g.accessors[i],v=g.bufferViews[a.bufferView],N={SCALAR:1,VEC3:3,VEC4:4}[a.type];
  const C={5121:Uint8Array,5123:Uint16Array,5125:Uint32Array,5126:Float32Array}[a.componentType];
  const off=bin+(a.byteOffset||0)+(v.byteOffset||0),stride=v.byteStride||N*C.BYTES_PER_ELEMENT;
  if(stride===N*C.BYTES_PER_ELEMENT)return new C(u.buffer,off,N*a.count);
  const r=new C(N*a.count);
  for(let k=0;k<a.count;k++)r.set(new C(u.buffer,off+k*stride,N),k*N);
  return r
 }
 const partes=g.meshes[0].primitives,n=partes.reduce((v,p)=>v+g.accessors[p.attributes.POSITION].count,0);
 const geo=new T.BufferGeometry(),idx=[],pos=new Float32Array(3*n),nor=new Float32Array(3*n),rgb=new Float32Array(3*n),joints=new Uint16Array(4*n),pesos=new Float32Array(4*n);
 let offset=0;
 for(const pr of partes){
  const a=pr.attributes,mat=g.materials[pr.material],col=mat.pbrMetallicRoughness.baseColorFactor,vc=datos(a.COLOR_0);
  pos.set(datos(a.POSITION),offset*3);nor.set(datos(a.NORMAL),offset*3);
  joints.set(datos(a.JOINTS_0),offset*4);pesos.set(datos(a.WEIGHTS_0),offset*4);
  for(let i=0;i<vc.length;i++)rgb[offset*3+i]=vc[i]*col[i%3];
  for(const v of datos(pr.indices))idx.push(offset+v);
  offset+=g.accessors[a.POSITION].count
 }
 geo.setIndex(idx);
 for(const [id,arr,d] of [['position',pos,3],['normal',nor,3],['color',rgb,3],['skinIndex',joints,4],['skinWeight',pesos,4]])geo.setAttribute(id,new T.BufferAttribute(arr,d));
 const patron={geo,nodos:g.nodes.slice(0,g.skins[0].joints.length)};
 patronesGardevoir.set(clave,patron);return patron
}
registraPersonaje('gardevoir',(ficha,opc={})=>{
 const rival=opc.dueño==='rival',{geo,nodos}=patronGardevoir(ficha.modelo);
 const raiz=new T.Group(),giro=new T.Group(),h={},base={},huesos=nodos.map(n=>{
  const b=h[n.name]=new T.Bone();b.name=n.name;b.position.fromArray(n.translation);b.rotation.order='YXZ';
  base[n.name]=b.position.clone();return b
 });
 nodos.forEach((n,i)=>{for(const j of n.children||[])huesos[i].add(huesos[j])});
 // Una llamada de dibujo. La luz difusa conserva color en sombra, sin brillo plástico.
 const mat=new T.MeshStandardMaterial({vertexColors:true,roughness:.84,metalness:0,side:T.DoubleSide});
 mat.onBeforeCompile=shader=>{
  shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`
   float luzG=clamp(dot(outgoingLight,vec3(.25,.56,.19)),0.,1.);
   float bordeG=pow(1.-abs(dot(normal,normalize(vViewPosition))),3.);
   outgoingLight=outgoingLight*.51+diffuseColor.rgb*(.39+.14*smoothstep(.24,.34,luzG)+.14*bordeG);
   #include <opaque_fragment>`)
 };
 const piel=new T.SkinnedMesh(geo,mat);
 piel.name='Gardevoir';piel.castShadow=piel.receiveShadow=true;piel.frustumCulled=false;
 raiz.add(giro);giro.add(piel);piel.add(h.Raiz);raiz.updateMatrixWorld(true);
 piel.bind(new T.Skeleton(huesos));raiz.scale.setScalar(ficha.altura/1.6);
 raiz.visible=false;(rival?scene:player).add(raiz);
 const lados=[[-1,'D'],[1,'I']],frente=vec(0,0,1);
 const punto=(n,x=0,y=0,z=0)=>()=>h[n].localToWorld(vec(x,y,z));
 const ap={pecho:punto('Torso',0,.096,.046),cabeza:punto('Cabeza',0,.137,.18),
  manoD:punto('ManoD',0,-.1,.026),manoI:punto('ManoI',0,-.1,.026),
  pieD:punto('PieD',0,-.105,.044),pieI:punto('PieI',0,-.105,.044)};
 ap.disparo=()=>ap.manoD().lerp(ap.manoI(),.5).addScaledVector(frente,.105);
 const partes={jab:'manoD',cross:'manoI',upper:'cabeza',kick:'pieD',tail:'manoI'};
 // Muelles amortiguados. Subpasos cortos para conservar la respuesta a 30, 60 y 120 Hz.
 const muelles=[];
 function muelle(){
  const m={x:0,v:0};muelles.push(m);
  return (meta,w,z,dt)=>{
   const n=Math.ceil(dt*120),paso=dt/(n||1);
   for(let i=0;i<n;i++){m.v+=((meta-m.x)*w*w-2*z*w*m.v)*paso;m.x+=m.v*paso}
   return m.x
  }
 }
 const deriva=muelle(),arrastre=muelle(),torsion=muelle(),aire=muelle(),rebote=muelle(),vaiven=muelle(),fleco=muelle();
 const paños=[];
 for(let j=1;j<=3;j++){
  const banda=[];
  for(let i=0;i<=14;i++){
   const nombre='Velo'+j+'_'+String(i).padStart(2,'0'),p=base[nombre];
   banda.push({b:h[nombre],p,r:Math.hypot(p.x,p.z),a:Math.atan2(p.x,p.z),s:i<7?1:-1,x:muelle(),z:muelle(),y:muelle()})
  }
  paños.push(banda)
 }
 let antesX=0,antesZ=0,calma=0,ultimaVuelta=0;
 function tela(c,dt,g,apertura,patada,encoge){
  const ang=c.cara+g,cs=Math.cos(ang),sn=Math.sin(ang);
  const x=clamp(c.vel.x*cs-c.vel.z*sn,-7,7),z=clamp(c.vel.x*sn+c.vel.z*cs,-7,7);
  const ax=clamp((x-antesX)/dt,-32,32),az=clamp((z-antesZ)/dt,-32,32);
  antesX=x;antesZ=z;
  const vx=deriva(-.033*x-.0027*ax,11,.84,dt),vz=arrastre(-.053*z-.0027*az,10,.79,dt);
  const rot=clamp(c.giro+Math.atan2(Math.sin(g-ultimaVuelta),Math.cos(g-ultimaVuelta))/dt,-13,13);
  ultimaVuelta=g;
  const tw=torsion(-.039*rot,12,.79,dt);
  const lev=aire(clamp(-.036*c.velocidadVertical,-.076,.23)+.14*c.aterrizaje+.05*c.carga,8,.8,dt);
  const suelo=.014-c.pos.y-h.Raiz.position.y;
  for(let j=0;j<3;j++){
   const nivel=(j+1)/3,w=19-5*j,k=nivel*nivel;
   for(let i=0;i<=14;i++){
    const b=paños[j][i],p=b.p,a=b.a,cos=Math.cos(a),sin=Math.sin(a);
    const frente=smooth((cos-.33)/.67),cola=Math.max(0,-cos);
    const ola=Math.sin(c.tiempo*2.42+2.6*a-j*.94)+.38*Math.sin(c.tiempo*4.1-4*a-j*.7);
    const vuelo=k*(.19*apertura+.16*lev+.009*ola+.037*c.correr+.022*Math.abs(tw));
    const tors=tw*(.27+.73*k),aa=a+tors;
    // La inercia arrastra la cola más que la cintura. El lado de barlovento cede menos para no cruzar las piernas.
    const dr=Math.max(-.22*b.r,vuelo+k*(vx*sin+vz*cos)*.77);
    const radio=b.r+dr;
    const dx=radio*Math.sin(aa)+k*vx*.26-p.x,dz=radio*Math.cos(aa)+k*vz*.26-p.z;
    const alto=k*(.045*ola*(.25+.5*apertura)+.11*apertura+.33*lev+.06*c.correr*cola)+.24*Math.max(0,dr)+encoge*nivel;
    const aperturaPie=patada*frente;
    const X=b.x(dx,w,.77,dt)+b.s*aperturaPie*(.132+.045*nivel);
    const Z=b.z(dz,w,.77,dt)-aperturaPie*.07;
    const Y=b.y(alto,w,.77,dt)+aperturaPie*.085;
    b.b.position.set(p.x+X,Math.max(suelo+.023*k,p.y+Y+encoge*(1-nivel)*.2),p.z+Z);
    b.b.rotation.set(-dz*.6,tors*.97,dx*.6)
   }
  }
  const pelo=fleco(clamp(-rot*.022-.017*x,-.32,.32),14,.72,dt);
  for(const [s,l] of lados)h['Punta'+l].rotation.set(.08*c.correr+.55*lev+.04*Math.sin(c.tiempo*2.6+s),pelo*.34,pelo+s*.036*Math.sin(c.tiempo*2.1))
 }
 const abajo=vec(0,-1,0),euler=new T.Euler(0,0,0,'YXZ'),q=new T.Quaternion(),mundo=new T.Quaternion();
 const hombro=vec(),destino=vec(),codo=vec(),eje=vec(),polo=vec(),dirBrazo=vec();
 function brazo(s,l,x,y,z,abierto,muñeca,f,flex){
  const B=h['Brazo'+l],C=h['Codo'+l],M=h['Mano'+l];
  hombro.copy(B.position).applyQuaternion(h.Torso.quaternion).add(h.Torso.position);
  destino.set(x,y,z);eje.subVectors(destino,hombro);
  const d=clamp(eje.length(),.096,.594);
  eje.normalize();polo.set(.56*s*abierto,-1,-.59);polo.addScaledVector(eje,-polo.dot(eje)).normalize();
  const u=(.26*.26-.337*.337+d*d)/(2*d);
  codo.copy(hombro).addScaledVector(eje,u).addScaledVector(polo,Math.sqrt(Math.max(0,.26*.26-u*u)));
  // El cálculo vive en el espacio local de la cadera. Evita depender de la cámara o de la orientación del rival.
  const orientaLocal=(b,padre,v)=>{
   q.setFromUnitVectors(abajo,v.normalize());mundo.copy(padre).invert();b.quaternion.slerp(q.premultiply(mundo),f)
  };
  orientaLocal(B,h.Torso.quaternion,dirBrazo.subVectors(codo,hombro));
  const padre=mundo.copy(h.Torso.quaternion).multiply(B.quaternion);
  orientaLocal(C,padre,dirBrazo.subVectors(destino,codo));
  M.quaternion.slerp(q.setFromEuler(euler.set(muñeca,.14*s*flex,s*.085*(1-flex))),f*.93);
  h['Dedos'+l].quaternion.slerp(q.setFromEuler(euler.set(-.17-.46*flex,0,-.045*s)),f)
 }
 function reset(){
  for(const b of huesos){b.position.copy(base[b.name]);b.quaternion.identity();b.scale.setScalar(1)}
  for(const m of muelles)m.v=m.x=0;
  calma=antesX=antesZ=ultimaVuelta=0;giro.rotation.y=0;raiz.updateMatrixWorld(true)
 }
 function animate(c,dt){
  dt=clamp(dt||1/60,.001,.066);
  if(rival){raiz.position.copy(c.pos);raiz.rotation.y=c.cara}
  frente.copy(c.adelante);
  const a=c.accion,id=a?.id||'',p=a?.p||0,hit=a?.hit||.48,t=c.tiempo;
  const fis=a&&a.i>=0&&a.i<3,prep=fis?pulse(p,0,hit*.4,hit*.49,hit*.86):0;
  const palmaRapida=id==='jab'||id==='cross',golpe=fis?pulse(p,hit*(palmaRapida?.28:.385),hit*.94,hit+.036,Math.min(.99,hit+.358)):0;
  const palma=palmaRapida,zen=id==='upper',vuelta=id==='tail',pie=id==='kick';
  const lado=id==='jab'?-1:1,danza=vuelta?pulse(p,0,.27,.71,1):0;
  const chispa=id==='orb'||id==='ray',abre=id==='wave'?pulse(p,.25,hit,.69,1):0;
  const unir=id==='wave'?pulse(p,0,.19,.26,hit):0;
  const canal=chispa?pulse(p,0,hit*.66,.79,1):0,lanza=chispa?pulse(p,hit*.58,hit,.65,.95):0;
  const dash=id==='dash'?pulse(p,0,.21,.53,.98):0;
  const fuerza=c.aturdido||0,bajada=c.aterrizaje,vuelo=clamp(c.velocidadVertical/5,-1,1);
  const paso=c.correr*(1-.8*golpe),respira=Math.sin(t*2.16),inclina=clamp(c.inclinacion,-.88,.85);
  const bajo=c.bajo*golpe*(c.objetivo?clamp((1.01+c.pos.y-c.objetivo.y)/.63):1);
  calma=a||c.correr>.09||fuerza>.08||c.carga>.05?0:calma+dt;
  const reza=Math.max(c.carga,calma>4?.85*pulse((calma-4)%12,0,1.18,3.2,4.68):0,unir);
  const encoge=.088*dash+.047*bajada+.032*prep+.025*reza+.061*fuerza;
  const alt=rebote(.014*respira+.035*abre+.042*danza-.027*paso-encoge,19,.81,dt);
  const balance=vaiven(-.095*c.viraje+.021*Math.sin(t*1.64)-.04*paso*Math.sin(t*2.45),11,.81,dt);
  const k=1-Math.exp(-dt*(fis?34:17)),f=1-Math.exp(-dt*(fis?54:chispa?27:15));
  const ang=(nombre,x,y,z,mezcla=k)=>h[nombre].quaternion.slerp(q.setFromEuler(euler.set(x,y,z)),mezcla);
  const cintura=h.Raiz,empuje=zen?.298:pie?-.009:palma?.113:vuelta?.097:.022;
  cintura.position.y=base.Raiz.y+alt-(zen?.36:vuelta?.327:pie?.136:.228)*bajo;
  cintura.position.x=balance*.19+(palma?lado*.032*(prep-golpe):pie?.037*golpe:0);
  cintura.position.z=lerp(cintura.position.z,empuje*golpe-.076*prep-.055*fuerza+.042*lanza,k);
  const pecho=.19*paso+.039*respira+.29*dash-.29*fuerza-.18*prep+.28*bajada+.113*reza-.19*abre-.073*canal+.12*lanza+(zen?.71:pie?-.21:.18)*golpe+(zen?1.14:.34)*bajo;
  const torsoY=(palma?lado*(.41*prep-.55*golpe):pie?.28*prep-.32*golpe:vuelta?-.6*prep:0)+.12*c.viraje;
  ang('Torso',pecho,torsoY,balance+(pie?.2*golpe:palma?-.105*lado*golpe:0),f);
  ang('Cuello',-.34*pecho+.09*reza,-.33*torsoY,.08*balance);
  ang('Cabeza',-.47*pecho+(zen?.4*golpe:0)+.31*bajo-.25*inclina*canal+.043*Math.sin(t*2.16-.61)+.137*reza+.15*dash-.16*fuerza,
   -.52*torsoY+.095*Math.sin(t*1.27)*(1-canal)+.22*c.viraje,-.6*balance-.05*Math.sin(t*1.45)+.085*c.saludo);
  const vueltaY=vuelta?TAU*smooth((p-.056)/.754):0;
  giro.rotation.y=vueltaY;
  // Dos cierres breves desfasados de la respiración. En los ataques afina la mirada.
  const blink=Math.max(pulse(t%4.87,2.84,2.908,2.928,3.036),pulse(t%11.21,7.13,7.19,7.21,7.32));
  const ojos=1-.966*Math.max(blink,.998*reza,.73*fuerza,.22*canal,.16*golpe);
  for(const [s,l] of lados){
   h['Ojo'+l].scale.y=ojos;h['Ojo'+l].position.z=base['Ojo'+l].z+.003*(1-ojos);
   const onda=Math.sin(t*1.73+s*1.17),suelta=.23+.048*onda+.082*paso;
   let X=s*(.151+suelta),Y=-.365+.032*onda+.113*paso,Z=.075+.047*onda-.396*paso,flex=.04,mano=-.038;
   const coloca=(x,y,z,r,w=0,curl=0)=>{
    X=lerp(X,x,r);Y=lerp(Y,y,r);Z=lerp(Z,z,r);mano=lerp(mano,w,r);flex=lerp(flex,curl,r)
   };
   coloca(.022*s,.138+.008*s,.287,Math.max(reza,dash),-.39,.45);
   coloca(.16*s,.17+.13*inclina,.44,canal,-.23,.13);
   coloca(.102*s,.19+.5*Math.sin(inclina),.592*Math.cos(inclina),lanza,.13,.01);
   coloca(.747*s,.255+.064*s,.015,abre,-.15);
   coloca(.737*s,.197+.045*s-.588*bajo,.032,danza,-.126);
   if(palma){
    if(lado===s){coloca(s*.248,.136,-.01,prep,-.3,.7);coloca(.018*s,.191-.56*bajo,.651-.095*bajo,golpe,.17,.1)}
    else{coloca(s*.165,.135,.271,prep,.18,.3);coloca(s*.34,-.142,-.379,golpe,-.28,.17)}
   }
   if(zen||pie)coloca(s*(zen?.289:.477),zen?-.15:.012+s*.132,-.38,clamp(golpe+.38*prep),-.136,.19);
   if(s<0)coloca(-.34,.526,.222,c.saludo,.17*Math.sin(11*t));
   brazo(s,l,X,Y,Z,1+.12*onda,mano,f,flex);
   const patada=pie&&s===-1?golpe:0;
   const recoge=pie&&s===-1?pulse(p,.035,.259,.311,.493):0;
   const pliega=Math.sqrt(bajo)*(zen?1.22:vuelta?1.05:pie?.34:.83);
   ang('Pierna'+l,.128+.058*s+.207*paso-.065*vuelo+.073*onda-.44*dash-.18*danza+.36*pliega-.59*recoge-patada*(1.94-.62*bajo),s*.025,s*.029,f);
   ang('Rodilla'+l,.07+.028*s+.155*paso+.17*bajada+.69*dash+.92*recoge+.055*patada+.58*pliega,0,0,f);
   ang('Pie'+l,-.092+.24*patada-.14*vuelo,0,0,k)
  }
  tela(c,dt,vueltaY,danza+.68*abre, pie?pulse(p,.059,.302,.697,.966):0,Math.max(0,-alt)+bajo*(zen?.36:vuelta?.327:pie?.136:.228));
  raiz.updateMatrixWorld(true)
 }
 const yo={id:'gardevoir',raiz,animate,reset,getMesh:()=>piel,getAttachments:()=>ap,cadence:()=>0,
  getContact(id,a){
   const parte=ficha.ataques[id]?.origen||partes[id];
   return a&&a.i>=0&&a.i<3&&ap[parte]?[{punto:ap[parte](),radio:id==='upper'?.116:.089,parte}]:[]
  },
  attack(id,a,decir){const v={upper:['ha',.4,.75],kick:['ha',.42,.7],tail:['hah',.45,.8]}[id];if(v)decir?.(...v)},
  avisa(evento){if(evento==='suelta')yo.playVoice('grito',.45);else if(evento==='energiaLlena')yo.playVoice('hah',.4)},
  entra(){yo.playVoice('saludo',.5)},
  dispose(){raiz.removeFromParent();piel.skeleton.dispose();mat.dispose()}
 };

 // Voz suave, de dos notas con eco
 yo.playVoice=(tipo,vol=.5)=>{
  if(!audio||muted||!master||(tipo==='hm'||tipo==='dolor')&&Math.random()<.45)return;
  const [f,g,d]={saludo:[660,990,.34],grito:[784,1175,.42],hah:[698,880,.24],ha:[740,830,.15],hm:[587,622,.13],dolor:[620,430,.2],carga:[523,784,.6]}[tipo]||[660,880,.2];
  tone(f,g,d,.13*vol);tone(f*2.005,g*2.005,d*.8,.035*vol,'triangle');tone(g,g*1.12,d*1.5,.07*vol,'sine',d*.75);tone(g*1.5,g*1.5,d*1.6,.03*vol,'sine',d*1.05)
 };
 const avisa=yo.avisa;yo.avisa=(evento,d)=>evento==='cargaInicio'?yo.playVoice('carga',.4):avisa(evento,d);
 return yo
},{clase:'tema-ficha',
 insignia:'<path d="M32 8C17 8 9 19 10 33c1 10 6 16 11 18l2-11 9 14 6-15 5 12c6-3 10-9 11-18C55 19 47 8 32 8Z" fill="#98d692"/><path d="M43 27l17-9-7 11 8 1-9 5 5 5-12 1Z" fill="#fff"/><path d="M38 30q5-4 8 1-1 7-5 7t-3-8Z" fill="#e0394f"/><path d="M31 9q-3 20 1 38M20 14q-5 12-4 24" fill="none" stroke="#4b9458" stroke-width="2"/>'});

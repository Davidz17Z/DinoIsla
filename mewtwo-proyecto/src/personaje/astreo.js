// Astraver Pantera 03: el cuerpo, los ciclos a cuatro patas, la guardia y los dos directos de Astraver son de Astra (modelado/astraver/LEEME.md)
// Astreo y su evolución, Astraver: el protagonista. La forma viene de Meshy; herramientas/arma-astreo.mjs le pone esqueleto y colores.
// Piel lisa con un acabado suave de terciopelo, ojos dibujados por el material (iris, brillo, párpados, hacia dónde miran) y animación
// con rodillas y codos: los pies pisan y se quedan donde pisaron.
// Medidas del cuerpo en unidades de lámina; raiz.scale las pasa a metros. +X es su izquierda y +Z el frente.
const patronesAstro=new Map();
function patronAstro(modelo){
 const clave=modelo[mobile?'movil':'pc'];if(patronesAstro.has(clave))return patronesAstro.get(clave);
 const u=archivoDe(modelo),fin=20+new DataView(u.buffer,u.byteOffset).getUint32(12,true),g=JSON.parse(new TextDecoder().decode(u.subarray(20,fin))),bin=u.byteOffset+fin+8;
 const lee=i=>{
  const a=g.accessors[i],v=g.bufferViews[a.bufferView],n={SCALAR:1,VEC3:3,VEC4:4}[a.type],C={5121:Uint8Array,5123:Uint16Array,5125:Uint32Array,5126:Float32Array}[a.componentType];
  const ini=bin+(v.byteOffset||0)+(a.byteOffset||0);return new C(u.buffer.slice(ini,ini+a.count*n*C.BYTES_PER_ELEMENT))
 };
 const junta=malla=>{
  const partes=malla.primitives,n=partes.reduce((s,p)=>s+g.accessors[p.attributes.POSITION].count,0),idx=[],r={};
  const pon=(k,C,d)=>r[k]={d,v:new C(n*d)};pon('position',Float32Array,3);pon('normal',Float32Array,3);pon('color',Float32Array,3);pon('skinIndex',Uint16Array,4);pon('skinWeight',Float32Array,4);pon('zona',Float32Array,1);
  let o=0;for(const p of partes){
   const a=p.attributes,c=g.materials[p.material].pbrMetallicRoughness.baseColorFactor,m=g.accessors[a.POSITION].count;
   for(const [k,b] of [['position','POSITION'],['normal','NORMAL'],['color','COLOR_0'],['skinIndex','JOINTS_0'],['skinWeight','WEIGHTS_0']])if(r[k]&&a[b]!=null)r[k].v.set(lee(a[b]),o*r[k].d);
   for(let i=0;i<m;i++){for(let j=0;j<3;j++)r.color.v[(o+i)*3+j]*=c[j];r.zona.v[o+i]=p.material}
   for(const i of lee(p.indices))idx.push(o+i);o+=m
  }
  return {idx,atr:Object.fromEntries(Object.entries(r).map(([k,x])=>[k,new T.BufferAttribute(x.v,x.d)]))}
 };
 const arma=(m,geo)=>{geo.setIndex(m.idx);for(const k in m.atr)geo.setAttribute(k,m.atr[k]);return geo};
 function leerClips(){
  if(!g.animations?.some(a=>a.name==='Caminar_Guardia'))return null;
  const clips=Object.create(null);
  for(const anim of g.animations){
   const pistas=Array.from({length:g.skins[0].joints.length},()=>({}));
   pistas.duracion=0;
   for(const canal of anim.channels){
    const muestra=anim.samplers[canal.sampler];
    const tiempos=g.accessors[muestra.input];
    pistas.duracion=Math.max(pistas.duracion,tiempos.max[0]);
    pistas[canal.target.node][canal.target.path]=lee(muestra.output);
   }
   clips[anim.name]=pistas;
  }
  return clips;
 }
 const patron={
  clips:leerClips(),
  piel:arma(junta(g.meshes[0]),new T.BufferGeometry()),
  nodos:g.nodes.slice(0,g.skins[0].joints.length),ojo:g.extras.ojo,alto:g.extras.alto};
 patronesAstro.set(clave,patron);return patron
}
// Grano muy fino de terciopelo, en una textura que se repite
let texturaPelo=null;
function pelusa(){
 if(texturaPelo)return texturaPelo;
 const n=128,d=new Uint8Array(n*n*4),alto=new Float32Array(n*n);let s=7;const azar=()=>(s=(s*16807)%2147483647)/2147483647;
 for(let i=0;i<n*n;i++)alto[i]=azar();
 for(let y=0;y<n;y++)for(let x=0;x<n;x++){let v=0;for(let j=0;j<5;j++)v+=alto[(y+j)%n*n+x]*.14+alto[(y+j)%n*n+(x+1)%n]*.06;const k=y*n+x;d[k*4]=d[k*4+1]=d[k*4+2]=clamp((v-.5)*2.2+.5)*255;d[k*4+3]=255}
 const t=texturaPelo=new T.DataTexture(d,n,n);t.wrapS=t.wrapT=T.RepeatWrapping;t.magFilter=T.LinearFilter;t.minFilter=T.LinearMipmapLinearFilter;t.generateMipmaps=true;t.anisotropy=mobile?1:4;t.needsUpdate=true;return t
}
let destelloOjo=null;
function haloOjo(){
 if(destelloOjo)return destelloOjo;const n=32,d=new Uint8Array(n*n*4);
 for(let i=0;i<n*n;i++){const r=Math.hypot(i%n-15.5,Math.floor(i/n)-15.5)/16;d.set([255,255,255,255*Math.max(0,1-r)**2.2],i*4)}
 const t=destelloOjo=new T.DataTexture(d,n,n);t.magFilter=T.LinearFilter;t.needsUpdate=true;return t
}
function creaAstro(ficha,opc={}){
 const rival=opc.dueño==='rival',grande=ficha.altura>1.2,patron=patronAstro(ficha.modelo),E=ficha.altura/patron.alto;
 const raiz=new T.Group(),giro=new T.Group();raiz.rotation.order='YXZ';raiz.scale.setScalar(E);raiz.add(giro);raiz.visible=false;(rival?scene:player).add(raiz);
 // ---- esqueleto ----
 const h={},casa={},sitio={},huesos=patron.nodos.map(n=>{const b=h[n.name]=new T.Bone();b.name=n.name;b.position.fromArray(n.translation);casa[n.name]=b.position.clone();return b});
 patron.nodos.forEach((n,i)=>{for(const j of n.children||[])huesos[i].add(huesos[j])});
 const mide=(b,p)=>{const s=sitio[b.name]=p.clone().add(b.position);for(const x of b.children)mide(x,s)};mide(h.Cadera,vec());
 // ---- piel: ojos, párpados y marcas que brillan ----
 const U={noche:{value:0},energia:{value:0},cierre:{value:0},mira:{value:new T.Vector2()},pelusa:{value:pelusa()}};
 const ojo=patron.ojo,co=Math.cos(ojo.g),so=Math.sin(ojo.g),lidos=ojo.contorno.map(([x,y])=>-(x-ojo.x)*so+(y-ojo.y)*co);
 Object.assign(U,{iris:{value:new T.Vector4(ojo.iris[0],ojo.iris[1],ojo.iris[3],ojo.iris[4])},irisGiro:{value:ojo.iris[2]},parpado:{value:new T.Vector4(ojo.x,ojo.y,Math.min(...lidos),Math.max(...lidos))},parpadoGiro:{value:ojo.g}});
 const mat=new T.MeshLambertMaterial({vertexColors:true});
 mat.onBeforeCompile=sh=>{
  Object.assign(sh.uniforms,U);
  sh.vertexShader='attribute float zona;varying float zonaA;varying vec3 sitioA,rectaA;\n'+sh.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nzonaA=zona;sitioA=position;rectaA=normal;');
  sh.fragmentShader=`varying float zonaA;varying vec3 sitioA,rectaA;uniform sampler2D pelusa;uniform float energia,noche,cierre,irisGiro,parpadoGiro;uniform vec2 mira;uniform vec4 iris,parpado;
`+sh.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
   bool ojoA=zonaA>2.5&&zonaA<3.5;vec3 colorOjo=vec3(0.);
   if(zonaA<2.5)diffuseColor.rgb*=zonaA<.5?vec3(1.85,1.72,1.42):vec3(1.95);
   if(zonaA<1.5){vec3 wA=rectaA*rectaA;wA*=wA;wA/=wA.x+wA.y+wA.z;diffuseColor.rgb*=.93+.14*(texture2D(pelusa,sitioA.zy*1.3).r*wA.x+texture2D(pelusa,sitioA.xz*1.3).r*wA.y+texture2D(pelusa,sitioA.xy*1.3).r*wA.z);}
   if(ojoA){
    float ladoA=sitioA.x<0.?-1.:1.;vec2 pA=vec2(abs(sitioA.x),sitioA.y),lA=pA-parpado.xy;
    float vA=-lA.x*sin(parpadoGiro)+lA.y*cos(parpadoGiro),uA=lA.x*cos(parpadoGiro)+lA.y*sin(parpadoGiro),junta=mix(parpado.z,parpado.w,.3);
    float arriba=mix(parpado.w+.02,junta,cierre),abajo=mix(parpado.z-.02,junta,cierre*cierre),fA=fwidth(vA)+1e-4;
    float tapa=clamp(max(vA-arriba,abajo-vA)/fA+.5,0.,1.);
    vec2 dA=pA-iris.xy-vec2(mira.x*ladoA,mira.y);float c=cos(irisGiro),s=sin(irisGiro);
    vec2 eA=vec2(dot(dA,vec2(c,s))/iris.z,dot(dA,vec2(-s,c))/iris.w);float r=length(eA),an=atan(eA.y,eA.x),b=fwidth(r)+.01;
    // cuenca: azul noche, con un reflejo suave arriba y el resplandor del iris alrededor
    float cielo=smoothstep(parpado.z,parpado.w,vA);
    colorOjo=vec3(.0035,.007,.03)+vec3(.012,.026,.075)*cielo*cielo+vec3(.55,.2,.01)*exp(-max(r-1.,0.)*mix(5.5,3.6,noche))*(.16+.5*energia+.75*noche);
    // iris: oro con vetas, más claro en el centro y con el borde oscuro
    vec3 oro=mix(vec3(1.,.69,.02),vec3(.98,.47,.002),smoothstep(.4,1.,r));
    oro*=1.+.13*(sin(an*21.+3.*sin(an*5.))*.6+sin(an*37.+1.7)*.4)*smoothstep(.12,.6,r);
    oro+=vec3(.12,.16,.1)*(1.-smoothstep(0.,.62,r));
    oro+=vec3(.25,.16,.02)*smoothstep(.2,1.,-eA.x*.8)*smoothstep(1.,.55,r);
    oro*=1.-.62*smoothstep(.8,1.02,r);oro*=1.+.75*energia+1.5*noche;
    colorOjo=mix(colorOjo,oro,1.-smoothstep(1.-b,1.+b,r));
    // brillos: uno grande arriba y otro pequeño al lado contrario; no siguen a la mirada del todo, como en un ojo mojado
    vec2 gA=(vec2(sitioA.x,sitioA.y)-vec2(iris.x*ladoA+iris.w*.22,iris.y+iris.z*.32)-mira*.45)/iris.w;
    colorOjo+=vec3(1.,.98,.88)*(1.-smoothstep(.2,.32,length(gA*vec2(1.,.72))));
    colorOjo+=vec3(.5,.42,.2)*(1.-smoothstep(.08,.2,length(gA-vec2(-.55,-1.35))));
    float filo=smoothstep(3.5,0.,abs(vA-mix(arriba,abajo,step(vA,junta)))/fA*.6)*tapa;
    diffuseColor.rgb=vec3(1.,.87,.68)*(1.7-1.45*filo*step(.02,cierre));ojoA=tapa<.5;}`).replace('#include <opaque_fragment>',`
   vec3 luzA=outgoingLight/max(diffuseColor.rgb,vec3(.002));outgoingLight=diffuseColor.rgb*mix(luzA,vec3(dot(luzA,vec3(.4,.4,.2))),.78);if(zonaA>=.5&&zonaA<1.5){float lA=max(dot(outgoingLight,vec3(.3,.59,.11)),.0001);outgoingLight=mix(outgoingLight/lA,diffuseColor.rgb/max(dot(diffuseColor.rgb,vec3(.3,.59,.11)),.0001),.85)*.9*(1.-exp(-2.7*lA));}   // las luces de color de la escena tiñen menos: su crema sigue siendo crema
   if(ojoA)outgoingLight=colorOjo;
   if(zonaA<1.5){float cantoA=1.-abs(dot(normalize(vNormal),normalize(vViewPosition)));outgoingLight+=(outgoingLight+.02)*cantoA*cantoA*(zonaA<.5?.85:.3);}   // terciopelo: el borde coge un poco más de luz
   if(zonaA>1.5&&zonaA<2.5)outgoingLight+=vec3(1.,.55,.05)*(.14+.9*energia);
   #include <opaque_fragment>`)
 };
 const piel=new T.SkinnedMesh(patron.piel,mat);piel.name=ficha.nombre;piel.castShadow=piel.receiveShadow=true;piel.frustumCulled=false;
 giro.add(piel);piel.add(h.Cadera);raiz.updateMatrixWorld(true);piel.bind(new T.Skeleton(huesos));
 // resplandor delante de cada ojo
 const halos=[1,-1].map(s=>{const o=new T.Sprite(new T.SpriteMaterial({map:haloOjo(),color:0xffb21a,blending:T.AdditiveBlending,transparent:true,depthWrite:false,opacity:0}));o.scale.setScalar(ojo.iris[3]*5.4);o.position.set(s*(ojo.iris[0]+.02),ojo.iris[1],ojo.z+.04).sub(sitio.Cabeza);h.Cabeza.add(o);return o});

 // ---- herramientas de animación ----
 const Q=()=>new T.Quaternion(),e=new T.Euler(0,0,0,'YXZ'),m4=new T.Matrix4(),q1=Q(),q2=Q(),q3=Q(),X=vec(),Y=vec(),Z=vec(),v1=vec(),v2=vec(),v3=vec(),v4=vec(),w1=vec(),w2=vec(),w3=vec(),w4=vec(),frente=vec(0,0,1);
 const base=(sale,d,polo)=>{Y.copy(d).normalize().negate();Z.copy(polo).addScaledVector(Y,-polo.dot(Y)).normalize();X.crossVectors(Y,Z);return sale.setFromRotationMatrix(m4.makeBasis(X,Y,Z))};
 // En una articulación muy doblada, la referencia de cada hueso gira con él: así no cambia de lado al pasar de 90°
 const recto=(x,d,polo)=>w4.copy(polo).multiplyScalar(x.dot(d)).addScaledVector(d,-x.dot(polo));
 const muelles=[],muelle=(k,z)=>{const s={x:0,v:0};muelles.push(s);return (meta,dt)=>{const n=Math.ceil(dt*120),d=dt/n;for(let i=0;i<n;i++){s.v+=((meta-s.x)*k*k-2*z*k*s.v)*d;s.x+=s.v*d}return s.x}};
 const LADO=[['I',1],['D',-1]].map(([l,s])=>{
  const d=(a,b)=>sitio[b+l].clone().sub(sitio[a+l]),mu=d('Muslo','Pant'),pa=d('Pant','Pie'),br=d('Brazo','Ante'),an=d('Ante','Mano'),de=d('Pie','Dedos'),ad=vec(0,0,1),at=vec(0,0,-1);
  return {l,s,Lm:mu.length(),Lp:pa.length(),La:br.length(),Lb:an.length(),punta:de.z,qm:base(Q(),mu,ad).invert(),qp:base(Q(),pa,ad).invert(),qa:base(Q(),br,at).invert(),qb:base(Q(),an,at).invert(),
   pie:sitio['Pie'+l].clone(),cadera:casa['Muslo'+l].clone(),hombro:casa['Brazo'+l].clone(),
   u:0,v:0,apoya:true,fijo:false,dx:0,dz:0,planta:vec(),meta:vec(),pose:vec(),gira:0,giraPose:0,ult:vec(),polo:vec(0,0,-1),dir:vec(0,-1,0),dy:0,dg:0,agarra:false,rodilla:vec(0,0,1),hacia:vec(0,-1,0),pata:[],zarpa:[],mano:vec(s*.5,-.8,0),codo:vec(s*.4,-.3,-1),muñeca:0,omo:vec(),p4:null,d4:null}
 });
 const L=LADO[0].Lm+LADO[0].Lp,A=LADO[0].La+LADO[0].Lb,ALTO=sitio.Cadera.y,PIERNA=L*E,talonZ=grande?-.24:-.2,HOMBROS=sitio.BrazoI.y-sitio.Pecho.y;
 const P={c:vec(),t:vec(),p:vec(),n:vec()},R={c:Q(),t:Q(),p:Q(),n:Q(),cab:Q()};
 const empuje=muelle(9.5,.5),ladeo=muelle(8,.62),hunde=muelle(grande?11:14,.55),caeV=muelle(9,.6),dobla=muelle(grande?17:22,.5);
 // Zancada: pasos por segundo, cuánto dura el apoyo y cuánto alcanza el pie, según la rapidez y el largo de la pierna
 function zancada(v){
  const x=v/Math.sqrt(9.8*PIERNA),f=.3*Math.sqrt(9.8/PIERNA)*(grande?1:.56)*Math.max(x,.08)**.4,d=clamp(2*PIERNA*lerp(.4,.56,clamp(x/1.5))*f/Math.max(v,.01),.17,.62);
  return {f,d,amp:v*d/(2*f)/E,correr:smooth((.56-d)/.24)}
 }
 // ---- a cuatro patas ----
 const C4={k:0,va:false,baja:0,des:0,gal:0,mano:1,nado:0,mojado:false,sh:0,c:{y:0,v:0},h:{y:0,v:0}};
 // Galope: zancadas por segundo, qué parte dura cada apoyo y cuánto barre la pata, en medidas de lámina
 function galope(v){const x=clamp((v-1.2)/3.6),f=lerp(2.4,3.1,x),d=clamp(lerp(1.05,1.42,x)*E*f/Math.max(v,.05),.12,.5);return {f,d,x,amp:v*d/(2*f)/E}}
 const dosPatas=(v,g=0)=>Math.max(TAU*zancada(v).f*ramp(v,.02,.3),Math.min(grande?8:10,Math.abs(g)*2.4)*(1-clamp(v/.45)));
 const cadence=(v,g=0)=>C4.nado>.5?TAU*(grande?lerp(.55,.8,clamp(v/1.8)):lerp(1.25,2.1,clamp(v/1.5))):C4.k>0?lerp(dosPatas(v,g),TAU*galope(v).f*ramp(v,.05,.6),C4.k):dosPatas(v,g);
 // ---- lo que cuelga (cuernos, antenas, aleta): cada punta es una masa con muelle que tira del hueso ----
 const flecos=[['Cuerno',grande?31:27,.34,.2],['Punta',grande?22:20,.26,grande?.42:.3],...(grande?[['Antena',26,.2,.42]]:[])].flatMap(([n,k,z,max])=>['I','D'].map(l=>{
   const b=h[n+l],hija=b.children.find(x=>x.isBone);
   return {b,k,z,max,d:hija?hija.position.clone():n==='Punta'?(grande?vec(l==='I'?.62:-.62,.03,-.34):vec(l==='I'?-.52:.52,.6,-.66)):vec(l==='I'?.33:-.33,.65,-.52),pos:vec(),vel:vec(),nuevo:true}
  })).concat([{b:h.Aleta,k:grande?24:26,z:.24,max:.5,d:vec(0,.25,-.75),pos:vec(),vel:vec(),nuevo:true}]);
 function cuelga(dt,t,erizo){
  for(const f of flecos){
   f.b.quaternion.identity();if(f.b.name[0]==='C'||f.b.name[0]==='P'&&grande===false)f.b.rotation.z=0;
   // de vez en cuando sacude un cuerno, como una oreja
   if(f.b.name[0]==='C'){const s=f.b.name.endsWith('I')?1:-1,w=(t*.21+(s>0?.37:0))%1,g=pulse(w,.86,.876,.885,.93)*Math.sin((w-.86)*240)*.13;f.b.rotation.set(-.1*erizo+g,0,s*(.03*Math.sin(t*1.3+s)-.08*erizo+g*.6))}
   f.b.updateWorldMatrix(true,false);
   const meta=v1.copy(f.d).applyMatrix4(f.b.matrixWorld),o=v2.setFromMatrixPosition(f.b.matrixWorld),largo=meta.distanceTo(o);
   if(f.nuevo||f.pos.distanceTo(meta)>largo*3){f.pos.copy(meta);f.vel.set(0,0,0);f.nuevo=false;f.meta=(f.meta||vec()).copy(meta);continue}
   const n=Math.ceil(dt*180),d=dt/n,vm=v3.copy(meta).sub(f.meta).divideScalar(dt);f.meta.copy(meta);
   for(let i=0;i<n;i++){f.vel.addScaledVector(v4.copy(meta).sub(f.pos),f.k*f.k*d).addScaledVector(v4.copy(f.vel).sub(vm),-2*f.z*f.k*d);f.pos.addScaledVector(f.vel,d)}
   const lejos=f.pos.distanceTo(meta),lim=largo*f.max;if(lejos>lim){f.pos.sub(meta).multiplyScalar(lim/lejos).add(meta)}
   f.b.worldToLocal(v4.copy(f.pos)).normalize();q1.setFromUnitVectors(v3.copy(f.d).normalize(),v4);f.b.quaternion.multiply(q1)
  }
 }
 // ---- parpadeo y mirada ----
 let siguienteParpadeo=2,finParpadeo=0,cambioMira=0,miraX=0,miraY=0,veX=0,veY=0,azarA=opc.dueño==='rival'?91:17;const azar=()=>(azarA=(azarA*16807)%2147483647)/2147483647;
 function mirada(c,dt,apunta,duro,aprieta){
  const t=c.tiempo;
  if(t<cambioMira-6)cambioMira=siguienteParpadeo=t;
  if(t>cambioMira){cambioMira=t+.7+2.6*azar();const lejos=azar()<.55;veX=lejos?(azar()-.5)*2:0;veY=lejos?(azar()-.5)*1.1:0;if(lejos&&azar()<.4)siguienteParpadeo=Math.min(siguienteParpadeo,t)}
  const k=1-Math.exp(-dt*26),W=ojo.iris[4]*.42,x=apunta?0:clamp(veX*(1-c.correr*.6)*(1-.8*VI.k)+c.viraje*1.3+VI.fx*.6,-1,1),y=apunta?clamp(c.inclinacion,-1,1):veY*(1-c.correr*.7);
  miraX=lerp(miraX,x*W,k);miraY=lerp(miraY,y*W,k);U.mira.value.set(miraX,miraY);
  if(t>siguienteParpadeo){finParpadeo=t+.17;siguienteParpadeo=t+(azar()<.18?.28:1.9+3.6*azar())}
  const q=clamp(1-(finParpadeo-t)/.17),cierra=finParpadeo>t?(q<.38?smooth(q/.38):1-smooth((q-.5)/.5)):0;
  U.cierre.value=Math.max(cierra,duro,aprieta)
 }

 let fresco=true,vAntes=0,snap=0,gwS=1,calma=0,pisa=1;
 // vida: a qué mira (fx, fy), lo que jadea después de correr mucho, por dónde va la respiración, la cuesta que pisa y cómo escucha en una conversación
 const VI={fx:0,fy:0,k:0,jadeo:0,aire:0,cuesta:0,frase:null,tF:9,n:0};
 // ---- salto ----
 // Todo sale de la física: cuánto lleva en el aire y cuánto falta para tocar el suelo. Así las posturas caen siempre a tiempo, sea un
 // saltito, un salto entero o una caída larga.
 const S={vuela:false,salta:false,t:0,espera:0,tG:9,cae:0,golpe:0,corre:0,guia:1,lado:1,aire:0,des:0,vy:0},bote={x:0,v:0};
 const FUERZA=ficha.capacidades.salto||5,rebote=grande?10.5:13.5;
 // La pelvis va sobre un muelle (en largos de pierna): se hunde al coger impulso y, al caer, con la velocidad que traía
 function hundeBote(meta,k,z,dt){const n=Math.ceil(dt*180),d=dt/n;for(let i=0;i<n;i++){bote.v+=((meta-bote.x)*k*k-2*z*k*bote.v)*d;bote.x+=bote.v*d}}
 function momento(c,dt){
  const vy=c.velocidadVertical,y=Math.max(0,c.pos.y),prep=c.prepara||0,m=S,trote=smooth((c.rapidez/ficha.velocidad-.35)/.4);
  m.despega=m.toca=false;
  if(c.enSuelo){
   if(m.vuela){   // toca el suelo
    m.vuela=false;m.toca=true;m.tG=0;m.corre=Math.min(m.corre,trote);m.golpe=clamp(Math.max(c.impactoAterrizaje||0,-m.vy)/(1.14*FUERZA),.2,1.7);
    bote.v=-Math.min(.66,(grande?.42:.36)*m.golpe**.8*lerp(1,.4,m.corre))*rebote/.46;
    if(m.golpe>1.2&&opc.dueño!=='rival')yo.playVoice('hm',.5);
    if(m.corre>.3)m.des=(((.03-(m.guia<0?.5:0)-c.fasePaso/TAU)%1)+1)%1   // sigue corriendo con la pierna que cae delante
   }else m.tG+=dt;
   m.espera=0
  }else{
   m.espera+=dt;
   if(!m.vuela&&(vy>1||m.espera>.07)){
    m.vuela=m.despega=true;m.salta=vy>1;m.t=m.cae=0;m.corre=trote;m.lado*=-1;if(m.salta&&opc.dueño!=='rival'&&Math.random()<.5)yo.playVoice('hm',.22);
    // corriendo salta con la pierna que pisa y adelanta la otra; parado, con las dos (y cada vez se adelanta un poco una distinta)
    const [a,b]=LADO,q=g=>g.apoya?-g.u:g.v;m.guia=trote>.3?(q(a)<q(b)?b.s:a.s):m.lado
   }else m.t+=dt;
   m.cae=vy<0?m.cae+dt:0
  }
  m.vy=vy;const g=FISICA.gravedad,b=g*FISICA.bajada;
  m.falta=!m.vuela?0:vy>0?vy/g+Math.sqrt(2*(y+vy*vy/(2*g))/b):(vy+Math.sqrt(vy*vy+2*b*y))/b;
  m.aire=fresco?+m.vuela:lerp(m.aire,m.vuela?1:0,1-Math.exp(-dt*22));
  m.suelo=m.vuela?-y/E:0;                                                                             // a qué altura le queda el suelo
  m.empuja=m.vuela&&m.salta?1-smooth((m.t-(grande?.07:.05))/(grande?.17:.13)):0;                     // se estira del todo al despegar
  m.busca=m.vuela&&vy<0?smooth(1-(m.falta-.035)/(grande?.17:.14)):0;                                  // alarga las piernas hacia el suelo
  m.larga=m.vuela?smooth((m.cae-(grande?.46:.4))/.3)*(1-m.busca):0;                                   // cae desde muy alto: bracea
  m.recoge=m.vuela?(1-m.empuja)*(1-m.busca)*(1-m.larga):0;                                            // arriba: encoge las piernas
  m.cuanto=lerp(.3,1,clamp((m.t+m.falta-.26)/.28));                                                   // un saltito apenas las encoge
  m.prep=smooth(prep*1.5);m.trote=trote;
  if(prep>.03)hundeBote(-lerp(grande?.42:.36,.14,trote),grande?30:38,.9,dt);
  else if(m.vuela)hundeBote(.05*m.empuja-.03*m.recoge,grande?15:19,.9,dt);
  else hundeBote(0,rebote,.68,dt);
  m.comp=clamp(-bote.x/.36,-.25,1.5);m.duro=m.vuela?0:smooth((m.golpe-1.12)/.3)*(1-m.corre)*clamp(m.comp)*(m.tG<1.2?1:0)
 }
 const miraCab=Q();

 // Las pistas de Astraver se leen una vez por modelo en patronAstro.
 const clipsAstrales=grande && patron.clips;
 const ciclosAstrales=['Caminar','Trotar','Correr','CorrerRapido'];
 const pasosAstrales=[.78,1.21,1.82,2.42];
 // En qué punto de cada ciclo se posa cada pata (mano izquierda y derecha, pie izquierdo y derecho), medido en los propios clips: para que suene y levante polvo cuando toca
 const pisaAstral=[[.98,.48,.73,.23],[.94,.44,.44,.94],[.92,.04,.42,.54],[.92,.04,.42,.54]];
 let cuestaAstral=0,curvaAstral=0;
 const copiaPose=()=>huesos.map(()=>({p:vec(),q:Q(),s:vec()}));
 const previa=copiaPose(),procedural=copiaPose();
 const destinoP=vec(),destinoQ=Q(),otraQ=Q();
 let estadoAstral='',faseAstral=0,tiempoAstral=0,duracionAstral=0,puente='',restaurar=false,llevado=0;
 function guardarPose(lista){
  huesos.forEach((b,i)=>{
   lista[i].p.copy(b.position);
   lista[i].q.copy(b.quaternion);
   lista[i].s.copy(b.scale);
  });
 }
 function mezclarPose(lista,peso){
  huesos.forEach((b,i)=>{
   b.position.lerp(lista[i].p,peso);
   b.quaternion.slerp(lista[i].q,peso);
   b.scale.lerp(lista[i].s,peso);
  });
 }
 // Cambia de postura desde la del cuadro anterior, un trozo cada vez. Mezclando con una foto fija del principio, si el destino se mueve y queda
 // justo al otro lado, el giro más corto cambia de sentido de golpe y el brazo da un latigazo (al saltar en pleno galope)
 function acerca(k){const w=k<1?clamp((k-llevado)/Math.max(1e-4,1-llevado)):1;llevado=Math.max(llevado,k);if(w<1)mezclarPose(previa,1-w)}
 function aplicarClip(nombre,fase,peso){
  const pistas=clipsAstrales[nombre];
  for(let i=0;i<huesos.length;i++){
   const b=huesos[i],p=pistas[i].translation,q=pistas[i].rotation;
   const x=fase*(p.length/3-1),y=fase*(q.length/4-1);
   const j=Math.floor(x),k=Math.floor(y);
   destinoP.fromArray(p,j*3);
   if(x>j)destinoP.lerp(otraPos.fromArray(p,(j+1)*3),x-j);
   destinoQ.fromArray(q,k*4).normalize();
   if(y>k)destinoQ.slerp(otraQ.fromArray(q,(k+1)*4).normalize(),y-k);
   b.position.lerp(destinoP,peso);
   b.quaternion.slerp(destinoQ,peso);
   b.scale.lerp(escalaBase,peso);
  }
 }
 const otraPos=vec(),escalaBase=vec().set(1,1,1);
 // El cuerpo a cuatro patas sigue la cuesta y se tumba en las curvas (los clips son de suelo llano)
 function inclinarAstral(c,dt,anda){
  const k=1-Math.exp(-dt*9),v=c.rapidez;
  cuestaAstral+=((anda?clamp(Math.atan((piso(0,-1.9)-piso(0,1.9))/3.8),-.5,.5):0)-cuestaAstral)*k;
  curvaAstral+=((anda?clamp(-Math.atan(v*(c.giro||0)/9.8)*.6,-.32,.32):0)-curvaAstral)*k;
  if(Math.abs(cuestaAstral)<1e-4)cuestaAstral=0;if(Math.abs(curvaAstral)<1e-4)curvaAstral=0;
  giro.rotation.x=cuestaAstral;giro.rotation.z=curvaAstral;
 }
 // c.quieto lo dice la pelea de la aventura: sí, la guardia de reposo; no, el cuerpo está en otra cosa (un ataque con postura propia, una esquiva…)
 function andarAstraver(c,dt,libre,id,p,hit){
  if(!clipsAstrales)return;
  const abierto=!rival && typeof mundo!=='undefined' && mundo.abierto;
  const anterior=ciclosAstrales.indexOf(estadoAstral);
  const v=Math.max(0,c.rapidez);
  const golpe=libre && (id==='jab'||id==='cross');
  let modo='procedural';
  if(golpe)modo=id==='jab'?'Golpe1_Puno':'Golpe2_Puno';
  else if(libre && !c.accion){
   if(abierto && v>(anterior>=0?.3:.45)){
    const limites=[1.2,2.15,3.65];
    let nivel=Math.max(0,anterior);
    while(nivel<3 && v>limites[nivel]+.08)nivel++;
    while(nivel>0 && v<limites[nivel-1]-.08)nivel--;
    modo=ciclosAstrales[nivel];
   }else if(v<.13 && (c.quieto??!mundo?.abierto))modo=c.defensa?'Guardia_Defensa':'Guardia_Reposo';
  }
  const nivel=ciclosAstrales.indexOf(modo);
  if(modo!==estadoAstral){
   llevado=0;
   puente='';
   if(libre && !c.accion && estadoAstral){
    if(anterior>=0 && nivel<0)puente=anterior<2?'Caminar_Guardia':'Correr_Guardia';
    if(anterior<0 && nivel>=0)puente=nivel<2?'Guardia_Caminar':'Guardia_Correr';
   }
   duracionAstral=!estadoAstral?0:puente?clipsAstrales[puente].duracion:golpe?.105:.16;
   tiempoAstral=0;
   estadoAstral=modo;
  }
  tiempoAstral+=dt;
  const u=duracionAstral?clamp(tiempoAstral/duracionAstral):1;
  inclinarAstral(c,dt,nivel>=0);yo.conClip=modo!=='procedural';
  if(modo==='procedural' && u===1){
   guardarPose(previa);
   return;
  }
  guardarPose(procedural);
  restaurar=true;
  if(nivel>=0){
   const antesF=faseAstral,avanza=dt*v/pasosAstrales[nivel];
   faseAstral=(faseAstral+avanza)%1;
   pisaAstral[nivel].forEach((q,i)=>{if(u>.5&&((q-antesF)%1+1)%1<avanza)opc.alPaso?.((i<2?.13:.17)+.035*nivel,i%2)});
   aplicarClip(modo,faseAstral,1);
  }else if(golpe){
   const impacto=clamp(hit,.01,.99);
   const fase=p<impacto?.375*p/impacto:.375+.625*(p-impacto)/(1-impacto);
   aplicarClip(modo,clamp(fase),1);
  }else if(modo!=='procedural'){
   aplicarClip(modo,(tiempoAstral/clipsAstrales[modo].duracion)%1,1);
  }
  if(u<1){
   if(puente){
    aplicarClip(puente,u,1-smooth(clamp((u-.62)/.38)));
    acerca(smooth(clamp(u/.38)));
   }else{
    const progreso=golpe?Math.max(u,clamp(p/Math.max(hit,.01))):u;
    acerca(smooth(clamp(progreso)));
   }
  }
  guardarPose(previa);
 }

 function animate(c,dt){
  if(restaurar){mezclarPose(procedural,1);restaurar=false}
  dt=clamp(dt||1/60,.001,.05);
  if(rival){raiz.position.copy(c.pos);raiz.rotation.set(0,c.cara,0,'YXZ')}
  frente.copy(c.adelante);for(const g of LADO)if(g.omo.z||g.omo.y){g.omo.set(0,0,0);h['Brazo'+g.l].position.copy(g.hombro)}
h.Torso.position.copy(casa.Torso);h.Pecho.position.copy(casa.Pecho);
  const a=c.accion,id=a?.id||'',p=a?.p||0,hit=a?.hit||.45,t=c.tiempo,v=c.rapidez,z=zancada(Math.max(v,.02)),cor=z.correr*clamp(v/.6);momento(c,dt);const aire=S.aire,suelo=1-aire,{empuja,recoge,busca,larga,prep,comp,duro}=S,cr=S.vuela||S.tG<.4?S.corre:S.trote,parado=1-cr,cae=Math.max(0,comp)*(S.vuela?0:1);
  // ---- tiempos de los ataques ----
  const puño=id==='jab'||id==='cross',gancho=id==='upper',patada=id==='kick',vuelta=id==='tail',orbe=id==='orb',rayo=id==='ray',onda=id==='wave',dash=id==='dash';
  const lado=id==='jab'?-1:1,fis=puño||gancho||patada||vuelta;
  const arma=fis?pulse(p,0,hit*.52,hit*.58,hit*.92):0,pega=fis?pulse(p,hit*.56,hit*.98,hit+.07,Math.min(.99,hit+.42)):0,todo=a?pulse(p,0,.16,.72,1):0;
  const junta=orbe?pulse(p,0,.2,.33,hit*.98):rayo?pulse(p,0,hit*.55,hit*.62,hit):onda?pulse(p,0,.24,.33,hit*.96):0,lanza=orbe?pulse(p,hit*.72,hit,.7,.97):rayo?pulse(p,hit*.6,hit,.8,.985):0,abre=onda?pulse(p,hit*.72,hit+.03,.7,1):0;
  const retro=orbe?pulse(p,hit,hit+.06,hit+.1,hit+.34):rayo&&p>=hit?lanza*(.32+.05*Math.sin(t*41)):0,corre=dash?pulse(p,0,.16,.55,.98):0,apunta=(orbe||rayo)?Math.max(junta,lanza):0;
  const fuerza=c.aturdido||0,carga=c.carga||0,saluda=c.saludo||0,ko=c.ko||0,bajo=(c.bajo||0)*Math.max(pega,arma*.6);
  // ---- peso, inercia y salto ----
  const ac=clamp((v-vAntes)/dt/(grande?16:12),-1,1);if(!fresco)empuje(ac*(ac<0?.62:.42)*suelo,dt);vAntes=v;const pesa=muelles[0].x,frena=Math.max(0,-pesa);
  const banda=ladeo(-c.viraje*(.1+.24*cor),dt),paseo=clamp(v/(grande?.7:.4)),tiembla=(carga*.7+(rayo?.8*lanza:0))*(.012*Math.sin(t*47)+.008*Math.sin(t*73));
  const libre=clamp(1-Math.max(carga,ko,saluda*.5))*(1-todo)*suelo,quieto=(1-paseo)*libre,ocupa=Math.max(patada||vuelta?todo:todo*(1-clamp(paseo*1.6)),carga,ko);
  calma=quieto>.9?calma+dt:0;
  gwS=lerp(gwS,suelo*(1-ocupa),1-Math.exp(-dt*(ocupa>.5?26:15)));if(fresco)gwS=1;pisa=S.vuela?0:S.toca||fresco?1-ocupa:lerp(pisa,1-ocupa,1-Math.exp(-dt*(ocupa>.5?26:15)));const gw=gwS,pasea=Math.max(paseo,clamp(Math.abs(c.giro)/2.5)*(1-ocupa))*suelo;
  // reposo: respira, cambia el peso de pierna y mira alrededor
  const foco=!rival&&!a?mundo.foco?.():null,oye=foco?.habla;VI.jadeo=clamp(VI.jadeo+(v>ficha.velocidad*.82&&!(c.nado>.3)?dt/11:-dt/5));VI.aire+=dt*(grande?1.75:2.5)*(1+1.5*smooth(VI.jadeo*1.4)*(1-paseo));
  if(foco){v1.set(foco.x-c.pos.x,foco.y-(mundo.alto?.()||0)-c.pos.y-ficha.altura*.72,foco.z-c.pos.z);const w=Math.atan2(v1.x,v1.z)-Math.atan2(c.adelante.x,c.adelante.z),g=Math.atan2(Math.sin(w),Math.cos(w));VI.mx=clamp(g,-.85,.85);VI.my=clamp(-Math.atan2(v1.y,Math.hypot(v1.x,v1.z)),-.5,.42)}
  VI.k=lerp(VI.k,foco?1-.45*cor:0,1-Math.exp(-dt*4));VI.fx=lerp(VI.fx,(VI.mx||0)*VI.k,1-Math.exp(-dt*7));VI.fy=lerp(VI.fy,(VI.my||0)*VI.k,1-Math.exp(-dt*7));
  if(oye){calma=0;if(oye!==VI.frase){VI.frase=oye;VI.tF=0;VI.n=(VI.n*5+oye.texto.length)%7}}else VI.frase=null;VI.tF+=dt;
  // cada frase la escucha de una manera: asiente, ladea la cabeza, se lleva la mano al pecho, se inclina a oír mejor o baja la mirada un momento
  const oyeK=n=>oye?pulse(VI.tF,.25,.75,n===0?1.7:3,n===0?2.2:3.8)*quieto:0,asiente=VI.n===0||VI.n===5?oyeK(0)*Math.sin(VI.tF*8.5):0,ladeaO=VI.n===1||VI.n===6?oyeK(1):0,alPecho=VI.n===2?oyeK(1):0,seInclina=VI.n===3?oyeK(1):0,bajaMira=VI.n===4?oyeK(1):0;
  // y si nadie le habla y está un rato quieto, se entretiene
  const rato=calma%44,oc=(x,y)=>grande||rato<x||rato>y?0:pulse(rato,x,x+.5,y-.6,y)*quieto,curiosea=oc(4,6.6),bosteza=oc(14.4,17.6),miraMano=oc(24.4,28.4),mece=oc(29.6,32.4),rasca=oc(38,41);
  VI.cuesta=lerp(VI.cuesta,clamp(piso(0,.8)-piso(0,-.8),-.7,.7)*suelo*(1-C4.k),1-Math.exp(-dt*6));
  const resp=Math.sin(VI.aire)*(1+1.6*VI.jadeo),cicloP=Math.sin(t*(grande?.62:.85)),apoyo=quieto*(smooth(cicloP*1.6+.5)*2-1),ojeo=quieto*(smooth(Math.sin(t*.43)*3-1.5)-smooth(-Math.sin(t*.43+.6)*3-1.5));
  const gesto=(grande?pulse(calma%19,9,9.7,11.6,12.5):pulse(rato,9,9.7,11.6,12.5)+pulse(rato,33.6,34.2,36.4,37.2))*quieto;
  // ---- marcha: cada pierna en su punto del paso ----
  const fase=c.fasePaso/TAU+S.des;let sw=0;
  for(const g of LADO){g.u=((fase+(g.s<0?.5:0))%1+1)%1;g.apoyaAntes=g.apoya;g.apoya=g.u<z.d;g.v=g.apoya?0:(g.u-z.d)/(1-z.d);g.ba=-Math.sin(TAU*(g.u-z.d/2));sw+=g.s*g.ba*.5}
  const medio=4*PI*(LADO[0].u-z.d/2),marcha=paseo*gw;
  // hacia dónde anda respecto a su cuerpo (solo lo dice la pelea; si no, siempre de frente): el camino del pie se gira hacia ahí
  const MX=c.marcha?c.marcha.x*(1-C4.k):0,MZ=c.marcha?lerp(c.marcha.z,1,C4.k):1,LAT=Math.abs(MX)*marcha,ygira=.5*MX*clamp(MZ*3+.7,-1,1)*marcha;
  const rebota=(lerp(.016*Math.cos(medio),-(grande?.05:.085)*Math.cos(medio),cor)*L+(grande?.035:.06)*L*cor)*marcha;
  const guiña=-lerp(.17,.27,cor)*sw*marcha-S.guia*aire*(.3*cr*(1-.3*busca)+.07*parado),rueda=-.075*Math.cos(TAU*(LADO[0].u-z.d/2))*marcha*(1-.4*cor),vaiven=.045*L*Math.cos(TAU*(LADO[0].u-z.d/2))*marcha*(1-cor);
  const agacha=L*(.022+.05*cor*marcha+.1*carga+.05*fuerza+.16*frena+.12*arma*(gancho?1.7:1)-.06*pega*(gancho?1:0)+.06*pega*(puño?1:0)+.2*junta*(onda?1:.35)-.05*abre+.22*corre+.3*bajo+.012*resp*quieto+.022*Math.abs(apoyo)+.5*ko);
  // ---- tronco ----
  const inc=(.05*paseo+(grande?.36:.24)*cor*marcha)*MZ+1.05*pesa*MZ+.34*VI.cuesta*paseo,mete=1-Math.exp(-dt*(a?34:S.vuela||prep||S.tG<.35?28:18)),tr=dobla(S.vuela?0:clamp(comp,0,1.3),dt);
  const gira=(b,x,y,zz)=>{q1.setFromEuler(e.set(x,y,zz));fresco?b.quaternion.copy(q1):b.quaternion.slerp(q1,mete)};
  const cuerpoY=puño?lado*(.52*arma-.78*pega):gancho?(.38*arma-.45*pega):patada?-.35*arma+.5*pega:orbe?-.62*junta+.24*lanza:0;
  gira(h.Cadera,.45*inc+.46*tr+.42*duro+.12*carga+.35*corre+(gancho?.3*arma-.18*pega:patada?-.34*pega-.08*arma:.1*pega)-.1*lanza+.13*retro*0-.16*fuerza+(onda?.2*junta-.2*abre:0)+empuja*lerp(-.13,.1,cr)+recoge*S.cuanto*lerp(.2,.02,cr)+busca*lerp(.06,-.1,cr)+.12*larga+.35*bajo,guiña+ygira+.38*cuerpoY,banda*.55+rueda+.05*apoyo+tiembla+.05*S.lado*parado*recoge);
  gira(h.Torso,.3*inc+.36*tr+.24*duro+.05*resp*quieto*.3+.1*VI.jadeo*quieto+.12*curiosea-.14*bosteza+.13*seInclina+.05*miraMano+(gancho?.22*arma-.2*pega:puño?.07*arma+.12*pega:patada?-.1*pega:0)+.1*junta-.12*abre-.12*fuerza-empuja*lerp(.1,.02,cr)+recoge*S.cuanto*lerp(.16,.08,cr)+.04*busca+.15*corre+.02*Math.cos(medio-.7)*marcha,-.62*guiña-.5*ygira+.3*cuerpoY,-.5*rueda-.055*apoyo+.22*banda+.1*mece*Math.sin(t*4.2)-.09*rasca);
  gira(h.Pecho,.25*inc+.26*tr+.1*duro+.028*resp*(1-cor)+.1*carga+(gancho?.2*arma-.3*pega:puño?.1*pega:patada?.24*pega:0)+.1*junta+.1*lanza-.26*retro-.32*abre-.26*fuerza-empuja*lerp(.14,.08,cr)+recoge*S.cuanto*lerp(.12,.08,cr)-.04*busca-.1*larga+.12*corre+.035*Math.cos(medio-1.1)*marcha-.24*bosteza,-1.02*guiña-.5*ygira+.42*cuerpoY+.1*c.viraje,-.75*rueda-.03*apoyo+.2*banda+tiembla*1.4);
  const ancho=1+.013*resp*(1+1.2*cor)+.03*junta;h.Pecho.scale.set(ancho,1,ancho*1.006);
  // salto: gira un poco sobre sí mismo y, en la patada giratoria, da la vuelta entera
  const vueltaY=vuelta?TAU*smooth((p-.1)/.72)-.28*pulse(p,0,.09,.12,.26):0;giro.rotation.y=vueltaY;
  if(!grande){const k=.07*empuja+.03*busca-.09*clamp(comp,0,1.2);giro.scale.set(1-k*.5,1+k,1-k*.5)}   // el pequeño es blandito: se estira y se achata un pelín
  // ---- dónde quiere pisar cada pie ----
  P.c.set((vaiven+.075*L*apoyo)*(1)+.1*L*mece*Math.sin(t*4.2)+tiembla*2,ALTO-hunde(agacha,dt)+rebota,sitio.Cadera.z+(.05*inc*L)*marcha-.1*frena*L+(puño||gancho?.12*pega-.07*arma:patada?-.06*pega:0)*L-.05*retro*L-.13*L*(S.vuela?0:clamp(comp,0,1.2))*lerp(1,.4,cr));
  P.c.y+=bote.x*L;
  R.c.copy(h.Cadera.quaternion);
  const estrecha=lerp(lerp(grande?.72:.9,grande?.5:.72,paseo),grande?.28:.55,cor),puntaA=(.42+.42*cor)*paseo,talonA=(.27-.2*cor)*paseo,salto=(grande?lerp(.1,.3,cor):lerp(.12,.3,cor))*L;
  raiz.updateWorldMatrix(true,false);
  for(const g of LADO){
   const s=g.s,ancha=g.pie.x*lerp(estrecha,1,.8*LAT),z0=sitio.Cadera.z+(grande?.0:.02)*L-.05*L*cor;let zz,y=0;
   // camino del pie: en el suelo retrocede con el mundo; al aire sale con la velocidad que llevaba y ya vuelve hacia atrás al posarse
   const amp=z.amp*clamp(pasea/.25)*(v>.05?1:0),sale=Math.min(2*amp*(1-z.d)/z.d,3*amp);
   if(g.apoya)zz=amp*(1-2*g.u/z.d);else{const w=g.v,q=w*w,cc=q*w;zz=amp*(-4*cc+6*q-1)-sale*(2*cc-3*q+w);y=salto*Math.sin(PI*w**lerp(.85,.66,cor))*clamp(pasea/.3)}
   const x0=ancha+zz*MX,zq=z0+zz*MZ-s*.1*L*LAT,st=g.u/z.d,rueda=MZ*(g.apoya?-talonA*(1-smooth(st/.22))+puntaA*smooth((st-.46)/.54):lerp(puntaA+(.35+.35*cor)*pulse(g.v,0,.2,.3,.62)*paseo,-talonA,smooth(g.v/.82)));
   if(S.toca){g.apoya?raiz.worldToLocal(v2.copy(g.ult)):v2.copy(g.pose);g.dx=v2.x-x0;g.dy=g.apoya?0:v2.y-y;g.dz=v2.z-zq;g.dg=g.gira-rueda;g.fijo=false;g.apoyaAntes=g.apoya}   // cae: el pie se queda donde ha tocado
   v1.set(x0+g.dx,y+g.dy,zq+g.dz).applyMatrix4(raiz.matrixWorld);
   if(g.apoya&&pisa>.55){
    if(!g.fijo||!g.apoyaAntes){if(!g.apoyaAntes){g.dx=g.dz=0;v1.set(x0,0,zq).applyMatrix4(raiz.matrixWorld);if(pasea>.25&&C4.k<.5&&!ciclosAstrales.includes(estadoAstral))opc.alPaso?.((grande?.2:.13)+.1*cor,s<0?1:0)}g.planta.copy(v1);g.fijo=true}
    if(g.planta.distanceTo(v1)>.13*PIERNA)g.planta.lerp(v1,1-Math.exp(-dt*10));
    g.meta.copy(g.planta)
   }else{
    if(g.fijo){g.fijo=false;raiz.worldToLocal(v2.copy(g.planta));g.dx=v2.x-x0;g.dz=v2.z-zq}
    const k=Math.exp(-dt*11);g.dx*=k;g.dz*=k;g.meta.copy(v1)
   }
   {const k=Math.exp(-dt*13);g.dy*=k;g.dg*=k}
   if(S.despega){raiz.worldToLocal(g.pose.copy(g.ult));g.giraPose=g.gira;g.agarra=S.salta&&(S.corre<.5||s===-S.guia)&&g.pose.y-S.suelo<.12*L;g.planta.copy(g.ult)}
   raiz.worldToLocal(g.meta);g.gira=rueda+g.dg;
   // postura de las piernas cuando no camina: guardia, patadas, salto, carrera corta de la esquiva
   const del=puño||gancho?(s===-lado?.26:-.24):orbe||rayo?(s>0?.2:-.24):0,abierta=(orbe||rayo||onda||carga?1.08:1)*(1+.12*carga);let px=g.pie.x*(grande?.8:.95)*abierta,py=0,pz=z0+del*L*(todo||1)+(s>0?.05:-.05)*L*carga*0,pg=0;
   const deCadera=(x,yy,zq,w,ang=0)=>{px=lerp(px,P.c.x+s*x*L,w);py=lerp(py,P.c.y+yy*L-g.pie.y,w);pz=lerp(pz,P.c.z+zq*L,w);pg=lerp(pg,ang,w)};
   if(del<0)pg=.32*Math.max(pega,lanza,.4*todo);
   if(patada&&s<0){deCadera(.16,-.36-.2*(1-arma),.42,Math.max(arma,pega),.5);deCadera(.06,grande?-.06-.35*bajo:-.1,1.02,pega,-1.05)}
   if(vuelta&&s<0){deCadera(.55,-.5,.05,arma,.4);deCadera(.92,(grande?-.16:.04)-.35*bajo,.36,pega,.1)}
   if(S.vuela){
    const guia=s===S.guia,q=S.cuanto,pedal=t*8.5+(guia?0:PI);
    if(parado>0){   // salto en el sitio: las dos piernas a la vez, una un poco más recogida
     deCadera(.2,-1.05,-.1,empuja*parado,1.1);
     deCadera(grande?.2:.3,lerp(-.95,guia?(grande?-.5:-.4):grande?-.62:-.5,q),guia?.24:.02,recoge*parado,guia?.3:.62);
     if(busca>0){px=lerp(px,ancha,busca*parado);py=lerp(py,P.c.y-1*L-g.pie.y,busca*parado);pz=lerp(pz,z0+.03*L,busca*parado);pg=lerp(pg,.42,busca*parado)}
    }
    if(cr>0){   // salto corriendo: zancada en el aire
     guia?deCadera(.14,-.5,.4,empuja*cr,.25):deCadera(.13,-.93,-.5,empuja*cr,1.15);
     guia?deCadera(.15,lerp(-.8,-.6,q),.5,recoge*cr,.02):deCadera(.15,lerp(-.75,-.58,q),-.48,recoge*cr,1.05);
     guia?deCadera(.13,-.94,.34,busca*cr,grande?-.12:.1):deCadera(.14,-.62,-.34,busca*cr,.9)
    }
    deCadera(.22,-.72+.13*Math.sin(pedal),.05+.26*Math.cos(pedal),larga,.45)
   }
   if(corre)deCadera(.2,s>0?-.62:-.74,s>0?.5:-.55,corre*.9,s>0?-.1:1.1);
   if(duro>0&&grande&&s<0){px=lerp(px,g.pie.x,duro);pz=lerp(pz,z0-.42*L,duro);pg=lerp(pg,.85,duro)}
   v3.set(px,Math.max(S.suelo,py),pz);
   if(fresco){g.pose.copy(v3);g.giraPose=pg}else{const k=1-Math.exp(-dt*(a?30:S.vuela?lerp(15,24,Math.max(empuja,busca)):15));g.pose.lerp(v3,k);g.giraPose=lerp(g.giraPose,pg,k)}
   if(S.vuela){
    g.pose.y=Math.max(g.pose.y,S.suelo);
    // Al despegar el pie sigue en el suelo mientras la pierna alcanza: primero se levanta el talón y lo último que se va son los dedos
    if(g.agarra){
     raiz.worldToLocal(v3.copy(g.planta));const sobra=v1.copy(g.cadera).applyQuaternion(R.c).add(P.c).distanceTo(v3)-.965*L-g.pie.y,q=sobra/g.punta;
     if(q>.9||S.t>.16)g.agarra=false;else{g.pose.copy(v3);g.giraPose=Math.max(g.giraPose,Math.asin(clamp(q)))}
    }
   }
   g.meta.lerp(g.pose,1-pisa);g.gira=lerp(g.giraPose,g.gira,pisa);raiz.localToWorld(g.ult.copy(g.meta));
   // del punto que pisa al tobillo: el pie rueda sobre el talón o sobre los dedos
   const dz=g.gira>0?g.punta:talonZ,cs=Math.cos(g.gira),sn=Math.sin(g.gira),plano=clamp(1-(g.meta.y-S.suelo-.02*L)/(.25*L));
   v2.set(g.meta.x,g.meta.y+lerp(g.pie.y,g.pie.y*cs+dz*sn,plano),g.meta.z+lerp(0,dz+g.pie.y*sn-dz*cs,plano));
   // en cuesta, cada pie se apoya a la altura y con la inclinación que tenga el suelo ahí
   const pi=S.vuela||C4.k>=1?0:piso(g.meta.x,g.meta.z),cu=S.vuela||C4.k>=1?0:-Math.atan((piso(g.meta.x,g.meta.z+.25*L)-piso(g.meta.x,g.meta.z-.25*L))/(.5*L)),kp=fresco?1:1-Math.exp(-dt*20);
   g.piso=lerp(g.piso||0,clamp(pi,-.3*L,.42*L)*(1-S.aire),kp);g.incl=lerp(g.incl||0,clamp(cu,-.5,.5)*plano*(1-S.aire),kp);v2.y+=g.piso;g.gira+=g.incl;g.meta.copy(v2)
  }
  // la cadera baja lo justo para que ninguna pierna apoyada tenga que estirarse de más
  let pide=0;for(const g of LADO){
   v1.copy(g.cadera).applyQuaternion(R.c).add(P.c);const hz=Math.hypot(v1.x-g.meta.x,v1.z-g.meta.z),max=g.meta.y+Math.sqrt(Math.max(.05*L*L,(.988*L)**2-hz*hz)),w=(g.apoya?1:smooth((g.v-.72)/.28))*pisa+(1-pisa)*(S.vuela?0:1)*(g.pose.y<.05*L?1:0);
   pide=Math.max(pide,(v1.y-max)*w)
  }
  snap=fresco?pide:lerp(snap,pide,1-Math.exp(-dt*(pide>snap?48:16)));P.c.y-=clamp(snap,0,.3*L);
  h.Cadera.position.copy(P.c);
  // ---- piernas ----
  for(const g of LADO){
   const s=g.s,j=v1.copy(g.cadera).applyQuaternion(R.c).add(P.c),d=v2.copy(g.meta).sub(j),n=clamp(d.length(),.3*L,.9992*L);d.normalize();
   const polo=v3.set(s*(.16+.1*carga),d.z+.12,Math.max(.05,-d.y)).applyAxisAngle(Y.set(0,1,0),guiña*.6);polo.addScaledVector(d,-polo.dot(d)).normalize();
   const u=(g.Lm*g.Lm-g.Lp*g.Lp+n*n)/(2*n),r=Math.sqrt(Math.max(0,g.Lm*g.Lm-u*u));
   const muslo=v4.copy(d).multiplyScalar(u).addScaledVector(polo,r),pant=j.copy(d).multiplyScalar(n).sub(muslo);   // j ya no se usa
   base(q1,muslo,recto(muslo,d,polo)).multiply(g.qm);h['Muslo'+g.l].quaternion.copy(q3.copy(R.c).invert().multiply(q1));
   base(q2,pant,recto(pant,d,polo)).multiply(g.qp);h['Pant'+g.l].quaternion.copy(q3.copy(q1).invert().multiply(q2));
   q1.setFromEuler(e.set(g.gira,s*(.1-.06*cor),0));h['Pie'+g.l].quaternion.copy(q3.copy(q2).invert().multiply(q1));
   h['Dedos'+g.l].quaternion.setFromAxisAngle(X.set(1,0,0),-clamp(g.gira,-.1,.9)*.85*smooth(1-(g.meta.y-S.suelo-g.pie.y)/(.3*L))+.3*empuja*(g.agarra?0:1)-.14*busca)
  }
  // ---- brazos ----
  const cadena=(k,b,pp,rp)=>{P[k].copy(b.position).applyQuaternion(rp).add(pp);R[k].copy(rp).multiply(b.quaternion)};
  cadena('t',h.Torso,P.c,R.c);cadena('p',h.Pecho,P.t,R.t);
  const centro=v4.set(0,HOMBROS,0).add(P.p),sigue=1-Math.exp(-dt*(a?(pega>.05?62:34):S.vuela?lerp(13,42,empuja):prep?34:22));
  const invP=Q().copy(R.p).invert(),C0=centro.clone();
  for(const g of LADO){
   const s=g.s,op=-g.ba,fr=op*Math.cos(.35)+Math.cos(TAU*(g.u-z.d/2))*Math.sin(.35);   // el brazo va al revés que su pierna y un poco tarde
   const br=lerp(lerp(.03,.42,paseo),1.02,cor)*fr*gw*suelo+.1*cor+.25*frena+.03*Math.sin(t*1.1+s)*quieto-.05*apoyo*s;
   const abd=(grande?lerp(.52,.34,cor):lerp(.7,.5,cor))+.035*resp*quieto+.25*frena+.08*Math.abs(banda)+.02*apoyo*s,dobla=lerp(lerp(grande?.26:.3,.5,paseo),1.5,cor)+.32*Math.max(0,fr)*cor*gw+.04*resp*quieto;
   // reparto natural (en el pecho) → mano respecto al centro de los hombros, en largos de brazo
   q1.setFromEuler(e.set(-br,s*-.12*cor,s*abd));q2.setFromAxisAngle(X.set(1,0,0),-dobla);
   const m=v1.set(0,-g.La,0).applyQuaternion(q1),f=v2.set(0,-g.Lb,0).applyQuaternion(q2.premultiply(q1)),k0=v3.set(0,0,-1).applyQuaternion(q1);
   m.add(f).add(g.hombro).applyQuaternion(R.p).add(P.p).sub(C0).divideScalar(A);k0.applyQuaternion(R.p);
   let mu=-.12-.25*cor*Math.max(0,-fr);const co=k0;
   const va=(x,y,zz,w,kx=.5,ky=-.7,kz=-.5,mm=0)=>{if(w<=0)return;m.lerp(v2.set(s*x,y,zz),w);co.lerp(v2.set(s*kx,ky,kz),w);mu=lerp(mu,mm,w)};
   const mira=c.inclinacion||0,alza=Math.sin(mira),B=grande?0:.12;
   // salto: atrás al coger impulso, lanzados hacia arriba al despegar, abiertos para el equilibrio y abajo al frenar la caída
   if(prep)va(.5,-.62,-.86,prep*lerp(1,.45,cr),.6,.6,-.7,.35);
   if(S.vuela){
    const del=s===S.guia?-1:1,uno=s===S.guia?1:0,aspa=t*11+s*1.1;
    va(grande?.42+.12*uno:.85,grande?1-.2*uno:.75,grande?.55:.6,empuja*parado*.96,.8,-.5,-.3,.1);
    va(del>0?.36:.62,del>0?.36:-.42,del>0?.95:-.82,empuja*cr*.95,.6,-.6,-.5,del>0?-.2:.3);
    va(grande?1:1.12,.3-.14*uno,.42,recoge*parado*.9,.4,-.9,-.4,.1);
    va(del>0?.74:1.08,del>0?.16:.12,del>0?.78:-.42,recoge*cr*.92,.4,-.9,-.4,.05);
    va(grande?1.08:1.15,.46+.06*uno,.12,busca*parado*.85,.3,-1,-.5,.35);
    va(1.08,.2,del*.36,busca*cr*.8,.3,-1,-.5,.2);
    va(1.06,.42+.34*Math.sin(aspa),.38*Math.cos(aspa),larga,.3,-1,-.5,.2)
   }else if(cae>0){
    va(.52,-.56,grande?.46:.6,Math.min(1,cae)*parado*.9*(1-prep),.9,-.1,-.5,-.2);
    if(duro>0&&(s<0||!grande)){v2.set(s*(grande?.32:.5)*L,.05*L,P.c.z+(grande?.62:1.1)*L).sub(C0).divideScalar(A);va(s*v2.x,v2.y,v2.z,duro,.9,.2,-.5,-1.1)}   // caída fuerte: pone la mano en el suelo
   }
   va((grande?.66:.95)+.02*Math.sin(t*31+s)*carga,grande?-.62:-.45,.16,carga*.92,.5,.1,-.9,-.35);
   va(.72,-.12,.22,fuerza*.8,.6,-.5,-.6,.4);
   if(puño&&a.lanza){if(s<0){va(.62,.78,-.62,arma,.7,.5,-.6,-.6);va(-.05,.12+.5*Math.sin(-(c.inclinacion||0)),1.1+B,pega,.8,-.4,-.2,-.35)}else{va(.12,.06,1,arma,.6,-.6,-.2,-.2);va(.62,-.4,-.62,pega,.6,-.2,-.8,.2)}}
   else if(puño){const mio=s===lado;va(mio?.46:.3,mio?-.2:-.12,mio?-.16:.44,arma,.7,-.2,-.7,mio?-.1:.1);if(mio)va(-.06,.02-.62*bajo,1.06+B,pega,.8,-.55,-.1,.08);else va(.42,-.24,.02,pega,.6,-.3,-.8)}
   if(gancho){if(grande){const mio=s<0;va(mio?.3:.34,mio?-.72:-.1,mio?.02:.42,arma,.4,-.4,-.8);if(mio)va(.02,.62-.8*bajo,.7,pega,.5,-.7,.1,.2);else va(.5,-.36,-.3,pega)}else va(.62,-.2,-.66,Math.max(arma*.7,pega),.5,-.2,-.8,.3)}
   if(patada)va(s<0?.62:.42,s<0?-.2:.02,s<0?-.42:.46,Math.max(arma*.8,pega),.6,-.5,-.5);
   if(vuelta)va(.92,.06,-.12*s,todo,.2,-1,-.3);
   if(orbe){const gz=t*7;m.lerp(v2.set(-.34+s*.13+.02*Math.cos(gz)*s,-.36+.02*Math.sin(gz),grande?.16:.95),junta);co.lerp(v2.set(s*.7,-.2,-.7),junta);mu=lerp(mu,-.25,junta);va(.13,.02+.8*alza,.98*Math.cos(mira)+B-.22*retro,lanza,.7,-.7,-.1,-1.05)}
   if(rayo){va(grande?.15:.26,-.16,grande?.46:1,junta,.8,-.5,-.3,-.5);va(.14+.012*Math.sin(t*53+s),.03+.86*alza,.98*Math.cos(mira)+B-.12*retro,lanza,.75,-.7,-.1,-1.1)}
   if(onda){va(grande?-.14:.12,-.05+.06*s,(grande?.4:1)+.05*s,junta,.8,-.4,-.2,-.2);va(.86,.42,.14,abre,.3,-1,-.4,-.7)}
   va(.44,-.32,-.72,corre,.5,-.2,-.6,.3);
   if(s<0)va(grande?.7:1.3,grande?.72:.5,.24,saluda,.9,-.7,-.1,-.2),saluda>0&&(m.x-=.13*saluda*Math.sin(t*10.5));
   if(!grande){   // lo que hace con las manos cuando está tranquilo o escuchando
    if(bosteza>0)va(1.16,.62+.03*Math.sin(t*13+s),.02,bosteza,.5,-.8,-.4,-.3);
    if(miraMano>0){if(s<0)va(-.02,.05+.02*Math.sin(t*2.3),.86,miraMano,.9,-.6,-.1,-.75+.55*Math.sin(t*1.9));else va(.12,-.32,.62,miraMano*.8,.8,-.5,-.3,-.2)}
    if(rasca>0&&s<0)va(1.02,.86+.05*Math.sin(t*27),.16+.05*Math.cos(t*27),rasca,.9,-.6,-.2,.3);
    if(mece>0)va(.8,-.5+.1*s*Math.sin(t*4.2),-.25+.4*Math.sin(t*4.2),mece*.8,.6,-.4,-.7);
    if(alPecho>0&&s<0)va(-.12,-.32,.6,alPecho,.9,-.5,-.1,.15);if(seInclina>0)va(.42,-.6,-.42,seInclina*.8,.6,-.2,-.8,.2);if(bajaMira>0)va(-.02,-.52,.56,bajaMira*.85,.9,-.4,-.3,.1+.12*Math.sin(t*5+s))
   }
   if(gesto>0)grande?s<0&&va(.16,-.2,.62,gesto,.8,-.7,-.1,.25+.12*Math.sin(t*2.2)):va(.5,.2+.03*Math.sin(t*9+s),.62,gesto,1,-.4,0,.2);
   va(.4,-.75,.15,ko);
   if(fresco){g.mano.copy(m);g.codo.copy(co);g.muñeca=mu}else{
    if(!a&&(S.vuela||prep||S.tG<.5)){   // el brazo gira alrededor del hombro, pasando por abajo o por delante, y a una velocidad posible
     const h0=w1.copy(g.hombro).applyQuaternion(R.p).add(P.p).sub(C0).divideScalar(A),d0=w2.copy(g.mano).sub(h0),d1=w3.copy(m).sub(h0),l0=d0.length(),l1=d1.length();d0.divideScalar(l0||1);d1.divideScalar(l1||1);
     let w=d0.angleTo(d1);if(w>(S.vuela||prep?1.6:2.3)){d0.z<-.3?d1.set(s*.35,-1,.3):d1.set(s*.35,.15,1);d1.normalize();w=Math.max(d0.angleTo(d1),.3)}
     const eje=w4.crossVectors(d0,d1);if(eje.lengthSq()>1e-6)d0.applyAxisAngle(eje.normalize(),Math.min(w*sigue*1.25,w,30*dt));
     g.mano.copy(d0).multiplyScalar(lerp(l0,Math.max(l1,.3),sigue)).add(h0)
    }else g.mano.lerp(m,sigue);
    g.codo.lerp(co,sigue);g.muñeca=lerp(g.muñeca,mu,sigue)}
   // codo por triángulos, del hombro a la mano
   const hb=v1.copy(g.hombro).applyQuaternion(R.p).add(P.p),d=v2.copy(g.mano).multiplyScalar(A).add(C0).sub(hb),n=clamp(d.length(),.34*A,.997*A);d.normalize();
   const polo=v3.copy(g.codo);polo.addScaledVector(d,-polo.dot(d)).normalize();
   if(!fresco){   // el codo nunca se da la vuelta de golpe: gira alrededor del brazo con un tope de velocidad
    const antes=w4.copy(g.polo).applyQuaternion(q1.setFromUnitVectors(g.dir,d));antes.addScaledVector(d,-antes.dot(d));
    if(antes.lengthSq()>1e-4){antes.normalize();const w=Math.atan2(X.crossVectors(antes,polo).dot(d),antes.dot(polo)),tope=dt*(a?45:15);if(Math.abs(w)>tope)polo.copy(antes).applyAxisAngle(d,clamp(w,-tope,tope))}
   }
   g.polo.copy(polo);g.dir.copy(d);
   const u=(g.La*g.La-g.Lb*g.Lb+n*n)/(2*n),r=Math.sqrt(Math.max(0,g.La*g.La-u*u)),alto=v4.copy(d).multiplyScalar(u).addScaledVector(polo,r),ante=hb.copy(d).multiplyScalar(n).sub(alto);
   base(q1,alto,recto(alto,d,polo)).multiply(g.qa);h['Brazo'+g.l].quaternion.copy(q3.copy(invP).multiply(q1));
   base(q2,ante,recto(ante,d,polo)).multiply(g.qb);h['Ante'+g.l].quaternion.copy(q3.copy(q1).invert().multiply(q2));
   h['Mano'+g.l].quaternion.setFromEuler(e.set(g.muñeca,0,-s*.12*cor))
  }
  // ---- cuello y cabeza: van firmes aunque el cuerpo se mueva, y miran ----
  const cabX=-.62*(c.inclinacion||0)*Math.max(apunta,.25)+.03*Math.sin(t*1.9)*quieto-.12*prep-empuja*lerp(.24,.08,cr)+.22*busca+.32*larga+.16*cae+.04*Math.cos(medio-1.5)*marcha+(gancho?(grande?-.25*pega+.1*arma:.75*pega-.3*arma):0)+.07*junta-.16*abre-.22*carga+.34*fuerza+.12*pesa+.3*bajo+(grande?.32:-.05)*gesto+.5*ko+.03*cor+VI.fy+.1*asiente-.42*bosteza+.3*miraMano+.1*curiosea+.3*bajaMira+.05*seInclina-.12*Math.max(0,VI.cuesta)+.03*resp*VI.jadeo*quieto,
   cabY=.55*ojeo*(1-VI.k)*(1-miraMano)+VI.fx-.2*miraMano+.42*c.viraje*(1-apunta)+(grande?-.2*gesto:0)+.18*cuerpoY*(fis?1:0),cabZ=-.12*c.viraje+(grande?.05:.12)*Math.sin(t*.7+1)*quieto*.6+.12*saluda+(grande?0:.16*gesto*Math.sin(t*3.1))+.3*curiosea*(rato<5.3?1:-1)*Math.min(1,Math.abs(rato-5.3)*3)+.27*ladeaO*(VI.n===1?1:-1)+.08*seInclina+.24*rasca+.02*rasca*Math.sin(t*27)-.13*mece*Math.sin(t*4.2)+tiembla*2;
  miraCab.setFromEuler(e.set(cabX,cabY,cabZ));fresco?R.cab.copy(miraCab):R.cab.slerp(miraCab,1-Math.exp(-dt*(a?24:grande?9:11)));
  const invPecho=invP;q1.copy(invPecho).multiply(R.cab);h.Cuello.quaternion.identity().slerp(q1,.42);
  R.n.copy(R.p).multiply(h.Cuello.quaternion);h.Cabeza.quaternion.copy(R.n).invert().multiply(R.cab);
  // la cabeza acompaña un poco tarde el bote del cuerpo
  h.Cabeza.position.copy(casa.Cabeza);h.Cabeza.position.y-=caeV(rebota*.35-.07*L*cae,dt)*.5;
  if(grande)braza(c,dt);else cuatroPatas(c,dt,!a&&carga<.05&&saluda<.05&&ko<.05&&fuerza<.1,quieto,ojeo);
  if(grande)andarAstraver(c,dt,!(c.nado>.01)&&!S.vuela&&carga<(c.quieto?.4:.05)&&saluda<.05&&ko<.05&&fuerza<.1,id,p,hit);
  raiz.updateMatrixWorld(true);cuelga(dt,t,Math.max(carga,2.6*C4.k*smooth(C4.gal-.6),1.8*bosteza,-1.4*curiosea,-.9*(foco?VI.k:0)*(1-cor)));
  U.energia.value=lerp(U.energia.value,Math.max(carga*(.75+.2*Math.sin(t*9)),junta,lanza,abre,.45*pega,.05+.05*Math.sin(t*1.4)),1-Math.exp(-dt*10));
  mirada(c,dt,!!a||c.correr>.8,Math.max(fuerza>.3?.72:0,ko,grande?.0:.0),Math.max(.28*pega,.3*carga,Math.min(.55,.4*cae+.2*larga),.24*lanza,grande?.06:0,gesto*(grande?.25:.5),bosteza*1.2,.55*rasca,.45*bajaMira));
  h.Cabeza.getWorldQuaternion(q1);v1.set(0,0,1).applyQuaternion(q1);
  const no=U.noche.value=raiz.userData.noche||0,oj=raiz.userData.ojos||(raiz.userData.ojos={p:vec(),v:vec(),cierre:0});oj.p.set(0,0,0);oj.v.copy(v1);oj.cierre=U.cierre.value;   // de dónde sale su luz en un sitio oscuro (aventura/luz.js)
  for(const o of halos){o.getWorldPosition(v2);oj.p.addScaledVector(v2,.5);v3.copy(cam.position).sub(v2).normalize();o.scale.setScalar(ojo.iris[3]*(5.4+3.4*no));o.material.opacity=(.1+.6*U.energia.value+.5*no)*smoothstepA(v3.dot(v1)+.25*no)*(1-U.cierre.value)}
  fresco=false
 }
 const smoothstepA=x=>smooth((x-.35)/.5);
 // Pierna o brazo por triángulos, desde la cadera y el pecho ya puestos (P.c y R.c, P.p y R.p). «meta»: tobillo o muñeca; «polo»: hacia dónde
 // dobla. Sin polo, la rodilla dobla hacia delante y el codo hacia atrás, vaya la pata hacia donde vaya
 let blando=1;   // cuánto sigue la rodilla a su sitio en cada cuadro: 1 del todo; menos, al despegar y al caer
 // La rodilla y el codo no dan la vuelta de golpe: como mucho, unos grados por cuadro
 const frenaGiro=(p,antes,d)=>{if(fresco)return;const a=p.angleTo(antes);if(a>topeGiro){p.lerp(antes,1-topeGiro/a);p.addScaledVector(d,-p.dot(d)).normalize()}};let topeGiro=.6;
 function pierna(g,meta,polo,gira,abre,dedos){
  const suelta=!polo;
  const j=v1.copy(g.cadera).applyQuaternion(R.c).add(P.c),d=meta.sub(j);let n=clamp(d.length(),.3*L,.9992*L);d.normalize();
  if(suelta&&!fresco&&g.largo){n=clamp(n,g.largo-topeGiro*.42*L,g.largo+topeGiro*.42*L);const a=d.angleTo(g.hacia);if(a>topeGiro*1.25)d.lerp(g.hacia,1-topeGiro*1.25/a).normalize()}g.largo=n;if(suelta&&blando<1)d.lerp(g.hacia,1-blando).normalize();g.hacia.copy(d);polo??=v3.set(g.s*.2,d.z+.1,Math.max(.05,-d.y));if(suelta&&blando<1)polo.normalize().lerp(g.rodilla,1-blando);polo.addScaledVector(d,-polo.dot(d)).normalize();if(suelta)frenaGiro(polo,g.rodilla,d);g.rodilla.copy(polo);
  const u=(g.Lm*g.Lm-g.Lp*g.Lp+n*n)/(2*n),r=Math.sqrt(Math.max(0,g.Lm*g.Lm-u*u)),muslo=v4.copy(d).multiplyScalar(u).addScaledVector(polo,r),pant=j.copy(d).multiplyScalar(n).sub(muslo);
  base(q1,muslo,recto(muslo,d,polo)).multiply(g.qm);h['Muslo'+g.l].quaternion.copy(q3.copy(R.c).invert().multiply(q1));
  base(q2,pant,recto(pant,d,polo)).multiply(g.qp);h['Pant'+g.l].quaternion.copy(q3.copy(q1).invert().multiply(q2));
  q1.setFromEuler(e.set(gira,abre,0));h['Pie'+g.l].quaternion.copy(q3.copy(q2).invert().multiply(q1));h['Dedos'+g.l].quaternion.setFromAxisAngle(X.set(1,0,0),-clamp(gira,-.1,.9)*.8*dedos)
 }
 function brazo(g,meta,polo){   // deja en q2 el giro del antebrazo
  const hb=v1.copy(g.hombro).add(g.omo).applyQuaternion(R.p).add(P.p),d=meta.sub(hb),n=clamp(d.length(),.34*A,.997*A);d.normalize();polo??=v3.set(g.s*.4,-d.z,Math.min(-.05,d.y));polo.addScaledVector(d,-polo.dot(d)).normalize();if(C4.k>.5)frenaGiro(polo,g.polo,d);g.polo.copy(polo);g.dir.copy(d);
  const u=(g.La*g.La-g.Lb*g.Lb+n*n)/(2*n),r=Math.sqrt(Math.max(0,g.La*g.La-u*u)),alto=v4.copy(d).multiplyScalar(u).addScaledVector(polo,r),ante=hb.copy(d).multiplyScalar(n).sub(alto);
  base(q1,alto,recto(alto,d,polo)).multiply(g.qa);h['Brazo'+g.l].quaternion.copy(q3.copy(R.p).invert().multiply(q1));
  base(q2,ante,recto(ante,d,polo)).multiply(g.qb);h['Ante'+g.l].quaternion.copy(q3.copy(q1).invert().multiply(q2))
 }
 // Dónde quedan el torso y el pecho según sus giros
 function pecho(){P.t.copy(h.Torso.position).applyQuaternion(R.c).add(P.c);R.t.copy(R.c).multiply(h.Torso.quaternion);P.p.copy(h.Pecho.position).applyQuaternion(R.t).add(P.t);R.p.copy(R.t).multiply(h.Pecho.quaternion)}
 // ---- a cuatro patas: el pequeño corre como un animal de verdad ----
 // Tres marchas que se funden según la velocidad: trote (las patas van en diagonal), medio galope (tres tiempos) y galope (dos y dos). Cada pata
 // tiene su momento del paso; mientras apoya, se queda clavada en su sitio del suelo, a la altura que tenga ahí. La cadera y los hombros son dos
 // masas: las patas que apoyan las empujan y, cuando no apoya ninguna, caen. La espalda se encoge justo antes de que pisen las de atrás y se
 // estira al soltarlas (Schilling y Hackert, 2006). Se funde con la postura de pie.
 const antes=new Map(),A4=Q(),B4=Q(),H4=Q(),eje=vec(0,0,1),mz=vec(),wa=vec(),wb=vec();
 const espalda=[casa.Torso.y,casa.Pecho.y,HOMBROS],MARCHAS=[[0,.5,.5,1],[0,.3,.35,.71],[0,.11,.46,.58]];   // trasera, trasera guía, delantera, delantera guía
 const espina=muelle(19,.62),tumbado=muelle(9,.7),baja4=muelle(15,.6);
 // altura del suelo de verdad bajo un punto de la lámina (0: a la altura de los pies)
 const piso=(x,z)=>{if(opc.dueño==='rival'||!mundo.sueloEn||S.vuela)return 0;raiz.localToWorld(wa.set(x,0,z));const h=mundo.sueloEn(wa.x,wa.z);return h===null?0:clamp((h-wa.y)/E,-.9,.9)};
 // brazada: tira deprisa con la pata estirada y vuelve despacio encogida. Devuelve z e y desde la cadera o el hombro
 const rema=(u,de,a,largo)=>{const q=u<.42?u/.42:1-(u-.42)/.58,g=lerp(de,a,smooth(q)),r=largo*(u<.42?.97:lerp(.97,.5,Math.sin(PI*(u-.42)/.58)));return [Math.cos(g)*r,-Math.sin(g)*r,g]};
 function cuatroPatas(c,dt,libre,quieto,ojeo){
  topeGiro=36*dt;const v=c.rapidez,abierto=opc.dueño!=='rival'&&typeof mundo!=='undefined'&&mundo.abierto,nada=c.nado||0;
  if(!S.vuela){
   if(abierto&&libre&&(v>(C4.va?.85:1.5)||nada>.25)){C4.va=true;C4.baja=.13}else if(C4.va&&((C4.baja-=dt)<=0||!libre))C4.va=false
  }else if(!libre)C4.va=false;
  C4.nado=fresco?nada:lerp(C4.nado,nada,1-Math.exp(-dt*9));const nd=smooth(C4.nado),tie=1-nd;
  // al salir del agua se sacude en cuanto se para; quieto un buen rato, también: primero la cabeza y, detrás, el cuerpo
  if(nada>.5)C4.mojado=true;else if(C4.mojado&&calma>.4&&calma<19){calma=19;C4.mojado=false}
  const ciclo=calma%44,estira=abierto?pulse(ciclo,19,19.6,21.9,22.5)*quieto*.4:0,sube=C4.va||estira>.02,tiembla=q=>pulse(ciclo-q,20.1,20.4,20.9,21.7)*quieto*Math.sin((ciclo-q)*34);
  if(estira>.1&&Math.abs(tiembla(0))>.55)mundo.sacude?.();
  C4.k=clamp(C4.k+dt*(sube?1/(C4.va?.22:.4):-1/(libre?.32:.13)));if(fresco)C4.k=C4.va?1:0;
  if(C4.k<=0){C4.des=0;C4.gal=0;for(const g of LADO)g.p4=g.d4=null;C4.c.y=C4.c.v=C4.h.y=C4.h.v=0;return}
  const peso=smooth(C4.k),z=galope(Math.max(v,.3)),on=clamp((v-.25)/1.1)*tie,air=S.aire*smooth(C4.k*1.5),{empuja,recoge,busca,comp,prep}=S,tierra=1-air;
  if(S.toca)C4.des=(((.45-c.fasePaso/TAU)%1)+1)%1;   // cae con las manos: el galope sigue desde ahí
  const f=((c.fasePaso/TAU+C4.des)%1+1)%1,avance=clamp((c.cadencia||TAU*z.f)*dt/TAU,0,.2);
  // qué marcha toca (0 trote, 1 medio galope, 2 galope) y con qué mano guía: la de dentro de la curva
  const quiereG=v<2?0:v<3?v-2:1+clamp((v-3)/.9);C4.gal+=clamp(quiereG-C4.gal,-3.2*dt,3.2*dt);if(fresco)C4.gal=quiereG;
  if(Math.abs(c.giro)>1.3&&(C4.gal<.4||S.vuela))C4.mano=c.giro>0?1:-1;
  const mi=Math.min(1,C4.gal|0),mk=C4.gal-mi,momentoDe=i=>lerp(MARCHAS[mi][i],MARCHAS[mi+1][i],mk),salta4=smooth(C4.gal);
  for(const g of LADO){
   const guia=g.s===C4.mano;g.p4??={q:momentoDe(+guia),fijo:false,ex:0,ez:0,planta:vec(),apoya:false};g.d4??={q:momentoDe(2+guia),fijo:false,ex:0,ez:0,planta:vec(),apoya:false};
   for(const [o,m] of [[g.p4,momentoDe(+guia)],[g.d4,momentoDe(2+guia)]]){const d=((m-o.q+.5)%1+1)%1-.5;o.q+=clamp(d,-1.7*dt,1.7*dt)}
  }
  // las dos masas: cada pata que apoya empuja con media onda; entre todas sostienen justo el peso
  const fuerza4=(k,ff)=>{let s=0;for(const g of LADO){const u=((ff-g[k].q)%1+1)%1;if(u<z.d)s+=Math.sin(PI*u/z.d)*PI/(4*z.d)}return s};
  for(const [m,k] of [[C4.c,'p4'],[C4.h,'d4']]){const n=5,h=dt/n,G=46*on*tierra;for(let i=0;i<n;i++){const a=G*(fuerza4(k,f-avance*(1-(i+.5)/n))-1)-34*m.y-6.4*m.v;m.v+=a*h;m.y=clamp(m.y+m.v*h,-.42,.42)}}
  // la espalda
  const pesa=muelles[0].x*tie,ondula=Math.cos(TAU*(f+.06)),dobla=espina(((1+.4*z.x)*ondula*salta4*on)*tierra+air*(-1.15*empuja-.75*recoge+.55*busca)+.5*prep-1.1*Math.min(0,pesa),dt);
  const cae=clamp(comp,0,1.2)*tierra,nariz=clamp(c.velocidadVertical*.17,-.5,.62)*air,W=(c.agua||0)/E,rem=Math.sin(TAU*f),respira=Math.sin(VI.aire)*(1+VI.jadeo);
  const sc=baja4(piso(0,-1.05)*tie,dt),sh=(C4.sh=fresco?piso(0,.95)*tie:lerp(C4.sh||0,piso(0,.95)*tie,1-Math.exp(-dt*16)));
  let yc=1.08+.1*on*tierra+C4.c.y-.13*cae-.16*prep-.3*nariz+.3*estira+.012*respira+sc-.5*Math.max(0,pesa),yh=1.24+.06*on*tierra+C4.h.y-.42*cae-.1*prep+.75*nariz-.66*estira+.02*respira+sh+.55*Math.max(0,pesa)-.75*Math.max(0,-pesa);
  yc=lerp(yc,W-.92+.04*Math.sin(TAU*2*f)+.1*clamp(v/1.4),nd);yh=lerp(yh,W-.42+.05*Math.sin(TAU*2*f+1.2),nd);
  const largo=1.16-.13*clamp(dobla,-1.2,1.2);   // al estirarse se alarga un poco, y al encogerse se acorta
  const g1=1.22-.26*dobla,g2=1.24+.04*dobla,g3=1.26+.24*dobla-.25*estira;let mas=0;
  for(let i=0;i<5;i++){const a=g1+mas,b=g2+mas,q=g3+mas,y=espalda[0]*largo*Math.cos(a)+espalda[1]*largo*Math.cos(b)+espalda[2]*Math.cos(q)-.11*Math.sin(q)-(yh-yc),dy=-espalda[0]*largo*Math.sin(a)-espalda[1]*largo*Math.sin(b)-espalda[2]*Math.sin(q)-.11*Math.cos(q);mas=clamp(mas-y/dy,-.9,.55+.55*estira)}
  for(const b of huesos){let q=antes.get(b);if(!q)antes.set(b,q={p:vec(),q:Q()});q.p.copy(b.position);q.q.copy(b.quaternion)}
  // en las curvas se tumba lo que pide la física (fuerza hacia fuera contra peso) y la espalda se arquea hacia donde va
  const vir=c.viraje*Math.max(on,.3,.7*nd),curva=tumbado(clamp(-Math.atan(v*(c.giro||0)/9.8)*.8,-.5,.5)*tierra*(1-.6*nd),dt),tumba=curva+.2*tiembla(.12)+.09*rem*nd;
  // al trotar, la cadera y los hombros giran al revés uno de otro; al galopar, apenas
  const ladea=(.05+.05*(1-salta4))*Math.cos(TAU*(f-z.d/2))*on*tierra,rueda4=.045*Math.sin(TAU*(f-z.d/2))*on*tierra,giraA=(sale,a,y,zz)=>{sale.setFromEuler(e.set(a,y,0));return sale.premultiply(q3.setFromAxisAngle(eje,zz))};
  giraA(R.c,g1+mas,-.28*vir+ladea-.07*rem*nd,tumba+rueda4);giraA(A4,g2+mas,-.02*vir,tumba);giraA(B4,g3+mas,.26*vir-ladea+.07*rem*nd,tumba*.9-rueda4);
  h.Torso.position.multiplyScalar(largo);h.Pecho.position.multiplyScalar(largo);P.c.set(0,yc,-1.08+.1*dobla-.12*prep+.1*estira);h.Cadera.position.copy(P.c);h.Cadera.quaternion.copy(R.c);h.Torso.quaternion.copy(q1.copy(R.c).invert().multiply(A4));h.Pecho.quaternion.copy(q1.copy(A4).invert().multiply(B4));pecho();
  // la cabeza se queda quieta aunque el cuerpo bote: solo asiente un poco cuando pisan las de delante
  const mirar=.05+.075*Math.cos(TAU*(f-.62))*salta4*on*tierra-.04*z.x*on-clamp(c.velocidadVertical*.05,-.2,.22)*air+.16*cae-.34*estira+.08*prep-.2*Math.max(0,-pesa)-.24*nd+.03*Math.sin(TAU*2*f)*nd;
  H4.setFromEuler(e.set(mirar+.6*VI.fy,.8*VI.fx+.5*vir+.3*ojeo*(1-2*estira)+.12*tiembla(.03),tumba*.35+.5*tiembla(0)));q1.copy(R.p).invert().multiply(H4);h.Cuello.quaternion.identity().slerp(q1,.5);R.n.copy(R.p).multiply(h.Cuello.quaternion);h.Cabeza.quaternion.copy(R.n).invert().multiply(H4);h.Cabeza.position.copy(casa.Cabeza);
  v1.set(0,-(C4.h.y-.0)*.5*on,0).applyQuaternion(q1.copy(R.n).invert());h.Cabeza.position.add(v1);
  // al despegar, al caer y al frenar, cada pata va de donde estaba a donde toca sin saltos: y, z y giro, medidos desde la cadera o el hombro
  const suave=S.vuela||S.tG<.3?1-Math.exp(-dt*26*14**(S.vuela?0:clamp(S.tG/.3))):v<2||nd>.02?1-Math.exp(-dt*26*14**(clamp(v/2)*tie)):1,lleva=(m,y,zz,gg)=>{if(!m.length||suave===1||peso<.02){m[0]=y;m[1]=zz;m[2]=gg}else{m[0]=lerp(m[0],y,suave);m[1]=lerp(m[1],zz,suave);m[2]=lerp(m[2],gg,suave)}return m};
  blando=suave<1&&peso>.02?lerp(suave*.7,1,suave**4):1;
  // Camino de una pata. Al apoyar se clava en el suelo y el cuerpo pasa por encima; al soltarse sigue un poco hacia atrás, se recoge, pasa
  // por debajo y se adelanta, y ya vuelve hacia atrás cuando va a pisar. x0, z0: su sitio de reposo
  const pata=(o,alza,x0,z0)=>{
   const u=((f-o.q)%1+1)%1,p={u,apoya:u<z.d,w:0,s:u/z.d,x:x0,y:0,z:0},amp=z.amp*on,sale=Math.min(2*amp*(1-z.d)/z.d,3.3*amp),clava=on>.35&&!S.vuela&&peso>.5;
   if(p.apoya){
    p.z=z0+amp*(1-2*p.s);
    if(clava){
     if(!o.fijo){o.fijo=true;raiz.localToWorld(o.planta.set(x0,0,p.z));if(!o.apoya&&o.voz)opc.alPaso?.(o.voz*(.8+.3*z.x),o.lado)}
     raiz.worldToLocal(wb.copy(o.planta));o.ex=wb.x-x0;o.ez=wb.z-p.z;const lejos=Math.hypot(o.ex,o.ez);if(lejos>.34){o.ex*=.34/lejos;o.ez*=.34/lejos;raiz.localToWorld(o.planta.set(x0+o.ex,0,p.z+o.ez))}
     p.x+=o.ex;p.z+=o.ez
    }else o.fijo=false
   }else{
    o.fijo=false;const w=p.w=(u-z.d)/(1-z.d),q=w*w,k=q*w,r=1-smooth(w);p.z=z0+amp*(-4*k+6*q-1)-sale*(2*k-3*q+w)+o.ez*r;p.x+=o.ex*r;p.y=alza*Math.sin(PI*w**.8)*on
   }
   o.apoya=p.apoya;if(tierra>.5&&nd<.9)p.y+=piso(p.x,p.z)*tie;return p
  };
  const pasoVoz=.15;
  for(const g of LADO){
   const s=g.s,cz=P.c.z,o=g.p4;o.lado=s<0?1:0;o.voz=salta4>.6&&s===C4.mano?0:pasoVoz;
   const p=pata(o,lerp(.26,.46,salta4),s*.5,cz-.06+.1*on-.22*Math.max(0,-pesa)-.1*estira);
   let gira=lerp(.3,p.apoya?lerp(.3,.85,smooth((p.s-.25)/.75)):lerp(.85,.3,smooth(p.w*1.05))+.4*Math.sin(PI*clamp(p.w/.5)),on),x=p.x,y=p.y,zt=p.z;
   if(nd>0){const [rz,ry,ra]=rema(((f+(s>0?0:.5))%1),.75,2.45,.95*L);y=lerp(y,yc+ry-g.pie.y*.4,nd);zt=lerp(zt,cz+rz,nd);gira=lerp(gira,ra-.35,nd);x=lerp(x,s*.56,nd)}
   if(air>0){
    const m=(w,yy,zz,gg)=>{if(w<=0)return;y=lerp(y,P.c.y+yy*L-g.pie.y,w);zt=lerp(zt,cz+zz*L,w);gira=lerp(gira,gg,w)},ot=s===S.guia?.1:-.1;
    m(air,-.62,-.55,1);m(air*empuja,-.98,-.62,1.25);m(air*recoge,-.55+ot,-.72+ot,1.4);m(air*busca,-.72,.42+ot,.35);y=Math.max(y,S.suelo)
   }
   const m=lleva(g.pata,y-P.c.y,zt-cz,gira);y=nd>.02?m[0]+P.c.y:Math.max(S.vuela?S.suelo:p.y-.02,m[0]+P.c.y);zt=m[1]+cz;gira=m[2];
   const cs=Math.cos(gira),sn=Math.sin(gira),plano=(air>.02?clamp(1-(y-S.suelo-.02*L)/(.4*L)):p.apoya?1:Math.max(1-smooth(p.w/.4),smooth((p.w-.6)/.4)))*tie;
   pierna(g,v2.set(x,y+lerp(g.pie.y,g.pie.y*cs+g.punta*sn,plano),zt+lerp(0,g.punta+g.pie.y*sn-g.punta*cs,plano)),null,gira,s*.1,plano)
  }
  for(const g of LADO){
   const s=g.s,o=g.d4;mz.copy(g.hombro).applyQuaternion(R.p).add(P.p);const hz=mz.z,hy=mz.y;o.lado=s<0?1:0;o.voz=salta4>.3&&s!==C4.mano?pasoVoz*.8:0;
   const p=pata(o,lerp(.32,.56,salta4),s*.46,hz+.14-.06*on+.95*estira+.4*Math.max(0,-pesa));
   // el hombro acompaña a la pata: se adelanta al alcanzar y se atrasa al empujar (da más paso que el propio brazo)
   const om=clamp((p.z-hz)*.24,-.2,.24)*on*tierra;g.omo.set(0,.06*Math.max(0,om)*4*.2,om).applyQuaternion(q1.copy(R.p).invert());h['Brazo'+g.l].position.copy(g.hombro).add(g.omo);
   // muñeca: la mano pisa plana, empuja con la punta y en el aire se dobla hacia atrás
   let dobla4=p.apoya?lerp(-.35,.55,p.s):lerp(.55,-.35,smooth(p.w))+1.1*pulse(p.w,0,.32,.45,.92),x=p.x,y=.3+p.y+(p.apoya?.15*smooth((p.s-.4)/.6)*on:0),zt=p.z;dobla4=lerp(-.35,dobla4,on);
   if(nd>0){const [rz,ry]=rema(((f+(s>0?.5:0))%1),.15,2.0,.92*A),u=((f+(s>0?.5:0))%1);y=lerp(y,hy+ry,nd);zt=lerp(zt,hz+rz,nd);x=lerp(x,s*(.42+.14*Math.sin(TAU*u)),nd);dobla4=lerp(dobla4,u<.42?.1:.9*Math.sin(PI*(u-.42)/.58),nd)}
   if(air>0){const m=(w,yy,zz,gg)=>{if(w<=0)return;y=lerp(y,hy+yy*A,w);zt=lerp(zt,hz+zz*A,w);dobla4=lerp(dobla4,gg,w)},ot=s===S.guia?.1:-.1;m(air,-.6,.6,.1);m(air*empuja,-.45,.5,.8);m(air*recoge,-.42+ot,.82,.1);m(air*busca,-.86,.42+ot,-.4);y=Math.max(y,S.suelo+.28)}
   const m=lleva(g.zarpa,y-hy,zt-hz,dobla4);y=nd>.02?m[0]+hy:Math.max((S.vuela?S.suelo:p.y-.04)+.26,m[0]+hy);zt=m[1]+hz;dobla4=m[2];
   brazo(g,v2.set(x,y,zt),null);
   v3.set(s*.12,-Math.cos(.95-dobla4),Math.sin(.95-dobla4));base(q1,v3,w1.set(0,-1,-.4)).multiply(g.qb);h['Mano'+g.l].quaternion.copy(q3.copy(q2).invert().multiply(q1))
  }
  if(peso<1)for(const b of huesos){const q=antes.get(b);b.position.lerpVectors(q.p,b.position,peso);b.quaternion.copy(q1.copy(q.q).slerp(b.quaternion,peso))}
 }
 // ---- el grande nada a braza: brazos delante, abren y empujan; las piernas se encogen y dan la patada un poco después ----
 function braza(c,dt){
  C4.nado=fresco?c.nado||0:lerp(C4.nado,c.nado||0,1-Math.exp(-dt*7));const nd=smooth(C4.nado);if(nd<=.002)return;
  for(const b of huesos){let q=antes.get(b);if(!q)antes.set(b,q={p:vec(),q:Q()});q.p.copy(b.position);q.q.copy(b.quaternion)}
  const f=((c.fasePaso/TAU)%1+1)%1,va=smooth(c.rapidez/1.3),W=(c.agua||0)/E,tira=pulse(f,.02,.26,.3,.5),abre=pulse(f,0,.22,.34,.52),enc=pulse(f,.3,.5,.55,.72),pat=pulse(f,.52,.7,.85,1.12)+pulse(f+1,.52,.7,.85,1.12),inc=lerp(.35,1.12,va);
  const giraA=(sale,a,y,zz)=>sale.setFromEuler(e.set(a,y,zz)),rola=clamp(-Math.atan(c.rapidez*(c.giro||0)/9.8)*.6,-.35,.35);
  giraA(R.c,inc+.1*pat-.05*tira,0,rola);giraA(A4,inc-.06-.1*tira,0,rola);giraA(B4,inc-.12-.2*tira,0,rola);
  P.c.set(0,W-lerp(1.75,.9,va)+.12*tira+.03*Math.sin(c.tiempo*1.7),lerp(0,-1,va));h.Cadera.position.copy(P.c);h.Cadera.quaternion.copy(R.c);h.Torso.quaternion.copy(q1.copy(R.c).invert().multiply(A4));h.Pecho.quaternion.copy(q1.copy(A4).invert().multiply(B4));pecho();
  H4.setFromEuler(e.set(-.1-.14*tira+.12*va*(1-tira),.4*c.viraje,rola*.4));q1.copy(R.p).invert().multiply(H4);h.Cuello.quaternion.identity().slerp(q1,.5);R.n.copy(R.p).multiply(h.Cuello.quaternion);h.Cabeza.quaternion.copy(R.n).invert().multiply(H4);
  // cada punto, a lo largo del cuerpo (d: hacia delante) y hacia abajo del cuerpo (b)
  const punto=(sale,desde,lado,b,d,largo,a)=>sale.set(lado,-Math.cos(a)*d*-1*0-b*Math.sin(a)+d*Math.cos(a),d*Math.sin(a)+b*Math.cos(a)).multiplyScalar(largo).add(desde),j=vec();
  for(const g of LADO){
   const s=g.s;j.copy(g.cadera).applyQuaternion(R.c).add(P.c);const quieto4=1-va,k=.5*Math.sin(TAU*f*2+(s>0?0:PI))*quieto4;
   punto(v2,j,s*(.1+.34*enc+.2*pat*(1-pat)*4),.1+.3*enc+k*.5,-(.96-.42*enc),L,inc);pierna(g,v2,v3.set(s*(.35+.6*enc),-.2,1),lerp(1.35,.5,enc)+inc*.3,s*(.1+.4*enc),0)
  }
  for(const g of LADO){
   const s=g.s;j.copy(g.hombro).applyQuaternion(R.p).add(P.p);const rec=1-Math.max(abre,tira);
   punto(v2,j,s*(.1+.72*abre*(1-.35*tira)),.24+.42*tira,.92*rec+.32*abre*(1-tira)+.12*tira,A,inc-.1);brazo(g,v2,v3.set(s*.9,.25,-.4));h['Mano'+g.l].quaternion.setFromEuler(e.set(-.25+.4*rec,0,-s*.2*abre))
  }
  for(const b of huesos){const q=antes.get(b);b.position.lerpVectors(q.p,b.position,nd);b.quaternion.copy(q1.copy(q.q).slerp(b.quaternion,nd))}
 }
 // ---- posturas de escena ----
 // En una escena el cuerpo no lo mueve la marcha: «yo.postura» dice dónde va cada cosa, en medidas de lámina y vistas desde raiz.
 // c: cadera [x,y,z]; rc, rt, rp, rn: giros de cadera, torso, pecho y cabeza [x,y,z]; pieI/pieD: tobillo [x,y,z,giro,abre]; rodI/rodD: hacia
 // dónde dobla la rodilla; manoI/manoD: [x,y,z,muñeca]; codoI/codoD: hacia dónde dobla el codo; ojos: 0 abiertos, 1 cerrados; mira: [x,y]; luz.
 // Al ponerla a null, el cuerpo vuelve en medio segundo a moverse como siempre.
 let vuelve=0;const foto=new Map();
 function posa(p,c,dt){
  const giraA=(b,r)=>b.quaternion.setFromEuler(e.set(r[0],r[1],r[2]));raiz.updateWorldMatrix(true,false);
  P.c.fromArray(p.c);h.Cadera.position.copy(P.c);giraA(h.Cadera,p.rc);giraA(h.Torso,p.rt);giraA(h.Pecho,p.rp);R.c.copy(h.Cadera.quaternion);giro.rotation.y=0;giro.scale.setScalar(1);h.Pecho.scale.set(1+.02*Math.sin(c.tiempo*2.1),1,1+.026*Math.sin(c.tiempo*2.1));
  for(const g of LADO){const o=p['pie'+g.l];pierna(g,v2.set(o[0],o[1],o[2]),v3.fromArray(p['rod'+g.l]),o[3],g.s*o[4],o[1]<g.pie.y*1.8?1:0)}
  pecho();
  for(const g of LADO){const o=p['mano'+g.l];brazo(g,v2.set(o[0],o[1],o[2]),v3.fromArray(p['codo'+g.l]));h['Mano'+g.l].quaternion.setFromEuler(e.set(o[3],0,0))}
  // el giro de la cabeza se reparte con el cuello
  h.Cuello.quaternion.setFromEuler(e.set(p.rn[0]*.4,p.rn[1]*.4,p.rn[2]*.4));h.Cabeza.quaternion.setFromEuler(e.set(p.rn[0]*.6,p.rn[1]*.6,p.rn[2]*.6));h.Cabeza.position.copy(casa.Cabeza);
  raiz.updateMatrixWorld(true);cuelga(dt,c.tiempo,0);
  U.energia.value=p.luz;U.cierre.value=clamp(p.ojos);U.mira.value.set(p.mira[0]*ojo.iris[4]*.42,p.mira[1]*ojo.iris[4]*.42);miraX=U.mira.value.x;miraY=U.mira.value.y;
  h.Cabeza.getWorldQuaternion(q1);v1.set(0,0,1).applyQuaternion(q1);
  for(const o of halos){o.getWorldPosition(v2);v3.copy(cam.position).sub(v2).normalize();o.material.opacity=(.1+.6*p.luz)*smoothstepA(v3.dot(v1))*(1-U.cierre.value)}
 }
 function anima(c,dt){
  dt=clamp(dt||1/60,.001,.05);
  if(yo.postura){posa(yo.postura,c,dt);vuelve=1;for(const b of huesos){let q=foto.get(b);if(!q)foto.set(b,q={p:vec(),q:Q()});q.p.copy(b.position);q.q.copy(b.quaternion)}return}
  if(vuelve===1){reset();for(const f of flecos)f.nuevo=false}
  animate(c,dt);if(vuelve<=0)return;vuelve=Math.max(0,vuelve-dt/.55);const k=smooth(vuelve);
  for(const b of huesos){const q=foto.get(b);if(q){b.position.lerp(q.p,k);b.quaternion.slerp(q.q,k)}}
 }
 const enMundo=(b,x=0,y=0,z=0)=>vec(x,y,z).applyMatrix4(h[b].matrixWorld),mano=l=>()=>enMundo('Mano'+l,(l==='I'?1:-1)*(grande?.13:.12),grande?-.2:-.14,0),ap={
  pecho:()=>enMundo('Pecho',0,.3,0),cabeza:()=>enMundo('Cabeza',0,grande?.6:1.1,grande?.4:.7),manoD:mano('D'),manoI:mano('I'),pieD:()=>enMundo('PieD',0,-.15,.3),pieI:()=>enMundo('PieI',0,-.15,.3),boca:()=>enMundo('Cabeza',0,grande?.1:.35,grande?.9:1.25)};
 ap.disparo=()=>ap.manoD().lerp(ap.manoI(),.5);
 const parte={jab:'manoD',cross:'manoI',upper:grande?'manoD':'cabeza',kick:'pieD',tail:'pieD'};
 function reset(){
  estadoAstral=puente='';faseAstral=tiempoAstral=duracionAstral=0;restaurar=false;cuestaAstral=curvaAstral=0;giro.rotation.x=giro.rotation.z=0;
  for(const b of huesos){b.position.copy(casa[b.name]);b.quaternion.identity();b.scale.setScalar(1)}
  for(const m of muelles)m.x=m.v=0;for(const f of flecos)f.nuevo=true;for(const g of LADO){g.fijo=g.agarra=false;g.dx=g.dy=g.dz=g.dg=0}
  Object.assign(S,{vuela:false,aire:0,espera:0,tG:9,golpe:0,corre:0,des:0,vy:0});bote.x=bote.v=0;giro.scale.setScalar(1);pisa=1;
  Object.assign(C4,{k:0,va:false,des:0,gal:0,nado:0,mojado:false,sh:0,c:{y:0,v:0},h:{y:0,v:0}});for(const g of LADO)g.p4=g.d4=null;fresco=true;snap=calma=vAntes=0;Object.assign(VI,{fx:0,fy:0,k:0,jadeo:0,cuesta:0,frase:null,tF:9});giro.rotation.y=0;U.energia.value=0
 }
 const yo={id:opc.id,raiz,animate:anima,postura:null,medidas:{L,A,casa,sitio},reset,cadence,getMesh:()=>piel,getAttachments:()=>ap,
  getContact(ranura,a){const q=ficha.ataques[ranura]?.origen||parte[ranura];return a&&a.i>=0&&a.i<3&&ap[q]?[{punto:ap[q](),radio:(q==='cabeza'?.9:grande?.42:.4)*E,parte:q}]:[]},
  attack(ranura,a,decir){const v={jab:['hm',.3,.9],cross:['hm',.3,.9],upper:['ha',.45,.7],kick:['ha',.45,.7],tail:['hah',.5,.8]}[ranura];if(v)decir?.(...v)},
  avisa(ev){if(ev==='cargaInicio')yo.playVoice('carga',.4);else if(ev==='suelta')yo.playVoice('grito',.5);else if(ev==='energiaLlena')yo.playVoice('hah',.5)},
  entra(){yo.playVoice('saludo',.5)},
  // voz provisional: dos notas que resbalan, más aguda en Astreo
  playVoice(tipo,vol=.5){
   if(!audio||muted||!master||(tipo==='hm'||tipo==='dolor')&&Math.random()<.4)return;
   const k=(grande?.52:1)*(.97+.06*Math.random()),[f,g,d]={saludo:[620,930,.26],grito:[700,1010,.32],hah:[640,860,.2],ha:[720,900,.13],hm:[560,610,.1],dolor:[760,430,.18],carga:[420,760,.55]}[tipo]||[620,820,.18];
   tone(f*k,g*k,d,.12*vol,'triangle');tone(f*1.5*k,g*1.5*k,d*.8,.05*vol,'sine');tone(g*2*k,g*2.02*k,d*1.3,.03*vol,'sine',d*.6)
  },
  saludo:{nombre:'Saludo',ayuda:'Saluda mientras estás quieto.',duracion:2.1,espera:1.2,curva:.45,hace(){yo.playVoice('saludo',.7)},
   icono:'<svg viewBox="0 0 24 24"><path d="M7 13V7a1.5 1.5 0 0 1 3 0v4-6a1.5 1.5 0 0 1 3 0v6-5a1.5 1.5 0 0 1 3 0v7q0 7-5 7-3 0-5-3l-3-5q1-2 4 1"/></svg>'},
  dispose(){raiz.removeFromParent();piel.skeleton.dispose();mat.dispose();halos.forEach(o=>o.material.dispose())}
 };
 return yo
}
{
 const estrella='<path d="M32 4Q35 27 60 32Q35 37 32 60Q29 37 4 32Q29 27 32 4Z" fill="#3c5cb2"/><path d="M32 17Q34 30 47 32Q34 34 32 47Q30 34 17 32Q30 30 32 17Z" fill="#ffd34a"/>';
 for(const id of ['astreo','astraver'])registraPersonaje(id,creaAstro,{clase:'tema-ficha',insignia:estrella})
}

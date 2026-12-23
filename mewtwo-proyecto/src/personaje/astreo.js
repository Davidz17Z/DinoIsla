// Astreo y su evolución, Astraver: el protagonista. Los dos salen de herramientas/esculpe-astreo.mjs y comparten este módulo.
// Piel con esqueleto, pelaje de verdad por capas (cada capa dibuja una rebanada de los mechones), ojos dibujados por el material
// (iris, brillo, párpados, hacia dónde miran) y animación con rodillas y codos: los pies pisan y se quedan donde pisaron.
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
  if(partes[0].attributes._PEINE!=null)pon('peine',Float32Array,4);
  let o=0;for(const p of partes){
   const a=p.attributes,c=g.materials[p.material].pbrMetallicRoughness.baseColorFactor,m=g.accessors[a.POSITION].count;
   for(const [k,b] of [['position','POSITION'],['normal','NORMAL'],['color','COLOR_0'],['skinIndex','JOINTS_0'],['skinWeight','WEIGHTS_0'],['peine','_PEINE']])if(r[k]&&a[b]!=null)r[k].v.set(lee(a[b]),o*r[k].d);
   for(let i=0;i<m;i++){for(let j=0;j<3;j++)r.color.v[(o+i)*3+j]*=c[j];r.zona.v[o+i]=p.material}
   for(const i of lee(p.indices))idx.push(o+i);o+=m
  }
  return {idx,atr:Object.fromEntries(Object.entries(r).map(([k,x])=>[k,new T.BufferAttribute(x.v,x.d)]))}
 };
 const arma=(m,geo)=>{geo.setIndex(m.idx);for(const k in m.atr)geo.setAttribute(k,m.atr[k]);return geo};
 const pelaje=g.meshes[1]&&junta(g.meshes[1]),patron={
  piel:arma(junta(g.meshes[0]),new T.BufferGeometry()),
  pelo:()=>pelaje?.atr.peine?arma(pelaje,new T.InstancedBufferGeometry()):null,
  nodos:g.nodes.slice(0,g.skins[0].joints.length),ojo:g.extras.ojo,alto:g.extras.alto};
 patronesAstro.set(clave,patron);return patron
}
// Mechones vistos desde arriba, en una textura que se repite: R = hasta dónde llega el pelo en ese punto, G = tono de cada pelo, B = manojos
let texturaPelo=null;
function pelusa(){
 if(texturaPelo)return texturaPelo;
 const n=512,M=58,d=new Uint8Array(n*n*4),alto=new Float32Array(n*n);let s=7;const azar=()=>(s=(s*16807)%2147483647)/2147483647;
 for(let j=0;j<M;j++)for(let i=0;i<M;i++){
  const x=(i+.5+(azar()-.5)*.95)*n/M,y=(j+.5+(azar()-.5)*.95)*n/M,l=.42+.58*azar()**.7,g=azar()*255,r=n/M*(.5+.34*azar()),R=Math.ceil(r);
  for(let b=-R;b<=R;b++)for(let a=-R;a<=R;a++){
   const X=Math.floor(x)+a,Y=Math.floor(y)+b,q=Math.hypot(X+.5-x,Y+.5-y)/r;if(q>=1)continue;
   const k=(Y+n)%n*n+(X+n)%n,h=l*(1-q**1.4);if(h>alto[k]){alto[k]=h;d[k*4+1]=g}
  }
 }
 const w=TAU/n;for(let y=0;y<n;y++)for(let x=0;x<n;x++){const k=y*n+x;d[k*4]=255*alto[k];d[k*4+2]=127+42*(Math.sin(3*w*x+2*Math.sin(2*w*y))+Math.sin(4*w*y+2*Math.sin(3*w*x+1))+Math.sin(5*w*(x+y)));d[k*4+3]=255}
 const t=texturaPelo=new T.DataTexture(d,n,n);t.wrapS=t.wrapT=T.RepeatWrapping;t.magFilter=T.LinearFilter;t.minFilter=T.LinearMipmapLinearFilter;t.generateMipmaps=true;t.anisotropy=mobile?2:4;t.needsUpdate=true;return t
}
let destelloOjo=null;
function haloOjo(){
 if(destelloOjo)return destelloOjo;const n=32,d=new Uint8Array(n*n*4);
 for(let i=0;i<n*n;i++){const r=Math.hypot(i%n-15.5,Math.floor(i/n)-15.5)/16;d.set([255,255,255,255*Math.max(0,1-r)**2.2],i*4)}
 const t=destelloOjo=new T.DataTexture(d,n,n);t.magFilter=T.LinearFilter;t.needsUpdate=true;return t
}
// Cuántas capas de pelo se dibujan de cerca según la calidad; de lejos van bajando solas
const CAPAS_PELO=mobile?{baja:4,media:6,alta:9,ultra:12}:{baja:5,media:9,alta:14,ultra:18};

function creaAstro(ficha,opc={}){
 const rival=opc.dueño==='rival',grande=ficha.altura>1.2,patron=patronAstro(ficha.modelo),E=ficha.altura/patron.alto;
 const raiz=new T.Group(),giro=new T.Group();raiz.rotation.order='YXZ';raiz.scale.setScalar(E);raiz.add(giro);raiz.visible=false;(rival?scene:player).add(raiz);
 // ---- esqueleto ----
 const h={},casa={},sitio={},huesos=patron.nodos.map(n=>{const b=h[n.name]=new T.Bone();b.name=n.name;b.position.fromArray(n.translation);casa[n.name]=b.position.clone();return b});
 patron.nodos.forEach((n,i)=>{for(const j of n.children||[])huesos[i].add(huesos[j])});
 const mide=(b,p)=>{const s=sitio[b.name]=p.clone().add(b.position);for(const x of b.children)mide(x,s)};mide(h.Cadera,vec());
 // ---- piel: ojos, párpados y marcas que brillan ----
 const U={energia:{value:0},cierre:{value:0},mira:{value:new T.Vector2()},conPelo:{value:0},fuerza:{value:vec()},erizo:{value:0},capas:{value:8},trama:{value:grande?1/.92:1/1.02},pelusa:{value:pelusa()}};
 const ojo=patron.ojo,co=Math.cos(ojo.g),so=Math.sin(ojo.g),lidos=ojo.contorno.map(([x,y])=>-(x-ojo.x)*so+(y-ojo.y)*co);
 Object.assign(U,{iris:{value:new T.Vector4(ojo.iris[0],ojo.iris[1],ojo.iris[3],ojo.iris[4])},irisGiro:{value:ojo.iris[2]},parpado:{value:new T.Vector4(ojo.x,ojo.y,Math.min(...lidos),Math.max(...lidos))},parpadoGiro:{value:ojo.g}});
 const mat=new T.MeshLambertMaterial({vertexColors:true});
 mat.onBeforeCompile=sh=>{
  Object.assign(sh.uniforms,U);
  sh.vertexShader='attribute float zona;varying float zonaA;varying vec3 sitioA;\n'+sh.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nzonaA=zona;sitioA=position;');
  sh.fragmentShader=`varying float zonaA;varying vec3 sitioA;uniform float energia,cierre,conPelo,irisGiro,parpadoGiro;uniform vec2 mira;uniform vec4 iris,parpado;
`+sh.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
   bool ojoA=zonaA>2.5&&zonaA<3.5;vec3 colorOjo=vec3(0.);
   if(zonaA<2.5)diffuseColor.rgb*=mix(zonaA<.5?1.55:1.95,1.1,conPelo);
   if(ojoA){
    float ladoA=sitioA.x<0.?-1.:1.;vec2 pA=vec2(abs(sitioA.x),sitioA.y),lA=pA-parpado.xy;
    float vA=-lA.x*sin(parpadoGiro)+lA.y*cos(parpadoGiro),uA=lA.x*cos(parpadoGiro)+lA.y*sin(parpadoGiro),junta=mix(parpado.z,parpado.w,.3);
    float arriba=mix(parpado.w+.02,junta,cierre),abajo=mix(parpado.z-.02,junta,cierre*cierre),fA=fwidth(vA)+1e-4;
    float tapa=clamp(max(vA-arriba,abajo-vA)/fA+.5,0.,1.);
    vec2 dA=pA-iris.xy-vec2(mira.x*ladoA,mira.y);float c=cos(irisGiro),s=sin(irisGiro);
    vec2 eA=vec2(dot(dA,vec2(c,s))/iris.z,dot(dA,vec2(-s,c))/iris.w);float r=length(eA),an=atan(eA.y,eA.x),b=fwidth(r)+.01;
    // cuenca: azul noche, con un reflejo suave arriba y el resplandor del iris alrededor
    float cielo=smoothstep(parpado.z,parpado.w,vA);
    colorOjo=vec3(.0035,.007,.03)+vec3(.012,.026,.075)*cielo*cielo+vec3(.55,.2,.01)*exp(-max(r-1.,0.)*5.5)*(.16+.5*energia);
    // iris: oro con vetas, más claro en el centro y con el borde oscuro
    vec3 oro=mix(vec3(1.,.69,.02),vec3(.98,.47,.002),smoothstep(.4,1.,r));
    oro*=1.+.13*(sin(an*21.+3.*sin(an*5.))*.6+sin(an*37.+1.7)*.4)*smoothstep(.12,.6,r);
    oro+=vec3(.12,.16,.1)*(1.-smoothstep(0.,.62,r));
    oro+=vec3(.25,.16,.02)*smoothstep(.2,1.,-eA.x*.8)*smoothstep(1.,.55,r);
    oro*=1.-.62*smoothstep(.8,1.02,r);oro*=1.+.75*energia;
    colorOjo=mix(colorOjo,oro,1.-smoothstep(1.-b,1.+b,r));
    // brillos: uno grande arriba y otro pequeño al lado contrario; no siguen a la mirada del todo, como en un ojo mojado
    vec2 gA=(vec2(sitioA.x,sitioA.y)-vec2(iris.x*ladoA+iris.w*.22,iris.y+iris.z*.32)-mira*.45)/iris.w;
    colorOjo+=vec3(1.,.98,.88)*(1.-smoothstep(.2,.32,length(gA*vec2(1.,.72))));
    colorOjo+=vec3(.5,.42,.2)*(1.-smoothstep(.08,.2,length(gA-vec2(-.55,-1.35))));
    float filo=smoothstep(3.5,0.,abs(vA-mix(arriba,abajo,step(vA,junta)))/fA*.6)*tapa;
    diffuseColor.rgb=vec3(1.,.87,.68)*(1.7-1.45*filo*step(.02,cierre));ojoA=tapa<.5;}`).replace('#include <opaque_fragment>',`
   vec3 luzA=outgoingLight/max(diffuseColor.rgb,vec3(.002));outgoingLight=diffuseColor.rgb*mix(luzA,vec3(dot(luzA,vec3(.4,.4,.2))),.78);if(zonaA>=.5&&zonaA<1.5){float lA=max(dot(outgoingLight,vec3(.3,.59,.11)),.0001);outgoingLight=mix(outgoingLight/lA,diffuseColor.rgb/max(dot(diffuseColor.rgb,vec3(.3,.59,.11)),.0001),.85)*.9*(1.-exp(-2.7*lA));}   // las luces de color de la escena tiñen menos: su crema sigue siendo crema
   if(ojoA)outgoingLight=colorOjo;
   if(zonaA>1.5&&zonaA<2.5)outgoingLight+=vec3(1.,.55,.05)*(.05+.9*energia);
   #include <opaque_fragment>`)
 };
 const piel=new T.SkinnedMesh(patron.piel,mat);piel.name=ficha.nombre;piel.castShadow=piel.receiveShadow=true;piel.frustumCulled=false;
 giro.add(piel);piel.add(h.Cadera);raiz.updateMatrixWorld(true);piel.bind(new T.Skeleton(huesos));
 // ---- pelaje: la misma malla repetida en capas, cada una un poco más afuera ----
 const geoPelo=patron.pelo(),tope=CAPAS_PELO[gfx.preset]??(gfx.res>1.5?10:7);let pelo=null,matPelo=null;
 if(geoPelo){
  matPelo=new T.MeshLambertMaterial({vertexColors:true,transparent:true});U.conPelo.value=1;
  matPelo.onBeforeCompile=sh=>{
   Object.assign(sh.uniforms,U);
   sh.vertexShader=`attribute vec4 peine;attribute float zona;uniform float capas,erizo;uniform vec3 fuerza;varying vec3 sitioA,rectaA,hebraA;varying float capaA,zonaA;
`+sh.vertexShader.replace('#include <skinning_vertex>',`#include <skinning_vertex>
    sitioA=position;rectaA=normal;zonaA=zona;capaA=(float(gl_InstanceID)+.6)/capas;
    vec3 peA=(bindMatrixInverse*skinMatrix*(bindMatrix*vec4(peine.xyz,0.))).xyz,nA=normalize(objectNormal);
    vec3 cae=peA*(.95-.75*erizo)+fuerza;cae-=nA*dot(cae,nA);cae/=max(1.,length(cae)*.85);
    transformed+=peine.w*(1.+.35*erizo)*(nA*capaA*(1.-.28*capaA*min(1.,length(cae)))+cae*capaA*capaA);
    hebraA=normalMatrix*(nA*.55+cae*(.3+1.4*capaA));`);
   sh.fragmentShader=`uniform sampler2D pelusa;uniform float trama,capas,energia;varying vec3 sitioA,rectaA,hebraA;varying float capaA,zonaA;
`+sh.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
    vec3 aA=abs(rectaA),dxA=dFdx(sitioA)*trama,dyA=dFdy(sitioA)*trama,qA=sitioA*trama;vec2 uvA,gxA,gyA;
    if(aA.x>aA.y&&aA.x>aA.z){uvA=qA.zy;gxA=dxA.zy;gyA=dyA.zy;}else if(aA.y>aA.z){uvA=qA.xz;gxA=dxA.xz;gyA=dyA.xz;}else{uvA=qA.xy;gxA=dxA.xy;gyA=dyA.xy;}
    vec4 pA=textureGrad(pelusa,uvA,gxA,gyA);
    float lejos=smoothstep(1.5,9.,max(length(gxA),length(gyA))*512.),manojo=textureGrad(pelusa,uvA*.37,gxA*.37,gyA*.37).b*1.4-.2;
    float filoA=(capaA-.45/capas)*mix(1.,.62,lejos),alfa=smoothstep(0.,mix(.09,.4,lejos),pA.r*(.74+.32*manojo)-filoA*.92);
    if(alfa<.08)discard;
    diffuseColor.a*=alfa;
    float raizA=mix(.66,1.12,smoothstep(0.,.8,capaA));
    diffuseColor.rgb*=(zonaA<.5?vec3(1.95,1.62,1.36):vec3(2.4,2.32,2.2))*raizA*mix(.86+.32*pA.g,1.,lejos*.7)*(.95+.12*manojo);
    diffuseColor.rgb+=diffuseColor.rgb*capaA*capaA*.3;`).replace('#include <opaque_fragment>',`
    vec3 luzA=outgoingLight/max(diffuseColor.rgb,vec3(.002));outgoingLight=diffuseColor.rgb*mix(luzA,vec3(dot(luzA,vec3(.4,.4,.2))),.78);if(zonaA>=.5&&zonaA<1.5){float lA=max(dot(outgoingLight,vec3(.3,.59,.11)),.0001);outgoingLight=mix(outgoingLight/lA,diffuseColor.rgb/max(dot(diffuseColor.rgb,vec3(.3,.59,.11)),.0001),.85)*.9*(1.-exp(-2.7*lA));}
    vec3 veA=normalize(vViewPosition),teA=normalize(hebraA);float canto=1.-abs(dot(normalize(vNormal),veA));
    #if NUM_DIR_LIGHTS > 0
     vec3 medioA=normalize(directionalLights[0].direction+veA);float luA=dot(teA,medioA);
     float sedaA=pow(sqrt(max(0.,1.-luA*luA)),46.)*smoothstep(-.1,.45,dot(normalize(vNormal),directionalLights[0].direction));
     outgoingLight+=(diffuseColor.rgb*.55+.045)*directionalLights[0].color*sedaA*capaA*.42;
    #endif
    outgoingLight+=outgoingLight*canto*canto*canto*capaA*.95;
    if(zonaA>1.5)outgoingLight+=vec3(1.,.55,.05)*(.05+.9*energia);
    #include <opaque_fragment>`)
  };
  pelo=new T.SkinnedMesh(geoPelo,matPelo);pelo.name='Pelaje';pelo.frustumCulled=false;pelo.receiveShadow=true;pelo.bind(piel.skeleton,piel.bindMatrix);giro.add(pelo)
 }
 // resplandor delante de cada ojo
 const halos=[1,-1].map(s=>{const o=new T.Sprite(new T.SpriteMaterial({map:haloOjo(),color:0xffb21a,blending:T.AdditiveBlending,transparent:true,depthWrite:false,opacity:0}));o.scale.setScalar(ojo.iris[3]*5.4);o.position.set(s*(ojo.iris[0]+.02),ojo.iris[1],grande?.86:1.12).sub(sitio.Cabeza);h.Cabeza.add(o);return o});

 // ---- herramientas de animación ----
 const Q=()=>new T.Quaternion(),e=new T.Euler(0,0,0,'YXZ'),m4=new T.Matrix4(),q1=Q(),q2=Q(),q3=Q(),X=vec(),Y=vec(),Z=vec(),v1=vec(),v2=vec(),v3=vec(),v4=vec(),frente=vec(0,0,1);
 const base=(sale,d,polo)=>{Y.copy(d).normalize().negate();Z.copy(polo).addScaledVector(Y,-polo.dot(Y)).normalize();X.crossVectors(Y,Z);return sale.setFromRotationMatrix(m4.makeBasis(X,Y,Z))};
 const muelles=[],muelle=(k,z)=>{const s={x:0,v:0};muelles.push(s);return (meta,dt)=>{const n=Math.ceil(dt*120),d=dt/n;for(let i=0;i<n;i++){s.v+=((meta-s.x)*k*k-2*z*k*s.v)*d;s.x+=s.v*d}return s.x}};
 const LADO=[['I',1],['D',-1]].map(([l,s])=>{
  const d=(a,b)=>sitio[b+l].clone().sub(sitio[a+l]),mu=d('Muslo','Pant'),pa=d('Pant','Pie'),br=d('Brazo','Ante'),an=d('Ante','Mano'),de=d('Pie','Dedos'),ad=vec(0,0,1),at=vec(0,0,-1);
  return {l,s,Lm:mu.length(),Lp:pa.length(),La:br.length(),Lb:an.length(),punta:de.z,qm:base(Q(),mu,ad).invert(),qp:base(Q(),pa,ad).invert(),qa:base(Q(),br,at).invert(),qb:base(Q(),an,at).invert(),
   pie:sitio['Pie'+l].clone(),cadera:casa['Muslo'+l].clone(),hombro:casa['Brazo'+l].clone(),
   u:0,v:0,apoya:true,fijo:false,dx:0,dz:0,planta:vec(),meta:vec(),pose:vec(),gira:0,giraPose:0,mano:vec(s*.5,-.8,0),codo:vec(s*.4,-.3,-1),muñeca:0}
 });
 const L=LADO[0].Lm+LADO[0].Lp,A=LADO[0].La+LADO[0].Lb,ALTO=sitio.Cadera.y,PIERNA=L*E,talonZ=grande?-.24:-.2,HOMBROS=sitio.BrazoI.y-sitio.Pecho.y;
 const P={c:vec(),t:vec(),p:vec(),n:vec()},R={c:Q(),t:Q(),p:Q(),n:Q(),cab:Q()};
 const empuje=muelle(9.5,.5),ladeo=muelle(8,.62),hunde=muelle(grande?11:14,.55),caeV=muelle(9,.6),fz=muelle(7,.42),fx=muelle(7,.42),fy=muelle(9,.42);
 // Zancada: pasos por segundo, cuánto dura el apoyo y cuánto alcanza el pie, según la rapidez y el largo de la pierna
 function zancada(v){
  const x=v/Math.sqrt(9.8*PIERNA),f=.3*Math.sqrt(9.8/PIERNA)*(grande?1:.6)*Math.max(x,.08)**.4,d=clamp(2*PIERNA*lerp(.4,.56,clamp(x/1.5))*f/Math.max(v,.01),.17,.62);
  return {f,d,amp:v*d/(2*f)/E,correr:smooth((.56-d)/.24)}
 }
 const cadence=(v,g=0)=>Math.max(TAU*zancada(v).f*ramp(v,.02,.3),Math.min(grande?8:10,Math.abs(g)*2.4)*(1-clamp(v/.45)));
 // ---- lo que cuelga (cuernos, antenas, aleta): cada punta es una masa con muelle que tira del hueso ----
 const flecos=[['Cuerno',grande?31:27,.34,.2],['Punta',grande?22:20,.26,.42],...(grande?[['Antena',26,.2,.42]]:[])].flatMap(([n,k,z,max])=>['I','D'].map(l=>{
   const b=h[n+l],hija=b.children.find(x=>x.isBone);
   return {b,k,z,max,d:hija?hija.position.clone():n==='Punta'?(grande?vec(l==='I'?.6:-.6,.15,1.2):vec(l==='I'?-.75:.75,.35,-.9)):vec(l==='I'?.3:-.3,.55,.9),pos:vec(),vel:vec(),nuevo:true}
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
  const k=1-Math.exp(-dt*26),W=ojo.iris[4]*.42,x=apunta?0:clamp(veX*(1-c.correr*.6)+c.viraje*1.3,-1,1),y=apunta?clamp(c.inclinacion,-1,1):veY*(1-c.correr*.7);
  miraX=lerp(miraX,x*W,k);miraY=lerp(miraY,y*W,k);U.mira.value.set(miraX,miraY);
  if(t>siguienteParpadeo){finParpadeo=t+.17;siguienteParpadeo=t+(azar()<.18?.28:1.9+3.6*azar())}
  const q=clamp(1-(finParpadeo-t)/.17),cierra=finParpadeo>t?(q<.38?smooth(q/.38):1-smooth((q-.5)/.5)):0;
  U.cierre.value=Math.max(cierra,duro,aprieta)
 }

 let fresco=true,vAntes=0,vyAntes=0,snap=0,gwS=1,alturaS=0,calma=0,prevCara=0,relojPolvo=0;
 const miraCab=Q();
 function animate(c,dt){
  dt=clamp(dt||1/60,.001,.05);
  if(rival){raiz.position.copy(c.pos);raiz.rotation.set(0,c.cara,0,'YXZ')}
  frente.copy(c.adelante);
  const a=c.accion,id=a?.id||'',p=a?.p||0,hit=a?.hit||.45,t=c.tiempo,v=c.rapidez,z=zancada(Math.max(v,.02)),aire=c.vuelo,suelo=1-aire,cor=z.correr*clamp(v/.6);
  // ---- tiempos de los ataques ----
  const puño=id==='jab'||id==='cross',gancho=id==='upper',patada=id==='kick',vuelta=id==='tail',orbe=id==='orb',rayo=id==='ray',onda=id==='wave',dash=id==='dash';
  const lado=id==='jab'?-1:1,fis=puño||gancho||patada||vuelta;
  const arma=fis?pulse(p,0,hit*.52,hit*.58,hit*.92):0,pega=fis?pulse(p,hit*.56,hit*.98,hit+.07,Math.min(.99,hit+.42)):0,todo=a?pulse(p,0,.16,.72,1):0;
  const junta=orbe?pulse(p,0,.2,.33,hit*.98):rayo?pulse(p,0,hit*.55,hit*.62,hit):onda?pulse(p,0,.24,.33,hit*.96):0,lanza=orbe?pulse(p,hit*.72,hit,.7,.97):rayo?pulse(p,hit*.6,hit,.8,.985):0,abre=onda?pulse(p,hit*.72,hit+.03,.7,1):0;
  const retro=orbe?pulse(p,hit,hit+.06,hit+.1,hit+.34):rayo&&p>=hit?lanza*(.32+.05*Math.sin(t*41)):0,corre=dash?pulse(p,0,.16,.55,.98):0,apunta=(orbe||rayo)?Math.max(junta,lanza):0;
  const fuerza=c.aturdido||0,carga=c.carga||0,saluda=c.saludo||0,sorbe=c.aterrizaje,ko=c.ko||0,bajo=(c.bajo||0)*Math.max(pega,arma*.6);
  // ---- peso, inercia y salto ----
  const ac=clamp((v-vAntes)/dt/(grande?16:12),-1,1);if(!fresco)empuje(ac*(ac<0?.62:.42)*suelo,dt);vAntes=v;const pesa=muelles[0].x,frena=Math.max(0,-pesa);
  const sube=clamp(c.velocidadVertical/(grande?5:4))*aire,cae=clamp(-c.velocidadVertical/(grande?5:4))*aire,cima=aire*Math.max(0,1-sube-cae);
  const banda=ladeo(-c.viraje*(.1+.24*cor),dt),paseo=clamp(v/(grande?.7:.4)),tiembla=(carga*.7+(rayo?.8*lanza:0))*(.012*Math.sin(t*47)+.008*Math.sin(t*73));
  const libre=clamp(1-Math.max(carga,ko,saluda*.5))*(1-todo)*suelo,quieto=(1-paseo)*libre,ocupa=Math.max(patada||vuelta?todo:todo*(1-clamp(paseo*1.6)),carga,ko);
  calma=quieto>.9?calma+dt:0;
  gwS=lerp(gwS,suelo*(1-ocupa),1-Math.exp(-dt*(ocupa>.5?26:15)));if(fresco)gwS=1;const gw=gwS,pasea=Math.max(paseo,clamp(Math.abs(c.giro)/2.5)*(1-ocupa))*suelo;
  // reposo: respira, cambia el peso de pierna y mira alrededor
  const resp=Math.sin(t*(grande?1.75:2.5)+2.6*0),cicloP=Math.sin(t*(grande?.62:.85)),apoyo=quieto*(smooth(cicloP*1.6+.5)*2-1),ojeo=quieto*(smooth(Math.sin(t*.43)*3-1.5)-smooth(-Math.sin(t*.43+.6)*3-1.5));
  const gesto=pulse(calma%19,9,9.7,11.6,12.5)*quieto;
  // ---- marcha: cada pierna en su punto del paso ----
  const fase=c.fasePaso/TAU;let sw=0;
  for(const g of LADO){g.u=((fase+(g.s<0?.5:0))%1+1)%1;g.apoyaAntes=g.apoya;g.apoya=g.u<z.d;g.v=g.apoya?0:(g.u-z.d)/(1-z.d);g.ba=-Math.sin(TAU*(g.u-z.d/2));sw+=g.s*g.ba*.5}
  const medio=4*PI*(LADO[0].u-z.d/2),marcha=paseo*gw;
  const rebota=(lerp(.016*Math.cos(medio),-(grande?.05:.085)*Math.cos(medio),cor)*L+(grande?.035:.06)*L*cor)*marcha;
  const guiña=-lerp(.17,.27,cor)*sw*marcha,rueda=-.075*Math.cos(TAU*(LADO[0].u-z.d/2))*marcha*(1-.4*cor),vaiven=.045*L*Math.cos(TAU*(LADO[0].u-z.d/2))*marcha*(1-cor);
  const agacha=L*(.022+.05*cor*marcha+.3*sorbe+.1*carga+.05*fuerza+.16*frena+.12*arma*(gancho?1.7:1)-.06*pega*(gancho?1:0)+.06*pega*(puño?1:0)+.2*junta*(onda?1:.35)-.05*abre+.22*corre+.3*bajo+.012*resp*quieto+.022*Math.abs(apoyo)+.5*ko);
  // ---- tronco ----
  const inc=.05*paseo+(grande?.36:.24)*cor*marcha+1.05*pesa,mete=1-Math.exp(-dt*(a?34:18));
  const gira=(b,x,y,zz)=>{q1.setFromEuler(e.set(x,y,zz));fresco?b.quaternion.copy(q1):b.quaternion.slerp(q1,mete)};
  const cuerpoY=puño?lado*(.52*arma-.78*pega):gancho?(.38*arma-.45*pega):patada?-.35*arma+.5*pega:orbe?-.62*junta+.24*lanza:0;
  gira(h.Cadera,.45*inc+.2*sorbe+.12*carga+.35*corre+(gancho?.3*arma-.18*pega:patada?-.34*pega-.08*arma:.1*pega)-.1*lanza+.13*retro*0-.16*fuerza+(onda?.2*junta-.2*abre:0)-.14*sube+.1*cima+.35*bajo,guiña+.38*cuerpoY,banda*.55+rueda+.05*apoyo+tiembla);
  gira(h.Torso,.3*inc+.13*sorbe+.05*resp*quieto*.3+(gancho?.22*arma-.2*pega:puño?.07*arma+.12*pega:patada?-.1*pega:0)+.1*junta-.12*abre-.12*fuerza-.08*sube+.12*cima+.15*corre+.02*Math.cos(medio-.7)*marcha,-.62*guiña+.3*cuerpoY,-.5*rueda-.055*apoyo+.22*banda);
  gira(h.Pecho,.25*inc+.16*sorbe+.028*resp*(1-cor)+.1*carga+(gancho?.2*arma-.3*pega:puño?.1*pega:patada?.24*pega:0)+.1*junta+.1*lanza-.26*retro-.32*abre-.26*fuerza-.12*sube+.16*cima-.1*cae+.12*corre+.035*Math.cos(medio-1.1)*marcha,-1.02*guiña+.42*cuerpoY+.1*c.viraje,-.75*rueda-.03*apoyo+.2*banda+tiembla*1.4);
  const ancho=1+.013*resp*(1+1.2*cor)+.03*junta;h.Pecho.scale.set(ancho,1,ancho*1.006);
  // salto: gira un poco sobre sí mismo y, en la patada giratoria, da la vuelta entera
  const vueltaY=vuelta?TAU*smooth((p-.1)/.72)-.28*pulse(p,0,.09,.12,.26):0;giro.rotation.y=vueltaY;
  // ---- dónde quiere pisar cada pie ----
  P.c.set((vaiven+.075*L*apoyo)*(1)+tiembla*2,ALTO-hunde(agacha,dt)+rebota,sitio.Cadera.z+(.05*inc*L)*marcha-.1*frena*L+(puño||gancho?.12*pega-.07*arma:patada?-.06*pega:0)*L-.05*retro*L+.05*sorbe*L);
  if(aire>0)P.c.y=lerp(P.c.y,ALTO-.03*L-.05*L*cima,aire);
  R.c.copy(h.Cadera.quaternion);
  const estrecha=lerp(lerp(grande?.72:.9,grande?.5:.72,paseo),grande?.28:.55,cor),puntaA=(.42+.42*cor)*paseo,talonA=(.27-.2*cor)*paseo,salto=(grande?lerp(.1,.3,cor):lerp(.12,.3,cor))*L;
  raiz.updateWorldMatrix(true,false);
  for(const g of LADO){
   const s=g.s,x0=g.pie.x*estrecha,z0=sitio.Cadera.z+(grande?.0:.02)*L-.05*L*cor;let zz,y=0;
   // camino del pie: en el suelo retrocede con el mundo; al aire sale con la velocidad que llevaba y ya vuelve hacia atrás al posarse
   const amp=z.amp*clamp(pasea/.25)*(v>.05?1:0),sale=Math.min(2*amp*(1-z.d)/z.d,3*amp);
   if(g.apoya)zz=amp*(1-2*g.u/z.d);else{const w=g.v,q=w*w,cc=q*w;zz=amp*(-4*cc+6*q-1)-sale*(2*cc-3*q+w);y=salto*Math.sin(PI*w**lerp(.85,.66,cor))*clamp(pasea/.3)}
   const st=g.u/z.d,rueda=g.apoya?-talonA*(1-smooth(st/.22))+puntaA*smooth((st-.46)/.54):lerp(puntaA+(.35+.35*cor)*pulse(g.v,0,.2,.3,.62)*paseo,-talonA,smooth(g.v/.82));
   v1.set(x0+g.dx,y,z0+zz+g.dz).applyMatrix4(raiz.matrixWorld);
   if(g.apoya&&gw>.55){
    if(!g.fijo||!g.apoyaAntes){if(!g.apoyaAntes){g.dx=g.dz=0;v1.set(x0,0,z0+zz).applyMatrix4(raiz.matrixWorld);if(pasea>.25)opc.alPaso?.((grande?.2:.13)+.1*cor,s<0?1:0)}g.planta.copy(v1);g.fijo=true}
    if(g.planta.distanceTo(v1)>.13*PIERNA)g.planta.lerp(v1,1-Math.exp(-dt*10));
    g.meta.copy(g.planta)
   }else{
    if(g.fijo){g.fijo=false;raiz.worldToLocal(v2.copy(g.planta));g.dx=v2.x-x0;g.dz=v2.z-z0-zz}
    const k=Math.exp(-dt*11);g.dx*=k;g.dz*=k;g.meta.copy(v1)
   }
   raiz.worldToLocal(g.meta);g.gira=rueda;
   // postura de las piernas cuando no camina: guardia, patadas, salto, carrera corta de la esquiva
   const del=puño||gancho?(s===-lado?.26:-.24):orbe||rayo?(s>0?.2:-.24):0,abierta=(orbe||rayo||onda||carga?1.08:1)*(1+.12*carga);let px=g.pie.x*(grande?.8:.95)*abierta,py=0,pz=z0+del*L*(todo||1)+(s>0?.05:-.05)*L*carga*0,pg=0;
   const deCadera=(x,yy,zq,w,ang=0)=>{px=lerp(px,P.c.x+s*x*L,w);py=lerp(py,P.c.y+yy*L-g.pie.y,w);pz=lerp(pz,P.c.z+zq*L,w);pg=lerp(pg,ang,w)};
   if(del<0)pg=.32*Math.max(pega,lanza,.4*todo);
   if(patada&&s<0){deCadera(.16,-.36-.2*(1-arma),.42,Math.max(arma,pega),.5);deCadera(.06,grande?-.06-.35*bajo:-.1,1.02,pega,-1.05)}
   if(vuelta&&s<0){deCadera(.55,-.5,.05,arma,.4);deCadera(.92,(grande?-.16:.04)-.35*bajo,.36,pega,.1)}
   if(aire>0){const i=s>0?1:0;deCadera(.24+.05*i,i?-1.03:-.84,i?-.22:.16,sube,i?1.05:.45);deCadera(.27,i?-.5:-.76,i?.34:-.34,cima,i?.2:.95);deCadera(.27,i?-.88:-.8,i?.16:-.05,cae,i?-.12:.3)}
   if(corre)deCadera(.2,s>0?-.62:-.74,s>0?.5:-.55,corre*.9,s>0?-.1:1.1);
   v3.set(px,Math.max(0,py),pz);
   if(fresco){g.pose.copy(v3);g.giraPose=pg}else{const k=1-Math.exp(-dt*(a?30:15));g.pose.lerp(v3,k);g.giraPose=lerp(g.giraPose,pg,k)}
   g.meta.lerp(g.pose,1-gw);g.gira=lerp(g.giraPose,g.gira,gw);
   // del punto que pisa al tobillo: el pie rueda sobre el talón o sobre los dedos
   const dz=g.gira>0?g.punta:talonZ,cs=Math.cos(g.gira),sn=Math.sin(g.gira),plano=clamp(1-(g.meta.y-.02*L)/(.25*L));
   v2.set(g.meta.x,g.meta.y+lerp(g.pie.y,g.pie.y*cs+dz*sn,plano),g.meta.z+lerp(0,dz+g.pie.y*sn-dz*cs,plano));g.meta.copy(v2)
  }
  // la cadera baja lo justo para que ninguna pierna apoyada tenga que estirarse de más
  let pide=0;for(const g of LADO){
   v1.copy(g.cadera).applyQuaternion(R.c).add(P.c);const hz=Math.hypot(v1.x-g.meta.x,v1.z-g.meta.z),max=g.meta.y+Math.sqrt(Math.max(.05*L*L,(.988*L)**2-hz*hz)),w=(g.apoya?1:smooth((g.v-.72)/.28))*gw+(1-gw)*suelo*(g.pose.y<.05*L?1:0);
   pide=Math.max(pide,(v1.y-max)*w)
  }
  snap=fresco?pide:lerp(snap,pide,1-Math.exp(-dt*(pide>snap?48:16)));P.c.y-=clamp(snap,0,.3*L);
  h.Cadera.position.copy(P.c);
  // ---- piernas ----
  for(const g of LADO){
   const s=g.s,j=v1.copy(g.cadera).applyQuaternion(R.c).add(P.c),d=v2.copy(g.meta).sub(j),n=clamp(d.length(),.3*L,.9992*L);d.normalize();
   const polo=v3.set(s*(.16+.1*carga),.12,1).applyAxisAngle(Y.set(0,1,0),guiña*.6);polo.addScaledVector(d,-polo.dot(d)).normalize();
   const u=(g.Lm*g.Lm-g.Lp*g.Lp+n*n)/(2*n),r=Math.sqrt(Math.max(0,g.Lm*g.Lm-u*u));
   const muslo=v4.copy(d).multiplyScalar(u).addScaledVector(polo,r),pant=j.copy(d).multiplyScalar(n).sub(muslo);   // j ya no se usa
   base(q1,muslo,polo).multiply(g.qm);h['Muslo'+g.l].quaternion.copy(q3.copy(R.c).invert().multiply(q1));
   base(q2,pant,polo).multiply(g.qp);h['Pant'+g.l].quaternion.copy(q3.copy(q1).invert().multiply(q2));
   q1.setFromEuler(e.set(g.gira,s*(.1-.06*cor),0));h['Pie'+g.l].quaternion.copy(q3.copy(q2).invert().multiply(q1));
   h['Dedos'+g.l].quaternion.setFromAxisAngle(X.set(1,0,0),-clamp(g.gira,-.1,.9)*.85*smooth(1-(g.meta.y-g.pie.y)/(.3*L))-.12*sube)
  }
  // ---- brazos ----
  const cadena=(k,b,pp,rp)=>{P[k].copy(b.position).applyQuaternion(rp).add(pp);R[k].copy(rp).multiply(b.quaternion)};
  cadena('t',h.Torso,P.c,R.c);cadena('p',h.Pecho,P.t,R.t);
  const centro=v4.set(0,HOMBROS,0).add(P.p),sigue=1-Math.exp(-dt*(a?(pega>.05?62:34):22));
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
   va(s<0?.34:.6,s<0?.42:-.42,s<0?.62:-.5,sube*.9,.6,-.6,-.4);va(.98,s<0?.2:.02,-.12,cima*.85,.2,-1,-.3);va(.88,.46,-.12,cae*.85,.4,-1,-.4,.3);
   va(.62,-.38,.3,sorbe*.8,.8,-.2,-.5);
   va((grande?.66:.95)+.02*Math.sin(t*31+s)*carga,grande?-.62:-.45,.16,carga*.92,.5,.1,-.9,-.35);
   va(.72,-.12,.22,fuerza*.8,.6,-.5,-.6,.4);
   if(puño){const mio=s===lado;va(mio?.46:.3,mio?-.2:-.12,mio?-.16:.44,arma,.7,-.2,-.7,mio?-.1:.1);if(mio)va(-.06,.02-.62*bajo,1.06+B,pega,.8,-.55,-.1,.08);else va(.42,-.24,.02,pega,.6,-.3,-.8)}
   if(gancho){if(grande){const mio=s<0;va(mio?.3:.34,mio?-.72:-.1,mio?.02:.42,arma,.4,-.4,-.8);if(mio)va(.02,.62-.8*bajo,.7,pega,.5,-.7,.1,.2);else va(.5,-.36,-.3,pega)}else va(.62,-.2,-.66,Math.max(arma*.7,pega),.5,-.2,-.8,.3)}
   if(patada)va(s<0?.62:.42,s<0?-.2:.02,s<0?-.42:.46,Math.max(arma*.8,pega),.6,-.5,-.5);
   if(vuelta)va(.92,.06,-.12*s,todo,.2,-1,-.3);
   if(orbe){const gz=t*7;m.lerp(v2.set(-.34+s*.13+.02*Math.cos(gz)*s,-.36+.02*Math.sin(gz),grande?.16:.95),junta);co.lerp(v2.set(s*.7,-.2,-.7),junta);mu=lerp(mu,-.25,junta);va(.13,.02+.8*alza,.98*Math.cos(mira)+B-.22*retro,lanza,.7,-.7,-.1,-1.05)}
   if(rayo){va(grande?.15:.26,-.16,grande?.46:1,junta,.8,-.5,-.3,-.5);va(.14+.012*Math.sin(t*53+s),.03+.86*alza,.98*Math.cos(mira)+B-.12*retro,lanza,.75,-.7,-.1,-1.1)}
   if(onda){va(grande?-.14:.12,-.05+.06*s,(grande?.4:1)+.05*s,junta,.8,-.4,-.2,-.2);va(.86,.42,.14,abre,.3,-1,-.4,-.7)}
   va(.44,-.32,-.72,corre,.5,-.2,-.6,.3);
   if(s<0)va(grande?.7:1.3,grande?.72:.5,.24,saluda,.9,-.7,-.1,-.2),saluda>0&&(m.x-=.13*saluda*Math.sin(t*10.5));
   if(gesto>0)grande?s<0&&va(.16,-.2,.62,gesto,.8,-.7,-.1,.25+.12*Math.sin(t*2.2)):va(.5,.2+.03*Math.sin(t*9+s),.62,gesto,1,-.4,0,.2);
   va(.4,-.75,.15,ko);
   if(fresco){g.mano.copy(m);g.codo.copy(co);g.muñeca=mu}else{g.mano.lerp(m,sigue);g.codo.lerp(co,sigue);g.muñeca=lerp(g.muñeca,mu,sigue)}
   // codo por triángulos, del hombro a la mano
   const hb=v1.copy(g.hombro).applyQuaternion(R.p).add(P.p),d=v2.copy(g.mano).multiplyScalar(A).add(C0).sub(hb),n=clamp(d.length(),.34*A,.997*A);d.normalize();
   const polo=v3.copy(g.codo);polo.addScaledVector(d,-polo.dot(d)).normalize();
   const u=(g.La*g.La-g.Lb*g.Lb+n*n)/(2*n),r=Math.sqrt(Math.max(0,g.La*g.La-u*u)),alto=v4.copy(d).multiplyScalar(u).addScaledVector(polo,r),ante=hb.copy(d).multiplyScalar(n).sub(alto);
   base(q1,alto,polo).multiply(g.qa);h['Brazo'+g.l].quaternion.copy(q3.copy(invP).multiply(q1));
   base(q2,ante,polo).multiply(g.qb);h['Ante'+g.l].quaternion.copy(q3.copy(q1).invert().multiply(q2));
   h['Mano'+g.l].quaternion.setFromEuler(e.set(g.muñeca,0,-s*.12*cor))
  }
  // ---- cuello y cabeza: van firmes aunque el cuerpo se mueva, y miran ----
  const cabX=-.62*(c.inclinacion||0)*Math.max(apunta,.25)+.03*Math.sin(t*1.9)*quieto+.1*sorbe-.1*sube+.16*cae+.04*Math.cos(medio-1.5)*marcha+(gancho?(grande?-.25*pega+.1*arma:.75*pega-.3*arma):0)+.07*junta-.16*abre-.22*carga+.34*fuerza+.12*pesa+.3*bajo+(grande?.32:-.05)*gesto+.5*ko+.03*cor,
   cabY=.55*ojeo+.42*c.viraje*(1-apunta)+(grande?-.2*gesto:0)+.18*cuerpoY*(fis?1:0),cabZ=-.12*c.viraje+(grande?.05:.12)*Math.sin(t*.7+1)*quieto*.6+.12*saluda+(grande?0:.16*gesto*Math.sin(t*3.1))+tiembla*2;
  miraCab.setFromEuler(e.set(cabX,cabY,cabZ));fresco?R.cab.copy(miraCab):R.cab.slerp(miraCab,1-Math.exp(-dt*(a?24:grande?9:11)));
  const invPecho=invP;q1.copy(invPecho).multiply(R.cab);h.Cuello.quaternion.identity().slerp(q1,.42);
  R.n.copy(R.p).multiply(h.Cuello.quaternion);h.Cabeza.quaternion.copy(R.n).invert().multiply(R.cab);
  // la cabeza acompaña un poco tarde el bote del cuerpo
  h.Cabeza.position.copy(casa.Cabeza);h.Cabeza.position.y-=caeV(rebota*.35-.05*L*sorbe,dt)*.5;
  raiz.updateMatrixWorld(true);cuelga(dt,t,carga);
  // ---- pelo: viento, inercia y erizado ----
  const dl=v1.copy(c.vel);dl.applyAxisAngle(Y.set(0,1,0),-c.cara);const azr=.05*Math.sin(t*1.7)+.03*Math.sin(t*3.1+1),k=grande?.13:.2;
  U.fuerza.value.set(clamp(fx(-dl.x*k,dt)-c.giro*.03,-.8,.8)+azr,clamp(fy(-c.velocidadVertical*k,dt),-.9,.9)-.16,clamp(fz(-dl.z*k,dt),-1,1)+.04*Math.sin(t*2.3));
  U.erizo.value=lerp(U.erizo.value,Math.max(carga,.7*abre,.4*fuerza),1-Math.exp(-dt*9));
  U.energia.value=lerp(U.energia.value,Math.max(carga*(.75+.2*Math.sin(t*9)),junta,lanza,abre,.45*pega,.05+.05*Math.sin(t*1.4)),1-Math.exp(-dt*10));
  mirada(c,dt,!!a||c.correr>.8,Math.max(fuerza>.3?.72:0,ko,grande?.0:.0),Math.max(.28*pega,.3*carga,.24*lanza,grande?.06:0,gesto*(grande?.25:.5)));
  if(pelo){
   const lejos=v2.setFromMatrixPosition(h.Pecho.matrixWorld).distanceTo(cam.position)/ficha.altura,n=Math.max(3,Math.round(tope*clamp(1.25-lejos*.055,.3,1)));
   geoPelo.instanceCount=n;U.capas.value=n
  }
  h.Cabeza.getWorldQuaternion(q1);v1.set(0,0,1).applyQuaternion(q1);
  for(const o of halos){o.getWorldPosition(v2);v3.copy(cam.position).sub(v2).normalize();o.material.opacity=(.1+.6*U.energia.value)*smoothstepA(v3.dot(v1))*(1-U.cierre.value)}
  fresco=false
 }
 const smoothstepA=x=>smooth((x-.35)/.5);
 const enMundo=(b,x=0,y=0,z=0)=>vec(x,y,z).applyMatrix4(h[b].matrixWorld),mano=l=>()=>enMundo('Mano'+l,(l==='I'?1:-1)*(grande?.13:.12),grande?-.2:-.14,0),ap={
  pecho:()=>enMundo('Pecho',0,.3,0),cabeza:()=>enMundo('Cabeza',0,grande?.6:1.1,grande?.4:.7),manoD:mano('D'),manoI:mano('I'),pieD:()=>enMundo('PieD',0,-.15,.3),pieI:()=>enMundo('PieI',0,-.15,.3),boca:()=>enMundo('Cabeza',0,grande?.1:.35,grande?.9:1.25)};
 ap.disparo=()=>ap.manoD().lerp(ap.manoI(),.5);
 const parte={jab:'manoD',cross:'manoI',upper:grande?'manoD':'cabeza',kick:'pieD',tail:'pieD'};
 function reset(){
  for(const b of huesos){b.position.copy(casa[b.name]);b.quaternion.identity();b.scale.setScalar(1)}
  for(const m of muelles)m.x=m.v=0;for(const f of flecos)f.nuevo=true;for(const g of LADO){g.fijo=false;g.dx=g.dz=0}
  fresco=true;snap=calma=vAntes=0;giro.rotation.y=0;U.energia.value=U.erizo.value=0
 }
 const yo={id:opc.id,raiz,animate,reset,cadence,getMesh:()=>piel,getAttachments:()=>ap,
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
  dispose(){raiz.removeFromParent();piel.skeleton.dispose();mat.dispose();matPelo?.dispose();halos.forEach(o=>o.material.dispose())}
 };
 return yo
}
{
 const estrella='<path d="M32 4Q35 27 60 32Q35 37 32 60Q29 37 4 32Q29 27 32 4Z" fill="#3c5cb2"/><path d="M32 17Q34 30 47 32Q34 34 32 47Q30 34 17 32Q30 30 32 17Z" fill="#ffd34a"/>';
 for(const id of ['astreo','astraver'])registraPersonaje(id,creaAstro,{clase:'tema-ficha',insignia:estrella})
}

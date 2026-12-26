// Personajes con un esqueleto ya hecho (.glb con huesos, pesos y texturas). creaEsqueleto(ficha, opc) da las herramientas para moverlo;
// la forma de moverse la pone cada personaje. Las medidas van en unidades del modelo: +X es su izquierda y +Z el frente.
// Los giros se dan en los ejes del cuerpo, no en los de cada hueso: así no hay que saber cómo se orientó cada uno al modelar.
// Redondea una malla de pocos triángulos: parte cada uno en n×n y curva los trozos según hacia dónde miran sus esquinas (triángulos PN).
// Lo que hace esquina viva se queda como estaba. Lleva también las uv, los pesos y la sombra propia de cada vértice.
function redondea(P,N,U,J,W,S,F,n){
 const nv=P.length/3,sitio=new Map(),de=new Uint32Array(nv);let ns=0,alto=0;for(let i=1;i<P.length;i+=3)alto=Math.max(alto,Math.abs(P[i]));const Q=4e3/alto;
 for(let i=0;i<nv;i++){const k=Math.round(P[i*3]*Q)+'_'+Math.round(P[i*3+1]*Q)+'_'+Math.round(P[i*3+2]*Q);let j=sitio.get(k);if(j===undefined)sitio.set(k,j=ns++);de[i]=j}
 const M=new Float64Array(ns*3),viva=new Float64Array(ns).fill(1),nc=new Float64Array(F.length);
 for(let t=0;t<F.length;t+=3){
  const a=F[t]*3,b=F[t+1]*3,c=F[t+2]*3,x1=P[b]-P[a],y1=P[b+1]-P[a+1],z1=P[b+2]-P[a+2],x2=P[c]-P[a],y2=P[c+1]-P[a+1],z2=P[c+2]-P[a+2],v=[y1*z2-z1*y2,z1*x2-x1*z2,x1*y2-y1*x2],l=Math.hypot(...v)||1;
  for(let k=0;k<3;k++){nc[t+k]=v[k]/l;for(let q=0;q<3;q++)M[de[F[t+q]]*3+k]+=v[k]}
 }
 for(let i=0;i<ns;i++){const l=Math.hypot(M[i*3],M[i*3+1],M[i*3+2])||1;for(let k=0;k<3;k++)M[i*3+k]/=l}
 for(let t=0;t<F.length;t+=3)for(let q=0;q<3;q++){const j=de[F[t+q]]*3,d=M[j]*nc[t]+M[j+1]*nc[t+1]+M[j+2]*nc[t+2];viva[j/3]=Math.min(viva[j/3],clamp((d-.25)/.45))}
 const o={P:[],N:[],U:[],J:[],W:[],S:[],F:[]},hechos=new Map(),peso=new Map();
 const punto=(v,b)=>{   // v: las tres esquinas; b: cuánto de cada una, en n-avos
  const fuera=[0,1,2].filter(k=>b[k]),clave=fuera.length<3?fuera.map(k=>[v[k],b[k]]).sort((x,y)=>x[0]-y[0]).join():'';if(clave&&hechos.has(clave))return hechos.get(clave);
  const w=b.map(x=>x/n),p=[0,0,0],nn=[0,0,0];for(let k=0;k<3;k++)for(let q=0;q<3;q++){nn[k]+=w[q]*N[v[q]*3+k];p[k]+=w[q]*w[q]*w[q]*P[v[q]*3+k]}
  let centro=[0,0,0],esq=[0,0,0];for(let k=0;k<3;k++)for(let q=0;q<3;q++)esq[k]+=P[v[q]*3+k]/3;
  for(let i=0;i<3;i++)for(let j=0;j<3;j++)if(i!==j){   // punto de control pegado a la esquina i, camino de la j
   const s=de[v[i]]*3,A=v[i]*3,B=v[j]*3,h=((P[B]-P[A])*M[s]+(P[B+1]-P[A+1])*M[s+1]+(P[B+2]-P[A+2])*M[s+2])*Math.min(viva[s/3],viva[de[v[j]]]);
   for(let k=0;k<3;k++){const c=(2*P[A+k]+P[B+k]-h*M[s+k])/3;p[k]+=3*w[i]*w[i]*w[j]*c;centro[k]+=c/6}
  }
  const l=Math.hypot(...nn)||1,id=o.P.length/3;for(let k=0;k<3;k++)p[k]+=6*w[0]*w[1]*w[2]*(1.5*centro[k]-.5*esq[k]);
  o.P.push(...p);o.N.push(nn[0]/l,nn[1]/l,nn[2]/l);if(U)for(let k=0;k<2;k++)o.U.push(w[0]*U[v[0]*2+k]+w[1]*U[v[1]*2+k]+w[2]*U[v[2]*2+k]);if(S)o.S.push(w[0]*S[v[0]]+w[1]*S[v[1]]+w[2]*S[v[2]]);
  peso.clear();for(let q=0;q<3;q++)if(w[q])for(let k=0;k<4;k++){const x=W[v[q]*4+k]*w[q];if(x)peso.set(J[v[q]*4+k],(peso.get(J[v[q]*4+k])||0)+x)}
  const m=[...peso].sort((x,y)=>y[1]-x[1]).slice(0,4),t=m.reduce((x,y)=>x+y[1],0)||1;for(let k=0;k<4;k++){o.J.push(m[k]?.[0]||0);o.W.push((m[k]?.[1]||0)/t)}
  if(clave)hechos.set(clave,id);return id
 };
 for(let t=0;t<F.length;t+=3){
  const v=[F[t],F[t+1],F[t+2]],fila=[];for(let i=0;i<=n;i++){fila[i]=[];for(let j=0;j<=n-i;j++)fila[i][j]=punto(v,[n-i-j,j,i])}
  for(let i=0;i<n;i++)for(let j=0;j<n-i;j++){o.F.push(fila[i][j],fila[i][j+1],fila[i+1][j]);if(j<n-i-1)o.F.push(fila[i][j+1],fila[i+1][j+1],fila[i+1][j])}
 }
 return o
}
const patronesHueso=new Map(),limpiaHueso=t=>t.replace(/_\d+$/,'');
function patronHueso(modelo){
 const clave=modelo[mobile?'movil':'pc'];if(patronesHueso.has(clave))return patronesHueso.get(clave);
 const u=archivoDe(modelo),fin=20+new DataView(u.buffer,u.byteOffset).getUint32(12,true),g=JSON.parse(new TextDecoder().decode(u.subarray(20,fin))),bin=u.byteOffset+fin+8;
 const lee=i=>{
  const a=g.accessors[i],v=g.bufferViews[a.bufferView],n={SCALAR:1,VEC2:2,VEC3:3,VEC4:4,MAT4:16}[a.type],C={5121:Uint8Array,5123:Uint16Array,5125:Uint32Array,5126:Float32Array}[a.componentType];
  const b=n*C.BYTES_PER_ELEMENT,paso=v.byteStride||b,ini=bin+(v.byteOffset||0)+(a.byteOffset||0),r=new C(a.count*n);
  if(paso===b)return new C(u.buffer.slice(ini,ini+a.count*b));   // de una vez: punto por punto paraba el juego dos décimas con un cuerpo grande
  const de=new Uint8Array(u.buffer,ini),va=new Uint8Array(r.buffer);for(let k=0;k<a.count;k++)for(let j=0;j<b;j++)va[k*b+j]=de[k*paso+j];return r
 };
 // Hasta que están todas las texturas no se dibuja nada: si no, se vería negro o a trozos un instante
 const falta={n:(g.textures||[]).length,lista:[]};
 const mapas=(g.textures||[]).map(t=>{
  const im=g.images[t.source],v=g.bufferViews[im.bufferView],x=new T.Texture(),img=new Image(),ini=bin+(v.byteOffset||0);
  x.flipY=false;x.colorSpace=T.SRGBColorSpace;x.wrapS=x.wrapT=T.RepeatWrapping;x.anisotropy=mobile?2:8;
  const trozo=new Blob([u.buffer.slice(ini,ini+v.byteLength)],{type:im.mimeType}),lista=i=>{x.image=i;x.needsUpdate=true;if(!--falta.n)for(const m of falta.lista.splice(0))m.visible=true},abre=()=>{img.onload=()=>{lista(img);URL.revokeObjectURL(img.src)};img.src=URL.createObjectURL(trozo)};
  // Con un tope de tamaño (la aventura en el móvil), se abre aparte, sin parar el juego, y se manda a la gráfica en cuanto está
  const tope=window.TOPE_DIBUJO;if(!tope||!window.createImageBitmap)abre();
  else (async()=>{const o={premultiplyAlpha:'none',colorSpaceConversion:'none'};let b=await createImageBitmap(trozo,o);const k=tope/Math.max(b.width,b.height);if(k<1){const c=await createImageBitmap(b,{...o,resizeWidth:Math.round(b.width*k),resizeHeight:Math.round(b.height*k),resizeQuality:'high'});b.close();b=c}x.onUpdate=()=>{x.onUpdate=null;x.image={width:b.width,height:b.height};b.close()};lista(b);renderer.initTexture(x)})().catch(()=>{if(!x.image)abre()});
  return x
 });
 const piel=g.skins[0],inv=lee(piel.inverseBindMatrices),padre=new Map();g.nodes.forEach((n,i)=>{for(const h of n.children||[])padre.set(h,i)});
 const huesos=piel.joints.map((j,k)=>{const m=new T.Matrix4().fromArray(inv,k*16).invert(),p=vec(),q=new T.Quaternion(),s=vec();m.decompose(p,q,s);return {nombre:limpiaHueso(g.nodes[j].name||'h'+k),padre:piel.joints.indexOf(padre.get(j)),p,q}});
 let alto=0;const partes=[];
 for(const m of g.meshes)for(const pr of m.primitives){
  const a=pr.attributes,geo=new T.BufferGeometry(),pon=(n,arr,d)=>geo.setAttribute(n,new T.BufferAttribute(arr,d)),parte=modelo.suave?.[mobile?'movil':'pc']||1;
  let P=lee(a.POSITION),N=lee(a.NORMAL),U=a.TEXCOORD_0!=null?lee(a.TEXCOORD_0):null,J=lee(a.JOINTS_0),W=lee(a.WEIGHTS_0),S=a._SOMBRA!=null?lee(a._SOMBRA):null,F=lee(pr.indices);
  if(parte>1)({P,N,U,J,W,S,F}=redondea(P,N,U,J,W,S,F,parte));
  pon('position',Float32Array.from(P),3);pon('normal',Float32Array.from(N),3);if(U)pon('uv',Float32Array.from(U),2);pon('skinIndex',Uint16Array.from(J),4);pon('skinWeight',Float32Array.from(W),4);
  pon('propia',S?.length?Float32Array.from(S):new Float32Array(P.length/3).fill(1),1);geo.setIndex(new T.BufferAttribute(Uint32Array.from(F),1));geo.computeBoundingBox();alto=Math.max(alto,geo.boundingBox.max.y);
  const mt=g.materials[pr.material].pbrMetallicRoughness||{};partes.push({nombre:m.name||'',geo,mapa:mapas[mt.baseColorTexture?.index]||null,color:mt.baseColorFactor||[1,1,1]})
 }
 // «alto» en la ficha: si algo del modelo sobresale (unas lianas estiradas), la altura no se mide desde ahí
 if(modelo.alto)alto=modelo.alto;const patron={huesos,partes,alto,falta};patronesHueso.set(clave,patron);return patron
}
// Luz de los modelos con huesos: la sombra que se hace el cuerpo a sí mismo, un borde que coge la luz del cielo y un brillo suave.
const GLSL_PROPIA=`{
 float propia=smoothstep(.1,.93,vPropia);vec3 mira=normalize(vViewPosition);float canto=1.-clamp(dot(normal,mira),0.,1.);
 vec3 cenit=normalize((viewMatrix*vec4(0.,1.,0.,0.)).xyz);float cielo=.5+.5*dot(normal,cenit);
 outgoingLight*=mix(vec3(.36,.33,.44),vec3(1.),propia);
 outgoingLight+=diffuseColor.rgb*vec3(.2,.11,.07)*(1.-propia)*propia*2.;
 outgoingLight+=(diffuseColor.rgb*.75+.07)*vec3(.82,.95,1.12)*pow(canto,3.)*cielo*cielo*propia*bordeH;
 vec3 medio=normalize(mira+normalize(cenit+vec3(.35,0.,.25)));outgoingLight+=vec3(1.,.97,.9)*pow(clamp(dot(normal,medio),0.,1.),pulidoH.y)*pulidoH.x*propia;
}
#include <opaque_fragment>`;
function luzPropia(m,{borde=.55,pulido=[.05,26]}={}){
 const u={bordeH:{value:borde},pulidoH:{value:new T.Vector2(...pulido)}};
 m.onBeforeCompile=s=>{Object.assign(s.uniforms,u);
  s.vertexShader='attribute float propia;varying float vPropia;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvPropia=propia;');
  s.fragmentShader='varying float vPropia;uniform float bordeH;uniform vec2 pulidoH;\n'+s.fragmentShader.replace('#include <opaque_fragment>',GLSL_PROPIA)};
 m.customProgramCacheKey=()=>'huesos';return m
}
// Para un modelo que no la trae: cuánta luz le llega a cada vértice sin que la tape el propio cuerpo (1, toda). Se mira en una rejilla de cubos
function sombraPropia(geo,suave=0,N=56){
 const P=geo.attributes.position,Q=geo.attributes.normal,n=P.count,F=geo.index,b=new T.Box3().setFromBufferAttribute(P),c=b.getSize(vec()),l=Math.max(c.x,c.y,c.z)/N,G=[c.x,c.y,c.z].map(v=>Math.ceil(v/l)+1),lleno=new Uint8Array(G[0]*G[1]*G[2]);
 const celda=(x,y,z)=>{const i=(x-b.min.x)/l|0,j=(y-b.min.y)/l|0,k=(z-b.min.z)/l|0;return x<b.min.x||y<b.min.y||z<b.min.z||i>=G[0]||j>=G[1]||k>=G[2]?-1:i+G[0]*(j+G[1]*k)};
 for(let f=0;f<F.count;f+=3){const v=[0,1,2].map(q=>F.getX(f+q)),d=Math.max(...[0,1,2].map(q=>Math.hypot(P.getX(v[q])-P.getX(v[(q+1)%3]),P.getY(v[q])-P.getY(v[(q+1)%3]),P.getZ(v[q])-P.getZ(v[(q+1)%3])))),m=Math.min(12,Math.ceil(d/l)+1);
  for(let i=0;i<=m;i++)for(let j=0;j<=m-i;j++){const A=i/m,B=j/m,C=1-A-B,o=celda(A*P.getX(v[0])+B*P.getX(v[1])+C*P.getX(v[2]),A*P.getY(v[0])+B*P.getY(v[1])+C*P.getY(v[2]),A*P.getZ(v[0])+B*P.getZ(v[1])+C*P.getZ(v[2]));if(o>=0)lleno[o]=1}}
 const D=[];for(let i=0;i<40;i++){const y=1-(i+.5)/20,r=Math.sqrt(1-y*y),a=i*2.39996;D.push([Math.cos(a)*r,y,Math.sin(a)*r])}
 const S=new Float32Array(n);
 for(let i=0;i<n;i++){const x=P.getX(i),y=P.getY(i),z=P.getZ(i),nx=Q.getX(i),ny=Q.getY(i),nz=Q.getZ(i);let ve=0,to=0;
  for(const [dx,dy,dz] of D){const co=dx*nx+dy*ny+dz*nz;if(co<.12)continue;const pe=co*(.75+.25*dy);to+=pe;let k=2.2;for(;k<13;k+=1.1){const o=celda(x+(nx*.9+dx*k)*l,y+(ny*.9+dy*k)*l,z+(nz*.9+dz*k)*l);if(o<0){k=13;break}if(lleno[o])break}ve+=pe*Math.min(1,Math.max(0,(k-2.2)/10.8))}
  S[i]=to?suave+(1-suave)*ve/to:1}
 return new T.BufferAttribute(S,1)
}
// Muelle: sigue a «meta» con peso; w = rapidez (rad/s), z = freno (1 = sin rebote)
const muelleH=(s,meta,w,z,dt)=>{for(let n=Math.ceil(dt/.008),h=dt/n;n--;){s.v+=(w*w*(meta-s.x)-2*z*w*s.v)*h;s.x+=s.v*h}return s.x};
function creaEsqueleto(ficha,opc={}){
 const patron=patronHueso(ficha.modelo),rival=opc.dueño==='rival',E=ficha.altura/patron.alto;
 const raiz=new T.Group(),cuerpo=new T.Group();raiz.rotation.order='YXZ';cuerpo.scale.setScalar(E);raiz.add(cuerpo);raiz.visible=false;(rival?scene:player).add(raiz);
 // R: cómo está cada hueso en reposo. M: giro que se quiere. A: giro que tiene ahora. O: cuánto se mueve de su sitio
 const H={},R={},M={},A={},O={},ritmo={},padre={},lista=[];
 const huesos=patron.huesos.map((h,i)=>{
  const b=new T.Bone(),n=h.nombre,pa=patron.huesos[h.padre];b.name=n;H[n]=b;padre[n]=pa?.nombre;lista.push(n);
  const qi=pa?pa.q.clone().invert():new T.Quaternion(),pl=h.p.clone().sub(pa?pa.p:vec()).applyQuaternion(qi);
  R[n]={p:h.p,q:h.q,qi,pl};M[n]=new T.Quaternion();A[n]=new T.Quaternion();O[n]=vec();b.position.copy(pl);b.quaternion.copy(qi).multiply(h.q);return b
 });
 patron.huesos.forEach((h,i)=>(h.padre>=0?huesos[h.padre]:cuerpo).add(huesos[i]));
 const inversas=patron.huesos.map(h=>new T.Matrix4().compose(h.p,h.q,vec(1,1,1)).invert()),esqueleto=new T.Skeleton(huesos,inversas),mallas={},materiales=new Map(),cambia={};
 for(const p of patron.partes){
  const k=p.mapa||p.color.join();if(!materiales.has(k)){const caras=ficha.modelo.caras?.[p.nombre];let mapa=p.mapa;
   if(caras){const v=p.mapa.source.version;mapa=p.mapa.clone();p.mapa.source.version=v;cambia[caras]=mapa;if(patron.falta.n)patron.falta.lista.push({set visible(_){mapa.version++}});else mapa.version++}   // esta pieza cambia de dibujo: ojos o boca
   const m=luzPropia(new T.MeshLambertMaterial({map:mapa,side:T.DoubleSide}),ficha.modelo.luz);if(!p.mapa)m.color.setRGB(...p.color);else m.color.setScalar(ficha.modelo.brillo??1.35);if(patron.falta.n){m.visible=false;patron.falta.lista.push(m)}materiales.set(k,m)}
  const o=new T.SkinnedMesh(p.geo,materiales.get(k));o.userData.conLuz=true;o.castShadow=o.receiveShadow=true;o.frustumCulled=false;cuerpo.add(o);o.bind(esqueleto,new T.Matrix4());mallas[p.nombre]=o
 }
 const e=new T.Euler(0,0,0,'YXZ'),q1=new T.Quaternion(),q2=new T.Quaternion(),q3=new T.Quaternion(),a=vec(),b=vec(),d=vec(),n1=vec(),k1=vec();let fresco=true;
 const dirReposo=(x,y)=>y.isVector3?y:R[x].dir?.[y]||((R[x].dir??={})[y]=R[y].p.clone().sub(R[x].p).normalize());
 const suma=(n,x,y,z)=>M[n]?.multiply(q1.setFromEuler(e.set(x,y,z)));
 const hacia=(x,y,v)=>new T.Quaternion().setFromUnitVectors(dirReposo(x,y),d.copy(v).normalize());
 // Dónde está un hueso ahora: posición y giro en las medidas del modelo
 function lugar(n,p,q){
  const pa=padre[n];if(!pa){p.copy(H[n].position);q.copy(H[n].quaternion);return}
  lugar(pa,p,q);p.add(k1.copy(H[n].position).applyQuaternion(q));q.multiply(H[n].quaternion)
 }
 return {
  raiz,cuerpo,H,R,M,A,O,E,mallas,rival,alto:patron.alto,
  // cara('ojos',columna,fila): qué dibujo se ve, contando desde el que trae el modelo
  cara(n,c,f){cambia[n]?.offset.set(c*.5,f*.25)},
  get fresco(){return fresco},
  limpia(){for(const n of lista){M[n].identity();O[n].set(0,0,0);ritmo[n]=0}},
  gira:suma,
  // Brazo: hacia dónde apuntan el brazo y el antebrazo, vistos desde el pecho; «lleva» es [hueso, su punta o su eje en reposo, dirección] de lo que tenga en la mano
  brazo([br,an,ma],v,w,lleva,rit=0){
   const x=hacia(br,an,v),y=hacia(an,ma,w);M[br].copy(x);M[an].copy(x.invert()).multiply(y);
   if(lleva)M[lleva[0]].copy(y.invert()).multiply(hacia(lleva[0],lleva[1],lleva[2]));ritmo[br]=ritmo[an]=rit;if(lleva)ritmo[lleva[0]]=rit
  },
  ritmo(n,r){ritmo[n]=r},
  // Lleva cada hueso hacia su meta: despacio lo blando, deprisa los golpes
  aplica(dt,r=16){
   for(const n of lista){
    const x=A[n];if(fresco)x.copy(M[n]);else x.slerp(M[n],1-Math.exp(-dt*(ritmo[n]||r)));
    H[n].quaternion.copy(R[n].qi).multiply(x).multiply(R[n].q);H[n].position.copy(R[n].pl);if(O[n].lengthSq())H[n].position.add(k1.copy(O[n]).applyQuaternion(R[n].qi))
   }
   fresco=false
  },
  // Pierna: lleva el tobillo a «meta» doblando la rodilla hacia «rodilla» y pone la planta con esa inclinación y ese giro
  pierna([mu,pa,pi],meta,rodilla,cabeceo=0,vira=0){
   const l1=R[pa].p.distanceTo(R[mu].p),l2=R[pi].p.distanceTo(R[pa].p);lugar(padre[mu],a,q1);const tronco=q2.copy(q1).multiply(q3.copy(R[padre[mu]].q).invert());
   a.add(k1.copy(H[mu].position).applyQuaternion(q1));d.copy(meta).sub(a);const D=clamp(d.length(),Math.abs(l1-l2)*1.05+.01,(l1+l2)*.9995);d.normalize();
   const x=(D*D+l1*l1-l2*l2)/(2*D),y=Math.sqrt(Math.max(0,l1*l1-x*x));n1.copy(rodilla).addScaledVector(d,-rodilla.dot(d)).normalize();
   const uno=b.copy(d).multiplyScalar(x).addScaledVector(n1,y),dos=k1.copy(d).multiplyScalar(D).sub(uno);uno.normalize();dos.normalize();
   const pon=(n,hijo,v)=>{const w=n1.copy(dirReposo(n,hijo)).applyQuaternion(tronco),g=new T.Quaternion().setFromUnitVectors(w,v).multiply(tronco).multiply(R[n].q);H[n].quaternion.copy(q1).invert().multiply(g);q1.copy(g)};
   pon(mu,pa,uno);pon(pa,pi,dos);H[pi].quaternion.copy(q1).invert().multiply(q3.setFromEuler(e.set(cabeceo,vira,0))).multiply(R[pi].q)
  },
  lugar,
  punto:n=>H[n].getWorldPosition(vec()),
  // Altura del suelo bajo un pie, para las cuestas (solo el jugador: los demás pasean por sitios casi llanos)
  piso(x,z){if(rival||!mundo.sueloEn)return 0;raiz.localToWorld(b.set(x*E,0,z*E));const h=mundo.sueloEn(b.x,b.z);return h===null?0:clamp((h-b.y)/E,-.12*patron.alto,.12*patron.alto)},
  reset(){fresco=true},
  dispose(){raiz.removeFromParent();esqueleto.dispose();materiales.forEach(m=>m.dispose())}
 }
}
// Andar sin que patine el pie: mientras apoya, retrocede justo lo que avanza el cuerpo.
// «largo» es lo que recorre un pie apoyado, en metros y a tope de velocidad.
// «largo»: lo que recorre un pie apoyado (m). «ritmo»: zancadas por segundo, despacio y a tope. Si el paso no da para más, hay un rato en el aire.
function creaPaso({largo,tope,ritmo,saltito=false}){
 const F=v=>lerp(ritmo[0],ritmo[1],ramp(v,0,tope))*clamp(v/.35),parte=v=>clamp(largo*F(v)/Math.max(.01,v),.13,.64);
 return {parte,cadencia:(v,g=0)=>Math.max(TAU*F(v),v<.25?4.4*clamp((Math.abs(g)-.5)/1.5):0),
  // f: en qué momento del paso está (0 a 1). Devuelve z (delante), y (alto) y gira (talón o punta), con el tramo en unidades del modelo
  pie(f,v,E,alza){
   f=((f%1)+1)%1;const B=parte(v),S=v<.01?0:v/F(v)*B/E,w=clamp(v/tope*1.6);
   if(f<B){const s=f/B,t=smooth(clamp((s-.62)/.38));return {apoya:true,z:S*(.5-s),y:0,gira:-.2*(1-smooth(clamp(s/.18)))*w+.5*t*w,talon:t}}
   const u=(f-B)/(1-B);return {apoya:false,z:S*(smooth(u)-.5)-.12*S*Math.sin(TAU*u),y:alza*Math.sin(PI*Math.pow(u,.85)),gira:lerp(.5*w,-.2*w,smooth(u))+.3*w*Math.sin(PI*u),talon:0}
  },
  // Cuánto sube el cuerpo: andando, poco; con un rato en el aire, lo que da la gravedad en ese tiempo. Devuelve [altura, en el aire 0..1]
  bote(f,v,E){
   const n=saltito?1:2,B=clamp(parte(v)*n),h=(((f*n)%1)+1)%1,T=(1-B)/(n*Math.max(.5,F(v))),H=Math.min(1.2*T*T,largo*.75)/E;
   return h<B?[-.3*H*Math.sin(PI*h/B),0]:[4*H*(h-B)/(1-B)*(1-(h-B)/(1-B)),(h-B)/(1-B)]
  }}
}

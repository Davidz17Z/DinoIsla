// Personajes con un esqueleto ya hecho (.glb con huesos, pesos y texturas). creaEsqueleto(ficha, opc) da las herramientas para moverlo;
// la forma de moverse la pone cada personaje. Las medidas van en unidades del modelo: +X es su izquierda y +Z el frente.
// Los giros se dan en los ejes del cuerpo, no en los de cada hueso: así no hay que saber cómo se orientó cada uno al modelar.
const patronesHueso=new Map(),limpiaHueso=t=>t.replace(/_\d+$/,'');
function patronHueso(modelo){
 const clave=modelo[mobile?'movil':'pc'];if(patronesHueso.has(clave))return patronesHueso.get(clave);
 const u=archivoDe(modelo),fin=20+new DataView(u.buffer,u.byteOffset).getUint32(12,true),g=JSON.parse(new TextDecoder().decode(u.subarray(20,fin))),bin=u.byteOffset+fin+8;
 const lee=i=>{
  const a=g.accessors[i],v=g.bufferViews[a.bufferView],n={SCALAR:1,VEC2:2,VEC3:3,VEC4:4,MAT4:16}[a.type],C={5121:Uint8Array,5123:Uint16Array,5125:Uint32Array,5126:Float32Array}[a.componentType];
  const b=n*C.BYTES_PER_ELEMENT,paso=v.byteStride||b,ini=bin+(v.byteOffset||0)+(a.byteOffset||0),r=new C(a.count*n);
  for(let k=0;k<a.count;k++)r.set(new C(u.buffer.slice(ini+k*paso,ini+k*paso+b)),k*n);return r
 };
 // Hasta que están todas las texturas no se dibuja nada: si no, se vería negro o a trozos un instante
 const falta={n:(g.textures||[]).length,lista:[]};
 const mapas=(g.textures||[]).map(t=>{
  const im=g.images[t.source],v=g.bufferViews[im.bufferView],x=new T.Texture(),img=new Image(),ini=bin+(v.byteOffset||0);
  x.flipY=false;x.colorSpace=T.SRGBColorSpace;x.wrapS=x.wrapT=T.RepeatWrapping;x.anisotropy=mobile?2:8;
  img.onload=()=>{x.image=img;x.needsUpdate=true;if(!--falta.n)for(const m of falta.lista.splice(0))m.visible=true;URL.revokeObjectURL(img.src)};img.src=URL.createObjectURL(new Blob([u.buffer.slice(ini,ini+v.byteLength)],{type:im.mimeType}));return x
 });
 const piel=g.skins[0],inv=lee(piel.inverseBindMatrices),padre=new Map();g.nodes.forEach((n,i)=>{for(const h of n.children||[])padre.set(h,i)});
 const huesos=piel.joints.map((j,k)=>{const m=new T.Matrix4().fromArray(inv,k*16).invert(),p=vec(),q=new T.Quaternion(),s=vec();m.decompose(p,q,s);return {nombre:limpiaHueso(g.nodes[j].name||'h'+k),padre:piel.joints.indexOf(padre.get(j)),p,q}});
 let alto=0;const partes=[];
 for(const m of g.meshes)for(const pr of m.primitives){
  const a=pr.attributes,geo=new T.BufferGeometry(),pon=(n,arr,d)=>geo.setAttribute(n,new T.BufferAttribute(arr,d));
  pon('position',lee(a.POSITION),3);pon('normal',lee(a.NORMAL),3);if(a.TEXCOORD_0!=null)pon('uv',lee(a.TEXCOORD_0),2);pon('skinIndex',Uint16Array.from(lee(a.JOINTS_0)),4);pon('skinWeight',Float32Array.from(lee(a.WEIGHTS_0)),4);
  geo.setIndex(new T.BufferAttribute(lee(pr.indices),1));geo.computeBoundingBox();alto=Math.max(alto,geo.boundingBox.max.y);
  const mt=g.materials[pr.material].pbrMetallicRoughness||{};partes.push({nombre:m.name||'',geo,mapa:mapas[mt.baseColorTexture?.index]||null,color:mt.baseColorFactor||[1,1,1]})
 }
 const patron={huesos,partes,alto,falta};patronesHueso.set(clave,patron);return patron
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
 const inversas=patron.huesos.map(h=>new T.Matrix4().compose(h.p,h.q,vec(1,1,1)).invert()),esqueleto=new T.Skeleton(huesos,inversas),mallas={},materiales=new Map();
 for(const p of patron.partes){
  const k=p.mapa||p.color.join();if(!materiales.has(k)){const m=new T.MeshLambertMaterial({map:p.mapa,side:T.DoubleSide});if(!p.mapa)m.color.setRGB(...p.color);else m.color.setScalar(ficha.modelo.brillo??1.35);if(patron.falta.n){m.visible=false;patron.falta.lista.push(m)}materiales.set(k,m)}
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

// Versiones ligeras de los cuerpos y del suelo: los mismos puntos con menos triángulos. Bajar la nitidez no abarata un cuerpo, y en una gráfica floja
// los cuerpos son casi todo lo que cuesta un cuadro. Cuál toca lo decide lo grande que se ve en la pantalla, no a cuántos metros está: un personaje
// de 40 puntos de alto no necesita 20.000 triángulos, y con un protagonista enorme la cámara está lejos aunque los demás estén a su lado.
//   LIGERAS.elige(camara,malla,geometria) → la geometría que toca (la llama rendimiento.js en cada dibujo) · LIGERAS.justo: si el equipo va justo
const LIGERAS=(()=>{
 const CUERPO=[[.42,.004],[.17,.012],[.07,.03]],SUELO=[[.3,.1]],MENOS=1100;   // [parte de los triángulos, cuánto puede moverse la forma]; ninguna baja de MENOS
 // [puntos de pantalla por triángulo, tope de triángulos de un cuerpo]. Con el equipo justo manda el equipo, no el nombre de la calidad: LIGERAS.limites()
 const NORMAS={baja:[5,12e3],media:[3.5,16e3],alta:[2,34e3],ultra:[1.1,1e9]},preset=gfx.presets[gfx.preset]?gfx.preset:gfx.shadows?gfx.base:'baja';let fino=0,tope=0;
 const limites=()=>{const n=Object.values(NORMAS),i=Object.keys(NORMAS).indexOf(preset);[fino,tope]=n[E.paso>=5?0:E.paso>=2?Math.min(i,1):i];fino/=DETALLE.cuerpos;tope*=DETALLE.cuerpos};
 const E={justo:false,pelea:false,hechas:0,ms:0,hilo:false,paso:0},suelos=new Set(),JUSTO=mobile||LIGERO,cola=[],p=vec(),esperan=new Map();let taller=null,listo=false,marcha=false,num=0;
 DETALLE.oye(limites);
 const visto=g=>Math.min(g.drawRange.count,g.index.count);
 // Esto se ejecuta en otro hilo (o aquí, si no se puede): quita triángulos por pasadas, cada una sobre la anterior. Los bordes abiertos no se tocan,
 // para que no salgan rendijas entre trozos. Con textura cuenta dónde cae cada punto en la imagen, y con colores, el color: si no, el dibujo se deforma
 function adelgaza(M,{pos,nor,uv,col,ix,niveles,absoluto,menos}){
  const n=pos.length/3,h=3+(uv?2:0)+(col?3:0),a=new Float32Array(n*h),w=absoluto?.1:.4,pesos=[w,w,w];if(uv)pesos.push(1,1);if(col)pesos.push(.5,.5,.5);
  for(let i=0;i<n;i++){let k=i*h;for(let j=0;j<3;j++)a[k++]=nor?nor[i*3+j]:0;if(uv){a[k++]=uv[i*2];a[k++]=uv[i*2+1]}if(col)for(let j=0;j<3;j++)a[k++]=col[i*3+j]}
  const op=['LockBorder'],r=[];if(absoluto)op.push('ErrorAbsolute');let de=ix;
  for(const [parte,error] of niveles){const meta=Math.max(menos*3,Math.floor(ix.length*parte/3)*3);if(meta>de.length*.85)break;const [q]=M.simplifyWithAttributes(de,pos,3,a,h,pesos,null,meta,error,op);if(q.length>de.length*.85)continue;de=q;r.push(n<65535?new Uint16Array(q):q)}
  return r
 }
 const lee=(b,k)=>{if(!b)return null;const n=b.count,r=new Float32Array(n*k);for(let i=0;i<n;i++){r[i*k]=b.getX(i);r[i*k+1]=b.getY(i);if(k>2)r[i*k+2]=b.getZ(i)}return r};
 const encargo=g=>{const A=g.attributes,suelo=suelos.has(g);return {pos:lee(A.position,3),nor:lee(A.normal,3),uv:suelo?null:lee(A.uv,2),col:suelo?null:lee(A.color,3),ix:new Uint32Array(g.index.array.subarray(0,visto(g))),niveles:suelo?SUELO:CUERPO,absoluto:suelo,menos:suelo?0:MENOS}};
 function guarda(g,l,ms){
  const v=l.map(q=>{const r=new T.BufferGeometry();r.attributes=g.attributes;r.morphAttributes=g.morphAttributes;r.morphTargetsRelative=g.morphTargetsRelative;r.setIndex(new T.BufferAttribute(q,1));r.boundingSphere=g.boundingSphere;r.boundingBox=g.boundingBox;return r});
  g.userData.magras=v;g.userData.magra=v[0]||null;E.hechas++;E.ms+=ms
 }
 function sigue(){
  if(!cola.length){marcha=false;return}marcha=true;const g=cola.shift(),t=performance.now();
  if(taller){const d=encargo(g),id=++num;esperan.set(id,g);taller.postMessage([id,d],Object.values(d).filter(q=>q?.buffer).map(q=>q.buffer));setTimeout(sigue,4);return}
  try{guarda(g,adelgaza(MeshoptSimplifier,encargo(g)),performance.now()-t)}catch(e){console.warn('Sin versión ligera:',e)}setTimeout(sigue,suelos.has(g)?4:30)
 }
 const pide=g=>{if(g.userData.magra!==undefined)return;g.userData.magra=null;if(!g.index||g.groups.length>1||visto(g)<(suelos.has(g)?1500:3000))return;if(suelos.has(g))cola.push(g);else cola.unshift(g);if(listo&&!marcha)sigue()};
 const aqui=()=>{taller=null;E.hilo=false;cola.push(...esperan.values());esperan.clear();MeshoptSimplifier.ready.then(()=>{listo=true;if(!marcha)sigue()},()=>{})};
 try{
  taller=new Worker(URL.createObjectURL(new Blob(['const M=('+MESHOPT_+')();'+adelgaza+';onmessage=async({data:[id,d]})=>{await M.ready;const t=performance.now();let l=[];try{l=adelgaza(M,d)}catch(e){}postMessage([id,l,performance.now()-t],l.map(q=>q.buffer))}'],{type:'text/javascript'})));
  taller.onmessage=({data:[id,l,ms]})=>{const g=esperan.get(id);esperan.delete(id);if(g)guarda(g,l,ms)};taller.onerror=e=>{e.preventDefault?.();aqui()};E.hilo=listo=true
 }catch{aqui()}
 for(const t of terreno.trozos){suelos.add(t.malla.geometry);t.malla.userData.trozo=t;pide(t.malla.geometry)}
 const CERCA=JUSTO?9:26;let cuadro=-1,lente=1;
 // Cuántos triángulos merece un cuerpo que ocupa esto en la pantalla. Con un colchón, para que no salte de una versión a otra
 function elige(c,o,g){
  const v=g.userData.magras;if(!v){if(o.isSkinnedMesh)pide(g);return g}if(!v.length)return g;const t=o.userData.trozo;
  if(t)return Math.hypot(t.x-cam.position.x,t.z-cam.position.z)-t.r>(E.justo||E.pelea&&JUSTO?CERCA*.6:CERCA)?v[0]:g;
  const n=v.length;if(c.isOrthographicCamera)return v[Math.min(n-1,E.paso>=5?2:preset==='ultra'&&E.paso<2?0:1)];   // la sombra se pinta en unos cientos de puntos
  if(o.userData.borrosa)return v[n-1];
  if(c!==cam)return g;   // un retrato: de cerca y una vez
  if(renderer.info.render.frame!==cuadro){cuadro=renderer.info.render.frame;lente=canvas.height/(2*Math.tan(cam.fov*Math.PI/360))}
  const b=o.boundingSphere||g.boundingSphere;if(!b)return g;const e=o.matrixWorld.elements,s=Math.hypot(e[0],e[1],e[2]),r=b.radius*s,d=Math.max(r*.35,p.copy(b.center).applyMatrix4(o.matrixWorld).distanceTo(c.position)-r*.3),alto=2*r*lente/d,cine=mundo.cine?2:1,vale=Math.min(tope*cine,.35*alto*alto*cine/fino);
  const cual=q=>{let k=n;while(k>0&&v[k-1].index.count/3<q)k--;return k},u=o.userData;let k=cual(vale);if(u.nivelMalla!==undefined&&k>u.nivelMalla)k=Math.max(u.nivelMalla,cual(vale*1.3));u.nivelMalla=k;
  // Por encima del tope se queda en la mayor que quepa
  while(k<n&&(k?v[k-1].index.count:visto(g))/3>tope*cine*1.15)k++;return k?v[k-1]:g
 }
 return Object.assign(E,{elige,pide,limites,get faltan(){return cola.length+esperan.size}})
})();

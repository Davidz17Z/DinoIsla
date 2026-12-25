// Versiones ligeras de los cuerpos y del suelo: los mismos puntos con menos triángulos, para lo que está lejos, para las sombras y, en equipos justos,
// para pelear. Bajar la nitidez no abarata esto, y peleando se dibuja el triple de triángulos que paseando.
//   LIGERAS.elige(camara,malla,geometria) → la geometría que toca (la llama rendimiento.js en cada dibujo) · LIGERAS.justo: si el equipo va justo
const LIGERAS=(()=>{
 const E={justo:false,pelea:false,hechas:0,ms:0},cola=[],suelos=new Set(),JUSTO=mobile||LIGERO,PIEL=1,p=vec();let listo=false,marcha=false;
 // Detrás de los triángulos de un cuerpo van los de su sombra (gente.js): esos no se ven y ya son pocos
 const visto=g=>g.userData.sombra?.[0]??g.index.count;
 // El mismo cuerpo con menos triángulos. Los bordes abiertos no se tocan, para que no salgan rendijas entre trozos
 function reduce(g,parte,error,absoluto,peso=.4){
  // Con textura cuenta también dónde cae cada punto en la imagen: si no, el dibujo se deforma al quitar triángulos
  const P=g.attributes.position,N=g.attributes.normal,U=absoluto?null:g.attributes.uv,h=U?5:3,n=P.count,pos=new Float32Array(n*3),nor=new Float32Array(n*h),pesos=U?[peso,peso,peso,PIEL,PIEL]:[peso,peso,peso];for(let i=0;i<n;i++){pos[i*3]=P.getX(i);pos[i*3+1]=P.getY(i);pos[i*3+2]=P.getZ(i);if(N){nor[i*h]=N.getX(i);nor[i*h+1]=N.getY(i);nor[i*h+2]=N.getZ(i)}if(U){nor[i*h+3]=U.getX(i);nor[i*h+4]=U.getY(i)}}
  const ix=new Uint32Array(g.index.array.subarray(0,visto(g))),op=['LockBorder'];if(absoluto)op.push('ErrorAbsolute');
  const [q]=MeshoptSimplifier.simplifyWithAttributes(ix,pos,3,nor,h,pesos,null,Math.floor(ix.length*parte/3)*3,error,op);
  if(q.length>ix.length*.85)return null;
  const r=new T.BufferGeometry();r.attributes=g.attributes;r.morphAttributes=g.morphAttributes;r.morphTargetsRelative=g.morphTargetsRelative;r.setIndex(new T.BufferAttribute(n<65535?new Uint16Array(q):new Uint32Array(q),1));r.boundingSphere=g.boundingSphere;r.boundingBox=g.boundingBox;return r
 }
 function sigue(){
  if(!cola.length){marcha=false;return}marcha=true;
  const g=cola.shift(),t=performance.now();try{g.userData.magra=suelos.has(g)?reduce(g,.3,.1,true,.1):reduce(g,.42,.004)}catch(e){g.userData.magra=null}E.hechas++;E.ms+=performance.now()-t;setTimeout(sigue,suelos.has(g)?4:30)
 }
 const pide=g=>{g.userData.magra=null;if(!g.index||g.groups.length>1||visto(g)<(suelos.has(g)?1500:3000))return;cola.push(g);if(listo&&!marcha)sigue()};
 try{MeshoptSimplifier.ready.then(()=>{listo=true;if(!marcha)sigue()},()=>{})}catch{}
 for(const t of terreno.trozos){suelos.add(t.malla.geometry);t.malla.userData.trozo=t;pide(t.malla.geometry)}
 const CERCA=JUSTO?9:26,CUERPO=JUSTO?7:15;
 function elige(c,o,g){
  const l=g.userData.magra;if(l===null)return g;const t=o.userData.trozo;
  if(l===undefined){if(o.isSkinnedMesh)pide(g);return g}
  if(t)return Math.hypot(t.x-cam.position.x,t.z-cam.position.z)-t.r>(E.justo||E.pelea&&JUSTO?CERCA*.6:CERCA)?l:g;
  if(c.isOrthographicCamera&&g.userData.sombra)return g;
  if(c.isOrthographicCamera||E.justo||E.pelea&&JUSTO)return l;
  return p.setFromMatrixPosition(o.matrixWorld).distanceTo(cam.position)>CUERPO?l:g
 }
 return Object.assign(E,{elige,reduce})
})();

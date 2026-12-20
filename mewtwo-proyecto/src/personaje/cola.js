// Local axes: +Z forward, +Y up. Timing values are normalized per move.
// Keep a continuous silhouette through the whip, even when neighbouring
// segments bend sharply. Transport one frame along the curved spine.
function tailSurface({rig,chain,obj}){
 const count=mobile?36:60,sides=mobile?12:18,total=(count+1)*sides;
 const profile=[.13,.138,.119,.098,.076,.061,.049,.038,.031,.033,.048,.054,.001];
 const frames=Array.from({length:count+1},()=>vec()),points=chain.map(()=>vec());
 const path=new T.CatmullRomCurve3(points,false,'catmullrom',.47),inverse=new T.Matrix4();
 const geom=new T.BufferGeometry(),idx=[],color=[],finish=[],radii=[],cos=[],sin=[];
 const attr=()=>new T.BufferAttribute(new Float32Array(total*3),3).setUsage(T.DynamicDrawUsage);
 const xyz=attr(),norm=attr();
 for(let j=0;j<sides;j++){cos.push(Math.cos(j*TAU/sides));sin.push(Math.sin(j*TAU/sides))}
 for(let k=0;k<=count;k++){
  const f=k/count*12,l=Math.min(11,Math.floor(f)),u=f-l;
  const a=profile[Math.max(0,l-1)],b=profile[l],c=profile[l+1],d=profile[Math.min(12,l+2)];
  radii.push(l===11?.054*Math.sqrt(1-u*u):b+.5*u*((c-a)+u*(2*a-5*b+4*c-d+u*(3*(b-c)+d-a))));
  for(let j=0;j<sides;j++){
   const v=k*sides+j,w=k*sides+(j+1)%sides;
   color.push(.2932,.12753,.55423);finish.push(.453,.035,.62+.38*ramp(f,0,1.8),-1);
   if(k<count)idx.push(v,w,v+sides,w,w+sides,v+sides)
  }
 }
 geom.setIndex(idx);geom.setAttribute('position',xyz);geom.setAttribute('normal',norm);
 geom.setAttribute('color',new T.Float32BufferAttribute(color,3));geom.setAttribute('finish',new T.Float32BufferAttribute(finish,4));
 
 const skinPoints=new T.BufferAttribute(new Float32Array(total*3),3);
 for(let k=0;k<=count;k++)for(let j=0;j<sides;j++)skinPoints.setXYZ(k*sides+j,.084*cos[j],2.13*k/count,.084*sin[j]);
 geom.setAttribute('skinPoint',skinPoints);
 const armorRadius=radii.slice();
 const classicRadius=[.168,.154,.122,.097,.076,.062,.055,.048,.045,.048,.071,.094,0];
 function matchTail(){
  for(let k=0;k<=count;k++){
   const f=k/count*12,l=Math.min(11,Math.floor(f)),u=f-l;
   const a=classicRadius[Math.max(0,l-1)],b=classicRadius[l],c=classicRadius[l+1],d=classicRadius[Math.min(12,l+2)];
   radii[k]=classic?(l===11?.094*Math.sqrt(1-u*u):b+.5*u*((c-a)+u*(2*a-5*b+4*c-d+u*(3*(b-c)+d-a)))):armorRadius[k];
   for(let j=0;j<sides;j++)geom.attributes.color.setXYZ(k*sides+j,...(classic?[.297,.094,.238]:[.2932,.12753,.55423]));
  }
  for(let v=0;v<total;v++)geom.attributes.finish.setW(v,classic?-3:-1);
  geom.attributes.finish.needsUpdate=geom.attributes.color.needsUpdate=true
 }
 rig.userData.matchTail=matchTail;matchTail();
 const mesh=new T.Mesh(geom,obj.material);mesh.frustumCulled=false;mesh.castShadow=true;mesh.receiveShadow=true;rig.add(mesh);
 const t=vec(),x=vec(),y=vec(),r=vec(),seed=vec(0,1,0);
 return function(){
  inverse.copy(rig.matrixWorld).invert();
  for(let j=0;j<chain.length;j++)points[j].setFromMatrixPosition(chain[j].matrixWorld).applyMatrix4(inverse);
  for(let k=0;k<=count;k++)path.getPoint(k/count,frames[k]);
  x.copy(seed);
  for(let k=0;k<=count;k++){
   const p=frames[k],lo=Math.max(0,k-1),hi=Math.min(count,k+1);
   t.subVectors(frames[hi],frames[lo]);
   const slope=(radii[lo]-radii[hi])/Math.max(.001,t.length());t.normalize();
   if(Math.abs(t.dot(x))>.999)x.set(Math.abs(t.x)<.75?1:0,0,Math.abs(t.x)<.75?0:1);
   y.crossVectors(t,x).normalize();x.crossVectors(y,t);if(!k)seed.copy(x);
   for(let j=0;j<sides;j++){
    const v=k*sides+j;
    r.copy(x).multiplyScalar(cos[j]).addScaledVector(y,sin[j]);
    xyz.setXYZ(v,p.x+r.x*radii[k],p.y+r.y*radii[k],p.z+r.z*radii[k]);
    if(k===count)r.copy(t);else r.addScaledVector(t,slope).normalize();
    norm.setXYZ(v,r.x,r.y,r.z)
   }
  }
  xyz.needsUpdate=norm.needsUpdate=true
 }
}

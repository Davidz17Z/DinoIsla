// Daño visual de la sala. Ningún contacto de estos fragmentos participa en el combate.
const fractures=(()=>{
 const N=mobile?52:122,slots=mobile?6:11;
 let seed=23689;
 function rand(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
 function drawCrack(){
  const c=document.createElement('canvas'),size=mobile?256:512; c.width=c.height=size;
  const g=c.getContext('2d');g.scale(size/512,size/512);g.translate(256,256);
  const shadow=g.createRadialGradient(0,0,0,0,0,165);
  shadow.addColorStop(0,'#080817e8');shadow.addColorStop(.36,'#09092590');shadow.addColorStop(1,'#14102600');
  g.fillStyle=shadow;g.fillRect(-200,-200,400,400);
  function branch(x,y,angle,length,width,split){
   const pts=[[x,y]],count=5+Math.floor(rand()*6);
   for(let i=0;i<count;i++){
    const a=angle+(rand()-.5)*1.62;
    x+=length/count*Math.cos(a);y+=length/count*Math.sin(a);
    if(x*x+y*y>243*243)break;
    pts.push([x,y]);
    if(split&&i>0&&i<count-1&&rand()<.42)branch(x,y,a+(rand()>.5?1:-1)*(.49+rand()*.7),length*.37,width*.52,0)
   }
   function wedge(off,color){
    g.beginPath();g.moveTo(pts[0][0],pts[0][1]+off);
    for(let p of pts)g.lineTo(p[0],p[1]+off);
    for(let i=pts.length-1;i>=0;i--){
     const w=width*(1-i/Math.max(1,pts.length-1));
     g.lineTo(pts[i][0]+Math.sin(angle)*w,pts[i][1]-Math.cos(angle)*w+off)
    }
    g.closePath();g.fillStyle=color;g.fill()
   }
   wedge(1.7,'#a3c2d9a8');wedge(0,'#080b1bfa')
  }
  for(let j=0;j<15;j++){
   let a=TAU*(j+rand()*.52)/15;
   branch(0,0,a,99+rand()*172,3.7+rand()*6.5,1)
  }
  for(let j=0;j<235;j++){
   const a=rand()*TAU,d=rand()**2*134,r=1+(1-d/144)*rand()*10;
   g.fillStyle=rand()<.74?'#0b1021ce':'#455172ae';
   const x=Math.sin(a)*d,y=Math.cos(a)*d;
   g.beginPath();g.moveTo(x,y);g.lineTo(x+r,y-r*.3);g.lineTo(x+r*.4,y+r);g.closePath();g.fill()
  }
  const tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace;return tex
 }
 const map=drawCrack(),marks=Array.from({length:slots},()=>{
  let o=mesh(new T.PlaneGeometry(1,1),basic(0xffffff,{map,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-3}));
  o.visible=false;return {o,age:0,dur:0,size:0}
 });
 const shards=Array.from({length:N},()=>({p:vec(),v:vec(),w:vec(),size:vec(),q:new T.Quaternion(),life:0}));
 const batch=new T.InstancedMesh(new T.IcosahedronGeometry(1,0),new T.MeshLambertMaterial({color:0x889bc2,flatShading:true}),N);
 const pose=new T.Object3D(),q=new T.Quaternion(),e=new T.Euler(),shade=new T.Color(),scratch=vec();
 batch.frustumCulled=false;batch.instanceMatrix.setUsage(T.DynamicDrawUsage);
 batch.setColorAt(0,shade);batch.count=0;batch.visible=false;scene.add(batch);
 let slot=0,part=0,ttl=0,nextBump=-1,jetAt=-1,rivalJetAt=-1;
 function hit(p,n,power=1,ray=0){
  if(ray){
   if(simTime<(ray===1?jetAt:rivalJetAt))return;
   if(ray===1)jetAt=simTime+.29;else rivalJetAt=simTime+.29
  }
  santuario.impacto(p,n,power);
  const m=marks[slot++%slots],o=m.o;
  o.visible=!santuario.activo||n.y>.99;m.age=0;m.dur=ray?3:6.4;m.size=Math.min(4.85,2.55*power);
  o.position.copy(p).addScaledVector(n,.012);
  if(Math.abs(n.x)>.998)o.position.x=-Math.sign(n.x)*8.993;
  if(Math.abs(n.z)>.998)o.position.z=-Math.sign(n.z)*8.993;
  if(n.y<-.998)o.position.y=6.986;
  if(n.y>.998)o.position.y=.006+slot%slots*.00031;
  o.quaternion.setFromUnitVectors(Z,n).multiply(q.setFromAxisAngle(Z,rand()*TAU));
  o.scale.setScalar(m.size*.42);o.material.opacity=.85;
  ttl=7;
  const k=Math.min(power,1.9),num=Math.ceil((ray?7:mobile?13:22)*k);
  for(let i=0;i<num;i++){
   const sh=shards[part++%N],s=(.019+Math.pow(rand(),1.8)*.084)*k;
   sh.p.copy(p).addScaledVector(n,.088);
   sh.v.set(rand()-.5,rand()-.5,rand()-.5).normalize();
   if(sh.v.dot(n)<0)sh.v.reflect(n);
   sh.v.addScaledVector(n,.19+rand()*.45).multiplyScalar((1.2+3.9*rand())*Math.sqrt(k));
   sh.v.y+=.52+1.55*rand();
   sh.w.set(rand()-.5,rand()-.5,rand()-.5).multiplyScalar(25);
   sh.q.setFromEuler(e.set(rand()*6,rand()*6,rand()*6));
   sh.size.set(s,s*(.29+rand()*.4),s*(.51+.61*rand()));
   sh.life=1.25+rand()*1.65;sh.base=.28+.72*rand()
  }
  if(!ray||simTime>nextBump){
   nextBump=simTime+.62;
   tone(77,27,.35,Math.min(.129,.077*k),'sine');play('wall',.42,.67+.096*rand(),p);
   if(!ray){smoke(scratch.copy(p).addScaledVector(n,.125),1.64*k,.54);ring(p,n,0xafa4ff,1.37*k,.31,.57)}
  }
 }
 function update(dt){
  if(ttl<=0)return;
  ttl-=dt;
  for(const m of marks){
   if(!m.o.visible)continue;
   m.age+=dt;m.o.scale.setScalar(m.size*(.42+.58*ramp(m.age,0,.159)));
   m.o.material.opacity=.91*(1-ramp(m.age,m.dur*.59,m.dur));
   if(m.age>=m.dur)m.o.visible=false
  }
  let j=0;
  for(const a of shards){
   if(a.life<=0)continue;
   a.life-=dt;a.v.y-=9.81*dt;a.v.multiplyScalar(Math.exp(-dt*.48));a.p.addScaledVector(a.v,dt);
   for(const k of ['x','z'])if(Math.abs(a.p[k])>8.65){
    a.p[k]=Math.sign(a.p[k])*8.64;a.v[k]*=-.39
   }
   if(a.p.y>6.72){a.p.y=6.72;a.v.y=-Math.abs(a.v.y)*.3}
   if(a.p.y<a.size.y){
    a.p.y=a.size.y;a.v.y=Math.abs(a.v.y)>.78?Math.abs(a.v.y)*.32:0;
    a.v.x*=.71;a.v.z*=.71;a.w.multiplyScalar(.62)
   }
   a.q.multiply(q.setFromEuler(e.set(a.w.x*dt,a.w.y*dt,a.w.z*dt)));
   pose.position.copy(a.p);pose.quaternion.copy(a.q);pose.scale.copy(a.size).multiplyScalar(ramp(a.life,0,.48));
   pose.updateMatrix();batch.setMatrixAt(j,pose.matrix);batch.setColorAt(j++,shade.setRGB(a.base*.76,a.base*.82,a.base))
  }
  batch.count=j;batch.visible=!!j;
  if(j){batch.instanceMatrix.needsUpdate=true;batch.instanceColor.needsUpdate=true}
 }
 function reset(){santuario.reinicia();for(const m of marks)m.o.visible=false;for(const a of shards)a.life=0;batch.visible=false;ttl=0;jetAt=rivalJetAt=nextBump=-1}
 return {hit,update,reset}
})();

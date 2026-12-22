// Vestidos y capas: la pieza «Falda» de un modelo por piezas se mueve como tela. Son 8 hilos de dos huesos alrededor de la
// cintura, con muelles: se retrasan al avanzar, se retuercen al girar, se abren al caer y dejan paso a las piernas.
const HILOS=8;
// Una vez por modelo: junta las mallas de la pieza en sus ejes y reparte cada vértice entre los hilos según su ángulo y su altura.
function preparaFalda(grupo){
 grupo.updateMatrixWorld(true);
 const inversa=grupo.matrixWorld.clone().invert(),mallas=[];
 grupo.traverse(o=>{if(o.isMesh)mallas.push({geo:o.geometry.clone().applyMatrix4(inversa.clone().multiply(o.matrixWorld)),mat:o.material})});
 let largo=.01;for(const {geo} of mallas){const p=geo.attributes.position;for(let i=0;i<p.count;i++)largo=Math.max(largo,-p.getY(i))}
 const suma=Array(HILOS).fill(0),n=Array(HILOS).fill(1e-6);
 for(const {geo} of mallas){
  const p=geo.attributes.position,idx=new Uint16Array(p.count*4),w=new Float32Array(p.count*4);
  for(let i=0;i<p.count;i++){
   const x=p.getX(i),z=p.getZ(i),h=clamp(-p.getY(i)/largo),t=((Math.atan2(x,z)/(2*PI))%1+1)%1*HILOS,a=Math.floor(t)%HILOS,b=(a+1)%HILOS,f=smooth(t-Math.floor(t));
   const fijo=1-smooth(h/.16),bajo=smooth((h-.3)/.45);
   if(h<.3){idx.set([0,1+2*a,1+2*b,0],i*4);w.set([fijo,(1-fijo)*(1-f),(1-fijo)*f,0],i*4)}
   else{idx.set([1+2*a,1+2*b,2+2*a,2+2*b],i*4);w.set([(1-bajo)*(1-f),(1-bajo)*f,bajo*(1-f),bajo*f],i*4)}
   if(Math.abs(h-.5)<.08){const k=f<.5?a:b;suma[k]+=Math.hypot(x,z);n[k]++}
  }
  geo.setAttribute('skinIndex',new T.BufferAttribute(idx,4));geo.setAttribute('skinWeight',new T.BufferAttribute(w,4))
 }
 grupo.clear();for(const {geo,mat} of mallas)grupo.add(new T.Mesh(geo,mat));
 grupo.userData={largo,radios:suma.map((s,i)=>s/n[i])}
}
// Por instancia: huesos y muelles propios.
function creaFalda(grupo){
 const {largo,radios}=grupo.userData,fijo=new T.Bone(),A=[],B=[],huesos=[fijo];grupo.add(fijo);
 for(let i=0;i<HILOS;i++){
  const a=new T.Bone(),b=new T.Bone();a.rotation.order='YXZ';a.rotation.y=2*PI*i/HILOS;b.position.set(0,-.5*largo,radios[i]);
  a.add(b);grupo.add(a);A.push(a);B.push(b);huesos.push(a,b)
 }
 grupo.updateMatrixWorld(true);
 const esqueleto=new T.Skeleton(huesos);
 for(const m of grupo.children.filter(o=>o.isMesh)){
  const s=new T.SkinnedMesh(m.geometry,m.material);s.castShadow=s.receiveShadow=true;s.frustumCulled=false;m.removeFromParent();grupo.add(s);s.updateMatrixWorld(true);s.bind(esqueleto)
 }
 // muelles: inclinación (x, z), giro y apertura, en la cintura y en el bajo (que llega más tarde)
 const v=()=>({p:0,v:0}),alto=[v(),v(),v(),v()],bajo=[v(),v(),v(),v()];
 const muelle=(m,meta,fuerza,freno,dt)=>{m.v+=((meta-m.p)*fuerza-m.v*freno)*dt;m.p=clamp(m.p+m.v*dt,-1.2,1.2)};
 return {
  // extra: apertura añadida por la pose (0..1); piernas: cuánto se adelanta cada una (rad)
  mueve(c,dt,extra=0,piernas=[]){
   dt=Math.min(dt,1/30);
   const cs=Math.cos(c.cara),sn=Math.sin(c.cara),lx=c.vel.x*cs-c.vel.z*sn,lz=c.vel.x*sn+c.vel.z*cs;
   const metas=[clamp(-lx*.1,-.6,.6),clamp(-lz*.1,-.65,.45),clamp(-c.giro*.05,-.4,.4),clamp(-c.velocidadVertical*.09,-.08,.5)+.22*c.carga+extra];
   for(let k=0;k<4;k++){muelle(alto[k],metas[k],70,11,dt);muelle(bajo[k],metas[k],38,6,dt)}
   for(let i=0;i<HILOS;i++){
    const an=2*PI*i/HILOS,x=Math.sin(an),z=Math.cos(an),onda=Math.sin(c.tiempo*1.8+i*1.7);
    // hacia dentro casi no cede: están las piernas
    const dentro=s=>s<0?s*.22:Math.min(s,1);
    let s=dentro(alto[0].p*x+alto[1].p*z+alto[3].p+.02*onda);
    for(const g of piernas)s=Math.max(s,.8*g*Math.max(0,z));
    A[i].rotation.set(-s,an,alto[2].p);
    B[i].rotation.set(-.75*dentro(bajo[0].p*x+bajo[1].p*z+bajo[3].p+.045*Math.sin(c.tiempo*1.8+i*1.7-1)),0,.7*(bajo[2].p-.4*alto[2].p))
   }
  },
  reset(){for(const m of [...alto,...bajo])m.p=m.v=0},
  dispose(){esqueleto.dispose()}
 }
}

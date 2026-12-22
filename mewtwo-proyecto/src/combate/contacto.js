function touchWall(a,point,previous){
 const r=(isCharm?.55:1)*(a.i===0?.165:a.i===1?.138:.087);
 let contact=null;
 for(let axis of ['x','z']){
  const sign=Math.sign(point[axis]),gap=8.68-Math.abs(point[axis]);
  const towards=previous?(point[axis]-previous[axis])*sign:.01;
  if(gap>r||towards<-.012)continue;
  let p=point.clone(),n=vec();
  if(previous&&towards>.0001)p.lerp(previous,clamp((r-gap)/towards));
  p[axis]=8.68*sign;n[axis]=-sign;
  contact={p,n};break
 }
 return contact
}
function kinetic(a,point,dt){
 const {i,p,hit,id}=a;
 const end=hit+(i===2?.235:.147);
 const prev=a.tip;
 a.tip=point.clone();
 rival.melee(a,point);
 if(p<hit*.43||p>end)return;
 const speed=prev?point.distanceTo(prev)/dt:0;
 if(!a.contact&&speed>.6){
  let width=(isCharm?.59:1)*clamp(.021+speed*.003,.019,i===2?.066:.079);
  tracePath.push({point:point.clone(),time:simTime,width});
 }
 if(a.contact||p<hit*.62)return;
 const h=a.touch||touchWall(a,point,prev);
 if(h){
  a.contact=true;a.rebound=1;a.normal=h.n;
  let strength=(isTitan?1.42:isCharm?.55:1)*[.73,1.04,1.13][i]*(id==='upper'?1.16:1);
  if(!isCharm)fractures.hit(h.p,h.n,strength);impact(h.p,h.n,isCharm?0xffa334:mint,strength);burst(h.p.clone().addScaledVector(h.n,.045),0xffb763,10,.74,h.n);
  contactDust(h.p,h.n,strength);
  if(isCharm)play({jab:'zarpa',cross:'zarpa',upper:'chomp',kick:'golpeS',tail:'golpeS'}[id]||'golpeS',.9,.96+.08*Math.random(),h.p);else play(id,.82,1.02,h.p);tone(95,42,.16,.16*strength*(isCharm?.6:1),'sine')
 }else if(!a.air&&p>=hit){
  a.air=true;play('swish',.32,[1.32,.82,.71][i])
 }
}
function contactDust(p,n,strength){
 let haze=sprite(0xaab0c9,.14,scene,.35);
 haze.position.copy(p).addScaledVector(n,.08);
 fade(haze,.47,(t,dt)=>{haze.position.addScaledVector(n,.34*dt);haze.position.y+=dt*.33;haze.scale.setScalar(.21+1.11*t*strength);haze.material.opacity=.39*(1-t)**2})
}
function castOrigin(center,hand,shoot,charge){
 const offset=.245+.226*charge;
 let source=hand.clone().addScaledVector(shoot,offset);
 source.x=clamp(source.x,-8.61,8.61);source.z=clamp(source.z,-8.61,8.61);source.y=clamp(source.y,.06,6.68);
 return source
}
function drawIn(center,rad,col){
 if(simTime<drawIn.next)return;
 drawIn.next=simTime+.049;
 let dir=vec(Math.random()-.5,Math.random()-.5,Math.random()-.5).normalize();
 let start=center.clone().addScaledVector(dir,rad);
 let dot=sprite(col,.111);dot.position.copy(start);
 fade(dot,.22,t=>{dot.position.lerpVectors(start,center,smooth(t));dot.position.y+=.059*Math.sin(t*PI);dot.material.opacity=Math.sin(PI*t)})
}
function chargeSurface(a,at,d){
 const size=(isTitan?.265+.216*a.c:.151+.204*a.c)*ramp(a.p,0,.21),origin=castOrigin(null,at,d,a.c);
 held.visible=true;held.position.copy(origin);held.scale.setScalar(size*(1+.026*Math.sin(simTime*13)));
 spin(held,simTime);drawIn(origin,size+.36,isTitan?0xffdf73:0xd689ff);
 flash.position.copy(origin);flash.intensity=(1.18+a.c*2.1)*ramp(a.p,0,.2)
}
function peel(a){
 return {jab:.655,cross:.678,upper:.765,kick:.791,tail:.884,ray:.865,orb:.758,wave:.809,dash:.803}[a.id]||.9
}

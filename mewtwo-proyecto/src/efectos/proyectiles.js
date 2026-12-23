function beam(from,d,v){
 const r=efectosJugador().rayo;let {dist,n,point}=wallHit(from,d);
 const rh=rival.ray(from,d,dist);if(rh<dist){dist=rh;point=from.clone().addScaledVector(d,rh);n=d.clone().negate();rival.beamTick(point,d,ATQ('ray').dps,'beamT',ATQ('ray'))}
 if(rh>dist&&v>.32)fractures.hit(point,n,.72,1);if(r.mental){
  magiaHada.haz(from,d,dist,v,beamGroup.userData);
  arcCore.uniforms.clock.value=simTime;arcCore.uniforms.distanceToWall.value=dist
 }else beamPulse(from,d,dist);
 beamGroup.visible=true;beamGroup.position.lerpVectors(from,point,.5);beamGroup.quaternion.setFromUnitVectors(UP,d);beamGroup.scale.set(v*r.ancho,dist,v*r.ancho);
 if(r.mental)return;
 if(simTime>nextBeam){burst(point,white,3,.64,n);nextBeam=simTime+.088;ring(point.clone().addScaledVector(n,.055),n,r.anillo,r.radio,.32);flare(point,r.impacto,2,.19);burst(point,r.particulas,4,.65);ring(from,d,white,.45,.19);shake=Math.max(shake,.019)}
}
// Reparte los proyectiles de un ataque (del jugador o del rival): uno recto, o «cantidad» en abanico, uno detrás de otro.
function reparte(q,d,suelta){
 const n=q.cantidad||1,lado=vec(d.z,0,-d.x).normalize();
 for(let k=0;k<n;k++)suelta(n>1?d.clone().addScaledVector(lado,(q.abertura??.1)*(2*k/(n-1)-1)).normalize():d.clone(),k*.11)
}
const proyectil=(o,p,d,c,q,espera)=>{
 const hit=wallHit(p,d);o.position.copy(p);o.visible=!espera;
 return {o,d,q,espera,v:q.velocidad??1,distance:Math.max(0,hit.dist-o.scale.x),wall:hit.point,n:hit.n,c,life:0,elapsed:0}
};
// Proyectil guiado: gira hacia el objetivo hasta «guiado» radianes por segundo. Si ya lo ha pasado, sigue recto.
function guia(b,meta,dt){
 if(!b.q.guiado||!meta)return;
 const hacia=meta.clone().sub(b.o.position).normalize(),ang=b.d.angleTo(hacia);
 if(ang<.002||ang>1.5)return;
 b.d.lerp(hacia,Math.min(1,b.q.guiado*dt/ang)).normalize();
 const hit=wallHit(b.o.position,b.d);b.distance=Math.max(0,hit.dist-b.o.scale.x);b.wall=hit.point;b.n=hit.n
}
function launch(p,d,c){
 const q=ATQ('orb'),radio=held.scale.x;ring(p,d,efectosJugador().esfera.salida,.42+c*.35,.23,.7);
 reparte(q,d,(dir,espera)=>{held.scale.setScalar(radio);balls.push(proyectil(held,p,dir,c,q,espera));held=orbModel()});
 play(efectosJugador().sonidos.orb,.77+.22*c,1.15-c*.38)
}
// Estela de humo oscuro de la Bola Sombra (mezcla normal: oscurece en vez de sumar luz).
function smoke(p,size,dur){
 const x=pinta(toma('humo',()=>new T.Sprite(new T.SpriteMaterial({map:glowTex,transparent:true,depthWrite:false}))),0x12001f,.5);x.scale.setScalar(size);x.position.copy(p);scene.add(x);
 fade(x,dur,t=>{x.scale.setScalar(size*(1+.9*t));x.material.opacity=.5*(1-t)**1.5})
}
function updateFX(dt){
 for(let j=fx.length-1;j>=0;j--){let e=fx[j];e.t+=dt;if(e.t>=e.dur){remove(e.o);fx.splice(j,1)}else e.fn(e.t/e.dur,dt)}
 for(let j=balls.length-1;j>=0;j--){
  const esfera=efectosJugador().esfera;let b=balls[j],o=b.o;
  if(b.espera>0){b.espera-=dt;if(b.espera>0)continue;o.visible=true}
  guia(b,rival.target(),dt);
  let ds=Math.min(b.distance,b.v*(8+8*b.c)*(1+.51*ramp(b.elapsed,0,.193))*dt);b.elapsed+=dt;o.position.addScaledVector(b.d,ds);b.distance-=ds;b.life+=dt;spin(o,simTime);
  if(esfera.lunar){if(b.life>(mobile?.044:.024)){magiaHada.estela(o.position,o.scale.x);b.life=0}}else if(b.life>.032){flare(o.position,esfera.estela,1.02+.75*b.c,.24);smoke(o.position,o.scale.x*3.2,.34);b.life=0}
  if(rival.hitSphere(o.position,o.scale.x*.9)){const at=o.position.clone();if(rival.damage(b.q.daño+b.q.dañoCarga*b.c,'ranged',at,b.d,(2.5+3*b.c)*(b.q.empuje??1),false,b.q)){if(esfera.lunar)golpeLunar(at,b.d.clone().negate(),.86+.76*b.c);else{impact(at,b.d.clone().negate(),esfera.impacto,.8+.8*b.c);burst(at,white,14,1+b.c)}remove(o);balls.splice(j,1);continue}}
  if(b.distance<.001){fractures.hit(b.wall,b.n,1.1+1.02*b.c);if(esfera.lunar)golpeLunar(b.wall,b.n,.94+.93*b.c);else{impact(b.wall,b.n,esfera.impacto,1+1.13*b.c);smoke(b.wall.clone().addScaledVector(b.n,.15),1.6+1.4*b.c,.7);flare(b.wall,esfera.destello,1.8+b.c,.3);burst(b.wall,white,17,1.02+b.c,b.n)}remove(o);balls.splice(j,1)}
 }
 magiaHada.actualiza(dt)
}
function trail(a,b,col,size=.085){
 let d=b.clone().sub(a);if(d.lengthSq()<.00001)return;
 let o=vara(col,.69);o.position.lerpVectors(a,b,.5);o.quaternion.setFromUnitVectors(UP,d.clone().normalize());let h=d.length()+.037;
 o.scale.set(size,h,size);fade(o,.182,t=>{o.scale.set(size*(1-t),h,size*(1-t));o.material.opacity=.73*(1-t)})
}
const tracePath=[],maxRibbon=48,strip=new T.BufferGeometry(),rv=new Float32Array(maxRibbon*3*3),rc=new Float32Array(maxRibbon*3*4),ri=[];
for(let i=0;i<maxRibbon-1;i++)for(let j=0;j<2;j++){let k=i*3+j;ri.push(k,k+1,k+3,k+1,k+4,k+3)}
strip.setIndex(ri);strip.setAttribute('position',new T.BufferAttribute(rv,3));strip.setAttribute('color',new T.BufferAttribute(rc,4));
const ribbon=mesh(strip,shine(0xffffff,.89,{vertexColors:true,side:T.DoubleSide}));ribbon.frustumCulled=false;
function updateRibbon(){
 while(tracePath.length&&(simTime-tracePath[0].time>.203||tracePath.length>maxRibbon))tracePath.shift();
 let n=tracePath.length;ribbon.visible=n>1;if(!ribbon.visible)return;
 const efecto=efectosJugador();let last;
 for(let i=0;i<n;i++){
  let {point,time,width}=tracePath[i],f=1-(simTime-time)/.203;
  let dir=tracePath[Math.min(i+1,n-1)].point.clone().sub(tracePath[Math.max(0,i-1)].point);
  let normal=dir.cross(cam.position.clone().sub(point)).normalize();
  if(last&&normal.dot(last)<0)normal.negate();last=normal;
  for(let j=0;j<3;j++){
    let k=i*3+j;point.clone().addScaledVector(normal,(j-1)*width*Math.sqrt(f)).toArray(rv,k*3);
    const rgb=j===1?efecto.rgbCentro:efecto.rgbBorde;rgb.toArray(rc,k*4);rc[k*4+3]=j===1?f:.05*f
  }
 }
 strip.setDrawRange(0,(n-1)*12);strip.attributes.color.needsUpdate=true;strip.attributes.position.needsUpdate=true
}

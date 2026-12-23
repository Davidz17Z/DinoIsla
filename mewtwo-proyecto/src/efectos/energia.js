// Wind travelling from each palm towards the release point.
const arcCore=new T.ShaderMaterial({
 transparent:true,blending:T.AdditiveBlending,depthWrite:false,side:T.DoubleSide,
 uniforms:{clock:{value:0},distanceToWall:{value:1},tonoA:{value:new T.Color().setRGB(.17,.31,1)},tonoB:{value:new T.Color().setRGB(.95,.34,1)}},
 vertexShader:`varying vec2 q;void main(){q=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
 fragmentShader:`varying vec2 q;
 uniform float clock,distanceToWall;uniform vec3 tonoA,tonoB;
 void main(){
  float z=q.y*distanceToWall;
  float phase=q.x*18.84956+z*6.1-clock*22.;
  float wave=sin(phase+sin(phase*.6666667-z*.59+clock*3.4)*.68);
  float vein=pow(max(0.,wave),21.);
  float moving=pow(.5+.5*sin(8.1*z-clock*46.),5.);
  float ripple=.81+.18*cos(z*5.5-clock*19.);
  vec3 c=mix(tonoA,tonoB,wave*.5+.5);
  gl_FragColor=vec4(c,(.027+.38*vein+.102*moving)*ripple);
 }`
});
const threads=mesh(rodG,arcCore,beamGroup);threads.scale.set(.157,1,.157);
function beamPulse(start,dir,span){
 arcCore.uniforms.clock.value=simTime;arcCore.uniforms.distanceToWall.value=span;
 if(beamPulse.when>simTime)return;beamPulse.when=simTime+.122;
 const o=aro(efectosJugador().rayo.nucleo,.51);
 o.quaternion.setFromUnitVectors(Z,dir);o.position.copy(start);o.scale.setScalar(.14);
 fade(o,.16,t=>{
  o.position.copy(start).addScaledVector(dir,span*t);
  o.scale.setScalar(.146+.034*Math.sin(t*PI));o.material.opacity=.47*Math.sin(t*PI)
 })
}
const ondaMat=new T.ShaderMaterial({transparent:true,depthWrite:false,blending:T.AdditiveBlending,
  uniforms:{alpha:{value:1},age:{value:0},tono:{value:new T.Color()},luz:{value:new T.Color()}},
  vertexShader:`varying vec3 viewN; varying vec3 seed;void main(){viewN=normalMatrix*normal;seed=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
  fragmentShader:`varying vec3 viewN,seed;uniform float alpha,age;uniform vec3 tono,luz;
   void main(){
    float rim=pow(1.-abs(normalize(viewN).z),3.6);
    float band=sin(seed.y*56.+3.*sin(seed.x*13.+age*5.)+seed.z*8.-age*24.);
    float stria=pow(.5+.5*band,12.);
    float edge=pow(max(0.,1.-abs(seed.y+.12)),25.);
    vec3 col=mix(tono,luz,stria);
    gl_FragColor=vec4(col,alpha*(.024+.46*rim+.07*stria+.23*edge));
   }`
 });
mesh(orbG,ondaMat,muestras);
function pressureWave(center){
 const q=ATQ('wave'),dur=.712,range=5.57*(q.radio??4.8)/4.8,onda=efectosJugador().onda;
 if(onda.hada)magiaHada.onda(center,q.radio);
 const shell=mesh(orbG,ondaMat.clone());shell.material.uniforms.tono.value.set(onda.borde);shell.material.uniforms.luz.value.set(onda.centro);
 shell.position.copy(center);shell.scale.setScalar(.158);
 const fronts=(onda.hada&&mobile?[onda.centro]:[white,onda.centro,onda.borde]).map((c,i)=>{
  let o=mesh(torus,shine(c,.71));o.quaternion.setFromUnitVectors(Z,UP);o.position.copy(center);o.position.y=.036+.012*i;o.visible=false;return o
 });
 shell.addEventListener('removed',()=>fronts.forEach(o=>remove(o)));
 const walls=[];
 for(let k of ['x','z'])for(let s of [-1,1]){
  const d=vec();d[k]=s;let q=wallHit(center,d);
  if(q.dist<range)walls.push(q)
 }
 let floor=false;
 fade(shell,dur,t=>{
  const r=.158+(range-.158)*(1-(1-t)**1.6);
  shell.scale.setScalar(r);shell.material.uniforms.alpha.value=(1-t)**.74;shell.material.uniforms.age.value=t;
  if(onda.hada){
   shell.material.uniforms.alpha.value*=.64;
   shell.material.uniforms.tono.value.setHSL((.91+.34*t)%1,.87,.68)
  }
  if(!floor&&r>=center.y){floor=true;fractures.hit(vec(center.x,.008,center.z),UP,1.86);burst(vec(center.x,.056,center.z),onda.impacto,13,.84,UP)}
  for(let j=0;j<fronts.length;j++){
   const o=fronts[j],R=r-.217*j;
   if(R>center.y){o.visible=true;o.scale.setScalar(Math.sqrt(R*R-center.y*center.y));o.material.opacity=(1-t)*(.88-j*.2)}
  }
  for(let q of walls)if(!q.struck&&r>=q.dist){
    q.struck=true;
    fractures.hit(q.point,q.n,1.16);const hit=q.point.clone().addScaledVector(q.n,.056);
    ring(hit,q.n,onda.impacto,1.49,.42);burst(hit,onda.destello,15,.96,q.n);flare(hit,onda.impacto,2.2);
    if(!onda.hada)play('wall',.53*(1-t),.88);shake=Math.max(shake,.055*(1-t))
  }
 });
 if(!onda.hada){burst(center,onda.impacto,36,1.59);flare(center,onda.destello,4,.327)}shake=.072;play(efectosJugador().sonidos.wave);rival.blast(center,q.radio,q.daño,q)
}

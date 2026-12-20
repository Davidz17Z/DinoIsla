const fx=[],balls=[],purple=0xad56ff,mint=0x72efff,white=0xf5efff,UP=vec(0,1,0),Z=vec(0,0,1);
const torus=new T.TorusGeometry(1,.016,6,64),orbG=new T.SphereGeometry(1,32,20),sparkG=new T.OctahedronGeometry(1),rodG=new T.CylinderGeometry(1,1,1,20,1,true);
function shine(color,opacity=1,extra={}){return basic(color,{transparent:true,depthWrite:false,blending:T.AdditiveBlending,opacity,...extra})}
function sprite(col,size,o=scene,op=1){let x=new T.Sprite(new T.SpriteMaterial({map:glowTex,transparent:true,depthWrite:false,blending:T.AdditiveBlending,color:col,opacity:op}));x.scale.setScalar(size);o.add(x);return x}
function remove(o){o.removeFromParent();o.traverse(q=>{q.material?.dispose();if(q.temp)q.geometry.dispose()})}
function fade(o,dur,fn){fx.push({o,dur,t:0,fn});return o}
function ring(p,normal,col,max,dur=.39,thickness=1){
 let o=mesh(torus,shine(col,.86));o.position.copy(p);o.quaternion.setFromUnitVectors(Z,normal);o.scale.setScalar(.035);
 fade(o,dur,(t)=>{o.scale.setScalar(.05+max*(1-(1-t)**2));o.material.opacity=(1-t)*thickness})
}
function flare(p,c,r,d=.24){
 let o=sprite(c,r);o.position.copy(p);fade(o,d,t=>{o.scale.setScalar(r*(1+t));o.material.opacity=(1-t)**2})
}
const capacity=gfx.fx,embers=Array.from({length:capacity},()=>({pos:vec(),vel:vec(),life:0,col:new T.Color()})),sparkMesh=new T.InstancedMesh(sparkG,shine(0xffffff,.94),capacity),sparkPose=new T.Object3D(),sparkColor=new T.Color();
let head=0;
sparkMesh.frustumCulled=false;sparkMesh.instanceMatrix.setUsage(T.DynamicDrawUsage);scene.add(sparkMesh);sparkMesh.count=0;
function burst(p,col,count,power=1,normal=null){
 for(let i=0;i<count;i++){
  let q=embers[head++%capacity];q.pos.copy(p);q.col.set(i%4?col:white);
  q.vel.set(Math.random()-.5,Math.random()-.22,Math.random()-.5).normalize();
  if(normal&&q.vel.dot(normal)<0)q.vel.reflect(normal);
  q.vel.multiplyScalar(power*(1.3+Math.random()*4.2));q.life=q.total=.15+Math.random()*.47;q.width=(.006+Math.random()*.013)*power
 }
}
function sparks(dt){
 let n=0;
 for(let q of embers){
  if(q.life<=0)continue;
  q.life-=dt;let u=Math.max(0,q.life/q.total);
  q.vel.y-=dt*7;q.vel.multiplyScalar(Math.exp(-dt*1.24));q.pos.addScaledVector(q.vel,dt);
  if(q.pos.y<.012){q.pos.y=.012;q.vel.y=Math.abs(q.vel.y)*.35}
  sparkPose.position.copy(q.pos);sparkPose.quaternion.setFromUnitVectors(Z,temp.copy(q.vel).normalize());
  sparkPose.scale.set(q.width*u,q.width*u,q.width*u*(2+q.vel.length()*1.49));sparkPose.updateMatrix();
  sparkMesh.setMatrixAt(n,sparkPose.matrix);sparkMesh.setColorAt(n++,sparkColor.copy(q.col).multiplyScalar(u))
 }
 sparkMesh.count=n;if(n){sparkMesh.instanceColor.needsUpdate=sparkMesh.instanceMatrix.needsUpdate=true}
}

function impact(p,n,col,power=1){
 p=p.clone().addScaledVector(n,.035);flash.position.copy(p).addScaledVector(n,.42);flash.intensity=5.6*power;ring(p,n,col,power*1.14);ring(p,n,white,power*.76,.27);burst(p,col,26,power,n);flare(p,col,2.8*power);shake=Math.max(shake,.068*power);
 let mark=mesh(new T.CircleGeometry(power*.79,24),basic(0x201045,{transparent:true,map:glowTex,opacity:.75,depthWrite:false}));mark.temp=true;mark.position.copy(p);mark.quaternion.setFromUnitVectors(Z,n);fade(mark,1.8,t=>mark.material.opacity=.7*(1-t));
 play('wall',.88,1/power**.38,p)
}
function orbModel(){
 let g=new T.Group();scene.add(g);
 let core=mesh(orbG,new T.ShaderMaterial({uniforms:{time:{value:0}},vertexShader:'varying vec3 N;varying vec3 P;void main(){N=normalMatrix*normal;P=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:`
 varying vec3 N;varying vec3 P;uniform float time;
 void main(){vec3 n=normalize(N);float rim=pow(1.-abs(n.z),1.4);
 float y=sin(P.y*12.+P.x*6.+time+sin(9.*P.z-time*.7)*2.+sin(P.x*14.+P.z*4.+time*.4));
 float a=sin(27.*P.z+sin(P.y*18.+time)*.85+sin(P.x*13.-time)+time*1.4);
 float bands=pow(abs(y),15.)+.5*pow(abs(a),17.);vec3 c=mix(vec3(.018,.003,.049),vec3(.57,.13,1.),rim+bands*.34);
 gl_FragColor=vec4(c+vec3(.82,.64,1.)*rim+vec3(.67,.27,1.)*pow(abs(y),62.)*.65,1.);}`}),g);
 for(let j=0;j<4;j++){let o=mesh(torus,shine(j%2?0xb06aff:0xf8ceff,.86),g);o.scale.setScalar(1.08+j*.091);o.rotation.set(j*.83,j*1.32,j*.53)}
 sprite(0xa331ff,6.8,g,.87);g.visible=false;return g
}
function spin(g,t){g.children[0].material.uniforms.time.value=t*8;g.children.forEach((o,i)=>{if(i&&i<5){o.rotation.y=t*(2+i);o.rotation.z=t*3+i}})}
let held=orbModel();
const beamGroup=new T.Group();scene.add(beamGroup);beamGroup.visible=false;
for(let i=0;i<3;i++){let q=mesh(rodG,shine([0xffeeff,0xad5bff,0x833bff][i],[1,.42,.113][i],{side:T.DoubleSide}),beamGroup);q.scale.set([.032,.077,.128][i],1,[.046,.105,.18][i])}

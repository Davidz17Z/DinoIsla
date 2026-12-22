const fx=[],balls=[],purple=0xad56ff,mint=0x72efff,white=0xf5efff,UP=vec(0,1,0),Z=vec(0,0,1);
const torus=new T.TorusGeometry(1,.016,6,64),orbG=new T.SphereGeometry(1,32,20),sparkG=new T.OctahedronGeometry(1),rodG=new T.CylinderGeometry(1,1,1,20,1,true);
function shine(color,opacity=1,extra={}){return basic(color,{transparent:true,depthWrite:false,blending:T.AdditiveBlending,opacity,...extra})}
// Los efectos cortos se reutilizan: remove() los guarda en su reserva y el siguiente efecto igual los vuelve a usar.
const reservas={brillo:[],humo:[],aro:[],vara:[],marca:[],esfera:[]};
function toma(tipo,crea){const o=reservas[tipo].pop()||crea();o.reserva=tipo;o.guardado=false;return o}
function pinta(o,col,op){o.material.color.set(col);o.material.opacity=op;o.position.set(0,0,0);o.visible=true;return o}
function sprite(col,size,o=scene,op=1){const x=pinta(toma('brillo',()=>new T.Sprite(new T.SpriteMaterial({map:glowTex,transparent:true,depthWrite:false,blending:T.AdditiveBlending}))),col,op);x.scale.setScalar(size);o.add(x);return x}
const aro=(col,op)=>{const o=pinta(toma('aro',()=>new T.Mesh(torus,shine(white))),col,op);scene.add(o);return o};
const vara=(col,op)=>{const o=pinta(toma('vara',()=>new T.Mesh(rodG,shine(white))),col,op);scene.add(o);return o};
// three.js borra de la GPU el programa cuyo último material se destruye, y compilarlo otra vez da un tirón.
// Por eso se conserva un material de cada programa.
const programasVivos=new Set();
function sueltaMaterial(m){
 const p=renderer.properties.get(m).currentProgram;
 if(p&&!programasVivos.has(p)){programasVivos.add(p);return}
 m.dispose()
}
function remove(o){
 if(o.guardado)return;
 o.removeFromParent();
 if(o.reserva&&reservas[o.reserva].length<200){o.guardado=true;reservas[o.reserva].push(o);return}
 o.traverse(q=>{if(q.material)sueltaMaterial(q.material);if(q.temp)q.geometry.dispose()})
}
// Muestras invisibles de los efectos que aparecen en pleno combate, para compilar sus programas al cargar (bucle.js).
const muestras=new T.Group();muestras.visible=false;scene.add(muestras);
mesh(rodG,shine(white),muestras);
mesh(rodG,basic(white,{map:glowTex,transparent:true,depthWrite:false,blending:T.AdditiveBlending,side:T.DoubleSide}),muestras);
function fade(o,dur,fn){fx.push({o,dur,t:0,fn});return o}
function ring(p,normal,col,max,dur=.39,thickness=1){
 let o=aro(col,.86);o.position.copy(p);o.quaternion.setFromUnitVectors(Z,normal);o.scale.setScalar(.035);
 fade(o,dur,(t)=>{o.scale.setScalar(.05+max*(1-(1-t)**2));o.material.opacity=(1-t)*thickness})
}
function flare(p,c,r,d=.24){
 let o=sprite(c,r);o.position.copy(p);fade(o,d,t=>{o.scale.setScalar(r*(1+t));o.material.opacity=(1-t)**2})
}
const capacity=gfx.fx,embers=Array.from({length:capacity},()=>({pos:vec(),vel:vec(),life:0,col:new T.Color()})),sparkMesh=new T.InstancedMesh(sparkG,shine(0xffffff,.94),capacity),sparkPose=new T.Object3D(),sparkColor=new T.Color();
let head=0;
sparkMesh.frustumCulled=false;sparkMesh.instanceMatrix.setUsage(T.DynamicDrawUsage);scene.add(sparkMesh);sparkMesh.setColorAt(0,sparkColor);sparkMesh.count=0;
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

const markG=new T.CircleGeometry(1,24);
function impact(p,n,col,power=1,e=efectosJugador()){
 p=p.clone().addScaledVector(n,.035);flash.position.copy(p).addScaledVector(n,.42);flash.intensity=5.6*power;ring(p,n,col,power*1.14);ring(p,n,white,power*.76,.27);burst(p,col,26,power,n);flare(p,col,2.8*power);shake=Math.max(shake,.068*power);
 const mark=pinta(toma('marca',()=>new T.Mesh(markG,basic(white,{transparent:true,map:glowTex,depthWrite:false}))),0x201045,.75);scene.add(mark);mark.scale.setScalar(power*.79);mark.position.copy(p);mark.quaternion.setFromUnitVectors(Z,n);fade(mark,1.8,t=>mark.material.opacity=.7*(1-t));
 const ligero=e.sonidos.pared==='golpeS';play(e.sonidos.pared,ligero?.8:.88,ligero?1.1/power**.3:1/power**.38,p)
}
// Bola Sombra: núcleo casi negro con remolino violeta, centro brillante, borde magenta,
// halo rosado, rayos oscuros que chisporrotean alrededor y anillos oscuros en órbita.
const crackG=new T.PlaneGeometry(2,2);
function orbModel(){const g=toma('esfera',creaEsfera);g.visible=false;g.scale.setScalar(1);scene.add(g);return g}
function creaEsfera(){
 let g=new T.Group();
 let core=mesh(orbG,new T.ShaderMaterial({uniforms:{time:{value:0},sun:{value:0},luz:{value:0},tono:{value:new T.Color(0xffffff)}},vertexShader:'varying vec3 N;varying vec3 P;void main(){N=normalMatrix*normal;P=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:`
 varying vec3 N;varying vec3 P;uniform float time,sun,luz;uniform vec3 tono;
 void main(){vec3 n=normalize(N);float r=min(1.,length(n.xy)),a=atan(n.y,n.x);
 float sw=sin(a*3.-r*9.+time*2.4+sin(P.y*7.+time*1.3)*1.2);
 float rings=pow(abs(sin(r*22.-time*3.)),12.);
 float veins=pow(abs(sin(P.y*12.+P.x*6.+time*2.+sin(9.*P.z-time*1.4)*2.)*sin(P.z*10.-P.x*7.+time*1.1)),7.);
 vec3 c=vec3(.014,0.,.034);
 c+=vec3(.24,.035,.44)*smoothstep(.15,1.,sw)*(1.-r*.8);
 c+=vec3(.2,.03,.36)*rings*smoothstep(.25,.8,r)+vec3(.3,.07,.52)*veins*.55;
 c+=vec3(.78,.42,1.)*exp(-r*r*7.)*(.5+.2*sin(time*4.6))+vec3(1.,.9,1.)*exp(-r*r*34.)*.55;
 c*=1.-.8*smoothstep(.68,.9,r);
 c+=vec3(.9,.32,1.)*pow(smoothstep(.84,1.,r),2.2)*1.25;
 // luz: esfera luminosa del color de la ficha, blanca en el centro
 vec3 l=mix(tono*.6,vec3(1.,.96,1.),clamp(.75*exp(-r*r*3.2)+.3*veins+.16*smoothstep(.2,1.,sw),0.,1.))+tono*.55*pow(smoothstep(.72,1.,r),2.);
 gl_FragColor=vec4(mix(mix(c,vec3(c.b*1.5,c.r*.93,c.g*.4),sun),l,luz),1.);}`}),g);
 let rings=[];
 for(let j=0;j<4;j++){let o=mesh(torus,j<3?basic(0x14002a,{transparent:true,opacity:.82,depthWrite:false}):shine(0xe08cff,.5),g);o.scale.setScalar(1.1+j*.075);o.rotation.set(j*.83,j*1.32,j*.53);rings.push(o)}
 let crackle=mesh(crackG,new T.ShaderMaterial({transparent:true,depthWrite:false,blending:T.CustomBlending,blendEquation:T.AddEquation,blendSrc:T.OneFactor,blendDst:T.OneMinusSrcAlphaFactor,
  uniforms:{time:{value:0},seed:{value:Math.random()*50},luz:{value:0},tono:{value:new T.Color(0xffffff)}},
  vertexShader:'varying vec2 U;void main(){U=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:`
 varying vec2 U;uniform float time,seed,luz;uniform vec3 tono;
 float h(float x){return fract(sin(x*12.9898+seed)*43758.545);}
 float n1(float x){float i=floor(x),f=fract(x);return mix(h(i),h(i+1.),f*f*(3.-2.*f));}
 void main(){vec2 q=U*1.9;float r=length(q),a=atan(q.y,q.x)+3.14159;
 float halo=exp(-max(r-1.,0.)*3.)*smoothstep(.95,1.05,r)*(.5+.12*sin(time*9.+a*3.));
 vec3 glow=vec3(.78,.24,1.)*halo+vec3(1.,.62,1.)*exp(-pow((r-1.02)*15.,2.))*.45;
 float dark=0.,tk=mod(floor(time*15.),89.);
 for(int k=0;k<3;k++){float fk=float(k);
  float base=h(tk*3.1+fk*7.)*6.2832,len=.8+1.6*h(tk*1.7+fk*3.3),da=mod(a-base+6.2832,6.2832);
  if(da<len){float rr=1.06+.3*h(fk*5.+tk*.7)+.22*(n1(da*6.+fk*13.+tk)-.5)+.08*(n1(da*25.+tk*2.)-.5);
   float w=.03*(1.-da/len)+.008,d=abs(r-rr);
   dark=max(dark,smoothstep(w,w*.25,d));glow+=vec3(.62,.16,1.)*exp(-d*d/(w*w*10.))*.4;}}
 dark*=1.-luz;glow=mix(glow,tono*glow.b*.85,luz);
 gl_FragColor=vec4(glow*(1.-dark)+vec3(.05,0.,.1)*dark,dark*.92);}`}),g);
 crackle.scale.setScalar(1.9);crackle.renderOrder=2;
 const halo=sprite(0xb03cff,5.8,g,.82);
 g.userData={core,rings,crackle,halo};return g
}
function spin(g,t,e=efectosJugador().esfera){
 const u=g.userData;u.core.material.uniforms.time.value=t;u.crackle.material.uniforms.time.value=t;
 if(u.paleta!==e){
  u.paleta=e;u.core.material.uniforms.sun.value=e.solar?1:0;
  for(const o of [u.core,u.crackle]){o.material.uniforms.luz.value=e.luminosa?1:0;o.material.uniforms.tono.value.setHex(e.exterior)}
  u.halo.material.color.setHex(e.halo);u.rings.forEach((o,i)=>o.material.color.setHex(i<3?e.interior:e.exterior))
 }
 u.rings.forEach((o,i)=>{o.rotation.y=t*(2+i);o.rotation.z=t*3+i});
 u.crackle.position.copy(cam.position).sub(g.position).normalize();u.crackle.quaternion.copy(cam.quaternion)
}
let held=orbModel();
const beamGroup=new T.Group();scene.add(beamGroup);beamGroup.visible=false;
for(let i=0;i<3;i++){let q=mesh(rodG,shine([0xffeeff,0xad5bff,0x833bff][i],[1,.42,.113][i],{side:T.DoubleSide}),beamGroup);q.scale.set([.032,.077,.128][i],1,[.046,.105,.18][i])}

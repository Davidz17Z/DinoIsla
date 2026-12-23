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

// Efectos de Gardevoir. Una sola malla para lunas, estelas, ondas, estrellas e impactos.
// Los eventos viven en coordenadas de sala y caducan en tiempo de simulación.
const magiaHada=(()=>{
 const cap=mobile?52:108,geom=new T.BufferGeometry(),idx=[],uv=[];
 const arr=new T.BufferAttribute(new Float32Array(12*cap),3).setUsage(T.DynamicDrawUsage);
 const meta=new T.BufferAttribute(new Float32Array(16*cap),4).setUsage(T.DynamicDrawUsage);
 for(let i=0;i<cap;i++){const b=i*4;uv.push(-1,-1,1,-1,1,1,-1,1);idx.push(b,b+1,b+2,b,b+2,b+3)}
 geom.setAttribute('position',arr);geom.setAttribute('tipo',meta);geom.setAttribute('uv',new T.Float32BufferAttribute(uv,2));geom.setIndex(idx);
 const mat=new T.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{hora:{value:0}},
 vertexShader:`attribute vec4 tipo;
 varying vec2 coord;varying vec3 dato;
 void main(){
  vec4 p=modelViewMatrix*vec4(position,1.);
  coord=uv;dato=tipo.yzw;
  p.xy+=uv*tipo.x;
  p.z+=min(.09,tipo.x*.11);
  gl_Position=projectionMatrix*p;
 }`,
 fragmentShader:`varying vec2 coord;varying vec3 dato;uniform float hora;
 float banda(float x,float w){return 1.-smoothstep(w*.18,w+fwidth(x),abs(x));}
 void main(){
  vec2 p=coord;float r=length(p),k=dato.x,t=dato.y,h=hora;
  if(r>1.)discard;
  vec3 rosa=vec3(1.,.18,.64),cielo=vec3(.34,.79,1.),lila=vec3(.56,.24,1.),nieve=vec3(1.,.985,1.);
  vec3 col=rosa;float a=0.,l=0.;
  if(k<.5){
   // Fuerza Lunar, luz azul y rosa bajo dos órbitas en contrafase.
   float cs=cos(h*2.),sn=sin(h*2.);vec2 q=mat2(cs,sn,-sn,cs)*p;
   float orbita=banda(length(q*vec2(1.,2.45))-.83,.014)+banda(length(q.yx*vec2(1.,1.72))-.73,.011);
   float disco=1.-smoothstep(.48,.514,r);
   float luna=disco*smoothstep(.414,.455,length(p-vec2(.115,.074)));
   float iris=banda(r-.494,.034);
   float nucleo=exp(-19.*r*r);
   col=mix(cielo,rosa,smoothstep(-.39,.4,p.y+.32*p.x+.108*sin(h*3.+9.*r)));
   l=nucleo+.9*luna+.68*iris+.48*orbita;
   a=disco+.83*orbita+iris+.84*exp(-4.*r*r);
  }else if(k<1.5){
   float estrella=exp(-86.*abs(p.x*p.y)-1.9*r);
   col=mix(cielo,rosa,dato.z);l=estrella+exp(-30.*r*r);
   a=1.45*estrella+.45*exp(-6.*r*r);
  }else if(k<2.5){
   // Anillos pulsantes del haz.
   col=mix(lila,cielo,.5+.5*cos(h*6.+t*17.));l=banda(r-.58,.047)+.5*exp(-23.*r*r);
   a=.76*l+.57*exp(-5.*r*r);
  }else{
   float ang=atan(p.y,p.x+.00001),vel=ang+h*.42;
   float radios=pow(.5+.5*cos(vel*12.+2.*sin(3.*ang)),13.);
   float filo=banda(r-(.15+.76*t),.025)*(1.-t);
   float estrella=exp(-54.*abs(p.x*p.y)-1.4*r);
   if(k<3.5)col=mix(rosa,cielo,.5+.5*cos(3.*ang+4.*t));
   else if(k<4.5)col=mix(lila,cielo,.4+.4*sin(6.*ang));
   else col=.66+.34*cos(vec3(.3,2.4,4.6)+3.*vel+8.*r);
   l=estrella+.84*filo+1.35*exp(-12.*r*r)+.25*radios;
   a=filo+.75*estrella+exp(-5.*r*r)+radios*(1.-r)*.94;
  }
  float op=k>0.5&&k<1.5?1.-t:dato.z;
  gl_FragColor=vec4(mix(col,nieve,clamp(l,0.,1.)),clamp(a*op,0.,1.)*(1.-smoothstep(.81,1.,r)));
 }`});
 const lote=new T.Mesh(geom,mat);lote.visible=false;lote.frustumCulled=false;lote.renderOrder=6;scene.add(lote);
 const registros=Array.from({length:cap},()=>({o:vec(),v:vec(),vida:0,edad:0}));
 let cursor=0,num=0,vivos=false;
 function flash(p,tam,k,t,op){
  if(num>=cap||tam<.001)return;
  for(let j=0;j<4;j++){const i=num*4+j;arr.setXYZ(i,p.x,p.y,p.z);meta.setXYZW(i,tam,k,t,op)}
  num++
 }
 function nuevo(p,tam,k,vida,tono=1){
  vivos=true;const e=registros[cursor++%cap];e.o.copy(p);e.v.set(0,0,0);e.tam=tam;e.k=k;e.vida=vida;e.edad=0;e.tono=tono;return e
 }
 const tmpH=vec(),au=vec(),av=vec();
 function impacto(p,k,pot,n){
  const numP=k===4?(mobile?3:6):(mobile?11:23),radio=pot*(k===4?.66:1.26);
  nuevo(p,radio,k,k===4?.24:.53);
  for(let i=0;i<numP;i++){
   const a=i*2.39996,h=(i+.5)/numP*2-1,r=Math.sqrt(1-h*h);
   const e=nuevo(p,(.064+.13*((i*7)%11)/11)*pot,1,(k===4?.19:.39)+.014*(i%10),i%3*.5);
   e.v.set(r*Math.cos(a),h,r*Math.sin(a));
   if(n&&e.v.dot(n)<0)e.v.reflect(n);
   e.v.multiplyScalar((1.5+1.85*(i%4)/3)*pot)
  }
 }
 function luna(p,r){flash(p,2*r,0,0,1)}
 function estela(p,r){
  const e=nuevo(p,r*1.38,1,.25,Math.random());
  e.v.set(Math.random()-.5,Math.random()-.5,Math.random()-.5).multiplyScalar(1.14)
 }
 function haz(inicio,d,dist,v,reloj){
  const n=mobile?6:12;
  au.set(0,Math.abs(d.y)>.96?0:1,Math.abs(d.y)>.96?1:0).cross(d).normalize();av.crossVectors(d,au);
  for(let j=0;j<n;j++){
   const x=(j/n+simTime*3.6/Math.max(1,dist))%1,ang=14*x+simTime*8;
   tmpH.copy(inicio).addScaledVector(d,dist*x).addScaledVector(au,.104*Math.cos(ang)).addScaledVector(av,.104*Math.sin(ang));
   flash(tmpH,v*(j%3===0?.285:.132),2,x,.85)
  }
  tmpH.copy(inicio).addScaledVector(d,dist);
  if(v>.25&&(!(reloj.proximo>simTime)||reloj.proximo-simTime>.2)){
   reloj.proximo=simTime+.152;impacto(tmpH,4,.87);
   if(!(reloj.eco>simTime)||reloj.eco-simTime>.65){play('psiContacto',.54,1,tmpH);reloj.eco=simTime+.48}
  }
 }
 function onda(p,radio){
  impacto(p,5,1.32);const n=mobile?10:22;
  for(let i=0;i<n;i++){
   const a=TAU*i/n,e=nuevo(p,.21+.14*(i%3),1,.71,.5+.5*Math.cos(a*3));
   e.v.set(Math.cos(a),.21*Math.sin(5*a),Math.sin(a)).multiplyScalar(radio);e.k=1.25
  }
 }
 function actualiza(dt){
  if(!vivos&&!num){lote.visible=false;return}
  vivos=false;
  for(const e of registros){
   if(e.vida<=0)continue;
   const t=e.edad/e.vida;
   if(t>=1){e.vida=0;continue}
   vivos=true;
   if(e.k<2){
    const s=e.k===1.25?1-(1-t)**1.6:e.edad*(1.12-.5*t);
    tmpH.copy(e.o).addScaledVector(e.v,s);
    if(e.k===1)tmpH.y-=e.edad*e.edad*1.44;
    flash(tmpH,e.tam*(1-.57*t),1,t,e.tono)
   }else flash(e.o,e.tam*(.46+.58*(1-(1-t)**3)),e.k,t,(1-t)**1.28);
   e.edad+=dt
  }
  mat.uniforms.hora.value=simTime;lote.visible=num>0;
  if(num){geom.setDrawRange(0,num*6);arr.needsUpdate=meta.needsUpdate=true}
  num=0
 }
 function limpia(){for(const e of registros)e.vida=0;vivos=false;num=cursor=0;lote.visible=false}
 return {actualiza,luna,estela,haz,onda,impacto,limpia,lote}
})();

function golpeLunar(p,n,fuerza){
  magiaHada.impacto(p,3,fuerza,n);
  flash.position.copy(p).addScaledVector(n,.29);flash.intensity=4.2*fuerza;
  shake=Math.max(shake,.039*fuerza);
  burst(p,0xffcbef,mobile?6:13,.78*fuerza,n);
  play('lunaCae',.78+.076*fuerza,1.1-.1*fuerza,p)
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
 const u=g.userData;
 if(u.lunar!==!!e.lunar){u.lunar=!!e.lunar;for(const obj of g.children)obj.visible=!u.lunar}
 if(u.lunar){magiaHada.luna(g.position,g.scale.x);return}
 u.core.material.uniforms.time.value=t;u.crackle.material.uniforms.time.value=t;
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

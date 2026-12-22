function salamanderSkin(){
 return new T.ShaderMaterial({vertexColors:true,side:T.DoubleSide,
  uniforms:{clock:{value:0},firePos:{value:vec()},spot:{value:flash.position},shineLevel:{value:0},skinGrain:{value:pores}},
  vertexShader:`
  uniform float clock;
  attribute float surface;
  varying vec3 norm,alb,wp,localP;
  varying float type;
  #include <common>
  #include <skinning_pars_vertex>
  void main(){
  #include <beginnormal_vertex>
  #include <skinbase_vertex>
  #include <skinnormal_vertex>
  #include <begin_vertex>
  if(surface>.94){
    float l=max(0.,position.y-.567);
    transformed.x+=l*(.053*sin(49.*l-14.*clock+position.z*19.)+.03*sin(78.*l-22.*clock));
    transformed.z+=l*.051*sin(38.*l-11.*clock+position.x*30.);
    transformed.y+=l*.061*sin(54.*position.x-11.*clock);
  }
  #include <skinning_vertex>
  norm=mat3(modelMatrix)*objectNormal;
  wp=(modelMatrix*vec4(transformed,1.)).xyz;
  gl_Position=projectionMatrix*viewMatrix*vec4(wp,1.);
  type=surface;alb=color;localP=position;
  }`,
  fragmentShader:`
  uniform float clock,shineLevel;
  uniform vec3 firePos,spot;
  uniform sampler2D skinGrain;
  varying vec3 norm,alb,wp,localP;
  varying float type;
  void main(){
    vec3 n=normalize(norm)*(gl_FrontFacing?1.:-1.),v=normalize(cameraPosition-wp);
    vec3 k=normalize(vec3(-.44,.86,.65)),r=normalize(vec3(.35,.44,-.64));
    float f=pow(1.-clamp(dot(n,v),0.,1.),3.);
    vec3 tint=vec3(.275,.248,.285)+vec3(.136,.159,.214)*n.y+vec3(.84,.765,.686)*max(0.,dot(k,n))+.53*vec3(.535,.74,1.)*max(0.,dot(n,r));
    float grain=texture2D(skinGrain,localP.xy*2.+localP.z*vec2(.8,.4)).w-.5;
    float fuzz=1.-step(.1,abs(type));
    vec2 furUV=vec2(localP.x+.72*localP.z,localP.y-.21*localP.z);
    furUV.x+=.009*sin(furUV.y*21.+localP.x*10.);
    vec4 nap=texture2D(skinGrain,furUV*vec2(5.2,1.27));
    vec4 flank=texture2D(skinGrain,vec2(localP.z-.21*localP.x+.008*sin(21.*localP.y),localP.y+.31*localP.x)*vec2(5.83,1.49));
    nap=mix(nap,flank,.39);
    float hair=(nap.w-.5)*.346+(nap.r-.5)*.167;
    vec3 base=alb*tint*(1.+grain*.048+hair*fuzz);
    base+=fuzz*vec3(.139,.061,.025)*f*(.7+hair);
    vec3 a=firePos-wp,b=spot-wp;
    float warm=.0135/(.013+dot(a,a))*(.83+.16*sin(clock*15.))+.005*shineLevel/(.017+dot(b,b));
    base+=vec3(1.,.24,.012)*warm*(.07+alb.r)*(.37+.63*abs(dot(normalize(a),n)));
    base+=vec3(.99,.81,.61)*pow(max(0.,dot(n,normalize(k+v))),type>.4?99.:42.)*(.105-.052*fuzz);
    base+=vec3(.46,.56,.88)*pow(max(0.,dot(n,normalize(r+v))),38.)*(.217-.113*fuzz);
    base+=f*vec3(.26,.149,.094);
    if(type<-.45)base=mix(base,alb,.59);
    if(type>.31&&type<.8)base=alb*1.15+vec3(.018,.024,.052)*f;
    if(type>.8)base=alb*1.65;
    if(type>.94){
      vec3 u=5.*localP-vec3(3.421,2.818,-1.545);
      vec2 uv=vec2(u.x*.53+u.z*.47,u.y*.35-clock*.62);
      vec4 l=texture2D(skinGrain,uv);
      float smoke=texture2D(skinGrain,uv*2.63+vec2(l.b,-clock*.31)).b;
      float a=.93-.412*u.y+.51*(l.b-.5)+.39*(smoke-.5)-.43*f+.18*alb.g;
      base=mix(vec3(1.,.039,.001),vec3(1.43,.365,.005),smoothstep(.09,.53,a));
      base=mix(base,vec3(1.64,.92,.115),smoothstep(.48,.803,a));
      base=mix(base,vec3(1.74,1.42,.72),smoothstep(.78,1.07,a));
    }
    gl_FragColor=vec4(base,1.);
    #include <colorspace_fragment>
  }`})
}
// own: de quién es el fuego (jugador por defecto o el rival): posición, dirección, a dónde apunta,
// golpes cuerpo a cuerpo, voz, luz, sonido en bucle y a quién hace daño (foe).
const PYRO_JUGADOR={pos:()=>pos,fwd:()=>fwd,aim:()=>null,melee:(a,pt,dt)=>kinetic(a,pt,dt),voice:()=>voz.say(['corto1','corto2'],{chance:.65,vol:.6}),loop:'fire',shake:1,
 foe:{hitSphere:(p,r)=>rival.hitSphere(p,r),damage:(...x)=>rival.damage(...x),ray:(o,d,m)=>rival.ray(o,d,m),beamTick:(p,d,dps,q)=>rival.beamTick(p,d,dps,'jetT',q),ringHit:(c,r,top)=>rival.ringHit(c,r,top),target:()=>rival.target()}};
function makePyro(dragon,own=PYRO_JUGADOR){
 const L=own.light||flash;
// Franja continua en el eje del chorro. La turbulencia viaja desde la boca.
 const jet=new T.Mesh(new T.PlaneGeometry(2,2,24,1),new T.ShaderMaterial({
  transparent:true,depthWrite:false,side:T.DoubleSide,blending:T.CustomBlending,blendSrc:T.OneFactor,blendDst:T.OneMinusSrcAlphaFactor,
  uniforms:{nozzle:{value:vec()},tip:{value:vec()},age:{value:0},flow:{value:0},noiseMap:{value:pores}},
  vertexShader:`uniform vec3 nozzle,tip;uniform float flow,age;varying vec2 flameUV;
  void main(){
    float d=distance(tip,nozzle),s=uv.x*d;
    vec3 p=mix(nozzle,tip,uv.x);
    vec3 w=cross(tip-nozzle,cameraPosition-p);
    w/=max(length(w),.0001);
    float width=.048+.166*(1.-exp(-1.12*s))+.136*uv.x;
    p+=w*width*flow*(position.y+.114*sin(s*7.6-age*19.));
    p.y+=.085*uv.x*uv.x;
    flameUV=vec2(s,position.y);
    gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
  }`,
  fragmentShader:`uniform float age,flow;uniform sampler2D noiseMap;varying vec2 flameUV;
  void main(){
    vec2 u=vec2(flameUV.x*.38-age*2.19,flameUV.y*.26);
    float n=texture2D(noiseMap,u).b;
    float m=texture2D(noiseMap,u*2.76+vec2(-.43*age,n*.4)).b;
    float p=abs(flameUV.y+.58*(n-.5))+.49*(m-.5);
    float core=(1.-p)*(.71+.51*exp(-1.51*flameUV.x));
    vec3 col=mix(vec3(1.,.044,.001),vec3(1.,.53,.009),smoothstep(.1,.54,core));
    col=mix(col,vec3(1.,.983,.657),smoothstep(.49,.931,core));
    gl_FragColor=vec4(col,flow*.94*(1.-smoothstep(.42,.97,p)));
    #include <colorspace_fragment>
    gl_FragColor.rgb*=gl_FragColor.a;gl_FragColor.a*=.6;
  }`
 }));
 jet.visible=false;jet.frustumCulled=false;jet.renderOrder=2;scene.add(jet);

 const glow=sprite(0xff7315,.353,scene,.54);
 const perfilFuego=efectosDe(FICHA('charmander')),heatColor=perfilFuego.fuego.llama,hot=perfilFuego.fuego.brasa;
 const cap=mobile?180:360;
 const batch=new T.InstancedMesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({
  transparent:true,depthWrite:false,side:T.DoubleSide,blending:T.CustomBlending,blendSrc:T.OneFactor,blendDst:T.OneMinusSrcAlphaFactor,uniforms:{flameTex:{value:pores},heatTime:{value:0}},
  vertexShader:`varying vec2 xy;varying vec3 vHeat;varying float depthFade,seed;
  void main(){
    vec4 p=modelViewMatrix*instanceMatrix*vec4(0.,0.,0.,1.);
    p.xy+=position.xy*vec2(instanceMatrix[0].x,instanceMatrix[1].y);
    gl_Position=projectionMatrix*p;xy=position.xy;vHeat=instanceColor;depthFade=smoothstep(.16,.87,-p.z);seed=instanceMatrix[3].x*3.31+instanceMatrix[3].z*1.81;
  }`,
  fragmentShader:`varying vec2 xy;varying vec3 vHeat;varying float depthFade,seed;
  uniform sampler2D flameTex;uniform float heatTime;
  void main(){
   vec2 uv=xy;float height=clamp(.5+.5*uv.y,0.,1.);
   vec2 flow=vec2(.44*xy.x+.037*seed,.29*xy.y-.928*heatTime+.119*seed);
   vec4 plume=texture2D(flameTex,flow);
   float rolling=texture2D(flameTex,flow*2.34+vec2(plume.b*.56,-.22*heatTime)).b;
   uv.x+=height*(.208*sin(seed+uv.y*3.49-heatTime*8.1)+.781*(plume.z-.5));
   uv.x*=.854+1.39*height*height;uv.y+=.15;
   float cloud=(plume.z-.5)*.81+(rolling-.5)*.51+(plume.a-.5)*.128;
   float r=dot(uv,uv)+cloud;
   if(r>=1.)discard;
   float heat=(1.-r)*vHeat.r+.11*vHeat.b-.121*height;
   vec3 c=mix(vec3(.84,.026,.001),vec3(1.,.247,.001),smoothstep(.07,.423,heat));
   c=mix(c,vec3(1.,.834,.091),smoothstep(.31,.742,heat));
   c=mix(c,vec3(1.,1.,.723),smoothstep(.74,1.12,heat));
   gl_FragColor=vec4(c,smoothstep(.005,.79,1.-r)*vHeat.g*depthFade);
   #include <colorspace_fragment>
   gl_FragColor.rgb*=gl_FragColor.a*1.08;gl_FragColor.a*=.62;
  }`}),cap);
 batch.setColorAt(0,new T.Color(0xffffff));batch.frustumCulled=false;batch.renderOrder=3;batch.count=0;scene.add(batch);
 // Humo: billboards grises con ruido, mezcla normal (oscurece); r del color = cuánto se oscurece
 const smokeCap=mobile?70:140;
 const smokeBatch=new T.InstancedMesh(batch.geometry,new T.ShaderMaterial({
  transparent:true,depthWrite:false,side:T.DoubleSide,uniforms:{flameTex:{value:pores},heatTime:{value:0}},
  vertexShader:batch.material.vertexShader,
  fragmentShader:`varying vec2 xy;varying vec3 vHeat;varying float depthFade,seed;
  uniform sampler2D flameTex;uniform float heatTime;
  void main(){
   vec4 n=texture2D(flameTex,xy*.3+vec2(.07*seed,.11*seed-.25*heatTime));
   float r=dot(xy,xy)+(n.b-.5)*.8+(n.a-.5)*.2;if(r>=1.)discard;
   vec3 c=mix(vec3(.2,.17,.16),vec3(.45,.41,.39),n.b)*(1.-.55*vHeat.r);
   gl_FragColor=vec4(c,smoothstep(0.,.85,1.-r)*vHeat.g*depthFade*.6);
   #include <colorspace_fragment>
  }`}),smokeCap);
 smokeBatch.setColorAt(0,new T.Color(0xffffff));smokeBatch.frustumCulled=false;smokeBatch.renderOrder=2;smokeBatch.count=0;scene.add(smokeBatch);
 function smoke(x,y,z,r,o,dark=.3){
  if(smokeBatch.count>=smokeCap||r<.0001||o<.002)return;
  m.makeScale(r,r,1);m.setPosition(x,y,z);
  smokeBatch.setMatrixAt(smokeBatch.count,m);smokeBatch.setColorAt(smokeBatch.count++,color.setRGB(dark,o,0))
 }
 // Zarpazo: tres estelas de garra en diagonal; Mordisco: dos filas de colmillos que se cierran
 const slashG=new T.PlaneGeometry(1,1),fangG=new T.TorusGeometry(.085,.011,5,14,PI);
 function slash(p,side){
  const f=own.fwd().clone().normalize(),q=new T.Quaternion().setFromUnitVectors(Z,f);
  q.premultiply(new T.Quaternion().setFromAxisAngle(f,side*.8));
  const along=vec(1,0,0).applyQuaternion(q),across=vec(0,1,0).applyQuaternion(q);
  for(let k=0;k<3;k++){
   const o=mesh(slashG,basic(k===1?0xfff1cf:perfilFuego.destello,{map:glowTex,transparent:true,depthWrite:false,blending:T.AdditiveBlending,side:T.DoubleSide}));
   o.quaternion.copy(q);const c=p.clone().addScaledVector(f,.07).addScaledVector(across,(k-1)*.048);
   fade(o,.3,t=>{const g=Math.min(1,t/.28);o.position.copy(c).addScaledVector(along,-side*(.1*g-.05));o.scale.set(.05+.34*g,.05*(1-.55*t),1);o.material.opacity=t<.3?1:1-(t-.3)/.7})
  }
  burst(p.clone().addScaledVector(f,.05),hot,6,.4)
 }
 function bite(p){
  const f=own.fwd().clone().normalize(),q=new T.Quaternion().setFromUnitVectors(Z,f),c=p.clone().addScaledVector(f,.06);
  for(let k=0;k<2;k++){
   const o=mesh(fangG,basic(0xfff6e6,{transparent:true,depthWrite:false,blending:T.AdditiveBlending}));
   o.quaternion.copy(q);if(k)o.rotateZ(PI);
   fade(o,.26,t=>{const g=Math.min(1,t/.35);o.position.copy(c).addScaledVector(UP,(k?-1:1)*.075*(1-g));o.material.opacity=t<.4?1:1-(t-.4)/.6})
  }
  flare(c,0xffe0b0,.45,.16)
 }
 const m=new T.Matrix4(),color=new T.Color(),ballList=[],storms=[];
 let source=0,next=0,ash=0,chargeSpark=0;
 function puff(x,y,z,r,h,t,o,s=0){
  if(batch.count>=cap||r<.0001||o<.002)return;
  m.makeScale(r,h,1);m.setPosition(x,y,z);
  batch.setMatrixAt(batch.count,m);batch.setColorAt(batch.count++,color.setRGB(t,o,s))
 }
 function contact(p,n,force){
  impact(p,n,heatColor,force,perfilFuego);burst(p,hot,20,force*1.45,n);ring(p,n,hot,force*.79,.37);
  hiss(.46,1050,155,.32);tone(137,31,.34,.115);
 }
 function ball(p,r,time){
  for(let j=0;j<10;j++){
   let q=time*6+j*2.4,f=(10-j)/10;
   puff(p.x+Math.cos(q)*f*r*.5,p.y+Math.sin(q*1.17)*.55*r*f+r*f*.28,p.z+Math.sin(q)*.62*r*f,r*(1.12-.19*f),r*(1.22-.15*f),1-.59*f,.87,1-f)
  }
 }
 function resetFire(){
  jet.visible=false;batch.count=smokeBatch.count=0;glow.visible=false;ballList.length=storms.length=0;source=0;loopSound(own.loop,0)
 }
 function update(dt,a,charge=0){
  jet.visible=false;let t=simTime,fl=dragon.fire(),mouth=dragon.mouth(),power=0;
  batch.material.uniforms.heatTime.value=smokeBatch.material.uniforms.heatTime.value=t;smokeBatch.count=0;
  const uniforms=dragon.obj.material.uniforms;
  glow.visible=true;glow.position.copy(fl);glow.material.opacity=.48+.071*Math.sin(19*t);
  batch.count=0;
  uniforms.firePos.value.copy(fl);
  const tip=dragon.tip.getWorldPosition(vec());
  const strength=a&&(a.i===2||a.i>=3)?1.17:1;
  glow.scale.setScalar(.347*strength+.024*Math.sin(t*15));
  for(let i=0;i<11;i++){
   const h=(t*(1.49+.092*(i%3))+i*.619)%1,k=.015+.032*(1-h);
   const side=.019*Math.sin(t*5+i*4.3)*h;
   puff(fl.x+(tip.x-fl.x)*h+side,fl.y+.124*h*strength-.016,fl.z+(tip.z-fl.z)*h+.018*h*Math.cos(i+t*3.1),k*.96,k*(1.91+.4*Math.sin(t*14+i)),.92-.61*h,(.79-.58*h)*strength,1-h);
  }
  for(let i=0;i<5;i++){
   const h=(t*.982+i*.417)%1;
   puff(fl.x+.047*h*Math.sin(i*5+t*2),fl.y+.08+.148*h,fl.z+.043*h*Math.cos(i*2.8+t*3),.0034,.007,.79,.87*(1-h))
  }
  // La llama deja una estela al moverse; al recargar, la cola lanza una columna de fuego y chispas
  const fv=dragon.flameVel(),fs=fv.length();
  if(fs>.35)for(let i=0;i<6;i++){
   const h=(t*2.3+i/6)%1,k=.024*(1-h)*Math.min(1,fs);
   puff(fl.x-fv.x*.075*h,fl.y+.05*h-fv.y*.04*h,fl.z-fv.z*.075*h,k,k*1.7,.86-.5*h,.6*(1-h)*Math.min(1,fs-.3),1-h)
  }
  if(charge>.01){
   for(let i=0;i<16;i++){
    const h=(t*1.85+i/16)%1,sway=.03*h*Math.sin(t*7+i*2.1),k=(.03+.045*(1-h))*charge;
    puff(fl.x+sway+.02*Math.sin(i*4.7),fl.y+.03+.42*charge*h,fl.z+.03*h*Math.cos(t*6+i),k,k*(2.1+.5*Math.sin(t*11+i)),1-.55*h,(.95-.7*h)*charge,1-h)
   }
   glow.scale.multiplyScalar(1+1.6*charge);glow.material.opacity=Math.min(.95,glow.material.opacity+.3*charge);
   if(t>chargeSpark){chargeSpark=t+.05;burst(fl.clone().add(vec(0,.06,0)),hot,2,.42*charge,UP)}
   if(Math.floor(t*2.2)!==Math.floor((t-dt)*2.2))ring(own.pos().clone().add(vec(0,.018,0)),UP,0xff8a2a,.62*charge,.55,.7*charge);
   L.position.copy(fl);L.intensity=Math.max(L.intensity,(2.1+.5*Math.sin(t*17))*charge);
   power=Math.max(power,.85*charge)
  }
  if(a){
   const {id,i,p,hit}=a;
   let target=own.aim()||a.goal;
   let shot=target&&target.clone().sub(mouth).dot(own.fwd())>.01?target.clone().sub(mouth).normalize():own.fwd().clone();
   if(i>=0&&i<3){
    const pt=dragon.contact(a);
    if(!a.contact&&p>hit*.57&&p<hit+.14){
     const hitWall=wallHit(pt,own.fwd());
     if(hitWall.dist<(i===2?.092:.072)){a.touch={p:hitWall.point,n:hitWall.n}}
    }
    own.melee(a,pt,dt);
    if(p>=hit&&!a.fired){
     a.fired=true;
     if(id==='upper'){play(perfilFuego.sonidos.upper,.85,1);bite(pt)}
     if(id==='jab'||id==='cross')slash(pt,id==='cross'?1:-1);
     if(i===2){ring(pt,own.fwd(),heatColor,.221,.26);burst(pt,hot,9,.346);hiss(.36,1653,574,.26)}
    }
    if(i===2&&p>.26&&p<.78&&t>next){next=t+.025;flare(pt,heatColor,.285,.2)}
   }else if(i===3){
    let r=(.046+.072*a.c)*ramp(p,0,.224);
    const loc=mouth.clone().addScaledVector(shot,r+.021);
    if(p<hit){ball(loc,r,t);L.position.copy(loc);L.intensity=1+3*a.c;power=.082+.079*a.c}
    else if(!a.fired){
     const n=3+Math.round(2*a.c),side=vec(shot.z,0,-shot.x).normalize();
     for(let e=0;e<n;e++){
      const sp=(e-(n-1)/2)/Math.max(1,(n-1)/2),d=shot.clone().addScaledVector(side,.09*sp).addScaledVector(UP,.035*Math.sin(e*2.3)).normalize();
      const hit=wallHit(loc,d),re=r*(.62+.1*Math.cos(e*1.7));
      ballList.push({pt:loc.clone(),d,remain:Math.max(0,hit.dist-re),n:hit.n,end:hit.point,r:re,c:a.c,delay:e*.055,seed:e*1.93,sparkAt:0})
     }
     a.fired=true;shake=Math.max(shake,.03*own.shake);hiss(.5,2160,231,.32);own.voice();tone(169,41,.42,.123);ring(loc,shot,hot,.187+.202*a.c,.21)
    }
   }else if(i===4){
    if(p<hit){ball(mouth,.045*ramp(p,0,hit),t);power=.13}
    else if(p<.849){
     if(!a.fired){a.fired=true;hiss(.61,2251,289,.32);shake=.023}
     let wall=wallHit(mouth,shot);{const rh=own.foe.ray(mouth,shot,wall.dist);if(rh<wall.dist)wall={dist:rh,point:mouth.clone().addScaledVector(shot,rh),n:shot.clone().negate(),rival:true}}
     let span=Math.min(wall.dist,(p-hit)*a.dur*25+(a.sustain||0)*25);
     power=ramp(p,hit,hit+.063)*(1-ramp(p,.749,.849));
     jet.visible=span>.013&&power>.01;
     const nozzle=jet.material.uniforms;
     nozzle.nozzle.value.copy(mouth);nozzle.tip.value.copy(mouth).addScaledVector(shot,span);
     nozzle.flow.value=power;nozzle.age.value=t;
     const count=mobile?54:91;
     for(let j=0;j<count;j++){
      const q=(j/count+t*1.22)%1,d=q*span,theta=j*2.4+t*10;
      const spread=q*(.15+.15*Math.sin(j*3.49+t*2.3)),lift=.06*q+.05*d*q;
      const r=(.045+.065*Math.min(4,d))*(1+.22*Math.cos(theta+t*13))*(1-.35*q)*power;
      puff(mouth.x+shot.x*d+spread*Math.sin(theta),mouth.y+shot.y*d+spread*Math.cos(theta)+lift,mouth.z+shot.z*d+spread*Math.sin(theta*1.42),r,r*(1.3+q*.8),1.08-q*.62,.5+.22*q,1-q)
     }
     for(let j=0;j<16;j++){
      const q=(j/16+t*.9)%1,d=span*(.55+.5*q),theta=j*2.1+t*3;
      smoke(mouth.x+shot.x*d+.12*Math.sin(theta),mouth.y+shot.y*d+.1+.3*q,mouth.z+shot.z*d+.12*Math.cos(theta),(.09+.16*q)*power,.42*(1-q)*power,.25)
     }
     if(t>(a.sparkAt||0)){a.sparkAt=t+.04;const d=span*Math.random();burst(mouth.clone().addScaledVector(shot,d),hot,2,.6)}
     if(wall.rival&&span>=wall.dist-.05)own.foe.beamTick(wall.point,shot,FICHA('charmander').ataques.ray.dps,FICHA('charmander').ataques.ray);
     if(span>=wall.dist-.01&&t>next){
      next=t+.076;burst(wall.point,hot,8,1.06,wall.n);flare(wall.point,heatColor,1.26,.18);if(!a.charred){a.charred=true;contact(wall.point,wall.n,.64)}
     }
     L.position.copy(mouth).addScaledVector(shot,.196);L.intensity=4.1*power
    }
   }else if(i===5){
    if(!a.fired&&p>=hit){
     a.fired=true;storms.push({center:own.pos().clone(),life:0,hit:new Set()});
     shake=Math.max(shake,.041*own.shake);burst(own.pos().clone().add(vec(0,.17,0)),hot,36,1.21);hiss(1.18,2056,176,.415);tone(147,33,.86,.17)
    }
    if(p<hit){let q=p/hit;for(let j=0;j<23;j++){
     let az=t*8+TAU*j/23;
     puff(own.pos().x+.311*Math.sin(az),own.pos().y+.116+.075*Math.sin(3*az),own.pos().z+.311*Math.cos(az),.045*q,.084*q,.76,.71)
    }power=.28*q}
   }else if(p<.77&&t>next){next=t+.03;flare(fl,heatColor,.263,.238);burst(fl,hot,4,.37)}
  }
  for(let j=ballList.length-1;j>=0;j--){
   let b=ballList[j];
   if(b.delay>0){b.delay-=dt;if(b.delay<=0)b.pt.copy(dragon.mouth());else continue}
   let ds=Math.min((9+9*b.c)*dt,b.remain);b.remain-=ds;b.pt.addScaledVector(b.d,ds);
   const fl=.75+.25*Math.sin(t*41+b.seed*7);
   for(let k=10;k>0;k--){
    const d=k*.03,r=b.r*(1-k/12)*fl,w=.016*Math.sin(t*29+k*1.3+b.seed);
    puff(b.pt.x-d*b.d.x+w*b.d.z,b.pt.y-b.d.y*d+.008*k,b.pt.z-d*b.d.z-w*b.d.x,r,r*1.5,.6-.03*k,.8)
   }
   for(let k=1;k<4;k++){const d=.3+k*.07;smoke(b.pt.x-d*b.d.x,b.pt.y-b.d.y*d+.02*k,b.pt.z-d*b.d.z,b.r*(.7+.4*k),.35-.08*k,.15)}
   if(own.foe.hitSphere(b.pt,b.r+.04)&&own.foe.damage(FICHA('charmander').ataques.orb.daño+FICHA('charmander').ataques.orb.dañoCarga*b.c,'ranged',b.pt.clone(),b.d,1.1+b.c,false,FICHA('charmander').ataques.orb)){contact(b.pt.clone(),b.d.clone().negate(),.4+.2*b.c);ballList.splice(j,1);continue}
   ball(b.pt,b.r,t);L.position.copy(b.pt);L.intensity=1.6+b.c;
   if(t>b.sparkAt){b.sparkAt=t+.045;burst(b.pt,hot,1,.35)}
   if(b.remain<.001){contact(b.end,b.n,.38+b.c*.32);ballList.splice(j,1)}
  }
  for(let k=storms.length-1;k>=0;k--){
   const b=storms[k];b.life+=dt;let u=clamp(b.life/1.29),w=1-ramp(u,.64,1),r=.26+2.1*ramp(u,0,1),grow=ramp(u,0,.3);
   const count=mobile?150:260,arms=3,per=count/arms;
   for(let j=0;j<count;j++){
    const arm=j%arms,h=Math.floor(j/arms)/per,az=arm*TAU/arms+h*5.2-u*17+.2*Math.sin(j*7.1);
    const d=r*(.55+.5*h)*(1+.07*Math.cos(az*3+u*9))+.05*Math.sin(j*9),x=b.center.x+Math.cos(az)*d,z=b.center.z+Math.sin(az)*d;
    const y=b.center.y+.05+h*(.35+.8*grow)+.035*Math.sin(j+u*9);
    if(Math.abs(x)>8.69||Math.abs(z)>8.69){
     const axis=Math.abs(x)>8.69?'x':'z',key=axis+Math.sign(axis==='x'?x:z);
     if(!b.hit.has(key)){b.hit.add(key);const hit=wallHit(b.center,vec(x-b.center.x,y-b.center.y,z-b.center.z).normalize());contact(hit.point,hit.n,.69)}
     continue
    }
    const size=(.05+.08*(1-h))*(.89+.18*Math.sin(j+27*u))*w;
    puff(x,y,z,size,size*(1.8+.63*Math.sin(j+u*31)),1.05-.6*h,.68,1-h)
   }
   for(let j=0;j<18;j++){
    const az=j*TAU/18-u*9,d=r*1.02,y=b.center.y+.45+.8*grow+.25*((j*.37+u*2)%1);
    smoke(b.center.x+Math.cos(az)*d,y,b.center.z+Math.sin(az)*d,.16+.12*u,.4*w,.3)
   }
   if(!b.rivalHit&&own.foe.ringHit(b.center,r*(1.05),1.3)){b.rivalHit=true;const tg=own.foe.target();if(tg){const d=tg.clone().sub(b.center).setY(0).normalize();own.foe.damage(FICHA('charmander').ataques.wave.daño,'ranged',tg,d,3.5,false,FICHA('charmander').ataques.wave)}}
   power=Math.max(power,w*.8);
   if(u>=1)storms.splice(k,1)
  }
  batch.instanceMatrix.needsUpdate=true;if(batch.instanceColor)batch.instanceColor.needsUpdate=true;
  smokeBatch.instanceMatrix.needsUpdate=true;if(smokeBatch.instanceColor)smokeBatch.instanceColor.needsUpdate=true;
  uniforms.shineLevel.value=Math.min(L.intensity,4);
  loopSound(own.loop,power*.64,.912+.068*Math.sin(4*t))
 }
 return {reset:resetFire,update,embers:()=>ballList,storms:()=>storms}
}


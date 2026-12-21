// Aura de energía de Mewtwo: al recargar (mantener X o el botón Cargar) su silueta se ilumina con un contorno
// brillante y un halo morado que parpadea como fuego; a sus pies arden llamas violetas con puntas celestes,
// el suelo se ilumina y flotan orbes de luz a su alrededor.
const aura=(()=>{
 // ---- Contorno y halo pegados al cuerpo: copias de la malla que siguen el mismo esqueleto ----
 const shellVertex=`#include <common>
  #include <skinning_pars_vertex>
  uniform float push;varying vec3 vN,vV;varying float vY;
  void main(){
   #include <beginnormal_vertex>
   #include <skinbase_vertex>
   #include <skinnormal_vertex>
   #include <begin_vertex>
   #include <skinning_vertex>
   transformed+=normalize(objectNormal)*push;
   vec4 wp=modelMatrix*vec4(transformed,1.);vY=wp.y;
   vec4 mv=viewMatrix*wp;
   vN=normalize(normalMatrix*objectNormal);vV=normalize(-mv.xyz);
   gl_Position=projectionMatrix*mv;
  }`;
 const rimFragment=`uniform float level,time;uniform vec3 tint,core;varying vec3 vN,vV;varying float vY;
  void main(){
   float f=1.-abs(dot(normalize(vN),normalize(vV)));
   float flick=.82+.18*sin(vY*21.-time*13.)*sin(vY*9.+time*5.);
   float a=(.1+1.5*pow(f,2.4))*level*flick;
   gl_FragColor=vec4(mix(tint,core,clamp(pow(f,3.)*1.6,0.,1.)),a);
  }`;
 const haloFragment=`uniform float level,time;uniform vec3 tint,core;varying vec3 vN,vV;varying float vY;
  void main(){
   float f=abs(dot(normalize(vN),normalize(vV)));
   float band=.5+.5*sin(vY*16.-time*8.5+2.2*sin(vY*6.+time*2.7));
   float a=pow(f,1.7)*level*(.45+.75*band);
   gl_FragColor=vec4(mix(tint,core,f*f*.55),a*.9);
  }`;
 const shellMat=(fragmentShader,side,tint,core)=>new T.ShaderMaterial({transparent:true,depthWrite:false,blending:T.AdditiveBlending,side,
  uniforms:{push:{value:0},level:{value:0},time:{value:0},tint:{value:new T.Color(tint)},core:{value:new T.Color(core)}},vertexShader:shellVertex,fragmentShader});
 const rimMat=shellMat(rimFragment,T.FrontSide,0xa874ff,0xf4eeff),haloMat=shellMat(haloFragment,T.BackSide,0x8f4dff,0xd6b8ff);
 let shells=null;
 function buildShells(){
  // cuerpo (con huesos) y cola (malla propia de Mewtwo clásico/blindado)
  let tailMesh=null;hero.rig.traverse(o=>{if(o.isMesh&&!o.isSkinnedMesh&&o.material===hero.obj.material)tailMesh=o});
  const make=(src,mat,skinned)=>{
   const o=skinned?new T.SkinnedMesh(src.geometry,mat):new T.Mesh(src.geometry,mat);
   o.frustumCulled=false;o.renderOrder=5;o.visible=false;
   if(skinned){src.parent.add(o);o.bind(src.skeleton,src.bindMatrix)}else src.add(o);
   return o
  };
  shells=[[hero.obj,make(hero.obj,rimMat,true)],[hero.obj,make(hero.obj,haloMat,true)]];
  if(tailMesh)shells.push([tailMesh,make(tailMesh,rimMat,false)],[tailMesh,make(tailMesh,haloMat,false)])
 }
 // ---- Llamas a los pies ----
 const flameGeo=new T.CylinderGeometry(1,1,1,mobile?28:44,mobile?10:16,true);flameGeo.translate(0,.5,0);
 const flames=new T.Mesh(flameGeo,new T.ShaderMaterial({transparent:true,depthWrite:false,blending:T.AdditiveBlending,side:T.DoubleSide,
  uniforms:{time:{value:0},level:{value:0},tint:{value:new T.Color(0x7a45ff)},tip:{value:new T.Color(0xbfeaff)}},
  vertexShader:`uniform float time,level;varying vec2 vU;varying float vRim;
   void main(){
    vU=uv;vec3 p=position;float h=p.y,ang=atan(p.z,p.x);
    p.xz*=(1.-.42*h)*(1.+.07*sin(h*7.-time*7.+ang*4.))*(.75+.25*level);
    p.y=h*(.55+.5*level);
    vec4 mv=modelViewMatrix*vec4(p,1.);
    vRim=1.-abs(dot(normalize(normalMatrix*vec3(normal.x,.5,normal.z)),normalize(-mv.xyz)));
    gl_Position=projectionMatrix*mv;
   }`,
  fragmentShader:`uniform float time,level;uniform vec3 tint,tip;varying vec2 vU;varying float vRim;
   float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
   float noise(vec2 p,float per){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
    return mix(mix(hash(vec2(mod(i.x,per),i.y)),hash(vec2(mod(i.x+1.,per),i.y)),f.x),mix(hash(vec2(mod(i.x,per),i.y+1.)),hash(vec2(mod(i.x+1.,per),i.y+1.)),f.x),f.y);}
   void main(){
    float y=vU.y;vec2 q=vec2(vU.x*14.,y*2.4-time*2.9);
    float n=.55*noise(q,14.)+.3*noise(q*2.+vec2(0.,-time*1.7),28.)+.15*noise(q*4.,56.);
    float tongue=smoothstep(0.,.22,n-y*1.05+.18);
    float a=tongue*smoothstep(0.,.08,y)*(.35+.8*vRim)*level;
    gl_FragColor=vec4(mix(tint,tip,smoothstep(.15,.8,y)+.3*tongue*vRim),a*.95);
   }`}));
 flames.scale.set(.52,1,.52);flames.visible=false;flames.frustumCulled=false;flames.renderOrder=4;scene.add(flames);
 // ---- Charco de luz en el suelo ----
 const pool=new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({transparent:true,depthWrite:false,blending:T.AdditiveBlending,
  uniforms:{time:{value:0},level:{value:0}},
  vertexShader:`varying vec2 vP;void main(){vP=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
  fragmentShader:`uniform float time,level;varying vec2 vP;
   void main(){
    float r=length(vP);if(r>1.)discard;
    float ripple=.5+.5*sin(r*18.-time*6.);
    float a=(pow(1.-r,2.2)*.85+.18*ripple*(1.-r))*level;
    gl_FragColor=vec4(mix(vec3(.55,.32,1.),vec3(.78,.93,1.),pow(1.-r,3.)),a);
   }`}));
 pool.rotation.x=-PI/2;pool.scale.setScalar(1.05);pool.visible=false;pool.renderOrder=3;scene.add(pool);

 // ---- Sonido de recarga: grabación (recursos/sonidos/mewtwo-aura.mp3) ----
 // 0–6 s: subida de energía, se oye una vez al empezar. 6–12,5 s: tramo sostenido, se repite con fundidos
 // superpuestos para que no se note el empalme. Al soltar se desvanece. Sin la grabación, usa el zumbido sintético.
 const sound=(()=>{
  const INTRO=6,LOOP_A=6,LOOP_B=12.5,XF=.45,VOL=.55;
  let buffer=null,decoding=false,bus=null,voices=[],nextLoop=0,active=false;
  function prepare(){
   if(buffer||decoding||!audio)return;decoding=true;
   try{
    const bytes=Uint8Array.from(atob('__AURA_MEWTWO__'),c=>c.charCodeAt(0));
    const p=audio.decodeAudioData(bytes.buffer,b=>{buffer=b},()=>{decoding=false});
    if(p&&p.catch)p.catch(()=>{decoding=false})
   }catch{decoding=false}
  }
  function voice(at,from,dur,fadeIn){
   const src=audio.createBufferSource(),g=audio.createGain();src.buffer=buffer;
   g.gain.setValueAtTime(0,at);g.gain.linearRampToValueAtTime(1,at+fadeIn);
   g.gain.setValueAtTime(1,at+dur-XF);g.gain.linearRampToValueAtTime(0,at+dur);
   src.connect(g);g.connect(bus);src.start(at,from,dur+.05);voices.push({src,g,end:at+dur});
  }
  function stopAll(fade){
   if(!audio)return;const now=audio.currentTime;
   for(const v of voices){v.g.gain.cancelScheduledValues(now);v.g.gain.setValueAtTime(v.g.gain.value,now);v.g.gain.linearRampToValueAtTime(0,now+fade);try{v.src.stop(now+fade+.03)}catch{}}
   voices=[];active=false
  }
  function update(level){
   if(!audio||!master)return false;
   if(!buffer){prepare();return false}
   if(!bus){bus=audio.createGain();bus.gain.value=0;bus.connect(master)}
   const now=audio.currentTime;
   bus.gain.setTargetAtTime(VOL*Math.min(1,level*1.25),now,.06);
   if(level>.05&&!active){active=true;voices=[];voice(now,0,INTRO+XF,.05);nextLoop=now+INTRO}
   else if(level<.02&&active)stopAll(.45);
   if(active){
    voices=voices.filter(v=>v.end>now);
    while(nextLoop<now+.25){voice(nextLoop,LOOP_A,LOOP_B-LOOP_A+XF,XF);nextLoop+=LOOP_B-LOOP_A}
   }
   return true
  }
  return {update,prepare,stop:()=>stopAll(.2)}
 })();
 let nextRing=0,nextOrb=0,nextSpark=0,was=0;
 function update(dt,level,t,origin){
  if(!shells&&typeof hero!=='undefined')buildShells();
  const on=level>.01,meter=1/Math.max(.001,player.scale.x);
  for(const [src,o] of shells||[]){
   o.visible=on&&src.visible;
   if(o.isSkinnedMesh&&o.geometry!==src.geometry)o.geometry=src.geometry;
  }
  rimMat.uniforms.level.value=level;rimMat.uniforms.push.value=.006*meter;rimMat.uniforms.time.value=t;
  haloMat.uniforms.level.value=level;haloMat.uniforms.push.value=(.05+.012*Math.sin(t*9))*meter;haloMat.uniforms.time.value=t;
  flames.visible=pool.visible=on;flames.position.copy(origin);pool.position.set(origin.x,.012,origin.z);
  flames.material.uniforms.time.value=pool.material.uniforms.time.value=t;
  flames.material.uniforms.level.value=level;pool.material.uniforms.level.value=level/(1+1.4*origin.y);
  if(!sound.update(level))loopSound('aura',.42*level,.86+.22*level);else loopSound('aura',0);
  if(!on){was=0;return}
  if(was<.02&&level>.02){ring(origin.clone().add(vec(0,.03,0)),UP,purple,1.7,.5,.9);flare(origin.clone().add(vec(0,1,0)),0xd2b6ff,2.1,.35)}
  was=level;
  if(t>nextRing){nextRing=t+.62;ring(origin.clone().add(vec(0,.025,0)),UP,0xa98cff,1.15*level,.6,.5*level)}
  // orbes de luz que flotan y suben despacio
  if(nextOrb<t-.3)nextOrb=t;
  while(t>nextOrb){
   nextOrb+=mobile?.15:.085;
   const ang=Math.random()*TAU,rad=.35+.8*Math.random(),size=.04+.09*Math.random()**2,col=Math.random()<.35?0xbfe9ff:Math.random()<.5?0xe2d2ff:0xa77cff;
   const s=sprite(col,size,scene,0),spin=(Math.random()-.5)*1.4,rise=.22+.35*Math.random(),life=1.6+1.1*Math.random(),y0=origin.y+.05+1.9*Math.random();
   s.position.set(origin.x+Math.cos(ang)*rad,y0,origin.z+Math.sin(ang)*rad);
   let a=ang;fade(s,life,(k,d)=>{a+=spin*d;s.position.x=origin.x+Math.cos(a)*rad;s.position.z=origin.z+Math.sin(a)*rad;s.position.y+=d*rise;s.material.opacity=Math.sin(PI*k)*.85*level})
  }
  // chispas pequeñas pegadas al cuerpo
  if(nextSpark<t-.2)nextSpark=t;
  while(t>nextSpark){
   nextSpark+=mobile?.07:.04;
   const ang=Math.random()*TAU,rad=.2+.22*Math.random(),s=sprite(Math.random()<.4?0xffffff:0xc9a6ff,.025+.03*Math.random(),scene,.9*level);
   s.position.set(origin.x+Math.cos(ang)*rad,origin.y+.1+1.6*Math.random(),origin.z+Math.sin(ang)*rad);
   const up=.9+1.1*Math.random();fade(s,.45+.3*Math.random(),(k,d)=>{s.position.y+=d*up;s.material.opacity=(1-k)*.9*level})
  }
  flash.position.copy(origin).add(vec(0,1.05,0));flash.intensity=Math.max(flash.intensity,(2.4+.5*Math.sin(t*23))*level);
  shake=Math.max(shake,.003*level)
 }
 // Pose al concentrar energía: brazos abajo y tensos, puños cerrados, pecho arriba y un temblor.
 // Se suma después de la animación normal, que vuelve a fijar los huesos en cada cuadro.
 const q=new T.Quaternion(),e=new T.Euler();
 const add=(b,x,y,z)=>b.quaternion.multiply(q.setFromEuler(e.set(x,y,z)));
 function pose(w,t){
  if(w<.001)return;
  const tr=w*(.012*Math.sin(t*49)+.008*Math.sin(t*77));
  for(const {arm,pad,fore,hand,s:d} of hero.parts){add(arm,.2*w+tr,0,d*.3*w);add(pad,.06*w,0,d*.2*w);add(fore,-.85*w,0,0);add(hand,-.35*w,0,d*.1*w)}
  add(hero.body,-.1*w+tr,0,tr);add(hero.neck,-.14*w,0,0);hero.root.position.x+=tr*.25
 }
 return {update,pose,prepare:()=>sound.prepare(),reset(){if(shells)for(const [,o] of shells)o.visible=false;flames.visible=pool.visible=false;was=0;loopSound('aura',0);sound.stop()}}
})();

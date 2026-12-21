// Aura de energía de Mewtwo: al recargar (mantener X o el botón Cargar) lo envuelve un fuego psíquico morado.
const aura=(()=>{
 const geo=new T.CylinderGeometry(1,1,1,mobile?28:44,mobile?14:24,true);geo.translate(0,.5,0);
 const vertexShader=`uniform float time,level,seed;varying vec2 vU;varying float vRim;
  void main(){
   vU=uv;vec3 p=position;float h=p.y,ang=atan(p.z,p.x);
   float body=.32+.68*sin(3.14159*clamp(h*.92+.04,0.,1.));
   float wob=.07*sin(h*8.-time*6.5+ang*3.+seed)+.045*sin(h*15.-time*10.3+ang*5.);
   p.xz*=(body+wob)*(.8+.2*level);
   p.y=h*(1.+.18*level+.06*sin(time*3.+ang*2.+seed))-.04;
   vec4 mv=modelViewMatrix*vec4(p,1.);
   vec3 n=normalize(normalMatrix*vec3(normal.x,.25,normal.z));
   vRim=1.-abs(dot(n,normalize(-mv.xyz)));
   gl_Position=projectionMatrix*mv;
  }`;
 const fragmentShader=`uniform float time,level,seed;uniform vec3 tint,core;varying vec2 vU;varying float vRim;
  float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
  float noise(vec2 p,float per){
   vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
   float a=hash(vec2(mod(i.x,per),i.y)),b=hash(vec2(mod(i.x+1.,per),i.y)),c=hash(vec2(mod(i.x,per),i.y+1.)),d=hash(vec2(mod(i.x+1.,per),i.y+1.));
   return mix(mix(a,b,f.x),mix(c,d,f.x),f.y);
  }
  void main(){
   float y=vU.y;vec2 q=vec2(vU.x*12.,y*3.2-time*2.6+seed);
   float f=.55*noise(q,12.)+.3*noise(q*2.+vec2(0.,-time*1.4),24.)+.15*noise(q*4.,48.);
   float tongue=smoothstep(0.,.3,f-y*.95+.32);
   float a=tongue*smoothstep(0.,.1,y)*(.25+.95*pow(vRim,1.5))*level;
   gl_FragColor=vec4(mix(tint,core,clamp(tongue*vRim-.25,0.,1.)),a*.85);
  }`;
 const layer=(sx,sy,seed,tint,core)=>{
  const o=new T.Mesh(geo,new T.ShaderMaterial({transparent:true,depthWrite:false,blending:T.AdditiveBlending,side:T.DoubleSide,
   uniforms:{time:{value:0},level:{value:0},seed:{value:seed},tint:{value:new T.Color(tint)},core:{value:new T.Color(core)}},vertexShader,fragmentShader}));
  o.scale.set(sx,sy,sx);o.visible=false;o.renderOrder=4;o.frustumCulled=false;scene.add(o);return o
 };
 const outer=layer(.62,2.45,0,0x9a4dff,0xe9d2ff),inner=layer(.44,2.05,7.3,0xc792ff,0xffffff);
 let nextRing=0,nextSpark=0,was=0;
 function update(dt,level,t,origin){
  for(const o of [outer,inner]){o.visible=level>.01;o.position.copy(origin);o.material.uniforms.time.value=t;o.material.uniforms.level.value=level}
  inner.material.uniforms.level.value=level*.8;
  loopSound('aura',.42*level,.86+.22*level);
  if(level<.01){was=0;return}
  if(was<.02&&level>.02){ring(origin.clone().add(vec(0,.03,0)),UP,purple,1.6,.5,.9);flare(origin.clone().add(vec(0,1,0)),0xc9a0ff,1.9,.32);play('charge',.5)}
  was=level;
  if(t>nextRing){nextRing=t+.42;ring(origin.clone().add(vec(0,.025,0)),UP,0xb27bff,1.25*level,.55,.75*level)}
  const every=mobile?.045:.026;
  if(nextSpark<t-.2)nextSpark=t;
  while(t>nextSpark){
   nextSpark+=every;
   const ang=Math.random()*TAU,rad=.18+.32*Math.random(),s=sprite(Math.random()<.3?0xffffff:0xc08bff,.03+.05*Math.random(),scene,.9*level);
   s.position.set(origin.x+Math.cos(ang)*rad,origin.y+.1+1.4*Math.random(),origin.z+Math.sin(ang)*rad);
   const rise=1.1+1.3*Math.random();fade(s,.5+.4*Math.random(),(k,d)=>{s.position.y+=d*rise;s.material.opacity=(1-k)*.9*level})
  }
  flash.position.copy(origin).add(vec(0,1.05,0));flash.intensity=Math.max(flash.intensity,(2.3+.5*Math.sin(t*23))*level);
  shake=Math.max(shake,.0035*level)
 }
 // Pose al concentrar energía: brazos abajo y tensos, codos doblados, pecho arriba y un temblor.
 // Se suma después de la animación normal, que vuelve a fijar los huesos en cada cuadro.
 const q=new T.Quaternion(),e=new T.Euler();
 const add=(b,x,y,z)=>b.quaternion.multiply(q.setFromEuler(e.set(x,y,z)));
 function pose(w,t){
  if(w<.001)return;
  const tr=w*(.012*Math.sin(t*49)+.008*Math.sin(t*77));
  for(const {arm,pad,fore,hand,s:d} of hero.parts){add(arm,.2*w+tr,0,d*.3*w);add(pad,.06*w,0,d*.2*w);add(fore,-.85*w,0,0);add(hand,-.35*w,0,d*.1*w)}
  add(hero.body,-.1*w+tr,0,tr);add(hero.neck,-.14*w,0,0);hero.root.position.x+=tr*.25
 }
 return {update,pose,reset(){outer.visible=inner.visible=false;was=0;loopSound('aura',0)}}
})();

// Lo que se mueve en el aire y da vida al bosque: hojas que se lleva el viento, luciérnagas en la niebla, pájaros que salen volando cuando se
// pasa corriendo cerca, y el resplandor al mirar hacia el sol. Todo sale del mismo viento y de la misma carta de luz (luz.js).
const vida=(()=>{
 const {altura,LADO,N}=terreno,{SOL,hora,grupo}=ambiente,FIN='\n#include <colorspace_fragment>\n',alto={value:500};
 const puntos=(n,k,U,vs,fs,suma,padre)=>{
  const p=new Float32Array(n*3),e=new Float32Array(n*3);for(let i=0;i<p.length;i++){p[i]=Math.random();e[i]=Math.random()}
  const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(p,3));g.setAttribute('e',new T.BufferAttribute(e,3));
  const o=new T.Points(g,new T.ShaderMaterial({transparent:true,depthWrite:false,blending:suma?T.AdditiveBlending:T.NormalBlending,uniforms:{hora,alto,...U},vertexShader:'attribute vec3 e;uniform float hora,alto;'+vs,fragmentShader:fs}));
  o.frustumCulled=false;o.renderOrder=k;padre.add(o);return o
 };

 // ---- hojas: caen despacio y, con las rachas, salen volando ----
 const viaje={value:vec()},cuantas={value:0},luzHoja={value:1};
 const hojas=puntos(mobile?30:64,5,{viaje,cuantas,luzHoja},`uniform vec3 viaje;uniform float cuantas;varying float a,g;varying vec3 c;const vec3 B=vec3(17.,8.,17.);
   void main(){vec3 o=position*B+viaje*(.75+.5*e.x)+vec3(sin(hora*(.9+e.y)+e.x*40.)*.55,0.,cos(hora*(.7+e.x)+e.y*40.)*.55);o.y-=hora*(.55+.4*e.z);
    vec3 w=mod(o-cameraPosition+.5*B,B)-.5*B+cameraPosition;vec4 v=viewMatrix*vec4(w,1.);float d=-v.z;
    a=step(e.z,cuantas)*smoothstep(.7,1.6,d)*smoothstep(8.5,6.,d);g=e.x*6.28+hora*(1.5+2.*e.y);c=mix(vec3(.30,.34,.07),vec3(.52,.33,.07),e.y);
    gl_PointSize=a>0.?alto*.062*(.7+.6*e.z)/max(d,.3):0.;gl_Position=projectionMatrix*v;}`,
  `varying float a,g;varying vec3 c;uniform float luzHoja;void main(){vec2 q=gl_PointCoord-.5;q=mat2(cos(g),sin(g),-sin(g),cos(g))*q;q.y/=.25+.75*abs(cos(g*1.7));float x=q.x*2.2,b=abs(q.y)*2.2-.42*(1.-x*x);if(b>0.||abs(x)>1.)discard;gl_FragColor=vec4(c*luzHoja*(.8+.5*step(0.,q.y)),a);${FIN}}`,false,scene);

 // ---- luciérnagas: a ras de suelo, donde hay niebla o poca luz ----
 const UV=q=>`(((${q}/${LADO.toFixed(1)})+.5)*${N.toFixed(1)}+.5)/${(N+1).toFixed(1)}`,brillan={value:0},base={value:0};
 const bichos=puntos(mobile?26:56,5,{brillan,base,alturas:{value:terreno.alturas}},`uniform float brillan,base;uniform sampler2D alturas;varying float a;const vec2 B=vec2(26.);
   void main(){vec2 o=position.xz*B+vec2(sin(hora*.31+e.x*50.)*1.6+sin(hora*.83+e.y*9.)*.5,cos(hora*.27+e.y*50.)*1.6+cos(hora*.71+e.z*9.)*.5);
    vec2 w=mod(o-cameraPosition.xz+.5*B,B)-.5*B+cameraPosition.xz;vec2 s=textureLod(alturas,${UV('w')},0.).rg;float y=max(s.r,s.g>-50.?s.g:s.r)-base+.35+1.5*e.z+.3*sin(hora*.6+e.x*30.);
    vec4 v=viewMatrix*vec4(w.x,y,w.y,1.);float d=-v.z,t=fract(hora*(.13+.1*e.y)+e.x);a=brillan*smoothstep(.0,.12,t)*smoothstep(.62,.2,t)*smoothstep(13.,8.,length(w-cameraPosition.xz))*smoothstep(.6,2.,d);
    gl_PointSize=a>0.?min(120.,alto*.17/max(d,.4)):0.;gl_Position=projectionMatrix*v;}`,
  `varying float a;void main(){float r=length(gl_PointCoord-.5)*2.,h=pow(max(0.,1.-r),2.6);gl_FragColor=vec4((vec3(.62,.85,.20)*h*.55+vec3(1.,1.,.7)*smoothstep(.2,.05,r))*a,1.);${FIN}}`,true,scene);

 // ---- el resplandor del sol en los ojos: solo si nada lo tapa ----
 const brillo={value:0},aspecto={value:1};
 const halo=mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({transparent:true,depthWrite:false,depthTest:false,blending:T.AdditiveBlending,uniforms:{brillo,aspecto,sol:{value:SOL}},
  vertexShader:'uniform vec3 sol;uniform float aspecto;varying vec2 k;void main(){k=position.xy;vec4 c=projectionMatrix*vec4(mat3(viewMatrix)*sol*100.,1.);gl_Position=vec4(c.xy/c.w+position.xy*vec2(1.25/aspecto,1.25),0.,1.);}',
  fragmentShader:'varying vec2 k;uniform float brillo;void main(){float r=length(k),q=max(0.,1.-r);gl_FragColor=vec4(('+(NOCHE?'vec3(.16,.24,.36)*q*q*.2':'vec3(1.,.80,.50)*q*q*.30+vec3(1.,.93,.78)*pow(q,9.)*.55')+')*brillo,1.);}'}),scene);
 halo.frustumCulled=false;halo.renderOrder=20;halo.visible=false;
 let veSol=0,turno=0,ve=0;const mira=vec();
 // ¿se ve el sol desde la cámara? Se anda hacia él comprobando el suelo, las copas (dejan pasar algo) y las nubes
 function solDirecto(){
  let k=luz.sol(cam.position.x,cam.position.z,base.value+cam.position.y);for(let i=1;i<=9;i++){const t=1.2*1.42**i,x=cam.position.x+SOL.x*t,z=cam.position.z+SOL.z*t,y=base.value+cam.position.y+SOL.y*t;if(altura(x,z)>y)return 0;k*=.45+.55*luz.cielo(x,z,y)}
  return terreno.enCueva&&luz.cielo(cam.position.x,cam.position.z,base.value+cam.position.y)<.12?0:k
 }
 function resplandor(dt){
  cam.getWorldDirection(mira);const c=mira.dot(SOL);turno-=dt;if(c<.35||mundo.cine){veSol=lerp(veSol,0,1-Math.exp(-dt*6))}
  else{if(turno<0){turno=.12;ve=solDirecto()}veSol=lerp(veSol,ve,1-Math.exp(-dt*5))}
  brillo.value=veSol*ramp(c,.4,.95);halo.visible=brillo.value>.01;aspecto.value=cam.aspect
 }

 // ---- pájaros que se asustan ----
 const AVES=7,batir={value:0},bandada=(()=>{
  const p=[],a=[],ix=[];for(let i=0;i<AVES;i++){const b=p.length/3;for(const [x,y,z,w] of [[0,0,.11,0],[0,0,-.13,0],[.24,0,-.05,1],[-.24,0,-.05,1],[0,.035,.02,0]]){p.push(x,y,z);a.push(i,w)}ix.push(b,b+2,b+1,b,b+1,b+3,b,b+4,b+2,b,b+3,b+4)}
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('a',new T.Float32BufferAttribute(a,2));g.setIndex(ix);
  const o=mesh(g,new T.ShaderMaterial({side:T.DoubleSide,uniforms:{t:batir},vertexShader:`attribute vec2 a;uniform float t;varying float k;
    void main(){float i=a.x,s=fract(sin(i*12.9)*43758.5),r=fract(sin(i*78.2)*43758.5),u=max(0.,t-s*.45),an=(s-.5)*1.1;vec3 q=position*(.8+.4*r);q.y+=a.y*sin(t*(24.+6.*r)+i*2.)*.17;
     q.xz=mat2(cos(an),-sin(an),sin(an),cos(an))*q.xz;q+=vec3((s-.5)*1.6+sin(an)*u*6.5,.15+u*(2.6+1.4*r)+.25*sin(u*3.+i),(r-.5)*1.4+cos(an)*u*6.5);k=.6+.4*a.y;gl_Position=projectionMatrix*modelViewMatrix*vec4(q,1.);}`,
   fragmentShader:`varying float k;void main(){gl_FragColor=vec4(vec3(.05,.045,.05)*k,1.);${FIN}}`}),grupo);o.frustumCulled=false;o.visible=false;return o})();
 let espera=9,vuelan=-1;
 function pajaros(dt){
  if(vuelan>=0){batir.value=vuelan+=dt;if(vuelan>5){vuelan=-1;bandada.visible=false}}
  espera-=dt;if(espera>0||NOCHE||mundo.cine||vuelan>=0||vel.length()<1.9||pos.y>2)return;espera=.8;
  const v=vel.length(),x=pos.x+vel.x/v*9+(Math.random()-.5)*7,z=pos.z+vel.z/v*9+(Math.random()-.5)*7,y=altura(x,z);
  if(terreno.hondo(x,z)>-.1||terreno.limite({x,z})||luz.cielo(x,z,y)<.45||Math.abs(y-base.value)>3)return;
  espera=28+Math.random()*45;vuelan=0;batir.value=0;bandada.position.set(x,y,z);bandada.rotation.y=Math.atan2(vel.x,vel.z)+(Math.random()-.5)*.9;bandada.visible=true;espacio.asusta(x,y,z)
 }

 // ---- mariposas en los prados con flores y libélulas sobre los nenúfares: MAPA.bichos=[[x,z,0 mariposa | 1 libélula],…] ----
 // Una sola llamada de dibujo para todas; las que quedan lejos se encogen hasta desaparecer
 const revolotean=MAPA.bichos?.length?(()=>{
  const p=[],a=[],o=[],c=[],ix=[],COL=[[.95,.62,.16],[.93,.9,.78],[.42,.55,.95],[.92,.45,.5]],LIB=[[.2,.75,.85],[.35,.85,.45],[.85,.3,.25]];
  MAPA.bichos.forEach(([x,z,t],i)=>{const h=t?Math.max(terreno.nivel(x,z),altura(x,z)):altura(x,z),b=p.length/3,q=t?LIB[i%3]:COL[i%4];
   // dos alas y un cuerpo fino; la libélula, alas estrechas y cuerpo largo
   const f=t?[[0,.012,.012,0],[.062,0,.016,1],[.058,0,-.006,1],[-.062,0,.016,1],[-.058,0,-.006,1],[.004,0,.03,0],[-.004,0,.03,0],[0,0,-.075,0]]:[[0,0,.02,0],[.042,0,.034,1],[.036,0,-.03,1],[-.042,0,.034,1],[-.036,0,-.03,1],[.003,0,.024,0],[-.003,0,.024,0],[0,0,-.022,0]];
   f.forEach(([u,v,w,ala],k)=>{p.push(u,v,w);a.push(i,ala,t);o.push(x,h,z);const m=k>4?.12:ala?1:.55;c.push(q[0]*m*(t&&ala?.6:1),q[1]*m,q[2]*m)});ix.push(b,b+1,b+2,b,b+4,b+3,b+5,b+7,b+6)});
  const g=new T.BufferGeometry();for(const [k,v] of [['position',p],['a',a],['casa',o],['color',c]])g.setAttribute(k,new T.Float32BufferAttribute(v,3));g.setIndex(ix);
  const m=mesh(g,new T.ShaderMaterial({side:T.DoubleSide,uniforms:{hora,luzHoja},vertexShader:`attribute vec3 a,casa,color;uniform float hora;varying vec3 c;
    vec3 va(float t,float s,float l){return l>.5?vec3(sin(floor(t*.5)*2.4+s)*1.5+sin(t*.6)*.25,.32+.16*sin(t*.9+s),cos(floor(t*.5)*3.1+s)*1.5):vec3(sin(t*.43+s)*1.25+sin(t*1.7+s*2.)*.28,.5+.28*sin(t*1.1+s)+.1*sin(t*3.7+s),cos(t*.37+s*1.7)*1.25+cos(t*1.9+s)*.25);}
    void main(){float s=a.x*2.399,l=a.z,t=hora*(.8+.4*fract(a.x*.618))+s*7.,f=smoothstep(.55,1.,fract(t*.5));vec3 d=l>.5?mix(va(t,s,l),va(t+2.,s,l),f):va(t,s,l),e=l>.5?mix(va(t+.05,s,l),va(t+2.05,s,l),smoothstep(.55,1.,fract((t+.05)*.5))):va(t+.05,s,l);
     vec2 r=e.xz-d.xz;r=length(r)>1e-4?normalize(r):vec2(0.,1.);vec4 w=modelMatrix*vec4(casa,1.);float k=smoothstep(24.,17.,distance(w.xz,cameraPosition.xz));vec3 q=position*(l>.5?1.:1.15)*k;
     float an=l>.5?sin(hora*70.+s)*.35:sin(hora*(13.+3.*fract(a.x*.37))+s)*1.15+.2;q=vec3(q.x*mix(1.,cos(an),a.y),q.y+abs(position.x)*sin(an)*a.y*k,q.z);
     q=vec3(q.x*r.y+q.z*r.x,q.y,-q.x*r.x+q.z*r.y);c=color*(.75+.3*sin(an)*a.y);gl_Position=projectionMatrix*viewMatrix*(w+vec4(d+q,0.));}`,
   fragmentShader:`varying vec3 c;uniform float luzHoja;void main(){gl_FragColor=vec4(c*luzHoja*.85,1.);${FIN}}`}),grupo);m.frustumCulled=false;m.castShadow=false;return m})():null;

 if(DENTRO)hojas.visible=bichos.visible=halo.visible=false;
 function actualiza(dt,b){
  if(DENTRO)return;
  if(revolotean)revolotean.visible=!NOCHE&&!mundo.cine&&!mundo.simula&&pos.y<20;
  base.value=b;alto.value=canvas.height;const r=luz.racha,m=dt<1?dt:0;
  viaje.value.x+=m*(.35+4.6*r*r);viaje.value.z+=m*(.12+1.7*r*r);
  const bajoArbol=1-luz.cielo(cam.position.x,cam.position.z,b+cam.position.y);
  cuantas.value=terreno.enCueva&&luz.aqui<.1?0:clamp(.06+bajoArbol*.35+r*.6)*clamp(1-(pos.y-6)/8);luzHoja.value=(.55+.75*(1-bajoArbol))*luz.suSol*(NOCHE?.2:1);hojas.visible=cuantas.value>.02&&!mundo.cine;
  brillan.value=lerp(brillan.value,mundo.cine?0:Math.max(paisaje.peso.media,NOCHE?.8:.5*ramp(luz.aqui,.45,.15))*(terreno.enCueva&&luz.aqui<.1?0:1),1-Math.exp(-m*1.2));bichos.visible=brillan.value>.02;
  resplandor(m);pajaros(m)
 }
 return {actualiza,get asustados(){return vuelan},pajaros:()=>{espera=0}}
})();

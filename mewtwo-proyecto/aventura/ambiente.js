// Cielo, montañas lejanas, rayos de sol, polen y sonidos del bosque.
const ambiente=(()=>{
 const {azar,ruido,fbm,altura}=terreno,SOL=vec(...(MAPA.sol||[-.5,.6,-.64])).normalize();
 const COL={horizonte:new T.Color(0xeef2e4),cenit:new T.Color(0x4a9fd6),niebla:new T.Color(0xbdd3c6)},DENSIDAD=.0076;   // paisaje.js cambia estos colores según dónde se esté
 const grupo=new T.Group(),hora={value:0};
 vegetacion.U.haciaSol.value.copy(SOL);

 // ---- cielo ----
 const cielo=mesh(new T.SphereGeometry(330,40,20),new T.ShaderMaterial({side:T.BackSide,depthWrite:false,uniforms:{hora,sol:{value:SOL},horizonte:{value:COL.horizonte},cenit:{value:COL.cenit},niebla:{value:COL.niebla},detalle:{value:terreno.detalle}},
  vertexShader:'varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader:`varying vec3 d;uniform vec3 sol,horizonte,cenit,niebla;uniform float hora;uniform sampler2D detalle;
   float nube(vec2 p){return texture2D(detalle,p*.05+hora*.0006).a*.6+texture2D(detalle,p*.13-hora*.0004).a*.27+texture2D(detalle,p*.37+hora*.0007).a*.13;}
   void main(){vec3 v=normalize(d);float a=max(dot(v,sol),0.);
    vec3 c=mix(horizonte,cenit,pow(clamp(v.y*1.35,0.,1.),.6));
    c+=vec3(1.,.72,.38)*(pow(a,7.)*.3+pow(a,60.)*.45)+vec3(1.,.95,.8)*smoothstep(.9988,.9994,a)*3.;
    vec2 p=v.xz/(max(v.y,0.)+.22);float n=nube(p);
    if(n>.44&&v.y>.0){float s=nube(p+sol.xz*.16),lu=clamp(.62+(n-s)*2.6+.25*a,0.,1.);c=mix(c,mix(vec3(.60,.70,.80),vec3(1.12,1.08,1.),lu),smoothstep(.46,.74,n)*smoothstep(.015,.2,v.y)*.88);}
    c=mix(niebla,c,smoothstep(-.03,.09,v.y));
    gl_FragColor=vec4(c,1.);
    #include <colorspace_fragment>
   }`}),grupo);cielo.renderOrder=6;cielo.frustumCulled=false;

 // ---- montañas: tres cordilleras cada vez más claras ----
 for(const [r,alto,col,s] of [[175,30,0x86aba4,3],[215,46,0xa2c0bd,11],[260,66,0xbdd2d0,23]]){
  const p=[],c=[],ix=[],n=220,cima=new T.Color(col);
  for(let i=0;i<=n;i++){
   const a=i/n*TAU,x=Math.cos(a),z=Math.sin(a),k=fbm(x*3.1+s,z*3.1+s*2,3),pico=1-Math.abs(ruido(x*7+s,z*7-s)*2-1),y=alto*(.28+.75*k+.3*pico*k);
   p.push(x*r,-12,z*r,x*r,y*.42,z*r,x*r,y,z*r);for(const q of [COL.niebla,COL.niebla.clone().lerp(cima,.55),cima])c.push(q.r,q.g,q.b);
   if(i<n){const b=i*3;ix.push(b,b+1,b+3,b+1,b+4,b+3,b+1,b+2,b+4,b+2,b+5,b+4)}
  }
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('color',new T.Float32BufferAttribute(c,3));g.setIndex(ix);
  // bosque y vaguadas pintados sobre la silueta, con el lado del sol más claro
  const m=new T.MeshBasicMaterial({vertexColors:true,fog:false,side:T.DoubleSide});m.onBeforeCompile=q=>{
   q.uniforms.detalle={value:terreno.detalle};q.vertexShader='varying vec3 vL;\n'+q.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvL=position;');
   q.fragmentShader='varying vec3 vL;uniform sampler2D detalle;\n'+q.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
    {float an=atan(vL.z,vL.x)*${(r/60).toFixed(2)};vec2 u=vec2(an*.45+vL.y*.006,vL.y*.0075);float a=texture2D(detalle,u*.9).a*.8+texture2D(detalle,u*vec2(2.7,1.9)).a*.2,b=texture2D(detalle,(u+vec2(.035,-.02))*.9).a*.8+texture2D(detalle,(u+vec2(.035,-.02))*vec2(2.7,1.9)).a*.2,f=texture2D(detalle,vec2(an*3.,vL.y*.05)).r;
     float alto=smoothstep(-2.,${(alto*.8).toFixed(1)},vL.y);diffuseColor.rgb*=1.+alto*(${(1.15*(1-r/420)).toFixed(2)}*(a-b)*smoothstep(0.,.3,alto)+${(.1*(1-r/330)).toFixed(2)}*(f-.5));}`)};m.customProgramCacheKey=()=>'sierra'+r;
  mesh(g,m,grupo).renderOrder=5
 }

 // ---- rayos de sol entre los árboles ----
 {
  const p=[],c=[],e=[],ix=[],sitios=MAPA.rayos;
  sitios.forEach(([x,z],i)=>{const h=altura(x,z)-.4,k=p.length/3,an=.7+azar()*1.3,l=13+azar()*5;for(const [a,b] of [[-1,0],[1,0],[1,1],[-1,1]]){p.push(x+SOL.x*l*b,h+SOL.y*l*b,z+SOL.z*l*b);c.push(a,b,i*.7);e.push(an*(1-.35*b))}ix.push(k,k+1,k+2,k,k+2,k+3)});
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('c',new T.Float32BufferAttribute(c,3));g.setAttribute('ancho',new T.Float32BufferAttribute(e,1));g.setIndex(ix);
  const o=mesh(g,new T.ShaderMaterial({transparent:true,depthWrite:false,side:T.DoubleSide,blending:T.AdditiveBlending,uniforms:{hora,sol:{value:SOL}},
   vertexShader:`attribute vec3 c;attribute float ancho;uniform vec3 sol;varying vec3 k;varying float d;void main(){k=c;vec3 w=(modelMatrix*vec4(position,1.)).xyz;d=length(w-cameraPosition);w+=normalize(cross(sol,cameraPosition-w))*c.x*ancho;gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);}`,
   fragmentShader:`varying vec3 k;varying float d;uniform float hora;void main(){float a=pow(max(0.,1.-k.x*k.x),1.5)*smoothstep(0.,.22,k.y)*smoothstep(1.,.45,k.y)*(.7+.3*sin(hora*.35+k.z*5.));a*=.6+.4*sin(k.x*7.+k.z*9.+hora*.2);gl_FragColor=vec4(vec3(1.,.86,.58)*a*.16*smoothstep(1.5,6.,d)*smoothstep(48.,24.,d),1.);}`}),grupo);
  o.frustumCulled=false;o.renderOrder=4
 }
 // ---- polen: puntos que flotan alrededor de la cámara ----
 const polen=(()=>{
  const n=mobile?90:200,p=new Float32Array(n*3);for(let i=0;i<p.length;i++)p[i]=azar();
  const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(p,3));
  const o=new T.Points(g,new T.ShaderMaterial({transparent:true,depthWrite:false,blending:T.AdditiveBlending,uniforms:{hora,alto:{value:500},subida:{value:0}},
   vertexShader:`uniform float hora,alto,subida;varying float a;const vec3 B=vec3(15.,5.,15.);void main(){vec3 o=position*B+vec3(sin(hora*.21+position.y*40.)*.8+hora*.09,sin(hora*.33+position.x*50.)*.5-subida,cos(hora*.17+position.z*40.)*.8);vec3 w=mod(o-cameraPosition+.5*B,B)-.5*B+cameraPosition;vec4 v=viewMatrix*vec4(w,1.);float d=-v.z;a=smoothstep(.5,1.6,d)*smoothstep(7.4,4.5,d)*(.5+.5*sin(hora*1.4+position.x*60.));gl_PointSize=alto*.017/max(d,.3)*(.6+position.z);gl_Position=projectionMatrix*v;}`,
   fragmentShader:`varying float a;void main(){float r=length(gl_PointCoord-.5)*2.;gl_FragColor=vec4(vec3(1.,.93,.66)*a*.55*pow(max(0.,1.-r),1.6),1.);}`}));
  o.frustumCulled=false;o.renderOrder=5;scene.add(o);return o
 })();

 // ---- sonido: viento, agua cercana y pájaros ----
 let pistas=null,trino=2,volumen=1;   // volumen: lo bajan las escenas
 function suena(dt){
  if(!audio||!master||muted)return;
  if(!pistas){
   const pista=(tipo,f,q)=>{const s=audio.createBufferSource(),b=audio.createBiquadFilter(),g=audio.createGain();s.buffer=noise;s.loop=true;s.playbackRate.value=.8;b.type=tipo;b.frequency.value=f;b.Q.value=q;g.gain.value=0;s.connect(b);b.connect(g);g.connect(master);s.start();return {g,b}};
   pistas={viento:pista('lowpass',380,.4),agua:pista('bandpass',950,.6)}
  }
  const cerca=Math.max(0,terreno.dAgua(pos.x,pos.z)),t=audio.currentTime;
  pistas.viento.g.gain.setTargetAtTime((.05+.03*Math.sin(simTime*.31)+.02*Math.sin(simTime*.83))*volumen,t,volumen?.6:.05);
  pistas.viento.b.frequency.setTargetAtTime(380+150*Math.sin(simTime*.24),t,.6);
  pistas.agua.g.gain.setTargetAtTime(.085*Math.max(0,1-cerca/17)**2*volumen,t,volumen?.35:.05);
  trino-=dt;if(volumen<.4)trino=Math.max(trino,.8);if(trino<=0){
   trino=(1.6+Math.random()*5.5)*(1+2.5*paisaje.peso.media);const f=1900+Math.random()*1900,n=2+Math.floor(Math.random()*4),baja=Math.random()<.5,v=.006+Math.random()*.012;
   for(let i=0;i<n;i++)tone(f*(baja?1.25:.86)*(1+i*.02),f*(1+(Math.random()-.5)*.12),.07+Math.random()*.06,v,'sine',i*(.11+Math.random()*.04))
  }
 }
 function actualiza(dt){hora.value=simTime%3600;cielo.position.set(cam.position.x,cam.position.y-grupo.parent.position.y,cam.position.z);polen.material.uniforms.alto.value=canvas.height;polen.material.uniforms.subida.value=-grupo.parent.position.y;suena(dt)}
 return {grupo,SOL,COL,DENSIDAD,hora,actualiza,polen,get volumen(){return volumen},set volumen(v){volumen=v}}
})();

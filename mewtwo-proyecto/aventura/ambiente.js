// Cielo, montañas lejanas, agua, rayos de sol, polen y sonidos del bosque.
const ambiente=(()=>{
 const {azar,ruido,fbm,altura,LADO,N}=terreno,SOL=vec(-.5,.6,-.64).normalize();
 const COL={horizonte:new T.Color(0xeef2e4),cenit:new T.Color(0x4a9fd6),niebla:new T.Color(0xd4dec2)},DENSIDAD=.0115;
 const grupo=new T.Group(),hora={value:0};
 vegetacion.U.haciaSol.value.copy(SOL);

 // ---- cielo ----
 const cielo=mesh(new T.SphereGeometry(330,40,20),new T.ShaderMaterial({side:T.BackSide,depthWrite:false,uniforms:{hora,sol:{value:SOL},horizonte:{value:COL.horizonte},cenit:{value:COL.cenit},niebla:{value:COL.niebla},detalle:{value:terreno.detalle}},
  vertexShader:'varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader:`varying vec3 d;uniform vec3 sol,horizonte,cenit,niebla;uniform float hora;uniform sampler2D detalle;
   void main(){vec3 v=normalize(d);float a=max(dot(v,sol),0.);
    vec3 c=mix(horizonte,cenit,pow(clamp(v.y*1.35,0.,1.),.6));
    c+=vec3(1.,.72,.38)*(pow(a,7.)*.3+pow(a,60.)*.45)+vec3(1.,.95,.8)*smoothstep(.9988,.9994,a)*3.;
    vec2 p=v.xz/(max(v.y,0.)+.22);float n=texture2D(detalle,p*.09+hora*.0006).a*.62+texture2D(detalle,p*.23-hora*.0004).a*.38;
    c=mix(c,mix(vec3(.86,.89,.92),vec3(1.,.95,.84),a),smoothstep(.55,.85,n)*smoothstep(.02,.2,v.y)*.6);
    c=mix(niebla,c,smoothstep(-.03,.09,v.y));
    gl_FragColor=vec4(c,1.);
    #include <colorspace_fragment>
   }`}),grupo);cielo.renderOrder=6;cielo.frustumCulled=false;

 // ---- montañas: tres cordilleras cada vez más claras ----
 for(const [r,alto,col,s] of [[175,30,0x9fbcae,3],[215,46,0xb9cdbf,11],[260,66,0xd2dccb,23]]){
  const p=[],c=[],ix=[],n=220,cima=new T.Color(col);
  for(let i=0;i<=n;i++){
   const a=i/n*TAU,x=Math.cos(a),z=Math.sin(a),k=fbm(x*3.1+s,z*3.1+s*2,3),pico=1-Math.abs(ruido(x*7+s,z*7-s)*2-1),y=alto*(.28+.75*k+.3*pico*k);
   p.push(x*r,-12,z*r,x*r,y*.42,z*r,x*r,y,z*r);for(const q of [COL.niebla,COL.niebla.clone().lerp(cima,.55),cima])c.push(q.r,q.g,q.b);
   if(i<n){const b=i*3;ix.push(b,b+1,b+3,b+1,b+4,b+3,b+1,b+2,b+4,b+2,b+5,b+4)}
  }
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('color',new T.Float32BufferAttribute(c,3));g.setIndex(ix);
  mesh(g,new T.MeshBasicMaterial({vertexColors:true,fog:false,side:T.DoubleSide}),grupo).renderOrder=5
 }

 // ---- agua ----
 const agua=mesh(new T.PlaneGeometry(LADO-2,LADO-2),new T.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{hora,sol:{value:SOL},horizonte:{value:COL.horizonte},cenit:{value:COL.cenit},niebla:{value:COL.niebla},alturas:{value:terreno.alturas},detalle:{value:terreno.detalle}},
  vertexShader:'varying vec3 w;varying vec2 q;void main(){q=vec2(position.x,-position.y);vec4 m=modelMatrix*vec4(position,1.);w=m.xyz;gl_Position=projectionMatrix*viewMatrix*m;}',
  fragmentShader:`varying vec3 w;varying vec2 q;uniform vec3 sol,horizonte,cenit,niebla;uniform float hora;uniform sampler2D alturas,detalle;
   float ola(vec2 p){return texture2D(detalle,p*.085+vec2(hora*.004,-hora*.021)).a+.6*texture2D(detalle,p*.21+vec2(-hora*.013,-hora*.034)).a+.3*texture2D(detalle,p*.55+vec2(hora*.03,-hora*.06)).a;}
   void main(){
    float hondo=-texture2D(alturas,(((q/${LADO.toFixed(1)})+.5)*${N.toFixed(1)}+.5)/${(N+1).toFixed(1)}).r;if(hondo<-.04)discard;
    vec3 v=cameraPosition-w;float dist=length(v);v/=dist;
    float o=ola(q);vec3 n=normalize(vec3((o-ola(q+vec2(.12,0.)))*.75,1.,(o-ola(q+vec2(0.,.12)))*.75)*vec3(1./(1.+dist*.02),1.,1./(1.+dist*.02)));
    vec3 r=reflect(-v,n);float fres=.05+.95*pow(1.-max(dot(v,n),0.),4.);
    vec3 reflejo=mix(vec3(.10,.17,.10),mix(horizonte*vec3(.62,.84,.92),cenit,pow(clamp(r.y,0.,1.),.42))*.95,smoothstep(.1,.46,r.y+(o-.95)*.12));
    vec3 c=mix(vec3(.23,.46,.35),vec3(.015,.135,.155),smoothstep(0.,1.6,hondo));
    c=mix(c,reflejo,clamp(fres,0.,1.))+vec3(1.,.86,.6)*(pow(max(dot(r,sol),0.),240.)*2.6+pow(max(dot(r,sol),0.),22.)*.16);
    float orla=texture2D(detalle,q*.4+vec2(0.,-hora*.05)).a,espuma=smoothstep(.1,.02,hondo+(orla-.5)*.12)*.5+smoothstep(.72,.86,orla)*smoothstep(.45,.1,hondo)*.35;
    c=mix(c,vec3(.93,.97,.93),espuma);
    c=mix(c,niebla,1.-exp(-dist*dist*${(DENSIDAD**2).toFixed(7)}));
    gl_FragColor=vec4(c,smoothstep(-.03,.05,hondo)*max(espuma,mix(.42,.95,max(smoothstep(0.,1.1,hondo),fres))));
    #include <colorspace_fragment>
   }`}),grupo);agua.rotation.x=-PI/2;agua.renderOrder=2;

 // ---- rayos de sol entre los árboles ----
 {
  const p=[],c=[],e=[],ix=[],sitios=[[-3,-9],[4,-13],[-9,-14],[1,-20],[9,-8],[-15,-6],[-22,24],[-30,29],[-38,31],[13,-31],[22,14],[48,-3],[60,-3],[-33,-12],[-12,12],[17,9]];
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
 let pistas=null,trino=2;
 function suena(dt){
  if(!audio||!master||muted)return;
  if(!pistas){
   const pista=(tipo,f,q)=>{const s=audio.createBufferSource(),b=audio.createBiquadFilter(),g=audio.createGain();s.buffer=noise;s.loop=true;s.playbackRate.value=.8;b.type=tipo;b.frequency.value=f;b.Q.value=q;g.gain.value=0;s.connect(b);b.connect(g);g.connect(master);s.start();return {g,b}};
   pistas={viento:pista('lowpass',380,.4),agua:pista('bandpass',950,.6)}
  }
  const cerca=Math.min(terreno.dRio(pos.x,pos.z),Math.max(0,terreno.eLaguna(pos.x,pos.z)-1)*13),t=audio.currentTime;
  pistas.viento.g.gain.setTargetAtTime(.05+.03*Math.sin(simTime*.31)+.02*Math.sin(simTime*.83),t,.6);
  pistas.viento.b.frequency.setTargetAtTime(380+150*Math.sin(simTime*.24),t,.6);
  pistas.agua.g.gain.setTargetAtTime(.085*Math.max(0,1-cerca/17)**2,t,.35);
  trino-=dt;if(trino<=0){
   trino=1.6+Math.random()*5.5;const f=1900+Math.random()*1900,n=2+Math.floor(Math.random()*4),baja=Math.random()<.5,v=.006+Math.random()*.012;
   for(let i=0;i<n;i++)tone(f*(baja?1.25:.86)*(1+i*.02),f*(1+(Math.random()-.5)*.12),.07+Math.random()*.06,v,'sine',i*(.11+Math.random()*.04))
  }
 }
 function actualiza(dt){hora.value=simTime%3600;cielo.position.set(cam.position.x,cam.position.y-grupo.parent.position.y,cam.position.z);polen.material.uniforms.alto.value=canvas.height;polen.material.uniforms.subida.value=-grupo.parent.position.y;suena(dt)}
 return {grupo,SOL,COL,DENSIDAD,actualiza,polen}
})();

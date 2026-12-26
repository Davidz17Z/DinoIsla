// Cielo, montañas lejanas, rayos de sol y polen. Los sonidos están en espacio.js, y las hojas, luciérnagas y pájaros en vida.js.
const ambiente=(()=>{
 const {azar,ruido,fbm,altura}=terreno,SOL=vec(...(MAPA.sol||[-.5,.6,-.64])).normalize();
 const COL={horizonte:new T.Color(0xeef2e4),cenit:new T.Color(0x4a9fd6),niebla:new T.Color(0xbdd3c6)},DENSIDAD=DENTRO?.017:MAPA.niebla||.0076,AMPLIO=MAPA.grande?terreno.LADO/184*.8:1;if(DENTRO){COL.horizonte.set(0x18222a);COL.cenit.set(0x070b0f);COL.niebla.set(0x070a0e)}if(NOCHE){COL.horizonte.set(0x2a4058);COL.cenit.set(0x0a1428);COL.niebla.set(0x1c3046)}   // paisaje.js cambia estos colores según dónde se esté
 const grupo=new T.Group(),hora={value:0};
 vegetacion.U.haciaSol.value.copy(SOL);

 // ---- cielo ----
 const cielo=mesh(new T.SphereGeometry(MAPA.grande?1400:330,40,20),new T.ShaderMaterial({side:T.BackSide,depthWrite:false,uniforms:{hora,sol:{value:SOL},horizonte:{value:COL.horizonte},cenit:{value:COL.cenit},niebla:{value:COL.niebla},detalle:{value:terreno.detalle}},
  vertexShader:'varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader:`varying vec3 d;uniform vec3 sol,horizonte,cenit,niebla;uniform float hora;uniform sampler2D detalle;
   float nube(vec2 p){return texture2D(detalle,p*.05+hora*.0006).a*.6+texture2D(detalle,p*.13-hora*.0004).a*.27+texture2D(detalle,p*.37+hora*.0007).a*.13;}
   void main(){vec3 v=normalize(d);float a=max(dot(v,sol),0.);
    vec3 c=mix(horizonte,cenit,pow(clamp(v.y*1.35,0.,1.),.6));
    ${NOCHE?`{vec3 q=v*58.,i=floor(q),f=fract(q)-.5;float s=fract(sin(dot(i,vec3(12.99,78.23,37.72)))*43758.55),s2=fract(s*91.7);vec3 o=vec3(fract(s*13.1),fract(s*47.3),fract(s*71.9))*.5-.25;float e=smoothstep(.17,.02,length(f-o))*step(.86,s)*(.35+.65*s2)*(.78+.22*sin(hora*(1.+2.*s2)+s*60.));c+=mix(vec3(.62,.76,1.),vec3(1.,.92,.78),step(.8,s2))*e*smoothstep(.02,.3,v.y)*1.1;
     c+=vec3(.16,.24,.38)*(pow(a,9.)*.30+pow(a,90.)*.75);float lu=smoothstep(.99915,.99935,a);vec2 m=(v.xz-sol.xz)*9.;float cr=texture2D(detalle,m+.31).a*.6+texture2D(detalle,m*2.7+.1).b*.4;c=mix(c,vec3(.93,.95,.92)*(.62+.6*cr),lu);}`:'c+=vec3(1.,.72,.38)*(pow(a,7.)*.3+pow(a,60.)*.45)+vec3(1.,.95,.8)*smoothstep(.9988,.9994,a)*3.;'}
    vec2 p=v.xz/(max(v.y,0.)+.22);float n=nube(p);
    if(n>.44&&v.y>.0){float s=nube(p+sol.xz*.16),lu=clamp(.62+(n-s)*2.6+.25*a,0.,1.);c=mix(c,mix(${NOCHE?'vec3(.035,.055,.095),vec3(.15,.20,.29)':'vec3(.60,.70,.80),vec3(1.12,1.08,1.)'},lu),smoothstep(.46,.74,n)*smoothstep(.015,.2,v.y)*.88);}
    c=mix(niebla,c,smoothstep(-.03,.09,v.y));
    gl_FragColor=vec4(c,1.);
    #include <colorspace_fragment>
   }`}),grupo);cielo.visible=!DENTRO;cielo.renderOrder=6;cielo.frustumCulled=false;

 // ---- montañas: tres cordilleras cada vez más claras ----
 for(const [r,alto,col,s] of DENTRO?[]:[[175,30,0x86aba4,3],[215,46,0xa2c0bd,11],[260,66,0xbdd2d0,23]].map(([r,alto,...q])=>[r*AMPLIO,alto*AMPLIO,...q])){
  const p=[],c=[],ix=[],n=220,cima=new T.Color(col);if(NOCHE)cima.multiply(new T.Color(.07,.12,.2));
  for(let i=0;i<=n;i++){
   const a=i/n*TAU,x=Math.cos(a),z=Math.sin(a),k=fbm(x*3.1+s,z*3.1+s*2,3),pico=1-Math.abs(ruido(x*7+s,z*7-s)*2-1),y=alto*(.28+.75*k+.3*pico*k);
   p.push(x*r,-12*AMPLIO,z*r,x*r,y*.42,z*r,x*r,y,z*r);for(const q of [COL.niebla,COL.niebla.clone().lerp(cima,.55),cima])c.push(q.r,q.g,q.b);
   if(i<n){const b=i*3;ix.push(b,b+1,b+3,b+1,b+4,b+3,b+1,b+2,b+4,b+2,b+5,b+4)}
  }
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('color',new T.Float32BufferAttribute(c,3));g.setIndex(ix);
  // bosque y vaguadas pintados sobre la silueta, con el lado del sol más claro
  const m=new T.MeshBasicMaterial({vertexColors:true,fog:false,side:T.DoubleSide});m.onBeforeCompile=q=>{
   q.uniforms.detalle={value:terreno.detalle};q.vertexShader='varying vec3 vL;\n'+q.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvL=position;');
   q.fragmentShader='varying vec3 vL;uniform sampler2D detalle;\n'+q.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
    {float an=atan(vL.z,vL.x)*${(r/60/AMPLIO).toFixed(2)};vec2 u=vec2(an*.45+vL.y*${(.006/AMPLIO).toFixed(5)},vL.y*${(.0075/AMPLIO).toFixed(5)});float a=texture2D(detalle,u*.9).a*.8+texture2D(detalle,u*vec2(2.7,1.9)).a*.2,b=texture2D(detalle,(u+vec2(.035,-.02))*.9).a*.8+texture2D(detalle,(u+vec2(.035,-.02))*vec2(2.7,1.9)).a*.2,f=texture2D(detalle,vec2(an*3.,vL.y*.05)).r;
     float alto=smoothstep(-2.,${(alto*.8).toFixed(1)},vL.y);diffuseColor.rgb*=1.+alto*(${(1.15*(1-r/420/AMPLIO)).toFixed(2)}*(a-b)*smoothstep(0.,.3,alto)+${(.1*(1-r/330/AMPLIO)).toFixed(2)}*(f-.5));}`)};m.customProgramCacheKey=()=>'sierra'+r;
  mesh(g,m,grupo).renderOrder=5
 }

 // ---- rayos de sol: salen donde hay un claro entre las copas; se apagan cuando pasa una nube y se ven más mirando hacia el sol ----
 if(!DENTRO){
  const p=[],c=[],e=[],ix=[],sitios=(MAPA.rayos||[]).map(q=>[...q]);let sem=11;const az=()=>(sem=(sem*16807)%2147483647)/2147483647;
  const total=sitios.length+(mobile?14:34)*(MAPA.grande?3:1),[ax,bx,az_,bz]=MAPA.area||[-90,90,-73,73];for(let i=0;i<4000&&sitios.length<total;i++){
   const x=ax+az()*(bx-ax),z=az_+az()*(bz-az_),y=altura(x,z)+1,k=luz.cielo(x,z,y),a=luz.cielo(x+SOL.x*6,z+SOL.z*6,y+3),b=luz.cielo(x+4,z-3,y);
   if(k>.5&&k<.86&&(a<.6||b<.55)&&terreno.dCamino(x,z)<13&&!sitios.some(q=>Math.hypot(q[0]-x,q[1]-z)<6))sitios.push([x,z])
  }
  sitios.forEach(([x,z],i)=>{const h=altura(x,z)-.4,k=p.length/3,an=.5+az()*1.15,l=11+az()*6;for(const [a,b] of [[-1,0],[1,0],[1,1],[-1,1]]){p.push(x+SOL.x*l*b,h+SOL.y*l*b,z+SOL.z*l*b);c.push(a,b,i*.7);e.push(an*(1-.35*b),x,z,h)}ix.push(k,k+1,k+2,k,k+2,k+3)});
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('c',new T.Float32BufferAttribute(c,3));g.setAttribute('ancho',new T.Float32BufferAttribute(e,4));g.setIndex(ix);
  const o=mesh(g,new T.ShaderMaterial({transparent:true,depthWrite:false,side:T.DoubleSide,blending:T.AdditiveBlending,uniforms:{hora,sol:{value:SOL},luzManchas:luz.L.luzManchas,luzHora:luz.L.luzHora,luzNubes:luz.L.luzNubes},
   vertexShader:`attribute vec3 c;attribute vec4 ancho;uniform vec3 sol;uniform sampler2D luzManchas;uniform float luzHora,luzNubes;varying vec3 k;varying float d;varying float s;${luz.NUBES}
    void main(){k=c;vec3 w=(modelMatrix*vec4(position,1.)).xyz,v=w-cameraPosition;d=length(v);s=max(0.,(solNube(ancho.yz,ancho.w)-.3)/.7)*(.42+1.05*pow(max(0.,dot(v/d,sol)),2.));w+=normalize(cross(sol,-v))*c.x*ancho.x;gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);}`,
   fragmentShader:`varying vec3 k;varying float d;varying float s;uniform float hora;void main(){float a=pow(max(0.,1.-k.x*k.x),1.5)*smoothstep(0.,.22,k.y)*smoothstep(1.,.45,k.y)*(.7+.3*sin(hora*.35+k.z*5.));a*=.55+.3*sin(k.x*7.+k.z*9.+hora*.2)+.15*sin(k.x*17.-k.z*5.-hora*.13);gl_FragColor=vec4(${NOCHE?'vec3(.30,.44,.66)':'vec3(1.,.86,.58)'}*a*s*.46*smoothstep(1.5,6.,d)*smoothstep(48.,24.,d),1.);}`}),grupo);
  o.frustumCulled=false;o.renderOrder=4
 }
 // ---- polen: puntos que flotan alrededor de la cámara ----
 const polen=(()=>{
  const n=mobile?90:200,p=new Float32Array(n*3);for(let i=0;i<p.length;i++)p[i]=azar();
  const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(p,3));
  const o=new T.Points(g,new T.ShaderMaterial({transparent:true,depthWrite:false,blending:T.AdditiveBlending,uniforms:{hora,alto:{value:500},subida:{value:0}},
   vertexShader:`uniform float hora,alto,subida;varying float a;const vec3 B=vec3(15.,5.,15.);void main(){vec3 o=position*B+vec3(sin(hora*.21+position.y*40.)*.8+hora*.09,sin(hora*.33+position.x*50.)*.5-subida,cos(hora*.17+position.z*40.)*.8);vec3 w=mod(o-cameraPosition+.5*B,B)-.5*B+cameraPosition;vec4 v=viewMatrix*vec4(w,1.);float d=-v.z;a=smoothstep(.5,1.6,d)*smoothstep(7.4,4.5,d)*(.5+.5*sin(hora*1.4+position.x*60.));gl_PointSize=alto*.017/max(d,.3)*(.6+position.z);gl_Position=projectionMatrix*v;}`,
   fragmentShader:`varying float a;void main(){float r=length(gl_PointCoord-.5)*2.;gl_FragColor=vec4(vec3(1.,.93,.66)*a*.55*pow(max(0.,1.-r),1.6),1.);}`}));
  o.frustumCulled=false;o.renderOrder=5;o.visible=!DENTRO&&!NOCHE;scene.add(o);return o
 })();

 let volumen=1;   // el del sonido del lugar (espacio.js): lo bajan las escenas
 function actualiza(dt){hora.value=simTime%3600;cielo.position.set(cam.position.x,cam.position.y-grupo.parent.position.y,cam.position.z);polen.material.uniforms.alto.value=canvas.height;polen.material.uniforms.subida.value=-grupo.parent.position.y}
 return {grupo,SOL,COL,DENSIDAD,hora,actualiza,polen,get volumen(){return volumen},set volumen(v){volumen=v}}
})();

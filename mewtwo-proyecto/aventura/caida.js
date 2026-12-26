// La escena del principio: algo cae del espacio, cruza el cielo y se estrella en el bosque; Astreo despierta en el cráter.
// Doce planos, unos 63 segundos. Las distancias del bosque van en metros del mapa; las del espacio, en unidades con el planeta de radio 100.
const caida=(()=>{
 const C=terreno.CRATER,FONDO=terreno.altura(C.x,C.z),CENTRO=vec(C.x,FONDO,C.z),Q=MAPA.caida,BAJA=vec(...Q.baja).normalize(),SUBE_=BAJA.clone().negate(),CARA=Q.cara,R=100;
 const {toma,velo}=cine,hora={value:0},ruido={value:terreno.detalle},suave=(t,a,b)=>smooth(clamp((t-a)/(b-a))),pon=(v,x,y,z)=>v.set(x,y,z),v1=vec(),v2=vec(),v3=vec();
 const alza=(x,z,h)=>Math.max(terreno.altura(x,z),0)+h;

 const FBM=`float hh(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
  float nn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*f*(f*(f*6.-15.)+10.);return mix(mix(hh(i),hh(i+vec2(1,0)),f.x),mix(hh(i+vec2(0,1)),hh(i+vec2(1,1)),f.x),f.y);}
  float fb(vec2 p){float s=0.,a=.5;for(int i=0;i<9;i++){s+=a*nn(p);a*=.52;p=mat2(1.6,1.2,-1.2,1.6)*p+3.7;}return s;}`;
 // ---- lo que cae: una luz azul con cola. «calor» la enciende de naranja al entrar en la atmósfera ----
 const tira=()=>{const g=new T.PlaneGeometry(1,2,24,1);g.translate(.5,0,0);return g};
 const TIRA=`uniform vec3 cabeza,atras;uniform float largo,ancho;varying vec2 k;
  void main(){float s=position.x*(largo+ancho)-ancho;vec3 p=(modelMatrix*vec4(cabeza,1.)).xyz+atras*s;vec3 l=cross(atras,cameraPosition-p);l/=max(length(l),1e-4);k=vec2(s/ancho,position.y);gl_Position=projectionMatrix*viewMatrix*vec4(p+l*position.y*ancho,1.);}`;
 function creaCometa(){
  const U={cabeza:{value:vec()},atras:{value:vec(0,1,0)},largo:{value:6},ancho:{value:1},calor:{value:0},brillo:{value:1},hora,ruido};
  const m=new T.Mesh(tira(),new T.ShaderMaterial({uniforms:U,transparent:true,depthWrite:false,blending:T.CustomBlending,blendSrc:T.OneFactor,blendDst:T.OneMinusSrcAlphaFactor,side:T.DoubleSide,vertexShader:TIRA,
   fragmentShader:`varying vec2 k;uniform float largo,ancho,calor,brillo,hora;uniform sampler2D ruido;
    void main(){float s=k.x,y=k.y,S=largo/ancho,q=clamp(s/S,0.,1.),r=length(k);
     float n=texture2D(ruido,vec2(s*.045-hora*1.3,y*.16+.3)).a*.6+texture2D(ruido,vec2(s*.13-hora*2.6,y*.42+hora*.1)).r*.4;
     float an=mix(.055,.42,sqrt(q))*(.35+1.3*n)*mix(.7,1.25,calor),c=exp(-pow(y/an,2.)*1.5)*smoothstep(-.12,.12,s)*pow(1.-q,1.5);
     float fino=exp(-pow(y/(.035+.05*q),2.))*step(0.,s)*pow(1.-q,3.);
     float proa=exp(-pow((length(vec2(s*.8-.06,y))-.21)/.05,2.))*smoothstep(.22,-.1,s)*calor;
     vec3 azul=vec3(.22,.5,1.),fuego=mix(vec3(1.,.2,.02),vec3(1.,.74,.3),c*c);
     vec3 col=mix(azul*mix(1.,1.7,c),fuego*1.5,calor*smoothstep(0.,.1,q+.06*calor))*c*(.45+1.1*n);
     col+=fino*mix(vec3(.6,.8,1.),vec3(1.,.8,.55),calor)*.9+proa*vec3(1.,.55,.22)*1.6;
     col+=exp(-r*r*110.)*vec3(1.)*2.+exp(-r*6.5)*mix(azul,mix(azul,vec3(1.,.5,.2),.55),calor)*.95;
     float bor=smoothstep(1.,.75,abs(y));gl_FragColor=vec4(col*brillo*bor,clamp(c*(1.6+n)*calor,0.,1.)*bor);
    }`}));
  m.frustumCulled=false;m.renderOrder=20;
  // destello: el núcleo y sus rayos finos, siempre de cara
  const d=new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({uniforms:{cabeza:U.cabeza,talla:{value:1},brillo:U.brillo,calor:U.calor,hora},transparent:true,depthWrite:false,blending:T.AdditiveBlending,
   vertexShader:'uniform vec3 cabeza;uniform float talla;varying vec2 k;void main(){k=position.xy;vec4 v=viewMatrix*modelMatrix*vec4(cabeza,1.);v.xy+=position.xy*talla;gl_Position=projectionMatrix*v;}',
   fragmentShader:`varying vec2 k;uniform float brillo,calor,hora;void main(){float r=length(k),late=.9+.1*sin(hora*23.)*sin(hora*9.);vec2 a=abs(k);
    float rayos=exp(-a.y*70.)*exp(-a.x*4.5)+exp(-a.x*70.)*exp(-a.y*7.);vec2 g=abs(mat2(.707,.707,-.707,.707)*k);rayos+=.35*(exp(-g.y*80.)*exp(-g.x*11.)+exp(-g.x*80.)*exp(-g.y*11.));
    vec3 c=exp(-r*r*260.)*vec3(1.4)+exp(-r*8.)*mix(vec3(.25,.52,1.),vec3(1.,.55,.28),calor*.7)*.6+rayos*mix(vec3(.55,.75,1.),vec3(1.,.8,.6),calor)*.8;
    gl_FragColor=vec4(c*brillo*late*smoothstep(1.,.6,r),1.);
   }`}));d.frustumCulled=false;d.renderOrder=21;
  const g=new T.Group();g.add(m,d);return {g,U,talla:d.material.uniforms.talla,destello:d}
 }
 // Estela de humo que queda en el cielo
 function creaEstela(){
  const U={cabeza:{value:vec()},atras:{value:SUBE_.clone()},largo:{value:10},ancho:{value:2},opaca:{value:0},edad:{value:0},hora,ruido};
  const m=new T.Mesh(tira(),new T.ShaderMaterial({uniforms:U,transparent:true,depthWrite:false,side:T.DoubleSide,vertexShader:TIRA,
   fragmentShader:`varying vec2 k;uniform float largo,ancho,opaca,edad;uniform sampler2D ruido;void main(){float m=k.x*ancho,q=clamp(m/largo,0.,1.),y=k.y;
    float n=texture2D(ruido,vec2(m*.011,y*.13+edad*.004)).a,f=texture2D(ruido,vec2(m*.035+.3,y*.3-edad*.007)).a;y+=(n-.5)*(.35+min(edad*.05,.7));
    float a=exp(-y*y*(9.-min(edad*.25,5.)))*(.45+1.1*f)*smoothstep(0.,.03,q)*smoothstep(1.,.55,q)*opaca;
    vec3 c=mix(vec3(.62,.66,.74),vec3(1.,.95,.86),clamp(.5+k.y*.8+(f-.5),0.,1.));c=mix(c,vec3(1.,.6,.3),exp(-m*.05)*exp(-edad*1.2));gl_FragColor=vec4(c,clamp(a,0.,.9));
    #include <colorspace_fragment>
   }`}));m.frustumCulled=false;m.renderOrder=7;return {m,U}
 }
 // ---- nubes de partículas en una sola llamada: humo, tierra, ascuas ----
 // cada una: lugar, velocidad, [nace, vive, talla al nacer, talla al morir], color
 function creaNube(lista,{suma=false,bucle=false,frena=1.6,cae=0,viento=[0,0,0]}={}){
  const g=new T.BufferGeometry(),a=(n,k,f)=>g.setAttribute(n,new T.Float32BufferAttribute(lista.flatMap(f),k));a('position',3,q=>q.p);a('vel',3,q=>q.v);a('datos',4,q=>q.d);a('tono',4,q=>q.c);a('azar',1,()=>[Math.random()]);
  const U={t:{value:0},alto:{value:500},opaca:{value:1},ruido};
  const m=new T.Points(g,new T.ShaderMaterial({uniforms:U,transparent:true,depthWrite:false,blending:suma?T.AdditiveBlending:T.NormalBlending,
   vertexShader:`attribute vec3 vel;attribute vec4 datos,tono;attribute float azar;uniform float t,alto;varying vec4 c;varying float z;
    void main(){float e=t-datos.x;${bucle?'e=e<0.?-1.:mod(e,datos.y);':''}float u=e/datos.y;c=tono;z=azar;vec3 p=position+vel*(1.-exp(-${frena.toFixed(2)}*e))/${frena.toFixed(2)}+vec3(${viento.map(x=>x.toFixed(2)).join()})*e*e*.5;p.y-=${cae.toFixed(2)}*e*e*.5;
     vec4 v=modelViewMatrix*vec4(p,1.);c.a*=smoothstep(0.,.08,u)*pow(max(0.,1.-u),1.2)*smoothstep(.15,.9,-v.z);gl_Position=projectionMatrix*v;gl_PointSize=min(1000.,mix(datos.z,datos.w,sqrt(clamp(u,0.,1.)))*alto*projectionMatrix[1][1]*.5/max(.1,-v.z));if(u<0.||u>1.)gl_Position=vec4(2.,2.,2.,0.);}`,
   fragmentShader:suma?`varying vec4 c;void main(){float r=length(gl_PointCoord-.5)*2.;gl_FragColor=vec4(c.rgb*c.a*(exp(-r*r*5.)-.007),1.);
    }`:`varying vec4 c;varying float z;uniform sampler2D ruido;uniform float opaca;void main(){vec2 q=gl_PointCoord-.5;float r=length(q)*2.,g=z*6.28;q=mat2(cos(g),sin(g),-sin(g),cos(g))*q;float n=texture2D(ruido,q*.42+z*7.).a,a=smoothstep(1.,.15,r+(n-.5)*1.1)*smoothstep(1.,.7,r)*c.a*opaca;if(a<.004)discard;gl_FragColor=vec4(c.rgb*(.72+.5*n-.16*(gl_PointCoord.y-.5)),a);
    #include <colorspace_fragment>
    }`}));
  m.frustumCulled=false;m.renderOrder=suma?12:11;m.visible=false;return {m,U}
 }
 const az=(a=0,b=1)=>a+(b-a)*Math.random(),dir=(a,r,y)=>[Math.cos(a)*r,y,Math.sin(a)*r];

 // ---- en el bosque: siempre están los terrones del borde; lo demás solo durante la escena ----
 const F=new T.Group();bosque.grupo.add(F);F.visible=!DENTRO;
 {
  const g=vegetacion.piedra(2,11.3,1,.72,.9);
  const n=mobile?34:60,o=new T.InstancedMesh(g,terreno.viste(new T.MeshLambertMaterial({color:0xffffff}),3,.45),n),P=new T.Object3D(),col=new T.Color();
  for(let i=0;i<n;i++){const a=i*2.39996,q=((i*.618)%1),d=2.15+2.1*q*q+.3*Math.sin(i*7),e=(.035+.13*((i*.377)%1)**2.2)*(1.15-.3*q),x=C.x+Math.cos(a)*d,z=C.z+Math.sin(a)*d;P.position.set(x,terreno.altura(x,z)+e*.22,z);P.rotation.set(i,i*2.1,i*.7);P.scale.setScalar(e);P.updateMatrix();o.setMatrixAt(i,P.matrix);o.setColorAt(i,col.set(i%3?0x5a4736:0x6f6a60).multiplyScalar(.75+.5*((i*.29)%1)))}
  o.castShadow=o.receiveShadow=true;o.computeBoundingSphere();F.add(o)
 }
 // Grietas de luz azul en el fondo, que se van apagando
 const brasas=(()=>{
  // los mismos triángulos que el suelo, para que encajen exactos
  const {LADO,PASO}=terreno,p=[],ix=[],k=[],i0=Math.floor((C.x-3.1+LADO/2)/PASO),j0=Math.floor((C.z-3.1+LADO/2)/PASO),n=Math.ceil(6.2/PASO)+1;
  for(let j=0;j<=n;j++)for(let i=0;i<=n;i++){const x=(i0+i)*PASO-LADO/2,z=(j0+j)*PASO-LADO/2;p.push(x,terreno.altura(x,z)+.012,z);k.push(x-C.x,z-C.z);if(i<n&&j<n){const a=j*(n+1)+i,c=a+n+1;ix.push(a,c,a+1,a+1,c,c+1)}}
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('uv',new T.Float32BufferAttribute(k,2));g.setIndex(ix);
  const U={fuerza:{value:0},hora,ruido},m=new T.Mesh(g,new T.ShaderMaterial({uniforms:U,transparent:true,depthWrite:false,side:T.DoubleSide,blending:T.AdditiveBlending,polygonOffset:true,polygonOffsetFactor:-4,
   vertexShader:'varying vec2 k;void main(){k=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
   fragmentShader:`varying vec2 k;uniform float fuerza,hora;${FBM}
    float gr(vec2 k){return nn(k*1.15+30.+1.1*vec2(nn(k*2.1),nn(k*2.1+9.)))-.5;}float gf(vec2 k){return nn(k*2.6+70.+.8*vec2(nn(k*4.),nn(k*4.+5.)))-.5;}
    void main(){float r=length(k),n=gr(k),m=gf(k);const vec2 e=vec2(.03,0.);float a=abs(n)*.03/(length(vec2(gr(k+e.xy)-n,gr(k+e.yx)-n))+.003),b=abs(m)*.03/(length(vec2(gf(k+e.xy)-m,gf(k+e.yx)-m))+.004),w=.028+.05*exp(-r*1.1),g=smoothstep(w,0.,a)+.5*exp(-a*13.)+.55*smoothstep(w*.5,0.,b)*smoothstep(2.1,.6,r);
    float late=.75+.25*sin(hora*1.7-r*2.);g*=smoothstep(2.7,.7,r)*smoothstep(.12,.55,nn(k*1.25+55.))*.85;gl_FragColor=vec4((vec3(.10,.30,.95)*g*.9+vec3(.55,.75,1.)*g*g*g*.55+vec3(.015,.045,.13)*exp(-r*r*.5))*fuerza*late,1.);
   }`}));m.renderOrder=3;m.visible=false;F.add(m);return {m,U}
 })();
 let fuera=null,B=null,impacto=-1,resto=0,humoT=0;
 const hemi=scene.children.find(o=>o.isHemisphereLight),luzBase={i:hemi.intensity,c:hemi.color.clone(),k:keyLight.intensity},FRIO=new T.Color(0x86b4ff),CALIDO=new T.Color(0xffa866);
 const relampago=(k,color)=>{hemi.intensity=luzBase.i*(1+k);hemi.color.copy(luzBase.c).lerp(color,clamp(k*.5))};

 function montaBosque(){
  if(B)return;
  B={cometa:creaCometa(),estela:creaEstela()};
  // el golpe: columna de tierra, corona a ras de suelo y terrones que vuelan
  const n=mobile?.6:1,tierra=[],s=[C.x,FONDO+.1,C.z],q=(k,f)=>{for(let i=0;i<k*n;i++)tierra.push(f(i))};
  q(95,()=>({p:s,v:dir(az(0,TAU),az(.4,7),az(7,34)),d:[az(0,.12),az(1.8,3.6),az(.7,1.5),az(3,6.5)],c:[.25,.19,.135,az(.6,.95)]}));
  q(130,i=>({p:s,v:dir(i/95*TAU+az(0,.2),az(10,34),az(.8,6)),d:[az(0,.1),az(1.6,3.2),az(.8,1.5),az(3.4,6.5)],c:[.46,.385,.29,az(.5,.9)]}));
  const golpe=creaNube(tierra,{frena:1.9,cae:.6}),bolas=creaNube(Array.from({length:120*n|0},()=>({p:s,v:dir(az(0,TAU),az(3,17),az(6,20)),d:[0,az(1.4,2.6),az(.05,.24),az(.04,.12)],c:[.12,.09,.06,1]})),{frena:.25,cae:9.8});
  const chispa=creaNube(Array.from({length:150*n|0},(_,i)=>({p:s,v:dir(az(0,TAU),az(2,16),az(3,20)),d:[0,az(.6,2),az(.07,.18),.02],c:i%4?[.25,.55,1.7,1]:[1.6,.62,.2,1]})),{suma:true,frena:.7,cae:6});
  // después: humo que sale del fondo y ascuas azules que suben
  const humo=creaNube(Array.from({length:mobile?20:34},(_,i)=>{const a=az(0,TAU),r=az(.5,2.5);return {p:[C.x+Math.cos(a)*r,terreno.altura(C.x+Math.cos(a)*r,C.z+Math.sin(a)*r)+.05,C.z+Math.sin(a)*r],v:dir(az(0,TAU),.12,az(.35,.75)),d:[-i*.31,az(5,9),az(.25,.5),az(1.3,2.4)],c:[.63,.64,.66,az(.1,.24)]}}),{bucle:true,frena:.12,viento:[.03,0,.02]});
  const ascuas=creaNube(Array.from({length:mobile?36:64},(_,i)=>{const a=az(0,TAU),r=az(.2,2.7);return {p:[C.x+Math.cos(a)*r,terreno.altura(C.x+Math.cos(a)*r,C.z+Math.sin(a)*r)+.03,C.z+Math.sin(a)*r],v:dir(az(0,TAU),az(.02,.14),az(.12,.42)),d:[-i*.2,az(3,7),az(.025,.06),.012],c:[.35,.75,1.9,az(.6,1)]}}),{suma:true,bucle:true,frena:.1});
  Object.assign(B,{golpe,bolas,chispa,humo,ascuas});F.add(B.cometa.g,B.estela.m,...[golpe,bolas,chispa,humo,ascuas].map(o=>o.m));B.cometa.g.visible=false
 }
 // El meteoro a «d» metros del cráter
 function vuela(d,talla){const u=B.cometa.U;B.cometa.g.visible=d>0;u.cabeza.value.copy(CENTRO).addScaledVector(SUBE_,Math.max(d,0));u.atras.value.copy(SUBE_);u.calor.value=.8;u.largo.value=talla*16;u.ancho.value=talla;u.brillo.value=1.25;B.cometa.talla.value=talla*2.6;
  const e=B.estela.U;B.estela.m.visible=true;e.atras.value.copy(SUBE_);e.cabeza.value.copy(CENTRO).addScaledVector(SUBE_,Math.max(d,0)+talla*3);e.largo.value=260;e.ancho.value=5.5;e.opaca.value=.85}

 function fogonazo(t,k=1){const g=B.cometa;g.g.visible=t<.9;const e=Math.exp(-t*3.2);g.U.cabeza.value.copy(CENTRO).setY(FONDO+1.4);g.U.brillo.value=1.6*e*k;g.U.ancho.value=.01;g.U.largo.value=.02;g.U.calor.value=.25;g.talla.value=26*(1-.6*Math.exp(-t*16))}
 const engorda=k=>{for(const o of [B.golpe,B.bolas,B.chispa]){o.gordo=k;o.m.scale.setScalar(k);o.m.position.copy(CENTRO).multiplyScalar(1-k)}};   // de lejos se exagera, como en el cine
 // Todo lo que sigue vivo en el cráter cuando la escena ya ha acabado: humo, ascuas y estela, un par de minutos
 const VIVE=95,dibuja=santuario.actualiza;
 santuario.actualiza=dt=>{
  dibuja(dt);if(!B&&!cine.activa)return;hora.value=(hora.value+dt)%600;if(!B)return;
  const alto=canvas.height;for(const o of [B.golpe,B.bolas,B.chispa,B.humo,B.ascuas])o.U.alto.value=alto*(o.gordo||1);
  if(impacto>=0){impacto+=dt;for(const o of [B.golpe,B.bolas,B.chispa]){o.U.t.value=impacto;o.m.visible=impacto<4}}
  B.estela.U.edad.value+=dt;
  if(humoT>0){humoT+=dt;B.humo.U.t.value=B.ascuas.U.t.value=humoT+20;B.humo.m.visible=B.ascuas.m.visible=true}
  if(cine.activa)return;
  resto+=dt;const k=clamp(1-(resto-20)/(VIVE-20)),lejos=Math.hypot(pos.x-C.x,pos.z-C.z);B.humo.U.opaca.value=k;B.ascuas.m.visible=resto<45;B.estela.U.opaca.value=.95*k*k;brasas.U.fuerza.value=.9*clamp(1-resto/50);
  if(resto>VIVE||lejos>150)quitaBosque()
 };
 function quitaBosque(){if(!B)return;for(const o of [B.cometa.g,B.estela.m,...[B.golpe,B.bolas,B.chispa,B.humo,B.ascuas].map(o=>o.m)]){F.remove(o);o.traverse(q=>{q.geometry?.dispose();q.material?.dispose()})}B=null;brasas.m.visible=false;humoT=0;impacto=-1}

 // ================= el espacio =================
 // El planeta, su aire y las estrellas salen de una sola pasada: para cada punto de la pantalla se calcula con qué choca la mirada
 const SOL_E=vec(-.42,.3,-.86).normalize();
 const PASADA='varying vec2 k;void main(){k=position.xy;gl_Position=vec4(position.xy,1.,1.);}';
 function montaFuera(){
  if(fuera)return;
  const E=new T.Scene(),plano=new T.PlaneGeometry(2,2),n=mobile?1536:2048,rt=new T.WebGLRenderTarget(n,n,{generateMipmaps:true,minFilter:T.LinearMipMapLinearFilter,magFilter:T.LinearFilter});rt.texture.anisotropy=Math.min(8,renderer.capabilities.getMaxAnisotropy());
  // mapa del planeta visto desde arriba, pintado una vez: r altura, g nubes, b humedad, a detalle
  {const s=new T.Scene(),m=new T.Mesh(plano,new T.ShaderMaterial({depthTest:false,vertexShader:PASADA,fragmentShader:`varying vec2 k;${FBM}
   void main(){vec2 p=k*3.1+vec2(4.1,7.7),w=vec2(fb(p*1.3+2.),fb(p*1.3+9.));float h=fb(p+w*1.5);
    vec2 c=k*4.2+vec2(1.3,5.2),g=vec2(fb(c),fb(c+vec2(5.2,1.3))),g2=vec2(fb(c+3.*g+1.7),fb(c+3.*g+vec2(8.3,2.8)));float nube=fb(c*1.15+2.6*g2);
    gl_FragColor=vec4(h,nube,fb(p*2.+20.),fb(k*40.));}`}));m.frustumCulled=false;s.add(m);const o=renderer.getRenderTarget();renderer.setRenderTarget(rt);renderer.render(s,new T.Camera());renderer.setRenderTarget(o);m.material.dispose()}
  const U={mapa:{value:rt.texture},ojo:{value:vec()},alto:{value:10},inv:{value:new T.Matrix4()},sol:{value:SOL_E},ruido,hora,aire:{value:1}};
  const fondo=new T.Mesh(plano,new T.ShaderMaterial({uniforms:U,depthTest:false,depthWrite:false,vertexShader:PASADA,fragmentShader:`varying vec2 k;uniform sampler2D mapa,ruido;uniform vec3 ojo,sol;uniform float alto,hora;uniform mat4 inv;const float R=100.;
   vec3 aireDe(float h,float l){float dia=smoothstep(-.16,.22,l),ocaso=exp(-pow((l+.02)/.13,2.));vec3 c=vec3(.16,.42,1.)*exp(-h*.62)*dia*1.15+vec3(.5,.78,1.)*exp(-h*2.1)*dia*.8;return c+vec3(1.,.36,.08)*exp(-h*1.5)*ocaso*1.1+vec3(1.,.75,.4)*exp(-h*4.)*ocaso*.9;}
   void main(){vec4 q=inv*vec4(k,1.,1.);vec3 d=normalize(q.xyz/q.w);float b=dot(ojo,d),c=alto*(2.*R+alto),D=b*b-c;vec3 col;float a=dot(d,sol);
    if(D>0.&&b<0.){vec3 n=(ojo+d*(-b-sqrt(D)))/R;float l=dot(n,sol),mira=max(dot(n,-d),0.);vec2 u=n.xz*.5+.5;vec4 m=texture2D(mapa,u),f=texture2D(ruido,n.xz*9.),f2=texture2D(ruido,n.xz*31.);
     float dia=smoothstep(-.07,.24,l),h=m.r+(f.a-.5)*.03,mar=smoothstep(.535,.52,h);
     vec3 tierra=mix(vec3(.05,.10,.028),vec3(.19,.155,.075),smoothstep(.42,.62,m.b+(f.r-.5)*.12));tierra=mix(tierra,vec3(.2,.18,.15),smoothstep(.6,.68,h));tierra=mix(tierra,vec3(.75),smoothstep(.69,.73,h));tierra*=.75+.6*f2.r;
     vec3 agua=mix(vec3(.004,.016,.05),vec3(.012,.07,.1),smoothstep(.44,.53,h));float br=pow(max(dot(reflect(d,n),sol),0.),36.);agua+=vec3(1.,.72,.42)*br*.7*dia;
     vec3 s=mix(tierra,agua,mar)*dia*2.1;
     vec4 f3=texture2D(ruido,n.xz*104.),f4=texture2D(ruido,n.xz*330.);float cer=exp(-alto*.16),nu=m.g+(f.a-.5)*(.05+.1*cer)+(f2.a-.5)*(.035+.1*cer)+cer*((f3.a-.5)*.1+(f4.a-.5)*.045),som=texture2D(mapa,u-sol.xz*.0045).g,cu=smoothstep(.52,.72,nu),sc=smoothstep(.53,.73,som);s*=1.-.6*sc;
     float rel=clamp((nu-texture2D(mapa,u-sol.xz*.0016).g)*4.5+.72+cer*((f2.a-.5)*.7+(f3.a-.5)*.6),.25,1.25);vec3 luz=mix(vec3(1.,.42,.17),vec3(1.,.95,.88),smoothstep(-.02,.24,l));s=mix(s,luz*rel*dia*1.02+vec3(.008,.012,.03),cu*.94);
     float bruma=clamp(.13/(mira+.045),0.,1.);s=mix(s,aireDe(.0,l)*.62,bruma*.85);col=s;
    }else{float h;vec3 p;if(b<0.){p=ojo-d*b;h=length(p)-R;}else{p=ojo;h=alto;}float l=dot(p,sol)/length(p);vec3 v=aireDe(max(h,0.),l);
     float gal=dot(d,normalize(vec3(.35,.75,.55)));vec3 w=d*d;w/=w.x+w.y+w.z;float g1=0.,g2=0.;g1=texture2D(ruido,d.xy*.5).a*w.z+texture2D(ruido,d.yz*.5).a*w.x+texture2D(ruido,d.zx*.5).a*w.y;g2=texture2D(ruido,d.xy*1.7).a*w.z+texture2D(ruido,d.yz*1.7).a*w.x+texture2D(ruido,d.zx*1.7).a*w.y;float mw=exp(-gal*gal*20.)*(.25+g1)*(.3+.7*smoothstep(.68,.34,g2+.1*exp(-gal*gal*260.)));
     vec3 e=vec3(.0025,.0035,.008)+mix(vec3(.05,.055,.1),vec3(.12,.085,.08),g1)*mw*.17;col=e*exp(-dot(v,vec3(1.4)))+v;
     col+=(vec3(1.,.96,.88)*smoothstep(.99972,.99985,a)*9.+vec3(1.,.8,.55)*(pow(max(a,0.),900.)*.9+pow(max(a,0.),90.)*.22));}
    col=1.-exp(-col*1.25);col+=(fract(sin(dot(gl_FragCoord.xy,vec2(12.9,78.2)))*43758.5)-.5)/200.;gl_FragColor=vec4(col,1.);
    #include <colorspace_fragment>
   }`}));fondo.frustumCulled=false;fondo.renderOrder=0;E.add(fondo);
  // estrellas: puntos nítidos de distinto brillo y color; el planeta las tapa
  const ne=mobile?1700:3200,p=[],c=[];for(let i=0;i<ne;i++){v1.set(az(-1,1),az(-1,1),az(-1,1)).normalize();if(i%3===0)v1.addScaledVector(v2.set(.35,.75,.55).normalize(),-v1.dot(v2)*az(.6,1)).normalize();p.push(v1.x,v1.y,v1.z);const m=Math.random()**6,t=Math.random();c.push(lerp(.75,1.,t),lerp(.82,.94,t),lerp(1.15,.75,t),.16+1.1*m)}
  const ge=new T.BufferGeometry();ge.setAttribute('position',new T.Float32BufferAttribute(p,3));ge.setAttribute('tono',new T.Float32BufferAttribute(c,4));
  const UE={ojo:U.ojo,alto:U.alto,px:{value:1},hora,tapa:{value:0}},est=new T.Points(ge,new T.ShaderMaterial({uniforms:UE,transparent:true,depthTest:false,depthWrite:false,blending:T.AdditiveBlending,
   vertexShader:`attribute vec4 tono;uniform vec3 ojo;uniform float alto,px,hora,tapa;varying vec4 c;void main(){c=tono;vec3 d=position;float b=dot(ojo,d),D=b*b-alto*(200.+alto),h=b<0.?length(ojo-d*b)-100.:alto;c.a*=(1.-tapa)*(.86+.14*sin(hora*3.+position.x*90.));if(b<0.)c.a*=smoothstep(0.,3.2,h);gl_Position=projectionMatrix*viewMatrix*vec4(cameraPosition+d*500.,1.);gl_PointSize=px*(1.5+2.2*min(tono.a,1.));if(D>0.&&b<0.)gl_Position=vec4(2.,2.,2.,0.);}`,
   fragmentShader:`varying vec4 c;void main(){float r=length(gl_PointCoord-.5)*2.;gl_FragColor=vec4(c.rgb*c.a*exp(-r*r*3.2)*1.5,1.);
   }`}));est.frustumCulled=false;est.renderOrder=1;E.add(est);
  const com=creaCometa();E.add(com.g);
  const chispas=creaNube(Array.from({length:mobile?50:90},(_,i)=>({p:[az(-.03,.03),az(-.03,.03),az(-.03,.03)],v:[az(-.35,.35),az(-.35,.35),0],d:[-i*.021,az(.35,.95),az(.012,.03),.004],c:[1.8,az(.6,1),.25,1]})),{suma:true,bucle:true,frena:.6});E.add(chispas.m);

  // ---- el mar de nubes: volumen de verdad, iluminado por el sol ----
  const N=new T.Scene(),SN=ambiente.SOL,UN={ruido,hora,sol:{value:SN},foco:{value:vec(0,0,0)},fuego:{value:0}};
  const cieloN=new T.Mesh(plano,new T.ShaderMaterial({uniforms:{inv:U.inv,sol:{value:SN},horizonte:{value:ambiente.COL.horizonte},ruido},depthTest:false,depthWrite:false,vertexShader:PASADA,fragmentShader:`varying vec2 k;uniform mat4 inv;uniform vec3 sol,horizonte;void main(){vec4 q=inv*vec4(k,1.,1.);vec3 d=normalize(q.xyz/q.w);float a=max(dot(d,sol),0.);vec3 c=mix(vec3(.72,.82,.9),vec3(.045,.17,.5),pow(clamp(d.y*1.5+.02,0.,1.),.55));c=mix(c,vec3(.10,.22,.27),smoothstep(-.02,-.3,d.y)*.9);c+=vec3(1.,.72,.42)*(pow(a,6.)*.35+pow(a,70.)*.6)+vec3(1.,.95,.85)*smoothstep(.9988,.9995,a)*4.;gl_FragColor=vec4(min(c,1.),1.);
    #include <colorspace_fragment>
   }`}));cieloN.frustumCulled=false;cieloN.renderOrder=0;N.add(cieloN);
  // se recorre la mirada a pasos por dentro de la capa y se va sumando lo que encuentra
  const nubes=new T.Mesh(plano,new T.ShaderMaterial({uniforms:{...UN,inv:U.inv},transparent:true,depthTest:false,depthWrite:false,defines:{PASOS:mobile?26:46},vertexShader:PASADA,
   fragmentShader:`varying vec2 k;uniform mat4 inv;uniform sampler2D ruido;uniform vec3 sol,foco;uniform float hora,fuego;const float ALTO=11.;
    float alto(vec2 p){p+=hora*.25;return (texture2D(ruido,p*.0042).a*.6+texture2D(ruido,p*.0135+.3).a*.32-.2)*2.3*ALTO;}
    float fino(vec2 p){return (texture2D(ruido,p*.047+.7).a-.5)*5.+(texture2D(ruido,p*.15).a-.5)*2.4;}
    void main(){vec4 q=inv*vec4(k,1.,1.);vec3 d=normalize(q.xyz/q.w),o=cameraPosition;float a=(ALTO-o.y)/d.y,b=-o.y/d.y,t0=max(0.,min(a,b)),t1=min(max(a,b),430.);if(t1<=t0)discard;
     float azar=fract(52.9829*fract(dot(gl_FragCoord.xy,vec2(.06711,.00584)))),T=1.;vec3 c=vec3(0.);float antes=t0;
     for(int i=0;i<PASOS;i++){float u=(float(i)+azar)/float(PASOS),t=t0+(t1-t0)*u,paso=(t1-t0)/float(PASOS);vec3 p=o+d*t;float H=alto(p.xz)+fino(p.xz),den=smoothstep(0.,1.6+t*.012,H-p.y)*(.35+.65*smoothstep(0.,2.,p.y));if(den<.004)continue;
      float s=alto(p.xz+sol.xz*7.),luz=clamp(.34+(p.y/ALTO)*.62+(H-s)*.085,0.,1.),al=1.-exp(-den*paso*.85);vec3 v=mix(vec3(.27,.35,.53),vec3(1.,.955,.88),luz);
      float z=length(p-foco);v+=vec3(1.,.45,.12)*fuego*exp(-z*.15)*1.7;v=mix(v,vec3(.78,.86,.93),smoothstep(50.,420.,t)*.85);c+=T*al*v;T*=1.-al;if(T<.02)break;}
     T=mix(T,1.,smoothstep(330.,430.,t0));if(T>.995)discard;gl_FragColor=vec4(min(c/(1.-T+1e-4),1.),1.-T);
     #include <colorspace_fragment>
    }`}));nubes.frustumCulled=false;nubes.renderOrder=2;N.add(nubes);
  const comN=creaCometa(),est2=creaEstela();N.add(est2.m,comN.g);
  const aro=creaNube([...Array.from({length:mobile?36:60},(_,i)=>({p:[0,0,0],v:dir(i*.41,az(7,17),az(3,13)),d:[az(0,.15),az(1.5,2.6),az(2,4),az(7,13)],c:[1,.95,.88,az(.4,.8)]}))],{frena:1.5});N.add(aro.m);
  const listas=[E,N];for(const s of listas){s.traverse(o=>{if(o.isPoints)o.visible=true});renderer.compile(s,new T.PerspectiveCamera());}chispas.m.visible=aro.m.visible=false;
  fuera={E,N,U,UE,com,comN,est2,aro,chispas,UN,rt,plano,
   espacio(c){U.ojo.value.copy(c.position);U.alto.value=c.position.length()-R;U.inv.value.copy(c.matrixWorld).multiply(c.projectionMatrixInverse).setPosition(0,0,0);giraSolo(c);UE.px.value=Math.max(1,canvas.height/620);chispas.U.alto.value=canvas.height;renderer.render(E,c)},
   nubes(c){giraSolo(c);aro.U.alto.value=canvas.height;renderer.render(N,c)}};
  // de la pantalla a la dirección de la mirada, sin la posición (con números grandes se perdería precisión)
  function giraSolo(c){m4.copy(c.matrixWorld).setPosition(0,0,0);U.inv.value.multiplyMatrices(m4,c.projectionMatrixInverse)}
 }
 const m4=new T.Matrix4();
 function quitaFuera(){if(!fuera)return;for(const s of [fuera.E,fuera.N])s.traverse(o=>{o.geometry?.dispose();o.material?.dispose()});fuera.rt.dispose();fuera=null}
 const dibujaEspacio=c=>fuera?.espacio(c),dibujaNubes=c=>fuera?.nubes(c);
 // Coloca la luz: dónde está, hacia dónde va y cuánto mide
 function luz(c,p,va,talla,largo,calor,brillo=1){const u=c.U;u.cabeza.value.copy(p);u.atras.value.copy(va).negate().normalize();u.ancho.value=talla;u.largo.value=largo;u.calor.value=calor;u.brillo.value=brillo;c.talla.value=talla*2.4}

 // ---- medidas de los planos del espacio ----
 const amanecer=(()=>{const g=vec(0,1,0).addScaledVector(SOL_E,-SOL_E.y).normalize(),a=vec(),t=vec(),l=vec();return {pon(baja,alto,mira){const k=baja*PI/180;a.copy(SOL_E).multiplyScalar(-Math.sin(k)).addScaledVector(g,Math.cos(k));t.copy(SOL_E).addScaledVector(a,Math.sin(k)).normalize();l.crossVectors(t,a).normalize();const m=mira*PI/180;toma.ojo.copy(a).multiplyScalar(R+alto);toma.mira.copy(t).multiplyScalar(Math.cos(m)).addScaledVector(a,-Math.sin(m)).multiplyScalar(20).add(toma.ojo);toma.arriba=a},a,t,l}})();
 const PASO_OJO=vec(3,R+23,20),PASO_META=vec(-4,R,-6),PASO_VA=PASO_META.clone().sub(PASO_OJO).normalize(),PASO_LADO=vec().crossVectors(PASO_VA,UP).normalize();
 const mirada=vec();

 // ---- la actuación en el cráter: coordenadas vistas desde el cuerpo (adelante, a su izquierda) ----
 const AD=vec(Math.sin(CARA),0,Math.cos(CARA)),IZ=vec(Math.cos(CARA),0,-Math.sin(CARA)),desde=(v,f,i,y)=>{v.copy(CENTRO).addScaledVector(AD,f).addScaledVector(IZ,i);v.y=FONDO+y;return v},porEncima=(v,h)=>{v.y=Math.max(v.y,alza(v.x,v.z,h));return v};
 const actua=t=>{const a=actorJugador();if('postura' in a)a.postura=animaciones.evalua(animaciones.levantarse,t)};
 function alCrater(){cine.sitio(C.x,C.z,true);face=CARA;player.rotation.set(0,CARA,0);mundo.mira=null;brasas.m.visible=true;brasas.U.fuerza.value=1.5;impacto=-1;for(const o of [B.golpe,B.bolas,B.chispa,B.cometa.g])(o.m||o).visible=false;if(!humoT)humoT=.01;B.estela.m.visible=true;desde(B.estela.U.cabeza.value,22,-12,16);B.estela.U.atras.value.copy(AD).multiplyScalar(.45).addScaledVector(IZ,.5).addScaledVector(UP,.74).normalize();B.estela.U.ancho.value=5;B.estela.U.largo.value=190;B.estela.U.opaca.value=.95;relampago(0,FRIO);keyLight.intensity=luzBase.k}

 const AQUI=Q.aqui;   // desde donde se ve pasar por encima
 const planos=[
  // 1. El borde del planeta, de noche. Sale el sol y una luz pequeña cruza hacia él
  {dura:8.6,fuera:dibujaEspacio,entra(){montaFuera();toma.fov=40;fuera.chispas.m.visible=false},va(t,u){
   velo.negro=1-suave(t,.5,2.8)+suave(t,8.25,8.6);amanecer.pon(lerp(47.2,43.1,smooth(u)),40,33);const {a,t:f,l}=amanecer,k=Math.max(0,t-2.6)/6,d=lerp(34,70,k);
   toma.fov=lerp(42,38,u);v1.copy(toma.ojo).addScaledVector(f,d).addScaledVector(l,-lerp(.52,-.1,k**.85)*d).addScaledVector(a,(lerp(.02,-.62,k))*d);v2.copy(f).multiplyScalar(.4).addScaledVector(l,.62).addScaledVector(a,-.62);
   fuera.com.g.visible=t>2.6;luz(fuera.com,v1,v2,1.25,20,0,suave(t,2.6,3.6)*(.75+.25*Math.sin(t*9)))}},
  // 2. Pasa rozando la cámara y se aleja hacia el planeta de día
  {dura:5.9,fuera:dibujaEspacio,entra(){fuera.com.g.visible=true;mirada.set(0,0,0)},va(t,u,dt){
   velo.negro=1-suave(t,0,.25);toma.fov=lerp(46,38,suave(t,2.2,5.9));const s=t<2.1?lerp(-26,0,(t/2.1)**.9):(t-2.1)*2.2+(t-2.1)**2*1.55,p=v1.copy(PASO_OJO).addScaledVector(PASO_VA,s).addScaledVector(PASO_LADO,.62).addScaledVector(UP,.12);
   luz(fuera.com,p,PASO_VA,.62,7.5,suave(t,4.6,5.9)*.35,1.1);toma.ojo.copy(PASO_OJO).addScaledVector(PASO_LADO,-.05*t);toma.tiembla=.9*Math.exp(-(((t-2.1)/.32)**2));
   v2.copy(p).sub(toma.ojo).normalize();if(t<=dt*1.5)mirada.copy(v2);else mirada.lerp(v2,1-Math.exp(-dt*(t<2.6?15:7))).normalize();toma.mira.copy(toma.ojo).addScaledVector(mirada,6);toma.giro=lerp(-.16,.1,suave(t,1.4,3.4))}},
  // 3. Entra en la atmósfera: se enciende, tiembla y el negro se vuelve azul
  {dura:6.6,fuera:dibujaEspacio,entra(){fuera.com.g.visible=true},va(t,u){
   const k=u*u*(1.2-.2*u),h=lerp(4.4,.55,k),g=.05+.11*k;v3.set(-Math.sin(g)*.4,Math.cos(g),-Math.sin(g)).normalize();toma.ojo.copy(v3).multiplyScalar(R+h);
   const f=v1.copy(SOL_E).addScaledVector(v3,-SOL_E.dot(v3)).normalize(),l=v2.crossVectors(f,v3).normalize(),cal=suave(t,.9,3.6);toma.arriba=v3;
   const ang=lerp(.75,.25,smooth(u)),mx=vec().copy(f).multiplyScalar(Math.cos(ang)).addScaledVector(l,Math.sin(ang)).addScaledVector(v3,lerp(-.24,-.2,u)).normalize();toma.mira.copy(toma.ojo).addScaledVector(mx,3);
   const der=vec().crossVectors(mx,v3).normalize(),arr=vec().crossVectors(der,mx),D=lerp(2.9,2.15,u),q=vec().copy(toma.ojo).addScaledVector(mx,D).addScaledVector(der,lerp(-.3,-.42,u)+.02*Math.sin(t*31)*cal).addScaledVector(arr,lerp(.12,-.16,u)+.016*Math.sin(t*27+1)*cal);
   const va=vec().copy(der).multiplyScalar(-1).addScaledVector(arr,-.5).addScaledVector(mx,-.12).normalize();toma.fov=lerp(42,50,u);toma.tiembla=.12+.95*cal*u;luz(fuera.com,q,va,lerp(.34,.62,cal),lerp(2.6,6.5,cal),cal,1+.25*cal*Math.sin(t*37));
   const c=fuera.chispas;c.m.visible=cal>.25;c.U.t.value=t+3;c.m.position.copy(q);c.m.quaternion.setFromUnitVectors(Z,v2.copy(va).negate());c.m.scale.set(1,1,1);const vz=c.m.geometry.attributes.vel;if(!c.hecho){c.hecho=1;for(let i=0;i<vz.count;i++)vz.setZ(i,az(2,5));vz.needsUpdate=true}
   velo.blanco=.85*suave(t,6.3,6.6)}},
  // 4. Sobre un mar de nubes: lo atraviesa, y la cámara se lanza detrás
  {dura:4.7,fuera:dibujaNubes,entra(){fuera.comN.g.visible=true;fuera.aro.m.visible=false;toma.fov=46;fuera.UN.foco.value.set(-9,5,-46)},va(t){
   velo.blanco=Math.max(.85*(1-suave(t,0,.35)),suave(t,3.7,4.6));const ta=2.15,va=v3.set(-.62,-.66,-.18).normalize(),foco=v1.set(-9,5,-46),s=(t-ta)*58,f=fuera;
   v2.copy(foco).addScaledVector(va,s);f.comN.g.visible=t<ta+.22;luz(f.comN,v2,va,3.1,44,.85,1.2);f.est2.m.visible=true;const e=f.est2.U;e.cabeza.value.copy(foco).addScaledVector(va,Math.min(s,4)-6);e.atras.value.copy(va).negate();e.largo.value=170;e.ancho.value=3.6;e.opaca.value=.8;e.edad.value=t*.7;
   f.UN.fuego.value=t<ta?Math.exp((t-ta)*3.2):Math.exp(-(t-ta)*1.5)*1.5;f.aro.m.visible=t>ta;f.aro.U.t.value=t-ta;f.aro.m.position.copy(foco).setY(7);
   const q=suave(t,2.75,4.7),q2=q*q;toma.ojo.set(lerp(4,-7,q2),lerp(17.5,4,q2),lerp(t*-.6,-38,q2));toma.mira.set(lerp(-3,-9,q),lerp(16,-6,suave(t,1.6,3.6)),lerp(-40,-46,q));toma.giro=-.35*q2;toma.tiembla=.5*Math.exp(-Math.max(0,t-ta)*2)*(t>ta?1:0)+.5*q2}},
  // 5. El bosque en calma, desde lo alto. Algo cruza el cielo
  {dura:4.4,entra(){montaBosque();cine.sitio(...Q.alto.sitio);ambiente.volumen=.9;B.estela.U.edad.value=0;snapCamera=true},va(t){
   velo.blanco=1-suave(t,0,1.1);toma.fov=52;const d=lerp(300,46,suave(t,1.3,4.9)*.35+clamp((t-1)/3.5)*.65);if(t>1)vuela(d,6.5);else B.cometa.g.visible=B.estela.m.visible=false;
   toma.ojo.set(Q.alto.ojo[0]+t*.9,alza(...Q.alto.suelo,13)+t*.25,Q.alto.ojo[1]);v1.copy(CENTRO).addScaledVector(SUBE_,d).sub(toma.ojo).normalize();v1.y-=.15;v2.set(...Q.alto.mira).normalize().lerp(v1,.92*suave(t,.9,2.3)).normalize();toma.mira.copy(toma.ojo).addScaledVector(v2,40);relampago(.5*suave(t,2.4,4.2),CALIDO);toma.tiembla=.22*suave(t,2.6,4.4)}},
  // 6. Desde el claro: pasa por encima rugiendo y cae detrás de los árboles
  {dura:2.75,entra(){cine.sitio(lerp(AQUI.x,C.x,.4),lerp(AQUI.z,C.z,.4));toma.fov=62;mirada.copy(SUBE_).setY(.62).normalize()},va(t,u,dt){
   const d=(1.75-t)*76;vuela(d,3.1);toma.ojo.set(AQUI.x,alza(AQUI.x,AQUI.z,.5),AQUI.z);const g=v1.copy(CENTRO).addScaledVector(SUBE_,Math.max(d,5)).sub(toma.ojo).normalize();mirada.lerp(g,1-Math.exp(-dt*(t<.7?5:13))).normalize();toma.mira.copy(toma.ojo).addScaledVector(mirada,10);
   const cerca=Math.exp(-(((d-20)/26)**2));relampago(t<1.75?2.2*cerca:5*Math.exp(-(t-1.75)*3.4),t<1.75?CALIDO:FRIO);toma.tiembla=1.1*cerca+(t>1.75?1.7*Math.exp(-(t-1.75)*1.6):0);
   if(t>=1.75&&impacto<0){impacto=0;B.estela.U.edad.value=.5}if(t>1.75)fogonazo(t-1.75);velo.blanco=t>1.75?.9*Math.exp(-(t-1.75)*7):0;toma.fov=62-6*suave(t,1.2,1.75)}},
  // 7. Otra vez desde lo alto, en silencio casi: la tierra sube por encima de los árboles. Corte a negro
  {dura:2.1,entra(){cine.sitio(...Q.golpe.sitio);impacto=.12;engorda(2.3);B.estela.U.edad.value=1.2;velo.blanco=0},va(t){
   fogonazo(t*.8+.12,1);relampago(1.6*Math.exp(-t*2.4),FRIO);toma.fov=40-1.5*t;toma.ojo.set(Q.golpe.ojo[0],Math.max(13.5,alza(...Q.golpe.ojo,11)),Q.golpe.ojo[1]);toma.mira.set(C.x,FONDO+16,C.z);toma.tiembla=.5*Math.exp(-((t-.55)**2)*5)}},
  // 8. Nada. Un pitido y un latido
  {dura:3.7,entra(){velo.negro=1;velo.blanco=0;alCrater();player.visible=false;ambiente.volumen=0},va(){desde(toma.ojo,0,0,1);desde(toma.mira,1,0,1)}},
  // 9. Con sus ojos: abre, no entiende nada, vuelve a cerrar
  {dura:7,entra(){alCrater();player.visible=false;velo.parpado=1;velo.negro=0},va(t){
   const abre=[[0,0],[.5,0],[1.3,.34],[1.75,.3],[2.15,0],[2.9,0],[3.7,.72],[4.05,.66],[4.2,.1],[4.4,.74],[5.6,.86],[6.3,.5],[7,0]];const q=animaciones.curva(abre,t,[0])[0];velo.parpado=1-q;velo.borroso=clamp(1-suave(t,1,5.2)*.95);
   ambiente.volumen=.75*suave(t,.5,6);desde(toma.ojo,-.3,0,.24);desde(toma.mira,lerp(2.6,3.1,suave(t,3,6)),lerp(1.6,-.9,suave(t,3.4,6)),5);toma.giro=.16*Math.sin(t*.7);toma.fov=74;toma.mano=2.2}},
  // 10. Desde arriba: el cráter y, dentro, alguien muy pequeño. La cámara baja hasta su cara
  {dura:6.2,entra(){alCrater();velo.parpado=velo.borroso=0;actua(0)},va(t,u){
   velo.negro=1-suave(t,0,1);actua(t*.71);const k=suave(t,.4,6.1);toma.arriba=v3.copy(AD).multiplyScalar(-1).applyAxisAngle(UP,lerp(.9,.1,k));toma.fov=lerp(52,34,k);
   desde(toma.ojo,lerp(.7,.36,k),lerp(-.6,.1,k),lerp(6.2,1.42,k));desde(toma.mira,lerp(0,-.34,k),0,.12);ambiente.volumen=.85}},
  // 11. A ras de suelo: se mira la mano, no puede, y al segundo intento se sienta
  {dura:6.3,entra(){alCrater()},va(t,u){
   actua(4.4+t);const k=smooth(u);desde(toma.ojo,lerp(.95,1.3,k),lerp(1.05,.72,k),lerp(.5,.42,k));porEncima(toma.ojo,.14);desde(toma.mira,lerp(-.3,-.08,k),lerp(0,.02,k),lerp(.22,.33,suave(t,2.5,5)));toma.fov=lerp(36,40,k)}},
  // 12. Mira alrededor, se levanta como puede y levanta la vista: arriba sigue la marca de por dónde vino. La cámara pasa a ser la del juego
  {dura:9.2,entra(){alCrater();desde(B.estela.U.cabeza.value,24,mobile?-9:-8,9);if(!mobile)B.estela.U.atras.value.copy(AD).multiplyScalar(.6).addScaledVector(IZ,-.06).addScaledVector(UP,.8).normalize()},va(t){
   actua(Math.min(16.99,10.7+t*.93));const k=suave(t,1.4,5.4),g=lerp(.75,PI-.1,k),d=lerp(2.4,1.42,k);desde(toma.ojo,Math.cos(g)*d,Math.sin(g)*d,lerp(.62,.3,suave(t,3,5.6)));porEncima(toma.ojo,.16);
   const alto=suave(t,5.2,6.9)*(1-suave(t,7.8,9.1));desde(toma.mira,lerp(0,.6,alto),lerp(0,-.2,alto),lerp(.36,1.3,alto));toma.fov=lerp(42,60,suave(t,4,6.6));toma.mezcla=1-suave(t,7.6,9.2);velo.barras=1-suave(t,8.2,9.2)}}
 ];

 // ---- sonido ----
 const {nota,soplo}=cine,acorde=(notas,v,dur,entra=1.6)=>notas.forEach((f,i)=>{for(const d of [-1,1])nota(f*(1+d*.0022),[[0,0],[entra+i*.25,v/(1+i*.22)],[dur*.6,v*.7/(1+i*.22)],[dur,0]],{tipo:'triangle',filtro:{f:[[0,500],[dur*.4,1500],[dur,420]]},ladea:d*.5})});
 const golpeCorazon=t=>[[t,()=>nota(64,[[0,0],[.014,.75],[.2,0]],{hasta:36})],[t+.24,()=>nota(56,[[0,0],[.014,.5],[.24,0]],{hasta:32})]];
 const ini=planos.reduce((l,p)=>(l.push(l.at(-1)+p.dura),l),[0]);   // en qué segundo empieza cada plano
 const sonidos=[
  [.2,()=>{nota(41.2,[[0,0],[4,.2],[12,.16],[15.5,0]],{vibra:[.13,9]});nota(61.7,[[0,0],[5,.09],[13,.06],[15.5,0]],{tipo:'triangle',vibra:[.17,7]});soplo([[0,0],[5,.05],[14,.03],[16,0]],[[0,140],[8,260]],{ritmo:.2})}],
  [2.2,()=>acorde([164.8,246.9,370],.03,12,4)],[3,()=>nota(1318,[[0,0],[.02,.018],[2.6,0]])],[4.6,()=>nota(987.8,[[0,0],[.02,.02],[3,0]])],[6.6,()=>nota(1480,[[0,0],[.02,.014],[3,0]])],
  // pasa rozando: sube, cruza de un lado a otro y se aleja más grave
  [ini[1]+.5,()=>{soplo([[0,0],[1.45,.2],[1.62,.62],[2.1,.22],[4.4,0]],[[0,180],[1.55,2600],[2.4,500],[4.4,160]],{tipo:'bandpass',q:.7,ritmo:.8});nota(150,[[0,0],[1.4,.09],[1.65,.26],[2.6,.05],[3.8,0]],{hasta:42,tipo:'sawtooth',filtro:{f:[[0,300],[1.6,1300],[3.6,140]]}})}],
  [ini[2]-1,()=>acorde([110,164.8,220,261.6],.038,9,3.4)],
  [ini[2]+.3,()=>{soplo([[0,0],[1.4,.06],[3.4,.42],[6.1,.85],[6.5,.3],[7.6,0]],[[0,160],[3,520],[6.2,2300]],{ritmo:.7});soplo([[0,0],[2,.05],[6,.5],[6.5,0]],[[0,60],[6,170]],{ritmo:.3});nota(38,[[0,0],[2.4,.12],[6,.4],[6.5,0]],{hasta:58,tipo:'sawtooth',filtro:{f:[[0,90],[6,260]]}})}],
  [ini[3],()=>{soplo([[0,.05],[1.9,.3],[2.15,.8],[2.6,.3],[4.6,.42],[5.4,0]],[[0,500],[2.1,2200],[2.8,420],[4.6,900]],{ritmo:.8})}],[ini[3]+2.12,()=>nota(74,[[0,0],[.02,.6],[1.1,0]],{hasta:30})],
  // en el bosque se oye tarde y lejos
  [ini[4]+1.6,()=>{soplo([[0,0],[1.6,.16],[2.8,.42],[3.1,.3]],[[0,120],[2.8,520]],{ritmo:.5});nota(46,[[0,0],[2.6,.22],[3,.1]],{hasta:58,tipo:'sawtooth',filtro:{f:[[0,110],[2.8,240]]}})}],
  [ini[5],()=>{soplo([[0,.2],[1.05,.6],[1.42,1.15],[1.75,.7],[1.8,0]],[[0,480],[1.4,3400],[1.75,900]],{ritmo:.9});nota(118,[[0,.05],[1.3,.4],[1.75,.3],[1.8,0]],{hasta:52,tipo:'sawtooth',filtro:{f:[[0,300],[1.35,1500],[1.75,420]]}})}],
  [ini[5]+1.75,()=>{ambiente.volumen=0;nota(96,[[0,0],[.012,1.3],[.5,.8],[2.2,0]],{hasta:21});soplo([[0,0],[.008,1.5],[.28,.8],[1.2,.4],[2.2,0]],[[0,5200],[.3,900],[2,90]],{ritmo:1});soplo([[0,.4],[.6,.7],[2.2,0]],[[0,90],[2,45]],{ritmo:.25})}],
  [ini[7]-.06,()=>{cine.corta(.12);nota(3140,[[0,0],[.05,.05],[2.2,.034],[7.5,0]],{vibra:[.6,5]});nota(47,[[0,.3],[2.6,0]],{hasta:30})}],
  ...golpeCorazon(ini[7]+.9),...golpeCorazon(ini[7]+2.15),...golpeCorazon(ini[7]+3.3),...golpeCorazon(ini[8]+.9),
  [ini[8]+1.2,()=>{soplo([[0,0],[.5,.09],[1.1,0]],[[0,500],[.6,1100]],{tipo:'bandpass',ritmo:.6,q:1.4});acorde([146.8,220,293.7],.05,14,5)}],[ini[8]+3.4,()=>soplo([[0,0],[.55,.12],[1.4,0]],[[0,450],[.6,1200]],{tipo:'bandpass',ritmo:.6,q:1.4})],
  [ini[9]+.6,()=>acorde([110,164.8,246.9,293.7],.06,15,5)],[ini[10]+.35,()=>{nota(880,[[0,0],[.5,.035],[1.6,0]],{hasta:1174,vibra:[6,14]});nota(1320,[[0,0],[.6,.012],[1.7,0]],{hasta:1760})}],
  [ini[10]+2.3,()=>actorJugador().playVoice('hm',.55)],[ini[10]+3.3,()=>{play('step',.35);actorJugador().playVoice('dolor',.45)}],[ini[10]+4,()=>actorJugador().playVoice('ha',.4)],
  [ini[11]+1.9,()=>actorJugador().playVoice('hm',.6)],[ini[11]+4.2,()=>play('stepS',.4)],[ini[11]+5.3,()=>play('stepS',.3)],[ini[11]+4.6,()=>acorde([130.8,196,261.6,329.6,493.9],.075,9,2.6)]
 ];
 const escena={
  planos,sonidos,
  monta(){hora.value=0;resto=humoT=0;impacto=-1;ambiente.volumen=0;quitaBosque();montaBosque();montaFuera();const v=[B.golpe,B.bolas,B.chispa,B.humo,B.ascuas].map(o=>o.m);v.forEach(o=>o.visible=true);brasas.m.visible=B.cometa.g.visible=true;renderer.compile(scene,cam);v.forEach(o=>o.visible=false);B.cometa.g.visible=B.estela.m.visible=brasas.m.visible=false;player.visible=false},
  salta(){saltada=true;if(!B)montaBosque();alCrater()},
  desmonta(){
   quitaFuera();const a=actorJugador();if('postura' in a)a.postura=null;player.visible=true;relampago(0,FRIO);keyLight.intensity=luzBase.k;resto=0;B.cometa.g.visible=false;
   pos.set(C.x,floorY(),C.z);face=CARA;camYaw=CARA+PI;pitch=camPitch=.27;camTarget=null;dist=4.14
  }
 };
 // Si la historia sigue con otra escena (api.sigue), se corta aquí, mientras aún mira al cielo: lo de después lo cuenta ella, sin devolver antes los mandos
 const UNE=7.5,unida={...escena,planos:[...planos.slice(0,-1),{...planos.at(-1),dura:UNE}]};let saltada=false;
 // empieza({vuelve}): si se da una partida (partida.foto()), al terminar se vuelve a ella (para volver a verla desde el menú)
 function empieza({vuelve=null,fin,desde=0}={}){
  if(cine.activa)return false;partida.espera(true);saltada=false;const sigue=!vuelve&&api.sigue;if(!vuelve)PUNTO.pon('caida');
  if(idJugador()!=='astreo')eligePersonaje('astreo',null);camYaw=CARA+PI;pitch=camPitch=.27;dist=4.14;resetOrbit();
  return cine.empieza(sigue?unida:escena,()=>{if(vuelve){quitaBosque();partida.aplica(vuelve)}partida.espera(false);if(sigue)sigue(!saltada);else if(!vuelve)PUNTO.quita();fin?.()},desde)
 }
 const api={empieza,escena,inicio:ini,CARA,sigue:null};   // sigue(unida): lo que viene justo después; «unida», si no se ha saltado y la imagen pasa de una a otra sin fundido
 PUNTO.registra('caida',p=>empieza({desde:p.n}));
 return api
})();

// Lo que da carácter a cada parte del mapa: cascadas, bancos de niebla, el mar de nubes y las montañas del fondo, el brillo de los hongos, y la
// luz y el aire que cambian al subir. Sale de los datos del mapa (MAPA): si no los tiene, aquí no se hace nada.
const paisaje=(()=>{
 const {altura,LADO,N}=terreno,{SOL,COL,hora,grupo}=ambiente,U={hora,niebla:{value:COL.niebla},sol:{value:SOL},alturas:{value:terreno.alturas},detalle:{value:terreno.detalle},luz:{value:DENTRO?.42:NOCHE?.2:1}};
 const UV=q=>`(((${q}/${LADO.toFixed(1)})+.5)*${N.toFixed(1)}+.5)/${(N+1).toFixed(1)}`,FIN='\n#include <colorspace_fragment>\n';
 const malla=(p,ix,extra={})=>{const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));for(const [k,[a,n]] of Object.entries(extra))g.setAttribute(k,new T.Float32BufferAttribute(a,n));if(ix)g.setIndex(ix);return g};
 const rejilla=(nu,nv,ix=[])=>{for(let j=0;j<nv;j++)for(let i=0;i<nu;i++){const a=j*(nu+1)+i,b=a+nu+1;ix.push(a,b,a+1,a+1,b,b+1)}return ix};

 // ---- cascadas: la lámina de agua, que sale del borde y cae en curva, y la nube de gotas de abajo ----
 const saltos=MAPA.cascadas||[];
 for(const s of saltos){
  const nu=12,nv=26,p=[],k=[],alto=s.de-s.a;let largo=0,ay=0,az=0;
  for(let j=0;j<=nv;j++){
   const v=j/nv,cae=v<.2?0:(v-.2)/.8,z=v<.2?lerp(-2.4,.55,v/.2):.55+1.35*Math.sqrt(cae),y=v<.2?s.de+.05-.05*(v/.2)**2:lerp(s.de,s.a-.15,cae);if(j)largo+=Math.hypot(y-ay,z-az);ay=y;az=z;
   for(let i=0;i<=nu;i++){const u=i/nu*2-1,an=s.ancho/2*lerp(.92,1.12,cae);p.push(s.x+u*an,y,s.z+z+.28*(1-u*u)*cae**.6);k.push(u,largo,cae,alto)}
  }
  const o=mesh(malla(p,rejilla(nu,nv),{k:[k,4]}),new T.ShaderMaterial({transparent:true,depthWrite:false,side:T.DoubleSide,uniforms:U,
   vertexShader:'attribute vec4 k;varying vec4 q;varying vec3 w;void main(){q=k;vec4 m=modelMatrix*vec4(position,1.);w=m.xyz;gl_Position=projectionMatrix*viewMatrix*m;}',
   fragmentShader:`varying vec4 q;varying vec3 w;uniform float hora,luz;uniform vec3 niebla;uniform sampler2D detalle;
    void main(){float t=hora*.38,a=texture2D(detalle,vec2(q.x*.42+.1,q.y*.045-t*.45)).a,b=texture2D(detalle,vec2(q.x*1.1,q.y*.07-t*.8)).b,c=texture2D(detalle,vec2(q.x*2.6+.3,q.y*.1-t*1.2)).g;
     float hilo=clamp(a*.5+b*.42+c*.3-.18+.35*q.z,0.,1.),lado=1.-smoothstep(.62,1.,abs(q.x)+(a-.5)*.5);
     vec3 col=mix(vec3(.24,.43,.47),vec3(.93,.98,1.),smoothstep(.28,.85,hilo));float al=lado*mix(smoothstep(0.,.1,q.y)*.75,clamp(.5+hilo*.75,0.,.97),smoothstep(0.,.14,q.z));
     al*=1.-.75*smoothstep(.9,1.,q.z);float d=length(w-cameraPosition);col=mix(col*luz${NOCHE?'*vec3(.8,1.05,1.5)':''},niebla,1.-exp(-d*d*.00006));gl_FragColor=vec4(col,al);${FIN}}`}),grupo);o.renderOrder=3;
  const n=mobile?46:90,g=[],e=[];for(let i=0;i<n;i++){g.push(s.x+(Math.random()-.5)*s.ancho*1.25,s.a,s.z+1.6+Math.random()*1.5);e.push(Math.random(),Math.random(),Math.random())}
  const nube=new T.Points(malla(g,null,{e:[e,3]}),new T.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{...U,alto:{value:500}},
   vertexShader:`attribute vec3 e;uniform float hora,alto;varying float a;void main(){float t=fract(hora*(.2+.16*e.y)+e.x),q=1.-(1.-t)*(1.-t);vec3 p=position+vec3((e.z-.5)*3.4*q,q*(1.+${(alto*.32).toFixed(2)}*e.y)-t*t*.7,q*(.4+2.6*e.x));vec4 m=modelViewMatrix*vec4(p,1.);float s=.7+2.1*t;gl_PointSize=min(340.,alto*s/max(.6,-m.z)*1.1);a=sin(3.1416*min(1.,t*1.35+.02))*.2*smoothstep(1.,5.,-m.z);if(t>.74)a*=(1.-t)/.26;gl_Position=projectionMatrix*m;}`,
   fragmentShader:`varying float a;uniform float luz;void main(){float r=length(gl_PointCoord-.5)*2.;gl_FragColor=vec4(vec3(.9,.96,.98)*luz,a*pow(max(0.,1.-r),1.4));${FIN}}`}));
  nube.renderOrder=5;grupo.add(nube);s.nube=nube
 }

 // ---- niebla baja: capas horizontales sobre la altura de en medio; se deshacen al tocar el suelo y cerca de la cámara ----
 if(terreno.c1)for(const [y,fuerza,sem] of mobile?[[8.95,.85,0]]:[[8.85,.85,0],[12.8,.22,.71]]){
  const nu=56,nv=6,p=[],f=[];for(let j=0;j<=nv;j++)for(let i=0;i<=nu;i++){const x=(i/nu*2-1)*112,v=j/nv;p.push(x,y-(j===nv?1.4:0),lerp(terreno.c1(x)+1,terreno.c2(x)+5,v));f.push(j===0||j===nv?0:1)}
  mesh(malla(p,rejilla(nu,nv),{f:[f,1]}),new T.ShaderMaterial({transparent:true,depthWrite:false,side:T.DoubleSide,uniforms:U,
   vertexShader:'attribute float f;varying float k,y0;varying vec3 w;varying vec2 q;void main(){k=f;q=position.xz;y0=position.y;vec4 m=modelMatrix*vec4(position,1.);w=m.xyz;gl_Position=projectionMatrix*viewMatrix*m;}',
   fragmentShader:`varying float k,y0;varying vec3 w;varying vec2 q;uniform float hora,luz;uniform sampler2D detalle,alturas;uniform vec3 niebla;
    void main(){float n=texture2D(detalle,q*.011+vec2(hora*.0022,${sem.toFixed(2)})).a*.62+texture2D(detalle,q*.031+vec2(-hora*.0041,hora*.0017+${sem.toFixed(2)})).a*.38,s=y0-texture2D(alturas,${UV('q')}).r;vec3 v=w-cameraPosition;float d=length(v);
     float a=smoothstep(.34,.72,n)*smoothstep(0.,1.5,s)*k*smoothstep(.15,1.1,abs(v.y))*smoothstep(1.5,9.,d)*smoothstep(95.,35.,d)*${fuerza.toFixed(2)};if(a<.01)discard;gl_FragColor=vec4(mix(niebla,vec3(.86,.93,.94)*luz,.5),a*.78);${FIN}}`}),grupo).renderOrder=4
 }

 // ---- lo que hay más allá: montañas nevadas, un volcán y un mar de nubes que tapa el final del mapa ----
 if(MAPA.lejanias){
  const OSCURO=new T.Color(.10,.15,.24),{ruido}=terreno,mix=(a,b,t)=>a.clone().lerp(b,clamp(t));
  const bosqueLejos=new T.Color(0x4f7d74),piedra=new T.Color(0x7d8b98),nieve=new T.Color(0xf6fafc),lava=new T.Color(0x5e5358);
  for(const o of MAPA.lejanias){
   const n=mobile?42:LIGERO?60:104,p=[],c=[],ix=rejilla(n,n),r=o.rumbo*PI/180,cx=Math.sin(r)*o.lejos,cz=-Math.cos(r)*o.lejos,volcan=o.tipo==='volcan',s=o.rumbo*.7+50,ys=new Float32Array((n+1)**2);
   const alto=(u,v)=>{const d=Math.hypot(u,v);if(volcan){const a=Math.atan2(v,u),q=1-d*(1+.1*(ruido(a*2+9,s)-.5));let y=Math.max(0,q)**1.75*1.42-.05*Math.abs(ruido(a*9+20,d*3)-.5)*4*d;if(d<.16)y=Math.min(y,.93+.09*ruido(a*3+4,s)-.35*(1-d/.16));return y}
    let q=0,a=.55,f=1.7,w=1;for(let k=0;k<6;k++){let r=1-Math.abs(ruido(u*f+s+k*7.3,v*f+s-k*3.1)*2-1);r*=r*w;q+=a*r;w=clamp(r*1.9);a*=.52;f*=2.07}return Math.max(0,1-d**1.6)*(.16+1.02*q)};
   for(let j=0;j<=n;j++)for(let i=0;i<=n;i++){const u=i/n*2-1,v=j/n*2-1,y=alto(u,v);ys[j*(n+1)+i]=y;p.push(cx+u*o.ancho*.62,y*o.alto-10,cz+v*o.ancho*.62)}
   const nor=vec();for(let j=0;j<=n;j++)for(let i=0;i<=n;i++){
    const h=(a,b)=>ys[clamp(j+b,0,n)*(n+1)+clamp(i+a,0,n)]*o.alto,y=ys[j*(n+1)+i],paso=o.ancho*1.24/n;nor.set(h(-1,0)-h(1,0),2*paso,h(0,-1)-h(0,1)).normalize();
    const q=(ruido(i*.7,j*.7)-.5)*.16,llana=nor.y;let t=mix(bosqueLejos,piedra,ramp(y+q,.2,.4));t=volcan?mix(t,lava,ramp(y+q,.35,.62)):mix(t,nieve,ramp(y+q*.7,.2,.38)*ramp(llana+q*.8,.3,.52));
    const luz=Math.max(0,nor.dot(SOL));t.multiply(new T.Color(.5+.62*luz,.6+.5*luz,.8+.26*luz));if(NOCHE)t.multiply(OSCURO);t.lerp(COL.niebla,clamp(.12+.72*(1-y*2.1)));c.push(t.r,t.g,t.b)
   }
   const mat=new T.MeshBasicMaterial({vertexColors:true,fog:false});
   // grietas y neveros más finos que la malla: bajan por la ladera y se apagan hacia la base, donde hay bruma
   mat.onBeforeCompile=q=>{q.uniforms.detalle=U.detalle;q.vertexShader='varying vec3 vL;\n'+q.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>\nvL=position-vec3(${cx.toFixed(1)},-10.,${cz.toFixed(1)});`);
    q.fragmentShader='varying vec3 vL;uniform sampler2D detalle;\n'+q.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
     {float al=clamp(vL.y/${(o.alto*.9).toFixed(1)},0.,1.),an=atan(vL.z,vL.x);vec4 a=texture2D(detalle,vec2(an*1.9,vL.y*.012)),b=texture2D(detalle,vL.xz*.021+vL.y*.006),c=texture2D(detalle,vL.xz*.067);
      float veta=(a.b-.55)*.75+(b.a-.5)*.55+(c.b-.55)*.3,cl=dot(diffuseColor.rgb,vec3(.333));${volcan?'diffuseColor.rgb*=1.+veta*1.1*smoothstep(.12,.5,al);':`float pe=smoothstep(.13,.42,-veta)*smoothstep(.16,.42,al);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.30,.36,.45)*(.55+.7*cl),pe*.62);diffuseColor.rgb*=1.+veta*.34*smoothstep(.1,.4,al);`}}`)};
   mat.customProgramCacheKey=()=>'lejania'+o.rumbo;mesh(malla(p,ix,{color:[c,3]}),mat,grupo).renderOrder=5;
   if(volcan){   // penacho de humo que se lleva el viento
    const A=o.alto*1.15,g=new T.PlaneGeometry(A*1.7,A);g.translate(A*.55,A*.47,0);const m=mesh(g,new T.ShaderMaterial({transparent:true,depthWrite:false,uniforms:U,vertexShader:'varying vec2 k;void main(){k=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
     fragmentShader:`varying vec2 k;uniform float hora,luz;uniform sampler2D detalle;uniform vec3 niebla;void main(){float x=k.x*1.7,eje=.03+.86*pow(max(0.,(x-.3)/1.4),.62),an=.035+.2*max(0.,x-.27);float n=texture2D(detalle,vec2(x*.35-hora*.006,k.y*.5-hora*.004)).a*.6+texture2D(detalle,vec2(x*.9-hora*.011,k.y*1.2-hora*.009)).a*.4;float d=abs(k.y-eje+(n-.5)*.2)/an;float a=smoothstep(1.,.15,d+(n-.5)*.9)*smoothstep(.27,.33,x)*smoothstep(1.62,.7,x)*.82;gl_FragColor=vec4(mix((vec3(.47,.46,.49)+.35*n+.14*smoothstep(.0,.1,k.y-eje))${NOCHE?'*vec3(.12,.16,.24)':''},niebla,.3+.3*x),a);${FIN}}`}),grupo);
    m.position.set(cx,o.alto*.86-10,cz);m.rotation.y=Math.atan2(-cx,-cz);m.renderOrder=6
   }
  }
  if(!MAPA.sinMar){const mar=mesh(new T.RingGeometry(20,330,72,10).rotateX(-PI/2),new T.ShaderMaterial({transparent:true,depthWrite:false,uniforms:U,
   vertexShader:'varying vec3 w;varying vec2 q;void main(){q=position.xz;vec4 m=modelMatrix*vec4(position,1.);w=m.xyz;gl_Position=projectionMatrix*viewMatrix*m;}',
   fragmentShader:`varying vec3 w;varying vec2 q;uniform float hora,luz;uniform sampler2D detalle,alturas;uniform vec3 niebla;
    void main(){vec2 f=abs(q)-${(LADO/2-1).toFixed(1)};float dentro=step(max(f.x,f.y),0.),suelo=mix(-14.,texture2D(alturas,${UV('q')}).r,dentro);
     float zona=max(max(smoothstep(99.,108.,abs(q.x)),smoothstep(80.,96.,q.y)),smoothstep(-70.,-76.,q.y));if(zona<.01)discard;
     float n=texture2D(detalle,q*.006+vec2(hora*.0007,0.)).a*.55+texture2D(detalle,q*.017-vec2(hora*.0013,hora*.0005)).a*.3+texture2D(detalle,q*.05).a*.15,d=length(w-cameraPosition);
     float sol2=texture2D(detalle,q*.006+vec2(hora*.0007,0.)+vec2(-.02,.016)).a;vec3 c=mix(vec3(.70,.79,.85),vec3(1.,.985,.95),clamp(.55+(n-sol2*.55-.22)*2.4,0.,1.));
     float a=zona*smoothstep(0.,7.,5.-suelo)*smoothstep(.18,.5,n+.2*(1.-dentro));gl_FragColor=vec4(mix(c*luz,niebla,smoothstep(90.,300.,d)*.85),a*.96);${FIN}}`}),grupo);mar.position.y=5;mar.renderOrder=6}
 }

 // ---- el brillo de los hongos (se adelanta un poco en profundidad para que la pared o el suelo de detrás no lo corten en recto) ----
 const halos=(()=>{
  if(!MAPA.luces?.length)return null;const p=[],s=[];for(const [x,y,z,e] of MAPA.luces){p.push(x,y,z,x,y-.35*e,z);s.push(.8+e*1.5,1.6+e*3.2)}
  const m=new T.ShaderMaterial({transparent:true,depthWrite:false,blending:T.AdditiveBlending,uniforms:{hora,alto:{value:500},quien:{value:vec()}},
   vertexShader:'attribute float s;uniform float hora,alto;uniform vec3 quien;varying float a;void main(){vec4 m=modelViewMatrix*vec4(position,1.);float d=-m.z;gl_PointSize=min(420.,alto*s/max(.4,d)*1.1);a=(.8+.2*sin(hora*1.1+(position.x+position.z)*2.3))*smoothstep(.3,1.6,d)*exp(-d*.022);vec3 q=position-quien;a*=1.+1.1*exp(-dot(q,q)*.22);if(d<.1)gl_PointSize=0.;gl_Position=projectionMatrix*m;vec4 c=projectionMatrix*vec4(m.xy,m.z+min(s*.6,d*.5),1.);gl_Position.z=c.z/c.w*gl_Position.w;}',
   fragmentShader:'varying float a;void main(){float r=length(gl_PointCoord-.5)*2.;gl_FragColor=vec4(vec3(.10,.46,.58)*a*pow(max(0.,1.-r),2.)*'+(DENTRO?'.30':'.62')+',1.);}'});
  const o=new T.Points(malla(p,null,{s:[s,1]}),m);o.renderOrder=5;grupo.add(o);return o
 })();

 // ---- la luz y el aire de cada altura: abajo, la mañana; en medio, niebla fría; arriba, sol y cielo limpio ----
 const hemi=scene.children.find(o=>o.isHemisphereLight),C=h=>new T.Color(h),tres=(a,b,c)=>[C(a),C(b),C(c)],AIRE={
  niebla:tres(COL.niebla,0x8fabb0,0xc4dbe8),horizonte:tres(COL.horizonte,0xaec4c6,0xf4f4ea),cenit:tres(COL.cenit,0x6c93a3,0x2c82d0),hemi:tres(0xc4def2,0x9cc4d8,0xd0e6fa),llave:tres(0xffe0b4,0xd6e4e6,0xffe8c2),
  densidad:[1,2.7,.5],cielo:[1.82,1.72,1.92],sol:[4.75,1.95,4.85]};
 if(NOCHE)Object.assign(AIRE,{niebla:tres(COL.niebla,0x20384a,0x203450),horizonte:tres(COL.horizonte,0x263c4a,0x30465f),cenit:tres(COL.cenit,0x122030,0x0a142c),hemi:tres(0x7096e0,0x6a94c4,0x7aa2ea),llave:tres(0x9cbcff,0x92b4e0,0xa6c4ff),cielo:[.95,.95,1],sol:[2.3,1.1,2.4]});
 const peso={media:0,alta:0};let listo=false,densidad=1,enCine=false;
 const color=(o,l)=>o.copy(l[0]).lerp(l[1],peso.media).lerp(l[2],peso.alta),num=l=>lerp(lerp(l[0],l[1],peso.media),l[2],peso.alta);
 function aire(dt,x,z,y){
  if(!terreno.ambiente)return;
  const cine=mundo.cine,q=cine?{media:0,alta:0}:terreno.ambiente(x,z,y),k=listo&&!cine&&!enCine&&dt<1?1-Math.exp(-dt*1.5):1,antes=peso.media+peso.alta*3;
  for(const e in peso)peso[e]=Math.abs(q[e]-peso[e])<.002?q[e]:lerp(peso[e],q[e],k);
  if(listo&&antes===peso.media+peso.alta*3&&cine===enCine)return;listo=true;
  color(COL.niebla,AIRE.niebla);color(COL.horizonte,AIRE.horizonte);color(COL.cenit,AIRE.cenit);scene.fog.color.copy(COL.niebla);scene.background.copy(COL.niebla);densidad=num(AIRE.densidad);U.luz.value=lerp(1,.86,peso.media)*(NOCHE?.2:1);
  if(!cine||!enCine){color(hemi.color,AIRE.hemi);hemi.intensity=num(AIRE.cielo);color(keyLight.color,AIRE.llave);keyLight.intensity=num(AIRE.sol)}   // en una escena la luz es de ella
  enCine=cine
 }
 let turno=0;
 function actualiza(dt,base){
  aire(dt,pos.x,pos.z,base+pos.y);
  const px=canvas.height;if(halos){halos.material.uniforms.alto.value=px;halos.material.uniforms.quien.value.set(pos.x,base+pos.y+.5,pos.z)}
  for(const s of saltos){
   s.nube.material.uniforms.alto.value=px;if(paused||Math.hypot(pos.x-s.x,pos.z-s.z-2)>13||Math.abs(base+pos.y-s.a)>4)continue;   // al caer mueve el agua de alrededor
   turno+=dt;for(let i=0;i<2;i++)agua.golpe(s.x+(Math.random()-.5)*s.ancho*.8,s.z+1.9+Math.random()*.8,.32,34*dt*(.6+Math.random()),.09)
  }
 }
 return {actualiza,peso,get densidad(){return densidad}}
})();

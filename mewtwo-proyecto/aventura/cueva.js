// La piedra de un sitio cerrado (MAPA.D): paredes, techo, columnas, estalactitas y hongos, en trozos de 15 m. Cada punto trae su luz ya calculada, con todos
// sus rebotes (modelado/cueva/luz.py), así que aquí no hay focos ni sombras que calcular. También qué trozos se ven desde cada sitio, los haces de luz
// que entran por arriba, la pintura del fondo y el derrumbe que cierra el atajo.
//   CUEVA_.oculto(x,z) → si ese sitio queda detrás de la roca · CUEVA_.techo(x,z) · CUEVA_.derrumbe {abierto, abre()}
const CUEVA_=(()=>{
 if(!DENTRO)return {actualiza(){},oculto:()=>false,techo:()=>1e9,derrumbe:null};
 const {D,luces}=MAPA,{cab}=D,{LADO}=terreno,grupo=new T.Group();ambiente.grupo.add(grupo);
 // ---- el material ----
 const RELIEVE=!LIGERO&&!mobile&&!!terreno.capas,CON_CAPAS=!!terreno.capas;
 const DIBUJO=`{vec3 an=abs(normalize(vCN));float ca=vCL.a*255.;vec3 col=vCT.rgb*vCT.rgb,dib=vec3(1.);float alto=.5;
  ${CON_CAPAS?`if(ca>1.5){
   float mus=clamp((ca-3.)*.5,0.,1.);vec2 q=an.y>max(an.x,an.z)?vCP.xz:an.x>an.z?vec2(vCP.z,-vCP.y):vec2(vCP.x,-vCP.y);float base=ca<2.5?2.:3.;
   ${RELIEVE?`vec3 w=pow(an,vec3(5.));w/=w.x+w.y+w.z;vec4 c=vec4(0.);float s=0.;
   if(w.x>.12){c+=capaC(base,vec2(vCP.z,-vCP.y)/2.6)*w.x;s+=w.x;}if(w.y>.12){c+=capaC(base,vCP.xz/2.6)*w.y;s+=w.y;}if(w.z>.12){c+=capaC(base,vec2(vCP.x,-vCP.y)/2.6)*w.z;s+=w.z;}c/=s;
   vec2 pg=mat2(.8,.6,-.6,.8)*q/9.7+.31;c.rgb*=mix(1.,capaC(base,pg).g,.5);
   vec2 na=capaN(base,q/2.6)*smoothstep(18.,6.,length(vViewPosition));c.rgb*=an.y>max(an.x,an.z)?1.+.3*(na.x+na.y):1.-.62*na.y;`:'vec4 c=capaC(base,q*.42);'}
   if(mus>.02){vec4 m=capaC(5.,q*.7);float t=smoothstep(.25,.75,mus+.8*(m.a-.6));c.rgb=mix(c.rgb,m.rgb,t);}
   dib=c.rgb;alto=c.a;}`:'dib=vec3(.7+.6*texture2D(detalle,vCP.xz*.2+vCP.yy*.13).b);'}
  diffuseColor.rgb=col*dib*(.72+.5*alto);}`;
 const hazMaterial=pinta=>{
  const m=new T.MeshLambertMaterial(pinta?{transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-4}:{});m.defines={ROCA_CUEVA:''};
  m.onBeforeCompile=s=>{
   Object.assign(s.uniforms,{detalle:{value:terreno.detalle},...CON_CAPAS&&{capasColor:terreno.capas.color,capasForma:terreno.capas.forma},...pinta&&{pintura:{value:pinta}}});
   const COM='varying vec4 vCT,vCL;varying vec3 vCP,vCN,vRoca;'+(pinta?'varying vec2 vPin;':'')+'\n';
   s.vertexShader='attribute vec4 tinta,claro;'+(pinta?'attribute vec2 pin;':'')+COM+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvCP=position;vCN=normal;vCT=tinta;vCL=claro;vRoca=claro.rgb*claro.rgb*4.;'+(pinta?'vPin=pin;':''));
   s.fragmentShader=COM+'uniform sampler2D detalle;'+(pinta?'uniform sampler2D pintura;':'')+'\n'+(CON_CAPAS?terreno.CAPAS:'')+s.fragmentShader.replace('#include <map_fragment>',DIBUJO+(pinta?`
    {if(vPin.x<0.||vPin.x>1.||vPin.y<0.||vPin.y>1.)discard;vec4 t=texture2D(pintura,vPin);float a=t.a*smoothstep(.12,.5,t.a+(diffuseColor.g-.12)*.8);if(a<.02)discard;diffuseColor.rgb=mix(diffuseColor.rgb,t.rgb,.95);diffuseColor.a=min(1.,a*1.15);}`:''))
    .replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\ntotalEmissiveRadiance+=vCT.a*vec3(.10,.34,.36)*(.35+.65*vCT.g);');
  };
  m.customProgramCacheKey=()=>'roca-cueva'+(pinta?'-pintada':'');return m
 };
 const roca=hazMaterial(null);
 function malla(q,mat){
  const n=q.n,p=D.u16([q.p,n*8]),nk=D.i8([q.nk,n*4]),c=D.u8([q.c,n*4]),l=D.u8([q.l,n*4]),P=new Float32Array(n*3),L=new Uint8Array(n*4),g=new T.BufferGeometry();
  for(let i=0;i<n;i++){for(let e=0;e<3;e++){P[i*3+e]=lerp(q.lo[e],q.hi[e],p[i*4+e]/65535);L[i*4+e]=l[i*4+e]}L[i*4+3]=nk[i*4+3]}
  const N4=new T.InterleavedBuffer(new Int8Array(nk),4);g.setAttribute('position',new T.BufferAttribute(P,3));g.setAttribute('normal',new T.InterleavedBufferAttribute(N4,3,0,true));g.setAttribute('tinta',new T.BufferAttribute(new Uint8Array(c),4,true));g.setAttribute('claro',new T.BufferAttribute(L,4,true));g.setIndex(new T.BufferAttribute(new Uint16Array(D.u16([q.i,q.t*6])),1));
  g.computeBoundingSphere();const o=new T.Mesh(g,mat);o.matrixAutoUpdate=false;o.castShadow=o.receiveShadow=false;grupo.add(o);return o
 }
 const trozos=new Map(cab.trozos.map(q=>[q.k,malla(q,roca)]));
 // ---- la pintura del fondo: solo si viene su dibujo (privado/recursos/cueva-mural.webp) ----
 const dibujo=pixelesDe('cueva-mural');let mural=null;
 if(dibujo){
  const M=cab.mural,t=new T.DataTexture(new Uint8Array(dibujo.data.buffer),dibujo.width,dibujo.height);t.colorSpace=T.SRGBColorSpace;t.magFilter=T.LinearFilter;t.minFilter=T.LinearMipMapLinearFilter;t.generateMipmaps=true;t.anisotropy=ANISO;t.needsUpdate=true;
  mural=malla(M,hazMaterial(t));const p=mural.geometry.attributes.position,u=new Float32Array(M.n*2);for(let i=0;i<M.n;i++){u[i*2]=(p.getX(i)-M.x)/M.ancho+.5;u[i*2+1]=1-(p.getY(i)-M.y)/M.alto}   // el dibujo viene de arriba abajo
  mural.geometry.setAttribute('pin',new T.BufferAttribute(u,2));mural.renderOrder=3;delete window.IMAGENES_AVENTURA['cueva-mural']
 }
 // ---- los haces de luna, con polvo dentro ----
 const U={hora:ambiente.hora,alto:{value:500},detalle:{value:terreno.detalle}};
 {
  const p=[],c=[],e=[],ej=[],ix=[],mp=[],me=[];
  cab.rayos.forEach(([ax,ay,az,bx,by,bz,r,f],i)=>{
   const k=p.length/3,L=Math.hypot(bx-ax,by-ay,bz-az),dir=[(bx-ax)/L,(by-ay)/L,(bz-az)/L];
   for(const [a,b] of [[-1,0],[1,0],[1,1],[-1,1]]){p.push(ax+(bx-ax)*b*1.03,ay+(by-ay)*b*1.03,az+(bz-az)*b*1.03);c.push(a,b,i*1.7);e.push(r*(1+.18*b),f);ej.push(...dir)}ix.push(k,k+1,k+2,k,k+2,k+3);
   const n=Math.round((mobile?16:34)*Math.min(2,r+.4));for(let j=0;j<n;j++){const u=Math.random(),a=Math.random()*TAU,d=r*.9*Math.sqrt(Math.random());mp.push(lerp(ax,bx,u)+Math.cos(a)*d,lerp(ay,by,u),lerp(az,bz,u)+Math.sin(a)*d);me.push(Math.random(),Math.random(),f)}
  });
  const g=new T.BufferGeometry();for(const [k,v,n] of [['position',p,3],['c',c,3],['ancho',e,2],['eje',ej,3]])g.setAttribute(k,new T.Float32BufferAttribute(v,n));g.setIndex(ix);
  const o=new T.Mesh(g,new T.ShaderMaterial({transparent:true,depthWrite:false,side:T.DoubleSide,blending:T.AdditiveBlending,uniforms:U,
   vertexShader:'attribute vec3 c,eje;attribute vec2 ancho;varying vec3 k;varying float d,f;void main(){k=c;f=ancho.y;vec3 w=(modelMatrix*vec4(position,1.)).xyz,v=w-cameraPosition;d=length(v);w+=normalize(cross(eje,-v))*c.x*ancho.x;gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);}',
   fragmentShader:'varying vec3 k;varying float d,f;uniform float hora;void main(){float x=1.-k.x*k.x,a=x*sqrt(x)*smoothstep(0.,.1,k.y)*smoothstep(1.02,.55,k.y);a*=.62+.22*sin(k.x*6.+k.z*9.+hora*.11)+.16*sin(k.x*15.-k.z*5.-hora*.07);gl_FragColor=vec4(vec3(.42,.58,.74)*a*(.10+.16*f)*smoothstep(1.2,5.,d)*smoothstep(60.,34.,d),1.);\n#include <colorspace_fragment>\n}'}));o.frustumCulled=false;o.renderOrder=5;grupo.add(o);
  const gm=new T.BufferGeometry();gm.setAttribute('position',new T.Float32BufferAttribute(mp,3));gm.setAttribute('e',new T.Float32BufferAttribute(me,3));
  const m=new T.Points(gm,new T.ShaderMaterial({transparent:true,depthWrite:false,blending:T.AdditiveBlending,uniforms:U,
   vertexShader:'attribute vec3 e;uniform float hora,alto;varying float a;void main(){vec3 q=position+vec3(sin(hora*.13+e.x*40.)*.5,sin(hora*.09+e.y*30.)*.8,cos(hora*.11+e.y*50.)*.5);vec4 v=modelViewMatrix*vec4(q,1.);float d=-v.z;a=(.25+.75*pow(.5+.5*sin(hora*.6+e.x*60.),2.))*smoothstep(.5,1.6,d)*smoothstep(26.,12.,d)*(.5+.5*e.z);gl_PointSize=min(12.,alto*.02*(.6+e.y)/max(d,.4));gl_Position=projectionMatrix*v;}',
   fragmentShader:'varying float a;void main(){float r=length(gl_PointCoord-.5)*2.;gl_FragColor=vec4(vec3(.62,.78,.92)*a*.5*pow(max(0.,1.-r),1.6),1.);}'}));m.frustumCulled=false;m.renderOrder=5;grupo.add(m)
 }
 // ---- la salida: la claridad de fuera ----
 {
  const [x,z]=cab.sitios.salida,y=terreno.altura(x,z),g=new T.PlaneGeometry(7,5.4);const o=new T.Mesh(g,new T.ShaderMaterial({depthWrite:false,transparent:true,uniforms:{},vertexShader:'varying vec2 k;void main(){k=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'varying vec2 k;void main(){float r=length(k*vec2(.30,.40));gl_FragColor=vec4(mix(vec3(.62,.72,.80),vec3(.22,.29,.36),smoothstep(.1,1.,r)),smoothstep(1.05,.75,r));\n#include <colorspace_fragment>\n}'}));o.position.set(x,y+1.9,z+3.1);o.rotation.y=PI;o.renderOrder=1;grupo.add(o)
 }
 // ---- el derrumbe: cierra el atajo por el lado de la entrada; desde dentro se deja empujar ----
 const derrumbe=(()=>{
  const [x,z]=cab.sitios.derrumbe,y=terreno.altura(x,z),c=cab.vias['atajo-s'];let k=0,m=1e9;c.forEach((p,i)=>{const d=Math.hypot(p[0]-x,p[1]-z);if(d<m){m=d;k=i}});
  const a=c[Math.max(0,k-1)],b=c[Math.min(c.length-1,k+1)],L=Math.hypot(b[0]-a[0],b[1]-a[1]),dx=(b[0]-a[0])/L,dz=(b[1]-a[1])/L;   // hacia la entrada
  const geo=new T.IcosahedronGeometry(1,LIGERO||mobile?1:2),p=geo.attributes.position,v=vec();for(let i=0;i<p.count;i++){v.fromBufferAttribute(p,i);const q=.72+.5*terreno.ruido(v.x*1.7+9,v.z*1.7+v.y*2.3)+.12*terreno.ruido(v.x*6,v.y*6+v.z*5);p.setXYZ(i,v.x*q,v.y*q*.86,v.z*q)}geo.computeVertexNormals();
  const n=mobile?15:24,mat=terreno.viste(new T.MeshLambertMaterial({color:0x8c877c}),3,.9),o=new T.InstancedMesh(geo,mat,n),R=[],M4=new T.Matrix4(),Q4=new T.Quaternion(),E=new T.Euler();let s=5;const az=()=>(s=(s*16807)%2147483647)/2147483647;
  for(let i=0;i<n;i++){const u=(az()-.5)*2,h=i/n,e=lerp(.78,.4,h)*(.8+.4*az()),w=(az()-.5)*1.5*(1-h*.7);R.push({x:x-dz*u*1.5+dx*w,y:y+.1+h*2.5*(1-.35*Math.abs(u)),z:z+dx*u*1.5+dz*w,e,g:[az()*6,az()*6,az()*6],vx:0,vy:0,vz:0,t:.02+.5*(1-h)*az()})}
  const solido={x,z,r:1.55,tope:y+3.2};let t=-1;terreno.solido(solido);o.frustumCulled=false;o.castShadow=false;grupo.add(o);
  const pinta=()=>{R.forEach((q,i)=>{E.set(...q.g);M4.compose(v.set(q.x,q.y,q.z),Q4.setFromEuler(E),vec(q.e,q.e,q.e));o.setMatrixAt(i,M4)});o.instanceMatrix.needsUpdate=true};pinta();
  const fuera=()=>{solido.r=-9;solido.tope=-1e9;o.visible=false};
  return {x,z,y,dx,dz,get abierto(){return solido.r<0},
   abre(ya){if(solido.r<0)return;solido.r=-9;if(ya){fuera();return}t=0;for(const q of R){const f=1.2+2.2*Math.random();q.vx=dx*f+(Math.random()-.5);q.vz=dz*f+(Math.random()-.5);q.vy=.4+Math.random()}hiss(1.5,500,90,.4);espacio.suena('roca',{x,y,z,vol:1,ritmo:.55,moja:2});espacio.tiembla(60)},
   mueve(dt){if(t<0)return;t+=dt;for(const q of R){if(t<q.t)continue;q.vy-=9.8*dt;q.x+=q.vx*dt;q.y+=q.vy*dt;q.z+=q.vz*dt;q.g[0]+=q.vx*dt*1.6;q.g[2]+=q.vz*dt*1.6;const h=terreno.altura(q.x,q.z)+q.e*.35;if(q.y<h){q.y=h;if(q.vy<-1.6)hiss(.09,900,200,.05);q.vy*=-.22;q.vx*=.72;q.vz*=.72}if(t>3)q.e*=Math.exp(-dt*1.4)}pinta();if(t>7){t=-1;o.visible=false}}}
 })();
 // ---- qué se ve desde aquí ----
 const VE=D.u8(cab.ve),C=cab.casillas,P=cab.partes,bytes=Math.ceil(P*P/8),ahora=new Uint8Array(bytes),celda=(x,z)=>(clamp((z/LADO+.5)*C|0,0,C-1)*C+clamp((x/LADO+.5)*C|0,0,C-1))*bytes;let ultima=-1,otra=-1;
 const seVe=k=>ahora[k>>3]>>(k&7)&1,de=(x,z)=>clamp((z/LADO+.5)*P|0,0,P-1)*P+clamp((x/LADO+.5)*P|0,0,P-1);
 function mira(){
  let a=celda(cam.position.x,cam.position.z);const b=celda(pos.x,pos.z);if(a===ultima&&b===otra)return;ultima=a;otra=b;let n=0;for(let i=0;i<bytes;i++)n|=VE[a+i];if(!n)a=b;n=0;for(let i=0;i<bytes;i++)n|=ahora[i]=VE[a+i]|(a===b?0:VE[b+i]);
  if(!n)ahora.fill(255);for(const [k,o] of trozos)o.visible=!!seVe(k);if(mural)mural.visible=!!seVe(de(cab.mural.x,cab.mural.z+2))||Math.hypot(cam.position.x-cab.mural.x,cam.position.z-cab.mural.z)<34;
  const lado=P/Math.round(Math.sqrt(terreno.trozos.length));for(const t of terreno.trozos){let v=false;for(let j=0;j<lado;j++)for(let i=0;i<lado;i++)v||=!!seVe((t.j*lado+j)*P+t.i*lado+i);t.malla.visible=v}
 }
 function actualiza(dt){U.alto.value=canvas.height;mira();derrumbe.mueve(dt)}
 return {actualiza,grupo,trozos,mural,derrumbe,luces,oculto:(x,z)=>!seVe(de(x,z)),techo:MAPA.techoEn,get seVen(){let n=0;for(const o of trozos.values())n+=o.visible;return n}}
})();

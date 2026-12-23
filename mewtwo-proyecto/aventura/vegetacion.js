// Vegetación del bosque: árboles, arbustos, helechos, rocas, troncos caídos y hierba. Todo se genera al cargar, sin archivos.
// Cada planta tiene una malla de cerca y otra sencilla de lejos; «refresca» decide cuál se dibuja según dónde esté el jugador.
const vegetacion=(()=>{
 const {azar,ruido,fbm,altura,gradiente,solido,dCamino,dRio,eLaguna,LADO,N,PASO}=terreno;
 const U={hora:{value:0},jugador:{value:vec()},talla:{value:.6},haciaSol:{value:vec(0,1,0)},detalle:{value:terreno.detalle}};
 const entre=(a,b)=>a+(b-a)*azar(),tono=h=>new T.Color(h),mezclaC=(a,b,t)=>a.clone().lerp(b,clamp(t));

 // ---- atlas: hojas, rama de pino, helecho y corteza (en grises: el color lo pone cada planta) ----
 const atlas=(()=>{
  const n=1024,q=512,lienzo=document.createElement('canvas');lienzo.width=lienzo.height=n;const c=lienzo.getContext('2d',{willReadFrequently:true});
  const gris=v=>`rgb(${v},${v},${v})`;
  c.lineCap='round';
  // hojas
  c.save();c.translate(256,256);
  for(let i=0;i<74;i++){
   const a=azar()*TAU,r=Math.sqrt(azar())*172,l=entre(52,82),v=Math.round(lerp(120,252,i/74)*entre(.9,1));
   c.save();c.translate(Math.cos(a)*r,Math.sin(a)*r);c.rotate(a+entre(-1,1));
   c.fillStyle=gris(Math.min(255,v));c.beginPath();c.moveTo(-l*.5,0);c.quadraticCurveTo(-l*.05,-l*.42,l*.5,0);c.quadraticCurveTo(-l*.05,l*.42,-l*.5,0);c.fill();
   c.strokeStyle=gris(Math.round(v*.78));c.lineWidth=2.4;c.beginPath();c.moveTo(-l*.5,0);c.lineTo(l*.4,0);c.stroke();c.restore()
  }
  c.restore();
  // rama de pino: nace abajo y termina arriba
  c.save();c.translate(q+256,506);
  const aguja=(x,y,a,l,v)=>{c.strokeStyle=gris(v);c.lineWidth=3.4;c.beginPath();c.moveTo(x,y);c.lineTo(x+Math.sin(a)*l,y-Math.cos(a)*l);c.stroke()};
  for(let i=0;i<17;i++){
   const y=-20-i*27,l=lerp(222,34,i/16);
   for(const s of [-1,1]){
    const a=s*entre(.86,1.08);
    for(let k=0;k<=15;k++){const f=k/15,x=Math.sin(a)*l*f,yy=y-Math.cos(a)*l*f*.72;for(const t of [-1,1])aguja(x,yy,a+t*entre(.5,.95),entre(20,36)*(1-.4*f),Math.round(entre(165,255)))}
    c.strokeStyle=gris(140);c.lineWidth=3;c.beginPath();c.moveTo(0,y);c.lineTo(Math.sin(a)*l,y-Math.cos(a)*l*.72);c.stroke();
   }
   aguja(0,y,entre(-.2,.2),36,215)
  }
  c.strokeStyle=gris(96);c.lineWidth=9;c.beginPath();c.moveTo(0,0);c.lineTo(0,-440);c.stroke();c.restore();
  // helecho
  c.save();c.translate(256,q+506);
  for(let i=0;i<24;i++){
   const y=-14-i*20,l=205*Math.sin(Math.PI*clamp(.16+.84*(1-i/24)))**.8*(i<3?.7:1)*(1-i/29);
   for(const s of [-1,1]){c.fillStyle=gris(Math.round(entre(165,250)));c.beginPath();c.moveTo(0,y+7);c.quadraticCurveTo(s*l*.55,y-30,s*l,y-34);c.quadraticCurveTo(s*l*.5,y+9,0,y-9);c.fill()}
  }
  c.strokeStyle=gris(150);c.lineWidth=7;c.beginPath();c.moveTo(0,0);c.lineTo(0,-484);c.stroke();c.restore();
  // corteza
  c.fillStyle=gris(168);c.fillRect(q,q,q,q);c.save();c.beginPath();c.rect(q,q,q,q);c.clip();
  for(let i=0;i<620;i++){const x=q+azar()*q,y=q+azar()*q-60,l=entre(40,170);c.strokeStyle=i%3?`rgba(48,44,40,${entre(.1,.4)})`:`rgba(255,250,240,${entre(.06,.24)})`;c.lineWidth=entre(2,8);c.beginPath();c.moveTo(x,y);c.bezierCurveTo(x+entre(-9,9),y+l*.3,x+entre(-9,9),y+l*.7,x+entre(-7,7),y+l);c.stroke()}
  c.restore();
  // Los píxeles transparentes toman un gris medio: así el borde de las hojas no se ve negro de lejos
  const d=c.getImageData(0,0,n,n).data,px=new Uint8Array(d.length);
  for(let i=0;i<d.length;i+=4){const v=d[i+3]<12?178:d[i];px[i]=px[i+1]=px[i+2]=v;px[i+3]=d[i+3]}
  const t=new T.DataTexture(px,n,n);t.colorSpace=T.SRGBColorSpace;t.magFilter=T.LinearFilter;t.minFilter=T.LinearMipMapLinearFilter;t.generateMipmaps=true;
  t.anisotropy=Math.min(gfx.aniso,4);t.needsUpdate=true;return t
 })();

 // ---- materiales ----
 // Lo que se interpone entre la cámara y el personaje se deshace en puntos, para no perderlo de vista.
 const DESPEJA=`
  {vec3 rj=jugador-cameraPosition;float lj=length(rj);rj/=lj;vec3 ap=vMundo-cameraPosition;float tj=dot(ap,rj);
  float an=talla*clamp((lj-tj)*.6,0.,1.),tapa=an>.12*talla?1.-smoothstep(.6*an,1.25*an,length(ap-rj*tj)):0.;tapa=max(tapa,1.-smoothstep(.3,.8,length(ap)));
  if(tapa>fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))+.004)discard;}`;
 const NORMAL='vec3 normal=normalize(vNormal);vec3 nonPerturbedNormal=normal;float faceDirection=1.;';
 const CABEZA='varying vec3 vMundo;uniform vec3 jugador,haciaSol;uniform float talla,hora;\n';
 const follaje=new T.MeshLambertMaterial({map:atlas,vertexColors:true,side:T.DoubleSide,alphaTest:.42});
 follaje.onBeforeCompile=s=>{
  Object.assign(s.uniforms,U);
  s.vertexShader='attribute float viento;varying vec3 vMundo;varying float vHoja;uniform float hora;\n'+s.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
   vHoja=step(.001,viento);
   {float f=instanceMatrix[3].x*.21+instanceMatrix[3].z*.17;
   transformed.xz+=viento*(vec2(sin(hora*1.1+f),cos(hora*.83+f*1.3))*.07+vec2(sin(hora*2.9+position.y*1.7+position.x*2.+f),cos(hora*2.5+position.z*2.3+f))*.032);}`)
   .replace('#include <project_vertex>','#include <project_vertex>\nvMundo=(modelMatrix*instanceMatrix*vec4(transformed,1.)).xyz;');
  s.fragmentShader='varying float vHoja;\n'+CABEZA+s.fragmentShader
   .replace('#include <map_fragment>',DESPEJA+`
   #include <map_fragment>
   {vec2 tx=dFdx(vMapUv)*1024.,ty=dFdy(vMapUv)*1024.;diffuseColor.a*=1.+max(0.,.5*log2(max(dot(tx,tx),dot(ty,ty))))*.3;}`)
   .replace('#include <normal_fragment_begin>',NORMAL)
   .replace('#include <opaque_fragment>',`outgoingLight+=diffuseColor.rgb*vec3(1.,.93,.55)*vHoja*(.1+1.15*pow(max(0.,dot(normalize(vMundo-cameraPosition),haciaSol)),5.));
   #include <opaque_fragment>`)
 };
 const sombraHojas=new T.MeshDepthMaterial({depthPacking:T.RGBADepthPacking,map:atlas,alphaTest:.5,side:T.DoubleSide});
 const roca=new T.MeshLambertMaterial({vertexColors:true});
 roca.onBeforeCompile=s=>{
  Object.assign(s.uniforms,U);
  s.vertexShader='varying vec3 vMundo;varying vec3 vPd;varying vec3 vNd;\n'+s.vertexShader.replace('#include <project_vertex>',`#include <project_vertex>
   vMundo=(modelMatrix*instanceMatrix*vec4(transformed,1.)).xyz;vPd=(instanceMatrix*vec4(transformed,1.)).xyz;vNd=normalize(mat3(instanceMatrix)*objectNormal);`);
  s.fragmentShader='varying vec3 vPd;varying vec3 vNd;uniform sampler2D detalle;\n'+CABEZA+s.fragmentShader.replace('#include <map_fragment>',DESPEJA+`
   vec3 w3=pow(abs(vNd),vec3(3.));w3/=w3.x+w3.y+w3.z;
   float pr=texture2D(detalle,vPd.zy*.37).b*w3.x+texture2D(detalle,vPd.xz*.37).b*w3.y+texture2D(detalle,vPd.xy*.37).b*w3.z;
   pr=pr*.62+.38*(texture2D(detalle,vPd.zy*1.7).g*w3.x+texture2D(detalle,vPd.xz*1.7).g*w3.y+texture2D(detalle,vPd.xy*1.7).g*w3.z);
   float mu=smoothstep(.42,.72,vNd.y+(texture2D(detalle,vPd.xz*.23).a-.5)*.9);
   diffuseColor.rgb*=.5+.95*pr;
   diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.13,.23,.055)*(.6+.9*texture2D(detalle,vPd.xz*.6).r),mu*.88);`)
 };

 // ---- taller de mallas ----
 const CUADRO={hojas:[0,0],pino:[.5,0],helecho:[0,.5],corteza:[.5,.5]};
 function taller(){
  const p=[],n=[],u=[],c=[],w=[],ix=[];
  const punto=(x,y,z,nx,ny,nz,q,a,b,col,v=0)=>{p.push(x,y,z);n.push(nx,ny,nz);u.push(CUADRO[q][0]+.004+a*.492,CUADRO[q][1]+.004+b*.492);c.push(col.r,col.g,col.b);w.push(v);return w.length-1};
  // carta: centro, medio ancho (R), medio alto (A), normal para la luz
  const carta=(o,R,A,nor,q,col,v)=>{const k=w.length;for(const [a,b] of [[-1,1],[1,1],[1,-1],[-1,-1]])punto(o.x+R.x*a+A.x*b,o.y+R.y*a+A.y*b,o.z+R.z*a+A.z*b,nor.x,nor.y,nor.z,q,a*.5+.5,.5-b*.5,col,v);ix.push(k,k+1,k+2,k,k+2,k+3)};
  // tubo de corteza por los puntos {x,y,z,r}; «raiz» ensancha la base en gajos
  const tubo=(pts,lados,col,raiz=0,largo=2.6)=>{
   const eje=vec(),X=vec(),Y=vec(),d=vec();let s=0;const base=w.length;
   pts.forEach((o,i)=>{
    const a=pts[Math.max(0,i-1)],b=pts[Math.min(pts.length-1,i+1)];eje.set(b.x-a.x,b.y-a.y,b.z-a.z).normalize();
    X.set(Math.abs(eje.x)>.9?0:1,0,Math.abs(eje.x)>.9?1:0);X.addScaledVector(eje,-X.dot(eje)).normalize();Y.crossVectors(eje,X);
    if(i)s+=Math.hypot(o.x-a.x,o.y-a.y,o.z-a.z);
    const f=1-Math.abs(((s/largo)%2)-1);
    for(let k=0;k<=lados;k++){
     const t=k/lados*TAU,g=raiz&&i<3?1+raiz*[1,.42,.12][i]*(.55+.75*Math.max(0,Math.cos(t*5+1))):1,r=o.r*g;
     d.copy(X).multiplyScalar(Math.cos(t)).addScaledVector(Y,Math.sin(t));
     punto(o.x+d.x*r,o.y+d.y*r,o.z+d.z*r,d.x,d.y,d.z,'corteza',1-Math.abs(k/lados*2-1),f,o.col||col)
    }
    if(i)for(let k=0;k<lados;k++){const q=base+(i-1)*(lados+1)+k,m=q+lados+1;ix.push(q,q+1,m,q+1,m+1,m)}
   })
  };
  // copa: bolas de hojas {x,y,z,r}
  const copa=(bolas,cartas,tam,oscuro,claro,v=1)=>{
   const m=vec();bolas.forEach(b=>m.add(b));m.multiplyScalar(1/bolas.length);
   const y0=Math.min(...bolas.map(b=>b.y-b.r)),y1=Math.max(...bolas.map(b=>b.y+b.r)),d=vec(),o=vec(),nor=vec(),f=vec(),R=vec(),A=vec();
   for(const b of bolas)for(let i=0;i<cartas;i++){
    const y=1-(i+.5)/cartas*1.72,s=Math.sqrt(Math.max(0,1-y*y)),a=i*2.39996+b.x*3;
    d.set(Math.cos(a)*s+entre(-.18,.18),y+entre(-.12,.12),Math.sin(a)*s+entre(-.18,.18)).normalize();
    o.set(b.x,b.y,b.z).addScaledVector(d,b.r*entre(.7,1));
    nor.copy(o).sub(m).normalize().multiplyScalar(.7).addScaledVector(d,.75);nor.y+=.3;nor.normalize();
    f.set(d.x+entre(-.75,.75),d.y+entre(-.75,.75),d.z+entre(-.75,.75)).normalize();
    R.set(azar()-.5,azar()-.5,azar()-.5).cross(f).normalize();A.crossVectors(f,R);const q=tam*entre(.42,.6);R.multiplyScalar(q);A.multiplyScalar(q);
    const k=.5*clamp(.5+.6*d.y)+.5*ramp(o.y,y0,y1);
    carta(o,R,A,nor,'hojas',mezclaC(oscuro,claro,k*entre(.8,1.15)),v)
   }
  };
  const fin=()=>{const g=new T.BufferGeometry();for(const [k,a,t] of [['position',p,3],['normal',n,3],['uv',u,2],['color',c,3],['viento',w,1]])g.setAttribute(k,new T.Float32BufferAttribute(a,t));g.setIndex(ix);return g};
  return {carta,tubo,copa,fin}
 }
 const corteza=tono(0x8a6f55),cortezaPino=tono(0x7b5a48),abedul=tono(0xe9e4d6);

 function roble(lejos){
  const t=taller(),alto=entre(3.4,4.2),dx=entre(-.5,.5),dz=entre(-.5,.5),bolas=[vec(dx*1.2,alto+2.9,dz*1.2)];bolas[0].r=2.25;
  const nb=6,g0=azar()*TAU;
  for(let i=0;i<nb;i++){const a=g0+i/nb*TAU+entre(-.25,.25),r=entre(1.8,2.5),b=vec(dx+Math.cos(a)*r,alto+entre(.5,1.9),dz+Math.sin(a)*r);b.r=entre(1.45,1.95);bolas.push(b)}
  t.tubo([{x:0,y:-.4,z:0,r:.36},{x:0,y:.25,z:0,r:.32},{x:dx*.12,y:1,z:dz*.12,r:.28},{x:dx*.6,y:alto*.65,z:dz*.6,r:.235},{x:dx,y:alto+.7,z:dz,r:.15}].filter((o,i)=>!lejos||i!==2),lejos?5:10,corteza,lejos?0:.8);
  if(!lejos)for(const b of bolas.slice(1,5))t.tubo([{x:dx*.6,y:alto*.6,z:dz*.6,r:.12},{x:lerp(dx*.7,b.x,.5),y:lerp(alto*.7,b.y,.42),z:lerp(dz*.7,b.z,.5),r:.085},{x:b.x,y:b.y,z:b.z,r:.03}],5,corteza);
  t.copa(bolas,lejos?11:mobile?30:44,lejos?2.35:1.28,tono(0x2f5a28),tono(0x9fc552));return t.fin()
 }
 function pino(lejos){
  const t=taller(),alto=11,pisos=lejos?8:mobile?12:15,o=vec(),R=vec(),A=vec(),nor=vec(),f=vec(),osc=tono(0x3d6b4c),cla=tono(0x9cc472);
  t.tubo([{x:0,y:-.4,z:0,r:.3},{x:0,y:.25,z:0,r:.26},{x:0,y:1,z:0,r:.23},{x:.05,y:5.5,z:0,r:.15},{x:0,y:alto,z:0,r:.02}].filter((q,i)=>!lejos||i!==2),lejos?5:8,cortezaPino,lejos?0:.6);
  for(let i=0;i<pisos;i++){
   const k=i/(pisos-1),y=lerp(2.7,alto-.35,k**.93),l=lerp(2.75,.5,k**.85)*entre(.9,1.08),n=Math.round(lerp(lejos?6:9,lejos?3:4,k)),g=i*1.31;
   for(let j=0;j<n;j++){
    const a=g+j/n*TAU+entre(-.14,.14),cae=lerp(.42,-.2,k)+entre(-.07,.07);f.set(Math.cos(a)*Math.cos(cae),-Math.sin(cae),Math.sin(a)*Math.cos(cae));
    A.copy(f).multiplyScalar(l*.5);o.set(0,y,0).addScaledVector(f,l*.5);nor.set(f.x*.7,.62,f.z*.7).normalize();
    // dos mitades en tejado: la rama tiene volumen vista desde cualquier lado
    const lado=vec(-Math.sin(a),0,Math.cos(a)),col=mezclaC(osc,cla,.15+.75*k*entre(.7,1.15)+.12*azar());
    for(const s of lejos?[0]:[-1,1]){R.copy(lado).multiplyScalar(l*(lejos?.46:.38));R.y+=s*l*.17;t.carta(o,R,A,nor,'pino',col,.35+.5*k)}
   }
  }
  return t.fin()
 }
 function abedulAlto(lejos){
  const t=taller(),dx=entre(-.7,.7),dz=entre(-.4,.4),bolas=[];
  for(let i=0;i<6;i++){const k=i/5,b=vec(dx*(.5+k*.5)+entre(-.8,.8)*(1-k*.6),4+k*3.6,dz+entre(-.8,.8)*(1-k*.6));b.r=lerp(1.25,.8,k);bolas.push(b)}
  t.tubo([0,.25,.9,2.4,4.6,7.4].filter((y,i)=>!lejos||i!==2).map((y,i,l)=>({x:dx*(y/7.4)**1.5,y:i?y:-.4,z:dz*(y/7.4)**1.5,r:lerp(.17,.03,i/(l.length-1)),col:i<2?tono(0x8d857a):abedul})),lejos?5:8,abedul,lejos?0:.5,1.3);
  t.copa(bolas,lejos?8:mobile?22:32,lejos?1.75:.98,tono(0x4f8436),tono(0xbfd968),1.25);return t.fin()
 }
 function arbolViejo(){
  const t=taller(),bolas=[],col=tono(0x7f6a55);
  const pts=[{x:0,y:-.8,z:0,r:1.75},{x:0,y:.5,z:0,r:1.55},{x:.1,y:1.9,z:0,r:1.3},{x:.35,y:4.4,z:.2,r:1.12},{x:.1,y:7.2,z:.5,r:.95},{x:-.5,y:10,z:.3,r:.6}];
  t.tubo(pts,22,col,.95,3.4);
  for(let i=0;i<9;i++){
   const a=i/9*TAU+entre(-.2,.2),y=lerp(5.2,9.4,(i*4%9)/9),l=entre(4.4,6.6),e=vec(Math.cos(a)*l,y+entre(2,3.6),Math.sin(a)*l);
   t.tubo([{x:.1,y,z:.3,r:.44},{x:e.x*.42,y:y+.75,z:e.z*.42,r:.33},{x:e.x*.75,y:lerp(y,e.y,.62),z:e.z*.75,r:.2},{x:e.x,y:e.y,z:e.z,r:.07}],8,col,0,3);
   const b=e.clone();b.r=entre(2.1,2.9);bolas.push(b)
  }
  for(let i=0;i<5;i++){const a=i/5*TAU,b=vec(Math.cos(a)*2.4-.3,12.4+entre(-.4,1.1),Math.sin(a)*2.4);b.r=2.7;bolas.push(b)}
  // raíces que salen del suelo
  for(let i=0;i<8;i++){const a=i/8*TAU+entre(-.2,.2),l=entre(3,4.6);t.tubo([{x:Math.cos(a)*1.1,y:.9,z:Math.sin(a)*1.1,r:.42},{x:Math.cos(a)*2.1,y:.22,z:Math.sin(a)*2.1,r:.27},{x:Math.cos(a+.15)*l*.8,y:.03,z:Math.sin(a+.15)*l*.8,r:.17},{x:Math.cos(a+.3)*l,y:-.22,z:Math.sin(a+.3)*l,r:.06}],7,col)}
  t.copa(bolas,mobile?44:72,1.75,tono(0x2c5530),tono(0xa9c65a),1.1);return t.fin()
 }
 function arbusto(){const t=taller(),b=[vec(0,.42,0),vec(.48,.32,.12),vec(-.4,.3,.24)];b[0].r=.52;b[1].r=.4;b[2].r=.38;t.copa(b,13,.68,tono(0x35612c),tono(0x8fb94c),.5);return t.fin()}
 function helecho(){
  const t=taller(),R=vec(),A=vec(),o=vec(),nor=vec(),n=8;
  for(let i=0;i<n;i++){
   const a=i/n*TAU+entre(-.25,.25),l=entre(.62,.85),dir=vec(Math.cos(a),0,Math.sin(a)),sube=entre(.5,.75);
   A.copy(dir).multiplyScalar(l*.5);A.y=l*.5*sube;o.copy(A);o.y+=.02;R.set(-dir.z,0,dir.x).multiplyScalar(l*.27);nor.set(dir.x*.35,.9,dir.z*.35).normalize();
   t.carta(o,R,A,nor,'helecho',mezclaC(tono(0x3e6d2c),tono(0x93bd4d),azar()),.4)
  }
  return t.fin()
 }
 function tronco(l,r){   // caído a lo largo de X
  const t=taller(),pts=[];for(let i=0;i<=8;i++)pts.push({x:(i/8-.5)*l,y:Math.sin(i*1.7)*r*.05,z:Math.sin(i*1.1)*r*.09,r:r*(1+.07*Math.sin(i*2.3))*(i%8?1:.94)});
  t.tubo([{...pts[0],r:.01,col:tono(0xb99467)},{...pts[0],col:tono(0xb99467)},...pts,{...pts[8],col:tono(0xb99467)},{...pts[8],r:.01,col:tono(0xb99467)}],12,tono(0x7a624c),0,1.7);return t.fin()
 }
 // piedra: icosaedro deformado; «plana» recorta la parte de arriba para poder subirse
 function piedra(det,sem,sx,sy,sz,plana=9){
  const g=new T.IcosahedronGeometry(1,det),p=g.attributes.position,col=[],v=vec(),w=vec();
  for(let i=0;i<p.count;i++){
   v.fromBufferAttribute(p,i);w.copy(v);
   const k=1+(ruido(v.x*1.5+sem,v.y*1.5+v.z*1.7+sem)-.5)*.62+(ruido(v.x*3.7+sem*2,v.z*3.7-v.y*3)-.5)*.2;
   v.multiplyScalar(k);v.set(v.x*sx,Math.min(v.y*sy,plana+.03*w.x),v.z*sz);p.setXYZ(i,v.x,v.y,v.z);
   const q=.36+.1*w.y+.07*ruido(w.x*4+sem,w.z*4);col.push(q,q*.985,q*.93)
  }
  // Normales suaves: los vértices del icosaedro vienen repetidos en cada cara
  g.computeVertexNormals();const nn=g.attributes.normal,junta=new Map();
  for(let i=0;i<p.count;i++){const k=[p.getX(i),p.getY(i),p.getZ(i)].map(x=>x.toFixed(3)).join();const s=junta.get(k)||vec();s.add(w.fromBufferAttribute(nn,i));junta.set(k,s)}
  for(let i=0;i<p.count;i++){w.copy(junta.get([p.getX(i),p.getY(i),p.getZ(i)].map(x=>x.toFixed(3)).join())).normalize().multiplyScalar(.6).add(v.fromBufferAttribute(nn,i).multiplyScalar(.4)).normalize();nn.setXYZ(i,w.x,w.y,w.z)}
  g.setAttribute('color',new T.Float32BufferAttribute(col,3));return g
 }

 // ---- capas: cada una dibuja de golpe todas sus plantas ----
 const grupo=new T.Group(),capas=[],PO=new T.Object3D();
 function capa(cerca,lejos,mat,{corte,max=1e9,sombra=true}){
  const k={cerca,lejos,mat,corte,max,sombra,items:[]};capas.push(k);
  k.pon=(x,y,z,giro,esc,tinte,rx=0,rz=0,ey=esc)=>{PO.position.set(x,y,z);PO.rotation.set(rx,giro,rz,'YXZ');PO.scale.set(esc,ey,esc);PO.updateMatrix();k.items.push({x,z,m:PO.matrix.clone(),c:tinte||new T.Color(1,1,1)})};
  return k
 }
 const corte=mobile?19:34,ultra=gfx.preset==='ultra'||gfx.preset==='alta'?1.3:gfx.preset==='baja'?.7:1;
 const robles=[0,1,2].map(()=>capa(roble(false),roble(true),follaje,{corte:corte*ultra})),pinos=[0,1].map(()=>capa(pino(false),pino(true),follaje,{corte:corte*ultra})),abedules=[0,1].map(()=>capa(abedulAlto(false),abedulAlto(true),follaje,{corte:corte*ultra}));
 const viejo=capa(arbolViejo(),null,follaje,{corte:1e9}),arbustos=capa(arbusto(),null,follaje,{corte:mobile?34:60}),helechos=capa(helecho(),null,follaje,{corte:mobile?22:40,sombra:false});
 const troncos=capa(tronco(4.2,.34),null,follaje,{corte:80}),puente=capa(tronco(13,.52),null,follaje,{corte:1e9});
 const rocas=[1,2,3].map(i=>capa(piedra(2,i*7.3,1,.8,.9,.6),piedra(1,i*7.3,1,.8,.9,.6),roca,{corte:26})),menhires=[1,2].map(i=>capa(piedra(3,i*3.9+20,.52,1.55,.36),null,roca,{corte:1e9}));

 // ---- siembra ----
 const sombras=[],hue=(a,b)=>new T.Color().setRGB(entre(a,b),entre(.86,1.08),entre(.75,1.05));
 const lejosDe=(x,z,id,r)=>{const l=terreno.LUGARES.find(q=>q.id===id);return Math.hypot(x-l.x,z-l.z)>r};
 const vista=(x,z)=>{const dx=x+44,dz=z+26,d=Math.hypot(dx,dz);return d>30||(dx*.96-dz*.27)/(d||1)<.8};   // sin árboles delante del mirador
 const libre=(x,z,r)=>dCamino(x,z)>r+.9&&Math.hypot(x,z)>8+r&&lejosDe(x,z,'circulo',9.5+r)&&lejosDe(x,z,'arbol',13+r)&&lejosDe(x,z,'mirador',6.5+r)&&dRio(x,z)>4.4;
 {
  const paso=4.5,L=92;
  for(let gx=-L;gx<L;gx+=paso)for(let gz=-L;gz<L;gz+=paso){
   const x=gx+azar()*paso*.86,z=gz+azar()*paso*.86,r=Math.hypot(x,z),d=fbm(x/22+9,z/22,2),q=azar();
   if(r>96||!libre(x,z,.9)||!vista(x,z)||q>(r>66?.94:lerp(.3,.98,ramp(d,.3,.62))))continue;
   const h=altura(x,z),g=gradiente(x,z),m=Math.hypot(g.x,g.z);if(h<.5||m>(r>70?3:1.05)||eLaguna(x,z)<1.22)continue;
   const mezcla=fbm(x/30+60,z/30+8,2)+(h>7?.24:0)+(azar()-.5)*.16;
   let tipo,esc;
   if(mezcla>.56){tipo=pinos[azar()*2|0];esc=entre(.78,1.32)}else if(mezcla<.36){tipo=abedules[azar()*2|0];esc=entre(.85,1.25)}else{tipo=robles[azar()*3|0];esc=entre(.82,1.4)}
   tipo.pon(x,h-.05,z,azar()*TAU,esc,hue(.8,1.12),entre(-.04,.04),entre(-.04,.04),esc*entre(.92,1.12));
   if(r<84)solido({x,z,r:.36*esc});
   sombras.push({x:x+.3,z:z+.5,r:(pinos.includes(tipo)?2.7:3.5)*esc,f:.5})
  }
 }
 {const l=terreno.LUGARES[4],h=altura(l.x-2,l.z+2);viejo.pon(l.x-2,h,l.z+2,1.1,1,new T.Color(1,1,1));solido({x:l.x-2,z:l.z+2,r:1.85});sombras.push({x:l.x-2,z:l.z+2,r:9.5,f:.55})}
 for(let i=0;i<(mobile?230:420);i++){const x=entre(-80,80),z=entre(-80,80),h=altura(x,z);if(h<.6||!libre(x,z,.2)||fbm(x/9,z/9+30,2)<.47)continue;const e=entre(.65,1.35);arbustos.pon(x,h-.06,z,azar()*TAU,e,hue(.8,1.15));sombras.push({x,z,r:1.2*e,f:.42})}
 for(let i=0;i<(mobile?900:1900);i++){const x=entre(-80,80),z=entre(-80,80),h=altura(x,z);if(h<.35||dCamino(x,z)<1.1||Math.hypot(x,z)<5||fbm(x/7+80,z/7,2)<.5)continue;const g=gradiente(x,z);helechos.pon(x,h-.03,z,azar()*TAU,entre(.6,1.35),hue(.8,1.1),clamp(g.z,-.7,.7)*.7,clamp(-g.x,-.7,.7)*.7)}
 // Rocas: sueltas por el bosque, en la orilla, en el vado y en las cuestas
 function unaRoca(x,z,e,hunde=.12){
  const h=altura(x,z);rocas[azar()*3|0].pon(x,h-hunde*e,z,azar()*TAU,e,new T.Color().setScalar(entre(.85,1.15)));sombras.push({x,z,r:1.5*e,f:.4});
  if(e>.3)solido({x,z,r:.82*e,alto:h-hunde*e+.6*e})
 }
 for(let i=0;i<330;i++){
  const x=entre(-82,82),z=entre(-82,82),g=gradiente(x,z),m=Math.hypot(g.x,g.z),h=altura(x,z),orilla=Math.abs(h)<.3;
  if(dCamino(x,z)<1.7||Math.hypot(x,z)<4||!lejosDe(x,z,'circulo',9)||Math.abs(z-20)<4&&dRio(x,z)<9||h<-.6||!(orilla||m>.6||azar()<.24))continue;
  unaRoca(x,z,entre(.2,.55)+(azar()<.22?entre(.5,1.3):0),entre(.05,.3))
 }
 for(const [x,z,e] of [[31.4,17.4,.7],[33.2,23.3,.8],[36.3,17,.9],[37.4,22.8,.6],[-46.6,-29,1.5],[-48.6,-25.6,1.2],[-42,-30.5,.9],[4.9,-4.6,1.1],[6.1,-3.6,.55],[-6.6,3.8,.7]])unaRoca(x,z,e);
 // Círculo de piedras
 {
  const l=terreno.LUGARES[5];
  for(let i=0;i<9;i++){
   if(i===4)continue;const a=i/9*TAU+.3,x=l.x+Math.cos(a)*6.4,z=l.z+Math.sin(a)*6.4,h=altura(x,z),e=entre(.9,1.35);if(dCamino(x,z)<1.1)continue;
   menhires[i%2].pon(x,h+e*1.05,z,-a+PI/2+entre(-.2,.2),e,new T.Color(1,1,1.03),entre(-.09,.09),entre(-.09,.09));solido({x,z,r:.52*e});sombras.push({x,z,r:1.4*e,f:.45})
  }
  const a=4/9*TAU+.3,x=l.x+Math.cos(a)*6.2,z=l.z+Math.sin(a)*6.2;menhires[0].pon(x,altura(x,z)+.2,z,.4,1.15,new T.Color(1,1,1),0,PI/2-.06);solido({a:[x-1.5*Math.cos(.4),z+1.5*Math.sin(.4)],b:[x+1.5*Math.cos(.4),z-1.5*Math.sin(.4)],r:.5,altoA:altura(x,z)+.62,altoB:altura(x,z)+.62});
  unaRoca(l.x,l.z,1.25,.3)
 }
 // Troncos caídos en el bosque y el que cruza el río
 function caido(k,x,z,giro,largo,r,ya,yb){
  const cx=Math.cos(giro)*largo/2,cz=-Math.sin(giro)*largo/2,a=[x-cx,z-cz],b=[x+cx,z+cz],ha=ya??altura(...a)+r*.55,hb=yb??altura(...b)+r*.55;
  k.pon(x,(ha+hb)/2,z,giro,1,new T.Color(1,1,1),0,Math.atan2(hb-ha,largo));solido({a,b,r:r*.92,altoA:ha+r*.94,altoB:hb+r*.94});sombras.push({x,z,r:largo*.42,f:.25})
 }
 for(const [x,z,g] of [[-14,-7,.5],[13,3,1.9],[-27,-10,2.4],[-12,21,.9],[8,-24,2.8],[45,-12,.7],[42,22,2.2],[-30,24,1.3]])caido(troncos,x,z,g,4.2,.34);
 {  // cruza el río de través, a ras de las dos orillas
  const g=.685,x=terreno.rioX(-9),c=Math.cos(g),n=Math.sin(g),y=s=>Math.max(.1,Math.min(altura(x+s*c*6.6,-9-s*n*6.6),altura(x+s*c*5.8,-9-s*n*5.8))-.24);
  caido(puente,x,-9,g,13,.52,y(-1),y(1))
 }
 terreno.pinta(sombras);

 for(const k of capas){
  const hace=g=>{const o=new T.InstancedMesh(g,k.mat,Math.max(1,k.items.length));o.frustumCulled=false;o.count=0;o.instanceMatrix.setUsage(T.DynamicDrawUsage);o.setColorAt(0,new T.Color(1,1,1));o.receiveShadow=true;if(k.mat===follaje)o.customDepthMaterial=sombraHojas;grupo.add(o);return o};
  k.a=hace(k.cerca);k.a.castShadow=k.sombra;if(k.lejos)k.b=hace(k.lejos)
 }
 // Reparte cada planta entre la malla de cerca y la de lejos. Lo que queda a la espalda no se dibuja.
 let ux=1e9,uz=1e9,uy=1e9;
 function refresca(fuerza=false){
  const dx=-Math.sin(camYaw),dz=-Math.cos(camYaw),giro=Math.abs(Math.atan2(Math.sin(camYaw-uy),Math.cos(camYaw-uy)));
  if(!fuerza&&giro<.12&&Math.hypot(pos.x-ux,pos.z-uz)<1.5)return;ux=pos.x;uz=pos.z;uy=camYaw;
  for(const k of capas){
   let a=0,b=0;
   for(const q of k.items){
    const x=q.x-ux,z=q.z-uz,d=Math.hypot(x,z);
    if(d>16&&(x*dx+z*dz)/d<-.05)continue;
    if(d<k.corte){k.a.setMatrixAt(a,q.m);k.a.setColorAt(a++,q.c)}else if(k.b){k.b.setMatrixAt(b,q.m);k.b.setColorAt(b++,q.c)}
   }
   for(const [o,n] of [[k.a,a],[k.b,b]])if(o){o.count=n;o.visible=n>0;o.instanceMatrix.needsUpdate=o.instanceColor.needsUpdate=true}
  }
 }

 // ---- hierba: un cuadrado de matas que acompaña al jugador; la tarjeta gráfica las coloca sobre el terreno ----
 const hierba=(()=>{
  const lado=(mobile?25:38)*(ultra>1?1.12:1),matas=Math.round((mobile?3900:17000)*ultra*Math.min(1.3,gfx.fx/112)),p=[],dato=[],ix=[];
  for(let b=0;b<6;b++){
   const a=b/6*TAU+entre(-.4,.4),r=entre(.02,.13),x=Math.cos(a)*r,z=Math.sin(a)*r,g=azar()*TAU,cx=Math.cos(g),cz=Math.sin(g),an=entre(.011,.019),al=entre(.15,.31),cu=entre(.05,.15),k=p.length/3;
   for(const [t,q] of [[0,-1],[0,1],[.55,-.8],[.55,.8],[1,0]]){p.push(x+cx*an*q-cz*cu*t*t,al*t,z+cz*an*q+cx*cu*t*t);dato.push(t,0)}
   ix.push(k,k+1,k+2,k+1,k+3,k+2,k+2,k+3,k+4)
  }
  // una flor por mata; solo se ve en algunas
  {const k=p.length/3,y=.29;for(let i=0;i<10;i++){const a=i/10*TAU,r=i%2?.009:.024;p.push(Math.cos(a)*r,y+(i%2?0:.008),Math.sin(a)*r);dato.push(1,1)}p.push(0,y-.003,0);dato.push(.4,1);for(let i=0;i<10;i++)ix.push(k+10,k+(i+1)%10,k+i);
   for(const [x,t] of [[-.005,0],[.005,0],[.003,1],[-.003,1]]){p.push(x,t*y,0);dato.push(t,2)}ix.push(k+11,k+12,k+13,k+11,k+13,k+14)}   // con su tallo
  const g=new T.InstancedBufferGeometry(),s=new Float32Array(matas*4);for(let i=0;i<s.length;i++)s[i]=azar();
  g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('normal',new T.Float32BufferAttribute(p.map((_,i)=>i%3===1?1:0),3));g.setAttribute('dato',new T.Float32BufferAttribute(dato,2));g.setAttribute('semilla',new T.InstancedBufferAttribute(s,4));g.setIndex(ix);g.instanceCount=matas;
  const m=new T.MeshLambertMaterial({side:T.DoubleSide}),centro={value:new T.Vector2()};
  m.onBeforeCompile=q=>{
   Object.assign(q.uniforms,U,{centro,alturas:{value:terreno.alturas},mapaColor:{value:terreno.mapaColor}});
   q.vertexShader=`attribute vec2 dato;attribute vec4 semilla;uniform vec2 centro;uniform sampler2D alturas,mapaColor;uniform float hora,talla;varying vec3 vCol;\n`+q.vertexShader
    .replace('#include <beginnormal_vertex>',`
     const float L=${lado.toFixed(2)};vec2 rel=mod(semilla.xy*L-centro+.5*L,L)-.5*L,w=centro+rel,g=clamp((w/${LADO.toFixed(1)}+.5)*${N.toFixed(1)},0.,${(N-.01).toFixed(2)}),fr=fract(g);
     ivec2 i0=ivec2(floor(g));float a=texelFetch(alturas,i0,0).r,b=texelFetch(alturas,i0+ivec2(1,0),0).r,c=texelFetch(alturas,i0+ivec2(0,1),0).r,d=texelFetch(alturas,i0+ivec2(1,1),0).r;
     float h=fr.x+fr.y<=1.?a+fr.x*(b-a)+fr.y*(c-a):d+(1.-fr.x)*(c-d)+(1.-fr.y)*(b-d);
     vec4 suelo=textureLod(mapaColor,w/${LADO.toFixed(1)}+.5,0.);float dl=length(rel);
     float flor=step(.5,dato.y)*step(.93,semilla.w)*step(.55,suelo.a);
     float e=(.62+.75*semilla.w)*smoothstep(.12,.6,suelo.a)*step(fract(semilla.w*7.3+.13),suelo.a*1.25)*(1.-smoothstep(.36*L,.49*L,dl))*(dato.y>.5?flor:1.);
     e*=smoothstep(.35,1.4,length(vec3(w.x,h+.15+modelMatrix[3].y,w.y)-cameraPosition));   // que no tape la cámara
     float t=dato.x,co=cos(semilla.z*6.283),si=sin(semilla.z*6.283);vec3 q=position;q.xz=mat2(co,si,-si,co)*q.xz;q*=vec3(1.15,1.,1.15)*e;
     float racha=sin(hora*1.3+w.x*.35+w.y*.22)*.5+.5;
     q.xz+=t*t*e*(vec2(.05,.03)*racha*1.6+vec2(sin(hora*4.1+w.x*3.+semilla.w*9.),cos(hora*3.7+w.y*3.))*.012);
     // se aparta y se aplasta al pasar
     float pisa=1.-smoothstep(.12,.62*max(.7,talla),dl);q.xz+=normalize(rel+.0001)*pisa*.13*t;q.y*=1.-.62*pisa;
     vec3 objectNormal=normalize(vec3(a-b,${PASO.toFixed(3)},a-c)+vec3(q.x,0.,q.z)*.9);
     vCol=suelo.rgb*mix(.5,1.62,t)*(.86+.3*fract(semilla.w*13.7));
     if(dato.y>.5&&dato.y<1.5){float f=fract(semilla.w*91.);vCol=mix(vec3(1.,.78,.2),f<.4?vec3(.95,.93,.88):f<.7?vec3(.98,.83,.25):vec3(.6,.46,.92),smoothstep(.5,.9,t));}
     vec3 lugar=vec3(w.x,h-.01,w.y)+q;`)
    .replace('#include <begin_vertex>','vec3 transformed=lugar;');
   q.fragmentShader='varying vec3 vCol;\n'+q.fragmentShader.replace('#include <map_fragment>','diffuseColor.rgb=vCol;').replace('#include <normal_fragment_begin>',NORMAL)
  };
  const o=new T.Mesh(g,m);o.frustumCulled=false;o.receiveShadow=true;grupo.add(o);
  return {o,centro,matas}
 })();
 function actualiza(){
  U.hora.value=simTime%3600;U.talla.value=Math.max(.6,fichaJugador().altura*.62);U.jugador.value.copy(pos);U.jugador.value.y+=fichaJugador().altura*.6;
  hierba.centro.value.set(pos.x,pos.z);refresca()
 }
 return {grupo,U,actualiza,refresca,capas,hierba}
})();

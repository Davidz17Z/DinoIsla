// Gardevoir. Malla continua con esqueleto glTF, piel, mirada y seis paños articulados.
// Se comparte la geometría inmutable. Cada instancia tiene su pose y su simulación.
const patronesGardevoir=new Map();
function patronGardevoir(modelo){
 const clave=modelo[mobile?'movil':'pc'];
 if(patronesGardevoir.has(clave))return patronesGardevoir.get(clave);
 const u=archivoDe(modelo),fin=20+new DataView(u.buffer,u.byteOffset).getUint32(12,true);
 const g=JSON.parse(new TextDecoder().decode(u.subarray(20,fin))),bin=u.byteOffset+fin+8;
 function datos(i){
  const a=g.accessors[i],v=g.bufferViews[a.bufferView],N={SCALAR:1,VEC3:3,VEC4:4}[a.type];
  const C={5121:Uint8Array,5123:Uint16Array,5125:Uint32Array,5126:Float32Array}[a.componentType];
  const off=bin+(a.byteOffset||0)+(v.byteOffset||0),stride=v.byteStride||N*C.BYTES_PER_ELEMENT;
  if(stride===N*C.BYTES_PER_ELEMENT)return new C(u.buffer,off,N*a.count);
  const r=new C(N*a.count);
  for(let k=0;k<a.count;k++)r.set(new C(u.buffer,off+k*stride,N),k*N);
  return r
 }
 const partes=g.meshes[0].primitives,n=partes.reduce((v,p)=>v+g.accessors[p.attributes.POSITION].count,0);
 const geo=new T.BufferGeometry(),idx=[],pos=new Float32Array(3*n),nor=new Float32Array(3*n),rgb=new Float32Array(3*n),joints=new Uint16Array(4*n),pesos=new Float32Array(4*n);
 const zonas=new Float32Array(3*n);let offset=0;
 for(const pr of partes){
  const a=pr.attributes,mat=g.materials[pr.material],col=mat.pbrMetallicRoughness.baseColorFactor,vc=datos(a.COLOR_0);
  const zona=pr.material===2||pr.material===3?0:pr.material===5||pr.material===6?1:pr.material>=7?2:-1;
  if(zona>=0)for(let i=0;i<vc.length/3;i++)zonas[(offset+i)*3+zona]=1;
  pos.set(datos(a.POSITION),offset*3);nor.set(datos(a.NORMAL),offset*3);
  joints.set(datos(a.JOINTS_0),offset*4);pesos.set(datos(a.WEIGHTS_0),offset*4);
  for(let i=0;i<vc.length;i++)rgb[offset*3+i]=vc[i]*col[i%3];
  for(const v of datos(pr.indices))idx.push(offset+v);
  offset+=g.accessors[a.POSITION].count
 }
 geo.setIndex(idx);geo.setAttribute('zonaG',new T.BufferAttribute(zonas,3));
 for(const [id,arr,d] of [['position',pos,3],['normal',nor,3],['color',rgb,3],['skinIndex',joints,4],['skinWeight',pesos,4]])geo.setAttribute(id,new T.BufferAttribute(arr,d));
 const patron={geo,nodos:g.nodes.slice(0,g.skins[0].joints.length)};
 patronesGardevoir.set(clave,patron);return patron
}
const enAventura=()=>mundo.abierto;   // dentro de Gardevoir, «mundo» es otra cosa
registraPersonaje('gardevoir',(ficha,opc={})=>{
 const rival=opc.dueño==='rival',patron=patronGardevoir(ficha.modelo),nodos=patron.nodos;
 // Holgura del canesú y pinzas de la abertura. Sólo la posición varía por personaje.
 const geo=new T.BufferGeometry(),original=patron.geo.attributes.position;
 for(const [key,attr] of Object.entries(patron.geo.attributes))geo.setAttribute(key,attr);
 geo.setIndex(patron.geo.index);
 const posTela=original.clone().setUsage(T.DynamicDrawUsage);
 geo.setAttribute('position',posTela);
 const molde=[],zona=geo.attributes.zonaG;
 for(let i=0;i<original.count;i++){
  if(zona.getY(i)<.5)continue;
  const x=original.getX(i),y=original.getY(i),z=original.getZ(i);
  const holgura=.026*smooth((.95-y)/.114)*(1-smooth((.62-y)/.31));
  const r=Math.hypot(x,z),faldon=smooth((.823-y)/.765);
  const pliegue=.029*faldon*Math.cos(Math.atan2(x,z)*6);
  const X=x*(1+holgura/r+faldon*.37+pliegue),Z=z*(1+holgura/r+faldon*(z<0?.079:.214)+pliegue);
  posTela.setY(i,y+.013*faldon*faldon);
  posTela.setXYZ(i,X,y,Z);
  if(z>0&&y>.45){
   const peso=smooth((.949-y)/.043)*smooth((y-.45)/.25)*smooth(z/r);
   const lado=x<0?-1:1;
   molde.push({i,X,Z,dx:lado*peso*(lado<0?.09:.062),dz:-.018*peso})
  }
 }
 let corte=0;
 function separar(v){
  if(Math.abs(corte-v)<.0005&&v!==0||corte===v)return;
  corte=v;
  for(let n=0;n<molde.length;n++){
   const m=molde[n];posTela.setX(m.i,m.X+v*m.dx);posTela.setZ(m.i,m.Z+v*m.dz)
  }
  posTela.needsUpdate=true
 }
 const raiz=new T.Group(),giro=new T.Group(),h={},base={},huesos=nodos.map(n=>{
  const b=h[n.name]=new T.Bone();b.name=n.name;b.position.fromArray(n.translation);b.rotation.order='YXZ';
  base[n.name]=b.position.clone();return b
 });
 nodos.forEach((n,i)=>{for(const j of n.children||[])huesos[i].add(huesos[j])});
 // Colores de la paleta del GLB con dos bandas de luz, oclusión en pliegues y reflejo en el cabello.
 const energia={value:0};
 // En la aventura, la misma luz que los demás personajes: la del sitio donde está, sin tinta alrededor. En la Arena, su dibujo de siempre
 const libre=enAventura();if(libre&&!geo.attributes.propia)geo.setAttribute('propia',patron.propia??=sombraPropia(geo,.3));
 const mat=libre?luzPropia(new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide,emissive:0x4a0c23,emissiveIntensity:0}),ficha.modelo.luz):new T.MeshStandardMaterial({vertexColors:true,roughness:.94,metalness:0,side:T.DoubleSide});
 if(libre)mat.color.setRGB(...(ficha.modelo.tono||[1,1,1]));
 else mat.onBeforeCompile=shader=>{
  shader.uniforms.pulsoG=energia;
  shader.vertexShader='attribute vec3 zonaG; varying vec3 regionG; varying vec3 sitioG;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
   #include <begin_vertex>
   regionG=zonaG; sitioG=position;
  `);
  shader.fragmentShader='varying vec3 regionG; varying vec3 sitioG; uniform float pulsoG;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
   vec3 baseG=diffuseColor.rgb;
   vec3 vistaG=normalize(vViewPosition);
   vec3 norG=normalize(normal);
   float peloG=regionG.x, sedaG=regionG.y, irisG=regionG.z;
   float luzG=dot(norG,normalize(vec3(-.48,.79,.43)));
   float caraG=clamp(dot(norG,vistaG),0.,1.);
   float sombraG=smoothstep(-.14,.015,luzG);
   float mediaG=smoothstep(.25,.81,luzG);
   vec3 tonoG=mix(vec3(.46,.54,.69),vec3(.97,.96,.995),sombraG)*(.965+.065*mediaG);
   vec3 sedaLuzG=mix(vec3(.60,.665,.79),vec3(1.,.995,1.),smoothstep(-.38,.36,luzG));
   tonoG=mix(tonoG,sedaLuzG,sedaG);
   vec3 verdeG=mix(vec3(.39,.63,.57),vec3(.94,1.,.885),smoothstep(-.17,-.021,luzG));
   tonoG=mix(tonoG,verdeG,peloG);
   vec3 ilustracionG=baseG*tonoG;
   float brilloG=smoothstep(.926,.963,dot(norG,normalize(vec3(-.385,.72,.59))));
   ilustracionG+=vec3(.28,.18,.18)*brilloG*peloG*smoothstep(1.405,1.5,sitioG.y);
   float bordeG=1.-smoothstep(.01,.26,caraG);
   ilustracionG+=vec3(.20,.27,.31)*bordeG*max(0.,norG.y+.16)*(.5+peloG);
   ilustracionG=mix(ilustracionG,baseG,irisG*.93);
   vec3 luzSalaG=clamp(outgoingLight,vec3(0.),max(baseG*1.15,vec3(0.)));   // sin negativos: en la cola del vestido daban un color roto
   outgoingLight=mix(ilustracionG,luzSalaG,.195*(1.-irisG));
   outgoingLight+=vec3(.29,.048,.136)*pulsoG*(irisG+pow(1.-caraG,2.)*${mundo.abierto?'.1':'.69'});
   #include <opaque_fragment>`)
 };

 const piel=new T.SkinnedMesh(geo,mat);
 piel.name='Gardevoir';piel.castShadow=piel.receiveShadow=true;piel.frustumCulled=false;
 raiz.add(giro);giro.add(piel);piel.add(h.Raiz);raiz.updateMatrixWorld(true);
 piel.bind(new T.Skeleton(huesos));raiz.scale.setScalar(ficha.altura/1.6);
  // Silueta compartiendo vértices y esqueleto. Separación en metros para no engrosar a distancia.
 const tinta=new T.ShaderMaterial({
  side:T.BackSide,depthWrite:false,
  vertexShader:`
   #include <common>
   #include <skinning_pars_vertex>
   attribute vec3 zonaG;
   varying vec3 borde;
   void main(){
    #include <beginnormal_vertex>
    #include <skinbase_vertex>
    #include <skinnormal_vertex>
    #include <begin_vertex>
    #include <skinning_vertex>
    vec3 n=normalize(normalMatrix*objectNormal);
    vec4 p=modelViewMatrix*vec4(transformed,1.);
    float ancho=mix(.00154,.00228,zonaG.y);
    p.xy+=n.xy*ancho*(1.-zonaG.z);
    p.z-=.0028;
    gl_Position=projectionMatrix*p;
    borde=mix(vec3(.045,.037,.082),vec3(.026,.104,.092),zonaG.x);
   }`,
  fragmentShader:`varying vec3 borde;
   void main(){gl_FragColor=vec4(borde,1.);
    #include <colorspace_fragment>
   }`
 });
 const contorno=new T.SkinnedMesh(geo,tinta);
 contorno.frustumCulled=false;contorno.renderOrder=1;contorno.visible=!libre;
 giro.add(contorno);contorno.bind(piel.skeleton,piel.bindMatrix);

 raiz.visible=false;(rival?scene:player).add(raiz);
 // Un solo lote de destellos locales. El ataque y el daño siguen a cargo del catálogo.
 const lucesN=mobile?16:30,lucesGeo=new T.BufferGeometry(),astros=new Float32Array(lucesN*3);
 lucesGeo.setAttribute('position',new T.BufferAttribute(astros,3));
 const brillo=new T.ShaderMaterial({
  transparent:true,depthWrite:false,blending:T.AdditiveBlending,
  uniforms:{potencia:energia,reloj:{value:0}},
  vertexShader:`
   uniform float potencia,reloj;
   varying float intensidad;
   void main(){
    vec4 p=modelViewMatrix*vec4(position,1.);
    gl_Position=projectionMatrix*p;
    float a=sin(9.*reloj+position.y*10.+position.z*6.);
    intensidad=potencia*(.18+.82*a*a);
    gl_PointSize=clamp(25.*intensidad/max(.22,-p.z),1.,26.);
   }`,
  fragmentShader:`
   varying float intensidad;
   void main(){
    vec2 q=abs(gl_PointCoord*2.-1.);
    float d=length(q);
    float r=pow(max(0.,1.-d),3.);
    float estrella=exp(-min(q.x,q.y)*22.)*max(0.,1.-d);
    gl_FragColor=vec4(mix(vec3(1.,.23,.72),vec3(.86,.97,1.),estrella),intensidad*(1.5*r+estrella));
   }`
 });
 const destellos=new T.Points(lucesGeo,brillo);
 destellos.frustumCulled=false;destellos.visible=false;raiz.add(destellos);
 function magia(t,esfera,expande,paso){
  destellos.visible=energia.value>.075;
  if(!destellos.visible)return;
  brillo.uniforms.reloj.value=t;
  for(let i=0;i<lucesN;i++){
   const v=(i*.618034+t*.61)%1,ang=t*2.82+5.38*i+v*.64;
   const r=.256+.21*(1-v)+.045*Math.sin(5*t+i)+expande*.418;
   astros[3*i]=Math.sin(ang)*r*(1-esfera*.34);
   astros[3*i+1]=.29+v*1.1+esfera*(.64-.69*v);
   astros[3*i+2]=Math.cos(ang)*r+esfera*.39-paso*v*.41
  }
  lucesGeo.attributes.position.needsUpdate=true
 }

 // Un lote de planos orientados a cámara. El tamaño está en metros, sin destellos de pantalla completa.
 const maxSellos=8,anillos=new T.BufferGeometry(),centros=new Float32Array(12*maxSellos),formas=new Float32Array(16*maxSellos);
 const uvS=[],indicesS=[];
 for(let i=0;i<maxSellos;i++){
  uvS.push(-1,-1,1,-1,1,1,-1,1);const n=4*i;indicesS.push(n,n+1,n+2,n,n+2,n+3)
 }
 anillos.setIndex(indicesS);anillos.setAttribute('uv',new T.Float32BufferAttribute(uvS,2));
 anillos.setAttribute('position',new T.BufferAttribute(centros,3));anillos.setAttribute('forma',new T.BufferAttribute(formas,4));
 const hechizo=new T.ShaderMaterial({
  transparent:true,depthWrite:false,
  uniforms:{tiempo:{value:0}},
  vertexShader:`
   attribute vec4 forma;
   varying vec2 xy;
   varying vec3 tipo;
   void main(){
    vec4 p=modelViewMatrix*vec4(position,1.);
    xy=uv;tipo=forma.yzw;
    // Un solo destello aparente al ver el personaje de perfil.
    if(tipo.z<-.5){
     float vista=normalize(modelViewMatrix[2].xyz).z;
     float cara=smoothstep(-.64,.27,vista);
     tipo.x*=tipo.z< -1.5?1.-cara:cara;
    }
    p.xy+=xy*forma.x;
    p.z+=min(.052,.18*forma.x);
    gl_Position=projectionMatrix*p;
   }`,
  fragmentShader:`
   varying vec2 xy;
   varying vec3 tipo;
   uniform float tiempo;
   float aro(float r,float radio,float w){
    return 1.-smoothstep(w*.19,w+fwidth(r),abs(r-radio));
   }
   void main(){
    float modo=tipo.z, f=tipo.y, t=tiempo;
    vec2 p=xy;
    float r=length(p),theta=atan(p.y,p.x+.00001);
    float giro=theta+t*2.4;
    float halo=exp(-4.7*r*r)*(1.-smoothstep(.74,1.,r));
    float orbital=length(vec2(cos(giro),sin(giro)*2.15)*r);
    float brillo=0.,centro=0.,a=0.;
    vec3 base=vec3(1.,.11,.58);
    if(modo<.5){
     // Estrella de recarga, dos frentes de onda y un destello horizontal.
     float cruz=exp(-abs(p.x*p.y)*115.-1.7*r)*(1.-smoothstep(.38,.98,r));
     float linea=exp(-abs(p.y)*75.-p.x*p.x*3.);
     brillo=cruz+.75*linea+aro(r,.22+.68*f,.016)*(1.-f)*.85;
     brillo+=.46*aro(orbital,.59,.012)*(.58+.42*cos(giro*2.));
     centro=exp(-52.*r*r)+.56*cruz+.47*linea;
     a=.74*halo+brillo;
    }else if(modo<1.5){
     // Fuerza Lunar. Disco nacarado, creciente y órbita oblicua.
     float d=length(p-vec2(.111,.052));
     float luna=(1.-smoothstep(.455,.482,r))*smoothstep(.39,.42,d);
     centro=luna+exp(-13.*r*r)*.85;
     brillo=aro(orbital,.83,.018)+.65*aro(r,.47,.017);
     a=.88*halo+.68*brillo+centro;
     base=mix(vec3(.63,.35,1.),base,.5+.5*p.y);
    }else if(modo<2.5){
     // Foco del rayo. Dos coronas en contrafase.
     base=vec3(.86,.19,1.);
     float n=.57+.052*cos(giro*6.);
     brillo=aro(r,n,.019)+.58*aro(r,.72+.06*sin(4.*theta-t*6.),.012);
     centro=exp(-27.*r*r)+.48*aro(r,.286,.032);
     a=.8*halo+brillo*.86+centro;
    }else if(modo<3.5){
     float petalos=pow(abs(cos(4.*theta+.9*t)),12.);
     brillo=aro(r,.73,.014)*.66+aro(r,.52+.19*petalos,.015)*.77;
     centro=exp(-32.*r*r)+petalos*exp(-5.*r*r);
     a=.37*halo+.75*brillo+centro;
    }else{
     centro=exp(-18.*r*r);
     brillo=aro(r,.28+f*.53,.024)*(.48+.41*cos(theta*3.+t*9.));
     a=.75*halo+.78*brillo;
    }
    vec3 color=mix(base,vec3(1.,.95,1.),clamp(centro+.39*brillo,0.,1.));
    gl_FragColor=vec4(color,clamp(a*tipo.x,0.,.98));
   }`
 });
 const sellos=new T.Mesh(anillos,hechizo);
 sellos.visible=false;sellos.renderOrder=4;sellos.frustumCulled=false;raiz.add(sellos);
 let cuantos=0,relojCarga=0,anteriorCarga=0,inicioFlash=9;
 const localInv=new T.Matrix4(),fd=vec(),fi=vec(),foco=vec(),centro=vec(),trazo=vec();
 function sello(pos,tam,peso,fase,modo){
  if(peso<.012||cuantos>=maxSellos)return;
  for(let i=cuantos*4;i<cuantos*4+4;i++){
   anillos.attributes.position.setXYZ(i,pos.x,pos.y,pos.z);
   anillos.attributes.forma.setXYZW(i,tam,peso,fase,modo)
  }
  cuantos++
 }
 // La estela recoge la trayectoria real en espacio local, también al girar o apuntar bajo.
 const N=mobile?12:20,surco=new T.BufferGeometry(),huellas=[[],[]],indiceC=[];
 for(let j=0;j<2;j++)for(let i=0;i<N;i++){
  huellas[j].push({p:vec(),edad:1});
  const k=(j*N+i)*2;
  if(i)indiceC.push(k-2,k-1,k,k,k-1,k+1)
 }
 surco.setIndex(indiceC);
 for(const key of ['position','eje','datos'])surco.setAttribute(key,new T.BufferAttribute(new Float32Array(12*N),3).setUsage(T.DynamicDrawUsage));
 const hilo=new T.ShaderMaterial({
  side:T.DoubleSide,transparent:true,depthWrite:false,
  vertexShader:`
   attribute vec3 eje,datos;
   varying vec3 banda;
   void main(){
    vec4 pos=modelViewMatrix*vec4(position,1.);
    vec2 v=(modelViewMatrix*vec4(eje,0.)).xy;
    vec2 perpendicular=vec2(-v.y,v.x)/max(.0001,length(v));
    pos.xy+=perpendicular*datos.x*(.018+.051*sin(3.14159*datos.y))*(1.-datos.y);
    gl_Position=projectionMatrix*pos;
    banda=datos;
   }`,
  fragmentShader:`
   varying vec3 banda;
   void main(){
    float x=banda.x, t=banda.y, luz=exp(-22.*x*x);
    float filo=exp(-120.*pow(abs(x-.53),2.));
    float a=(1.-t)*(1.-t)*banda.z*(.45*(1.-abs(x))+.51*luz+.48*filo);
    gl_FragColor=vec4(mix(vec3(1.,.09,.62),vec3(1.,.94,1.),luz+.52*filo),a);
   }`
 });
 hilo.forceSinglePass=true;
 const cintas=new T.Mesh(surco,hilo);cintas.frustumCulled=false;cintas.visible=false;cintas.renderOrder=3;raiz.add(cintas);
 let gestoPrevio='';
 function rastro(id,dt,pos,otra,peso){
  if(gestoPrevio!==id){
   for(const fila of huellas)for(const b of fila)b.edad=1;
   gestoPrevio=id
  }
  const dur=id==='tail'?.176:.118;
  const atr=surco.attributes;
  for(let j=0;j<2;j++){
   const fila=huellas[j],p=j?otra:pos;
   if(!p){for(let k=2*N;k<4*N;k++)atr.datos.setXYZ(k,0,1,0);continue}
   for(let i=N-1;i>0;i--){
    const src=fila[i-1],d=fila[i];d.edad=src.edad+dt;d.p.copy(src.p)
   }
   fila[0].p.copy(p);fila[0].edad=0;
   for(let i=0;i<N;i++){
    const b=fila[i];if(b.edad>=dur)b.p.copy(fila[i-1].p)
   }
   for(let i=0;i<N;i++){
    const b=fila[i],sig=fila[Math.min(N-1,i+1)].p,ant=fila[Math.max(0,i-1)].p;
    const v=trazo.subVectors(ant,sig),k=2*(j*N+i),a=peso*clamp(v.length()/(dt*2.4));
    for(let r=0;r<2;r++){
     atr.position.setXYZ(k+r,b.p.x,b.p.y,b.p.z);atr.eje.setXYZ(k+r,v.x,v.y,v.z);atr.datos.setXYZ(k+r,r*2-1,clamp(b.edad/dur),a)
    }
   }
  }
  atr.position.needsUpdate=atr.eje.needsUpdate=atr.datos.needsUpdate=true;
  cintas.visible=true
 }
 function efectos(c,dt,id,p,hit,canal,lanza,abre,danza,golpe,prep){
  cuantos=0;sellos.visible=cintas.visible=false;
  if(id!==gestoPrevio||p<.025)gestoPrevio='';
  const carga=c.carga||0;
  if(carga>.06&&anteriorCarga<=.06){relojCarga=0;inicioFlash=0}
  anteriorCarga=carga;inicioFlash+=dt;relojCarga+=dt;
  if(carga<.005&&!canal&&!abre&&!danza&&!golpe&&!prep&&inicioFlash>.53)return;
  localInv.copy(raiz.matrixWorld).invert();
  const pon=(dest,b,y,z)=>dest.set(0,y,z).applyMatrix4(h[b].matrixWorld).applyMatrix4(localInv);
  pon(fd,'ManoD',-.079,.021);pon(fi,'ManoI',-.079,.021);foco.lerpVectors(fd,fi,.5);
  pon(centro,'Torso',.106,.024);
  const fase=clamp(inicioFlash/.52),pulso=pulse(fase,0,.22,.29,1);
  if(carga>.005||pulso>.005){
   const onda=(relojCarga*.88)%1;
   const peso=carga*(.7+.16*Math.cos(6.2*relojCarga));
   sello(foco,.34+.23*pulso,peso+.73*pulso,fase,-1);
   // Segundo foco visible desde la cámara de juego, detrás del jugador.
   pon(trazo,'Torso',.107,-.174);
   sello(trazo,.36+.28*pulso,.88*peso+.72*pulso,fase,-2);
   sello(centro,.39+.58*onda,carga*.53*Math.sin(Math.PI*onda),onda,3)
  }
  if(canal){
   foco.z+=.082;
   if(id==='orb'){
    const disipa=1-smooth((p-hit)/.108);
    sello(foco,.184+.086*lanza,.46*canal*disipa,lanza,4)
   }else sello(foco,.25+.075*lanza,canal*.98,lanza,2);
   sello(fd,.145,.73*canal,lanza,4);sello(fi,.145,.73*canal,lanza,4)
  }
  if(abre){
   rastro(id,dt,fi,fd,abre);
   sello(fd,.245,abre,p,0);sello(fi,.245,abre,p,0);
   sello(centro,.32+.88*smooth((p-.24)/.53),abre*.88,p,3)
  }
  if(golpe||prep||danza){
   const d=clamp((p-hit+.092)/.31),peso=Math.max(.38*prep,golpe,danza*.81);
   if(id==='kick')pon(foco,'PieD',-.077,.016);
   else if(id==='upper')pon(foco,'Cabeza',.143,.181);
   else foco.copy(id==='jab'?fd:fi);
   sello(foco,.116+.11*d,peso,d,4);
   rastro(id,dt,foco,danza?fd:null,peso);
   if(danza)sello(fd,.187,danza,d,4)
  }
  if(cuantos){
   hechizo.uniforms.tiempo.value=c.tiempo;sellos.visible=true;
   anillos.setDrawRange(0,cuantos*6);
   anillos.attributes.position.needsUpdate=anillos.attributes.forma.needsUpdate=true
  }
 }
 const lados=[[-1,'D'],[1,'I']],frente=vec(0,0,1);
 const punto=(n,x=0,y=0,z=0)=>()=>h[n].localToWorld(vec(x,y,z));
 const ap={pecho:punto('Torso',0,.096,.046),cabeza:punto('Cabeza',0,.137,.18),
  manoD:punto('ManoD',0,-.1,.026),manoI:punto('ManoI',0,-.1,.026),
  pieD:punto('PieD',0,-.105,.044),pieI:punto('PieI',0,-.105,.044)};
 ap.disparo=()=>ap.manoD().lerp(ap.manoI(),.5).addScaledVector(frente,.105);
 const partes={jab:'manoD',cross:'manoI',upper:'cabeza',kick:'pieD',tail:'manoI'};
 // Muelles amortiguados. Subpasos cortos para conservar la respuesta a 30, 60 y 120 Hz.
 const muelles=[];
 function muelle(){
  const m={x:0,v:0};muelles.push(m);
  return (meta,w,z,dt)=>{
   const n=Math.ceil(dt*120),paso=dt/(n||1);
   for(let i=0;i<n;i++){m.v+=((meta-m.x)*w*w-2*z*w*m.v)*paso;m.x+=m.v*paso}
   return m.x
  }
 }
 const deriva=muelle(),arrastre=muelle(),torsion=muelle(),aire=muelle(),rebote=muelle(),vaiven=muelle(),fleco=muelle();
 const paños=[];
 const abanico=muelle(),coletazo=muelle(),ecoSeda=muelle(),resorteBrazos=muelle();
 for(let j=1;j<=3;j++){
  const banda=[];
  for(let i=0;i<=14;i++){
   const nombre='Velo'+j+'_'+String(i).padStart(2,'0'),p=base[nombre];
   banda.push({b:h[nombre],p,r:Math.hypot(p.x,p.z),a:Math.atan2(p.x,p.z),s:i<7?1:-1,x:muelle(),z:muelle(),y:muelle()})
  }
  paños.push(banda)
 }
// El tejido mantiene el largo de cada tira. Los anclajes en la cintura son fijos.
// Los vecinos corrigen elongación sin cerrar la abertura delantera.
 const dirTela=vec(),arranque=muelle(),balanceoPelo=muelle(),traccion=muelle(),giroCadera=muelle();
 for(let fila=0;fila<3;fila++){
  const banda=paños[fila];
  for(let i=0;i<banda.length;i++){
   const b=banda[i],padre=fila?paños[fila-1][i]:null;
   b.ancla=padre?padre.b.position:vec(.058*Math.sin(b.a),.01,.049*Math.cos(b.a));
   b.longitud=b.p.distanceTo(padre?padre.p:b.ancla);
   b.vecino=i?b.p.distanceTo(banda[i-1].p):0;
   b.sin=Math.sin(b.a);b.cos=Math.cos(b.a);

  }
 }
 function tension(suelo,abre,vuelo){
  for(let n=0;n<3;n++)for(let j=0;j<3;j++){
   const banda=paños[j];
   for(let k=0;k<15;k++){
    const i=n%2?14-k:k,b=banda[i],p=b.b.position;
    const d=dirTela.subVectors(p,b.ancla).length(),max=b.longitud*(1.025+.12*abre);
    if(d>max)p.addScaledVector(dirTela,max/d-1);
    if(i>0){
     const ant=banda[i-1].b.position,delta=dirTela.subVectors(p,ant).length();
     const limite=b.vecino*(1.105+.52*vuelo+.3*abre);
     if(delta>limite){
      const ajuste=.42*(1-limite/delta);
      p.addScaledVector(dirTela,-ajuste);ant.addScaledVector(dirTela,ajuste)
     }
    }
    const radio=Math.hypot(p.x,p.z),min=Math.min(b.r*.79,[.095,.139,.168][j]);
    if(radio<min&&radio>.001){p.x*=min/radio;p.z*=min/radio}
    p.y=Math.max(suelo+(j===2?.069:.015),p.y);
   }
  }
 }
 // Calculamos las dos cadenas en el espacio de la cadera, antes de actualizar el mundo.
 const piernas=lados.map(([s,l])=>({p:h['Pierna'+l],r:h['Rodilla'+l],pie:h['Pie'+l],k:vec(),t:vec(),fin:vec(),q:new T.Quaternion()}));
 const caidaTela=muelle(),empujar=muelle(),tiron=muelle(),puntas=lados.map(()=>[muelle(),muelle()]);
 let prevX=0,prevY=0,prevZ=0,prevCabeza=0,prevInclinacion=0,suelto=0;
 function apoyo(patada,dt){
  for(const b of piernas){
   b.k.copy(b.r.position).applyQuaternion(b.p.quaternion).add(b.p.position);
   b.q.copy(b.p.quaternion).multiply(b.r.quaternion);
   b.t.copy(b.pie.position).applyQuaternion(b.q).add(b.k);
   b.fin.set(0,-.112,.051).applyQuaternion(b.q.multiply(b.pie.quaternion)).add(b.t)
  }
  const der=piernas[0],alza=smooth((der.k.z-.02)/.12);
  // Se anticipa a la rodilla y tarda en cerrar incluso al cancelar la patada.
  const pide=Math.max(patada,alza);
  suelto=Math.max(pide,lerp(suelto,pide,1-Math.exp(-dt*14)));
  if(suelto<.001)suelto=0;
  separar(suelto);
  return suelto
 }
 function despeja(){
  for(const banda of paños)for(const b of banda){
   const p=b.b.position;
   for(const l of piernas){
    let inicio=l.p.position;
    for(let j=0;j<3;j++){
     const fin=j===0?l.k:j===1?l.t:l.fin;
     const y=clamp(p.y,Math.min(inicio.y,fin.y),Math.max(inicio.y,fin.y));
     if(Math.abs(y-p.y)<.1){
      const v=Math.abs(fin.y-inicio.y)>.0001?(y-inicio.y)/(fin.y-inicio.y):1;
      const x=lerp(inicio.x,fin.x,v),z=lerp(inicio.z,fin.z,v);
      const d=(p.x-x)*b.sin+(p.z-z)*b.cos;
      if(Math.abs((p.z-z)*b.sin-(p.x-x)*b.cos)<.15&&d<.064&&!(z>.03&&suelto>.2&&l===piernas[0])){
       const delta=clamp(.064-d,0,.17)*smooth(1-Math.abs(p.y-y)/.1)*smooth((.15-Math.abs((p.z-z)*b.sin-(p.x-x)*b.cos))/.067);
       p.x+=b.sin*delta;p.z+=b.cos*delta
      }
     }
     inicio=fin
    }
   }
  }
 }
 const planeo=creaPlaneo(ficha.velocidad);
 function melena(c,dt,rot,lev,salir,centrifuga,axG,ayG,azG){
  const cabeza=h.Cabeza,torso=h.Torso;
  const yaw=cabeza.rotation.y+h.Cuello.rotation.y+torso.rotation.y;
  const pitch=cabeza.rotation.x+h.Cuello.rotation.x+torso.rotation.x;
  const lat=clamp((yaw-prevCabeza)/dt,-8,8),inc=clamp((pitch-prevInclinacion)/dt,-9,9);
  prevCabeza=yaw;prevInclinacion=pitch;
  const giroP=fleco(clamp(-rot*.022+.3*planeo.estela-lat*.026-.023*c.viraje,-.38,.38),17,.66,dt);
  const arr=balanceoPelo(clamp(.14*salir+.56*lev-.026*inc-.085*azG+.065*ayG-.16*planeo.crucero-.3*planeo.frente+.05*planeo.temblor,-.39,.4),16,.61,dt);
  for(let i=0;i<2;i++){
   const [s,l]=lados[i],m=puntas[i],ang=c.tiempo*2.36+s*.8;
   const x=m[0](arr+.016*Math.sin(ang)+s*.13*giroP,23-i,.7,dt);
   const z=m[1](giroP+s*(.027*Math.sin(ang+.54)+.116*centrifuga)-.075*axG,20+i,.62,dt);
   h['Punta'+l].rotation.set(x,giroP*.54+.18*s*x,z)
  }
 }
 let antesX=0,antesZ=0,calma=0,ultimaVuelta=0;
 function tela(c,dt,g,apertura,patada,encoge,impulso){
  patada=apoyo(patada,dt);
  const pos=h.Raiz.position;
  const axG=clamp((pos.x-prevX)/dt,-2,2),azG=clamp((pos.z-prevZ)/dt,-3,3),ayG=clamp((pos.y-prevY)/dt,-3,3);
  prevX=pos.x;prevY=pos.y;prevZ=pos.z;
  const ang=c.cara+g,cs=Math.cos(ang),sn=Math.sin(ang);
  const x=clamp(c.vel.x*cs-c.vel.z*sn,-7,7),z=clamp(c.vel.x*sn+c.vel.z*cs,-7,7)*(1-.93*planeo.crucero);   // tumbada, el aire corre a lo largo del vestido
  const ax=clamp((x-antesX)/dt,-34,34),az=clamp((z-antesZ)/dt,-34,34);
  antesX=x;antesZ=z;
  const vx=deriva(-.042*x-.0034*ax-.06*axG,12,.76,dt),vz=arrastre(-.061*z-.0038*az-.06*azG,10,.71,dt);
  const rot=clamp(c.giro+Math.atan2(Math.sin(g-ultimaVuelta),Math.cos(g-ultimaVuelta))/dt,-13,13);
  ultimaVuelta=g;
  const tw=torsion(-.061*rot,14,.67,dt),centrifuga=giroCadera(clamp(rot*rot/135),11,.63,dt);
  const lev=aire(clamp(-.041*c.velocidadVertical,-.076,.25)+.165*c.aterrizaje+.046*c.carga-.036*ayG,9,.67,dt);
  const suelo=.018-c.pos.y-h.Raiz.position.y;
  const salir=arranque(clamp((c.rapidez||0)/4.4)*(1-.85*planeo.crucero),7.2,.69,dt);
  const colaG=tiron(tw,13,.59,dt),aireG=caidaTela(lev,14,.68,dt),empujeG=empujar(vz,14,.7,dt);
  const soplo=abanico(impulso,16,.72,dt),borde=ecoSeda(soplo,12,.59,dt);
  const giroF=coletazo(clamp(h.Torso.rotation.y,-.7,.7),9,.64,dt);
  const recta=planeo.crucero;   // volando deprisa el vestido se cierra y ondea a lo largo del cuerpo
  const vuelo=(1-.8*recta)*clamp(apertura+.41*centrifuga+.19*salir+.39*lev+.36*soplo);
  for(let j=0;j<3;j++){
   const nivel=(j+1)/3,k=nivel*nivel;
   for(let i=0;i<=14;i++){
    const b=paños[j][i],p=b.p,a=b.a,cos=b.cos,sin=b.sin;
    const frente=smooth((cos-.32)/.68),cola=Math.max(0,-cos),w=21-5.1*j-1.3*cola;
    const ola=Math.sin(c.tiempo*2.5+2.7*a-j*1.12)+.38*Math.sin(c.tiempo*4.22-4*a-j*.91)+1.7*planeo.crucero*Math.sin(planeo.fase*1.6+2*a-j*1.35);
    const ondula=.010*ola*(1+1.72*salir+.69*centrifuga+.81*borde)
     +.021*Math.cos(a*6+.28*ola)*k*(.31+vuelo)+.026*k*(borde-soplo);
    const giroLocal=(lerp(tw,colaG,k)*(.13+.81*k)+.025*k*ola+(.22*giroF-.155*h.Torso.rotation.y)*nivel)*(1-.95*patada*frente);
    const radio=b.r+Math.max(-.27*b.r,k*(.206*vuelo+.1*lev+ondula+(vx*sin+lerp(vz,empujeG,k)*cos)*.66))*(1-.3*k*recta);
    const dx=radio*Math.sin(a+giroLocal)+k*vx*.35-p.x,dz=radio*Math.cos(a+giroLocal)+k*vz*.35-p.z;
    const alto=k*(ondula+.15*vuelo+.41*(1-.7*recta)*lerp(lev,aireG,k)+.112*salir*cola+.036*centrifuga+.065*lerp(soplo,borde,k)*(.75-.44*cos))+.19*Math.max(0,radio-b.r);
    const abrir=patada*frente;
    // Con el cuerpo tumbado, la cola larga del vestido no apunta al cielo: gira hasta seguir la línea de las piernas
    const cae=cola*clamp(1.05*planeo.cabeceo,0,.8),cc=Math.cos(cae)-1,sc=Math.sin(cae),caeY=p.y*cc+p.z*sc,caeZ=p.z*cc-p.y*sc;

    b.b.position.set(p.x+b.x(dx,w,.75,dt)+b.s*abrir*(.074+.114*nivel),
     p.y+b.y(alto+caeY,w,.7,dt)+encoge*(.21+.79*nivel)+abrir*.051,
     p.z+b.z(dz+caeZ,w,.75,dt)-abrir*.035);
    b.b.rotation.set(-.41*(b.b.position.z-p.z-caeZ)-.8*cae,giroLocal*.69,.41*(b.b.position.x-p.x))
   }
  }
  tension(suelo,patada,vuelo);
  despeja();melena(c,dt,rot,lev,salir,centrifuga,axG,ayG,azG)
 }

 const abajo=vec(0,-1,0),euler=new T.Euler(0,0,0,'YXZ'),q=new T.Quaternion(),mundo=new T.Quaternion();
 const hombro=vec(),destino=vec(),codo=vec(),eje=vec(),polo=vec(),dirBrazo=vec();
 function brazo(s,l,x,y,z,abierto,muñeca,f,flex){
  const B=h['Brazo'+l],C=h['Codo'+l],M=h['Mano'+l];
  hombro.copy(B.position).applyQuaternion(h.Torso.quaternion).add(h.Torso.position);
  destino.set(x,y,z);eje.subVectors(destino,hombro);
  const d=clamp(eje.length(),.096,.594);
  eje.normalize();polo.set(.56*s*abierto,-1,-.59);polo.addScaledVector(eje,-polo.dot(eje)).normalize();
  const u=(.26*.26-.337*.337+d*d)/(2*d);
  codo.copy(hombro).addScaledVector(eje,u).addScaledVector(polo,Math.sqrt(Math.max(0,.26*.26-u*u)));
  // El cálculo vive en el espacio local de la cadera. Evita depender de la cámara o de la orientación del rival.
  const orientaLocal=(b,padre,v)=>{
   q.setFromUnitVectors(abajo,v.normalize());mundo.copy(padre).invert();b.quaternion.slerp(q.premultiply(mundo),f)
  };
  orientaLocal(B,h.Torso.quaternion,dirBrazo.subVectors(codo,hombro));
  const padre=mundo.copy(h.Torso.quaternion).multiply(B.quaternion);
  orientaLocal(C,padre,dirBrazo.subVectors(destino,codo));
  M.quaternion.slerp(q.setFromEuler(euler.set(muñeca,.14*s*flex,s*(.116+.138*(1-Math.abs(muñeca)))*(1-flex))),f*.93);
  h['Dedos'+l].quaternion.slerp(q.setFromEuler(euler.set(-.116-.53*flex,0,-.045*s)),f)
 }
 function reset(){
  for(const b of huesos){b.position.copy(base[b.name]);b.quaternion.identity();b.scale.setScalar(1)}
  for(const m of muelles)m.v=m.x=0;
  planeo.reset();
  gestoPrevio='';sellos.visible=cintas.visible=false;inicioFlash=9;anteriorCarga=relojCarga=0;separar(0);prevX=prevZ=prevCabeza=prevInclinacion=suelto=0;prevY=base.Raiz.y;destellos.visible=false;energia.value=0;calma=antesX=antesZ=ultimaVuelta=0;giro.rotation.y=0;raiz.updateMatrixWorld(true)
 }
 function animate(c,dt){
  dt=clamp(dt||1/60,.001,.066);
  if(rival){raiz.position.copy(c.pos);raiz.rotation.set(0,c.cara,0,'YXZ')}
  frente.copy(c.adelante);
  const a=c.accion,id=a?.id||'',p=a?.p||0,hit=a?.hit||.48,t=c.tiempo,g=planeo.paso(c,dt),cru=g.crucero;
  const fis=a&&a.i>=0&&a.i<3,prep=fis?pulse(p,0,hit*.4,hit*.49,hit*.86):0;
  const palmaRapida=id==='jab'||id==='cross',golpe=fis?pulse(p,hit*(palmaRapida?.21:.365),hit*.932,hit+.036,Math.min(.99,hit+.358)):0;
  const palma=palmaRapida,zen=id==='upper',vuelta=id==='tail',pie=id==='kick';
  const lado=id==='jab'?-1:1,danza=vuelta?pulse(p,0,.27,.71,1):0;
  const chispa=id==='orb'||id==='ray',abre=id==='wave'?pulse(p,.25,hit,.69,1):0;
  const unir=id==='wave'?pulse(p,0,.19,.26,hit):0;
  const canal=chispa?pulse(p,0,hit*.66,.79,1):0,lanza=chispa?pulse(p,hit*.58,hit,.65,.95):0;
  const eclipse=id==='orb'?pulse(p,0,.224,.31,hit):0;
  const retro=chispa?pulse(p,hit,hit+.075,hit+.09,hit+.305):0;
  const ecoAccion=resorteBrazos(.24*prep-.61*golpe+.68*retro-.21*lanza+.27*unir-.39*abre,20,.66,dt);
  const flujo=id==='ray'?lanza*Math.sin(t*15):0;
  const sigue=fis?pulse(p,hit,hit+.098,hit+.118,Math.min(1,hit+.418)):0;
  const dash=id==='dash'?pulse(p,0,.21,.53,.98):0;
  const fuerza=c.aturdido||0,bajada=c.aterrizaje,vuelo=clamp(c.velocidadVertical/5,-1,1);
  const paso=c.correr*(1-.8*golpe),respira=Math.sin(t*2.16),inclina=clamp(c.inclinacion,-.88,.85);
  const bajo=c.bajo*golpe*(c.objetivo?clamp((1.01+c.pos.y-c.objetivo.y)/.63):1);
  calma=a||c.correr>.09||fuerza>.08||c.carga>.05?0:calma+dt;
  const reza=Math.max(c.carga,calma>7?.99*pulse((calma-7)%14,0,1.36,3.04,4.8):0,unir);
  const encoge=.088*dash+.047*bajada+.032*prep+.025*reza+.061*fuerza;
  const elevacion=traccion(clamp(c.velocidadVertical*.022,-.124,.115),13,.74,dt);
  const alt=rebote(.021*respira+.075*elevacion+.035*abre+.042*danza-.027*paso-encoge,19,.81,dt);
  const balance=vaiven(-.147*c.viraje+.032*Math.sin(t*1.64)-.04*paso*Math.sin(t*2.45),11,.81,dt);
  const k=1-Math.exp(-dt*(fis?31:16)),f=1-Math.exp(-dt*(fis?32+20*golpe:chispa?21+9*lanza:16));
  const ang=(nombre,x,y,z,mezcla=k)=>h[nombre].quaternion.slerp(q.setFromEuler(euler.set(x,y,z)),mezcla);
  const cintura=h.Raiz,empuje=zen?.298:pie?-.009:palma?.113:vuelta?.097:.022;
  cintura.position.y=base.Raiz.y+alt-(zen?.36:vuelta?.363:pie?.136:.228)*bajo+g.alto*(1-cru)*.035*Math.sin(t*1.27+.6);
  cintura.quaternion.copy(g.inclina);
  cintura.position.x=balance*.19+g.alto*(1-cru)*.02*Math.sin(t*.8)+(palma?lado*.032*(prep-golpe):pie?.037*golpe:0);
  cintura.position.z=lerp(cintura.position.z,empuje*golpe-.076*prep-.055*fuerza+.042*lanza-.06*retro-.048*eclipse,k);
  const pecho=.274*paso-.12*elevacion+.023*respira+.29*dash-.29*fuerza-.18*prep+.28*bajada+.113*reza-.19*abre-.073*canal+.12*lanza-.148*retro-.089*eclipse+.013*flujo-.086*ecoAccion+(zen?.71:pie?-.21:.18)*golpe+(zen?1.14:.34)*bajo-.2*g.cabeceo-.14*g.alza+.05*cru*Math.sin(g.fase-.3);
  const torsoY=(palma?lado*(.41*prep-.55*golpe):pie?.28*prep-.32*golpe:vuelta?-.6*prep:0)+.12*c.viraje+.218*eclipse-.137*lanza+.084*retro+.141*unir-.197*abre-.25*g.alabeo;
  ang('Torso',pecho,torsoY,balance+(pie?.2*golpe:palma?-.105*lado*golpe:0),f);
  const mira=Math.max(0,g.cabeceo)+.4*Math.min(0,g.cabeceo);   // volando, la cara sigue mirando al frente
  ang('Cuello',-.34*pecho+.09*reza-.24*mira,-.33*torsoY,.08*balance-.2*g.alabeo);
  ang('Cabeza',-.47*pecho+(zen?.4*golpe:0)+.31*bajo-.25*inclina*canal+.043*Math.sin(t*2.16-.61)+.137*reza+.15*dash-.16*fuerza-.38*mira,
   -.52*torsoY+.159*Math.sin(t*.94)*(1-canal)*(1-golpe)+.22*c.viraje,-.65*balance-.072*Math.sin(t*1.45)+.085*c.saludo-.3*g.alabeo);
  const residual=Math.atan2(Math.sin(giro.rotation.y),Math.cos(giro.rotation.y));
  const vueltaY=vuelta?TAU*smooth((p-.045)/.735)-.17*pulse(p,0,.092,.12,.27):residual*Math.exp(-dt*24);
  giro.rotation.y=vueltaY;
  // Dos cierres breves desfasados de la respiración. En los ataques afina la mirada.
  const blink=Math.max(pulse(t%4.87,2.84,2.908,2.928,3.036),pulse(t%11.21,7.13,7.19,7.21,7.32));
  energia.value=lerp(energia.value,Math.max(.86*canal,c.carga*.85,abre,.32*golpe,.82*dash),1-Math.exp(-dt*9));if(enAventura())mat.emissiveIntensity=energia.value;
  magia(t,canal,abre,dash);
  const ojos=1-.966*Math.max(blink,.998*reza,.73*fuerza,.22*canal,.16*golpe);
  for(const [s,l] of lados){
   h['Ojo'+l].scale.y=ojos;h['Ojo'+l].position.z=base['Ojo'+l].z+.003*(1-ojos);
   const onda=Math.sin(t*1.91+s*1.17),suelta=.266+.046*onda+.081*paso;
   const flota=Math.sin(t*1.43+s*.62),gesto=.83*pulse(t%10.8,2.32,3.61,5.06,6.65)*(1-paso)*(1-reza)*(a?0:1);
   let X=s*(.127+suelta+.036*flota-.031*elevacion),Y=-.307+.046*onda+.089*paso+.14*elevacion+s*.036,Z=.035+.067*flota-.41*paso+.09*s*c.viraje,flex=.058+.035*flota,mano=-.103+.064*onda-.15*elevacion;
   const coloca=(x,y,z,r,w=0,curl=0)=>{
    X=lerp(X,x,r);Y=lerp(Y,y,r);Z=lerp(Z,z,r);mano=lerp(mano,w,r);flex=lerp(flex,curl,r)
   };
   // Volando: brazos atrás como alas, con una onda lenta; se abren en las curvas y al caer, y se adelantan al frenar
   const rema=g.fase*.9-1-s*.55,fuera=clamp(s*g.alabeo*1.6,-1,1);
   coloca(s*(.4+.05*Math.sin(rema-.7)+.1*Math.max(0,fuera)),-.13+.075*Math.sin(rema)-.13*fuera,-.36,.88*cru,.16+.2*Math.sin(rema-1.3),.05);
   X+=.3*g.lado+s*.22*Math.max(0,g.alza);Y+=.55*Math.max(0,g.alza)+.12*g.alza+.02*g.temblor;Z+=.55*g.frente;
   if(s<0)coloca(-.048,.149,.242,gesto*(1-cru),-.26,.54);
   else coloca(.465,-.192,-.066,gesto*(1-cru),-.24,.16);
   coloca(.026*s,.145+.009*s,.278,Math.max(reza,dash),-.355,.52);
   const vibracion=.008*Math.sin(t*6+s*.6)+flujo*.006;
   const cargaLunar=id==='orb'?clamp(a.c||0):0,espiral=t*2.47;
   const arcoOrb=eclipse*(.052+.058*cargaLunar),cot=arcoOrb*Math.cos(espiral),sen=arcoOrb*Math.sin(espiral);
   coloca((.148+vibracion)*s,.182+.13*inclina+vibracion,.417,canal,-.297,.31);
   if(id==='orb')coloca((.147+cot*.55)*s-.061*eclipse,.213+.1*inclina+(.098*eclipse+sen)*s+.115*cargaLunar*eclipse,.355-.057*s*eclipse+.36*sen,canal*(1-lanza),-.44-.26*s*eclipse,.51);
   coloca((.103+.084*retro+.043*flujo)*s,.195+.5*Math.sin(inclina)+vibracion+.04*retro+s*(.034*lanza+.016*flujo),.592*Math.cos(inclina)-.088*retro,lanza,.12+.16*retro,.01);
   if(id==='wave'){
    const surge=smooth((p-.21)/.29),vuelve=smooth((p-.54)/.43);
    coloca(s*(.103+.56*surge-.19*vuelve),.35+.31*Math.sin(surge*2.83)+.055*s-.58*vuelve,.256-.331*surge+.216*vuelve,Math.max(unir*.78,abre),-.32+.67*surge-.62*vuelve,.21*(1-surge))
   }
   coloca(.737*s,.197+.045*s-.588*bajo+.085*s*Math.sin(p*TAU),.032-.157*s*Math.sin((p-hit)*TAU),danza,-.126);
   if(palma){
    if(lado===s){coloca(s*.239,.124,.025,prep,-.34,.67);coloca(.018*s,.191-.56*bajo,.642-.095*bajo,golpe,.147,.09);coloca(-.144*s,.144-.49*bajo,.454,.64*sigue,-.193,.24)}
    else{coloca(s*.165,.135,.271,prep,.18,.3);coloca(s*.34,-.142,-.379,golpe,-.28,.17)}
   }
   if(zen||pie)coloca(s*(zen?.289:.477),zen?-.15:.012+s*.132,-.38,clamp(golpe+.38*prep),-.136,.19);
   if(pie)coloca(s*.51,.08+s*.182,-.15+.23*s,.76*sigue,-.21,.13);
   if(s<0)coloca(-.34,.526,.222,c.saludo,.17*Math.sin(11*t));
   X+=s*.052*ecoAccion;Y+=.064*ecoAccion;mano+=.27*ecoAccion;
   brazo(s,l,X,Y,Z,1+.12*onda,mano,f,flex);
   const patada=pie&&s===-1?golpe:0;
   const recoge=pie&&s===-1?pulse(p,.035,.259,.311,.493):0;
   h['Pierna'+l].position.x=base['Pierna'+l].x+.017*patada;
   const pliega=Math.sqrt(bajo)*(zen?1.22:vuelta?1.17:pie?.34:.83);
   const patea=g.fase*.85-.8-s*.9;
   ang('Pierna'+l,lerp(.128+.058*s+.207*paso-.065*vuelo+.073*onda,.1+.1*Math.sin(patea),cru)-.8*g.frente-.3*Math.max(0,g.alza)-.245*dash-.18*danza-.125*elevacion+.36*pliega-.52*recoge-patada*(1.86-.54*bajo),s*.025,s*.029,f);
   ang('Rodilla'+l,lerp(.07+.038*s+.221*paso,.2+.13*s+.15*Math.sin(patea-.9),cru)+.4*Math.max(0,g.frente)+.45*Math.max(0,g.alza)+.17*bajada+.69*dash+.92*recoge+.055*patada+.58*pliega,0,0,f);
   ang('Pie'+l,-.092+.42*cru+.24*patada-.14*vuelo,0,0,k)
  }
  tela(c,dt,vueltaY,danza+.68*abre, pie?pulse(p,.018,.15,.723,.946):0,Math.max(0,-alt)+bajo*(zen?.36:vuelta?.363:pie?.136:.228),.49*golpe+.67*retro+.27*canal+.79*abre+.45*dash+.22*reza);
  raiz.updateMatrixWorld(true);
  efectos(c,dt,id,p,hit,canal,lanza,abre,danza,golpe,prep)
 }
 const yo={id:'gardevoir',raiz,animate,reset,getMesh:()=>piel,getAttachments:()=>ap,cadence:()=>0,
  getContact(id,a){
   const parte=ficha.ataques[id]?.origen||partes[id];
   return a&&a.i>=0&&a.i<3&&ap[parte]?[{punto:ap[parte](),radio:id==='upper'?.116:.089,parte}]:[]
  },
  attack(id,a,decir){const v={upper:['ha',.4,.75],kick:['ha',.42,.7],tail:['hah',.45,.8]}[id];if(v)decir?.(...v)},
  avisa(evento){if(evento==='energiaLlena')inicioFlash=0;if(evento==='suelta')yo.playVoice('grito',.45);else if(evento==='energiaLlena')yo.playVoice('hah',.4)},
  entra(){yo.playVoice('saludo',.5)},
  dispose(){raiz.removeFromParent();piel.skeleton.dispose();geo.dispose();surco.dispose();hilo.dispose();hechizo.dispose();anillos.dispose();lucesGeo.dispose();brillo.dispose();tinta.dispose();mat.dispose()}
 };

 // Voz suave, de dos notas con eco
 yo.playVoice=(tipo,vol=.5)=>{
  if(!audio||muted||!master||(tipo==='hm'||tipo==='dolor')&&Math.random()<.45)return;
  const [f,g,d]={saludo:[660,990,.34],grito:[784,1175,.42],hah:[698,880,.24],ha:[740,830,.15],hm:[587,622,.13],dolor:[620,430,.2],carga:[523,784,.6]}[tipo]||[660,880,.2];
  tone(f,g,d,.13*vol);tone(f*2.005,g*2.005,d*.8,.035*vol,'triangle');tone(g,g*1.12,d*1.5,.07*vol,'sine',d*.75);tone(g*1.5,g*1.5,d*1.6,.03*vol,'sine',d*1.05)
 };
 const avisa=yo.avisa;yo.avisa=(evento,d)=>evento==='cargaInicio'?yo.playVoice('carga',.4):avisa(evento,d);
 return yo
},{clase:'tema-ficha',
 insignia:'<path d="M32 8C17 8 9 19 10 33c1 10 6 16 11 18l2-11 9 14 6-15 5 12c6-3 10-9 11-18C55 19 47 8 32 8Z" fill="#98d692"/><path d="M43 27l17-9-7 11 8 1-9 5 5 5-12 1Z" fill="#fff"/><path d="M38 30q5-4 8 1-1 7-5 7t-3-8Z" fill="#e0394f"/><path d="M31 9q-3 20 1 38M20 14q-5 12-4 24" fill="none" stroke="#4b9458" stroke-width="2"/>'});

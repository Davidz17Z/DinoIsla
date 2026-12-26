// Lo que se ve del escenario de una pelea: el suelo mojado, helado, ardiendo, electrificado o agrietado; las ondas que corren por él; las rocas,
// troncos y arbustos que se pueden romper; las nubes de vapor y polvo; y el tiempo que hace. Todo lo decide el núcleo (entorno.js): aquí solo se dibuja.
const SUELO=(()=>{
 const {grupo,una,suelta,echa,MEZCLA,RUIDO,ruidoT,FIN,CALMA,az,cant,tono}=EFECTOS,V=COMBATE.V;
 // ---- el suelo: una malla pegada al terreno y un mapa con lo que tiene cada casilla de 1 m ----
 const M=40,LADO=M,N=mobile||LIGERO?48:80,datos=new Uint8Array(M*M*4),datos2=new Uint8Array(M*M*4);
 const tex=d=>{const t=new T.DataTexture(d,M,M);t.magFilter=t.minFilter=T.LinearFilter;t.needsUpdate=true;return t},mapa=tex(datos),mapa2=tex(datos2);
 const geo=new T.PlaneGeometry(LADO,LADO,N,N).rotateX(-PI/2);
 const U={ruidoT,mapa:{value:mapa},mapa2:{value:mapa2},centro:{value:new T.Vector2()},hora:{value:0},ondas:{value:[0,1,2].map(()=>new T.Vector4(0,0,-1,0))},tonoOnda:{value:[0,1,2].map(()=>new T.Color())},aviso:{value:new T.Vector4(0,0,-1,0)},borde:{value:new T.Vector4(0,0,17,0)},apunta:{value:new T.Vector4(0,0,-1,0)},via:{value:[0,1,2,3].map(()=>new T.Vector4())},viaK:{value:[0,1,2,3].map(()=>new T.Vector4())}};
 const mat=new T.ShaderMaterial({...MEZCLA,polygonOffset:true,polygonOffsetFactor:-3,polygonOffsetUnits:-6,uniforms:U,vertexShader:`varying vec3 w;varying vec3 v;uniform vec4 ondas[3];
void main(){vec3 p=position;w=(modelMatrix*vec4(p,1.)).xyz;for(int i=0;i<3;i++)if(ondas[i].z>0.){float d=distance(p.xz+modelMatrix[3].xz,ondas[i].xy)-ondas[i].z;p.y+=.22*ondas[i].w*exp(-d*d*5.);}
 vec4 m=modelViewMatrix*vec4(p,1.);v=-m.xyz;w=vec3(p.x+modelMatrix[3].x,p.y,p.z+modelMatrix[3].z);gl_Position=projectionMatrix*m;}`,
 fragmentShader:`varying vec3 w,v;uniform sampler2D mapa,mapa2;uniform vec2 centro;uniform float hora;uniform vec4 ondas[3],aviso,borde,apunta,via[4],viaK[4];uniform vec3 tonoOnda[3];\n${RUIDO}
void tapa(inout vec4 o,vec3 c,float a){o.rgb=mix(o.rgb,c,a);o.a=a+o.a*(1.-a);}
vec2 pto(vec2 c){return .5+.42*sin(6.283*vec2(az(c),az(c+17.3)));}
// Lo lejos que está el borde de la placa de tierra más cercana: así una grieta corre recta, se quiebra y se junta con otras
float placa(vec2 p){vec2 i=floor(p),f=fract(p),mr=vec2(0.);float m=9.;for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){vec2 g=vec2(float(x),float(y)),r=g+pto(i+g)-f;float d=dot(r,r);if(d<m){m=d;mr=r;}}float b=9.;for(int y=-2;y<=2;y++)for(int x=-2;x<=2;x++){vec2 g=vec2(float(x),float(y)),r=g+pto(i+g)-f,q=r-mr;if(dot(q,q)>1e-4)b=min(b,dot(.5*(mr+r),normalize(q)));}return b;}
void main(){vec2 p=w.xz,u=(p-centro)/${LADO}.+.5;if(u.x<.01||u.y<.01||u.x>.99||u.y>.99)discard;vec4 e=texture2D(mapa,u),g=texture2D(mapa2,u);float adit=0.;vec4 o=vec4(0.);vec3 luz=vec3(0.);
 float n=fb(p*1.7),n2=ru(p*6.3);
 float quem=smoothstep(.12,.5,g.g+(n-.5)*.5)*g.g*1.5;if(g.g>.02)tapa(o,vec3(.018,.014,.012),clamp(quem*.78,0.,.8));
 if(e.r>.02){float m=smoothstep(.05,.42,e.r+(n-.5)*.42);vec3 no=normalize(vec3((ru(p*2.6+hora*.5)-.5)*.35,1.,(ru(p*2.6+9.-hora*.4)-.5)*.35));vec3 vi=normalize(transpose(mat3(viewMatrix))*v);float fr=pow(1.-max(0.,dot(no,vi)),3.);tapa(o,vec3(.02,.03,.035),m*.42);luz+=vec3(.42,.56,.62)*fr*m*.8+vec3(1.,.93,.75)*pow(max(0.,dot(reflect(-vi,no),normalize(vec3(.5,.62,.3)))),60.)*m;}
 if(e.g>.02){float h=smoothstep(.12,.34,e.g+(n-.5)*.3);float gr=abs(fb(p*2.1+3.)-.5),gr2=abs(ru(p*4.7)-.5);float l=smoothstep(.028,.0,gr)*.7+smoothstep(.02,0.,gr2)*.35;vec3 vi=normalize(transpose(mat3(viewMatrix))*v);float fr=pow(1.-max(0.,vi.y),2.5);tapa(o,mix(vec3(.36,.62,.76),vec3(.8,.93,1.),n*.7+l),h*.8);luz+=(vec3(.5,.72,.86)*fr+vec3(1.)*step(.985,az(floor(p*42.)))*.6)*h;}
 if(g.r>.02){vec2 r=p*1.05+(vec2(ru(p*5.),ru(p*5.+7.))-.5)*.16;float k=placa(r),s=smoothstep(.25,.8,g.r+(n-.5)*.7),q=smoothstep(.034*s+.004,.0,k)*s;tapa(o,vec3(.03,.021,.014),q*.86);luz+=vec3(.075,.058,.036)*smoothstep(.075,.03,k)*(1.-q)*s;}
 if(e.b>.02){float f=smoothstep(.0,.4,e.b),b=fb(p*3.1+vec2(0.,-hora*.7)),r=smoothstep(.5,.78,b+f*.12);luz+=vec3(.72,.15,.02)*r*f+vec3(.16,.03,.004)*f*.5;tapa(o,vec3(.02,.01,.006),f*.72);}
 if(e.a>.02){float k=floor(hora*24.),l=0.;for(int i=0;i<2;i++){float q=abs(fb(p*(1.7+float(i))+vec2(k*1.7,k*.9)+float(i)*5.)-.5);l+=smoothstep(.035,.0,q);}luz+=vec3(1.5,1.25,.45)*l*e.a*2.2+vec3(.32,.3,.12)*e.a;}
 for(int i=0;i<3;i++)if(ondas[i].z>0.){float d=distance(p,ondas[i].xy)-ondas[i].z,k=exp(-d*d*(d>0.?16.:2.4))*ondas[i].w;tapa(o,tonoOnda[i]*(.25+.35*n2),k*.62);luz+=tonoOnda[i]*exp(-d*d*42.)*ondas[i].w*.7;}
 if(aviso.z>0.){float d=distance(p,aviso.xy),r=aviso.z;float l=smoothstep(.07,.0,abs(d-r))+smoothstep(.05,0.,abs(d-r*aviso.w))+.13*step(d,r);luz+=vec3(1.5,1.15,.25)*l*(.65+.35*sin(hora*22.));}
 // por dónde va a pasar algo: una calle con flechas que corren hacia donde va y que se llena según se acerca el momento. x medio ancho, y fuerza, z cuánto falta, w rumbo ya fijo
 for(int i=0;i<4;i++)if(viaK[i].y>0.){vec2 ba=via[i].zw-via[i].xy,pa=p-via[i].xy;float L=length(ba);ba/=L;float s=dot(pa,ba),q=abs(dot(pa,vec2(-ba.y,ba.x))),h=viaK[i].x,F=viaK[i].w;if(s>0.&&s<L&&q<h+.12){float punta=smoothstep(0.,.7,s)*smoothstep(L,L-1.6,s)*viaK[i].y,fl=fract((s+q*.7)*.55-hora*(1.1+1.6*F)),l=smoothstep(.1,.02,abs(q-h))*1.1+smoothstep(.0,.05,fl)*smoothstep(.34,.2,fl)*step(q,h*.72)*.55+(.1+.2*step(s,L*viaK[i].z))*step(q,h);tapa(o,vec3(.07,.02,.005),.34*step(q,h)*punta);luz+=mix(vec3(1.05,.68,.2),vec3(1.5,.32,.08),F)*l*punta;}}
 if(borde.w>0.){float d=distance(p,borde.xy);float l=smoothstep(.06,.0,abs(d-borde.z))+.22*smoothstep(1.,0.,abs(d-borde.z));l*=smoothstep(.25,.75,ru(vec2(atan(p.x-borde.x,p.y-borde.y)*26.,1.)));luz+=vec3(1.1,.72,.22)*l*borde.w;}
 if(apunta.z>0.){float d=distance(p,apunta.xy),an=atan(p.x-apunta.x,p.y-apunta.y)+hora*.6;float l=smoothstep(.035,.0,abs(d-apunta.z))*step(.18,abs(fract(an*.6366)-.5));luz+=vec3(1.05,.72,.28)*l*apunta.w;}
 vec3 c=o.rgb*o.a+luz;float a=max(o.a,0.);if(a+luz.r+luz.g+luz.b<.004)discard;gl_FragColor=vec4(c,1.);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
 gl_FragColor.a=a;}`});
 const malla=new T.Mesh(geo,mat);malla.frustumCulled=false;malla.renderOrder=2;malla.visible=false;grupo.add(malla);let cx=0,cz=0,ondas=[],latido=0;
 // Solo se dibujan los trozos en los que hay algo. Este dibujo es caro y casi siempre el suelo está limpio: entero, frenaba toda la pelea
 const IX=new Uint16Array(N*N*6),trozos=new T.BufferAttribute(IX,1).setUsage(T.DynamicDrawUsage),hay=new Uint8Array(M*M),PASO=LADO/N;geo.setIndex(trozos);geo.setDrawRange(0,0);
 function recorta(){
  hay.fill(0);let algo=false;
  for(let j=0;j<M;j++)for(let i=0;i<M;i++){const k=(j*M+i)*4;if(datos[k]>3||datos[k+1]>3||datos[k+2]>3||datos[k+3]>3||datos2[k]>3||datos2[k+1]>3){algo=true;for(let b=Math.max(0,j-1);b<=Math.min(M-1,j+1);b++)for(let a=Math.max(0,i-1);a<=Math.min(M-1,i+1);a++)hay[b*M+a]=1}}
  const aros=[];for(const o of U.ondas.value)if(o.z>0)aros.push([o.x,o.y,o.z-2.4,o.z+2.4]);   // se ensanchan entre una cuenta y la siguiente
  const v=U.aviso.value,b=U.borde.value,p=U.apunta.value;if(v.z>0)aros.push([v.x,v.y,-1,v.z+.6]);if(b.w>0)aros.push([b.x,b.y,b.z-1.6,b.z+1.6]);if(p.z>0)aros.push([p.x,p.y,-1,p.z+1]);const tiras=[];U.viaK.value.forEach((k,i)=>{if(k.y>0){const q=U.via.value[i],L=Math.hypot(q.z-q.x,q.w-q.y)||1;tiras.push([q.x,q.y,(q.z-q.x)/L,(q.w-q.y)/L,L,k.x+1])}});
  let n=0;if(algo||aros.length||tiras.length)for(let j=0;j<N;j++)for(let i=0;i<N;i++){
   const x=(i+.5)*PASO,z=(j+.5)*PASO;let si=hay[Math.min(M-1,z|0)*M+Math.min(M-1,x|0)];if(!si)for(const q of aros){const d=Math.hypot(x-LADO/2+cx-q[0],z-LADO/2+cz-q[1]);if(d>q[2]&&d<q[3]){si=1;break}}if(!si)for(const q of tiras){const a=x-LADO/2+cx-q[0],b=z-LADO/2+cz-q[1],s=a*q[2]+b*q[3];if(s>-1&&s<q[4]+1&&Math.abs(b*q[2]-a*q[3])<q[5]){si=1;break}}
   if(si){const a=j*(N+1)+i,c=a+N+1;IX[n++]=a;IX[n++]=c;IX[n++]=a+1;IX[n++]=c;IX[n++]=c+1;IX[n++]=a+1}
  }
  malla.visible=n>0;geo.setDrawRange(0,n);if(n){trozos.clearUpdateRanges?.();trozos.addUpdateRange?.(0,n);trozos.needsUpdate=true}
 }
 function pega(x,z){
  cx=Math.round(x);cz=Math.round(z);const p=geo.attributes.position;for(let i=0;i<p.count;i++){const a=cx+p.getX(i),b=cz+p.getZ(i);p.setY(i,Math.max(terreno.altura(a,b),Math.min(terreno.nivel(a,b),terreno.altura(a,b)+3))+.035)}p.needsUpdate=true;malla.position.set(cx,0,cz);U.centro.value.set(cx,cz);datos.fill(0);datos2.fill(0);mapa.needsUpdate=mapa2.needsUpdate=true;ondas=[];for(const o of U.ondas.value)o.z=-1;U.aviso.value.z=U.apunta.value.z=-1;U.borde.value.w=0;for(const k of U.viaK.value)k.y=0;malla.visible=false
 }
 const ARDE={hierba:1,hojarasca:1.3,tierra:.12};
 function lee(E){
  datos.fill(0);datos2.fill(0);
  for(const c of E.casillas.values()){const i=c.i-cx+M/2,j=c.j-cz+M/2;if(i<0||j<0||i>=M||j>=M)continue;const k=(j*M+i)*4;datos[k]=c.honda?0:c.moja*255;datos[k+1]=c.hielo*255;datos[k+2]=c.fuego*255;datos[k+3]=c.carga>0?Math.min(1,c.carga/.35)*255:0;datos2[k]=c.grieta*255;const q=ARDE[c.base]||0;datos2[k+1]=q?clamp(1-c.quema/q)*255:0}
  mapa.needsUpdate=mapa2.needsUpdate=true
 }

 // ---- rocas, troncos, arbustos, el hueso que se lanza: una llamada de dibujo por clase ----
 const PO=new T.Object3D(),cuanto=(g,m,k)=>{const o=new T.InstancedMesh(g,m,k);o.instanceMatrix.setUsage(T.DynamicDrawUsage);o.castShadow=gfx.shadows>0;o.receiveShadow=true;o.frustumCulled=false;o.count=0;grupo.add(o);return o};
 const roca=cuanto(vegetacion.piedra(mobile?1:2,31.7,1,1,1),terreno.viste(new T.MeshLambertMaterial({vertexColors:true}),3,.9),64);
 const palo=(()=>{const g=new T.CylinderGeometry(.5,.55,1,mobile?9:14,4).rotateZ(PI/2),p=g.attributes.position,c=[];for(let i=0;i<p.count;i++){const y=p.getY(i),z=p.getZ(i),x=p.getX(i),r=Math.hypot(y,z),k=1+.09*Math.sin(Math.atan2(y,z)*5+x*7);p.setY(i,y*k);p.setZ(i,z*k);const punta=Math.abs(x)>.49&&r<.49,q=punta?[.42,.29,.16]:[.12+.05*Math.sin(x*31+y*40),.075,.045];c.push(...q)}g.setAttribute('color',new T.Float32BufferAttribute(c,3));g.computeVertexNormals();return cuanto(g,new T.MeshLambertMaterial({vertexColors:true}),16)})();
 const mata=cuanto(vegetacion.mata,vegetacion.follaje,16);for(let i=0;i<16;i++)mata.setColorAt(i,new T.Color(1,1,1));mata.receiveShadow=!mobile;   // como los árboles, que usan el mismo material: si no, el motor cambia de programa dos veces por cuadro
 const hueso=(()=>{const P=[];const g=new T.CapsuleGeometry(.05,.34,4,10).rotateZ(PI/2);const une=[g,...[[.2,.055],[.2,-.055],[-.2,.055],[-.2,-.055]].map(([x,y])=>new T.SphereGeometry(.068,10,8).translate(x,y,0))];const n=[],ix=[];for(const q of une){const b=P.length/3;P.push(...q.attributes.position.array);n.push(...q.attributes.normal.array);for(const i of q.index.array)ix.push(i+b)}const r=new T.BufferGeometry();r.setAttribute('position',new T.Float32BufferAttribute(P,3));r.setAttribute('normal',new T.Float32BufferAttribute(n,3));r.setIndex(ix);return cuanto(r,new T.MeshLambertMaterial({color:0xe8dcc0}),4)})();
 // La sombra pegada al pie de cada cosa: sin ella parecen flotar
 const mancha=(()=>{const o=cuanto(new T.CircleGeometry(1,18).rotateX(-PI/2),basic(0x0a0c12,{transparent:true,opacity:.6,map:glowTex,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-4,polygonOffsetUnits:-8}),40);o.castShadow=o.receiveShadow=false;o.renderOrder=1;return o})();
 const pon=(m,x,y,z,sx,sy,sz,ry=0,rx=0,rz=0)=>{if(m.count>=m.instanceMatrix.count)return;PO.position.set(x,y,z);PO.rotation.set(rx,ry,rz,'YXZ');PO.scale.set(sx,sy,sz);PO.updateMatrix();m.setMatrixAt(m.count++,PO.matrix)};
 function cosas(b,dt){
  roca.count=palo.count=mata.count=hueso.count=mancha.count=0;const h=EFECTOS.hora;
  for(const o of b.entorno.objetos){
   let {x,y,z}=o.p,rx=0;const sale=o.sale?clamp(o.t/o.sale):1;
   if(o.vuela){const a=b.ataques.find(q=>q.objeto===o);if(a){x=a.p.x;y=a.p.y-o.alto/2;z=a.p.z;rx=h*9}}
   const tiembla=o.toca>0?(o.toca-=dt,Math.sin(h*70)*.03):0;x+=tiembla;
   if(o.tipo==='tronco')pon(palo,x,y+o.alto*.48,z,o.r*3.1,o.alto,o.alto,o.gira,rx);
   else if(o.tipo==='arbusto')pon(mata,x,y-.04,z,o.r*1.2,o.alto*1.12,o.r*1.2,o.gira,.05*Math.sin(h*2+x));
   else if(o.tipo==='losa')pon(roca,x,y+o.alto*(.42*sale-.5*(1-sale)),z,o.r*1.02,o.alto*.62,o.r*.66,o.gira);
   else if(o.tipo==='monolito'){const q=1-o.vida/o.max,c=Math.cos(o.gira),n=Math.sin(o.gira);pon(roca,x,y+o.alto*.3,z,o.r*1.02,o.alto*.44,o.r*.94,o.gira);pon(roca,x+c*o.r*.12,y+o.alto*.62,z+n*o.r*.12,o.r*.8,o.alto*.42,o.r*.72,o.gira+1.1,.05+.1*q,.06);pon(roca,x-c*o.r*.6,y+o.alto*.2,z-n*o.r*.6,o.r*.55,o.alto*.27,o.r*.5,o.gira+2.3,.1)}
   else pon(roca,x,y+o.alto*(o.vuela?.42:.35),z,o.r*1.06,o.alto*.66,o.r*1.02,o.gira,rx);
   if(!o.vuela&&o.tipo!=='arbusto'&&sale>.6)pon(mancha,x,terreno.altura(x,z)+.03,z,o.r*(o.tipo==='tronco'?3.4:2.3),1,o.r*(o.tipo==='tronco'?1.7:2.3),o.gira);
   if(o.lleva&&Math.random()<dt*26)EFECTOS.echa('Psíquico',V.de(x+az()*o.r,y+o.alto*Math.random(),z+az()*o.r),V.de(0,1,0),.5,.35,o.r*.5);
   if(o.fuego>.05)llamas(x,y+o.alto*.45,z,o.r*.9,o.fuego,o.gira*7)
  }
  for(const a of b.ataques)if(a.forma==='proyectil'&&!a.objeto&&a.giro){const k=a.t*13+a.id;if(a.mov.id==='huesomerang')pon(hueso,a.p.x,a.p.y,a.p.z,1.15,1.15,1.15,a.t*24,PI/2-.25);else pon(roca,a.p.x,a.p.y,a.p.z,a.r*1.1,a.r,a.r*1.05,k,k*.7)}
  for(const m of [roca,palo,mata,hueso,mancha]){m.visible=m.count>0;if(m.visible)m.instanceMatrix.needsUpdate=true}
 }
 // Fuego que se queda en un sitio: dos lenguas que suben sin parar
 function llamas(x,y,z,r,f,sem){const h=EFECTOS.hora;for(let i=0;i<2;i++){const u=(h*1.25+sem*.37+i*.5)%1;una('llama',x+Math.sin(sem*3+i*2.4)*r*.4,y+r*(.35+u*.9)*(.5+.5*f),z+Math.cos(sem*5+i*2)*r*.4,r*(1.05-.35*u)*(.45+.6*f),0xff6a19,0xffe08a,Math.min(1,u*5)*.95,.8,u*.75,(sem+i*.31)%1)}
  if(Math.random()<.05*f)suelta('chispa',V.de(x+az()*r,y+r,z+az()*r),.02,0xff6a19,0xffe08a,{v:V.de(az(),1.6,az()),vida:.9,cae:-1.2,estira:.03,revuelve:6})}

 // ---- el tiempo que hace: gotas, copos o arena dentro de una caja que va con la cámara ----
 const NG=mobile?300:850,lluvia=new T.InstancedBufferGeometry();lluvia.setAttribute('position',new T.Float32BufferAttribute([-1,0,0,1,0,0,1,1,0,-1,1,0],3));lluvia.setIndex([0,1,2,0,2,3]);lluvia.setAttribute('az',new T.InstancedBufferAttribute(Float32Array.from({length:NG*4},Math.random),4));lluvia.instanceCount=NG;
 const UL={hora:{value:0},ojo:{value:vec()},vel:{value:vec()},col:{value:new T.Color()},tam:{value:new T.Vector2()},alfa:{value:0},redondo:{value:0}};
 const gotas=new T.Mesh(lluvia,new T.ShaderMaterial({...MEZCLA,uniforms:UL,vertexShader:`attribute vec4 az;uniform vec3 ojo,vel;uniform float hora,redondo;uniform vec2 tam;varying vec2 q;varying float k;
void main(){vec3 L=vec3(20.,12.,20.),p=az.xyz*L+vel*hora*(.8+.4*az.w);p.xz+=redondo*.7*vec2(sin(hora*1.3+az.w*40.),cos(hora*1.1+az.x*40.));p=mod(p-ojo+L*.5,L)-L*.5+ojo;vec4 m=viewMatrix*modelMatrix*vec4(p,1.);vec2 d=(viewMatrix*vec4(vel,0.)).xy;d=normalize(d+vec2(1e-4));q=vec2(position.x,position.y*2.-1.);k=smoothstep(10.,6.,length(p-ojo))*smoothstep(.5,1.6,-m.z);m.xy+=d*q.y*tam.y+vec2(d.y,-d.x)*q.x*tam.x;gl_Position=projectionMatrix*m;}`,
  fragmentShader:`varying vec2 q;varying float k;uniform vec3 col;uniform float alfa,redondo;void main(){float a=mix((1.-abs(q.x))*(1.-q.y*q.y),smoothstep(1.,.3,length(q)),redondo)*alfa*k,adit=.35;if(a<.01)discard;vec3 c=col;${FIN}}`}));gotas.frustumCulled=false;gotas.renderOrder=8;gotas.visible=false;grupo.add(gotas);
 //        x viento, caída, color, ancho, largo, opacidad, redondo · niebla: multiplica la del bosque · luz: exposición · tinte de la niebla y cuánto
 const TIEMPO={despejado:{luz:1},lluvia:{v:[1.4,-15],c:0xbfd6e4,t:[.008,.24],a:.6,niebla:1.5,luz:.8,tinte:[0x8ba2ad,.35]},tormenta:{v:[3.4,-18],c:0xb8cde0,t:[.007,.26],a:.6,niebla:2,luz:.6,tinte:[0x56667a,.6]},nieve:{v:[4.6,-2.6],c:0xffffff,t:[.03,.03],a:.9,r:1,niebla:4.2,luz:.95,tinte:[0xcfdfe8,.7]},niebla:{niebla:9,luz:.88,tinte:[0xb9c8c6,.65]},sol:{luz:1.2,niebla:.8,tinte:[0xffe2a8,.3]},arena:{v:[9,-1.2],c:0xd8b478,t:[.012,.12],a:.65,niebla:5,luz:.92,tinte:[0xc9a266,.75]},viento:{v:[11,-.8],c:0xe8f2e0,t:[.006,.4],a:.2,luz:1},astral:{v:[.3,.55],c:0xffe7a8,t:[.024,.024],a:.8,r:1,niebla:1.4,luz:.5,tinte:[0x2a3478,.75]}};
 let quiere=TIEMPO.despejado,mezclaT=0,previo=null,truena=0;const tinte=new T.Color();
 function tiempo(id,dir){quiere=TIEMPO[id]||TIEMPO.despejado;gotas.visible=!!quiere.v;if(quiere.v){UL.vel.value.set(Math.sin(dir)*quiere.v[0],quiere.v[1],Math.cos(dir)*quiere.v[0]);UL.col.value.copy(tono(quiere.c));UL.tam.value.set(...quiere.t);UL.alfa.value=quiere.a;UL.redondo.value=quiere.r||0}}
 // Después de que el bosque ponga su luz y su niebla de siempre. Ese color lo escribe otro solo cuando cambia: se guarda el suyo y se devuelve al acabar
 let suya=null;const mia=new T.Color();
 function luz(dt,activo){
  const q=quiere;mezclaT=clamp(mezclaT+(activo&&q!==TIEMPO.despejado?dt:-dt)*.9);truena=Math.max(0,truena-dt*3.2);
  if(suya&&scene.fog.color.equals(mia))scene.fog.color.copy(suya);
  if(mezclaT>0&&q.tinte){suya=(suya||new T.Color()).copy(scene.fog.color);tinte.copy(tono(q.tinte[0]));scene.fog.color.lerp(tinte,q.tinte[1]*mezclaT);mia.copy(scene.fog.color)}else suya=null;
  scene.background.copy(scene.fog.color);
  if(mezclaT>0)scene.fog.density*=lerp(1,q.niebla||1,mezclaT);renderer.toneMappingExposure*=lerp(1,q.luz||1,mezclaT)*(1+(CALMA?.15:.9)*truena)
 }

 // Lo que preparan los demás y se puede esquivar andando: por dónde pasará una embestida (se fija un instante antes) y dónde irá a dar cada puñado de proyectiles
 function vias(b){
  let i=0;const yo=PELEA.yo,pon=(x,z,X,Z,h,f,u,fijo)=>{if(i<4){U.via.value[i].set(x,z,X,Z);U.viaK.value[i++].set(h,f,u,fijo)}};
  if(b.fase==='lucha'&&yo)for(const l of b.luchadores){
   const a=l.accion,m=a?.mov;if(!m||l.equipo===yo.equipo||l.ko||a.fase>2||!(m.forma==='carga'&&m.alcance>4||m.grupos))continue;const T01=(m.tiempos[0]+m.tiempos[1])*a.alarga,u=a.fase<2?clamp(a.total/T01):1,q=a.meta||l.orden.apunta||PELEA.yo.p,dx=q.x-l.p.x,dz=q.z-l.p.z,D=Math.hypot(dx,dz)||1,x=dx/D,z=dz/D,k=smooth(clamp(u*5));
   if(m.forma==='carga'){if(a.fase===2){const d=a.dir;if(d)pon(l.p.x,l.p.z,l.p.x+d.x*3.4,l.p.z+d.z*3.4,l.radio+m.radio,.5*(1-clamp(a.t/a.dura)),1,1);continue}pon(l.p.x+x*l.radio*.6,l.p.z+z*l.radio*.6,l.p.x+x*(m.alcance+l.radio),l.p.z+z*(m.alcance+l.radio),l.radio+m.radio,k,u,a.meta?1:0)}
   else{const G=m.grupos,h=m.cantidad/G;for(let j=0;j<G;j++){if(a.fase===2&&a.salen>=(j+1)*h)continue;const g=(j===G-1?0:j%2?1:-1)*m.abertura*(1+Math.floor(j/2)*.8),c=Math.cos(g),s=Math.sin(g),X=x*c+z*s,Z=z*c-x*s,de=Math.max(l.radio,D-3.4);pon(l.p.x+X*de,l.p.z+Z*de,l.p.x+X*(D+2.6),l.p.z+Z*(D+2.6),.2+.1*D,k*(a.fase===2?.9:.75),clamp((u-.25*j)/(1-.25*j)),a.fase===2&&a.salen>=j*h?1:0)}}
  }
  for(;i<4;i++)U.viaK.value[i].y=0
 }

 // ---- cada cuadro ----
 function actualiza(b,dt){
  const E=b.entorno,h=EFECTOS.hora;U.hora.value=h;const cuenta=(latido+=dt)>.066;if(cuenta){latido=0;lee(E)}
  ondas=ondas.filter(o=>(o.t-=dt)>0);let i=0;
  for(const a of b.ataques)if(a.forma==='onda'&&i<3){const e=a.mov.id==='terremoto'||a.e.estilo==='tierra'?0xc9a06a:a.e.color;U.ondas.value[i].set(a.p.x,a.p.z,Math.max(.05,a.radio),clamp(a.fuerza/12)*(1-.6*a.radio/a.mov.alcance));U.tonoOnda.value[i++].copy(tono(e));
   for(let k=cant(a.radio*5*dt*30*.35);k--;){const g=Math.random()*TAU,x=a.p.x+Math.sin(g)*a.radio,z=a.p.z+Math.cos(g)*a.radio;echa(a.tipo==='Tierra'||a.e.solido>.6?'Tierra':a.tipo,V.de(x,terreno.altura(x,z)+.08,z),V.de(0,1,0),3.2,.32,.24)}}
  for(;i<3;i++)U.ondas.value[i].z=-1;
  const y=E.rayo;U.aviso.value.set(y?y.p.x:0,y?y.p.z:0,y?1.7:-1,y?clamp(y.t/1.3):0);
  const l=PELEA.yo;if(l){const d=Math.hypot(l.p.x-E.centro.x,l.p.z-E.centro.z);U.borde.value.set(E.centro.x,E.centro.z,E.radio+.4,clamp((d-E.radio+4)/3.5)*.9)}
  // el campo que se está a punto de poner enseña dónde va a caer
  const ac=l?.accion,ap=ac&&ac.fase<2&&ac.mov.forma==='campo'&&l.orden.apunta;if(ap){const d=clamp(V.plano(l.p,ap),1.5,ac.mov.alcance),u=V.norm(V.de(ap.x-l.p.x,0,ap.z-l.p.z));U.apunta.value.set(l.p.x+u.x*d,l.p.z+u.z*d,ac.mov.radio,.8)}else U.apunta.value.z=-1;
  vias(b);if(cuenta)recorta();
  cosas(b,dt);
  for(const c of E.casillas.values()){
   if(c.fuego>.14)llamas(c.x+Math.sin(c.k)*.2,Math.max(c.y,c.nivel)-.05,c.z+Math.cos(c.k)*.2,.3,c.fuego,c.k%97);
   if(c.carga>0&&Math.random()<dt*9)suelta('rayito',V.de(c.x+az(),Math.max(c.y,c.nivel)+.12,c.z+az()),.36,0xffd93a,0xfffde0,{vida:.1,giro:Math.random()*6})
  }
  for(const q of E.nubes){const v=q.que==='vapor',k=mobile||LIGERO?3:5;for(let i=0;i<k;i++){const a=i*2.4+q.r0*7,r=q.r*.62*Math.sqrt((i+.5)/k);una('humo',q.p.x+Math.sin(a+h*.12)*r,q.p.y+.25*q.r*Math.sin(i*1.7+h*.4),q.p.z+Math.cos(a+h*.12)*r,q.r*(k<4?.8:.74),v?0xdfe9ee:0xb39b7a,0xffffff,clamp(q.densidad*1.1)*(v?.6:.4),0,.12,(i*.37+q.r0)%1,a+h*.1)}}
  if(gotas.visible){UL.hora.value=h;UL.ojo.value.set(cam.position.x,cam.position.y+bosque.base,cam.position.z)}
  if(quiere===TIEMPO.lluvia||quiere===TIEMPO.tormenta)for(let k=cant(dt*(mobile?14:40));k--;){const a=Math.random()*TAU,r=8*Math.sqrt(Math.random()),x=cam.position.x-Math.sin(camYaw)*4+Math.sin(a)*r,z=cam.position.z-Math.cos(camYaw)*4+Math.cos(a)*r,yy=Math.max(terreno.altura(x,z),terreno.nivel(x,z))+.03;suelta('anillo',V.de(x,yy,z),.03,0xcfe2ee,0xffffff,{vida:.32,crece:5,alfa:.45,plano:V.de(0,1,0)})}
 }
 return {pega,actualiza,luz,tiempo,truena:k=>{truena=Math.max(truena,k)},get obstaculos(){return roca.count+palo.count+mata.count},
  limpia(){for(const m of [roca,palo,mata,hueso,mancha])m.count=0;gotas.visible=false;quiere=TIEMPO.despejado;datos.fill(0);datos2.fill(0);malla.visible=false;mapa.needsUpdate=mapa2.needsUpdate=true}}
})();

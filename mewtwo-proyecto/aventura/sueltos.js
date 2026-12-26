// Cosas sueltas por el suelo del bosque: piñas y piedras pequeñas que ruedan si se tropieza con ellas, bajan las cuestas, rebotan en los
// troncos y flotan o se hunden en el agua. También las hojas que caen de un árbol cuando alguien choca contra él. Las coordenadas son las del bosque.
const sueltos=(()=>{
 const {altura,gradiente,nivel,cerca,contacto,limite}=terreno,MAX=mobile?30:64,CELDA=mobile?4.6:3.8,LEJOS=mobile?11:15,HOJAS=mobile?16:34;
 const h=(i,j,k)=>{let t=Math.imul(i*374761393+j*668265263+k*974634533^0x2f6e2b1,1274126177);t^=t>>>15;t=Math.imul(t,2246822519);return ((t^t>>>13)>>>0)/4294967296};
 // ---- formas ----
 // piña: escamas en espiral alrededor de un huso
 const pinya=(()=>{
  const p=[],c=[],ix=[],A=mobile?7:9,L=mobile?6:8;
  for(let i=0;i<=L;i++)for(let k=0;k<=L;k++){const v=i/L,a=(k%L)/L*TAU,r=Math.sin(PI*Math.min(1,v*.86+.1))**.8*.5,e=Math.max(0,Math.sin(a*A/2+v*17))**2*Math.sin(PI*v),q=r*(1+.3*e),t=.5+.75*e;p.push(Math.cos(a)*q,(v-.5)*1.45,Math.sin(a)*q);c.push(.25*t,.145*t,.075*t);if(i<L&&k<L){const o=i*(L+1)+k;ix.push(o,o+L+1,o+1,o+1,o+L+1,o+L+2)}}
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('color',new T.Float32BufferAttribute(c,3));g.setIndex(ix);g.computeVertexNormals();return g
 })();
 const china=(()=>{const g=new T.IcosahedronGeometry(.5,1),p=g.attributes.position,c=[];for(let i=0;i<p.count;i++){const x=p.getX(i),y=p.getY(i),z=p.getZ(i),k=1+.32*(terreno.ruido(x*4+9,z*4+y*5)-.5);p.setXYZ(i,x*k*1.15,y*k*.8,z*k);const t=.27+.12*terreno.ruido(x*9,z*9+y*7);c.push(t*.86,t*.79,t*.68)}g.computeVertexNormals();const n=g.attributes.normal;for(let i=0;i<p.count;i++){const v=vec().fromBufferAttribute(p,i).normalize().multiplyScalar(.7).add(vec().fromBufferAttribute(n,i).multiplyScalar(.3)).normalize();n.setXYZ(i,v.x,v.y,v.z)}g.setAttribute('color',new T.Float32BufferAttribute(c,3));return g})();
 const mat=new T.MeshLambertMaterial({vertexColors:true}),hace=(g,m,n)=>{const o=new T.InstancedMesh(g,m,n);o.frustumCulled=false;o.count=0;o.receiveShadow=true;o.instanceMatrix.setUsage(T.DynamicDrawUsage);ambiente.grupo.add(o);return o};
 const mallas=[hace(pinya,mat,MAX),hace(china,mat,MAX)];
 const hoja=(()=>{const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute([-1,0,0,-.1,.14,.42,1,0,0,-.1,.14,-.42],3));g.setIndex([0,1,2,0,2,3]);g.computeVertexNormals();return g})();
 const mHojas=hace(hoja,new T.MeshLambertMaterial({color:0x86a63e,side:T.DoubleSide}),HOJAS);
 // ---- una cosa por casilla del suelo, siempre la misma: piñas bajo los árboles y piedras al lado del camino ----
 const vivas=new Map(),caidas=[],PO=new T.Object3D(),G=new T.Quaternion(),eje=vec();let turno=0,ruidoEn=0;
 function nace(i,j){
  const x=(i+.1+.8*h(i,j,1))*CELDA,z=(j+.1+.8*h(i,j,2))*CELDA,y=altura(x,z);
  if(limite({x,z})||nivel(x,z)>y-.05||cerca(x,z).some(s=>contacto(s,x,z).d<s.r+.15))return null;
  const sombra=1-luz.cielo(x,z,y+1),q=h(i,j,3),tipo=DENTRO||terreno.dCamino(x,z)<1.8||q>.8?1:0;if(tipo?q<.45:sombra<.3||q>.72)return null;
  const r=tipo?.035+.045*h(i,j,4):.045+.02*h(i,j,4),o={tipo,r,x,y:y+r*.8,z,vx:0,vy:0,vz:0,giro:new T.Quaternion().setFromEuler(new T.Euler(tipo?0:PI/2,h(i,j,5)*TAU,h(i,j,6)*TAU,'YXZ')),quieta:true,moja:false};return o
 }
 function reparte(){
  const ci=Math.floor(pos.x/CELDA),cj=Math.floor(pos.z/CELDA),n=Math.ceil(LEJOS/CELDA);
  for(const [k,o] of vivas)if(!o||Math.hypot(o.x-pos.x,o.z-pos.z)>LEJOS+6){const [i,j]=k.split(',').map(Number);if(Math.max(Math.abs(i-ci),Math.abs(j-cj))>n+1)vivas.delete(k)}
  let hay=0;for(const o of vivas.values())hay+=!!o;
  for(let i=ci-n;i<=ci+n;i++)for(let j=cj-n;j<=cj+n;j++){const k=i+','+j;if(hay<MAX&&!vivas.has(k)){const o=nace(i,j);vivas.set(k,o);hay+=!!o}}
 }
 const toc=(o,v)=>{if(simTime-ruidoEn<.05||v<.5)return;ruidoEn=simTime;const k=clamp(v/4),d=Math.exp(-Math.hypot(o.x-pos.x,o.z-pos.z)*.25);o.tipo?hiss(.03,2600,900,.05*k*d):hiss(.045,1300,420,.06*k*d)};
 function mueve(o,dt,base){
  const f=fichaJugador(),R=f.cuerpo.radio+o.r,dx=o.x-pos.x,dz=o.z-pos.z,d2=dx*dx+dz*dz,pies=base+pos.y;
  if(d2<R*R&&pies<o.y+o.r&&pies+f.altura*.5>o.y-o.r){   // un pie que le da
   const d=Math.sqrt(d2)||1e-4,nx=dx/d,nz=dz/d,c=vel.x*nx+vel.z*nz-(o.vx*nx+o.vz*nz);o.x=pos.x+nx*R;o.z=pos.z+nz*R;
   if(c>.1){const m=o.tipo?.9:1.2,k=c*m;o.vx+=nx*k+vel.x*.15;o.vz+=nz*k+vel.z*.15;o.vy=Math.max(o.vy,Math.min(2.6,c*(.22+.3*h(turno++,7,8))));toc(o,c)}o.quieta=false
  }
  if(o.quieta)return;
  const n=Math.max(1,Math.ceil(dt*120)),e=dt/n;
  for(let q=0;q<n;q++){
   const agua_=nivel(o.x,o.z),hundida=clamp((agua_-(o.y-o.r))/(2*o.r));
   if(hundida>0){if(!o.moja&&o.vy<-.6){agua.golpe(o.x,o.z,.1,.5+.25*-o.vy);agua.salpica(o.x,o.z,.03,3,.7,0,0,.5)}const k=Math.exp(-e*(o.tipo?5:3.4)*hundida);o.vx*=k;o.vz*=k;o.vy*=k;o.vy+=9.8*(o.tipo?.45:1.75)*hundida*e}o.moja=hundida>0;
   o.vy-=9.8*e;o.x+=o.vx*e;o.y+=o.vy*e;o.z+=o.vz*e;
   const a=altura(o.x,o.z),g=gradiente(o.x,o.z),m=1/Math.hypot(g.x,1,g.z),nx=-g.x*m,ny=m,nz=-g.z*m;
   if(o.y<a+o.r*.85){
    o.y=a+o.r*.85;const c=o.vx*nx+o.vy*ny+o.vz*nz;if(c<0){const b=c<-.7?1.32:1;o.vx-=nx*c*b;o.vy-=ny*c*b;o.vz-=nz*c*b;if(c<-.9)toc(o,-c)}
    const v=Math.hypot(o.vx,o.vz),roce=(o.tipo?1.5:2.3)*e;   // rueda: se frena poco a poco, y cuesta abajo no se para
    if(v>0){const k=Math.max(0,1-roce/Math.max(v,.02))*Math.exp(-e*.5);o.vx*=k;o.vz*=k}
   }
   for(const s of cerca(o.x,o.z)){const c=contacto(s,o.x,o.z);if(c.d<s.r+o.r&&!(c.alto!==undefined&&o.y>c.alto)&&!(s.bajo>o.y)){o.x+=c.nx*(s.r+o.r-c.d);o.z+=c.nz*(s.r+o.r-c.d);const v=o.vx*c.nx+o.vz*c.nz;if(v<0){o.vx-=c.nx*v*1.45;o.vz-=c.nz*v*1.45;toc(o,-v)}}}
  }
  const v=Math.hypot(o.vx,o.vz);if(v>.01){eje.set(o.vz/v,0,-o.vx/v);o.giro.premultiply(G.setFromAxisAngle(eje,v/o.r*dt*.9))}
  if(v<.04&&Math.abs(o.vy)<.2&&!o.moja&&o.y<altura(o.x,o.z)+o.r)o.quieta=true
 }
 // Choque contra un árbol o una roca: golpe sordo, un respingo de la cámara y, si es árbol, hojas que caen
 let choco=-9;
 function choque(x,y,z,v,arbol){
  if(simTime-choco<.7)return;choco=simTime;const m=Math.cbrt((fichaJugador().capacidades.masa||9)/9),k=clamp((v-2)/5,.15,1)*Math.min(2,m);
  hiss(.09,420/Math.sqrt(m),130,.16*k);camKick=Math.max(camKick,.35*k);
  if(!arbol)return;const n=Math.round(HOJAS*clamp(.25+.6*k)),alto=altura(x,z)+3.2;
  for(let i=0;i<n;i++){const a=Math.random()*TAU,d=.3+2*Math.sqrt(Math.random());caidas.push({x:x+Math.cos(a)*d,y:alto+Math.random()*1.6,z:z+Math.sin(a)*d,vy:-.3,f:Math.random()*TAU,w:2+2.5*Math.random(),t:0,esc:.035+.03*Math.random(),vida:9,espera:Math.random()*.7})}
  if(caidas.length>HOJAS)caidas.splice(0,caidas.length-HOJAS)
 }
 function actualiza(dt,base){
  if(mundo.cine||fichaJugador()===undefined){for(const m of [...mallas,mHojas])m.count=0;return}
  dt=Math.min(dt,.05);turno++;if(turno%12===0||!vivas.size)reparte();
  const n=[0,0];for(const o of vivas.values()){if(!o||Math.hypot(o.x-pos.x,o.z-pos.z)>LEJOS+4)continue;mueve(o,dt,base);if(n[o.tipo]>=MAX)continue;PO.position.set(o.x,o.y,o.z);PO.quaternion.copy(o.giro);PO.scale.setScalar(o.r*2);PO.updateMatrix();mallas[o.tipo].setMatrixAt(n[o.tipo]++,PO.matrix)}
  mallas.forEach((m,i)=>{m.count=n[i];if(n[i])m.instanceMatrix.needsUpdate=true});
  let c=0;for(let i=caidas.length-1;i>=0;i--){   // cada hoja planea de lado a lado, como una hoja de verdad
   const q=caidas[i];if((q.espera-=dt)>0)continue;if((q.vida-=dt)<0){caidas.splice(i,1);continue}q.t+=dt;const s=Math.max(altura(q.x,q.z),nivel(q.x,q.z))+.02,b=q.t*q.w+q.f;
   if(q.y>s){q.vy=lerp(q.vy,-.75-.35*Math.cos(b*2),dt*3);q.y=Math.max(s,q.y+q.vy*dt);q.x+=(Math.sin(b)*.85+luz.racha*1.2)*dt;q.z+=Math.cos(b*.8+q.f)*.6*dt;PO.rotation.set(Math.sin(b)*.75,q.f+q.t*1.3,Math.cos(b)*.5)}else PO.rotation.set(0,q.f,0);
   PO.position.set(q.x,q.y,q.z);PO.scale.setScalar(q.esc*Math.min(1,q.vida));PO.updateMatrix();mHojas.setMatrixAt(c++,PO.matrix)
  }
  mHojas.count=c;if(c)mHojas.instanceMatrix.needsUpdate=true
 }
 return {actualiza,choque,vivas,caidas}
})();

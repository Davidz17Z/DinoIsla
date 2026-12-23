// Santuario del Alba. Se conserva la caja de combate común y se alternan las dos arenas sin recargar.
const santuario=(()=>{
 const interior=scene.children.filter(o=>o.userData.salaInterior);
 const original={mat:ground.material,cielo:scene.background,niebla:scene.fog};
 const grupo=new T.Group(),paneles=[],marcas=[],nubes=new T.Group();
 scene.add(grupo);grupo.add(nubes);
 let semilla=491,cielo,tarima,petalos,creado=false,activo=false;
 const rnd=()=>((semilla=(Math.imul(semilla,1664525)+1013904223)>>>0)/4294967296);
 const memoria='arena17-mapa';

 // Panorámica continua. Siete cordilleras con distintos grados de bruma y nubes iluminadas.
 function horizonte(){
  const w=mobile?2048:4096,h=w/4;
  const fondo=texture(w,h,(ctx,W,H)=>{
   ctx.save();ctx.scale(W/4096,H/1024);
   const g=ctx.createLinearGradient(0,0,0,900);
   for(const [t,col] of [[0,'#3c4d92'],[.23,'#a68fd1'],[.39,'#f2a7a0'],[.5,'#ffdda7'],[.61,'#caa5b1'],[.8,'#655c91'],[1,'#343657']])g.addColorStop(t,col);
   ctx.fillStyle=g;ctx.fillRect(0,0,4096,1024);
   const sol=4096*.502;
   radial(ctx,sol,427,440,[[0,'#fffddb'],[.21,'#ffdf96bf'],[.61,'#ff925333'],[1,'#ff6c4200']]);
   ctx.fillStyle='#fffadb';ctx.beginPath();ctx.arc(sol,427,39,0,TAU);ctx.fill();
   for(let i=0;i<85;i++){
    const x=rnd()*4096,y=80+364*rnd(),l=30+210*rnd();
    for(const desplaz of [-4096,0,4096]){
     if(x+desplaz< -l||x+desplaz>4096+l)continue;
     ctx.save();ctx.translate(x+desplaz,y);ctx.scale(l,3+rnd()*8);
     ctx.fillStyle=i%3?'#ffe5c44c':'#9c649d38';ctx.beginPath();ctx.ellipse(0,0,1,1,0,0,TAU);ctx.fill();ctx.restore()
    }
   }
   for(let k=0;k<7;k++){
    const alto=431+k*29,col=['#e7a39c','#cd8597','#a87595','#876792','#686094','#524d83','#373e70'][k];
    const gr=ctx.createLinearGradient(0,alto-82,0,alto+115);gr.addColorStop(0,col);gr.addColorStop(1,k<4?'#ffd5b3':'#b496bd');
    ctx.beginPath();ctx.moveTo(0,1024);
    for(let i=0;i<=4096;i+=2){
     const a=i*TAU/4096;
     let y=alto+47*Math.sin(a*(6+k)+k*2.31)+22*Math.sin(a*(13+k*2)+.7*k)+15*Math.sin(a*(26+k*3)+k*2.8)+5*Math.sin(a*77+k)+3*Math.cos(a*142);
     y+=65*Math.exp(-((i-sol)**2)/42100);
     ctx.lineTo(i,y);if(k>3)ctx.lineTo(i+1,y-13*rnd())
    }
    ctx.lineTo(4096,1024);ctx.closePath();ctx.fillStyle=gr;ctx.fill()
   }
   ctx.restore()
  });
  fondo.wrapS=T.RepeatWrapping;
  const cyl=new T.CylinderGeometry(42,42,66,96,1,true);
  cielo=mesh(cyl,basic(0xffffff,{map:fondo,side:T.BackSide,fog:false,depthWrite:false}),nubes);cielo.renderOrder=-20;
 }
 function mosaico(){
  const m=texture(2048,2048,(c,W,H)=>{
   c.fillStyle='#393e59';c.fillRect(0,0,W,H);
   for(let x=0;x<2048;x+=128)for(let y=0;y<2048;y+=128){
    const v=Math.floor(52+rnd()*9);
    c.fillStyle='hsl('+(217+rnd()*12)+' 19% '+v+'%)';c.fillRect(x+1,y+1,126,126);
    stroke(c,[[x+1,y+126],[x+1,y+1],[x+126,y+1]],'#ffe4c552',2)
   }
   radial(c,1024,1024,1448,[[0,'#f6c6a461'],[.53,'#a6799122'],[.87,'#38284ea4'],[1,'#202438cf']]);
   c.translate(1024,1024);
   for(let i=0;i<4;i++){
    c.rotate(PI/2);
    c.fillStyle='#252d48';c.fillRect(-1024,928,2048,96);
    c.fillStyle='#c48a5f';c.fillRect(-1024,938,2048,6);c.fillRect(-1024,919,2048,2);
    for(let k=-900;k<=900;k+=60)stroke(c,[[k,955],[k+23,980],[k,1005],[k-23,980],[k,955]],'#dfac74',4);
    stroke(c,[[-855,754],[-855,855],[-754,855]],'#ffe4ae',6)
   }
   const oro='#ffe4ab',oscuro='#42405b';
   for(const [r,col,l] of [[748,'#3b325348',45],[746,oro,4],[719,'#432c4d88',2],[478,oscuro,35],[476,'#e8ac70',22],[476,oscuro,12],[443,oro,3],[244,oscuro,8],[237,oro,3],[152,'#543e65',14],[152,oro,3]])arc(c,r,col,l);
   for(let j=0;j<16;j++){
    c.rotate(PI/8);arc(c,731,'#f4c38f',5,.025,.315);
    stroke(c,[[0,410],[20,430],[0,487],[-20,430],[0,410]],oro,4,true);
    if(j%2===0){
     c.beginPath();c.moveTo(0,27);c.bezierCurveTo(85,155,61,171,0,219);c.bezierCurveTo(-61,171,-85,155,0,27);c.fillStyle='#605370aa';c.fill();c.strokeStyle=oro;c.lineWidth=5;c.stroke();
     stroke(c,[[0,255],[16,320],[0,391],[-16,320],[0,255]],'#fde2b184',4,true)
    }
   }
   for(let i=0;i<260;i++){
    const a=rnd()*TAU,r=650+rnd()*360;
    c.save();c.translate(r*Math.cos(a),r*Math.sin(a));c.rotate(a*9);
    c.fillStyle=i%3?'#ffcbc2b0':'#ff94a79c';c.beginPath();c.ellipse(0,0,4+rnd()*5,2.2,0,0,TAU);c.fill();c.restore()
   }
   for(let i=0;i<20000;i++){c.fillStyle=i%2?'#fff1':'#0001';c.fillRect(rnd()*2048-1024,rnd()*2048-1024,rnd()*6,1)}
  });
  m.wrapS=m.wrapT=T.ClampToEdgeWrapping;
  tarima=gfx.shadows?new T.MeshLambertMaterial({map:m,color:0xe6dddc}):basic(0xffffff,{map:m}); 
 }
 // El relieve, los edificios y las copas de los árboles se hornean en una sola malla de colores.
 function exterior(){
  const pts=[],rgb=[],v=vec(),n=vec(),col=new T.Color();
  const luz=vec(-.45,.78,-.44).normalize();
  function pieza(g,x,y,z,w,h,d,color,angulo=0,giro=0){
   const a=g.attributes.position,b=g.attributes.normal,ind=g.index;
   const c=Math.cos(angulo),s=Math.sin(angulo),C=Math.cos(giro),S=Math.sin(giro);
   col.setHex(color);
   for(let j=0;j<(ind?ind.count:a.count);j++){
    const i=ind?ind.getX(j):j;v.fromBufferAttribute(a,i);n.fromBufferAttribute(b,i);
    const X=v.x*w*C-v.y*h*S,Y=v.x*w*S+v.y*h*C,Z=v.z*d;
    pts.push(x+X*c+Z*s,y+Y,z+Z*c-X*s);
    const valor=.62+.37*Math.max(0,n.dot(luz))+.045*n.y;
    rgb.push(col.r*valor,col.g*valor,col.b*valor)
   }
  }
  const bloque=(...a)=>pieza(cube,...a),tronco=new T.CylinderGeometry(.73,1,1,7),cono=new T.ConeGeometry(1,1,7),brote=new T.IcosahedronGeometry(1,0),flor=new T.DodecahedronGeometry(1,0);
  for(let i=0;i<(mobile?58:102);i++){
   const a=TAU*rnd(),r=19+rnd()*14,x=r*Math.sin(a),z=-r*Math.cos(a),h=rnd()*5+1;
   const y=-3.1+.34*h+Math.sin(a*7)*.69;
   pieza(flor,x,y-3.2,z,4,3.8,3.22,0x494966,a);
   if(i%3&&Math.cos(a)<.96)for(let j=0;j<4;j++)pieza(cono,x,y+.39+j*h*.185,z,1.28-j*.22,h*.38+.46,1.09-j*.19,[0x2e444f,0x364e54,0x455761,0x516467][j],a)
  }
  for(const [x,z,esc] of [[-12,-17,.96],[14,-19,.72],[-19,5,.62],[4,22,1.17],[21,4,.92]]){
   for(let k=0;k<5;k++){
    const y=esc*1.46*k,w=esc*(4.2-.49*k);
    bloque(x,y,z,w*.71,1.58*esc,w*.71,0x9f4541);
    bloque(x,y+.1*esc,z,w*.74,.69*esc,w*.74,0xffc37c);
    for(let b=0;b<3;b++)bloque(x,y+(.71+.13*b)*esc,z,w*(1.21-b*.13),.16*esc,w*(1.21-b*.13),b?0x30324b:0x6d4653);
    for(let j=-2;j<3;j++)bloque(x+j*w*.165,y,z,w*.048,1.36*esc,w*.76,0x773341)
   }
   pieza(cono,x,8.29*esc,z,.39*esc,3*esc,.39*esc,0xffb95e)
  }
  for(const [x,z,h] of [[-6.4,-12,2.68],[8,-12,3.37],[13,-4,4],[-12,4,3.8],[12,8,5],[-7,13,5.6],[6,12,3.6]]){
   pieza(tronco,x,h*.47-.36,z,.36,h+2.18,.34,0x492840,0,.084);
   for(let s of [-1,1]){
    pieza(tronco,x+s*.69,h*.7,z,.156,h*.82,.17,0x583347,0,-s*.63);
    pieza(tronco,x+s*1.41,h+.18,z,.095,1.54,.084,0x673349,0,-s*.71);
   }
   pieza(flor,x,h+.33,z,1.55,.82,1.38,0xcf5c78);
   for(let i=0;i<(mobile?12:29);i++){
    const phi=i*2.4,d=1.45+1.47*rnd(),R=.18+.45*rnd();
    pieza(brote,x+d*Math.cos(phi),h+1.11-.55*d+.67*rnd(),z+d*Math.sin(phi),R,.74*R,R,[0xf796a3,0xffb9b0,0xd95974,0xfa8198][i%4],phi)
   }
   for(let k=0;k<(mobile?11:20);k++){
    const a=k*2.4,d=2.85*Math.sqrt(rnd()),r=.67+rnd()*.85;
    pieza(flor,x+d*Math.cos(a),h+1.37-d*.46+rnd()*.78,z+d*Math.sin(a),r,r*.66,r,[0xd74f72,0xea7893,0xff99a4,0xffc7b0][k%4],a)
   }
  }
  // Portales lacados y linternas.
  for(let j=0;j<4;j++){
   const a=PI*j/2,c=Math.cos(a),s=Math.sin(a);
   const tabla=(x,y,z,w,h,d,col,t=0)=>bloque(c*x+s*(z-2.2),y*.82,c*(z-2.2)-s*x,w,h*.82,d,col,a,t);
   for(let lado of [-1,1]){
    tabla(lado*3.09,2.26,-11,.45,5.65,.48,0xe13d2b,lado*.047);
    tabla(lado*3.2,.42,-11,.6,1.11,.61,0x262133);
    for(let y of [1,3.9,4.68])tabla(lado*(3.2-.044*y),y,-11,.53,.104,.56,0xffb750);
    tabla(lado*4.1,5.03,-11,1.84,.31,.69,0x2a1e33,lado*.14);
    tabla(lado*4.1,4.84,-11,1.82,.069,.67,0xffac51,lado*.14);
    tabla(lado*2.48,3.49,-11,.044,.61,.04,0x36243a);
    tabla(lado*2.48,3.12,-11,.34,.54,.34,0xffcf71);
    for(const y of [2.82,3.42])tabla(lado*2.48,y,-11,.39,.065,.39,0x60242a)
   }
   tabla(0,4.91,-11,6.56,.31,.72,0x261e35);tabla(0,4.64,-11,7.62,.27,.54,0xf94832);
   tabla(0,3.91,-11,8.66,.24,.42,0xe3382a);tabla(0,4.29,-10.98,.8,.96,.58,0xffb84d);tabla(0,4.29,-10.96,.67,.84,.67,0x3a2642);
   tabla(0,4.29,-10.59,.29,.29,.09,0xffbc65,.785)
  }
  const mundo=new T.BufferGeometry();
  mundo.setAttribute('position',new T.Float32BufferAttribute(pts,3));mundo.setAttribute('color',new T.Float32BufferAttribute(rgb,3));
  mesh(mundo,basic(0xffffff,{vertexColors:true}),grupo);
 }
 const pisoOriginal=ground.geometry,pisoNuevo=new T.PlaneGeometry(18,18);
 const vapor=new T.FogExp2(0xfab8ac,.038),tono=new T.Color(0x986d99);
 const ladosN=6,poste=new T.Object3D(),numero=ladosN*4;
 const baranda=new T.InstancedMesh(cube,basic(0xffffff),numero*8);
 baranda.frustumCulled=false;grupo.add(baranda);
 function montar(b,escala){
  const giro=b.lado*PI*.5,c=Math.cos(giro),s=Math.sin(giro);
  let ii=b.id*8;
  const tabla=(x,y,w,h,d,color)=>{
   poste.position.set(c*(x+b.x)-s*8.88,y*escala,-s*(x+b.x)-c*8.88);
   poste.rotation.y=giro;poste.scale.set(w,h*escala,d);poste.updateMatrix();
   baranda.setMatrixAt(ii,poste.matrix);baranda.setColorAt(ii++,new T.Color(color))
  };
  tabla(0,.11,3,.22,.33,0x3b2b47);tabla(0,.4,3,.09,.11,0xba342e);tabla(0,.68,3,.117,.169,0xe14a35);
  tabla(0,.74,3,.032,.18,0xffbe68);tabla(-1.42,.45,.164,.88,.22,0x92222f);
  tabla(-1.42,.88,.201,.112,.247,0x42243b);tabla(-1.42,.975,.13,.103,.14,0xffc769);tabla(0,.455,.084,.52,.111,0x8c2735);
  baranda.instanceMatrix.needsUpdate=true;baranda.instanceColor.needsUpdate=true;b.escala=escala
 }
 const colorImpacto={value:vec(0,-8,0)},nivel={value:0};
 function construye(){
  creado=true;horizonte();mosaico();exterior();
  for(let i=0;i<numero;i++){
   const b={lado:Math.floor(i/ladosN),id:i,x:(i%ladosN)*3-7.5,vida:1,espera:0,escala:1};
   paneles.push(b);montar(b,1)
  }
  const esc=new T.ShaderMaterial({
   transparent:true,depthWrite:false,side:T.BackSide,
   uniforms:{choque:colorImpacto,nivel},
   vertexShader:`varying vec3 mundo;void main(){
    mundo=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(mundo,1.);
   }`,
   fragmentShader:`varying vec3 mundo;uniform vec3 choque;uniform float nivel;
    void main(){
     float d=distance(mundo,choque);
     vec2 p=vec2(mundo.x+mundo.z,mundo.y)*2.9;
     vec2 q=abs(fract(vec2(p.x+p.y,p.x-p.y))-.5);
     float red=smoothstep(.456,.5,max(q.x,q.y));
     float ola=1.-smoothstep(.02,.19,abs(d-2.46*(1.-nivel)));
     float f=nivel*exp(-.65*d);
     gl_FragColor=vec4(mix(vec3(.29,.76,1.),vec3(1.,.94,.63),ola),f*(.36+.74*red)+ola*nivel*.51);
    }`
  });
  const campo=mesh(new T.BoxGeometry(17.4,6.75,17.4),esc,grupo);campo.position.y=3.375;campo.visible=false;marcas.push(campo);
  const N=mobile?52:135,xyz=new Float32Array(3*N),est=new Float32Array(2*N);
  for(let i=0;i<N;i++){xyz.set([rnd()*21-10.5,rnd()*8,rnd()*21-10.5],i*3);est.set([rnd()*TAU,rnd()],i*2)}
  const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(xyz,3));g.setAttribute('ritmo',new T.BufferAttribute(est,2));
  const m=new T.ShaderMaterial({uniforms:{t:{value:0}},transparent:true,depthWrite:false,
   vertexShader:`attribute vec2 ritmo;varying float fase;uniform float t;void main(){
    vec3 p=position;fase=t*(1.2+ritmo.y)+ritmo.x;
    p.y=mod(p.y-t*(.41+ritmo.y*.41),8.);
    p.x=mod(p.x+t*.78,21.)-10.5+sin(fase)*.43;p.z+=cos(.81*fase)*.83;
    vec4 v=modelViewMatrix*vec4(p,1.);gl_Position=projectionMatrix*v;
    gl_PointSize=clamp((27.+18.*ritmo.y)/max(.1,-v.z),1.,13.);
   }`,
   fragmentShader:`varying float fase;void main(){
    vec2 p=gl_PointCoord-.5;
    float c=cos(fase),s=sin(fase);p=mat2(c,-s,s,c)*p;p.y*=1.4+abs(s);
    gl_FragColor=vec4(1.,.64+.19*c,.76+.16*c,.89*(1.-smoothstep(.33,.48,length(p))));
   }`
  });
  petalos=new T.Points(g,m);petalos.frustumCulled=false;grupo.add(petalos)
 }
 function impacto(p,n,fuerza){
  if(!activo||n.y>.9)return;
  colorImpacto.value.copy(p);nivel.value=1;
  if(n.y<-.9||p.y>1.22+fuerza*.58)return;
  const lado=Math.abs(p.x)>Math.abs(p.z)?(p.x<0?1:3):(p.z<0?0:2);
  const coord=[p.x,-p.z,-p.x,p.z][lado];
  const b=paneles[lado*6+clamp(Math.floor((coord+9)/3),0,5)];
  if(b.espera>0)return;
  b.vida-=fuerza*.87;
  if(b.vida<=0){
   b.espera=7;montar(b,.001);
   const centro=p.clone();centro.y=.52;burst(centro,0xffad57,mobile?10:20,1.22,n);play('wall',.57,.81,centro)
  }
 }
 function reinicia(){
  nivel.value=0;
  for(const b of paneles){b.vida=1;b.espera=0;if(b.escala!==1)montar(b,1)}
 }
 function actualiza(dt){
  if(!activo)return;
  nubes.position.copy(cam.position);
  petalos.material.uniforms.t.value=simTime;
  nivel.value=Math.max(0,nivel.value-dt*2.45);marcas[0].visible=nivel.value>.002;
  for(const b of paneles){
   const oculta=(b.lado===0?-cam.position.z:b.lado===1?-cam.position.x:b.lado===2?cam.position.z:cam.position.x)>8.33;
   if(b.espera>0){b.espera=Math.max(0,b.espera-dt);if(!b.espera)b.vida=1}
   const e=oculta?.001:Math.max(.001,smooth(1-b.espera/.67));
   if(e!==b.escala)montar(b,e)
  }
 }
 function aplicar(v){
  const nuevo=v&&!creado;if(nuevo)construye();
  activo=v;grupo.visible=v;
  for(const o of interior)o.visible=!v;
  scene.background=v?tono:original.cielo;scene.fog=v?vapor:original.niebla;
  ground.material=v?tarima:original.mat;ground.geometry=v?pisoNuevo:pisoOriginal;
  keyLight.color.setHex(v?0xffdbb9:0xffeee2);
  if($('mapName'))$('mapName').textContent=v?'Santuario del Alba':'Sala de entrenamiento';
  if($('mapChange'))$('mapChange').textContent=v?'Ir a la sala':'Ir al santuario';
  if(nuevo)renderer.compile(scene,cam);   // también lo que aún no se ve (el campo de energía): así el primer impacto no da un tirón
  viewportDirty=true
 }
 function cambiar(){
  aplicar(!activo);fractures.reset();actualiza(0);
  try{localStorage.setItem(memoria,activo?'alba':'sala')}catch{}
  say(activo?'Santuario del Alba':'Sala de entrenamiento',1.45)
 }
 let ini=true;try{ini=localStorage.getItem(memoria)!=='sala'}catch{}
 aplicar(ini);
 return {actualiza,reinicia,impacto,cambiar,get activo(){return activo},rotas:()=>paneles.filter(o=>o.espera>0).length}
})();
// Acceso en pausa y durante la práctica. La selección se guarda localmente.
$('swap').insertAdjacentHTML('beforebegin','<div id="arenaMap"><div><small>ESCENARIO</small><strong id="mapName"></strong></div><button type="button" id="mapChange"></button></div><div id="guardHelp"><b>Guardia</b> '+(mobile?'Mantén el escudo':'Mantén I')+' para reducir el daño. Bloquea al impactar y pulsa Golpe enseguida para contraatacar.</div>');
$('mapName').textContent=santuario.activo?'Santuario del Alba':'Sala de entrenamiento';
$('mapChange').textContent=santuario.activo?'Ir a la sala':'Ir al santuario';
$('mapChange').onclick=()=>{santuario.cambiar();togglePause(false)};
addEventListener('keydown',e=>{if(!e.repeat&&!paused&&e.code==='KeyO'&&!e.ctrlKey&&!e.metaKey)santuario.cambiar()});


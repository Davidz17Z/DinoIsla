function batchRoom(){
 scene.updateMatrixWorld(true);
 const batches=new Map();
 scene.traverse(o=>{
  if(!o.isMesh||(!o.material.map&&o.geometry!==cube)||o===ground||pools.includes(o))return;
  const type=o.geometry===cube?'panel':o.material.map===glowTex?'glow':'wall';
  if(!batches.has(type))batches.set(type,[]);
  batches.get(type).push(o)
 });
 for(let [kind,objects] of batches){
  if(objects.length<2)continue;
  const xyz=[],uv=[],rgb=[],ix=[],v=vec(),parts=[];
  for(let o of objects){
   let g=o.geometry,a=g.attributes.position,b=g.attributes.uv,c=o.material.color,k=xyz.length/3;
   for(let j=0;j<a.count;j++){
    v.fromBufferAttribute(a,j).applyMatrix4(o.matrixWorld);xyz.push(v.x,v.y,v.z);uv.push(b.getX(j),b.getY(j));rgb.push(c.r,c.g,c.b,o.material.opacity)
   }
   const from=ix.length;
   for(let j of g.index.array)ix.push(k+j);
   parts.push({side:o.parent.userData.roomSide||0,from,to:ix.length});
   o.removeFromParent()
  }
  let g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(xyz,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setAttribute('color',new T.Float32BufferAttribute(rgb,4));g.setIndex(ix);
  roomChunks.push({g,indices:g.index.array.slice(),parts});
  let mat=objects[0].material.clone();mat.vertexColors=true;mat.color.set(0xffffff);mat.opacity=1;
  mesh(g,mat).userData.salaInterior=true
 }
}
const roomChunks=[];
let prevMask=-1;
function updateRoomView(p){
 const mask=(p.z< -8.43?1:0)|(p.x< -8.43?2:0)|(p.z>8.43?4:0)|(p.x>8.43?8:0);
 if(mask===prevMask)return;
 prevMask=mask;
 for(const {g,indices,parts} of roomChunks){
  let start=0;
  for(const {side,from,to} of parts){
   if(mask&side)continue;
   g.index.array.set(indices.subarray(from,to),start);start+=to-from
  }
  g.setDrawRange(0,start);g.index.needsUpdate=true
 }
}
const basic=(col,opts={})=>new T.MeshBasicMaterial({color:col,...opts}),mesh=(g,m,parent=scene)=>{let o=new T.Mesh(g,m);parent.add(o);return o};
function texture(w,h,draw){
 let c=document.createElement('canvas'),k=gfx.tex<1&&w>1024?gfx.tex:1;c.width=w*k;c.height=h*k;let ctx=c.getContext('2d');ctx.scale(k,k);draw(ctx,w,h);
 let map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;map.anisotropy=Math.min(gfx.aniso,renderer.capabilities.getMaxAnisotropy());return map
}
function radial(ctx,x,y,r,c){let gr=ctx.createRadialGradient(x,y,0,x,y,r);for(let [k,v] of c)gr.addColorStop(k,v);ctx.fillStyle=gr;ctx.fillRect(x-r,y-r,2*r,2*r)}
function stroke(ctx,pts,color,width=2,fill=false){
 ctx.beginPath();pts.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));ctx.strokeStyle=ctx.fillStyle=color;ctx.lineWidth=width;
 if(fill)ctx.fill();else ctx.stroke()
}
function arc(c,r,col,lw,a=0,b=TAU){c.beginPath();c.arc(0,0,r,a,b);c.strokeStyle=col;c.lineWidth=lw;c.stroke()}
const deck=texture(2048,2048,(c,w,h)=>{
 c.fillStyle='#364560';c.fillRect(0,0,w,h);
 radial(c,1024,1024,1370,[[0,'#96aac4'],[.57,'#647997'],[.97,'#24314f']]);
 for(let i=0;i<=w;i+=128){
  for(let j=0;j<=w;j+=128){c.fillStyle='rgba(15,26,52,'+((i*31+j*13)%199/2600)+')';c.fillRect(i,j,127,127)}
  stroke(c,[[0,i],[w,i]],'#1f335266',1.7);stroke(c,[[i,0],[i,w]],'#1f335266',1.7);
  stroke(c,[[0,i+1],[w,i+1]],'#e1edff44',1);stroke(c,[[i+1,0],[i+1,w]],'#e1edff44',1);
  for(let j=0;j<=w;j+=128){c.fillStyle='#293650aa';c.fillRect(i-2,j-2,4,4)}
 }
 c.translate(1024,1024);
 for(let i=0;i<4;i++){
  c.rotate(PI/2);
  c.fillStyle='#17243bb2';c.fillRect(-1000,927,2000,97);
  for(let x of [-684,-228,228,684]){
   c.save();c.translate(x,990);c.scale(1,3.3);radial(c,0,0,125,[[0,'#95dbff61'],[1,'#4b9df300']]);c.restore()
  }
  for(let x=-870;x<900;x+=60)stroke(c,[[x,900],[x+11,910]],'#abc7e577',5);
  stroke(c,[[-811,898],[811,898],[898,811]],'#a6c1deaa',3);
  stroke(c,[[-7,411],[-7,830]],'#c9def277',4);
  for(let y of [442,463,484])stroke(c,[[-28,y+13],[0,y],[28,y+13]],'#ebfaffaa',7)
 }
 for(let [r,col,l] of [[390,'#354969',4],[375,'#21325677',24],[386,'#e3f9ffac',3],[359,'#263c5f',3],[343,'#ddeeff99',2],[218,'#dcefff88',3],[156,'#414e7588',9],[148,'#d3edffcc',2],[96,'#26395d55',3]])arc(c,r,col,l);
 for(let j=0;j<120;j++){c.rotate(TAU/120);c.fillStyle=j%5?'#b0cce777':'#daeaff';c.fillRect(-1,366,j%5?2:4,j%5?7:14)}
 for(let j=0;j<8;j++){
  c.rotate(PI/4);
  arc(c,353,'#c1f6ff',5,.07,.458);arc(c,352,'#302e55',6,.5,.68);arc(c,164,'#e6efffc9',4,.03,.72)
 }
 for(let i=0;i<60000;i++){c.fillStyle=i%2?'#fff1':'#0001';c.fillRect(Math.random()*2048-1024,Math.random()*2048-1024,1,1)}
});
// Continuación del suelo bajo la cámara cuando se oculta la pared más cercana.
deck.wrapS=deck.wrapT=T.MirroredRepeatWrapping;
const deckPlane=new T.PlaneGeometry(54,54),deckUV=deckPlane.attributes.uv;
for(let j=0;j<deckUV.count;j++)deckUV.setXY(j,deckUV.getX(j)*3-1,deckUV.getY(j)*3-1);
const ground=mesh(deckPlane,basic(0xffffff,{map:deck}));ground.rotation.x=-PI/2;
const wallmap=texture(2048,800,(c,w,h)=>{
 let g=c.createLinearGradient(0,0,0,h);['#0a1021','#1e2e42','#3a526d','#344967','#24344c','#11192b','#0b1020'].forEach((s,i)=>g.addColorStop([0,.21,.4,.54,.76,.83,1][i],s));c.fillStyle=g;c.fillRect(0,0,w,h);
 for(let j=0;j<8;j++){
  c.save();c.translate(256*j,0);if(j%2){c.translate(256,0);c.scale(-1,1)}
  stroke(c,[[4,122],[4,607],[66,670],[256,670]],'#222e49',5);
  stroke(c,[[8,129],[8,603],[70,665],[256,665]],'#e5f4ffaa',2);
  stroke(c,[[0,216],[64,280],[256,280]],'#222e49',5);
  stroke(c,[[0,224],[62,286],[256,286]],'#ebfdff88',2);
  stroke(c,[[242,303],[242,454],[215,481],[215,639]],'#33425e99',2);
  for(let x of [29,221])for(let y of [307,618]){c.fillStyle='#283757';c.fillRect(x,y,5,5)}
  for(let i=0;i<6;i++){c.fillStyle='#27324f';c.fillRect(18+13*i,699,8,27)}
  c.restore()
 }
 for(let j of [256,768,1280,1792]){
   radial(c,j,214,236,[[0,'#c5eaffd5'],[.6,'#76bdff48'],[1,'#b6deff00']]);
   radial(c,j,774,181,[[0,'#94cfff9c'],[1,'#78aeff00']])
 }
 for(let k=0;k<8;k++){
   c.save();c.translate(k*256,0);if(k%2){c.translate(256,0);c.scale(-1,1)}
   let v=c.createLinearGradient(0,0,62,0);v.addColorStop(0,'#061123b5');v.addColorStop(1,'#11224400');c.fillStyle=v;c.fillRect(1,149,78,452);
   c.fillStyle='#121c31';c.fillRect(1,275,9,335);c.fillRect(24,578,40,14);
   c.fillStyle='#7398b7';c.fillRect(10,293,2,312);c.fillRect(24,592,40,2);
   c.fillStyle='#7ddaff';c.fillRect(31,583,20,3);
   c.fillStyle='#192839';c.fillRect(23,340,3,161);
   c.fillStyle='#6f85a0';c.fillRect(28,339,1,163);
   for(let j=0;j<18;j++){c.fillStyle='#09112699';c.fillRect(33+j*11,103,6,34);c.fillRect(75+j*9,690,4,43)}
   for(let j=0;j<4;j++){c.fillStyle='#e4b573';c.fillRect(84+j*12,627,8,5)}
   c.fillStyle='#c1d6e574';c.fillRect(84,641,66,2);
   for(let y of [303,561])for(let x of [42,199]){c.fillStyle='#93afd166';c.beginPath();c.arc(x,y+1,4,0,TAU);c.fill();c.fillStyle='#0e1a2f';c.beginPath();c.arc(x,y,3.8,0,TAU);c.fill()}
   c.restore()
 }
 for(let j of [505,1543]){
  c.textAlign='center';c.fillStyle='#c9ebffaf';c.font='900 128px Arial';c.fillText('01',j,505);
  c.font='bold 19px Arial';c.fillText('S A L A',j,391);c.fillRect(j-69,527,138,4);
  for(let i=0;i<7;i++)c.fillRect(j-67+i*20,542,10,5)
 }
 c.fillStyle='#192741';c.fillRect(0,100,w,58);c.fillStyle='#7faace';c.fillRect(0,146,w,4);let pixels=c.getImageData(0,0,c.canvas.width,c.canvas.height);for(let j=0;j<pixels.data.length;j+=4){let noise=(Math.random()+Math.random()-1)*8;for(let n=0;n<3;n++)pixels.data[j+n]+=noise}c.putImageData(pixels,0,0)
});
const cube=new T.BoxGeometry(1,1,1),panels=new Map();
function box(root,x,y,z,w,h,d,col,tilt=0){
 if(!panels.has(col))panels.set(col,basic(col));let o=mesh(cube,panels.get(col),root);o.scale.set(w,h,d);o.position.set(x,y,z);o.rotation.x=tilt;return o
}
const wallmat=basic(0xffffff,{map:wallmap}),wallGeo=new T.PlaneGeometry(18,7);
let glowTex=texture(128,128,c=>radial(c,64,64,64,[[0,'#ffffffff'],[.16,'#ffffff98'],[.5,'#ffffff2a'],[1,'#ffffff00']]));
function glow(x,y,z,w,h,col,opacity,root=scene){
 let o=mesh(new T.PlaneGeometry(w,h),basic(col,{map:glowTex,transparent:true,opacity,blending:T.AdditiveBlending,depthWrite:false}),root);o.position.set(x,y,z);return o
}
for(let j=0;j<4;j++){
 let w=new T.Group();scene.add(w);w.rotation.y=PI*j/2;w.userData.roomSide=1<<j;
 mesh(wallGeo,wallmat,w).position.set(0,3.5,-room);
 box(w,0,.23,-8.932,18,.46,.135,0x17243e);box(w,0,.5,-8.94,18,.045,.13,0x93bde3);
 box(w,0,.111,-8.852,18,.042,.04,0x85deff);
 box(w,0,5.685,-8.88,18,.28,.31,0x1c2847);
 box(w,0,6.33,-8.722,18,1.45,.25,0x313c5d,-.52);
 for(let x of [-6.75,-2.25,2.25,6.75]){
  box(w,x,5.471,-8.778,3.85,.23,.35,0x202d50);
  box(w,x,5.42,-8.583,3.505,.087,.064,0xe8fbff);
  glow(x,5.438,-8.511,5.91,1.09,0x89dfff,.52,w);
  box(w,x,.27,-8.841,2.37,.044,.04,0xb8f8ff);
  glow(x,.291,-8.797,3.31,.89,0x80deff,.53,w)
 }
 for(let x of [-8.89,0,8.89]){
  box(w,x,3.02,-8.795,.527,5.28,.081,0x121a30);
  for(let t of [-1,1]){
   box(w,x+t*.216,3,-8.722,.049,5.22,.085,0x5b728a);
   box(w,x+t*.319,3,-8.866,.04,5.22,.066,0x0b1a31)
  }
  box(w,x,2.94,-8.893,.293,5.865,.202,0x263551);
  box(w,x,2.967,-8.771,.143,4.38,.093,0x435573);
  box(w,x,3.02,-8.704,.05,3.465,.045,0xa7ecff);
  glow(x,3.02,-8.672,.92,6.85,0x65ceff,.91,w)
 }
}
box(scene,0,7.1,0,18,.21,18,0x28344f);
for(let i=-6;i<=6;i+=3){box(scene,i,6.95,0,.12,.04,17,0x52647f);box(scene,0,6.93,i,17,.055,.083,0x4a5873)}
for(let r of [3.18,3.35,6.65]){let o=mesh(new T.RingGeometry(r,r+.099,96),basic(0xe3f7ff,{side:T.DoubleSide}));o.rotation.x=PI/2;o.position.y=6.852;o.userData.salaInterior=true}
function sun(x,y,z,color,power){let o=new T.DirectionalLight(color,power);o.position.set(x,y,z);scene.add(o);return o}
const flash=new T.PointLight(0xba71ff,0,5,1.7);scene.add(flash);
const pools=[0,1,2].map((v,i)=>{let o=mesh(new T.PlaneGeometry(1,1),basic(0x060b29,{transparent:true,opacity:i?.92:.65,map:glowTex,depthWrite:false}));o.rotation.x=-PI/2;o.position.y=.006;return o})
batchRoom();

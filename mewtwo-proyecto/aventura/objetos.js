// Objetos del guion que se ven en el mundo («aspecto» en guion.txt). Cada uno es una sola malla con una sola textura, hecha al cargar.
const objetos=(()=>{
 const azarDe=s=>()=>{s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return ((t^t>>>14)>>>0)/4294967296};

 // ---- cartel: tres tablas viejas clavadas a dos postes ----
 // Textura de 1024×1024 (color) y su relieve. Filas: 0-2, las tablas por delante; 3, por detrás; 4, corteza; 5, testa (el corte de la madera), blanco y hierro.
 const N=1024,FILA=172;
 function pintaMadera(){
  const r=azarDe(4711),e=(a,b)=>a+(b-a)*r(),hoja=()=>{const l=document.createElement('canvas');l.width=l.height=N;const c=l.getContext('2d');c.lineCap='round';return [l,c]};
  const [color,c]=hoja(),[alto,h]=hoja();h.fillStyle='#808080';h.fillRect(0,0,N,N);c.fillStyle='#fff';c.fillRect(0,0,N,N);
  const recorta=(y,n,fn)=>{for(const q of [c,h]){q.save();q.beginPath();q.rect(0,y,N,n);q.clip()}fn();c.restore();h.restore()};
  // Trazo con el mismo camino en color y en relieve
  const raya=(camino,grueso,tinta,hondo)=>{for(const [q,t] of [[c,tinta],[h,hondo]])if(t){q.strokeStyle=t;q.lineWidth=grueso;q.beginPath();camino(q);q.stroke()}};
  for(let f=0;f<4;f++)recorta(f*FILA,FILA,()=>{
   const y0=f*FILA,base=[[139,112,82],[126,101,75],[147,120,90],[112,92,70]][f];c.fillStyle=`rgb(${base})`;c.fillRect(0,y0,N,FILA);
   const nudos=Array.from({length:2},()=>({x:e(120,900),y:y0+e(45,127),r:e(9,16)}));
   // veta: líneas a lo largo que rodean los nudos
   const veta=(x,y)=>{let d=6*Math.sin(x*.006+y*.03+f*2)+3*Math.sin(x*.017+f);for(const n of nudos){const u=(x-n.x)/(n.r*3.4),v=(y-n.y)/(n.r*2.1);d+=Math.sign(v||1)*n.r*1.5*Math.exp(-u*u-Math.abs(v))}return y+d};
   const linea=(y,a=0,b=N)=>q=>{for(let x=a;x<=b;x+=16)x===a?q.moveTo(x,veta(x,y)):q.lineTo(x,veta(x,y))};
   for(let i=0;i<14;i++)raya(linea(y0+e(-10,FILA+10)),e(9,26),`rgba(${r()<.5?'88,66,44':'186,162,126'},${e(.08,.2)})`);
   for(let i=0;i<66;i++){const o=r()<.7,a=r()<.5?0:e(0,700);raya(linea(y0+i/66*FILA+e(-2,2),a,a?a+e(120,420):N),e(1,3.2),o?`rgba(66,43,24,${e(.18,.5)})`:`rgba(214,182,136,${e(.14,.32)})`,o?`rgba(30,30,30,${e(.15,.4)})`:`rgba(205,205,205,${e(.1,.25)})`)}
   for(const n of nudos)for(let k=5;k--;)for(const [q,t] of [[c,k%2?'rgba(112,76,44,.85)':'rgba(62,38,20,.85)'],[h,k?'rgba(105,105,105,.5)':'rgba(40,40,40,.8)']]){q.fillStyle=t;q.beginPath();q.ellipse(n.x,n.y,n.r*(k+1)/4.4,n.r*.72*(k+1)/4.4,.1,0,7);q.fill()}
   // grietas desde las puntas
   for(let i=0;i<5;i++){const d=i%2,l=e(50,190),y=y0+e(20,152);raya(q=>{q.moveTo(d?N:0,y);for(let k=1;k<=5;k++)q.lineTo(d?N-l*k/5:l*k/5,veta(d?N-l*k/5:l*k/5,y)-veta(d?N:0,y)+y+e(-2,2))},e(2,4.5),'rgba(34,21,12,.85)','rgba(8,8,8,.9)')}
   // letras talladas: trazos a cuchillo, sin decir nada (el texto lo pone el guion)
   let x=f===2?170:120;const fin=f===2?690:f?850:900,ym=y0+FILA*.52;
   while(f<3&&x<fin){
    const l=e(3,7)|0;
    for(let k=0;k<l&&x<fin;k++){
     const w=e(17,27),t=e(25,34),q=[[0,-t],[0,t],[w,-t],[w,t],[w/2,-t],[w/2,t],[0,0],[w,0]].map(p=>[x+p[0]+e(-2,2),ym+p[1]+e(-2,2)]),m=[[0,1,0,2],[0,1,6,7],[0,3,2,1],[0,5,5,2],[0,1,1,3],[4,1,4,3],[0,1,0,7,7,1],[0,6,6,2,2,3]][r()*8|0];
     for(let j=0;j<m.length;j+=2){const a=q[m[j]],b=q[m[j+1]];
      c.strokeStyle='rgba(232,204,158,.5)';c.lineWidth=9;c.beginPath();c.moveTo(a[0]+1.5,a[1]+3);c.lineTo(b[0]+1.5,b[1]+3);c.stroke();
      raya(z=>{z.moveTo(...a);z.lineTo(...b)},8,'rgba(40,24,13,.93)','rgba(0,0,0,1)')}
     x+=w+e(11,15)
    }
    x+=e(26,38)
   }
   // lluvia: chorreones oscuros y zonas grises; musgo por el canto de arriba y en las puntas
   for(let i=0;i<26;i++){const x=e(0,N),w=e(4,22),g=c.createLinearGradient(0,y0,0,y0+FILA);g.addColorStop(0,`rgba(44,36,28,${e(.08,.24)})`);g.addColorStop(1,'rgba(44,36,28,0)');c.fillStyle=g;c.fillRect(x,y0,w,FILA)}
   for(let i=0;i<6;i++){const x=e(0,N),y=y0+e(16,154),q=e(50,130),g=c.createRadialGradient(x,y,0,x,y,q);g.addColorStop(0,`rgba(158,154,142,${e(.14,.3)})`);g.addColorStop(1,'rgba(158,154,142,0)');c.fillStyle=g;c.fillRect(x-q,y-q,q*2,q*2)}
   for(let i=0;i<620;i++){const z=r(),punta=r()<.3,x=punta?(r()<.5?z*z*70:N-z*z*70):(f*330+z*z*(f===1?520:380)*(r()<.5?-1:1)+N)%N,y=punta?y0+e(0,FILA):y0+r()**3*(f?40:58),t=e(2.5,7.5);
    c.fillStyle=`rgba(${[[74,98,38],[104,128,50],[54,76,32]][r()*3|0]},${e(.45,.9)})`;c.beginPath();c.arc(x,y,t,0,7);c.fill();h.fillStyle='rgba(225,225,225,.35)';h.beginPath();h.arc(x,y,t*.8,0,7);h.fill()}
  });
  recorta(FILA*4,FILA,()=>{   // corteza, a lo largo del poste
   const y0=FILA*4;c.fillStyle='#5f4d3c';c.fillRect(0,y0,N,FILA);
   for(let i=0;i<340;i++){const x=e(-60,N),y=y0+e(0,FILA),l=e(40,170),o=i%3,k=e(-7,7);raya(q=>{q.moveTo(x,y);q.quadraticCurveTo(x+l*.5,y+k,x+l,y+e(-4,4))},e(2,8),o?`rgba(32,22,14,${e(.25,.6)})`:`rgba(150,122,92,${e(.2,.45)})`,o?`rgba(15,15,15,${e(.3,.6)})`:`rgba(220,220,220,${e(.2,.4)})`)}
   for(let i=0;i<260;i++){const x=r()**2*N*.55,y=y0+e(0,FILA);c.fillStyle=`rgba(${r()<.5?'78,102,42':'104,126,56'},${e(.3,.75)})`;c.beginPath();c.arc(x,y,e(3,9),0,7);c.fill()}
  });
  recorta(FILA*5,N-FILA*5,()=>{   // testa con anillos (0-128), blanco (128-256), hierro (256-384)
   const y0=FILA*5;c.fillStyle='#98805f';c.fillRect(0,y0,128,128);
   for(let k=9;k--;)raya(q=>q.ellipse(60,y0+66,4+k*7.5,4+k*7,.3,0,7),2.6,'rgba(74,48,27,.6)','rgba(40,40,40,.5)');
   for(let i=0;i<9;i++){const a=e(0,7);raya(q=>{q.moveTo(60,y0+66);q.lineTo(60+Math.cos(a)*62,y0+66+Math.sin(a)*62)},1.7,'rgba(48,30,16,.5)','rgba(20,20,20,.6)')}
   c.fillStyle='#4b423c';c.fillRect(256,y0,128,128);for(let i=0;i<60;i++){c.fillStyle=`rgba(${r()<.5?'132,74,38':'28,26,26'},${e(.2,.5)})`;c.beginPath();c.arc(256+e(0,128),y0+e(0,128),e(3,11),0,7);c.fill()}
  });
  const textura=(l,srgb)=>{const t=new T.CanvasTexture(l);if(srgb)t.colorSpace=T.SRGBColorSpace;t.anisotropy=Math.min(gfx.aniso,8);return t};
  return new T.MeshLambertMaterial({color:new T.Color(1.3,1.3,1.3),map:textura(color,true),bumpMap:gfx.preset==='baja'?null:textura(alto),bumpScale:2.2,vertexColors:true})
 }
 let madera=null,malla=null;
 function cartel(){
  if(!malla){
   const r=azarDe(77),e=(a,b)=>a+(b-a)*r(),p=[],u=[],c=[],ix=[],v=vec(),E=new T.Euler(),M=new T.Matrix4(),q=new T.Quaternion();
   const pon=(x,y,z,a,b,k=1,verde=0)=>{v.set(x,y,z).applyMatrix4(M);p.push(v.x,v.y,v.z);u.push(a/N,1-b/N);c.push(k*(1-.45*verde),k*(1-.12*verde),k*(1-.62*verde));return p.length/3-1};
   const donde=(x,y,z,rx=0,ry=0,rz=0)=>M.compose(new T.Vector3(x,y,z),q.setFromEuler(E.set(rx,ry,rz)),new T.Vector3(1,1,1));
   // tabla: cara y espalda con textura, cantos matados y puntas astilladas
   const tabla=(f,largo,alto,x,y,giro)=>{
    const n=14,g=.021;donde(x,y,.052,-.03+f*.012,e(-.02,.02),giro);
    const corte=[0,1].map(()=>Array.from({length:6},()=>e(-.016,.016))),sube=Array.from({length:n+1},()=>[e(-.005,.005),e(-.005,.005)]);
    const X=(i,k)=>{const t=i/n*2-1;return t*largo/2+(i===0?corte[0][k]:i===n?corte[1][k]:0)},Y=(i,k)=>(k/5*2-1)*alto/2+(k===0?sube[i][0]:k===5?sube[i][1]:0),comba=i=>.012*Math.sin(i/n*PI*1.3+f);
    for(const s of [1,-1]){
     const k0=p.length/3;for(let i=0;i<=n;i++)for(let k=0;k<=5;k++){const canto=(k===0||k===5||i===0||i===n)?.007:0;pon(X(i,k),Y(i,k)*(canto?.975:1),comba(i)+s*(g-canto),i/n*(N-8)+4,(s>0?f:3)*FILA+6+(1-k/5)*(FILA-12),s>0?1:.72)}
     for(let i=0;i<n;i++)for(let k=0;k<5;k++){const a=k0+i*6+k,b=a+6;s>0?ix.push(a,b,b+1,a,b+1,a+1):ix.push(a,b+1,b,a,a+1,b+1)}
    }
    // cantos: vértices propios, para que la arista quede marcada
    const borde=[];for(let i=0;i<=n;i++)borde.push([i,0]);for(let k=1;k<=5;k++)borde.push([n,k]);for(let i=n-1;i>=0;i--)borde.push([i,5]);for(let k=4;k>=0;k--)borde.push([0,k]);
    for(let j=0;j<borde.length-1;j++){
     const [i,k]=borde[j],[i2,k2]=borde[j+1],punta=i===i2,arriba=k===5&&k2===5,z=.4,a=p.length/3,U=punta?w=>12+w*100:w=>(i+(i2-i)*w)/n*1000,W=punta?w=>FILA*5+30+w*60:w=>f*FILA+10+w*14;
     for(const [ii,kk,w] of [[i,k,0],[i2,k2,1]])for(const s of [1,-1])pon(X(ii,kk),Y(ii,kk)*.975,comba(ii)+s*(g-.007),U(w),W(s>0?0:1),punta?.8:arriba?1.02:.62,arriba?z:0);
     ix.push(a,a+1,a+3,a,a+3,a+2)
    }
   };
   tabla(0,.98,.165,.01,.872,.022);tabla(1,.92,.16,-.022,.7,-.016);tabla(2,.86,.152,.03,.536,.03);
   // poste: tronquito torcido, cortado en bisel
   const poste=(x,alto,rad,giro,ladeo)=>{
    donde(x,0,-.03,-.02,giro,ladeo);const n=10,ys=[-.14,0,.06,.3,.58,.84,1].map(y=>y*alto),k0=p.length/3;
    const R=(j,k)=>rad*(j<2?1.28:j===2?1.12:1-.1*j/6)*(1+.09*Math.sin(k*2.1+j)+.06*Math.sin(k*4.7-j*2)),Yt=(j,a)=>ys[j]+(j===6?.022*Math.cos(a):0);
    for(let j=0;j<7;j++)for(let k=0;k<=n;k++){const a=k/n*TAU,s=R(j,k%n);pon(Math.cos(a)*s+.007*Math.sin(j*1.9),Yt(j,a),Math.sin(a)*s,Math.max(0,ys[j])/alto*980+20,FILA*4+4+k/n*(FILA-8),j<2?.5:j===2?.72:1,j<3?.35:0)}
    for(let j=0;j<6;j++)for(let k=0;k<n;k++){const a=k0+j*(n+1)+k,b=a+n+1;ix.push(a,b,b+1,a,b+1,a+1)}
    const m=pon(.007*Math.sin(11.4),ys[6]+.004,0,60,FILA*5+66,1.05),t0=p.length/3;for(let k=0;k<=n;k++){const a=k/n*TAU,s=R(6,k%n)*.96;pon(Math.cos(a)*s+.007*Math.sin(11.4),Yt(6,a)+.002,Math.sin(a)*s,60+Math.cos(a)*56,FILA*5+66+Math.sin(a)*56,1.05)}
    for(let k=0;k<n;k++)ix.push(m,t0+k+1,t0+k)
   };
   poste(-.32,1.03,.043,.4,.025);poste(.33,.985,.047,2.1,-.018);
   // clavos: cabeza forjada, un poco torcida
   for(const [x,y] of [[-.325,.9],[.322,.905],[-.335,.71],[.318,.69],[-.33,.525],[.33,.548]]){
    donde(x+e(-.012,.012),y,.078,e(-.25,.25),e(-.25,.25),0);const m=pon(0,0,.011,320,FILA*5+60,1.15),a=p.length/3;
    for(const [s,z,k] of [[.0105,.006,1],[.0125,-.012,.55]])for(let j=0;j<6;j++)pon(Math.cos(j/6*TAU)*s,Math.sin(j/6*TAU)*s,z,320+Math.cos(j)*40,FILA*5+60+Math.sin(j)*40,k);
    for(let j=0;j<6;j++){const b=(j+1)%6;ix.push(m,a+j,a+b,a+j,a+6+j,a+6+b,a+j,a+6+b,a+b)}
   }
   // piedras que calzan los postes
   for(const [x,z,s] of [[-.41,.05,.06],[-.26,.07,.045],[.42,.03,.055],[.27,-.09,.06],[-.37,-.1,.05]]){
    donde(x,s*.22,z,e(0,6),e(0,6),0);const g=new T.IcosahedronGeometry(s,1),a=g.attributes.position;for(let i=0;i<a.count;i++){const X=a.getX(i),Y=a.getY(i),Z=a.getZ(i),k=1+.18*Math.sin(X*70+Z*50)+.12*Math.sin(Y*80),b=.24+.07*Math.sin(X*90+Y*60);ix.push(pon(X*k*1.2,Y*k*.8,Z*k,192,FILA*5+64,b))}
   }
   const g=malla=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('uv',new T.Float32BufferAttribute(u,2));g.setAttribute('color',new T.Float32BufferAttribute(c,3));g.setIndex(ix);g.computeVertexNormals();
   madera=pintaMadera()
  }
  const o=new T.Mesh(malla,madera);o.castShadow=o.receiveShadow=true;return o
 }

 // ---- piedra suelta ----
 let roca=null;
 function piedra(){
  roca??=new T.MeshLambertMaterial({color:0x8b8f88,flatShading:true});
  const geo=new T.IcosahedronGeometry(.36,1),p=geo.attributes.position;   // las esquinas repetidas se mueven igual: no se abre
  for(let i=0;i<p.count;i++){const x=p.getX(i),y=p.getY(i),z=p.getZ(i),k=1+.13*Math.sin(x*11+z*7)+.09*Math.sin(y*13-x*5);p.setXYZ(i,x*k*1.15,y*k*1.25,z*k)}
  geo.computeVertexNormals();const o=new T.Mesh(geo,roca);o.position.y=.24;o.castShadow=o.receiveShadow=true;return o
 }
 // ---- piedra labrada con una estrella que se enciende: sello (de pie) y losa (en el suelo). v.brilla(k), de 0 a 1 ----
 let labrada=null;const canto=()=>labrada??=new T.MeshLambertMaterial({color:0x8c8f86,vertexColors:true});
 function gasta(g,n){   // canto comido y manchas, para que no parezca nueva
  if(g.index)g=g.toNonIndexed();const p=g.attributes.position,c=[],r=(x,y,z)=>terreno.ruido(x*9+3+y*5,z*9+y*7);for(let i=0;i<p.count;i++){const x=p.getX(i),y=p.getY(i),z=p.getZ(i),q=r(x,y,z)-.5,k=1+q*n;p.setXYZ(i,x*k,y,z*k);const t=.78+.5*q;c.push(t,t*1.01,t*.95)}
  g.setAttribute('color',new T.Float32BufferAttribute(c,3));g.computeVertexNormals();return g
 }
 // Estrella de ocho puntas, con las cuatro largas en cruz; r: radio, d: grueso de los rayos
 function estrella(r,d=.16){const f=new T.Shape();for(let i=0;i<16;i++){const a=i/16*TAU,q=i%2?r*d:i%4?r*.52:r;f[i?'lineTo':'moveTo'](Math.sin(a)*q,Math.cos(a)*q)}f.closePath();return new T.ShapeGeometry(f)}
 const aro=(r,g)=>new T.RingGeometry(r-g,r,mobile?28:44);
 function encendible(v,dibujos,halo,plano=false){
  const m=basic(0xffffff,{side:T.DoubleSide,transparent:true,depthWrite:false}),APAGADA=new T.Color(0x2b3236),VIVA=new T.Color(0xbfeaff),luz_={map:glowTex,color:0x6fc4ff,transparent:true,opacity:0,depthWrite:false,blending:T.AdditiveBlending},h=plano?new T.Mesh(new T.PlaneGeometry(1,1).rotateX(-PI/2),new T.MeshBasicMaterial(luz_)):new T.Sprite(new T.SpriteMaterial(luz_));
  const g=new T.Group();for(const d of dibujos)g.add(new T.Mesh(d,m));h.scale.setScalar(halo);h.visible=false;v.brilla=k=>{m.color.copy(APAGADA).lerp(VIVA,k);m.opacity=.75+.25*k;h.material.opacity=.75*k;h.visible=k>.01};v.brilla(0);return [g,h]
 }
 function sello(v){
  const o=new T.Group(),disco=new T.Mesh(gasta(new T.CylinderGeometry(.23,.24,.1,mobile?20:30,2),.1),canto()),pie=new T.Mesh(gasta(new T.BoxGeometry(.3,.1,.2,3,1,2),.12),canto());disco.rotation.x=PI/2;disco.position.y=.3;pie.position.y=.05;
  const [d,h]=encendible(v,[estrella(.15),aro(.2,.014)],1.25),e=d.clone();d.position.set(0,.3,.056);e.position.set(0,.3,-.056);h.position.y=.3;for(const x of [disco,pie])x.castShadow=x.receiveShadow=true;o.add(disco,pie,d,e,h);return o
 }
 function losa(v){
  const o=new T.Group(),d=new T.Mesh(gasta(new T.CylinderGeometry(1.42,1.5,.16,mobile?32:56,1),.03),canto());d.position.y=-.02;d.receiveShadow=true;
  const [g,h]=encendible(v,[estrella(.92,.1),aro(1.12,.03),aro(1.3,.05)],5.4,true);g.rotation.x=-PI/2;g.position.y=.068;h.position.y=.1;h.renderOrder=5;o.add(d,g,h);return o
 }
 // ---- montón de piedras de las que caben en la mano ----
 function monton(){
  const o=new T.Group(),r=azarDe(91);canto();for(let i=0;i<(mobile?7:11);i++){const t=.055+.05*r(),a=i*2.4,d=i<2?.05:.1+.24*r(),m=new T.Mesh(gasta(new T.IcosahedronGeometry(t,1),.3),labrada);m.position.set(Math.cos(a)*d,t*.7+(i<2?.09:0),Math.sin(a)*d);m.rotation.set(r()*6,r()*6,r()*6);m.castShadow=m.receiveShadow=true;o.add(m)}
  return o
 }
 // ---- pisadas en la tierra: un rastro de varios tamaños, todas hacia donde diga «mira» ----
 function huellas(v){
  const r=azarDe(37),g=[],pon=(x,z,a,t)=>{   // una huella: la planta y tres dedos, pegada al suelo de verdad
   for(const [u,w,s] of [[0,0,1],[-.62,.95,.42],[0,1.25,.44],[.62,.95,.42]]){const X=x+(Math.cos(a)*u+Math.sin(a)*w)*t,Z=z+(-Math.sin(a)*u+Math.cos(a)*w)*t,q=terreno.gradiente(v.x+X,v.z+Z),c=new T.CircleGeometry(t*s*.62,8);c.rotateX(-PI/2);const p=c.attributes.position,y0=terreno.altura(v.x+X,v.z+Z)-v.y+.012;for(let i=0;i<p.count;i++)p.setY(i,y0+p.getX(i)*q.x+p.getZ(i)*q.z);c.translate(X,0,Z);g.push(c)}
  },n=mobile?5:7;
  for(let i=0;i<n;i++){const l=(r()-.5)*2.4,t=.05+.07*r(),de=-2.6+r()*1.2,pasos=6+Math.floor(r()*5),giro=(r()-.5)*.3,c=v.cara+giro,s=Math.sin(c),k=Math.cos(c);for(let j=0;j<pasos;j++){const d=de+j*t*5.2,b=(j%2?1:-1)*t*1.3+l;pon(s*d+k*b,k*d-s*b,c,t)}}
  const p=[],ix=[];let b=0;for(const q of g){p.push(...q.attributes.position.array);for(const i of q.index.array)ix.push(i+b);b+=q.attributes.position.count;q.dispose()}
  const m=new T.BufferGeometry();m.setAttribute('position',new T.Float32BufferAttribute(p,3));m.setIndex(ix);const o=new T.Mesh(m,basic(0x1c1208,{transparent:true,opacity:.42,depthWrite:false,side:T.DoubleSide,polygonOffset:true,polygonOffsetFactor:-3,polygonOffsetUnits:-3}));o.renderOrder=4;const caja=new T.Group();caja.rotation.y=0;caja.add(o);o.rotation.y=-v.cara;return caja
 }
 return {cartel,piedra,sello,losa,monton,huellas}
})();

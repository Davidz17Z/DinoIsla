// Biblioteca de piezas naturales para cualquier mapa: farallones de roca en capas, tocones, árboles secos, flores, setas, hierba alta, nenúfares, cantos y
// plantas que cuelgan. Todo se genera aquí, sin archivos ni licencias de otros. Las reglas de dónde va cada cosa están en WORLD_DESIGN_GUIDELINES.md.
//   const n=naturaleza(herramientas de vegetacion.js, semilla)   → n.farallon.pon(x,y,z,giro,tamaño,color,…)   (la capa se crea la primera vez que se pide)
// Tiene sus propios números al azar: añadir o quitar algo no cambia de sitio nada de lo demás.
const naturaleza=(H,semilla=7)=>{
 const {capa,taller,tono,mezclaC,follaje,roca,CAL,preset}=H,{ruido,fbm,altura,solido}=terreno,POCO=mobile||preset==='baja',F=1e9,C={};
 let s=semilla|0;const az=()=>{s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return ((t^t>>>14)>>>0)/4294967296},en=(a,b)=>a+(b-a)*az(),uno=l=>l[az()*l.length|0];
 // Una pieza con menos hojas gasta menos números al azar. En PC se cuentan siempre los de la completa: así el bosque es el mismo en «Baja» y en «Ultra», y
 // vale la misma luz calculada (horno.js). Si se cambia el dibujo de una de estas piezas hay que volver a contarlos
 const GASTA={cuelga:290,setas:19,margaritas:79,espigas:87,cantos:11,hierbaAlta:120,nenufares:21,campanillas:111};
 const pieza=(n,haz,mat,op)=>Object.defineProperty(C,n,{configurable:true,enumerable:true,get(){const s0=s,v=capa(haz(false),op.lejos?haz(true):null,mat,op);if(!mobile&&n in GASTA)s=s0+Math.imul(GASTA[n],0x6D2B79F5)|0;v.nombre=n;Object.defineProperty(C,n,{value:v});return v}});

 // ---- roca en capas: un bloque de estratos, con salientes, grietas de arriba abajo y la cima gastada. Mide 1 de medio ancho, .56 de medio fondo y va de 0 a 1 de alto ----
 const estratos=sem=>lejos=>{
  const LS=lejos?mobile?8:12:POCO?18:28,capas_=5,anillos=[];let y=0;const r0=k=>ruido(k*7.7+sem,sem*3.1);
  for(let i=0;i<capas_;i++){const g=.3+1.6*r0(i)**1.5,sale=1-.2*(i/capas_)**1.6+(r0(i+20)-.5)*.2;for(const [f,q] of lejos?[[0,.98],[.94,1]]:[[0,.97],[.1,1.01],[.86,1],[1,.96]])anillos.push([y+g*f,sale*q,i]);y+=g}
  for(const a of anillos)a[0]/=y;anillos.push([1.015,anillos.at(-1)[1]*.62,capas_],[1.03,.001,capas_]);
  const P=anillos.map(([h,r,i])=>Array.from({length:LS},(_,k)=>{
   const a=k/LS*TAU,ca=Math.cos(a),sa=Math.sin(a),e=(Math.abs(ca)**3.2+Math.abs(sa)**3.2)**(-1/3.2),gri=1-.15*Math.max(0,1-Math.abs(ruido(k*.83+sem,i*.35+4)-.5)*9),bl=k/LS*(7+2*(i%2))+r0(i+40)*9,sil=.9+.24*r0(Math.floor(bl)*3.7+i*13+60),n=1+(ruido(ca*2.1+sem*2,sa*2.1+h*1.7)-.5)*.44+(ruido(ca*5+sem,sa*5+i*1.9)-.5)*.16,q=r*Math.min(1.12,e)*gri*n*(h>1?1:sil);
   return [ca*q,h+(h>.99?0:(ruido(ca*2.2+sem,sa*2.2+i*.6)-.5)*.13*Math.min(1,h*4)),sa*q*.56,i]}));
  const p=[],c=[],sale=(...v)=>{for(const q of v){p.push(q[0],q[1],q[2]);const t=.355+.075*(r0(q[3]*3+9)-.5)+.05*ruido(q[0]*4+sem,q[1]*9);c.push(t*1.02,t,t*.93)}};
  for(let j=0;j+1<P.length;j++)for(let k=0;k<LS;k++){const a=P[j][k],b=P[j][(k+1)%LS],d=P[j+1][k],e=P[j+1][(k+1)%LS];sale(a,d,b);if(j+2<P.length)sale(b,d,e)}
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('color',new T.Float32BufferAttribute(c,3));return suaviza(g,lejos?.45:.3)
 };
 // Mitad cara plana, mitad redonda: roca con aristas, pero sin parecer de papel
 function suaviza(g,k){
  g.computeVertexNormals();const p=g.attributes.position,n=g.attributes.normal,m=new Map(),v=vec(),w=vec(),id=i=>[p.getX(i),p.getY(i),p.getZ(i)].map(x=>x.toFixed(3)).join();
  for(let i=0;i<p.count;i++){const q=m.get(id(i))||vec();q.add(v.fromBufferAttribute(n,i));m.set(id(i),q)}
  for(let i=0;i<p.count;i++){w.copy(m.get(id(i))).normalize().multiplyScalar(k).add(v.fromBufferAttribute(n,i).multiplyScalar(1-k)).normalize();n.setXYZ(i,w.x,w.y,w.z)}return g
 }
 for(let i=1;i<=3;i++)pieza('farallon'+i,estratos(i*5.3),roca,{lejos:true,corte:26});
 // losa: piedra baja y plana, para subirse
 pieza('losa',()=>{const g=H.piedra(POCO?2:3,61.3,1,.5,.9,.16),p=g.attributes.position;for(let i=0;i<p.count;i++)if(p.getY(i)<0)p.setY(i,p.getY(i)*1.7);return g},roca,{corte:mobile?60:F});
 // piedra suelta, como las del bosque, pero que deja de dibujarse a lo lejos
 pieza('piedra',()=>H.piedra(POCO?1:2,33.7,1,.8,.9,.6),roca,{corte:mobile?34:60});
 // cantos rodados: un puñado de cada vez
 pieza('cantos',()=>{const p=[],n=[],c=[];for(let i=0;i<(POCO?4:6);i++){const g=H.piedra(i<2?1:0,i*3.7+80,1,.55,.8,9),q=g.attributes,e=i<2?en(.15,.21):en(.06,.12),a=i*2.4,r=i?en(.18,.5):0;for(let k=0;k<q.position.count;k++){p.push(q.position.getX(k)*e+Math.cos(a)*r,q.position.getY(k)*e+e*.2,q.position.getZ(k)*e+Math.sin(a)*r);n.push(q.normal.getX(k),q.normal.getY(k),q.normal.getZ(k));c.push(q.color.getX(k)*1.1,q.color.getY(k)*1.08,q.color.getZ(k)*1.04)}}const g=new T.BufferGeometry();for(const [k,a] of [['position',p],['normal',n],['color',c]])g.setAttribute(k,new T.Float32BufferAttribute(a,3));return g},roca,{corte:POCO?15:24,sombra:false});

 // ---- madera ----
 // tocón partido, con raíces y astillas
 pieza('tocon',()=>{const t=taller(),c=tono(0x8a705a),q=tono(0xb99a72),L=POCO?9:14;
  t.tubo([{x:0,y:-.3,z:0,r:.42},{x:0,y:.2,z:0,r:.37},{x:.02,y:.62,z:.01,r:.33},{x:.03,y:.8,z:.02,r:.325,col:q}],L,c,.7,0,POCO?1:2);t.tubo([{x:.03,y:.8,z:.02,r:.325,col:q,corte:1},{x:.05,y:.74,z:.02,r:.01,col:q,corte:1}],L,q);
  for(let i=0;i<5;i++){const a=i/5*TAU+en(-.3,.3),l=en(.8,1.25);t.tubo([{x:Math.cos(a)*.26,y:.24,z:Math.sin(a)*.26,r:.13},{x:Math.cos(a)*.62,y:.07,z:Math.sin(a)*.62,r:.1},{x:Math.cos(a+.2)*l,y:-.12,z:Math.sin(a+.2)*l,r:.03}],5,c)}
  for(let i=0;i<4;i++){const a=2+i*.42;t.tubo([{x:.03+Math.cos(a)*.27,y:.72,z:.02+Math.sin(a)*.27,r:.06,col:q},{x:.03+Math.cos(a)*.29,y:.95+.17*(i%2),z:.02+Math.sin(a)*.29,r:.012,col:q}],4,q)}return t.fin()},follaje,{corte:POCO?mobile?30:45:80});
 // árbol seco: tronco pelado y ramas rotas
 pieza('seco',()=>{const t=taller(),c=tono(0x9a9184),L=POCO?7:11,pts=[{x:0,y:-.5,z:0,r:.34},{x:.05,y:.5,z:0,r:.28},{x:.25,y:2.4,z:.1,r:.21},{x:.1,y:4.4,z:.3,r:.15},{x:.5,y:6.3,z:.2,r:.07},{x:.56,y:6.7,z:.2,r:.015}];t.tubo(pts,L,c,.6,0,POCO?1:2);
  for(let i=0;i<8;i++){const y=1.9+i*.55,a=i*2.4+.5,l=en(.7,1.9)*(1-.05*i),x=lerp(.2,.4,i/8),z=.2;t.tubo([{x,y,z,r:.085-.006*i},{x:x+Math.cos(a)*l*.6,y:y+.32*l,z:z+Math.sin(a)*l*.6,r:.045},{x:x+Math.cos(a+.4)*l,y:y+.75*l,z:z+Math.sin(a+.4)*l,r:.012}],4,c);if(i%2)t.tubo([{x:x+Math.cos(a)*l*.55,y:y+.3*l,z:z+Math.sin(a)*l*.55,r:.03},{x:x+Math.cos(a-.9)*l*.95,y:y+.45*l,z:z+Math.sin(a-.9)*l*.95,r:.008}],3,c)}return t.fin()},follaje,{corte:mobile?90:F});

 // ---- plantas pequeñas ----
 const brizna=(t,x,z,g,l,q,an,c0,c1,v,n=2)=>{const o=u=>vec(x+Math.cos(g)*q*u*u,l*u,z+Math.sin(g)*q*u*u);for(let j=0;j<n;j++){const u0=j/n,u1=(j+1)/n,a=o(u0),b=o(u1),w=an*(1-u0*.75);t.carta(a.clone().add(b).multiplyScalar(.5),vec(-Math.sin(g)*w,0,Math.cos(g)*w),b.sub(a).multiplyScalar(.5),vec(Math.cos(g)*.3,.85,Math.sin(g)*.3),'corteza',mezclaC(c0,c1,(u0+u1)/2),v*u1)}return o(1)};
 pieza('hierbaAlta',()=>{const t=taller();for(let i=0;i<(POCO?13:24);i++){const a=az()*TAU,r=.34*Math.sqrt(az());brizna(t,Math.cos(a)*r,Math.sin(a)*r,az()*TAU,en(.26,.62),en(.1,.32),.021,tono(0x6f9440),tono(0xc3d470),.7)}return t.fin()},follaje,{corte:POCO?Math.min(20,CAL.c*1.5):Math.min(40,CAL.c),sombra:false});
 // margaritas (claros), campanillas (niebla) y espigas (arriba): cada altura tiene su flor
 const flor=(n,haz)=>pieza(n,()=>{const t=taller();haz(t);return t.fin()},follaje,{corte:POCO?Math.min(18,CAL.c*1.4):Math.min(38,CAL.c),sombra:false}),tallo=(t,l,q=.1)=>{const a=az()*TAU,r=.26*Math.sqrt(az()),x=Math.cos(a)*r,z=Math.sin(a)*r;return brizna(t,x,z,az()*TAU,l,q,.006,tono(0x4a6e31),tono(0x7f9c4a),.5,1)};
 const hoja=(t,c)=>{for(let i=0;i<(POCO?3:5);i++){const a=az()*TAU;brizna(t,Math.cos(a)*.08,Math.sin(a)*.08,a,en(.1,.18),en(.1,.2),.022,tono(0x3c5f2b),c,.3,1)}};
 const disco=(t,o,r,c,nor,n=1)=>{for(let i=0;i<n;i++){const a=i*PI/n/1;t.carta(o,vec(Math.cos(a)*r,nor.z*r*.3,Math.sin(a)*r),vec(-Math.sin(a)*r,-nor.x*r*.3,Math.cos(a)*r),nor,'corteza',c,.5)}};
 flor('margaritas',t=>{hoja(t,tono(0x7f9c4a));for(let i=0;i<(POCO?5:8);i++){const p=tallo(t,en(.2,.4)),n=vec(en(-.5,.5),1,en(-.5,.5)).normalize(),r=en(.036,.052),k=i%3?tono(0xf4f0e2):tono(0xf2cf55),g=az()*PI;for(let q=0;q<(POCO?2:4);q++){const b=g+q*PI/(POCO?2:4),f=k.clone().multiplyScalar(1-.05*q);t.carta(vec(p.x,p.y+.0015*q,p.z),vec(Math.cos(b)*r,-n.x*Math.cos(b)*r-n.z*Math.sin(b)*r,Math.sin(b)*r),vec(-Math.sin(b)*r*(POCO?.45:.25),0,Math.cos(b)*r*(POCO?.45:.25)),n,'corteza',f,.5)}p.y+=.009;disco(t,p,r*.28,tono(0xd79a26),n,2)}});
 flor('campanillas',t=>{hoja(t,tono(0x5f8f63));for(let i=0;i<(POCO?4:6);i++){const l=en(.26,.46),p=tallo(t,l,.16);for(let k=0;k<3;k++){const y=p.y-.01-k*.055,x=p.x+en(-.035,.035),z=p.z+en(-.035,.035),a=az()*TAU,c=mezclaC(tono(0x8fa4f0),tono(0xd8e2ff),az());for(const q of [0,PI/2])t.carta(vec(x,y,z),vec(Math.cos(a+q)*.045,0,Math.sin(a+q)*.045),vec(0,-.042,0),vec(0,.8,0),'hojas',c,.6)}}});
 flor('espigas',t=>{hoja(t,tono(0x7f9c4a));for(let i=0;i<(POCO?4:6);i++){const l=en(.24,.46),p=tallo(t,l,.06),c=uno([tono(0xb48ad8),tono(0xd6a6dc),tono(0x9a86dc)]),a=az()*TAU,m=l*.34;for(const q of [0,PI/3,PI*2/3])t.carta(vec(p.x,p.y-m*.55,p.z),vec(Math.cos(a+q)*.044,0,Math.sin(a+q)*.044),vec(en(-.02,.02),m,en(-.02,.02)),vec(Math.cos(a+q)*.4,.8,Math.sin(a+q)*.4),'helecho',c,.6)}});
 // setas pardas, al pie de los árboles viejos
 pieza('setas',()=>{const t=taller();for(let i=0;i<(POCO?3:5);i++){const a=i*2.4,r=i?en(.08,.2):0,x=Math.cos(a)*r,z=Math.sin(a)*r,l=en(.07,.16),k=en(.04,.075),c=tono(uno([0xa8683a,0xc98a52,0x8f5a3c])),P=tono(0xe5dcc6);t.tubo([{x,y:-.02,z,r:k*.32},{x:x+.01,y:l,z,r:k*.24}],5,P);t.tubo([{x:x+.01,y:l-.012,z,r:k*.3,col:P},{x:x+.01,y:l-.005,z,r:k,col:c},{x:x+.01,y:l+k*.45,z,r:k*.72,col:c},{x:x+.01,y:l+k*.72,z,r:.004,col:c}],POCO?6:8,c)}return t.fin()},follaje,{corte:POCO?12:20,sombra:false});
 // nenúfares: hojas redondas con su muesca, y alguna flor
 pieza('nenufares',()=>{const t=taller();for(let i=0;i<(POCO?5:7);i++){const a=i*2.4,r=i?.32+.2*i**.6:0,x=Math.cos(a)*r,z=Math.sin(a)*r,k=en(.17,.3),g=az()*TAU,c=mezclaC(tono(0x4f7d35),tono(0x86a94c),az());
  // tres rombos girados hacen un disco con bordes
  for(let q=0;q<3;q++){const b=g+q*PI/3,w=.74;t.carta(vec(x,.012+.002*q+.003*(i%3),z),vec(Math.cos(b)*k*w,0,Math.sin(b)*k*w),vec(-Math.sin(b)*k*w,0,Math.cos(b)*k*w),vec(0,1,0),'corteza',c.clone().multiplyScalar(1-.07*q),0)}
  if(i===1||!POCO&&i===4)for(let q=0;q<6;q++){const b=q/6*TAU,m=q%2?.05:.075;t.carta(vec(x+Math.cos(b)*m*.6,.06,z+Math.sin(b)*m*.6),vec(-Math.sin(b)*.032,0,Math.cos(b)*.032),vec(Math.cos(b)*m*.5,.045,Math.sin(b)*m*.5),vec(Math.cos(b)*.3,.9,Math.sin(b)*.3),'corteza',q%2?tono(0xfff1f4):tono(0xf0b7c8),0)}}return t.fin()},follaje,{corte:POCO?34:60,sombra:false});
 // planta que cuelga del filo de una pared: hacia +Z, de 0 hacia abajo
 pieza('cuelga',()=>{const t=taller();for(let i=0;i<(POCO?5:9);i++){const x=en(-.9,.9),l=en(.8,2.3),n=Math.ceil(l/.42);for(let k=0;k<n;k++){const y=-.1-k*.4,e=en(.2,.32)*(1-.45*k/n);t.carta(vec(x+en(-.08,.08),y,.1+.09*Math.sqrt(k)+en(0,.06)),vec(e,en(-.06,.06),en(-.1,.1)),vec(en(-.05,.05),e*1.15,.06),vec(en(-.3,.3),.45,.8).normalize(),'hojas',mezclaC(tono(0x35602b),tono(0x86ab48),1-.6*k/n+en(-.15,.15)),.25+.5*k/n)}}return t.fin()},follaje,{corte:POCO?34:62,sombra:false});

 // ---- repartir con sentido ----
 // grupos(n, dónde vale (0 a 1), cuántos en cada uno, radio, pon(x,z,cerca del centro 0 a 1)): primero se eligen los sitios buenos y luego se llena alrededor, más denso en el centro
 function grupos(n,vale,cuantos,radio,pon,area){const [x0,x1,z0,z1]=area;for(let i=0,k=0;k<n&&i<n*160;i++){const x=en(x0,x1),z=en(z0,z1);if(az()>vale(x,z))continue;k++;const m=en(...cuantos)|0,R=en(...radio);for(let j=0;j<m;j++){const a=az()*TAU,d=az()**.8,X=x+Math.cos(a)*d*R,Z=z+Math.sin(a)*d*R;if(vale(X,Z)>.05)pon(X,Z,1-d)}}}
 // Copas encima de cada punto, para saber dónde hay sombra: de 0 (claro) a 1 (bosque cerrado)
 const M=128,G=terreno.LADO,copa=new Float32Array(M*M);for(const k of H.capas)if(k.arbol)for(const q of k.items){const e=Math.hypot(q.m.elements[0],q.m.elements[2])*3.2,a=(q.x/G+.5)*M,b=(q.z/G+.5)*M,r=e/G*M+1;for(let j=Math.max(0,b-r|0);j<Math.min(M,b+r);j++)for(let i=Math.max(0,a-r|0);i<Math.min(M,a+r);i++){const d=Math.hypot(i+.5-a,j+.5-b)/r;if(d<1)copa[j*M+i]=Math.min(1,copa[j*M+i]+.75*(1-d*d))}}
 const sombra=(x,z)=>copa[clamp((z/G+.5)*M|0,0,M-1)*M+clamp((x/G+.5)*M|0,0,M-1)];
 // Bloque de estratos de pie entre dos alturas; se puede andar por encima
 function farallon(x,z,giro,ancho,base,tope,color,macizo=true){const k=C['farallon'+(1+az()*(mobile?2:3)|0)],v=az()<.5?0:PI,h=tope-base;k.pon(x,base,z,giro+v,ancho,color||new T.Color().setScalar(en(.84,1.08)),en(-.04,.04),en(-.075,.075),h);
  if(macizo){const c=Math.cos(giro)*ancho*.5,q=-Math.sin(giro)*ancho*.5;solido({a:[x-c,z-q],b:[x+c,z+q],r:ancho*.5,altoA:tope,altoB:tope})}}
 return {pieza:C,az,en,uno,grupos,sombra,farallon,POCO,ruido,fbm,altura}
};

// Las ruinas: un suelo redondo de losas encajadas, columnas estriadas (unas enteras y otras rotas), la puerta y lo que queda de los muros. Todo va en una
// sola malla, así que se dibuja de una vez. De tres columnas baja un canal tallado que llega hasta el centro: canales.js los enciende con su estrella.
//   RUINAS_LABRADAS({x,z,y0,altura,dCamino,solido}) → {geo, solidos, canales}
const RUINAS_LABRADAS=({x:cx,z:cz,altura,dCamino})=>{
 const P=[],N=[],C=[],fino=!mobile&&!LIGERO,y0=altura(cx,cz),solidos=[],canales=[],ruido=terreno.ruido;let s=90217;
 const az=()=>(s=(s*16807)%2147483647)/2147483647,en=(a,b)=>a+(b-a)*az(),A_=vec(),B_=vec(),E1=vec(),E2=vec(),NN=vec();
 const punto=(v,n,q)=>{P.push(v[0]-cx,v[1]-y0,v[2]-cz);N.push(n.x,n.y,n.z);C.push(.47*q,.47*q,.445*q)};
 // Una cara plana de varios lados; q: lo clara que es la piedra (un número o uno por punto)
 const cara=(l,q=1)=>{A_.set(...l[0]);E1.set(...l[1]).sub(A_);NN.set(0,0,0);for(let i=2;i<l.length;i++){E2.set(...l[i]).sub(A_);NN.add(B_.crossVectors(E1,E2));E1.copy(E2)}NN.normalize();for(let i=2;i<l.length;i++)for(const k of [0,i-1,i])punto(l[k],NN,Array.isArray(q)?q[k]:q)};
 // Un bloque algo torcido y con los cantos comidos. x, z: su centro; y: su base; w, h, d: largo, alto y fondo
 function bloque(x,y,z,w,h,d,giro,{q=1,roto=.02,canto=.045,ladeo=0,cabeceo=0}={}){
  const c=Math.cos(giro),t=Math.sin(giro),e=Math.min(canto,h*.3),pon=(a,b,k,i)=>{const X=a*w/2-Math.sign(a)*(i===0?0:e)+j[(a>0)+2*(b>0)+4*(k>0)][0],Y=(b+1)*h/2-(i===1?0:Math.sign(b)*e)+j[(a>0)+2*(b>0)+4*(k>0)][1],Z=k*d/2-Math.sign(k)*(i===2?0:e)+j[(a>0)+2*(b>0)+4*(k>0)][2],y1=Y+X*ladeo+Z*cabeceo;return [x+X*c+Z*t,y+y1,z-X*t+Z*c]};
  const j=Array.from({length:8},()=>[en(-roto,roto),en(-roto,roto),en(-roto,roto)]),m=q*en(.88,1.12),g=m*1.13;   // el canto, gastado, es más claro
  for(const l of [1,-1]){
   const L=(f,...v)=>cara(l>0?v.map(f):v.map(f).reverse(),m);L(([a,b])=>pon(l,a,b,0),[-1,-1],[1,-1],[1,1],[-1,1]);L(([a,b])=>pon(b,l,a,1),[-1,-1],[1,-1],[1,1],[-1,1]);L(([a,b])=>pon(a,b,l,2),[-1,-1],[1,-1],[1,1],[-1,1]);
   for(const k of [1,-1]){const D=(v)=>cara(l*k>0?v:v.reverse(),g);D([pon(l,k,-1,0),pon(l,k,-1,1),pon(l,k,1,1),pon(l,k,1,0)]);D([pon(-1,l,k,1),pon(-1,l,k,2),pon(1,l,k,2),pon(1,l,k,1)]);D([pon(k,-1,l,2),pon(k,-1,l,0),pon(k,1,l,0),pon(k,1,l,2)]);
    if(fino)for(const n of [1,-1]){const v=[pon(l,k,n,0),pon(l,k,n,1),pon(l,k,n,2)];cara(l*k*n>0?v:v.reverse(),g)}}
  }
 }
 // Una pieza de revolución: perfil [[radio, alto, lo clara]…]. estria: cuánto entran las ranuras; corta(a): a qué altura se rompe por ese lado
 function torno(x,y,z,perfil,{lados=mobile?20:fino?40:24,ranuras=0,estria=0,giro=0,corta=null,tapa=true,eje=null}={}){
  const L=perfil.length,g=[];
  for(let i=0;i<L;i++){const [r,h,q=1]=perfil[i],f=[];for(let k=0;k<=lados;k++){const a=k/lados*TAU+giro,ca=ranuras&&q>0?Math.pow(Math.abs(Math.cos(a*ranuras/2)),.7):0,na=(ruido(Math.cos(a)*2.3+h*1.7+x,Math.sin(a)*2.3+h*.9+z)-.5),R=r*(1-estria*(1-ca)*(q>0?1:0))*(1-.13*Math.max(0,na-.2)),alto=corta?Math.min(h,corta(a)):h;f.push([Math.cos(a)*R,alto,Math.sin(a)*R,Math.abs(q)*(ranuras?.8+.24*ca:1)*(1+.3*na)])}g.push(f)}
  const a0=eje||((p)=>[x+p[0],y+p[1],z+p[2]]),n=(i,k)=>{const l=g[i],u=l[(k+1)%lados],w=l[(k-1+lados)%lados],s_=g[Math.min(L-1,i+1)][k],b=g[Math.max(0,i-1)][k];A_.set(u[0]-w[0],u[1]-w[1],u[2]-w[2]);B_.set(s_[0]-b[0],s_[1]-b[1],s_[2]-b[2]);const v=B_.cross(A_).normalize();if(v.x*l[k][0]+v.z*l[k][2]<0&&Math.abs(v.y)<.9)v.negate();return v.clone()};
  const gira=v=>{if(!eje)return v;const o=eje([0,0,0]),p=eje([v.x,v.y,v.z]);return v.set(p[0]-o[0],p[1]-o[1],p[2]-o[2]).normalize()};
  for(let i=0;i<L-1;i++)for(let k=0;k<lados;k++){const a=g[i][k],b=g[i][k+1],c=g[i+1][k+1],d=g[i+1][k];if(Math.abs(d[1]-a[1])+Math.abs(c[1]-b[1])+Math.abs(Math.hypot(a[0],a[2])-Math.hypot(d[0],d[2]))<.004)continue;const m=(k+1)%lados,na=gira(n(i,k)),nb=gira(n(i,m)),nc=gira(n(i+1,m)),nd=gira(n(i+1,k));for(const [p,q] of [[a,na],[d,nd],[b,nb],[b,nb],[d,nd],[c,nc]])punto(a0(p),q,p[3])}
  if(tapa){const f=g[L-1],m=f.slice(0,lados).reduce((h,p)=>h+p[1]/lados,0),o=[0,m-(corta?.05:0),0];for(let k=0;k<lados;k++)cara([a0(o),a0(f[k+1]),a0(f[k])],[.86,1.02,1.02])}
 }
 const suelo=(x,z)=>altura(x,z);
 // Columna en pie hasta «alto». entera: con su capitel plano (encima va una estrella); si no, el fuste acaba roto
 function columna(x,z,alto,entera,giro){
  const y=suelo(x,z),b=.34;bloque(x,y-.12,z,.98,.27,.98,giro,{canto:.05,roto:.012});
  const fuste=alto-b-(entera?.3:0),n=Math.max(1,Math.round(fuste/.82)),p=[],R=u=>.335-.035*u*Math.min(1,alto/3);
  torno(x,y+.13,z,[[.44,0],[.47,.045],[.465,.1],[.42,.15,.8],[.385,.17],[.4,.2],[.385,.23]],{tapa:false,giro});
  for(let i=0;i<n;i++){   // cada tambor, con su junta
   const u0=i/n,u1=(i+1)/n,h0=fuste*u0,h1=fuste*u1;p.push([R(u0)*.95,h0,.62],[R(u0),h0+.025]);if(fino&&h1-h0>.4)p.push([R((u0+u1)/2)*1.004,(h0+h1)/2]);p.push([R(u1),h1-.025],[R(u1)*.95,h1,.62])}
  const k=en(0,TAU),rota=a=>fuste-.05-.26*(1+Math.cos(a-k))*Math.min(1,fuste)*.9-.13*ruido(Math.cos(a)*2+x,Math.sin(a)*2+z);
  torno(x,y+b,z,p,{ranuras:fino?16:10,estria:fino?.11:.08,lados:mobile?20:fino?64:30,giro,corta:entera?null:rota,tapa:!entera});
  if(entera){torno(x,y+b+fuste,z,[[.31,0,.7],[.34,.02],[.33,.05],[.36,.08],[.45,.15],[.46,.17]],{tapa:false,giro});bloque(x,y+alto-.13,z,1,.13,1,giro,{canto:.025,roto:.008})}
  solidos.push({x,z,r:.44,tope:y+alto});return y
 }

 // ---- el suelo ----
 const ALTO=[3.02,1.1,2.4,.62,2.9,3.3,1.7,.9,2.42,1.4],ANG=i=>i/10*TAU+.31,CON=[3,0,8],R0=1.62,R1=5.62,MED=.19,lodo=.42;
 {const n=mobile?30:56,l=[];for(let i=0;i<n;i++)l.push(i/n*TAU);for(let i=0;i<n;i++){const a=l[i],b=l[(i+1)%n],q=(r,t,y)=>[cx+Math.cos(t)*r*(r>5?1+.03*Math.sin(t*7):1),y0+y,cz+Math.sin(t)*r*(r>5?1+.03*Math.sin(t*7):1)];cara([q(1.3,a,.004),q(1.3,b,.004),q(5.75,b,.004),q(5.75,a,.004)],lodo);cara([q(5.75,a,.004),q(5.75,b,.004),q(5.95,b,-.07),q(5.95,a,-.07)],lodo)}}
 // Una losa: el hueco entre dos radios y dos ángulos, con las esquinas algo comidas
 function losa(r0,r1,a0,a1,alto){
  const m=Math.max(1,Math.ceil((a1-a0)*r1/(fino?.4:.7))),q=en(.92,1.32),cae=[en(-.012,.012),en(-.012,.012)],ins=.02,a=Array.from({length:m+1},(_,i)=>lerp(a0,a1,i/m)),am=(a0+a1)/2,rm=(r0+r1)/2,je=[en(0,.03),en(0,.03),en(0,.03),en(0,.03)];
  const p=(r,t,i,y,k)=>{const e=i===0||i===m?je[(i?1:0)+(r>rm?2:0)]:en(0,.008),R=r+(r>rm?-1:1)*(ins*k+e*.7),t2=t+(i===0?1:i===m?-1:0)*(ins*k+e*.5)/r;return [cx+Math.cos(t2)*R,y0+y+(k?cae[0]*Math.cos(t2-am)*(R-rm)/.5+cae[1]*(t2-am)*r/.5:0),cz+Math.sin(t2)*R]};
  const dentro=a.map((t,i)=>p(r0,t,i,alto,1)),fuera=a.map((t,i)=>p(r1,t,i,alto,1)),D=a.map((t,i)=>p(r0,t,i,-.03,0)),F=a.map((t,i)=>p(r1,t,i,-.03,0)),qs=q*.62;
  for(let i=0;i<m;i++){cara([dentro[i],dentro[i+1],fuera[i+1],fuera[i]],[q,q,q*1.03,q*1.03]);cara([dentro[i],D[i],D[i+1],dentro[i+1]],qs);cara([fuera[i+1],F[i+1],F[i],fuera[i]],qs)}
  cara([fuera[0],F[0],D[0],dentro[0]],qs);cara([dentro[m],D[m],F[m],fuera[m]],qs)
 }
 const corte=CON.map(ANG).map(a=>(a%TAU+TAU)%TAU).sort((a,b)=>a-b),ANILLOS=[[1.6,2.3,.62],[2.3,3.05,.7],[3.05,3.86,.8],[3.86,4.72,.9],[4.72,5.64,1]];
 ANILLOS.forEach(([r0,r1,l],j)=>{for(let k=0;k<3;k++){const a=corte[k]+MED/((r0+r1)/2),b=(k<2?corte[k+1]:corte[0]+TAU)-MED/((r0+r1)/2),n=Math.max(1,Math.round((b-a)*(r0+r1)/2/l)),t=Array.from({length:n+1},(_,i)=>i===0?a:i===n?b:a+(b-a)*(i+en(-.16,.16))/n);for(let i=0;i<n;i++){if(az()<[0,.02,.04,.07,.15][j])continue;losa(r0+.01,r1-.01,t[i]+.01/r1,t[i+1]-.01/r1,en(.012,.03))}}});
 // Los canales: dos bordillos y, entre ellos, la ranura por la que corre la luz
 for(const i of CON){
  const a=ANG(i),c=Math.cos(a),t=Math.sin(a),q=(r,l,y)=>[cx+c*r-t*l,y0+y,cz+t*r+c*l],n=fino?5:3;
  for(const l of [1,-1])for(let k=0;k<n;k++){const r0=lerp(R0,R1,k/n)+.01,r1=lerp(R0,R1,(k+1)/n)-.01,h=en(.03,.042),u=MED*.98*l,w=.065*l,m=en(.95,1.2),L=v=>cara(l>0?v:v.reverse(),m*1.2),S=v=>cara(l>0?v:v.reverse(),m*.5);L([q(r0,u,h),q(r1,u,h),q(r1,w,h),q(r0,w,h)]);S([q(r0,w,h),q(r1,w,h),q(r1,w*.9,.006),q(r0,w*.9,.006)]);S([q(r0,u,-.02),q(r1,u,-.02),q(r1,u,h),q(r0,u,h)]);S([q(r0,u,h),q(r0,w,h),q(r0,w,-.02),q(r0,u,-.02)])}
  cara([q(R0-.2,.07,.007),q(R1+.2,.07,.007),q(R1+.2,-.07,.007),q(R0-.2,-.07,.007)],.13);
  const X=cx+c*6.3,Z=cz+t*6.3,y=suelo(X,Z)-y0,top=ALTO[i],b=.49/Math.max(Math.abs(Math.cos(.4)),.1);canales.push({x:X,z:Z,lado:[-t,c],fuera:[-c,-t],puntos:[[R0-.22,.013],[3,.013],[4.4,.013],[R1+.1,.013],[6.3-b,.02],[6.3-b,y+.17],[6.3-.4,y+.36],[6.3-.365,y+.5],...top>1?[[6.3-.355,y+top*.5],[6.3-.35,y+top-.34]]:[],[6.3-.52,y+top-.12],[6.3-.52,y+top+.005],[6.3-.2,y+top+.012]].map(([r,h])=>[cx+c*r,y0+h,cz+t*r])})
 }

 // ---- las columnas ----
 for(let i=0;i<10;i++){const a=ANG(i),x=cx+Math.cos(a)*6.3,z=cz+Math.sin(a)*6.3;if(dCamino(x,z)<1.7)continue;columna(x,z,ALTO[i],CON.includes(i)||i===4,CON.includes(i)?-a+.4:en(0,1.5))}
 // una caída y partida en tambores
 {const a=1.24,x=cx+Math.cos(a)*4.35,z=cz+Math.sin(a)*4.35,g=-.32,c=Math.cos(g),t=-Math.sin(g);let u=-1.45;
  for(const [l,d,b,v] of [[.95,0,0,.02],[.82,.1,.05,-.05],[.72,-.16,-.16,.1]]){const X=x+c*(u+l/2)-t*d,Z=z+t*(u+l/2)+c*d,G=g+b,cc=Math.cos(G),ss=-Math.sin(G),r=.33,giro=en(0,TAU);
   torno(0,0,0,[[.02,-l/2,.8],[r*.95,-l/2,.8],[r,-l/2+.03],[r*1.004,0],[r,l/2-.03],[r*.95,l/2,.8]],{ranuras:fino?16:10,estria:.1,lados:mobile?18:fino?48:26,giro,corta:u>.2?a=>l/2-.16*(1+Math.sin(a)):null,eje:p=>[X+cc*p[1]-ss*p[2],y0+r-.01+p[0],Z+ss*p[1]+cc*p[2]]});u+=l+.09+Math.abs(v)}
  solidos.push({a:[x-c*1.4,z-t*1.4],b:[x+c*1.3,z+t*1.3],r:.36,altoA:y0+.66,altoB:y0+.66})}

 // ---- la puerta, al oeste ----
 {const X=cx-7.6,Z=cz-.4,h=suelo(X,Z);
  for(const s_ of [-1,1]){const z=Z+s_*1.75,y=suelo(X,z);bloque(X,y-.14,z,1.12,.3,1.12,0,{canto:.05});for(let i=0;i<4;i++)bloque(X+en(-.02,.02),y+.16+i*.62,z+en(-.02,.02),.84,.62,.84,en(-.035,.035),{canto:.05,q:.97+.05*(i%2)});bloque(X,y+2.64,z,.94,.12,.94,0,{canto:.03});bloque(X,y+2.76,z,1.1,h+3.02-y-2.76,1.1,0,{canto:.05});solidos.push({x:X,z,r:.5,tope:y+3.4})}
  for(const [z,l,g] of [[-1.62,1.5,.01],[0,1.7,0],[1.6,1.44,-.012]])bloque(X,h+3.02-(l>1.6?.035:0),Z+z,l,.52,.86,PI/2,{canto:.045,ladeo:g});
  for(const [z,l] of [[-1.3,2.2],[.75,1.7]])bloque(X,h+3.54,Z+z,l,.15,1.06,PI/2,{canto:.04});bloque(X+.05,h+3.69,Z-1.2,1.1,.34,.62,PI/2+.05);bloque(X-.03,h+3.69,Z-.25,.6,.24,.6,PI/2-.12,{roto:.05});
  // la estrella de la clave, por los dos lados
  for(const l of [1,-1]){const o=[X+l*.475,h+3.27,Z],e=[];for(let i=0;i<16;i++){const a=i/16*TAU,r=i%2?.05:i%4?.12:.22;e.push([X+l*.438,h+3.27+Math.cos(a)*r,Z+Math.sin(a)*r*l])}for(let i=0;i<16;i++)cara([o,e[(i+1)%16],e[i]].reverse(),1.75)}
  for(const [x,z,w,g] of [[1.5,2.6,.62,.5],[-1.2,-2.9,.55,1.9]]){const u=X+x,v=Z+z;if(dCamino(u,v)>1.2)bloque(u,suelo(u,v)-.1,v,w*1.4,w*.8,w,g,{roto:.05,ladeo:.12})}}

 // ---- los muros, por fuera de las columnas: hiladas a rompejuntas que se han ido cayendo ----
 for(const [a0,a1,alto] of [[.62,1.92,3.4],[4.02,4.98,4.4],[5.72,6.42,3]]){
  const r=7.2,L=.74,H=.33,n=Math.floor((a1-a0)*r/L);let va=null;
  for(let i=0;i<n;i++){const u=(i+.5)/n,m=Math.round(alto*Math.sin(Math.min(1,u*1.25+.12)*PI*.92)*(.72+.6*ruido(i*.7+a0*9,3))),am=lerp(a0,a1,u),x=cx+Math.cos(am)*r,z=cz+Math.sin(am)*r;if(dCamino(x,z)<1.6||m<1){va=null;continue}
   for(let k=0;k<m;k++){const a=am+(k%2?.5:0)*(a1-a0)/n;if(k%2&&k===m-1&&az()<.5)continue;const X=cx+Math.cos(a)*(r+en(-.02,.02)),Z=cz+Math.sin(a)*(r+en(-.02,.02));bloque(X,suelo(x,z)-.09+k*H,Z,L*en(.9,.985),H-.012,.46,-a+PI/2+en(-.03,.03),{q:.93+.08*(k%2),roto:.016,canto:.04,ladeo:k===m-1?en(-.05,.05):0})}
   const y=suelo(x,z)-.09+m*H,l=[x,z];if(va)solidos.push({a:va.l,b:l,r:.26,altoA:va.y,altoB:y});else solidos.push({x,z,r:.3,alto:y});va={l,y}}
 }
 // lo que se cayó de ellos
 for(let i=0;i<(mobile?16:26);i++){const a=en(0,TAU),d=i<7?en(2.6,5.2):en(6.9,9),x=cx+Math.cos(a)*d,z=cz+Math.sin(a)*d,e=i<7?en(.24,.4):en(.3,.62);if(dCamino(x,z)<1.7||CON.some(i=>Math.abs(Math.sin(a-ANG(i)))*d<.6&&Math.cos(a-ANG(i))>0)||Math.hypot(x-cx-Math.cos(1.24)*4.35,z-cz-Math.sin(1.24)*4.35)<2)continue;
  const y=suelo(x,z);bloque(x,y-e*.2,z,e*en(1.2,1.7),e*.85,e,en(0,PI),{roto:e*.09,canto:e*.12,ladeo:en(-.2,.2),cabeceo:en(-.2,.2)});if(e>.36)solidos.push({x,z,r:e*.72,alto:y+e*.6})}

 const geo=new T.BufferGeometry();for(const [k,a] of [['position',P],['normal',N],['color',C]])geo.setAttribute(k,new T.Float32BufferAttribute(a,3));
 return {geo,y:y0,solidos,canales,vertices:P.length/3}
};

// El bosque inicial: tres alturas separadas por paredes de roca. Abajo, el cráter y la laguna; en medio, la niebla, el pantano, los hongos,
// las ruinas y la cascada con su cueva; arriba, cielo abierto, el mirador y la salida. El río baja del norte y cae dos veces.
// Sale del plano dibujado (1600×1240 puntos, el norte arriba): P(x,y) pasa de puntos del plano a metros.
{
 const E=.13,P=(x,y,h)=>[(x-800)*E,(y-620)*E,h??0],AGUA=[0,7,14.5];   // nivel del agua en cada altura, de abajo arriba
 // Redondea las esquinas de un camino
 const curva=l=>{const r=[l[0]];for(let i=1;i<l.length;i++){const a=l[Math.max(0,i-2)],b=l[i-1],c=l[i],d=l[Math.min(l.length-1,i+1)];for(const t of [.33,.67,1])r.push([0,1,2].map(k=>k===2?lerp(b[2],c[2],t):.5*(2*b[k]+(c[k]-a[k])*t+(2*a[k]-5*b[k]+4*c[k]-d[k])*t*t+(3*b[k]-a[k]-3*c[k]+d[k])*t*t*t)))}return r};
 // El tercer número es la altura del suelo en ese punto del camino
 const CAMINOS=[
  [P(374,1074,1.7),P(430,1118,2),P(620,1110,1.9),P(820,1118,1.7),P(925,1109,.95),P(1015,1097,.95),P(1100,1078,1.8),P(1200,1040,2.2),P(1340,930,2.7),P(1350,860,4.1),P(1330,800,5.7),P(1303,745,7.4),P(1270,700,8.6),P(1200,662,8.7),P(1110,640,8.6),P(900,640,8.4),P(752,640,7.95),P(655,640,7.95),P(520,540,8.5),P(380,480,8.6),P(200,510,8.7)],
  [P(1110,640,8.6),P(1230,580,9),P(1340,520,10.4),P(1390,420,12.9),P(1382,350,14.7),P(1360,295,16),P(1290,220,16.4),P(1120,190,16.2),P(970,185,15.45),P(886,185,15.45),P(650,200,16.2),P(430,180,16.7),P(330,172,17.1),P(180,150,16.6),P(60,122,16.2),P(-90,108,14.5)],
  [P(1303,745,7.4),P(1335,690,8.3),P(1395,640,8.7)],
  [P(520,540,8.5),P(640,470,8.6),P(745,410,8.5),P(815,350,7.8),P(848,322,7.6)],
  [P(760,1118,1.75),P(735,1062,1.2),P(725,1030,.5)]].map(curva);
 const RIOS=[   // el tercer número es la mitad del ancho
  [P(985,-320,2.2),P(945,0,2.2),P(925,130,2.2),P(935,325,2),P(945,430,2.4)],
  [P(950,440,2.2),P(860,520,2.1),P(740,600,2.1),P(676,680,2.1),P(690,775,1.9),P(695,900,2.4)],
  [P(740,945,2.2),P(820,985,2.2),P(960,1070,2.1),P(1010,1250,2.2),P(1040,1620,2.2)],
  [P(400,606,.7),P(560,642,.7),P(672,695,1)]].map((l,i)=>i?curva(l):l);
 const pared=l=>x=>{const p=x/E+800;let i=1;while(i<l.length-1&&l[i][0]<p)i++;return (lerp(l[i-1][1],l[i][1],smooth((p-l[i-1][0])/(l[i][0]-l[i-1][0])))-620)*E};
 const linea1=pared([[0,330],[180,362],[420,318],[640,356],[900,310],[1180,350],[1400,318],[1600,340]]),linea2=pared([[0,770],[220,802],[470,760],[720,806],[980,762],[1240,806],[1440,772],[1600,790]]);
 const [cx,cz]=P(330,1035),CRATER={x:+cx.toFixed(2),z:+cz.toFixed(2),r:2.5};
 const LAGUNA={x:-13,z:41,rx:21.5,rz:10.4},POZA={x:19.8,z:-23.4,rx:12.6,rz:10.4},PANTANO={x:-61,z:-2.6,rx:15,rz:8},RUINAS={x:83,z:1.5},MIRADOR={x:-61,z:-65.5},CUEVA={x:6.4,z:0};
 const HONGOS=[P(165,690),P(1215,515),P(520,440),P(930,725),P(150,450)];
 const elipse=(o,x,z)=>Math.hypot((x-o.x)/o.rx,(z-o.z)/o.rz);
 const SURCO=quebradas([[P(-60,905),P(120,955),P(300,1022)]]);   // por donde llegó arrastrando
 const X=97,Z0=-76,Z1=74;
 MAPAS['bosque-inicial']={
  id:'bosque-inicial',nombre:'Bosque inicial',LADO:230,N:200,M:mobile?512:640,semilla:mobile?-1470109392:1903293422,CAMINOS,CRATER,centro:'El cráter',vuelve:'Volver al cráter',inicio:[CRATER.x,CRATER.z],mitad:[0,0],paredes:true,AGUA,HONGOS,CUEVA,RUINAS,
  LUGARES:[
   {id:'crater',nombre:'El cráter',x:CRATER.x,z:CRATER.z,r:9},
   {id:'laguna',nombre:'La laguna',x:LAGUNA.x,z:LAGUNA.z+4,r:14},
   {id:'pantano',nombre:'El pantano',x:PANTANO.x,z:PANTANO.z,r:13},
   {id:'hongos',nombre:'Los hongos que brillan',x:HONGOS[1][0],z:HONGOS[1][1],r:7},
   {id:'cascada',nombre:'La cascada',x:POZA.x,z:POZA.z,r:15},
   {id:'cueva',nombre:'La cueva',x:CUEVA.x,z:-43,r:4.6},
   {id:'ruinas',nombre:'Las ruinas',x:RUINAS.x,z:RUINAS.z,r:9},
   {id:'mirador',nombre:'El mirador',x:MIRADOR.x,z:MIRADOR.z,r:7},
   {id:'salida',nombre:'La salida',x:-92.5,z:-64.6,r:5}],
  sol:[-.62,.6,.5],
  portada:{x:-7,z:54.2,giro:.12,alza:.06,lejos:3.4},
  rayos:[[-52,44],[-30,58],[-44,36],[14,52],[24,44],[48,40],[66,34],[-70,38],[36,60],[-40,-52],[-20,-60],[34,-58],[60,-50],[74,-60],[-8,-54],[10,-66]],
  caida:{baja:[.72,-.62,.2],cara:-.5,aqui:mobile?{x:-51.1,z:62}:{x:-46,z:58},alto:{sitio:[-40,10],ojo:[-34,-8],suelo:[-34,-8],mira:[-.35,.05,.9]},golpe:{sitio:[-72,48],ojo:[-81.2,45]}},
  // Lo que se ve muy lejos: {rumbo (grados; 0 al norte, 90 al este), lejos, ancho, alto, tipo}
  lejanias:[{tipo:'nieve',rumbo:-22,lejos:225,ancho:190,alto:96},{tipo:'nieve',rumbo:8,lejos:255,ancho:170,alto:78},{tipo:'volcan',rumbo:-68,lejos:225,ancho:150,alto:76}],
  // Cascadas: dónde cae el agua, hacia el sur; ancho y alturas
  cascadas:[{x:P(935,325)[0],z:0,ancho:4.6,de:14.5,a:7,linea:1},{x:P(692,790)[0],z:0,ancho:4.2,de:7,a:0,linea:2}],
  forma({ruido,fbm,dCamino}){
   const quiebro=x=>(ruido(x*.23+5,1.3)-.5)*2.6+(ruido(x*.8,9)-.5)*.9,c1=x=>linea1(x)+quiebro(x),c2=x=>linea2(x)+quiebro(x+300),dRio=quebradas(RIOS);
   CUEVA.z=c1(CUEVA.x)-2.4;for(const c of MAPA.cascadas)c.z=(c.linea===1?c1:c2)(c.x);
   const orilla=(x,z)=>{const d=dRio(x,z)-dRio.punto;return Math.min(d,(elipse(LAGUNA,x,z)-1)*10,(elipse(POZA,x,z)-1)*10,(elipse(PANTANO,x,z)-1)*8)};
   const zona=(x,z)=>z<c1(x)?2:z<c2(x)?1:0;
   const fuera=(x,z)=>Math.hypot(Math.max(Math.abs(x)-88,0),Math.max(z-66,0),Math.max(-z-68,0));
   const enCueva=(x,z)=>Math.hypot((x-CUEVA.x)/4.3,(z-CUEVA.z)/5.8);
   const dCrater=(x,z)=>Math.hypot(x-CRATER.x,z-CRATER.z);
   function altura(x,z){
    const l1=c1(x),l2=c2(x),n=fbm(x/30+3,z/30)-.5,m=fbm(x/8+40,z/8)-.5,alto=16.3+n*4+m*.9,medio=8.6+n*3.2+m*.8,bajo=Math.max(1,2.2+n*3.4+m*.8),L=AGUA[z<l1?2:z<l2?1:0];
    let h=z<(l1+l2)/2?lerp(alto,medio,ramp(z,l1,l1+2)):lerp(medio,bajo,ramp(z,l2,l2+2));
    const llano=(o,r0,r1,y)=>{h=lerp(h,y,1-ramp(Math.hypot(x-o.x,z-o.z),r0,r1))};
    const f=fuera(x,z);if(f>0)h+=Math.min(z<l1?lerp(9,3.5,ramp(-z,64,80)*ramp(14-x,-40,0)):22,(f/10)**2*5.5*(.7+.6*fbm(x/14,z/14,2)));
    // al noroeste el mundo se abre: el terreno cae y se ve todo lo que hay más allá
    const borde=fbm(x/7,z/7+30,2)*3;h=lerp(h,-9,Math.max(ramp(-z,69.5+borde,77+borde)*ramp(-x,16,32),ramp(-x,97.5,105)*ramp(-z,30,50)));
    llano(RUINAS,7,12,8.7);llano(MIRADOR,2.5,8,17.3);
    const dc=dCrater(x,z);
    if(dc<24){llano(CRATER,9,20,2.1);const a=ruido(Math.atan2(x-CRATER.x,z-CRATER.z)*2.2+8,3)-.5,r=dc*(1+a*.28);h+=-1.15*(1-smooth(r/9.5))+.75*Math.exp(-(((r-10.2)/2)**2));h+=dc>5.2?0:-.55*(1-smooth(dc/2.45))+.28*Math.exp(-(((dc-2.95)/.72)**2))}
    const ds=SURCO(x,z);if(ds<7&&dc>4)h+=(-1.05*(1-smooth(ds/2.8))+.6*Math.exp(-(((ds-3.7)/1.1)**2)))*ramp(dc,4,8);
    // agua: lagunas, pantano y río
    let e=elipse(LAGUNA,x,z);if(e<1.36)h=lerp(h,-.35-2*(1-ramp(e,.1,.95)),1-ramp(e,.74,1.36));
    e=elipse(POZA,x,z);if(e<1.3&&z>l1)h=lerp(h,6.65-1.8*(1-ramp(e,.1,.95)),1-ramp(e,.74,1.3));
    e=elipse(PANTANO,x,z);if(e<1.4)h=lerp(h,6.92-.5*(1-ramp(e,.2,.95))+.5*Math.max(0,fbm(x/2.6,z/2.6,2)-.5),1-ramp(e,.8,1.4));
    const d=dRio(x,z),w=dRio.punto;if(d<w+3.4)h=lerp(h,L-.35-.4*w,1-ramp(d,w*.5,w+3.2));
    const p=dCamino(x,z);if(p<4.6){const y=dCamino.punto;h=lerp(h,y,(1-ramp(p,1.5,4.5))*ramp(d,w+.5,w+1.9))}
    const q=enCueva(x,z);if(q<1.2)h=lerp(h,Math.min(h,7.6+.25*m),1-ramp(q,.84,1.12));
    return h
   }
   const zonas=(x,z)=>[1-ramp(z,c2(x)-1,c2(x)+3),ramp(z,c1(x)-1,c1(x)+3)];   // de la de en medio hacia arriba, de la de arriba hacia abajo
   return {altura,zona,c1,c2,dSurco:SURCO,dCrater,enCueva,dRio,
    nivel:(x,z)=>orilla(x,z)<4.2?AGUA[zona(x,z)]:undefined,dAgua:orilla,
    limite(p){const n=[],z0=lerp(Z0,-69,ramp(-p.x,14,24));if(p.x>X){p.x=X;n.push([1,0])}if(p.x<-X){p.x=-X;n.push([-1,0])}if(p.z>Z1){p.z=Z1;n.push([0,1])}if(p.z<z0){p.z=z0;n.push([0,-1])}return n.length?n:null},
    monte:(x,z)=>ramp(fuera(x,z),2,9),
    pelado:(x,z,n)=>Math.max(1-ramp(enCueva(x,z),.9,1.3),.55*(1-ramp(Math.hypot(x-RUINAS.x,z-RUINAS.z)+(n-.5)*6,4,8)),.4*(1-ramp(Math.hypot(x-MIRADOR.x,z-MIRADOR.z)+(n-.5)*5,2,5))),
    quema:(x,z,n)=>{const d=dCrater(x,z);if(d>70)return 0;return Math.max(.9*(1-ramp(d+(n-.5)*6,6,11)),d>3?.9*(1-ramp(SURCO(x,z)+(n-.5)*2.4,1.7,3.8)):0)},
    tinte(x,z){const [a,b]=zonas(x,z),me=a*b,ar=1-b,k=enCueva(x,z)<1.25?.42:1;return [lerp(lerp(.94,.66,me),.97,ar)*k,lerp(lerp(1,.86,me),1.02,ar)*k,lerp(lerp(.92,.98,me),.94,ar)*k]},
    // cuánto hay de niebla y cuánto de cielo abierto donde está alguien: {media, alta}
    ambiente(x,z,y){const [a,b]=zonas(x,z),sube=ramp(y,13,24);return {media:a*b*(1-sube),alta:Math.max(1-b,sube)}}}
  },
  siembra({capa,taller,tono,mezclaC,entre,hue,piedra,follaje,roca,U,robles,pinos,abedules,arbustos,helechos,troncos,rocas,sombras}){
   const {azar,ruido,fbm,altura,gradiente,solido,dCamino,dAgua,dRio,c1,c2,dCrater,dSurco,enCueva,zona,nivel}=terreno,F=1e9,blanco=new T.Color(1,1,1),lejosDe=(o,x,z,r)=>Math.hypot(x-(o.x??o[0]),z-(o.z??o[1]))>r;
   const enPared=(x,z,a=1.6,b=3.6)=>{const p=z-c1(x),q=z-c2(x);return p>-a&&p<b||q>-a&&q<b};
   const libre=(x,z,r)=>dCamino(x,z)>r+.9&&dAgua(x,z)>1.4+r*.5&&dCrater(x,z)>11.5+r*2&&dSurco(x,z)>3.6+r&&lejosDe(RUINAS,x,z,8.4+r)&&lejosDe(MIRADOR,x,z,5+r)&&!(z<-60&&x<-34&&x>-90)&&Math.hypot(x-CUEVA.x,z-CUEVA.z)>8.5&&!enPared(x,z,1.6+r,3.6)&&lejosDe({x:-7,z:58},x,z,6);

   // ---- lo que solo hay aquí ----
   // árbol arrancado: tronco tumbado a lo largo de X, con las raíces al aire en un extremo y las ramas partidas
   const arrancado=()=>{const t=taller(),c=tono(0x6b5442),q=tono(0x4a3a2e);
    t.tubo([{x:-3.6,y:.06,z:0,r:.4,col:q},{x:-3.1,y:.03,z:0,r:.36},{x:-1,y:0,z:.05,r:.3},{x:1.4,y:.04,z:-.04,r:.23},{x:3.4,y:.12,z:.06,r:.15},{x:3.62,y:.14,z:.08,r:.02,col:tono(0xb99467)}],10,c,0,2);
    for(let i=0;i<9;i++){const a=i/9*TAU+entre(-.3,.3),l=entre(.7,1.25);t.tubo([{x:-3.5,y:Math.sin(a)*.2,z:Math.cos(a)*.2,r:.15},{x:-3.75,y:Math.sin(a)*l*.6,z:Math.cos(a)*l*.6,r:.09},{x:-3.6-entre(0,.6),y:Math.sin(a+.3)*l,z:Math.cos(a+.3)*l,r:.02}],5,q)}
    for(let i=0;i<9;i++){const x=entre(-.6,3.1),a=entre(-.4,PI+.4),l=entre(.4,1.3);t.tubo([{x,y:0,z:0,r:.085},{x:x+l*.45,y:Math.sin(a)*l,z:Math.cos(a)*l,r:.03}],4,c)}
    return t.fin()};
   // puente: dos vigas, tablas y barandas de cuerda, a lo largo de X; se pisa a la altura 0
   const puenteDe=L=>{const t=taller(),v=vec(),c=tono(0x9a7a56),q=tono(0x6d5540),n=Math.round(L/.3);
    for(const s of [-1,1]){t.tubo([{x:-L/2-.3,y:-.2,z:s*.62,r:.13},{x:0,y:-.24,z:s*.6,r:.14},{x:L/2+.3,y:-.2,z:s*.62,r:.12}],7,q);
     const h=[];for(let i=0;i<=4;i++){const x=(i/4-.5)*(L-.3);t.tubo([{x,y:-.45,z:s*.98,r:.065},{x:x+.02,y:.62,z:s*1.02,r:.055},{x:x+.02,y:.64,z:s*1.02,r:.01,col:tono(0xb99467)}],6,q);h.push(x)}
     for(let i=0;i<4;i++)t.tubo([0,.25,.5,.75,1].map(u=>({x:lerp(h[i],h[i+1],u),y:.56-.16*4*u*(1-u),z:s*1.02,r:.022})),4,tono(0xb39a6e),0,.4)}
    for(let i=0;i<n;i++){   // cada tabla es una caja algo torcida
     const x=(i+.5)/n*L-L/2,a=entre(-.03,.03),w=.13*entre(.88,1.02),l=1*entre(.95,1.04),y=entre(-.025,0),d=entre(-.02,.02),col=mezclaC(q,c,.35+.65*azar()),X_=vec(Math.cos(a)*w,0,Math.sin(a)*w),Z_=vec(-Math.sin(a)*l,d,Math.cos(a)*l);
     t.carta(v.set(x,y,0),X_,Z_,vec(0,1,0),'corteza',col,0);t.carta(v.set(x,y-.035,0).add(X_),vec(0,.035,0),Z_,vec(1,0,0),'corteza',col.clone().multiplyScalar(.6),0);t.carta(v.set(x,y-.035,0).sub(X_),vec(0,.035,0),Z_,vec(-1,0,0),'corteza',col.clone().multiplyScalar(.6),0);
     for(const s of [-1,1])t.carta(v.set(x,y-.035,0).addScaledVector(Z_,s),X_,vec(0,.035,0),vec(0,0,s),'corteza',col.clone().multiplyScalar(.7),0)}
    return t.fin()};
   const junco=()=>{const t=taller(),v=vec();for(let i=0;i<13;i++){const a=azar()*TAU,r=entre(.02,.2),l=entre(.5,1.15),g=azar()*TAU,q=entre(.05,.2),k=.011;
     for(let j=0;j<3;j++){const u0=j/3,u1=(j+1)/3,x=Math.cos(a)*r,z=Math.sin(a)*r,o=u=>vec(x+Math.cos(g)*q*u*u,l*u,z+Math.sin(g)*q*u*u),p0=o(u0),p1=o(u1),w=k*(1-u0*.75);t.carta(v.copy(p0).add(p1).multiplyScalar(.5),vec(-Math.sin(g)*w,0,Math.cos(g)*w),p1.sub(p0).multiplyScalar(.5),vec(.2,.9,.2),'corteza',mezclaC(tono(0x4e6b2f),tono(0xa9b45e),u1),.6*u1)}
     if(i%4===0){const x=Math.cos(a)*r+Math.cos(g)*q,z=Math.sin(a)*r+Math.sin(g)*q;t.tubo([{x,y:l-.02,z,r:.004},{x,y:l+.01,z,r:.02},{x,y:l+.14,z,r:.02},{x,y:l+.17,z,r:.003}],5,tono(0x6b4527))}}
    return t.fin()};
   // piezas de piedra labrada: columna de un metro de alto y sillar
   const labra=(g,f)=>{const n=g.toNonIndexed(),p=n.attributes.position,col=[];for(let i=0;i<p.count;i++){const q=f(p.getX(i),p.getY(i),p.getZ(i));p.setXYZ(i,q[0],q[1],q[2]);col.push(.47*q[3],.47*q[3],.44*q[3])}n.deleteAttribute('uv');n.computeVertexNormals();n.setAttribute('color',new T.Float32BufferAttribute(col,3));return n};
   const columna=s=>labra(new T.CylinderGeometry(.36,.4,1,18,7),(x,y,z)=>{const a=Math.atan2(z,x),r=Math.hypot(x,z),ca=1-.05*Math.max(0,Math.cos(a*9)),g=(ruido(a*2+s,y*4+9)-.5),k=r<.01?0:ca*(1-.16*Math.max(0,g-.12))*(y<-.42?1.22:1);return [x*k,y+(y>.45?-.22*Math.max(0,Math.cos(a+s))-.1*ruido(x*5+s,z*5):0)+.5,z*k,.9+.35*g]});
   const sillar=labra(new T.BoxGeometry(1,.5,.62,5,3,4),(x,y,z)=>{const e=Math.max(Math.abs(x)/.5,0)**8*.03+Math.abs(z/.31)**8*.02,g=ruido(x*4+3,z*4+y*5)-.5;return [x*(1-e*.6)+g*.03,y*(1-e*1.4)+g*.035,z*(1-e)+g*.03,.95+.4*g]});
   const SETA=new T.MeshLambertMaterial({vertexColors:true});SETA.onBeforeCompile=s=>{Object.assign(s.uniforms,{hora:U.hora});s.vertexShader='varying float vF;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvF=instanceMatrix[3].x+instanceMatrix[3].z;');s.fragmentShader='uniform float hora;varying float vF;\n'+s.fragmentShader.replace('#include <opaque_fragment>','outgoingLight+=vColor.rgb*smoothstep(.55,.95,vColor.b)*(1.05+.25*sin(hora*1.1+vF*2.3));\n#include <opaque_fragment>')};
   const seta=(()=>{const LS=mobile?14:26;const p=[],n=[],c=[],ix=[],anillo=(r,y,nr,ny,col)=>{const k=p.length/3;for(let i=0;i<=LS;i++){const a=i/LS*TAU;p.push(Math.cos(a)*r,y,Math.sin(a)*r);n.push(Math.cos(a)*nr,ny,Math.sin(a)*nr);c.push(...col)}if(k)for(let i=0;i<LS;i++){const a=k-LS-1+i,b=k+i;ix.push(a,b,a+1,a+1,b,b+1)}};
    for(const [r,y,col] of [[.12,-.05,[.3,.36,.4]],[.075,.2,[.36,.46,.5]],[.06,.62,[.3,.62,.72]]])anillo(r,y,1,.1,col);
    for(const [r,y,nr,ny,col] of [[.07,.62,0,-1,[.3,.85,1]],[.4,.56,.3,-1,[.22,.75,1]],[.44,.6,1,0,[.35,.95,1]],[.4,.72,.8,.5,[.16,.5,.74]],[.27,.86,.5,.85,[.12,.42,.68]],[.1,.94,.2,1,[.14,.46,.72]],[.002,.95,0,1,[.16,.5,.75]]])anillo(r,y,nr,ny,col);
    const g=new T.BufferGeometry();for(const [k,a] of [['position',p],['normal',n],['color',c]])g.setAttribute(k,new T.Float32BufferAttribute(a,3));g.setIndex(ix);return g})();

   const tumbados=capa(arrancado(),null,follaje,{corte:F}),juncos=capa(junco(),null,follaje,{corte:mobile?26:46,sombra:false}),penas=[1,2].map(i=>capa(piedra(3,i*5.7+40,1,.8,.9,9),null,roca,{corte:F})),columnas=[1,2].map(i=>capa(columna(i*4.4),null,roca,{corte:F})),sillares=capa(sillar,null,roca,{corte:F}),setas=capa(seta,null,SETA,{corte:F,sombra:false});

   // ---- árboles: abajo, de todo; en la niebla, pinos altos y sombríos; arriba, claros y copas al sol ----
   const FRIO=new T.Color(.66,.88,.96);
   for(let gx=-112;gx<112;gx+=4.7)for(let gz=-110;gz<110;gz+=4.7){
    const x=gx+azar()*4,z=gz+azar()*4,d=fbm(x/22+9,z/22,2),q=azar(),k=zona(x,z),borde=Math.max(Math.abs(x)-86,z-64,-z-66);
    if(!libre(x,z,.9)||q>(borde>0?.95:lerp([.42,.3,.12][k],[.98,.95,.8][k],ramp(d,.3,.6))))continue;
    const h=altura(x,z),g=gradiente(x,z),m=Math.hypot(g.x,g.z);if(h<.5||m>(borde>4?3:1.05))continue;
    const mezcla=fbm(x/30+60,z/30+8,2)+[0,.17,-.05][k]+(azar()-.5)*.2;let tipo,esc;
    if(mezcla>.55){tipo=pinos[azar()*2|0];esc=entre(.78,1.32)*(k===1?1.14:1)}else if(mezcla<.38){tipo=abedules[azar()*2|0];esc=entre(.85,1.25)}else{tipo=robles[azar()*3|0];esc=entre(.82,1.4)}
    const c=hue(.8,1.12);if(k===1)c.multiply(FRIO);else if(k===2)c.multiplyScalar(1.08);
    tipo.pon(x,h-.05,z,azar()*TAU,esc,c,entre(-.04,.04),entre(-.04,.04),esc*entre(.92,1.12));
    if(borde<14)solido({x,z,r:.36*esc,tope:h+(pinos.includes(tipo)?9.5:abedules.includes(tipo)?6.5:4.6)*esc});
    sombras.push({x:x-.35,z:z-.3,r:(pinos.includes(tipo)?2.7:3.5)*esc,f:.5})
   }
   for(let i=0;i<(mobile?330:620);i++){const x=entre(-94,94),z=entre(-74,72);if(!libre(x,z,.2)||fbm(x/9,z/9+30,2)<.47)continue;const e=entre(.65,1.35),c=hue(.8,1.15);if(zona(x,z)===1)c.multiply(FRIO);arbustos.pon(x,altura(x,z)-.06,z,azar()*TAU,e,c);sombras.push({x,z,r:1.2*e,f:.42})}
   for(let i=0;i<(mobile?1300:2700);i++){const x=entre(-94,94),z=entre(-74,72),k=zona(x,z);if(dCamino(x,z)<1.1||dAgua(x,z)<.7||dCrater(x,z)<10||dSurco(x,z)<3||enCueva(x,z)<1.4||enPared(x,z,.4,2.8)||fbm(x/7+80,z/7,2)<[.5,.42,.6][k])continue;const g=gradiente(x,z),c=hue(.8,1.1);if(k===1)c.multiply(FRIO);helechos.pon(x,altura(x,z)-.03,z,azar()*TAU,entre(.6,1.35)*(k===1?1.15:1),c,clamp(g.z,-.7,.7)*.7,clamp(-g.x,-.7,.7)*.7)}

   // ---- piedra: sueltas, y peñas grandes al pie y en el filo de las paredes ----
   function unaRoca(x,z,e,hunde=.12){const h=altura(x,z);rocas[azar()*3|0].pon(x,h-hunde*e,z,azar()*TAU,e,new T.Color().setScalar(entre(.85,1.15)));sombras.push({x,z,r:1.5*e,f:.4});if(e>.3)solido({x,z,r:.82*e,alto:h-hunde*e+.6*e})}
   for(let i=0;i<520;i++){
    const x=entre(-94,94),z=entre(-74,72),g=gradiente(x,z),m=Math.hypot(g.x,g.z),w=dAgua(x,z);
    if(dCamino(x,z)<1.8||dCrater(x,z)<5||enCueva(x,z)<1.6||w<-.6||!(w<1.2||m>.6&&!enPared(x,z)||azar()<.2))continue;
    unaRoca(x,z,entre(.2,.55)+(azar()<.22?entre(.5,1.2):0),entre(.05,.3))
   }
   function pena(x,y,z,e,ey=e,choca=true,giro=azar()*TAU){penas[azar()*2|0].pon(x,y,z,giro,e,new T.Color().setScalar(entre(.82,1.08)),entre(-.15,.15),entre(-.15,.15),ey);if(choca)solido({x,z,r:.84*e,tope:y+.72*ey})}
   for(const c of [c1,c2])for(let x=-96;x<96;x+=entre(2.6,5.2)){
    const l=c(x),e=entre(1,2.5),f=Math.max(0,entre(-.9,.7)),z=l+2.2*(1-f)-.62*e*Math.min(1,f*2.5);   // cuanto más arriba, más metida en la pared
    if(dCamino(x,z)<4.2+e||dRio(x,z)<4+e||Math.hypot(x-CUEVA.x,z-CUEVA.z)<9.5+e)continue;
    const y0=altura(x,l+3.4);pena(x,y0+f*(altura(x,l-.6)-y0),z,e,e*entre(.9,1.7));if(azar()<.45){const u=x+entre(-1.5,1.5),q=entre(.5,1.1),v=l+entre(3.2,5);if(dCamino(u,v)>2.4+q&&dAgua(u,v)>q)unaRoca(u,v,q)}
   }
   // la cueva: el hueco está en el terreno; estas peñas son su techo y su boca
   {const {x,z}=CUEVA;
    for(const [dx,dz,e,y,ey] of [[-.4,-3.6,6.1,14.4,2.7],[.5,.6,6.1,14.3,2.8],[-2.9,-1.2,4.4,14.5,2.3],[3,-1.5,4.4,14.5,2.3]])pena(x+dx,y,z+dz,e,ey,false,dx);
    for(const [dx,dz,e,y,ey] of [[-1.9,3.6,2.5,13.6,2.2],[1.4,3.9,2.7,13.7,2],[-5.3,4.5,2.1,8.6,3.2],[4.9,4.4,1.8,8.6,3.2],[-4.7,3.9,1.8,11.6,2],[4.6,3.7,1.9,11.8,2]])pena(x+dx,y,z+dz,e,ey,false);
    solido({x:x-5.3,z:z+4.5,r:1.8,tope:11});solido({x:x+4.9,z:z+4.4,r:1.5,tope:11});
    for(const dz of [-3,1.6])solido({x,z:z+dz,r:5.2,alto:16.4,bajo:11.4})}
   for(const [dx,dz,e] of [[-3.4,-3.6,1.5],[-.6,-4.3,1.1],[3.2,-3.7,1.7],[5.6,-2.6,.8],[-6.2,-2.4,.9]])unaRoca(MIRADOR.x+dx,MIRADOR.z+dz,e,.16);
   unaRoca(...P(1125,930),2.1,.2);unaRoca(...P(1142,944),1,.2);

   // ---- el cráter: árboles arrancados a los lados del surco y tirados hacia fuera ----
   for(const [x,z,giro] of [[...P(40,850),-.5],[...P(95,880),-.32],[...P(165,905),-1],[...P(105,1008),-.75],[...P(190,1045),-.42],[...P(415,930),.75],[...P(300,925),1.45],[...P(440,1010),.12],[...P(230,1130),-2.3]]){
    const c=Math.cos(giro)*3.4,s=-Math.sin(giro)*3.4,r=.36,ha=altura(x-c,z-s)+r*.6,hb=altura(x+c,z+s)+r*.35;if(dCamino(x,z)<4)continue;
    tumbados.pon(x,(ha+hb)/2,z,giro,1,blanco,0,Math.atan2(hb-ha,6.8));solido({a:[x-c,z-s],b:[x+c,z+s],r:.33,altoA:ha+.34,altoB:hb+.2});sombras.push({x,z,r:2.4,f:.25})
   }
   for(let i=0;i<46;i++){const a=azar()*TAU,d=entre(4.5,14),x=CRATER.x+Math.cos(a)*d,z=CRATER.z+Math.sin(a)*d;if(dCamino(x,z)<1.6)continue;unaRoca(x,z,entre(.12,.42)*(azar()<.2?2:1),entre(.05,.35))}
   for(const [x,z,g] of [[-34,60,.5],[30,38,1.9],[56,56,2.4],[-48,14,.9],[-20,-14,2.8],[42,4,.7],[62,-4,2.2],[-30,-46,1.3],[44,-52,.4]]){if(dCamino(x,z)<2.6)continue;const c=Math.cos(g)*2.1,s=-Math.sin(g)*2.1,ha=altura(x-c,z-s)+.19,hb=altura(x+c,z+s)+.19;troncos.pon(x,(ha+hb)/2,z,g,1,blanco,0,Math.atan2(hb-ha,4.2));solido({a:[x-c,z-s],b:[x+c,z+s],r:.31,altoA:ha+.32,altoB:hb+.32});sombras.push({x,z,r:1.8,f:.25})}

   // ---- puentes ----
   for(const [px,py,giro,L,y] of [[969,1103,.135,11,.95],[704,640,0,12,7.95],[928,185,0,10.4,15.45]]){
    const [x,z]=P(px,py),c=Math.cos(giro)*L/2,s=-Math.sin(giro)*L/2;capa(puenteDe(L),null,follaje,{corte:F}).pon(x,y,z,giro,1,blanco);solido({a:[x-c,z-s],b:[x+c,z+s],r:.98,altoA:y,altoB:y})
   }
   // ---- juncos en las orillas; el pantano, lleno ----
   for(let i=0;i<(mobile?500:1100);i++){const p=i%2,x=p?PANTANO.x+entre(-18,18):entre(-94,94),z=p?PANTANO.z+entre(-11,11):entre(-74,72),w=dAgua(x,z);if(w<-3.4||w>1.1||dCamino(x,z)<1.6||terreno.hondo(x,z)>.5||fbm(x/4+20,z/4,2)<(p?.4:.5))continue;const c=hue(.85,1.1);if(zona(x,z)===1)c.multiply(FRIO);juncos.pon(x,altura(x,z)-.03,z,azar()*TAU,entre(.7,1.25),c)}
   for(const [dx,dz,g] of [[-9,2.5,.4],[7.5,-2,2]]){const x=PANTANO.x+dx,z=PANTANO.z+dz,h=altura(x,z);tumbados.pon(x,h+.1,z,g,.85,new T.Color(.6,.7,.7));const c=Math.cos(g)*2.9,s=-Math.sin(g)*2.9;solido({a:[x-c,z-s],b:[x+c,z+s],r:.3,altoA:h+.4,altoB:h+.34})}

   // ---- hongos que brillan ----
   const luces=[];MAPA.luces=luces;
   const hongo=(x,z,e)=>{if(dCamino(x,z)<.9+e*.4||dAgua(x,z)<.4)return;const y=altura(x,z);setas.pon(x,y-.03,z,azar()*TAU,e,new T.Color(entre(.85,1.1),entre(.9,1.1),1),entre(-.16,.16),entre(-.16,.16),e*entre(.85,1.25));luces.push([x,y+.6*e,z,e]);if(e>.55)solido({x,z,r:.13*e+.05,tope:y+e})};
   for(const [x,z] of HONGOS)for(let i=0;i<26;i++){const a=azar()*TAU,d=5.6*Math.sqrt(azar()),g=azar();hongo(x+Math.cos(a)*d,z+Math.sin(a)*d,g<.12?entre(1.1,1.9):g<.4?entre(.5,.9):entre(.16,.4))}
   for(const [dx,dz,e] of [[-3.3,-1.6,.7],[-3,-.9,.35],[2.9,-2.6,.55],[3.2,-1.9,.25],[-1.2,-4.6,.45],[.4,-4.9,.8],[1,-4.5,.3],[-3.4,1.4,.3]]){const x=CUEVA.x+dx*.88,z=CUEVA.z+dz*.88,y=altura(x,z);setas.pon(x,y-.03,z,azar()*TAU,e,blanco,entre(-.1,.1),entre(-.1,.1));luces.push([x,y+.6*e,z,e*1.5])}
   for(let i=0;i<60;i++){const x=entre(-94,94),z=entre(-36,18);if(zona(x,z)!==1||!libre(x,z,.2)||fbm(x/6,z/6+70,2)<.55)continue;hongo(x,z,entre(.15,.5))}

   // ---- ruinas: un círculo de columnas rotas y la entrada, al oeste ----
   {const {x:rx,z:rz}=RUINAS;
    for(let i=0;i<10;i++){const a=i/10*TAU+.31,x=rx+Math.cos(a)*6.3,z=rz+Math.sin(a)*6.3,al=[3.2,1.1,2.4,.7,2.9,3.3,1.7,.9,2.6,1.4][i],e=entre(1,1.12);if(dCamino(x,z)<1.7)continue;const h=altura(x,z);columnas[i%2].pon(x,h-.12,z,azar()*TAU,e,blanco,entre(-.05,.05),entre(-.05,.05),al);solido({x,z,r:.44*e,tope:h+al});sombras.push({x,z,r:1.3,f:.45})}
    for(const s of [-1,1]){const x=rx-7.6,z=rz-.4+s*1.75,h=altura(x,z);columnas[0].pon(x,h-.1,z,s,1.05,blanco,0,0,2.9);sillares.pon(x,h+.1,z,PI/2,1.25,blanco,0,0,.7);solido({x,z,r:.5,tope:h+3.4});sombras.push({x,z,r:1.4,f:.45})}
    {const h=altura(rx-7.6,rz);for(const s of [-1,0,1])sillares.pon(rx-7.6,h+3.02,rz-.4+s*1.52,PI/2,1.55,blanco,0,s*.012,1)}
    {const a=2.2,x=rx+Math.cos(a)*3.6,z=rz+Math.sin(a)*3.6,h=altura(x,z),g=.7,L=2.7,c=Math.cos(g)*L/2,s=-Math.sin(g)*L/2;columnas[1].pon(x+c,h+.34,z+s,g,1,blanco,0,PI/2,L);solido({a:[x-c,z-s],b:[x+c,z+s],r:.4,altoA:h+.7,altoB:h+.7});sombras.push({x,z,r:1.6,f:.4})}
    for(let i=0;i<30;i++){const a=azar()*TAU,d=entre(1.2,9),x=rx+Math.cos(a)*d,z=rz+Math.sin(a)*d,e=entre(.55,1.15),suelo_=i<20;if(dCamino(x,z)<(suelo_?0:1.8))continue;const h=altura(x,z);
     sillares.pon(x,h+(suelo_?-.05:.12*e),z,azar()*TAU,e,new T.Color().setScalar(entre(.85,1.1)),suelo_?0:entre(-.35,.35),suelo_?0:entre(-.35,.35),suelo_?.3:e);if(!suelo_&&e>.7)solido({x,z,r:.42*e,alto:h+.38*e})}}
   terreno.pinta(sombras)
  }
 }
}

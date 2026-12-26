// Lo que se ve de los ataques (VFXManager): partículas, chorros, esferas y estelas. Cada elemento tiene sus formas y su manera de moverse, no solo
// su color. Todo sale de reservas de tamaño fijo: en una pelea no se crea ni se destruye nada. Las medidas van en metros del mapa.
// Coste: una llamada de dibujo para todas las partículas, una por chorro, una por barrera o campo y una por estela.
const EFECTOS=(()=>{
 const V=COMBATE.V,grupo=new T.Group();grupo.visible=false;bosque.grupo.add(grupo);
 const TOPE=mobile?460:1150,CALMA=matchMedia('(prefers-reduced-motion:reduce)').matches;
 const JUSTO=mobile||LIGERO,FORMA={brillo:0,llama:1,humo:2,gota:3,espuma:4,chispa:5,cristal:6,piedra:7,sombra:8,estrella:9,anillo:10,rayito:11,golpe:12,orbe:13,hoja:14,orbeNegro:15,luna:16,onda:17,burbuja:18,tajo:19,viento:20,garra:21,estrella5:22,nebulosa:23};
 // El ruido de humos, llamas y suelo sale de una textura pequeña que se repite: el mismo dibujo que calculándolo, pero con una lectura en vez de cuatro
 // cuentas por punto y por capa. En una tarjeta sencilla, unas llamas cerca de la cámara costaban más que el bosque entero
 const RT=64,ruidoT={value:(()=>{const d=new Uint8Array(RT*RT);let s=7919;for(let i=0;i<d.length;i++){s=Math.imul(s^s>>>15,2246822519)+i*374761393|0;d[i]=(s^s>>>13)>>>5&255}const t=new T.DataTexture(d,RT,RT,T.RedFormat);t.unpackAlignment=1;t.magFilter=t.minFilter=T.LinearFilter;t.wrapS=t.wrapT=T.RepeatWrapping;t.needsUpdate=true;return t})()};
 const RUIDO=`uniform sampler2D ruidoT;
float az(vec2 p){p=fract(p*vec2(123.34,345.45));p+=dot(p,p+34.345);return fract(p.x*p.y);}
float ru(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return texture2D(ruidoT,(i+f+.5)*${(1/RT).toFixed(6)}).r;}
float fb(vec2 p){float a=0.,k=.5;for(int i=0;i<${mobile||LIGERO?2:3};i++){a+=k*ru(p);p=p*2.03+7.1;k*=.5;}return a*${mobile||LIGERO?1.33:1.14};}
`;
 // El color sale ya multiplicado por su opacidad: así una misma llamada dibuja cosas que brillan (se suman) y cosas que tapan
 const MEZCLA={transparent:true,depthWrite:false,blending:T.CustomBlending,blendSrc:T.OneFactor,blendDst:T.OneMinusSrcAlphaFactor,blendEquation:T.AddEquation,fog:false};
 const FIN=`gl_FragColor=vec4(c*a,a);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n gl_FragColor.a=a*(1.-adit);`;

 // ---- partículas ----
 const geo=new T.InstancedBufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute([-1,-1,0,1,-1,0,1,1,0,-1,1,0],3));geo.setIndex([0,1,2,0,2,3]);
 const atr={};for(const n of ['sitio','eje','tinte','claro','forma']){const a=atr[n]=new T.InstancedBufferAttribute(new Float32Array(TOPE*4),4);a.setUsage(T.DynamicDrawUsage);geo.setAttribute(n,a)}geo.instanceCount=0;
 const mat=new T.ShaderMaterial({...MEZCLA,uniforms:{ruidoT,hora:{value:0}},vertexShader:`attribute vec4 sitio,eje,tinte,claro,forma;varying vec2 q;varying vec4 vT,vC,vF;
void main(){q=position.xy;vT=tinte;vC=claro;vF=forma;vec4 m;float g=forma.w,co=cos(g),se=sin(g);
 if(eje.w<0.){vec3 n=normalize(eje.xyz),u=normalize(cross(n,abs(n.y)>.9?vec3(1.,0.,0.):vec3(0.,1.,0.))),w=cross(n,u);vec2 r=vec2(q.x*co-q.y*se,q.x*se+q.y*co)*sitio.w;m=viewMatrix*modelMatrix*vec4(sitio.xyz+u*r.x+w*r.y,1.);}
 else{m=modelViewMatrix*vec4(sitio.xyz,1.);
  if(eje.w>0.){vec2 d=(modelViewMatrix*vec4(eje.xyz,0.)).xy;float l=length(d);d=l>1e-4?d/l:vec2(0.,1.);m.xy+=d*q.x*(sitio.w+eje.w*l)+vec2(-d.y,d.x)*q.y*sitio.w;}
  else m.xy+=vec2(q.x*co-q.y*se,q.x*se+q.y*co)*min(sitio.w,max(.05,-m.z)*${mobile||LIGERO?'.42':'.7'}*(forma.x==2.||forma.x==4.||forma.x==8.?${JUSTO?'.5':'.62'}:1.));}
 gl_Position=projectionMatrix*m;
 float cer=forma.x==2.||forma.x==4.?smoothstep(.7,${JUSTO?'3.2':'2.4'},-m.z):smoothstep(.35,1.7,-m.z);vT.a*=cer;if(cer*tinte.a<.004){gl_Position=vec4(0.,0.,2.,1.);return;}if(eje.w>=0.){vec4 k=projectionMatrix*vec4(m.xy,min(m.z+min(sitio.w*.85,1.3),-.12),1.);gl_Position.z=k.z/k.w*gl_Position.w;}}`,   // se tapa como si estuviera un poco más cerca: así el humo no se corta en línea recta contra el suelo
 fragmentShader:`varying vec2 q;varying vec4 vT,vC,vF;uniform float hora;\n${RUIDO}
void main(){int f=int(vF.x+.5);float t=vF.y,s=vF.z,r=length(q),a=0.,adit=vC.a;vec3 c=vT.rgb,K=vC.rgb;
 if(f==0){a=pow(max(0.,1.-r),2.2);c=mix(c,K,a);}
 else if(f==1){float n=fb(vec2(q.x*1.7+s*9.,q.y*1.3-hora*2.6+s*5.)),v=1.-length(q*vec2(1.12+.3*q.y,.92))+(n-.5)*1.05,k=v-t*.62;a=smoothstep(.02,.24,k)*(1.-t*t);c=mix(c*vec3(.75,.32,.2),c,smoothstep(.02,.3,k));c=mix(c,K,smoothstep(.36,.75,k));c*=1.15+.8*smoothstep(.5,.9,k);}
 else if(f==2){float n=fb(q*1.5+s*11.+vec2(0.,-hora*.3));a=smoothstep(.05,.75,1.-r+(n-.5)*.85)*(1.-t)*min(1.,t*9.+.25);c*=.62+.55*n+.22*q.y;}
 else if(f==3){a=smoothstep(1.,.72,r);c=mix(c*.75,K,smoothstep(.35,.95,r)*.7+.75*smoothstep(.45,.1,length(q-vec2(.25,.3))));a*=.86;}
 else if(f==4){float n=fb(q*3.2+s*13.);a=smoothstep(.28,.62,1.-r+(n-.5)*1.1)*(1.-t);c=mix(c,K,.55+.45*n);a*=.82;}
 else if(f==5){float y=1.-abs(q.y),x=1.-abs(q.x);a=y*y*x;c=mix(c,K,smoothstep(.45,1.,y));}
 else if(f==6){float d=abs(q.x)*.92+abs(q.y)*2.3;a=smoothstep(1.,.93,d);float g=step(0.,q.y)*.5+step(q.x*.4,q.y)*.32;c=mix(c,K,g+.35*smoothstep(.62,.95,d));a*=.9;}
 else if(f==7){float an=atan(q.y,q.x),k=floor(an*1.12+s*6.),R=.62+.34*az(vec2(k,s*7.));a=smoothstep(R,R-.07,r);c*=.5+.42*az(vec2(k,s*3.+1.))+.36*q.y;}
 else if(f==8){float n=fb(q*2.+vec2(s*7.,-hora*1.4)),v=1.-r+(n-.5)*1.15-t*.5;a=smoothstep(.06,.34,v);float bo=1.-smoothstep(.12,.5,v);c=mix(vec3(.018,.004,.045),c*1.5,bo);a*=(1.-t*t);}
 else if(f==9){float d=sqrt(abs(q.x))+sqrt(abs(q.y));a=smoothstep(1.,.62,d)+.55*pow(max(0.,1.-r),3.);c=mix(c,K,smoothstep(.95,.55,d));a=min(a,1.);}
 else if(f==10){float w=mix(.2,.035,t);a=smoothstep(w,0.,abs(r-.86))+.16*smoothstep(.86,.3,.86-r)*step(r,.86)*r;a*=.8+.4*ru(vec2(atan(q.y,q.x)*4.,s*9.));c=mix(c,K,smoothstep(w*.7,0.,abs(r-.86)));a=min(a,1.)*(1.-t);}
 else if(f==11){float k=floor(hora*22.)+s*40.,y=(ru(vec2(q.x*2.6+k*3.1,k))-.5)*1.25*(1.-q.x*q.x)+(ru(vec2(q.x*8.+k,k*2.))-.5)*.35,d=abs(q.y-y);a=(smoothstep(.09,.0,d)+.34*smoothstep(.5,0.,d))*(1.-abs(q.x));c=mix(c,K,smoothstep(.14,0.,d));}
 else if(f==12){float an=(atan(q.y,q.x)/6.2832+.5)*13.,k=floor(an),u=abs(fract(an)-.5)*2.,R=mix(.42,1.,az(vec2(k,s*5.)))*(.55+.6*t),l=R*(1.-u*.82);a=smoothstep(l,l-.09,r);a*=smoothstep(t*1.1-.25,t*1.1+.05,r+.06);c=mix(K,c,smoothstep(.25,.8,r));}
 else if(f==13){float R=r*1.55,z=sqrt(max(0.,1.-R*R));vec2 u=q*1.55/(z+.55);float n=fb(u*1.5+vec2(hora*1.7+s*8.,-hora*1.1)),b=smoothstep(1.,.93,R);vec3 d=mix(c*.75,K,clamp(z*z*.9+(n-.5)*1.5,0.,1.));float h=pow(max(0.,1.-r),1.6)*(1.-b);c=mix(c,d*1.25,b);a=b*.96+h*.8;adit=mix(1.,adit*.5,b);}
 else if(f==14){float d=abs(q.y)-(1.-q.x*q.x)*.42;a=smoothstep(.02,-.06,d);c*=.7+.5*step(0.,q.y)-.3*smoothstep(.05,.0,abs(q.y));}
 else if(f==15){float R=r*1.5,z=sqrt(max(0.,1.-R*R));vec2 u=q*1.5/(z+.5);float an=atan(u.y,u.x)+hora*4.-length(u)*2.4,n=fb(vec2(an*1.3,length(u)*2.-hora*1.8)+s*5.),b=smoothstep(1.,.92,R);vec3 d=mix(vec3(.012,.0,.03),c,smoothstep(.5,.82,n)*.9+pow(1.-z,2.2));float h=smoothstep(1.,.66,r)*(1.-b)*(.45+.7*n);c=mix(c*1.3,d,b);a=b*.97+h*.85;adit=mix(.75,.08,b);}
 else if(f==16){float R=r*1.5,z=sqrt(max(0.,1.-R*R)),b=smoothstep(1.,.94,R),m=smoothstep(.62,1.02,length(q*1.5-vec2(.34,.2)));c=mix(c,mix(c*.9,K*1.25,m),b);a=b*.96+pow(max(0.,1.-r),1.5)*(1.-b)*.85;adit=mix(1.,.35,b);}
 else if(f==17){float w=.5+.5*sin(r*17.-hora*13.+s*6.);a=smoothstep(1.,.75,r)*(w*w*.75+.12)*(1.-t);c=mix(c,K,w*w*.6);}
 else if(f==18){a=smoothstep(1.,.93,r)*(.16+.8*pow(r,5.));float l=smoothstep(.3,.12,length(q-vec2(-.38,.42)));c=mix(c,K,max(l,pow(r,6.)*.6));a=max(a,l*.9);}
 else if(f==19){float an=atan(q.y,q.x)/3.1416,k=(an+1.)*.5,R=.82,g=.2*smoothstep(0.,.75,k)*(1.-t*.6),d=abs(r-R+g*.35);a=smoothstep(g,g*.2,d)*smoothstep(0.,.55,k)*smoothstep(1.,.9,k)*(1.-t)*step(r,1.);a*=.75+.4*ru(vec2(r*30.,k*3.+s));c=mix(c,K,smoothstep(g*.6,0.,d)*k);}
 else if(f==20){float d=abs(q.y+.45*(q.x*q.x-.4)+.12*sin(q.x*5.+s*9.));a=smoothstep(.13,0.,d)*(1.-q.x*q.x)*(1.-t)*.75;c=mix(c,K,.6);}
 else if(f==21){float y=q.y+.3*(q.x*q.x-.35),b=0.,h=0.;for(int i=-1;i<2;i++){float o=float(i),l=1.-.16*abs(o),x=q.x/l,w=.115*max(0.,1.-x*x)*(1.1-.2*abs(o)),d=abs(y-o*.37-.07*o*q.x);b=max(b,smoothstep(w,w*.3,d)*step(.004,w));h=max(h,smoothstep(w*3.2+.01,0.,d)*.42);}
  float ca=-1.25+t*7.;a=max(b,h)*smoothstep(ca,ca-.5,q.x)*(1.-smoothstep(.3,1.,t+.22*(1.-q.x)*.5));c=mix(c,K,smoothstep(.35,1.,b));}
 else if(f==22){float g=atan(q.x,q.y),m=mod(g+.62832,1.256637)-.62832,sg=sign(m);m=abs(m);vec2 P=r*vec2(cos(m),sin(m))-vec2(.84,0.);float d=(-.5*P.y-.247*P.x)/.5577,b=smoothstep(-.015,.03,d);c=mix(K,mix(c,K,.25+.35*sg+.5*smoothstep(.5,0.,r)),smoothstep(.03,.1,d));float h=.22*pow(max(0.,1.-r),1.7)*(1.-b);a=b+h;adit=mix(1.,.05,b);}
 else if(f==23){float R=r*1.5,z=sqrt(max(0.,1.-R*R)),b=smoothstep(1.,.93,R),l=length(q*1.5);vec2 u=q*1.5/(z+.6);float w=hora*1.6+2.2*(1.-l),co=cos(w),se=sin(w);u=vec2(u.x*co-u.y*se,u.x*se+u.y*co);float n=fb(u*1.9+s*7.),n2=fb(u*3.4-s*5.+hora*.35);
  vec3 d=mix(vec3(.015,.025,.13),c*.95,smoothstep(.32,.78,n));d=mix(d,K,smoothstep(.56,.86,n*n2*1.9)*.85);vec2 e=u*6.+s*9.,ce=floor(e);float es=step(.8,az(ce))*smoothstep(.34,.0,length(fract(e)-.5))*(.6+.4*sin(hora*9.+az(ce+3.)*20.));d+=K*es*1.5+mix(c,K,.45)*pow(1.-z,2.6)*1.25;float h=pow(max(0.,1.-r),1.9)*(1.-b);c=mix(mix(c,K,.15)*1.2,d,b);a=b*.98+h*.85;adit=mix(.95,.1,b);}
 a*=vT.a;if(a<.004)discard;c=min(c,vec3(6.));${FIN}}`});
 const malla=new T.Mesh(geo,mat);malla.frustumCulled=false;malla.renderOrder=6;grupo.add(malla);
 let n=0;
 const S=atr.sitio.array,J=atr.eje.array,C=atr.tinte.array,K=atr.claro.array,F=atr.forma.array,tonos=new Map(),tono=h=>{let c=tonos.get(h);if(!c)tonos.set(h,c=new T.Color(h));return c};
 // Humo, llamas, espuma y sombras son manchas grandes: juntas podían tapar la pantalla diez veces, y pintar tantas capas es lo que más frena una pelea.
 // Se cuenta cuánta pantalla tapan entre todas; si pasa del tope, en ese cuadro salen más pequeñas (todas por igual, sin que se note el escalón)
 const MANCHAS=new Set(['humo','llama','espuma','sombra']),TOPE_MANCHA=JUSTO?.9:2.4;let tapan=0,encoge=1;const ojo=vec(),haciaD=vec();let kPant=1;
 function reparte(dt){const q=tapan>TOPE_MANCHA?Math.sqrt(TOPE_MANCHA/tapan):1;encoge=q<encoge?q:Math.min(q,encoge+dt*1.6);tapan=0;ojo.copy(cam.position);ojo.y+=bosque.base;cam.getWorldDirection(haciaD);const t=Math.tan(cam.fov*Math.PI/360);kPant=1/(t*t*cam.aspect)}
 // Dibuja una forma solo en este cuadro
 function una(tipo,x,y,z,tam,col,claro,alfa=1,suma=1,u=0,sem=0,giro=0,ex=0,ey=0,ez=0,ew=0){
  if(n>=TOPE||alfa<=.004)return;
  if(ew===0&&MANCHAS.has(tipo)){const lej=(x-ojo.x)*haciaD.x+(y-ojo.y)*haciaD.y+(z-ojo.z)*haciaD.z;if(lej<-tam)return;const r=Math.min(tam/Math.max(.3,lej),JUSTO?.21:.43);tapan+=r*r*kPant;tam*=encoge}
  const i=n++*4,a=tono(col),b=tono(claro);
  S[i]=x;S[i+1]=y;S[i+2]=z;S[i+3]=tam;J[i]=ex;J[i+1]=ey;J[i+2]=ez;J[i+3]=ew;C[i]=a.r;C[i+1]=a.g;C[i+2]=a.b;C[i+3]=alfa;K[i]=b.r;K[i+1]=b.g;K[i+2]=b.b;K[i+3]=suma;F[i]=FORMA[tipo];F[i+1]=u;F[i+2]=sem;F[i+3]=giro
 }
 const NP=mobile?330:900,P=Array.from({length:NP},()=>({v:0,p:V.de(),d:V.de()}));let sig=0,cuanto=1;DETALLE.oye(()=>{cuanto=(mobile||LIGERO?.55:.75)*DETALLE.efectos});
 // Lo que tapa o deslumbra va flojo: en una pelea lo primero es ver a los dos
 const FLOJO={humo:.42,brillo:.55,anillo:.6,viento:.7,espuma:.7};
 // Suelta una partícula que vive sola. o: {v:{x,y,z}, vida, crece, cae, frena, alfa, suma, giro, gira, estira, plano:{x,y,z}, rebota, revuelve}
 function suelta(tipo,p,tam,col,claro,o={}){
  const q=P[sig];sig=(sig+1)%NP;q.tipo=tipo;V.pon(q.p,p);if(o.v)V.pon(q.d,o.v);else q.d.x=q.d.y=q.d.z=0;q.v=q.vida=o.vida??.5;q.tam=tam;q.crece=o.crece??1;q.col=col;q.claro=claro;q.cae=o.cae??0;q.frena=o.frena??0;q.alfa=(o.alfa??1)*(FLOJO[tipo]||1);q.suma=o.suma??1;q.giro=o.giro??Math.random()*TAU;q.gira=o.gira??0;q.estira=o.estira??0;q.plano=o.plano||null;q.rebota=o.rebota??null;q.revuelve=o.revuelve??0;q.sem=Math.random();q.nace=o.nace??0
 }
 const az=()=>Math.random()-.5,cant=k=>{const x=k*cuanto;return Math.floor(x)+(Math.random()<x%1?1:0)};
 // Una constelación que se dibuja un momento en el aire: estrellas unidas por hilos de luz. n: cuántas; r: hasta dónde llega; de cara a la cámara
 function constela(p,r,n,col,claro,vida=.55){
  const s=Math.sin(camYaw),c=Math.cos(camYaw),g0=Math.random()*TAU,l=[];for(let i=0;i<n;i++){const g=g0+i*TAU/n+az()*.7,q=r*(i%2?.55+.2*Math.random():.85+.3*Math.random()),x=Math.cos(g)*q,y=Math.sin(g)*q;l.push(V.de(p.x+c*x+s*r*.25,p.y+y,p.z-s*x+c*r*.25))}
  l.forEach((a,i)=>{suelta('estrella',a,r*(i%2?.16:.24),claro,'#ffffff',{vida:vida+.12*Math.random(),crece:.5,nace:i*.018,gira:1.2});const b=l[(i+(i%2?1:2))%n],L=V.dist(a,b);if(L<.02)return;suelta('chispa',V.mez(a,b,.5),r*.028,col,claro,{v:V.esc(V.resta(b,a),.02/L),vida:vida*.9,estira:L*.5/.02,alfa:.8,nace:i*.018+.03})})
 }
 const lanza=(d,f,abre)=>V.de(d.x*f+az()*abre,d.y*f+az()*abre,d.z*f+az()*abre);
 // Lo que suelta cada elemento. d: hacia dónde; f: con qué rapidez; k: cuánto; r: tamaño
 const MANERA={
  fuego(p,d,f,k,r,e){for(let i=cant(5*k);i--;)suelta('llama',p,r*(.8+.9*Math.random()),e.color,e.claro,{v:lanza(d,f*(.5+.7*Math.random()),1.6),vida:.28+.34*Math.random(),crece:1.9,cae:-2.6,frena:2.2,suma:.8,gira:az()*5});
   for(let i=cant(4*k);i--;)suelta('chispa',p,.022+.02*Math.random(),e.color,e.claro,{v:lanza(d,f,4.5),vida:.45+.6*Math.random(),cae:-1.4,frena:1.6,estira:.035,revuelve:7});
   for(let i=cant(1.6*k);i--;)suelta('humo',p,r*(1+.8*Math.random()),0x4a3d38,0x4a3d38,{v:lanza(d,f*.35,.9),vida:.8+.5*Math.random(),crece:2.6,cae:-1.7,frena:1.8,alfa:.34,suma:0,nace:.12})},
  agua(p,d,f,k,r,e){for(let i=cant(8*k);i--;)suelta('gota',p,.03+.05*Math.random(),e.color,e.claro,{v:lanza(d,f*(.5+.7*Math.random()),3.4),vida:.4+.4*Math.random(),cae:11,estira:.028,alfa:.95,suma:.12,rebota:0});
   for(let i=cant(3*k);i--;)suelta('espuma',p,r*(.7+.9*Math.random()),0xcfe9ff,0xffffff,{v:lanza(d,f*.3,1.4),vida:.3+.3*Math.random(),crece:1.9,cae:2,frena:2.5,alfa:.75,suma:.1})},
  rayo(p,d,f,k,r,e){for(let i=cant(4*k);i--;){const v=lanza(d,.4,2);suelta('rayito',p,r*(.9+1.3*Math.random()),e.color,e.claro,{v,vida:.09+.13*Math.random(),estira:r*.6})}
   for(let i=cant(6*k);i--;)suelta('chispa',p,.02+.015*Math.random(),e.color,e.claro,{v:lanza(d,f*.8,9),vida:.12+.24*Math.random(),cae:9,frena:2,estira:.03,rebota:.4});suelta('brillo',p,r*2.6,e.color,e.claro,{vida:.09,alfa:.8*Math.min(1,k)})},
  hielo(p,d,f,k,r,e){for(let i=cant(7*k);i--;)suelta('cristal',p,.05+.09*Math.random()*(1+r),e.color,e.claro,{v:lanza(d,f*.7,3.6),vida:.4+.45*Math.random(),cae:8,frena:.8,gira:az()*16,suma:.25,rebota:.25});
   for(let i=cant(2.4*k);i--;)suelta('humo',p,r*(.9+.8*Math.random()),0xd6f2ff,0xffffff,{v:lanza(d,f*.25,.8),vida:.6+.5*Math.random(),crece:2,cae:.7,frena:2.2,alfa:.36,suma:.2})},
  tierra(p,d,f,k,r,e){for(let i=cant(7*k);i--;)suelta('piedra',p,.03+.075*Math.random()*(1+r),0x8d7a61,0x8d7a61,{v:lanza(d,f*.6,4),vida:.7+.5*Math.random(),cae:14,gira:az()*18,suma:0,rebota:.32});
   for(let i=cant(3*k);i--;)suelta('humo',p,r*(1+Math.random()),0xb59a74,0xb59a74,{v:lanza(d,f*.25,1.2),vida:.7+.6*Math.random(),crece:2.7,cae:-.25,frena:2.6,alfa:.5,suma:0})},
  hoja(p,d,f,k,r,e){for(let i=cant(8*k);i--;)suelta('hoja',p,.06+.06*Math.random(),e.color,e.claro,{v:lanza(d,f*.7,3),vida:.6+.7*Math.random(),cae:1.6,frena:1.5,gira:az()*14,suma:.05,revuelve:6});suelta('brillo',p,r*2,e.color,e.claro,{vida:.2,alfa:.5*Math.min(1,k)})},
  viento(p,d,f,k,r,e){for(let i=cant(5*k);i--;)suelta('viento',p,r*(.9+1.3*Math.random()),e.color,e.claro,{v:lanza(d,f*.7,2),vida:.25+.25*Math.random(),crece:1.8,frena:1,gira:4+8*Math.random(),alfa:.7,suma:.6});
   for(let i=cant(1.6*k);i--;)suelta('humo',p,r,0xcfd8d2,0xffffff,{v:lanza(d,f*.4,1.6),vida:.5,crece:2,alfa:.22,suma:0,frena:2})},
  mente(p,d,f,k,r,e){suelta('onda',p,r*1.6,e.color,e.claro,{v:V.esc(d,f*.15),vida:.34,crece:2.2,alfa:.75*Math.min(1,k)});for(let i=cant(4*k);i--;)suelta('brillo',p,.05+.07*Math.random(),e.color,e.claro,{v:lanza(d,f*.5,2.6),vida:.35+.4*Math.random(),frena:3,revuelve:9})},
  sombra(p,d,f,k,r,e){for(let i=cant(5*k);i--;)suelta('sombra',p,r*(.8+.9*Math.random()),e.color,e.claro,{v:lanza(d,f*.35,1.5),vida:.45+.45*Math.random(),crece:1.8,cae:-.9,frena:2,suma:.12,gira:az()*4});for(let i=cant(3*k);i--;)suelta('brillo',p,.05+.05*Math.random(),e.color,e.claro,{v:lanza(d,f*.5,3),vida:.4,frena:2.5,revuelve:8})},
  // polvo de estrellas: unas pocas estrellas de verdad que salen y se quedan flotando, y muchas motas finas que se arremolinan
  astral(p,d,f,k,r,e){for(let i=cant(3*k);i--;)suelta('estrella5',p,.035+.05*Math.random(),e.claro,'#ffffff',{v:lanza(d,f*.6,3.1),vida:.5+.5*Math.random(),frena:3.2,cae:1.1,gira:az()*12,crece:.35});for(let i=cant(7*k);i--;)suelta('estrella',p,.022+.045*Math.random(),i%3?e.color:e.claro,e.claro,{v:lanza(d,f*.55,2.6),vida:.45+.75*Math.random(),frena:3.4,cae:-.35,gira:az()*5,revuelve:5});
   if(k>.4)suelta('anillo',p,r*1.2,e.color,e.claro,{vida:.36,crece:2.2,alfa:.6*Math.min(1,k),plano:V.de(az(),.7,az())})},
  luz(p,d,f,k,r,e){for(let i=cant(7*k);i--;)suelta('chispa',p,.024+.022*Math.random(),e.color,e.claro,{v:lanza(d,f*.9,6.5),vida:.16+.26*Math.random(),frena:3,estira:.045,cae:4});if(k>.6)suelta('estrella',p,r*1.5,e.color,e.claro,{vida:.2,crece:1.5})}
 };
 const NADA=V.de();
 // Salpicadura de un elemento en un punto
 const echa=(tipo,p,d=NADA,f=2,k=1,r=.25)=>{const e=COMBATE.elemento(tipo);(MANERA[e.estilo]||MANERA.luz)(p,d,f,k,r,e)};
 function mueve(dt){
  const suelo=PELEA.b?.entorno;
  for(const q of P){
   if(q.v<=0)continue;if(q.nace>0){q.nace-=dt;continue}q.v-=dt;if(q.v<=0)continue;
   const u=1-q.v/q.vida,fr=Math.exp(-q.frena*dt);q.d.x*=fr;q.d.y=q.d.y*fr-q.cae*dt;q.d.z*=fr;
   if(q.revuelve){const a=hora*5+q.sem*40;q.d.x+=Math.sin(a+q.p.y*3)*q.revuelve*dt;q.d.z+=Math.cos(a*1.3+q.p.x*3)*q.revuelve*dt}
   q.p.x+=q.d.x*dt;q.p.y+=q.d.y*dt;q.p.z+=q.d.z*dt;q.giro+=q.gira*dt;
   if(q.rebota!==null&&q.d.y<0&&suelo){const h=terreno.altura(q.p.x,q.p.z)+q.tam*.5;if(q.p.y<h){q.p.y=h;if(q.rebota<=0){q.v=0;continue}q.d.y*=-q.rebota;q.d.x*=.6;q.d.z*=.6;q.gira*=.5}}
   const g=q.plano,v=q.estira,alfa=q.alfa*Math.min(1,(1-u)*2.6),t=q.tam*(1+(q.crece-1)*(1-(1-u)*(1-u)));
   if(g)una(q.tipo,q.p.x,q.p.y,q.p.z,t,q.col,q.claro,alfa,q.suma,u,q.sem,q.giro,g.x,g.y,g.z,-1);
   else if(v)una(q.tipo,q.p.x,q.p.y,q.p.z,t,q.col,q.claro,alfa,q.suma,u,q.sem,0,q.d.x,q.d.y,q.d.z,v);
   else una(q.tipo,q.p.x,q.p.y,q.p.z,t,q.col,q.claro,alfa,q.suma,u,q.sem,q.giro)
  }
 }

 // ---- chorros y rayos: una cinta que mira a la cámara, con el dibujo de su elemento corriendo por dentro ----
 const ESTILOS=['luz','fuego','agua','rayo','hielo','mente','astral','sombra'],TR=mobile?20:34;
 const cinta=new T.BufferGeometry();{const p=[],ix=[];for(let i=0;i<=TR;i++){p.push(i/TR,-1,0,i/TR,1,0);if(i<TR){const k=i*2;ix.push(k,k+1,k+2,k+1,k+3,k+2)}}cinta.setAttribute('position',new T.Float32BufferAttribute(p,3));cinta.setIndex(ix)}
 const HAZ={vertexShader:`uniform vec3 a,b;uniform vec2 radio;uniform vec3 ojo;varying vec2 q;varying float w;uniform float hora;uniform int estilo;
void main(){float t=position.x;vec3 e=b-a,p=mix(a,b,t);float L=length(e);vec3 d=e/max(L,1e-4),s=normalize(cross(d,ojo-p));float r=mix(radio.x,radio.y,t)*2.3;w=mix(radio.x,radio.y,t);q=vec2(t*L,position.y);gl_Position=projectionMatrix*modelViewMatrix*vec4(p+s*position.y*r,1.);}`,
 fragmentShader:`uniform vec3 col,claro;uniform vec2 radio;uniform float hora,sem,fuerza,largo;uniform int estilo;varying vec2 q;varying float w;\n${RUIDO}
void main(){float x=q.x,y=q.y*2.3,ay=abs(y),a=0.,adit=1.;vec3 c=col,K=claro;float pu=smoothstep(0.,w*2.,x)*.5+.5,fi=smoothstep(largo,largo-max(.12,w*1.5),x);
 if(estilo==1){float n=fb(vec2(x*1.5-hora*11.,y*1.1+sem)),m=fb(vec2(x*4.-hora*17.,y*2.4-sem)),v=1.25-ay+(n-.5)*1.5+(m-.5)*.7;a=smoothstep(.05,.5,v);c=mix(c*vec3(.8,.3,.18),c,smoothstep(.1,.6,v));c=mix(c,K,smoothstep(.75,1.35,v));c*=1.3;adit=.72;}
 else if(estilo==2){float n=ru(vec2(x*3.-hora*26.,y*3.+sem)),m=fb(vec2(x*7.-hora*34.,y*5.)),v=1.-ay+(n-.5)*.34;a=smoothstep(-.02,.12,v)*.93;float es=smoothstep(.42,.72,m+ay*.32);c=mix(c*(.65+.4*n),K,es*.85+.25*smoothstep(.3,0.,abs(y-.3)));adit=.08;}
 else if(estilo==3){float g=0.,h=0.;for(int i=0;i<3;i++){float k=floor(hora*26.+float(i)*.37)+float(i)*17.+sem*9.,am=float(i)==0.?.55:1.35,yy=(ru(vec2(x*1.9+k*5.3,k))-.5)*2.*am+(ru(vec2(x*7.+k*3.,k*1.7))-.5)*.55;float d=abs(y-yy*smoothstep(0.,.5,x)*mix(1.,.5,smoothstep(largo-.6,largo,x)));g=max(g,smoothstep(float(i)==0.?.17:.09,.02,d));h+=.24*smoothstep(1.1,0.,d);}a=min(1.,g+h);c=mix(c,K,g);c*=1.5;}
 else if(estilo==4){float n=ru(vec2(x*9.-hora*30.,y*4.+sem)),d=ay+(ru(vec2(floor(x*7.-hora*20.),sem))-.5)*.5;a=smoothstep(.42,.12,ay)+.62*smoothstep(1.15,.35,d)*(.35+.8*n);c=mix(c,K,smoothstep(.5,.1,ay)+.4*step(.78,n));a=min(a,1.);adit=.75;}
 else if(estilo==5){float o=.5+.5*sin(x*7.-hora*24.),m=smoothstep(.75+.5*o,.25,ay);a=m*(.35+.65*o)+smoothstep(.34,.05,ay);c=mix(c,K,smoothstep(.4,.05,ay)+.4*o*o);a=min(a,1.);}
 else if(estilo==6){float g=x*3.2-hora*9.,d1=abs(y-.82*sin(g)),d2=abs(y+.82*sin(g)),h=smoothstep(.16,.02,min(d1,d2)),nu=smoothstep(.52,.12,ay),es=step(.965,az(floor(vec2(x*9.-hora*13.,y*5.))+sem));float ve=smoothstep(1.2,.2,ay)*(.3+.35*fb(vec2(x*1.4-hora*4.,y+sem)));a=min(1.,nu*.95+h*.95+ve+es*.9);c=mix(c*.8,K,max(max(nu*nu,h*.8),es));adit=mix(1.,.55,ve);}
 else if(estilo==7){float n=fb(vec2(x*2.-hora*8.,y*1.6+sem)),v=1.-ay+(n-.5)*1.1;a=smoothstep(.05,.4,v);c=mix(vec3(.02,.0,.05),c*1.6,1.-smoothstep(.15,.7,v));adit=.15;}
 else{float n=ru(vec2(x*5.-hora*32.,y*2.4+sem)),v=1.02-ay+(n-.5)*.26;a=smoothstep(0.,.4,v)+.3*smoothstep(1.7,.6,ay)*(.7+.5*n);c=mix(c,K,smoothstep(.12,.62,v));c*=1.25+.5*smoothstep(.5,1.,v);a=min(a,1.);adit=.8;}
 a*=fi*pu*fuerza*smoothstep(1.,.86,abs(q.y));if(a<.004)discard;${FIN}}`};
 const haces=Array.from({length:mobile?4:6},()=>{const m=new T.Mesh(cinta,new T.ShaderMaterial({...MEZCLA,side:T.DoubleSide,...HAZ,uniforms:{ruidoT,a:{value:vec()},b:{value:vec()},radio:{value:new T.Vector2()},ojo:{value:vec()},col:{value:new T.Color()},claro:{value:new T.Color()},hora:{value:0},sem:{value:Math.random()*9},fuerza:{value:1},largo:{value:1},estilo:{value:0}}}));m.frustumCulled=false;m.visible=false;m.renderOrder=5;grupo.add(m);return m});let nh=0;
 function haz(a,b,r0,r1,e,fuerza=1){const m=haces[nh];if(!m)return;nh++;m.visible=true;const u=m.material.uniforms;u.a.value.copy(a);u.b.value.copy(b);u.radio.value.set(r0,r1);u.ojo.value.set(cam.position.x,cam.position.y+bosque.base,cam.position.z);u.col.value.copy(tono(e.color));u.claro.value.copy(tono(e.claro));u.hora.value=hora;u.fuerza.value=fuerza;u.largo.value=V.dist(a,b);u.estilo.value=Math.max(0,ESTILOS.indexOf(e.estilo))}

 // ---- esferas: la barrera (celdas que se encienden donde le dan) y el pozo (la luz se curva hacia dentro) ----
 const bola=new T.SphereGeometry(1,mobile?24:36,mobile?16:24);
 const esferas=Array.from({length:mobile?3:5},()=>{const m=new T.Mesh(bola,new T.ShaderMaterial({...MEZCLA,side:T.DoubleSide,uniforms:{ruidoT,col:{value:new T.Color()},claro:{value:new T.Color()},hora:{value:0},modo:{value:0},fuerza:{value:1},toque:{value:new T.Vector4(0,1,0,9)}},
  vertexShader:`varying vec3 n,v,o;void main(){o=position;n=normalize(normalMatrix*normal);vec4 m=modelViewMatrix*vec4(position,1.);v=normalize(-m.xyz);gl_Position=projectionMatrix*m;}`,
  fragmentShader:`varying vec3 n,v,o;uniform vec3 col,claro;uniform float hora,fuerza;uniform int modo;uniform vec4 toque;\n${RUIDO}
float hex(vec2 p){p.x*=1.1547;p.y+=mod(floor(p.x),2.)*.5;p=abs(fract(p)-.5);return abs(max(p.x*1.5+p.y,p.y*2.)-1.);}
void main(){float f=1.-abs(dot(n,v)),a,adit=1.;vec3 c=col,K=claro;
 if(modo==0){vec2 h=vec2(atan(o.x,o.z)*3.4,o.y*4.6);float l=smoothstep(.09,.0,hex(h)),d=distance(normalize(toque.xyz),o),w=smoothstep(.34,0.,abs(d-toque.w*3.2))*smoothstep(1.,.0,toque.w*1.4);a=pow(f,2.4)*.85+l*(.1+.5*f)+w*(.35+.65*l);a*=.45+.55*fuerza;c=mix(c,K,clamp(w+pow(f,4.),0.,1.));if(fuerza<.4)a*=.75+.25*sin(hora*30.);}
 else if(modo==1){float an=atan(o.z,o.x),n2=fb(vec2(an*2.+hora*2.4+o.y*2.,o.y*3.-hora));float es=step(.985,az(floor(vec2(an*16.+hora*2.,o.y*14.))));a=pow(f,3.)*.75+smoothstep(.55,.8,n2)*.3*f+es*.8;c=mix(c,K,clamp(pow(f,5.)+es,0.,1.));float ne=smoothstep(.55,0.,f)*.42;c=mix(c,vec3(.004,.006,.03),ne/(a+ne+.001));a=min(1.,a+ne);adit=mix(1.,0.,smoothstep(.0,.5,ne));a*=fuerza;}
 else{a=pow(f,2.)*fuerza*(.7+.4*fb(vec2(atan(o.x,o.z)*3.,o.y*3.-hora*3.)));c=mix(c,K,pow(f,4.));}
 if(a<.004)discard;${FIN}}`}));m.visible=false;m.renderOrder=7;grupo.add(m);return m});let ne=0;
 function esfera(p,r,col,claro,modo,fuerza=1,toque=null){const m=esferas[ne];if(!m)return;ne++;m.visible=true;m.position.set(p.x,p.y,p.z);m.scale.setScalar(r);const u=m.material.uniforms;u.col.value.copy(tono(col));u.claro.value.copy(tono(claro));u.hora.value=hora;u.modo.value=modo;u.fuerza.value=fuerza;if(toque)u.toque.value.set(toque.x,toque.y,toque.z,toque.t);else u.toque.value.w=9}

 // ---- estelas: lo que deja el puño, el pie o el cuerpo al pasar ----
 const NE=mobile?12:20,xa=vec(),xb=vec();
 function creaEstela(){
  const l=[],p3=new Float32Array(NE*6),t3=new Float32Array(NE*6),g=new T.BufferGeometry(),ix=[];for(let k=0;k<NE-1;k++)ix.push(k*2,k*2+1,k*2+2,k*2+1,k*2+3,k*2+2);
  g.setAttribute('position',new T.BufferAttribute(p3,3).setUsage(T.DynamicDrawUsage));g.setAttribute('color',new T.BufferAttribute(t3,3).setUsage(T.DynamicDrawUsage));g.setIndex(ix);const m=new T.Mesh(g,new T.MeshBasicMaterial({vertexColors:true,transparent:true,depthWrite:false,blending:T.AdditiveBlending,side:T.DoubleSide,fog:false}));m.frustumCulled=false;m.visible=false;grupo.add(m);
  return {pon(p,ancho,col,dura=.2){const u=l[0];if(u&&V.dist(u.p,p)>2)l.length=0;l.unshift({p:V.copia(p),t:dura,dura,ancho,c:tono(col)});if(l.length>NE)l.length=NE},limpia(){l.length=0;m.visible=false},
   mueve(dt){for(const q of l)q.t-=dt;while(l.length&&l[l.length-1].t<=0)l.pop();m.visible=l.length>1;if(!m.visible)return;const oy=cam.position.y+bosque.base;
    for(let k=0;k<NE;k++){const i=Math.min(k,l.length-1),q=l[i],s=l[Math.min(i+1,l.length-1)].p,e=l[Math.max(0,i-1)].p,u=clamp(q.t/q.dura),fin=Math.min(1,(l.length-1-i)/Math.max(1,(l.length-1)*.6));xa.set(e.x-s.x,e.y-s.y,e.z-s.z);xb.set(cam.position.x-q.p.x,oy-q.p.y,cam.position.z-q.p.z);xa.cross(xb).normalize().multiplyScalar(q.ancho*u*.5*Math.min(1,.12+k*.34)*(.3+.7*fin));const w=u*u*.6*Math.min(1,(k+.15)/2.6)*fin;
     for(const [o,z] of [[0,1],[3,-1]]){const j=k*6+o;p3[j]=q.p.x+xa.x*z;p3[j+1]=q.p.y+xa.y*z;p3[j+2]=q.p.z+xa.z*z;t3[j]=q.c.r*w;t3[j+1]=q.c.g*w;t3[j+2]=q.c.b*w}}
    g.attributes.position.needsUpdate=g.attributes.color.needsUpdate=true}}
 }

 let hora=0;
 return {grupo,V,una,suelta,echa,haz,esfera,creaEstela,constela,tono,CALMA,FORMA,TOPE,MEZCLA,RUIDO,ruidoT,FIN,az,cant,
  get usadas(){return n},get hora(){return hora},set cuanto(k){cuanto=k},get cuanto(){return cuanto},
  get tapan(){return tapan},get encoge(){return encoge},
  empieza(dt){hora+=dt;reparte(dt);n=0;nh=0;ne=0;mat.uniforms.hora.value=hora},
  acaba(dt){mueve(dt);for(let i=nh;i<haces.length;i++)haces[i].visible=false;for(let i=ne;i<esferas.length;i++)esferas[i].visible=false;geo.instanceCount=n;malla.visible=n>0;
   for(const a of Object.values(atr)){a.clearUpdateRanges?.();a.addUpdateRange?.(0,n*4);a.needsUpdate=n>0}},
  limpia(){for(const q of P)q.v=0;n=0;geo.instanceCount=0;for(const m of [...haces,...esferas])m.visible=false}}
})();

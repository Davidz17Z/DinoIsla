// Lo que levantan las pisadas: polvo en la tierra, briznas en la hierba, hojas secas bajo los árboles, barro en la orilla y gotas en el agua. Cuanto más
// deprisa, más. También al saltar, al caer y al frenar en seco. Todo es una sola llamada de dibujo con una reserva fija: si no pasa nada, no cuesta nada.
//   PISADAS.en(x,y,z,fuerza,vx,vz) → una pisada en un sitio del mapa (la usan los demás personajes) · PISADAS.golpe(fuerza) → el jugador salta, cae o frena
const PISADAS=(()=>{
 const POCO=mobile||LIGERO,N=mobile?72:LIGERO?100:190,VER=mobile?11:16,POLVO=0,BRIZNA=1,HOJA=2,GOTA=3,CHINA=4,{random:az,sin,cos}=Math,r=(a,b)=>a+(b-a)*az();
 const geo=new T.BufferGeometry(),A={position:3,tinte:4,forma:4},B={};for(const k in A){B[k]=new Float32Array(N*A[k]);geo.setAttribute(k,new T.BufferAttribute(B[k],A[k]).setUsage(T.DynamicDrawUsage))}
 // tinte: color y opacidad · forma: qué es, giro, semilla, tamaño (diámetro en metros)
 const mat=new T.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{ruidoT:EFECTOS.ruidoT,alto:{value:500}},vertexShader:`attribute vec4 tinte,forma;uniform float alto;varying vec4 c;varying vec3 f;void main(){c=tinte;f=forma.xyz;vec4 m=modelViewMatrix*vec4(position,1.);c.a*=smoothstep(.3,1.1,-m.z);gl_PointSize=min(alto*.34,alto*forma.w/max(.2,-m.z));gl_Position=projectionMatrix*vec4(m.xyz*(1.-min(.4,forma.w*.5)/max(1.,length(m.xyz))),1.);if(c.a<.01)gl_Position=vec4(0.,0.,2.,1.);}`,
  fragmentShader:`uniform sampler2D ruidoT;varying vec4 c;varying vec3 f;void main(){vec2 p=gl_PointCoord*2.-1.;p.y=-p.y;float s=sin(f.y),k=cos(f.y),a,l=1.;vec2 q=vec2(p.x*k-p.y*s,p.x*s+p.y*k);float r=length(p);int t=int(f.x+.5);
 if(t==0){float n=texture2D(ruidoT,q*.035+f.z).r*.65+texture2D(ruidoT,q*.08-f.z*3.).r*.35;a=smoothstep(.04,.85,1.-r+(n-.5)*.75);l=.8+.22*p.y+.3*n;}
 else if(t==1){float d=abs(q.y-.34*q.x*q.x+.12);a=smoothstep(.23,.13,d+.12*q.x*q.x)*smoothstep(1.,.9,abs(q.x));l=.78+.4*step(q.y-.34*q.x*q.x+.12,0.)+.2*q.x;}
 else if(t==2){float d=abs(q.y)-(1.-q.x*q.x)*(.34+.12*sin(q.x*9.+f.z*20.)*.3);a=smoothstep(.05,-.05,d);l=.72+.42*step(0.,q.y)-.3*smoothstep(.07,0.,abs(q.y));}
 else if(t==3){a=smoothstep(1.,.75,r);l=.8+.9*smoothstep(.5,.1,length(p-vec2(-.25,.35)));}
 else{float g=atan(q.y,q.x);a=smoothstep(.8+.16*sin(g*3.+f.z*30.),.62+.16*sin(g*3.+f.z*30.),r);l=.7+.5*p.y;}
 a*=c.a;if(a<.01)discard;gl_FragColor=vec4(c.rgb*l,a);
#include <tonemapping_fragment>
#include <colorspace_fragment>
}`});
 const malla=new T.Points(geo,mat);malla.frustumCulled=false;malla.visible=false;malla.renderOrder=4;bosque.grupo.add(malla);
 const P=Array.from({length:N},()=>({v:0}));let sig=0,vivas=0;const C=new T.Color(),tono=(h,k=.12)=>{C.set(h);const m=1-k+2*k*az();return [C.r*m,C.g*m,C.b*m]};
 // cae: gravedad · frena: resistencia del aire · crece: cuántas veces su tamaño al acabar · mece: vaivén al bajar
 function suelta(t,x,y,z,vx,vy,vz,tam,col,alfa,vida,o){const q=P[sig];sig=(sig+1)%N;q.t=t;q.x=x;q.y=y;q.z=z;q.vx=vx;q.vy=vy;q.vz=vz;q.tam=tam;q.c=col;q.alfa=alfa;q.v=q.vida=vida;q.h=o.h??y;q.cae=o.cae||0;q.frena=o.frena||0;q.crece=o.crece||1;q.mece=o.mece||0;q.giro=az()*TAU;q.gira=o.gira||0;q.s=az();vivas=Math.max(vivas,vida)}
 const VERDE=[0x6f9a45,0x93b85a,0x567f38,0xb4c878],SECA=[0x7a5a38,0x93734a,0x5f4a34,0xa08a55],uno=l=>l[l.length*az()|0];
 // De qué es el suelo en un punto. y: altura de los pies en el mapa; si está más alta que el terreno, es que pisa una roca
 function suelo(x,y,z){
  if(terreno.nivel(x,z)>y+.015)return 'agua';const h=terreno.altura(x,z);if(y>h+.09)return 'roca';if(terreno.enCueva&&terreno.enCueva(x,z)<1&&y<12)return 'roca';
  const [tierra,roca,orilla]=terreno.piso(x,z);if(DENTRO)return orilla>.5?'barro':tierra>.62&&tierra>roca?'tierra':'roca';if(roca>.5)return 'roca';if(orilla>.35||terreno.hondo(x,z)>-.12)return 'barro';return tierra>.45?'tierra':luz.cielo(x,z,h)<.5?'hojarasca':'hierba'
 }
 const cuantas=n=>{n*=POCO?.6:1;const e=n|0;return e+(az()<n-e?1:0)};
 // k: con cuánta fuerza (0,15 andando, 1 corriendo a tope, más al caer) · vx, vz: hacia dónde se mueve quien pisa (lo que levanta se va un poco con él) · abre: en corro, al caer
 function echa(que,x,y,z,k,vx,vz,e=1,abre=0){
  const sale=(f,sube)=>{const a=az()*TAU,s=abre?r(.6,1.2)*(1+k)*e:r(.1,.45)*(.6+k)*e;return [cos(a)*s+vx*f*r(.5,1.2),sube,sin(a)*s+vz*f*r(.5,1.2)]},l=.2+.85*luz.cielo(x,z,y+.3),fria=1-.22*clamp(1.1-l),luce=c=>[c[0]*l*fria,c[1]*l,c[2]*l],d=.05*e*(1+abre*2.4),sx=()=>x+r(-d,d),sz=()=>z+r(-d,d);
  const polvo=(n,col,alfa,m=1)=>{for(let i=cuantas(n);i-->0;){const v=sale(.26,r(.14,.42)*(.6+k));suelta(POLVO,sx(),y+.03*e,sz(),...v,r(.12,.2)*e*m*(.7+.6*k),luce(tono(col,.07)),alfa*r(.7,1),r(.5,.85)+.25*k,{frena:3.2,cae:-.12,crece:2.6,gira:r(-.7,.7),h:-1e3})}};
  if(que==='tierra'){polvo(1.2+2.8*k,0xa99b84,.24+.26*Math.min(1,k));if(k>.4)for(let i=cuantas(1.8*k);i-->0;){const v=sale(.42,r(.8,1.7)*(.5+.5*k));suelta(CHINA,sx(),y+.02,sz(),...v,r(.018,.036)*e**.5,luce(tono(0x857868)),1,r(.4,.7),{cae:8.5,gira:r(-14,14)})}}
  else if(que==='hierba'){for(let i=cuantas(1.1+4.6*k);i-->0;){const v=sale(.5,r(.8,1.7)*(.55+.6*k));suelta(BRIZNA,sx(),y+r(.03,.12)*e,sz(),...v,r(.07,.13)*e**.4,luce(tono(uno(VERDE))),1,r(.6,1.1),{cae:3.4,frena:2,mece:1.4,gira:r(-9,9),h:y})}if(k>.7)polvo(.5*k,0x9a9468,.16)}
  else if(que==='hojarasca'){for(let i=cuantas(1+3.6*k);i-->0;){const v=sale(.5,r(.8,1.7)*(.55+.6*k));suelta(HOJA,sx(),y+r(.02,.08)*e,sz(),...v,r(.045,.085)*e**.4,luce(tono(uno(SECA))),1,r(.8,1.4),{cae:2.6,frena:2.2,mece:2.2,gira:r(-7,7),h:y})}if(k>.35)polvo(.8*k,0x84796a,.18)}
  else if(que==='barro'){for(let i=cuantas(1+5*k);i-->0;){const v=sale(.45,r(.7,1.8)*(.5+.6*k));suelta(GOTA,sx(),y+.02,sz(),...v,r(.018,.042)*e**.5,luce(tono(0x4d453a)),.95,r(.35,.6),{cae:8.5})}}
  else if(que==='agua'){for(let i=cuantas(1.2+6*k);i-->0;){const v=sale(.3,r(.8,2)*(.5+.6*k));suelta(GOTA,sx(),terreno.nivel(x,z)+.02,sz(),...v,r(.014,.036)*e**.5,luce(tono(0xcfe6f2,.05)),.75,r(.3,.55),{cae:9})}}
  else if(k>.5)polvo(.9*k,0xa8a598,.15)
 }
 const cerca=(x,z)=>Math.hypot(cam.position.x-x,cam.position.z-z)<VER;
 // Una pisada de cualquiera
 function en(x,y,z,k,vx=0,vz=0,e=1){if(k>.05&&cerca(x,z))echa(suelo(x,y,z),x,y,z,k,vx,vz,e)}
 const talla=()=>clamp((fichaJugador().altura/.7)**.6,.8,2.2),fuera=()=>mundo.nado>.35||levitate||mundo.simula;
 function golpe(k){if(fuera())return;const y=bosque.base+floorY(),e=talla();for(let i=0;i<(k>.6?3:2);i++)echa(suelo(pos.x,y,pos.z),pos.x,y,pos.z,k,0,0,e,1)}
 // Las del jugador: el mismo aviso que hace sonar el paso
 const suena=mundo.pisada;mundo.pisada=(v,k)=>{if(!fuera()&&!mundo.cine){const e=talla(),V=vel.length(),s=(k?-1:1)*.07*e,c=cos(face),n=sin(face),a=r(-.12,.12)*e*clamp(V/3),x=pos.x+c*s+n*a,z=pos.z-n*s+c*a;if(suelo(x,bosque.base+pos.y,z)!=='agua')en(x,bosque.base+pos.y,z,clamp(V/5.5,.12,1.15),vel.x,vel.z,e)}return suena?.(v,k)};
 mundo.polvo=v=>golpe(clamp(v/7,.25,1.5));
 let antes=0,frena=0;
 function mueve(dt){
  const V=Math.hypot(vel.x,vel.z);frena=lerp(frena,(antes-V)/Math.max(dt,.004),1-Math.exp(-dt*14));antes=V;
  if(frena>7&&V>.8&&!airTime&&!fuera()&&!mundo.cine&&az()<dt*26){const e=talla();echa(suelo(pos.x,bosque.base+pos.y,pos.z),pos.x+vel.x/V*.12*e,bosque.base+pos.y,pos.z+vel.z/V*.12*e,.7,vel.x*.8,vel.z*.8,e)}   // frenazo: sale hacia delante
  if(vivas<=0){malla.visible=false;return}vivas-=dt;let n=0;
  for(const q of P){
   if(q.v<=0)continue;q.v-=dt;if(q.v<=0)continue;const f=Math.exp(-q.frena*dt),u=1-q.v/q.vida;q.vx*=f;q.vz*=f;q.vy=q.vy*f-q.cae*dt;
   if(q.mece&&q.vy<0){const w=simTime*6+q.s*40;q.vx+=sin(w)*q.mece*dt*2;q.vz+=cos(w*.8)*q.mece*dt*2}q.x+=q.vx*dt;q.y+=q.vy*dt;q.z+=q.vz*dt;q.giro+=q.gira*dt;
   if(q.vy<0&&q.y<q.h+.008){q.y=q.h+.008;q.vx=q.vy=q.vz=q.gira=q.mece=q.cae=0;if(q.t===GOTA){q.v=0;continue}}
   const i=n++;B.position[i*3]=q.x;B.position[i*3+1]=q.y;B.position[i*3+2]=q.z;B.tinte[i*4]=q.c[0];B.tinte[i*4+1]=q.c[1];B.tinte[i*4+2]=q.c[2];B.tinte[i*4+3]=q.alfa*(q.t===POLVO?Math.min(1,u*9)*(1-u)**1.3:Math.min(1,(1-u)*4));
   B.forma[i*4]=q.t;B.forma[i*4+1]=q.giro;B.forma[i*4+2]=q.s;B.forma[i*4+3]=q.tam*(1+(q.crece-1)*(1-(1-u)**2))
  }
  malla.visible=n>0;geo.setDrawRange(0,n);for(const k in A)geo.attributes[k].needsUpdate=true;mat.uniforms.alto.value=renderer.domElement.height*.5*cam.projectionMatrix.elements[5]
 }
 const dibuja=santuario.actualiza;santuario.actualiza=dt=>{dibuja(dt);if(!paused)mueve(Math.min(dt,.05))};
 return {en,golpe,suelo,malla,get cuantas(){return malla.visible?geo.drawRange.count:0}}
})();

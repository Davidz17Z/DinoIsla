// La guía hasta la meta: un rastro de motas de luz tumbadas en el suelo que va por donde se puede andar, una columna de luz en el sitio y una estrella con los metros que
// faltan (si queda fuera de la vista, en el borde, hacia el lado que es). Sirve para cualquier «[meta … en X, Z]» o «[meta … -> Fulano]» del guion.
// En Ajustes: siempre, solo al perderme (si pasa un rato sin acercarse) o nunca.   GUIA.ruta() → [[x,z]…] desde el jugador hasta la meta
const GUIA=(()=>{
 const P=2,W=100,A=80,X0=-W*P/2,Z0=-A*P/2,NADA=1e6,coste=new Float32Array(W*A),{altura,hondo,cerca,contacto,dCamino,gradiente}=terreno;let hechas=0;
 const cx=i=>X0+(i%W+.5)*P,cz=i=>Z0+((i/W|0)+.5)*P,celda=(x,z)=>clamp((z-Z0)/P|0,0,A-1)*W+clamp((x-X0)/P|0,0,W-1);
 // Lo que cuesta pasar por cada casilla de dos metros. Se calcula a ratos, sin parar el juego: el bosque no cambia
 function mide(i){
  const x=cx(i),z=cz(i),g=gradiente(x,z),m=Math.hypot(g.x,g.z),h=hondo(x,z);if(terreno.limite({x,z}))return NADA;if(m>1)return NADA;let c=1+m*m*2.4;const d=dCamino(x,z);c+=d<1.6?-.45:clamp((d-1.6)/6)*.35;if(h>.25)c+=h>.6?5:1.6;
  for(const s of cerca(x,z)){if(s.gente||s.r<=0)continue;const e=contacto(s,x,z).d-s.r;if(s.r>1.6&&e<0)return NADA;if(e<.45)c+=e<0?4:1.4}return c
 }
 const prepara=n=>{while(n-->0&&hechas<W*A)coste[hechas]=mide(hechas++)};
 // El camino más corto entre dos sitios (A*), con un montón binario
 const G=new Float32Array(W*A),DE=new Int32Array(W*A),VEZ=new Uint32Array(W*A),CERRADA=new Uint32Array(W*A);let vez=0;
 const VECINAS=[[1,0,1],[-1,0,1],[0,1,1],[0,-1,1],[1,1,1.414],[1,-1,1.414],[-1,1,1.414],[-1,-1,1.414]];
 function libre(i){if(coste[i]<NADA)return i;let q=i,n=1e9;const a=i%W,b=i/W|0;for(let r=1;r<5&&q===i;r++)for(let v=-r;v<=r;v++)for(let u=-r;u<=r;u++){const x=a+u,y=b+v;if(x<0||y<0||x>=W||y>=A||coste[y*W+x]>=NADA)continue;const d=u*u+v*v;if(d<n){n=d;q=y*W+x}}return q}
 function busca(x0,z0,x1,z1){
  const s=libre(celda(x0,z0)),t=libre(celda(x1,z1)),h=i=>Math.hypot(i%W-t%W,(i/W|0)-(t/W|0))*.56,mi=[],mf=[];vez++;
  const mete=(i,f)=>{let k=mi.length;mi.push(i);mf.push(f);while(k){const p=k-1>>1;if(mf[p]<=f)break;mi[k]=mi[p];mf[k]=mf[p];k=p}mi[k]=i;mf[k]=f},saca=()=>{const r=mi[0],i=mi.pop(),f=mf.pop(),n=mi.length;if(n){let k=0;for(;;){let c=k*2+1;if(c>=n)break;if(c+1<n&&mf[c+1]<mf[c])c++;if(mf[c]>=f)break;mi[k]=mi[c];mf[k]=mf[c];k=c}mi[k]=i;mf[k]=f}return r};
  G[s]=0;DE[s]=-1;VEZ[s]=vez;mete(s,h(s));
  while(mi.length){const i=saca();if(CERRADA[i]===vez)continue;CERRADA[i]=vez;if(i===t){const l=[];for(let k=i;k>=0;k=DE[k])l.push([cx(k),cz(k)]);return l.reverse()}
   const a=i%W,b=i/W|0,hi=altura(cx(i),cz(i));for(const [u,v,d] of VECINAS){const x=a+u,y=b+v;if(x<0||y<0||x>=W||y>=A)continue;const j=y*W+x;if(CERRADA[j]===vez||coste[j]>=NADA||u&&v&&(coste[b*W+x]>=NADA||coste[y*W+a]>=NADA))continue;
    const sube=Math.abs(altura(cx(j),cz(j))-hi)/(P*d);if(sube>.95)continue;const g=G[i]+d*(coste[i]+coste[j])/2*(1+sube*.8);if(VEZ[j]!==vez||g<G[j]){VEZ[j]=vez;G[j]=g;DE[j]=i;mete(j,g+h(j))}}}
  return null
 }
 // Suaviza las esquinas de la cuadrícula y la reparte en pasos iguales
 function suaviza(l,x0,z0,x1,z1){l=[[x0,z0],...l.slice(1,-1),[x1,z1]];for(let k=0;k<3;k++)l=l.map((p,i)=>i&&i<l.length-1?[(l[i-1][0]+2*p[0]+l[i+1][0])/4,(l[i-1][1]+2*p[1]+l[i+1][1])/4]:p);const r=[l[0]];let falta=.5;for(let i=1;i<l.length;i++){let [a,b]=l[i-1];const [c,d]=l[i];let L=Math.hypot(c-a,d-b);while(L>=falta){const u=falta/L;a+=(c-a)*u;b+=(d-b)*u;L-=falta;r.push([a,b]);falta=.5}falta-=L}r.push(l.at(-1));
  for(const p of r)for(const s of cerca(p[0],p[1])){if(s.gente||s.r<=0||s.r>1.6)continue;const c=contacto(s,p[0],p[1]),e=s.r+.35-c.d;if(e>0&&c.alto===undefined){p[0]+=c.nx*e;p[1]+=c.nz*e}}return r}

 // ---- el rastro ---- discreto: motas pequeñas y planas, posadas en el suelo; junto al jugador y a la cámara no hay
 const N=mobile?20:28,LARGO=mobile?15:20,geo=new T.BufferGeometry(),pp=new Float32Array(N*3),pk=new Float32Array(N*2);geo.setAttribute('position',new T.BufferAttribute(pp,3).setUsage(T.DynamicDrawUsage));geo.setAttribute('k',new T.BufferAttribute(pk,2).setUsage(T.DynamicDrawUsage));
 const mat=new T.ShaderMaterial({transparent:true,depthWrite:false,blending:T.AdditiveBlending,uniforms:{alto:{value:500},hora:{value:0}},vertexShader:`attribute vec2 k;uniform float alto,hora;varying float a,s;void main(){vec4 m=modelViewMatrix*vec4(position,1.);s=max(.36,abs(normalize((modelMatrix*vec4(position,1.)).xyz-cameraPosition).y));a=k.x*(.72+.28*sin(hora*1.7+k.y*2.4));gl_Position=projectionMatrix*vec4(m.xyz*(1.-.6/max(1.2,length(m.xyz))),1.);gl_PointSize=min(30.,alto*.26/max(.5,-m.z));a*=smoothstep(1.6,3.8,-m.z);if(a<.01)gl_Position=vec4(0.,0.,2.,1.);}`,
  fragmentShader:`varying float a,s;void main(){vec2 q=gl_PointCoord*2.-1.;q.y/=s;float r=length(q),l=.42*pow(max(0.,1.-r),2.)+.85*smoothstep(.36,.1,r);if(l*a<.01)discard;gl_FragColor=vec4(mix(vec3(1.,.72,.34),vec3(1.,.92,.7),smoothstep(.4,.1,r))*l*a,1.);
#include <tonemapping_fragment>
#include <colorspace_fragment>
}`});
 const hilo=new T.Points(geo,mat);hilo.frustumCulled=false;hilo.visible=false;hilo.renderOrder=6;bosque.grupo.add(hilo);
 // ---- la columna de luz ----
 const faro=new T.Mesh(new T.PlaneGeometry(1,1).translate(0,.5,0),new T.ShaderMaterial({transparent:true,depthWrite:false,side:T.DoubleSide,blending:T.AdditiveBlending,uniforms:{f:{value:0},hora:{value:0}},vertexShader:`varying vec2 q;void main(){q=uv;vec3 c=(modelMatrix*vec4(0.,position.y,0.,1.)).xyz,d=cameraPosition-c;vec3 l=normalize(vec3(d.z,0.,-d.x));gl_Position=projectionMatrix*viewMatrix*vec4(c+l*position.x*length(modelMatrix[0].xyz),1.);}`,
  fragmentShader:`varying vec2 q;uniform float f,hora;void main(){float x=abs(q.x*2.-1.),y=q.y,a=(pow(1.-x,3.)*.55+smoothstep(.16,.0,x)*.45)*pow(1.-y,1.6)*smoothstep(0.,.03,y)*(.86+.14*sin(hora*1.7+y*9.));gl_FragColor=vec4(vec3(1.,.8,.42)*a*f,1.);
#include <tonemapping_fragment>
#include <colorspace_fragment>
}`}));faro.frustumCulled=false;faro.visible=false;faro.renderOrder=6;bosque.grupo.add(faro);
 // ---- la estrella de la pantalla ----
 document.head.insertAdjacentHTML('beforeend',`<style>#guia{position:absolute;left:0;top:0;width:0;height:0;pointer-events:none;color:var(--oro);opacity:0;transition:opacity .35s;will-change:transform}#guia.ve{opacity:.96}#guia>*{position:absolute;transform:translate(-50%,-50%)}#guia .ico{width:30px;height:30px;filter:drop-shadow(0 1px 2px #070c1c)}#guia b{top:25px;font:500 calc(16px*var(--k))/1 var(--texto);color:var(--crema);text-shadow:var(--sombra);white-space:nowrap}#guia i{width:0;height:0;border:7px solid transparent;border-left:11px solid var(--oro);filter:drop-shadow(0 1px 1px #070c1c);opacity:0;margin:0}#guia.borde i{opacity:1}
 body:is(.pelea,.duelo,.hablando,.cine,.enigma,.hud-poca) #guia{display:none}#hud:has(#lugar:not([hidden])) #guia{opacity:0}</style>`);
 $('hud').insertAdjacentHTML('beforeend','<div id="guia" aria-hidden="true">'+TRAZO.icono('poder')+'<b></b><i></i></div>');
 const caja=$('guia'),metros=caja.querySelector('b'),punta=caja.querySelector('i'),v=vec();let camino=null,para='',desde=null,fuerza=0,hora=0,t0=0,mejor=1e9,quieto=0,n0=0,donde=null,ultimo='',ys=null;
 const cual=()=>PELEA.activa||mundo.cine||mundo.simula||!partida.activa?null:SABER.sitio;
 function traza(s){const t=busca(pos.x,pos.z,s[0],s[1]);camino=suaviza(t||[[pos.x,pos.z],[s[0],s[1]]],pos.x,pos.z,s[0],s[1]);ys=camino.map(([x,z])=>Math.max(altura(x,z),terreno.nivel(x,z)));desde=[pos.x,pos.z];n0=0}
 // Por qué punto del camino va: el más cercano a partir de donde estaba
 function avanza(){let q=n0,d=1e9;for(let i=Math.max(0,n0-8);i<Math.min(camino.length,n0+70);i++){const e=Math.hypot(camino[i][0]-pos.x,camino[i][1]-pos.z);if(e<d-.01){d=e;q=i}}n0=q;return d}
 function mueve(dt){
  prepara(mobile?70:160);hora+=dt;const s=cual();
  if(!s||GUI.cfg.guia==='no'){fuerza=Math.max(0,fuerza-dt*2);donde=s;caja.classList.remove('ve');if(!s){camino=null;para=''}if(fuerza<=0){hilo.visible=faro.visible=false}return}
  donde=s;const lejos=Math.hypot(s[0]-pos.x,s[1]-pos.z),id=SABER.meta();
  if(para!==id){para=id;mejor=1e9;quieto=0;camino=null}
  if((t0-=dt)<=0){t0=.4;if(hechas>=W*A&&lejos>3){if(!camino||Math.hypot(camino.at(-1)[0]-s[0],camino.at(-1)[1]-s[1])>3||avanza()>5)traza(s)}}
  // «Al perderme»: si en un rato no se ha acercado
  const queda=camino?(camino.length-n0)*.5:lejos;if(queda<mejor-2){mejor=queda;quieto=0}else if(!dialogo.con)quieto+=dt;const pide=GUI.cfg.guia==='si'||quieto>18;if(GUI.cfg.guia!=='si'&&quieto>42){quieto=0;mejor=queda}
  const si=pide&&!dialogo.con&&GUI.cfg.hud!=='poca';fuerza=clamp(fuerza+(si?dt:-dt)*1.4);marca(s,lejos,si);
  const f=fuerza*ramp(lejos,3,7);faro.visible=f>.01;if(faro.visible){faro.position.set(s[0],altura(s[0],s[1])-.1,s[1]);faro.scale.set(1.5+lejos*.012,15,1);faro.material.uniforms.f.value=f*(.26+.26*ramp(lejos,10,50));faro.material.uniforms.hora.value=hora}
  hilo.visible=f>.01&&!!camino;if(!hilo.visible)return;avanza();mat.uniforms.hora.value=hora;mat.uniforms.alto.value=renderer.domElement.height*.9;
  const corre=hora*.7%(LARGO/N),paso=LARGO/N;for(let i=0;i<N;i++){const d=1.6+i*paso+corre,j=n0+d*2,k=j|0;if(k+1>=camino.length){pk[i*2]=0;continue}const u=j-k,a=camino[k],b=camino[k+1],m=(d-1.6)/LARGO,o=i-Math.floor(hora*.7/paso),w=Math.sin(o*2.1)*.16;pp[i*3]=lerp(a[0],b[0],u)+w;pp[i*3+1]=lerp(ys[k],ys[k+1],u)+.07;pp[i*3+2]=lerp(a[1],b[1],u)+Math.cos(o*2.9)*.16;pk[i*2]=f*Math.min(1,m*7)*Math.pow(1-m,.8);pk[i*2+1]=o%97}
  geo.attributes.position.needsUpdate=geo.attributes.k.needsUpdate=true
 }
 function marca(s,lejos,si){   // en el móvil se queda en el centro: a los lados están la palanca, los botones y el texto de la meta
  const ve=si&&lejos>3.5;caja.classList.toggle('ve',ve);if(!ve)return;const W_=innerWidth,H_=innerHeight,mx=mobile&&W_>H_?W_*.26:mobile?46:56,my=mobile?H_*.2:84,mb=mobile?H_*.6:H_-84;v.set(s[0],altura(s[0],s[1])-bosque.base+1.9,s[1]).project(cam);const atras=v.z>1;let x=(v.x*.5+.5)*W_,y=(-v.y*.5+.5)*H_;if(atras){x=W_-x;y=H_*.62}
  const fuera=atras||x<mx||x>W_-mx||y<my||y>mb;if(fuera){if(atras)x=x<W_/2?mx:W_-mx;x=clamp(x,mx,W_-mx);y=clamp(y,my,mb)}caja.style.transform='translate3d('+x.toFixed(1)+'px,'+y.toFixed(1)+'px,0)';const l=x<=mx+1?-1:x>=W_-mx-1?1:0,borde=fuera&&!!l;caja.classList.toggle('borde',borde);if(borde)punta.style.cssText='left:'+l*27+'px;transform:translate(-50%,-50%) rotate('+(l<0?180:0)+'deg)';
  const t=Math.round(lejos)+' m';if(t!==ultimo){ultimo=t;metros.textContent=t}
 }
 const dibuja=santuario.actualiza;santuario.actualiza=dt=>{dibuja(dt);if(!paused)mueve(dt)};
 return {ruta:()=>camino&&camino.slice(n0),busca,prepara,get lista(){return hechas>=W*A},get fuerza(){return fuerza},get sitio(){return donde}}
})();

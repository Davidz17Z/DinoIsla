// Agua del río y la laguna. Alrededor del jugador es una simulación de olas de verdad: el agua se aparta, sube, rebota en las orillas
// y se calma sola. Todo está en coordenadas del bosque (el agua en reposo, a altura 0).
const agua=(()=>{
 const {altura,LADO,N}=terreno,{SOL,COL,DENSIDAD,hora,grupo}=ambiente;
 // ---- olas: rejilla de n×n casillas de D metros que sigue al jugador ----
 const n=mobile?88:120,D=mobile?.18:.16,L=n*D,PASO=1/60,ORILLA=.1;   // ORILLA: hasta dónde sube el agua por la arena
 const h=new Float32Array(n*n),v=new Float32Array(n*n),espuma=new Float32Array(n*n),moja=new Float32Array(n*n),K=new Float32Array(n*n),borde=new Float32Array(n*n),fondo=new Float32Array(n*n),copiaH=new Float32Array(n*n);
 for(let j=0;j<n;j++)for(let i=0;i<n;i++)borde[j*n+i]=ramp(Math.min(i,j,n-1-i,n-1-j),0,9);   // las olas mueren antes de llegar al borde de la rejilla
 let ox=1e9,oz=1e9,mojadas=0,vida=0,resto=0;
 const datos=new Uint16Array(n*n*2),mapa=new T.DataTexture(datos,n,n,T.RGFormat,T.HalfFloatType);mapa.magFilter=mapa.minFilter=T.LinearFilter;mapa.needsUpdate=true;
 // Paso rápido a números de 16 bits, mirando los bits (todos los valores están entre −1 y 1)
 const bitsH=new Int32Array(h.buffer),bitsE=new Int32Array(espuma.buffer),medio=b=>{const e=b&0x7fffffff;return e<0x38800000?0:b>>16&0x8000|e-0x38000000>>13};

 function centra(x,z,fuerza=false){
  const nx=Math.round(x/D)-n/2,nz=Math.round(z/D)-n/2,dx=nx-ox,dz=nz-oz;
  if(!fuerza&&Math.abs(dx)<10&&Math.abs(dz)<10)return;
  for(const a of [h,v,espuma,moja,K,fondo]){   // lo que ya se movía sigue en su sitio; el fondo solo se mira en las casillas nuevas
   copiaH.set(a);a.fill(a===moja?-1:0);
   if(Math.abs(dx)<n&&Math.abs(dz)<n)for(let j=Math.max(0,-dz);j<Math.min(n,n-dz);j++){const i0=Math.max(0,-dx),i1=Math.min(n,n-dx);a.set(copiaH.subarray((j+dz)*n+i0+dx,(j+dz)*n+i1+dx),j*n+i0)}
  }
  ox=nx;oz=nz;mojadas=0;
  for(let j=0;j<n;j++)for(let i=0;i<n;i++){
   const k=j*n+i;if(moja[k]>=0){mojadas+=moja[k];continue}
   const hondo=-altura((ox+i+.5)*D,(oz+j+.5)*D),w=hondo>-ORILLA?1:0;moja[k]=w;mojadas+=w;
   K[k]=Math.min(.42,9.8*clamp(hondo+.14,.16,.8)*(PASO/D)**2);fondo[k]=-Math.min(.55,Math.max(.02,hondo*.72));   // en lo hondo las olas corren más
   if(!w)h[k]=v[k]=espuma[k]=0
  }
  U.rect.value.set(ox*D,oz*D,L,1/L);malla.position.set(ox*D+L/2,0,oz*D+L/2)
 }
 function onda(){
  let m=0;const inv=1/PASO;
  for(let j=1;j<n-1;j++)for(let k=j*n+1,f=j*n+n-1;k<f;k++){
   if(!moja[k])continue;const c=h[k];
   const l=moja[k-1]*(h[k-1]-c)+moja[k+1]*(h[k+1]-c)+moja[k-n]*(h[k-n]-c)+moja[k+n]*(h[k+n]-c);
   v[k]=(v[k]+K[k]*inv*l)*.9965;copiaH[k]=c+.007*l
  }
  for(let j=1;j<n-1;j++)for(let k=j*n+1,f=j*n+n-1;k<f;k++){
   if(!moja[k])continue;
   let y=(copiaH[k]+v[k]*PASO)*.999*borde[k];if(y>.7)y=.7;else if(y<fondo[k]){y=fondo[k];if(v[k]<0)v[k]*=.6}h[k]=y;v[k]*=borde[k];
   const a=y<0?-y:y;if(a>m)m=a;
   const b=(v[k]<0?-v[k]:v[k])-.95;espuma[k]=Math.min(1,espuma[k]*.986+(b>0?b*.075:0))
  }
  return m
 }
 function cadaCasilla(x,z,r,fn){
  const i=x/D-ox-.5,j=z/D-oz-.5,q=r/D*2.4;if(i<-q||j<-q||i>n+q||j>n+q)return;
  for(let b=Math.max(1,Math.ceil(j-q));b<=Math.min(n-2,j+q);b++)for(let a=Math.max(1,Math.ceil(i-q));a<=Math.min(n-2,i+q);a++)if(moja[b*n+a]){const dx=(a-i)*D/r,dz=(b-j)*D/r,d=dx*dx+dz*dz;fn(b*n+a,dx,dz,Math.exp(-d),d)}
 }
 const talla=r=>Math.max(r,D*1.5);
 // Golpe: hunde el agua en el centro y la levanta alrededor; no crea ni quita agua. f en m/s
 function golpe(x,z,r,f,blanca=0){r=talla(r);vida=7;cadaCasilla(x,z,r,(k,dx,dz,g,d)=>{v[k]-=f*(1-d)*g;if(blanca)espuma[k]=Math.min(1,espuma[k]+blanca*g)})}
 // Cuerpo que avanza dentro del agua: la amontona delante y deja un hueco detrás. (vx,vz) en m/s
 function aparta(x,z,r,vx,vz,f){r=talla(r);vida=7;cadaCasilla(x,z,r,(k,dx,dz,g)=>{h[k]+=(dx*vx+dz*vz)*g*f*PASO})}

 // ---- gotas ----
 const MAX=mobile?130:280,gotas=Array.from({length:MAX},()=>({x:0,y:0,z:0,vx:0,vy:0,vz:0,t:0,s:0})),gp=new Float32Array(MAX*4);let turno=0;
 const gg=new T.BufferGeometry(),ga=new T.InterleavedBuffer(gp,4).setUsage(T.DynamicDrawUsage);gg.setAttribute('position',new T.InterleavedBufferAttribute(ga,3,0));gg.setAttribute('talla',new T.InterleavedBufferAttribute(ga,1,3));gg.setDrawRange(0,0);
 const nubeGotas=new T.Points(gg,new T.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{alto:{value:500}},
  vertexShader:'uniform float alto;attribute float talla;varying float nube;void main(){nube=smoothstep(.09,.13,talla);vec4 m=modelViewMatrix*vec4(position,1.);gl_PointSize=min(mix(40.,150.,nube),alto*talla/max(.3,-m.z));gl_Position=projectionMatrix*m;}',
  fragmentShader:'varying float nube;void main(){vec2 p=gl_PointCoord*2.-1.;float r=dot(p,p);if(r>1.)discard;gl_FragColor=vec4(mix(vec3(.62,.78,.78),vec3(1.),smoothstep(.5,-.6,p.y+p.x*.4)),mix((1.-r*r)*.85,(1.-r)*(1.-r)*.34,nube));\n#include <colorspace_fragment>\n}'}));
 nubeGotas.frustumCulled=false;nubeGotas.renderOrder=4;grupo.add(nubeGotas);
 // Salpica: c gotas en corona, a f m/s; (vx,vz) las arrastra
 function salpica(x,z,r,c,f,vx=0,vz=0,tam=1){
  if(mobile)c=Math.ceil(c*.55);
  for(let i=0;i<c;i++){const q=gotas[turno++%MAX],a=Math.random()*TAU,s=.35+.65*Math.random();q.x=x+Math.cos(a)*r;q.z=z+Math.sin(a)*r;q.y=.02;q.vx=Math.cos(a)*f*.42*s+vx*.5;q.vz=Math.sin(a)*f*.42*s+vz*.5;q.vy=f*(.45+.6*Math.random());q.t=2;q.s=(.012+.022*Math.random())*tam;if(tam>1.1&&i%4===0){q.s=(.07+.07*Math.random())*tam;q.vx*=.55;q.vz*=.55;q.vy*=.75}}
 }
 function mueveGotas(dt){
  let c=0;
  for(const q of gotas){
   if(q.t<=0)continue;q.t-=dt;q.vy-=9.8*dt;const a=Math.exp(-dt*.7);q.vx*=a;q.vz*=a;q.x+=q.vx*dt;q.y+=q.vy*dt;q.z+=q.vz*dt;
   if(q.y<0&&q.vy<0){const t=altura(q.x,q.z);if(t<0){q.t=0;if(q.s<.07)golpe(q.x,q.z,.1,.2+q.s*5);continue}if(q.y<t){q.t=0;continue}}
   gp.set([q.x,q.y,q.z,q.s*1.7],c++*4)
  }
  gg.setDrawRange(0,c);if(c)ga.needsUpdate=true;nubeGotas.visible=c>0
 }

 // ---- dibujo: lejos, un plano; en la rejilla, una malla que sube y baja con las olas. Las dos con el mismo color ----
 const U={hora,sol:{value:SOL},horizonte:{value:COL.horizonte},cenit:{value:COL.cenit},niebla:{value:COL.niebla},bruma:{value:DENSIDAD},alturas:{value:terreno.alturas},detalle:{value:terreno.detalle},olas:{value:mapa},rect:{value:new T.Vector4(0,0,L,1/L)},viva:{value:0}};
 const tinta=cerca=>new T.ShaderMaterial({transparent:true,depthWrite:false,uniforms:U,
  vertexShader:`varying vec3 w;varying vec2 q;uniform sampler2D olas;uniform vec4 rect;
   void main(){vec4 m=modelMatrix*vec4(position,1.);q=m.xz;${cerca?'m.y+=texture2D(olas,(q-rect.xy)*rect.w).r;':''}w=m.xyz;gl_Position=projectionMatrix*viewMatrix*m;}`,
  fragmentShader:`varying vec3 w;varying vec2 q;uniform vec3 sol,horizonte,cenit,niebla;uniform float hora,bruma,viva;uniform sampler2D alturas,detalle,olas;uniform vec4 rect;
   float ola(vec2 p){return texture2D(detalle,p*.085+vec2(hora*.004,-hora*.021)).a+.6*texture2D(detalle,p*.21+vec2(-hora*.013,-hora*.034)).a+.3*texture2D(detalle,p*.55+vec2(hora*.03,-hora*.06)).a;}
   void main(){
    float hondo=-texture2D(alturas,(((q/${LADO.toFixed(1)})+.5)*${N.toFixed(1)}+.5)/${(N+1).toFixed(1)}).r;
    vec2 cuesta=vec2(0.);float blanca=0.,junta=0.;
    ${cerca?`{vec2 u=(q-rect.xy)*rect.w;float e=${(1/n).toFixed(6)};vec2 c=texture2D(olas,u).rg;
     float a=texture2D(olas,u-vec2(e,0.)).r,b=texture2D(olas,u+vec2(e,0.)).r,f=texture2D(olas,u-vec2(0.,e)).r,g=texture2D(olas,u+vec2(0.,e)).r;
     cuesta=vec2(b-a,g-f)*${(.5/D).toFixed(4)};junta=(4.*c.r-a-b-f-g)*${(1/D).toFixed(4)};hondo+=c.r;blanca=c.g;}`
     :'if(viva>.5){vec2 u=(q-rect.xy)*rect.w;if(u.x>0.&&u.y>0.&&u.x<1.&&u.y<1.)discard;}'}
    if(hondo<-.04)discard;
    vec3 v=cameraPosition-w;float dist=length(v);v/=dist;
    float o=ola(q),ox=ola(q+vec2(.12,0.)),oz=ola(q+vec2(0.,.12));vec3 n=normalize(vec3(vec2(o-ox,o-oz)*.75/(1.+dist*.02)-cuesta*1.7,1.).xzy);
    vec3 r=reflect(-v,n);float fres=.06+.94*pow(1.-max(dot(v,n),0.),3.6);
    vec3 reflejo=mix(vec3(.10,.17,.10),mix(horizonte*vec3(.62,.84,.92),cenit,pow(clamp(r.y,0.,1.),.42))*.95,smoothstep(.1,.46,r.y+(o-.95)*.12));
    vec3 c=mix(vec3(.23,.46,.35),vec3(.015,.135,.155),smoothstep(0.,1.6,hondo));
    // luz que se junta en el fondo bajo las crestas, y la cara de la ola que da al sol
    float red=1.-abs(texture2D(detalle,q*.33+vec2(hora*.02,-hora*.045)).a+texture2D(detalle,q*.27-vec2(hora*.024,hora*.03)).a-1.)*5.;
    c+=vec3(.5,.62,.42)*(max(0.,red)*.16+clamp(junta,0.,1.2)*.34)*exp(-max(hondo,0.)*1.7);
    // cada ola tiene una cara que refleja el cielo y otra que deja ver el fondo oscuro
    vec2 mira=v.xz/(length(v.xz)+.05);float cara=dot(cuesta,mira)*1.5+dot(cuesta,sol.xz)*.8;
    c*=1.-clamp(-cara,0.,.62);
    c=mix(c,reflejo,clamp(fres,0.,1.));c=mix(c,mix(horizonte,cenit,.35)*.92,clamp(cara,0.,.62));
    c+=vec3(1.,.86,.6)*(pow(max(dot(r,sol),0.),240.)*2.6+pow(max(dot(r,sol),0.),22.)*.16);
    float orla=texture2D(detalle,q*.4+vec2(0.,-hora*.05)).a,fina=texture2D(detalle,q*1.6+cuesta*.2).a;
    float esp=smoothstep(.1,.02,hondo+(orla-.5)*.12)*.5+smoothstep(.72,.86,orla)*smoothstep(.45,.1,hondo)*.35;
    esp=max(esp,smoothstep(.86-blanca*.8,1.2-blanca*.8,fina*.75+orla*.35)*min(1.,blanca*2.4)*.92);
    c=mix(c,vec3(.93,.97,.93),esp);
    c=mix(c,niebla,1.-exp(-dist*dist*bruma*bruma));
    gl_FragColor=vec4(c,smoothstep(-.03,.05,hondo)*max(esp,mix(.42,.95,max(smoothstep(0.,1.1,hondo),fres))));
    #include <colorspace_fragment>
   }`});
 const plano=(g,m)=>{g.rotateX(-PI/2);const o=mesh(g,m,grupo);o.renderOrder=2;return o};
 const lejos=plano(new T.PlaneGeometry(LADO-2,LADO-2),tinta(false)),malla=plano(new T.PlaneGeometry(L,L,n/2,n/2),tinta(true));malla.geometry.boundingSphere=new T.Sphere(vec(),L*.72+1);

 // ---- lo que le hace el jugador al agua ----
 let ultimoPaso=0,enAire=false,cae=0,gotea=0,sopla=0;const pie=vec();
 function pisadas(dt,base){
  const f=fichaJugador(),c=f.capacidades,y=base+pos.y,suelo=altura(pos.x,pos.z),hondo=Math.min(-suelo,f.altura),va=vel.length(),R=f.cuerpo.radio*.62,peso=Math.cbrt((c.masa||8.5)/8.5),A=R*lerp(1,1.75,clamp((peso-1)/2.6)),mole=clamp((peso-1)/2.6);   // mole: 0 pequeño, 1 gigante
  const dentro=y<.03&&hondo>.03&&!c.levita,paso=Math.floor(phase/PI);
  if(dentro){
   const s=.3+.7*clamp(hondo/(f.altura*.3));gotea-=dt;
   if(va>.15)aparta(pos.x+vel.x*.05,pos.z+vel.z*.05,A,vel.x,vel.z,(.6+.75*s)*clamp(.5+R));
   if(enAire){   // cae al agua
    const k=clamp(cae/6,.25,1.3);golpe(pos.x,pos.z,A*1.25,(1.7+1.5*peso)*k*(.45+.55*s),1);if(mole>.5)golpe(pos.x,pos.z,A*2.1,1.6*k,.7);salpica(pos.x,pos.z,A*.9,16+26*peso,(1.5+1.15*peso)*k,vel.x,vel.z,.8+.35*peso);
    hiss(.35+.12*peso,1500/peso,260/peso,.2+.1*peso);
   }else if(paso!==ultimoPaso&&va>.3){
    const l=paso%2?1:-1,m=clamp(va/(f.velocidad||2),.4,1.2);pie.set(pos.x+Math.cos(face)*l*R*.6+Math.sin(face)*R*.8,0,pos.z-Math.sin(face)*l*R*.6+Math.cos(face)*R*.8);
    golpe(pie.x,pie.z,A*.85,(.75+.95*(peso-.6))*m*(.4+.6*s),.14+.86*mole);salpica(pie.x,pie.z,A*.55,4+9*peso,(.9+.98*peso)*m,vel.x,vel.z,.7+.4*peso);
    hiss(.14+.05*peso,1500/peso,560/peso,.035+.045*peso)
   }
  }
  // Flotando encima: la fuerza que lo sostiene hunde el agua y la hace latir en círculos; más cuanto más cerca
  const sobre=y-Math.max(0,suelo),alcance=1.6+f.altura*1.4;
  if(c.levita&&suelo<0&&sobre<alcance){
   const k=(1-sobre/alcance)**1.4*(.7+.3*peso/3);sopla+=dt;
   golpe(pos.x,pos.z,.26+.16*f.altura,k*(4+36*Math.max(0,Math.sin(sopla*8))**3)*dt*(.65+.35*Math.min(1,hondo*3)));
   if(va>.6)aparta(pos.x,pos.z,.2+.14*f.altura,vel.x,vel.z,.6*k);
   if(va>3.5&&(gotea-=dt)<0){gotea=.045;salpica(pos.x-vel.x*.04,pos.z-vel.z*.04,.2,k>.45?2:1,1.3+k,vel.x*.5,vel.z*.5,.75)}
  }
  ultimoPaso=paso;enAire=!c.levita&&y>.03&&pos.y>.06;if(enAire)cae=Math.max(0,-vy)
 }
 function actualiza(dt,base){
  centra(pos.x,pos.z);U.bruma.value=scene.fog?.density??DENSIDAD;nubeGotas.material.uniforms.alto.value=canvas.height;
  if(!mojadas){vida=0;U.viva.value=0;malla.visible=false;mueveGotas(dt);return}
  resto=Math.min(resto+dt,PASO*4);let algo=0;
  while(resto>=PASO){resto-=PASO;pisadas(PASO,base);if(vida>0){vida-=PASO;algo=onda();if(algo>.004)vida=Math.max(vida,.5)}}
  mueveGotas(dt);
  if(vida<=0&&!U.viva.value)return;
  if(vida<=0){h.fill(0);v.fill(0);espuma.fill(0)}
  for(let k=0;k<n*n;k++){datos[k*2]=medio(bitsH[k]);datos[k*2+1]=medio(bitsE[k])}
  mapa.needsUpdate=true;U.viva.value=vida>0?1:0;malla.visible=vida>0
 }
 const mide=()=>{let a=0,s=0;for(let k=0;k<n*n;k++){a=Math.max(a,Math.abs(h[k]));s+=h[k]*h[k]}return {alto:a,energia:s*D*D,gotas:gotas.filter(q=>q.t>0).length}};
 centra(pos.x,pos.z,true);malla.visible=false;
 return {actualiza,golpe,salpica,mide,get viva(){return vida>0}}
})();

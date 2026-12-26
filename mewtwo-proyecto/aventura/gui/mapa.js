// Menú → Mapa (o la tecla Tab al explorar). Un pergamino dibujado con el terreno de verdad: relieve a rayas, agua, caminos, árboles y rocas. Lo que no se ha
// pisado sigue siendo noche. Se mueve arrastrando, se acerca con la rueda o dos dedos, y se puede poner una señal, que también sale en el rumbo.
(()=>{
 document.head.insertAdjacentHTML('beforeend',`<style>
 #pgMapa{background:var(--noche)}#pgMapa svg{stroke:none}#pgMapa canvas{position:absolute;inset:0;width:100%;height:100%;touch-action:none;cursor:grab}#pgMapa canvas:active{cursor:grabbing}#pgMapa.senala canvas{cursor:crosshair}
 #pgMapa>.sombra{position:absolute;left:0;top:0;bottom:0;width:min(42vw,545px);pointer-events:none;overflow:visible}#pgMapa>.sombra path{fill:var(--noche)}#pgMapa>.sombra .o{fill:var(--oro)}
 #pgMapa .sitios{position:absolute;z-index:2;left:max(clamp(14px,3vw,48px),calc(env(safe-area-inset-left) + 8px));top:clamp(58px,16vh,136px);bottom:max(clamp(8px,3vh,26px),env(safe-area-inset-bottom));width:min(24vw,310px);display:flex;flex-direction:column}
 #pgMapa .cuenta{margin:0 0 4px 6px;color:var(--mineral);font:500 calc(17px*var(--k))/1.2 var(--texto)}#pgMapa .lista{--al:clamp(44px,7vh,54px);margin:0;padding-right:8px}#pgMapa .lista button{flex:none;font-size:calc(clamp(18px,3vh,24px)*var(--k));padding-right:6px}#pgMapa .lista .rot:after{right:-6px}
 .aventura #overlay[data-pagina=MAPA] #menuVolver{padding:0 26px 0 20px;background:var(--hoja-azul)}
 /* Con una página entera abierta, los avisos del navegador esperan: tapaban sus botones */
 body:has(#overlay.limpia:not([hidden])) #sinGpu{display:none}
 #pgMapa .utiles{position:absolute;z-index:3;right:max(clamp(10px,2vw,28px),calc(env(safe-area-inset-right) + 6px));bottom:max(clamp(10px,3vh,26px),env(safe-area-inset-bottom));display:flex;gap:6px}#pgMapa .utiles button{width:52px;height:52px;cursor:pointer}#pgMapa .utiles .bt .ico{width:44%}#pgMapa .utiles .bt .b{fill-opacity:.94}#pgMapa .utiles button:focus-visible .f{stroke:var(--oro);stroke-width:7}
 #pgMapa .consejo{position:absolute;z-index:3;left:50%;bottom:max(clamp(14px,4vh,34px),env(safe-area-inset-bottom));transform:translateX(-30%);padding:9px 34px;background:var(--hoja-azul);font:500 calc(18px*var(--k))/1.2 var(--texto);opacity:0;transition:opacity .2s;pointer-events:none}#pgMapa.senala .consejo{opacity:1}
 @media(orientation:portrait){#pgMapa>.sombra{width:100%;height:118px;bottom:auto}#pgMapa>.sombra svg{display:none}#pgMapa>.sombra{background:linear-gradient(var(--noche) 62%,#0b122600)}#pgMapa .sitios{top:auto;left:0;right:0;width:auto;height:auto;bottom:calc(84px + env(safe-area-inset-bottom));padding:0 14px}#pgMapa .cuenta{display:none}#pgMapa .lista{flex-direction:row;overflow:auto hidden;touch-action:pan-x;background:var(--hoja-azul);padding:0 16px}#pgMapa .lista button{margin:0;padding-right:18px;white-space:nowrap}}
 </style>`);
 const L=MAPA.LADO,N=mobile?1150:1500,E=N/L,C=ESTILO.C,TINTA='#2b2a3d',caja=document.createElement('div');caja.id='pgMapa';
 caja.innerHTML='<canvas aria-label="Mapa de '+MAPA.nombre+'"></canvas><div class="sombra"><svg viewBox="0 0 430 720" preserveAspectRatio="none" style="position:absolute;inset:0;width:100%;height:100%"><path d="M0 0H300C350 130 372 260 366 380 360 510 330 620 286 720H0Z"/><path class="o" d="'+TRAZO.pincel([[312,0],[360,130],[380,260],[374,382],[338,620]],4.5,'h',9)+'"/></svg></div><div class="sitios"><p class="cuenta"></p><div class="lista"></div></div><div class="consejo" role="status">Toca el mapa para poner o quitar la señal</div><div class="utiles"></div>';
 const lienzo=caja.querySelector('canvas'),g=lienzo.getContext('2d'),lista=caja.querySelector('.lista'),utiles=caja.querySelector('.utiles');let base=null,velo=null,pide=0,elegido='';const vista={x:0,z:0,k:1};
 // ---- el pergamino: se dibuja una vez, la primera que se abre ----
 function pergamino(){
  const o=document.createElement('canvas');o.width=o.height=N;const q=o.getContext('2d'),n=460,im=q.createImageData(n,n),paso=L/n,{altura,hondo,ruido}=terreno,hs=new Float32Array((n+1)*(n+1));
  for(let j=0;j<=n;j++)for(let i=0;i<=n;i++)hs[j*(n+1)+i]=altura(i*paso-L/2,j*paso-L/2);
  const P=[228,216,185],A=[142,172,172],S=[118,98,84],V=[186,188,140];
  for(let j=0;j<n;j++)for(let i=0;i<n;i++){
   const x=i*paso-L/2,z=j*paso-L/2,h=hs[j*(n+1)+i],dx=(hs[j*(n+1)+i+1]-h)/paso,dz=(hs[(j+1)*(n+1)+i]-h)/paso,d=hondo(x,z),cue=Math.hypot(dx,dz),k=(j*n+i)*4,man=(ruido(x/9+50,z/9)-.5)*13+(ruido(x*1.9,z*1.9)-.5)*7;
   let c=P;const ver=clamp(1-Math.abs(cue-.05)*2)*clamp(ruido(x/16,z/16+70)*1.7-.35);c=P.map((v,e)=>lerp(v,V[e],ver*.62));c=c.map((v,e)=>lerp(v,S[e],clamp((cue-.45)*.42)*.74));
   if(d>0){const w=clamp(.45+d*.5);c=P.map((v,e)=>lerp(v,A[e],w))}
   if(DENTRO){const w=ramp(MAPA.dPared(x,z)+(ruido(x*.9,z*.9)-.5)*.5,.35,-.5);c=c.map((v,e)=>lerp(v,[92,82,84][e],w))}   // la roca, a tinta aguada
   const luz=d>0?0:clamp((-dx*.6-dz*.8)*-.5,-.5,.5)*30;for(let e=0;e<3;e++)im.data[k+e]=c[e]+man+luz;im.data[k+3]=255
  }
  const t=document.createElement('canvas');t.width=t.height=n;t.getContext('2d').putImageData(im,0,0);q.imageSmoothingQuality='high';q.drawImage(t,0,0,N,N);
  const X=x=>(x+L/2)*E,Z=z=>(z+L/2)*E,tinta=(a=1)=>{q.fillStyle=TINTA;q.strokeStyle=TINTA;q.globalAlpha=a};q.lineCap='round';
  // orillas y curvas de nivel, marchando por la cuadrícula
  const nivel=(f,cada,m=230)=>{const pm=L/m,v=[];for(let j=0;j<=m;j++)for(let i=0;i<=m;i++)v.push(f(i*pm-L/2,j*pm-L/2));q.beginPath();for(let j=0;j<m;j++)for(let i=0;i<m;i++){const a=v[j*(m+1)+i],b=v[j*(m+1)+i+1],c=v[(j+1)*(m+1)+i+1],d=v[(j+1)*(m+1)+i];if(Math.min(a,b,c,d)<-50)continue;for(const y of cada){const p=[];const cruza=(u,w,x0,y0,x1,y1)=>{if((u>y)!==(w>y)){const s=(y-u)/(w-u);p.push([(i+x0+(x1-x0)*s)*pm*E,(j+y0+(y1-y0)*s)*pm*E])}};cruza(a,b,0,0,1,0);cruza(b,c,1,0,1,1);cruza(c,d,1,1,0,1);cruza(d,a,0,1,0,0);for(let e=0;e+1<p.length;e+=2){q.moveTo(...p[e]);q.lineTo(...p[e+1])}}}q.stroke()};
  tinta(.2);q.lineWidth=1.1;nivel((x,z)=>hondo(x,z)>-.1||DENTRO&&MAPA.dPared(x,z)<.1?-99:altura(x,z),[3.5,5,10,11.5,13,17,18.5,20,23]);tinta(.75);q.lineWidth=2.3;nivel((x,z)=>Math.max(-40,hondo(x,z)),[0]);tinta(.3);q.lineWidth=1.2;nivel((x,z)=>Math.max(-40,hondo(x,z)),[.42]);
  if(DENTRO){tinta(.9);q.lineWidth=3;nivel(MAPA.dPared,[0],320)}
  // paredes de roca: rayas cortas cuesta abajo
  tinta(.7);let r=1;const z01=()=>(r=(r*16807)%2147483647)/2147483647;const trazos=new Path2D();
  for(let i=0;i<9000;i++){const x=(z01()-.5)*L,z=(z01()-.5)*L,p=terreno.gradiente(x,z),m=Math.hypot(p.x,p.z);if(m<1.1||hondo(x,z)>0||DENTRO&&MAPA.dPared(x,z)<.2)continue;const l=(1+z01()*1.5)*E,ux=-p.x/m,uz=-p.z/m;trazos.addPath(new Path2D(TRAZO.pincel([[X(x),Z(z)],[X(x)+ux*l*.5+1,Z(z)+uz*l*.5],[X(x)+ux*l,Z(z)+uz*l]],2.600,'c',2)))}q.fill(trazos);
  // agua: ondas sueltas
  tinta(.34);const ondas=new Path2D();for(let i=0;i<2600;i++){const x=(z01()-.5)*L,z=(z01()-.5)*L;if(hondo(x,z)<.35||hondo(x+2,z)<.2)continue;const a=X(x),b=Z(z);ondas.addPath(new Path2D(TRAZO.pincel([[a,b],[a+5,b-2.500],[a+11,b]],1.700,'h',3)))}q.fill(ondas);
  // caminos: pasos de tinta
  tinta(.86);q.lineWidth=E*.34;q.setLineDash([E*1.05,E*1.15]);for(const c of MAPA.CAMINOS){const l=TRAZO.curva(c.map(p=>[X(p[0]),Z(p[1])]),false,4);q.beginPath();l.forEach((p,i)=>i?q.lineTo(...p):q.moveTo(...p));q.stroke()}q.setLineDash([]);
  // los árboles y las rocas de verdad
  const ya=new Set();for(let x=-L/2;x<L/2;x+=4)for(let z=-L/2;z<L/2;z+=4)for(const s of terreno.cerca(x,z))ya.add(s);
  const arbol=(a,b,e)=>'M'+[a-3.500*e,b].join(' ')+'C'+[a-5*e,b-4*e,a-2.400*e,b-5*e,a,b-11*e].join(' ')+'C'+[a+2.400*e,b-5*e,a+5*e,b-4*e,a+3.500*e,b].join(' ')+'Z';const copas=new Path2D(),luz=new Path2D();
  for(const s of [...ya].filter(s=>!s.a&&s.r<2.5).sort((a,b)=>a.z-b.z)){const a=X(s.x),b=Z(s.z);if(s.tope&&!DENTRO){const e=clamp(s.tope/7,.6,1.300)*E/6.500;copas.addPath(new Path2D(arbol(a,b+3,e)));luz.addPath(new Path2D(TRAZO.pincel([[a-1.500*e,b+1],[a-2.200*e,b-3*e],[a-.3*e,b-8*e]],1.700*e,'h',3)))}else if(s.r>.5)copas.addPath(new Path2D(TRAZO.pincel([[a-s.r*E,b+2],[a-s.r*E*.4,b-s.r*E*.9],[a+s.r*E*.5,b-s.r*E*.7],[a+s.r*E,b+2]],2.300,'h',3)))}
  q.globalAlpha=.8;q.fillStyle='#4b5a49';q.fill(copas);q.globalAlpha=.8;q.fillStyle='#d3cfa4';q.fill(luz);
  q.globalAlpha=1;return o
 }
 // ---- la noche que tapa lo que no se ha pisado: su borde es irregular, como tinta derramada ----
 function noche(){
  const n=512,o=document.createElement('canvas');o.width=o.height=n;const q=o.getContext('2d'),G=SABER.G,im=q.createImageData(n,n),{ruido}=terreno,v=(i,j)=>i<0||j<0||i>=G||j>=G?0:SABER.pisado((i+.5)*L/G-L/2,(j+.5)*L/G-L/2)?1:0,m=[];for(let j=-1;j<=G;j++)for(let i=-1;i<=G;i++)m.push(v(i,j));const M_=(i,j)=>m[(clamp(j,-1,G)+1)*(G+2)+clamp(i,-1,G)+1],B=m.map((_,k)=>{const i=k%(G+2)-1,j=(k/(G+2)|0)-1;return M_(i,j)*.4+(M_(i-1,j)+M_(i+1,j)+M_(i,j-1)+M_(i,j+1))*.1+(M_(i-1,j-1)+M_(i+1,j-1)+M_(i-1,j+1)+M_(i+1,j+1))*.05}),A=(i,j)=>B[(clamp(j,-1,G)+1)*(G+2)+clamp(i,-1,G)+1];
  for(let y=0;y<n;y++)for(let x=0;x<n;x++){const u=x/n*G-.5,w=y/n*G-.5,i=Math.floor(u),j=Math.floor(w),a=smooth(u-i),b=smooth(w-j),t=lerp(lerp(A(i,j),A(i+1,j),a),lerp(A(i,j+1),A(i+1,j+1),a),b)+(ruido(x/22,y/22)-.5)*.34+(ruido(x/8+40,y/8)-.5)*.26,k=(y*n+x)*4;im.data[k]=11;im.data[k+1]=18;im.data[k+2]=38;im.data[k+3]=255*(1-smooth((t-.36)/.2))}
  q.putImageData(im,0,0);return o
 }
 // ---- lo que se ve ahora ----
 const ancho=()=>lienzo.clientWidth,alto=()=>lienzo.clientHeight,ap=()=>innerWidth>innerHeight,cx=()=>ap()?ancho()*.7:ancho()/2,cy=()=>ap()?alto()/2:alto()*.46,esc=()=>vista.k*Math.max(ancho()*.62,alto())/L*1.02;
 const aX=x=>cx()+(x-vista.x)*esc(),aZ=z=>cy()+(z-vista.z)*esc(),deX=x=>(x-cx())/esc()+vista.x,deZ=y=>(y-cy())/esc()+vista.z;
 const acota=()=>{vista.k=clamp(vista.k,.55,6);const m=L/2;vista.x=clamp(vista.x,-m,m);vista.z=clamp(vista.z,-m,m)};
 const redibuja=()=>{if(!pide)pide=requestAnimationFrame(()=>{pide=0;if(!caja.hidden)pinta()})};
 function pinta(){
  const d=Math.min(devicePixelRatio||1,2),W=ancho(),A=alto();if(lienzo.width!==Math.round(W*d)||lienzo.height!==Math.round(A*d)){lienzo.width=Math.round(W*d);lienzo.height=Math.round(A*d)}g.setTransform(d,0,0,d,0,0);g.globalAlpha=1;g.fillStyle=C.noche;g.fillRect(0,0,W,A);
  const e=esc(),x=aX(-L/2),y=aZ(-L/2),l=L*e;g.imageSmoothingQuality='high';g.drawImage(base,x,y,l,l);g.drawImage(velo,x-1,y-1,l+2,l+2);
  g.fillStyle=C.crema;g.globalAlpha=.4;g.save();g.translate(x,y);g.scale(l/1000,l/1000);const cielo=new Path2D();for(const [a,b,r] of ESTRELLAS)if(!SABER.pisado(a*L/1000-L/2,b*L/1000-L/2))cielo.addPath(new Path2D(TRAZO.estrella(a,b,r)));g.fill(cielo);g.restore();g.globalAlpha=1;
  const u=(ap()?1:1.05)*Math.max(1,A/760),rot=(t,a,b,s,c=TINTA)=>{g.font='400 '+Math.round(s*GUI.cfg.letra)+'px Almendra,Georgia,serif';g.textAlign='center';g.lineJoin='round';g.lineWidth=5;g.strokeStyle='#e4d8b9';g.globalAlpha=.85;g.strokeText(t,a,b);g.globalAlpha=1;g.fillStyle=c;g.fillText(t,a,b)};
  const pon=(ruta,a,b,s,c,borde=C.papel)=>{g.save();g.translate(a,b);g.scale(s,s);const p=new Path2D(ruta);if(borde){g.lineWidth=5/s;g.lineJoin='round';g.strokeStyle=borde;g.stroke(p)}g.fillStyle=c;g.fill(p);g.restore()};
  const MARCA=TRAZO.d.icono('marca');for(const s of terreno.LUGARES)if(bosque.vistos.has(s.id)){const a=aX(s.x),b=aZ(s.z),q=1.25*u*(s.id===elegido?1.35:1);pon(MARCA,a-12*q,b-21*q,q,s.id===elegido?'#8d5a1c':TINTA);rot(s.nombre,a,b+19*u,(s.id===elegido?25:21)*u,s.id===elegido?'#7a4a10':TINTA)}
  for(const [mx,mz] of SABER.marcas()){pon(TRAZO.estrella(0,0,15),aX(mx),aZ(mz),u,C.oro,C.noche)}
  {const l=GUI.cfg.guia!=='no'&&SABER.sitio&&GUIA.ruta();if(l?.length>4){g.save();g.beginPath();l.forEach(([x,z],i)=>i?g.lineTo(aX(x),aZ(z)):g.moveTo(aX(x),aZ(z)));g.lineCap='round';g.setLineDash([.1,9*u]);g.strokeStyle=C.noche;g.lineWidth=7*u;g.globalAlpha=.75;g.stroke();g.strokeStyle=C.oro;g.lineWidth=4*u;g.globalAlpha=1;g.stroke();g.restore()}}
  {const s=SABER.sitio;if(s){const a=aX(s[0]),b=aZ(s[1]);pon(TRAZO.estrella(0,0,22),a,b,u,C.oro,C.noche);g.strokeStyle=C.oro;g.lineWidth=2.5*u;g.beginPath();g.arc(a,b,27*u,0,TAU);g.stroke()}}   // lo que toca hacer
  // tú: una punta que mira hacia donde miras, con su órbita
  g.save();g.translate(aX(pos.x),aZ(pos.z));g.scale(u,u);const o=new Path2D(TRAZO.pincel(TRAZO.arco(0,0,21,21,-70,230,14),3,'h'));g.lineWidth=3;g.strokeStyle=C.papel;g.stroke(o);g.fillStyle='#a2401f';g.fill(o);g.rotate(PI-face);const f=new Path2D('M0 -15C4 -4 8 4 11 11C5 7 -5 7 -11 11C-8 4 -4 -4 0 -15Z');g.lineWidth=4;g.stroke(f);g.fill(f);g.restore();
  // el norte
  const nx=ap()?W-46*u:W-40,ny=ap()?Math.max(118,A*.2):176;pon(TRAZO.estrella(0,0,24),nx,ny,u,C.oro,C.noche);g.font='400 '+Math.round(20*u)+'px Almendra,Georgia,serif';g.textAlign='center';g.lineWidth=5;g.strokeStyle=C.noche;g.strokeText('N',nx,ny-22*u);g.fillStyle=C.crema;g.fillText('N',nx,ny-22*u)
 }
 const ESTRELLAS=(()=>{let a=77;const z=()=>(a=(a*16807)%2147483647)/2147483647;return Array.from({length:110},()=>[z()*1000,z()*1000,1.5+z()*z()*5])})();
 // ---- moverlo ----
 const dedos=new Map();let movido=0;
 // Al abrir se ve todo lo que se conoce, en el hueco que deja libre la lista
 function encuadra(){
  const p=[{x:pos.x,z:pos.z},...terreno.LUGARES.filter(s=>bosque.vistos.has(s.id))],xs=p.map(s=>s.x),zs=p.map(s=>s.z),a=[Math.min(...xs)-13,Math.max(...xs)+13],b=[Math.min(...zs)-13,Math.max(...zs)+13];vista.k=1;
  const u=esc();vista.k=clamp(Math.min(ancho()*(ap()?.5:.92)/((a[1]-a[0])*u),alto()*(ap()?.86:.62)/((b[1]-b[0])*u)),.6,2.2);vista.x=(a[0]+a[1])/2;vista.z=(b[0]+b[1])/2;acota()
 }
 const va=(x,z,k=vista.k)=>{const a={...vista},t0=performance.now();if(GUI.calma){Object.assign(vista,{x,z,k});acota();redibuja();return}const paso=()=>{const t=clamp((performance.now()-t0)/260),s=1-(1-t)**3;vista.x=lerp(a.x,x,s);vista.z=lerp(a.z,z,s);vista.k=lerp(a.k,k,s);acota();pinta();if(t<1&&!caja.hidden&&!dedos.size)requestAnimationFrame(paso)};paso()};
 const acerca=(f,x=cx(),y=cy())=>{const a=deX(x),b=deZ(y);vista.k*=f;acota();vista.x+=a-deX(x);vista.z+=b-deZ(y);acota();redibuja()};
 lienzo.onpointerdown=e=>{dedos.set(e.pointerId,[e.clientX,e.clientY]);if(dedos.size===1)movido=0;try{lienzo.setPointerCapture(e.pointerId)}catch{}};
 lienzo.onpointermove=e=>{const p=dedos.get(e.pointerId);if(!p)return;const dx=e.clientX-p[0],dy=e.clientY-p[1];if(dedos.size>1){const [a,b]=[...dedos.values()],l0=Math.hypot(a[0]-b[0],a[1]-b[1]);p[0]=e.clientX;p[1]=e.clientY;acerca(Math.hypot(a[0]-b[0],a[1]-b[1])/(l0||1),(a[0]+b[0])/2,(a[1]+b[1])/2);movido=99;return}p[0]=e.clientX;p[1]=e.clientY;movido+=Math.abs(dx)+Math.abs(dy);vista.x-=dx/esc();vista.z-=dy/esc();acota();redibuja()};
 lienzo.onpointerup=e=>{const habia=dedos.delete(e.pointerId);if(!habia||movido>9||dedos.size)return;const x=deX(e.clientX),z=deZ(e.clientY);if(caja.classList.contains('senala')){senala(x,z);return}const s=terreno.LUGARES.filter(s=>bosque.vistos.has(s.id)).find(s=>Math.hypot(aX(s.x)-e.clientX,aZ(s.z)-e.clientY)<34);elige(s?.id||'',false)};
 lienzo.onpointercancel=e=>dedos.delete(e.pointerId);lienzo.onwheel=e=>{e.preventDefault();acerca(e.deltaY<0?1.15:1/1.15,e.clientX,e.clientY)};lienzo.ondblclick=e=>senala(deX(e.clientX),deZ(e.clientY));
 function senala(x,z){if(Math.abs(x)>L/2||Math.abs(z)>L/2)return;SONIDOS.toca(SABER.marca(x,z)?'confirma':'vuelve');caja.classList.remove('senala');redibuja()}
 function elige(id,centra=true){elegido=id;for(const b of lista.children)b.setAttribute('aria-current',b.dataset.id===id);const s=terreno.LUGARES.find(s=>s.id===id);if(s&&centra)va(s.x,s.z,Math.max(vista.k,1.900));else redibuja()}
 for(const [i,t,f] of [['mas','Acercar',()=>acerca(1.35)],['menos','Alejar',()=>acerca(1/1.35)],['centro','Volver a ti',()=>va(pos.x,pos.z,Math.max(vista.k,1.900))],['poder','Poner una señal',()=>caja.classList.toggle('senala')]]){const b=document.createElement('button');b.type='button';b.setAttribute('aria-label',t);b.title=t;BOTONES.viste(b,{forma:i==='poder'?'astro':'huella',icono:i});b.onclick=f;utiles.append(b)}
 addEventListener('resize',()=>{if(!caja.hidden)redibuja()});
 MENU.pagina('MAPA',{titulo:MAPA.nombre,menu:'Mapa',icono:'mapa',caja,abre(){
   SABER.pisa(pos.x,pos.z);base||=pergamino();velo=noche();caja.classList.remove('senala');elegido='';encuadra();
   const l=terreno.LUGARES.filter(s=>bosque.vistos.has(s.id));caja.querySelector('.cuenta').textContent=l.length?l.length+' de '+bosque.total+' lugares':'Aún no conoces ningún lugar';lista.replaceChildren(...l.map(s=>{const b=document.createElement('button');b.type='button';b.textContent=s.nombre;b.dataset.id=s.id;ESTILO.viste(b,'marca');b.onclick=()=>elige(s.id);return b}));if(ap()&&l.length)ESTILO.orbita(lista,20);pinta()},
  tecla:e=>{if(e.code==='Tab'&&!e.shiftKey){togglePause(false);return true}const m=14/vista.k,d={ArrowLeft:[-m,0],ArrowRight:[m,0],KeyW:[0,-m],KeyS:[0,m],KeyA:[-m,0],KeyD:[m,0]}[e.code];if(d){vista.x+=d[0];vista.z+=d[1];acota();redibuja();return true}if(/^(Equal|NumpadAdd|BracketRight)$/.test(e.code)){acerca(1.25);return true}if(/^(Minus|NumpadSubtract|Slash)$/.test(e.code)){acerca(.8);return true}if(e.code==='KeyE'){senala(vista.x,vista.z);return true}return false}})
})();

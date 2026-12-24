// El sitio donde se pelea, por dentro (EnvironmentInteractionSystem y WeatherSystem): suelo en casillas de 1 m que se mojan, se hielan, arden o se
// electrifican; nubes de vapor y polvo que no dejan ver; rocas y troncos que se rompen, se empujan y se lanzan; y el tiempo que hace.
// «sitio» lo pone quien crea la batalla: {altura(x,z), agua(x,z) → nivel o −99, base(x,z) → 'hierba'|'tierra'|'roca'|'arena', solidos(x,z) → [{r,tope,bajo,material,toca(x,z)→{d,nx,nz}}], limite?(p)}
(()=>{
 const {DATOS,V,lim,mez}=COMBATE,LADO=1,MAX_FUEGO=9,MAX_CASILLAS=700,CADA=6,VECINAS=[[1,0],[-1,0],[0,1],[0,-1]];
 const ARDE={hierba:1,hojarasca:1.3,tierra:.12,arena:0,roca:0};
 function creaEntorno(sitio,{centro,radio,clima='despejado',azar,avisos}){
  const casillas=new Map(),objetos=[],nubes=[],E={sitio,centro,radio,casillas,objetos,nubes,clima:null,vientoDir:azar()*COMBATE.DOS_PI,t:0,rayo:null};let paso=0,num=0;
  const clave=(i,j)=>(i+2048)*4096+j+2048,sitioDe=(x,z)=>clave(Math.floor(x/LADO),Math.floor(z/LADO));
  const mira=(x,z)=>casillas.get(sitioDe(x,z))||null;
  function casilla(x,z){
   const i=Math.floor(x/LADO),j=Math.floor(z/LADO),k=clave(i,j);let c=casillas.get(k);if(c)return c;if(casillas.size>=MAX_CASILLAS)return null;
   const cx=(i+.5)*LADO,cz=(j+.5)*LADO,y=sitio.altura(cx,cz),n=sitio.agua(cx,cz),base=sitio.base(cx,cz);
   c={k,i,j,x:cx,z:cz,y,nivel:n,honda:n>y+.03,base,moja:0,hielo:0,fuego:0,quema:ARDE[base]??.3,carga:0,potencia:0,de:null,grieta:0};casillas.set(k,c);return c
  }
  const enAgua=(x,z)=>{const n=sitio.agua(x,z);return n>sitio.altura(x,z)+.03},mojada=(c,x,z)=>c?c.honda&&c.hielo<.5||c.moja>.22:enAgua(x,z);
  // Altura a la que se pisa: el terreno o, si el agua está helada, el hielo; y lo alto de una roca si ya se está encima
  function suelo(x,z,y=1e9){
   let h=sitio.altura(x,z);const c=mira(x,z);if(c&&c.honda&&c.hielo>.5)h=Math.max(h,c.nivel);
   for(const o of objetos)if(!o.vuela&&!o.blando&&Math.hypot(o.p.x-x,o.p.z-z)<o.r*.85&&y>=o.p.y+o.alto-.3)h=Math.max(h,o.p.y+o.alto);
   if(sitio.suelo){const s=sitio.suelo(x,z,y);if(s>h)h=s}return h
  }
  const hondo=(x,z)=>{const c=mira(x,z);if(c&&c.hielo>.5)return 0;return Math.max(0,sitio.agua(x,z)-sitio.altura(x,z))};
  // Cuánto agarra el suelo: 1 normal, casi nada sobre el hielo
  const agarre=(x,z)=>{const c=mira(x,z);if(!c)return 1;return Math.min(c.hielo>.25?mez(1,.13,lim((c.hielo-.25)/.4)):1,c.moja>.4?.88:1,c.base==='arena'?.86:1)};
  // Contactos de un cilindro (pies en p) con lo sólido
  function contactos(p,r,alto,mio=null){
   const l=[];for(const s of sitio.solidos(p.x,p.z)){if(p.y>=s.tope-.02||p.y+alto<s.bajo)continue;const c=s.toca(p.x,p.z);if(c.d<s.r+r)l.push({nx:c.nx,nz:c.nz,mete:s.r+r-c.d,material:s.material||'roca'})}
   for(const o of objetos){if(o===mio||o.vuela||o.blando||p.y>=o.p.y+o.alto-.3||p.y+alto<o.p.y)continue;const dx=p.x-o.p.x,dz=p.z-o.p.z,d=Math.hypot(dx,dz);if(d<o.r+r)l.push({nx:d>1e-6?dx/d:1,nz:d>1e-6?dz/d:0,mete:o.r+r-d,material:o.arde?'madera':'roca',objeto:o})}
   return l
  }
  // Primer obstáculo en el camino de una bola de radio r que va de a hasta b: {p, que:'suelo'|'solido'|'objeto'|'agua', objeto, t} o null
  function camino(a,b,r,{ignora=null,agua=false}={}){
   const D=V.dist(a,b),n=Math.max(1,Math.ceil(D/.22));let q=a;
   for(let i=1;i<=n;i++){
    const p=V.mez(a,b,i/n);
    for(const s of sitio.solidos(p.x,p.z)){if(p.y-r>=s.tope||p.y+r<s.bajo)continue;const c=s.toca(p.x,p.z);if(c.d<s.r+r*.6)return {p:q,que:'solido',material:s.material||'roca',t:(i-1)/n,n:V.de(c.nx,0,c.nz)}}
    for(const o of objetos){if(o===ignora||o.vuela||o.blando)continue;if(p.y-r*.6<o.p.y+o.alto&&p.y+r*.6>o.p.y&&Math.hypot(p.x-o.p.x,p.z-o.p.z)<o.r+r*.6)return {p:q,que:'objeto',objeto:o,material:o.arde?'madera':'roca',t:(i-1)/n,n:V.norm(V.de(p.x-o.p.x,0,p.z-o.p.z))}}
    if(p.y-r*.35<sitio.altura(p.x,p.z)){const h=mira(p.x,p.z);return {p:q,que:'suelo',material:h?h.base:sitio.base(p.x,p.z),t:(i-1)/n,n:V.de(0,1,0)}}
    if(agua&&p.y<sitio.agua(p.x,p.z)&&enAgua(p.x,p.z))return {p:q,que:'agua',material:'agua',t:(i-1)/n,n:V.de(0,1,0)};
    q=p
   }
   return null
  }
  // Cuánto se ve de a a b (1 todo, 0 nada): obstáculos, nubes y niebla
  function ve(a,b){
   const D=V.dist(a,b);let k=1;const c=E.clima;if(c.vista&&D>c.vista*.6)k*=lim(1-(D-c.vista*.6)/c.vista);
   for(const n of nubes){const d=COMBATE.segmentos(a,b,n.p,n.p).d;if(d<n.r)k*=1-.9*n.densidad*lim((n.r-d)/(n.r*.6))}
   if(k>.05&&camino(a,V.mez(a,b,Math.max(0,1-.5/Math.max(D,.5))),.05))k*=.12;return k
  }
  const nube=(p,r,densidad,que)=>{const ya=nubes.find(n=>n.que===que&&V.dist(n.p,p)<n.r*.7);if(ya){ya.densidad=Math.min(1,ya.densidad+densidad*.4);ya.r=Math.min(3.4,Math.max(ya.r,r)+.05*r);ya.t=0}else{if(nubes.length>9)nubes.shift();nubes.push({p:V.copia(p),r,r0:r,densidad:Math.min(1,densidad),que,t:0,dura:que==='vapor'?6.5:3.2});avisos.di('nube',{p:V.copia(p),r,densidad,que})}};
  // Descarga: corre por las casillas mojadas que se tocan
  function descarga(x,z,potencia,de){
   const c0=casilla(x,z);if(!c0||!mojada(c0,x,z))return 0;const cola=[[c0,0]],vistas=new Set([c0.k]);let n=0;
   while(cola.length&&n<30){const [c,d]=cola.shift();if(c.carga<=0)n++;c.carga=.6;c.potencia=Math.max(c.potencia,potencia*(1-.09*d));c.de=de;if(d>=6)continue;
    for(const [i,j] of VECINAS){const v=casilla(c.x+i,c.z+j);if(v&&!vistas.has(v.k)&&mojada(v,v.x,v.z)){vistas.add(v.k);cola.push([v,d+1])}}}
   if(n)avisos.di('descarga',{p:V.de(x,c0.y,z),casillas:[...vistas].map(k=>casillas.get(k))});return n
  }
  // Un elemento toca el suelo en un sitio
  function toca(e,p,fuerza,r=.5,de=null){
   const N=Math.max(0,Math.ceil(r/LADO-.25)),prende=E.clima.prende||1;let vapor=0;
   for(let i=-N;i<=N;i++)for(let j=-N;j<=N;j++){
    const x=p.x+i*LADO,z=p.z+j*LADO;if(Math.hypot(i,j)*LADO>r+.5)continue;const c=casilla(x,z);if(!c||p.y>Math.max(c.y,c.nivel)+r+1)continue;const f=fuerza*(1-.35*Math.hypot(i,j)/(N+1));
    if(e.calor>.5){if(c.hielo>0){vapor+=Math.min(c.hielo,f*.05)*4;if(!c.honda)c.moja=lim(c.moja+c.hielo*.4);c.hielo=Math.max(0,c.hielo-f*.05)}else if(c.moja>.05||c.honda){vapor+=Math.min(c.honda?1:c.moja,f*.04)*4;c.moja=Math.max(0,c.moja-f*.045)}else if(c.quema>.05)c.fuego=lim(c.fuego+f*.055*Math.min(1,c.quema)*prende)}
    if(e.agua>.45&&e.calor>-.5){if(c.fuego>0){vapor+=Math.min(c.fuego,f*.09)*3;c.fuego=Math.max(0,c.fuego-f*.09)}c.moja=lim(c.moja+f*.05*e.agua)}
    if(e.calor<-.5){c.fuego=Math.max(0,c.fuego-f*.08);c.hielo=lim(c.hielo+f*(c.honda||c.moja>.15?.085:.03));}
    if(e.solido>.6&&f>7)c.grieta=lim(c.grieta+f*.02);
    if(e.viento>.5&&c.fuego>.15)c.fuego=lim(c.fuego+.02*f*c.quema)
   }
   if(e.viento>.5)for(const n of nubes)if(V.dist(n.p,p)<n.r+r+.6)n.t+=.35;
   if(e.electrico>.5)descarga(p.x,p.z,fuerza*.5,de);
   if(vapor>.5)nube(V.de(p.x,Math.max(p.y,suelo(p.x,p.z))+.6,p.z),.8+.16*vapor,.35+.1*vapor,'vapor')
  }
  // ---- objetos ----
  function pon(tipo,x,z,k=1,extra={}){
   const d=DATOS.objetos[tipo],o={id:'o'+ ++num,tipo,...d,r:d.radio*k,alto:d.alto*k,masa:d.masa*k**3,vida:d.vida*k**2,max:d.vida*k**2,k,p:V.de(x,sitio.altura(x,z),z),v:V.de(),gira:azar()*6.28,fuego:0,t:0,vuela:false,...extra};objetos.push(o);avisos.di('objeto',{objeto:o});return o
  }
  const quita=o=>{const i=objetos.indexOf(o);if(i>=0)objetos.splice(i,1);o.fuera=true};
  // Lo que le hace un golpe depende de qué está hecho: por debajo de su dureza, nada. parte: en un chorro, lo que toca en este instante
  function daña(o,fuerza,dir,e,{tipo=null,parte=1}={}){
   const M=DATOS.materiales[o.material]||DATOS.materiales.roca,fz=fuerza*(M.tipos[tipo]??1)*(o.vida<o.max*.5?M.fragil:1);
   if(o.fuera)return false;if(e?.calor>.5&&o.arde){o.fuego=lim(o.fuego+fuerza*parte*.05)}if(e?.agua>.5)o.fuego=Math.max(0,o.fuego-fuerza*parte*.1);
   if(o.empuja&&dir){o.v.x+=dir.x*fz*parte*9/o.masa;o.v.z+=dir.z*fz*parte*9/o.masa}
   if(fz<M.dureza){avisos.di('objetoToca',{objeto:o,fuerza:0,rebota:true,continuo:parte<1});return false}o.vida-=fz*parte;o.recibido=(o.recibido||0)+fz*parte;
   if(o.vida>0){avisos.di('objetoToca',{objeto:o,fuerza:fz,continuo:parte<1});return false}
   rompe(o,dir);return true
  }
  function rompe(o,dir){
   if(o.fuera)return;quita(o);avisos.di('objetoRompe',{objeto:o,dir});if(o.solido&&!o.arde)nube(V.de(o.p.x,o.p.y+o.alto*.4,o.p.z),.7*o.k+.5*o.r,.4,'polvo');
   if(o.deja&&o.trozos&&objetos.length<34)for(let i=0;i<o.trozos;i++){const a=i/o.trozos*6.28+o.gira,x=pon(o.deja,o.p.x+Math.sin(a)*o.r*.6,o.p.z+Math.cos(a)*o.r*.6,(o.deja==='cascote'?.8:.75)+.3*azar());x.v.x=Math.sin(a)*2+(dir?dir.x*3:0);x.v.z=Math.cos(a)*2+(dir?dir.z*3:0)}
  }
  function mueveObjetos(dt){
   for(const o of [...objetos]){
    o.t+=dt;if(o.vuela)continue;if(o.dura&&o.t>o.dura){quita(o);avisos.di('objetoFin',{objeto:o});continue}
    const v=Math.hypot(o.v.x,o.v.z);if(v>.05){const f=Math.max(0,v-dt*7*agarre(o.p.x,o.p.z))/v;o.v.x*=f;o.v.z*=f;o.p.x+=o.v.x*dt;o.p.z+=o.v.z*dt;o.gira+=v*dt*.8;for(const c of contactos(o.p,o.r*.8,o.alto,o)){o.p.x+=c.nx*c.mete;o.p.z+=c.nz*c.mete;o.v.x*=.4;o.v.z*=.4}}
    const h=sitio.altura(o.p.x,o.p.z);if(o.p.y>h+.01){o.v.y-=16*dt;o.p.y=Math.max(h,o.p.y+o.v.y*dt)}else{o.p.y=h;o.v.y=0}
    if(o.fuego>0){const c=casilla(o.p.x,o.p.z);o.vida-=dt*2.2*o.fuego;o.fuego=lim(o.fuego+dt*(E.clima.apaga?-.3*E.clima.apaga:.12));if(c&&!c.honda&&c.moja<.2)c.fuego=Math.max(c.fuego,.4);if(o.vida<=0)rompe(o,null)}
   }
  }
  // ---- cada décima de segundo: el fuego corre y se gasta, lo mojado se seca, el hielo se derrite ----
  function late(dt){
   const c=E.clima;let ardiendo=0;for(const q of casillas.values())if(q.fuego>.12)ardiendo++;
   for(const q of [...casillas.values()]){
    if(q.fuego>0){
     q.quema=Math.max(0,q.quema-dt*.24*q.fuego);q.fuego=q.quema<=0||q.moja>.35?Math.max(0,q.fuego-dt*1.2):lim(q.fuego+dt*(.1-(c.apaga||0)*.35));
     if(q.fuego>.5&&ardiendo<MAX_FUEGO&&azar()<dt*.22*(c.prende||1)){const [i,j]=VECINAS[Math.floor(azar()*4)],v=casilla(q.x+i,q.z+j);if(v&&!v.honda&&v.fuego<=0&&v.moja<.15&&v.hielo<.1&&v.quema>.5){v.fuego=.18;ardiendo++}}
    }
    if(q.moja>0)q.moja=Math.max(0,q.moja-dt*(.012+(c.seca||0)*.5));if(q.hielo>0){q.hielo=Math.max(0,q.hielo-dt*(.028-(c.hiela?.02:0)+(c.seca||0)*.3));if(q.hielo<=0&&!q.honda)q.moja=Math.max(q.moja,.3)}
    if(c.moja&&!q.honda)q.moja=Math.min(.75,q.moja+dt*c.moja);if(c.hiela&&q.moja>.2)q.hielo=lim(q.hielo+dt*c.hiela);
    q.carga=Math.max(0,q.carga-dt);if(!q.carga)q.potencia=0;
    if(q.fuego<=0&&q.moja<=0&&q.hielo<=0&&q.carga<=0&&q.grieta<=0&&q.quema>=(ARDE[q.base]??.3))casillas.delete(q.k)
   }
   for(let i=nubes.length-1;i>=0;i--){const n=nubes[i];n.t+=dt;n.r+=dt*.12;n.p.x+=Math.sin(E.vientoDir)*(c.viento||.15)*dt*.5;n.p.z+=Math.cos(E.vientoDir)*(c.viento||.15)*dt*.5;if(n.t>n.dura*.5)n.densidad-=dt*.8/n.dura*2;if(n.densidad<=.03)nubes.splice(i,1)}
  }
  function ponClima(id){const d=DATOS.climas[id]||DATOS.climas.despejado,otro=E.climaId!==id;E.clima=d;E.climaId=id;E.proximoRayo=E.t+(d.rayos||0);if(otro)avisos.di('clima',{id,clima:d})}
  function avanza(dt){
   E.t+=dt;mueveObjetos(dt);if(++paso%CADA===0)late(dt*CADA);const c=E.clima;
   if(c.moja&&paso%30===0)for(let i=0;i<5;i++){const a=azar()*6.28,r=radio*Math.sqrt(azar());casilla(centro.x+Math.sin(a)*r,centro.z+Math.cos(a)*r)}   // charcos
   if(c.rayos){if(!E.rayo&&E.t>E.proximoRayo){const a=azar()*6.28,r=radio*.8*Math.sqrt(azar()),x=centro.x+Math.sin(a)*r,z=centro.z+Math.cos(a)*r;E.rayo={p:V.de(x,suelo(x,z),z),t:1.3};avisos.di('rayoAviso',{p:E.rayo.p,t:1.3})}
    if(E.rayo&&(E.rayo.t-=dt)<=0){const p=E.rayo.p;E.rayo=null;E.proximoRayo=E.t+c.rayos*(.6+.8*azar());return {rayo:p}}}
   return null
  }
  ponClima(clima);
  return Object.assign(E,{mira,casilla,suelo,hondo,agarre,contactos,camino,ve,nube,toca,descarga,pon,quita,daña,rompe,avanza,ponClima,mojada:(x,z)=>mojada(mira(x,z),x,z),
   // Peligros del suelo en un punto: fuego y corriente
   peligro(x,z){const c=mira(x,z);return c&&(c.fuego>.2||c.carga>0)?c:null}})
 }
 COMBATE.creaEntorno=creaEntorno
})();

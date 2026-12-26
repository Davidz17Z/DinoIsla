// Los que pelean: medidas, recursos y movimiento con inercia (CreatureController, MovementController, HurtboxSystem, StaminaSystem, EnergySystem).
// Todos obedecen a lo mismo, «orden», la dé el jugador o la inteligencia artificial.
(()=>{
 const {DATOS,REGLAS,V,lim,mez,ang}=COMBATE,G=14.8,BAJA=1.3;
 // Cuánto se puede andar mientras se hace cada clase de ataque
 const PASEA={proyectil:.72,golpe:.55,flujo:.42,agarre:.55,barrera:.5,ilusion:1};
 const ordenNueva=()=>({mx:0,mz:0,corre:false,sube:false,baja:false,guardia:false,manten:false,respira:false,forzar:false,salta:false,esquiva:false,cancela:false,concentra:false,mov:null,hacia:null,apunta:null,objetivo:null});
 // especie: id de datos/especies.json; ficha: la de datos/pokemon (medidas, velocidad, salto, peso)
 // individuo: {nivel, iv, ev, naturaleza, habilidad} de este ejemplar; forma: otra forma de su especie
 function creaLuchador(especie,ficha,{id,equipo=0,p,cara=0,control=null,movimientos,ajustes={},individuo,forma,...x}={}){
  const S=COMBATE.stats,e=S.forma({...DATOS.especies[especie],...ajustes},forma),yo=S.individuo(e,individuo),stats=S.calcula(e.base,yo),A=DATOS.anatomias[e.anatomia],cap=ficha.capacidades||{},R=REGLAS.recursos,c=ficha.cuerpo;
  const l={id,especie,equipo,control,nombre:x.nombre||ficha.nombre,ficha,perfil:e,anatomia:A,tipos:e.tipos,alto:c.alto,radio:c.radio,pecho:c.pecho||c.alto*.6,masa:e.fisico?.masa||cap.masa||40,individuo:yo,nivel:yo.nivel,stats,habilidad:yo.habilidad,etapas:{},tEtapas:{},efectivas:stats,at:null,
   velocidad:ficha.velocidad*1.12,salto:(cap.salto||5)*1.12,vuela:!!A.vuela,flota:A.vuela&&cap.levita?cap.flota??.34:0,nada:cap.velocidadNado||0,
   movs:(movimientos||e.movimientos).slice(0,4),personalidad:e.personalidad,
   p:V.copia(p),v:V.de(),cara,giro:0,mira:null,orden:ordenNueva(),cola:null,pose:'pie',tPose:0,suelo:true,aire:0,tAire:0,brinco:false,saltos:0,volando:false,
   max:{vida:stats.ps,energia:R.energia.max,aguante:R.aguante.max,concentracion:R.concentracion.max,estabilidad:R.estabilidad.max},
   accion:null,recargas:{},esquiva:null,esquivas:0,tEsquiva:9,guardia:null,estados:{},llenan:{},resisten:{},
   sinAguante:0,agotado:false,sinGolpe:9,temple:0,ventaja:0,contra:0,congela:0,seguidos:0,tSeguido:0,desgaste:0,combo:0,tCombo:9,respirando:0,cansado:0,ultimo:null,inmortal:false,ko:false,campo:null,danioHecho:0};
  S.recalcula(null,l);l.p.y+=l.flota;l.rec={vida:l.max.vida,energia:l.max.energia,aguante:l.max.aguante,concentracion:R.concentracion.inicio,estabilidad:l.max.estabilidad};return l
 }
 // Cajas donde se le puede dar: cápsulas según su anatomía y su postura
 function cajas(l){
  const caido=l.pose==='suelo'||l.pose==='ko',k=l.esquiva&&l.esquiva.t>=REGLAS.esquiva.fina[0]&&l.esquiva.t<REGLAS.esquiva.fina[1]?REGLAS.esquiva.cuerpo:1,s=Math.sin(l.cara),c=Math.cos(l.cara),y=l.p.y;
  if(caido)return [{parte:'torso',a:V.de(l.p.x-s*l.alto*.3,y+l.radio*.6,l.p.z-c*l.alto*.3),b:V.de(l.p.x+s*l.alto*.3,y+l.radio*.6,l.p.z+c*l.alto*.3),r:l.radio*.8}];
  return l.anatomia.cajas.map(([parte,h0,h1,r,d])=>({parte,a:V.de(l.p.x+s*d*l.alto,y+h0*l.alto,l.p.z+c*d*l.alto),b:V.de(l.p.x+s*d*l.alto,y+h1*l.alto,l.p.z+c*d*l.alto),r:l.radio*r*k}))
 }
 const centro=l=>V.de(l.p.x,l.p.y+l.pecho,l.p.z),adelante=l=>V.de(Math.sin(l.cara),0,Math.cos(l.cara));
 const enPie=l=>l.pose==='pie'&&!l.ko,puede=l=>enPie(l)&&!l.estados.congelacion?.activa&&!l.estados.sueño?.activa&&!(l.corte>0);
 // Gasta aguante; devuelve false si no queda nada
 function cansa(l,n){if(l.sinCoste)return true;if(l.rec.aguante<=0)return false;l.rec.aguante=Math.max(0,l.rec.aguante-n*(l.estados.quemadura?.activa?DATOS.estados.quemadura.aguante:1));l.sinAguante=REGLAS.recursos.aguante.espera;if(l.rec.aguante<=0)l.agotado=true;return true}
 // Cansancio de 0 a 1: lo usan la velocidad, las recuperaciones y las animaciones. Tiene tope: nunca hunde del todo a nadie
 const cansancio=l=>lim(.75*lim(1-l.rec.aguante/45)+.25*lim(1-l.rec.energia/22)+(l.agotado?.3:0));
 function recursos(b,l,dt){
  const R=REGLAS.recursos,co=l.rec.vida<l.max.vida*REGLAS.coraje.vida,quieto=Math.hypot(l.v.x,l.v.z)<.4&&!l.accion,r=l.rec,resp=l.respirando;
  r.energia=Math.min(l.max.energia,r.energia+dt*l.at.regenera*(R.energia.sube*(quieto?R.energia.quieto:1)*(l.accion?.4:1)*(co?REGLAS.coraje.energia:1)+resp*R.energia.respira*COMBATE.habilidades.respira(b,l)));
  if((l.sinAguante-=dt)<=0)r.aguante=Math.min(l.max.aguante,r.aguante+dt*l.at.resuello*(R.aguante.sube*(l.guardia?.35:1)*(l.estados.veneno?.activa?DATOS.estados.veneno.aguanteSube:1)+resp*R.aguante.respira));
  if(l.agotado&&r.aguante>R.aguante.agotado)l.agotado=false;
  if(!(b.concentrado&&b.concentrado===l))r.concentracion=Math.min(l.max.concentracion,r.concentracion+dt*R.concentracion.sube*(resp?2:1));
  if((l.sinGolpe+=dt)>R.estabilidad.espera)r.estabilidad=Math.min(l.max.estabilidad,r.estabilidad+dt*R.estabilidad.sube*l.at.equilibrio*(co?REGLAS.coraje.estabilidad:1)*(1-REGLAS.cansancio.estabilidad*l.cansado));
  l.cansado=mez(l.cansado,cansancio(l),1-Math.exp(-dt*2.5));for(const k in l.recargas)l.recargas[k]=Math.max(0,l.recargas[k]-dt);
  for(const k of ['temple','ventaja','contra','corte'])l[k]=Math.max(0,(l[k]||0)-dt);
  if((l.tSeguido-=dt)<=0)l.seguidos=0;l.desgaste=Math.max(0,l.desgaste-dt*.22);l.tCombo+=dt;if((l.tEsquiva+=dt)>1.5)l.esquivas=0
 }
 // Cuánto corre ahora: cansancio, estados, agua, guardia
 function rapidez(b,l){
  const e=l.estados,C=REGLAS.cansancio;let k=1-C.velocidad*l.cansado-C.vidaBaja*lim(1-l.rec.vida/(l.max.vida*.3));
  if(e.paralisis?.activa)k*=DATOS.estados.paralisis.velocidad;if(l.llenan.congelacion>0)k*=1-DATOS.estados.congelacion.frena*lim(l.llenan.congelacion);if(l.guardia)k*=REGLAS.guardia.velocidad;
  const h=l.suelo?b.entorno.hondo(l.p.x,l.p.z):0;if(h>.05&&!l.vuela)k*=l.nada&&h>l.alto*.5?l.nada/l.velocidad:1-.5*lim(h/(l.alto*.6));return k
 }
 // ---- el impulso hacia un rival (reglas.json, «persigue») ----
 // El punto de su cuerpo que queda más cerca de «p»: ahí se va, no a su centro
 function sobre(v,p){let m=null;for(const c of cajas(v)){const ab=V.resta(c.b,c.a),n=V.punto(ab,ab),t=n?lim(V.punto(V.resta(p,c.a),ab)/n):0,q=V.suma(c.a,ab,t),d=V.dist(p,q)-c.r;if(!m||d<m.d)m={d,p:q,r:c.r,parte:c.parte}}return m}
 function impulsa(b,l,dt){
  const q=l.impulso,R=REGLAS.persigue,v=q.v,c=centro(l),s=sobre(v,c),fin=(llega,por)=>{l.impulso=null;const k=llega?.14:.35;l.v=V.esc(q.d,R.velocidad*k);if(llega){l.v.y=Math.max(l.v.y,.6);l.cuelga=b.t+R.cuelga}b.avisos.di('persigueFin',{l,v,llega,por})};
  q.t+=dt;if(v.ko||q.t>=R.dura)return fin(false,'lejos');// llegar es tenerlo al alcance: o cerca de su cuerpo, o ya pegado a él (los cuerpos no se atraviesan, y a uno ancho no se le puede arrimar más)
  const pega=V.plano(l.p,v.p)<hueco(l,v)+.12&&c.y>v.p.y-.35&&c.y<v.p.y+v.alto+.2;if((pega||s.d<l.radio+R.para)&&!(q.lado&&q.t<R.arco))return fin(true);
  // justo debajo no se sube a ciegas: primero se abre hacia un lado y desde ahí se llega al costado
  const meta=V.copia(s.p),k=q.lado?Math.max(0,1-q.t/R.arco):0;if(k){meta.x+=q.lado.x*(v.radio+1.7)*k;meta.z+=q.lado.z*(v.radio+1.7)*k}
  q.d=V.hacia(q.d,V.norm(V.resta(meta,c)),R.gira*(q.lado&&q.t<R.arco*1.6?2.4:1)*dt);const w=R.velocidad*(1-.35*q.t/R.dura);
  if(b.entorno.camino(c,V.suma(c,q.d,l.radio+w*dt+.1),l.radio*.45))return fin(false,'choca');
  l.v=V.esc(q.d,w);l.p.x+=l.v.x*dt;l.p.y+=l.v.y*dt;l.p.z+=l.v.z*dt;l.suelo=false;l.aire+=dt;l.metaY=undefined;l.cara=ang(Math.atan2(v.p.x-l.p.x,v.p.z-l.p.z),0)
 }
 function mueve(b,l,dt){
  const o=l.orden,A=l.anatomia,E=b.entorno,R=REGLAS,libre=puede(l),a=l.accion,antes=V.copia(l.p);
  let mx=o.mx,mz=o.mz;const m=Math.hypot(mx,mz);if(m>1){mx/=m;mz/=m}
  if(l.estados.confusion?.activa&&m>.05){const g=DATOS.estados.confusion.desvio*Math.sin(b.t*1.7+l.p.x),c=Math.cos(g),s=Math.sin(g);[mx,mz]=[mx*c+mz*s,mz*c-mx*s]}
  const respira=libre&&o.respira&&l.suelo&&!a&&!l.guardia&&!l.esquiva;l.respirando=mez(l.respirando,respira?1:0,1-Math.exp(-dt*(respira?4:12)));if(l.respirando<.02)l.respirando=0;
  const freno=respira?0:a?Math.min(1,(a.mov.pasea??PASEA[a.mov.forma]??.15)*(l.suelo?1:1.45)*(A.pesado?.75:1)):1;if(!libre||l.esquiva)mx=mz=0;
  const corre=libre&&o.corre&&m>.3&&!a&&!l.guardia&&!l.agotado&&l.rec.aguante>1;l.corre=corre;if(corre)cansa(l,dt*R.recursos.aguante.correr);
  const lado_=libre&&l.mira==='fija'&&!corre&&m>.05?(q=>q>=0?mez(R.paso.lado,1,q):mez(R.paso.lado,R.paso.atras,-q))((mx*Math.sin(l.cara)+mz*Math.cos(l.cara))/Math.min(1,m)):1,v=l.velocidad*l.at.marcha*rapidez(b,l)*freno*lado_*(corre?A.correr:1),tx=mx*v,tz=mz*v,agarra=l.suelo?E.agarre(l.p.x,l.p.z):1;
  // ---- hacia los lados: acelera y frena con peso; en el aire apenas se corrige ----
  if(l.pose==='volando'||l.impulso){}
  else if(l.avanza||l.acerca){}   // un golpe o una embestida lo lleva: ver movimientos.js
  else{const quiere=Math.hypot(tx,tz)>.05,k=1-Math.exp(-dt*(!l.suelo&&!l.volando?A.aire:quiere?A.acelera:A.frena)*l.at.agilidad*agarra*(l.pose==='pie'?1:.45));l.v.x+=(tx-l.v.x)*k;l.v.z+=(tz-l.v.z)*k}
  if(!l.avanza&&!l.esquiva&&!l.impulso){l.p.x+=l.v.x*dt;l.p.z+=l.v.z*dt}
  // ---- esquiva: un desplazamiento real que arranca fuerte y se apaga ----
  if(l.esquiva){
   const q=l.esquiva,D=R.esquiva.dura,f=t=>1-Math.pow(1-lim(t/D),2.4),d=(f(q.t+dt)-f(q.t))*q.largo;q.t+=dt;l.p.x+=q.x*d;l.p.z+=q.z*d;l.v.x=q.x*d/dt*.4;l.v.z=q.z*d/dt*.4;if(q.t>=D){l.esquiva=null;l.tEsquiva=0}
  }
  // ---- campos de gravedad y viento ----
  let peso=E.clima.gravedad||1;l.campo=null;for(const c of b.ataques)if(c.forma==='campo'){const d=V.dist(c.p,centro(l));if(d<c.r){peso*=c.mov.ligero;l.campo=c;if(l.equipo!==c.equipo&&d>.3){const t=c.mov.arrastra*(1-d/c.r*.5)*dt*(l.suelo?.7:1.3)*Math.min(1.4,60/l.masa+.35);l.v.x+=(c.p.x-l.p.x)/d*t;l.v.z+=(c.p.z-l.p.z)/d*t}}}
  // ---- arriba y abajo ----
  const piso=()=>Math.max(E.suelo(l.p.x,l.p.z,l.p.y-l.flota+.35),l.nada||l.vuela?(E.sitio.agua(l.p.x,l.p.z)>E.sitio.altura(l.p.x,l.p.z)?E.sitio.agua(l.p.x,l.p.z)-(l.vuela?0:l.alto*.55):-1e9):-1e9)+(l.pose==='pie'?l.flota:0);
  if(libre&&l.vuela&&!l.suelo&&o.sube&&l.aire>.16&&!l.agotado)l.volando=true;
  if(l.volando&&(!libre&&l.pose!=='pie'||l.agotado||o.baja))l.volando=false;
  let h=piso();
  if(l.impulso)impulsa(b,l,dt);
  else if(l.volando){
   const techo=Math.min(h+A.techo-l.flota,Math.max(h,(E.sitio.techo?.(l.p.x,l.p.z)??1e9)-l.alto-.25)),meta=o.sube?techo:Math.min(techo,Math.max(l.metaY??l.p.y,h+.9));if(o.sube)l.metaY=Math.min(techo,l.p.y+.25);cansa(l,dt*R.recursos.aguante.volar);l.v.y+=((meta-l.p.y)*26-l.v.y*8.5)*dt;l.v.y=lim(l.v.y,-7,4.6);l.p.y+=l.v.y*dt;l.suelo=false;l.aire+=dt
  }else if(!l.suelo||l.v.y>0){
   // un toque corto es un saltito y mantener, el salto entero. Atacar en el aire lo deja un momento colgado: da tiempo a apuntar
   if(l.v.y<1.5||l.pose!=='pie')l.brinco=false;const corto=l.brinco&&l.control==='jugador'&&!o.sube,cuelga=a&&!l.pica&&a.fase<3&&l.pose==='pie'&&l.v.y<1.6&&l.tAire<R.aire.cuelga;
   l.metaY=undefined;const pica=l.pica||0,espera=l.cuelga>b.t&&l.pose==='pie'&&!l.pica,g=G*peso*(cuelga?.28:espera?.16:l.v.y<0?BAJA:o.baja||corto?1.9:1);if(cuelga){l.tAire+=dt;if(l.v.y<-1.1)l.v.y+=(-1.1-l.v.y)*Math.min(1,dt*13)}
l.p.y+=l.v.y*dt-g*dt*dt/2;l.v.y-=g*dt;if(pica)l.v.y=Math.min(l.v.y,-pica);l.aire+=dt
  }
  // ---- escenario ----
  if(l.p.x!==antes.x||l.p.z!==antes.z){
   if(l.suelo){   // cuesta demasiado empinada: no se sube andando
    const h1=E.suelo(l.p.x,l.p.z,l.p.y-l.flota+.35),d=Math.hypot(l.p.x-antes.x,l.p.z-antes.z),sube=h1-(l.p.y-l.flota);if(sube>d*1.15+.02&&sube>.05){l.p.x=antes.x;l.p.z=antes.z;l.v.x*=.2;l.v.z*=.2}
   }
   for(const c of E.contactos(V.de(l.p.x,l.p.y-l.flota+.02,l.p.z),l.radio*.85,l.alto)){
    const van=-(l.v.x*c.nx+l.v.z*c.nz);if(c.objeto&&l.pose==='pie'&&van>.02&&b.arrolla(l,c.objeto,Math.max(van,Math.hypot(tx,tz))))continue;l.p.x+=c.nx*c.mete;l.p.z+=c.nz*c.mete;if(c.objeto?.empuja&&van>1){c.objeto.v.x-=c.nx*van*Math.min(1,l.masa/c.objeto.masa)*.7;c.objeto.v.z-=c.nz*van*Math.min(1,l.masa/c.objeto.masa)*.7}
    if(van>0){l.v.x+=c.nx*van;l.v.z+=c.nz*van;if(l.pose==='volando'&&van>3)b.contraPared(l,van,c)}
   }
   const dx=l.p.x-E.centro.x,dz=l.p.z-E.centro.z,d=Math.hypot(dx,dz);if(d>E.radio){l.p.x=E.centro.x+dx/d*E.radio;l.p.z=E.centro.z+dz/d*E.radio;const s=(l.v.x*dx+l.v.z*dz)/d;if(s>0){l.v.x-=dx/d*s;l.v.z-=dz/d*s}}
   E.sitio.limite?.(l.p,l.v,l.radio*.85+.1)
  }
  {const t=E.sitio.techo?.(l.p.x,l.p.z);if(t!==undefined&&l.p.y+l.alto>t-.08){l.p.y=t-.08-l.alto;if(l.v.y>0)l.v.y=0}}   // bajo techo de piedra
  h=piso();
  if(l.p.y<=h){const cae=-l.v.y;l.p.y=h;if(!l.suelo||l.v.y<0){l.v.y=0;if(!l.suelo){l.suelo=true;l.saltos=l.impulsos=0;l.rehecho=false;l.impulso=null;l.aire=l.tAire=0;l.brinco=false;l.volando=false;b.toca(l,cae)}}}
  else if(l.suelo){if(l.p.y-h<Math.max(.06,Math.hypot(l.v.x,l.v.z)*dt*1.3+.02)&&l.v.y<=0)l.p.y=h;else{l.suelo=false;l.aire=0}}
  // ---- hacia dónde mira ----
  const blanco=a||l.guardia||respira?o.apunta:null;let quiere=l.cara;
  if(a&&a.fijo!=null)quiere=a.fijo;else if(blanco&&(!a||a.sigueApunta))quiere=Math.atan2(blanco.x-l.p.x,blanco.z-l.p.z);else if(!a&&Math.hypot(mx,mz)>.1)quiere=(!corre&&o.apunta&&l.mira==='fija')?Math.atan2(o.apunta.x-l.p.x,o.apunta.z-l.p.z):Math.atan2(mx,mz);else if(!a&&o.apunta&&libre)quiere=Math.atan2(o.apunta.x-l.p.x,o.apunta.z-l.p.z);
  if(libre||a){const falta=ang(quiere,l.cara),vivo=a&&a.fase<2?A.pesado?1.8:2.6:a?1.25:1,max=A.gira*l.at.agilidad*vivo*dt,g=lim(falta*Math.min(1,dt*A.gira*1.6*Math.max(1,vivo*.8)),-max,max);l.giro=g/dt;l.cara=ang(l.cara+g,0)}else l.giro=0
 }
 // Dos cuerpos no caben en el mismo sitio: se apartan según su peso
 // Lo cerca que pueden estar dos cuerpos. Uno enorme y de patas largas pide más («holgura»), para que no se le meta nadie dentro del dibujo; al atacar se cierra
 const hueco=(x,y)=>{const h=Math.max(x.anatomia?.holgura||0,y.anatomia?.holgura||0),q=x.avanza||y.avanza||x.accion?.mov.forma==='golpe'||y.accion?.mov.forma==='golpe';return (x.radio+y.radio)*1.12+h*(q?.45:1)};
 function separa(b,dt){
  const L=b.luchadores;for(let i=0;i<L.length;i++)for(let j=i+1;j<L.length;j++){const x=L[i],y=L[j];if(x.ko||y.ko)continue;const min=hueco(x,y),dx=x.p.x-y.p.x,dz=x.p.z-y.p.z,d=Math.hypot(dx,dz);if(d>=min||x.p.y>=y.p.y+y.alto*.9||y.p.y>=x.p.y+x.alto*.9)continue;
   const nx=d>1e-6?dx/d:1,nz=d>1e-6?dz/d:0,q=Math.min(min-d,9*dt),k=lim(y.masa/(x.masa+y.masa),.08,.92);x.p.x+=nx*q*k;x.p.z+=nz*q*k;y.p.x-=nx*q*(1-k);y.p.z-=nz*q*(1-k)}
 }
 Object.assign(COMBATE,{creaLuchador,ordenNueva,cajas,centro,adelante,puede,enPie,cansa,recursos,mueve,separa,hueco,sobre,GRAVEDAD:G})
})();

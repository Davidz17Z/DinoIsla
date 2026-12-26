// Los ataques cuando ya están en el mundo: golpes que barren, proyectiles, chorros, ondas, barreras, ilusiones, campos y objetos lanzados
// (HitboxSystem, AttackInteractionSystem). Todo se comprueba entre la posición de antes y la de ahora: nada atraviesa a nadie por ir deprisa.
(()=>{
 const {DATOS,REGLAS,V,PASO,lim,mez,ang,segmentos,elemento,choque,afinidad,cajas,centro,adelante,claseDe,stats}=COMBATE;
 COMBATE.ataques=b=>{
  const E=b.entorno,A=b.ataques,otros=(l,eq=l.equipo)=>b.luchadores.filter(x=>x.equipo!==eq&&!x.ko);
  const boca=l=>{const f=adelante(l);return V.de(l.p.x+f.x*(l.radio+.18),l.p.y+l.pecho,l.p.z+f.z*(l.radio+.18))};
  const nuevo=(forma,l,a,x)=>{const m=a.mov,o={id:b.nuevoId(),forma,mov:m,tipo:a.tipo,e:elemento(a.tipo),de:l,autor:l,emite:emite(l,m),equipo:l.equipo,t:0,dados:new Set(),r:m.radio,...x};A.push(o);a.vivo?.push(o);b.avisos.di('ataque',{ataque:o});return o};
  const quita=(o,motivo)=>{if(o.fin)return;o.fin=true;b.avisos.di('ataqueFin',{ataque:o,motivo})};
  // Dirección hacia donde se apunta, con el error propio del ataque y de quien lo lanza
  function rumbo(l,a,de,extra=0){
   const m=a.mov,q=l.orden.apunta,f=adelante(l);let d=q?V.norm(V.resta(q,de)):f;if(V.punto(V.norm(V.de(d.x,0,d.z)),f)<.3)d=V.norm(V.de(f.x,d.y*.5,f.z));   // nunca sale hacia la espalda
   let yerra=(1-(m.precision??.99))*.9+(l.estados.confusion?.activa?DATOS.estados.confusion.punteria:0)+.03*l.cansado+extra;yerra/=stats.factor('precision',l.etapas.precision||0);if(yerra>0)d=V.norm(V.suma(d,V.de(b.azar.campana(),b.azar.campana()*.6,b.azar.campana()),yerra));return d
  }
  // «emite»: la fuerza con la que sale de él, según su Ataque o su Ataque Especial. Cuenta en los choques, las barreras, las luchas de rayos y lo que
  // rompe; el daño lo hace la fórmula con las estadísticas de los dos, así que allí se quita
  const emite=(l,m)=>!l.at?1:claseDe(m,m.fisico)==='fisico'?l.at.fuerza:l.at.emision,obra=()=>b.obra||1;
  const poder=(l,a)=>emite(l,a.mov)*a.mov.potencia*(1+(a.mov.cargaPotencia||0)*a.carga)*(a.desdeAire?1.15:1);

  // ---- al empezar a ejecutar ----
  function lanza(l,a){
   const m=a.mov,f=adelante(l),de=boca(l);a.fijo=l.cara;
   switch(m.forma){
    case 'golpe':{   // avanza hacia el rival si lo tiene delante y a tiro, pero ya no corrige el rumbo: apartarse a tiempo lo hace fallar
     const v=b.cercano(l,m.avance+m.alcance+1.2,1),alcance=m.alcance*(l.alto/(l.anatomia.pesado?3.7:l.alto>1.2?1.85:.72)),hueco=v?V.plano(l.p,v.p)-(l.radio+v.radio)*.86:9;a.alcance=alcance;a.antes=null;
     // si el rival es más bajo (o más alto) que el golpe, el puño baja a buscarlo: sin esto, un Pokémon alto le pasaba por encima a uno pequeño
     {const g=m.golpe.reduce((x,y)=>y[2]>=x[2]?y:x)[1],y0=m.pica&&!l.suelo?Math.max(E.suelo(l.p.x,l.p.z)+l.flota,l.p.y-m.pica*m.tiempos[2]):l.p.y,y=y0+g*l.alto;a.dy=v?lim(lim(y,v.p.y+v.alto*.3,v.p.y+v.alto*.85)-y,-g*l.alto-l.flota+.08,.85*l.alto):0}a.largo=v?lim(hueco,0,m.avance):m.avance*.55;a.dv=v&&!l.suelo?lim(v.p.y+v.pecho*.6-l.p.y-l.alto*.4,-3,.5):0;
     if(v){a.fijo=Math.atan2(v.p.x-l.p.x,v.p.z-l.p.z);const g=ang(a.fijo,l.cara);l.cara=ang(l.cara+lim(g,-.45,.45),0);a.fijo=l.cara}l.avanza=true;if(m.pica&&!l.suelo)l.pica=m.pica;break}
    case 'carga':{
     const o=l.orden,libre=Math.hypot(o.mx,o.mz)>.35,q=o.apunta;let d=m.guiaPorMovimiento&&libre&&l.control==='jugador'?V.norm(V.de(o.mx,0,o.mz)):q?V.norm(V.resta(V.de(q.x,l.suelo?l.p.y:q.y-l.pecho,q.z),l.p)):f;if(l.suelo)d=V.norm(V.de(d.x,0,d.z));else d=V.norm(V.de(d.x,lim(d.y,-.7,.45),d.z));
     if(a.meta){const y=l.suelo?0:lim((a.meta.y-l.pecho*.55-l.p.y)/Math.max(1,V.plano(a.meta,l.p)),-.7,.45);d=V.norm(V.de(a.meta.x-l.p.x,0,a.meta.z-l.p.z));if(!l.suelo){d=V.norm(V.de(d.x,y,d.z));if(y<-.1)l.volando=false}}
     a.dir=d;a.hecho=0;a.persigue=!a.meta&&(!libre||l.control!=='jugador');l.avanza=true;l.cara=a.fijo=Math.atan2(d.x,d.z);if(m.limpia){for(const c of A)if(c.forma==='campo'&&c.equipo!==l.equipo&&V.dist(c.p,l.p)<c.r)quita(c,'barrido')}break}
    case 'proyectil':a.salen=0;break;
    case 'flujo':a.chorro=nuevo('flujo',l,a,{o:de,d:rumbo(l,a,de),largo:.2,cola:0,sale:true,tic:0,potencia:poder(l,a),suelta(){this.sale=false}});a.sostiene=!!m.maximo;break;
    case 'onda':nuevo('onda',l,a,{p:V.copia(l.p),radio:l.radio,antes:l.radio,fuerza:poder(l,a)});E.toca(elemento(a.tipo),l.p,10,1.2,l);l.congela=.05;break;
    case 'barrera':{const k=(1-m.desgaste*Math.min(1.7,l.desgaste))*l.at.contencion;l.desgaste=Math.min(2.2,l.desgaste+1);const fz=Math.max(6,m.aguanta*k);a.sostiene=true;nuevo('barrera',l,a,{p:centro(l),r:m.radio*(.5+.42*l.alto),fuerza:fz,fuerza0:fz,suelta(){quita(this,'fin')}});break}
    case 'ilusion':dobla(l,a);break;
    case 'agarre':agarra(l,a);break;
    case 'campo':{const q=l.orden.apunta||V.suma(l.p,f,4),d=lim(V.plano(l.p,q),1.5,m.alcance),u=V.norm(V.resta(V.de(q.x,l.p.y,q.z),l.p)),x=l.p.x+u.x*d,z=l.p.z+u.z*d;for(const c of A)if(c.forma==='campo'&&c.de===l)quita(c,'otro');const c=nuevo('campo',l,a,{p:V.de(x,E.suelo(x,z)+1.1,z),vida:m.vida});a.vivo.splice(a.vivo.indexOf(c),1);break}
    case 'muro':{const s=V.de(f.z,0,-f.x);for(let i=0;i<m.piezas;i++){const k=i-(m.piezas-1)/2,x=l.p.x+f.x*m.alcance+s.x*k*1.02,z=l.p.z+f.z*m.alcance+s.z*k*1.02;for(const v of otros(l))if(Math.hypot(v.p.x-x,v.p.z-z)<v.radio+.6)b.hiere(v,{de:l,mov:m,tipo:a.tipo,potencia:m.potencia,fisico:m.fisico,emite:1,dir:f,empuje:m.empuje,elevacion:m.elevacion,rompe:m.rompe,interrumpe:m.interrumpe,bajo:true,punto:V.de(x,l.p.y,z)});const o=E.pon('losa',x,z,.9+.2*b.azar(),{dura:m.vida,deQuien:l.equipo});o.vida=o.max=o.vida*lim(l.at.fuerza,.5,2.5);o.sale=.22}E.nube(V.suma(l.p,f,m.alcance),1.3,.35,'polvo');break}
    case 'refuerzo':for(const k in m.sube)stats.etapa(b,l,k,m.sube[k],l);b.avisos.di('refuerzo',{l,mov:m});break;
   }
   b.ruido(l,m)
  }
  // ---- mientras se ejecuta ----
  function sigue(l,a,dt){
   const m=a.mov;
   if(m.forma==='golpe'){
    const u=lim(a.t/a.dura),f=adelante(l),paso=a.largo*dt/a.dura;l.v.x=f.x*paso/dt;l.v.z=f.z*paso/dt;l.p.x+=f.x*paso;l.p.z+=f.z*paso;if(a.dv&&!m.pica)l.p.y+=a.dv*dt/a.dura*.5;barre(l,a,u)
   }else if(m.forma==='carga'){
    if(a.frenado)return;const v=a.persigue?b.cercano(l,m.alcance+2,.9):null;
    if(v){const q=V.resta(V.de(v.p.x,l.suelo?l.p.y:v.p.y+v.alto*.35,v.p.z),l.p),d=V.norm(l.suelo?V.de(q.x,0,q.z):q);a.dir=V.hacia(a.dir,d,m.gira*dt)}
    const fr=1-Math.max(0,(a.t/a.dura-.75)/.25)*.6,s=m.velocidad*fr*(l.campo?.8:1),ob=b.cercano(l,1.4,1.6),py=ob?lim(ob.p.y+ob.pecho-l.p.y,.1,l.alto*.9):l.pecho,p0=V.de(l.p.x,l.p.y+py,l.p.z);l.v.x=a.dir.x*s;l.v.z=a.dir.z*s;l.v.y=l.suelo?l.v.y:a.dir.y*s;l.p.x+=l.v.x*dt;l.p.z+=l.v.z*dt;a.hecho+=s*dt;l.cara=a.fijo=Math.atan2(a.dir.x,a.dir.z);
    golpea(l,a,p0,V.de(l.p.x,l.p.y+py,l.p.z),l.radio+m.radio,a.dir);
    if(a.dados.size&&!a.frenado){a.frenado=true;l.v.x*=.18;l.v.z*=.18;a.t=Math.max(a.t,a.dura-.05)}
    else if(a.hecho>=m.alcance)a.t=a.dura;
    else if(E.camino(p0,V.suma(p0,a.dir,l.radio+.3),l.radio*.6)?.que!=null){const c=E.camino(p0,V.suma(p0,a.dir,l.radio+.35),l.radio*.6);if(c.que!=='suelo'){if(c.objeto)E.daña(c.objeto,poder(l,a)*obra()*1.6*Math.min(2,l.masa/40+.5),a.dir,elemento(a.tipo),{tipo:a.tipo});b.avisos.di('chocaMuro',{l,p:c.p});l.v.x*=-.2;l.v.z*=-.2;a.frenado=true;a.t=a.dura}}
   }else if(m.forma==='proyectil'){
    const n=m.cantidad||1;while(a.salen<n&&a.t>=a.dura*(m.grupos?(Math.floor(a.salen*m.grupos/n)+(a.salen%(n/m.grupos))*.1)/m.grupos:a.salen/n)*.9){dispara(l,a,a.salen,n);a.salen++}
   }else if(m.forma==='flujo'){
    const c=a.chorro;if(!c||c.fin){a.sostiene=false;a.t=a.dura;return}
    if(m.maximo){const quiere=l.orden.manten||a.t<m.tiempos[2],lucha=!!c.lucha;if(!l.sinCoste)l.rec.energia-=dt*(m.gasto||0)*(lucha?.7:1)/l.at.sostiene;if(quiere&&l.rec.energia>0&&(a.t<m.maximo||lucha)){a.dura=a.t+dt*2;return}if(l.rec.energia<0)l.rec.energia=0;a.dura=Math.min(a.dura,a.t)}
    else if(c.lucha&&l.rec.energia>1){l.rec.energia-=l.sinCoste?0:dt*14;a.dura=Math.max(a.dura,a.t+dt*2);return}
    if(a.t>=a.dura)c.sale=false
   }else if(m.forma==='barrera'){const o=a.vivo[0];if(!o||o.fin||(!l.orden.manten&&a.t>.32)||a.t>=m.tiempos[2]){a.sostiene=false;a.dura=a.t;if(o)quita(o,'fin')}else a.dura=a.t+dt*2}
  }
  // ---- golpes: la mano o el pie recorre un camino; se mira lo que barre entre dos pasos ----
  function barre(l,a,u){
   const m=a.mov,g=m.golpe,n=g.length-1,q=lim(u)*n,i=Math.min(n-1,Math.floor(q)),w=q-i,c=[0,1,2].map(k=>mez(g[i][k],g[i+1][k],w)),f=adelante(l),s=V.de(f.z,0,-f.x),R=l.radio+a.alcance*.9;
   const p=V.de(l.p.x+f.x*(l.radio*.4+c[2]*a.alcance)+s.x*c[0]*a.alcance,l.p.y+c[1]*l.alto+(a.dy||0)*lim(u*1.7),l.p.z+f.z*(l.radio*.4+c[2]*a.alcance)+s.z*c[0]*a.alcance),p0=a.antes||V.de(l.p.x+f.x*l.radio*.5,p.y,l.p.z+f.z*l.radio*.5);a.antes=p;a.punta=p;
   golpea(l,a,p0,p,m.radio,f);if(u>.25)golpea(l,a,V.de(l.p.x,p.y,l.p.z),p,m.radio*.8,f);   // también cuenta el brazo, no solo el puño: a quien está pegado se le da
   const v=a.presa;if(v&&u>.35&&!v.ko){const x=v.p.x-l.p.x,z=v.p.z-l.p.z,d=Math.hypot(x,z);if(d<COMBATE.hueco(l,v)+(l.radio+v.radio)*.1&&(x*f.x+z*f.z)>d*.5){const k=Math.max(0,d-v.radio*.3)/(d||1);golpea(l,a,V.de(l.p.x,p.y,l.p.z),V.de(l.p.x+x*k,p.y,l.p.z+z*k),m.radio*.8,f)}}   // y cuerpo a cuerpo con uno enorme, aunque el brazo sea cortísimo
   if(m.tiembla&&u>=1&&!a.temblo){a.temblo=true;nuevo('onda',l,{...a,vivo:null,mov:{...m,potencia:m.potencia*.45,velocidad:8,alcance:m.tiembla,ancho:.5,altoMax:.35,elevacion:0,empuje:2,rompe:14,interrumpe:1}},{p:V.copia(p),radio:.2,antes:.2,emite:l.at.fuerza,fuerza:m.potencia*.45*l.at.fuerza})}
   if(!a.suelo&&p.y<E.suelo(p.x,p.z)+.12&&u>.6){a.suelo=true;b.avisos.di('golpeSuelo',{l,p,fuerza:m.potencia})}
  }
  // Un cuerpo (puño, pie o todo él) va de p0 a p1: a quién da, qué proyectil corta, qué rompe
  function golpea(l,a,p0,p1,r,dir){
   const m=a.mov,e=elemento(a.tipo),pot=poder(l,a);
   for(const o of A){   // cortar proyectiles o darle a una barrera
    if(o.fin||o.equipo===l.equipo||a.dados.has(o.id))continue;
    if(o.forma==='proyectil'&&!o.mov.ras&&segmentos(p0,p1,o.antes||o.p,o.p).d<r+o.r+.08){a.dados.add(o.id);const s=choque({fuerza:pot*1.25,fuerza0:pot*1.25,masa:l.masa*.12,v:V.esc(dir,9),e:{...e,solido:Math.max(.8,e.solido),etereo:0},dura:1},cuerpoDe(o));resuelve(o,s.b,s,dir,l);b.avisos.di('corta-proyectil',{l,ataque:o,s});if(!s.b.muere&&!s.b.desvia)continue}
    if(o.forma==='barrera'&&segmentos(p0,p1,o.p,o.p).d<r+o.r&&V.dist(centro(l),o.p)>o.r*.6){a.dados.add(o.id);a.dados.add(o.de.id);gastaBarrera(o,pot*1.15,p1,l);l.v.x=-dir.x*2.5;l.v.z=-dir.z*2.5;l.avanza=null;a.frenado=true;l.congela=.04}
   }
   for(const v of otros(l)){
    if(a.dados.has(v.id))continue;let mejor=null;for(const c of cajas(v)){const s=segmentos(p0,p1,c.a,c.b);if(s.d<r+c.r&&(!mejor||s.d-c.r<mejor.d))mejor={d:s.d-c.r,parte:c.parte,p:V.suma(s.q,V.norm(V.resta(s.p,s.q)),c.r)}}
    if(!mejor)continue;a.dados.add(v.id);a.acierto=true;if(E.camino(centro(l),centro(v),.04)?.que==='solido')continue;
    // Los dos pegan a la vez: se frenan el uno al otro
    const w=v.accion;if(w&&w.fase===2&&(w.mov.forma==='golpe'||w.mov.forma==='carga')&&!w.dados.has(l.id)&&Math.abs(ang(v.cara,Math.atan2(l.p.x-v.p.x,l.p.z-v.p.z)))<.9){
     w.dados.add(l.id);const x=pot*Math.sqrt(l.masa),y=poder(v,w)*Math.sqrt(v.masa),k=x/(x+y);for(const [q,o2,z] of [[l,v,1-k],[v,l,k]]){q.rec.estabilidad-=(o2.accion?.mov.rompe||10)*z*1.3*COMBATE.habilidades.cruce(q);q.congela=.09;const d=V.norm(V.resta(q.p,o2.p));q.avanza=null;q.v.x=d.x*(2+6*z);q.v.z=d.z*(2+6*z)}
     b.avisos.di('cruce',{l,v,p:mejor.p,fuerza:pot+poder(v,w)});for(const [q,z] of [[l,1-k],[v,k]])if(q.rec.estabilidad<=0||z>.68){b.corta(q);q.rec.estabilidad=Math.max(q.rec.estabilidad,20);b.pose(q,'tocado',.3)}else if(q.accion){q.accion.frenado=true;q.accion.t=q.accion.dura}continue}
    const d=m.golpe&&m.golpe.length>2?V.norm(V.suma(V.norm(V.de(v.p.x-l.p.x,0,v.p.z-l.p.z)),dir,.4)):V.norm(V.de(v.p.x-l.p.x+dir.x*.6,0,v.p.z-l.p.z+dir.z*.6));
    // el remate se puede dirigir: con la palanca hacia un lado, el rival sale hacia allí (hasta unos 60°)
    if(l.control==='jugador'&&m.empuje>4){const o=l.orden,k=Math.hypot(o.mx,o.mz);if(k>.4){const q=V.hacia(d,V.de(o.mx/k,0,o.mz/k),1.05);d.x=q.x;d.y=0;d.z=q.z}}
    b.hiere(v,{de:l,mov:m,tipo:a.tipo,potencia:pot,emite:emite(l,m),fisico:m.fisico,dir:d,punto:mejor.p,parte:mejor.parte,empuje:m.empuje,elevacion:m.elevacion,rompe:m.rompe,interrumpe:m.interrumpe,estado:m.estado,cuerpo:true});v.ultimoDe=l
   }
   for(const s of b.ilusiones)if(s.de.equipo!==l.equipo&&!s.fin&&segmentos(p0,p1,s.p,V.de(s.p.x,s.p.y+s.de.alto,s.p.z)).d<r+s.de.radio)b.borraIlusion(s,l);
   for(const o of E.objetos)if(!o.vuela&&!a.dados.has(o.id)&&Math.hypot(p1.x-o.p.x,p1.z-o.p.z)<o.r+r+.05&&p1.y<o.p.y+o.alto+r&&p1.y>o.p.y-r){a.dados.add(o.id);E.daña(o,pot*obra()*1.3,dir,e,{tipo:a.tipo});b.avisos.di('golpeObjeto',{l,objeto:o,p:p1})}
  }
  // ---- proyectiles ----
  function dispara(l,a,i,n){
   const m=a.mov,de=boca(l),q=l.orden.apunta||V.suma(de,adelante(l),8);let d=rumbo(l,a,de);const v=m.velocidad*(1+.15*a.carga);
   if(m.grupos){const G=m.grupos,j=Math.floor(i*G/n),h=n/G,k=i-j*h-(h-1)/2,g=(j===G-1?0:j%2?1:-1)*m.abertura*(1+Math.floor(j/2)*.8)+k*.085,c=Math.cos(g),s=Math.sin(g);d=V.norm(V.de(d.x*c+d.z*s,d.y,d.z*c-d.x*s))}
   else if(n>1&&m.abertura){const g=((i+.5)/n-.5)*m.abertura*2*(i%2?1:-1)*(m.guia?1:.6),c=Math.cos(g),s=Math.sin(g);d=V.norm(V.de(d.x*c+d.z*s,d.y+(m.guia?.12*Math.abs(g):.05*b.azar.campana()),d.z*c-d.x*s))}
   const vel=V.esc(d,v);if(m.gravedad>0)vel.y+=m.gravedad*Math.min(1.4,V.dist(de,q)/v)*.5;if(m.sube)vel.y+=m.sube*v*.3;
   if(m.ras){de.y=E.suelo(de.x,de.z)+.1;vel.y=0}
   // «cielo»: cae desde esa altura sobre donde se apuntó (la primera, justo ahí; las demás, alrededor a «abertura» metros). «destino» es donde va a dar, para avisarlo en el suelo
   let destino=null;if(m.cielo){
    const f=adelante(l),z=a.sobre??=(()=>{const v=l.orden.objetivo!=null&&b.luchadores.find(x=>x.id===l.orden.objetivo&&!x.ko&&x.equipo!==l.equipo)||b.cercano(l,14,1.4),p=v?v.p:l.orden.apunta||V.suma(l.p,f,6);return V.copia(p)})(),v2=i%2?b.cercano(l,14,1.4):null,c=v2?v2.p:z,g=i*2.4+b.azar()*.8,r=i?m.abertura*Math.sqrt((i%3+.6)/3)*(v2?.55:1):0,x=c.x+Math.sin(g)*r,y=c.z+Math.cos(g)*r;
    destino=V.de(x,E.suelo(x,y),y);V.pon(de,V.de(x-f.x*m.cielo*.3,destino.y+m.cielo,y-f.z*m.cielo*.3));V.pon(vel,V.esc(V.norm(V.resta(destino,de)),v))}
   const k=1+.55*a.carga,o=nuevo('proyectil',l,a,{destino,p:de,antes:V.copia(de),v:vel,r:m.radio*k*(m.ras?1:Math.min(1.15,.72+.28*l.alto)),fuerza:poder(l,a),fuerza0:poder(l,a),carga:a.carga,masa:elemento(a.tipo).masa*m.potencia+(m.fisico>.6?.6:0),vida:m.vida,guia:m.guia||0,nace:b.t,cambio:-9,salida:V.copia(de)});a.vivo.pop();
   if(m.forma==='proyectil'&&elemento(a.tipo).solido>.8)o.giro=1;return o
  }
  const cuerpoDe=o=>({fuerza:o.fuerza,fuerza0:o.fuerza0,masa:o.masa??.1,v:o.v||V.esc(o.d,o.mov.velocidad),e:o.e,dura:0});
  // Aplica a un proyectil el resultado de un choque
  function resuelve(o,x,s,dir,quien){
   o.fuerza=x.fuerza;
   if(x.muere){if(x.rompe)trozos(o,dir);return quita(o,s.resultado)}
   if(x.rompe){trozos(o,dir);return quita(o,'fragmenta')}
   if(x.capturado&&quien){o.de=quien;o.equipo=quien.equipo;o.guia=0;o.dados.clear();const v=b.cercano(quien,20,3.2);o.v=V.esc(v?V.norm(V.resta(centro(v),o.p)):V.norm(V.esc(o.v,-1)),V.largo(o.v)*.95);o.vida=Math.max(o.vida,1.4);o.cambio=b.t;b.avisos.di('desvio',{ataque:o,por:quien,captura:true});return}
   if(x.desvia){const u=V.largo(o.v),d=V.norm(o.v),lado=V.norm(V.suma(dir,V.de(-d.z,.25,d.x),.6));o.v=V.esc(V.norm(V.suma(d,lado,x.desvia*1.7)),u*(1-.25*x.desvia));o.guia*=.2;o.cambio=b.t;b.avisos.di('desvio',{ataque:o,por:quien})}
  }
  function trozos(o,dir){if(o.trozo)return;for(let i=0;i<3;i++){const a={mov:o.mov,tipo:o.tipo,vivo:null},autor=o.autor,emite=o.emite;const d=V.norm(V.suma(V.norm(o.v),V.de(b.azar.campana(),.35+b.azar()*.4,b.azar.campana()),.8));nuevo('proyectil',o.de,a,{autor,emite,equipo:o.equipo,p:V.copia(o.p),antes:V.copia(o.p),v:V.esc(d,V.largo(o.v)*.6),r:o.r*.5,fuerza:Math.max(1,o.fuerza0*.14),fuerza0:Math.max(1,o.fuerza0*.14),masa:o.masa*.3,vida:.7,guia:0,cae:9,trozo:true,nace:b.t,cambio:-9,giro:o.giro})}}
  function explota(p,x,de,dir,tipos,emite=1){
   const r=.7+.16*Math.min(18,x);b.avisos.di('explosion',{p:V.copia(p),fuerza:x,r,tipos});E.nube(p,r*.7,Math.min(.55,.1+x*.02),'polvo');
   for(const l of b.luchadores){if(l.ko)continue;const c=centro(l),d=V.dist(c,p);if(d>r+l.radio)continue;const k=1-lim((d-l.radio)/r)*.7;b.hiere(l,{de,mov:{nombre:'Explosión',rango:'media'},tipo:tipos?.[0]||'Normal',potencia:x*.42*k,emite,empuja:true,fisico:.7,dir:V.norm(V.de(c.x-p.x,0,c.z-p.z)),punto:V.mez(c,p,.4),empuje:2+x*.22*k,elevacion:x>9?2.6:0,rompe:x*1.2*k,interrumpe:x>9?2:1})}
   for(const o of [...E.objetos])if(!o.vuela&&V.dist(o.p,p)<r+o.r)E.daña(o,x*.9*obra(),V.norm(V.de(o.p.x-p.x,0,o.p.z-p.z)),null,{tipo:'Normal'})
  }
  function gastaBarrera(o,n,p,quien){o.fuerza-=n;b.avisos.di('barreraToca',{ataque:o,p,fuerza:n});if(o.fuerza<=0){quita(o,'rota');o.de.rec.estabilidad-=26;o.de.desgaste+=.4;b.avisos.di('barreraRota',{l:o.de,de:quien});if(o.de.accion?.mov===o.mov)b.corta(o.de);b.pose(o.de,'tocado',.45)}}
  function mueveProyectil(o,dt){
   const m=o.mov;if(o.parado){o.antes=V.copia(o.p);return}o.t+=dt;o.antes=V.copia(o.p);
   if(m.vuelve&&!o.regresa&&(o.t>o.vida*.45||o.dio&&o.t>o.dio+.13)){o.regresa=true;o.dados.clear();o.cambio=b.t}
   if(o.regresa){   // a la vuelta pasa otra vez por el rival si le queda de camino
    const c=centro(o.de),q=b.luchadores.find(x=>!x.ko&&x.equipo!==o.equipo&&!o.dados.has(x.id)&&V.punto(V.norm(V.resta(centro(x),o.de.p)),V.norm(V.resta(o.p,o.de.p)))>.8&&V.dist(centro(x),o.de.p)<V.dist(o.p,o.de.p)+.4);o.v=V.esc(V.hacia(V.norm(o.v),V.norm(V.resta(q?centro(q):c,o.p)),dt*(q?16:9)),m.velocidad);if(V.dist(c,o.p)<.6)return quita(o,'vuelve')}
   else if(o.guia&&o.t>.08){const v=b.blanco(o.de,o.p,V.norm(o.v),1.2);if(v)o.v=V.esc(V.hacia(V.norm(o.v),V.norm(V.resta(v,o.p)),o.guia*dt/stats.factor('evasion',b.cercano(o.de,30)?.etapas?.evasion||0)),V.largo(o.v))}
   const g=o.cae??m.gravedad??0;if(g)o.v.y-=g*dt;const w=E.clima.viento;if(w&&!o.regresa){const k=w*.55/(1+o.masa*2.5)*dt;o.v.x+=Math.sin(E.vientoDir)*k;o.v.z+=Math.cos(E.vientoDir)*k}
   for(const c of A)if(c.forma==='campo'){const q=V.resta(c.p,o.p),d=V.largo(q);if(d<c.r*1.25&&d>.05){const k=(c.equipo===o.equipo?.3:1)*c.mov.tira*(1-d/(c.r*1.25)*.6)*dt/(1+o.masa*.35);const u=V.largo(o.v);o.v=V.suma(o.v,V.esc(q,1/d),k);if(o.masa<1)o.v=V.esc(V.norm(o.v),mez(V.largo(o.v),u,.8));if(k>.05)o.cambio=b.t}}
   if(m.ras){o.p=V.suma(o.p,o.v,dt);o.p.y=E.suelo(o.p.x,o.p.z)+.1}else o.p=V.suma(o.p,o.v,dt);
   if(o.t>o.vida)return quita(o,'vida');
   // gente e ilusiones
   for(const v of b.luchadores){
    if(v.ko||v.equipo===o.equipo||o.dados.has(v.id))continue;let q=null;for(const c of cajas(v)){const s=m.ras?{d:Math.hypot(...['x','z'].map(k=>o.p[k]-c.a[k])),q:c.a,p:o.p}:segmentos(o.antes,o.p,c.a,c.b);if(m.ras&&v.p.y>o.p.y+m.alto)continue;if(s.d<o.r+c.r&&(!q||s.d-c.r<q.d))q={d:s.d-c.r,parte:c.parte,p:s.p}}
    if(!q){roce(o,v);continue}o.dados.add(v.id);o.dio=o.t;v.ultimoDe=o.de;
    const h=b.hiere(v,{de:o.de,mov:m,tipo:o.tipo,autor:o.autor,emite:o.emite,potencia:o.fuerza*(o.trozo?.8:1),fisico:m.fisico,dir:V.norm(V.de(o.v.x,0,o.v.z)),punto:q.p,parte:q.parte,empuje:m.empuje,elevacion:o.trozo?0:m.elevacion,rompe:(m.rompe||0)*o.fuerza/m.potencia/o.emite,interrumpe:o.trozo?1:m.interrumpe,estado:m.estado});
    if(h?.guardia==='perfecta'&&!m.atraviesa){o.de=v;o.equipo=v.equipo;o.dados.clear();o.regresa=false;const r=b.cercano(v,24,1.2);o.v=V.esc(r?V.norm(V.resta(centro(r),o.p)):V.norm(V.esc(o.v,-1)),V.largo(o.v)*1.05);o.vida=o.t+1.6;o.cambio=b.t;b.avisos.di('desvio',{ataque:o,por:v,perfecta:true});return}
    if(!m.atraviesa&&!o.regresa&&!m.vuelve){E.toca(o.e,o.p,o.fuerza*.5,.5,o.de);return quita(o,'impacto')}
   }
   for(const s of b.ilusiones)if(!s.fin&&s.de.equipo!==o.equipo&&segmentos(o.antes,o.p,s.p,V.de(s.p.x,s.p.y+s.de.alto,s.p.z)).d<o.r+s.de.radio)b.borraIlusion(s,o.de);
   // escenario
   if(m.ras){E.toca(o.e,o.p,3*dt*10,o.r,o.de);if(E.contactos(V.de(o.p.x,o.p.y,o.p.z),.3,1.5).some(c=>!c.objeto?.empuja))quita(o,'escenario');return}
   const c=E.camino(o.antes,o.p,o.r,{agua:o.e.agua<.5});
   if(c&&!(o.e.etereo>.7&&c.que==='objeto'&&c.objeto.masa<30)){
    if(o.regresa&&c.que!=='solido')return;
    if(c.objeto)E.daña(c.objeto,o.fuerza*obra()*(1.2+(m.destruye||0)),V.norm(o.v),o.e,{tipo:o.tipo});E.toca(o.e,c.p,o.fuerza*(c.que==='suelo'?1:.6),m.suelo?.9:.5,o.de);b.avisos.di('chocaEscenario',{ataque:o,...c});
    if(o.objeto){const u=o.objeto;u.vuela=false;u.lleva=null;V.pon(u.p,c.p);E.rompe(u,V.norm(o.v))}
    if(o.fuerza>9&&o.e.inestable>.3)explota(c.p,o.fuerza*.45,o.de,null,[o.tipo],o.emite);quita(o,'escenario')
   }
  }
  // Esquiva perfecta: el ataque pasa rozando justo después de apartarse
  function roce(o,v){const q=v.esquiva;if(!q||q.perfecta||q.t>REGLAS.esquiva.perfecta)return;const f=q.desde||v.p,d=segmentos(o.antes||o.p,o.p,V.de(f.x,f.y+v.alto*.2,f.z),V.de(f.x,f.y+v.alto*.9,f.z)).d;if(d<(o.r||.2)+v.radio+REGLAS.esquiva.roce)b.perfecta(v,o.de)}

  // ---- chorros y rayos sostenidos ----
  function mueveChorro(o,dt){
   const l=o.de,m=o.mov;o.t+=dt;
   if(l.ko)o.sale=false;
   if(o.sale){o.o=boca(l);const q=l.orden.apunta;if(o.lucha){}else if(q){const d=V.norm(V.resta(q,o.o)),f=adelante(l);if(V.punto(d,f)>.1)o.d=V.hacia(o.d,d,m.gira*(1-.3*l.cansado)*dt)}l.accion&&(l.accion.fijo=Math.atan2(o.d.x,o.d.z))}
   else{o.cola+=m.velocidad*dt;if(o.cola>=o.largo)return quita(o,'fin')}
   const antes=o.largo;if(!o.lucha)o.largo=Math.min(m.alcance,o.largo+m.velocidad*dt);
   const a=V.suma(o.o,o.d,o.cola),z=V.suma(o.o,o.d,o.largo),c=E.camino(a,z,o.r,{agua:o.e.agua<.5});o.tope=null;
   if(c){o.largo=Math.max(o.cola+.05,V.dist(o.o,c.p));o.tope=c}
   // barreras de otros
   for(const s of A)if(s.forma==='barrera'&&!s.fin&&s.equipo!==o.equipo){const q=segmentos(o.o,V.suma(o.o,o.d,o.largo),s.p,s.p);if(q.d<s.r+o.r*.5){const h=Math.sqrt(Math.max(0,s.r*s.r-q.d*q.d)),L=V.dist(o.o,q.p)-h;if(L<o.largo){o.largo=Math.max(.1,L);o.tope={que:'barrera',p:V.suma(o.o,o.d,o.largo),n:V.norm(V.resta(V.suma(o.o,o.d,o.largo),s.p)),barrera:s}}}}
   o.punta=V.suma(o.o,o.d,o.largo);o.tic+=dt;const toca=o.tic>=.1-1e-9;if(toca)o.tic-=.1;
   const abre=p=>o.r+(m.abre||0)*V.dist(o.o,p);
   // gente
   for(const v of b.luchadores){
    if(v.ko||v.equipo===o.equipo)continue;let q=null;const ini=V.suma(o.o,o.d,o.cola);for(const k of cajas(v)){const s=segmentos(ini,o.punta,k.a,k.b);if(s.d<abre(s.p)+k.r&&(!q||s.d<q.d))q={d:s.d,parte:k.parte,p:s.p}}
    if(!q){if(v.esquiva&&!v.esquiva.perfecta&&v.esquiva.t<REGLAS.esquiva.perfecta&&o.t<.5)roce({antes:ini,p:o.punta,r:o.r,de:l},v);continue}
    if(!o.dados.has(v.id)){o.dados.add(v.id);o.tic=0}else if(!toca)continue;v.ultimoDe=l;
    const h=b.hiere(v,{de:l,mov:m,tipo:o.tipo,autor:o.autor,emite:o.emite,potencia:o.potencia*.1,fisico:m.fisico,dir:V.norm(V.de(o.d.x,0,o.d.z)),punto:q.p,parte:q.parte,empuje:m.empuje,elevacion:m.elevacion,rompe:m.rompe*(m.descarga||m.interrumpe>2?.34:1),interrumpe:m.interrumpe,estado:m.estado&&{id:m.estado.id,llena:m.estado.llena*(m.descarga?.4:1)},continuo:!m.descarga&&m.interrumpe<3,parteTiempo:.1});
    if(!m.descarga&&m.interrumpe<3||h?.guardia){o.largo=Math.min(o.largo,V.dist(o.o,q.p)+.12);o.punta=V.suma(o.o,o.d,o.largo)}
    if(m.descarga){o.potencia*=.86;if(o.e.electrico>.5&&!o.conduce&&(v.empapado>0||E.mojada(v.p.x,v.p.z))){o.conduce=true;E.descarga(v.p.x,v.p.z,9,l)}}
   }
   if(!toca)return;
   for(const s of b.ilusiones)if(!s.fin&&s.de.equipo!==o.equipo&&segmentos(o.o,o.punta,s.p,V.de(s.p.x,s.p.y+s.de.alto,s.p.z)).d<o.r+s.de.radio)b.borraIlusion(s,l);
   if(o.tope){if(o.tope.barrera)gastaBarrera(o.tope.barrera,o.potencia*.1,o.tope.p,l);else{if(o.tope.objeto)E.daña(o.tope.objeto,o.potencia*obra()*(1.3+(m.destruye||0)),o.d,o.e,{tipo:o.tipo,parte:.1});E.toca(o.e,o.tope.p,o.potencia*(m.descarga?.35:.32),.6,l)}}
   else if(m.suelo&&o.punta.y-E.suelo(o.punta.x,o.punta.z)<.8)E.toca(o.e,o.punta,o.potencia*.2,.6,l);
   // proyectiles que se cruzan
   for(const s of A)if(s.forma==='proyectil'&&!s.fin&&s.equipo!==o.equipo&&!s.mov.ras){const q=segmentos(o.o,o.punta,s.antes||s.p,s.p);if(q.d<abre(q.p)+s.r){const x=choque({fuerza:o.potencia*.32,fuerza0:o.potencia,masa:o.e.masa*o.potencia,v:V.esc(o.d,m.velocidad),e:o.e,dura:1},cuerpoDe(s));resuelve(s,x.b,x,o.d,l);anuncia(x,q.p,o,s);if(!s.fin){o.largo=Math.min(o.largo,V.dist(o.o,q.p));o.punta=V.suma(o.o,o.d,o.largo)}}}
  }
  function anuncia(s,p,x,y){b.avisos.di('choque',{p:V.copia(p),resultado:s.resultado,energia:s.energia,tipos:[x.tipo,y.tipo],a:x,b:y,ambiente:s.ambiente});for(const q of s.ambiente){if(q.que==='vapor')E.nube(p,.7+.09*q.cuanto,Math.min(.95,.3+.06*q.cuanto),'vapor');if(q.que==='hielo')E.toca(elemento('Hielo'),V.de(p.x,E.suelo(p.x,p.z)+.1,p.z),q.cuanto*2,.8);if(q.que==='polvo')E.nube(p,.6+.05*q.cuanto,.35,'polvo');if(q.que==='descarga')E.descarga(p.x,p.z,q.cuanto,x.e.electrico>.5?x.de:y.de)}if(s.explota)explota(p,s.explota,s.domina>.5?x.de:y.de,null,[x.tipo,y.tipo],s.domina>.5?x.emite:y.emite)}
  // Dos cosas en vuelo se encuentran
  function cruces(){
   const P=A.filter(o=>!o.fin&&o.forma==='proyectil');
   for(let i=0;i<P.length;i++)for(let j=i+1;j<P.length;j++){const x=P[i],y=P[j];if(x.fin||y.fin||x.equipo===y.equipo)continue;
    const ras=x.mov.ras||y.mov.ras,s=segmentos(x.antes,x.p,y.antes,y.p),d=ras?Math.hypot(x.p.x-y.p.x,x.p.z-y.p.z):s.d;if(d>x.r+y.r+.05||ras&&Math.abs(x.p.y-y.p.y)>2.4||x.junto?.has(y.id))continue;(x.junto??=new Set).add(y.id);
    const c=choque(cuerpoDe(x),cuerpoDe(y)),p=V.mez(x.p,y.p,.5),dx=V.norm(x.v),dy=V.norm(y.v);resuelve(x,c.a,c,dy,y.de);resuelve(y,c.b,c,dx,x.de);anuncia(c,p,x,y)}
   for(const o of A)if(o.forma==='barrera'&&!o.fin)for(const x of P){if(x.fin||x.equipo===o.equipo||x.mov.ras)continue;const s=segmentos(x.antes,x.p,o.p,o.p);if(s.d>o.r+x.r)continue;
    if(o.t<o.mov.refleja){x.de=o.de;x.equipo=o.equipo;x.dados.clear();const v=b.cercano(o.de,24,3.2);x.v=V.esc(v?V.norm(V.resta(centro(v),x.p)):V.norm(V.esc(x.v,-1)),V.largo(x.v)*1.1);x.vida=x.t+1.6;x.cambio=b.t;gastaBarrera(o,x.fuerza*.25,x.p,x.de);b.avisos.di('desvio',{ataque:x,por:o.de,perfecta:true});continue}
    const c=choque(cuerpoDe(x),{fuerza:o.fuerza,fuerza0:o.fuerza0,masa:9,v:V.esc(x.v,-.1),e:elemento('Normal'),absorbe:true});gastaBarrera(o,x.fuerza,x.p,x.de);b.avisos.di('choque',{p:V.copia(x.p),resultado:'absorbe',energia:x.fuerza,tipos:[x.tipo,'Normal'],a:x,b:o,ambiente:[]});if(!o.fin)quita(x,'absorbe');else x.fuerza*=.4}
  }

  // ---- ondas por el suelo ----
  function mueveOnda(o,dt){
   const m=o.mov;o.t+=dt;o.antes=o.radio;o.radio+=m.velocidad*dt;const k=1-.45*o.radio/m.alcance;
   for(const v of otros(o.de)){if(o.dados.has(v.id))continue;const d=V.plano(v.p,o.p);if(d>o.radio+v.radio*.5||d<o.antes-m.ancho)continue;const alto=v.p.y-v.flota-E.suelo(v.p.x,v.p.z);if(alto>m.altoMax){if(!o.saltada?.has(v.id)){(o.saltada??=new Set).add(v.id);if(v.pose==='pie'&&d>o.radio-.4&&v.aire<.7&&!v.vuela)b.perfecta(v,o.de)}continue}
    if(v.vuela&&v.flota)   {if(k*.6<.2)continue}
    o.dados.add(v.id);v.ultimoDe=o.de;b.hiere(v,{de:o.de,mov:m,tipo:o.tipo,autor:o.autor,emite:o.emite,potencia:o.fuerza*k*(v.flota?.55:1),fisico:m.fisico,dir:V.norm(V.de(v.p.x-o.p.x,0,v.p.z-o.p.z)),punto:V.copia(v.p),parte:'piernas',empuje:m.empuje,elevacion:v.flota?0:m.elevacion*k,rompe:m.rompe*k,interrumpe:m.interrumpe,bajo:true})}
   for(const q of [...E.objetos])if(!q.vuela&&!o.dados.has(q.id)&&V.plano(q.p,o.p)<o.radio){o.dados.add(q.id);E.daña(q,o.fuerza*obra()*k*(m.destruye||.6),V.norm(V.de(q.p.x-o.p.x,0,q.p.z-o.p.z)),o.e,{tipo:o.tipo});if(!q.fuera&&q.masa<120)q.v.y=2.4*k,q.p.y+=.02}
   if(m.agrieta&&Math.floor(o.radio)!==Math.floor(o.antes)){const n=6;for(let i=0;i<n;i++){const a=(i+b.azar())/n*6.283,c=E.casilla(o.p.x+Math.sin(a)*o.radio,o.p.z+Math.cos(a)*o.radio);if(c){c.grieta=lim(c.grieta+.5*k);if(c.hielo>0)c.hielo=Math.max(0,c.hielo-.5)}}}
   if(o.radio>=m.alcance)quita(o,'fin')
  }
  function mueveCampo(o,dt){o.t+=dt;o.tic=(o.tic||0)+dt;if(o.t>o.vida||o.de.ko)return quita(o,'fin');if(o.tic>=.5){o.tic-=.5;for(const v of otros(o.de))if(V.dist(centro(v),o.p)<o.r*.42||cajas(v).some(c=>segmentos(o.p,o.p,c.a,c.b).d-c.r<o.r*.24))b.hiere(v,{de:o.de,mov:o.mov,tipo:o.tipo,autor:o.autor,potencia:o.mov.potencia*.5,fisico:o.mov.fisico,dir:V.norm(V.resta(o.p,v.p)),punto:centro(v),rompe:o.mov.rompe,interrumpe:0,continuo:true,parteTiempo:.5})}}

  // ---- psíquico: coge lo que haya y lo lanza ----
  function buscaObjeto(l,m){let mejor=null,n=1e9;for(const o of E.objetos){if(o.vuela||o.masa>b.masaDe(l,m.masaMax)||o.lleva)continue;const d=V.plano(o.p,l.p);if(d<m.alcance&&d+o.masa*.01<n){n=d+o.masa*.01;mejor=o}}return mejor}
  // El ataque del rival que ahora mismo puede coger al vuelo
  const coge=(l,a,dist)=>A.filter(o=>o.forma==='proyectil'&&!o.fin&&o.equipo!==l.equipo&&V.dist(o.p,l.p)<dist).map(o=>({o,s:choque({fuerza:poder(l,a)*2.4,fuerza0:poder(l,a),masa:.1,v:V.esc(V.norm(V.resta(o.p,l.p)),10),e:elemento(a.tipo),dura:1},cuerpoDe(o))})).filter(q=>q.s.b.desvia)[0];
  function agarra(l,a){
   const m=a.mov,x=coge(l,a,6);
   if(x){if(a.objeto){a.objeto.lleva=null;a.objeto=null}x.o.fuerza=Math.max(x.o.fuerza,x.o.fuerza0*.8);const s=x.s;s.b.capturado=true;s.b.muere=s.b.rompe=false;resuelve(x.o,{...s.b,fuerza:x.o.fuerza},s,adelante(l),l);return}
   const u=a.objeto&&!a.objeto.fuera?a.objeto:null;
   if(u){u.lleva=null;const q=l.orden.apunta||V.suma(l.p,adelante(l),6),d=V.norm(V.resta(q,V.de(u.p.x,u.p.y+u.alto/2,u.p.z))),w=m.velocidad*Math.min(1.15,1.2-u.masa/b.masaDe(l,400));u.vuela=true;const pot=poder(l,a)*(.65+Math.min(.7,u.masa/130));
    const o=nuevo('proyectil',l,{...a,vivo:null,mov:{...m,gravedad:3,atraviesa:false}},{p:V.de(u.p.x,u.p.y+u.alto/2,u.p.z),antes:V.copia(u.p),v:V.esc(d,w),r:u.r*.85,fuerza:pot,fuerza0:pot,masa:u.masa*.2,vida:2.4,guia:0,nace:b.t,cambio:-9,objeto:u,e:{...elemento(u.arde?'Planta':'Roca')},giro:1});o.v.y+=1.2;return}
   const de=boca(l),d=rumbo(l,a,de),pot=poder(l,a)*.62;nuevo('proyectil',l,{...a,vivo:null},{p:de,antes:V.copia(de),v:V.esc(d,m.velocidad*1.1),r:.36,fuerza:pot,fuerza0:pot,masa:.02,vida:.7,guia:0,nace:b.t,cambio:-9,mental:true})
  }
  // Mientras prepara, el objeto elegido sube y se queda a su lado
  function levanta(l,a,dt){if(coge(l,a,3.6)){a.t=a.dura;return}if(!a.objeto){a.objeto=buscaObjeto(l,a.mov);if(!a.objeto){a.objeto=null;a.nada=true;return}a.objeto.lleva=l;b.avisos.di('levantaObjeto',{l,objeto:a.objeto})}const o=a.objeto;if(o.fuera)return;const f=adelante(l),q=V.de(mez(o.p.x,l.p.x+f.x*1.3,.03),E.sitio.altura(o.p.x,o.p.z)+1.5,mez(o.p.z,l.p.z+f.z*1.3,.03));o.v.x=o.v.z=o.v.y=0;o.p.x=q.x;o.p.z=q.z;o.p.y=mez(o.p.y,q.y,1-Math.exp(-dt*5));o.gira+=dt*2}

  // ---- Doble Equipo ----
  // Las copias rodean al rival, todas a la misma distancia y mirándolo igual: lo que haga el de verdad lo hacen todas, cada una desde su lado.
  // Son señuelos completos: quien ataca se tira a por la que tenga delante. Dar a una la deshace; un buen golpe al de verdad las deshace todas
  const TAU=6.2832,girado=(x,z,g)=>{const c=Math.cos(g),n=Math.sin(g);return [x*c+z*n,z*c-x*n]};
  const piso=(l,x,z,y)=>{const h=E.suelo(x,z,y+.6),w=l.vuela||l.nada?E.sitio.agua(x,z):-1e9;return Math.max(h,w-(l.vuela?0:l.alto*.55))};
  function dobla(l,a){
   for(const s of [...b.ilusiones])if(s.de===l)b.borraIlusion(s,null);const m=a.mov,n=m.cantidad+1,v=b.cercano(l,40,3.2),c=v?V.copia(v.p):V.suma(l.p,adelante(l),2.6);let mio=0;
   const hueco=[...Array(n)].map((_,i)=>i*TAU/n+(i?(b.azar()-.5)*.25:0));
   // la máquina, además, cambia de sitio: si no, bastaría con no perder de vista al primero. El jugador se queda donde está, para no perderse él
   if(l.control!=='jugador'){const k=Math.floor(b.azar()*n),f=Math.min(1,4.3/(Math.hypot(l.p.x-c.x,l.p.z-c.z)||1)),[x,z]=girado((l.p.x-c.x)*f,(l.p.z-c.z)*f,hueco[k]),q=V.de(c.x+x,l.p.y,c.z+z);if(k&&Math.hypot(q.x-E.centro.x,q.z-E.centro.z)<E.radio-.6&&!E.contactos(V.de(q.x,q.y+.05,q.z),l.radio,l.alto).length&&Math.abs(piso(l,q.x,q.z,q.y)-piso(l,l.p.x,l.p.z,l.p.y))<.7){mio=k;l.p.y+=piso(l,q.x,q.z,q.y)-piso(l,l.p.x,l.p.z,l.p.y);l.p.x=q.x;l.p.z=q.z;V.pon(l.antes,l.p);l.cara=l.caraAntes=ang(l.cara+hueco[k],0)}}
   for(let i=0;i<n;i++)if(i!==mio)b.ilusiones.push({id:b.nuevoId(),de:l,equipo:l.equipo,radio:l.radio,alto:l.alto,pecho:l.pecho,ko:false,c:V.copia(c),de2:v,p:V.copia(l.p),v:V.de(),cara:l.cara,g:ang(hueco[i],hueco[mio]),k:.9+.2*b.azar(),t:0,vida:m.vida*(.9+.2*b.azar())});
   b.avisos.di('ilusiones',{l})
  }
  function mueveIlusiones(dt){
   for(const s of [...b.ilusiones]){
    const l=s.de,v=s.de2;s.t+=dt;if(s.t>s.vida||l.ko){b.borraIlusion(s,null);continue}
    // el centro del corro va detrás del rival, y solo deprisa si el de verdad se mueve: así ninguna copia patina
    if(v&&!v.ko){const q=V.resta(v.p,s.c),d=Math.hypot(q.x,q.z),w=Math.min(d,(.35+Math.hypot(l.v.x,l.v.z)*.8)*dt);if(d>.01){s.c.x+=q.x/d*w;s.c.z+=q.z/d*w}}
    const u=1-Math.pow(1-Math.min(1,.18+s.t/.55),2.4),x=l.p.x-s.c.x,z=l.p.z-s.c.z,R=Math.hypot(x,z)||.01,min=l.radio+(v?.radio||.3)+.5,r=mez(R,lim(R,Math.min(R+.4,min),4.3)*s.k,u)/R,[a,c]=girado(x*r,z*r,s.g*u);s.antes=V.copia(s.p);s.p.x=s.c.x+a;s.p.z=s.c.z+c;
    {const dx=s.p.x-E.centro.x,dz=s.p.z-E.centro.z,d=Math.hypot(dx,dz);if(d>E.radio){s.p.x=E.centro.x+dx/d*E.radio;s.p.z=E.centro.z+dz/d*E.radio}}for(const k of E.contactos(V.de(s.p.x,s.p.y+.05,s.p.z),l.radio,l.alto)){s.p.x+=k.nx*k.mete;s.p.z+=k.nz*k.mete}
    s.p.y=piso(l,s.p.x,s.p.z,s.p.y)+Math.max(0,l.p.y-piso(l,l.p.x,l.p.z,l.p.y));s.v=V.esc(V.resta(s.p,s.antes),1/dt);s.cara=Math.atan2(s.c.x-s.p.x,s.c.z-s.p.z)+ang(l.cara,Math.atan2(-x,-z))
   }
  }

  // ---- lucha entre dos chorros: se pelean por el punto donde chocan ----
  function luchas(dt){
   const F=REGLAS.forcejeo,C=A.filter(o=>o.forma==='flujo'&&!o.fin&&o.sale);
   for(let i=0;i<C.length;i++)for(let j=i+1;j<C.length;j++){const x=C[i],y=C[j];if(x.equipo===y.equipo||x.lucha||y.lucha)continue;const s=segmentos(x.o,V.suma(x.o,x.d,x.largo),y.o,V.suma(y.o,y.d,y.largo));if(s.d>(x.r+y.r)*F.roce+.12)continue;const fr=-V.punto(x.d,y.d);
    if(fr>F.frontal){const L=V.dist(x.o,y.o);const q={id:b.nuevoId(),x,y,s:lim(V.dist(x.o,s.p)/L,.12,.88),v:0,tension:0,esfuerzo:[0,0],t:0,tic:0,dx:V.norm(V.resta(y.o,x.o))};x.lucha=y.lucha=q;b.forcejeos.push(q);b.avisos.di('forcejeo',{f:q});continue}
    // se cruzan de lado: el más fuerte corta al otro
    const c=choque({fuerza:x.potencia*.3,masa:.1,v:V.esc(x.d,9),e:x.e,dura:1},{fuerza:y.potencia*.3,masa:.1,v:V.esc(y.d,9),e:y.e,dura:1});const p=V.mez(s.p,s.q,.5);if(c.domina<.42)x.largo=Math.min(x.largo,V.dist(x.o,p));else if(c.domina>.58)y.largo=Math.min(y.largo,V.dist(y.o,p));if((x.cruza||0)<b.t){x.cruza=b.t+.25;anuncia({...c,explota:0},p,x,y)}}
   for(const f of [...b.forcejeos]){
    const {x,y}=f,lx=x.de,ly=y.de;f.t+=dt;const acaba=(gana,motivo)=>{f.fin=true;b.forcejeos.splice(b.forcejeos.indexOf(f),1);x.lucha=y.lucha=null;const p=V.copia(f.p||V.mez(x.o,y.o,f.s));b.avisos.di('forcejeoFin',{f,gana,motivo,p});return p};
    if(x.fin||y.fin||!x.sale||!y.sale){const g=!x.fin&&x.sale?x:!y.fin&&y.sale?y:null;acaba(g,'suelta');if(g)g.potencia*=1+Math.min(.35,f.tension*.05);continue}
    const linea=V.resta(y.o,x.o),L=V.largo(linea),u=V.esc(linea,1/L);
    // quien se mueve bastante hacia un lado deja de estar enfrente: los chorros se sueltan
    const qx=lx.orden.apunta,qy=ly.orden.apunta,des=q=>q||null;if(L<1.2||V.punto(u,f.dx)<Math.cos(F.angulo)||[[x,qx],[y,qy]].some(([o,q])=>q&&V.punto(V.norm(V.resta(q,o.o)),o===x?u:V.esc(u,-1))<.35)){acaba(null,'rompe');continue}
    const fuerza=(o,l,otro,k)=>{const r=l.rec,fz=l.orden.forzar&&r.energia>2&&!l.agotado;if(fz){if(!l.sinCoste)r.energia-=dt*F.gastoForzar;COMBATE.cansa(l,dt*F.aguanteForzar);f.esfuerzo[k]=Math.min(1.6,f.esfuerzo[k]+dt*.42)}else f.esfuerzo[k]=Math.max(0,f.esfuerzo[k]-dt*.3);
     return Math.pow(o.potencia*(1+.3*(l.accion?.carga||0)),.75)*afinidad(o.e,otro.e)*(fz?F.forzar:1)*(.72+.28*r.energia/l.max.energia)*Math.pow(l.at.sostiene,.5)*(.86+.14*r.concentracion/l.max.concentracion)*(.82+.18*r.estabilidad/l.max.estabilidad)*(1-.16*l.cansado)*(l.suelo?1:.93)*(1+lim((o.o.y-otro.o.y)*.05,-.1,.1))*(1-.3*Math.max(0,f.esfuerzo[k]-.8))*b.potenciaClima(o.tipo)};
    const a=fuerza(x,lx,y,0),z=fuerza(y,ly,x,1),r=(a-z)/(a+z);f.ventaja=r;f.v+=(r*F.empuje-f.v*1.6)*dt+(b.azar()-.5)*.012;f.s+=f.v*dt;f.tension+=dt*(a+z)*F.tension*.35;f.p=V.suma(x.o,u,f.s*L);f.p.y+=Math.sin(f.t*9)*.02;
    x.d=V.norm(V.resta(f.p,x.o));y.d=V.norm(V.resta(f.p,y.o));x.largo=V.dist(x.o,f.p);y.largo=V.dist(y.o,f.p);x.punta=y.punta=f.p;
    if((f.tic+=dt)>.25){f.tic=0;const c=choque({fuerza:x.potencia*.25,masa:.1,v:V.esc(x.d,9),e:x.e,dura:1},{fuerza:y.potencia*.25,masa:.1,v:V.esc(y.d,9),e:y.e,dura:1});anuncia({...c,explota:0,resultado:'forcejeo'},f.p,x,y)}
    if(f.s<.07||f.s>.93){const g=f.s>.5?x:y,pd=g===x?y:x,ld=pd.de,n=F.explosion*(.5+Math.min(1,f.tension*.12)),p=acaba(g,'gana');pd.sale=false;quita(pd,'superado');b.corta(ld);b.avisos.di('explosion',{p,fuerza:n,r:1.8,tipos:[x.tipo,y.tipo]});b.hiere(ld,{de:g.de,mov:g.mov,tipo:g.tipo,autor:g.autor,emite:1,potencia:n*.8,fisico:.3,dir:V.norm(V.de(g.d.x,0,g.d.z)),punto:p,empuje:8,elevacion:3.6,rompe:40,interrumpe:3});g.potencia*=.6;if(g.de.accion?.mov===g.mov)g.de.accion.dura=Math.min(g.de.accion.dura,g.de.accion.t+.25)}
    else if(f.t>F.maximo||f.esfuerzo[0]>1&&f.esfuerzo[1]>1||f.esfuerzo[0]>=1.55||f.esfuerzo[1]>=1.55){const p=acaba(null,'explota'),n=F.explosion*(.7+Math.min(1.2,f.tension*.14));for(const o of [x,y]){o.sale=false;quita(o,'explosion');b.corta(o.de)}explota(p,n,null,null,[x.tipo,y.tipo]);for(const [o,s] of [[x,-1],[y,1]]){const l=o.de;b.hiere(l,{de:o===x?ly:lx,mov:{nombre:'Explosión del choque',rango:'fuerte'},tipo:'Normal',empuja:true,potencia:n*.35,fisico:1,dir:V.norm(V.de(u.x*s,0,u.z*s)),punto:centro(l),empuje:7,elevacion:2.6,rompe:30,interrumpe:3})}}
   }
  }
  function avanzaAtaques(dt){
   for(const l of b.luchadores)b.controla(l,dt);
   for(const o of [...A]){if(o.fin)continue;if(o.forma==='proyectil')mueveProyectil(o,dt);else if(o.forma==='flujo')mueveChorro(o,dt);else if(o.forma==='onda')mueveOnda(o,dt);else if(o.forma==='campo')mueveCampo(o,dt);else if(o.forma==='barrera'){o.t+=dt;o.p=centro(o.de)}}
   for(const l of b.luchadores){const a=l.accion;if(a?.mov.forma==='agarre'&&a.fase===1&&!a.nada)levanta(l,a,dt)}
   cruces();luchas(dt);mueveIlusiones(dt);for(let i=A.length-1;i>=0;i--)if(A[i].fin)A.splice(i,1)
  }
  // Un ataque pasa a ser de otro y vuela hacia quien lo lanzó. Sigue teniendo la fuerza de su autor
  function devuelve(o,l){o.de=l;o.equipo=l.equipo;o.dados.clear();o.regresa=false;const v=b.cercano(l,24,3.2);o.v=V.esc(v?V.norm(V.resta(centro(v),o.p)):V.norm(V.esc(o.v,-1)),Math.max(9,V.largo(o.v)*1.1));o.vida=o.t+1.8;o.cambio=b.t;b.avisos.di('desvio',{ataque:o,por:l,captura:true})}
  // Un temblor que no viene de un movimiento: el peso de alguien al caer
  const PISADA={id:'pisada',nombre:'Pisada',tipo:'Tierra',clase:'fisico',forma:'onda',fisico:.9,velocidad:8,ancho:.5,altoMax:.3,elevacion:0,empuje:1.6,rompe:9,interrumpe:1,destruye:.5,rango:'leve'};
  const nuevaOnda=(l,x)=>nuevo('onda',l,{mov:{...PISADA,...x},tipo:'Tierra',vivo:null},{p:V.copia(l.p),radio:l.radio,antes:l.radio,fuerza:x.potencia*l.at.fuerza});
  Object.assign(b,{devuelve,nuevaOnda,lanza,sigue,avanzaAtaques,explota,boca,buscaObjeto,quitaAtaque:quita,borraIlusion(s,por){if(s.fin)return;s.fin=s.ko=true;b.ilusiones.splice(b.ilusiones.indexOf(s),1);b.avisos.di('ilusionFin',{s,por})}})
 }
})();

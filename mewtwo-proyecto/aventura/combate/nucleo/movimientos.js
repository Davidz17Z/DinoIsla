// Hacer un movimiento (AbilitySystem, AbilityExecutor): costes, las fases anticipa → prepara → ejecuta → recupera, cargas, fintas y enlaces.
// Lo que sale de cada uno (golpe, chorro, onda…) está en ataques.js; los números, en datos/movimientos.json.
(()=>{
 const {DATOS,REGLAS,V,cansa,puede,adelante,lim,mez,centro,sobre}=COMBATE,MOVS=DATOS.movimientos;for(const id in MOVS)MOVS[id].id=id;
 const FASES=['anticipa','prepara','ejecuta','recupera'];
 COMBATE.movimientos=b=>{
  const tipoDe=(l,m)=>m.tipo==='propio'?l.perfil.golpe:m.tipo,coste=(m,l)=>{const c=m.coste||{},k=l?COMBATE.habilidades.coste(b,l)/l.at.eficiencia:1;return l&&c.energia?{...c,energia:c.energia*k}:c};
  // ¿Puede? Devuelve '' si sí, o por qué no: lo usan la interfaz y la IA
  function falta(l,id){const m=MOVS[id];if(!m)return 'no existe';if(l.recargas[id]>0)return 'recarga';const c=coste(m,l);if(l.sinCoste)return '';if((c.energia||0)>l.rec.energia)return 'energía';if((c.concentracion||0)>l.rec.concentracion)return 'concentración';if((c.aguante||m.aguante||0)>0&&l.rec.aguante<=1)return 'aguante';return ''}
  const cae=m=>m.forma==='onda'||m.forma==='muro';   // lo que sale del suelo: en el aire, baja de golpe y sale al caer
  const enlaza=l=>{const a=l.accion;return !a||a.fase===3&&a.t>=a.dura*(a.vendido?.95:a.mov.libre??.6)};
  function empieza(l,id){
   const m=MOVS[id];if(!puede(l)||!enlaza(l)||falta(l,id)||l.esquiva&&l.esquiva.t<.2)return false;
   const c=coste(m,l);if(!l.sinCoste){l.rec.energia-=c.energia||0;l.rec.concentracion-=c.concentracion||0;if(c.aguante||m.aguante)cansa(l,c.aguante||m.aguante)}
   if(l.accion)termina(l,false);if(l.impulso){l.impulso=null;l.v=V.esc(l.v,.45);l.cuelga=b.t+REGLAS.persigue.cuelga}l.guardia=null;l.esquiva=null;l.volando=l.volando&&!cae(m)&&!m.pica;
   const a=l.accion={mov:m,tipo:tipoDe(l,m),fase:-1,t:0,total:0,dura:0,carga:0,sigueApunta:true,fijo:null,vivo:[],dados:new Set(),id:b.nuevoId(),alarga:1/l.at.ejecucion};
   // la máquina avisa: el primer golpe de cada tanda se ve venir el tiempo justo para contestar (más cuanto más fácil)
   if(l.mente){const N=l.mente.N,T=m.tiempos[0]+m.tiempos[1];a.alarga=Math.max((N.avisa||1)/l.at.ejecucion,m.forma!=='barrera'&&!l.combo?(N.minimo||0)/T:0)}
  l.ultimo={id,t:b.t};
   // golpear de cerca: mientras arma el golpe se acerca solo al que tiene delante, salvo que se esté pidiendo ir hacia otro lado
   if(m.forma==='golpe'){const v=l.sinAyuda?null:b.cercano(l,m.avance+m.alcance+1.7,1.9),o=l.orden;if(v){const x=v.p.x-l.p.x,z=v.p.z-l.p.z;if((o.mx*x+o.mz*z)/(Math.hypot(x,z)||1)>-.35)a.presa=v}}
   b.avisos.di('movimiento',{l,mov:m,accion:a});fase(l,a,0);return true
  }
  const frena=l=>1+REGLAS.cansancio.recupera*l.cansado;
  function fase(l,a,n){
   a.fase=n;a.t=0;a.dura=a.mov.tiempos[n]*(n===3?frena(l)/l.at.ejecucion:n<2&&l.ventaja>0?.8:n<2?1+.12*l.cansado:1)*(n<2?a.alarga:1);b.avisos.di('fase',{l,mov:a.mov,accion:a,fase:FASES[n]});
   if(n===2){if(a.mov.recarga)l.recargas[a.mov.id]=a.mov.recarga/l.at.ritmo;b.lanza(l,a)}
   if(n===3){if(a.mov.falla&&!a.acierto){a.vendido=true;a.dura=a.mov.falla*frena(l);b.avisos.di('fallo',{l,mov:a.mov,accion:a})}a.sigueApunta=false;a.fijo=null;l.avanza=null;l.pica=0}
  }
  function termina(l,avisa=true){const a=l.accion;if(!a)return;l.accion=null;l.avanza=null;l.acerca=false;l.pica=0;a.fin=true;for(const x of a.vivo)x.suelta?.('fin');if(avisa)b.avisos.di('fin',{l,mov:a.mov})}
  // Cortar uno mismo lo que empieza: así se hace una finta. Solo en la anticipación, o al preparar algo cargado
  function finta(l){const a=l.accion;if(!a||a.fase>1||a.fase===1&&!a.mov.carga)return false;if(a.fase===1)l.recargas[a.mov.id]=Math.max(l.recargas[a.mov.id]||0,(a.mov.recarga||0)*.4);const c=coste(a.mov,l);l.rec.energia=Math.min(l.max.energia,l.rec.energia+(c.energia||0)*(a.fase===0?.8:.4));b.corta(l,'finta');return true}
  function pasaAccion(l,dt){
   const a=l.accion;if(!a)return;if(a.parado>0){a.parado-=dt;return}const m=a.mov,o=l.orden;a.t+=dt;a.total+=dt;l.acerca=false;
   // el final de un golpe se puede dejar andando: el cuerpo no se queda clavado hasta que acabe la animación
   if(l.control==='jugador'&&a.fase===3&&!l.cola&&enlaza(l)&&Math.hypot(o.mx,o.mz)>.6){termina(l);return}
   if(a.presa&&a.fase<2&&!a.presa.ko){const v=a.presa,x=v.p.x-l.p.x,z=v.p.z-l.p.z,d=Math.hypot(x,z)||1,falta=d-(l.radio+v.radio)-m.avance*.7-m.alcance*.35*Math.min(1,l.alto);if(falta>0){const queda=Math.max(.03,(m.tiempos[0]+m.tiempos[1])*a.alarga-a.total),s=Math.min(falta/queda,l.anatomia.pesado?3.4:l.suelo?7.5:9);l.v.x+=(x/d*s-l.v.x)*Math.min(1,dt*22);l.v.z+=(z/d*s-l.v.z)*Math.min(1,dt*22);l.acerca=true}
    // saltando, también se pone a su altura
    if(!l.suelo&&!l.volando&&!m.pica&&d<4.5){const queda=Math.max(.06,(m.tiempos[0]+m.tiempos[1])*a.alarga+m.tiempos[2]*.5-a.total),y=lim((v.p.y+v.alto*.55-l.p.y-l.alto*.5)/queda,-7,4.2);l.v.y+=(y-l.v.y)*Math.min(1,dt*13)}}
   if(a.fase===1&&m.carga&&o.manten&&a.carga<1&&a.t>=a.dura){a.carga=Math.min(1,a.carga+dt/m.carga);l.rec.energia=Math.max(0,l.rec.energia-(l.sinCoste?0:dt*7));if(l.rec.energia>0){if(a.carga>=1)b.avisos.di('cargado',{l,mov:m,accion:a});return}}
   // «fija»: poco antes de salir deja de corregir. A partir de ahí, apartarse sirve
   if(a.fase===1&&m.fija&&!a.meta&&a.dura-a.t<=m.fija&&!(m.guiaPorMovimiento&&l.control==='jugador')){a.sigueApunta=false;a.fijo=l.cara;a.meta=V.copia(o.apunta||V.suma(l.p,adelante(l),8));b.avisos.di('fijaRumbo',{l,mov:m,accion:a,meta:a.meta})}
   if(a.fase===2){b.sigue(l,a,dt);if(l.accion!==a)return;if(a.sostiene){if(a.t<a.dura)return;a.sostiene=false}}
   if(a.fase===1&&a.t>=a.dura&&cae(m)&&!l.suelo&&a.total<3){l.volando=false;l.pica=13;a.desdeAire=true;return}
   if(a.t>=a.dura){if(a.desdeAire)l.pica=0;if(a.fase<3)fase(l,a,a.fase+1);else{termina(l)}}
  }
  // El golpe ligero encadena solo si se sigue pulsando a tiempo; en el aire es otro
  const alto=l=>!l.suelo&&(!l.volando||l.p.y-b.entorno.suelo(l.p.x,l.p.z)>l.alto*.8);
  function ligero(l){const g=l.perfil;if(alto(l)){const q=l.anatomia.golpesAire;return q[l.tCombo<.55?l.combo:0]||q[0]}return g.ligero[l.tCombo<.55?l.combo:0]||g.ligero[0]}
  function resuelve(l,q){if(q==='ligero')return ligero(l);if(q==='fuerte')return alto(l)?l.perfil.aereo:l.perfil.fuerte;return q}
  // Lee la orden de este paso. Lo que se pulsa un poco antes de tiempo se guarda un instante
  function obedece(l,dt){
   const o=l.orden,R=REGLAS;if(l.ko){o.mov=null;o.esquiva=o.salta=false;return}
   if(o.cancela)finta(l);
   // Esquivar manda sobre todo lo demás y borra lo que estuviera guardado: nunca sale después un ataque viejo. Cuánto se guarda está en reglas.json
   const G=R.guardado[l.control==='jugador'?'jugador':'ia'],quieto=l.pose!=='volando',cubre=l.control==='jugador'&&o.guardia&&!l.cubria;l.cubria=o.guardia;if(cubre&&l.cola&&l.cola.que!=='esquiva')l.cola=null;   // se cubre: ha cambiado de idea, y lo que esperaba turno se olvida
   if(o.esquiva&&quieto){l.cola={que:'esquiva',t:G.esquiva,hacia:o.hacia};o.esquiva=false;o.mov=null}else if(o.mov){l.cola={que:o.mov,t:G.mov};o.mov=null}else if(o.salta&&quieto){l.cola={que:'salta',t:G.salta};o.salta=false}
   o.hacia=null;
   if(l.cola){
    const q=l.cola.que;let hecho=false;
    if(q==='esquiva')hecho=esquiva(l,l.cola.hacia);else if(q==='salta')hecho=salta(l);
    else{const id=resuelve(l,q),g=q==='ligero';hecho=empieza(l,id);if(hecho){if(g){const m=MOVS[id];l.combo=m.sigue??0;l.tCombo=-(m.tiempos[0]+m.tiempos[1]+m.tiempos[2]+m.tiempos[3])}else l.combo=0}else if(!l.accion&&falta(l,id)){b.avisos.di('noPuede',{l,id,falta:falta(l,id)});hecho=true}}
    if(hecho||(l.cola.t-=dt)<=0)l.cola=null
   }
   // guardia: se puede levantar en cualquier momento libre, y tarda un instante
   const quiere=o.guardia&&puede(l)&&!l.accion&&!l.esquiva&&!l.agotado&&(l.suelo||l.volando);if(quiere&&!l.guardia){l.guardia={t:-R.guardia.sube};b.avisos.di('cubre',{l})}else if(!quiere&&l.guardia)l.guardia=null;if(l.guardia)l.guardia.t+=dt
  }
  function esquiva(l,hacia){
   const R=REGLAS.esquiva,o=l.orden;if(!puede(l)||l.esquiva||l.tEsquiva<R.espera||l.agotado)return false;const a=l.accion;if(a){if(a.fase===2&&!a.sostiene||a.fase===3&&a.t<a.dura*(a.mov.rango==='fuerte'?.35:.12))return false;if(a.fase<2)finta(l);b.corta(l,'esquiva')}
   let x=hacia?hacia.x:o.mx,z=hacia?hacia.z:o.mz;const m=Math.hypot(x,z);if(m<.2){   // sin decir hacia dónde: atrás, pero si le viene alguien embistiendo, a un lado, que hacia atrás lo alcanzaría igual
    const f=adelante(l),q=l.control==='jugador'&&b.luchadores.find(v=>v.equipo!==l.equipo&&!v.ko&&v.accion?.mov.forma==='carga'&&v.accion.fase<3);if(q){const u=V.norm(V.de(l.p.x-q.p.x,0,l.p.z-q.p.z)),s=u.z*f.x-u.x*f.z>0?-1:1;x=u.z*s;z=-u.x*s}else{x=-f.x;z=-f.z}
   }else{x/=m;z/=m}
   const largo=l.anatomia.esquiva*l.at.evasion*(1-R.seguidas*Math.min(3,l.esquivas))*(1-.2*l.cansado)*(l.suelo?1:.8)*(b.entorno.agarre(l.p.x,l.p.z)*.35+.65);l.impulso=null;cansa(l,REGLAS.recursos.aguante.esquiva/l.at.evasion*(1+.2*l.esquivas));l.esquivas++;l.guardia=null;l.esquiva={t:0,x,z,largo,perfecta:false,desde:V.copia(l.p)};if(!l.suelo&&l.v.y<0)l.v.y*=.3;b.avisos.di('esquiva',{l,x,z});return true
  }
  // Perseguir: a quién se puede alcanzar ahora mismo con el segundo salto. Devuelve null si a nadie; «cansado» si solo falta aguante
  function persigue(l){
   const R=REGLAS.persigue,o=l.orden;if(l.suelo||l.vuela||l.nada||l.impulso||l.esquiva||l.ko||l.pose!=='pie'||(l.impulsos||0)>=R.cargas)return null;const c=centro(l),v=b.luchadores.filter(v=>v.equipo!==l.equipo&&!v.ko).map(v=>({v,s:sobre(v,c)})).filter(q=>q.s.d<R.alcance&&q.s.d>l.radio+R.para).sort((x,y)=>x.s.d-y.s.d)[0];if(!v)return null;
   const x=v.v.p.x-l.p.x,z=v.v.p.z-l.p.z,n=Math.hypot(x,z)||1,m=Math.hypot(o.mx,o.mz);if(v.s.d<R.minimo&&v.v.suelo||m>.3&&n>v.v.radio+l.radio+.4&&(o.mx*x+o.mz*z)/(m*n)<-.2)return null;   // pidiendo irse, el segundo salto es para irse
   const t=b.entorno.camino(c,v.s.p,.12);if(t&&t.que!=='agua'&&V.dist(t.p,v.s.p)>v.s.r+.1)return null;
   return {...v,cansado:l.agotado||l.rec.aguante<R.aguante*.5}
  }
  function impulso(l,q){
   const R=REGLAS.persigue,v=q.v,c=centro(l);let x=l.p.x-v.p.x,z=l.p.z-v.p.z,n=Math.hypot(x,z),lado=null;if(l.accion)b.corta(l,'salto');
   if(n<v.radio+l.radio+.5&&q.s.p.y>c.y+.5){const o=l.orden,m=Math.hypot(o.mx,o.mz);if(m>.3){x=o.mx;z=o.mz;n=m}else if(n<.15){x=Math.cos(v.cara);z=-Math.sin(v.cara);n=1}lado={x:x/n,z:z/n}}
   cansa(l,R.aguante);l.guardia=null;l.impulsos=(l.impulsos||0)+1;l.saltos=Math.max(2,l.saltos);l.impulso={v,t:0,lado,d:lado?V.norm(V.de(lado.x,1,lado.z)):V.norm(V.resta(q.s.p,c))};b.avisos.di('persigue',{l,v,lado});return true
  }
  function salta(l){
   if(l.control==='jugador'||l.orden.persigue){const q=persigue(l),a=l.accion;if(q&&(!a||enlaza(l)||a.fase===3)){if(q.cansado){b.avisos.di('noPuede',{l,id:'persigue',falta:'aguante'});return true}return impulso(l,q)}}
   if(!puede(l)||l.esquiva||!l.suelo&&l.saltos>=l.anatomia.saltos)return false;const a=l.accion,o=l.orden;
   // saltar no corta lo que se está preparando ni lo que se está lanzando: se sigue haciendo en el aire
   const sigue=a&&a.mov.forma!=='barrera'&&(a.fase<2||a.fase===2&&(a.mov.forma==='proyectil'||a.mov.forma==='flujo'&&!a.chorro?.lucha));if(a&&!sigue){if(!(a.fase===3&&(enlaza(l)||a.mov.rango==='leve')))return false;b.corta(l,'salto')}
   // el segundo salto, además, cambia de dirección
   const otro=!l.suelo,m=Math.hypot(o.mx,o.mz);if(otro&&m>.2){const v=l.velocidad*.9;l.v.x=mez(l.v.x,o.mx/m*v,.75);l.v.z=mez(l.v.z,o.mz/m*v,.75)}
   cansa(l,REGLAS.recursos.aguante.salto);l.guardia=null;l.v.y=l.salto*(1-.12*l.cansado)*(l.campo?1.15:1)*(otro?.92:1);l.suelo=false;l.brinco=true;l.saltos=otro?Math.max(2,l.saltos+1):1;l.aire=0;l.tAire=Math.min(l.tAire,.25);b.avisos.di('salta',{l,otro});return true
  }
  Object.assign(b,{persigue,empieza,termina,finta,pasaAccion,obedece,falta,enlaza,tipoDe,resuelve})
 }
})();

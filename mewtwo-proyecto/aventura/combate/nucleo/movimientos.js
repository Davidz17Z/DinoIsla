// Hacer un movimiento (AbilitySystem, AbilityExecutor): costes, las fases anticipa → prepara → ejecuta → recupera, cargas, fintas y enlaces.
// Lo que sale de cada uno (golpe, chorro, onda…) está en ataques.js; los números, en datos/movimientos.json.
(()=>{
 const {DATOS,REGLAS,V,cansa,puede,adelante}=COMBATE,MOVS=DATOS.movimientos;for(const id in MOVS)MOVS[id].id=id;
 const FASES=['anticipa','prepara','ejecuta','recupera'];
 COMBATE.movimientos=b=>{
  const tipoDe=(l,m)=>m.tipo==='propio'?l.perfil.golpe:m.tipo,coste=m=>m.coste||{};
  // ¿Puede? Devuelve '' si sí, o por qué no: lo usan la interfaz y la IA
  function falta(l,id){const m=MOVS[id];if(!m)return 'no existe';if(l.recargas[id]>0)return 'recarga';const c=coste(m);if(l.sinCoste)return '';if((c.energia||0)>l.rec.energia)return 'energía';if((c.concentracion||0)>l.rec.concentracion)return 'concentración';if((c.aguante||m.aguante||0)>0&&l.rec.aguante<=1)return 'aguante';return ''}
  const enlaza=l=>{const a=l.accion;return !a||a.fase===3&&a.t>=a.dura*(a.mov.libre??.6)};
  function empieza(l,id){
   const m=MOVS[id];if(!puede(l)||!enlaza(l)||falta(l,id)||l.esquiva&&l.esquiva.t<.2)return false;
   if(!l.suelo&&!l.volando&&['onda','muro'].includes(m.forma))return false;
   const c=coste(m);if(!l.sinCoste){l.rec.energia-=c.energia||0;l.rec.concentracion-=c.concentracion||0;if(c.aguante||m.aguante)cansa(l,c.aguante||m.aguante)}
   if(l.accion)termina(l,false);l.guardia=null;l.esquiva=null;l.volando=l.volando&&m.forma!=='onda';
   const a=l.accion={mov:m,tipo:tipoDe(l,m),fase:-1,t:0,total:0,dura:0,carga:0,sigueApunta:true,fijo:null,vivo:[],dados:new Set(),id:b.nuevoId()};l.ultimo={id,t:b.t};b.avisos.di('movimiento',{l,mov:m,accion:a});fase(l,a,0);return true
  }
  const frena=l=>1+REGLAS.cansancio.recupera*l.cansado;
  function fase(l,a,n){
   a.fase=n;a.t=0;a.dura=a.mov.tiempos[n]*(n===3?frena(l):n<2&&l.ventaja>0?.8:n<2?1+.12*l.cansado:1);b.avisos.di('fase',{l,mov:a.mov,accion:a,fase:FASES[n]});
   if(n===2){if(a.mov.recarga)l.recargas[a.mov.id]=a.mov.recarga;b.lanza(l,a)}
   if(n===3){a.sigueApunta=false;a.fijo=null;l.avanza=null;l.pica=0}
  }
  function termina(l,avisa=true){const a=l.accion;if(!a)return;l.accion=null;l.avanza=null;l.pica=0;a.fin=true;for(const x of a.vivo)x.suelta?.('fin');if(avisa)b.avisos.di('fin',{l,mov:a.mov})}
  // Cortar uno mismo lo que empieza: así se hace una finta. Solo en la anticipación, o al preparar algo cargado
  function finta(l){const a=l.accion;if(!a||a.fase>1||a.fase===1&&!a.mov.carga)return false;if(a.fase===1)l.recargas[a.mov.id]=Math.max(l.recargas[a.mov.id]||0,(a.mov.recarga||0)*.4);const c=coste(a.mov);l.rec.energia=Math.min(l.max.energia,l.rec.energia+(c.energia||0)*(a.fase===0?.8:.4));b.corta(l,'finta');return true}
  function pasaAccion(l,dt){
   const a=l.accion;if(!a)return;if(a.parado>0){a.parado-=dt;return}const m=a.mov,o=l.orden;a.t+=dt;a.total+=dt;
   if(a.fase===1&&m.carga&&o.manten&&a.carga<1&&a.t>=a.dura){a.carga=Math.min(1,a.carga+dt/m.carga);l.rec.energia=Math.max(0,l.rec.energia-(l.sinCoste?0:dt*7));if(l.rec.energia>0){if(a.carga>=1)b.avisos.di('cargado',{l,mov:m,accion:a});return}}
   if(a.fase===2){b.sigue(l,a,dt);if(l.accion!==a)return;if(a.sostiene){if(a.t<a.dura)return;a.sostiene=false}}
   if(a.t>=a.dura){if(a.fase<3)fase(l,a,a.fase+1);else{termina(l)}}
  }
  // El golpe ligero encadena solo si se sigue pulsando a tiempo; en el aire es otro
  function ligero(l){const g=l.perfil;if(!l.suelo&&!l.volando)return g.aereo;if(l.volando&&l.p.y-b.entorno.suelo(l.p.x,l.p.z)>l.alto*.8)return g.aereo;return g.ligero[l.tCombo<.55?l.combo:0]||g.ligero[0]}
  function resuelve(l,q){if(q==='ligero')return ligero(l);if(q==='fuerte')return !l.suelo&&!l.volando?l.perfil.aereo:l.perfil.fuerte;return q}
  // Lee la orden de este paso. Lo que se pulsa un poco antes de tiempo se guarda un instante
  function obedece(l,dt){
   const o=l.orden,R=REGLAS;if(l.ko){o.mov=null;o.esquiva=o.salta=false;return}
   if(o.cancela)finta(l);
   if(o.mov){l.cola={que:o.mov,t:.22};o.mov=null}else if(o.esquiva&&l.pose!=='volando'){l.cola={que:'esquiva',t:.16};o.esquiva=false}else if(o.salta&&l.pose!=='volando'){l.cola={que:'salta',t:.14};o.salta=false}
   if(l.cola){
    const q=l.cola.que;let hecho=false;
    if(q==='esquiva')hecho=esquiva(l);else if(q==='salta')hecho=salta(l);
    else{const id=resuelve(l,q),g=q==='ligero';hecho=empieza(l,id);if(hecho){if(g){const m=MOVS[id];l.combo=m.sigue??0;l.tCombo=-(m.tiempos[0]+m.tiempos[1]+m.tiempos[2]+m.tiempos[3])}else l.combo=0}else if(!l.accion&&falta(l,id)){b.avisos.di('noPuede',{l,id,falta:falta(l,id)});hecho=true}}
    if(hecho||(l.cola.t-=dt)<=0)l.cola=null
   }
   // guardia: se puede levantar en cualquier momento libre, y tarda un instante
   const quiere=o.guardia&&puede(l)&&!l.accion&&!l.esquiva&&!l.agotado&&(l.suelo||l.volando);if(quiere&&!l.guardia){l.guardia={t:-R.guardia.sube};b.avisos.di('cubre',{l})}else if(!quiere&&l.guardia)l.guardia=null;if(l.guardia)l.guardia.t+=dt
  }
  function esquiva(l){
   const R=REGLAS.esquiva,o=l.orden;if(!puede(l)||l.esquiva||l.tEsquiva<R.espera||l.agotado)return false;const a=l.accion;if(a){if(a.fase===2&&!a.sostiene||a.fase===3&&a.t<a.dura*.35)return false;if(a.fase<2)finta(l);b.corta(l,'esquiva')}
   let x=o.mx,z=o.mz;const m=Math.hypot(x,z);if(m<.2){const f=adelante(l);x=-f.x;z=-f.z}else{x/=m;z/=m}
   const largo=l.anatomia.esquiva*(1-R.seguidas*Math.min(3,l.esquivas))*(1-.2*l.cansado)*(l.suelo?1:.8)*(b.entorno.agarre(l.p.x,l.p.z)*.35+.65);cansa(l,REGLAS.recursos.aguante.esquiva*(1+.2*l.esquivas));l.esquivas++;l.guardia=null;l.esquiva={t:0,x,z,largo,perfecta:false,desde:V.copia(l.p)};if(!l.suelo&&l.v.y<0)l.v.y*=.3;b.avisos.di('esquiva',{l,x,z});return true
  }
  function salta(l){
   if(!puede(l)||l.esquiva||!l.suelo&&l.saltos>=l.anatomia.saltos)return false;const a=l.accion;if(a){if(a.fase>=1&&!(a.fase===3&&enlaza(l)))return false;b.corta(l,'salto')}
   cansa(l,REGLAS.recursos.aguante.salto);l.guardia=null;l.v.y=l.salto*(1-.12*l.cansado)*(l.campo?1.15:1);l.suelo=false;l.saltos++;l.aire=0;b.avisos.di('salta',{l});return true
  }
  Object.assign(b,{empieza,termina,finta,pasaAccion,obedece,falta,enlaza,tipoDe,resuelve})
 }
})();

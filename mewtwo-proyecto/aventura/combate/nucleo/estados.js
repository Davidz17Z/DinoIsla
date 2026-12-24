// Estados alterados (StatusEffectSystem): se llenan golpe a golpe, empiezan al llegar a 1, duran poco y se pueden cortar. Números: datos/estados.json
(()=>{
 const {DATOS,lim}=COMBATE;
 const inmune=(l,id)=>DATOS.estados[id].inmunes?.some(t=>l.tipos.includes(t));
 function llena(b,l,id,cuanto,de=null){
  cuanto/=l.at?.temple||1;   // la Defensa Especial frena lo que deja la energía ajena
  const D=DATOS.estados[id];if(!D||l.ko||l.inmortal||l.estados[id]?.activa||l.resisten[id]>0)return;if(inmune(l,id))return;
  l.llenan[id]=(l.llenan[id]||0)+cuanto;if(l.llenan[id]>=1)empieza(b,l,id,de)
 }
 function empieza(b,l,id,de=null,dura){
  const D=DATOS.estados[id];l.llenan[id]=0;l.estados[id]={activa:true,t:0,dura:dura??D.dura,total:dura??D.dura,prox:D.cada?b.azar.entre(...D.cada):0,aviso:false,de};
  if(id==='congelacion'||id==='sueño'){b.corta(l,'estado');l.guardia=null}COMBATE.stats.recalcula(b,l);b.avisos.di('estado',{l,id,datos:D});COMBATE.habilidades.estado(b,l,id,de)
 }
 function acaba(b,l,id,motivo='tiempo'){if(!l.estados[id]?.activa)return;delete l.estados[id];l.resisten[id]=DATOS.estados[id].resiste;COMBATE.stats.recalcula(b,l);b.avisos.di('estadoFin',{l,id,motivo})}
 function pasa(b,l,dt){
  for(const id in l.resisten)l.resisten[id]=Math.max(0,l.resisten[id]-dt);
  for(const id in l.llenan)if(l.llenan[id]>0)l.llenan[id]=Math.max(0,l.llenan[id]-dt*DATOS.estados[id].pierde);
  for(const id of Object.keys(l.estados)){
   const s=l.estados[id],D=DATOS.estados[id];if(!s?.activa)continue;let k=1;
   // Forcejear ayuda a salir antes: moverse contra el hielo, y también contra el sueño
   if((id==='congelacion'&&(Math.hypot(l.orden.mx,l.orden.mz)>.4||l.orden.salta||l.orden.esquiva))||id==='sueño'&&Math.hypot(l.orden.mx,l.orden.mz)>.4)k=D.forcejea||D.despierta;
   s.t+=dt;s.dura-=dt*k;
   if(D.daño)b.desgasta(l,(D.daño+(D.crece||0)*s.t)*dt,id,s.de);
   if(D.cura==='agua'&&(b.entorno.hondo(l.p.x,l.p.z)>l.alto*.3&&l.suelo||l.empapado>0))s.dura-=dt*3;
   if(D.cada){   // parálisis: un tirón que se ve venir
    s.prox-=dt;if(!s.aviso&&s.prox<D.aviso){s.aviso=true;b.avisos.di('estadoAviso',{l,id,t:D.aviso})}
    if(s.prox<=0){s.prox=b.azar.entre(...D.cada);s.aviso=false;if(l.pose==='pie'&&!(l.accion&&l.accion.fase>=2)){b.corta(l,'estado');l.corte=D.corta;b.avisos.di('estadoTiron',{l,id})}}
   }
   if(s.dura<=0)acaba(b,l,id)
  }
  l.empapado=Math.max(0,(l.empapado||0)-dt)
 }
 // Lo caliente deshiela; el agua apaga
 function contacto(b,l,e,fuerza){if(e.calor>.5){if(l.llenan.congelacion>0)l.llenan.congelacion=Math.max(0,l.llenan.congelacion-fuerza*.1);if(l.estados.congelacion?.activa)acaba(b,l,'congelacion','fuego')}if(e.agua>.5){l.empapado=2.5;if(l.estados.quemadura?.activa)l.estados.quemadura.dura-=fuerza*.25}}
 COMBATE.estados={llena,empieza,acaba,pasa,contacto,inmune}
})();

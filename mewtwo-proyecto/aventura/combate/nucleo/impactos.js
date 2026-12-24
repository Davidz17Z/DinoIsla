// Lo que pasa cuando algo da a alguien: guardia, daño, equilibrio, reacción y empujón (DamageSystem). Se instala en cada batalla.
(()=>{
 const {DATOS,REGLAS,V,lim,ang,elemento,eficacia,cansa,estados}=COMBATE;
 COMBATE.impactos=b=>{
  const D=REGLAS.daño,Q=REGLAS.reaccion;
  // Corta lo que esté haciendo
  function corta(l,motivo='golpe'){const a=l.accion;l.esquiva=null;l.avanza=null;l.acerca=false;l.pica=0;if(!a)return;a.fin=true;l.accion=null;a.vivo?.forEach?.(x=>x.suelta?.(motivo));if(a.objeto&&!a.objeto.fuera&&a.objeto.lleva){a.objeto.lleva=null;a.objeto.vuela=false}b.avisos.di('corta',{l,mov:a.mov,motivo})}
  function pose(l,que,t=0){l.pose=que;l.tPose=t}
  function vence(l,de){l.rec.vida=0;l.ko=true;l.guardia=null;corta(l,'ko');l.v.y=Math.max(l.v.y,2.4);l.suelo=false;pose(l,'ko');b.avisos.di('ko',{l,de});b.revisaFin()}
  // Daño sin golpe: quemadura, veneno, suelo ardiendo
  function desgasta(l,n,por,de=null){if(l.ko||b.fase!=='lucha')return;b.apunta(de,l,n,por);if(l.inmortal)return;l.rec.vida-=n;if(l.rec.vida<=0)vence(l,de)}
  function rompeGuardia(l,de){l.guardia=null;corta(l);l.rec.estabilidad=REGLAS.recursos.estabilidad.rota*.7;l.temple=Q.temple*.6;pose(l,'roto',Q.rota);b.avisos.di('guardiaRota',{l,de})}
  /* h: {de, mov, tipo, potencia, fisico, dir, punto, parte, empuje, elevacion, rompe, interrumpe, estado, continuo, bajo, choque} → {guardia, daño, clase} */
  function hiere(l,h){
   if(l.ko||b.fase!=='lucha')return null;const de=h.de,e=elemento(h.tipo),dir=h.dir,frente=Math.abs(ang(Math.atan2(-dir.x,-dir.z),l.cara));
   estados.contacto(b,l,e,h.potencia);
   // ---- guardia ----
   if(l.guardia&&frente<REGLAS.guardia.arco&&!h.bajo){
    const G=REGLAS.guardia;
    if(l.guardia.t>=0&&l.guardia.t<G.perfecta&&!h.continuo){
     l.contra=G.contra;l.rec.concentracion=Math.min(l.max.concentracion,l.rec.concentracion+REGLAS.recursos.concentracion.perfecta);l.congela=.05;
     if(de&&h.cuerpo){de.rec.estabilidad-=h.rompe*1.2;de.congela=.09;de.v.x-=dir.x*2.6;de.v.z-=dir.z*2.6;if(de.accion)de.accion.parado=.18;if(de.rec.estabilidad<=0)rompeGuardia(de,l)}
     b.avisos.di('guardiaPerfecta',{l,de,h});return {guardia:'perfecta',daño:0}
    }
    const gasta=(h.rompe*.55+h.potencia*G.aguante*.6)*(h.continuo?1:1),pasa=h.potencia*D.guardia*(h.fisico>.5?.6:1)*eficacia(h.tipo,l.tipos);cansa(l,gasta);l.v.x+=dir.x*(h.empuje||0)*.35;l.v.z+=dir.z*(h.empuje||0)*.35;
    b.apunta(de,l,pasa,h.mov?.nombre,'guardia');if(!l.inmortal){l.rec.vida-=pasa;if(l.rec.vida<=0){vence(l,de);return {guardia:'si',daño:pasa,clase:3}}}
    if(!h.continuo){l.congela=.03;if(de&&h.cuerpo)de.congela=.05}b.avisos.di('guardia',{l,de,h});if(l.rec.aguante<=0)rompeGuardia(l,de);return {guardia:'si',daño:pasa}
   }
   // ---- daño: la parte elemental depende del tipo; el empujón, no ----
   const ef=eficacia(h.tipo,l.tipos),f=h.fisico??.5,p=l.perfil,q=de?.perfil,ataca=(q?.ataque||1)*f+(q?.especial||1)*(1-f),a=l.accion,abierto=a&&(a.fase===2||a.fase===3)||l.respirando>.3;
   let n=h.potencia*ataca/(p.defensa||1)*((1-f)*ef+f)*b.potenciaClima(h.tipo)*(de?.nivelDaño||1)*(D.general||1);
   if(f>.3&&de?.estados.quemadura?.activa)n*=DATOS.estados.quemadura.fisico;
   if(h.parte==='cabeza')n*=D.cabeza;else if(h.parte==='piernas'||h.parte==='patas')n*=D.piernas;if(frente>2.2)n*=D.espalda;
   const contra=abierto&&!h.continuo;if(contra)n*=D.contra;if(de&&(de.ventaja>0||de.contra>0)&&!h.continuo)n*=D.ventaja;if(l.pose==='roto')n*=D.rota;
   if(!h.continuo){n*=Math.max(D.minimoSeguido,1-D.porSeguido*l.seguidos);l.seguidos++;l.tSeguido=1.3}
   b.apunta(de,l,n,h.mov?.nombre||h.tipo,ef>1?'eficaz':ef===0?'inmune':ef<1?'poco':'');if(!l.inmortal)l.rec.vida-=n;l.sinGolpe=0;if(de){de.danioHecho+=n;if(!h.continuo)de.rec.concentracion=Math.min(de.max.concentracion,de.rec.concentracion+REGLAS.recursos.concentracion.acierto);if(h.cuerpo&&de)de.rec.energia=Math.min(de.max.energia,de.rec.energia+REGLAS.recursos.energia.acierto)}
   if(h.estado&&ef>0)estados.llena(b,l,h.estado.id,h.estado.llena*(h.continuo?h.parteTiempo:1)*(.6+.4*ef)*(l.empapado>0&&h.estado.id==='paralisis'?1.5:1)*(l.empapado>0&&h.estado.id==='congelacion'?1.4:1),de);
   if(l.estados.sueño?.activa)estados.acaba(b,l,'sueño','golpe');
   // ---- equilibrio y reacción ----
   const templado=l.temple>0,firme=a&&(a.fase===1||a.fase===2)?a.mov.firmeza||0:0;l.rec.estabilidad-=(h.rompe||0)*(templado?.35:1)*(1-.5*firme)*(contra?1.2:1)*(h.continuo?h.parteTiempo:1);
   let clase=h.interrumpe||0;if(h.continuo)clase=Math.min(clase,1);if(firme&&(h.rompe||0)*(h.continuo?.3:1)<firme*46)clase-=2;if(templado)clase=Math.min(clase,1);if(l.anatomia.pesado&&clase<3)clase--;if(contra&&clase===2)clase=3;
   const rota=l.rec.estabilidad<=0;if(l.rec.vida<=0){l.v.x+=dir.x*(h.empuje||2)*.8;l.v.z+=dir.z*(h.empuje||2)*.8;b.avisos.di('impacto',{l,de,h,daño:n,ef,clase:3,contra});vence(l,de);return {daño:n,clase:3}}
   const ligero=Math.min(1.35,Math.max(.35,1.15-l.masa/230)),k=(l.anatomia.pesado?.35:1)*ligero*(templado?.6:1);
   if(rota){l.rec.estabilidad=REGLAS.recursos.estabilidad.rota}
   if(l.pose==='volando'||l.pose==='suelo'){   // en el aire: cada golpe lo vuelve a levantar un poco menos
    const e2=Math.max(0,1-.22*l.seguidos);l.v.x=dir.x*(h.empuje||1)*k;l.v.z=dir.z*(h.empuje||1)*k;if(l.pose==='volando')l.v.y=(h.elevacion<0?h.elevacion:Math.max(1.6,(h.elevacion||2.4)*.8)*e2);clase=Math.max(clase,2)
   }else if((clase>=3&&h.elevacion||rota&&(h.elevacion||h.empuje>4))&&!templado){
    corta(l);l.guardia=null;l.v.x=dir.x*(h.empuje||2)*k;l.v.z=dir.z*(h.empuje||2)*k;l.v.y=h.elevacion<0?Math.min(l.v.y,h.elevacion):Math.max(2.2,(h.elevacion||3))*Math.sqrt(k);l.suelo=l.suelo&&l.v.y<=0;l.volando=false;pose(l,'volando');clase=3
   }else if(rota){corta(l);l.guardia=null;l.temple=Q.temple;l.v.x=dir.x*2*k;l.v.z=dir.z*2*k;pose(l,'roto',Q.rota);clase=3;b.avisos.di('equilibrio',{l,de})}
   else if(clase>=2){corta(l);l.guardia=null;l.v.x=dir.x*(h.empuje||1.5)*k;l.v.z=dir.z*(h.empuje||1.5)*k;pose(l,'tocado',clase>=3?Q.fuerte:Q.media)}
   else{const s=h.continuo?h.parteTiempo*3:1;l.v.x+=dir.x*(h.empuje||0)*k*.7*s;l.v.z+=dir.z*(h.empuje||0)*k*.7*s;if(clase===1&&!h.continuo){if(a&&a.fase===0)corta(l);if(!l.accion){pose(l,'tocado',Q.leve)}}}
   if(!h.continuo){const c=REGLAS.congela[h.mov?.rango]||.04;l.congela=Math.max(l.congela,c);if(de&&h.cuerpo)de.congela=Math.max(de.congela,c*.85)}
   l.golpeDir={x:dir.x,z:dir.z,t:b.t,clase,fuerza:n};b.avisos.di('impacto',{l,de,h,daño:n,ef,clase,contra});return {daño:n,clase}
  }
  // Choca volando contra una roca o un árbol
  function contraPared(l,v,c){if(l.pared>b.t)return;l.pared=b.t+.6;const n=Math.min(6,v*.6);b.apunta(l.ultimoDe,l,n,'choque contra '+c.material);if(!l.inmortal){l.rec.vida-=n;if(l.rec.vida<=0)return vence(l,l.ultimoDe)}l.congela=.05;if(c.objeto)b.entorno.daña(c.objeto,v*2.2*Math.min(1.5,l.masa/50),V.de(-c.nx,0,-c.nz));b.avisos.di('pared',{l,v,c})}
  // Toca el suelo
  function toca(l,cae){
   b.avisos.di('cae',{l,v:cae});
   if(l.pose==='volando'){if(l.tecnica>b.t&&!l.agotado){cansa(l,12);l.temple=1.2;pose(l,'pie');l.seguidos=0;b.avisos.di('rueda',{l});return}const h=Math.hypot(l.v.x,l.v.z);l.v.x*=.55;l.v.z*=.55;if(cae>5.5&&!l.boto){l.boto=true;l.v.y=cae*.28;l.suelo=false;return}l.boto=false;pose(l,'suelo',Q.suelo+Math.min(.2,h*.02))}
   else if(l.ko){l.v.x*=.4;l.v.z*=.4}
   else if(l.accion?.fase===3&&l.accion.mov.salto)l.accion.t=Math.max(l.accion.t,l.accion.dura*.7)   // caer de pie acorta la recuperación
  }
  // Las posturas pasan solas de una a otra
  function pasaPose(l,dt){
   if(l.tPose>0)l.tPose-=dt;const o=l.orden;
   if(l.pose==='volando'){l.tVuelo=(l.tVuelo||0)+dt;if(o.esquiva){o.esquiva=false;l.tecnica=b.t+.22}if(o.salta&&l.tVuelo>.42&&l.rec.aguante>14){o.salta=false;cansa(l,14);l.v.x*=.3;l.v.z*=.3;l.v.y=Math.max(l.v.y,2.5);l.temple=1;l.seguidos=0;l.boto=false;pose(l,'pie');b.avisos.di('recuperaAire',{l})}return}
   l.tVuelo=0;if(l.pose==='pie'||l.pose==='ko'||l.tPose>0)return;
   if(l.pose==='suelo'){l.temple=Q.temple;pose(l,'levanta',Q.levanta);b.avisos.di('levanta',{l})}else pose(l,'pie')
  }
  Object.assign(b,{corta,hiere,desgasta,vence,contraPared,toca,pasaPose,pose,rompeGuardia})
 }
})();

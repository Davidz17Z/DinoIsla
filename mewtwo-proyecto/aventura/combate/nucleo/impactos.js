// Lo que pasa cuando algo da a alguien: guardia, daño, equilibrio, reacción y empujón (DamageSystem). Se instala en cada batalla.
(()=>{
 const {DATOS,REGLAS,V,lim,ang,elemento,eficacia,cansa,estados,stats,claseDe}=COMBATE,HAB=COMBATE.habilidades,CRIT=DATOS.estadisticas.critico;
 COMBATE.impactos=b=>{
  const D=REGLAS.daño,Q=REGLAS.reaccion;
  // Corta lo que esté haciendo
  function corta(l,motivo='golpe'){const a=l.accion;l.esquiva=l.impulso=null;l.cuelga=0;l.avanza=null;l.acerca=false;l.pica=0;if(!a)return;a.fin=true;l.accion=null;a.vivo?.forEach?.(x=>x.suelta?.(motivo));if(a.objeto&&!a.objeto.fuera&&a.objeto.lleva){a.objeto.lleva=null;a.objeto.vuela=false}b.avisos.di('corta',{l,mov:a.mov,motivo})}
  function pose(l,que,t=0){l.pose=que;l.tPose=t}
  function vence(l,de){l.rec.vida=0;l.ko=true;l.guardia=null;corta(l,'ko');l.v.y=Math.max(l.v.y,2.4);l.suelo=false;pose(l,'ko');b.avisos.di('ko',{l,de});b.revisaFin()}
  // El daño de un impacto: la fórmula oficial sin redondear, con el ritmo de este combate. Cuenta quien lo lanzó de verdad (h.autor), aunque luego se lo
  // hayan devuelto. h.potencia trae ya la fuerza de quien lo emite: aquí se quita (h.emite) para no contarla dos veces
  function calcula(l,h,crit=false,azar=1){
   const de=h.autor||h.de,m=h.mov,propio=m?.tipo==='propio',f=h.fisico??.5,clase=claseDe(m,f),A=clase==='fisico'?'atq':'ate',Z=clase==='fisico'?'def':'dfe',suyo=de?.stats,n=suyo?de.nivel:l.nivel;
   const poder=h.potencia/(h.emite||1)*D.poder,at=suyo?(crit?stats.efectiva(b,de,A,{sinBajas:true}):de.efectivas[A]):stats.referencia(n).otra,df=crit?stats.efectiva(b,l,Z,{sinSubidas:true}):l.efectivas[Z],r=stats.referencia(l.nivel);
   const ef=HAB.inmune(l,h.tipo)&&!propio?0:eficacia(h.tipo,l.tipos),tipo=propio?(1-f)*ef+f:ef,stab=!propio&&suyo&&de.tipos.includes(h.tipo)?HAB.stab(de):1;
   const cuenta=((2*n/5+2)*poder*at/df)/50+2*Math.min(1,poder/40),ritmo=D.ritmo*r.ps/stats.base(l.nivel,80,1,1);
   return {n:cuenta*ritmo*stab*tipo*b.potenciaClima(h.tipo)*(suyo?HAB.ataque(b,de,h.tipo):1)*HAB.recibe(b,l)*(crit?CRIT.multiplica:1)*azar*(de?.nivelDaño||1)*(de?.golpea?.[m?.id]||1)*(D.general||1),ef,clase,stab}
  }
  // Crítico y variación: se echan una vez por golpe. Los escalones se ganan peleando bien
  function tirada(l,h,frente){
   if(h.continuo)return {crit:false,azar:1};const de=h.de,s=(frente>2.2?CRIT.espalda:0)+(de&&(de.ventaja>0||de.contra>0)?CRIT.ventaja:0)+(h.mov?.critico||0);
   return {crit:!!de?.stats&&!HAB.sinCriticos(l)&&b.azar()<CRIT.tabla[Math.min(CRIT.tabla.length-1,s)],azar:b.azar.entre(...D.variacion)}
  }
  // Quita vida de verdad. Devuelve true si lo ha vencido
  function quitaVida(l,n){if(l.inmortal)return false;const antes=l.rec.vida;l.rec.vida=Math.max(l.piso||-1e9,l.rec.vida-n);if(l.rec.vida<=0&&HAB.aguanta(l,antes))l.rec.vida=1;return l.rec.vida<=0}
  // Daño sin golpe: quemadura, veneno, suelo ardiendo. En tanto por ciento de los PS
  function desgasta(l,n,por,de=null){n*=l.max.vida/100;if(l.ko||b.fase!=='lucha')return;b.apunta(de,l,n,por);if(l.inmortal)return;l.rec.vida=Math.max(l.piso||-1e9,l.rec.vida-n);if(l.rec.vida<=0)vence(l,de)}
  function rompeGuardia(l,de){l.guardia=null;corta(l);l.rec.estabilidad=REGLAS.recursos.estabilidad.rota*.7;l.temple=Q.temple*.6;pose(l,'roto',Q.rota);b.avisos.di('guardiaRota',{l,de})}
  /* h: {de, mov, tipo, potencia, fisico, dir, punto, parte, empuje, elevacion, rompe, interrumpe, estado, continuo, bajo, choque} → {guardia, daño, clase} */
  function hiere(l,h){
   if(l.ko||b.fase!=='lucha')return null;const de=h.de,e=elemento(h.tipo),dir=h.dir,frente=Math.abs(ang(Math.atan2(-dir.x,-dir.z),l.cara));
   // R: cuánto puede quien pega con quien recibe (1, a la par). De ahí salen el empujón, lo que corta y lo que gasta la guardia
   const quien=h.autor||de,R=stats.pulso(quien,l,claseDe(h.mov,h.fisico)==='fisico'),J=REGLAS.empujon;estados.contacto(b,l,e,h.potencia);
   // ---- guardia ----
   if(l.guardia&&frente<REGLAS.guardia.arco&&!h.bajo){
    const G=REGLAS.guardia;
    if(l.guardia.t>=0&&l.guardia.t<G.perfecta&&!h.continuo){
     l.contra=G.contra;l.rec.concentracion=Math.min(l.max.concentracion,l.rec.concentracion+REGLAS.recursos.concentracion.perfecta);l.congela=.05;
     if(de&&h.cuerpo){const w=lim(Math.sqrt(l.masa/de.masa),.35,1.5);de.rec.estabilidad-=h.rompe*1.2;de.congela=.09;de.v.x-=dir.x*2.6*w;de.v.z-=dir.z*2.6*w;if(de.accion)de.accion.parado=.18;if(de.rec.estabilidad<=0)rompeGuardia(de,l)}
     b.avisos.di('guardiaPerfecta',{l,de,h});return {guardia:'perfecta',daño:0}
    }
    const q=lim(Math.pow(R,.4),.5,1.7),gasta=(h.rompe*.55+h.potencia/(h.emite||1)*G.aguante*.6)*q,pasa=calcula(l,h).n*D.guardia*(h.fisico>.5?.6:1);cansa(l,gasta);l.v.x+=dir.x*(h.empuje||0)*.35;l.v.z+=dir.z*(h.empuje||0)*.35;
    b.apunta(de,l,pasa,h.mov?.nombre,'guardia');if(quitaVida(l,pasa)){vence(l,de);return {guardia:'si',daño:pasa,clase:3}}
    if(!h.continuo){l.congela=.03;if(de&&h.cuerpo)de.congela=.05}b.avisos.di('guardia',{l,de,h});if(l.rec.aguante<=0)rompeGuardia(l,de);return {guardia:'si',daño:pasa}
   }
   // ---- daño: la parte elemental depende del tipo; el empujón, no ----
   const f=h.fisico??.5,a=l.accion,abierto=a&&(a.fase===2||a.fase===3)||l.respirando>.3;
   const suerte=tirada(l,h,frente),k0=calcula(l,h,suerte.crit,suerte.azar),ef=k0.ef,crit=suerte.crit&&k0.n>0;let n=k0.n;
   if(HAB.inmune(l,h.tipo))HAB.absorbe(b,l,h.tipo);
   if(!n&&!h.empuja){b.apunta(de,l,0,h.mov?.nombre||h.tipo,'inmune');b.avisos.di('inmune',{l,de,h});return {daño:0,clase:0,inmune:true}}
   if(k0.clase==='fisico'&&quien?.estados?.quemadura?.activa)n*=DATOS.estados.quemadura.fisico;
   if(h.parte==='cabeza')n*=D.cabeza;else if(h.parte==='piernas'||h.parte==='patas')n*=D.piernas;if(frente>2.2)n*=D.espalda;
   const contra=abierto&&!h.continuo;if(contra)n*=D.contra;if(de&&(de.ventaja>0||de.contra>0)&&!h.continuo)n*=D.ventaja;if(l.pose==='roto')n*=D.rota;
   if(!h.continuo){n*=Math.max(D.minimoSeguido,1-D.porSeguido*l.seguidos);l.seguidos++;l.tSeguido=1.3}
   b.apunta(de,l,n,h.mov?.nombre||h.tipo,(crit?'crítico ':'')+(ef>1?'eficaz':ef===0?'inmune':ef<1?'poco':''));const cae=quitaVida(l,n);l.sinGolpe=0;if(de){de.danioHecho+=n;if(!h.continuo)de.rec.concentracion=Math.min(de.max.concentracion,de.rec.concentracion+REGLAS.recursos.concentracion.acierto);if(h.cuerpo&&de)de.rec.energia=Math.min(de.max.energia,de.rec.energia+REGLAS.recursos.energia.acierto)}
   if(h.estado&&ef>0)estados.llena(b,l,h.estado.id,h.estado.llena*(h.continuo?h.parteTiempo:1)*(.6+.4*ef)*(l.empapado>0&&h.estado.id==='paralisis'?1.5:1)*(l.empapado>0&&h.estado.id==='congelacion'?1.4:1),de);
   if(l.estados.sueño?.activa)estados.acaba(b,l,'sueño','golpe');
   // ---- equilibrio y reacción ----
   // con «temple» no se le corta ni se le frena: es la salida de cualquier cadena de golpes
   const templado=l.temple>0,firme=a&&(a.fase===1||a.fase===2)?a.mov.firmeza||0:0;const nada=b.niCaso(l,R,h);l.rec.estabilidad-=(h.rompe||0)*(nada?.15:lim(Math.pow(R,.4),.45,1.8))*(templado?.35:1)*(1-.5*firme)*(contra?1.2:1)*(h.continuo?h.parteTiempo:1);
   let clase=h.interrumpe||0;if(nada||R<J.ni)clase=Math.min(clase-2,0);else if(R<J.aguanta)clase--;else if(R>J.cede&&clase&&!h.continuo)clase++;clase=Math.max(0,Math.min(3,clase));if(h.continuo)clase=Math.min(clase,1);if(firme&&(h.rompe||0)*(h.continuo?.3:1)<firme*46)clase-=2;if(templado)clase=Math.min(clase,1);if(l.anatomia.pesado&&clase<3&&R<1.3)clase--;if(contra&&clase===2)clase=3;
   const rota=l.rec.estabilidad<=0;if(cae){l.v.x+=dir.x*(h.empuje||2)*.8;l.v.z+=dir.z*(h.empuje||2)*.8;b.avisos.di('impacto',{l,de,h,daño:n,ef,clase:3,contra,crit,R});vence(l,de);return {daño:n,clase:3}}
   // el empujón: lo que puede uno contra lo que pesa y se planta el otro
   const ligero=Math.min(1.35,Math.max(.35,1.15-l.masa/230)),k=Math.min(2.1,(l.anatomia.pesado?.45:1)*ligero*(nada?.1:lim(Math.pow(R,J.exponente),J.min,J.max)))*(templado?.6:1)*(k0.clase==='especial'&&h.mov?.forma==='agarre'?b.empujeDe(quien):1);
   if(rota){l.rec.estabilidad=REGLAS.recursos.estabilidad.rota}
   if(l.pose==='volando'||l.pose==='suelo'){   // en el aire: cada golpe lo vuelve a levantar un poco menos
    const e2=Math.max(0,1-.22*l.seguidos);l.v.x=dir.x*(h.empuje||1)*k;l.v.z=dir.z*(h.empuje||1)*k;if(l.pose==='volando')l.v.y=(h.elevacion<0?h.elevacion:Math.max(1.6,(h.elevacion||2.4)*.8)*e2);clase=Math.max(clase,2)
   }else if((clase>=3&&h.elevacion||rota&&(h.elevacion||h.empuje>4))&&!templado){
    corta(l);l.guardia=null;l.v.x=dir.x*(h.empuje||2)*k;l.v.z=dir.z*(h.empuje||2)*k;l.v.y=h.elevacion<0?Math.min(l.v.y,h.elevacion):Math.max(2.2,(h.elevacion||3))*Math.sqrt(k);l.suelo=l.suelo&&l.v.y<=0;l.volando=false;pose(l,'volando');clase=3
   }else if(rota&&!templado){corta(l);l.guardia=null;l.temple=Q.temple;l.v.x=dir.x*2*k;l.v.z=dir.z*2*k;pose(l,'roto',Q.rota);clase=3;b.avisos.di('equilibrio',{l,de})}
   else if(clase>=2){corta(l);l.guardia=null;l.v.x=dir.x*(h.empuje||1.5)*k;l.v.z=dir.z*(h.empuje||1.5)*k;pose(l,'tocado',clase>=3?Q.fuerte:Q.media)}
   else{const s=h.continuo?h.parteTiempo*3:1;l.v.x+=dir.x*(h.empuje||0)*k*.7*s;l.v.z+=dir.z*(h.empuje||0)*k*.7*s;if(clase===1&&!h.continuo&&!templado){if(a&&a.fase===0)corta(l);if(!l.accion)pose(l,'tocado',Q.leve)}}
   if(!h.continuo){const G=REGLAS.congela,c=Math.min(G.tope,(G[h.mov?.rango]||.04)*lim(Math.pow(R||1,.3),.8,1.5)),junta=!h.cuerpo&&b.t-(l.tCongela??-9)<G.junta;if(!junta){l.congela=Math.max(l.congela,c);l.tCongela=b.t}if(de&&h.cuerpo)de.congela=Math.max(de.congela,c*.85)}
   l.golpeDir={x:dir.x,z:dir.z,t:b.t,clase,fuerza:n};b.avisos.di('impacto',{l,de,h,daño:n,ef,clase,contra,crit,R,nada});return {daño:n,clase,ef,crit}
  }
  // Choca volando contra una roca o un árbol
  function contraPared(l,v,c){if(l.pared>b.t)return;l.pared=b.t+.6;const n=Math.min(6,v*.6)*l.max.vida/100;b.apunta(l.ultimoDe,l,n,'choque contra '+c.material);if(quitaVida(l,n))return vence(l,l.ultimoDe);l.congela=.05;if(c.objeto)b.entorno.daña(c.objeto,v*2.2*Math.min(4,Math.sqrt(l.masa/30)),V.de(-c.nx,0,-c.nz));b.avisos.di('pared',{l,v,c})}
  // Toca el suelo
  function toca(l,cae){
   b.avisos.di('cae',{l,v:cae});b.pisada(l,cae);
   if(l.pose==='volando'){if(l.tecnica>b.t&&!l.agotado){cansa(l,12);l.temple=1.2;pose(l,'pie');l.seguidos=0;b.avisos.di('rueda',{l});return}const h=Math.hypot(l.v.x,l.v.z);l.v.x*=.55;l.v.z*=.55;if(cae>5.5&&!l.boto){l.boto=true;l.v.y=cae*.28;l.suelo=false;return}l.boto=false;pose(l,'suelo',Q.suelo+Math.min(.2,h*.02))}
   else if(l.ko){l.v.x*=.4;l.v.z*=.4}
   else if(l.accion?.fase===3&&l.accion.mov.salto)l.accion.t=Math.max(l.accion.t,l.accion.dura*.7)   // caer de pie acorta la recuperación
  }
  // Las posturas pasan solas de una a otra
  function pasaPose(l,dt){
   if(l.tPose>0)l.tPose-=dt;const o=l.orden;
   if(l.pose==='volando'){l.tVuelo=(l.tVuelo||0)+dt;if(o.esquiva){o.esquiva=false;l.tecnica=b.t+.22}if(o.salta){o.salta=false;l.pideAire=b.t+.15}if(l.pideAire>b.t&&!l.rehecho&&l.tVuelo>(l.control==='jugador'?REGLAS.aire.recupera:REGLAS.aire.recuperaIa)&&l.rec.aguante>14){l.pideAire=0;l.rehecho=true;cansa(l,14);l.v.x*=.3;l.v.z*=.3;l.v.y=Math.max(l.v.y,2.5);l.temple=1;l.seguidos=0;l.boto=false;pose(l,'pie');b.avisos.di('recuperaAire',{l})}return}
   l.tVuelo=0;if(l.pose==='pie'||l.pose==='ko'||l.tPose>0)return;
   if(l.pose==='suelo'){l.temple=Q.temple;pose(l,'levanta',Q.levanta);b.avisos.di('levanta',{l})}else pose(l,'pie')
  }
  Object.assign(b,{calcula,corta,hiere,desgasta,vence,contraPared,toca,pasaPose,pose,rompeGuardia})
 }
})();

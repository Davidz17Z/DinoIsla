// Cómo crece el protagonista: su ejemplar (nivel, experiencia, valores individuales, esfuerzo y naturaleza) se guarda con la partida y es suyo aunque
// cambie de especie. Crece con las peleas de la historia y, muy poco a poco, con lo que hace al explorar. Los combates de prueba no cuentan.
//   PROGRESO.individuo · PROGRESO.pelea(b) → al acabar, PROGRESO.cobra(gana) · números: combate/datos/estadisticas.json, «experiencia»
const PROGRESO=(()=>{
 const S=COMBATE.stats,X=COMBATE.DATOS.estadisticas.experiencia,CLAVE='individuo';let hace=null,yo=null,rivales=[];
 const especie=()=>prota.esProta(idJugador())?idJugador():'astreo';
 // La primera vez nace: sus valores individuales salen de la propia partida, así que son siempre los mismos en ella
 function nace(){const id=partida.foto().id,az=COMBATE.creaAzar([...id].reduce((n,c)=>(n*31+c.charCodeAt(0))>>>0,7));return S.individuo(especie(),{nivel:X.empieza,iv:Object.fromEntries(S.CLAVES.map(k=>[k,Math.floor(az()*32)])),ev:0})}
 function lee(){const g=partida.recuerda(CLAVE);return g&&typeof g==='object'?S.individuo(especie(),g):nace()}
 const pon=i=>partida.anota(CLAVE,{nivel:i.nivel,exp:i.exp,iv:i.iv,ev:i.ev,naturaleza:i.naturaleza,habilidad:i.habilidad});
 // Durante la pelea se mira qué hace más: a eso va el esfuerzo de practicar
 function pelea(b){
  yo=b.luchadores[0];rivales=b.luchadores.filter(l=>l.equipo!==yo.equipo);hace={atq:0,ate:0,def:0,vel:0};const O=(q,f)=>b.avisos.oye(q,f);
  O('impacto',({de,l,h,daño})=>{if(de===yo&&l!==yo)hace[COMBATE.claseDe(h.mov,h.fisico)==='fisico'?'atq':'ate']+=daño/l.max.vida*8});O('guardia',({l})=>{if(l===yo)hace.def+=.5});O('guardiaPerfecta',({l})=>{if(l===yo)hace.def++});O('esquivaPerfecta',({l})=>{if(l===yo)hace.vel++})
 }
 function practica(n){const t=Object.values(hace).reduce((a,b)=>a+b,0),r={};if(t>0)for(const k in hace){const q=Math.round(n*hace[k]/t);if(q)r[k]=q}return r}
 // La experiencia oficial de cada vencido. Quien pierde también aprende, pero menos. Devuelve lo mismo que COMBATE.stats.gana
 function cobra(gana){
  if(!hace)return null;const i=lee(),ev=practica(X.practica);let exp=0;
  for(const r of rivales){const da=r.perfil.da||{exp:50};exp+=S.ganada(da.exp,r.nivel,i.nivel)*X.historia*(gana?1:X.pierde);if(gana)for(const k in da.ev||{})ev[k]=(ev[k]||0)+da.ev[k]}
  hace=null;const q=S.gana(especie(),i,Math.round(exp),ev);pon(i);return q
 }
 // Explorar también cuenta: correr mucho da algo de Velocidad y nadar, de PS. Con tope: lo grande se gana peleando
 const lleva={correr:0,nadar:0};
 function ejercita(que,dt){const E=X.ejercicio[que];if((lleva[que]+=dt)<E.cada)return;lleva[que]=0;const i=lee();if(i.ev[E.da]>=X.ejercicio.tope)return;if(Object.keys(S.esfuerza(i,{[E.da]:1})).length)pon(i)}
 const dibuja=santuario.actualiza;santuario.actualiza=dt=>{dibuja(dt);if(!partida.activa||mundo.simula||mundo.cine||paused||!prota.esProta(idJugador()))return;const v=Math.hypot(vel.x,vel.z);if(mundo.nado>.5&&v>.4)ejercita('nadar',dt);else if(sprintMix>.6&&v>2)ejercita('correr',dt)};
 return {pelea,cobra,get individuo(){return lee()},pon:x=>pon(S.individuo(especie(),{...lee(),...x})),reinicia:()=>partida.anota(CLAVE,undefined)}
})();

// Ventajas entre tipos y estados (quemado, envenenado, paralizado, congelado). Todo sale de datos/combate.json:
//  · tipos.tabla[tipo del ataque][tipo de quien lo recibe] = 'eficaz' | 'poco' | 'nulo' (si no está, daño normal);
//  · tipos.fuerza: cuánto multiplica cada uno;  · estados: duración y qué hace cada estado.
// Un ataque deja un estado con «estado» y «probabilidad» (en los rayos, por cada segundo que te da). Los juegos anteriores no llevan
// estos datos: entonces todo vale 1 y no hay estados.
const tiposDe=f=>String(f?.tipo||'').split('/').map(t=>t.trim()).filter(Boolean);
function eficacia(tipo,ficha){
 const t=DATOS.combate.tipos,fila=t?.tabla[tipo];if(!fila)return 1;
 return tiposDe(ficha).reduce((m,d)=>m*(t.fuerza[fila[d]]??1),1)
}
const textoEficacia=m=>m>1.05?'¡Muy eficaz!':m<.4?'Apenas le afecta':m<.95?'Poco eficaz':'';
// Cada combatiente lleva un solo estado a la vez; al terminar hay un descanso antes de poder recibir otro.
const estadoNuevo=()=>({id:null,t:0,descanso:0,pulso:0});
const datosEstado=e=>e.id?DATOS.combate.estados[e.id]:null;
function limpiaEstado(e){e.id=null;e.t=e.descanso=e.pulso=0}
// ¿Deja su estado este ataque? dt: solo en los rayos, el tiempo que lleva dando.
const dejaEstado=(q,dt)=>!!q?.estado&&Math.random()<(dt===undefined?q.probabilidad??1:1-(1-(q.probabilidad??1))**dt);
function ponEstado(e,id,ficha){
 const d=DATOS.combate.estados?.[id];
 if(!d||e.id||e.descanso>0||tiposDe(ficha).some(t=>d.inmunes?.includes(t)))return null;
 e.id=id;e.t=d.duracion;e.pulso=0;return d
}
// Avanza el tiempo del estado y devuelve el daño que hace en este cuadro.
function pasaEstado(e,dt){
 const d=datosEstado(e);if(!d){e.descanso=Math.max(0,e.descanso-dt);return 0}
 const q=Math.min(dt,e.t);e.t-=dt;if(e.t<=0){e.id=null;e.descanso=d.descanso??0}
 return (d.dañoPorSegundo||0)*q
}

// Habilidades (AbilitySystem de especie). Cada una son datos (datos/habilidades.json) y, si hace falta, unas líneas aquí. El combate solo pregunta en
// unos pocos sitios: al empezar, cuánto vale una estadística, cuánto pega, cuánto recibe, qué le cuesta y qué pasa con el tiempo.
(()=>{
 const {DATOS}=COMBATE,H=DATOS.habilidades,de=l=>l&&H[l.habilidad]?l.habilidad:null,dato=l=>H[l?.habilidad]||null,clima=b=>b?.entorno?.climaId;
 const SUYAS={
  'inicio-lento':{entra(b,l){l.lento=H['inicio-lento'].dura;b.avisos.di('habilidad',{l,id:'inicio-lento',que:'empieza'})},pasa(b,l,dt){if(l.lento>0&&(l.lento-=dt)<=0){l.lento=0;l.rec.estabilidad=l.max.estabilidad;l.temple=Math.max(l.temple,1.5);COMBATE.stats.recalcula(b,l);b.avisos.di('habilidad',{l,id:'inicio-lento',que:'despierta'})}},estadistica:(b,l,k)=>l.lento>0?H['inicio-lento'][k]||1:1},
  'rastro':{entra(b,l){const v=b.luchadores.find(x=>x.equipo!==l.equipo&&de(x)&&x.habilidad!=='rastro');if(v){l.habilidad=v.habilidad;b.avisos.di('habilidad',{l,id:'rastro',que:v.habilidad});SUYAS[l.habilidad]?.entra?.(b,l)}}},
  'intimidacion':{entra(b,l){for(const v of b.luchadores)if(v.equipo!==l.equipo)COMBATE.stats.etapa(b,v,'atq',-1,l);b.avisos.di('habilidad',{l,id:'intimidacion'})}},
  'sequia':{entra:tiempo},'llovizna':{entra:tiempo},
  'impulso':{pasa(b,l,dt){if((l.tImpulso=(l.tImpulso||0)+dt)>=H.impulso.cada){l.tImpulso=0;COMBATE.stats.etapa(b,l,'vel',1,l)}}},
  'potencia':{estadistica:(b,l,k)=>k==='atq'?H.potencia.atq:1},
  'poder-solar':{estadistica:(b,l,k)=>k==='ate'&&clima(b)==='sol'?H['poder-solar'].ate:1,pasa(b,l,dt){if(clima(b)==='sol')b.desgasta(l,H['poder-solar'].pierde*dt,'Poder Solar')}},
  'clorofila':{estadistica:(b,l,k)=>k==='vel'&&clima(b)==='sol'?H.clorofila.vel:1},
  'cura-lluvia':{pasa(b,l,dt){if(['lluvia','tormenta'].includes(clima(b)))l.rec.vida=Math.min(l.max.vida,l.rec.vida+H['cura-lluvia'].cura*dt*l.max.vida/100)}},
  'sincronia':{estado(b,l,id,quien){if(quien?.llenan&&quien!==l&&!quien.ko&&H.sincronia.estados.includes(id)&&!quien.estados[id]?.activa)COMBATE.estados.llena(b,quien,id,1,null)}}
 };
 function tiempo(b,l){const h=dato(l);l.pusoClima=h.dura;l.climaAntes=b.entorno.climaId;b.entorno.ponClima(h.clima);b.avisos.di('habilidad',{l,id:l.habilidad})}
 COMBATE.habilidades={
  entra(b,l){SUYAS[de(l)]?.entra?.(b,l)},
  estadistica:(b,l,k)=>SUYAS[de(l)]?.estadistica?.(b,l,k)??1,
  // Lo que multiplica a un ataque suyo y a uno que recibe. «tipo»: el del ataque; «ef»: lo eficaz que es
  ataque(b,l,tipo){const h=dato(l);return h?.potencia&&h.tipo===tipo&&l.rec.vida<=l.max.vida*h.vida?h.potencia:1},
  stab:l=>dato(l)?.stab||DATOS.reglas.tipos.stab,
  recibe(b,l){const h=dato(l);return h?.recibe&&l.rec.vida>=l.max.vida*h.vida?h.recibe:1},
  inmune:(l,tipo)=>!!tipo&&dato(l)?.inmune===tipo,
  absorbe(b,l,tipo){const h=dato(l);if(h?.sube&&h.inmune===tipo&&!(l.tAbsorbe>b.t)){l.tAbsorbe=b.t+1;COMBATE.stats.etapa(b,l,h.sube,1,l);b.avisos.di('habilidad',{l,id:l.habilidad})}},
  sinCriticos:l=>de(l)==='armadura-batalla',
  aguanta:(l,antes)=>de(l)==='robustez'&&antes>=l.max.vida-1e-6,
  protege:(l,k)=>dato(l)?.protege===k||de(l)==='vista-lince'&&k==='precision',
  cruce:l=>dato(l)?.cruce??1,
  // Lo que le cuesta un ataque por tener delante a quien tiene delante
  coste(b,l){let k=1;for(const v of b.luchadores)if(v.equipo!==l.equipo&&!v.ko&&de(v)==='presion')k=Math.max(k,H.presion.coste);return k},
  respira(b,l){let k=1;for(const v of b.luchadores)if(v.equipo!==l.equipo&&!v.ko&&de(v)==='nerviosismo')k=Math.min(k,H.nerviosismo.respira);return k},
  estado(b,l,id,quien){SUYAS[de(l)]?.estado?.(b,l,id,quien)},
  pasa(b,l,dt){SUYAS[de(l)]?.pasa?.(b,l,dt);if(l.pusoClima>0&&(l.pusoClima-=dt)<=0)b.entorno.ponClima(l.climaAntes)}
 }
})();

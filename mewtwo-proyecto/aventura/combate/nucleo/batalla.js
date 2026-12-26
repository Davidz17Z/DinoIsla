// Una pelea entera (BattleManager): quién pelea, en qué orden se calcula cada paso, el modo de concentración, el registro de daño y quién gana.
//   const b=COMBATE.creaBatalla({sitio,centro,luchadores:[{especie,ficha,equipo,control:'jugador'|'ia'|'nada',nivel,…}],objetos,clima,semilla});
//   b.avanza(segundos) en cada cuadro; se manda sobre un luchador rellenando l.orden (ver ordenNueva en cuerpos.js); b.avisos.oye('impacto',…)
(()=>{
 const {DATOS,REGLAS,V,PASO,lim,mez,ang,centro,elemento}=COMBATE;
 COMBATE.creaBatalla=({sitio,centro:c,radio=REGLAS.arena.radio,luchadores,objetos=[],clima='despejado',semilla=1})=>{
  const azar=COMBATE.creaAzar(semilla),avisos=COMBATE.creaAvisos();let ids=0,resto=0,restoLento=0;
  const b={t:0,pasos:0,fase:'lucha',ganador:null,azar,avisos,semilla,luchadores:[],ataques:[],ilusiones:[],forcejeos:[],historia:[],registro:[],concentrado:null,lento:1,alfa:1,quieta:false,nuevoId:()=>++ids};
  b.entorno=COMBATE.creaEntorno(sitio,{centro:c,radio,clima,azar,avisos});
  Object.assign(b,{
   potenciaClima:t=>b.entorno.clima.ataques?.[t]||1,
   // El rival más cercano, de verdad o una copia, dentro de «dist» y de «giro» radianes a cada lado de donde mira
   cercano(l,dist,giro=3.2){let m=null,n=dist;for(const v of b.ilusiones.length?[...b.luchadores,...b.ilusiones]:b.luchadores){if(v.ko||v.equipo===l.equipo)continue;const d=V.plano(l.p,v.p)-v.radio-l.radio;if(d<n&&Math.abs(ang(Math.atan2(v.p.x-l.p.x,v.p.z-l.p.z),l.cara))<giro+(d<.3?.6:0)){n=d;m=v}}return m},
   // A quién sigue algo que vuela solo: al que tenga más de frente, sea de verdad o una imagen
   blanco(l,p,dir,abre){let m=null,n=Math.cos(abre);const mira=q=>{const d=V.punto(V.norm(V.resta(q,p)),dir);if(d>n){n=d;m=q}};for(const v of b.luchadores)if(!v.ko&&v.equipo!==l.equipo)mira(centro(v));for(const s of b.ilusiones)if(s.de.equipo!==l.equipo)mira(V.de(s.p.x,s.p.y+s.de.pecho,s.p.z));return m},
   perfecta(l,de){const q=l.esquiva;if(q)q.perfecta=true;else if(l.ventaja>.2)return;l.ventaja=REGLAS.esquiva.ventaja;l.rec.concentracion=Math.min(l.max.concentracion,l.rec.concentracion+REGLAS.recursos.concentracion.perfecta);l.rec.aguante=Math.min(l.max.aguante,l.rec.aguante+REGLAS.recursos.aguante.esquiva*.6);avisos.di('esquivaPerfecta',{l,de})},
   ruido(l,m){avisos.di('lanza',{l,mov:m})},
   apunta(de,l,n,por,nota=''){const u=b.registro[b.registro.length-1];if(u&&u.a===l&&u.de===de&&u.por===por&&b.t-u.t1<.35){u.n+=n;u.t1=b.t;u.golpes++;return}b.registro.push({t:b.t,t1:b.t,de,a:l,n,por,nota,golpes:1});if(b.registro.length>400)b.registro.shift()},
   revisaFin(){const vivos=new Set(b.luchadores.filter(l=>!l.ko).map(l=>l.equipo));if(vivos.size>1||b.fase!=='lucha'||b.sinFin)return;b.fase='fin';b.tFin=b.t;b.ganador=[...vivos][0]??null;avisos.di('fin-pelea',{ganador:b.ganador})},
   por:id=>b.luchadores.find(l=>l.id===id)
  });
  COMBATE.impactos(b);COMBATE.movimientos(b);COMBATE.ataques(b);COMBATE.capacidades(b);
  function mete(q,i){
   const n=luchadores.length,g=(q.sitio??i)/n*COMBATE.DOS_PI,d=REGLAS.arena.separacion/2,p=q.p||V.de(c.x+Math.sin(g)*d,0,c.z+Math.cos(g)*d);p.y=b.entorno.suelo(p.x,p.z);
   const l=COMBATE.creaLuchador(q.especie,q.ficha,{id:q.id||'l'+i,equipo:q.equipo??i,p,cara:q.cara??Math.atan2(c.x-p.x,c.z-p.z),control:q.control||'ia',movimientos:q.movimientos,ajustes:q.ajustes,individuo:q.individuo,forma:q.forma,nombre:q.nombre});l.marca=b.nuevoId();l.mira=l.vuela?'fija':null;l.antes=V.copia(l.p);l.caraAntes=l.cara;
   if(l.control==='ia'){const N=DATOS.ia.niveles[q.nivel]||DATOS.ia.niveles.normal;l.nivelDaño=N.daño;l.nivelVida=N.vida;l.max.vida*=N.vida;l.rec.vida=l.max.vida;l.pendiente={nivel:q.nivel||'normal',personalidad:q.personalidad}}b.luchadores.push(l);return l}
  // El nivel más alto de la pelea es la vara de medir fuerzas. «obra»: lo que pesa ese nivel contra las cosas del mapa, que no suben de nivel
  function mide(){b.nivelRef=Math.max(...b.luchadores.map(l=>l.nivel));b.obra=Math.pow(COMBATE.stats.referencia(b.nivelRef).otra/COMBATE.stats.referencia(50).otra,.35);for(const l of b.luchadores)COMBATE.stats.recalcula(b,l)}
  // Vuelve a contar a alguien con otro nivel, otras bases… sin parar la pelea (laboratorio)
  b.rehace=(l,{individuo,ajustes})=>{const v=l.rec.vida/l.max.vida,S=COMBATE.stats;if(ajustes)Object.assign(l.perfil,ajustes);l.individuo=S.individuo(l.perfil,{...l.individuo,...individuo});l.nivel=l.individuo.nivel;l.habilidad=l.individuo.habilidad;l.stats=S.calcula(l.perfil.base,l.individuo);l.max.vida=l.stats.ps*(l.nivelVida||1);l.rec.vida=l.max.vida*v;mide();for(const k of ['energia','aguante','estabilidad'])l.rec[k]=l.max[k];return l};
  luchadores.forEach(mete);mide();for(const l of b.luchadores)for(const k of ['energia','aguante','estabilidad'])l.rec[k]=l.max[k];
  for(const o of objetos)b.entorno.pon(o.tipo,o.x,o.z,o.k||1,o.extra);
  for(const l of b.luchadores)if(l.pendiente)l.mente=COMBATE.creaMente(b,l,l.pendiente);
  avisos.oye('ilusiones',({l})=>{l.marca=b.nuevoId()});
  avisos.oye('impacto',({l,h,clase})=>{if(b.ilusiones.length&&(clase>=2&&!h.continuo||l.ko))for(const s of [...b.ilusiones])if(s.de===l)b.borraIlusion(s,null)});
  // Lo que hace el suelo a quien lo pisa: quema, da corriente o resbala
  function pisa(l,dt){
   const E=b.entorno,q=E.mira(l.p.x,l.p.z);if(!q||l.ko)return;const alto=l.p.y-l.flota-E.suelo(l.p.x,l.p.z);
   if(q.fuego>.2&&alto<.35&&!l.flota&&!l.inmortal){l.tPisa=(l.tPisa||0)+dt;if(l.tPisa>=.3){l.tPisa=0;b.desgasta(l,.7*COMBATE.eficacia('Fuego',l.tipos),'suelo ardiendo');COMBATE.estados.llena(b,l,'quemadura',.13)}}
   if(q.carga>0&&alto<.2&&(!l.flota||q.honda&&alto<.05)&&q.de&&q.de.equipo!==l.equipo&&!(l.tCarga>b.t)){l.tCarga=b.t+1.2;b.hiere(l,{de:q.de,mov:{nombre:'Corriente',rango:'media'},tipo:'Eléctrico',potencia:Math.max(2,q.potencia),emite:1,fisico:0,dir:V.de(0,0,.01),punto:V.copia(l.p),rompe:12,interrumpe:1,estado:{id:'paralisis',llena:.45},bajo:true})}
  }
  function paso(){
   const dt=PASO;if(!b.pasos)for(const l of [...b.luchadores].sort((x,y)=>y.efectivas.vel-x.efectivas.vel))COMBATE.habilidades.entra(b,l),COMBATE.stats.recalcula(b,l);   // la iniciativa: el más rápido, primero
   b.t+=dt;b.pasos++;for(const l of b.luchadores){V.pon(l.antes,l.p);l.caraAntes=l.cara}
   if(b.fase==='lucha'){if(b.pasos%2===0)COMBATE.retrata(b);for(const l of b.luchadores)if(l.mente&&!l.sinMente)l.mente.pasa()}
   else for(const l of b.luchadores)if(l.control!=='jugador')Object.assign(l.orden,COMBATE.ordenNueva());
   for(const l of b.luchadores){
    if(l.congela>0){l.congela-=dt;continue}
    COMBATE.recursos(b,l,dt);COMBATE.estados.pasa(b,l,dt);COMBATE.stats.pasaEtapas(b,l,dt);COMBATE.habilidades.pasa(b,l,dt);b.pasaPose(l,dt);b.obedece(l,dt);if(l.pose==='pie')b.pasaAccion(l,dt);COMBATE.mueve(b,l,dt);pisa(l,dt);const o=l.orden;o.salta=o.esquiva=o.cancela=false;o.mov=null
   }
   COMBATE.separa(b,dt);b.jefe?.pasa(dt);b.avanzaAtaques(dt);const x=b.entorno.avanza(dt);
   if(x?.rayo){avisos.di('rayoCae',{p:x.rayo});b.entorno.descarga(x.rayo.x,x.rayo.z,10,{equipo:-1,id:'cielo',nivelDaño:1,perfil:{},estados:{},rec:{},max:{},v:V.de(),masa:40,danioHecho:0});for(const l of b.luchadores)if(V.plano(l.p,x.rayo)<1.7+l.radio)b.hiere(l,{de:null,mov:{nombre:'Rayo del cielo',rango:'fuerte'},tipo:'Eléctrico',potencia:12,fisico:.1,dir:V.norm(V.de(l.p.x-x.rayo.x,0,l.p.z-x.rayo.z)),punto:centro(l),empuje:3,elevacion:2.6,rompe:30,interrumpe:3,estado:{id:'paralisis',llena:.7}});for(const o of [...b.entorno.objetos])if(V.plano(o.p,x.rayo)<1.4+o.r)b.entorno.daña(o,22,null,elemento('Eléctrico'),{tipo:'Eléctrico'})}
  }
  // Avanza tiempo real. Todo, también la cámara lenta, va a pasos iguales: da lo mismo a 30 que a 144 cuadros por segundo
  b.avanza=dt=>{
   if(b.quieta)return;resto+=Math.min(dt,.25);const R=REGLAS.recursos.concentracion;
   while(resto>=PASO-1e-9){
    resto-=PASO;const l=b.luchadores.find(x=>x.control==='jugador'),quiere=l?.orden.concentra&&!l.ko&&b.fase==='lucha';
    if(quiere&&!b.concentrado&&l.rec.concentracion>=R.minimo){b.concentrado=l;avisos.di('concentra',{l,si:true})}
    if(b.concentrado){if(!l.sinCoste)l.rec.concentracion-=R.mode*PASO;if(!quiere||l.rec.concentracion<=0){l.rec.concentracion=Math.max(0,l.rec.concentracion);if(l.rec.concentracion<=0)l.orden.concentra=false;b.concentrado=null;avisos.di('concentra',{l,si:false})}}
    const meta=b.concentrado?REGLAS.tiempo.concentrado:1;b.lento+=(meta-b.lento)*(1-Math.exp(-PASO/REGLAS.tiempo.entra*2.4));if(Math.abs(meta-b.lento)<.004)b.lento=meta;
    restoLento+=PASO*b.lento*(b.velocidad||1);while(restoLento>=PASO-1e-9){restoLento-=PASO;paso()}
   }
   b.alfa=lim((restoLento+resto*b.lento)/PASO)
  };
  b.paso=paso;
  // Huella de la pelea: sirve para comprobar que dos simulaciones han ido igual
  b.huella=()=>b.luchadores.map(l=>[l.p.x,l.p.y,l.p.z,l.rec.vida,l.rec.energia].map(x=>x.toFixed(4)).join(',')).join('|')+'#'+b.ataques.length+'#'+b.pasos;
  return b
 }
})();

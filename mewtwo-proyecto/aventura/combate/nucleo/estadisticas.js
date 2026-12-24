// Estadísticas (StatsSystem): base, valores individuales, esfuerzo, naturaleza y nivel → las seis de verdad, con las fórmulas oficiales y sus redondeos;
// experiencia y niveles; modificadores temporales (−6 a +6); y los atributos que se notan peleando (fuerza, equilibrio, agilidad…).
// Hay cinco cosas distintas y no se mezclan: base (de la especie) · individuo (de este ejemplar) · calculadas (con su nivel) · etapas (lo que dura un
// rato) · efectivas (lo que vale ahora mismo, con habilidades y estados). Números: datos/estadisticas.json.
(()=>{
 const {DATOS,REGLAS,lim}=COMBATE,D=DATOS.estadisticas,H=DATOS.habilidades,CLAVES=Object.keys(D.claves),L=D.limites,X=D.derivados;
 const ent=Math.floor,nivelDe=n=>ent(lim(n||1,L.nivel[0],L.nivel[1]));
 const seis=(v,def)=>Object.fromEntries(CLAVES.map(k=>[k,typeof v==='number'?v:v?.[k]??def]));
 // ---- fórmulas oficiales ----
 const dentro=(b,iv,ev,n)=>ent((2*b+iv+ent(ev/4))*n/100);
 const vida=(b,iv,ev,n)=>b===1?1:dentro(b,iv,ev,n)+n+10;   // con 1 de base (Shedinja), siempre 1
 const otra=(b,iv,ev,n,nat=10)=>ent((dentro(b,iv,ev,n)+5)*nat/10);   // nat: 9, 10 u 11
 const naturaleza=(id,k)=>{const q=D.naturalezas[id];return q?.sube===k?11:q?.baja===k?9:10};
 // Un ejemplar: lo que tiene él, no su especie. Siempre dentro de los límites
 function individuo(especie,x={}){
  const e=typeof especie==='string'?DATOS.especies[especie]:especie,P=D.porDefecto,iv=seis(x.iv??P.iv,P.iv),ev=seis(x.ev??P.ev,0);let queda=L.evTotal;
  for(const k of CLAVES){iv[k]=ent(lim(iv[k],0,L.iv));ev[k]=ent(Math.min(lim(ev[k],0,L.ev),queda));queda-=ev[k]}
  const nivel=nivelDe(x.nivel??P.nivel),nat=D.naturalezas[x.naturaleza]?x.naturaleza:e.naturaleza||P.naturaleza;
  return {nivel,iv,ev,naturaleza:nat,habilidad:x.habilidad===undefined?e.habilidades?.[0]||null:H[x.habilidad]?x.habilidad:null,exp:Math.max(x.exp||0,experiencia(e.crece,nivel))}
 }
 const calcula=(base,i)=>Object.fromEntries(CLAVES.map(k=>[k,k==='ps'?vida(base.ps,i.iv.ps,i.ev.ps,i.nivel):otra(base[k],i.iv[k],i.ev[k],i.nivel,naturaleza(i.naturaleza,k))]));
 const total=b=>CLAVES.reduce((n,k)=>n+(b?.[k]||0),0);
 // La especie con una de sus formas puesta: cambia lo que la forma diga y nada más
 function forma(e,id){const f=id&&e.formas?.[id];return f?{...e,...f,base:{...e.base,...f.base},fisico:{...e.fisico,...f.fisico},energia:{...e.energia,...f.energia},forma:id}:e}
 // Una criatura corriente de ese nivel: con ella se compara todo
 const R=D.referencia,memo=new Map();
 function referencia(n){let r=memo.get(n);if(!r)memo.set(n,r={ps:vida(R.base,R.iv,R.ev,n),otra:otra(R.base,R.iv,R.ev,n)});return r}
 // ---- experiencia: las seis curvas oficiales (total que hace falta para llegar a cada nivel) ----
 const CURVAS={
  rapida:n=>.8*n**3,media:n=>n**3,lenta:n=>1.25*n**3,parabolica:n=>1.2*n**3-15*n*n+100*n-140,
  erratica:n=>n<50?n**3*(100-n)/50:n<68?n**3*(150-n)/100:n<98?n**3*ent((1911-10*n)/3)/500:n**3*(160-n)/100,
  fluctuante:n=>n<15?n**3*(ent((n+1)/3)+24)/50:n<36?n**3*(n+14)/50:n**3*(ent(n/2)+32)/50
 };
 function experiencia(curva,n){return n<=1?0:Math.max(0,ent((CURVAS[curva]||CURVAS.media)(n)))}
 function nivelCon(curva,exp){let n=1;while(n<L.nivel[1]&&experiencia(curva,n+1)<=exp)n++;return n}
 // Lo que gana quien vence (fórmula oficial desde la quinta generación, contra un salvaje)
 const ganada=(da,suyo,mio)=>ent((da*suyo/5)*Math.pow((2*suyo+10)/(suyo+mio+10),2.5)+1);
 // Suma esfuerzo sin pasarse de 252 por estadística ni de 510 en total. Devuelve lo que ha entrado
 function esfuerza(i,ev){const da={};let queda=L.evTotal-total(i.ev);for(const k in ev){const n=Math.max(0,Math.min(ev[k],L.ev-i.ev[k],queda));if(n>0){i.ev[k]+=n;queda-=n;da[k]=n}}return da}
 function gana(especie,i,exp,ev={}){const e=typeof especie==='string'?DATOS.especies[especie]:especie,antes=i.nivel,ea=calcula(e.base,i);i.exp=Math.min(i.exp+exp,experiencia(e.crece,L.nivel[1]));const da=esfuerza(i,ev);i.nivel=nivelCon(e.crece,i.exp);return {exp,ev:da,antes,ahora:i.nivel,subio:i.nivel-antes,stats:[ea,calcula(e.base,i)]}}
 // ---- daño oficial, con sus redondeos: lo usan el editor y las pruebas. En la pelea se usa la misma cuenta sin redondear (impactos.js) ----
 const base=(n,poder,a,d)=>((2*n/5+2)*poder*a/d)/50+2;
 function dañoOficial({nivel,poder,ataque,defensa,stab=1,eficacia=1,critico=false,azar=100,otros=1}){let n=ent(ent(ent(2*nivel/5+2)*poder*ataque/defensa)/50)+2;if(critico)n=ent(n*1.5);n=ent(n*azar/100);n=ent(n*stab);n=ent(n*eficacia);n=ent(n*otros);return eficacia?Math.max(1,n):0}
 // ---- etapas ----
 const factor=(k,n)=>D.etapas[k==='precision'||k==='evasion'?'precision':'normal'][lim(n,-L.etapa,L.etapa)+L.etapa];
 // ---- lo que vale ahora mismo cada estadística (sin crítico; con «critico» se saltan las bajadas propias o las subidas del que recibe) ----
 function efectiva(b,l,k,{sinBajas=false,sinSubidas=false}={}){
  let n=l.etapas[k]||0;if(sinBajas)n=Math.max(0,n);if(sinSubidas)n=Math.min(0,n);let v=l.stats[k]*factor(k,n);
  if(k==='vel'&&l.estados.paralisis?.activa)v*=DATOS.estados.paralisis.agilidad??1;return Math.max(1,v*(COMBATE.habilidades?.estadistica(b,l,k)??1))
 }
 // ---- atributos de combate. Los «absolutos» se comparan con el más alto de la pelea, para que un nivel 60 arrase a un nivel 5; los demás, con los de su nivel ----
 const madura=n=>n<50?D.madura.uno+(1-D.madura.uno)*(n-1)/49:1+(D.madura.cien-1)*(n-50)/50;
 function atributos(b,l){
  const mia=referencia(l.nivel),alta=referencia(b?.nivelRef||l.nivel),v=l.efectivas,q={},F=l.perfil.fisico||{},E=l.perfil.energia||{};
  for(const id in X){
   const x=X[id],r=x.absoluto?alta:mia;let n=1;for(const k of CLAVES)if(x[k])n*=Math.pow(k==='ps'?l.stats.ps/r.ps:v[k]/r.otra,x[k]);
   if(x.masa)n*=Math.pow(l.masa/40,x.masa);if(x.nivel)n*=Math.pow(madura(l.nivel),x.nivel);q[id]=lim(n*(F[id]??1)*(E[id]??1),x.min,x.max)
  }
  return q
 }
 function recalcula(b,l){
  l.efectivas={ps:l.stats.ps};for(const k of CLAVES)if(k!=='ps')l.efectivas[k]=efectiva(b,l,k);l.at=atributos(b,l);
  const M=l.max,Q=REGLAS.recursos,pon=(k,n)=>{M[k]=n;if(l.rec)l.rec[k]=Math.min(n,l.rec[k])};
  pon('energia',Q.energia.max*l.at.energia);pon('aguante',Q.aguante.max*l.at.aguante);pon('estabilidad',Q.estabilidad.max*l.at.equilibrio);return l
 }
 // Sube o baja una estadística un rato. Devuelve lo que ha cambiado de verdad
 function etapa(b,l,k,n,de=null){
  if(l.ko||!n)return 0;if(n<0&&de!==l&&COMBATE.habilidades?.protege(l,k))return b.avisos.di('etapa',{l,k,n:0,protegida:true}),0;
  const a=l.etapas[k]||0,c=lim(a+n,-L.etapa,L.etapa);if(c===a)return 0;l.etapas[k]=c;l.tEtapas[k]=D.etapas.dura;recalcula(b,l);b.avisos.di('etapa',{l,k,n:c-a,total:c,de});return c-a
 }
 function pasaEtapas(b,l,dt){let toca=false;for(const k in l.etapas){const n=l.etapas[k];if(!n)continue;if((l.tEtapas[k]-=dt)<=0){l.etapas[k]=n-Math.sign(n);l.tEtapas[k]=D.etapas.dura;toca=true;b.avisos.di('etapaFin',{l,k,total:l.etapas[k]})}}if(toca)recalcula(b,l)}
 // Cuánto puede el empujón de uno contra lo plantado que está el otro. 1: están a la par. Con el cuerpo cuentan los dos pesos; con energía, el de quien la recibe y menos
 function pulso(de,l,fisico){const m=Math.sqrt(l.masa),s=l.at?.solidez||1;if(!de?.at)return 1;return fisico?de.at.fuerza*Math.sqrt(de.masa)/(s*m):de.at.emision*6.3/(s*Math.sqrt(.5*l.masa+20))}
 // Poder aproximado de alguien, para que la IA sepa a quién tiene delante y para el editor: lo que pega por lo que aguanta
 const poderio=l=>Math.sqrt(Math.max(l.efectivas.atq,l.efectivas.ate)*l.nivel*Math.sqrt(l.stats.ps*(l.efectivas.def+l.efectivas.dfe)/2));
 // Cómo sería un ejemplar fuera de una pelea: sus seis estadísticas y sus atributos (para las pantallas y para comparar)
 function retrato(especie,x,{forma:f,masa=40}={}){const e=forma({...DATOS.especies[especie]},f),i=individuo(e,x),stats=calcula(e.base,i);return {perfil:e,individuo:i,nivel:i.nivel,stats,at:atributos(null,{perfil:e,nivel:i.nivel,stats,efectivas:stats,masa:e.fisico?.masa||masa})}}
 COMBATE.stats={retrato,CLAVES,nivelDe,vida,otra,naturaleza,individuo,calcula,total,forma,referencia,experiencia,nivelCon,ganada,esfuerza,gana,base,dañoOficial,factor,efectiva,atributos,recalcula,etapa,pasaEtapas,pulso,poderio,madura}
})();

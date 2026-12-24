// Lo que solo sabe hacer una criatura extraordinaria (LegendaryCapabilities). No es un multiplicador para «legendarios»: son capacidades sueltas que
// una especie pide en sus datos («capacidades» en especies.json) con sus números, y se pueden combinar. Ninguna mira el nombre de nadie.
//   control: con la guardia arriba, para los proyectiles en el aire y los devuelve · telequinesis: mueve más peso · coloso: lo flojo ni lo frena ni lo
//   mueve · arrolla: rompe lo que pilla al andar · pisada: al caer, el suelo tiembla alrededor · presencia: se nota cuando aparece
(()=>{
 const {DATOS,V,lim,centro,elemento}=COMBATE,cap=(l,q)=>l?.perfil?.capacidades?.[q]||null;
 COMBATE.capacidades=b=>{
  // Para lo que se acerca. Cada cosa parada cuesta energía según su fuerza; lo que le supera, pasa
  function controla(l,dt){
   const c=cap(l,'control');if(!c)return;const listo=l.guardia&&l.guardia.t>.05&&!l.ko;
   for(const o of b.ataques){
    if(o.forma!=='proyectil'||o.fin||o.mov.ras)continue;
    if(o.parado){if(o.parado.por!==l)continue;const p=o.parado;p.t+=dt;if(!listo){o.v=p.v;o.parado=null;continue}
     if(p.t>=c.espera){o.parado=null;o.v=p.v;b.devuelve(o,l);o.guia=0}continue}
    if(!listo||o.equipo===l.equipo)continue;const q=V.resta(centro(l),o.p),d=V.largo(q);if(d>c.radio+l.radio||V.punto(q,o.v)<=0)continue;
    const cuesta=c.coste*lim(o.fuerza/10,.25,3);if(o.fuerza>10*l.at.emision*c.limite||l.rec.energia<cuesta){if(!o.supera){o.supera=true;b.avisos.di('controlSupera',{l,ataque:o})}continue}
    if(!l.sinCoste)l.rec.energia-=cuesta;o.parado={por:l,t:0,v:V.copia(o.v)};o.v=V.de();b.avisos.di('control',{l,ataque:o})
   }
  }
  // Romper lo que se pilla por delante, y el temblor al caer
  function arrolla(l,o,v){const c=cap(l,'arrolla');if(!c||!o||o.fuera||l.ko||v<1)return false;if((l.tArrolla||0)>b.t)return false;l.tArrolla=b.t+.18;const f=c.fuerza*l.at.fuerza*lim(v/2.2,.6,1.8);b.avisos.di('arrolla',{l,objeto:o});return b.entorno.daña(o,f*b.obra,V.norm(V.de(o.p.x-l.p.x,0,o.p.z-l.p.z)),null,{tipo:'Lucha'})}
  function pisada(l,cae){const c=cap(l,'pisada');if(!c||l.ko||cae<3||l.pose!=='pie')return;b.nuevaOnda(l,{potencia:c.fuerza*lim(cae/6,.6,1.5),alcance:c.radio})}
  // ¿Es tan poca cosa que ni se entera?
  const niCaso=(l,pulso,h)=>{const c=cap(l,'coloso');return !!c&&!h.continuo&&pulso<c.umbral&&(h.interrumpe||0)<4};
  const masa=(l,m)=>m*(cap(l,'telequinesis')?.masa||1),empuje=l=>cap(l,'telequinesis')?.empuje||1;
  // Cuánto se nota: 0 nada, 1 lo más. Sale de su categoría y de lo que diga su ficha; no cambia ninguna cuenta del combate
  const presencia=l=>{const c=cap(l,'presencia');return lim((DATOS.estadisticas.categorias[l.perfil.categoria]?.presencia||0)*(c?1:.6)*lim(l.nivel/40,.4,1))};
  Object.assign(b,{controla,arrolla,pisada,niCaso,masaDe:masa,empujeDe:empuje,presencia})
 };
 COMBATE.capacidad=cap
})();

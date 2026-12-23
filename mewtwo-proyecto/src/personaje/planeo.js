// Vuelo de los que levitan: lo que hace el cuerpo entero al volar. Lo usan Mewtwo, Gardevoir y el personaje genérico.
// Mide la velocidad y los cambios de velocidad vistos desde el propio cuerpo y los pasa por muelles: el tronco se tumba al avanzar,
// se ladea en las curvas y se echa atrás al frenar, y brazos, piernas y cola llegan más tarde. Cada personaje decide cuánto usa.
// Una instancia por actor; se llama una vez por fotograma con el estado del cuerpo (registro.js).
function creaPlaneo(velocidad){
 const muelle=(w,z)=>({x:0,v:0,w,z}),M={crucero:muelle(5,.95),cabeceo:muelle(6,.74),alabeo:muelle(6.5,.68),frente:muelle(7.5,.42),lado:muelle(8,.4),alza:muelle(6.5,.5),estela:muelle(5.5,.45)};
 const Z=vec(0,0,1),X=vec(1,0,0),q=new T.Quaternion();let vx=0,vz=0,ax=0,az=0,empezado=false;
 const yo={
  alto:0,       // 0 cerca del suelo .. 1 volando de verdad
  crucero:0,    // 0 flotando en el sitio .. 1 volando deprisa
  cabeceo:0,    // rad: cuerpo tumbado hacia delante (negativo, hacia atrás)
  alabeo:0,     // rad: cuerpo ladeado hacia dentro de la curva
  frente:0,lado:0,alza:0,   // rad: hacia dónde se van los miembros por la inercia (delante, izquierda, arriba)
  estela:0,     // rad: la cola y el pelo, hacia fuera de la curva
  fase:0,       // onda que recorre el cuerpo, más rápida cuanto más se corre
  temblor:0,    // aire en contra
  inclina:new T.Quaternion(),   // giro para el hueso de la cadera (se premultiplica)
  paso(c,dt){
   dt=clamp(dt,.001,.066);
   const s=Math.sin(c.cara),k=Math.cos(c.cara),x=c.vel.x*k-c.vel.z*s,z=c.vel.x*s+c.vel.z*k,rap=Math.hypot(x,z),vy=c.velocidadVertical,f=1-Math.exp(-dt*12);
   if(!empezado){vx=x;vz=z;empezado=true}
   ax=lerp(ax,clamp((x-vx)/dt,-16,16),f);az=lerp(az,clamp((z-vz)/dt,-16,16),f);vx=x;vz=z;
   const libre=c.accion&&c.accion.i>=0||c.ko>0?0:(1-c.aturdido)*(1-c.carga)*c.vuelo;   // en los golpes manda la pose del golpe
   yo.alto=lerp(yo.alto,clamp((c.pos.y-.45)/1.7),1-Math.exp(-dt*5));
   const cerca=.16+.84*yo.alto,sube=Math.atan2(vy,Math.max(rap,2.5));
   const metas={
    crucero:ramp(rap/velocidad,.22,1.1)*cerca*libre,
    cabeceo:0,
    alabeo:clamp(-Math.atan(rap*c.giro/9.8)*.62-.016*ax,-.72,.72)*cerca*libre,
    frente:clamp(-.045*az,-.6,.6)*cerca*libre,lado:clamp(-.04*ax,-.5,.5)*cerca*libre,
    alza:clamp(-.085*vy,-.45,.55)*cerca*libre,estela:clamp(-c.giro*.16,-.7,.7)*cerca*libre
   };
   metas.cabeceo=metas.crucero*clamp(.86-.62*sube,.12,1.12)+clamp(.03*az,-.42,.3)*cerca*libre;
   for(const n in M){
    const m=M[n],n0=Math.ceil(dt*120),p=dt/n0;
    for(let i=0;i<n0;i++){m.v+=((metas[n]-m.x)*m.w*m.w-2*m.z*m.w*m.v)*p;m.x+=m.v*p}
    yo[n]=m.x
   }
   yo.crucero=clamp(yo.crucero);
   yo.fase+=dt*(1.9+.42*Math.min(rap,12));
   yo.temblor=yo.crucero*(Math.sin(c.tiempo*9.1)+.6*Math.sin(c.tiempo*14.3+1))*.6;
   yo.inclina.setFromAxisAngle(Z,yo.alabeo).multiply(q.setFromAxisAngle(X,yo.cabeceo));
   return yo
  },
  reset(){for(const n in M)yo[n]=M[n].x=M[n].v=0;yo.alto=yo.temblor=ax=az=0;empezado=false;yo.inclina.identity()}
 };
 return yo
}

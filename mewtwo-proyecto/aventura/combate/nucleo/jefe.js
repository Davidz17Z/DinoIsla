// Un jefe: el mismo luchador de siempre con más vida, fases y un pulso que le llega de fuera (la música). Los números están en datos/jefes.json
//   COMBATE.jefe(batalla,luchador,D) → batalla.jefe {i, fuerza, cambia, pasa} · avisa «jefeFase» {l,i,f} al empezar cada cambio y «jefeListo» al acabarlo
(()=>{
 const {lim,mez,DATOS}=COMBATE;
 COMBATE.jefe=(b,l,D)=>{
  l.nivelVida=(l.nivelVida||1)*D.vida;l.max.vida*=D.vida;l.rec.vida=l.max.vida;l.nivelDaño=(l.nivelDaño||1)*(D.daño||1);l.golpea=D.golpea;
  const P0={...l.mente?.P},N0={...l.mente?.N},J={D,l,i:0,fuerza:.6,cambia:0,ondeo:true,llega:0,pasa},suyo={x:l.p.x,y:l.p.y,z:l.p.z};
  // La vida no baja de la siguiente fase de un solo golpe: ninguna se salta
  function pon(i){const f=D.fases[i];J.i=i;l.movs=f.movimientos.filter(m=>DATOS.movimientos[m]);l.piso=l.max.vida*(D.fases[i+1]?.desde||0)}
  function empieza(i){
   const f=D.fases[i];pon(i);J.cambia=D.cambio;J.ondeo=false;l.inmortal=l.sinMente=true;b.corta(l);l.pose='pie';l.tPose=0;l.estados={};l.llenan={};Object.assign(l.rec,{energia:l.max.energia,aguante:l.max.aguante,estabilidad:l.max.estabilidad});l.agotado=false;
   for(const q of b.luchadores)if(q!==l&&!q.ko){q.rec.vida+=(q.max.vida-q.rec.vida)*D.alivio;q.rec.energia=q.max.energia;q.rec.aguante=q.max.aguante;q.agotado=false}
   b.avisos.di('jefeFase',{l,i,f})
  }
  function pasa(dt){
   if(l.ko||b.fase!=='lucha')return;
   if(J.llega>0){   // «entrada» (segundos): si vuela, no está ahí desde el principio: baja planeando a su sitio. Mientras, ni pega ni se le pega
    l.inmortal=l.sinMente=true;if(l.accion)b.corta(l);J.llega=Math.max(0,J.llega-dt);const u=J.llega/D.entrada,q=u*u,y0=l.p.y,x0=l.p.x,z0=l.p.z;Object.assign(l.orden,COMBATE.ordenNueva());l.p.x=suyo.x+Math.sin(l.cara+Math.PI)*8*u;l.p.z=suyo.z+Math.cos(l.cara+Math.PI)*8*u;l.p.y=Math.max(suyo.y,b.entorno.suelo(l.p.x,l.p.z,1e9))+10*q;
    l.v.x=(l.p.x-x0)/dt;l.v.y=(l.p.y-y0)/dt;l.v.z=(l.p.z-z0)/dt;l.metaY=l.p.y;l.volando=J.llega>0;l.suelo=!l.volando;l.aire+=dt;
    if(!J.llega){l.v.x=l.v.y=l.v.z=0;l.p.y=suyo.y;l.inmortal=!!D.dice;J.posa=D.dice?D.dice.reduce((n,q)=>n+q.s,0):1.2;b.avisos.di('jefeLlega',{l})}return
   }
   // Al posarse abre las alas antes de atacar. Con «dice» (frases con sus segundos), primero habla, y mientras tampoco se le pega
   if(J.posa>0){J.posa-=dt;l.sinMente=J.posa>0;if(D.dice)l.inmortal=l.sinMente}
   if(J.cambia>0){
    J.cambia-=dt;Object.assign(l.orden,COMBATE.ordenNueva());if(!J.ondeo&&J.cambia<D.cambio*.3){J.ondeo=true;b.nuevaOnda(l,D.onda)}
    if(J.cambia<=0){J.cambia=0;l.inmortal=l.sinMente=false;b.avisos.di('jefeListo',{l,i:J.i,f:D.fases[J.i]})}return
   }
   if(D.fases[J.i+1]&&l.rec.vida<=l.piso+.01)return empieza(J.i+1);
   // Con la música: en lo suave deja aire y se rehace; en lo fuerte no da tregua
   const M=l.mente,c=D.fases[J.i].caracter||{},k=lim(J.fuerza);if(!M)return;for(const q in P0)M.P[q]=P0[q]*(c[q]||1);M.P.ataca*=mez(.7,1.2,k);M.P.presiona*=mez(.65,1.25,k);M.P.respira*=mez(1.7,.7,k);M.N.pausa=N0.pausa*mez(1.7,.6,k)
  }
  pon(0);if(D.entrada&&l.vuela){J.llega=D.entrada;l.inmortal=l.sinMente=l.volando=true;l.suelo=false;const h=l.cara+Math.PI;l.p.x+=Math.sin(h)*8;l.p.z+=Math.cos(h)*8;l.p.y+=10}
  J.salta=(deja=0)=>{if(J.posa>deja)J.posa=Math.max(.01,deja)};   // no lo oye entero: se queda en lo que falta para el final
  return b.jefe=J
 }
})();

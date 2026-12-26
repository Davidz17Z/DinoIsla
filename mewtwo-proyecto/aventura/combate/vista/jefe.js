// Las peleas contra un jefe, por fuera: la música que manda, la luz que sigue a la música, el paso de una fase a otra y el botón que las abre.
// Las reglas están en combate/nucleo/jefe.js y los números en datos/jefes.json. Hoy solo hay una y es de PRUEBA: no pertenece a la historia.
const JEFE=(()=>{
 const D=COMBATE.DATOS.jefes||{},V=COMBATE.V,ARRIBA=V.de(0,1,0),{suelta}=EFECTOS;let f=.5,t=0,sube=0,mal=false,calor=0,paso=0,abre=0;
 const hay=id=>!!D[id]&&PELEA.especies().includes(D[id].rival)&&PELEA.especies().includes(D[id].yo);
 // Cuánto aprieta la música en este momento, de 0 a 1. Si no suena (quitada o sin sonido), la pelea lleva la cuenta igual
 function pulso(J,b){const c=J.D.curva,s=musica.suena===J.D.musica?musica.segundo:b.t,x=((s%(c.length*4))+c.length*4)%(c.length*4)/4,i=Math.floor(x);return lerp(c[i],c[(i+1)%c.length],x-i)/10}
 function opciones(id,op={}){
  const J=D[id],l=PELEA.lugares(),q=l.find(x=>x.id===J.lugar)||l.at(-1);
  return {yo:J.yo,rival:J.rival,nivelYo:J.nivelYo,nivelRival:J.nivelRival,nivel:op.nivel||'normal',clima:J.fases[0].clima,lugar:{...q,objetos:J.objetos},jefe:id}
 }
 async function empieza(id,op){await Promise.race([musica.prepara(D[id].musica),new Promise(r=>setTimeout(r,6000))]).catch(()=>{});PANTALLA_PELEA.arranca(opciones(id,op))}
 const color=J=>J.i===2?{color:'#8fa6ff',claro:'#fff3cf',estilo:'astral'}:{color:'#ffd98a',claro:'#ffffff',estilo:'luz'};
 {const antes=PELEA.alEmpezar;PELEA.alEmpezar=b=>{
  const id=PELEA.o.jefe,J=D[id]&&PELEA.rival.especie===D[id].rival?COMBATE.jefe(b,PELEA.b.luchadores[1],D[id]):null;antes(b);if(!J)return;f=.3;t=sube=0;mal=false;calor=paso=abre=0;musica.pone(J.D.musica);
  // Lo que calienta la pelea: cada golpe que entra, de cualquiera de los dos, y más cuanto más fuerte
  b.avisos.oye('impacto',({clase=0})=>{calor=Math.min(1,calor+.05+.05*clase)});
  // Baja del cielo en silencio, se posa y abre las alas
  b.avisos.oye('jefeLlega',({l})=>{const x=PELEA.actor(l)?.x;abre=1.9;for(let i=0;i<2;i++)suelta('anillo',V.de(l.p.x,l.p.y+.08,l.p.z),l.radio*(1+i*.8),color(J).color,'#ffffff',{vida:.8+.3*i,crece:4,alfa:.5,plano:ARRIBA});CAMARA_PELEA.sacude(.25);SONIDO_PELEA.toca('tierra',l.p,.5,.5);x?.playVoice('grito',.8)});
  // Al caer uno de los dos: si cae él, remata; si caes tú, la música se va apagando
  b.avisos.oye('ko',({l})=>{musica.calla(l===J.l?.8:3.5);if(l===J.l)musica.victoria()});
  b.avisos.oye('jefeFase',({l,f:q})=>{
   musica.sube(J.D.cambio);
   if(!DENTRO)b.entorno.ponClima(q.clima);PANTALLA_PELEA.di(q.di?FICHERO.nombre(l.especie)+': '+q.di.toLowerCase():'',3);SUELO.truena(.8);CAMARA_PELEA.sacude(.8);CAMARA_PELEA.golpea(.8);PELEA.actor(l)?.x.playVoice('grito',.9);SONIDO_PELEA.toca('tierra',l.p,1,.6);ENTRADAS.vibra(120);
   for(let i=0;i<3;i++)suelta('anillo',V.de(l.p.x,l.p.y+.08,l.p.z),l.radio*(1+i*.7),color(J).color,'#ffffff',{vida:.7+.25*i,crece:5,alfa:.7,plano:ARRIBA})
  });
  b.avisos.oye('jefeListo',({l})=>{musica.rompe();CAMARA_PELEA.sacude(.5);PELEA.destello(COMBATE.centro(l),color(J).claro,5)})
 }}
 PELEA.alDibujar=(b,dt)=>{
  const J=b.jefe;if(!J)return;const l=J.l;f=lerp(f,pulso(J,b),1-Math.exp(-dt*1.5));J.fuerza=f;t+=dt;{const x=PELEA.actor(l)?.x;if(x?.capa&&(abre>0||x.capa.abre)){abre=Math.max(0,abre-dt);x.capa.abre=clamp((1.9-abre)*3)*clamp(abre*2.2)}}if(l.ko)return;
  // Qué toca la música: a él le queda poco → el final, a todo; te queda poco a ti → peligro; si no, la lucha. Y a qué velocidad: la que lleve la pelea.
  // Se acelera cuando se cruzan golpes, en cada fase y cuando a alguien le queda poco; si los dos se separan y descansan, vuelve a su paso
  {const y=b.luchadores[0],v=y.rec.vida/y.max.vida,w=l.rec.vida/l.max.vida;mal=mal?v<.42:v<.3;const fin=J.i>1||w<.33;calor*=Math.exp(-dt/7);
   const q=2.1*calor+.5*J.i+(fin?.5:0)+(mal?.35:0);if(q>paso+.75)paso=Math.min(3,paso+1);else if(q<paso-.55)paso--;musica.pide({momento:fin?'final':mal?'peligro':J.i?'fuerte':'lucha',ritmo:paso})}
  const c=COMBATE.centro(l),e=color(J);
  PELEA.luz(V.de(c.x,c.y+l.alto*.5,c.z),e.color,.25+(.5+.5*J.i)*f);
  // La luz que sube de él crece con la música y con cada fase
  sube+=dt*(1+5*f)*(1+J.i*.7)*(LIGERO?.5:1);for(;sube>1;sube--){const a=Math.random()*TAU,r=l.radio*(.8+1.6*Math.random());suelta(J.i===2?'estrella':'chispa',V.de(l.p.x+Math.sin(a)*r,l.p.y+Math.random()*l.alto*.6,l.p.z+Math.cos(a)*r),.03+.03*Math.random(),e.color,e.claro,{v:V.de(0,1.2+1.6*f,0),vida:.8,frena:.6,estira:J.i===2?0:.05,gira:2})}
  if(J.cambia>0){
   const u=1-J.cambia/J.D.cambio,k=Math.min(1,u*5)*Math.min(1,(1-u)*4);EFECTOS.haz(V.de(l.p.x,l.p.y-.1,l.p.z),V.de(l.p.x,l.p.y+24,l.p.z),l.radio*(.5+1.1*u),l.radio*(.8+1.8*u),e,k);EFECTOS.esfera(c,l.alto*(.72+.1*Math.sin(t*9)),e.color,e.claro,2,k);PELEA.luz(c,e.claro,3.4*k);if(Math.random()<dt*8)CAMARA_PELEA.sacude(.12+.25*u)
  }
 };
 return {hay,opciones,empieza,datos:D}
})();

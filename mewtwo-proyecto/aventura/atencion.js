// A qué mira el protagonista con la cabeza sin que nadie se lo diga: a quien le habla y, si no, a quien o a lo que tiene cerca y delante.
// mundo.foco() → {x,y,z,habla} en metros del mapa, o null · habla: la frase que se está diciendo (para que asienta, ladee la cabeza…), o null
{
 let foco=null,espera=0;const f={x:0,y:0,z:0,habla:null},alto=v=>v.y+(v.ficha?v.ficha.altura*.8:.35);
 mundo.foco=()=>PELEA.activa||mundo.simula||mundo.cine?null:foco;
 const dibuja=santuario.actualiza;santuario.actualiza=dt=>{
  dibuja(dt);if(paused||(espera-=dt)>0)return;espera=dialogo.con?.05:.22;let q=null;
  if(dialogo.con){const l=dialogo.linea;q=l&&gente.lista.find(v=>v.esta&&v.nombre===l.quien&&Math.hypot(v.x-pos.x,v.z-pos.z)<7)||dialogo.con;f.habla=l||null}
  else{f.habla=null;let n=foco?5.4:4.4;for(const v of gente.lista){if(!v.esta||!v.ficha&&v.d.aspecto==='nada')continue;const x=v.x-pos.x,z=v.z-pos.z,d=Math.hypot(x,z)+(v.ficha?0:1.2);if(d<n&&d>.3&&Math.abs(Math.atan2(Math.sin(Math.atan2(x,z)-face),Math.cos(Math.atan2(x,z)-face)))<1.5){n=d;q=v}}}
  if(q){f.x=q.x;f.y=alto(q);f.z=q.z;foco=f}else foco=null
 }
}

// Combate: base del núcleo. Todo lo de aventura/combate/nucleo/ es lógica pura: no sabe nada de gráficos, sonido, teclas ni DOM, y avanza siempre a
// pasos iguales de 1/60 s. Así el resultado no depende de los cuadros por segundo y se puede probar sin navegador (herramientas/probar-combate.mjs).
// Los números están en aventura/combate/datos/*.json. Cada módulo añade lo suyo a COMBATE. Explicación general: aventura/combate/LEEME.md.
const COMBATE=(()=>{
 const DATOS=/*COMBATE*/__COMBATE__/*FIN-COMBATE*/,PASO=1/60,DOS_PI=Math.PI*2;
 const lim=(x,a=0,b=1)=>x<a?a:x>b?b:x,mez=(a,b,t)=>a+(b-a)*t,suave=t=>{t=lim(t);return t*t*(3-2*t)},ang=(a,b)=>Math.atan2(Math.sin(a-b),Math.cos(a-b));
 // Vectores sencillos {x,y,z}
 const V={
  de:(x=0,y=0,z=0)=>({x,y,z}),copia:a=>({x:a.x,y:a.y,z:a.z}),pon(a,b){a.x=b.x;a.y=b.y;a.z=b.z;return a},
  suma:(a,b,k=1)=>({x:a.x+b.x*k,y:a.y+b.y*k,z:a.z+b.z*k}),resta:(a,b)=>({x:a.x-b.x,y:a.y-b.y,z:a.z-b.z}),esc:(a,k)=>({x:a.x*k,y:a.y*k,z:a.z*k}),
  punto:(a,b)=>a.x*b.x+a.y*b.y+a.z*b.z,largo:a=>Math.hypot(a.x,a.y,a.z),plano:(a,b)=>Math.hypot(a.x-b.x,a.z-b.z),dist:(a,b)=>Math.hypot(a.x-b.x,a.y-b.y,a.z-b.z),
  norm(a){const l=Math.hypot(a.x,a.y,a.z);return l>1e-9?{x:a.x/l,y:a.y/l,z:a.z/l}:{x:0,y:0,z:0}},mez:(a,b,t)=>({x:mez(a.x,b.x,t),y:mez(a.y,b.y,t),z:mez(a.z,b.z,t)}),
  cruz:(a,b)=>({x:a.y*b.z-a.z*b.y,y:a.z*b.x-a.x*b.z,z:a.x*b.y-a.y*b.x}),
  // Gira «a» hacia «b» (unitarios) como mucho «max» radianes
  hacia(a,b,max){const c=lim(V.punto(a,b),-1,1),t=Math.acos(c);if(t<=max||t<1e-4)return V.copia(b);const eje=t>3.1?V.norm(V.cruz(a,{x:0,y:1,z:.01})):V.norm(V.cruz(a,b)),s=Math.sin(max),k=Math.cos(max),w=V.cruz(eje,a);return V.norm({x:a.x*k+w.x*s,y:a.y*k+w.y*s,z:a.z*k+w.z*s})}
 };
 // Distancia más corta entre dos segmentos (a-b y c-d) y los puntos donde se da. Es lo que hace que un golpe rápido no atraviese a nadie entre dos pasos
 function segmentos(a,b,c,d){
  const u=V.resta(b,a),v=V.resta(d,c),w=V.resta(a,c),A=V.punto(u,u),B=V.punto(u,v),C=V.punto(v,v),D=V.punto(u,w),E=V.punto(v,w),q=A*C-B*B;let s=0,t=0;
  if(A<1e-10&&C<1e-10){}else if(A<1e-10)t=lim(E/C);else if(C<1e-10)s=lim(-D/A);
  else{s=q>1e-10?lim((B*E-C*D)/q):0;t=(B*s+E)/C;if(t<0){t=0;s=lim(-D/A)}else if(t>1){t=1;s=lim((B-D)/A)}}
  const p=V.suma(a,u,s),r=V.suma(c,v,t);return {d:V.dist(p,r),s,t,p,q:r}
 }
 // Azar con semilla: la misma semilla y las mismas órdenes dan siempre la misma pelea
 function creaAzar(semilla){let a=semilla>>>0;const f=()=>{a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return ((t^t>>>14)>>>0)/4294967296};f.entre=(x,y)=>x+(y-x)*f();f.signo=()=>f()<.5?-1:1;f.campana=()=>f()+f()+f()-1.5;return f}
 // Avisos: el núcleo dice lo que pasa y quien quiera (efectos, sonido, interfaz, registro) lo escucha
 function creaAvisos(){const l=new Map(),todos=[];return {oye(q,f){q==='*'?todos.push(f):(l.get(q)||l.set(q,[]).get(q)).push(f);return ()=>{const a=q==='*'?todos:l.get(q),i=a.indexOf(f);if(i>=0)a.splice(i,1)}},di(q,d={}){for(const f of l.get(q)||[])f(d);for(const f of todos)f(q,d)}}}
 const NADA={calor:0,agua:0,electrico:0,solido:0,etereo:0,viento:0,mente:0,gravedad:0,inestable:0,arde:0,masa:.05,estilo:'luz',color:'#ffffff',claro:'#ffffff'};
 const elementos={},elemento=t=>elementos[t]??={...NADA,...DATOS.elementos[t]};
 // Tabla de tipos: la de siempre más los tipos propios de reglas.json. Devuelve lo que multiplica a la parte elemental del daño
 function eficacia(tipo,tipos){const R=DATOS.reglas.tipos,fila=R.extra[tipo]?.tabla||DATOS.tipos[tipo]||{};return tipos.reduce((k,t)=>{const v=fila[t]??R.extra[t]?.recibe?.[tipo];return k*(v?R[v]:1)},1)}
 // Con qué estadística pega un golpe y contra cuál se defiende: lo dice el movimiento y, si no lo es (una explosión), lo físico que sea
 const claseDe=(mov,fisico=.5)=>mov?.clase==='fisico'||mov?.clase==='especial'?mov.clase:fisico>.5?'fisico':'especial';
 return {claseDe,DATOS,REGLAS:DATOS.reglas,PASO,DOS_PI,lim,mez,suave,ang,V,segmentos,creaAzar,creaAvisos,elemento,eficacia}
})();

// Física común del jugador y del rival: caída, empujes, paredes y choque entre cuerpos.
// La caída y los empujes usan la solución exacta de cada tramo: saltos y retrocesos miden lo mismo a cualquier ritmo de fotogramas
// (el móvil simula con pasos más largos que el PC). Lo propio de cada personaje (masa, salto, avance…) está en su ficha.
// herramientas/probar-fisica.mjs comprueba este módulo sin navegador: no uses aquí nada del juego salvo clamp.
const FISICA={gravedad:14.8,bajada:1.3,frenoEmpuje:7,separacion:14,repartoMinimo:.08};
// Caída libre durante dt; al bajar pesa un poco más. Devuelve la altura y la velocidad nuevas (el suelo lo mira quien llama).
function caeFisica(y,vy,dt){
 if(vy>0){const g=FISICA.gravedad,t=Math.min(dt,vy/g);y+=vy*t-g*t*t/2;vy=t<dt?0:vy-g*t;dt-=t}
 if(dt>0){const g=FISICA.gravedad*FISICA.bajada;y+=vy*dt-g*dt*dt/2;vy-=g*dt}
 return {y,vy}
}
// Muelle con freno: lleva la altura hacia «meta» (levitación y vuelo).
// Solución exacta del tramo, para que con cuadros desiguales el vuelo no dé tirones.
function muelleFisica(y,vy,meta,fuerza,freno,dt){
 const a=freno/2,x=y-meta,b=vy+a*x,w2=fuerza-a*a,w=Math.sqrt(Math.abs(w2)),e=Math.exp(-a*dt),t=w*dt;
 const [c,s]=w<1e-4?[1,dt]:w2>0?[Math.cos(t),Math.sin(t)/w]:[Math.cosh(t),Math.sinh(t)/w],n=e*(x*c+b*s);
 return {y:meta+n,vy:-a*n+e*(b*c-w2*x*s)}
}
// Mantiene un punto dentro de la sala y quita a las velocidades dadas la parte que va contra la pared.
function enSala(p,limite,...velocidades){
 for(const e of ['x','z'])if(Math.abs(p[e])>=limite-.001){
  p[e]=clamp(p[e],-limite,limite);
  for(const v of velocidades)if(v[e]*p[e]>0)v[e]=0
 }
}
// Retroceso por un golpe: mueve el cuerpo y apaga el empuje poco a poco.
function empujaFisica(p,empuje,dt){
 const m=empuje.x*empuje.x+empuje.z*empuje.z;if(m<1e-4)return;
 const f=1-Math.exp(-dt*FISICA.frenoEmpuje);
 p.x+=empuje.x*f/FISICA.frenoEmpuje;p.z+=empuje.z*f/FISICA.frenoEmpuje;empuje.x*=1-f;empuje.z*=1-f
}
// Dos cuerpos no pueden ocupar el mismo sitio. Cada uno: {pos,radio,alto,masa,limite}; pos.y son los pies.
// El más ligero se aparta más. Si uno está contra la pared, el otro cede lo que falte. Devuelve true si se tocaban.
function separaCuerpos(a,b,dt){
 const minimo=a.radio+b.radio,dx=a.pos.x-b.pos.x,dz=a.pos.z-b.pos.z,d=Math.hypot(dx,dz);
 if(d>=minimo||a.pos.y>=b.pos.y+b.alto||b.pos.y>=a.pos.y+a.alto)return false;
 const nx=d>1e-6?dx/d:1,nz=d>1e-6?dz/d:0,paso=Math.min(minimo-d,FISICA.separacion*dt);
 const mueve=(c,m)=>{c.pos.x+=nx*m;c.pos.z+=nz*m;enSala(c.pos,c.limite)};
 const parte=clamp(b.masa/(a.masa+b.masa),FISICA.repartoMinimo,1-FISICA.repartoMinimo);
 mueve(a,paso*parte);mueve(b,-paso*(1-parte));
 const falta=d+paso-Math.hypot(a.pos.x-b.pos.x,a.pos.z-b.pos.z);
 if(falta>1e-4){mueve(a,falta);mueve(b,-Math.max(0,d+paso-Math.hypot(a.pos.x-b.pos.x,a.pos.z-b.pos.z)))}
 return true
}

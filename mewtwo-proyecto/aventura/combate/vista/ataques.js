// Cómo se dibuja cada ataque mientras está en el mundo, y lo que se ve de cada luchador aparte de su cuerpo (la energía que junta, los estados).
// Un movimiento nuevo no necesita tocar esto: con su elemento y su forma ya tiene dibujo. Si quiere otro, que diga «dibujo» en movimientos.json.
const ATAQUES=(()=>{
 const V=COMBATE.V,{una,suelta,echa,haz,esfera,creaEstela,CALMA,az}=EFECTOS,cada=(dt,n)=>Math.random()<dt*n;
 const DE_ELEMENTO={fuego:'llama',agua:'burbuja',rayo:'orbe',hielo:'cristal',tierra:'roca',hoja:'hoja',viento:'orbe',mente:'mente',sombra:'orbeNegro',astral:'astro',luz:'orbe'};
 // Lo que es sólido de verdad (rocas de la avalancha, el hueso) son piezas 3D, no dibujos: una reserva pequeña que se reutiliza
 const manos=new Map(),sin=new Set(),SOLIDO={roca(){const g=new T.IcosahedronGeometry(1,1),p=g.attributes.position;for(let i=0;i<p.count;i++){const x=p.getX(i),y=p.getY(i),z=p.getZ(i),k=.82+.3*Math.abs(Math.sin(x*3.1+y*5.3)*Math.cos(z*4.7+x));p.setXYZ(i,x*k,y*k*.86,z*k)}g.computeVertexNormals();return new T.Mesh(g,new T.MeshLambertMaterial({color:0x8d8577,flatShading:true}))},
  hueso(){const m=new T.MeshLambertMaterial({color:0xe9dfc8}),g=new T.Group(),p=new T.Mesh(new T.CylinderGeometry(.13,.17,1.7,10),m);p.rotation.z=PI/2;g.add(p);for(const [x,s] of [[-.9,1],[.9,.85]])for(const y of [-1,1]){const b=new T.Mesh(new T.SphereGeometry(.25*s,12,9),m);b.position.set(x,y*.18*s,0);g.add(b)}return g}},piezas=[];
 function solido(que,o,p,tam,dt){let q=piezas.find(q=>q.id===o.id);if(!q){q=piezas.find(q=>q.que===que&&q.id===null);if(!q){if(piezas.length>14)return;const m=SOLIDO[que]();m.traverse(o=>{if(o.isMesh)o.castShadow=true});EFECTOS.grupo.add(m);piezas.push(q={que,m,id:null})}q.id=o.id;q.m.rotation.set(o.id%6,o.id%5,0)}
  q.vivo=true;q.m.visible=true;q.m.position.set(p.x,p.y,p.z);q.m.scale.setScalar(tam);if(que==='hueso'){q.m.rotation.set(PI/2-.25,0,0);q.g=(q.g||0)+dt*24;q.m.rotation.z=q.g}else{q.m.rotation.x+=dt*7;q.m.rotation.y+=dt*4}}
 // Una de cada, escondida, desde el principio: preparar su material en mitad de un golpe daba un tirón
 for(const que in SOLIDO){const m=SOLIDO[que]();m.visible=false;m.traverse(o=>{if(o.isMesh)o.castShadow=true});EFECTOS.grupo.add(m);piezas.push({que,m,id:null})}
 const colas=new Map(),libres=[];
 const colaDe=id=>{let e=colas.get(id);if(!e)colas.set(id,e=libres.pop()||creaEstela());return e},cola=o=>colaDe(o.id);
 // p: dónde; r: radio de verdad (el dibujo se ajusta a lo que golpea); e: elemento
 const DIBUJA={
  orbe(o,p,r,e,h,dt){una('orbe',p.x,p.y,p.z,r*2.1,e.color,e.claro,1,.9,0,o.id%7/7);una('estrella',p.x,p.y,p.z,r*2.7,e.color,e.claro,.5,1,0,0,h*5);cola(o).pon(p,r*2.1,e.color,.24);if(cada(dt,34))suelta('chispa',p,.02,e.color,e.claro,{v:V.de(-o.v.x*.2+az()*3,-o.v.y*.2+az()*3,-o.v.z*.2+az()*3),vida:.25,estira:.04});if(cada(dt,9))suelta('anillo',p,r*1.2,e.color,e.claro,{vida:.26,crece:2.2,alfa:.6,plano:V.norm(o.v)})},
  orbeNegro(o,p,r,e,h,dt){una('orbeNegro',p.x,p.y,p.z,r*2.5,e.color,e.claro,1,0,0,o.id%7/7);if(cada(dt,48))suelta('sombra',p,r*(1+.5*Math.random()),e.color,e.claro,{v:V.de(az(),az(),az()),vida:.34,crece:.5,suma:.1,gira:az()*6});if(cada(dt,12))suelta('rayito',p,r*1.3,e.color,e.claro,{vida:.1})},
  luna(o,p,r,e,h,dt){una('brillo',p.x,p.y,p.z,r*4.4,e.color,e.claro,.55);una('luna',p.x,p.y,p.z,r*2.2,e.color,'#fff6fb',1,.5,0,0,.3);cola(o).pon(p,r*1.4,e.color,.34);if(cada(dt,40))suelta('estrella',V.de(p.x+az()*r*2,p.y+az()*r*2,p.z+az()*r*2),.05+.06*Math.random(),e.color,e.claro,{v:V.de(az(),-.3,az()),vida:.6,frena:2})},
  // Una estrella de cinco puntas que va dando volteretas: se inclina a un lado y a otro, pero nunca se pone de canto
  estrella(o,p,r,e,h,dt){const w=h*9+o.id*1.7,cx=cam.position.x-p.x,cy=cam.position.y+bosque.base-p.y,cz=cam.position.z-p.z,L=Math.hypot(cx,cy,cz)||1,k=.75*Math.sin(w),q=.45*Math.cos(w*.8);una('brillo',p.x,p.y,p.z,r*2,'#ffb52e',e.claro,.1);una('estrella5',p.x,p.y,p.z,r*1.85,'#f0a01c','#ffe9a0',1,1,0,0,h*7+o.id,cx/L+cz/L*k,cy/L+q,cz/L-cx/L*k,-1);cola(o).pon(p,r*.42,'#c98a2a',.2);
   if(cada(dt,22))suelta('estrella',V.de(p.x+az()*r,p.y+az()*r,p.z+az()*r),.02+.03*Math.random(),'#ffd873','#ffffff',{v:V.de(o.v.x*.08+az(),o.v.y*.08+az(),o.v.z*.08+az()),vida:.45,frena:2,cae:.8,gira:5})},
  llama(o,p,r,e,h,dt){una('llama',p.x,p.y,p.z,r*2.6,e.color,e.claro,1,.8,.1,o.id%9/9);una('llama',p.x-o.v.x*.02,p.y-o.v.y*.02+.03,p.z-o.v.z*.02,r*2.1,e.color,e.claro,.9,.8,.4,o.id%5/5);cola(o).pon(p,r*1.3,e.color,.16);if(cada(dt,22))suelta('chispa',p,.02,e.color,e.claro,{v:V.de(az()*2,1,az()*2),vida:.5,cae:-1,estira:.03,revuelve:6})},
  burbuja(o,p,r,e,h,dt){const k=1+.07*Math.sin(h*9+o.id);una('burbuja',p.x,p.y,p.z,r*1.9*k,e.color,e.claro,1,.35);if(cada(dt,9))suelta('gota',p,.02,e.color,e.claro,{v:V.de(az(),0,az()),cae:9,vida:.5,estira:.02,suma:.1})},
  // Un trozo de cielo: la esfera con su nebulosa dentro, dos aros cruzados, tres estrellas en órbita y un hilo dorado que se enrosca en la estela azul
  astro(o,p,r,e,h,dt){const d=V.norm(o.v),lx=-d.z,lz=d.x,w=h*15+o.id,nace=Math.min(1,.55+o.t*4);r*=nace;una('nebulosa',p.x,p.y,p.z,r*2.15,e.color,e.claro,1,1,0,o.id%7/7);
   for(let i=0;i<2;i++){const a=h*(3.1-i)+i*1.6;una('anillo',p.x,p.y,p.z,r*(2.15+.3*i),i?e.claro:e.color,'#ffffff',.62,1,.62,i*.4,0,Math.sin(a)*.8,i?.45:1,Math.cos(a)*.8,-1)}
   for(let i=0;i<3;i++){const a=h*7+i*2.094,c=Math.cos(a)*r*2.05,q=Math.sin(a)*r*2.05,y=q*.62;una('estrella',p.x+lx*c+d.x*q*.6,p.y+y,p.z+lz*c+d.z*q*.6,r*(.62+.14*Math.sin(h*20+i*2)),e.claro,'#ffffff',1,1,0,0,a)}
   cola(o).pon(p,r*1.7,e.color,.34);const u=r*1.05;colaDe(o.id+'b').pon(V.de(p.x+lx*Math.cos(w)*u,p.y+Math.sin(w)*u,p.z+lz*Math.cos(w)*u),r*.42,e.claro,.36);
   if(cada(dt,30))suelta('estrella',V.de(p.x+az()*r*1.6,p.y+az()*r*1.6,p.z+az()*r*1.6),.025+.045*Math.random(),Math.random()<.5?e.color:e.claro,e.claro,{v:V.de(az()*.8,az()*.8,az()*.8),vida:.8,frena:1.5,gira:4,revuelve:2});if(cada(dt,7))suelta('anillo',p,r*1.1,e.color,e.claro,{vida:.32,crece:2,alfa:.55,plano:d})},
  mente(o,p,r,e,h,dt){una('onda',p.x,p.y,p.z,r*2.8,e.color,e.claro,.8,1,.15,o.id%3/3);if(cada(dt,22))suelta('anillo',p,r*1.2,e.color,e.claro,{vida:.3,crece:2,alfa:.6,plano:V.norm(o.v)})},
  // Lo que cae del cielo: una lanza de luz con estela, y en el suelo el sitio exacto donde va a dar, cada vez más cerrado
  juicio(o,p,r,e,h,dt){const d=V.norm(o.v);una('brillo',p.x,p.y,p.z,r*2.1,e.color,e.color,.34);una('orbe',p.x,p.y,p.z,r*1.15,e.color,e.claro,.95,1,0,o.id%7/7);una('chispa',p.x-d.x*r*2.6,p.y-d.y*r*2.6,p.z-d.z*r*2.6,r*.34,e.color,e.claro,.6,1,0,0,0,d.x*r*2.6,d.y*r*2.6,d.z*r*2.6,1);cola(o).pon(p,r*.8,e.color,.22);
   if(cada(dt,12))suelta('estrella',V.de(p.x+az()*r,p.y+az()*r,p.z+az()*r),.05+.06*Math.random(),e.color,e.claro,{v:V.de(az(),1,az()),vida:.45,frena:2});
   const q=o.destino;if(q){const f=clamp((p.y-q.y)/(o.mov.cielo||8));una('anillo',q.x,q.y+.06,q.z,r*(1.3+1.9*f),e.color,e.claro,.85-.5*f,1,.2,0,0,0,1,0,-1)}},
  cristal(o,p,r,e,h){una('cristal',p.x,p.y,p.z,r*2.4,e.color,e.claro,1,.3,0,0,0,o.v.x,o.v.y,o.v.z,.012);una('brillo',p.x,p.y,p.z,r*3,e.color,e.claro,.35)},
  hoja(o,p,r,e,h){for(let i=0;i<3;i++){const a=h*17+i*2.1;una('hoja',p.x+Math.cos(a)*r,p.y+Math.sin(a)*r,p.z+Math.sin(a+1)*r,r*1.2,e.color,e.claro,1,.05,0,0,a)}},
  // Una hoja que corta: va de canto, gira sobre su camino y deja un hilo verde
  hojaFilo(o,p,r,e,h,dt){const a=h*22+o.id*2.4,x=Math.cos(a)*r*.25,y=Math.sin(a)*r*.25;una('brillo',p.x,p.y,p.z,r*2.2,e.color,e.claro,.3);una('hoja',p.x+x,p.y+y,p.z,r*2.4,e.color,e.claro,1,.1,0,0,a);una('tajo',p.x,p.y,p.z,r*1.4,e.claro,e.claro,.3,.8,.2,.3,a);cola(o).pon(p,r*.8,e.color,.17);if(cada(dt,9))suelta('hoja',p,r*.45,e.color,e.claro,{v:V.de(az(),.2,az()),vida:.5,cae:1.5,gira:7,suma:0})},
  // Una pluma de luz: larga y afilada, siempre de punta hacia donde va, con el canto claro y un hilo dorado detrás
  pluma(o,p,r,e,h,dt){const d=V.norm(o.v),n=Math.min(1,.3+o.t*5),L=r*3.2*n,q=.16*Math.sin(h*9+o.id*2),ax=-d.z*q,az_=d.x*q;una('brillo',p.x,p.y,p.z,r*2.6,'#ffcf6a',e.claro,.3);una('chispa',p.x-d.x*L*.4,p.y-d.y*L*.4,p.z-d.z*L*.4,r*.62*n,'#ffc861','#fff6dc',1,1,0,0,0,(d.x+ax)*L,d.y*L,(d.z+az_)*L,1);una('chispa',p.x,p.y,p.z,r*.24*n,'#ffffff','#ffffff',1,1,0,0,0,(d.x+ax)*L*.8,d.y*L*.8,(d.z+az_)*L*.8,1);cola(o).pon(V.de(p.x-d.x*L,p.y-d.y*L,p.z-d.z*L),r*.7,'#ffcf6a',.22);
   if(cada(dt,14))suelta('estrella',V.de(p.x+az()*r,p.y+az()*r,p.z+az()*r),.03+.03*Math.random(),'#ffe2a0','#ffffff',{v:V.de(az()*.6,-.3,az()*.6),vida:.55,frena:2,gira:4})},
  // Lodo: una masa que tiembla y va goteando
  lodo(o,p,r,e,h,dt){for(let i=0;i<3;i++){const a=h*6+i*2.1+o.id;una('humo',p.x+Math.cos(a)*r*.35,p.y+Math.sin(a*1.3)*r*.3,p.z+Math.sin(a)*r*.35,r*(1.25-.15*i),i?'#8d45c4':'#4d1f70','#a85fe0',.95,0,.1,(o.id+i*3)%9/9,a*.3)}una('burbuja',p.x,p.y,p.z,r*(1.05+.07*Math.sin(h*21)),'#8d45c4','#c98bf0',.6,.1);cola(o).pon(p,r*1.2,'#7d3fae',.2);if(cada(dt,26))suelta('gota',V.de(p.x+az()*r*.6,p.y,p.z+az()*r*.6),.035,'#8d45c4',e.claro,{v:V.de(o.v.x*.15+az(),.3,o.v.z*.15+az()),cae:10,vida:.6,estira:.03,suma:0})},
  hueso(o,p,r,e,h,dt){solido('hueso',o,p,r*1.75,dt);cola(o).pon(p,r*1.5,0xf4ead2,.2)},
  roca(o,p,r,e,h,dt){if(!o.trozo&&!o.objeto)solido('roca',o,p,r*1.12,dt);if(cada(dt,o.trozo?8:14))suelta('humo',p,r*.9,0xb59a74,0xb59a74,{v:V.de(az(),.2,az()),vida:.45,crece:1.8,alfa:.35,suma:0,frena:2});if(o.trozo)una('piedra',p.x,p.y,p.z,r*1.4,'#8d7a61','#8d7a61',1,0,0,o.id%9/9,h*12)},
  tornado(o,p,r,e,h,dt){const n=mobile?6:10,A=o.mov.alto||2.4;for(let i=0;i<n;i++){const u=(i+.5)/n,R=r*(.35+.85*u),x=p.x+Math.sin(h*4+u*4)*.12*u,z=p.z+Math.cos(h*4+u*4)*.12*u;una('tajo',x,p.y+u*A,z,R*1.35,e.color,e.claro,.62*(1-.4*u),.35,.12,i/n,h*(15-7*u)+i*1.9,.12*Math.sin(h*3+i),1,.12*Math.cos(h*3+i),-1);if(i%2)una('humo',x,p.y+u*A,z,R*.8,0xdfe8e4,0xffffff,.13,0,.2,i/n,h*3)}
   if(cada(dt,42))echa('Volador',V.de(p.x+az()*r,p.y+Math.random()*A,p.z+az()*r),V.de(0,1,0),2,.25,.22);if(cada(dt,30))suelta(Math.random()<.5?'hoja':'piedra',V.de(p.x+az()*r*1.6,p.y+.1,p.z+az()*r*1.6),.05,0x6d7a44,0x9db060,{v:V.de(az()*4,3.5,az()*4),vida:.8,cae:2,gira:9,suma:0,revuelve:14})}
 };
 const punta=(o,k)=>V.de(lerp((o.antes||o.p).x,o.p.x,k),lerp((o.antes||o.p).y,o.p.y,k),lerp((o.antes||o.p).z,o.p.z,k));

 // Un proyectil sujeto en el aire por la mente de otro: aros que lo aprietan
 function parado(o,p,h,dt){const r=o.r*1.5+.12;for(let i=0;i<2;i++){const a=h*(5+i*2)+i*2;una('anillo',p.x,p.y,p.z,r*(1.5+.25*Math.sin(h*17+i)),'#ff9ae0','#ffffff',.9,1,.25,0,0,Math.sin(a),i?1:.3,Math.cos(a),-1)}if(cada(dt,24))suelta('chispa',V.suma(p,V.norm(V.de(az(),az(),az())),r*1.6),.018,'#ff9ae0','#ffffff',{vida:.25,estira:.04});PELEA.luz(p,'#ff8fd8',1.2)}
 // Algo con mucha energía levanta el suelo por donde pasa, sin tocarlo
 function roza(p,I,dt){const y=terreno.altura(p.x,p.z);if(p.y-y<INTENSIDAD.D.suelo.alto&&cada(dt,26*I.polvo))suelta(Math.random()<.4?'piedra':'humo',V.de(p.x+az()*.3,y+.05,p.z+az()*.3),.05+.1*Math.random(),0xa08e70,0xa08e70,{v:V.de(az()*1.6,.8+Math.random(),az()*1.6),vida:.5,crece:1.8,frena:2,alfa:.4,suma:0,cae:.8})}

 function chorro(b,o,dt,h){
  const m=o.mov,e=o.e,act=PELEA.actor(o.de),L=o.punta?V.dist(o.o,o.punta):o.largo;let a=V.suma(o.o,o.d,o.cola);const z=o.punta||V.suma(o.o,o.d,o.largo),ini=a;
  if(o.sale&&o.cola<.05&&act){const q=act.sale(m);if(V.dist(q,o.o)<.9+act.l.alto)a=q}   // sale de las manos o de la boca, no del centro del cuerpo
  const I=INTENSIDAD.ataque(o);dt*=I.particulas;const lucha=(o.lucha?1.25:1)*I.haz,fu=I.fulgor,viva=1+.08*Math.sin(h*43+o.id),r0=o.r*.75*viva*lucha,r1=(o.r+(m.abre||0)*L)*1.05*viva*lucha;haz(a,z,r0,r1,e,.45+.55*Math.min(1.2,fu));
  {const s=act?Math.min(1,.45+.3*act.l.alto):1;una('brillo',a.x,a.y,a.z,o.r*2.6*viva*s*Math.min(1.15,I.haz),e.color,e.claro,.42*fu);if(e.estilo!=='agua')una('estrella',a.x,a.y,a.z,o.r*3*viva*s*Math.min(1.15,I.haz),e.color,e.claro,.44*fu,1,0,0,h*3)}
  if((o.potencia>25||I.p>.78)&&cada(dt,16*I.p))suelta('anillo',V.suma(a,o.d,Math.random()*Math.min(5,L)),o.r*1.7,e.color,e.claro,{vida:.24,crece:2,alfa:.7,plano:o.d});
  if(cada(dt,mobile?9:20)){const p=V.suma(a,o.d,(.2+.8*Math.random())*L);echa(o.tipo,p,o.d,m.velocidad*.2,.22,r1*.8)}
  if(o.tope&&!o.lucha){const n=o.tope.n||V.esc(o.d,-1);if(cada(dt,mobile?10:18))echa(o.tipo,z,n,3.4,.45,.16+o.r);una('brillo',z.x,z.y,z.z,o.r*3.6*viva*I.haz,e.color,e.claro,.5*fu)}
  else if(!o.lucha)una('brillo',z.x,z.y,z.z,r1*2.2,e.color,e.claro,.6*fu);
  PELEA.luz(o.tope?z:a,e.color,(.8+o.potencia*.05)*I.luz);if(I.p>INTENSIDAD.D.suelo.desde)roza(V.suma(a,o.d,Math.random()*L),I,dt)
 }
 function campo(o,h,dt){
  const p=o.p,e=o.e,u=clamp(o.t*3)*clamp((o.vida-o.t)*3),r=o.r*(.9+.1*u);esfera(p,r*.36*u,e.color,e.claro,1,1);esfera(p,r*u,e.color,e.claro,2,.34);
  for(let i=0;i<3;i++){const a=h*(1.6-.35*i)+i*2;una('anillo',p.x,p.y,p.z,r*(.44+.2*i)*u,i%2?e.claro:e.color,e.claro,.75,1,.5,i*.3,a,.5*Math.sin(i*2.1+h*.3),1,.5*Math.cos(i*2.1),-1)}
  // una constelación que gira alrededor: estrellas unidas por líneas finas
  const n=mobile?5:7,s=[];for(let i=0;i<n;i++){const a=h*.7+i*TAU/n,q=r*(.68+.2*Math.sin(i*4.3));s.push(V.de(p.x+Math.cos(a)*q,p.y+Math.sin(i*2.7)*r*.38,p.z+Math.sin(a)*q));una('estrella',s[i].x,s[i].y,s[i].z,.15,e.claro,e.claro,u,1,0,0,h+i)}
  for(let i=0;i<n-1;i++){const a=s[i],c=s[i+1];una('chispa',(a.x+c.x)/2,(a.y+c.y)/2,(a.z+c.z)/2,.016,e.color,e.claro,.6*u,1,0,0,0,(c.x-a.x)/2,(c.y-a.y)/2,(c.z-a.z)/2,1)}
  if(cada(dt,40)){const a=Math.random()*TAU,q=V.de(p.x+Math.cos(a)*r,p.y+az()*r*1.4,p.z+Math.sin(a)*r),d=V.norm(V.resta(p,q));suelta('chispa',q,.022,e.color,e.claro,{v:V.suma(V.esc(d,4.5),V.de(-d.z,0,d.x),2.4),vida:.55,estira:.06})}
  if(cada(dt,9)){const a=Math.random()*TAU,x=p.x+Math.cos(a)*r*.8,z=p.z+Math.sin(a)*r*.8;suelta('piedra',V.de(x,terreno.altura(x,z)+.05,z),.04+.05*Math.random(),0x8d7a61,0x8d7a61,{v:V.de(-Math.sin(a),1.3,Math.cos(a)),vida:1.3,cae:-.5,frena:.6,gira:3,suma:0})}
  PELEA.luz(p,e.color,1.6*u)
 }
 function forcejeo(f,h,dt){
  const p=f.p,x=f.x.e,y=f.y.e,k=.36+.07*f.tension+.1*Math.sin(h*37);una('orbe',p.x,p.y,p.z,k*2.3,x.color,y.claro,1,1);una('estrella',p.x,p.y,p.z,k*4.6,x.claro,'#ffffff',.95,1,0,0,h*2.2);una('estrella',p.x,p.y,p.z,k*3.2,y.color,'#ffffff',.9,1,0,0,-h*3);una('brillo',p.x,p.y,p.z,k*5.4,'#ffffff','#ffffff',.55);
  for(const [q,d] of [[f.x,1],[f.y,-1]])if(cada(dt,mobile?20:40)){const n=V.de(az(),az(),az());echa(q.tipo,p,V.norm(V.suma(n,f.x.d,-d*.4)),6,.6,.24)}
  if(cada(dt,9))suelta('anillo',p,k*1.4,x.claro,'#ffffff',{vida:.35,crece:4,alfa:.8,plano:f.x.d});
  if(cada(dt,24)){const a=Math.random()*TAU,r=.6+Math.random()*1.8,X=p.x+Math.cos(a)*r,Z=p.z+Math.sin(a)*r,Y=terreno.altura(X,Z)+.05;suelta('piedra',V.de(X,Y,Z),.03+.06*Math.random(),0x8d7a61,0x8d7a61,{v:V.de(Math.cos(a)*1.4,2.6,Math.sin(a)*1.4),vida:1,cae:4,gira:8,suma:0})}
  PELEA.luz(p,x.claro,3+f.tension*1.4+Math.sin(h*50));PELEA.tiembla(.05+.05*f.tension,p)
 }

 // Junta una chispa astral: la esfera nace en la mano, un aro se cierra sobre ella y las motas de alrededor caen dentro dando vueltas
 function junta(p,k,u,c,e,h,dt,P,al){
  una('nebulosa',p.x,p.y,p.z,k*(1.1+1.05*u),e.color,e.claro,Math.min(1,u*1.6),1,0,.3);una('anillo',p.x,p.y,p.z,k*(5.2-3*u),e.claro,'#ffffff',.6*u,1,.6,.2,0,Math.sin(h*4),.7,Math.cos(h*4),-1);una('anillo',p.x,p.y,p.z,k*(4-1.7*u),e.color,e.claro,.55*u,1,.6,.5,0,Math.cos(h*5),.5,-Math.sin(h*5),-1);
  const n=c>=1?5:3;for(let i=0;i<n;i++){const a=h*(6+4*u)+i*TAU/n,q=k*(3.4-1.4*u);una('estrella',p.x+Math.cos(a)*q,p.y+Math.sin(a*1.4+i)*q*.45,p.z+Math.sin(a)*q,k*.62,e.claro,'#ffffff',u,1,0,0,a)}
  if(cada(dt,mobile?20:44)){const a=Math.random()*TAU,q=k*4+.22,b=(Math.random()-.5)*1.2,s=V.de(p.x+Math.cos(a)*q,p.y+b*q,p.z+Math.sin(a)*q);suelta('estrella',s,.02+.03*Math.random(),Math.random()<.5?e.color:e.claro,e.claro,{v:V.de((p.x-s.x)/.3-Math.sin(a)*1.1,(p.y-s.y)/.3,(p.z-s.z)/.3+Math.cos(a)*1.1),vida:.28,crece:.4,gira:6})}
  una('anillo',P.x,P.y+.04,P.z,al*(.75-.25*u),e.color,e.claro,.34*u,1,.5,.1,0,0,1,0,-1)
 }
 // Las estrellas de Rapidez aparecen una a una en corro alrededor del cuerpo antes de salir
 function corro(c,R,al,u,n,h,dt){for(let i=0;i<n;i++){const v=clamp(u*n*1.15-i*.8);if(v<=0)continue;const a=h*5.5+i*TAU/n,q=R*1.25+.16*al,x=c.x+Math.cos(a)*q,y=c.y+al*.12*Math.sin(a*2+i),z=c.z+Math.sin(a)*q,s=v*(1+.5*Math.sin(PI*v));una('estrella5',x,y,z,.12*al**.6*s,'#f0a01c','#ffe9a0',v,1,0,0,h*6+i);una('brillo',x,y,z,.16*s,'#ffb52e','#ffe9a0',.1*v);if(cada(dt,5))suelta('estrella',V.de(x,y,z),.025,'#ffd873','#ffffff',{vida:.35,cae:.6,gira:4})}}

 // ---- lo que se ve en cada luchador ----
 function luchador(b,l,dt,h){
  const x=PELEA.actor(l),P=x.P,a=l.accion,al=l.alto,R=l.radio,sobre=k=>V.de(P.x+az()*R*2.2,P.y+al*k,P.z+az()*R*2.2);if(l.ko)return;
  if(a&&a.fase<2&&!['golpe','carga'].includes(a.mov.forma)){   // junta energía donde va a salir: se ve venir qué es y cuánto lleva
   const e=COMBATE.elemento(a.tipo),T=a.mov.tiempos,u=clamp((a.total||0)/(T[0]+T[1])),c=a.carga||0,p=a.objeto?V.de(a.objeto.p.x,a.objeto.p.y+a.objeto.alto/2,a.objeto.p.z):['onda','muro'].includes(a.mov.forma)?V.de(P.x,P.y+.15,P.z):x.sale(a.mov),k=(a.mov.forma==='refuerzo'?.05:.1+.034*Math.min(4,a.mov.potencia/8))*(.3+.7*u)*(1+.55*c)*(.62+.24*al)*INTENSIDAD.de(l).haz;
   if(['onda','muro'].includes(a.mov.forma)){if(cada(dt,40*u))echa(a.tipo,V.de(P.x+az()*2.2*R*3,P.y+.05,P.z+az()*2.2*R*3),V.de(0,1,0),2.4,.3,.2)}
   else{const d=a.mov.dibujo;if(d==='astro')junta(p,k,u,c,e,h,dt,P,al);else if(d==='estrella')corro(x.centro(),R,al,u,a.mov.cantidad||5,h,dt);else if(d==='orbeNegro')una('orbeNegro',p.x,p.y,p.z,k*1.9,e.color,e.claro,u,0,0,.3);else if(d==='luna')una('luna',p.x,p.y,p.z,k*1.7,e.color,'#fff6fb',u,.5,0,0,.3);else una('orbe',p.x,p.y,p.z,k*1.8,e.color,e.claro,u,.9,0,.2);
    if(d!=='estrella')una('brillo',p.x,p.y,p.z,k*(2.6+Math.sin(h*31)*.2),e.color,e.claro,.26*u);if(c>=1)una('estrella',p.x,p.y,p.z,k*4.4,e.claro,'#ffffff',.8,1,0,0,h*4);
    if(d!=='estrella'&&d!=='astro'&&cada(dt,mobile?18:38)){const n=V.norm(V.de(az(),az(),az())),q=V.suma(p,n,k*3.4+.25);suelta('chispa',q,.017,e.color,e.claro,{v:V.esc(n,-(k*3.4+.25)/.22),vida:.2,estira:.05})}
    const I=INTENSIDAD.de(l);if(a.mov.potencia*I.p>20)PELEA.tiembla(.05*u*I.temblor,p);PELEA.luz(p,e.color,(.5+c)*u*1.4*I.luz)}
  }
  if(a?.fase===2&&a.mov.forma==='carga'&&x.astral){   // Astreo lanzado es un cometa: aros que va dejando atrás, líneas de velocidad y polvo de estrellas
   const d=a.dir||V.de(Math.sin(P.cara),0,Math.cos(P.cara)),q=x.centro(),na=V.suma(q,d,R+.1*al);una('onda',na.x,na.y,na.z,al*.42,'#8fa6ff','#ffffff',.4,1,.25,.2);if(cada(dt,17))suelta('anillo',q,al*.3,'#7f98ff','#ffffff',{vida:.3,crece:2.1,alfa:.75,plano:d,v:V.esc(d,1.4)});
   if(cada(dt,46))suelta('chispa',V.de(q.x+az()*al,q.y+az()*al*.9,q.z+az()*al),.012+.012*Math.random(),'#9fb4ff','#ffffff',{v:V.esc(d,-5),vida:.2,estira:.075,alfa:.8});if(cada(dt,38))suelta(Math.random()<.25?'estrella5':'estrella',sobre(.15+.7*Math.random()),.03+.05*Math.random(),'#ffe9a8','#ffffff',{v:V.suma(V.esc(d,2.2),V.de(az(),az(),az()),1),vida:.5,frena:3,gira:8,cae:.5})
  }else if(a?.fase===2&&a.mov.forma==='carga'){const e=COMBATE.elemento(a.tipo);if(cada(dt,40))suelta('viento',V.de(P.x+az()*R*2,P.y+Math.random()*al,P.z+az()*R*2),.16+.2*al*Math.random(),e.claro,'#ffffff',{vida:.2,alfa:.55,v:V.esc(a.dir||V.de(),-1.5)});if(a.mov.vueltas)una('tajo',P.x,P.y+al*.45,P.z,R*2.5,e.color,e.claro,.9,.6,.1,.3,h*26,0,1,0,-1)}
  if(b.concentrado===l&&cada(dt,26))suelta('brillo',sobre(Math.random()*.9),.03+.03*Math.random(),'#8fb4ff','#ffffff',{v:V.de(0,1.1,0),vida:.8,cae:-.4});
  if(l.respirando>.3&&cada(dt,20)){const n=V.norm(V.de(az(),az()*.4,az())),q=V.suma(x.centro(),n,1.1*al+.3);suelta('brillo',q,.04,'#ffe2a0','#ffffff',{v:V.esc(n,-1.5),vida:.6,alfa:.7})}
  if(l.ventaja>.05&&cada(dt,14))suelta('estrella',sobre(.3+.6*Math.random()),.06,'#bfe0ff','#ffffff',{v:V.de(0,.7,0),vida:.4});
  if((l.cansado>.62||l.rec.vida<l.max.vida*.25)&&cada(dt,3.5))suelta('gota',V.de(P.x+az()*R,P.y+al*.95,P.z+az()*R),.022,'#bfe4ff','#ffffff',{v:V.de(az(),.9,az()),cae:7,vida:.5,estira:.02,suma:.1});
  // lo que tiene subido o bajado se nota un poco mientras dura: hilos que suben o que caen
  let sube=0,baja=0;for(const k in l.etapas)l.etapas[k]>0?sube+=l.etapas[k]:baja-=l.etapas[k];if(sube&&cada(dt,2.5+1.6*sube))suelta('chispa',sobre(.1+.4*Math.random()),.015,'#ffc861','#fff4d0',{v:V.de(0,1.3*al,0),vida:.5,estira:.07,alfa:.8});if(baja&&cada(dt,2+baja))suelta('chispa',sobre(.6+.4*Math.random()),.014,'#6f8fd0','#c5d6ff',{v:V.de(0,-al,0),vida:.5,estira:.06,alfa:.7});
  if(l.lento>0&&cada(dt,5))suelta('piedra',sobre(.2+.6*Math.random()),.03,0x8d7a61,0x8d7a61,{v:V.de(0,-.2,0),vida:.7,cae:5,gira:3,suma:0});
  const s=l.estados;
  if(s.quemadura?.activa&&cada(dt,15))suelta('llama',sobre(.15+.7*Math.random()),.1+.09*al,'#ff6a19','#ffe08a',{v:V.de(0,.5,0),vida:.4,cae:-1.4,suma:.8});
  if(s.veneno?.activa&&cada(dt,8))suelta('burbuja',sobre(.3+.6*Math.random()),.05+.03*al,'#b45cff','#f0d8ff',{v:V.de(0,.5,0),vida:.8,cae:-.4,suma:.3});
  if(s.paralisis?.activa&&cada(dt,s.paralisis.aviso?40:9))suelta('rayito',sobre(.1+.8*Math.random()),.2*al+.08,'#ffd93a','#fffde0',{vida:.12});
  if(s.confusion?.activa)for(let i=0;i<3;i++){const q=h*3.4+i*2.09;una('estrella',P.x+Math.cos(q)*R*1.3,P.y+al*1.1+.04*Math.sin(q*2),P.z+Math.sin(q)*R*1.3,.07+.03*al,'#ff9ad8','#ffffff',.95,.8,0,0,q)}
  if(s.sueño?.activa&&cada(dt,1.8))suelta('burbuja',V.de(P.x,P.y+al*.95,P.z),.09,'#bcd0ff','#ffffff',{v:V.de(.2,.45,0),vida:1.6,crece:2,suma:.2});
  if(s.congelacion?.activa){const c=x.centro();esfera(V.de(c.x,P.y+al*.5,c.z),al*.66,'#8fe4ff','#ffffff',2,1.1)}
 }
 function dibuja(b,dt){
  const h=EFECTOS.hora,k=b.alfa,vistos=new Set();
  for(const o of b.ataques){
   if(o.fin)continue;
   if(o.forma==='proyectil'){const p=punta(o,k);
    // sale de la mano o de la boca y enseguida se junta con el de verdad
    if(!o.trozo&&!o.objeto&&!o.mov.ras&&o.t<.5&&!o.cuerpo){o.ofs??=(x=>x?V.resta(x.sale(o.mov),p):V.de())(PELEA.actor(o.de));const q=Math.exp(-o.t*10);p.x+=o.ofs.x*q;p.y+=o.ofs.y*q;p.z+=o.ofs.z*q}vistos.add(o.id);vistos.add(o.id+'b');const n=o.mov.vuelve&&!o.trozo?'hueso':o.objeto||o.giro?'roca':o.mental?'mente':o.trozo&&o.e.estilo==='tierra'?'roca':o.mov.dibujo||DE_ELEMENTO[o.e.estilo]||'orbe';if(n==='hueso'){const x=PELEA.actor(o.de)?.x;if(x?.arma){manos.has(x)||manos.set(x,x.arma(true));sin.add(x)}}const I=INTENSIDAD.ataque(o),q=o.parado?Object.assign(Object.create(o),{v:V.esc(o.parado.v,.02)}):o;DIBUJA[n](q,p,o.r*I.tamaño,o.e,h,dt*I.particulas);if(n!=='roca'&&(o.fuerza>6||I.p>.7))PELEA.luz(p,o.e.color,(.5+o.fuerza*.05)*I.luz);
    if(o.parado)parado(o,p,h,dt);else if(I.p>INTENSIDAD.D.suelo.desde&&!o.trozo)roza(p,I,dt)}
   else if(o.forma==='flujo')chorro(b,o,dt,h);
   else if(o.forma==='campo')campo(o,h,dt);
   else if(o.forma==='barrera'){const x=PELEA.actor(o.de),c=x?x.centro():o.p,q=clamp(o.t*12);if(o.toque)o.toque.t+=dt;esfera(c,o.r*(1.25-.25*q)*(1+.012*Math.sin(h*7)),o.e.estilo==='luz'?'#7fd0ff':o.e.color,o.e.claro,0,clamp(o.fuerza/o.fuerza0)*q,o.toque)}
  }
  for(const [x,a] of manos)if(!sin.has(x)){a.oculta(false);manos.delete(x)}sin.clear();   // vuelve a tener el hueso en la mano
  for(const q of piezas){if(!q.vivo&&q.id!==null){q.id=null;q.m.visible=false}q.vivo=false}
  for(const [id,e] of colas){e.mueve(dt);if(!vistos.has(id)){e.t=(e.t||0)+dt;if(e.t>.5){e.t=0;e.limpia();colas.delete(id);libres.push(e)}}}
  for(const f of b.forcejeos)forcejeo(f,h,dt);
  for(const l of b.luchadores)luchador(b,l,dt,h)
 }
 return {dibuja,DIBUJA,limpia(){for(const a of manos.values())a.oculta(false);manos.clear();for(const q of piezas){q.id=null;q.m.visible=false}for(const e of colas.values()){e.limpia();libres.push(e)}colas.clear()}}
})();

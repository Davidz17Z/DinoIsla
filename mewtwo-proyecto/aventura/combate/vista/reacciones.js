// Qué se ve, se oye y se nota de cada cosa que avisa el núcleo. Una línea por aviso: aquí no se decide nada de la pelea.
const REACCIONES=(()=>{
 // «I» es la intensidad de lo que se está contando ahora: según el poder de quien lo hace, lo mismo brilla más, suena más grave o hace temblar el suelo
 let I=INTENSIDAD.neutra;const {suelta,CALMA,az}=EFECTOS,echa=(t,p,d,v=2,k=1,r=.25)=>EFECTOS.echa(t,p,d,v*I.brio,k*I.particulas,r),luz=(p,c,k)=>PELEA.destello(p,c,k*I.luz),
  S={toca:(n,p,v=1,r=1,e=0)=>SONIDO_PELEA.toca(n,p,v*I.sonido,r*I.tono,e),elemento:(t,p,v=1,r=1)=>SONIDO_PELEA.elemento(t,p,v*I.sonido,r*I.tono)},C={sacude:k=>CAMARA_PELEA.sacude(k*I.temblor),golpea:(k,l)=>CAMARA_PELEA.golpea(k*I.camara,l),empuja:(d,k)=>CAMARA_PELEA.empuja(d,k*Math.min(1.6,I.camara))};
 const V=COMBATE.V,ARRIBA=V.de(0,1,0),TAM={leve:.3,media:.5,fuerte:.82},corta=l=>l?clamp(.4+.38*l.alto,.48,1.1):1;   // el golpe de uno pequeño se ve pequeño
 const act=l=>PELEA.actor(l),voz=(l,t,v=.6,p=1)=>{if(Math.random()<p)act(l)?.x.playVoice(t,v)},mia=l=>l===PELEA.yo,vibra=ms=>ENTRADAS.vibra(ms);
 const lado=d=>d?clamp(d.x*Math.cos(camYaw)-d.z*Math.sin(camYaw),-1,1):0,pie=l=>V.de(l.p.x,l.p.y-l.flota+.05,l.p.z);
 const polvo=(p,k,n=6)=>{k*=I.polvo;const q=PELEA.b.entorno.casilla?.(p.x,p.z),moja=q&&(q.honda||q.moja>.4)||terreno.nivel(p.x,p.z)>terreno.altura(p.x,p.z)+.02;if(moja)return echa('Agua',p,ARRIBA,2.4*k,.7*k,.22);for(let i=EFECTOS.cant(n*k);i--;){const a=Math.random()*TAU;suelta('humo',p,.12+.12*k,0xa99a7c,0xa99a7c,{v:V.de(Math.cos(a)*1.9*k,.3+.5*Math.random(),Math.sin(a)*1.9*k),vida:.5+.3*Math.random(),crece:2.4,frena:3,alfa:.42,suma:0})}};
 // Los anillos de golpe miran hacia donde va el golpe, pero nunca se ponen de canto a la cámara: de canto solo se vería una raya
 const deCara=(p,d)=>{const c=V.norm(V.de(cam.position.x-p.x,cam.position.y+bosque.base-p.y,cam.position.z-p.z));if(!d||V.largo(d)<.1)return V.norm(V.suma(c,ARRIBA,.8));const n=V.norm(d);return V.norm(V.suma(c,n,V.punto(c,n)<0?-.8:.8))};
 // La estrella del impacto, como en el anime: una forma dura que dura un instante, chispas en la dirección del golpe y un anillo
 const esAstral=l=>/^astr/.test(l?.especie||''),AZUL='#7f9bff',ORO='#ffe2a0';
 function estalla(p,tipo,clase,dir,ef=1,quien=null,suave=false){
  const e=COMBATE.elemento(tipo),r=(TAM[clase]||.4)*corta(quien)*I.tamaño,k=clase==='fuerte'?1.7:clase==='media'?1:.5;if(suave){if(suave!=='garra')suelta('golpe',p,r*.55,'#5f7dff','#ffd98a',{vida:.09+.03*k,crece:1.6,alfa:.8,suma:.25});suelta('brillo',p,r*1.1,'#5f7dff',AZUL,{vida:.1,alfa:.22});echa(tipo,p,dir||ARRIBA,3+k,.32*k*(ef>1?1.4:1),(.07+.05*k)*corta(quien));luz(p,AZUL,.7+.9*k);return}suelta('golpe',p,r,e.color,'#ffffff',{vida:.13+.05*k,crece:1.35});suelta('brillo',p,r*1.9,e.color,e.claro,{vida:.1,alfa:.5});echa(tipo,p,dir||ARRIBA,4+2*k,.7*k*(ef>1?1.4:1),(.14+.1*k)*corta(quien));
  if(tipo==='Astral'&&clase!=='leve')EFECTOS.constela(p,.34+.16*k,clase==='fuerte'?7:5,e.color,e.claro,.6);if(k>.8)suelta('anillo',p,r*.55,e.claro,'#ffffff',{vida:.2+.07*k,crece:3,alfa:.34,plano:deCara(p,dir)});luz(p,e.color,1.6+2.6*k)
 }
 // Lo que deja un golpe del protagonista: la marca de las tres garras, estrellas que saltan de la frente o la luz del cometa al chocar
 function firma(l,mov,p,d,r){
  const k=corta(l)*I.tamaño,id=mov?.id||'';if(/^zarpa/.test(id)){const g=id==='zarpa-2'||id==='zarpa-aire-2'?-1:1;suelta('garra',p,.44*k,'#5f7dff','#fff0c4',{vida:.3,suma:.45,v:V.esc(d,3.4),frena:4.5,crece:1.12,giro:g>0?-.75:PI+.75,alfa:1});for(let i=EFECTOS.cant(5);i--;)suelta('estrella',p,.02+.03*Math.random(),i%2?AZUL:ORO,'#ffffff',{v:V.de(d.x*2+az()*3,1+az()*3,d.z*2+az()*3),vida:.4,frena:2,cae:3,gira:6});return}
  const n=id==='cabezazo'?6:id==='rapidez'?3:5,g0=Math.random()*TAU;for(let i=0;i<n;i++){const g=g0+i*TAU/n,s=Math.sin(camYaw),c=Math.cos(camYaw),x=Math.cos(g),y=Math.sin(g);suelta('estrella5',p,(.075+.02*(i%2))*k/.7,'#ffc93f','#fff6d0',{v:V.de(c*x*3.1,y*2.6+1,-s*x*3.1),vida:.62,frena:2.6,cae:3.4,gira:9*(i%2?1:-1),crece:.55})}
  if(id!=='rapidez')suelta('anillo',p,.24*k,AZUL,'#ffffff',{v:V.esc(d,2.4),frena:4,vida:.32,crece:3.4,alfa:.9,plano:deCara(p,d)});if(id==='ataque-rapido'||id==='caida')for(let i=EFECTOS.cant(9);i--;)suelta('chispa',p,.018,AZUL,'#ffffff',{v:V.de(d.x*5+az()*7,az()*6,d.z*5+az()*7),vida:.24,frena:3,estira:.06})
 }
 // El empuje de algo muy fuerte llega al suelo: un solo anillo bajo los pies y el polvo que levanta. No es una explosión
 const eco=l=>{if(I.eco<INTENSIDAD.D.eco.desde||!l.suelo)return;suelta('anillo',pie(l),l.radio*.9,'#e9dcc0','#ffffff',{vida:.42,crece:INTENSIDAD.D.eco.crece*I.eco,alfa:.5*I.eco,plano:ARRIBA});polvo(pie(l),.75,7)};
 // Piedras y tierra que saltan de un sitio: el rastro de los golpes grandes
 const cascote=(p,k,d)=>{for(let i=EFECTOS.cant(7*k);i--;)suelta('piedra',p,.025+.05*Math.random()*k,0x8d7a61,0x8d7a61,{v:V.de((d?.x||0)*-1.5+az()*5,1.6+Math.random()*2.6*k,(d?.z||0)*-1.5+az()*5),vida:.7+.4*Math.random(),cae:11,frena:.5,gira:9,suma:0})};
 // El bosque lo nota: una onda que dobla la hierba y sacude las copas, y alguna hoja que cae de las cercanas
 const bosqueNota=(p,k)=>{vegetacion.sacude?.(p.x,p.z,k);if(k<.7||DENTRO)return;for(let i=EFECTOS.cant(5*k);i--;){const g=Math.random()*TAU,r=1.5+4*Math.random();suelta('hoja',V.de(p.x+Math.sin(g)*r,terreno.altura(p.x,p.z)+2.6+1.8*Math.random(),p.z+Math.cos(g)*r),.05+.03*Math.random(),0x7fa04a,0xc9d98a,{v:V.de(az()*1.4,-.5,az()*1.4),vida:1.5,cae:1.2,frena:1.4,gira:5,suma:0})}};
 // Los ojos o la frente de quien prepara algo gordo dan un destello: es la señal de que ya no cambia de rumbo
 const HAZ={
  fijaRumbo({l,mov}){const a=act(l);if(!a)return;const f=V.de(Math.sin(l.cara),0,Math.cos(l.cara)),p=V.de(l.p.x+f.x*l.radio,l.p.y+l.alto*.82,l.p.z+f.z*l.radio),k=clamp(l.alto/1.8,.6,1.7);suelta('estrella',p,.2*k,'#ffd98a','#ffffff',{vida:.2,crece:1.9,gira:4});suelta('brillo',p,.5*k,'#ff9a4a','#fff0c8',{vida:.18,alfa:.6});S.toca('aireGrande',p,.55,1.55);S.toca('carga',p,.35,1.9);if(l.suelo)polvo(pie(l),.8*k,5)},
  // Se ha pasado de largo: derrapa, levanta tierra y tarda en rehacerse. Nada de brillos de golpe
  fallo({l}){const a=act(l);if(!a)return;const p=pie(l),d=V.norm(V.de(l.v.x,0,l.v.z)),k=clamp(l.alto/1.8,.6,1.8);S.toca('aire',a.centro(),.6,.62);S.toca('suelo',p,.35,1.3);if(l.p.y-terreno.altura(l.p.x,l.p.z)<1.4){polvo(p,1.5*k,9);cascote(p,.6*k,V.esc(d,-1))}a.E.aplasta=-.06;voz(l,'hm',.5,.6)},
  persigue({l,v}){const a=act(l),d=V.norm(V.resta(COMBATE.centro(v),COMBATE.centro(l)));S.toca('aireGrande',a.centro(),.6,1.35);suelta('anillo',COMBATE.centro(l),l.radio*1.2,a.astral?AZUL:'#dfe8ff','#ffffff',{vida:.3,crece:3,alfa:.8,plano:d,v:V.esc(d,-1.5)});a.lanzaCopias(4,a.astral?AZUL:'#dfe8ff',.26);a.E.volt=null;voz(l,'ha',.45,.6);if(mia(l)){CAMARA_PELEA.empuja(d,.12);vibra(16)}},
  persigueFin({l,llega,por}){const a=act(l);if(!a)return;if(llega){S.toca('esquiva',a.centro(),.35,1.5);return}if(por==='choca'){polvo(a.centro(),.9);S.toca('suelo',a.centro(),.6);CAMARA_PELEA.sacude(.12)}else S.toca('aire',a.centro(),.4,.7)},
  movimiento({l,mov}){const a=act(l);if(!a)return;if(mov.forma!=='golpe'&&mov.forma!=='carga'){S.toca('carga',a.centro(),.34,1.25-.25*Math.min(1,mov.potencia/30));if(mov.potencia>20)voz(l,'carga',.7)}},
  fase({l,mov,fase,accion}){const a=act(l);if(!a)return;if(fase==='recupera'&&mov.forma==='golpe'&&!accion?.acierto){S.toca('aire',a.centro(),.3,.6);return}if(fase!=='ejecuta')return;if(mov.forma==='golpe'){S.toca(mov.rango==='fuerte'?'aireGrande':'aire',a.centro(),mov.rango==='leve'?.38:.6,l.anatomia.pesado?.7:1);voz(l,mov.rango==='leve'?'hm':'hah',.55,mov.rango==='leve'?.35:.85)}
   else if(mov.forma==='carga'){S.toca('aireGrande',a.centro(),.8);if(l.alto>2.4){S.toca('aireGrande',a.centro(),.7,.62);bosqueNota(l.p,.8)}a.lanzaCopias(4,a.astral?AZUL:COMBATE.elemento(mov.tipo==='propio'?l.perfil.golpe:mov.tipo).color,.26);polvo(pie(l),1.1);voz(l,'ha',.6)}else voz(l,mov.potencia>20?'grito':'ha',.7,.9)},
  ataque({ataque:o}){const p=o.p||o.o;if(o.trozo)return;if(o.forma==='proyectil'){S.elemento(o.tipo,p,.62,1);echa(o.tipo,p,V.norm(o.v||V.de()),2.5,.6,.16);if(o.fuerza>9)C.sacude(.1)}else if(o.forma==='flujo'){S.elemento(o.tipo,p,o.potencia>25?1:.75,o.potencia>25?.75:1);C.sacude(o.potencia>25?.35:.12);if(o.potencia>25)C.golpea(.5)}else if(o.forma==='onda'){S.toca('tierra',p,1);C.sacude(.4);polvo(p,2);bosqueNota(p,1.1);if(o.mov?.id==='batir-alas')S.toca('aireGrande',p,1,.6);vibra(60)}else if(o.forma==='barrera')S.toca('barrera',p,.6);else if(o.forma==='campo')S.toca('astral',p,.8,.75)},
  impacto({l,de,h,daño,ef,clase,contra,crit,nada}){
   const a=act(l);if(!a)return;const p=h.punto||a.centro(),r=h.continuo?'leve':clase>=3?'fuerte':clase===2?'media':h.mov?.rango==='leve'?'leve':'media',d=h.dir||V.de();
   if(h.continuo){echa(h.tipo,p,V.esc(d,-1),2.6,.5,.16);if(Math.random()<.3)S.toca('leve',p,.25,1.3)}
   else{const suyo=esAstral(de)&&h.tipo!=='Astral';estalla(p,h.tipo,r,d,ef,h.cuerpo?de:null,suyo&&/^zarpa/.test(h.mov?.id)?'garra':suyo);if(suyo)firma(de,h.mov,p,d,r);S.toca(r,p,r==='fuerte'?1:.8,l.anatomia.pesado?.8:clamp(1.25-l.masa/300,.8,1.2));if((h.fisico??0)<.5)S.elemento(h.tipo,p,.5);a.E.aplasta=r==='fuerte'?.16:.08;C.sacude(r==='fuerte'?.38:r==='media'?.15:.05);C.empuja(d,r==='fuerte'?.62:r==='media'?.26:.09);if(r==='fuerte'){C.golpea(contra?.95:.65,lado(d));bosqueNota(l.p,1);if(l.suelo||l.p.y-terreno.altura(l.p.x,l.p.z)<.8){polvo(pie(l),1.2);cascote(pie(l),.8,V.esc(d,-1))}}else if(r==='media'&&h.cuerpo){bosqueNota(l.p,.45);if(l.suelo)polvo(pie(l),.55,4)}a.E.recula={t:0,k:(r==='fuerte'?.34:r==='media'?.2:.1)*(l.anatomia.pesado?.5:1)*(mia(l)?1:1.15),x:d.x,z:d.z};if(clase>=2&&h.cuerpo)eco(l);
    if(crit){suelta('estrella',p,.2*corta(l)+.05,'#ffb84a','#fff3cf',{vida:.2,crece:1.7,gira:5,alfa:.7});suelta('anillo',p,.16*corta(l)+.04,'#ffb84a','#fff3cf',{vida:.26,crece:3,alfa:.8,plano:deCara(p,d)});S.toca('choque',p,.4,1.5)}if(nada)S.toca('guardia',p,.6,.7)}   // a un coloso le suena a piedra y ni se mueve
   voz(l,'dolor',.75,r==='fuerte'?1:h.continuo?.1:.5);if(mia(l))vibra(r==='fuerte'?70:r==='media'?35:14);PELEA.anima(.16)
  },
  guardia({l,h}){const a=act(l),p=h?.punto||a.centro();a.E.tocado=1;S.toca('guardia',p,.8,.92);suelta('onda',p,.34*corta(l)+.1,'#8fc4ff','#ffffff',{vida:.24,crece:1.7});suelta('anillo',p,.3,'#bfe0ff','#ffffff',{vida:.22,crece:2,alfa:.9,plano:h?.dir});C.empuja(h?.dir,.14);if(l.suelo)polvo(pie(l),.6,4);a.E.recula={t:0,k:.12,x:h?.dir?.x||0,z:h?.dir?.z||0};echa(h?.tipo||'Normal',p,V.esc(h?.dir||V.de(),-1),3,.45,.14);C.sacude(.1)},
  guardiaPerfecta({l,h}){const a=act(l),p=h?.punto||a.centro();S.toca('guardiaPerfecta',p,1);estalla(p,'Normal','media',h?.dir);suelta('anillo',p,.5,'#bfe0ff','#ffffff',{vida:.4,crece:4,plano:h?.dir});C.golpea(.7);voz(l,'hah',.7);if(mia(l))vibra([18,24,18])},
  guardiaRota({l}){const a=act(l),p=a.centro();S.toca('rota',p,1);echa('Hielo',p,ARRIBA,3,.8,.2);C.sacude(.35);C.golpea(.5);if(mia(l))vibra(90)},
  equilibrio({l}){const a=act(l);S.toca('rota',a.centro(),.7,.8);suelta('anillo',a.centro(),.5,'#ffd58a','#ffffff',{vida:.4,crece:3,plano:ARRIBA})},
  esquiva({l}){const a=act(l);S.toca('esquiva',a.centro(),.5);a.lanzaCopias(2,'#8fa6d8',.16);if(l.suelo)polvo(pie(l),.7,4)},
  esquivaPerfecta({l}){const a=act(l);S.toca('perfecta',a.centro(),.8);a.lanzaCopias(5,'#a9c6ff',.4);suelta('anillo',a.centro(),.5,'#a9c6ff','#ffffff',{vida:.4,crece:4,alfa:.8,plano:ARRIBA});C.golpea(.45);if(mia(l))vibra(20)},
  cruce({p,fuerza}){estalla(p,'Normal','fuerte');suelta('anillo',p,.6,'#fff2c8','#ffffff',{vida:.4,crece:5,plano:ARRIBA});S.toca('fuerte',p,1,.9);S.toca('choque',p,.7);C.sacude(.4);C.golpea(.9)},
  'corta-proyectil'({ataque:o}){estalla(o.p,o.tipo,'media');S.toca('choque',o.p,.6,1.3)},
  choque({p,energia,tipos,resultado}){const k=clamp(energia/9,.25,1.6);for(const t of new Set(tipos))echa(t,p,ARRIBA,3+2*k,.7*k,.2);suelta('anillo',p,.4+.3*k,COMBATE.elemento(tipos[0]).color,'#ffffff',{vida:.35,crece:3.5,plano:V.de(az(),1,az())});suelta('brillo',p,1+k,COMBATE.elemento(tipos[1]).color,'#ffffff',{vida:.16});S.toca('choque',p,.5+.4*k);C.sacude(.14*k);luz(p,COMBATE.elemento(tipos[0]).claro,2+2*k)},
  desvio({ataque:o,por}){if(!por)return;S.toca('luz',o.p,.6,1.3);suelta('onda',o.p,.45,'#ffd0f0','#ffffff',{vida:.3,crece:2})},
  explosion({p,fuerza,r,tipos}){const k=clamp(fuerza/10,.4,2);S.toca('explosion',p,.6+.3*k,1.15-.2*k);C.sacude(.3*k);C.golpea(.4*k);bosqueNota(p,Math.min(1.2,.6*k));for(const t of new Set(tipos||['Normal']))echa(t,p,ARRIBA,5+2*k,1.5*k,.35*r);suelta('brillo',p,r*1.2,'#ffd9a0','#ffffff',{vida:.12,alfa:.3});suelta('golpe',p,r*.9,'#ffb25e','#ffffff',{vida:.2,crece:1.6});suelta('anillo',p,r*.6,'#fff0d0','#ffffff',{vida:.45,crece:3.6,plano:ARRIBA});for(let i=EFECTOS.cant(7*k);i--;)suelta('humo',V.de(p.x+az()*r,p.y+az()*r,p.z+az()*r),r*.5,0x6d6258,0x6d6258,{v:V.de(az()*4,1+Math.random()*2,az()*4),vida:.9+.6*Math.random(),crece:2,frena:2.4,alfa:.5,suma:0});luz(p,'#ffc070',3.2*k);if(k>.8)vibra(60);PELEA.anima(.2)},
  forcejeo({f}){S.toca('choque',f.p,1,.7);C.golpea(.6);PELEA.anima(.5);if(mia(f.x.de)||mia(f.y.de))vibra([30,30,30,30,30])},
  forcejeoFin({f,p}){S.toca('explosion',p||f.p,1,.85);C.sacude(.5);C.golpea(1)},
  barreraToca({ataque:o,p,fuerza}){const c=act(o.de)?.centro()||o.p,d=V.norm(V.resta(p,c));o.toque={...d,t:0};S.toca('guardia',p,.6,1.3);suelta('anillo',p,.25,'#9fdcff','#ffffff',{vida:.25,crece:2.4,plano:d});if(fuerza>8)C.sacude(.15)},
  barreraRota({l}){const a=act(l);S.toca('rota',a.centro(),1,1.2);for(let i=0;i<14;i++)suelta('cristal',V.suma(a.centro(),V.de(az()*2,az()*2,az()*2),.9),.12,'#9fdcff','#ffffff',{v:V.de(az()*7,az()*5+1,az()*7),cae:8,vida:.7,gira:az()*14,suma:.4})},
  ilusiones({l}){const a=act(l);S.toca('mente',a.centro(),.6,1.4);for(let i=0;i<(a.astral?3:7);i++)suelta('humo',V.suma(a.centro(),V.de(az()*2,az(),az()*2),l.alto*.4),l.alto*.4,a.astral?0x9db2ff:0xe8edff,0xffffff,{v:V.de(az()*4,az()+.3,az()*4),vida:.45,crece:1.9,alfa:.55,suma:.2});if(a.astral){const c=a.centro();for(let i=0;i<14;i++){const g=i*TAU/14,q=l.alto*.35;suelta(i%3?'estrella':'estrella5',V.de(c.x+Math.cos(g)*q,l.p.y+l.alto*(.1+.8*i/14),c.z+Math.sin(g)*q),.05,i%2?AZUL:ORO,'#ffffff',{v:V.de(Math.cos(g)*2.6-Math.sin(g)*2,.4,Math.sin(g)*2.6+Math.cos(g)*2),vida:.6,frena:2.4,gira:7,nace:i*.008})}}suelta('anillo',a.centro(),l.alto*.6,'#dfe8ff','#ffffff',{vida:.4,crece:5,alfa:.6,plano:ARRIBA})},
  ilusionFin({s}){const p=V.de(s.p.x,s.p.y+s.de.alto*.45,s.p.z);S.toca('esquiva',p,.4,1.3);if(esAstral(s.de)){EFECTOS.constela(p,s.de.alto*.4,5,AZUL,ORO,.45);for(let i=0;i<5;i++)suelta('estrella',p,.04,i%2?AZUL:ORO,'#ffffff',{v:V.de(az()*3,az()*2+.5,az()*3),vida:.5,frena:2.4,gira:5});return}for(let i=0;i<4;i++)suelta('humo',p,s.de.alto*.3,0xe8edff,0xffffff,{v:V.de(az()*2,az()+.4,az()*2),vida:.45,crece:1.9,alfa:.5,suma:.2})},
  levantaObjeto({objeto:o}){S.toca('mente',o.p,.7,.8);polvo(o.p,.8)},
  objetoToca({objeto:o,rebota,continuo}){o.toca=.22;if(continuo&&Math.random()>.12)return;S.toca(rebota?'guardia':'roca',o.p,.4,rebota?.8:1.4);if(rebota)echa('Acero',V.de(o.p.x,o.p.y+o.alto*.5,o.p.z),ARRIBA,2.5,.4,o.r)},   // no puede con ello: rebota
  // ---- lo que solo hacen algunos ----
  control({l,ataque:o}){S.toca('mente',o.p,.7,1.35);suelta('onda',o.p,o.r*1.6+.15,'#ff9ae0','#ffffff',{vida:.4,crece:2.4});luz(o.p,'#ff8fd8',1.6);act(l).E.tocado=.6},
  controlSupera({l,ataque:o}){S.toca('rota',o.p,.45,1.4);echa('Psíquico',o.p,V.norm(o.v),3,.7,.2)},
  arrolla({l,objeto:o}){S.toca('roca',o.p,.8,.8);C.sacude(.2);polvo(o.p,1.2)},
  habilidad({l,id,que}){
   const a=act(l);if(!a)return;const p=a.centro(),aro=(c,k=1)=>suelta('anillo',p,l.radio*1.1,c,'#ffffff',{vida:.55,crece:4*k,alfa:.7,plano:ARRIBA});
   if(id==='inicio-lento'){if(que!=='despierta')return;S.toca('explosion',p,.7,.6);S.toca('concentra',p,1,.7);aro('#ffd27a',1.6);polvo(pie(l),2.4,10);C.sacude(.5);C.golpea(.8);luz(p,'#ffd98a',4);voz(l,'grito',1);a.E.aplasta=-.1;if(mia(l))vibra([40,30,90])}
   else{S.toca('carga',p,.4,.8);aro({sequia:'#ffc36a',llovizna:'#8fd0ff',intimidacion:'#ff8a6a',pararrayos:'#ffe680'}[id]||'#dfe8ff')}
  },
  refuerzo({l,mov}){const a=act(l),p=a.centro(),e=COMBATE.elemento(mov.tipo);S.elemento(mov.tipo,p,.6,1.1);S.toca('concentra',p,.5,1.5);suelta('anillo',pie(l),l.radio*1.2,e.color,e.claro,{vida:.5,crece:2.6,alfa:.8,plano:ARRIBA});luz(p,e.color,1.8);voz(l,'hah',.7,.8)},
  // Una estadística sube o baja: líneas que suben o que caen alrededor del cuerpo
  etapa({l,n}){if(!n)return;const a=act(l);if(!a)return;const s=n>0,al=l.alto;for(let i=EFECTOS.cant(7+4*Math.abs(n));i--;){const g=Math.random()*TAU,r=l.radio*(1.1+.5*Math.random());suelta('chispa',V.de(l.p.x+Math.sin(g)*r,l.p.y-l.flota+al*(s?.1+.4*Math.random():.6+.4*Math.random()),l.p.z+Math.cos(g)*r),.022,s?'#ffc861':'#6f8fd0',s?'#fff4d0':'#c5d6ff',{v:V.de(0,(s?1.9:-1.5)*al,0),vida:.5+.25*Math.random(),estira:.09})}S.toca('carga',a.centro(),.34,s?1.5:.7)},
  inmune({l,h}){const p=h?.punto||act(l).centro();S.toca('esquiva',p,.5,.7);suelta('anillo',p,.35,'#c9cfdc','#ffffff',{vida:.3,crece:2,alfa:.5,plano:deCara(p,h?.dir)})},
  objetoRompe({objeto:o,dir}){const p=V.de(o.p.x,o.p.y+o.alto*.45,o.p.z);S.toca(o.arde&&o.tipo==='arbusto'?'hoja':'roca',p,.95,clamp(1.3-o.masa/400,.7,1.3));echa(o.tipo==='arbusto'?'Planta':'Tierra',p,V.suma(dir||ARRIBA,ARRIBA,.6),4,1.8,o.r*.6);if(o.masa>60)C.sacude(.22)},
  golpeSuelo({p,fuerza}){S.toca('suelo',p,.5+fuerza*.03);polvo(p,clamp(fuerza/7,.5,1.8));C.sacude(clamp(fuerza*.03,.08,.4))},
  chocaEscenario({ataque:o,p}){echa(o.tipo,p,V.norm(V.suma(V.esc(o.v||V.de(),-1),ARRIBA,3)),3,.8,.2);if(o.fuerza>4)polvo(p,.8);S.elemento(o.tipo,p,.4,1.2)},
  chocaMuro({l,p}){S.toca('suelo',p,.8);polvo(p,1.2);C.sacude(.2);act(l).E.aplasta=.14},
  pared({l,v}){const p=act(l).centro(),d=l.golpeDir;S.toca('fuerte',p,.9,.75);S.toca('roca',p,.75);polvo(p,1.8);cascote(p,1.3,d);bosqueNota(p,1.1);if(d)C.empuja(V.de(-d.x,0,-d.z),.4);suelta('anillo',p,.4,'#e9dcc0','#ffffff',{vida:.34,crece:3.6,alfa:.8,plano:d?V.de(d.x,0,d.z):ARRIBA});C.sacude(clamp(v*.05,.15,.5));C.golpea(.6);voz(l,'dolor',.8)},
  cae({l,v}){const a=act(l);if(!a)return;a.E.cayo=v;if(v>2.4){a.E.aplasta=clamp(v*.018,.03,.17);S.toca('suelo',pie(l),clamp(v*.05,.12,.8)*clamp(l.masa/45,.35,1.6),l.anatomia.pesado?.65:1);polvo(pie(l),clamp(v/7,.4,1.8)*clamp(l.masa/45,.5,1.6));if(l.pose==='volando'||l.anatomia.pesado)C.sacude(.2);if(l.pose==='volando'&&v>5){cascote(pie(l),.7);bosqueNota(l.p,.6)}}},
  rueda({l}){S.toca('aire',act(l).centro(),.5);act(l).lanzaCopias(2,'#bfe0ff',.2)},
  recuperaAire({l}){S.toca('aireGrande',act(l).centro(),.5);act(l).lanzaCopias(2,'#bfe0ff',.2)},
  salta({l,otro}){const a=act(l);a.E.aplasta=otro?-.06:-.13;a.E.ater=0;S.toca('aire',pie(l),otro?.5:.3,otro?1.25:.8);
   if(otro){const v=Math.hypot(l.v.x,l.v.z),m=v>.6;if(!CALMA)a.E.volt={t:0,x:m?l.v.x/v:Math.sin(l.cara),z:m?l.v.z/v:Math.cos(l.cara)};suelta('anillo',pie(l),l.radio*.9,'#dfe8ff','#ffffff',{vida:.26,crece:2.6,alfa:.6,plano:ARRIBA});voz(l,'ha',.5,.6)}
   else{if(!l.flota)polvo(pie(l),.7,5);voz(l,'hm',.4,.3)}},
  estado({l,id,datos}){const p=act(l).centro(),t={quemadura:'Fuego',paralisis:'Eléctrico',congelacion:'Hielo',veneno:'Veneno',confusion:'Psíquico',sueño:'Psíquico'}[id]||'Normal';echa(t,p,ARRIBA,3,1.6,.3);S.elemento(t,p,.8)},
  estadoTiron({l}){const p=act(l).centro();echa('Eléctrico',p,ARRIBA,2,1.1,.3);S.toca('rayo',p,.6,1.2);act(l).E.tocado=1},
  estadoFin({l,id}){if(id==='congelacion'){const p=act(l).centro();S.toca('hielo',p,.8);echa('Hielo',p,ARRIBA,5,2.2,.35)}},
  clima({id}){SUELO.tiempo(id,PELEA.b.entorno.vientoDir)},
  descarga({p,casillas}){S.toca('rayo',p,.9);PELEA.destello(p,'#ffe680',3);for(const c of casillas.slice(0,mobile?10:24))suelta('rayito',V.de(c.x,Math.max(c.y,c.nivel)+.15,c.z),.5,'#ffd93a','#fffde0',{vida:.16+Math.random()*.12})},
  rayoCae({p}){S.toca('trueno',p,1.3);SUELO.truena(1);PELEA.destello(p,'#fff3c0',9);C.sacude(.5);const e=COMBATE.elemento('Eléctrico');for(let i=0;i<7;i++)suelta('rayito',V.de(p.x+az()*.3,p.y+1.2+i*2.3,p.z+az()*.3),.75,e.color,'#ffffff',{vida:.18+.05*Math.random(),plano:null,v:V.de(0,1.4,0),estira:.9});echa('Eléctrico',p,ARRIBA,6,2.4,.5);polvo(p,1.8);vibra(90)},
  concentra({si}){S.toca(si?'concentra':'vuelve',null,.6);if(!si)C.golpea(.2)},
  ko({l}){const a=act(l),p=a.centro();S.toca('fuerte',p,1.1,.7);S.toca('explosion',p,.5,.7);C.golpea(1.3);C.sacude(.5);voz(l,'grito',.8);PELEA.pausa(CALMA?0:.9)}
 };
 // De quién es la fuerza de cada aviso. Lo que no está aquí se cuenta siempre igual
 const DE={
  fallo:d=>[d.l,true],impacto:d=>[d.h.autor||d.de,(d.h.fisico??.5)>.5,d],fase:d=>[d.l,d.mov.fisico>.5||d.mov.forma==='golpe'],movimiento:d=>[d.l],ataque:d=>[d.ataque.de,(d.ataque.fisico??0)>.5],'corta-proyectil':d=>[d.l,true],golpeSuelo:d=>[d.l,true],barreraToca:d=>[d.ataque.de],
  guardia:d=>[d.de,(d.h?.fisico??.5)>.5],cruce:d=>[d.l,true],chocaEscenario:d=>[d.ataque.de],forcejeo:d=>[d.f.x.de],forcejeoFin:d=>[d.f.x.de],choque:d=>[[d.a?.de,d.b?.de].filter(l=>l?.at).sort((x,y)=>y.at.emision-x.at.emision)[0]],arrolla:d=>[d.l,true],refuerzo:d=>[d.l]
 };
 // Quien es de verdad excepcional se nota al aparecer: el aire se aparta y el suelo lo acusa. Solo eso: no da ninguna ventaja
 let llega=[];
 function pasa(b,dt){
  for(const q of llega){const t0=q.t;q.t+=dt;const l=q.l,a=act(l);if(q.t<0||l.ko||!a)continue;const k=q.k;if(t0<0){S.toca('concentra',a.centro(),.9*k,.55);suelta('anillo',pie(l),l.radio,'#e9dcc0','#ffffff',{vida:1.1,crece:9*k,alfa:.55*k,plano:ARRIBA});polvo(pie(l),1.6*k,9);CAMARA_PELEA.sacude(.35*k)}
   if(Math.random()<dt*(mobile?12:26)*k){const g=Math.random()*TAU,r=l.radio*1.6+Math.random()*3,x=l.p.x+Math.sin(g)*r,z=l.p.z+Math.cos(g)*r;suelta('piedra',V.de(x,terreno.altura(x,z)+.04,z),.02+.035*Math.random(),0x8d7a61,0x8d7a61,{v:V.de(Math.sin(g)*.6,1+k,Math.cos(g)*.6),vida:.9,cae:1.6,frena:1,gira:6,suma:0})}}
  llega=llega.filter(q=>q.t<INTENSIDAD.D.presencia.dura)
 }
 return {pasa,conecta(b){const P=INTENSIDAD.D.presencia;llega=P.activa?b.luchadores.map(l=>({l,k:b.presencia(l),t:-P.espera})).filter(q=>q.k>=P.desde):[];b.avisos.oye('*',(q,d)=>{const f=HAZ[q];if(!f)return;const x=DE[q]?.(d);I=x?.[0]?.at?INTENSIDAD.de(...x):INTENSIDAD.neutra;try{f(d)}finally{I=INTENSIDAD.neutra}})},HAZ}
})();

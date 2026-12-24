// Qué se ve, se oye y se nota de cada cosa que avisa el núcleo. Una línea por aviso: aquí no se decide nada de la pelea.
const REACCIONES=(()=>{
 const V=COMBATE.V,{suelta,echa,CALMA,az}=EFECTOS,S=SONIDO_PELEA,C=CAMARA_PELEA,ARRIBA=V.de(0,1,0),TAM={leve:.3,media:.5,fuerte:.82},corta=l=>l?clamp(.4+.38*l.alto,.48,1.1):1;   // el golpe de uno pequeño se ve pequeño
 const act=l=>PELEA.actor(l),voz=(l,t,v=.6,p=1)=>{if(Math.random()<p)act(l)?.x.playVoice(t,v)},mia=l=>l===PELEA.yo,vibra=ms=>{if(mobile&&!CALMA)try{navigator.vibrate?.(ms)}catch{}};
 const lado=d=>d?clamp(d.x*Math.cos(camYaw)-d.z*Math.sin(camYaw),-1,1):0,pie=l=>V.de(l.p.x,l.p.y-l.flota+.05,l.p.z);
 const polvo=(p,k,n=6)=>{const q=PELEA.b.entorno.casilla?.(p.x,p.z),moja=q&&(q.honda||q.moja>.4)||terreno.nivel(p.x,p.z)>terreno.altura(p.x,p.z)+.02;if(moja)return echa('Agua',p,ARRIBA,2.4*k,.7*k,.22);for(let i=EFECTOS.cant(n*k);i--;){const a=Math.random()*TAU;suelta('humo',p,.12+.12*k,0xa99a7c,0xa99a7c,{v:V.de(Math.cos(a)*1.9*k,.3+.5*Math.random(),Math.sin(a)*1.9*k),vida:.5+.3*Math.random(),crece:2.4,frena:3,alfa:.42,suma:0})}};
 // Los anillos de golpe miran hacia donde va el golpe, pero nunca se ponen de canto a la cámara: de canto solo se vería una raya
 const deCara=(p,d)=>{const c=V.norm(V.de(cam.position.x-p.x,cam.position.y+bosque.base-p.y,cam.position.z-p.z));if(!d||V.largo(d)<.1)return V.norm(V.suma(c,ARRIBA,.8));const n=V.norm(d);return V.norm(V.suma(c,n,V.punto(c,n)<0?-.8:.8))};
 // La estrella del impacto, como en el anime: una forma dura que dura un instante, chispas en la dirección del golpe y un anillo
 function estalla(p,tipo,clase,dir,ef=1,quien=null){
  const e=COMBATE.elemento(tipo),r=(TAM[clase]||.4)*corta(quien),k=clase==='fuerte'?1.7:clase==='media'?1:.5;suelta('golpe',p,r,e.color,'#ffffff',{vida:.13+.05*k,crece:1.35});suelta('brillo',p,r*1.9,e.color,e.claro,{vida:.1,alfa:.5});echa(tipo,p,dir||ARRIBA,4+2*k,.7*k*(ef>1?1.4:1),(.14+.1*k)*corta(quien));
  if(k>.8)suelta('anillo',p,r*.55,e.claro,'#ffffff',{vida:.2+.07*k,crece:3,alfa:.34,plano:deCara(p,dir)});PELEA.destello(p,e.color,1.6+2.6*k)
 }
 const HAZ={
  movimiento({l,mov}){const a=act(l);if(!a)return;if(mov.forma!=='golpe'&&mov.forma!=='carga'){S.toca('carga',a.centro(),.34,1.25-.25*Math.min(1,mov.potencia/30));if(mov.potencia>20)voz(l,'carga',.7)}},
  fase({l,mov,fase}){const a=act(l);if(!a||fase!=='ejecuta')return;if(mov.forma==='golpe'){S.toca(mov.rango==='fuerte'?'aireGrande':'aire',a.centro(),mov.rango==='leve'?.38:.6,l.anatomia.pesado?.7:1);voz(l,mov.rango==='leve'?'hm':'hah',.55,mov.rango==='leve'?.35:.85)}
   else if(mov.forma==='carga'){S.toca('aireGrande',a.centro(),.8);a.lanzaCopias(4,COMBATE.elemento(mov.tipo==='propio'?l.perfil.golpe:mov.tipo).color,.26);polvo(pie(l),1.1);voz(l,'ha',.6)}else voz(l,mov.potencia>20?'grito':'ha',.7,.9)},
  ataque({ataque:o}){const p=o.p||o.o;if(o.trozo)return;if(o.forma==='proyectil'){S.elemento(o.tipo,p,.62,1);echa(o.tipo,p,V.norm(o.v||V.de()),2.5,.6,.16);if(o.fuerza>9)C.sacude(.1)}else if(o.forma==='flujo'){S.elemento(o.tipo,p,o.potencia>25?1:.75,o.potencia>25?.75:1);C.sacude(o.potencia>25?.35:.12);if(o.potencia>25)C.golpea(.5)}else if(o.forma==='onda'){S.toca('tierra',p,1);C.sacude(.4);polvo(p,2);vibra(60)}else if(o.forma==='barrera')S.toca('barrera',p,.6);else if(o.forma==='campo')S.toca('astral',p,.8,.75)},
  impacto({l,de,h,daño,ef,clase,contra}){
   const a=act(l);if(!a)return;const p=h.punto||a.centro(),r=h.continuo?'leve':clase>=3?'fuerte':clase===2?'media':h.mov?.rango==='leve'?'leve':'media',d=h.dir||V.de();
   if(h.continuo){echa(h.tipo,p,V.esc(d,-1),2.6,.5,.16);if(Math.random()<.3)S.toca('leve',p,.25,1.3)}
   else{estalla(p,h.tipo,r,d,ef,h.cuerpo?de:null);S.toca(r,p,r==='fuerte'?1:.8,l.anatomia.pesado?.8:clamp(1.25-l.masa/300,.8,1.2));if((h.fisico??0)<.5)S.elemento(h.tipo,p,.5);a.E.aplasta=r==='fuerte'?.16:.08;C.sacude(r==='fuerte'?.38:r==='media'?.17:.06);if(r==='fuerte')C.golpea(contra?.95:.65,lado(d))}
   voz(l,'dolor',.75,r==='fuerte'?1:h.continuo?.1:.5);if(mia(l))vibra(r==='fuerte'?70:r==='media'?35:14);PELEA.anima(.16)
  },
  guardia({l,h}){const a=act(l),p=h?.punto||a.centro();a.E.tocado=1;S.toca('guardia',p,.7);suelta('anillo',p,.3,'#bfe0ff','#ffffff',{vida:.2,crece:1.8,alfa:.8,plano:h?.dir});echa(h?.tipo||'Normal',p,V.esc(h?.dir||V.de(),-1),3,.45,.14);C.sacude(.1)},
  guardiaPerfecta({l,h}){const a=act(l),p=h?.punto||a.centro();S.toca('guardiaPerfecta',p,1);estalla(p,'Normal','media',h?.dir);suelta('anillo',p,.5,'#bfe0ff','#ffffff',{vida:.4,crece:4,plano:h?.dir});C.golpea(.7);voz(l,'hah',.7);if(mia(l))vibra([18,24,18])},
  guardiaRota({l}){const a=act(l),p=a.centro();S.toca('rota',p,1);echa('Hielo',p,ARRIBA,3,.8,.2);C.sacude(.35);C.golpea(.5);if(mia(l))vibra(90)},
  equilibrio({l}){const a=act(l);S.toca('rota',a.centro(),.7,.8);suelta('anillo',a.centro(),.5,'#ffd58a','#ffffff',{vida:.4,crece:3,plano:ARRIBA})},
  esquiva({l}){const a=act(l);S.toca('esquiva',a.centro(),.5);a.lanzaCopias(2,'#8fa6d8',.16);if(l.suelo)polvo(pie(l),.7,4)},
  esquivaPerfecta({l}){const a=act(l);S.toca('perfecta',a.centro(),.8);a.lanzaCopias(5,'#a9c6ff',.4);suelta('anillo',a.centro(),.5,'#a9c6ff','#ffffff',{vida:.4,crece:4,alfa:.8,plano:ARRIBA});C.golpea(.45);if(mia(l))vibra(20)},
  cruce({p,fuerza}){estalla(p,'Normal','fuerte');suelta('anillo',p,.6,'#fff2c8','#ffffff',{vida:.4,crece:5,plano:ARRIBA});S.toca('fuerte',p,1,.9);S.toca('choque',p,.7);C.sacude(.4);C.golpea(.9)},
  'corta-proyectil'({ataque:o}){estalla(o.p,o.tipo,'media');S.toca('choque',o.p,.6,1.3)},
  choque({p,energia,tipos,resultado}){const k=clamp(energia/9,.25,1.6);for(const t of new Set(tipos))echa(t,p,ARRIBA,3+2*k,.7*k,.2);suelta('anillo',p,.4+.3*k,COMBATE.elemento(tipos[0]).color,'#ffffff',{vida:.35,crece:3.5,plano:V.de(az(),1,az())});suelta('brillo',p,1+k,COMBATE.elemento(tipos[1]).color,'#ffffff',{vida:.16});S.toca('choque',p,.5+.4*k);C.sacude(.14*k);PELEA.destello(p,COMBATE.elemento(tipos[0]).claro,2+2*k)},
  desvio({ataque:o,por}){if(!por)return;S.toca('luz',o.p,.6,1.3);suelta('onda',o.p,.45,'#ffd0f0','#ffffff',{vida:.3,crece:2})},
  explosion({p,fuerza,r,tipos}){const k=clamp(fuerza/10,.4,2);S.toca('explosion',p,.6+.3*k,1.15-.2*k);C.sacude(.3*k);C.golpea(.4*k);for(const t of new Set(tipos||['Normal']))echa(t,p,ARRIBA,5+2*k,1.5*k,.35*r);suelta('brillo',p,r*1.7,'#ffd9a0','#ffffff',{vida:.14,alfa:.5});suelta('golpe',p,r*.9,'#ffb25e','#ffffff',{vida:.2,crece:1.6});suelta('anillo',p,r*.6,'#fff0d0','#ffffff',{vida:.45,crece:3.6,plano:ARRIBA});for(let i=EFECTOS.cant(7*k);i--;)suelta('humo',V.de(p.x+az()*r,p.y+az()*r,p.z+az()*r),r*.5,0x6d6258,0x6d6258,{v:V.de(az()*4,1+Math.random()*2,az()*4),vida:.9+.6*Math.random(),crece:2,frena:2.4,alfa:.5,suma:0});PELEA.destello(p,'#ffc070',5*k);if(k>.8)vibra(60);PELEA.anima(.2)},
  forcejeo({f}){S.toca('choque',f.p,1,.7);C.golpea(.6);PELEA.anima(.5);if(mia(f.x.de)||mia(f.y.de))vibra([30,30,30,30,30])},
  forcejeoFin({f,p}){S.toca('explosion',p||f.p,1,.85);C.sacude(.5);C.golpea(1)},
  barreraToca({ataque:o,p,fuerza}){const c=act(o.de)?.centro()||o.p,d=V.norm(V.resta(p,c));o.toque={...d,t:0};S.toca('guardia',p,.6,1.3);suelta('anillo',p,.25,'#9fdcff','#ffffff',{vida:.25,crece:2.4,plano:d});if(fuerza>8)C.sacude(.15)},
  barreraRota({l}){const a=act(l);S.toca('rota',a.centro(),1,1.2);for(let i=0;i<14;i++)suelta('cristal',V.suma(a.centro(),V.de(az()*2,az()*2,az()*2),.9),.12,'#9fdcff','#ffffff',{v:V.de(az()*7,az()*5+1,az()*7),cae:8,vida:.7,gira:az()*14,suma:.4})},
  ilusiones({l}){const a=act(l);S.toca('mente',a.centro(),.6,1.4);for(let i=0;i<7;i++)suelta('humo',V.suma(a.centro(),V.de(az()*2,az(),az()*2),l.alto*.4),l.alto*.4,0xe8edff,0xffffff,{v:V.de(az()*4,az()+.3,az()*4),vida:.45,crece:1.9,alfa:.55,suma:.2});suelta('anillo',a.centro(),l.alto*.6,'#dfe8ff','#ffffff',{vida:.4,crece:5,alfa:.6,plano:ARRIBA})},
  ilusionFin({s}){const p=V.de(s.p.x,s.p.y+s.de.alto*.45,s.p.z);S.toca('esquiva',p,.4,1.3);for(let i=0;i<4;i++)suelta('humo',p,s.de.alto*.3,0xe8edff,0xffffff,{v:V.de(az()*2,az()+.4,az()*2),vida:.45,crece:1.9,alfa:.5,suma:.2})},
  levantaObjeto({objeto:o}){S.toca('mente',o.p,.7,.8);polvo(o.p,.8)},
  objetoToca({objeto:o}){o.toca=.22;S.toca('roca',o.p,.4,1.4)},
  objetoRompe({objeto:o,dir}){const p=V.de(o.p.x,o.p.y+o.alto*.45,o.p.z);S.toca(o.arde&&o.tipo==='arbusto'?'hoja':'roca',p,.95,clamp(1.3-o.masa/400,.7,1.3));echa(o.tipo==='arbusto'?'Planta':'Tierra',p,V.suma(dir||ARRIBA,ARRIBA,.6),4,1.8,o.r*.6);if(o.masa>60)C.sacude(.22)},
  golpeSuelo({p,fuerza}){S.toca('suelo',p,.5+fuerza*.03);polvo(p,clamp(fuerza/7,.5,1.8));C.sacude(clamp(fuerza*.03,.08,.4))},
  chocaEscenario({ataque:o,p}){echa(o.tipo,p,V.norm(V.suma(V.esc(o.v||V.de(),-1),ARRIBA,3)),3,.8,.2);if(o.fuerza>4)polvo(p,.8);S.elemento(o.tipo,p,.4,1.2)},
  chocaMuro({l,p}){S.toca('suelo',p,.8);polvo(p,1.2);C.sacude(.2);act(l).E.aplasta=.14},
  pared({l,v}){const p=act(l).centro();S.toca('fuerte',p,.9,.75);S.toca('roca',p,.6);polvo(p,1.8);C.sacude(clamp(v*.05,.15,.5));C.golpea(.6);voz(l,'dolor',.8)},
  cae({l,v}){const a=act(l);if(!a)return;a.E.cayo=v;if(v>2.4){a.E.aplasta=clamp(v*.018,.03,.17);S.toca('suelo',pie(l),clamp(v*.05,.12,.8)*clamp(l.masa/45,.35,1.6),l.anatomia.pesado?.65:1);polvo(pie(l),clamp(v/7,.4,1.8)*clamp(l.masa/45,.5,1.6));if(l.pose==='volando'||l.anatomia.pesado)C.sacude(.2)}},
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
 return {conecta(b){b.avisos.oye('*',(q,d)=>HAZ[q]?.(d))},HAZ}
})();

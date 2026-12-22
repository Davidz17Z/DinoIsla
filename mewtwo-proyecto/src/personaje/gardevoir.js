// Gardevoir: usa el personaje genérico por piezas (generico.js) con poses propias. No siente la gravedad: flota a un palmo del suelo.
// pose(m, c, v) cambia las metas de cada pieza: m.Pieza=[x, y, z] en radianes; v: tiempos del ataque; m.giro: vuelta entera del cuerpo;
// m.apertura: cuánto se abre el vestido.
registraPersonaje('gardevoir',(ficha,opc={})=>{
 let calma=0;
 const yo=personajeGenerico(ficha,{...opc,pose(m,c,v,dt){
  const a=c.accion,p=a?.p||0,id=a?.id||'',lados=[['D',-1],['I',1]];   // s=-1: su derecha
  const pon=(n,x,y,z,k)=>{const d=m[n];if(d&&k>0){d[0]=lerp(d[0],x,k);d[1]=lerp(d[1],y,k);d[2]=lerp(d[2],z,k)}};
  // Al avanzar se inclina y deja los brazos atrás; quieta, los mueve despacio.
  m.Cuerpo[0]+=.2*c.correr;m.Cabeza[0]-=.16*c.correr;
  for(const [l,s] of lados){
   const onda=Math.sin(c.tiempo*1.3+s*.9);
   if(v.con!=='Brazo'+l){m['Brazo'+l][0]+=.55*c.correr+.05*onda;m['Brazo'+l][2]+=s*(.1+.16*c.correr);m['Antebrazo'+l][0]=-.18-.07*onda-.25*c.correr;m['Antebrazo'+l][2]=s*.12}
   m['Pierna'+l][0]+=(l==='D'?.1:-.12)+.28*c.correr
  }
  // Manos juntas ante el pecho: al recargar energía y, a ratos, cuando lleva un momento quieta.
  calma=a||c.correr>.08||c.aturdido>.05||c.carga>.05?0:calma+dt;
  const reza=Math.max(c.carga,calma>4?pulse((calma-4)%11,0,1.1,3.6,4.9):0);
  for(const [l,s] of lados){pon('Brazo'+l,-.32,0,s*-.08,reza);pon('Antebrazo'+l,-2.45,0,s*-.66,reza)}
  m.Cabeza[0]+=.2*reza;m.Cabeza[1]*=1-reza;
  if(id==='orb'||id==='ray'){   // las dos manos al frente
   const k=v.sube,alza=-1.32-.7*c.inclinacion;
   for(const [l,s] of lados){pon('Brazo'+l,alza,0,s*-.12,k);pon('Antebrazo'+l,id==='orb'?-.42:-.1,0,s*-.3,k)}
  }else if(id==='wave'){        // abre los brazos y arquea el cuerpo
   const junta=pulse(p,0,.18,.26,v.h),abre=pulse(p,v.h*.7,v.h,.78,1);
   for(const [l,s] of lados){pon('Brazo'+l,-.4,0,s*-.05,junta);pon('Antebrazo'+l,-2.2,0,s*-.6,junta);pon('Brazo'+l,-.25,0,s*1.5,abre);pon('Antebrazo'+l,-.15,0,s*.25,abre)}
   m.Cuerpo[0]+=.16*junta-.24*abre;m.Cabeza[0]+=.2*junta-.25*abre;m.apertura=.55*abre
  }else if(id==='tail'){        // una vuelta entera con los brazos abiertos
   const k=pulse(p,0,.2,.76,1),g=ramp(p,.05,.8);
   for(const [l,s] of lados){pon('Brazo'+l,-.1,0,s*1.32,k);pon('Antebrazo'+l,-.05,0,s*.12,k)}
   pon('Cuerpo',.08+.3*c.bajo*v.golpe,0,0,k);m.giro=2*PI*g;m.apertura=.6*pulse(p,.12,.5,.7,1)
  }else if(id==='kick')m.apertura=.18*v.golpe;
  else if(id==='dash'){
   const k=pulse(p,0,.18,.6,1);
   for(const [l,s] of lados){pon('Brazo'+l,-.55,0,s*-.3,k);pon('Antebrazo'+l,-1.5,0,s*-.7,k)}
  }
 }});
 // Voz suave, de dos notas con eco
 yo.playVoice=(tipo,vol=.5)=>{
  if(!audio||muted||!master||(tipo==='hm'||tipo==='dolor')&&Math.random()<.45)return;
  const [f,g,d]={saludo:[660,990,.34],grito:[784,1175,.42],hah:[698,880,.24],ha:[740,830,.15],hm:[587,622,.13],dolor:[620,430,.2],carga:[523,784,.6]}[tipo]||[660,880,.2];
  tone(f,g,d,.13*vol);tone(f*2.005,g*2.005,d*.8,.035*vol,'triangle');tone(g,g*1.12,d*1.5,.07*vol,'sine',d*.75);tone(g*1.5,g*1.5,d*1.6,.03*vol,'sine',d*1.05)
 };
 const avisa=yo.avisa;yo.avisa=(evento,d)=>evento==='cargaInicio'?yo.playVoice('carga',.4):avisa(evento,d);
 return yo
},{clase:'tema-ficha',
 insignia:'<path d="M32 8C17 8 9 19 10 33c1 10 6 16 11 18l2-11 9 14 6-15 5 12c6-3 10-9 11-18C55 19 47 8 32 8Z" fill="#98d692"/><path d="M43 27l17-9-7 11 8 1-9 5 5 5-12 1Z" fill="#fff"/><path d="M38 30q5-4 8 1-1 7-5 7t-3-8Z" fill="#e0394f"/><path d="M31 9q-3 20 1 38M20 14q-5 12-4 24" fill="none" stroke="#4b9458" stroke-width="2"/>'});

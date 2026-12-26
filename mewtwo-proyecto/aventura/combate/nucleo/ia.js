// Cómo piensa un rival (AIPerception, AIDecision, AIPersonality). Tres capas:
//  1. Percibe: solo ve lo que se vería desde fuera (posturas, movimiento, ataques en el aire), con retraso, con error y con lo que tapen la niebla y las rocas.
//     Nunca mira las teclas ni la «orden» del jugador, ni sus recargas.
//  2. Reflejos: ante algo que le viene encima elige apartarse, saltar, cubrirse, chocar un ataque contra otro o aguantarlo.
//  3. Plan: una estrategia que dura unos segundos y, dentro de ella, acciones con una nota cada una. La personalidad cambia las notas; el nivel, lo fino que ve y elige.
// Al final solo rellena su «orden», igual que hacen los mandos. Números: datos/ia.json. Lo que decide queda en mente.registro (se ve en el laboratorio).
(()=>{
 const {DATOS,REGLAS,V,PASO,lim,mez,ang,centro,eficacia,afinidad,claseDe,stats}=COMBATE,MOVS=DATOS.movimientos,CADA=2;
 // Lo que cualquiera ve de la pelea. Se guarda un segundo de historia: cada mente lee el cuadro de hace «reaccion» segundos
 COMBATE.retrata=b=>{
  const f={t:b.t,cuerpos:[]};
  for(const l of b.luchadores){
   if(l.ko)continue;const a=l.accion,de={de:l,pose:l.pose,suelo:l.suelo,guardia:!!l.guardia,esquiva:!!l.esquiva,respira:l.respirando>.4,cansado:l.cansado,vida:l.rec.vida/l.max.vida,cara:l.cara,
    accion:a?{id:a.id,mov:a.mov,tipo:a.tipo,fase:a.fase,t:a.t,dura:a.dura,carga:a.carga}:null};
   f.cuerpos.push({...de,marca:l.marca,p:centro(l),pies:l.p.y,v:V.copia(l.v)});
   for(const s of b.ilusiones)if(s.de===l)f.cuerpos.push({...de,marca:s.id,cara:s.cara,p:V.de(s.p.x,s.p.y+l.pecho,s.p.z),pies:s.p.y,v:V.copia(s.v)})
  }
  b.historia.push(f);if(b.historia.length>40)b.historia.shift()
 };
 COMBATE.creaMente=(b,l,{nivel='normal',personalidad}={})=>{
  const N={...(DATOS.ia.niveles[nivel]||DATOS.ia.niveles.normal)},P={ataca:1,presiona:1,distancia:1,defiende:1,estudia:1,riesgo:1,finta:1,entorno:1,respira:1,azar:1,centro:1,aliados:1,potentes:1,...DATOS.ia.personalidades[personalidad||l.personalidad]};
  const az=COMBATE.creaAzar(Math.floor(b.azar()*4294967295)),A=l.anatomia,E=b.entorno,registro=[];
  const M={nivel,personalidad:personalidad||l.personalidad,N,P,registro,estrategia:'estudia',tEstrategia:1.2,plan:null,tPlan:.3+az()*.4,rival:null,respuesta:null,vistos:new Map(),amenazas:[],toco:-9,paso:Math.floor(az()*3),
   mem:{ataques:{},defensa:{},rival:{cuerpo:0,lejos:0,guardia:0,esquiva:0,n:0}},error:V.de(),tError:0,creo:null,tCreo:0,giro:az.signo(),dir:V.de(),visto:0};
  // Cuánto prefiere estar lejos: según lo que sabe hacer
  const lejos=l.movs.filter(m=>['proyectil','flujo','agarre'].includes(MOVS[m]?.forma)).length/Math.max(1,l.movs.length),alcanceCuerpo=l.radio+1.1*l.alto/(A.pesado?3.7:l.alto>1.2?1.85:.72)*(A.pesado?1.9:l.alto>1.2?1.1:.7),comodo=mez(2.4+l.radio,7.5,lejos)*mez(.8,1.2,lim(P.distancia-.5));
  const apunta=(que,nota,extra='')=>{registro.push({t:+b.t.toFixed(2),que,nota:+nota.toFixed(2),extra});if(registro.length>40)registro.shift();b.avisos.di('decide',{l,que,nota,extra})};
  const dado=(o,k)=>{const q=o[k]||={n:0,ok:0};return q},tasa=(o,k,base=.5)=>{const q=o[k];return q?mez(base,(q.ok+base*2)/(q.n+2),N.memoria):base};
  // ---- 1. percibir ----
  function percibe(){
   const h=b.historia;let f=h[0];for(let i=h.length-1;i>=0;i--)if(h[i].t<=b.t-N.reaccion){f=h[i];break}if(!f)return;
   const yo=centro(l),grupos=new Map();for(const c of f.cuerpos)if(c.de.equipo!==l.equipo&&!c.de.ko)(grupos.get(c.de)||grupos.set(c.de,[]).get(c.de)).push(c);
   if((M.tError-=PASO*CADA)<=0){M.tError=.45+az()*.5;M.error=V.de(az.campana(),az.campana()*.35,az.campana())}
   let mejor=null,nota=-1e9;
   for(const [de,cs] of grupos){
    let c=cs[0];
    if(cs.length>1){   // Doble Equipo: no sabe cuál es. Se fija en de cuál salen los ataques y, a veces, nota que una imagen tiembla
     const marcas=cs.map(x=>x.marca);if((M.tCreo-=PASO*CADA)<=0||!marcas.includes(M.creo)){M.tCreo=1.8+az()*1.6;M.creo=marcas[Math.floor(az()*marcas.length)];if(az()<N.lee*.12)M.creo=de.marca}
     for(const o of b.ataques)if(o.de===de&&o.salida&&o.t>N.reaccion&&!M.vistos.has('s'+o.id)){M.vistos.set('s'+o.id,true);if(az()>N.lee*.45)continue;const q=cs.reduce((m,x)=>V.dist(x.p,o.salida)<V.dist(m.p,o.salida)?x:m,cs[0]);M.creo=q.marca;M.tCreo=1.6}
     c=cs.find(x=>x.marca===M.creo)||cs[0]
    }
    const d=V.dist(c.p,yo),ve=E.ve(yo,c.p),q=-d*.12-c.vida*1.2+(M.rival?.de===de?1.1:0)+(ve>.3?1:0)+(P.aliados>1&&c.accion&&b.luchadores.some(x=>x!==l&&x.equipo===l.equipo&&!x.ko&&V.dist(centro(x),c.p)<4)?P.aliados:0);
    if(q>nota){nota=q;mejor={c,ve,de,d}}
   }
   if(!mejor){M.rival=null;return}
   const {c,ve,de}=mejor,k=N.yerro*(.5+mejor.d*.07)*(1+(1-ve));
   if(ve>.25||!M.rival||M.rival.de!==de){const p=V.suma(c.p,V.suma(V.esc(c.v,N.reaccion*N.lee*.9),M.error,k));M.rival={...c,p,ve,visto:b.t,d:V.plano(p,l.p),lado:p};M.visto=0}
   else{M.visto+=PASO*CADA;Object.assign(M.rival,{ve,accion:null,p:V.suma(M.rival.p,M.rival.v,PASO*CADA*.6),v:V.esc(M.rival.v,.97)});M.rival.d=V.plano(M.rival.p,l.p)}
   const r=M.rival,m=M.mem.rival;m.n+=PASO*CADA;if(r.guardia)m.guardia+=PASO*CADA;if(r.accion&&r.accion.id!==M.ultimaAccion){M.ultimaAccion=r.accion.id;['golpe','carga'].includes(r.accion.mov.forma)?m.cuerpo++:m.lejos++}if(r.esquiva&&!M.vioEsquiva)m.esquiva++;M.vioEsquiva=r.esquiva;
   // Reconoce lo que prepara, o no
   if(r.accion&&!M.vistos.has(r.accion.id)){M.vistos.set(r.accion.id,az()<N.lee);if(M.vistos.size>60)M.vistos.delete(M.vistos.keys().next().value)}
  }
  // ---- lo que le viene encima: {id, que, t, fuerza, dir, mov} ----
  function mide(){
   const L=[],yo=centro(l),reac=N.reaccion;
   for(const o of b.ataques){
    if(o.fin||o.equipo===l.equipo||o.forma!=='campo'&&o.t-(o.cambio>0?o.cambio-(o.nace||0):0)<reac*.75)continue;
    if(o.forma==='proyectil'){const rel=V.resta(yo,o.p),vr=V.resta(o.v,V.esc(l.v,.6)),v2=V.punto(vr,vr),t=V.punto(rel,vr)/v2;if(t<0||t>1.1)continue;const d=V.dist(V.esc(vr,t),rel);if(d<o.r+l.radio+.35)L.push({id:o.id,que:'proyectil',t,fuerza:o.fuerza,dir:V.norm(o.v),mov:o.mov,o})}
    else if(o.forma==='flujo'&&o.sale&&!o.lucha){const s=V.resta(yo,o.o),k=V.punto(s,o.d);if(k<0)continue;const d=V.dist(V.esc(o.d,k),s);if(d<l.radio+.9)L.push({id:o.id,que:'flujo',t:Math.max(0,(k-o.largo)/o.mov.velocidad),fuerza:o.potencia,dir:o.d,mov:o.mov,o})}
    else if(o.forma==='onda'){const d=V.plano(o.p,l.p)-o.radio;if(d>-.2&&d<o.mov.alcance)L.push({id:o.id,que:'onda',t:Math.max(0,d/o.mov.velocidad),fuerza:o.fuerza,dir:V.norm(V.de(l.p.x-o.p.x,0,l.p.z-o.p.z)),mov:o.mov,o})}
    else if(o.forma==='campo'&&V.dist(o.p,yo)<o.r+.4)L.push({id:o.id,que:'campo',t:.4,fuerza:4,dir:V.norm(V.resta(o.p,yo)),mov:o.mov,o})
   }
   const r=M.rival,a=r?.accion;if(a&&a.fase<=2&&M.vistos.get(a.id)){
    const m=a.mov,f=V.norm(V.de(l.p.x-r.p.x,0,l.p.z-r.p.z)),mira=Math.abs(ang(Math.atan2(f.x,f.z),r.cara))<.7,queda=(a.fase<1?m.tiempos[0]-a.t+m.tiempos[1]:a.fase<2?Math.max(0,m.tiempos[1]-a.t):0)-reac;
    if(mira&&m.forma==='golpe'&&r.d<m.alcance*(r.de.alto/(r.de.anatomia.pesado?3.7:r.de.alto>1.2?1.85:.72))+m.avance+l.radio+r.de.radio+.3&&queda>-.12)L.push({id:a.id,que:'golpe',t:Math.max(0,queda),fuerza:m.potencia,dir:f,mov:m});
    if(mira&&m.forma==='carga'&&r.d<m.alcance+1&&(a.fase<2||a.t<.3))L.push({id:a.id,que:'golpe',t:Math.max(0,queda+Math.max(0,r.d-1)/m.velocidad),fuerza:m.potencia,dir:f,mov:m});
    if(m.potencia>=20&&mira&&a.fase<2)L.push({id:a.id+'p',que:'prepara',t:Math.max(.2,queda),fuerza:m.potencia,dir:f,mov:m})
   }
   if(E.rayo&&V.plano(E.rayo.p,l.p)<2.3)L.push({id:'rayo'+Math.round(E.rayo.p.x*9),que:'cielo',t:E.rayo.t,fuerza:12,dir:V.norm(V.resta(E.rayo.p,l.p)),mov:null});
   return L.sort((x,y)=>x.t-y.t)
  }
  // ---- 2. reflejos ----
  const lateral=(dir,bien)=>{const s=V.de(-dir.z,0,dir.x),libre=k=>{let n=0;for(const d of [1,2,3]){const x=l.p.x+s.x*k*d,z=l.p.z+s.z*k*d;if(Math.hypot(x-E.centro.x,z-E.centro.z)>E.radio-.6)n-=2;if(E.contactos(V.de(x,l.p.y+.05,z),l.radio,l.alto).length)n-=1;if(E.peligro(x,z))n-=1.2}return n+az()*.8};const k=bien||(libre(1)>=libre(-1)?1:-1);return V.esc(s,k)};
  function reflejo(){
   const T=M.amenazas[0];if(M.respuesta){const q=M.respuesta;if(b.t>q.hasta)M.respuesta=null;else return}
   if(!T||l.pose!=='pie')return;
   for(const T of M.amenazas){
    if(M.decidido?.has(T.id)&&T.que!=='campo')continue;if(T.t>.75&&T.que!=='prepara'&&T.que!=='cielo')continue;
    (M.decidido??=new Set).add(T.id);if(M.decidido.size>50)M.decidido.delete(M.decidido.values().next().value);
    const ocupado=l.accion&&l.accion.fase>=1&&!(l.accion.fase===3&&b.enlaza(l)),firme=l.accion?.mov.firmeza||0;
    const d=lim(N.defiende*mez(1,P.defiende,.6)*(T.fuerza<4?.55:1)*(ocupado?.35:1)*(l.llenan.confusion?.8:1),0,.97);if(az()>d||ocupado&&firme>.5)continue;
    const g=l.rec.aguante,def=M.mem.defensa[T.que]||={},O=[];
    const opc=(que,nota,x={})=>{if(nota>0)O.push({que,nota:nota*(.55+.9*tasa(def,que))*(1+(az()-.5)*2*N.azar*P.azar),...x})};
    const s=lateral(T.dir);
    if(g>16&&!l.agotado&&T.que!=='onda')opc('esquiva',(T.que==='golpe'?.8:1)*(T.mov?.ras?.9:1)*(.6+.4*lim(g/60)),{dir:T.que==='golpe'&&az()<.4?V.esc(T.dir,1):T.que==='campo'?V.esc(T.dir,-1):s,cuando:T.que==='flujo'?1:.05+az()*(.16+.26*(1-N.trucos))});
    if(T.que==='onda'||T.que==='golpe'&&T.mov.forma==='golpe'&&T.mov.anim==='kick'&&T.mov.golpe[0][1]<.2)opc('salta',1.2,{cuando:.2+az()*.06});
    if(['golpe','proyectil','flujo'].includes(T.que)&&g>22&&!T.mov?.ras)opc('guardia',(T.que==='golpe'?1:.7)*lim(g/55)*(T.fuerza>16?.4:1),{cuando:az()<N.trucos*.7?.1:.3});
    if(T.que!=='onda'&&l.movs.includes('proteccion')&&!b.falta(l,'proteccion')&&T.t>.1)opc('escudo',(T.fuerza>9?1.2:.6)*(1-.4*l.desgaste),{cuando:.22});
    if(T.que==='proyectil'||T.que==='prepara'||T.que==='flujo')for(const id of l.movs){const m=MOVS[id];if(b.falta(l,id))continue;const w=m.tiempos[0]+m.tiempos[1],e=COMBATE.elemento(b.tipoDe(l,m)),r=COMBATE.elemento(T.mov.tipo==='propio'?'Normal':T.mov.tipo),af=afinidad(e,r)/Math.max(.2,afinidad(r,e));
      if(m.forma==='agarre'&&T.que==='proyectil'&&T.t>w)opc('choca',1.1*N.lee,{mov:id,cuando:9});else if(m.forma==='flujo'&&(T.que!=='proyectil'||T.t>w*.8)||m.forma==='proyectil'&&T.que==='proyectil'&&T.t>w+.05)opc('choca',.62*Math.sqrt(af)*lim(m.potencia/Math.max(6,T.fuerza),.4,1.3)*P.riesgo*(l.rec.energia/70),{mov:id,cuando:9})}
    if(T.que==='prepara'||T.que==='cielo'||T.que==='campo'){const c=cobertura();opc('aparta',.9,{dir:T.que==='cielo'?V.esc(T.dir,-1):s,cuando:9});if(c&&T.que==='prepara')opc('cubre',1.1*P.entorno,{meta:c,cuando:9});if(T.que==='prepara'&&M.rival&&M.rival.d<4.5)opc('castiga',1.2*P.riesgo,{cuando:9})}
    if(!O.length)continue;O.sort((x,y)=>y.nota-x.nota);const q=O[0];M.respuesta={...q,T,desde:b.t,hasta:b.t+Math.max(.35,T.t+.3+(T.que==='flujo'?.5:0)),hecho:false,vida:l.rec.vida};const z=dado(def,q.que);z.n++;M.juzga={q:z,t:b.t+T.t+.45,vida:l.rec.vida};apunta('responde: '+q.que,q.nota,(T.mov?.nombre||T.que)+' en '+T.t.toFixed(2)+' s');return
   }
  }
  function cumple(o){   // lleva a cabo la respuesta elegida
   const q=M.respuesta,vivo=M.amenazas.find(x=>x.id===q.T.id),t=vivo?vivo.t:q.T.t-(b.t-q.desde);
   switch(q.que){
    case 'esquiva':if(!q.hecho&&t<=q.cuando+PASO*3){o.mx=q.dir.x;o.mz=q.dir.z;o.esquiva=true;q.hecho=true;q.hasta=b.t+.3}else{o.mx=q.dir.x*.8;o.mz=q.dir.z*.8}return true;
    case 'salta':if(!q.hecho&&t<=q.cuando){o.salta=true;q.hecho=true;q.hasta=b.t+.3}return true;
    case 'guardia':o.guardia=t<=q.cuando||q.hecho;if(o.guardia)q.hecho=true;o.mx=o.mz=0;if(vivo)q.hasta=Math.max(q.hasta,b.t+.12);return true;
    case 'escudo':if(!q.hecho&&t<=q.cuando){o.mov='proteccion';q.hecho=true;q.hasta=b.t+.55}if(q.hecho){o.manten=!!vivo||b.t<q.desde+.5}return true;
    case 'choca':if(!q.hecho){o.mov=q.mov;q.hecho=true;q.hasta=b.t+.6;M.plan={que:'choque',mov:q.mov,hasta:b.t+2.4,lanzado:true}}o.apunta=vivo?.o?V.copia(vivo.o.punta||vivo.o.p):o.apunta;o.manten=true;return true;
    case 'aparta':o.mx=q.dir.x;o.mz=q.dir.z;o.corre=true;return true;
    case 'cubre':{const d=V.resta(q.meta,l.p),n=Math.hypot(d.x,d.z);if(n>.3){o.mx=d.x/n;o.mz=d.z/n;o.corre=true}return true}
    case 'castiga':M.respuesta=null;M.plan={que:'cuerpo',mov:'ligero',hasta:b.t+1.4};return false
   }
  }
  function cobertura(){const r=M.rival;if(!r)return null;let mejor=null,n=9;for(const o of E.objetos){if(o.blando||o.vuela||o.alto<l.alto*.55||o.r<.4)continue;const d=V.norm(V.de(o.p.x-r.p.x,0,o.p.z-r.p.z)),q=V.de(o.p.x+d.x*(o.r+l.radio+.35),l.p.y,o.p.z+d.z*(o.r+l.radio+.35)),k=V.plano(q,l.p)+(Math.hypot(q.x-E.centro.x,q.z-E.centro.z)>E.radio-1?9:0);if(k<n&&k<7){n=k;mejor=q}}return mejor}
  // ---- 3. plan ----
  // A quién tiene delante: lo que impone (tamaño, energía, lo que ya le ha dolido) frente a lo que puede él. 1, a la par; más de 1, le supera. Lo ve
  // mejor quien piensa mejor. No le cambia ninguna cuenta, solo lo prudente que se vuelve; y también vale para una leyenda que se topa con otra
  function respeto(){
   const r=M.rival?.de;if(!r?.stats)return 1;if(M.midio!==r){M.midio=r;M.ojo=1+(az()-.5)*(1-N.lee)*.9;M.duele=0}
   const q=stats.poderio(r)/stats.poderio(l)*M.ojo*(1+Math.min(.5,(M.duele||0)*.012))*Math.pow((.4+.6*(M.rival.vida||1))/(.4+.6*l.rec.vida/l.max.vida),.5);return M.respeto=lim(q,.3,3.2)
  }
  function estrategia(){
   const r=M.rival,q=respeto(),miedo=lim(q-1.15,0,1.6),manda=lim(1.05-q,0,.7),v=l.rec.vida/l.max.vida,en=l.rec.energia/l.max.energia,O={
    estudia:.55*P.estudia*(1+.4*miedo-.8*manda)*(b.t<6?1.6:.5)*N.lee,presiona:.8*P.presiona*(1-.45*miedo+.7*manda)*(.4+.6*lim(l.rec.aguante/60))*(1.25-lejos*.6)*(r?.cansado>.4?1.4:1),distancia:.7*P.distancia*(1+.75*miedo-.4*manda)*(.45+lejos)*(M.mem.rival.cuerpo>M.mem.rival.lejos?1.2:.9),
    acecha:.4*P.entorno*N.trucos*(1+1.1*miedo)*(E.objetos.length?1.3:.4)*(1+(E.clima.vista?.5:0)),recupera:P.respira*(1.3*lim(1-en/.4)+lim(1-l.rec.aguante/30)),remata:r&&r.vida<.25?1.3*P.riesgo:0,
    // le supera de largo y ya va mal: deja de dar la cara y busca aire o una roca
    evita:miedo>.35&&v<.55?(.5+miedo)*(2-P.riesgo):0};
   let m='presiona',n=-1;for(const k in O){const q=O[k]*(1+(az()-.5)*N.azar*P.azar)*(k===M.estrategia?1.1:1);if(q>n){n=q;m=k}}if(m!==M.estrategia)apunta('estrategia: '+m,n);M.estrategia=m;M.tEstrategia=2.4+az()*2.6
  }
  function nota(id){   // cuánto conviene un movimiento ahora
   const r=M.rival,q=b.resuelve(l,id),m=MOVS[q];if(!m||b.falta(l,q))return 0;const d=r.d,ef=eficacia(b.tipoDe(l,m),r.de.tipos),en=l.rec.energia,c=m.coste?.energia||0,abierto=r.accion&&r.accion.fase===3||r.respira||['tocado','roto','suelo'].includes(r.pose)||r.accion?.mov.potencia>20,enAire=!r.suelo,ve=r.ve,S=M.estrategia;
   let n=0;const cerca=lim(1-(d-alcanceCuerpo)/(S==='presiona'||S==='remata'?4.6:3));
   switch(m.forma){
    case 'golpe':n=(id==='fuerte'?.75:1.25)*cerca*(id==='fuerte'?(r.guardia?1.7:1)*(abierto?1.3:.75):r.guardia?.55:1)*(S==='presiona'||S==='remata'?1.35:S==='distancia'?.7:1);break;
    case 'carga':n=.8*lim((d-1.2)/1.4)*lim((m.alcance+.8-d)/1.2)*(abierto?1.6:.85)*(r.guardia?.5:1)*(S==='presiona'||S==='remata'?1.4:.9)*ve;break;
    case 'proyectil':n=.9*lim((d-1.6)/2)*lim((m.velocidad*m.vida*.8-d)/3)*ve*(abierto?1.45:1)*(m.potencia>9?.95:1)*(S==='distancia'?1.35:1)*(r.guardia?.7:1)*(m.ras&&enAire?.4:1);break;
    case 'flujo':n=(m.potencia>30?(abierto||r.d>7?.8:.2)*P.potentes*P.riesgo:.95)*lim((d-1.3)/1.8)*lim((m.alcance-d)/1.2+.15)*ve*(abierto?1.5:1)*(S==='distancia'?1.3:1);if(m.tipo==='Eléctrico'){if(E.mojada(r.p.x,r.p.z))n*=1+.55*P.entorno;if(E.mojada(l.p.x,l.p.z)&&d<5)n*=.6}break;
    case 'onda':n=.95*(enAire||r.de.flota&&r.suelo?.25:1)*lim((m.alcance-d)/2.5)*(r.guardia?1.6:1)*(abierto?1.3:1);break;
    case 'agarre':{const o=b.buscaObjeto(l,m);n=(o?.95*P.entorno:.5)*lim((d-1.6)/2)*lim((13-d)/3)*ve;break}
    case 'campo':n=.55*P.entorno*(d>3&&d<m.alcance+1?1:.4)*(M.mem.rival.lejos>M.mem.rival.cuerpo?1.3:.9);break;
    case 'ilusion':n=.75*(b.ilusiones.some(s=>s.de===l)?0:1)*(l.rec.vida/l.max.vida<.6?1.3:.8)*(d>2?1:.7);break;
    case 'barrera':n=.03;break;
    case 'muro':n=.5*P.entorno*(d>4?1:.5)*(M.mem.rival.lejos>M.mem.rival.cuerpo?1.4:.5)*(E.objetos.length>12?.3:1);break
   }
   if(m.forma==='refuerzo'){const k=Object.keys(m.sube)[0],ya=l.etapas[k]||0,vale=k==='atq'||k==='ate'?(l.efectivas[k]>=.8*Math.max(l.efectivas.atq,l.efectivas.ate)?1:.25):.8;return ya>=2?0:.8*vale*(ya?.4:1)*lim((d-2.4)/2)*(r.accion&&r.accion.fase<2?.4:1)*(.6+.4*P.estudia)*(l.rec.vida/l.max.vida>.35?1:.4)*(.5+tasa(M.mem.ataques,q,.5))}
   if(m.clase&&m.potencia)n*=Math.sqrt(l.efectivas[claseDe(m)==='fisico'?'atq':'ate']/Math.max(l.efectivas.atq,l.efectivas.ate));
   if(l.suelo===false&&!l.volando&&['onda','muro'].includes(m.forma))return 0;
   const reserva=en-c<18?.6:1;return n*mez(1,ef===0?.35:ef,.8)*reserva*(m.potencia?P.ataca:1)*(l.ventaja>0||l.contra>0?1.35:1)*(.5+tasa(M.mem.ataques,q,.5))*(l.ultimo?.id===q&&m.forma!=='golpe'?.7:1)
  }
  // Rondar por el aire («ronda» en anatomias.json): se levanta, planea dando vueltas y acaba en picado o posándose. Se ve venir, y al bajar queda a mano
  function ronda(o,r,a){
   const Z=A.ronda;if(!Z||!l.vuela)return false;const alto=l.p.y-l.flota-E.suelo(l.p.x,l.p.z);M.tRonda??=b.t+mez(...Z.cada,az())*.6;let q=M.ronda;
   if(!q){if(b.t<M.tRonda)return false;if(a?.fase===3){M.plan=null;return 'espera'}if(a||!l.suelo||l.pose!=='pie'||l.rec.aguante<45||M.respuesta)return false;q=M.ronda={desde:b.t,hasta:b.t+mez(...Z.dura,az()),pica:az()<Z.pica};M.giro=az.signo();M.plan=null;o.salta=true;apunta('levanta el vuelo',1)}
   if(l.pose!=='pie'||l.suelo&&b.t>q.desde+.9||l.agotado){M.ronda=null;M.tRonda=b.t+mez(...Z.cada,az());return false}
   if(q.baja){o.sube=!!a&&a.fase<2&&a.mov.id===Z.picado&&alto<Z.altura+1.1;o.baja=!a&&b.t>q.baja+.5;return true}
   if(b.t>q.hasta&&!a){q.baja=b.t;if(q.pica&&l.movs.includes(Z.picado)&&!b.falta(l,Z.picado)&&r.d<(MOVS[Z.picado].alcance||9)+1){o.mov=Z.picado;M.usado={id:Z.picado,t:b.t};M.plan=null;apunta('se lanza en picado',1)}return true}
   o.sube=alto<Z.altura;o.baja=false;if(!a||a.mov.forma==='proyectil'){const h=V.norm(V.de(r.p.x-l.p.x,0,r.p.z-l.p.z)),d=rumbo(V.norm(V.suma(V.de(h.z*M.giro,0,-h.x*M.giro),h,lim((r.d-Z.radio)/2.5,-1,1))));o.mx=d.x;o.mz=d.z;o.corre=false}
   return true
  }
  // Se le han metido debajo: ni se queda quieto ni pega a ciegas. O bate las alas para apartarlo o levanta el vuelo, y las dos cosas avisan
  function debajo(o,r,a){
   const Z=A.debajo;if(!Z)return false;M.debajo=V.plano(l.p,r.p)<l.radio+1.35&&r.pies<l.p.y+l.alto*.35&&l.suelo?(M.debajo||0)+PASO:Math.max(0,(M.debajo||0)-PASO*2);
   if(M.debajo<Z.espera*(1.5-.5*N.lee)||a||l.pose!=='pie'||M.respuesta)return false;M.debajo=0;if(A.ronda&&az()<Z.sube&&l.rec.aguante>45&&!M.ronda){M.tRonda=b.t;return false}if(b.falta(l,Z.mov))return false;o.mov=Z.mov;M.usado={id:Z.mov,t:b.t};M.plan=null;apunta('lo aparta',1);return true
  }
  function decide(){
   // tras atacar deja un hueco (más largo cuanto más fácil): así la pelea va por turnos que se entienden, y se puede contestar
   const r=M.rival,calma=b.t<(M.descansa||0)&&!(r&&(r.accion?.fase===3||['roto','suelo'].includes(r.pose))),en=l.rec.energia/l.max.energia,O=[],mete=(que,n,x)=>{if(n>.02)O.push({que,nota:n*(1+(az()-.5)*2*N.azar*P.azar),...x})};
   if(!r)return M.plan={que:'espera',hasta:b.t+.4};
   if(r.ve<.25||M.visto>.5){M.plan={que:'busca',hasta:b.t+.8,meta:V.copia(r.p)};return}
   if(M.contesta>b.t&&r.d<alcanceCuerpo+1.6){M.contesta=0;M.plan={que:'cuerpo',mov:'ligero',hasta:b.t+1.2};apunta('contesta',1);return}if(!calma&&!M.ronda)if(!l.anatomia.pesado||r.d<alcanceCuerpo+3)for(const g of ['ligero','fuerte'])mete('cuerpo',nota(g)*1,{mov:g});if(!calma)for(const id of l.movs)if(!M.ronda||id!==A.ronda.picado)mete('ataque',nota(id)*(M.ronda?1.5:1),{mov:id});
   const S=M.estrategia,d=r.d;mete('acerca',(calma?.2:.55)*lim((d-alcanceCuerpo)/3)*(r.respira||r.accion?.fase===3?1.6:1)*(S==='presiona'||S==='remata'?1.7:S==='distancia'?.3:1)*(A.pesado?1.4:1)*P.presiona);
   if(l.sinGolpe<.6||r.accion&&['golpe','carga'].includes(r.accion.mov.forma))mete('guardia',.62*N.defiende*P.defiende*lim(1-(d-2.2)/2)*lim(l.rec.aguante/45)*(l.sinGolpe<.6?1.3:1));
   mete('aleja',.55*lim((comodo-d)/3)*P.distancia*(S==='evita'?2.4:S==='distancia'||S==='recupera'?1.5:.7));mete('orbita',.36*(S==='estudia'?1.8:1)*P.estudia**.4);
   const seguro=d>5.5||r.ve<.5||r.pose==='suelo';mete('respira',P.respira*(seguro?1:.25)*(1.1*lim(1-en/.42)+.8*lim(1-l.rec.aguante/28))*(r.accion?.4:1));
   if(S==='acecha'||S==='recupera'||S==='evita'){const c=cobertura();if(c)mete('cubre',.75*P.entorno,{meta:c})}
   if(P.centro>1)mete('centro',.2*P.centro*lim((V.plano(l.p,E.centro)-6)/6),{meta:E.centro});
   O.sort((x,y)=>y.nota-x.nota);const q=O[0]||{que:'orbita',nota:0};M.plan={...q,hasta:b.t+(q.que==='cuerpo'?1.5:q.que==='ataque'?.6:q.que==='respira'?1.2:.5+az()*.7)};
   if(q.que==='ataque'){const m=MOVS[q.mov];if(m.tiempos[1]>.2&&az()<N.trucos*P.finta*.16){M.plan.finta=b.t+m.tiempos[0]+.05;apunta('finta con '+m.nombre,q.nota);return}
    if(m.carga)M.plan.carga=d>6&&!r.accion?.4+.6*az():az()<.3?.35:0}
   if(q.que==='orbita'&&az()<.35)M.giro*=-1;if(M.que!==q.que+(q.mov||'')){M.que=q.que+(q.mov||'');apunta(q.que+(q.mov?' ('+(MOVS[b.resuelve(l,q.mov)]?.nombre||q.mov)+')':''),q.nota,O.slice(1,3).map(x=>x.que+(x.mov?' '+x.mov:'')+' '+x.nota.toFixed(2)).join(' · '))}
  }
  // Va hacia una dirección evitando rocas, fuego, corriente y el borde
  function rumbo(quiere,corre){
   let mejor=null,n=-1e9;const r=l.radio;for(let i=0;i<12;i++){const a=i/12*COMBATE.DOS_PI,x=Math.sin(a),z=Math.cos(a);let q=x*quiere.x+z*quiere.z+.12*(x*M.dir.x+z*M.dir.z);for(const k of [.7,1.6]){const px=l.p.x+x*k,pz=l.p.z+z*k;if(E.peligro(px,pz)&&!l.flota)q-=.9;if(Math.hypot(px-E.centro.x,pz-E.centro.z)>E.radio-.5)q-=1.2;for(const c of E.contactos(V.de(px,l.p.y-l.flota+.35,pz),r,l.alto)){q-=c.objeto?.empuja?.15:1.1;break}const s=E.suelo(px,pz,l.p.y+.6)-(l.p.y-l.flota);if(s>k*1.05)q-=1.3;if(!l.nada&&!l.vuela&&E.hondo(px,pz)>l.alto*.7)q-=.8}if(q>n){n=q;mejor=V.de(x,0,z)}}
   M.dir=mejor;return mejor
  }
  function actua(o){
   const r=M.rival,p=M.plan,a=l.accion;if(r&&debajo(o,r,a))return;const vuela=r&&ronda(o,r,a);if(!p||vuela==='espera'||vuela&&!(p.que==='ataque'||p.que==='choque'))return;const hacia=V.norm(V.de(r.p.x-l.p.x,0,r.p.z-l.p.z)),lado=V.de(hacia.z*M.giro,0,-hacia.x*M.giro);let q=null,corre=false;
   switch(p.que){
    case 'cuerpo':if(!a||b.enlaza(l)){
     // a veces entra saltando y pega desde arriba
     if(p.brinca===undefined)p.brinca=l.suelo&&!A.pesado&&!l.vuela&&r.suelo&&az()<(.08+.2*N.trucos)*P.riesgo;if(p.brinca&&l.suelo&&r.d>1.9&&r.d<4.4&&l.rec.aguante>30){p.brinca=false;p.salto=true;o.salta=true;p.hasta=b.t+1.1;o.mx=hacia.x;o.mz=hacia.z;return}
     if(p.salto&&!l.suelo){o.mx=hacia.x;o.mz=hacia.z;if(l.aire>.2&&r.d<alcanceCuerpo+1.6){o.mov=az()<.4?'fuerte':'ligero';M.usado={id:b.resuelve(l,o.mov),t:b.t};p.hasta=b.t+.1;M.tPlan=.05}return}
if(r.d>alcanceCuerpo+.25){q=hacia;corre=r.d>3.2}if(r.d<alcanceCuerpo+(MOVS[b.resuelve(l,p.mov)]?.avance||.6)*.9&&Math.abs(ang(Math.atan2(hacia.x,hacia.z),l.cara))<.9){o.mov=p.mov;p.hecho=true;M.usado={id:b.resuelve(l,p.mov),t:b.t};M.tPlan=.05;p.hasta=b.t+.1}else if(r.d<alcanceCuerpo+1)q=hacia}break;
    case 'ataque':case 'choque':if(!p.lanzado){o.mov=p.mov;p.lanzado=true;p.hasta=b.t+(MOVS[p.mov].maximo||1)+1.4;M.usado={id:p.mov,t:b.t}}
     if(a){const m=a.mov;if(p.finta&&b.t>p.finta){o.cancela=true;M.plan=null;return}if(m.carga)o.manten=a.carga<(p.carga||0)&&r.d>2.4;else if(m.forma==='flujo'){const c=a.chorro,bien=c?.lucha||b.t-M.toco<.55||a.t<.7;o.manten=bien&&l.rec.energia>12&&r.d>1.2}if(m.forma==='proyectil'&&r.d>3)q=lado}else if(b.t-M.usado?.t>.4)M.plan=null;break;
    case 'acerca':q=V.norm(V.suma(hacia,lado,.45));corre=r.d>4;break;
    case 'aleja':q=V.norm(V.suma(V.esc(hacia,-1),lado,.6));corre=r.d<3;break;
    case 'orbita':q=V.norm(V.suma(lado,hacia,lim((r.d-comodo)/4,-.8,.8)));break;
    case 'respira':o.respira=true;break;
    case 'guardia':o.guardia=true;break;
    case 'busca':case 'cubre':case 'centro':{const d=V.resta(p.meta,l.p),n=Math.hypot(d.x,d.z);if(n>.5){q=V.norm(V.de(d.x,0,d.z));corre=n>3}else if(p.que==='cubre')o.respira=l.rec.energia<70;break}
   }
   // «remonta» (anatomias.json): de vez en cuando se levanta un rato y pelea desde ahí, a esa altura
  // Quien vuela no se queda encima de la cabeza del rival: desde ahí ni acierta ni se le ve
   if(l.vuela&&!l.suelo&&!a&&l.p.y-r.pies>r.de.alto*.8&&V.plano(l.p,r.p)<2.6){q=V.norm(V.suma(V.esc(hacia,-1),lado,.7));o.corre=false}
   if(vuela)return;
   if(q&&(!M.tDir||b.t>=M.tDir)){M.tDir=b.t+.07;M.sigue=rumbo(q,corre)}if(q){o.mx=M.sigue.x;o.mz=M.sigue.z;o.corre=corre&&l.rec.aguante>25}
   if(l.vuela&&!vuela){const alto=l.p.y-l.flota-E.suelo(l.p.x,l.p.z);if(l.suelo){if(!a&&r.pies-l.p.y>1.4&&az()<.03)o.salta=true;else if(A.remonta&&!a&&b.t>(M.vuela||0)+5&&l.rec.aguante>60&&az()<.012){o.salta=true;M.vuela=b.t+2.5+3*az()}}else if(A.remonta&&b.t<M.vuela&&l.rec.aguante>25){o.sube=alto<A.remonta;o.baja=false}else{o.sube=r.pies-l.p.y>.6||alto<1&&M.estrategia==='distancia'&&l.rec.aguante>35;o.baja=!o.sube&&(alto>2.2||l.rec.aguante<30)}}
   else if(!l.suelo&&l.saltos===0&&0)o.salta=false
  }
  function pasa(){
   const o=l.orden;Object.assign(o,{mx:0,mz:0,corre:false,sube:false,baja:false,guardia:false,manten:false,respira:false,forzar:false});if(l.ko)return;
   if((M.paso=(M.paso+1)%CADA)===0){percibe();M.amenazas=mide()}
   const r=M.rival;if(!r)return;
   // Apunta adelantándose a donde estará, con el pulso de su nivel
   const a=l.accion,m=a?.mov,vel=m?.velocidad||18,lleva=m&&['proyectil','agarre'].includes(m.forma)?Math.min(.7,r.d/vel)*N.lee:0;o.apunta=V.suma(V.suma(r.p,r.v,lleva),M.error,N.mira*r.d*.8);if(m?.ras||m?.forma==='campo')o.apunta.y=l.p.y+.4;o.objetivo=r.de.id;
   if(M.juzga&&b.t>M.juzga.t){if(l.rec.vida>M.juzga.vida-l.max.vida*.025)M.juzga.q.ok++;M.juzga=null}
   if(M.usado&&b.t-M.usado.t>1.1){const q=dado(M.mem.ataques,M.usado.id);q.n++;if(M.toco>M.usado.t)q.ok++;M.usado=null}
   // Atrapado, tumbado o por el aire: sale en cuanto puede
   if(l.pose==='volando'){if(az()<N.defiende*.05&&l.tVuelo>.45)o.salta=true;else if(l.v.y<0&&l.p.y-E.suelo(l.p.x,l.p.z)<.5&&az()<N.defiende*.2)o.esquiva=true;return}
   if(l.estados.congelacion?.activa||l.estados.sueño?.activa){o.mx=az.signo();return}
   // Lucha de rayos: aprieta a ratos y sabe soltarse
   const f=a?.chorro?.lucha;if(f){const yo=f.x.de===l?0:1,s=yo?1-f.s:f.s,mal=(yo?-1:1)*f.ventaja;o.manten=true;const e=f.esfuerzo[yo];if(M.aprieta?e>.85:e<.35)M.aprieta=!M.aprieta;o.forzar=M.aprieta&&l.rec.energia>14;if(s<.3&&mal<.02||l.rec.energia<8||f.esfuerzo[1-yo]>1.3&&az()<.04){if(az()<N.lee*.12){const q=lateral(hacia2(r));o.mx=q.x;o.mz=q.z;o.manten=false;o.esquiva=true;apunta('deja el choque de rayos',s)}}return}
   reflejo();if(M.respuesta&&cumple(o))return;
   // Rodeado de copias, o tras dar a una que era humo: se queda un momento buscando cuál es
   if(b.t<(M.duda||0)&&!a){const S=b.ilusiones.filter(s=>s.de===r.de),s=S[Math.floor(b.t*3.2)%(S.length||1)];if(s)o.apunta=V.de(s.p.x,s.p.y+s.pecho,s.p.z);return}
   if(l.sinGolpe>1.2&&M.serie?.length){const k=M.serie.slice(0,4).join();M.repite=k===M.antes?(M.repite||0)+1:0;M.antes=k;M.serie=[]}
   if(l.seguidos>(M.repite>1?0:1)&&l.sinGolpe<.15&&!a&&l.pose!=='volando'&&M.vioSeguido!==l.seguidos){M.vioSeguido=l.seguidos;if(az()<N.defiende*P.defiende*(.55+.2*Math.min(3,M.repite||0))&&l.rec.aguante>18){M.contesta=b.t+1.6;M.plan={que:'guardia',hasta:b.t+.55};M.tPlan=.4;apunta('se cubre del encadenado',l.seguidos)}}
   if(E.peligro(l.p.x,l.p.z)&&l.suelo&&!l.flota&&!a){const q=rumbo(V.norm(V.de(l.p.x-r.p.x,0,l.p.z-r.p.z)));o.mx=q.x;o.mz=q.z;o.corre=true;return}
   // Encadena mientras acierte
   if(a&&a.fase===3&&b.enlaza(l)&&b.t-M.toco<.5&&a.mov.forma==='golpe'&&r.d<alcanceCuerpo+1.2&&l.rec.aguante>12&&!M.enlazo){M.enlazo=a.id;if(az()<.55+.35*N.lee){o.mov=az()<.16&&!b.falta(l,l.perfil.fuerte)?'fuerte':'ligero';M.usado={id:b.resuelve(l,o.mov),t:b.t};return}}if(!a)M.enlazo=null;
   if((M.tEstrategia-=PASO)<=0||M.vidaAntes-l.rec.vida>l.max.vida*.14){M.vidaAntes=l.rec.vida;estrategia()}
   M.vidaAntes=Math.max(M.vidaAntes||0,l.rec.vida);
   M.tPlan-=PASO;const libre=!a||a.fase===3&&b.enlaza(l);if(M.tPlan<=0&&libre&&(!M.plan||b.t>=M.plan.hasta||M.plan.que!=='ataque'&&M.plan.que!=='cuerpo'||M.plan.que==='cuerpo'&&r.d>6)){M.tPlan=N.piensa*(.75+az()*.5);decide()}
   if(M.plan&&b.t>M.plan.hasta&&!a)M.plan=null;actua(o)
  }
  const hacia2=r=>V.norm(V.de(l.p.x-r.p.x,0,l.p.z-r.p.z));
  b.avisos.oye('impacto',e=>{if(e.l===l&&e.h?.cuerpo)(M.serie??=[]).push(e.h.mov?.id);if(e.de===l){M.toco=b.t;M.duele=Math.max(0,(M.duele||0)-e.daño/e.l.max.vida*60)}if(e.l===l)M.duele=(M.duele||0)+e.daño/l.max.vida*100;if(e.l===l&&e.de&&b.ilusiones.some(s=>s.de===e.de)&&az()<N.lee*.4){M.creo=e.de.marca;M.tCreo=.8}});
  b.avisos.oye('ilusiones',e=>{if(e.l.equipo===l.equipo)return;M.plan=M.respuesta=null;M.creo=null;M.duda=b.t+.95-.4*N.lee;apunta('no sabe cuál es',1)});b.avisos.oye('ilusionFin',e=>{if(e.por!==l)return;M.creo=null;M.plan=null;M.duda=b.t+.75-.4*N.lee;M.engaños=(M.engaños||0)+1;apunta('era una copia',1)});b.avisos.oye('fin',e=>{if(e.l===l&&N.pausa)M.descansa=b.t+N.pausa*(.7+.6*az())});b.avisos.oye('cargado',e=>{if(e.l===l&&M.plan)M.plan.carga=0});
 N.reaccion/=lim(l.at?.reaccion||1,.7,1.4)*(1/(DATOS.habilidades[l.habilidad]?.reaccion||1));N.lee=Math.min(1,N.lee*(DATOS.habilidades[l.habilidad]?.lee||1));
  return Object.assign(M,{pasa})
 }
})();

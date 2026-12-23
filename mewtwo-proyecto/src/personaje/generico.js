// Personaje genérico: hace jugable a un Pokémon con solo su ficha y un modelo .glb del formato «piezas», sin código propio.
// El modelo lleva una pieza por parte del cuerpo, con estos nombres (solo «Cuerpo» es obligatoria; las demás, si existen, se mueven):
//   Cuerpo, Cabeza, BrazoD, BrazoI, AntebrazoD, AntebrazoI (del codo a la mano), PiernaD, PiernaI, Cola, AlaD, AlaI,
//   Falda (se mueve como tela: tela.js) y Boca (un punto: de ahí salen los especiales).
// D es su derecha e I su izquierda. Mira hacia +Z, con los pies abajo y los brazos caídos. En un cuadrúpedo, los brazos son las patas
// delanteras. Cada pieza gira alrededor de su origen; si el origen está en el centro del mundo, se calcula solo (ejePieza).
// Para darle animaciones propias: registraPersonaje(id, (ficha, opc) => { const p = personajeGenerico(ficha, opc); … return p }).
// Con opc.pose(metas, cuerpo, tiempos, dt) se cambian los giros de cada pieza antes de aplicarlos (ejemplo: gardevoir.js).
const PIEZAS_CUERPO=['Cuerpo','Cabeza','BrazoD','BrazoI','AntebrazoD','AntebrazoI','Falda','PiernaD','PiernaI','Cola','AlaD','AlaI','Boca'];
const limpiaPieza=t=>String(t||'').replace(/\.\d{3,}$/,'').normalize('NFD').replace(/[\u0300-\u036f\s_-]/g,'').toLowerCase();
const modelosPiezas={};
// Lee el .glb una sola vez por archivo. Devuelve {raiz, alto, puntas}: cada pieza es un grupo sin giro, colocado en su eje.
function abrePiezas(modelo){
 const clave=modelo[mobile?'movil':'pc'];if(modelosPiezas[clave])return modelosPiezas[clave];
 const u=archivoDe(modelo),dv=new DataView(u.buffer,u.byteOffset,u.byteLength),fin=20+dv.getUint32(12,true);
 const g=JSON.parse(new TextDecoder().decode(u.subarray(20,fin))),bin=fin+8;
 const lee=i=>{
  const a=g.accessors[i],v=g.bufferViews[a.bufferView],n={SCALAR:1,VEC2:2,VEC3:3,VEC4:4}[a.type],C={5121:Uint8Array,5123:Uint16Array,5125:Uint32Array,5126:Float32Array}[a.componentType],b=C.BYTES_PER_ELEMENT;
  const paso=v.byteStride||n*b,ini=u.byteOffset+bin+(v.byteOffset||0)+(a.byteOffset||0),sale=new C(a.count*n);
  if(paso===n*b)return new C(u.buffer.slice(ini,ini+a.count*n*b));
  for(let k=0;k<a.count;k++)sale.set(new C(u.buffer.slice(ini+k*paso,ini+k*paso+n*b)),k*n);
  return sale
 };
 const mats=(g.materials||[]).map(m=>{
  const p=m.pbrMetallicRoughness||{},c=p.baseColorFactor||[1,1,1,1],mt=new T.MeshStandardMaterial({roughness:p.roughnessFactor??.7,metalness:Math.min(.6,p.metallicFactor??0),side:m.doubleSided?T.DoubleSide:T.FrontSide,transparent:c[3]<1,opacity:c[3]});
  mt.color.setRGB(c[0],c[1],c[2]);if(m.emissiveFactor)mt.emissive.setRGB(...m.emissiveFactor);mt.name=m.name||'';return mt
 });
 const liso=new T.MeshStandardMaterial({color:0xb9b9c4,roughness:.7});
 const nodo=i=>{
  const n=g.nodes[i],o=new T.Group();o.name=n.name||'';
  if(n.matrix)new T.Matrix4().fromArray(n.matrix).decompose(o.position,o.quaternion,o.scale);
  else{if(n.translation)o.position.fromArray(n.translation);if(n.rotation)o.quaternion.fromArray(n.rotation);if(n.scale)o.scale.fromArray(n.scale)}
  if(n.mesh!=null)for(const pr of g.meshes[n.mesh].primitives){
   if((pr.mode??4)!==4)continue;
   const geo=new T.BufferGeometry();geo.setAttribute('position',new T.BufferAttribute(lee(pr.attributes.POSITION),3));
   if(pr.indices!=null)geo.setIndex(new T.BufferAttribute(lee(pr.indices),1));
   if(pr.attributes.NORMAL!=null)geo.setAttribute('normal',new T.BufferAttribute(lee(pr.attributes.NORMAL),3));else geo.computeVertexNormals();
   const m=new T.Mesh(geo,mats[pr.material]||liso);m.castShadow=m.receiveShadow=true;o.add(m)
  }
  for(const h of n.children||[])o.add(nodo(h));
  return o
 };
 const todo=new T.Group();for(const i of g.scenes[g.scene||0].nodes)todo.add(nodo(i));
 todo.updateMatrixWorld(true);
 const halla={};todo.traverse(o=>{const n=PIEZAS_CUERPO.find(x=>limpiaPieza(x)===limpiaPieza(o.name));if(n&&!halla[n])halla[n]=o});
 if(!halla.Cuerpo)throw Error('El modelo no tiene la pieza «Cuerpo»');
 const caja=o=>new T.Box3().setFromObject(o),general=caja(todo),raiz=new T.Group(),grupos={},puntas={};
 // Eje de giro: el origen de la pieza en Blender o, si se quedó en el centro del mundo, el borde que la une al cuerpo.
 const ejes={};for(const [n,o] of Object.entries(halla)){
  const w=o.getWorldPosition(vec()),b=caja(o);
  if(w.length()>1e-3||n==='Boca'||b.isEmpty()){ejes[n]=w;continue}
  const c=b.getCenter(vec()),s=b.getSize(vec());
  if(n==='Cola')c.z=b.max.z;
  else if(n==='Cabeza'||n==='Cuerpo')c.y=n==='Cabeza'?b.min.y:c.y;
  else if(n.startsWith('Ala')||n.startsWith('Brazo')&&s.x>s.y)c.x=c.x<0?b.max.x:b.min.x;
  else c.y=b.max.y;
  ejes[n]=c
 }
 for(const n of PIEZAS_CUERPO)if(halla[n]){
  const suelta=n==='Cuerpo'||n.startsWith('Pierna'),padre=suelta?raiz:n==='Boca'&&grupos.Cabeza||n.startsWith('Antebrazo')&&grupos['Brazo'+n.at(-1)]||grupos.Cuerpo,q=new T.Group();
  q.name='pieza:'+n;q.position.copy(ejes[n]);if(!suelta)q.position.sub(padre.getWorldPosition(vec()));
  padre.add(q);raiz.updateMatrixWorld(true);grupos[n]=q
 }
 for(const n of PIEZAS_CUERPO)if(halla[n])grupos[n].attach(halla[n]);   // attach conserva el sitio de cada pieza
 for(const o of [...todo.children])grupos.Cuerpo.attach(o);              // lo que no tiene nombre conocido va con el cuerpo
 raiz.updateMatrixWorld(true);
 // Punta de cada pieza (mano, pie, morro): el punto que golpea, en las medidas de la propia pieza
 for(const [n,q] of Object.entries(grupos)){
  const b=caja(halla[n]),o=q.getWorldPosition(vec()),p=vec();
  if(b.isEmpty())p.copy(o);
  else if(n==='Cuerpo'||n==='Cabeza'){b.getCenter(p);p.z=b.max.z}
  else{b.getCenter(p);const s=b.getSize(vec()),e=s.y>=s.x&&s.y>=s.z?'y':s.x>=s.z?'x':'z';p[e]=Math.abs(b.min[e]-o[e])>Math.abs(b.max[e]-o[e])?b.min[e]:b.max[e]}
  puntas[n]=p.sub(o)
 }
 if(grupos.Falda)preparaFalda(grupos.Falda);
 for(const q of raiz.children)q.position.y-=general.min.y;   // pies en el suelo
 return modelosPiezas[clave]={raiz,puntas,alto:Math.max(1e-3,general.max.y-general.min.y)}
}
function personajeGenerico(ficha,opc={}){
 const rival=opc.dueño==='rival',modelo=abrePiezas(ficha.modelo),cap=ficha.capacidades;
 const raiz=new T.Group(),cuerpo=modelo.raiz.clone(true),pz={},casa={},escala=ficha.altura/modelo.alto;
 cuerpo.traverse(o=>{if(o.name.startsWith('pieza:')){const n=o.name.slice(6);pz[n]=o;casa[n]=o.position.clone()}});
 raiz.rotation.order='YXZ';cuerpo.scale.setScalar(escala);raiz.add(cuerpo);raiz.visible=false;(rival?scene:player).add(raiz);
 const falda=pz.Falda&&creaFalda(pz.Falda),planeo=(cap.levita||cap.vuela)&&creaPlaneo(ficha.velocidad);
 let malla=null;cuerpo.traverse(o=>{if(o.isMesh&&!malla)malla=o});
 const e=new T.Euler(0,0,0,'YXZ'),q=new T.Quaternion(),frente=vec(0,0,1),ultimo=vec();
 const existe=(...n)=>n.find(x=>pz[x])||'Cuerpo';
 // la mano está al final del antebrazo, si lo tiene
 const punta=n=>{const mano='Antebrazo'+n.at(-1);if(n.startsWith('Brazo')&&pz[mano])n=mano;return pz[n].localToWorld(modelo.puntas[n].clone())};
 // Con qué pega cada golpe; «origen» en el ataque de la ficha (BrazoD, Cabeza…) lo cambia.
 const PARTE={jab:existe('BrazoD','Cabeza'),cross:existe('BrazoI','Cabeza'),upper:existe('Cabeza'),kick:existe('PiernaD','Cabeza'),tail:existe('Cola','BrazoI')};
 const parte=id=>pz[ficha.ataques[id]?.origen]?ficha.ataques[id].origen:PARTE[id];
 const metas={giro:0,apertura:0},gira=(n,x,y,z,k)=>{if(!pz[n])return;const m=metas[n]??=[0,0,0,0];m[0]=x;m[1]=y;m[2]=z;m[3]=k};
 // Voz: el archivo de la ficha («voz») o, si no hay, un grito corto hecho con tonos, más grave cuanto más grande.
 let grito=null,pidiendo=false;
 function playVoice(tipo,vol=.5,salida){
  if(!audio||muted||!master)return;
  if(ficha.voz&&!grito&&!pidiendo){
   pidiendo=true;
   try{audio.decodeAudioData(archivoDe(ficha.voz).buffer,b=>{grito=b},()=>{})?.catch?.(()=>{})}catch{}
  }
  if(tipo==='carga'||(tipo==='hm'||tipo==='dolor')&&Math.random()<.5)return;
  const ritmo={saludo:1,grito:.92,hah:1.06,ha:1.2,hm:1.3,dolor:1.35}[tipo]||1;
  if(grito){const s=audio.createBufferSource(),g=audio.createGain();s.buffer=grito;s.playbackRate.value=ritmo;g.gain.value=vol;s.connect(g);g.connect(salida||master);s.start();return}
  const f=620/Math.sqrt(Math.max(.3,ficha.altura))*ritmo;
  tone(f,f*1.35,.12,.1*vol,'triangle');tone(f*1.3,f*.8,.2,.09*vol,'sawtooth',.1)
 }
 let paso=0;
 function animate(c,dt){
  const a=c.accion,p=a?.p||0,h=a?.hit||.5,id=a?.id||'',k=1-Math.exp(-dt*18),duro=1-Math.exp(-dt*34);
  if(rival){raiz.position.copy(c.pos);raiz.rotation.set(-.3*c.aturdido,c.cara,0)}
  frente.copy(c.adelante);if(c.objetivo)ultimo.copy(c.objetivo);
  const anda=c.correr*(cap.levita?0:1-c.vuelo),s=Math.sin(c.fasePaso)*anda,resp=Math.sin(c.tiempo*2.2);
  const prep=a?pulse(p,0,h*.55,h*.6,h):0,golpe=a?pulse(p,h*.55,h,h+.06,.95):0,sube=a&&a.i>=3?pulse(p,0,h*.8,.8,1):0,impulso=id==='dash'?pulse(p,0,.2,.55,1):0;
  const con=a&&a.i>=0&&a.i<3?parte(id):'',bajo=c.bajo*golpe,saluda=c.saludo;
  // cuerpo: se inclina al correr, se encoge al caer y al cargar, y acompaña el golpe
  const C=pz.Cuerpo,alto=modelo.alto;
  C.position.copy(casa.Cuerpo);C.position.y+=alto*(.012*resp-.03*anda*Math.abs(Math.sin(c.fasePaso))-.07*c.aterrizaje-.05*c.carga-.05*prep);
  C.position.z+=alto*(con==='Cabeza'||con==='Cuerpo'?.16*golpe-.08*prep:.05*golpe);
  const giroCola=con==='Cola'?golpe*PI:0,lado=con.endsWith('I')?1:-1;
  gira('Cuerpo',.12*anda+.3*impulso-.12*prep+(con==='Cabeza'?.38:.14)*golpe+.35*bajo-.1*sube-.2*c.inclinacion*sube-(rival?0:.2*c.aturdido),giroCola+(con.startsWith('Brazo')?lado*(.35*prep-.5*golpe):0),-.1*c.viraje,duro);
  gira('Cabeza',-.08*anda+.05*resp-.2*prep+(con==='Cabeza'?.3*golpe:0)-.25*c.carga-.25*saluda*Math.sin(c.tiempo*9),.25*c.viraje,.12*saluda*Math.sin(c.tiempo*6),k);
  for(const [n,o] of [['BrazoD',1],['BrazoI',-1]]){
   const mio=con===n,fuera=o>0?-1:1;   // hacia fuera del cuerpo
   gira(n,o*.75*s+(mio?.7*prep-1.65*golpe+.5*bajo:0)-(id==='orb'||id==='ray'?1.45*sube:0)-.35*c.carga,0,
    fuera*(.06*resp+.08+.5*c.vuelo*(cap.levita?.3:1)+.6*c.carga+(id==='wave'?1.9*sube:0)+(o>0?2.2*saluda+.3*saluda*Math.sin(c.tiempo*11):0)),mio?duro:k);
   gira('Antebrazo'+n.at(-1),-.12-.5*anda-(mio?1.1*prep:0)-.35*c.carga-(id==='orb'||id==='ray'?.3*sube:0),0,0,mio?duro:k)
  }
  for(const [n,o] of [['PiernaD',-1],['PiernaI',1]])
   gira(n,o*.8*s+(con===n?.6*prep-1.5*golpe+.4*bajo:0)+(cap.levita?.25+.05*resp:.45*c.vuelo),0,0,con===n?duro:k);
  gira('Cola',-.12*c.carga+.15*c.vuelo,.22*Math.sin(c.tiempo*2.6)+.3*s-.35*c.viraje,0,k);
  const aleteo=Math.sin(c.tiempo*(c.vuelo>.2?15:3))*(c.vuelo>.2?.55:.08);
  gira('AlaD',0,0,-aleteo,duro);gira('AlaI',0,0,aleteo,duro);
  if(planeo){   // volando: el cuerpo se tumba y se ladea, la cabeza mira al frente y lo demás llega tarde (planeo.js)
   const g=planeo.paso(c,dt),v=g.crucero,suma=(n,x,y,z)=>{const m=metas[n];if(m){m[0]+=x;m[1]+=y;m[2]+=z}};
   suma('Cuerpo',.8*g.cabeceo,0,g.alabeo);suma('Cabeza',-.6*g.cabeceo,-.3*g.alabeo,-.5*g.alabeo);
   for(const [o,l] of [[-1,'D'],[1,'I']]){
    const onda=Math.sin(g.fase-.9-o*.9);
    suma('Brazo'+l,.55*v+.1*v*onda-.9*g.frente,0,o*(.22*v+.7*Math.max(0,g.alza))+.4*g.lado);
    suma('Pierna'+l,.8*g.cabeceo+v*(.1+.14*onda)-.9*g.frente-.4*Math.max(0,g.alza),0,.5*g.lado)
   }
   suma('Cola',.12*v*Math.sin(g.fase-1.8)-.5*g.cabeceo+.8*g.alza,.25*v*Math.sin(g.fase*.8-2)+1.1*g.estela,0)
  }
  metas.giro=metas.apertura=0;
  opc.pose?.(metas,c,{h,prep,golpe,sube,con},dt);
  if(falda)gira('Falda',-.6*metas.Cuerpo[0],0,0,duro);   // el vestido cuelga aunque el cuerpo se incline
  for(const n in pz){const m=metas[n];if(m)pz[n].quaternion.slerp(q.setFromEuler(e.set(m[0],m[1],m[2])),m[3])}
  // bajo un vestido, las piernas van con la cadera para no asomar por la cintura
  if(falda||planeo&&planeo.crucero>.01)for(const n of ['PiernaD','PiernaI'])pz[n]?.position.copy(casa[n]).sub(casa.Cuerpo).applyQuaternion(C.quaternion).add(C.position);
  cuerpo.rotation.y=metas.giro;
  falda?.mueve(c,dt,metas.apertura,[metas.PiernaD,metas.PiernaI].map(m=>m?Math.max(0,-m[0]):0));
  raiz.updateMatrixWorld(true);
  const n=Math.floor((c.fasePaso+1.07)/PI);
  if(n!==paso&&c.enSuelo&&!cap.levita&&c.correr>.25)opc.alPaso?.(.5+.5*c.correr,n&1);
  paso=n
 }
 const pies=n=>()=>pz[n]?punta(n):raiz.localToWorld(vec(0,.05,0));
 const manos=n=>()=>punta(existe(n,'Cabeza'));
 const yo={
  id:opc.id,raiz,getMesh:()=>malla,piezas:pz,animate,playVoice,
  cadence:pace=>(4.6+1.7*pace)/Math.sqrt(Math.max(.3,ficha.altura/1.2))*ramp(pace,.01,.6),
  attack(ranura,a,decir){const v={upper:['ha',.4,.75],kick:['ha',.42,.7],tail:['hah',.45,.8]}[ranura];if(v)decir?.(...v)},
  avisa(evento,d){if(evento==='suelta')yo.playVoice('grito',.45);else if(evento==='energiaLlena')yo.playVoice('hah',.4)},
  entra(){yo.playVoice('saludo',.5)},
  saludo:{nombre:'Saludo',ayuda:'Saluda mientras estás quieto.',duracion:1.8,espera:1,curva:.5,hace(){yo.playVoice('saludo',.7)},
   icono:'<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><path d="M8 14Q12 20 16 14M8 9v1m8-1v1"/></svg>'},
  getContact(ranura,a){return a&&a.i>=0&&a.i<3?[{punto:punta(parte(ranura)),radio:.06*ficha.altura,parte:parte(ranura)}]:[]},
  getAttachments:()=>({pecho:()=>raiz.localToWorld(vec(0,ficha.cuerpo.pecho,0)),cabeza:()=>punta(existe('Cabeza')),
   manoD:manos('BrazoD'),manoI:manos('BrazoI'),pieD:pies('PiernaD'),pieI:pies('PiernaI'),cola:()=>punta(existe('Cola')),boca:()=>punta(existe('Boca','Cabeza')),
   // los especiales salen de la boca si la tiene, de entre las manos si tiene brazos y, si no, de la cabeza
   disparo:()=>(!pz.Boca&&pz.BrazoD&&pz.BrazoI?punta('BrazoD').lerp(punta('BrazoI'),.5):punta(existe('Boca','Cabeza'))).addScaledVector(frente,.06*ficha.altura)}),
  reset(){for(const [n,o] of Object.entries(pz)){o.quaternion.identity();o.position.copy(casa[n])}cuerpo.rotation.y=0;falda?.reset();planeo&&planeo.reset()},
  dispose(){raiz.removeFromParent();falda?.dispose()}
 };
 return yo
}

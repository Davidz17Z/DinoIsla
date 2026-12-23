// Editor de la base de datos del juego. Abre los HTML del juego, cambia la base de datos que llevan dentro
// (const DATOS=/*DATOS*/{…}/*FIN-DATOS*/) y sus modelos 3D (GLB en base64) y descarga el HTML modificado.
// Todo ocurre en el navegador: no sube nada a ningún sitio.
'use strict';
const $=id=>document.getElementById(id);
const el=(tag,props={},...hijos)=>{const e=Object.assign(document.createElement(tag),props);for(const h of hijos)if(h!=null)e.append(h);return e};

// ---------- dónde está cada cosa dentro del HTML del juego (las mismas marcas que usa herramientas/separar.mjs) ----------
const RE={
 DATOS:/(const DATOS=\/\*DATOS\*\/)([^\n]*?)(\/\*FIN-DATOS\*\/)/,
 RECURSOS:/(const RECURSOS=\/\*RECURSOS\*\/)([^\n]*?)(\/\*FIN-RECURSOS\*\/)/
};
// Los juegos guardados antes tenían cada modelo en un sitio fijo del código: ruta de la ficha → dónde está.
const ANTIGUOS=(datos,movil)=>{
 const P=datos.pokemon,r=m=>typeof m==='string'?m:m?.[movil?'movil':'pc'],F=P.mewtwo?.formas||{},b="(?:Uint8Array\\.from\\(atob\\(|recurso\\()";
 return [
  [r(P.charmander?.modelo),"(const mallaCharmander="+b+"')([A-Za-z0-9+/=]+)('\\))"],
  [r(F.clasico?.modelo),"(const mallaClasica="+b+"')([A-Za-z0-9+/=]+)('\\))"],
  [r(F.blindado?.modelo),"(function originalHero\\(\\)\\{return makeRig\\("+b+"')([A-Za-z0-9+/=]+)('\\))"],
  [F.blindado?.sombreado,"(baked="+b+'")([A-Za-z0-9+/=]+)("\\))'],
  [r(P.regigigas?.modelo),"(const modeloTitan64=')([A-Za-z0-9+/=]+)(';)"]
 ].filter(([k])=>k).map(([k,t])=>[k,RegExp(t)])
};
// La lista de modelos sale de las fichas: cada Pokémon (y cada forma) con «modelo». El formato lo dice la ficha
// (modelo.formato) o la extensión del archivo (.titan); si no, es glTF binario.
function modelos(movil){
 const lista=[],plat=m=>typeof m==='string'?m:m[movil?'movil':'pc'];
 for(const [id,p] of Object.entries(D.pokemon)){
  const casos=p.formas?Object.keys(p.formas).map(f=>[f,mezclaFicha(p,p.formas[f])]):[[null,p]];
  for(const [forma,f] of casos){
   if(!f.modelo)continue;
   const k=plat(f.modelo),formato=f.modelo.formato||(/\.titan$/.test(k)?'titan':'glb');
   lista.push({k,nombre:f.nombreForma||f.nombre||id,poke:id,forma,formato,altura:f.altura,rostro:id==='charmander',ao:f.sombreado||null})
  }
 }
 return lista
}
const mezclaFicha=(a,b)=>{const o={...a};for(const k in b)o[k]=b[k]&&typeof b[k]==='object'&&!Array.isArray(b[k])&&a[k]&&typeof a[k]==='object'?mezclaFicha(a[k],b[k]):b[k];delete o.formas;return o};

// ---------- estado ----------
let D=null;            // base de datos que se está editando
let original=null;     // texto de la base de datos tal como venía (para saber si cambió)
const archivos=[];     // {nombre,texto,movil,nuevo (formato actual),recursos:{ruta:Uint8Array},cambios:{ruta:Uint8Array}}
let pestana='charmander',modeloSel=0,archivoSel=0;

const nota=(t,ms=2600)=>{const n=$('nota');n.textContent=t;n.classList.add('ver');clearTimeout(nota.t);nota.t=setTimeout(()=>n.classList.remove('ver'),ms)};
const deB64=recurso;   // de src/nucleo/recursos.js: también lee los recursos comprimidos
const aB64=u=>{let s='';for(let i=0;i<u.length;i+=32768)s+=String.fromCharCode.apply(null,u.subarray(i,i+32768));return btoa(s)};
const datosTexto=()=>JSON.stringify(D).replace(/</g,'\\u003c');
const descarga=(nombre,datos,tipo)=>{const url=URL.createObjectURL(new Blob([datos],{type:tipo}));const a=el('a',{href:url,download:nombre});document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),4e4)};

// ---------- abrir ----------
$('abrir').onchange=async e=>{
 for(const f of e.target.files){
  try{
   const texto=await f.text(),m=texto.match(RE.DATOS);
   if(/<title>Editor de datos/.test(texto.slice(0,2000)))throw Error('ese archivo es el editor. Elige el del juego (por ejemplo, Juego-PC)');
   if(!m)throw Error('no tiene base de datos (¿es un HTML del juego compilado con la versión nueva?)');
   const datos=JSON.parse(m[2]),recursos={};
   const movil=/const mobile=true,/.test(texto),bloque=texto.match(RE.RECURSOS);
   if(bloque){for(const [k,t] of Object.entries(JSON.parse(bloque[2])))if(k.startsWith('modelos/'))recursos[k]=deB64(t)}
   else for(const [k,re] of ANTIGUOS(datos,movil)){const r=texto.match(re);if(r)recursos[k]=deB64(r[2])}
   const i=archivos.findIndex(a=>a.nombre===f.name);
   const a={nombre:f.name,texto,movil,nuevo:!!bloque,recursos,cambios:{}};
   if(i>=0)archivos[i]=a;else archivos.push(a);
   if(!D){D=datos;original=JSON.stringify(datos)}
   else if(JSON.stringify(datos)!==original)nota('Ojo: '+f.name+' traía otros datos; se usan los del primer archivo abierto y se guardarán en todos.',5000);
  }catch(err){nota('No pude abrir '+f.name+': '+err.message,6000)}
 }
 e.target.value='';
 if(D){$('inicio').hidden=true;$('pestanas').hidden=$('panel').hidden=false;pintaArchivos();pintaPestanas();pinta()}
};

function cambiado(a){return JSON.stringify(D)!==original||Object.keys(a.cambios).length>0}
function pintaArchivos(){
 const box=$('archivos');box.textContent='';
 archivos.forEach((a,i)=>{
  box.append(el('div',{className:'archivo'+(cambiado(a)?' cambiado':'')},
   el('span',{textContent:a.nombre}),el('small',{textContent:a.movil?'móvil':'PC'}),
   el('button',{className:'principal',textContent:'Guardar',title:'Descargar este juego con los cambios',onclick:()=>guarda(a)}),
   el('button',{textContent:'✕',title:'Cerrar',onclick:()=>{archivos.splice(i,1);if(archivoSel>=archivos.length)archivoSel=0;pintaArchivos();if(pestana==='modelos')pinta()}})))
 })
}
function marca(){pintaArchivos()}
function guarda(a){
 const errores=validaDatos(D);
 if(errores.length&&!confirm('La base de datos tiene '+errores.length+' error(es); el juego podría no funcionar:\n\n· '+errores.slice(0,8).join('\n· ')+(errores.length>8?'\n…':'')+'\n\n¿Guardar igualmente?'))return;
 let t=a.texto.replace(RE.DATOS,(m,x,y,z)=>x+datosTexto()+z);
 if(a.nuevo)t=t.replace(RE.RECURSOS,(m,x,y,z)=>{const R=JSON.parse(y);for(const [k,u] of Object.entries(a.cambios))R[k]=aB64(u);return x+JSON.stringify(R)+z});
 else for(const [k,re] of ANTIGUOS(D,a.movil))if(a.cambios[k])t=t.replace(re,(m,x,y,z)=>x+aB64(a.cambios[k])+z);
 descarga(a.nombre,t,'text/html');nota('Descargado '+a.nombre+'. Ábrelo para jugar con tus cambios.')
}

// ---------- pestañas ----------
function pintaPestanas(){
 const nav=$('pestanas');nav.textContent='';
 const lista=[...Object.keys(D.pokemon).map(id=>[id,D.pokemon[id].nombre||id]),...(D.ataques?[['ataques','Ataques']]:[]),['combate','Combate y rival'],['modelos','Modelos 3D'],['json','Todo (JSON)']];
 for(const [id,txt] of lista)nav.append(el('button',{textContent:txt,className:id===pestana?'activa':'',onclick:()=>{pestana=id;pintaPestanas();pinta()}}));
 nav.append(el('button',{textContent:'＋ Pokémon',className:pestana==='nuevo'?'activa':'',onclick:()=>{pestana='nuevo';pintaPestanas();pinta()}}))
}
function pinta(){
 visor.parar();
 const p=$('panel');p.textContent='';
 if(!D.ataques)p.append(el('p',{className:'aviso',id:'juegoAntiguo',textContent:'Este juego es de una versión anterior: no tiene la lista de ataques. Para elegir ataques, abre el juego más reciente (arriba saldrá la pestaña «Ataques»).'}));
 if(D.pokemon[pestana])pintaPokemon(p,pestana);
 else if(pestana==='ataques'&&D.ataques)pintaAtaques(p);
 else if(pestana==='combate')pintaCombate(p);
 else if(pestana==='modelos')pintaModelos(p);
 else if(pestana==='nuevo')pintaNuevo(p);
 else pintaJSON(p)
}

// ---------- formularios (se generan solos a partir de los datos) ----------
const NOMBRES={
 nombre:'Nombre',tipo:'Tipo',altura:'Altura en el juego (m)',velocidad:'Velocidad (m/s)',velocidadAire:'Velocidad volando alto (m/s)',vida:'Vida',energia:'Texto de la barra de energía',
 color:'Color',saludo:'Saludo',modelo:'Modelo 3D',pc:'PC',movil:'Móvil',voz:'Voces',sonidoCarga:'Sonido al cargar energía',sombreado:'Sombreado (oclusión)',
 cuerpo:'Cuerpo (choques y golpes que recibe)',radio:'Radio (m)',alto:'Alto (m)',pecho:'Altura del pecho (m)',
 ia:'Como rival (IA)',distanciaCuerpo:'Distancia para golpear (m)',distanciaLejos:'Distancia para disparar (mín, máx)',
 ataques:'Ataques',formas:'Formas',nombreForma:'Nombre de la forma',etiqueta:'Etiqueta en pantalla',boton:'Texto del botón (móvil)',
 daño:'Daño (jugador)',dañoIA:'Daño (rival)',dañoCarga:'Daño extra con carga completa',dañoCargaIA:'Daño extra con carga (rival)',dps:'Daño por segundo',dpsIA:'Daño por segundo (rival)',
 alcance:'Alcance (m)',radioIA:'Radio (rival, m)',coste:'Coste de energía',recarga:'Recarga (s)',
 movimientos:'Tiempos de las animaciones',duracion:'Duración (s)',golpe:'Momento del impacto (0 a 1)',esquiva:'Esquiva',rival:'Rival',dificultades:'Dificultades',
 reaccion:'Tiempo de reacción (s)',pensar:'Cada cuánto decide (s)',bloqueo:'Probabilidad de bloquear',agresividad:'Agresividad (0 a 1)',error:'Error al apuntar (0 a 1)',
 fuego:'Fuego',llama:'Llama',brasa:'Brasas',efectos:'Efectos y sonidos',sonidos:'Sonidos de combate',mira:'Color de la mira',brilloMira:'Brillo de la mira',alApuntar:'Mira al apuntar',
 golpe:'Impacto físico',destello:'Destello',chispa:'Chispas',estela:'Estela',bordeEstela:'Borde de la estela',esfera:'Proyectil',rayo:'Rayo',onda:'Onda',
 centro:'Centro',borde:'Borde',interior:'Anillo interior',exterior:'Anillo exterior',nucleo:'Núcleo',anillo:'Anillo',halo:'Halo',impacto:'Impacto',particulas:'Partículas',
 carga:'Carga',solar:'Núcleo dorado',salida:'Lanzamiento',ancho:'Ancho (×)',extra:'Radio extra al cargar (m)',base:'Radio base (m)',
 limiteSala:'Límite desde el centro (m)',sombra:'Sombra',pie:'Pie (m)',expansion:'Expansión al subir',inicio:'Inicio del desvanecimiento (m)',fin:'Fin del desvanecimiento (m)',
 aceleracionGiro:'Aceleración del giro (rad/s²)',esquivaVertical:'Puede esquivar en vertical',teletransporte:'Puede teletransportarse',
 capacidades:'Capacidades',levita:'Levita',vuela:'Vuela',salto:'Impulso de salto (m/s)',cola:'Tiene cola',golpesBajos:'Golpes bajos contra objetivos pequeños',
 resisteInterrupciones:'No le cortan los ataques',masa:'Masa (kg)',aceleracion:'Aceleración',frenado:'Frenado',velocidadGiro:'Velocidad de giro (rad/s)',
 retroceso:'Retroceso al recibir golpes (×)',dañoRecibido:'Daño recibido (×)',multiplicadorEspeciales:'Daño de los especiales (×)',
 calado:'Cuánto se hunde al nadar (m; sin esto, no nada)',preparaSalto:'Tiempo cogiendo impulso antes de saltar (s)',velocidadEsquiva:'Velocidad de la esquiva (m/s)',avanceGolpe:'Avance al golpear (puños, patada, cola)',
 tambaleo:'Tambaleo al recibir golpes (×)',distanciaBajo:'Distancia de golpe contra objetivos pequeños (m)',formato:'Formato del modelo',origen:'Sale de (parte del cuerpo)',
 orden:'Orden en los menús',unidadEnergia:'Unidad de la energía',energiaLlena:'Aviso al llenar la energía',camara:'Cámara (si no, según la altura)',vidaContra:'Vida como rival contra… (×)',
 tamaño:'Tamaño de los efectos (×)',fuerza:'Fuerza (×)',volumen:'Volumen',tono:'Tono (mín, máx)',grave:'Golpe grave (×)',tonoAire:'Tono del golpe al aire (rival)',agrieta:'Agrieta las paredes',
 golpesSueltos:'Patada y cola con su propia tecla (K, L)',cuentaCombo:'Muestra el número del combo',ventanaCombo:'Tiempo para seguir el combo (s)',cargaEnAire:'Puede cargar energía en el aire',aterrizajeMinimo:'Caída mínima para notar el aterrizaje (m/s)',
 anilloSalto:'Tamaño del anillo al saltar (m)',estelaEsquiva:'Estela al esquivar',flotar:'Brillo al flotar',luminosa:'Esfera de luz (blanca por dentro)',flota:'Altura a la que flota (m)',
 catalogo:'Ataque',aspecto:'Colores y sonido',estilo:'Dibujo especial (con sus propios colores)',sonido:'Sonido al lanzarlo',hilo:'Hilos de energía',cantidad:'Cuántos lanza',abertura:'Apertura del abanico (0 a 1)',guiado:'Persigue al rival (giro, rad/s)',gasto:'Energía por segundo al mantenerlo',empuje:'Empuje (×)',drena:'Vida que recupera (parte del daño, 0 a 1)',
 combo:'Golpes seguidos',
 tipos:'Ventajas entre tipos',estados:'Estados',estado:'Estado que deja',probabilidad:'Probabilidad (0 a 1; en los rayos, por segundo)',dañoPorSegundo:'Vida que quita por segundo',golpes:'Fuerza de sus golpes (×)',quieto:'No puede moverse ni atacar',inmunes:'Tipos a los que no afecta',descanso:'Tiempo hasta poder tener otro estado (s)',eficaz:'Muy eficaz (×)',poco:'Poco eficaz (×)',nulo:'Casi no afecta (×)',teleporte:'Probabilidad de teletransporte',castigo:'Castiga tus fallos (0 a 1)',seguimiento:'Seguimiento al apuntar'
};
const ATAQUES={jab:'Combo · golpe 1 (J)',cross:'Combo · golpe 2',upper:'Combo · golpe 3',kick:'Patada / combo 4 (K)',tail:'Cola / combo 5 (L)',orb:'Especial Q (cargar)',ray:'Especial E (mantener)',wave:'Especial R (área)',dash:'Esquiva'};
const nombreDe=(k,v,ruta)=>{
 if(ruta.endsWith('.sonidos'))return ({paso:'Paso',caida:'Aterrizaje',aire:'Movimiento',impulso:'Impulso',carga:'Carga',pared:'Choque con pared'})[k]||ATAQUES[k]||k;
 if(k==='impacto'&&v&&typeof v==='object')return 'Cómo pegan sus golpes';
 if(ruta.endsWith('.efectos')&&k==='salto')return 'Anillo al saltar';
 if(ruta.endsWith('.sombra')&&k==='rival')return 'Radio del rival (m)';
 if(ATAQUES[k]&&/(ataques|movimientos)$/.test(ruta))return ATAQUES[k];
 if(ruta.startsWith('combate.estados.')&&k==='velocidad')return 'Velocidad al moverse (×)';
 if(ruta.endsWith('dificultades')||ruta.endsWith('formas')||ruta==='combate.estados')return v.nombre||v.nombreForma||k;
 if(k==='esquiva'&&typeof v==='number')return 'Probabilidad de esquivar';
 if(ruta.startsWith('ataques.')&&k==='velocidad')return 'Velocidad (×)';
 if(ruta.startsWith('ataques.')&&k==='tamaño')return 'Tamaño (×)';
 if(k==='daño'&&typeof v==='number'&&ruta.includes('dificultades'))return 'Multiplicador de daño';
 if(k==='vida'&&ruta.includes('dificultades'))return 'Multiplicador de vida';
 if(k==='velocidad'&&ruta.includes('dificultades'))return 'Multiplicador de velocidad';
 return NOMBRES[k]||k
};
function campo(obj,k,ruta){
 const v=obj[k],fila=el('label',{className:'campo'},el('span',{},nombreDe(k,v,ruta),el('code',{textContent:k})));
 const pon=x=>{obj[k]=x;marca()};
 const lista=(ops,val)=>{const s=el('select',{},...ops.map(([x,t])=>el('option',{value:x,textContent:t})));s.value=val;return s},TIPOS=validaDatos.tipos.map(t=>[t,t]);
 if(k==='tipo'&&/^pokemon\.[^.]+(\.formas\.[^.]+)?$/.test(ruta)){
  // tipo del Pokémon: uno o dos
  const [a,b='']=String(v).split('/').map(t=>t.trim()),x=lista(TIPOS,a),y=lista([['','(solo uno)'],...TIPOS],b);
  x.onchange=y.onchange=()=>pon(x.value+(y.value&&y.value!==x.value?' / '+y.value:''));fila.append(el('div',{className:'fila'},x,y))
 }else if(k==='tipo'&&/\.ataques\.(jab|cross|upper|kick|tail)$/.test(ruta)){
  const s=lista([['fisico','(sin tipo: daño normal)'],...TIPOS],validaDatos.tipos.includes(v)?v:'fisico');s.onchange=()=>pon(s.value);fila.append(s)
 }else if(k==='estado'){
  const s=lista([['','(ninguno)'],...Object.entries(D.combate.estados||{}).map(([x,e])=>[x,e.nombre])],v||'');
  s.onchange=()=>{obj.estado=s.value||null;if(s.value&&obj.probabilidad===undefined)obj.probabilidad=.3;marca();pinta()};fila.append(s)
 }else if(k==='inmunes'){
  const caja=el('div',{className:'fila'});
  for(const t of validaDatos.tipos){const c=el('input',{type:'checkbox',checked:v.includes(t)});c.onchange=()=>pon(validaDatos.tipos.filter(x=>x===t?c.checked:obj[k].includes(x)));caja.append(el('label',{},c,' '+t))}
  fila.append(caja)
 }else if(k==='tipo'&&ruta.startsWith('ataques.')){
  const sel=el('select',{},...validaDatos.tipos.map(t=>el('option',{value:t,textContent:t})));sel.value=v;sel.onchange=()=>pon(sel.value);fila.append(sel)
 }else if(k==='estilo'&&ruta.startsWith('ataques.')){
  const s=lista([['','(ninguno: usa los colores de abajo)'],...Object.entries(validaDatos.estilos[D.ataques[ruta.split('.')[1]].clase])],v||'');s.onchange=()=>pon(s.value);fila.append(s)
 }else if((ruta.endsWith('.sonidos')||k==='sonido')&&typeof v==='string'){
  const sel=el('select');
  for(const [id,nombre] of Object.entries(validaDatos.sonidos))sel.append(el('option',{value:id,textContent:nombre}));
  sel.value=v;sel.onchange=()=>pon(sel.value);fila.append(sel)
 }else if(typeof v==='number'){
  const i=el('input',{type:'number',step:'any',value:v,inputMode:'decimal'});
  i.oninput=()=>{const x=parseFloat(i.value.replace(',','.'));if(Number.isFinite(x))pon(x)};fila.append(i)
 }else if(typeof v==='boolean'){
  const i=el('input',{type:'checkbox',checked:v});i.onchange=()=>pon(i.checked);fila.append(i)
 }else if(typeof v==='string'&&/^#[0-9a-f]{6}$/i.test(v)){
  const c=el('input',{type:'color',value:v}),t=el('input',{value:v});
  c.oninput=()=>{t.value=c.value;pon(c.value)};t.oninput=()=>{if(/^#[0-9a-f]{6}$/i.test(t.value)){c.value=t.value;pon(t.value)}};
  fila.append(el('div',{className:'fila'},c,t))
 }else if(typeof v==='string'&&/^(modelos|sonidos)\//.test(v)){
  fila.append(el('input',{value:v,readOnly:true,title:'Ruta del archivo en el proyecto. El modelo se cambia en la pestaña «Modelos 3D».'}))
 }else if(typeof v==='string'){
  const i=el('input',{value:v});i.oninput=()=>pon(i.value);fila.append(i)
 }else if(Array.isArray(v)&&v.every(x=>typeof x==='number')){
  const f=el('div',{className:'fila'});
  v.forEach((x,j)=>{const i=el('input',{type:'number',step:'any',value:x,inputMode:'decimal'});i.oninput=()=>{const n=parseFloat(i.value.replace(',','.'));if(Number.isFinite(n)){v[j]=n;marca()}};f.append(i)});
  fila.append(f)
 }else fila.append(el('input',{value:JSON.stringify(v),readOnly:true}));
 return fila
}
function bloque(obj,ruta,titulo,abierto=false,resumen=''){
 const d=el('details',{open:abierto},el('summary',{},titulo,resumen?el('small',{textContent:resumen}):null));
 if(typeof obj.nota==='string')d.append(el('p',{className:'explica',textContent:obj.nota}));
 const clase=/^pokemon\.[^.]+\.ataques\.(orb|ray|wave)$/.exec(ruta);
 if(clase&&D.ataques)d.append(eligeAtaque(obj,CLASE_RANURA[clase[1]]));
 for(const k of Object.keys(obj)){
  if(k==='nota'||(k==='catalogo'&&CLASE_RANURA[ruta.split('.').pop()])||(ruta.startsWith('ataques.')&&['clase','efecto'].includes(k)))continue;
  const v=obj[k];
  if(ruta==='combate'&&k==='tipos'){d.append(bloqueTipos(v));continue}
  if(v&&typeof v==='object'&&!Array.isArray(v)){
   const r=ruta+'.'+k;d.append(bloque(v,r,nombreDe(k,v,ruta),false,resumenDe(v)))
  }else d.append(campo(obj,k,ruta))
 }
 if(/^pokemon\..*\.ataques\.(jab|cross|upper|kick|tail)$/.test(ruta)){const x=añade(obj,{tipo:'fisico',...(D.combate.estados?{estado:Object.keys(D.combate.estados)[0]}:{})},'Añadir:');if(x)d.append(x)}
 return d
}
// Tabla de tipos: por cada tipo de ataque, qué tal le va contra cada tipo de Pokémon
function bloqueTipos(v){
 const d=el('details',{id:'tablaTipos'},el('summary',{},'Ventajas entre tipos'));
 d.append(bloque(v.fuerza,'combate.tipos.fuerza','Cuánto cambia el daño'));
 const NIVEL={'':'Normal',eficaz:'Muy eficaz',poco:'Poco eficaz',nulo:'Casi no afecta'};
 for(const t of validaDatos.tipos){
  const f=()=>v.tabla[t]||{},buenos=()=>Object.keys(f()).filter(x=>f()[x]==='eficaz').join(', '),res=el('small',{textContent:buenos()&&'muy eficaz contra '+buenos()}),x=el('details',{},el('summary',{},'Ataques de '+t,res));x.dataset.tipo=t;let hecho=false;
  x.addEventListener('toggle',()=>{if(hecho||!x.open)return;hecho=true;
   for(const c of validaDatos.tipos){const s=el('select',{},...Object.entries(NIVEL).map(([k,n])=>el('option',{value:k,textContent:n})));s.value=f()[c]||'';
    s.onchange=()=>{const y=v.tabla[t]||(v.tabla[t]={});if(s.value)y[c]=s.value;else delete y[c];res.textContent=buenos()&&'muy eficaz contra '+buenos();marca()};
    x.append(el('label',{className:'campo'},el('span',{textContent:'contra '+c}),s))}});
  d.append(x)
 }
 return d
}
// ---------- catálogo de ataques especiales ----------
const CLASE_RANURA={orb:'proyectil',ray:'rayo',wave:'area'},CLASES={proyectil:'Proyectil (Q)',rayo:'Rayo (E)',area:'Onda (R)'};
// Campos que no todos los ataques llevan, con el valor con el que empiezan al añadirlos
const EXTRAS={
 proyectil:{cantidad:3,abertura:.12,velocidad:1.3,guiado:2.5,tamaño:1.2,empuje:1.5,drena:.3,estado:'quemado',dañoIA:8,dañoCargaIA:9},
 rayo:{gasto:16,tamaño:1.2,drena:.3,estado:'quemado',dpsIA:15},
 area:{empuje:1.5,drena:.3,estado:'quemado',dañoIA:15,radioIA:3.8}
};
function añade(obj,campos,texto){
 if(!D.combate.estados){const {estado,probabilidad,...resto}=campos;campos=resto}
 const libres=Object.keys(campos).filter(k=>obj[k]===undefined);if(!libres.length)return null;
 const sel=el('select',{},...libres.map(k=>el('option',{value:k,textContent:NOMBRES[k]||k})));
 return el('div',{className:'fila'},el('span',{textContent:texto}),sel,el('button',{textContent:'Añadir',onclick:()=>{obj[sel.value]=campos[sel.value];if(sel.value==='estado'&&obj.probabilidad===undefined)obj.probabilidad=campos.probabilidad??.3;marca();pinta()}}))
}
const quienUsa=id=>Object.values(D.pokemon).filter(f=>Object.keys(CLASE_RANURA).some(r=>f.ataques?.[r]?.catalogo===id||Object.values(f.formas||{}).some(o=>o.ataques?.[r]?.catalogo===id))).map(f=>f.nombre);
// En la ficha: elegir el ataque y, si se quiere, cambiarle algo solo a ese Pokémon
function eligeAtaque(obj,clase){
 const ids=Object.keys(D.ataques).filter(k=>D.ataques[k].clase===clase),sel=el('select',{className:'eligeAtaque'}),box=el('div');
 if(!obj.catalogo)sel.append(el('option',{value:'',textContent:'(ataque propio de esta ficha)'}));
 for(const t of validaDatos.tipos){const g=ids.filter(k=>D.ataques[k].tipo===t);if(g.length)sel.append(el('optgroup',{label:t},...g.map(k=>el('option',{value:k,textContent:D.ataques[k].nombre}))))}
 sel.value=obj.catalogo||'';
 sel.onchange=()=>{if(!sel.value)return;for(const k of Object.keys(obj))if(!['duracion','origen'].includes(k))delete obj[k];obj.catalogo=sel.value;marca();pinta();nota('Ahora usa '+D.ataques[sel.value].nombre)};
 box.append(el('label',{className:'campo'},el('span',{},'Ataque',el('code',{textContent:'catalogo'})),sel));
 const a=D.ataques[obj.catalogo];if(!a)return box;
 const suyos=Object.keys(obj).filter(k=>!['catalogo','duracion','origen'].includes(k));
 box.append(el('p',{className:'explica',textContent:'Sus valores se cambian en la pestaña «Ataques» y valen para todos los que lo usan.'+(suyos.length?' Solo en este Pokémon: '+suyos.map(k=>NOMBRES[k]||k).join(', ')+'.':'')}));
 const {tipo,clase:_,efecto,aspecto,...valores}=a,fila=añade(obj,{...valores,...Object.fromEntries(Object.entries(EXTRAS[clase]).filter(([k])=>a[k]===undefined))},'Cambiar solo en este Pokémon:');
 if(fila){if(suyos.length)fila.append(el('button',{textContent:'Quitar esos cambios',onclick:()=>{for(const k of suyos)delete obj[k];marca();pinta()}}));box.append(fila)}
 return box
}
let ataqueAbierto='';
function pintaAtaques(p){
 p.append(el('h2',{textContent:'Ataques especiales'}),
  el('p',{className:'explica',textContent:'Cada ataque está aquí una sola vez: lo que cambies vale para todos los Pokémon que lo usan. Para ponérselo a un Pokémon, ve a su pestaña → Ataques → Especial Q, E o R. Los proyectiles van en la Q, los rayos en la E y las ondas en la R.'}));
 for(const t of validaDatos.tipos){
  const ids=Object.keys(D.ataques).filter(k=>D.ataques[k].tipo===t);if(!ids.length)continue;
  p.append(el('h2',{textContent:t}));
  for(const id of ids){
   const a=D.ataques[id],usan=quienUsa(id),d=bloque(a,'ataques.'+id,a.nombre,id===ataqueAbierto,[CLASES[a.clase],usan.length?'lo usa '+usan.join(', '):'sin usar'].join(' · '));
   d.dataset.ataque=id;d.addEventListener('toggle',()=>{if(d.open)ataqueAbierto=id});
   if(a.efecto)d.append(el('p',{className:'explica',textContent:a.efecto==='llamas'?'Charmander lo lanza con sus llamas; los demás, con los efectos comunes y estos colores.':'Regigigas lo lanza golpeando el suelo; los demás, con la onda común y estos colores.'}));
   const fila=añade(a,EXTRAS[a.clase],'Añadir:');if(fila)d.append(fila);
   d.append(el('div',{className:'fila'},el('button',{textContent:'Duplicar',onclick:()=>nuevoAtaque(a.nombre+' 2',a)}),
    usan.length?null:el('button',{className:'peligro',textContent:'Borrar',onclick:()=>{if(confirm('¿Borrar '+a.nombre+'?')){delete D.ataques[id];marca();pinta()}}})));
   p.append(d)
  }
 }
 const nombre=el('input',{id:'ataqueNombre',placeholder:'Hoja Mágica'}),tipo=el('select',{id:'ataqueTipo'},...validaDatos.tipos.map(t=>el('option',{value:t,textContent:t}))),clase=el('select',{id:'ataqueClase'},...Object.entries(CLASES).map(([k,t])=>el('option',{value:k,textContent:t}))),fila=(t,x)=>el('label',{className:'campo'},el('span',{textContent:t}),x);
 p.append(el('h2',{textContent:'Ataque nuevo'}),fila('Nombre',nombre),fila('Tipo',tipo),fila('Clase',clase),
  el('button',{className:'principal',textContent:'Crear ataque',onclick:()=>{
   const n=nombre.value.replace(/[<>&"]/g,'').trim();if(!n)return nota('Escribe un nombre',4000);
   nuevoAtaque(n,{tipo:tipo.value,clase:clase.value,...{proyectil:{daño:10,dañoCarga:13,coste:18,recarga:1.19},rayo:{dps:20,dpsIA:16,coste:12,recarga:.15},area:{daño:18,dañoIA:15,radio:4.6,radioIA:3.7,coste:35,recarga:3.56}}[clase.value],aspecto:{color:COLOR_TIPO[tipo.value]}})}}))
}
const idDe=n=>n.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^[^a-z]+|-+$/g,'');
function nuevoAtaque(nombre,base){
 const id=idDe(nombre);
 if(!id)return nota('Ese nombre no sirve: usa letras',4000);
 if(D.ataques[id])return nota('Ya hay un ataque llamado así',4000);
 const {efecto,nombre:_,boton,...resto}=JSON.parse(JSON.stringify(base));   // las llamas y el sismo son de Charmander y Regigigas
 D.ataques[id]={nombre,boton:boton||nombre.split(' ')[0],...resto};ataqueAbierto=id;marca();pinta();nota(nombre+' creado. Elígelo en la pestaña de un Pokémon.',5000)
}

const resumenDe=v=>[v.nombre||D.ataques?.[v.catalogo]?.nombre,v.boton&&('botón «'+v.boton+'»'),v.daño!=null&&('daño '+v.daño),v.dps!=null&&(v.dps+' por s'),v.duracion!=null&&(v.duracion+' s')].filter(Boolean).join(' · ');

function pintaPokemon(p,id){
 const f=D.pokemon[id];
 p.append(el('p',{className:'explica',textContent:'Lo que cambies aquí se aplica al guardar. Los ataques valen para el jugador y, con «(rival)», para cuando este Pokémon es el rival. En «Formas» solo se ponen los valores que cambian respecto a la ficha general.'}));
 p.append(bloque(f,'pokemon.'+id,(f.nombre||id)+' · ficha',true))
}
// ---------- Pokémon nuevo: ficha según su altura + modelo por piezas (herramientas/plantilla-pokemon.js) ----------
const COLOR_TIPO={Normal:'#a8a77a',Fuego:'#ee8130',Agua:'#4f9dff',Planta:'#62c454',Eléctrico:'#f7d02c',Hielo:'#8fe0dd',Lucha:'#c22e28',Veneno:'#a33ea1',Tierra:'#e2bf65',Volador:'#a98ff3',Psíquico:'#f95587',Bicho:'#a6b91a',Roca:'#b6a136',Fantasma:'#735797',Dragón:'#6f35fc',Siniestro:'#705746',Acero:'#b7b7ce',Hada:'#d685ad'};
function pintaNuevo(p){
 const viejos=archivos.filter(a=>!a.nuevo);
 p.append(el('h2',{textContent:'Añadir un Pokémon'}),
  el('p',{className:'explica',textContent:'Se crea una ficha equilibrada para su altura y el juego lo mueve solo: camina, salta, golpea y lanza ataques, contigo o como rival. Después puedes cambiar todo en su pestaña.'}));
 if(!archivos.length||viejos.length){p.append(el('p',{className:'aviso',textContent:'Hace falta abrir juegos de la versión nueva'+(viejos.length?' (este es anterior: '+viejos.map(a=>a.nombre).join(', ')+')':'')+'.'}));return}
 const nombre=el('input',{placeholder:'Squirtle',id:'nuevoNombre'}),altura=el('input',{type:'number',value:'1',step:'0.1',min:'.2',max:'6',id:'nuevoAltura'}),color=el('input',{type:'color',value:COLOR_TIPO.Agua,id:'nuevoColor'});
 const tipo=el('select',{id:'nuevoTipo',onchange:()=>{color.value=COLOR_TIPO[tipo.value]}},...Object.keys(COLOR_TIPO).map(t=>el('option',{value:t,textContent:t,selected:t==='Agua'})));
 const informe=el('div'),fila=(t,x)=>el('label',{className:'campo'},el('span',{textContent:t}),x);let bytes=null,bien=true;
 const archivo=el('input',{type:'file',accept:'.glb,model/gltf-binary',hidden:true,id:'nuevoModelo',onchange:async e=>{
  const f=e.target.files[0];informe.textContent='';bytes=null;bien=true;if(!f)return;
  const u=new Uint8Array(await f.arrayBuffer()),lista=revisaPiezas(u);bien=!lista.some(([t])=>t==='mal');if(bien)bytes=u;
  informe.append(el('div',{className:'informe'},el('b',{textContent:f.name}),el('ul',{},...lista.map(([t,x])=>el('li',{className:t,textContent:x})))))
 }});
 p.append(fila('Nombre',nombre),fila('Altura en el juego (m)',altura),fila('Tipo',tipo),fila('Color de su energía',color),
  el('p',{className:'explica',textContent:'Modelo: un .glb con un objeto por parte del cuerpo, llamados Cuerpo, Cabeza, BrazoD, BrazoI, PiernaD, PiernaI y Cola (también AntebrazoD, AntebrazoI, Falda, AlaD, AlaI y Boca). Solo «Cuerpo» es obligatorio. D es su derecha. De pie, brazos caídos y mirando al frente; en Blender, hacia -Y. Sin modelo se pone un muñeco para ir probando y luego lo cambias en «Modelos 3D».'}),
  el('div',{className:'fila'},el('label',{className:'boton'},'Elegir modelo .glb…',archivo),
   el('button',{className:'principal',textContent:'Crear Pokémon',onclick:()=>{
    const n=nombre.value.replace(/[<>&"]/g,'').trim(),h=parseFloat(altura.value.replace(',','.')),id=idDe(n);
    if(!id)return nota('Escribe un nombre',4000);
    if(D.pokemon[id])return nota('Ya hay un Pokémon llamado así',4000);
    if(!(h>=.2&&h<=6))return nota('La altura debe estar entre 0,2 y 6 metros',4000);
    if(!bien)return nota('Ese modelo no sirve: mira el aviso',4000);
    const ruta='modelos/'+id+'.glb',u=bytes||muñecoGLB(color.value);
    D.pokemon[id]=fichaNueva({nombre:n,altura:h,tipo:tipo.value,color:color.value,modelo:{pc:ruta,movil:ruta},catalogo:D.ataques});
    for(const a of archivos)a.cambios[ruta]=u;
    pestana=id;marca();pintaPestanas();pinta();nota(n+' creado. Pulsa Guardar para descargar el juego con él.',5000)}})),
  informe)
}
function pintaCombate(p){
 p.append(bloque(D.combate,'combate','Combate',true))
}
function pintaJSON(p){
 const t=el('textarea',{value:JSON.stringify(D,null,1),spellcheck:false});
 p.append(el('p',{className:'explica',textContent:'Toda la base de datos. Puedes editarla aquí (o exportarla, cambiarla en el PC e importarla). Para añadir un Pokémon usa la pestaña «＋ Pokémon», que también guarda su modelo.'}),t,
  el('div',{className:'fila',style:'margin-top:.6rem'},
   el('button',{className:'principal',textContent:'Aplicar',onclick:()=>{
    try{const x=JSON.parse(t.value);if(!x.pokemon||!x.combate)throw Error('faltan «pokemon» o «combate»');D=x;marca();pintaPestanas();nota('Aplicado')}
    catch(e){nota('JSON no válido: '+e.message,5000)}}}),
   el('button',{textContent:'Exportar datos (.json)',onclick:()=>descarga('datos-juego.json',JSON.stringify(D,null,1)+'\n','application/json')}),
   el('label',{className:'boton'},'Importar datos (.json)',el('input',{type:'file',accept:'.json,application/json',hidden:true,onchange:async e=>{
    try{const x=JSON.parse(await e.target.files[0].text());if(!x.pokemon||!x.combate)throw Error('faltan «pokemon» o «combate»');D=x;marca();pintaPestanas();pinta();nota('Datos importados')}
    catch(err){nota('No pude importar: '+err.message,5000)}}})),
   el('button',{className:'peligro',textContent:'Deshacer todos los cambios de datos',onclick:()=>{if(confirm('¿Volver a los datos con los que abriste el juego?')){D=JSON.parse(original);marca();pintaPestanas();pinta()}}})))
}

// ---------- GLB: leer, escribir y normalizar ----------
const COMP={5120:Int8Array,5121:Uint8Array,5122:Int16Array,5123:Uint16Array,5125:Uint32Array,5126:Float32Array};
const TAM={SCALAR:1,VEC2:2,VEC3:3,VEC4:4,MAT4:16};
function leeGLB(u){
 const dv=new DataView(u.buffer,u.byteOffset,u.byteLength),jl=dv.getUint32(12,true);
 const json=JSON.parse(new TextDecoder().decode(u.subarray(20,20+jl)));
 let bin=new Uint8Array(0);const o=20+jl+((4-jl%4)%4);
 // el modelo blindado lleva la cabecera y el tamaño del bloque binario a cero: el juego lee hasta el final del archivo
 if(o+8<=u.length){const bl=dv.getUint32(o,true);bin=bl?u.slice(o+8,o+8+bl):u.slice(o+8)}
 return {json,bin,cabecera:dv.getUint32(0,true)===0x46546c67}
}
function escribeGLB(json,bin,cabecera=true){
 let jt=new TextEncoder().encode(JSON.stringify(json));const jp=(4-jt.length%4)%4,bp=(4-bin.length%4)%4;
 const total=12+8+jt.length+jp+8+bin.length+bp,u=new Uint8Array(total),dv=new DataView(u.buffer);
 if(cabecera){dv.setUint32(0,0x46546c67,true);dv.setUint32(4,2,true);dv.setUint32(8,total,true)}
 dv.setUint32(12,jt.length+jp,true);dv.setUint32(16,0x4e4f534a,true);u.set(jt,20);u.fill(32,20+jt.length,20+jt.length+jp);
 const o=20+jt.length+jp;dv.setUint32(o,bin.length+bp,true);dv.setUint32(o+4,0x004e4942,true);u.set(bin,o+8);
 return u
}
function accesor(g,i){
 const a=g.json.accessors[i],n=TAM[a.type],T=COMP[a.componentType],out=new (a.componentType===5126?Float32Array:Uint32Array)(a.count*n);
 if(a.bufferView==null)return out;
 const v=g.json.bufferViews[a.bufferView],tb=T.BYTES_PER_ELEMENT,paso=v.byteStride||n*tb,base=(v.byteOffset||0)+(a.byteOffset||0);
 const dv=new DataView(g.bin.buffer,g.bin.byteOffset,g.bin.byteLength);
 const lee={5120:o=>dv.getInt8(o),5121:o=>dv.getUint8(o),5122:o=>dv.getInt16(o,true),5123:o=>dv.getUint16(o,true),5125:o=>dv.getUint32(o,true),5126:o=>dv.getFloat32(o,true)}[a.componentType];
 for(let k=0;k<a.count;k++)for(let c=0;c<n;c++)out[k*n+c]=lee(base+k*paso+c*tb);
 return out
}
function matrizNodo(n){
 const m=new THREE.Matrix4();
 if(n.matrix)return m.fromArray(n.matrix);
 return m.compose(new THREE.Vector3(...(n.translation||[0,0,0])),new THREE.Quaternion(...(n.rotation||[0,0,0,1])),new THREE.Vector3(...(n.scale||[1,1,1])))
}
// Recorre la escena: grupos de la raíz y, dentro, cada malla con su matriz de mundo.
// Se saltan las mallas cuyos datos no están en el archivo (el modelo blindado trae recortados los grupos que el juego no usa).
function legible(g,n){
 return g.json.meshes[n.mesh].primitives.every(pr=>[...Object.values(pr.attributes),pr.indices].every(i=>{
  if(i==null)return true;const a=g.json.accessors[i];if(a.bufferView==null)return true;const v=g.json.bufferViews[a.bufferView];return (v.byteOffset||0)+v.byteLength<=g.bin.length}))
}
function recorre(g,cada){
 const raiz=g.json.scenes[g.json.scene||0].nodes;
 for(const r of raiz){
  const visita=(i,padre)=>{const n=g.json.nodes[i],m=padre.clone().multiply(matrizNodo(n));if(n.mesh!=null&&legible(g,n))cada(r,i,n,m);for(const h of n.children||[])visita(h,m)};
  visita(r,new THREE.Matrix4())
 }
}
// Convierte un GLB cualquiera (por ejemplo, exportado de Blender) al formato que lee el juego: grupos en la raíz
// con mallas hijas, sin transformaciones, posiciones y normales en float, índices en uint32, una primitiva por
// malla y los materiales en el mismo orden que el modelo actual.
function normaliza(g,ref){
 const mats=ref.json.materials.map(m=>({...m})),porNombre=new Map(mats.map((m,i)=>[m.name,i]));
 const mapa=(g.json.materials||[]).map(m=>{
  if(porNombre.has(m.name)){const i=porNombre.get(m.name);mats[i]={...m};return i}
  mats.push({...m});porNombre.set(m.name,mats.length-1);return mats.length-1
 });
 if(!mats.length)mats.push({name:'Material'});
 // el juego solo usa el color base: se quitan las texturas (este archivo no las lleva) y se asegura que haya color
 for(const m of mats){
  const p=m.pbrMetallicRoughness={...(m.pbrMetallicRoughness||{})};delete p.baseColorTexture;delete p.metallicRoughnessTexture;
  for(const t of ['normalTexture','occlusionTexture','emissiveTexture','extensions'])delete m[t];
  if(!p.baseColorFactor)p.baseColorFactor=[1,1,1,1]
 }
 const out={asset:{version:'2.0',generator:'Editor de datos'},scene:0,scenes:[{nodes:[]}],nodes:[],meshes:[],materials:mats,accessors:[],bufferViews:[],buffers:[]};
 const trozos=[];let largo=0;
 const vista=(arr,tipo,comp,minmax)=>{
  const bytes=new Uint8Array(arr.buffer,arr.byteOffset,arr.byteLength);
  out.bufferViews.push({buffer:0,byteOffset:largo,byteLength:bytes.length});trozos.push(bytes);largo+=bytes.length;
  const a={bufferView:out.bufferViews.length-1,componentType:comp,count:arr.length/TAM[tipo],type:tipo};
  if(minmax){const mn=[1e9,1e9,1e9],mx=[-1e9,-1e9,-1e9];for(let i=0;i<arr.length;i++){mn[i%3]=Math.min(mn[i%3],arr[i]);mx[i%3]=Math.max(mx[i%3],arr[i])}a.min=mn;a.max=mx}
  out.accessors.push(a);return out.accessors.length-1
 };
 const grupos=new Map(),v=new THREE.Vector3(),nm=new THREE.Matrix3();let sinGrupo=0;
 recorre(g,(r,i,n,m)=>{
  const raizN=g.json.nodes[r];
  if(!grupos.has(r)){out.nodes.push({name:raizN.name||'Grupo',children:[]});out.scenes[0].nodes.push(out.nodes.length-1);grupos.set(r,out.nodes.length-1)}
  if(r===i)sinGrupo++;
  const grupo=out.nodes[grupos.get(r)];nm.getNormalMatrix(m);
  for(const pr of g.json.meshes[n.mesh].primitives){
   if(pr.mode!=null&&pr.mode!==4)continue;
   const p=accesor(g,pr.attributes.POSITION);let nr=pr.attributes.NORMAL!=null?accesor(g,pr.attributes.NORMAL):null;
   let idx=pr.indices!=null?Uint32Array.from(accesor(g,pr.indices)):Uint32Array.from({length:p.length/3},(_,k)=>k);
   if(!nr){const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.BufferAttribute(p,3));geo.setIndex(new THREE.BufferAttribute(idx,1));geo.computeVertexNormals();nr=geo.attributes.normal.array}
   const P=new Float32Array(p.length),N=new Float32Array(p.length);
   for(let k=0;k<p.length;k+=3){
    v.set(p[k],p[k+1],p[k+2]).applyMatrix4(m);P[k]=v.x;P[k+1]=v.y;P[k+2]=v.z;
    v.set(nr[k],nr[k+1],nr[k+2]).applyMatrix3(nm).normalize();N[k]=v.x;N[k+1]=v.y;N[k+2]=v.z
   }
   if(m.determinant()<0)for(let k=0;k<idx.length;k+=3){const t=idx[k+1];idx[k+1]=idx[k+2];idx[k+2]=t}
   const prim={attributes:{POSITION:vista(P,'VEC3',5126,true),NORMAL:vista(N,'VEC3',5126)},indices:vista(idx,'SCALAR',5125),material:pr.material!=null?mapa[pr.material]:0};
   out.meshes.push({name:n.name,primitives:[prim]});out.nodes.push({name:n.name||'Malla',mesh:out.meshes.length-1});grupo.children.push(out.nodes.length-1)
  }
 });
 const bin=new Uint8Array(largo);let o=0;for(const t of trozos){bin.set(t,o);o+=t.length}
 out.buffers.push({byteLength:largo});
 return {g:{json:out,bin,cabecera:true},sinGrupo}
}
// Informe de lo que cambia respecto al modelo actual y de lo que el juego no aceptaría.
function revisa(nuevo,ref,mod){
 const lista=[],nombres=g=>{const s=[];recorre(g,(r,i,n,m)=>s.push(n.name));return s};
 const cuenta=g=>{const c={};recorre(g,(r,i,n)=>{c[n.name]=(c[n.name]||0)+g.json.accessors[g.json.meshes[n.mesh].primitives[0].attributes.POSITION].count});return c};
 const a=new Set(nombres(ref)),b=new Set(nombres(nuevo)),faltan=[...a].filter(x=>!b.has(x)),sobran=[...b].filter(x=>!a.has(x));
 let bloquea=false;
 for(const r of nuevo.json.scenes[0].nodes){const n=nuevo.json.nodes[r].name||'',num=parseInt(n);
  if(Number.isNaN(num))lista.push(['ojo','El grupo «'+n+'» no empieza por un número (como «01 | Anatomia»): el juego usa ese número para saber qué parte del cuerpo es.']);
  else if(mod.poke==='mewtwo'&&num>8)lista.push(['ojo','El grupo «'+n+'» tiene número mayor que 8: el juego no lo dibuja en Mewtwo.'])}
 if(faltan.length)lista.push(['ojo','Faltan '+faltan.length+' piezas del modelo actual: '+faltan.slice(0,12).join(', ')+(faltan.length>12?'…':'')]);
 if(sobran.length)lista.push(['ojo','Piezas nuevas: '+sobran.slice(0,12).join(', ')+(sobran.length>12?'…':'')]);
 const cn=cuenta(nuevo);
 if(mod.rostro){
  const v=cn['Rostro continuo'];
  if(v==null){lista.push(['mal','Falta la pieza «Rostro continuo» (la cara animada de Charmander). Sin ella el juego no arranca.']);bloquea=true}
  else if(![8632,3248].includes(v)){lista.push(['mal','«Rostro continuo» tiene '+v+' vértices; la cara animada necesita exactamente 8632 o 3248 (no cambies su malla, solo mueve vértices).']);bloquea=true}
  else lista.push(['bien','La cara animada conserva su malla ('+v+' vértices).'])
 }
 const tot=g=>Object.values(cuenta(g)).reduce((x,y)=>x+y,0);
 if(mod.ao&&tot(nuevo)!==tot(ref))lista.push(['ojo','Cambió el número de vértices: el sombreado precalculado de la armadura se quitará (se verá algo más plano).']);
 const caja=g=>{const b=new THREE.Box3(),v=new THREE.Vector3();recorre(g,(r,i,n,m)=>{const a=g.json.accessors[g.json.meshes[n.mesh].primitives[0].attributes.POSITION];if(a.min){b.expandByPoint(v.fromArray(a.min).applyMatrix4(m));b.expandByPoint(v.fromArray(a.max).applyMatrix4(m))}});return b.getSize(new THREE.Vector3())};
 const sr=caja(ref),sn=caja(nuevo),alto=s=>s.y>=Math.max(s.x,s.z);
 if(alto(sr)&&!alto(sn))lista.push(['ojo','El modelo nuevo parece tumbado (en el juego el eje vertical es Y). En Blender exporta con «+Y arriba» activado.']);
 lista.push(['bien','Se ajusta solo a la altura de la ficha ('+(D.pokemon[mod.poke]?.altura??'?')+' m). Los huesos se asignan por posición: mantén la misma pose y proporciones parecidas.']);
 return {lista,bloquea}
}

// ---------- formato titan (Regigigas) ----------
// uint32 LE con la longitud L de una cabecera JSON UTF-8 (rellena con espacios para alinear a 4) y el contenido desde 4+L.
// Cabecera: version, altura, n, pal [nombre, color RGB lineal, clase, rugosidad], bones. Contenido: n vértices de 12 bytes
// (XYZ int16 ×0,000125, normal int8 /127, índice de paleta, hueso, reservado) y después los índices uint16.
function leeTitan(u){
 const L=new DataView(u.buffer,u.byteOffset,u.byteLength).getUint32(0,true);
 return {info:JSON.parse(new TextDecoder().decode(u.subarray(4,4+L))),contenido:u.subarray(4+L)}
}
function escribeTitan(info,contenido){
 const t=new TextEncoder().encode(JSON.stringify(info)),L=t.length+((4-t.length%4)%4),u=new Uint8Array(4+L+contenido.length);
 new DataView(u.buffer).setUint32(0,L,true);u.set(t,4);u.fill(32,4+t.length,4+L);u.set(contenido,4+L);return u
}
// Titan → glTF para Blender: una pieza por hueso, con el nombre del hueso, y un material por color de la paleta.
const ACABADOS=[['piedra',.72,.02],['metal',.294,.64],['grabado',.56,.12],['musgo',.82,0],['cristal',.214,.17],['destello',.23,.08]];   // clase → nombre, rugosidad, metal
function titanAGLB(u){
 const {info,contenido}=leeTitan(u),n=info.n,dv=new DataView(contenido.buffer,contenido.byteOffset,contenido.byteLength),grupos=new Map();
 for(let o=n*12;o<contenido.length;o+=6){
  const t=[0,2,4].map(k=>dv.getUint16(o+k,true)),k=contenido[t[0]*12+10]*256+contenido[t[0]*12+9];
  if(!grupos.has(k))grupos.set(k,{lugar:new Map(),idx:[]});
  const g=grupos.get(k);for(const v of t){if(!g.lugar.has(v))g.lugar.set(v,g.lugar.size);g.idx.push(g.lugar.get(v))}
 }
 const json={asset:{version:'2.0',generator:'Editor de datos'},scene:0,scenes:[{nodes:[]}],nodes:[],meshes:[],accessors:[],bufferViews:[],buffers:[],
  materials:info.pal.map(([name,c,clase])=>({name,pbrMetallicRoughness:{baseColorFactor:[...c,1],roughnessFactor:ACABADOS[clase]?.[1]??.7,metallicFactor:ACABADOS[clase]?.[2]??0}}))};
 const trozos=[];let largo=0;
 const pon=(arr,type,componentType,extra={})=>{
  const b=new Uint8Array(arr.buffer);json.bufferViews.push({buffer:0,byteOffset:largo,byteLength:b.length});trozos.push(b);largo+=b.length;
  json.accessors.push({bufferView:json.bufferViews.length-1,componentType,count:arr.length/TAM[type],type,...extra});return json.accessors.length-1
 };
 info.bones.forEach(([nombre],hueso)=>{
  const primitives=[];
  for(const [k,g] of grupos){
   if(k>>8!==hueso)continue;
   const P=new Float32Array(g.lugar.size*3),N=new Float32Array(g.lugar.size*3),min=[9,9,9],max=[-9,-9,-9];
   for(const [v,j] of g.lugar)for(let e=0;e<3;e++){
    P[j*3+e]=dv.getInt16(v*12+e*2,true)*.000125;N[j*3+e]=dv.getInt8(v*12+6+e)/127;
    min[e]=Math.min(min[e],P[j*3+e]);max[e]=Math.max(max[e],P[j*3+e])
   }
   primitives.push({attributes:{POSITION:pon(P,'VEC3',5126,{min,max}),NORMAL:pon(N,'VEC3',5126)},indices:pon(Uint32Array.from(g.idx),'SCALAR',5125),material:k&255})
  }
  if(!primitives.length)return;
  json.meshes.push({name:nombre,primitives});json.nodes.push({name:nombre,mesh:json.meshes.length-1});json.scenes[0].nodes.push(json.nodes.length-1)
 });
 const bin=new Uint8Array(largo);let o=0;for(const t of trozos){bin.set(t,o);o+=t.length}
 json.buffers.push({byteLength:largo});return escribeGLB(json,bin)
}
// glTF → titan. Cada pieza va al hueso cuyo nombre lleva (Blender puede añadir .001); las piezas nuevas, al hueso de la parte más
// cercana del modelo actual. Los huesos no cambian. Devuelve el informe y, si el juego puede usarlo, los bytes.
function glbATitan(u,actual){
 const g=leeGLB(u),{info,contenido}=leeTitan(actual),lista=[],limpio=t=>String(t||'').replace(/\.\d{3,}$/,'');
 const huesos=new Map(info.bones.map((b,i)=>[b[0],i])),pal=info.pal.map(m=>[m[0],[...m[1]],...m.slice(2)]),dvA=new DataView(contenido.buffer,contenido.byteOffset,contenido.byteLength);
 const materiales=new Map(),mats=g.json.materials||[];
 const color=i=>{
  if(materiales.has(i))return materiales.get(i);
  const m=mats[i]||{name:'Sin material'},p=m.pbrMetallicRoughness||{},c=(p.baseColorFactor||[.8,.8,.8]).slice(0,3).map(x=>+x.toFixed(6)),nombre=m.name||'Material '+i;
  let k=pal.findIndex(q=>q[0]===nombre);if(k<0)k=pal.findIndex(q=>q[0]===limpio(nombre));
  if(k<0){
   const clase=(p.metallicFactor??(m.pbrMetallicRoughness?1:0))>.4?1:0;
   k=pal.length;pal.push([nombre,c,clase,p.roughnessFactor??.7]);lista.push(['bien','Material nuevo «'+nombre+'»: se verá como '+ACABADOS[clase][0]+'.'])
  }else if(c.some((x,e)=>Math.abs(x-pal[k][1][e])>.0005))pal[k][1]=c;
  if(p.baseColorTexture)lista.push(['ojo','El material «'+nombre+'» lleva una textura: el juego solo usa su color.']);
  materiales.set(i,k);return k
 };
 const vertices=new Map(),filas=[],idx=[],usados=new Set(),nuevas=[],min=[1e9,1e9,1e9],max=[-1e9,-1e9,-1e9],v=new THREE.Vector3(),nm=new THREE.Matrix3();let vacios=0;
 const cercano=c=>{let mejor=0,d2=Infinity;for(let j=0;j<info.n;j++){let d=0;for(let e=0;e<3;e++)d+=(dvA.getInt16(j*12+e*2,true)*.000125-c[e])**2;if(d<d2){d2=d;mejor=contenido[j*12+10]}}return mejor};
 // El hueso de una pieza nueva lo deciden unos 120 puntos repartidos por ella: gana el que más veces queda más cerca.
 const vota=(malla,m)=>{
  const votos=new Map(),w=new THREE.Vector3(),listas=malla.primitives.map(pr=>accesor(g,pr.attributes.POSITION)),total=listas.reduce((t,p)=>t+p.length/3,0),paso=Math.max(1,Math.floor(total/120));
  let j=0;for(const p of listas)for(let k=0;k<p.length;k+=3)if(j++%paso===0){const h=cercano(w.set(p[k],p[k+1],p[k+2]).applyMatrix4(m).toArray());votos.set(h,(votos.get(h)||0)+1)}
  return [...votos].sort((x,y)=>y[1]-x[1])[0]?.[0]??0
 };
 recorre(g,(raiz,i,nodo,m)=>{
  const malla=g.json.meshes[nodo.mesh];
  const nombre=[nodo.name,malla.name,g.json.nodes[raiz].name].map(t=>huesos.has(t)?t:limpio(t)).find(t=>huesos.has(t));
  let hueso=huesos.get(nombre);if(hueso!=null)usados.add(hueso);
  else{hueso=vota(malla,m);nuevas.push((nodo.name||'sin nombre')+' → '+info.bones[hueso][0])}
  nm.getNormalMatrix(m);const espejo=m.determinant()<0;
  for(const pr of malla.primitives){
   if(pr.mode!=null&&pr.mode!==4)continue;
   const p=accesor(g,pr.attributes.POSITION),t=pr.indices!=null?accesor(g,pr.indices):Uint32Array.from({length:p.length/3},(_,k)=>k);
   let nr=pr.attributes.NORMAL!=null?accesor(g,pr.attributes.NORMAL):null;
   if(!nr){const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.BufferAttribute(p,3));geo.setIndex(new THREE.BufferAttribute(t,1));geo.computeVertexNormals();nr=geo.attributes.normal.array}
   const mat=color(pr.material),P=new Float64Array(p.length);
   for(let k=0;k<p.length;k+=3){v.set(p[k],p[k+1],p[k+2]).applyMatrix4(m).toArray(P,k);for(let e=0;e<3;e++){min[e]=Math.min(min[e],P[k+e]);max[e]=Math.max(max[e],P[k+e])}}
   const sitio=new Uint32Array(p.length/3);
   for(let k=0;k<sitio.length;k++){
    v.set(nr[k*3],nr[k*3+1],nr[k*3+2]).applyMatrix3(nm);const l=v.length();if(Math.abs(l-1)>.01)v.multiplyScalar(1/(l||1));
    const f=[P[k*3],P[k*3+1],P[k*3+2]].map(x=>Math.round(x/.000125)).concat([v.x,v.y,v.z].map(x=>Math.max(-127,Math.min(127,Math.round(x*127)))),mat,hueso),clave=f.join();
    if(!vertices.has(clave)){vertices.set(clave,filas.length);filas.push(f)}
    sitio[k]=vertices.get(clave)
   }
   for(let k=0;k+2<t.length;k+=3){
    const a=sitio[t[k]],b=sitio[t[k+1]],c=sitio[t[k+2]];
    if(a===b||b===c||a===c){vacios++;continue}   // triángulo sin superficie
    idx.push(a,...(espejo?[c,b]:[b,c]))
   }
  }
 });
 const n=filas.length,mal=t=>lista.push(['mal',t]);
 if(!usados.size)mal('Ninguna pieza lleva el nombre de un hueso. Parte del .glb que se descarga aquí y conserva los nombres de las piezas (Torax, BrazoD, PieI…).');
 if(!idx.length)mal('El archivo no tiene triángulos que se puedan leer.');
 if(n>65535)mal('Tiene '+n.toLocaleString('es')+' vértices y el juego admite 65.535 en este modelo. Simplifícalo.');
 if(pal.length>255)mal('Tiene demasiados materiales (máximo 255).');
 if(filas.length&&[...min,...max].some(x=>Math.abs(x)>4.09))mal('El modelo se sale de los 4 m desde el centro. Revisa la escala y la posición en Blender: debe medir unos '+info.altura+' m y tener los pies en el suelo.');
 const bloquea=lista.some(([t])=>t==='mal');
 if(!bloquea){
  const faltan=info.bones.filter((b,i)=>!usados.has(i)).map(b=>b[0]),alto=max[1]-min[1];
  if(faltan.length)lista.push(['ojo','Sin pieza propia: '+faltan.join(', ')+'. Esas partes del cuerpo no se verán.']);
  if(nuevas.length)lista.push(['ojo','Piezas sin nombre de hueso, unidas a la parte más cercana: '+nuevas.slice(0,12).join(', ')+(nuevas.length>12?'…':'')]);
  if(Math.abs(alto-info.altura)>.35||Math.abs(min[1])>.2)lista.push(['ojo','Mide '+alto.toFixed(2)+' m y empieza a '+min[1].toFixed(2)+' m del suelo; el original mide '+info.altura+' m desde el suelo. Los huesos no se ajustan solos.']);
  if(vacios)lista.push(['ojo','Se quitaron '+vacios+' triángulos sin superficie.']);
  lista.push(['bien',n.toLocaleString('es')+' vértices y '+(idx.length/3).toLocaleString('es')+' triángulos. Los huesos son los del modelo actual: mantén la misma pose.'])
 }
 if(bloquea)return {lista,bloquea};
 const c=new Uint8Array(n*12+idx.length*2),dv=new DataView(c.buffer);
 filas.forEach((f,j)=>{for(let e=0;e<3;e++){dv.setInt16(j*12+e*2,f[e],true);dv.setInt8(j*12+6+e,f[3+e])}c[j*12+9]=f[6];c[j*12+10]=f[7]});
 idx.forEach((x,k)=>dv.setUint16(n*12+k*2,x,true));
 return {lista,bloquea,bytes:escribeTitan({...info,n,pal},c)}
}

// ---------- formatos de modelo ----------
// Un lector por formato: materiales (nombre y color RGB lineal), datos para el visor, cómo cambiar un color, exporta(bytes) → .glb e
// importa(.glb, bytes actuales, modelo) → {lista (informe), bloquea, bytes, ao (sombreado nuevo, si hace falta)}.
const FORMATOS={
 glb:{
  materiales:u=>leeGLB(u).json.materials.map((m,i)=>{const c=(m.pbrMetallicRoughness||{}).baseColorFactor||[1,1,1,1];return {nombre:m.name||('Material '+i),color:c.slice(0,3)}}),
  resumen:u=>{const g=leeGLB(u);let vertices=0,piezas=0;recorre(g,(r,i,n)=>{piezas++;vertices+=g.json.accessors[g.json.meshes[n.mesh].primitives[0].attributes.POSITION].count});return piezas+' piezas · '+vertices.toLocaleString('es')+' vértices'},
  vista:u=>{
   const g=leeGLB(u),mats=g.json.materials.map(m=>{const p=m.pbrMetallicRoughness||{},c=p.baseColorFactor||[1,1,1,1];
    const mt=new THREE.MeshStandardMaterial({roughness:p.roughnessFactor??.6,metalness:p.metallicFactor??0,side:m.doubleSided?THREE.DoubleSide:THREE.FrontSide,transparent:c[3]<1,opacity:c[3]});
    mt.color.setRGB(c[0],c[1],c[2]);return mt});
   const grupo=new THREE.Group();
   recorre(g,(r,i,n,m)=>{for(const pr of g.json.meshes[n.mesh].primitives){
    const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.BufferAttribute(accesor(g,pr.attributes.POSITION),3));
    if(pr.attributes.NORMAL!=null)geo.setAttribute('normal',new THREE.BufferAttribute(accesor(g,pr.attributes.NORMAL),3));
    if(pr.attributes.COLOR_0!=null&&g.json.accessors[pr.attributes.COLOR_0].componentType===5126){geo.setAttribute('color',new THREE.BufferAttribute(accesor(g,pr.attributes.COLOR_0),TAM[g.json.accessors[pr.attributes.COLOR_0].type]));if(mats[pr.material??0])mats[pr.material??0].vertexColors=true}
    if(pr.indices!=null)geo.setIndex(new THREE.BufferAttribute(Uint32Array.from(accesor(g,pr.indices)),1));
    if(pr.attributes.NORMAL==null)geo.computeVertexNormals();
    const me=new THREE.Mesh(geo,mats[pr.material??0]||mats[0]);me.applyMatrix4(m);grupo.add(me)}});
   return {grupo,color:(i,c)=>mats[i]?.color.setRGB(c[0],c[1],c[2])}
  },
  // nombre: el material se busca por nombre (en otro archivo puede estar en otra posición); i: posición en este archivo
  recolorea:(u,nombre,i,c,mismo)=>{const g=leeGLB(u),m=g.json.materials.find(q=>q.name===nombre)||(mismo?g.json.materials[i]:null);if(!m)return null;
   m.pbrMetallicRoughness=m.pbrMetallicRoughness||{};const a=m.pbrMetallicRoughness.baseColorFactor?.[3]??1;m.pbrMetallicRoughness.baseColorFactor=[...c,a];return escribeGLB(g.json,g.bin,g.cabecera)},
  explica:'Conserva los nombres de las piezas y de los materiales: el juego los usa para saber qué es cada parte (brazos, ojos, cola, cara…). El modelo se ajusta solo a la altura de la ficha.',
  exporta:u=>{const g=leeGLB(u),n=normaliza(g,g).g;return escribeGLB(n.json,n.bin,true)},
  importa:(u,actual,mod)=>{
   const ref=leeGLB(actual),{g}=normaliza(leeGLB(u),ref),{lista,bloquea}=revisa(g,ref,mod);
   const total=x=>{let t=0;recorre(x,(r,i,n)=>t+=x.json.accessors[x.json.meshes[n.mesh].primitives[0].attributes.POSITION].count);return t};
   return {lista,bloquea,bytes:escribeGLB(g.json,g.bin,ref.cabecera),ao:mod.ao&&total(g)!==total(ref)?new Uint8Array(total(g)).fill(255):null}
  }
 },
 titan:{
  materiales:u=>leeTitan(u).info.pal.map(m=>({nombre:m[0],color:m[1]})),
  resumen:u=>{const {info}=leeTitan(u);return info.pal.length+' materiales · '+info.bones.length+' huesos · '+info.n.toLocaleString('es')+' vértices'},
  vista:u=>{
   const {info,contenido}=leeTitan(u),n=info.n,dv=new DataView(contenido.buffer,contenido.byteOffset,contenido.byteLength);
   const pos=new Float32Array(3*n),nor=new Float32Array(3*n),col=new Float32Array(3*n),pal=new Uint8Array(n);
   for(let j=0;j<n;j++){const b=j*12;pal[j]=contenido[b+9];const c=info.pal[pal[j]][1];
    for(let k=0;k<3;k++){pos[j*3+k]=dv.getInt16(b+k*2,true)*.000125;nor[j*3+k]=dv.getInt8(b+6+k)/127;col[j*3+k]=c[k]}}
   const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.BufferAttribute(pos,3));geo.setAttribute('normal',new THREE.BufferAttribute(nor,3));
   geo.setAttribute('color',new THREE.BufferAttribute(col,3));
   geo.setIndex(new THREE.BufferAttribute(new Uint16Array(contenido.slice(n*12).buffer),1));
   const grupo=new THREE.Group();grupo.add(new THREE.Mesh(geo,new THREE.MeshStandardMaterial({vertexColors:true,roughness:.6,metalness:.15})));
   return {grupo,color:(i,c)=>{for(let j=0;j<n;j++)if(pal[j]===i)col.set(c,j*3);geo.attributes.color.needsUpdate=true}}
  },
  recolorea:(u,nombre,i,c,mismo)=>{const {info,contenido}=leeTitan(u),m=info.pal.find(q=>q[0]===nombre)||(mismo?info.pal[i]:null);if(!m)return null;m[1]=c;return escribeTitan(info,contenido)},
  explica:'Cada pieza lleva el nombre del hueso que la mueve (Torax, BrazoD, PieI…; D es su derecha e I su izquierda): consérvalo, igual que los nombres de los materiales. No cambies la pose ni el tamaño general: los huesos se quedan donde están. Máximo 65.535 vértices.',
  exporta:titanAGLB,importa:glbATitan
 }
};

// Pokémon por piezas: se lee como cualquier .glb, pero se guarda tal cual (el juego usa sus nombres, su jerarquía y sus ejes de giro).
FORMATOS.piezas={...FORMATOS.glb,
 explica:'Un objeto por parte del cuerpo: Cuerpo, Cabeza, BrazoD, BrazoI, PiernaD, PiernaI, Cola, AntebrazoD, AntebrazoI, Falda, AlaD, AlaI y Boca (solo «Cuerpo» es obligatorio). Conserva esos nombres. El origen de cada objeto es el punto sobre el que gira.',
 exporta:u=>u,
 importa:u=>{const lista=revisaPiezas(u);return {lista,bloquea:lista.some(([t])=>t==='mal'),bytes:u,ao:null}}
};

// ---------- .glb con esqueleto (Gardevoir) ----------
// El juego usa los huesos, su orden y sus posiciones, así que se conserva el esqueleto del modelo actual. Del archivo nuevo salen la malla
// (en la pose de reposo), los colores y los pesos, que se pasan de hueso a hueso por su nombre.
const conEsqueleto=u=>leeGLB(u).json.skins?.length>0;
function importaEsqueleto(u,actual){
 const lista=[],mal=x=>{lista.push(['mal',x]);return {lista,bloquea:true,bytes:null,ao:null}};
 const g=leeGLB(u),ref=leeGLB(actual),J=g.json,R=ref.json,huesos=R.skins[0].joints.map(i=>R.nodes[i].name),limpio=n=>(n||'').replace(/\.\d{3}$/,'');
 if(!J.skins?.length)return mal('El archivo no lleva esqueleto. En Blender exporta la malla junto con «Esqueleto» y con la opción «Skinning» activada.');
 if(J.extensionsRequired?.length)return mal('El archivo usa una compresión que el editor no lee ('+J.extensionsRequired.join(', ')+'). Exporta sin comprimir.');
 if(R.extras?.ojo)return mal('Este modelo lleva los ojos dibujados por el juego (sus medidas van dentro del archivo). Se cambia con herramientas/arma-astreo.mjs, no cargando otro archivo.');
 // transformación de cada nodo en el mundo
 const mundo=[],visita=(i,m)=>{mundo[i]=m.clone().multiply(matrizNodo(J.nodes[i]));for(const h of J.nodes[i].children||[])visita(h,mundo[i])};
 for(const i of J.scenes[J.scene||0].nodes)visita(i,new THREE.Matrix4());
 const mats=R.materials.map(m=>({...m})),porNombre=new Map(mats.map((m,i)=>[m.name,i])),mapa=(J.materials||[]).map(m=>{
  const n=porNombre.has(m.name)||!porNombre.has(limpio(m.name))?m.name:limpio(m.name),c=(m.pbrMetallicRoughness||{}).baseColorFactor||[1,1,1,1];let i=porNombre.get(n);
  if(i==null){i=mats.length;mats.push({name:n||'Material '+i,doubleSided:true});porNombre.set(n,i)}
  mats[i]={...mats[i],pbrMetallicRoughness:{metallicFactor:0,roughnessFactor:.68,...mats[i].pbrMetallicRoughness,baseColorFactor:c}};return i
 });
 const factor=a=>a.normalized||a.componentType!==5126?{5121:1/255,5123:1/65535}[a.componentType]||1:1;
 // sombreado del modelo actual, por si el archivo nuevo viene sin colores de vértice
 const celda=x=>Math.round(x*2000),clave=(m,x,y,z)=>m+':'+x+','+y+','+z,sombras=new Map();
 const sombra=(m,x,y,z)=>{x=celda(x);y=celda(y);z=celda(z);let s=sombras.get(clave(m,x,y,z));for(let i=0;!s&&i<27;i++)s=sombras.get(clave(m,x+i%3-1,y+(i/3|0)%3-1,z+(i/9|0)-1));return s};
 for(const pr of R.meshes[0].primitives){const p=accesor(ref,pr.attributes.POSITION),c=accesor(ref,pr.attributes.COLOR_0);for(let i=0;i<p.length;i+=3)sombras.set(clave(pr.material,celda(p[i]),celda(p[i+1]),celda(p[i+2])),[c[i],c[i+1],c[i+2]])}
 const grupos=new Map(),v=new THREE.Vector3(),q=new THREE.Vector3(),n=new THREE.Vector3(),w=new THREE.Vector3(),m4=new THREE.Matrix4(),m3=new THREE.Matrix3();
 const faltan=new Set(),sobran=new Set();let sueltos=0,sinColor=0,perdidos=0,total=0;
 for(let ni=0;ni<J.nodes.length;ni++){
  const nodo=J.nodes[ni];if(nodo.mesh==null||!mundo[ni])continue;
  const skin=nodo.skin!=null?J.skins[nodo.skin]:null,ib=skin?.inverseBindMatrices!=null?accesor(g,skin.inverseBindMatrices):null;
  const nombres=skin?skin.joints.map(i=>limpio(J.nodes[i].name)):[],idx=nombres.map(x=>huesos.indexOf(x));
  if(skin)for(const h of huesos)if(!nombres.includes(h))faltan.add(h);
  const M=skin?skin.joints.map((i,k)=>mundo[i].clone().multiply(ib?m4.fromArray(ib,k*16):m4.identity())):[];
  for(const pr of J.meshes[nodo.mesh].primitives){
   if(pr.mode!=null&&pr.mode!==4)continue;
   const a=pr.attributes,P=accesor(g,a.POSITION),nv=P.length/3,tri=pr.indices!=null?accesor(g,pr.indices):Uint32Array.from({length:nv},(_,k)=>k);
   let N=a.NORMAL!=null?accesor(g,a.NORMAL):null;
   if(!N){const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.BufferAttribute(P,3));geo.setIndex(new THREE.BufferAttribute(Uint32Array.from(tri),1));geo.computeVertexNormals();N=geo.attributes.normal.array}
   const Jn=a.JOINTS_0!=null&&skin?accesor(g,a.JOINTS_0):null,W=Jn&&a.WEIGHTS_0!=null?accesor(g,a.WEIGHTS_0):null,fw=W?factor(J.accessors[a.WEIGHTS_0]):1;
   const ac=a.COLOR_0!=null?J.accessors[a.COLOR_0]:null,C=ac?accesor(g,a.COLOR_0):null,fc=ac?factor(ac):1,nc=ac?TAM[ac.type]:0;
   const mat=pr.material!=null?mapa[pr.material]:0;
   if(!grupos.has(mat))grupos.set(mat,{p:[],n:[],c:[],j:[],w:[],i:[]});
   const s=grupos.get(mat),base=s.p.length/3;
   for(let k=0;k<nv;k++){
    v.set(0,0,0);n.set(0,0,0);let suma=0;const pesos=new Map();
    if(W)for(let e=0;e<4;e++){
     const peso=W[k*4+e]*fw,h=Jn[k*4+e];if(!(peso>0)||!M[h])continue;
     v.addScaledVector(q.fromArray(P,k*3).applyMatrix4(M[h]),peso);n.addScaledVector(w.fromArray(N,k*3).applyMatrix3(m3.getNormalMatrix(M[h])).normalize(),peso);suma+=peso;
     let i=idx[h];if(i<0){sobran.add(nombres[h]);i=0}
     pesos.set(i,(pesos.get(i)||0)+peso)
    }
    if(suma>0)v.divideScalar(suma);
    else{sueltos++;suma=1;pesos.set(0,1);v.fromArray(P,k*3).applyMatrix4(mundo[ni]);n.fromArray(N,k*3).applyMatrix3(m3.getNormalMatrix(mundo[ni]))}
    n.normalize();s.p.push(v.x,v.y,v.z);s.n.push(n.x,n.y,n.z);
    if(C)s.c.push(C[k*nc]*fc,C[k*nc+1]*fc,C[k*nc+2]*fc);
    else{sinColor++;const x=sombra(mat,v.x,v.y,v.z);if(!x)perdidos++;s.c.push(...x||[1,1,1])}
    const o=[...pesos];for(let e=0;e<4;e++){s.j.push(o[e]?.[0]||0);s.w.push(o[e]?o[e][1]/suma:0)}
   }
   for(const t of tri)s.i.push(base+t);total+=nv
  }
 }
 if(!total)return mal('El archivo no tiene ninguna malla.');
 if(faltan.size)return mal('Faltan huesos del esqueleto: '+[...faltan].slice(0,12).join(', ')+(faltan.size>12?'…':'')+'. No los borres ni les cambies el nombre.');
 const trozos=[],vistas=[],acc=[];let largo=0;
 const guarda=(arr,tipo,comp,caja)=>{
  const b=new Uint8Array(arr.buffer,arr.byteOffset,arr.byteLength);vistas.push({buffer:0,byteOffset:largo,byteLength:b.length});trozos.push([largo,b]);largo+=b.length+(4-b.length%4)%4;
  const x={bufferView:vistas.length-1,componentType:comp,count:arr.length/TAM[tipo],type:tipo};
  if(caja){x.min=[1e9,1e9,1e9];x.max=[-1e9,-1e9,-1e9];for(let i=0;i<arr.length;i++){x.min[i%3]=Math.min(x.min[i%3],arr[i]);x.max[i%3]=Math.max(x.max[i%3],arr[i])}}
  acc.push(x);return acc.length-1
 },F=Float32Array;
 const primitives=[...grupos].sort((a,b)=>a[0]-b[0]).map(([material,s])=>({attributes:{POSITION:guarda(new F(s.p),'VEC3',5126,true),NORMAL:guarda(new F(s.n),'VEC3',5126),COLOR_0:guarda(new F(s.c),'VEC3',5126),
  JOINTS_0:guarda(new Uint16Array(s.j),'VEC4',5123),WEIGHTS_0:guarda(new F(s.w),'VEC4',5126)},indices:guarda(new Uint32Array(s.i),'SCALAR',5125),material}));
 const json={...R,materials:mats,meshes:[{...R.meshes[0],primitives}],skins:[{...R.skins[0],inverseBindMatrices:guarda(accesor(ref,R.skins[0].inverseBindMatrices),'MAT4',5126)}],accessors:acc,bufferViews:vistas,buffers:[{byteLength:largo}]};
 const bin=new Uint8Array(largo);for(const [o,b] of trozos)bin.set(b,o);
 const alto=j=>{let a=1e9,b=-1e9;for(const p of j.meshes[0].primitives){const x=j.accessors[p.attributes.POSITION];a=Math.min(a,x.min[1]);b=Math.max(b,x.max[1])}return b-a},ha=alto(R),hb=alto(json);
 if(Math.abs(hb-ha)>.12*ha)lista.push(['ojo','El modelo nuevo mide '+hb.toFixed(2)+' m y el actual '+ha.toFixed(2)+' m. Los huesos se quedan donde estaban: puede deformarse mal.']);
 if(sobran.size)lista.push(['ojo','Huesos nuevos que el juego no mueve: '+[...sobran].slice(0,12).join(', ')+(sobran.size>12?'…':'')+'. Lo que dependía de ellos sigue a la cadera.']);
 if(sueltos)lista.push(['ojo',sueltos.toLocaleString('es')+' vértices sin peso en ningún hueso: siguen a la cadera.']);
 if(sinColor)lista.push(['ojo','El archivo viene sin colores de vértice: se recupera el sombreado del modelo actual'+(perdidos?', salvo en '+perdidos.toLocaleString('es')+' vértices que cambiaste.':'.')]);
 lista.push(['bien','Malla de '+total.toLocaleString('es')+' vértices unida al esqueleto de '+huesos.length+' huesos. Los huesos se quedan donde estaban.']);
 return {lista,bloquea:false,bytes:escribeGLB(json,bin,true),ao:null}
}
FORMATOS.esqueleto={...FORMATOS.glb,
 resumen:u=>{const {json:j}=leeGLB(u);return j.materials.length+' materiales · '+j.skins[0].joints.length+' huesos · '+j.meshes[0].primitives.reduce((t,p)=>t+j.accessors[p.attributes.POSITION].count,0).toLocaleString('es')+' vértices'},
 explica:'Este modelo lleva esqueleto. Puedes cambiar la malla, los colores y los pesos; no borres ni renombres los huesos ni los materiales. Las animaciones las hace el juego: las del archivo no se usan.',
 exporta:u=>u,importa:importaEsqueleto
};

// ---------- visor 3D ----------
const visor=(()=>{
 let ren=null,colorea=()=>{},escena,camara,modelo=null,rejilla=null,anim=0,yaw=.6,pit=.25,rad=3,centro=new THREE.Vector3();
 function crea(box){
  ren=new THREE.WebGLRenderer({antialias:true,alpha:true});ren.setPixelRatio(Math.min(devicePixelRatio,2));
  escena=new THREE.Scene();camara=new THREE.PerspectiveCamera(40,1,.01,100);
  escena.add(new THREE.HemisphereLight(0xdfe6ff,0x2a2236,1.6));const sol=new THREE.DirectionalLight(0xffffff,2.2);sol.position.set(2,4,3);escena.add(sol);
  const luz2=new THREE.DirectionalLight(0xb48cff,.8);luz2.position.set(-3,1.5,-2);escena.add(luz2);
  box.append(ren.domElement);
  const ptrs=new Map();let pinza=0;
  ren.domElement.addEventListener('pointerdown',e=>{ren.domElement.setPointerCapture(e.pointerId);ptrs.set(e.pointerId,[e.clientX,e.clientY])});
  ren.domElement.addEventListener('pointermove',e=>{
   if(!ptrs.has(e.pointerId))return;const [x,y]=ptrs.get(e.pointerId);
   if(ptrs.size===1){yaw-=(e.clientX-x)*.008;pit=Math.max(-1.3,Math.min(1.3,pit+(e.clientY-y)*.006))}
   ptrs.set(e.pointerId,[e.clientX,e.clientY]);
   if(ptrs.size===2){const [a,b]=[...ptrs.values()],d=Math.hypot(a[0]-b[0],a[1]-b[1]);if(pinza)rad=Math.max(.3,Math.min(20,rad*pinza/d));pinza=d}
  });
  const fin=e=>{ptrs.delete(e.pointerId);pinza=0};
  ren.domElement.addEventListener('pointerup',fin);ren.domElement.addEventListener('pointercancel',fin);
  ren.domElement.addEventListener('wheel',e=>{e.preventDefault();rad=Math.max(.3,Math.min(20,rad*Math.exp(e.deltaY*.001)))},{passive:false})
 }
 function muestra(box,vista,altura){
  if(!ren)crea(box);else box.append(ren.domElement);
  if(modelo){escena.remove(modelo);modelo.traverse(o=>o.geometry?.dispose())}
  modelo=vista.grupo;colorea=vista.color;
  const caja=new THREE.Box3().setFromObject(modelo),s=caja.getSize(new THREE.Vector3()),k=altura/Math.max(s.y,1e-6);
  modelo.scale.setScalar(k);modelo.position.y=-caja.min.y*k;escena.add(modelo);
  if(!rejilla){rejilla=new THREE.GridHelper(4,8,0x6b5a95,0x342c4a);escena.add(rejilla)}
  centro.set(0,altura*.5,0);rad=altura*2.4+.6;
  parar();const paso=()=>{anim=requestAnimationFrame(paso);
   const w=box.clientWidth,h=box.clientHeight;if(ren.domElement.width!==Math.round(w*ren.getPixelRatio())||ren.domElement.height!==Math.round(h*ren.getPixelRatio())){ren.setSize(w,h,false);camara.aspect=w/h;camara.updateProjectionMatrix()}
   camara.position.set(centro.x+rad*Math.cos(pit)*Math.sin(yaw),centro.y+rad*Math.sin(pit),centro.z+rad*Math.cos(pit)*Math.cos(yaw));camara.lookAt(centro);ren.render(escena,camara)};
  paso()
 }
 function parar(){cancelAnimationFrame(anim)}
 return {muestra,parar,color:(i,c)=>colorea(i,c)}
})();

// ---------- pestaña de modelos ----------
function pintaModelos(p){
 if(!archivos.length){p.append(el('p',{className:'aviso',textContent:'Abre un HTML del juego para ver sus modelos.'}));return}
 const a=archivos[archivoSel]||archivos[0],MODELOS=modelos(a.movil);if(modeloSel>=MODELOS.length)modeloSel=0;
 const mod=MODELOS[modeloSel];let F=FORMATOS[mod.formato];
 const selA=el('select',{onchange:()=>{archivoSel=+selA.value;pinta()}},...archivos.map((x,i)=>el('option',{value:i,textContent:x.nombre+(x.movil?' (móvil)':' (PC)'),selected:i===archivoSel})));
 const selM=el('select',{onchange:()=>{modeloSel=+selM.value;pinta()}},...MODELOS.map((m,i)=>el('option',{value:i,textContent:m.nombre,selected:i===modeloSel})));
 p.append(el('div',{className:'fila'},el('span',{textContent:'Archivo'}),selA,el('span',{textContent:'Modelo'}),selM));
 if(!F){p.append(el('p',{className:'aviso',textContent:'El editor todavía no sabe leer el formato «'+mod.formato+'».'}));return}
 const bytes=mod.k&&(a.cambios[mod.k]||a.recursos[mod.k]);
 if(!bytes){p.append(el('p',{className:'aviso',textContent:mod.k?'Este archivo no tiene ese modelo.':'Este modelo todavía no va incrustado en el juego.'}));return}
 if(mod.formato==='glb'&&conEsqueleto(bytes))F=FORMATOS.esqueleto;
 const altura=mod.altura||1;
 const box=el('div',{id:'visor'},el('div',{className:'info',textContent:F.resumen(bytes)+' · '+altura+' m (cuadros de 0,5 m) · arrastra para girar, pellizca o rueda para acercar'+(a.cambios[mod.k]?' · MODIFICADO':'')}));
 p.append(box);visor.muestra(box,F.vista(bytes),altura);
 // materiales
 const todos=el('input',{type:'checkbox',checked:archivos.length>1});
 p.append(el('h2',{textContent:'Colores'}),el('p',{className:'explica',textContent:'Cada color es un material del modelo. Cámbialo y míralo en el visor al momento.'}),
  archivos.length>1?el('label',{className:'fila'},todos,el('span',{textContent:'Aplicar los colores también a este modelo en los otros archivos abiertos'})):null);
 const lista=el('div',{className:'materiales'});
 F.materiales(bytes).forEach((m,i)=>{
  const col=new THREE.Color().setRGB(m.color[0],m.color[1],m.color[2]);
  const inp=el('input',{type:'color',value:'#'+col.getHexString()});
  inp.oninput=()=>{const n=new THREE.Color(inp.value);visor.color(i,[n.r,n.g,n.b])};
  inp.onchange=()=>{
   const n=new THREE.Color(inp.value),c=[+n.r.toFixed(5),+n.g.toFixed(5),+n.b.toFixed(5)];
   for(const x of todos.checked?archivos:[a]){const k=modelos(x.movil)[modeloSel]?.k,b=x.cambios[k]||x.recursos[k];if(!b)continue;const nuevo=F.recolorea(b,m.nombre,i,c,x===a||k===mod.k);if(nuevo)x.cambios[k]=nuevo}
   marca();nota('Color cambiado: '+m.nombre)
  };
  lista.append(el('label',{className:'material'},inp,el('span',{textContent:m.nombre,title:m.nombre})))
 });
 p.append(lista);
 // reemplazar / descargar
 const informe=el('div');
 p.append(el('h2',{textContent:'Archivo del modelo'}),
  el('p',{className:'explica',textContent:'Descarga el modelo (.glb), ábrelo en Blender, edítalo y vuelve a cargarlo aquí. '+F.explica}),
  el('div',{className:'fila'},
   el('button',{textContent:'Descargar .glb',onclick:()=>descarga((mod.forma||mod.poke)+(a.movil?'-movil':'-pc')+'.glb',F.exporta(a.cambios[mod.k]||a.recursos[mod.k]),'model/gltf-binary')}),
   el('label',{className:'boton principal'},'Reemplazar con un .glb…',el('input',{type:'file',accept:'.glb,model/gltf-binary',hidden:true,onchange:async e=>{
    const f=e.target.files[0];e.target.value='';if(!f)return;
    try{
     const u=new Uint8Array(await f.arrayBuffer());if(new DataView(u.buffer).getUint32(0,true)!==0x46546c67)throw Error('no es un .glb (glTF binario)');
     const {lista,bloquea,bytes:nuevo,ao}=F.importa(u,a.cambios[mod.k]||a.recursos[mod.k],mod);
     informe.textContent='';
     informe.append(el('div',{className:'informe'},el('b',{textContent:f.name}),el('ul',{},...lista.map(([t,x])=>el('li',{className:t,textContent:x})))));
     if(bloquea){informe.append(el('p',{className:'explica',textContent:'No se aplicó: el juego no arrancaría con este modelo.'}));return}
     informe.append(el('button',{className:'principal',textContent:'Usar este modelo en '+a.nombre,onclick:()=>{
      a.cambios[mod.k]=nuevo;if(ao)a.cambios[mod.ao]=ao;
      marca();pinta();nota('Modelo reemplazado. Pulsa Guardar para descargar el juego.',4000)}}))
    }catch(err){informe.textContent='';informe.append(el('p',{className:'aviso',textContent:'No pude leer el modelo: '+err.message}))}
   }})),
   a.cambios[mod.k]&&a.recursos[mod.k]?el('button',{className:'peligro',textContent:'Volver al modelo original',onclick:()=>{delete a.cambios[mod.k];if(mod.ao)delete a.cambios[mod.ao];marca();pinta()}}):null),
  informe)
}

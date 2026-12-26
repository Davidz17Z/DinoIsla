// Lee el guion (aventura/guion.txt): quién está en el mundo, dónde, y qué se dice. Cómo se escribe: COMO-ESCRIBIR-EL-GUION.md.
// Lo usan el juego y el compilador, que no compila si el guion tiene errores. No depende de nada más.
// Devuelve {gente:[…], zonas:[{id,x,z,radio,comenta,aparece}], enigmas:{id:{dura,habla,aparece}}, escenas:{id:{pasos:[…]}}, errores:['línea 12: …']}. Pasos de una escena:
//  {t:'dice',quien,texto} · {t:'narra',texto} · {t:'opciones',lista:[{texto,a,si}]} · {t:'ir',a,si} · {t:'recuerda',clave,valor} · {t:'olvida',clave} · {t:'meta',texto,sitio:[x,z]|null}
//  {t:'suma',clave,valor} · {t:'gesto',quien,cual} · {t:'cara',quien,cual} · {t:'evoluciona',a} · {t:'acompaña',quien,si} · {t:'pelea',quien,nivel,gana,pierde}
//  «si» es null o {clave,no,valor} o {clave,al,valor} (al: '>=' o '<', valor: un número); «a» es una escena, o 'fin'.
function leeGuion(texto,pokemon=[]){
 const gente=[],zonas=[],enigmas=Object.create(null),escenas=Object.create(null),errores=[],destinos=[],ids=new Set();
 const plano=s=>s.trim().toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').normalize('NFC'),esId=s=>/^[a-z0-9][a-z0-9_-]{0,39}$/.test(s);
 let n=0,ficha=null,escena=null,cerrada=false;
 const mal=(t,linea=n)=>{errores.push('línea '+linea+': '+t);return null};
 const id=(s,que)=>{const i=plano(s).replace(/\s+/g,'-');return esId(i)?i:mal(que+' «'+s.trim()+'» solo puede llevar letras, números y guiones')};
 function condicion(s){   // «clave», «no clave», «clave = valor», «clave >= 2» o «clave < 2»
  const c=/^\s*([^=<>]+?)\s*(>=|<)\s*(-?\d+)\s*$/.exec(s);if(c){const clave=id(c[1],'la nota');return clave&&{clave,al:c[2],valor:Number(c[3])}}
  const m=/^\s*(no\s+)?([^=]+?)\s*(?:=\s*(.+?)\s*)?$/i.exec(s);if(!m)return mal('no entiendo la condición «'+s+'»');
  const clave=id(m[2],'la nota');return clave&&{clave,no:!!m[1],valor:m[3]??null}
 }
 const destino=s=>{const a=id(s,'la escena');if(a&&a!=='fin')destinos.push([a,n]);return a};
 const paso=p=>{if(cerrada)return mal('esto nunca se vería: la escena ya ha terminado o ya ha dado a elegir');escena.pasos.push(p)};
 const sitio=v=>{const p=v.split(/[,;\s]+/).map(Number);if(p.length!==2||!p.every(Number.isFinite))return mal('el sitio son dos números: «sitio: 3, 6»');if(Math.abs(p[0])>97||Math.abs(p[1])>76)return mal('ese sitio queda fuera del mapa (de -97 a 97 y de -76 a 76)');return p};
 const CAMPOS={
  nombre:v=>ficha.nombre=v,accion:v=>ficha.accion=v,habla:v=>ficha.habla=destino(v),
  pokemon:v=>{const [p,f]=v.split('/').map(plano);if(!pokemon.includes(p))return mal('no existe el Pokémon «'+v+'». Hay: '+pokemon.join(', '));ficha.pokemon=p;ficha.forma=f||null},
  aspecto:v=>{const a=plano(v);if(!['cartel','piedra','nada','sello','losa','monton','huellas'].includes(a))return mal('el aspecto puede ser cartel, piedra, sello, losa, monton, huellas o nada');ficha.aspecto=a},
  sitio:v=>{const p=sitio(v);if(p)[ficha.x,ficha.z]=p},
  'sitio en bosque-prueba':v=>{const p=sitio(v);if(p)ficha.sitios['bosque-prueba']=p},
  mira:v=>{const g=Number(v.replace('°',''));if(!Number.isFinite(g))return mal('«mira» es un número de grados, de 0 a 360');ficha.mira=g*Math.PI/180},
  pasea:v=>{if(/^(no|nunca)$/i.test(v))return ficha.pasea=0;if(/^s[ií]$/i.test(v))return ficha.pasea=null;const g=Number(v.replace(',','.').replace(/\s*m(etros)?$/i,''));if(!(g>=0&&g<=20))return mal('«pasea» es no, sí o los metros que puede alejarse, de 1 a 20');ficha.pasea=g},
  alza:v=>{const g=Number(v.replace(',','.').replace(/\s*m(etros)?$/i,''));if(!(g>=0&&g<=12))return mal('«alza» son los metros sobre el suelo, de 0 a 12');ficha.alza=g},
  enigma:v=>{const e=id(v,'el enigma');if(e){ficha.enigma=e;ficha.lineaE=n}},
  responde:v=>{const r=plano(v);if(!['mano','piedra','chispa'].includes(r))return mal('«responde» es mano, piedra o chispa');ficha.responde=r},
  radio:v=>{const g=Number(v.replace(',','.').replace(/\s*m(etros)?$/i,''));if(!(g>=1&&g<=30))return mal('«radio» son metros, de 1 a 30');ficha.radio=g},
  comenta:v=>ficha.comenta=destino(v),aprende:v=>ficha.aprende=destino(v),
  salvaje:v=>{const m=/^(\d+(?:[.,]\d+)?)\s*(?:m|metros)?(?:\s+si\s+(.+))?$/i.exec(v),g=m&&Number(m[1].replace(',','.'));if(!m||!(g>=2&&g<=15))return mal('«salvaje» son los metros a los que te ve, de 2 a 15: «salvaje: 5 m» o «salvaje: 5 m si nota»');ficha.salvaje=g;ficha.retaSi=m[2]?condicion(m[2]):null},
  ensena:v=>{if(!/^(s[ií]|no)$/i.test(v))return mal('«enseña» es sí o no');ficha.ensena=!/^no$/i.test(v)},
  dura:v=>{const g=Number(v.replace(/\s*s(egundos)?$/i,''));if(!(g>=0&&g<=600))return mal('«dura» son segundos, de 0 a 600 (0: no se apaga)');ficha.dura=g},
  aparece:v=>{const m=/^si\s+(.+)$/i.exec(v);if(!m)return mal('escribe «aparece: si nota» o «aparece: si no nota»');ficha.aparece=condicion(m[1])}
 };
 function orden(s){   // lo que va entre corchetes
  let m;
  if(/^fin$/i.test(s)){paso({t:'ir',a:'fin',si:null});cerrada=true}
  else if(m=/^ir\s+a\s+(.+)$/i.exec(s)){const a=destino(m[1]);if(a){paso({t:'ir',a,si:null});cerrada=true}}
  else if(m=/^si\s+(.+?)\s*(?:->|→)\s*(.+)$/i.exec(s)){const si=condicion(m[1]),a=destino(m[2]);if(si&&a)paso({t:'ir',a,si})}
  else if(m=/^recuerda\s+([^=]+?)\s*(?:=\s*(.+))?$/i.exec(s)){const clave=id(m[1],'la nota');if(clave)paso({t:'recuerda',clave,valor:m[2]??true})}
  else if(m=/^suma\s+(\S+)(?:\s+(-?\d+))?$/i.exec(s)){const clave=id(m[1],'la nota');if(clave)paso({t:'suma',clave,valor:Number(m[2]??1)})}
  else if(m=/^(gesto|cara)\s+(\S+)(?:\s+(\S+))?$/i.exec(s))paso({t:m[1].toLowerCase(),quien:m[2],cual:m[3]||''});
  else if(m=/^nombre\s+(.{1,24})$/i.exec(s))paso({t:'recuerda',clave:'nombre-prota',valor:m[1].trim()});
  else if(m=/^evoluciona\s+(\S+)$/i.exec(s)){const a=id(m[1],'la evolución');if(a)paso({t:'evoluciona',a})}
  else if(m=/^pelea\s+(\S.*?)(?:\s+nivel\s+(\d+))?\s*(?:->|→)\s*([^,]+?)\s*,\s*(.+)$/i.exec(s)){const n=Number(m[2]??3),g=destino(m[3]),d=destino(m[4]);if(n<1||n>100)mal('el nivel va de 1 a 100');else if(g&&d){paso({t:'pelea',quien:m[1].trim(),nivel:n,gana:g,pierde:d});cerrada=true}}
  else if(/^pelea\b/i.test(s))mal('a la pelea le falta cómo sigue: «[pelea Fulano nivel 3 -> escena-si-gana, escena-si-pierde]»');
  else if(/^sin\s+nombre$/i.test(s))paso({t:'olvida',clave:'nombre-prota'});
  else if(m=/^acompa[ñn]a\s+(\S.*)$/i.exec(s))paso({t:'acompaña',quien:m[1].trim(),si:true});
  else if(m=/^se\s+queda\s+(\S.*)$/i.exec(s))paso({t:'acompaña',quien:m[1].trim(),si:false});
  else if(m=/^meta\s+(.{1,90}?)(?:\s+en\s+(-?\d+(?:\.\d+)?)\s*,\s*(-?\d+(?:\.\d+)?)|\s+(?:->|→)\s*(.{1,40}))?$/i.exec(s))paso({t:'meta',texto:m[1].trim(),sitio:m[2]?[Number(m[2]),Number(m[3])]:m[4]?.trim()||null});   // «-> Fulano»: la guía lleva hasta donde esté
  else if(/^sin\s+meta$/i.test(s))paso({t:'meta',texto:'',sitio:null});
  else if(m=/^olvida\s+(.+)$/i.exec(s)){const clave=id(m[1],'la nota');if(clave)paso({t:'olvida',clave})}
  else mal('no conozco la orden «['+s+']»')
 }
 for(const cruda of String(texto).replace(/^\uFEFF/,'').split(/\r?\n/)){
  n++;const s=cruda.trim();let m;if(!s||s[0]==='#')continue;
  if(m=/^(PERSONAJE|OBJETO|ESCENA|ZONA|ENIGMA)\s+(.+)$/.exec(s)){
   const nombre=id(m[2],m[1].toLowerCase());ficha=escena=null;cerrada=false;
   if(m[1]==='ESCENA'){
    escena={pasos:[],linea:n};if(!nombre)continue;
    if(nombre==='fin')mal('«fin» ya significa terminar: ponle otro nombre a la escena');else if(escenas[nombre])mal('la escena «'+nombre+'» está dos veces');else escenas[nombre]=escena
   }else{
    ficha={id:nombre,objeto:m[1]==='OBJETO',nombre:'',accion:'',pokemon:null,forma:null,aspecto:'nada',x:null,z:null,mira:null,pasea:null,sitios:{},habla:null,aparece:null,linea:n,que:m[1]};
    if(m[1]==='ZONA')Object.assign(ficha,{radio:6,comenta:null});if(m[1]==='ENIGMA')ficha.dura=0;
    if(nombre&&ids.has(nombre))mal('«'+nombre+'» está dos veces');ids.add(nombre);if(m[1]==='ZONA')zonas.push(ficha);else if(m[1]==='ENIGMA'){if(nombre)enigmas[nombre]=ficha}else gente.push(ficha)
   }
  }else if(ficha){
   m=/^([^:]+):\s*(.+)$/.exec(s);const campo=m&&plano(m[1]);
   if(!m||!Object.hasOwn(CAMPOS,campo))mal('aquí van datos como «nombre: …». Se puede usar: '+Object.keys(CAMPOS).join(', '));else CAMPOS[campo](m[2].trim())
  }else if(!escena)mal('antes de esto hace falta PERSONAJE, OBJETO, ZONA, ENIGMA o ESCENA');
  else if(m=/^\[(.+)\]$/.exec(s))orden(m[1].trim());
  else if(m=/^-\s*(?!>)(.+?)\s*(?:->|→)\s*([^>→]+)$/.exec(s)){
   let texto=m[1],si=null;const c=/^(.*?)\s*\[si\s+(.+?)\]$/i.exec(texto);if(c){texto=c[1];si=condicion(c[2])}
   const a=destino(m[2]),ultimo=escena.pasos.at(-1),o={texto,a,si};if(!texto)mal('falta el texto de la respuesta');
   if(ultimo?.t==='opciones'){ultimo.lista.push(o);if(ultimo.lista.length===7)mal('como mucho, 6 respuestas')}else{paso({t:'opciones',lista:[o]});cerrada=true}
  }else if(s[0]==='-')mal('a esta respuesta le falta a dónde lleva: «- Texto -> escena» o «- Texto -> fin»');
  else if(m=/^\((.+)\)$/.exec(s))paso({t:'narra',texto:m[1].trim()});
  else if(m=/^([^:]{1,40}?)\s*:\s*(.+)$/.exec(s))paso({t:'dice',quien:m[1],texto:m[2]});
  else mal('no sé quién dice esto. Escribe «Nombre: texto» o, si lo cuenta el narrador, ponlo entre paréntesis')
 }
 for(const f of gente){
  if(f.x===null)mal('a «'+f.id+'» le falta el sitio',f.linea);if(!f.objeto&&!f.pokemon)mal('a «'+f.id+'» le falta el pokemon',f.linea);
  if(f.objeto&&f.salvaje)mal('los objetos no son salvajes: quita «salvaje» de «'+f.id+'»',f.linea);if(f.objeto&&f.pasea)mal('los objetos no pasean: quita «pasea» de «'+f.id+'»',f.linea);
  if(f.enigma){if(!enigmas[f.enigma])mal('no existe el enigma «'+f.enigma+'»',f.lineaE);f.responde||='mano'}
  if(!f.habla&&!f.enigma&&f.aspecto!=='monton')mal('a «'+f.id+'» le falta «habla: escena»',f.linea);f.nombre||=f.id;f.accion||=f.aspecto==='monton'?'Coger una piedra':f.aspecto==='sello'?'Tocar':f.objeto?'Mirar':'Hablar'
 }
 for(const f of zonas){if(f.x===null)mal('a la zona «'+f.id+'» le falta el sitio',f.linea);if(!f.comenta)mal('a la zona «'+f.id+'» le falta «comenta: escena»',f.linea)}
 for(const k in enigmas){if(!enigmas[k].habla)mal('al enigma «'+k+'» le falta «habla: escena»',enigmas[k].linea);if(!gente.some(f=>f.enigma===k))mal('el enigma «'+k+'» no tiene ningún objeto con «enigma: '+k+'»',enigmas[k].linea)}
 for(const [a,l] of destinos)if(!escenas[a])mal('no existe la escena «'+a+'»',l);
 for(const k in escenas)if(!escenas[k].pasos.length)mal('la escena «'+k+'» está vacía',escenas[k].linea);
 // Vueltas sin fin: escenas que se llaman unas a otras sin decir nada por el camino
 for(const k in escenas){const vistas=new Set();let e=k;while(e!=='fin'&&escenas[e]&&!vistas.has(e)&&escenas[e].pasos.every(p=>p.t!=='dice'&&p.t!=='narra'&&p.t!=='opciones')){vistas.add(e);e=escenas[e].pasos.find(p=>p.t==='ir'&&!p.si)?.a??'fin'}if(vistas.has(e)&&e===k)mal('la escena «'+k+'» da vueltas sin decir nada',escenas[k].linea)}
 return {gente,zonas,enigmas,escenas,errores:[...new Set(errores)]}
}

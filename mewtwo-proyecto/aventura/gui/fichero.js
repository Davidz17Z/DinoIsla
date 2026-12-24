// Lo que se cuenta de un Pokémon, igual en Personaje y en la Pokédex: tipos, rasgos, movimientos y medidas. Todo sale de los datos del juego
// (datos/pokemon, combate/datos): aquí no se inventa nada.
const FICHERO=(()=>{
 const D=COMBATE.DATOS,c=v=>clamp(v),dec=(n,k=1)=>n.toFixed(k).replace('.',',').replace(/,0+$/,'');
 const LEGENDARIOS=['mewtwo','regigigas'];
 const tipos=id=>D.especies[id]?.tipos||String(DATOS.pokemon[id].tipo).split('/').map(t=>t.trim()),color=t=>D.elementos[t]?.claro?mezcla(D.elementos[t].color):ESTILO.C.crema;
 // Los colores de los tipos son de efectos de luz: aquí se apagan un poco para que vivan con la tinta y el marfil
 function mezcla(h){const a=new T.Color(h),b=new T.Color(ESTILO.C.papel);return '#'+a.lerp(b,.34).getHexString()}
 const RASGOS=[['vida','Vitalidad',(e,f)=>(e.vida-78)/44],['golpear','Golpes',e=>(e.ataque-.45)/.65],['poder','Poderes',e=>(e.especial-.45)/.72],['defensa','Defensa',e=>(e.defensa-.8)/.4],['equilibrio','Firmeza',e=>(e.estabilidad-.6)/1.05],['velocidad','Velocidad',(e,f)=>(f.velocidad-1.4)/3.4]];
 const htmlTipos=id=>'<div class="tipos">'+tipos(id).map(t=>'<span style="--c:'+color(t)+'">'+TRAZO.elemento(t)+t+'</span>').join('')+'</div>';
 function rasgos(id,forma){
  const e=D.especies[id],f=FICHA(id,forma??undefined);if(!e)return '';
  return '<div class="rasgos">'+RASGOS.map(([i,n,v],k)=>{const x=.1+.9*c(v(e,f));return '<div><span>'+TRAZO.icono(i)+n+'</span>'+BOTONES.cuerno({ancho:300,grueso:13,comba:k%2?5:9})+'<i hidden>'+x.toFixed(3)+'</i></div>'}).join('')+'</div>'
 }
 // Las barras salen vacías y se llenan al aparecer
 const llena=caja=>{const l=[...caja.querySelectorAll('.rasgos>div')];for(const o of l)o.querySelector('.cuerno').style.setProperty('--v',GUI.calma?o.querySelector('i').textContent:0);if(!GUI.calma)requestAnimationFrame(()=>requestAnimationFrame(()=>l.forEach(o=>o.querySelector('.cuerno').style.setProperty('--v',o.querySelector('i').textContent))))};
 const FORMAS={golpe:'Golpe',carga:'Embestida',proyectil:'Proyectil',flujo:'Chorro',onda:'Alrededor',barrera:'Escudo',ilusion:'Engaño',agarre:'Agarre',campo:'Zona',muro:'Muro'};
 const movimientos=id=>'<div class="movs">'+(D.especies[id]?.movimientos||[]).map(m=>{const o=D.movimientos[m];return '<div style="--c:'+color(o.tipo)+'"><span class="sello">'+BOTONES.cuerpo(TRAZO.placaDe(o),'0 0 140 56',true)+TRAZO.familia(o.forma)+'</span><b>'+o.nombre+'</b><small>'+TRAZO.elemento(o.tipo)+o.tipo+', '+FORMAS[o.forma].toLowerCase()+'</small><p>'+o.ayuda+'</p></div>'}).join('')+'</div>';
 const seMueve=f=>{const q=f.capacidades;return [q.vuela?'vuela':q.levita?'levita':q.velocidad>4?'corre':'camina',q.velocidadNado>3?'nada muy rápido':''].filter(Boolean).join(' y ')};
 const medidas=(id,forma)=>{const f=FICHA(id,forma??undefined);return [['Altura',dec(f.altura,2)+' m'],['Peso',dec(f.capacidades.masa)+' kg'],['Se mueve',seMueve(f)]]};
 const caracter=id=>{const p=D.especies[id]?.personalidad;return p?p[0].toUpperCase()+p.slice(1):''};
 const datos=l=>'<dl class="datos">'+l.filter(x=>x&&x[1]).map(([a,b])=>'<div><dt>'+a+'</dt><dd>'+b+'</dd></div>').join('')+'</dl>';
 document.head.insertAdjacentHTML('beforeend',`<style>
 .vitrina{position:absolute;inset:0;touch-action:none;cursor:grab;outline:0}.vitrina:active{cursor:grabbing}
 .legajo{position:absolute;z-index:2;color:var(--crema);overflow:hidden auto;overscroll-behavior:contain;touch-action:pan-y;scrollbar-width:none;font:500 calc(clamp(16px,2.5vh,20px)*var(--k))/1.35 var(--texto)}
 .legajo h3{margin:0;font:400 clamp(36px,9vh,84px)/.98 var(--titulo);color:var(--crema)}.legajo .sin{color:var(--mineral)}
 .tipos{display:flex;flex-wrap:wrap;gap:2px 18px;margin:6px 0 10px;font:700 calc(clamp(17px,2.6vh,21px)*var(--k))/1.3 var(--texto)}.tipos span{display:flex;align-items:center;gap:7px;color:var(--c)}.tipos .ico{width:1.5em;height:1.5em}
 .rasgos{display:grid;gap:clamp(3px,1.1vh,10px);margin:6px 0}.rasgos>div{display:grid;grid-template-columns:clamp(112px,11vw,150px) minmax(0,1fr);align-items:center;gap:10px}.rasgos span{display:flex;align-items:center;gap:8px}.rasgos .ico{width:21px;height:21px;color:var(--oro)}.rasgos .cuerno{--tono:var(--crema);--resto:transparent;max-width:320px}.rasgos .cuerno .lleva{transition:stroke-dashoffset .6s .1s var(--sale)}.rasgos .cuerno .hueco{fill:#efe5cc;fill-opacity:.13}.rasgos .cuerno .filo{opacity:.25}
 .movs{display:grid;gap:clamp(6px,1.7vh,14px);margin:6px 0}.movs>div{display:grid;grid-template-columns:clamp(74px,7vw,100px) minmax(0,1fr);column-gap:14px;align-items:center}.movs .sello{position:relative;grid-row:1/4;display:grid;place-items:center;aspect-ratio:140/60;color:var(--c)}.movs .sello .cuerpo{--c:inherit}.movs .sello .ico{position:relative;width:34px;height:34px}.movs b{font:400 calc(clamp(20px,3.1vh,26px)*var(--k))/1.1 var(--titulo)}.movs small{display:flex;align-items:center;gap:5px;color:var(--c);font:700 .92em/1.3 var(--texto)}.aventura .movs p{grid-column:2;margin:0;font-size:1em;line-height:1.28;opacity:.9}
 .datos{display:grid;margin:6px 0;max-width:30em}.datos>div{display:flex;justify-content:space-between;gap:18px;padding:6px 0 8px;background:var(--hilo) 0 100%/100% 3px no-repeat}.datos dt{color:var(--mineral)}.datos dd{margin:0;text-align:right;font-weight:700}
 .firma{margin:0 0 6px;font:500 italic calc(clamp(18px,2.8vh,23px)*var(--k))/1.3 var(--relato)!important}
 </style>`);
 return {tipos,color,htmlTipos,rasgos,llena,movimientos,medidas,caracter,datos,dec,LEGENDARIOS,nombre:(id,forma)=>FICHA(id,forma??undefined).nombreForma||FICHA(id,forma??undefined).nombre}
})();

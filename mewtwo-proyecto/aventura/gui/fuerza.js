// Las seis estadísticas, dibujadas: un astro de seis puntas dentro de tres órbitas. Lleno, lo que tiene; a trazos y en azul, con quién se compara.
//   FUERZA.astro(id,{individuo}) → HTML (sin individuo, las de su especie) · FUERZA.ficha(…): nivel, naturaleza, habilidad · FUERZA.avanzado(…) · FUERZA.compara(a,b)
const FUERZA=(()=>{
 const D=COMBATE.DATOS,E=D.estadisticas,S=COMBATE.stats,C=E.claves,ORDEN=['ps','atq','def','vel','dfe','ate'],AZUL='#7f9cec',dec=(n,k=2)=>n.toFixed(k).replace('.',',');
 const especie=(id,forma)=>S.forma(D.especies[id],forma),grupos={fisico:'Cuerpo',energia:'Energía',combate:'Combate'};
 // Cada punta mide lo que vale frente a 170 de base (lo que alcanza una leyenda en lo suyo) en ese mismo nivel
 const parte=(k,v,i)=>.1+.9*Math.pow(clamp(v/(i?k==='ps'?S.vida(170,20,0,i.nivel):S.otra(170,20,0,i.nivel):170)),.8);
 const valores=(id,i,forma)=>i?S.calcula(especie(id,forma).base,i):especie(id,forma).base;
 const X=190,Y=142,RA=92,en=(n,r)=>{const a=(n*60-90)*Math.PI/180;return [X+Math.cos(a)*r,Y+Math.sin(a)*r]},poli=l=>'M'+l.map(p=>p.map(v=>v.toFixed(1)).join(' ')).join('L')+'Z';
 const mancha=(v,i)=>poli(ORDEN.map((k,n)=>en(n,RA*parte(k,v[k],i))));
 const ARCOS=[1,.66,.33].map((q,i)=>[[-168,-22],[-8,112],[126,176]].map(([a,b])=>TRAZO.pincel(TRAZO.arco(X,Y,RA*q,RA*q,a+i*23,b+i*23,16),i?1.3:2,'h',3)).join('')).join('');
 function astro(id,{individuo=null,forma,otro=null}={}){
  const v=valores(id,individuo,forma),w=otro&&valores(otro.id,otro.individuo,otro.forma),nat=individuo&&E.naturalezas[individuo.naturaleza],sitio=[[0,-15,'middle'],[13,-6,'start'],[13,14,'start'],[0,34,'middle'],[-13,14,'end'],[-13,-6,'end']];
  const texto=ORDEN.map((k,n)=>{const [x,y]=en(n,RA),[dx,dy,a]=sitio[n],m=nat?.sube===k?' ↑':nat?.baja===k?' ↓':'',arriba=n===0;
   return '<text x="'+(x+dx).toFixed(1)+'" y="'+(y+dy).toFixed(1)+'" text-anchor="'+a+'">'+(arriba?'<tspan class="n">'+C[k].nombre+m+' </tspan><tspan class="v">'+v[k]+'</tspan>':n===3?'<tspan class="n">'+C[k].nombre+m+' </tspan><tspan class="v">'+v[k]+'</tspan>':'<tspan class="n">'+C[k].nombre+m+'</tspan><tspan class="v" x="'+(x+dx).toFixed(1)+'" dy="19">'+v[k]+'</tspan>')+'</text>'}).join('');
  return '<svg class="astro6" viewBox="0 0 380 292" role="img" aria-label="'+ORDEN.map(k=>C[k].largo+' '+v[k]).join(', ')+'"><path class="orb" d="'+ARCOS+'"/><path class="ejes" d="'+ORDEN.map((k,n)=>TRAZO.pincel([[X,Y],en(n,RA)],1.3,'h',2)).join('')+'"/><g class="abre"><path class="yo" d="'+mancha(v,individuo)+'"/>'+ORDEN.map((k,n)=>{const p=en(n,RA*parte(k,v[k],individuo));return '<path class="pt" d="'+TRAZO.estrella(p[0],p[1],6.5)+'"/>'}).join('')+(w?'<path class="el" d="'+mancha(w,otro.individuo)+'"/>':'')+'</g>'+texto+'</svg>'
 }
 const natural=i=>{const n=E.naturalezas[i.naturaleza];return n.nombre+(n.sube?' (más '+C[n.sube].nombre+', menos '+C[n.baja].nombre+')':'')};
 // Nivel y experiencia, naturaleza y habilidad de un ejemplar
 function ficha(id,i,forma){
  const e=especie(id,forma),h=D.habilidades[i.habilidad],a=S.experiencia(e.crece,i.nivel),b=S.experiencia(e.crece,i.nivel+1),tope=i.nivel>=E.limites.nivel[1],x=tope?1:clamp((i.exp-a)/(b-a));
  return '<div class="nivel"><b>Nivel '+i.nivel+'</b>'+BOTONES.cuerno({ancho:300,grueso:11,comba:6}).replace('class="cuerno','style="--v:'+x.toFixed(3)+'" class="cuerno')+'<small>'+(tope?'Ha llegado al máximo':'Le faltan '+(b-i.exp)+' de experiencia')+'</small></div>'+FICHERO.datos([['Naturaleza',natural(i)],h?['Habilidad',h.nombre]:null])+(h?'<p class="hab">'+h.aqui+'</p>':'')
 }
 // Lo que hay debajo: de dónde sale cada número y en qué se convierte al pelear
 function avanzado(id,i,forma){
  const q=S.retrato(id,i,{forma,masa:FICHA(id,forma??undefined).capacidades.masa}),e=q.perfil,fila=(l,t='td')=>'<tr>'+l.map((x,n)=>'<'+(n?t:'th')+'>'+x+'</'+(n?t:'th')+'>').join('')+'</tr>';
  return '<details class="avanzado"><summary>Avanzado</summary><table>'+fila(['','Base','Ind.','Esf.','Ahora'],'th')+ORDEN.slice(0,3).concat('ate','dfe','vel').map(k=>fila([C[k].nombre,e.base[k],i.iv[k],i.ev[k],'<b>'+q.stats[k]+'</b>'])).join('')+fila(['Total',S.total(e.base),'',S.total(i.ev),''])+'</table><p>Ind.: con lo que nació (0 a 31). Esf.: lo que ha entrenado (hasta 252 en cada una y 510 en total).'+(e.provisional?' Las cifras de base son provisionales.':'')+'</p>'
   +Object.entries(grupos).map(([g,n])=>'<h4>'+n+'</h4><dl class="datos">'+Object.entries(E.derivados).filter(([,x])=>x.grupo===g).map(([k,x])=>'<div title="'+x.dice+'"><dt>'+x.nombre+'</dt><dd>×'+dec(q.at[k])+'</dd></div>').join('')+'</dl>').join('')+'<p>×1 es una criatura corriente de su mismo nivel.</p></details>'
 }
 // Dos a la vez, en números
 const compara=(a,b)=>{const v=valores(a.id,a.individuo),w=valores(b.id,b.individuo),d=(x,y)=>x===y?'=':(x>y?'+':'−')+Math.abs(x-y),TR=(n,x,y)=>'<tr><th>'+n+'</th><td>'+x+'</td><td>'+y+'</td><td>'+d(x,y)+'</td></tr>';return '<div class="leyenda6"><span class="l-yo">'+a.nombre+'</span><span class="l-el">'+b.nombre+'</span></div><table class="cara">'+['ps','atq','def','ate','dfe','vel'].map(k=>TR(C[k].nombre,v[k],w[k])).join('')+TR('Total',S.total(v),S.total(w))+'</table>'};
 document.head.insertAdjacentHTML('beforeend',`<style>
 .astro6{display:block;width:100%;max-width:430px;height:auto;margin:2px 0 4px;overflow:visible}.astro6 .orb{fill:var(--mineral);opacity:.5}.astro6 .ejes{fill:var(--mineral);opacity:.32}.astro6 .yo{fill:var(--crema);fill-opacity:.2;stroke:var(--crema);stroke-width:2;stroke-linejoin:round}.astro6 .el{fill:${AZUL};fill-opacity:.1;stroke:${AZUL};stroke-width:2;stroke-dasharray:6 4;stroke-linejoin:round}.astro6 .pt{fill:var(--crema)}
 .astro6 text{fill:var(--crema);stroke:none}.astro6 .n{fill:#c3c8d2;font:500 14.5px/1 var(--texto)}.astro6 .v{font:700 18px/1 var(--texto)}.astro6 .abre{transform-origin:${X}px ${Y}px;animation:abre6 .55s backwards var(--sale)}@keyframes abre6{from{transform:scale(.15);opacity:0}}body.calma .astro6 .abre{animation:none}@media(prefers-reduced-motion:reduce){.astro6 .abre{animation:none}}
 .nivel{display:grid;grid-template-columns:auto minmax(0,1fr);align-items:center;gap:0 14px;max-width:30em;margin:4px 0}.nivel b{font:400 calc(clamp(22px,3.6vh,30px)*var(--k))/1.1 var(--titulo)}.nivel .cuerno{--tono:var(--crema);--resto:transparent}.nivel .cuerno .hueco{fill:#efe5cc;fill-opacity:.13}.nivel .cuerno .filo{opacity:.25}.nivel small{grid-column:1/3;color:#c3c8d2;font:500 .92em/1.3 var(--texto)}.legajo .hab{margin:0 0 6px;max-width:32em;font-size:1em;opacity:.9}
 .avanzado{margin:8px 0;max-width:32em}.avanzado summary{display:inline-flex;align-items:center;min-height:44px;padding:0 18px 0 0;cursor:pointer;color:var(--oro);font:700 1em/1 var(--texto);list-style:none}.avanzado summary::-webkit-details-marker{display:none}.avanzado summary:before{content:'';width:12px;height:12px;margin-right:10px;background:currentColor;clip-path:polygon(50% 0,62% 38%,100% 50%,62% 62%,50% 100%,38% 62%,0 50%,38% 38%);transition:transform .2s}.avanzado[open] summary:before{transform:rotate(45deg) scale(1.2)}.avanzado p{font-size:.95em!important;opacity:.85}.legajo .avanzado h4{margin:12px 0 0;color:var(--crema);font:400 calc(20px*var(--k))/1.2 var(--titulo)}
 .legajo table{width:100%;max-width:30em;border-collapse:collapse;font-variant-numeric:tabular-nums}.legajo :is(th,td){padding:5px 0;text-align:right;font-weight:500}.legajo th:first-child{text-align:left;color:#c3c8d2}.legajo tr:first-child th{color:#c3c8d2}.legajo .cara tr:first-child th{color:#c3c8d2}
 .leyenda6{display:flex;flex-wrap:wrap;gap:2px 20px;margin:4px 0}.leyenda6 span{display:flex;align-items:center;gap:8px}.leyenda6 span:before{content:'';width:22px;height:0;border-top:3px solid var(--crema)}.leyenda6 .l-el:before{border-top:3px dashed ${AZUL}}.compara{display:flex;align-items:center;gap:12px;min-height:44px;margin:4px 0}.compara select{min-height:40px;max-width:60%;padding:0 10px;border:0;background:var(--hondo);color:var(--crema);font:500 1em/1 var(--texto)}
 </style>`);
 return {astro,ficha,avanzado,compara,valores,natural}
})();

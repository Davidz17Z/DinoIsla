// Menú → Diario: qué te propones, qué te ha pasado y lo último que te han dicho. Se escribe solo (gui/saber.js); solo cuenta lo vivido.
(()=>{
 document.head.insertAdjacentHTML('beforeend',`<style>
 #pgDiario{background:var(--noche)}#pgDiario>svg{position:absolute;inset:0;width:100%;height:100%;fill:var(--crema);opacity:.35}
 #pgDiario .papel{position:absolute;left:max(24vw,calc(env(safe-area-inset-left) + 190px));right:max(5vw,calc(env(safe-area-inset-right) + 14px));top:clamp(58px,13vh,108px);bottom:-10px;background:var(--papel);color:var(--tinta);clip-path:polygon(1.2% 1.4%,22% 0,47% .9%,71% .1%,99% 1.6%,100% 32%,98.9% 61%,99.8% 100%,0 100%,.9% 66%,.1% 34%)}
 #pgDiario .hojas{position:absolute;inset:0;overflow:hidden auto;overscroll-behavior:contain;touch-action:pan-y;scrollbar-width:thin;scrollbar-color:#20243a66 transparent;padding:clamp(26px,6vh,56px) clamp(24px,5vw,86px) 44px;font:500 calc(clamp(18px,2.8vh,23px)*var(--k))/1.42 var(--relato)}
 .touch.aventura #overlay .panel #pgDiario p,.aventura #overlay #pgDiario p{color:var(--tinta);font:inherit;margin:0 0 .8em;max-width:32em}#pgDiario h3{margin:0 0 .3em;font:400 clamp(27px,5vh,46px)/1.1 var(--titulo);color:var(--tinta)}#pgDiario .meta{font-size:1.25em;font-style:italic}
 #pgDiario .cuentas{display:flex;flex-wrap:wrap;gap:8px 44px;margin:1.4em 0 0}#pgDiario .cuentas div{display:grid}#pgDiario .cuentas b{font:400 clamp(30px,5.4vh,48px)/1 var(--titulo);color:#8a4a1c}
 #pgDiario ol{list-style:none;margin:0;padding:0;max-width:34em;position:relative}#pgDiario li{position:relative;display:grid;grid-template-columns:34px 1fr auto;gap:2px 14px;align-items:baseline;padding:0 0 1em}#pgDiario li:before{content:'';position:absolute;left:15px;top:1.7em;bottom:-.1em;width:2px;background:#20243a55;border-radius:50%}#pgDiario li:last-child:before{display:none}#pgDiario li .ico{width:28px;height:28px;color:#8a4a1c;align-self:center}#pgDiario li small{font:500 .78em/1 var(--texto);color:#20243ab8}
 #pgDiario .voz{display:grid;grid-template-columns:minmax(80px,8em) 1fr;gap:16px;margin:0 0 .7em;max-width:38em}#pgDiario .voz b{font:400 1.05em/1.35 var(--titulo);color:#8a4a1c;text-align:right}#pgDiario .voz.narra span{grid-column:2;font-style:italic}
 #pgDiario .capitulos{position:absolute;z-index:3;left:max(clamp(14px,3vw,48px),calc(env(safe-area-inset-left) + 8px));top:clamp(66px,19vh,160px);flex-direction:column;margin:0;gap:4px}#pgDiario .capitulos button{font-size:calc(clamp(21px,3.4vh,28px)*var(--k));height:50px}
 #pgDiario .adorno{position:absolute;right:0;bottom:0;width:min(46vh,38vw);height:auto;fill:var(--tinta);stroke:none;opacity:.13}
 @media(orientation:portrait){#pgDiario .papel{left:12px;right:12px;top:150px}#pgDiario .capitulos{flex-direction:row;top:92px;left:16px}#pgDiario .hojas{padding-top:36px}}
 </style>`);
 const ADORNO='<svg class="adorno" viewBox="0 0 400 400" aria-hidden="true"><path d="'+TRAZO.pincel(TRAZO.arco(330,330,250,250,150,292,18),5,'h',3)+TRAZO.pincel(TRAZO.arco(330,330,180,180,175,330,16),3,'h',3)+TRAZO.pincel(TRAZO.arco(330,330,105,105,140,300,14),2.400,'h',3)+TRAZO.estrella(152,155,26)+TRAZO.estrella(330,80,10)+TRAZO.estrella(172,418,9)+TRAZO.punto(238,280,6)+TRAZO.punto(260,115,3)+TRAZO.estrella(330,330,46)+'"/></svg>';
 const caja=document.createElement('div');caja.id='pgDiario';caja.innerHTML='<svg viewBox="0 0 1000 560" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><path d="'+ESTILO.cielo(110,1000,560,23)+'"/></svg><div class="capitulos"></div><div class="papel">'+ADORNO+'<div class="hojas" tabindex="-1"></div></div>';
 const caps=caja.querySelector('.capitulos'),hojas=caja.querySelector('.hojas');let cap='Ahora';
 const nodo=(t,x,c)=>{const o=document.createElement(t);if(x!=null)o.textContent=x;if(c)o.className=c;return o},cuando=s=>{if(s<0)return '';const t=Math.round(s/60);return t<1?'al empezar':t<60?'a los '+t+' min':'a las '+Math.floor(t/60)+' h '+t%60+' min'};
 const lugar=id=>terreno.LUGARES.find(l=>l.id===id)?.nombre||'';
 const HECHO={lugar:['marca',x=>'Llegaste a '+lugar(x).replace(/^(El|La|Los|Las) /,(m,a)=>a.toLowerCase()+' ')],habla:['hablar',x=>'Hablaste con '+x],pelea:['combate',x=>'Peleaste con '+x],nombre:['personaje',x=>'Empezaron a llamarte '+x]};
 const HOJAS={
  Ahora(){
   const m=SABER.meta(),faltan=bosque.total-bosque.vistos.size,r=SABER.especies().filter(e=>SABER.dex(e)===2).length,c=nodo('div',null,'cuentas');for(const [n,t] of [[bosque.vistos.size+' de '+bosque.total,'lugares'],[r,r===1?'Pokémon registrado':'Pokémon registrados'],[Math.round(partida.tiempo/60)+' min','de viaje']]){const d=nodo('div');d.append(nodo('b',n),nodo('span',t));c.append(d)}
   return [nodo('h3',MAPA.nombre),nodo('p',m||(faltan?'Recorre el bosque: '+(faltan===1?'queda un lugar por encontrar.':'quedan '+faltan+' lugares por encontrar.'):'Ya conoces todos los lugares de este bosque.'),'meta'),c]},
  Camino(){
   const l=SABER.diario().filter(e=>HECHO[e[0]]&&(e[0]!=='lugar'||lugar(e[1])));if(!l.length)return [nodo('h3','Tu camino'),nodo('p','Todavía no hay nada escrito. Aquí quedarán los lugares que encuentres y con quién hables.')];
   const o=nodo('ol');for(const [q,x,s] of [...l].reverse()){const i=nodo('li');i.innerHTML=TRAZO.icono(HECHO[q][0]);i.append(nodo('span',HECHO[q][1](x)),nodo('small',cuando(s)));o.append(i)}return [nodo('h3','Tu camino'),o]},
  Palabras(){
   if(!SABER.voces.length)return [nodo('h3','Lo último que oíste'),nodo('p','Cuando hables con alguien, podrás releerlo aquí.')];
   return [nodo('h3','Lo último que oíste'),...SABER.voces.map(([q,t])=>{const d=nodo('div',null,'voz'+(q?'':' narra'));if(q)d.append(nodo('b',q));d.append(nodo('span',t));return d})]}
 };
 function pinta(mueve){
  caps.replaceChildren(...Object.keys(HOJAS).map(t=>{const b=nodo('button',t,t===cap?'on':'');b.type='button';b.dataset.paso='';b.setAttribute('aria-pressed',t===cap);b.onclick=()=>{cap=t;pinta(true);caps.querySelector('.on').focus({preventScroll:true})};return b}));
  hojas.replaceChildren(...HOJAS[cap]());hojas.scrollTop=cap==='Palabras'?1e6:0;if(mueve)ESTILO.anima([[...hojas.children]],{opacity:0,transform:'translateY(12px)'},200,20)
 }
 MENU.pagina('DIARIO',{titulo:'Diario',icono:'diario',caja,abre:()=>pinta(true),foco:()=>caps.querySelector('.on'),tecla:e=>{if(e.code==='PageDown'||e.code==='PageUp'){hojas.scrollBy({top:(e.code==='PageDown'?1:-1)*hojas.clientHeight*.8});return true}return false}})
})();

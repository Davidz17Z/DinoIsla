// Banco de pruebas de criaturas (parte del laboratorio): cambia en marcha cualquier estadística de quien pelea, lo compara con el otro y mide de verdad
// lo que hace cada ataque: daño, fuerza, hasta dónde manda al otro y cuánto rompe. Nada de esto se guarda en los datos ni en la partida.
//   BANCO.editor(ayudas) → la parte del panel · BANCO.oye(b) · BANCO.sigue(b,dt) · BANCO.medidas(b), BANCO.fuerza(b) → renglones de texto
const BANCO=(()=>{
 const D=COMBATE.DATOS,E=D.estadisticas,S=COMBATE.stats,K=S.CLAVES,V=COMBATE.V,n1=x=>(+x).toFixed(1),n0=x=>Math.round(x);let lado='yo';
 const CLAVE={yo:['individuo','ajustes','nivelYo'],rival:['individuoRival','ajustesRival','nivelRival']},quien=()=>PELEA.b.luchadores[lado==='yo'?0:1];
 // El cambio se nota al momento y se queda aunque la pelea se repita
 function toca({individuo,ajustes}){const l=quien(),[i,a,n]=CLAVE[lado],o=PELEA.o;if(individuo){o[i]={...o[i],...individuo};if(individuo.nivel)o[n]=individuo.nivel}if(ajustes)o[a]={...o[a],...ajustes};PELEA.b.rehace(l,{individuo,ajustes})}
 function limpia(){const [i,a]=CLAVE[lado];PELEA.o[i]=null;PELEA.o[a]=null;PELEA.repite()}
 const casilla=(v,min,max,f,nombre)=>{const i=document.createElement('input');i.type='number';i.min=min;i.max=max;i.value=v;i.setAttribute('aria-label',nombre);i.onkeydown=e=>e.stopPropagation();i.onchange=()=>{const x=clamp(Math.round(+i.value||0),min,max);i.value=x;f(x)};return i};
 function editor({titulo,elige,grupo,boton}){
  const d=document.createElement('div');d.className='banco';
  const pinta=()=>{
   const l=quien(),yo=lado==='yo',i=l.individuo,otro=PELEA.b.luchadores[yo?1:0],e=l.perfil,sale=document.createElement('p'),t=document.createElement('table');
   const cifras=()=>{for(const k of K){const c=t.querySelector('[data-k='+k+']'),a=l.stats[k],b=n0(l.efectivas[k]);c.textContent=a===b?a:a+' → '+b}sale.textContent='Total base '+S.total(l.perfil.base)+' · esfuerzo '+S.total(l.individuo.ev)+'/'+E.limites.evTotal+' · '+l.masa+' kg'};
   const con=(que,k,v)=>{const x={...l.individuo[que],[k]:v};if(que==='ev'){const pasa=S.total(x)-E.limites.evTotal;if(pasa>0)x[k]=Math.max(0,v-pasa)}toca({individuo:{[que]:x}});if(que==='ev'&&l.individuo.ev[k]!==v)pinta();else cifras()};
   t.innerHTML='<tr><th></th><th>Base</th><th>Ind.</th><th>Esf.</th><th>Vale</th></tr>';
   for(const k of K){const r=t.insertRow(),n=E.claves[k].nombre,h=document.createElement('th');h.textContent=n;r.append(h);r.insertCell().append(casilla(e.base[k],1,255,v=>{toca({ajustes:{base:{...l.perfil.base,[k]:v}}});cifras()},n+', base'));r.insertCell().append(casilla(i.iv[k],0,31,v=>con('iv',k,v),n+', individual'));r.insertCell().append(casilla(i.ev[k],0,252,v=>con('ev',k,v),n+', esfuerzo'));r.insertCell().dataset.k=k}
   const formas=Object.keys(DATOS.pokemon[l.especie].formas||{}),niveles=document.createElement('label');niveles.append('Nivel',casilla(l.nivel,1,100,v=>{toca({individuo:{nivel:v,exp:undefined}});cifras()},'Nivel'));
   const etapa=elige('Subir o bajar',[['','…'],...[...K.slice(1),'precision','evasion'].flatMap(k=>[2,-2].map(n=>[k+':'+n,(E.claves[k]?.nombre||{precision:'Puntería',evasion:'Evasión'}[k])+(n>0?' +2':' −2')])),['0','Quitar todo']],'',x=>{if(!x)return;if(x==='0'){l.etapas={};S.recalcula(PELEA.b,l)}else{const [k,n]=x.split(':');S.etapa(PELEA.b,l,k,+n)}cifras();etapa.querySelector('select').value=''});
   const curva=document.createElement('details');curva.innerHTML='<summary>Cómo crece</summary>';curva.ontoggle=()=>{if(!curva.open)return;curva.querySelector('table')?.remove();const T=document.createElement('table'),N=[5,20,50,80,100],q=N.map(n=>S.calcula(l.perfil.base,{...l.individuo,nivel:n}));T.innerHTML='<tr><th>Nivel</th>'+N.map(n=>'<th>'+n+'</th>').join('')+'</tr>'+K.map(k=>'<tr><th>'+E.claves[k].nombre+'</th>'+q.map(x=>'<td>'+x[k]+'</td>').join('')+'</tr>').join('')+'<tr><th>Exp.</th>'+N.map(n=>'<td>'+n0(S.experiencia(l.perfil.crece,n)/1000)+' mil</td>').join('')+'</tr>';curva.append(T)};
   d.replaceChildren(elige('Cambiar a',[['yo','Ti'],['rival','El rival']],lado,x=>{lado=x;pinta()}),
    elige('Criatura',PELEA.especies().map(x=>[x,DATOS.pokemon[x].nombre]),l.especie,x=>{const [i,a]=CLAVE[lado];PELEA.cambia({[lado]:x,[i]:null,[a]:null})}),niveles,t,sale,
    elige('Naturaleza',Object.entries(E.naturalezas).map(([k,n])=>[k,n.nombre+(n.sube?' (+'+E.claves[n.sube].nombre+' −'+E.claves[n.baja].nombre+')':'')]),i.naturaleza,x=>{toca({individuo:{naturaleza:x}});cifras()}),
    elige('Habilidad',[['','(ninguna)'],...Object.entries(D.habilidades).map(([k,h])=>[k,h.nombre])],l.habilidad||'',x=>{toca({individuo:{habilidad:x||null}});cifras()}),etapa,curva,
    grupo(boton('Igualar niveles',()=>{toca({individuo:{nivel:otro.nivel,exp:undefined}});pinta()}),boton('Como era',limpia)));
   cifras()
  };
  pinta();return [titulo('Criatura'),d]
 }
 // ---- medir ----
 let m=null;const cero=()=>({t0:PELEA.b?.t||0,total:0,ultimo:null,mejor:0,golpes:0,vuelo:null,roto:0,objetos:0,rebota:null,choque:null});
 function oye(b){
  m=cero();const yo=b.luchadores[0],O=(q,f)=>b.avisos.oye(q,f);
  O('impacto',({l,de,h,daño,ef,crit,R})=>{if(de!==yo||l===yo)return;m.total+=daño;m.golpes++;if(h.continuo&&m.ultimo?.mov===h.mov&&b.t-m.ultimo.t<.5){m.ultimo.daño+=daño;m.ultimo.t=b.t;return}m.ultimo={mov:h.mov,daño,l,ef,crit,R,t:b.t};m.vuelo={l,p:V.copia(l.p),v:Math.hypot(l.v.x,l.v.z),lejos:0,alto:0,t:b.t}});
  O('objetoToca',({objeto,fuerza,rebota})=>{if(rebota){m.rebota=objeto;return}m.rebota=null;m.objetos+=fuerza});O('objetoRompe',({objeto})=>{m.roto++;m.rebota=null;m.ultimoRoto=objeto.nombre});
  O('choque',q=>{m.choque=q})
 }
 function sigue(b){const u=m?.vuelo;if(!u||b.t-u.t>2.5)return;u.v=Math.max(u.v,Math.hypot(u.l.v.x,u.l.v.z));u.lejos=Math.max(u.lejos,V.plano(u.l.p,u.p));u.alto=Math.max(u.alto,u.l.p.y-u.p.y)}
 function medidas(b){
  if(!m)return [];const u=m.ultimo,q=['MEDIDAS'],r=b.luchadores[1],t=Math.max(1,b.t-m.t0);
  q.push(u?`último: ${u.mov?.nombre||'golpe'} · daño ${n1(u.daño)} (${n1(u.daño/u.l.max.vida*100)} % de ${u.l.nombre})${u.crit?' · crítico':''}${u.ef!==undefined&&u.ef!==1?' · tipo ×'+u.ef:''}`:'último: nada todavía',m.vuelo?`lo mueve ${n1(m.vuelo.lejos)} m · a ${n1(m.vuelo.v)} m/s · sube ${n1(m.vuelo.alto)} m`:'',`en total ${n1(m.total)} de daño en ${m.golpes} impactos · ${n1(m.total/t)} por segundo · harían falta ${m.total>0?n1(r.max.vida/m.total*t)+' s':'…'}`);
  q.push(`destrozo ${n0(m.objetos)} · cosas rotas ${m.roto}${m.ultimoRoto?' ('+m.ultimoRoto.toLowerCase()+')':''}${m.rebota?' · «'+m.rebota.nombre+'» ni se entera':''}`);
  const o=b.entorno.objetos.filter(o=>o.recibido>0).sort((x,y)=>y.recibido-x.recibido).slice(0,2);for(const x of o)q.push(`${x.nombre.toLowerCase()} (${D.materiales[x.material]?.nombre?.toLowerCase()||x.material}): le queda ${n0(x.vida/x.max*100)} %`);
  if(m.choque)q.push(`choque: ${m.choque.resultado} · energía ${n1(m.choque.energia||0)}`);return [...q.filter(Boolean),'']
 }
 // Los dos, cara a cara: estadísticas de ahora y lo que valen al pelear
 function fuerza(b){
  const [x,y]=b.luchadores,f=(n,p,q)=>n.padEnd(25)+String(p).padStart(8)+String(q).padStart(9),r=(l,k)=>n0(l.efectivas[k]);
  return ['FUERZA',f('',x.nombre.slice(0,8),y.nombre.slice(0,8)),f('Nivel',x.nivel,y.nivel),...K.map(k=>f(E.claves[k].nombre,r(x,k),r(y,k))),...Object.entries(E.derivados).map(([k,q])=>f(q.nombre,x.at[k].toFixed(2),y.at[k].toFixed(2))),f('Empuje al otro (golpe)',S.pulso(x,y,true).toFixed(2),S.pulso(y,x,true).toFixed(2)),f('Empuje al otro (energía)',S.pulso(x,y,false).toFixed(2),S.pulso(y,x,false).toFixed(2)),'']
 }
 return {editor,oye,sigue,medidas,fuerza,cero(){m=cero()},get m(){return m}}
})();

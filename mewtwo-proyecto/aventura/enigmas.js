// Puzles del guion. Un ENIGMA son varios sellos (OBJETO con «enigma: nombre») que hay que tener encendidos a la vez. Cada uno responde a la mano o a una
// piedra lanzada, y se apaga a los segundos que diga «dura». Al completarlo se guarda la nota con el nombre del enigma y empieza su escena.
//   ENIGMAS.enciende(v) · ENIGMAS.lista
const ENIGMAS=(()=>{
 const api={alEncender:null},NOTAS=[392,493.9,587.3,739.99,880,987.8],lista={};
 for(const id in GUION.enigmas){const e=GUION.enigmas[id],q=gente.lista.filter(v=>v.d.enigma===id&&v.brilla),sellos=q.filter(v=>v.d.aspecto==='sello');lista[id]={id,e,sellos,losas:q.filter(v=>v.d.aspecto==='losa'),brillo:0,fin:0}}
 const hecho=E=>!!partida.recuerda(E.id),activo=E=>!hecho(E)&&!E.fin&&cumple(E.e.aparece);
 for(const E of Object.values(lista))for(const v of E.sellos){
  v.queda=0;v.k=0;v.usable=()=>v.d.responde==='mano'&&v.queda<=0&&activo(E);v.usa=()=>enciende(v);v.icono='poder';
  if(v.d.responde==='piedra')LANZA.blancos.push({x:v.x,y:v.y+.3,z:v.z,r:.33,vale:()=>v.esta&&v.queda<=0&&activo(E),da:()=>enciende(v)})
 }
 for(const E of Object.values(lista))for(const v of E.losas)if(!v.d.habla)v.usable=()=>false;
 const de=v=>lista[v.d.enigma];
 function enciende(v){
  const E=de(v);if(!E||v.queda>0||!activo(E))return false;v.queda=E.e.dura||1e9;const n=E.sellos.filter(s=>s.queda>0).length;
  tone(NOTAS[n-1]||880,NOTAS[n-1]||880,.9,.05,'sine');tone((NOTAS[n-1]||880)*2,(NOTAS[n-1]||880)*2,.5,.018,'sine',.04);burst(vec(v.x,v.y-bosque.base+.3,v.z),0xa8dcff,mobile?7:14,1.4);ENTRADAS.vibra?.(18,.4);api.alEncender?.(v,E);
  if(n===E.sellos.length){E.fin=.01;if(E.losas[0]?.lejos<16){clearControls();document.body.classList.add('enigma')}for(const s of E.sellos)s.queda=1e9}return true
 }
 // Al completarlo, la cámara va a la losa mientras se enciende; después, el protagonista está a su lado
 document.head.insertAdjacentHTML('beforeend','<style>.enigma :is(#stick,#pad,#hablar,#hint,#label,#lugar,#rumbo,#meta,#guardado,#punteria){visibility:hidden}</style>');
 const ojo=vec(),foco=vec(),otro=mundo.plano;let plano=0,enLosa=null,giro=0;
 mundo.plano=(dt,mira)=>{
  otro?.(dt,mira);const E=Object.values(lista).find(E=>E.fin&&E.losas.length&&E.losas[0].lejos<16);if(E&&!enLosa){enLosa=E.losas[0];giro=Math.atan2(pos.x-enLosa.x,pos.z-enLosa.z)+.5}
  plano=E?Math.min(1,plano+dt*1.5):0;if(!E){enLosa=null;return}
  const k=smooth(plano),a=giro+E.fin*.09,d=4.1-.25*E.fin,x=enLosa.x+Math.sin(a)*d,z=enLosa.z+Math.cos(a)*d;ojo.set(x,Math.max(enLosa.y+2.1,terreno.altura(x,z)+.6)-bosque.base,z);foco.set(enLosa.x,enLosa.y+.15-bosque.base,enLosa.z);cam.position.lerp(ojo,k);mira.lerp(foco,k)
 };
 function alLado(L){
  const a0=Math.atan2(pos.x-L.x,pos.z-L.z);for(const d of [1.95,2.4])for(const g of [0,.4,-.4,.8,-.8,1.3,-1.3,1.9,-1.9,2.6,PI]){const x=L.x+Math.sin(a0+g)*d,z=L.z+Math.cos(a0+g)*d;if(terreno.cerca(x,z).every(s=>s.gente||s.r<=0||terreno.contacto(s,x,z).d>s.r+.75)){cine.sitio(x,z,true);face=Math.atan2(L.x-x,L.z-z);camYaw=face+PI;resetOrbit();return}}
 }
 function completa(E){
  document.body.classList.remove('enigma');E.fin=0;if(E.losas[0]?.lejos<16)alLado(E.losas[0]);partida.anota(E.id,true);LANZA.suelta();partida.guarda();cuenta(E,E.e.habla)
 }
 // La conversación necesita a alguien delante: quien le acompaña o, si va solo, la losa o el sello más cercano
 function cuenta(E,cual){
  const q=COMPAÑIA.quien;if(q&&Math.hypot(q.x-pos.x,q.z-pos.z)>1.8)COMPAÑIA.acerca();const c=q&&Math.hypot(q.x-pos.x,q.z-pos.z)<6?q:[...E.losas,...E.sellos].sort((a,b)=>a.lejos-b.lejos)[0];
  if(!c||c.lejos>6.5||!dialogo.abre(c,cual))COMPAÑIA.comenta(cual)
 }
 const dibuja=santuario.actualiza;santuario.actualiza=dt=>{
  dibuja(dt);if(paused||!partida.activa||mundo.simula)return;
  for(const E of Object.values(lista)){
   const ya=hecho(E);if(!E.sellos.some(v=>v.lejos<60)&&!E.fin)continue;
   for(const v of E.sellos){
    if(ya)v.queda=1e9;else if(v.queda>1e8&&!E.fin&&E.e.dura)v.queda=0;   // otra partida: vuelve a estar apagado
    if(v.queda>0&&v.queda<1e8&&!dialogo.con&&!mundo.cine){const antes=v.queda;v.queda=Math.max(0,v.queda-dt);if(v.queda<4&&Math.floor(antes*2)!==Math.floor(v.queda*2))tone(300,280,.05,.02,'triangle');if(!v.queda)tone(330,196,.4,.03,'triangle')}
    const q=v.queda>1e8?1:v.queda<=0?v.lejos<16&&activo(E)?.1+.1*Math.sin(simTime*2.2+v.x):0:.35+.65*clamp(v.queda/(E.e.dura||1))-(v.queda<4?.25*(1+Math.sin(v.queda*12.6)):0);v.k=lerp(v.k,q,1-Math.exp(-dt*9));v.brilla(ya?v.k*(.72+.14*Math.sin(simTime*1.3+v.x)):v.k)
   }
   const n=E.sellos.filter(v=>v.queda>0).length/Math.max(1,E.sellos.length);E.brillo=lerp(E.brillo,ya||E.fin>.7?1:n*.4,1-Math.exp(-dt*2.2));for(const v of E.losas)v.brilla(E.brillo*(ya?.75+.2*Math.sin(simTime*1.3):1));
   if(E.fin){E.fin+=dt;if(E.fin<1.2&&E.fin-dt<=.02)[392,587.3,784,1174.7].forEach((f,i)=>tone(f,f,1.6,.04,'sine',i*.12));shake=Math.max(shake,.006*clamp(E.fin));if(E.fin>(E.losas.length?3:1.7)&&!action&&!dialogo.con&&pos.y<floorY()+.1)completa(E)}
  }
 };
 return Object.assign(api,{lista,enciende,activo,cuenta})
})();

// Ir de un sitio a otro que se carga aparte (el bosque y la cueva). Cada mapa dice dónde están sus puertas: MAPA.puertas=[{a:'mapa',x,z,r,vale?,grieta?}].
// Al cruzarla se funde a negro, se guarda la partida con lo de cada lado y el juego vuelve a cargar en el otro. También lo que pasa dentro de la cueva:
// el derrumbe que cierra el atajo y el sonido que llega desde el fondo.
//   VIAJES.va('mapa') · VIAJES.llega: qué hacer al arrancar ('', 'sigue', 'escena' o 'portada')
const VIAJES=(()=>{
 let llega='';try{llega=sessionStorage.getItem('aventura-viaje')||'';sessionStorage.removeItem('aventura-viaje')}catch{}if(!llega&&CORTES.vuelve)llega='sigue';
 document.head.insertAdjacentHTML('beforeend','<style>#pasoOscuro{position:fixed;inset:0;z-index:60;background:#07090d;opacity:0;pointer-events:none;transition:opacity .55s ease-in}#pasoOscuro.ve{opacity:1;pointer-events:auto}</style>');
 const velo=document.createElement('div');velo.id='pasoOscuro';document.body.append(velo);
 let yendo=false;const libre=()=>partida.activa&&!yendo&&!paused&&!mundo.cine&&!mundo.simula&&!dialogo.con;
 const oscurece=hace=>{yendo=true;clearControls();velo.classList.add('ve');document.exitPointerLock?.();setTimeout(hace,GUI_calma()?60:600)},GUI_calma=()=>typeof GUI!=='undefined'&&GUI.calma;
 // luego: abrir otro mapa distinto (menú de pruebas)
 function va(id,{luego}={}){
  if(yendo)return;const d=partida.foto(),vuelta=a=>Math.atan2(Math.sin(a+PI),Math.cos(a+PI));
  if(DENTRO){delete d.donde;if(d.cueva)d.cueva={lugares:d.cueva.lugares};d.cara=vuelta(d.cara);d.camara={...d.camara,giro:d.cara+PI,alza:.12}}   // se sale por donde se entró, mirando hacia fuera
  else{d.donde=id;d.cueva={lugares:partida.dentro?.lugares||[]}}
  oscurece(()=>partida.muda(luego||id,d))
 }
 // Pasar de día a noche o al revés: el juego vuelve a cargar en el mismo sitio, con otra luz
 const NOTA_NOCHE='aventura-noche-va';let yaCambio=false;try{yaCambio=!!sessionStorage.getItem(NOTA_NOCHE);sessionStorage.removeItem(NOTA_NOCHE);sessionStorage.removeItem('aventura-noche')}catch{}
 function hora(noche,como='sigue'){partida.anota('noche',noche?true:undefined);if(!DENTRO&&noche!==NOCHE&&!yendo)recarga(como)}
 const recarga=como=>oscurece(()=>{const d=partida.foto();try{sessionStorage.setItem(NOTA_NOCHE,'1');sessionStorage.setItem('aventura-noche',d.historia.noche?'1':'0')}catch{}partida.muda(MAPA.id,d,como)});
 // Empezar otra partida desde dentro: vuelve al bosque y allí empieza la escena
 function deCero(){oscurece(()=>{const v=partida.foto(),C=MAPAS[MAPA.dentro].CRATER;partida.aparta(v);partida.muda(MAPA.dentro,{...v,id:Date.now().toString(36)+'-n',creada:Date.now(),tiempo:0,x:C.x,z:C.z,cara:-.5,camara:{giro:-.5+PI,alza:.27,lejos:4.14},lugares:[],historia:{},donde:undefined,cueva:undefined,personaje:'astreo',forma:null,energia:100},'escena')})}

 // ---- puertas ----
 const puertas=(MAPA.puertas||[]).filter(p=>p.a!=='cueva'||window.SITIOS_AVENTURA?.has('cueva')).map(p=>({...p,lejos:false}));
 // La grieta del fondo de la cueva pequeña: una mancha oscura que sigue la pared. Solo está cuando se puede pasar
 for(const p of puertas)if(p.grieta){
  const {x,z}=p.grieta,nu=12,nv=16,P=[],K=[],ix=[],v=vec();for(let j=0;j<=nv;j++)for(let i=0;i<=nu;i++){const u=i/nu*2-1,w=j/nv,X=x+u*1.15,Z=z-w*1.5,g=terreno.gradiente(X,Z);v.set(-g.x,1,-g.z).normalize();P.push(X+v.x*.07,terreno.altura(X,Z)+v.y*.07,Z+v.z*.07);K.push(u,w);if(i<nu&&j<nv){const a=j*(nu+1)+i;ix.push(a,a+1,a+nu+1,a+1,a+nu+2,a+nu+1)}}
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setAttribute('k',new T.Float32BufferAttribute(K,2));g.setIndex(ix);
  const o=mesh(g,new T.ShaderMaterial({transparent:true,depthWrite:false,side:T.DoubleSide,uniforms:{detalle:{value:terreno.detalle}},vertexShader:'attribute vec2 k;varying vec2 q;void main(){q=k;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
   fragmentShader:'varying vec2 q;uniform sampler2D detalle;void main(){float n=texture2D(detalle,vec2(q.y*.31+.2,.4)).a-.5,m=texture2D(detalle,q*vec2(.35,.5)+.1).b-.5,an=mix(.62,.10,smoothstep(.15,1.,q.y))+m*.22,d=abs(q.x+n*.5*q.y)-an,a=smoothstep(.10,-.06,d)*smoothstep(1.,.86,q.y);if(a<.02)discard;gl_FragColor=vec4(mix(vec3(.045,.05,.055),vec3(.006,.008,.012),smoothstep(.0,-.25,d)),a);\n#include <colorspace_fragment>\n}'}),bosque.grupo);o.renderOrder=3;o.visible=false;p.malla=o
 }

 // ---- dentro de la cueva ----
 let empuja=0,late=2;
 const D=CUEVA_.derrumbe;if(D&&partida.recuerda('cueva-atajo'))D.abre(true);
 function cueva(dt){
  // las piedras del atajo ceden si se empujan desde el lado de dentro
  if(!D.abierto){const a=pos.x-D.x,b=pos.z-D.z,d=Math.hypot(a,b),lado=a*D.dx+b*D.dz,anda=vel.length()>.25||Object.values(keys).some(v=>v);empuja=d<2.7&&lado<-.4&&anda&&Math.sin(face)*D.dx+Math.cos(face)*D.dz>.35?empuja+dt:Math.max(0,empuja-dt*2);
   if(empuja>.25&&empuja-dt<=.25){hiss(.25,700,160,.16);espacio.tiembla(18)}if(empuja>1){D.abre();partida.anota('cueva-atajo',true)}}
  // un sonido grave y lento, siempre desde el mismo sitio: más seguido y más claro cuanto más cerca
  const q=MAPA.pulso;if(q&&(late-=dt)<=0){const d=Math.hypot(q.x-pos.x,q.z-pos.z),k=clamp(1-d/q.alcance);late=k?lerp(4.4,1.5,k**.8):2;if(k)espacio.suena('pulso',{x:q.x,y:terreno.altura(q.x,q.z)+1,z:q.z,vol:.95,alcance:q.alcance*1.25,moja:1.6});if(d<15)espacio.tiembla(Math.round(9+13*(1-d/15)))}
 }
 let mal=false;const dibuja=santuario.actualiza;santuario.actualiza=dt=>{
  dibuja(dt);if(paused)return;
  if(!DENTRO&&!yaCambio&&libre()&&NOCHE!==!!partida.recuerda('noche')){recarga('sigue');return}   // se ha cargado otra partida, con otra hora
  for(const p of puertas){const si=!p.vale||!!p.vale(),d=Math.hypot(pos.x-p.x,pos.z-p.z);if(p.malla)p.malla.visible=si&&d<40;if(!libre()||mal)continue;if(d>p.r+.9)p.lejos=true;else if(si&&p.lejos&&d<p.r&&Math.abs(bosque.base+pos.y-terreno.altura(p.x,p.z))<2.6){p.lejos=false;va(p.a)}}
  if(DENTRO&&!mundo.cine)cueva(Math.min(dt,.1))
 };
 return {va,hora,recarga,deCero,llega,puertas,get yendo(){return yendo}}
})();

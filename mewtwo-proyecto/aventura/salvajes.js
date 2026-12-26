// Los salvajes del guion. «salvaje: 5 m» en un PERSONAJE: al ver llegar al jugador se pone alerta, va hacia él y empieza su escena («habla») sin que nadie le hable.
// Si se le dice que no, le deja en paz hasta que el jugador se aleja y vuelve. «[pelea Fulano nivel 3 -> gana, pierde]» es una pelea de la historia en ese mismo sitio:
// da experiencia, deja la nota «salvaje-<id>» ('gana' o 'pierde') y al terminar sigue por la escena que toque. A quien ya has vencido no vuelve a retar.
//   SALVAJES.pelea(v,{nivel,gana,pierde}) · SALVAJES.reta(v)
const SALVAJES=(()=>{
 const nota=v=>'salvaje-'+v.d.id,animo=(v,alerta,miedo=0)=>{if(v.actor?.animo)Object.assign(v.actor.animo,{alerta,miedo})};let tras=null;
 const libre=()=>partida.activa&&!paused&&!mundo.cine&&!mundo.simula&&!dialogo.con&&!mundo.lleva;
 const alcanza=()=>pos.y<floorY()+.3&&!levitate&&mundo.nado<.3;
 // Hacia dónde dar el siguiente paso para llegar al jugador rodeando troncos, rocas y agua. null: por aquí no hay manera
 function rumbo(v){
  const a=Math.atan2(pos.x-v.x,pos.z-v.z),fin=v.lejos-v.radio-.5,l=v.acecha.lado||1;
  for(const g of [0,.45,-.45,.9,-.9,1.35,-1.35,1.8,-1.8]){const w=a+g*l;let bien=true;for(const d of [.3,.65,1.05,1.5])if(d<fin&&!gente.pisable(v,v.x+Math.sin(w)*d,v.z+Math.cos(w)*d)){bien=false;break}if(bien){if(g)v.acecha.lado=Math.sign(g*l);return w}}
  return null
 }
 const prisa=(v,k,n)=>v.ficha.capacidades.paseo?v.ficha.capacidades.paseo*n:v.ficha.velocidad*k;   // al ir hacia alguien: al trote, no a la carrera
 const suelta=v=>{v.mando=null;v.casa=v.cara;v.destino=null;v.quieto=2+2*Math.random();v.acecha=null;animo(v,0);gente.coloca(v)};
 // Lo que hace desde que ve al jugador hasta que le alcanza
 function acecha(v,dt){
  const a=v.acecha,vuela=v.ficha.capacidades.vuela&&!v.flota,cerca=v.radio+fichaJugador().cuerpo.radio+.95;a.t+=dt;animo(v,1);
  if((a.mira-=dt)<0){a.mira=.15;a.va=rumbo(v)}
  // Primero se planta y avisa; luego va
  const va=a.t>.9&&a.va!==null&&v.lejos>cerca,L=Math.max(.7,v.lejos-cerca+.05);gente.guia(v,{x:va?v.x+Math.sin(a.va)*L:v.x,z:va?v.z+Math.cos(a.va)*L:v.z,vel:prisa(v,.62,3.2),frena:.6,mira:pos,gira:9,alza:vuela&&v.lejos>cerca+.7?.75:0},dt);
  if(!libre()){if(!dialogo.con&&!mundo.simula)suelta(v);return}
  if(v.lejos>v.d.salvaje*1.7+1||a.t>14||Math.hypot(v.x-v.x0,v.z-v.z0)>v.d.salvaje+v.pasea+6){suelta(v);v.harto=true;return}
  if(a.t>.7&&v.alza<.05&&v.lejos<cerca+.75&&alcanza()){suelta(v);v.harto=true;dialogo.abre(v)}
 }
 function reta(v){if(v.mando||!v.actor)return false;v.acecha={t:0,mira:0,va:null};v.mando=acecha;v.actor.playVoice('hm',.75);tone(392,294,.22,.03,'triangle');return true}
 function vigila(){
  for(const v of gente.lista){
   if(!v.d.salvaje||!v.esta||!v.puesto||v.compaña)continue;
   if(v.harto){if(v.lejos>v.d.salvaje*1.7+2)v.harto=false;continue}
   if(!v.mando&&v.lejos<v.d.salvaje&&alcanza()&&partida.recuerda(nota(v))!=='gana'&&cumple(v.d.retaSi)&&reta(v))return
  }
 }
 // Quien viaja contigo se aparta de la pelea y no la pierde de vista
 function mirona(v,dt){
  const a=PELEA.yo?.p,b=PELEA.rival?.p;if(!a||!b)return;const m={x:(a.x+b.x)/2,z:(a.z+b.z)/2},dx=v.x-m.x,dz=v.z-m.z,d=Math.hypot(dx,dz)||1,cerca=Math.min(Math.hypot(v.x-a.x,v.z-a.z),Math.hypot(v.x-b.x,v.z-b.z));
  if(cerca<2.4||d>8.5){const r=cerca<2.4?d+2:6;for(const g of [0,.6,-.6,1.2,-1.2]){const w=Math.atan2(dx,dz)+g,x=m.x+Math.sin(w)*r,z=m.z+Math.cos(w)*r;if(gente.pisable(v,x,z)){v.huye={x,z};break}}}
  const f=gente.guia(v,v.huye?{...v.huye,vel:2.6,frena:.6,mira:m}:{mira:m},dt);if(v.huye&&f<.15)v.huye=null
 }
 // Después de pelear: se sacude el mareo, se acerca (o se le acerca uno) y sigue la escena
 function vuelve(v,dt){
  const q=tras;if(!q||q.v!==v){suelta(v);return}q.t+=dt;v.aturdido=q.gana?.9*clamp(1.5-q.t):0;animo(v,q.gana?0:.7,q.gana?.6:0);const cerca=v.radio+fichaJugador().cuerpo.radio+1,va=q.t>(q.gana?1.5:.5)&&v.lejos>cerca&&q.t<9;
  gente.guia(v,{x:va?pos.x:v.x,z:va?pos.z:v.z,vel:prisa(v,.5,2.2),frena:.6,mira:pos},dt);
  if(!libre()||q.t<(q.gana?1.7:.9)||v.lejos>cerca+.3&&q.t<9)return;
  tras=null;v.aturdido=0;suelta(v);if(v.lejos<6.5)dialogo.abre(v,q.escena)
 }
 function pelea(v,{nivel=3,gana,pierde}){
  if(!v?.ficha||PELEA.activa||!PELEA.especies().includes(v.d.pokemon))return false;
  const movs=ENSEÑA.movimientos(),nuevo=movs.length>0&&!partida.recuerda('peleo-con-ataque');   // la primera pelea con un ataque nuevo enseña a usarlo
  const con=COMPAÑIA.quien,quien=idJugador(),yo=PELEA.especies().includes(quien)?quien:'astreo',otra=partida.recuerda(nota(v));if(con&&con!==v){con.publico=true;con.mando=mirona;con.huye=null}
  // Con sitio entre los dos: si estaban hablando pegados, el salvaje da un paso atrás
  const a=Math.atan2(v.x-pos.x,v.z-pos.z);let p={x:v.x,z:v.z};for(const g of [0,.4,-.4,.8,-.8,1.3,-1.3]){const x=pos.x+Math.sin(a+g)*2.8,z=pos.z+Math.cos(a+g)*2.8;if(gente.pisable(v,x,z)){p={x,z};break}}
  v.mando=null;v.acecha=null;v.fuera=true;gente.coloca(v);
  return PELEA.empieza({fuerza:true,yo,rival:v.d.pokemon,lugar:{id:'salvaje-'+v.d.id,nombre:v.nombre,x:(pos.x+p.x)/2,z:(pos.z+p.z)/2,objetos:[]},puestos:[{x:pos.x,z:pos.z},p],nombre:prota.nombre||'Tú',
   movs:yo==='astreo'?movs:null,nivel:nivel<8&&otra!=='gana'?'novato':'normal',nivelRival:nivel,cuenta:true,tutorial:yo==='astreo'&&nuevo?'ataque':false,alAprender(){partida.anota('peleo-con-ataque',true)},
   alAcabar(si,r){
    if(con){con.publico=false;con.mando=null;con.huye=null}Object.assign(v,{fuera:false,x:r.x,z:r.z,cara:Math.atan2(pos.x-r.x,pos.z-r.z),alza:0,vy:0,va:0,salta:false,brinca:null,harto:true,talla:1});gente.coloca(v);
    if(si||otra!=='gana')partida.anota(nota(v),si?'gana':'pierde');tras={v,t:0,gana:si,escena:si?gana:pierde};v.mando=vuelve;partida.guarda()
   }})
 }
 let reloj=0,era='';const dibuja=santuario.actualiza;santuario.actualiza=dt=>{
  if(partida.activa){const id=partida.foto().id;if(id!==era){era=id;tras=null;for(const v of gente.lista)if(v.d.salvaje){v.harto=false;v.aturdido=0;if(v.mando===acecha||v.mando===vuelve)suelta(v)}}}
  dibuja(dt);if(!libre()||tras)return;if((reloj-=dt)<0){reloj=.2;vigila()}
 };
 return {pelea,reta,get tras(){return tras}}
})();

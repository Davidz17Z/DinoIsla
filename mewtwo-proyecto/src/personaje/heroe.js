let isCharm=true,classic=false,joyTime=-100;
 const charmStep=(v,k)=>play(efectosJugador().sonidos.paso,.85*v,(k?.96:1.05)*(.97+.06*Math.random()));
 function greet(){if(paused||action||run>.1||pos.y>.04)return;joyTime=simTime;say(FICHA('charmander').saludo||'¡Charmander!',.95);voz.say(['saludo1','saludo2','saludo3'],{prio:3,vol:.7});tone(514,758,.116,.061);tone(752,984,.179,.051,'sine',.124)}
 
const formGeo=[];
function originalHero(){return makeRig(recurso('__MALLA_BLINDADA__'))}
const mallaClasica=recurso('__MALLA_CLASICA__'),hero=makeRig(mallaClasica,true),player=hero.rig;
// Proporciones de Mewtwo (las dos formas), después del bind para no tocar malla, esqueleto ni pesos:
// cabeza más pequeña y cintura y cuello más largos. Lo que baja la cabeza (.525 × (1-CABEZA)) se reparte
// entre CINTURA y CUELLO para que la altura siga siendo la misma (2 m).
const CABEZA=.74,CINTURA=.085,CUELLO=.525*(1-CABEZA)-CINTURA;
hero.neck.scale.setScalar(CABEZA);hero.body.position.y+=CINTURA;hero.neck.position.y+=CUELLO;
formGeo[1]=hero.geo;const actualizarMirada=crearParpadeo(hero.geo,mobile);scene.add(player);const fight=createCombat(hero);let fightPitch=0;
 const mallaCharmander=recurso('__MALLA_CHARMANDER__'),dragon=createCharmander(T,mallaCharmander,salamanderSkin);
 function metersFor(geometry,meters){
   const box=new T.Box3().setFromBufferAttribute(geometry.attributes.position);
   return meters/(box.max.y-box.min.y);
 }
 const drScale=metersFor(dragon.geo,FICHA('charmander').altura);
 dragon.rig.scale.setScalar(drScale);player.add(dragon.rig);const pyro=makePyro(dragon);
 

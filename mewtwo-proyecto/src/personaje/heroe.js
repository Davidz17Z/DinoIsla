let isCharm=true,classic=false,joyTime=-100;
 const charmStep=(v,k)=>play('step',v,k?1.13:1.25);
 function greet(){if(paused||action||run>.1||pos.y>.04)return;joyTime=simTime;say('¡Charmander!',.95);voz.say(['saludo1','saludo2','saludo3'],{prio:3,vol:.7});tone(514,758,.116,.061);tone(752,984,.179,.051,'sine',.124)}
 
const formGeo=[];
function originalHero(){return makeRig(Uint8Array.from(atob('__MALLA_BLINDADA__'),x=>x.charCodeAt(0)))}
const hero=makeRig(Uint8Array.from(atob('__MALLA_CLASICA__'),x=>x.charCodeAt(0)),true),player=hero.rig;
formGeo[1]=hero.geo;const actualizarMirada=crearParpadeo(hero.geo,mobile);scene.add(player);const fight=createCombat(hero);let fightPitch=0;
 const dragon=createCharmander(T,Uint8Array.from(atob('__MALLA_CHARMANDER__'),x=>x.charCodeAt(0)),salamanderSkin);
 function metersFor(geometry,meters){
   const box=new T.Box3().setFromBufferAttribute(geometry.attributes.position);
   return meters/(box.max.y-box.min.y);
 }
 const drScale=metersFor(dragon.geo,.60);
 dragon.rig.scale.setScalar(drScale);player.add(dragon.rig);const pyro=makePyro(dragon);
 

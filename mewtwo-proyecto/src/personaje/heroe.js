let classic=true;
const formGeo=[];
function originalHero(){return makeRig(Uint8Array.from(atob('__MALLA_BLINDADA__'),x=>x.charCodeAt(0)))}
const hero=makeRig(Uint8Array.from(atob('__MALLA_CLASICA__'),x=>x.charCodeAt(0)),true),player=hero.rig;
formGeo[1]=hero.geo;const actualizarMirada=crearParpadeo(hero.geo,mobile);scene.add(player);const fight=createCombat(hero);let fightPitch=0;

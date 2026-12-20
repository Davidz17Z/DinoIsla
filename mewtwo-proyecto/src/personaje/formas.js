(function(){
 const chip=document.querySelector('.id');
 if(!mobile)$('swap').textContent+='  (B)';
 chip.title='Cambiar de forma (B)';chip.setAttribute('role','button');chip.tabIndex=0;
 function switchForm(){
  classic=!classic;
  if(!formGeo[+classic]){const old=originalHero();formGeo[0]=old.geo;old.obj.material.dispose();old.obj.skeleton.dispose()}
  hero.geo=hero.obj.geometry=formGeo[+classic];
  player.userData.matchTail();
  $('formName').textContent=classic?'CLÁSICO':'BLINDADO';
  $('swap').textContent=classic?'Cambiar a Mewtwo con armadura':'Cambiar a Mewtwo clásico';
  if(!mobile)$('swap').textContent+='  (B)';
  say(classic?'Mewtwo clásico':'Mewtwo con armadura',1);
 }
 chip.onclick=$('swap').onclick=switchForm;
 addEventListener('keydown',e=>{if(!e.repeat&&(e.code==='KeyB'||(e.target===chip&&e.key==='Enter')))switchForm()})
})();

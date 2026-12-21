let energyLabel=-1;function hud(){
 if(audio&&master&&!muted){loopSound('room',.32);loopSound('beam',beamGroup.visible?.42:0,1+.06*Math.sin(simTime*2.3));loopSound('hover',levitate||(keys.Space&&pos.y>.3)?.08+.12*flight:0,1+.25*clamp(vy*.3,-1,1))}
 $('fill').style.transform='scaleX('+energy*.01+')';if(energyLabel!==Math.floor(energy))$('amount').textContent=(energyLabel=Math.floor(energy))+' / 100';
 $('label').style.opacity=simTime<noticeUntil?1:0;if(simTime>noticeUntil&&$('hint').style.opacity)$('hint').style.opacity=0;
 buttons.forEach((b,i)=>{
  let flag=action?.btn===i,f=cd[i]/skills[i][4];b.classList.toggle('active',flag);
  b.querySelector('i').style.transform='scaleY('+(flag?0:f)+')';
  let text=flag?'':cd[i]>.13?cd[i].toFixed(1):skills[i][3]>energy?(isCharm?'---':'PSI'):'';if(b.lastChild.textContent!==text)b.lastChild.textContent=text;
 })
}

let energyLabel=-1,energyFill=-1;const barCache=new Map();function hud(){
 rival.hud();
 if(audio&&master&&!muted){loopSound('room',mundo.abierto?0:.32);loopSound('beam',beamGroup.visible?.42:0,1+.06*Math.sin(simTime*2.3));loopSound('hover',!fichaJugador().capacidades.levita?0:(levitate||(keys.Space&&pos.y>floorY()+.3)?.08+.12*flight:.035+.03*run)*(mundo.abierto?.3:1),mundo.abierto?.8+.04*clamp(vy*.1,-1,1):1+.25*clamp(vy*.3,-1,1))}
 const ef=Math.round(energy*2)/200;if(ef!==energyFill){energyFill=ef;$('fill').style.transform='scaleX('+ef+')'}if(energyLabel!==Math.floor(energy))$('amount').textContent=(energyLabel=Math.floor(energy))+' / 100';
 const lo=simTime<noticeUntil?'1':'0';if($('label').style.opacity!==lo)$('label').style.opacity=lo;if(simTime>noticeUntil&&$('hint').style.opacity)$('hint').style.opacity=0;
 buttons.forEach((b,i)=>{
  let flag=action?.btn===i,f=cd[i]/skills[i][4];b.classList.toggle('active',flag);
  const fy=flag?0:Math.round(f*60)/60;if(barCache.get(b)!==fy){barCache.set(b,fy);b.querySelector('i').style.transform='scaleY('+fy+')'}
  let text=flag?'':cd[i]>.13?cd[i].toFixed(1):skills[i][3]>energy?fichaJugador().unidadEnergia||'---':'';if(b.lastChild.textContent!==text)b.lastChild.textContent=text;
 })
}

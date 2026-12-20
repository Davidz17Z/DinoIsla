function reset(){fight.reset();fightPitch=0;
 pos.set(0,0,0);vel.set(0,0,0);levitate=false;$('levitate')?.classList.remove('on');yawRate=vy=flight=run=phase=airTime=shake=dashCD=land=combo=comboTime=0;energy=100;action=queue=null;face=.137;camYaw=-.27;pitch=camPitch=.176;dist=4.14;cd.fill(0);clearControls();look.set(0,.85,0);
 embers.forEach(q=>q.life=0);tracePath.length=0;fx.splice(0).forEach(q=>remove(q.o));balls.splice(0).forEach(q=>remove(q.o));say('Centro de la sala')
}

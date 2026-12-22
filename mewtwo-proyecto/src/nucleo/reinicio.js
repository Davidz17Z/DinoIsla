function reset(){rival.reset();joyTime=-100;chargeMix=0;aura.reset();voz.stop();pyro.reset();dragon.reset();fight.reset();fightPitch=0;
 fractures.reset();actoresJugador.regigigas?.reset();cuerpoJugador.bajo=0;cuerpoJugador.objetivo=null;
 pos.set(0,0,0);vel.set(0,0,0);levitate=false;$('levitate')?.classList.remove('on');yawRate=vy=flight=run=phase=airTime=shake=dashCD=land=combo=comboTime=0;energy=100;action=queue=null;face=isCharm?-.19:.137;camYaw=isCharm?.19:-.27;pitch=camPitch=isCharm?.123:.176;dist=4.14;cd.fill(0);clearControls();look.set(0,.85,0);resetOrbit();
 embers.forEach(q=>q.life=0);tracePath.length=0;fx.splice(0).forEach(q=>remove(q.o));balls.splice(0).forEach(q=>remove(q.o));say('Centro de la sala')
}

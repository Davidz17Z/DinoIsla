function reset(){guardia.reinicia();magiaHada.limpia();rival.reset();joyTime=-100;chargeMix=0;fightPitch=0;actorJugador().sale();for(const a of Object.values(actoresJugador))a.reset();
 fractures.reset();cuerpoJugador.bajo=0;cuerpoJugador.objetivo=null;
 pos.set(mundo.inicio[0],0,mundo.inicio[1]);vel.set(0,0,0);levitate=false;$('levitate')?.classList.remove('on');yawRate=vy=preparaSalto=flight=run=phase=airTime=shake=dashCD=land=combo=comboTime=0;energy=100;action=queue=null;[face,camYaw,pitch]=camaraDe(fichaJugador()).inicio;camPitch=pitch;dist=4.14;cd.fill(0);clearControls();look.set(pos.x,.85,pos.z);resetOrbit();
 embers.forEach(q=>q.life=0);tracePath.length=0;fx.splice(0).forEach(q=>remove(q.o));balls.splice(0).forEach(q=>remove(q.o));say(mundo.centro)
}

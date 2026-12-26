const COMBO=['jab','cross','upper','kick','tail'];
function attack(i){
 if(mundo.pulsa?.(i))return;
 if(paused||rival.down())return;
 if(action){
  if(i!==action.btn||i===0)queue={i,until:simTime+Math.max(.32,action.dur*(peel(action)-action.p)+.185)};
  return
 }
 if(i<0&&dashCD>0)return;
 const cap=fichaJugador().capacidades;
 let [key,title,id,cost,delay]=skills[i]||['','Esquiva','dash',0,0],mi=i,quick=1;
 if(cd[i]>.01){say('Recargando',.42);return}
 if(energy<cost){say('Energía insuficiente',.5);tone(120,68,.19);return}
 if(i===0){if(simTime>comboTime)combo=0;id=COMBO[combo];mi=[0,0,0,1,2][combo];quick=[1.14,1.14,1.12,1.24,1.26][combo];title=(ATQ(id).nombre||id)+(cap.cuentaCombo?' · '+(combo+1):'');combo=(combo+1)%5;comboTime=simTime+(combo?1.1:.2)}
 if(cap.ventanaCombo)comboTime=simTime+cap.ventanaCombo;   // golpes lentos: más tiempo para seguir el combo
 joyTime=-100;
 if(i===-1)dashCD=DATOS.combate.esquiva.recarga;
 energy-=cost;if(i>=0)cd[i]=delay;
 action={i:mi,btn:i,id,p:0,age:0,fired:false,c:0,dur:ATQ(id).duracion??moves[id][0]/quick,hit:moves[id][1],propio:i<3||efectoPropio(actorJugador(),ATQ(id)),yaw:face,elev:aim?-pitch+.125:0,prev:null};
 // voz y sonidos propios del personaje al empezar el ataque; la probabilidad la aplica quien lo controla
 guardia.iniciar(action);
 actorJugador().attack(id,action,(tipo,vol,prob=1)=>{if(Math.random()<=prob)actorJugador().playVoice(tipo,vol)});
 if(i===3||i===4){const d=aimVector();action.goal=wallHit(cam.position,d).point;action.gyaw=Math.atan2(d.x,d.z)}
 rival.assist(action);
 say(title,.5);if(i>=3&&!(actorJugador().efectosPropios&&action.propio))play(efectosJugador().sonidos.carga,.78,1.04-i*.025);else if(i>=0&&i<3){play(efectosJugador().sonidos.aire,.84,{jab:1.43,cross:1.3,upper:1,kick:.88,tail:.74}[id]);if(mi>0||id==='upper')play(efectosJugador().sonidos.impulso,.5,{upper:1.15,kick:1,tail:.82}[id])}
 if(i<0)hiss(.34,890,180,.39);$('hint').style.opacity=0
}
function setLevitate(v){if(v&&rival.down())return;if(!fichaJugador().capacidades.levita&&!fichaJugador().capacidades.vuela){saluda();return}if(!v&&levitate&&mundo.posa?.()){$('levitate')?.classList.remove('on');tone(620,250,.22,.05,'triangle');return}levitate=v;if(v&&pos.y<floorY()+.023){jumpNow();jumpHold=false}say(v?'Levitación activada':'Levitación desactivada',.9);tone(v?330:620,v?760:250,.22,.07,'triangle');$('levitate')?.classList.toggle('on',v)}
// Salto variable: sale con el impulso máximo y, si se suelta pronto, se corta (simulacion.js). Más tiempo pulsado = más alto.
// Con «preparaSalto» en la ficha, antes de despegar se agacha para coger impulso; corriendo, casi nada: ya lleva el impulso puesto.
function jumpNow(){
 if(rival.down()||preparaSalto>0)return;waitSpace=true;
 const t=(fichaJugador().capacidades?.preparaSalto||0)*(1-.5*clamp(vel.length()/fichaJugador().velocidad));
 if(t>.02&&!levitate)preparaSalto=duraPrepara=t;else despega()
}
function despega(){preparaSalto=0;vy=(fichaJugador().capacidades?.salto??6.4)*(mundo.nado>.5&&fichaJugador().capacidades.velocidadNado?1+.07*vel.length():1);jumpHold=true;airTime=0;play(efectosJugador().sonidos.aire,mundo.polvo?.45:.74,.76);if(mundo.polvo)mundo.polvo(2.6);else ring(pos.clone().add(vec(0,.016,0)),UP,efectosJugador().salto,efectosJugador().anilloSalto??.84)}
// Saludo del personaje (F o su botón): cada uno pone su voz y su gesto (instancia.saludo); el texto sale de la ficha.
function saluda(){
 const s=actorJugador().saludo,f=fichaJugador();
 if(!s||paused||action||run>.1||pos.y>floorY()+.04||simTime-joyTime<(s.espera||0))return;
 const suyo=mundo.nombre?.(),dice=suyo===undefined?f.saludo||'¡'+f.nombre+'!':suyo&&'¡'+suyo+'!';   // en la historia, el protagonista solo dice el nombre que ya tenga
 unlock();joyTime=simTime;if(dice)say(dice,s.aviso??.95);s.hace()
}

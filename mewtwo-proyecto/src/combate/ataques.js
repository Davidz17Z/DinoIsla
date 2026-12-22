const COMBO=['jab','cross','upper','kick','tail'];
function attack(i){
 if(paused||rival.down())return;
 if(action){
  if(i!==action.btn||i===0)queue={i,until:simTime+Math.max(.32,action.dur*(peel(action)-action.p)+.185)};
  return
 }
 if(i<0&&dashCD>0)return;
 let [key,title,id,cost,delay]=skills[i]||['','Esquiva','dash',0,0],mi=i,quick=1;
 if(cd[i]>.01){say('Recargando',.42);return}
 if(energy<cost){say('Energía insuficiente',.5);tone(120,68,.19);return}
 if(i===0){if(simTime>comboTime)combo=0;id=COMBO[combo];mi=[0,0,0,1,2][combo];quick=[1.14,1.14,1.12,1.24,1.26][combo];title=(ATQ(id).nombre||id)+' · '+(combo+1);combo=(combo+1)%5;comboTime=simTime+(combo?1.1:.2)}
 if(isTitan){comboTime=simTime+1.54;joyTime=-100;title=ATQ(id).nombre}
 if(isCharm){joyTime=-100;title=ATQ(id).nombre||title}
 if(i===-1)dashCD=DATOS.combate.esquiva.recarga;
 energy-=cost;if(i>=0)cd[i]=delay;
 action={i:mi,btn:i,id,p:0,age:0,fired:false,c:0,dur:ATQ(id).duracion??moves[id][0]/quick,hit:moves[id][1],yaw:face,elev:aim?-pitch+.125:0,prev:null};
 if(isTitan)actorJugador().attack(id,action);
 else if(isCharm)voz.ataque(id,action);
 else{const v={jab:['hm',.3,.45],cross:['hm',.32,.5],upper:['ha',.4,.8],kick:['ha',.42,.8],tail:['hah',.45,.9],dash:['hm',.26,.35]}[id];if(v)mewVoz(...v)}
 if(i===3||i===4){const d=aimVector();action.goal=wallHit(cam.position,d).point;action.gyaw=Math.atan2(d.x,d.z)}
 rival.assist(action);
 say(title,.5);if(isCharm&&i>=3){hiss(.312,622,1911,.13);tone(132,292,.22,.054)}else if(i>=3)play(efectosJugador().sonidos.carga,.78,1.04-i*.025);else if(i>=0){play(efectosJugador().sonidos.aire,.84,{jab:1.43,cross:1.3,upper:1,kick:.88,tail:.74}[id]);if(mi>0||id==='upper')play(efectosJugador().sonidos.impulso,.5,{upper:1.15,kick:1,tail:.82}[id])}
 if(i<0)hiss(.34,890,180,.39);$('hint').style.opacity=0
}
function setLevitate(v){if(isTitan){titanCall();return}if(isCharm){greet();return}levitate=v;if(v&&pos.y<floorY()+.023){jumpNow();jumpHold=false}say(v?'Levitación activada':'Levitación desactivada',.9);tone(v?330:620,v?760:250,.22,.07,'triangle');$('levitate')?.classList.toggle('on',v)}
// Salto variable: sale con el impulso máximo y, si se suelta pronto, se corta (simulacion.js). Más tiempo pulsado = más alto.
function jumpNow(){vy=fichaJugador().capacidades?.salto??(isCharm?4.55:6.4);jumpHold=true;airTime=0;waitSpace=true;play(efectosJugador().sonidos.aire,.74,.76);ring(pos.clone().add(vec(0,.016,0)),UP,efectosJugador().salto,isCharm?.334:.84)}

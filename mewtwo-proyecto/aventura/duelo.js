// Peleas dentro del mundo: el jugador contra un personaje del guion, sin salir del bosque. Quién pelea, cuándo y qué pasa después lo dice
// la escena que la empieza: duelo.empieza(gente.busca('Fulano'),{vida,daño,x,z,radio,alGanar,alPerder}). Las barras están en interfaz-duelo.js.
// El rival avisa siempre antes de pegar, se puede esquivar (impulso) o saltar por encima lo que va bajo, y después de atacar se cansa un momento.
const duelo=(()=>{
 let D=null,lento=0;const J={vida:100,max:100,golpe:0,cae:0},A=vec(),B=vec(),dir=vec();
 const angulo=(a,b)=>Math.atan2(Math.sin(a-b),Math.cos(a-b)),altoSuelo=()=>pos.y-floorY(),rabia=()=>D.vida<D.max*.45?1:0;
 // Sus golpes. alcance (m), daño, bajo: se salta por encima; lejos: se lanza desde ahí; corre: a qué velocidad entra
 const GOLPES=[
  {i:0,id:'jab',avisa:.6,pega:.5,golpe:.32,alcance:.84,daño:11,corre:2.6},
  {i:1,id:'cross',avisa:.52,pega:.5,golpe:.32,alcance:.84,daño:10,corre:2.6},
  {i:3,id:'kick',avisa:.68,pega:.56,golpe:.34,alcance:.98,daño:13,corre:2.2,bajo:true},
  {i:2,id:'upper',avisa:.78,pega:.62,golpe:.36,alcance:.66,daño:15,corre:5.4,lejos:true}
 ];
 const pasa=(f,dura)=>{D.fase=f;D.t=0;D.dura=dura};
 function empieza(v,{vida=70,daño=1,x=v.x,z=v.z,radio=8,alGanar=null,alPerder=null}={}){
  if(D||!v)return false;gente.crea(v);
  D={v,vida,max:vida,daño,x,z,radio,alGanar,alPerder,fase:'',t:0,dura:0,lado:Math.random()<.5?1:-1,racha:0,desde:0,kx:0,kz:0,g:null,antes:-1,seguidos:0};
  J.vida=J.max;J.golpe=J.cae=0;v.mando=lleva;v.forzado=true;if(v.actor.animo)Object.assign(v.actor.animo,{alerta:1,miedo:0});mundo.pelea=true;document.body.classList.add('duelo');pasa('mira',1.3);return true
 }
 function corta(){
  if(!D)return;const v=D.v;D=null;mundo.pelea=false;mundo.aturdido=0;cuerpoJugador.ko=0;v.mando=null;v.accion=null;v.aturdido=v.alza=v.vy=0;v.salta=false;if(v.actor?.animo)v.actor.animo.alerta=0;document.body.classList.remove('duelo');api.alPintar?.()
 }
 // ---- el rival ----
 function ataca(v,d){
  const x=v.actor,r=rabia(),l=GOLPES.filter(g=>g.i!==D.antes&&(d>1.9?g.lejos:!g.lejos||r));D.g=l[Math.floor(Math.random()*l.length)]||GOLPES[0];D.antes=D.g.i;
  v.accion={i:D.g.i,btn:D.g.i,id:D.g.id,p:0,hit:D.g.golpe,dur:D.g.pega,age:0};x.attack(D.g.id,v.accion,(t,q)=>x.playVoice(t,q));D.brillo=false;pasa('avisa',D.g.avisa*(1-.2*r))
 }
 function lleva(v,dt){
  const x=v.actor,dx=pos.x-v.x,dz=pos.z-v.z,d=Math.hypot(dx,dz)||1,r=rabia(),mira={x:pos.x,z:pos.z};D.t+=dt;D.desde+=dt;if(D.desde>1.6)D.racha=0;
  v.aturdido=Math.max(0,v.aturdido-dt*3.6);
  // empujón de un golpe y salto atrás
  if(D.kx||D.kz){const k=Math.exp(-dt*7);v.x+=D.kx*dt;v.z+=D.kz*dt;D.kx*=k;D.kz*=k;if(Math.hypot(D.kx,D.kz)<.05)D.kx=D.kz=0}
  if(v.salta){v.vy-=9.8*dt;v.alza+=v.vy*dt;if(v.alza<=0){v.alza=v.vy=0;v.salta=false}}
  const otra=D.t>=D.dura,cansado=D.fase==='respira';if(x.animo){x.animo.alerta=D.fase==='vencido'||cansado?0:1;x.animo.miedo=D.fase==='vencido'?1:0}
  if(J.vida<=0&&D.fase!=='fin'&&D.fase!=='vencido'){v.accion=null;pasa('fin',2.3)}
  if(D.fase==='mira'){
   const a=Math.atan2(-dx,-dz)+D.lado*.55,cerca=1.5+.25*Math.sin(simTime*1.7);gente.guia(v,{x:pos.x+Math.sin(a)*cerca,z:pos.z+Math.cos(a)*cerca,vel:d>2.6?2.5:1.25+.4*r,mira},dt);
   if(otra&&d<3.4&&J.vida>0)ataca(v,d);else if(otra&&Math.random()<.02)D.lado*=-1
  }else if(D.fase==='avisa'){   // echa el arma atrás y se le ve venir
   const p=x.getContact(D.g.id,v.accion)[0]?.punto;v.accion.p=D.g.golpe*.56*Math.min(1,D.t/(D.dura*.7));const cerca=D.g.lejos?1.5:.95;gente.guia(v,d>cerca?{x:pos.x-dx/d*cerca,z:pos.z-dz/d*cerca,vel:1.7,mira,gira:5}:{mira,gira:5},dt);
   if(!D.brillo&&D.t>D.dura*.35&&p){D.brillo=true;flare(p,D.g.bajo?0x9fd0ff:0xffe08a,.42,.26);tone(D.g.bajo?620:930,D.g.bajo?520:1240,.12,.05,'sine')}
   if(otra){D.rumbo=v.cara;D.dado=false;hiss(.16,1500,420,.16);pasa('pega',D.g.pega)}
  }else if(D.fase==='pega'){
   const g=D.g,p=v.accion.p=lerp(g.golpe*.56,1,D.t/D.dura);
   if(p<g.golpe+.04&&d>.42){v.x+=Math.sin(D.rumbo)*g.corre*dt;v.z+=Math.cos(D.rumbo)*g.corre*dt;v.va=g.corre}else v.va=0;
   if(!D.dado&&p>g.golpe-.1&&p<g.golpe+.16&&d<g.alcance+v.radio*.5&&Math.abs(angulo(Math.atan2(dx,dz),v.cara))<1&&!(g.bajo&&altoSuelo()>.2)&&altoSuelo()<.75){D.dado=true;encaja(g.daño*D.daño,dir.set(dx/d,0,dz/d))}
   if(otra){v.accion=null;D.seguidos++;if(r&&!D.dado&&D.seguidos<2)pasa('mira',.12);else{D.seguidos=0;pasa('respira',D.dado?.75:1.35-.35*r)}}
  }else if(D.fase==='respira'){   // el momento de atacarle
   gente.guia(v,{mira,gira:2.2},dt);if(otra){D.lado=Math.random()<.5?1:-1;pasa('mira',.7+.8*Math.random()-.3*r)}
  }else if(D.fase==='herido'){v.va=0;if(otra)D.racha>=2?atras(v,dx/d,dz/d):pasa('mira',.35+.3*Math.random())}
  else if(D.fase==='atras'){gente.guia(v,{mira},dt);if(otra)d<2.8&&J.vida>0?ataca(v,d):pasa('mira',.3)}   // y contesta enseguida
  else if(D.fase==='vencido'){v.va=0;gente.guia(v,{mira,gira:2},dt);if(otra){const f=D.alGanar;corta();f?.()}return}
  else if(D.fase==='fin'){gente.guia(v,{mira},dt);if(otra){const f=D.alPerder;corta();f?.()}return}
  // Ni él ni el jugador salen del sitio de la pelea, ni se meten uno en otro
  dentro(v);const s=v.radio+fichaJugador().cuerpo.radio*.8;if(d<s){v.x-=dx/d*(s-d);v.z-=dz/d*(s-d)}
 }
 function dentro(p,vs){const dx=p.x-D.x,dz=p.z-D.z,d=Math.hypot(dx,dz);if(d<=D.radio)return;p.x=D.x+dx/d*D.radio;p.z=D.z+dz/d*D.radio;if(vs){const c=(vs.x*dx+vs.z*dz)/d;if(c>0){vs.x-=dx/d*c;vs.z-=dz/d*c}}}
 function atras(v,ux,uz){D.racha=0;D.kx=-ux*5.6;D.kz=-uz*5.6;v.salta=true;v.vy=2.3;v.alza=.03;hiss(.14,900,300,.14);v.actor.playVoice('ha',.4);pasa('atras',.55)}
 // ---- golpes ----
 // El jugador le da (contacto.js pregunta en cada momento del golpe)
 function golpea(a){
  if(!D||a.dado||a.i<0||a.i>2||a.p<a.hit*.82||a.p>a.hit+.24||D.fase==='vencido'||D.fase==='fin'||J.vida<=0)return;
  const v=D.v,dx=v.x-pos.x,dz=v.z-pos.z,d=Math.hypot(dx,dz)||1;if(d>(ATQ(a.id).alcance||.8)+v.radio+.12||(dx*fwd.x+dz*fwd.z)/d<.3||Math.abs(v.alza-altoSuelo())>.6)return;
  a.dado=a.contact=true;const débil=D.fase==='respira',firme=D.fase==='pega'||D.fase==='avisa',n=(ATQ(a.id).daño||4)*(débil?1.35:D.fase==='herido'?1:.6);D.vida=Math.max(0,D.vida-n);D.racha++;D.desde=0;v.aturdido=1;
  A.set(v.x-dx/d*v.radio*.7,v.y-bosque.base+v.alto*.55+v.alza,v.z-dz/d*v.radio*.7);B.set(-dx/d,.25,-dz/d);burst(A,débil?0xffd25e:0xfff3d0,débil?14:9,.62,B);flare(A,0xfff6dc,débil?.62:.42,.16);ring(A,B,débil?0xffd25e:0xffffff,débil?.5:.32,.2,.7);
  play(efectosJugador().sonidos[a.id]||'golpeS',.6,.92+.2*Math.random(),A);tone(110,46,.12,.12,'sine');v.actor.playVoice('dolor',.5);hitStop=Math.max(hitStop,a.id==='upper'?.075:.045);camKick=Math.max(camKick,.35);shake=Math.max(shake,.016);
  const k=(a.id==='upper'?3.4:1.7)*(firme?.3:1);D.kx=dx/d*k;D.kz=dz/d*k;
  if(D.vida<=0){v.accion=null;hitStop=.16;slowMo=1.2;v.actor.gesto?.('');pasa('vencido',2.1);api.alPintar?.();return}
  if(!firme){v.accion=null;pasa('herido',.34)}
 }
 // El jugador recibe
 function encaja(n,u){
  if(action&&action.i===-1&&action.p<.78){esquivada();return}
  J.vida=Math.max(0,J.vida-n);J.golpe=1;action=queue=null;preparaSalto=0;vel.x=u.x*4.2;vel.z=u.z*4.2;
  A.set(pos.x-u.x*.12,pos.y+fichaJugador().cuerpo.pecho,pos.z-u.z*.12);B.copy(u).negate();burst(A,0xffffff,10,.7,B);flare(A,0xffe9c8,.6,.16);play('golpeS',.7,.84,A);tone(84,36,.2,.2,'sine');actorJugador().playVoice('dolor',.6);
  hitStop=Math.max(hitStop,.07);shake=Math.max(shake,.045);camKick=Math.max(camKick,.8);espacio.tiembla?.(28);api.alGolpe?.();
  if(J.vida<=0){slowMo=1.2;clearControls()}
 }
 function esquivada(){D.dado=true;lento=.32;tone(740,1180,.16,.06,'sine');ring(vec(pos.x,pos.y+.3,pos.z),UP,0xbfe0ff,.6,.3,.5)}
 // ---- el combate de la sala pregunta a «rival»; aquí contesta el duelo ----
 const {melee,down,assist,ritmo,target}=rival;
 rival.melee=(a,p)=>D?golpea(a):melee(a,p);
 rival.down=()=>D?J.vida<=0||J.golpe>.55:down();
 rival.ritmo=()=>D?1-.35*J.golpe:ritmo();
 rival.target=()=>D?A.set(D.v.x,D.v.y-bosque.base+D.v.alto*.5,D.v.z).clone():target();
 // Al golpear se gira hacia él si lo tiene cerca, y da el paso que falta
 rival.assist=a=>{if(!D){assist(a);return}const dx=D.v.x-pos.x,dz=D.v.z-pos.z,d=Math.hypot(dx,dz);if(a.i<0||d>2.3)return;a.gyaw=Math.atan2(dx,dz);const falta=d-(.5+D.v.radio);if(falta>.02&&a.i<3){vel.x+=dx/d*Math.min(3,falta*5);vel.z+=dz/d*Math.min(3,falta*5)}};
 function actualiza(dt){
  if(!D)return;
  J.golpe=Math.max(0,J.golpe-dt*2.6);mundo.aturdido=J.vida<=0?0:J.golpe;J.cae=J.vida<=0?Math.min(1,J.cae+dt*1.5):0;cuerpoJugador.ko=J.cae;
  if(lento>0){lento-=dt;slowMo=Math.max(slowMo,.5)}
  dentro(pos,vel);
  // la cámara ayuda a no perderle de vista, sin quitar el mando a quien la mueve
  if(camTarget===null&&performance.now()-lastManual>850){const q=angulo(Math.atan2(pos.x-D.v.x,pos.z-D.v.z)+.62,camYaw),f=clamp((Math.abs(q)-.12)/.6);camYaw+=q*f*(1-Math.exp(-dt*2.1));pitch=lerp(pitch,.3,1-Math.exp(-dt*.8))}
  api.alPintar?.()
 }
 const antes=santuario.actualiza;santuario.actualiza=dt=>{antes(dt);actualiza(dt)};
 const aplica=partida.alAplicar;partida.alAplicar=()=>{aplica?.();corta()};
 const api={empieza,corta,alPintar:null,alGolpe:null,get activo(){return !!D},get rival(){return D&&{nombre:D.v.nombre,vida:D.vida,max:D.max,fase:D.fase}},jugador:J,hiere:n=>D&&encaja(n,vec(0,0,1))};
 return api
})();

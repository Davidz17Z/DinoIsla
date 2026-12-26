// La chispa: el protagonista no sabe que la tiene hasta que toca una estrella de piedra. La luz le sube por el brazo y la primera se le escapa sola; desde
// entonces (nota «sabe-chispa») puede lanzarla a lo que responda a ella. No hay botones nuevos: cerca de algo a lo que tirar, la cámara se pone al hombro, sale la
// mira y se lanza con el clic, con la tecla de hablar o con el botón de hablar del móvil. Si delante hay alguien o algo que tocar, ese botón sigue siendo para eso.
//   CHISPA.blancos: lista de {x,y,z,r,vale(),da()} en metros del mapa · CHISPA.sabe() · CHISPA.lanza()
const CHISPA=(()=>{
 const {una,suelta,echa,V}=EFECTOS,VEL=17,CERCA=13,blancos=[],vuelan=[],E_=COMBATE.elemento('Astral'),cruz=$('punteria'),estela=EFECTOS.creaEstela(),hilo=EFECTOS.creaEstela(),p=vec(),a=vec(),ojo=vec(),mira=vec();
 // La mano de verdad si se sabe dónde está; si no, un punto delante del pecho
 const mano=o=>{const m=actorJugador().getAttachments?.()?.manoD?.();return m?o.set(m.x,m.y+bosque.base,m.z):LANZA.puño(o)};
 let k=0,meta=null,descansa=0,carga=0,fin=0,sube=null,era='',avisa=true,apuntando=false;
 const sabe=()=>!!partida.recuerda('sabe-chispa'),de=o=>V.de(o.x,o.y,o.z),fuera=()=>paused||!partida.activa||mundo.cine||mundo.simula||dialogo.con||PELEA.activa;
 const lleva={d:{accion:'Chispa'},nombre:'',icono:'poder',cede:true,usa:()=>lanza()};
 for(const E of Object.values(ENIGMAS.lista))for(const v of E.sellos)if(v.d.responde!=='piedra')blancos.push({x:v.x,get y(){return v.y+.3},z:v.z,r:.36,v,vale:()=>v.esta&&v.queda<=0&&ENIGMAS.activo(E)&&E.sellos.some(s=>s.d.responde==='chispa'),da:()=>ENIGMAS.enciende(v)});
 // El blanco más cercano al centro de la pantalla (ayuda un poco) o, si no hay, el sitio al que se mira
 function apunta(){
  cam.getWorldDirection(mira);ojo.copy(cam.position);ojo.y+=bosque.base;let q=null,n=mobile?.13:.085;
  for(const b of blancos){if(!b.vale())continue;p.set(b.x-ojo.x,b.y-ojo.y,b.z-ojo.z);const L=p.length();if(L>26)continue;const g=Math.acos(clamp(p.dot(mira)/L,-1,1));if(g<Math.max(n,b.r/L)){n=g;q=b}}
  if(q){a.set(q.x,q.y,q.z);return q}
  for(let t=1;t<24;t+=.4){a.copy(ojo).addScaledVector(mira,t);if(a.y<terreno.altura(a.x,a.z))break}return null
 }
 function lanza(){
  if(!apuntando||paused||descansa>0||sube)return false;const q=apunta();descansa=.55;sale(q,a);partida.anota('lanzo-chispa',true);return true
 }
 function sale(q,b){combo=0;face=Math.atan2(b.x-pos.x,b.z-pos.z);attack(0);if(action)action.lanza=true;say(q&&sabe()?'Chispa':'',.5);carga=.13;vuelan.push({q,b:V.de(b.x,b.y,b.z),t:-.13,p:null,d:null});SONIDO_PELEA.toca('astral',null,.5,1.25)}
 function revienta(o,p_,d){echa('Astral',p_,V.esc(d,-1),3.2,1.5,.3);EFECTOS.constela(p_,.45,6,E_.color,E_.claro,.6);suelta('anillo',p_,.22,E_.color,E_.claro,{vida:.45,crece:3.2,alfa:.9,plano:d});SONIDO_PELEA.toca('astral',p_,.6,1.5)}
 function vuela(dt){
  for(let i=vuelan.length-1;i>=0;i--){
   const o=vuelan[i];o.t+=dt;if(o.t<0)continue;if(!o.p){const s=mano(p);o.p=de(s);o.d=V.norm(V.resta(o.b,o.p));estela.limpia();hilo.limpia()}
   const n=Math.max(1,Math.ceil(dt*VEL/.12)),e=dt/n;let cae=false;
   for(let j=0;j<n&&!cae;j++){
    if(o.q&&!o.pasa)o.d=V.norm(V.mez(o.d,V.norm(V.resta(o.b,o.p)),Math.min(1,e*14)));o.p=V.suma(o.p,V.esc(o.d,VEL*e));
    for(const b of blancos)if((b.vale()||o.sola===b)&&Math.hypot(b.x-o.p.x,b.y-o.p.y,b.z-o.p.z)<b.r){cae=true;b.da();o.alDar?.();break}
    if(!cae&&(o.p.y<terreno.altura(o.p.x,o.p.z)+.04||o.t>1.6))cae=true;
    if(!cae&&!o.alDar)for(const c of terreno.cerca(o.p.x,o.p.z)){if(c.gente||c.r<=0||o.q&&Math.hypot((c.a?(c.a[0]+c.b[0])/2:c.x)-o.q.x,(c.a?(c.a[1]+c.b[1])/2:c.z)-o.q.z)<.7)continue;const w=terreno.contacto(c,o.p.x,o.p.z),alto=w.alto??c.tope;if(w.d<c.r&&!(alto!==undefined&&o.p.y>alto)&&!(c.bajo>o.p.y)){cae=true;break}}
   }
   if(cae){revienta(o,o.p,o.d);vuelan.splice(i,1);if(o.alDar&&!o.dio)o.alDar();continue}
   const {x,y,z}=o.p,h=EFECTOS.hora,w=h*17;una('nebulosa',x,y,z,.22,E_.color,E_.claro,1,1,0,.3);una('brillo',x,y,z,.5,E_.color,E_.claro,.45);una('anillo',x,y,z,.26,E_.claro,'#ffffff',.6,1,.6,.2,0,Math.sin(h*4),.6,Math.cos(h*4),-1);for(let i=0;i<3;i++){const a=h*8+i*2.094;una('estrella',x-o.d.z*Math.cos(a)*.21,y+Math.sin(a)*.15,z+o.d.x*Math.cos(a)*.21,.075,E_.claro,'#ffffff',1,1,0,0,a)}estela.pon(o.p,.2,E_.color,.28);hilo.pon(V.de(x-o.d.z*Math.cos(w)*.12,y+Math.sin(w)*.12,z+o.d.x*Math.cos(w)*.12),.05,E_.claro,.3);if(Math.random()<dt*34)suelta('estrella',o.p,.05,E_.color,E_.claro,{v:V.de((Math.random()-.5)*1.4,(Math.random()-.5)*1.4,(Math.random()-.5)*1.4),vida:.5,frena:2,cae:-.3})
  }
 }
 // ---- la primera vez ----
 // La luz de la estrella le sube por el brazo; él no entiende qué pasa; se le escapa hacia otra estrella, que se enciende un momento. Después lo cuenta la escena
 function descubre(E,v){
  if(sabe()||sube||!E.e.aprende||E.fin)return;const otra=blancos.filter(b=>b.v!==v&&b.v.d.responde==='chispa'&&b.vale()).sort((m,n)=>Math.hypot(m.x-v.x,m.z-v.z)-Math.hypot(n.x-v.x,n.z-v.z))[0];if(!otra)return;
  COMPAÑIA.calla();sube={t:0,E,v,otra,sale:false,dio:-1};SONIDO_PELEA.toca('astral',null,.35,.6)
 }
 function crece(dt){
  const q=sube;q.t+=dt;clearControls();mano(p);const m=de(p),s=V.de(q.v.x,q.v.y+.3,q.v.z),u=clamp(q.t/1.5);
  if(!q.sale){
   mundo.mira=Math.atan2(q.v.x-pos.x,q.v.z-pos.z);
   if(q.t<1.3)for(let i=0;i<(Math.random()<dt*60?2:0);i++){const d=V.resta(m,s),v_=V.esc(d,1/.5);suelta('estrella',s,.06+.05*Math.random(),E_.color,E_.claro,{v:V.de(v_.x+(Math.random()-.5)*.8,v_.y+.5+(Math.random()-.5)*.6,v_.z+(Math.random()-.5)*.8),vida:.5,cae:1,gira:5})}
   una('orbe',m.x,m.y,m.z,.05+.13*u*u,E_.color,E_.claro,u);una('estrella',m.x,m.y,m.z,(.08+.34*u)*(1+.14*Math.sin(q.t*26)),E_.color,E_.claro,.9*u,1,0,0,q.t*3);una('brillo',m.x,m.y,m.z,.9*u,E_.color,E_.claro,.55*u);
   // antes de salir, la mano ya tira de él
   if(q.t>1.15)mundo.mira=Math.atan2(q.otra.x-pos.x,q.otra.z-pos.z);if(q.t>1.5)shake=Math.max(shake,.004);
   if(q.t>1.85){q.sale=true;mundo.mira=null;const o=q.otra;sale(o,o);const w=vuelan.at(-1);w.alDar=()=>{w.dio=true;q.dio=q.t;if(o.v.queda>0)o.v.queda=3.2};ENTRADAS.vibra?.(60,.7);actorJugador().playVoice?.('ha',.7)}
  }else if(q.dio>=0&&q.t>q.dio+1.1||q.t>5){sube=null;if(q.otra.v.queda>.05)q.otra.v.queda=.05;partida.anota('sabe-chispa',true);avisa=true;if(!q.E.fin&&!partida.recuerda(q.E.id))ENIGMAS.cuenta(q.E,q.E.e.aprende)}
 }
 ENIGMAS.alEncender=(v,E)=>{if(v.d.responde==='mano')descubre(E,v)};
 // ---- la cámara, los botones y lo que se dibuja ----
 const otro=mundo.encuadre;mundo.encuadre=v=>{const e=otro(v);if(k<.004)return e;const s=k*k*(3-2*k)*.8,t=e.tamaño;return {...e,tamaño:t*(1-.1*s),radio:e.radio*(1-.1*s),mira:e.mira+.14*s*t,miraVertical:e.miraVertical+.14*s*t,hombro:[.55*s*t,0],hombroVertical:[.3*s*t,0]}};
 const boton=mundo.boton;mundo.boton=e=>{if(apuntando&&!paused&&!e.button&&!dialogo.con&&!mundo.cine){unlock();lockMouse();lanza();return true}return boton?.(e)};
 const cambia=si=>{if(si===apuntando)return;apuntando=si;cruz.classList.toggle('ve',si);if(si){mundo.lleva=lleva;if(avisa){avisa=false;if(!partida.recuerda('lanzo-chispa'))say(mobile?'Apunta con la cámara y toca «Chispa»':'Apunta con el ratón y haz clic',3.4)}}else{if(mundo.lleva===lleva)mundo.lleva=null;cruz.classList.remove('da');meta=null}};
 const dibuja=santuario.actualiza;santuario.actualiza=dt=>{
  dibuja(dt);if(paused)return;const id=partida.activa?partida.foto().id:'';
  if(id!==era){era=id;sube=null;vuelan.length=0;avisa=true;if(id&&!sabe()&&Object.values(ENIGMAS.lista).some(E=>partida.recuerda(E.id)&&E.sellos.some(s=>s.d.responde==='chispa')))partida.anota('sabe-chispa',true)}   // una partida de antes que ya lo resolvió con piedras
  descansa=Math.max(0,descansa-dt);
  const puede=!fuera()&&!sube&&sabe()&&!LANZA.lleva&&mundo.nado<.4&&!levitate&&blancos.some(b=>b.vale()&&Math.hypot(b.x-pos.x,b.z-pos.z)<CERCA+(apuntando?2:0));cambia(puede);k=clamp(k+(puede?dt:-dt)*2.4);
  if(puede){const b=apunta();if(b!==meta){meta=b;cruz.classList.toggle('da',!!b);if(b)tone(760,980,.05,.018)}}
  if(PELEA.activa)return;if(mundo.cine||mundo.simula){if(fin>0){fin=0;EFECTOS.limpia();estela.limpia();hilo.limpia();EFECTOS.grupo.visible=false}return}
  const hay=vuelan.length||sube||carga>0;if(hay)fin=1.8;else if(fin<=0)return;fin-=dt;
  EFECTOS.grupo.visible=true;EFECTOS.empieza(dt);if(sube)crece(dt);if(carga>0){carga-=dt;mano(p);una('estrella',p.x,p.y,p.z,.34,E_.color,E_.claro,.9,1,0,0,EFECTOS.hora*9)}if(vuelan.length)vuela(dt);estela.mueve(dt);hilo.mueve(dt);EFECTOS.acaba(dt);
  if(fin<=0&&!hay){EFECTOS.limpia();estela.limpia();hilo.limpia();EFECTOS.grupo.visible=false}
 };
 return {blancos,sabe,mano,lanza,apunta,vuelan,get apuntando(){return apuntando},get meta(){return meta},get sube(){return sube}}
})();

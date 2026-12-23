// Guardia universal. El reloj de combate se detiene durante la pausa.
const guardia=(()=>{
 let pulsada=false,activa=false,perfecta=-1,ventana=-1,proxima=-1,descanso=-1,eco=-1,brillo=0,mezcla=0;
 const material=new T.ShaderMaterial({
  side:T.FrontSide,transparent:true,depthWrite:false,
  uniforms:{t:{value:0},nivel:{value:0},golpe:{value:0},parada:{value:0}},
  vertexShader:`varying vec3 n;varying vec3 p;
   void main(){n=normalize(normalMatrix*normal);p=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
  fragmentShader:`varying vec3 n;varying vec3 p;uniform float t,nivel,golpe,parada;
   void main(){
    float d=1.-abs(normalize(n).z),arco=smoothstep(.7,.97,d);
    float onda=pow(.5+.5*cos(28.*p.y-4.*t+2.*p.x),10.);
    float estrella=pow(abs(sin(12.*atan(p.z,p.x+.0001)+t)),8.);
    vec3 c=mix(vec3(.16,.83,1.),vec3(1.,.75,.23),parada);
    gl_FragColor=vec4(mix(c,vec3(1.),arco*.64+golpe*.33),nivel*(.048+.18*golpe+.31*d*d+.57*arco+.12*onda+.08*estrella*d));
   }`
 });
 const escudo=mesh(new T.SphereGeometry(1,mobile?20:32,mobile?12:20),material);escudo.visible=false;escudo.renderOrder=2;
 function soltar(){pulsada=activa=false;perfecta=-1}
 function reinicia(){
  soltar();ventana=proxima=descanso=eco=-1;brillo=mezcla=0;escudo.visible=false;
  if($('guardState'))$('guardState').hidden=true
 }
 function pulsar(){
  if(paused||pulsada||rival.down()||simTime<descanso)return;
  if(energy<5){say('Necesitas energía para cubrirte');return}
  pulsada=true;
  if(!action&&!chargeHeld&&simTime>=proxima){
   perfecta=simTime+.18;proxima=simTime+.56
  }
 }
 function rompe(){
  soltar();descanso=simTime+1.1;ventana=-1;say('Guardia rota',.9);
  play('wall',.52,.66);shake=Math.max(shake,.043)
 }
 function paso(dt){
  if(rival.down())soltar();
  activa=pulsada&&!action&&!chargeHeld&&simTime>=descanso;
  if(activa){energy=Math.max(0,energy-dt*11);if(!energy)rompe()}
  mezcla=lerp(mezcla,activa?1:0,1-Math.exp(-dt*(activa?28:15)));
  brillo*=Math.exp(-dt*9);
  const aviso=$('guardState');
  const texto=ventana>simTime?'CONTRA  ·  GOLPE':activa?'GUARDIA':descanso>simTime?'RECUPERANDO':'';
  if(aviso){if(aviso.textContent!==texto)aviso.textContent=texto;aviso.hidden=!texto;aviso.classList.toggle('perfect',ventana>simTime)}
 }
 function mostrar(){
  escudo.visible=mezcla>.018||brillo>.06;if(!escudo.visible)return;
  const f=fichaJugador(),alto=f.altura,w=Math.max(f.cuerpo.radio*1.84,.36,alto*.46);
  escudo.position.copy(pos);escudo.position.y+=alto*.5;
  escudo.scale.set(w,alto*.59+.088,w);
  const u=material.uniforms;u.t.value=simTime;u.nivel.value=Math.max(mezcla,brillo);u.golpe.value=brillo;u.parada.value=simTime<ventana||simTime<perfecta?1:0
 }
 function recibe(p,dir,daño,continuo=false){
  if(!activa||!pulsada)return 1;
  const justo=simTime<=perfecta;
  if(justo){
   perfecta=-1;ventana=simTime+.86;hitStop=Math.max(hitStop,.064);
   say('¡Bloqueo perfecto!  ·  Contraataca',.8);tone(570,1130,.19,.12);tone(850,1570,.23,.062,'sine',.054)
  }else{
   energy=Math.max(0,energy-daño*.81);if(energy<=0)rompe()
  }
  if(!continuo||simTime>=eco||justo){
   eco=simTime+.18;brillo=justo?1:.68;
   const c=justo?0xffdb80:0x7ae8ff,normal=dir.clone().normalize().negate();
   ring(p,normal,c,justo?1.22:.64,.28);burst(p,c,justo?16:6,.63,normal);play('wall',justo?.48:.22,justo?1.65:1.19,p)
  }
  return justo?0:.22
 }
 function iniciar(a){
  if(a.i>=0&&a.i<3&&ventana>=simTime){a.contra=true;a.dur*=.82;ventana=-1}
  soltar()
 }
 return {pulsar,soltar,reinicia,paso,mostrar,recibe,iniciar,get activa(){return activa},get lista(){return simTime<ventana}}
})();

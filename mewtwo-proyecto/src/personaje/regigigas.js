// Regigigas | interfaz v0. El modelo y los sonidos proceden de la ficha.
// Cabecera UTF-8 JSON alineada a 4 bytes, precedida por su longitud (uint32 LE).
// La malla contiene n vértices de 12 bytes y después los índices uint16.
// El banco de audio usa desplazamientos en bytes y longitudes en muestras PCM16.
function abreTitan(archivo){
 const bytes=archivoDe(archivo);
 const offset=4+new DataView(bytes.buffer).getUint32(0,true);
 const info=JSON.parse(new TextDecoder().decode(bytes.subarray(4,offset)));
 info.bin=bytes.subarray(offset);
 return info
}
let titanData,geometriaTitan,bancoTitan;
const clipsTitan={};
function clipTitan(id){
 if(!clipsTitan[id]){
  bancoTitan??=abreTitan(FICHA('regigigas').voz);
  const [offset,n]=bancoTitan.muestras[id];
  const pcm=new Int16Array(bancoTitan.bin.buffer,bancoTitan.bin.byteOffset+offset,n);
  const buf=audio.createBuffer(1,n,bancoTitan.frecuencia),v=buf.getChannelData(0);
  for(let i=0;i<n;i++)v[i]=pcm[i]/32768;
  clipsTitan[id]=buf
 }
 return clipsTitan[id]
}
function createTitan(T,data,material,step){
 const V=(...a)=>new T.Vector3(...a),Q=()=>new T.Quaternion(), rot=(x=0,y=0,z=0)=>Q().setFromEuler(new T.Euler(x,y,z,'YXZ'));
 const sat=x=>Math.max(0,Math.min(1,x)),smooth=x=>sat(x)**2*(3-2*sat(x)),rise=(x,a,b)=>smooth((x-a)/(b-a)),bell=(x,a,b,c,d)=>rise(x,a,b)*(1-rise(x,c,d)),pi=Math.PI;
 const rig=new T.Group(),B={},bones=[],geo=geometriaTitan||new T.BufferGeometry();rig.name='Regigigas';
 for(const [name,parent,p] of data.bones){
   const b=new T.Bone();b.name=name;b.rest=V(...p);b.position.copy(b.rest);if(parent)b.position.sub(B[parent].rest);
   b.home=b.position.clone();(parent?B[parent]:rig).add(b);B[name]=b;bones.push(b)
 }
 if(!geometriaTitan){
 const bytes=data.bin,n=data.n,dv=new DataView(bytes.buffer,bytes.byteOffset);
 const pos=new Float32Array(3*n),normal=new Float32Array(3*n),color=new Float32Array(3*n),skin=new Uint16Array(4*n),weight=new Float32Array(4*n),kind=new Float32Array(n);
 for(let j=0;j<n;j++){
  const base=j*12,m=data.pal[bytes[base+9]];
  for(let i=0;i<3;i++){pos[j*3+i]=dv.getInt16(base+i*2,true)*.000125;normal[j*3+i]=dv.getInt8(base+6+i)/127;color[j*3+i]=m[1][i]}
  kind[j]=m[2];skin[j*4]=bytes[base+10];weight[j*4]=1
 }
 for(let [name,ar,k] of [['position',pos,3],['normal',normal,3],['color',color,3],['skinIndex',skin,4],['skinWeight',weight,4],['kind',kind,1]])geo.setAttribute(name,new T.BufferAttribute(ar,k));
 geo.setIndex(new T.BufferAttribute(new Uint16Array(bytes.buffer,bytes.byteOffset+n*12),1));geo.computeBoundingSphere();
 const mats=[[.72,.02,.96,0],[.294,.64,.99,0],[.56,.12,.85,0],[.82,0,.82,-1],[.214,.17,1,1],[.23,.08,1,1]];
 const finish=new Float32Array(n*4);
 kind.forEach((k,i)=>finish.set(mats[k],i*4));geo.setAttribute('finish',new T.BufferAttribute(finish,4));geo.setAttribute('skinPoint',geo.attributes.position);
 geometriaTitan=geo;
 }
 const obj=new T.SkinnedMesh(geo,material||new T.MeshStandardMaterial({vertexColors:true,roughness:.63,metalness:.14}));rig.add(obj);obj.name='Coloso';rig.updateMatrixWorld(true);obj.bind(new T.Skeleton(bones));obj.frustumCulled=false;
 const root=B.Cadera,tor=B.Torax,sides=[-1,1],tag=s=>s>0?'I':'D',joint=(s,j)=>B[j+tag(s)];
 
 let recoil=0,last=null;
 function reset(){for(let b of bones){b.position.copy(b.home);b.quaternion.identity()}last=null;recoil=0}
 function cadence(v){return (4.13+v*.91)*rise(v,0,.34)}
 function animate(t,phase,run,air,land,a,turn,dt,pitch,call,charge=0,pace=0,ground=true,dz=1,dx=0,low=0){
  const p=a?.p||0,h=a?.hit||.5,id=a?.id||'',ray=id==='ray',orb=id==='orb',wave=id==='wave',kick=id==='kick',swipe=id==='tail',upper=id==='upper',punch=['jab','cross','upper','tail'].includes(id);
  const load=bell(p,0,h*.56,h*.59,h),send=bell(p,h*.55,h-.042,h+.045,.966),force=bell(p,h-.06,h+.055,h+.09,.95),brace=bell(p,0,h*.61,h+.1,.965),cast=(orb||ray)?bell(p,0,h*.82,ray?.82:h+.11,1):0;
  const dash=id==='dash'?bell(p,0,.22,.53,1):0,power=charge*.84+call,foot=kick?bell(p,0,h*.53,h+.052,.94):0,stomp=wave?bell(p,0,h*.56,h*.68,h):0;
  const walk=run*(1-air)*(1-.87*Math.max(foot,stomp,force)),cycle=phase/(pi*2),swing=Math.sin(phase),breath=Math.sin(t*2.33);
  const side=id==='cross'||swipe?1:-1,twist=punch?side*(.29*load-(swipe?.86:.57)*send):0;
  const u=cycle*2%1,shock=bell(u,0,.135,.16,.44)*walk,lean=.14*walk*swing+.28*foot+.239*stomp;
  const relax=1-Math.exp(-dt*13),quick=1-Math.exp(-dt*30);
  recoil*=Math.exp(-6.8*dt);
  // low (0..1): el objetivo es pequeño (Charmander). Se agacha, inclina el torso y descarga los golpes hacia el suelo.
  const lowK=low*((punch||kick)?Math.max(.5*load,send,force):0);
  root.position.lerp(root.home.clone().add(V(lean,-.004+.004*breath-walk*(.096+.054*Math.cos(phase*2))-.058*shock-.17*land-.12*charge-.114*load-.106*force-.096*dash-.077*recoil-.36*lowK,.067*walk-.061*load+.09*force)),1-Math.exp(-dt*22));
  root.quaternion.slerp(rot(0,-.081*walk*Math.cos(phase)+twist*.32,.036*walk*swing),quick);
  tor.quaternion.slerp(rot(-.052*cast-.064*load+.012*breath+.126*walk+.19*land-.156*load+(wave?.38:.14)*force+.33*dash-.114*power-.16*recoil+.068*shock-.11*foot-.53*pitch*cast+.72*lowK,.179*walk*Math.cos(phase-.4)+twist*.76+.16*turn,-.074*walk*swing-.13*turn-.132*foot+.18*side*load),quick);
  // Two-link solution. Solve in the parent's frame to keep the sole level even under pelvic roll.
  function solve(A,K,E,target,pole){
    const v=target.clone().sub(A.home),l=K.home.length(),r=E.home.length(),d=Math.max(Math.abs(l-r)+.001,Math.min(l+r-.0001,v.length())),ax=v.normalize(),f=(d*d+l*l-r*r)/(2*d);
    const mid=pole.addScaledVector(ax,-pole.dot(ax)).normalize().multiplyScalar(Math.sqrt(Math.max(0,l*l-f*f))).addScaledVector(ax,f);
    const q=Q().setFromUnitVectors(K.home.clone().normalize(),mid.clone().normalize());
    const q2=Q().setFromUnitVectors(E.home.clone().normalize(),ax.multiplyScalar(d).sub(mid).normalize().applyQuaternion(q.clone().invert()));
    return [q,q2]
  }
  for(let s of sides){
    let c=(cycle+(s>0?.5:0))%1,sw=sat((c-.565)/.435),lift=Math.sin(pi*sw)**1.38;
    const stepLen=Math.min(.659,pace*pi*.565/Math.max(3.56,cadence(pace)));
    const z=stepLen*(c<.565?1-2*c/.565:2*smooth(sw)-1)*(1-air)*(1-.86*foot);
    const H=joint(s,'Muslo'),K=joint(s,'Rodilla'),F=joint(s,'Pie'),strike=s<0?foot:0,stamp=s<0?stomp:0;
    const target=F.rest.clone().add(V(.054*s*walk*lift+.53*z*dx,.243*walk*lift+.25*air+strike*(.55+.5*send)*(1-.75*low)+.64*stamp,z*dz+strike*(.33+.79*send)*(1-.3*low)+.19*stamp+s*.21*air));
    target.sub(root.position).applyQuaternion(root.quaternion.clone().invert());
    const [qa,qk]=solve(H,K,F,target,V(.27*s,0,1));
    H.quaternion.copy(qa);K.quaternion.copy(qk);
    F.quaternion.copy(root.quaternion).multiply(qa).multiply(qk).invert().multiply(rot(.255*walk*lift*Math.cos(pi*sw)-.713*strike*send+.17*air,0,0));
    const S=joint(s,'Hombro'),A=joint(s,'Brazo'),E=joint(s,'Codo'),W=joint(s,'Muneca'),P=joint(s,'Palma');
    const active=punch&&s===side?1:0,hit=active*send,wind=active*load,back=punch&&!active?send:0;
    const waves=Math.cos(phase-.58)*walk*s,open=power+.62*air+.58*foot,reach=hit+cast;
    S.quaternion.slerp(rot(.034*waves-.128*reach,-.08*s*reach,s*(.148*open+.071*load)),relax);
    let arm=rot(.445*waves+.27*dash+.36*back+.48*wind-.23*open-.26*stamp+.043*breath,.11*s*open-.16*turn,s*(.048+.724*open+.166*back+.34*wind+.05*walk+.48*stomp));
    let elbow=rot(-.112-.18*walk-.065*waves-.65*wind-.48*back-.38*power-.12*charge+.086*shock,.04*s,-s*.048);
    if(reach>0){
      // Raise the palms to focus two cores, or reach across the leading shoulder.
      const arc=swipe?rise(p,h*.54,h+.16):0;
      const pt=V(s*(cast?(.55+.69*load):swipe?1.64-1.46*arc:1.06),cast?.44+pitch*.87+.61*load:upper?.25+.79*force:swipe?-.39:.019,cast?1.42-.24*load:1.594);
      if(low>0&&!cast)pt.lerp(V(s*.62,.12,1.42),low);
      pt.sub(S.home).applyQuaternion(S.quaternion.clone().invert());
      const sol=solve(A,E,W,pt,V(s,-.84,-.08));arm.slerp(sol[0],reach);elbow.slerp(sol[1],reach)
    }
    A.quaternion.slerp(arm,quick);E.quaternion.slerp(elbow,1-Math.exp(-dt*25));
    W.quaternion.slerp(rot(.117*waves-.18*open-.22*reach+.136*shock,-.23*s*cast,s*(.08*waves-.13*wind)),1-Math.exp(-dt*19));
    P.quaternion.slerp(rot(-.092*reach,.109*s*Math.sin(t*2+.7*s)+.23*s*wind,.16*s*reach),relax);
    for(let j=0;j<3;j++){
      const D=B['Dedo'+tag(s)+j],tip=B['Falange'+tag(s)+j],axis=D.home.clone().cross(tip.home).normalize();
      const curl=.091+.052*Math.sin(t*2.39+s+j*.48)+.081*walk+.57*active*brace-.25*cast-.198*power+.36*load;
      D.quaternion.slerp(Q().setFromAxisAngle(axis,curl*.53),relax);tip.quaternion.slerp(Q().setFromAxisAngle(axis,curl),relax)
    }
  }
  const beat=Math.floor(2*cycle);
  if(step&&last!==null&&last!==beat&&walk>.21&&ground)step(beat%2,walk,pace);
  last=beat
 }
 const points=j=>sides.map(s=>joint(s,j).getWorldPosition(V()));
 return {rig,bones,obj,cadence,animate,reset,hit(d,v){recoil=Math.min(1,.16*v)},feet:()=>points('Pie'),hands:()=>points('Palma'),B}
}
registraPersonaje('regigigas',(ficha,opc={})=>{
 const rival=opc.dueño==='rival',cap=ficha.capacidades;
 titanData??=abreTitan(ficha.modelo);
 let nowStep=null,voiceAt=0;
 const sonidos=new Set();
 function playClip(id,gain,rate,voice=false){
  if(!audio||!master||muted||voice&&voiceAt>audio.currentTime)return;
  const s=audio.createBufferSource(),level=audio.createGain();
  s.buffer=clipTitan(id);s.playbackRate.value=rate;level.gain.value=gain;
  s.connect(level);level.connect(master);
  sonidos.add(s);s.onended=()=>{sonidos.delete(s);s.disconnect();level.disconnect()};s.start();
  if(voice)voiceAt=audio.currentTime+s.buffer.duration/rate+1.15
 }
 // tipo: saludo o hah (llamada), grito u wave (golpe), ray. Los demás tipos (hm, ha, carga, dolor) no tienen voz.
 function playVoice(tipo,vol=1){
  const id={saludo:'call',hah:'call',grito:'slam',wave:'slam',ray:'ray'}[tipo];
  if(id)playClip(id,vol*(rival?.21:.38),.91+.04*Math.random(),true)
 }
 function titanStep(k,weight,pace,landing=0){
  const point=titan.feet()[k];point.y=.021;
  const attenuation=rival?1/(1+.22*point.distanceTo(pos)):1;
  const impulse=cap.masa*(.39+.24*pace+landing)*weight;
  const power=clamp(impulse/408,.13,1.6);
  playClip('foot'+k,attenuation*(.24+.34*power),(.94+.09*Math.random())/(1+.06*landing));
  shake=Math.max(shake,.053*power*attenuation);camKick=Math.max(camKick,.105*power*attenuation);
  contactDust(point,UP,power);ring(point,UP,0xffd89a,.51+.34*power,.246,.34);
  if(landing>0){burst(point,0xe0bc7d,10,1,UP);tone(83,31,.37,.225*attenuation);camKick=Math.max(camKick,.53*attenuation)}
 }
const titanMat=alloy();titanMat.uniforms.pulseGold={value:0};
titanMat.fragmentShader='uniform float pulseGold;\n'+titanMat.fragmentShader.replace('if(prop.w>.9)col+=vec3(1.25,.65,3.1);','if(prop.w>.9)col+=base*(.47+pulseGold*1.35);').replace('vec3(.51,.148,1.)','vec3(1.,.53,.107)').replace('col*=1.06;',`
 vec2 rock=texture2D(surface,localPos.xy*1.34+localPos.z*vec2(.76,-.34)).zw;
 if(prop.w<.1) col*=1.+dot(rock-.5,vec2(.28,.18))*(prop.w<-.5?1.63:.74);
 if(prop.w<-.5)col*=vec3(.79,1.,.82);
 col*=1.08;`);

 const titan=createTitan(T,titanData,titanMat,(...args)=>{nowStep=args});
 const raiz=titan.rig;
 raiz.scale.setScalar(ficha.altura/titanData.altura);raiz.visible=false;
 if(rival)scene.add(raiz);else player.add(raiz);
 const mundo=b=>()=>b.getWorldPosition(vec());
 const puntos={manoD:mundo(titan.B.PalmaD),manoI:mundo(titan.B.PalmaI),pieD:mundo(titan.B.PieD),pieI:mundo(titan.B.PieI),
  pecho:()=>titan.B.Torax.localToWorld(vec(0,.37,0)),cabeza:()=>titan.B.Torax.localToWorld(vec(0,1.29,.42)),
  palmas:()=>puntos.manoD().lerp(puntos.manoI(),.5),
  disparo:()=>puntos.palmas().addScaledVector(frente,.46)};   // de dónde salen los especiales
 const frente=vec(0,0,1);
const titanLinks=[0xff4624,0x42cfff].map(c=>mesh(rodG,shine(c,.71),scene));
function titanFocus(at,hands,a){
 const v=ramp(a.p,0,.224)*(1-ramp(a.p,.769,.84));
 titanLinks.forEach((o,i)=>{
  const h=hands[i],d=at.clone().sub(h),r=v*(.077+.026*Math.sin(simTime*38+i));o.visible=true;o.position.lerpVectors(at,h,.5);o.scale.set(r,d.length(),r);o.quaternion.setFromUnitVectors(UP,d.normalize());
  if(!a.spark||a.spark<simTime)flare(h,i?0x3fe6ff:0xff4c1f,1.01*v,.12)
 });if(!a.spark||a.spark<simTime)a.spark=simTime+.067
}

 function hide(){titanLinks.forEach(o=>o.visible=false)}
 hide();
 function stopEffects(){
  hide();voiceAt=0;
  for(const s of sonidos)s.stop();
  sonidos.clear()
 }
 function hit(g){
  titan.hit(g.dir,1.85+g.daño*.39)
 }
 function ataque(ranura,a,decir){
  if(ranura==='ray'||ranura==='wave')playVoice(ranura,.9);
  else if(rival&&decir&&ranura==='tail')decir('hah',.45,.85);
  return true
 }
 function animate(c,dt){
  if(rival){raiz.position.copy(c.pos);raiz.rotation.set(0,c.cara,0)}
  frente.copy(c.adelante);const d=Math.max(.15,c.rapidez),a=c.accion;
  nowStep=null;
  titan.animate(c.tiempo,c.fasePaso,c.correr,c.vuelo,c.aterrizaje,a,c.viraje,dt,c.inclinacion,c.saludo,c.carga,c.rapidez,c.enSuelo,c.vel.dot(frente)/d,(c.vel.x*frente.z-c.vel.z*frente.x)/d,c.bajo);
  if(c.impactoAterrizaje>0)titanStep(0,1,c.rapidez,c.impactoAterrizaje*.51);
  else if(nowStep)titanStep(...nowStep);
  titanMat.uniforms.pulseGold.value=.13+.11*Math.sin(c.tiempo*2.54)+c.saludo+c.carga+(a?.i>=3?pulse(a.p,0,.24,.7,.98):0)
 }
 function getContact(id,a){
  if(!a||a.i<0||a.i>2||a.p<a.hit*.43||a.p>a.hit+.24)return [];
  const parte=ficha.ataques[id].origen,punto=puntos[parte]().addScaledVector(frente,id==='kick'?.41:.37);
  return [{parte,punto,radio:id==='kick'?.39:.33}]
 }
 function updateAttack(dt,c){
  hide();const a=c.accion;
  if(a?.id==='ray'&&a.p<.84)titanFocus(puntos.palmas().addScaledVector(frente,.46),titan.hands(),a);
  if(c.carga>.08)drawIn(puntos.pecho(),1.85,0xffd766)
 }
 function quake(){
  const p=puntos.pieD();p.y=.038;titanStep(0,1,0,3);
  if(!rival)pressureWave(p);
  for(let i=0;i<7;i++){
   const t=PI*2*i/7,pt=p.clone().add(vec(Math.cos(t)*1.36,0,Math.sin(t)*1.36));
   contactDust(pt,UP,1.7);burst(pt,0xffda8a,5,.97,UP)
  }
  return p
 }
 return {id:'regigigas',sabe:['sismo'],raiz,aterriza:()=>false,
  saludo:{nombre:'Voz',ayuda:'Llamada de '+ficha.nombre+'.',aviso:1.3,duracion:2.05,espera:2.1,curva:.8,hace(){playVoice('saludo')},
   icono:'<svg viewBox="0 0 24 24"><path d="M2 9h5l5-5v16l-5-5H2zM16 8q4 4 0 8M19 4q7 8 0 16"/></svg>'},
  getMesh:()=>titan.obj,cadence:titan.cadence,animate,
  getAttachments:()=>puntos,getContact,hit,playVoice,attack:ataque,updateAttack,stopEffects,quake,
  impacto(p){fractures.hit(p,UP,1.35);contactDust(p,UP,1.3);ring(p,UP,0xffc252,1.56,.35);playClip('foot0',.45,.82)},
  reset(){stopEffects();titan.reset();titanMat.uniforms.pulseGold.value=0},
  dispose(){stopEffects();raiz.removeFromParent();titan.obj.skeleton.dispose();titanMat.dispose();for(const o of titanLinks){o.removeFromParent();o.material.dispose()}}
 }
},{clase:'titan-mode',
 insignia:'<path d="M32 2 Q55 2 50 24 L38 56 Q32 67 26 56 L14 24 Q9 2 32 2Z" fill="#ffc74e"/>'+[[32,10],[23,19],[41,19],[32,26],[32,35],[32,43],[32,51]].map(([x,y])=>'<circle cx="'+x+'" cy="'+y+'" r="3.1" fill="#261f25"/>').join('')
});

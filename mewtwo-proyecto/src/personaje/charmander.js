// The rest pose and the axes are shared by Blender and the room.
function createCharmander(T,bytes,makeMaterial){
 const V=(...p)=>new T.Vector3(...p),Q=()=>new T.Quaternion(),xyz=(x,y,z)=>V(x*.2,z*.2,-y*.2);
 const PI=Math.PI,clamp=x=>Math.min(1,Math.max(0,x)),ramp=(t,a,b)=>{let u=clamp((t-a)/(b-a));return u*u*(3-2*u)},wave=(p,a,b,c,d)=>ramp(p,a,b)*(1-ramp(p,c,d));
 const n=new DataView(bytes.buffer,bytes.byteOffset).getUint32(12,true),doc=JSON.parse(new TextDecoder().decode(bytes.subarray(20,n+20)));
 function read(i){const d=doc.accessors[i],v=doc.bufferViews[d.bufferView];return new (d.type==='VEC3'?Float32Array:Uint32Array)(bytes.buffer,bytes.byteOffset+28+n+v.byteOffset,v.byteLength/4)}
 const rig=new T.Group(),bones=[],limbs=[],tail=[];
 function bone(name,parent,p){
  const b=new T.Bone();b.name=name;b.i=bones.length;bones.push(b);b.rest=xyz(...p);
  b.home=b.rest.clone().sub(parent?.rest||V());b.position.copy(b.home);(parent||rig).add(b);return b
 }
 const hip=bone('Cadera',null,[0,0,1.637]),body=bone('Pecho',hip,[0,0,2.661]),head=bone('Cabeza',body,[0,-.13,4.237]),jaw=bone('Mandibula',head,[0,-.671,4.785]);
 for(const s of [-1,1]){
  let k=s<0?'_D':'_I',arm=bone('Brazo'+k,body,[s*.782,0,3.622]),fore=bone('Codo'+k,arm,[s*1.437,-.233,3.335]),hand=bone('Mano'+k,fore,[s*1.836,-.437,3.185]),leg=bone('Muslo'+k,hip,[s*.867,0,1.823]),foot=bone('Pie'+k,leg,[s*1.051,-.19,.62]);
  limbs.push({arm,fore,hand,leg,foot,s})
 }
 const palate=bone('Paladar',head,[0,-1.36,4.735]);
 const path=[[0, 0.521, 1.642, 0.761], [0.243, 1.157, 1.343, 0.65], [0.818, 1.817, 1.085, 0.534], [1.658, 2.235, 1.079, 0.417], [2.443, 2.246, 1.294, 0.334], [3.041, 2.022, 1.787, 0.266], [3.349, 1.706, 2.453, 0.19], [3.421, 1.545, 3.015, 0.098]];
 for(let i=0;i<path.length;i++)tail.push(bone('Cola_'+i,tail.at(-1)||hip,path[i]));
 const flame=bone('Fuego',tail.at(-1),[3.421,1.545,2.818]),tip=bone('Punta',flame,[3.42,1.545,3.52]);
 const ps=[],ns=[],colors=[],joints=[],weights=[],tri=[],finish=[],blink=[];
 function mix(a,b=a,r=0){joints.push(a.i,b.i,0,0);weights.push(1-r,r,0,0)}
 for(const ix of doc.scenes[0].nodes){
  const group=doc.nodes[ix],g=parseInt(group.name),{arm,fore,hand,leg,foot}=limbs[group.name.endsWith('I')?1:0];
  for(const j of group.children){
   let o=doc.nodes[j],name=o.name,m=doc.meshes[o.mesh].primitives[0],mat=doc.materials[m.material],albedo=mat.pbrMetallicRoughness.baseColorFactor;
   let p=read(m.attributes.POSITION),normal=read(m.attributes.NORMAL),idx=read(m.indices),off=ps.length/3;
   for(let v of idx)tri.push(v+off);
   const sidesFace=p.length/3>6000?104:56; if(name==="Rostro continuo"&&![8632,3248].includes(p.length/3))throw Error("Revisar topologia facial "+p.length/3);let isEye=/^(Ojo|Iris|Pupila|Luz|Chispa)/.test(name),spark=/^(Luz|Chispa)/.test(name);
   for(let k=0;k<p.length;k+=3){
    const x=p[k],y=p[k+1],z=p[k+2],ax=Math.abs(x);
    ps.push(x,y,z);ns.push(normal[k],normal[k+1],normal[k+2]);
    const row=name==='Rostro continuo'?Math.floor(k/3/(sidesFace)):-1;
    const angle=Math.abs((k/3%(sidesFace))/(sidesFace)*PI*2-PI);
    const lip=row>20&&row<32?ramp(1.112-angle,0,.149):0;
    let ao=1;
    if(g===1)ao-=.31*ramp(y,.68,.842)+.19*(1-ramp(y,.25,.451))*ramp(ax,.07,.174);
    if(g===5)ao*=.74+.26*ramp(y,0,.113);
    if(g===3)ao*=.91;
    if(g===6)ao*=.77+.23*ramp(-z,.105,.308);
    for(let i=0;i<3;i++)colors.push((albedo[i]*(1-lip)+[.061,.009,.018][i]*lip)*ao);
    finish.push(g===7?1:spark?.85:isEye?.55:/^(Peto|Cuerpo|Rostro|Brazo|Dedo|Muslo|Pie|Cola|Planta)/.test(name)&&!lip?.0:-.5);
    if(g===1)mix(hip,body,ramp(y,.398,.718));
    if(g===2){
     if(row>=0&&row<32){
      const w=ramp(1.112-angle,0,.492)*ramp(row,1,18)*(1-ramp(row,20,32));
      const recess=lip*.91*Math.pow(Math.sin(PI*(row-20)/12),2);
      joints.push(head.i,jaw.i,palate.i,0);weights.push((1-w)*(1-recess),w*(1-recess),recess,0);
     }else mix(head);
     if(isEye)blink.push([k/3+off,y,z,1.068+.33*(ax-.137)]);
    }
    if(g===3){
     const blend=1;
     mix(head,jaw,blend*(name==='Interior'?1-ramp(y,.865,.954):1))
    }
    if(g===4){
     if(ax<.209)mix(body,arm,ramp(ax,.116,.207));else if(ax<.333)mix(arm,fore,ramp(ax,.241,.331));else mix(fore,hand,ramp(ax,.337,.386))
    }
    if(g===5)mix(foot,leg,ramp(y,.097,.174));
    if(g===6){
     const sides=name.includes('linea')?(bytes.byteLength<1000000?13:26):(bytes.byteLength<1000000?15:30);
     let ring=Math.floor(k/(3*sides)),nRings=Math.round(p.length/3/sides);
     const frac=nRings===19?Math.min(35,ring*2)/5:7*ring/(nRings-1);
     let i=Math.min(6,Math.floor(frac));mix(tail[i],tail[i+1],frac-i)
    }
    if(g===7)mix(flame,tip,ramp(y,.611,.845))
   }
  }
 }
 const geo=new T.BufferGeometry();
 for(const [a,d,n] of [['position',ps,3],['normal',ns,3],['color',colors,3],['skinIndex',joints,4],['skinWeight',weights,4],['surface',finish,1]])geo.setAttribute(a,a==='skinIndex'?new T.Uint16BufferAttribute(d,n):new T.Float32BufferAttribute(d,n));
 geo.setIndex(tri);
 const mat=makeMaterial?makeMaterial():new T.MeshStandardMaterial({vertexColors:true,roughness:.49,side:T.DoubleSide});
 const obj=new T.SkinnedMesh(geo,mat);obj.name='Charmander';obj.castShadow=true;obj.frustumCulled=false;rig.add(obj);rig.updateMatrixWorld(true);obj.bind(new T.Skeleton(bones));
 const memory=bones.map(()=>Q()),prevHip=V();
 let fresh=true,lastBlink=0;
 // ---- Marcha sin deslizamiento ----
 // Cada pierna alterna apoyo y vuelo. En el apoyo el pie se fija en el suelo y la pierna lo alcanza (IK);
 // en el vuelo el pie se levanta y se adelanta hasta el siguiente apoyo. La cadencia sale del largo del paso.
 const LEG=limbs[0].foot.home.length(),legBones=new Set(limbs.flatMap(l=>[l.leg,l.foot]));
 const gait=limbs.map(()=>({u:0,v:0,lift:0,stance:true,newStance:true,locked:false,plant:V(),pisa:V(),dx:0,dz:0}));
 const poseLeg=limbs.map(()=>Q()),poseFoot=limbs.map(()=>Q());
 const tailSpring=tail.map(()=>({x:0,vx:0,y:0,vy:0})),lean={x:0,vx:0,z:0,vz:0};
 const lastHipW=V(),hipVelW=V(),hipAccW=V(),lastFlameW=V(),flameVelW=V(),accL=V(),velL=V();
 const qT=Q(),qA=Q(),qB=Q(),vT=V(),vS=V(),vA=V(),eu=new T.Euler(),hipInv=new T.Matrix4(),vMat=new T.Matrix4();
 let snap=0,snapS=0,tracked=false,ritmoAntes=0,tira=0,empuje=0,empujeV=0;
 const ease=x=>{x=clamp(x);return x*x*(3-2*x)},lerp=(a,b,k)=>a+(b-a)*k,sole=(s,f=.12)=>V(.023*s,-.12,f);
 // Zancada para una velocidad: S, medio paso apoyado; d, parte del ciclo con el pie en el suelo; w, velocidad de la fase (rad/s).
 // Las piernas son cortas: para ir más deprisa no da más pasos, sino que alarga el salto entre uno y otro (d baja). El pie apoyado
 // recorre siempre justo lo que avanza el cuerpo, así que no patina.
 function stride(pace){
  const r=clamp(pace/2.5),x=clamp((pace-2.5)/2),S=.1+.12*r+.014*x,k=S*rig.scale.x/PI,w=pace>.02?Math.min(.6*pace/k,9.2+1.7*pace):0;
  return {r,x,S,w,d:pace>.02?Math.max(.11,Math.min(.6,k*w/pace)):.6}
 }
 function cadence(pace,yawRate=0){
  const walk=stride(pace).w;
  return Math.max(walk,Math.min(10,Math.abs(yawRate)*3.2)*(1-clamp(pace/.35)))
 }
 // Pie en el aire: sigue un poco hacia atrás al despegar, pasa rápido por debajo y ya retrocede cuando toca el suelo
 const vuelve=v=>.5-.5*Math.cos(PI*v)-.055*Math.sin(2*PI*v);
 // Pie apoyado: llega con el talón, se planta entero y se despega rodando sobre los dedos. + = punta abajo, talón arriba
 const rueda=(a,punta,talon)=>punta*ease((a-.5)/.5)-talon*(1-ease(a/.2));
 function animate(t,phase,run,air,land,a,turn,dt,aim,joy=0,m={}){
  dt=Math.min(Math.max(dt,1e-4),.05);
  const ch=m.charge||0,yawRate=m.yawRate||0;
  const id=a?.id||'',p=a?.p||0,h=a?.hit||.45;
  let strike=id==='jab'||id==='cross',bite=id==='upper',kick=id==='kick',spin=id==='tail',cast=id==='orb',breath=id==='ray',vortex=id==='wave',dash=id==='dash';
  let lead=id==='cross'?1:-1,wind=wave(p,0,h*.48,h*.56,h*.95),push=wave(p,h*.51,h,h+.047,h+.38),reach=wave(p,h*.42,h,h+.06,.83),after=wave(p,h,h+.117,h+.181,.98),all=wave(p,0,.205,.718,.995);
  const load=cast?wave(p,0,.22,.308,h):0,roar=breath?wave(p,.125,h,.794,.982):cast?push:vortex?wave(p,.125,.46,.693,.983):0;
  const legsBusy=(cast||breath)?all*(1-clamp(run*2.2)):all;
  const move=run*(1-.84*legsBusy)*(1-air),idle=Math.sin(t*3.25),hop=joy+.42*air;
  const gw=(1-air)*(1-legsBusy)*(1-joy);
  const {S,d,x:prisa}=stride(m.pace??run*2.5),r=clamp(run),stepW=Math.max(move,clamp(Math.abs(yawRate)/2.5)*(1-air)*(1-legsBusy));
  const tremble=ch*(.011*Math.sin(t*47)+.007*Math.sin(t*73.3));
  // Salto: estirado al subir, encogido en lo alto, se prepara al caer
  const rise=clamp((m.vy||0)/4.5)*air,fall=clamp(-(m.vy||0)/5)*air,apex=air*(1-clamp((m.vy||0)/4.5))*(1-clamp(-(m.vy||0)/5));
  // Ciclo de cada pierna: u en [0,1); apoyo mientras u<d. Ángulo positivo = pie atrás.
  const amp=S*clamp(stepW/.12),legAngle=[0,0];
  for(let k=0;k<2;k++){
   const g=gait[k],u=((phase/(2*PI)+(k?.5:0))%1+1)%1,st=u<d;let z,lift=0,v=0;
   if(st)z=amp*(1-2*u/d);else{v=(u-d)/(1-d);z=-amp+2*amp*vuelve(v);lift=Math.sin(PI*Math.pow(v,.82))}
   g.u=u;g.v=v;g.lift=lift;g.newStance=st;legAngle[k]=-Math.asin(Math.max(-.95,Math.min(.95,z/LEG)))
  }
  const paseo=clamp(stepW/.3),punta=(.38+.42*r)*paseo,talon=(.2-.08*r)*paseo;
  for(const g of gait)g.gira=g.newStance?rueda(g.u/d,punta,talon):lerp(punta,-talon,ease(g.v/.8))+(.4*r*wave(g.v,0,.16,.3,.62)-.16*wave(g.v,.4,.66,.8,1))*paseo;
  // Peso: al arrancar se echa hacia delante y al frenar se sienta hacia atrás, con un muelle que lo une todo
  const va=m.pace??run*2.5;if(!fresh)tira=lerp(tira,clamp((va-ritmoAntes)/dt/14,-1,1),1-Math.exp(-dt*16));ritmoAntes=va;
  empujeV+=(95*(clamp(tira,-1,.8)*(tira<0?.52:.34)*(1-air)-empuje)-14*empujeV)*dt;empuje+=empujeV*dt;
  const atras=Math.max(0,-empuje),quieto=(1-paseo)*(1-air)*(1-all)*(1-ch)*(1-joy),peso=Math.sin(t*.83)+.35*Math.sin(t*1.9+1);
  // Cadera: gira hacia la pierna adelantada, se balancea y en carrera rebota en la fase de vuelo
  const yawHip=.3*(legAngle[1]-legAngle[0])*.5,rollHip=.26*(legAngle[1]-legAngle[0])*.5;
  let bounce=0;
  bounce=-(.007+.036*r+.016*prisa)*Math.cos(4*PI*(gait[0].u-d/2))*clamp(stepW/.3)*gw;
  accL.copy(hipAccW).applyQuaternion(qB.copy(rig.getWorldQuaternion(qA)).invert());
  hip.position.copy(hip.home);
  hip.position.y+=.005*idle-.066*land-.031*wind+.057*push*(bite||vortex?1:0)+.061*hop+.059*all*(spin?1:0)+(kick?-.03*wind+.028*push:strike?-.022*reach:0);
  hip.position.z+=.046*push-.031*wind-.037*after;
  hip.position.x+=tremble*.6+.016*peso*quieto;hip.position.y-=.16*atras;hip.position.z-=.1*atras;
  hip.rotation.set(.4*empuje+.1*move+.05*r*move+.046*land+Math.max(-.08,Math.min(.08,.006*accL.z))*(1-air),spin?-2*PI*ramp(p,.173,.919):yawHip*gw,-turn*(.071+.16*r+.08*prisa)+rollHip*gw+.035*peso*quieto+tremble+(strike?-lead*.09*reach:0),'YXZ');
  body.rotation.set(.75*empuje-.12*rise+.15*apex-.05*fall+.16*move+.08*r*move+.13*prisa*move+.035*Math.sin(2*phase-.9)*r*move+.193*land+.026*idle+.2*wind-.247*load+.12*ch+tremble*1.6+(breath?.21*roar:cast?.345*push:bite?.302*push:kick?.62*push-.2*wind:strike?.12*wind+.2*reach:dash?.63*all:.11*push),strike?lead*(.38*wind-.643*reach):-1.7*yawHip*gw,joy*.115+.049*Math.sin(t*2.13)*quieto-.05*peso*quieto-.17*turn-1.5*rollHip*gw+(strike?lead*.095*reach:0),'YXZ');
  head.rotation.set(-.187*move-.14*prisa*move-.117*land+.028*Math.sin(t*2.24)+.108*wind-.135*load-.086*joy-.34*ch-(cast||breath?.16*roar+aim*all:bite?-.194*push:kick?.34*push:0)-.045*Math.sin(2*phase)*move,-.49*body.rotation.y-.16*turn+.098*Math.sin(1.42*t)*(1-ch),-.181*joy-.051*Math.sin(1.87*t)+.5*rollHip*gw+tremble,'YXZ');
  // La cabeza va firme: deshace casi todo lo que se mueven la cadera y el cuerpo, y así la mirada no se bambolea
  if(!spin&&!strike){const f=.86*paseo*gw;head.rotation.y=lerp(head.rotation.y,-(yawHip-1.7*yawHip)*gw-.2*turn,f);head.rotation.z=lerp(head.rotation.z,-.72*(hip.rotation.z+body.rotation.z)+.03*Math.sin(phase-.6),f)}
  head.rotation.x-=.8*empuje;
  // Parado mira a un lado y a otro, sin prisa
  head.rotation.y+=.3*quieto*(ease(Math.sin(t*.47)*3-1.6)-ease(-Math.sin(t*.47)*3-1.6));
  const chirp=!a&&!joy&&!ch&&run<.13&&air<.01?wave(t%6.29,2.49,2.83,3.01,3.54)*.214:0;
  const mouthOpen=bite?.593*wave(p,0,.245,.335,.49):cast?.144*load+.506*wave(p,.31,h,.672,.904):breath?.606*wave(p,.023,h,.822,.986):vortex?.354*roar:0;
  const talk=m.voice||0,speak=talk>.04?.1+.4*Math.pow(talk,1.4):0;
  head.rotation.x-=.05*talk;
  jaw.rotation.x=Math.max(chirp,.567*joy,mouthOpen,speak,ch*(.2+.26*ramp(Math.sin(t*2.7),-.2,.8)));
  for(let k=0;k<2;k++){
   let {arm,fore,hand,leg,foot,s}=limbs[k];
   let front=s===lead,sw=-legAngle[k]/.83*(1-all);
   let lift=-.19-.42*move+1.1*atras+.3*rise-.15*apex+.2*fall+.095*idle*(1-move)+.326*joy+.07*sw*move+.371*air+.35*joy-.2*ch;
   let ext=-.003+.3*legAngle[k]+.16*move-.5*atras-.24*joy-.38*ch;
   // Zarpazo: la garra sube por detrás y baja en diagonal cruzando por delante; el otro brazo se recoge
   if(strike){if(front){lift+=1.35*wind-1.05*reach;ext+=-.4*wind+1.45*reach}else{ext-=.35*all;lift+=.1*all}}
   // Placaje: brazos atrás mientras se lanza
   if(kick){ext-=.25*wind+.7*push;lift+=.15*wind+.3*push}
   if(joy)lift+=.614*joy;
   if(bite||dash||cast||breath)ext+=.66*wind-.735*(dash?all:Math.max(push,roar));
   if(spin||vortex)lift+=.55*all;
   if(vortex)ext+=.72*wind-.492*push;
   arm.rotation.set(.106*sw+tremble,-s*ext,s*lift,'YZX');
   // braceo: cada brazo va al revés que su pierna, con el codo doblado y un poco tarde
   const brazo=-1.05*lerp(legAngle[k],-amp/LEG*Math.cos(phase+(k?PI:0)-PI*d-.35),.5)*gw;arm.quaternion.premultiply(qA.setFromAxisAngle(vA.set(1,0,0),brazo));
   fore.rotation.set(.192*air,-s*(.136+.5*move+.25*Math.max(0,-brazo)+.315*wind-.218*reach-.196*joy+.55*ch),s*(.116+.181*idle+.117*air));
   hand.rotation.set(.106*idle,-s*.128*push,s*(.136*joy+.156*push+.24*ch+(strike&&front?.45*reach-.2*wind:0)));
   // pose de las piernas fuera de la marcha (ataques, saludo, salto)
   const raised=s===1?joy:0,extend=0,shove=kick?(s===lead?.42:-.18)*push+.12*wind:0;
   leg.rotation.set(shove-.62*apex+.18*rise-.25*fall-.19*air*s+.044*land-1.276*extend-.923*raised,0,s*(.081*air+.124*extend+.174*raised));
   foot.rotation.set(-leg.rotation.x*.76+.31*air-1.71*extend-1.012*raised,s*.071,0);
   poseLeg[k].copy(leg.quaternion);poseFoot[k].copy(foot.quaternion);
  }
  // Cola: movimiento propio más un muelle que responde a aceleraciones y giros del cuerpo
  const driveYaw=clamp(.5+.03*accL.x)-.5,drivePitch=clamp(.5-.022*accL.z-.004*accL.y)-.5;
  for(let i=0;i<tail.length;i++){
   const sp=tailSpring[i],k=150-70*i/(tail.length-1),c=2*.3*Math.sqrt(k);
   const ty=i?tailSpring[i-1].y*.95:driveYaw,tx=i?tailSpring[i-1].x*.95:drivePitch;
   sp.vy+=(k*(ty-sp.y)-c*sp.vy)*dt;sp.y+=sp.vy*dt;sp.vx+=(k*(tx-sp.x)-c*sp.vx)*dt;sp.x+=sp.vx*dt;
  }
  for(let i=0;i<tail.length;i++){
   const u=i/(tail.length-1),w=t*3.07-u*2.76,lash=spin?wave(p,.124+u*.113,.442+u*.083,.608,.919):0,sp=tailSpring[i];
   const sway=-.55*yawHip*gw*Math.cos(u*2.6)-(i?0:1.6*yawHip*gw);
   tail[i].rotation.set(.063*Math.sin(w)+.05*move*Math.sin(2*phase-u*3.2)+.107*air-.066*wind+.22*sp.x-(i===0?.7*empuje:.12*empuje)+(i===0?.42*ch:.1*ch)+tremble*(1+u),.066*Math.cos(w)*(1-.6*ch)+sway*.35+.22*sp.y-(i===0?.31*turn-.145*joy:0)+lash*(i===0?.28:.03),.034*Math.sin(w+.9)-.132*lash-.034*roar)
  }
  // suavizado de todo menos piernas y pies (siguen la marcha exactamente)
  let follow=1-Math.exp(-dt*(a?43:22));
  for(let b of bones){
   if(b===flame||b===tip||legBones.has(b))continue;
   if(!fresh)b.quaternion.slerp(memory[b.i],1-follow);
   memory[b.i].copy(b.quaternion)
  }
  if(!fresh)hip.position.lerp(prevHip,1-follow);prevHip.copy(hip.position);
  // Las piernas toman primero la postura que no es de marcha (ataque, salto, saludo); la marcha se mezcla encima, más abajo
  for(let k=0;k<2;k++){const {leg,foot}=limbs[k];leg.quaternion.copy(poseLeg[k]);foot.position.copy(foot.home);foot.quaternion.copy(poseFoot[k])}
  rig.updateMatrixWorld(true);
  // Apoyo en el suelo: el pie apoyado más bajo toca el piso; en el vuelo de la carrera se conserva la altura
  if(!air){
   const invScale=1/Math.hypot(...rig.matrixWorld.elements.slice(0,3));let min=9;
   for(const {foot,s} of limbs)for(const f of [.024,.219])min=Math.min(min,sole(s,f).applyMatrix4(foot.matrixWorld).y-rig.matrixWorld.elements[13]);
   // En marcha la cadera va a su altura, y más arriba corriendo, que casi todo el tiempo va por el aire; fuera de ella, a la que deja los pies en el suelo
   snap=lerp(Math.min(.09,Math.max(-.035,.003-min*invScale)),.12-hip.home.y-limbs[0].leg.position.y-limbs[0].foot.home.y+(.055*r+.012*prisa-.008)*paseo,gw);
   // suavizado del ajuste al suelo: al cambiar de pie de apoyo ya no da tirones
   snapS=lerp(snapS,snap,1-Math.exp(-dt*(snap>snapS?40:22)));
   hip.position.y+=snapS*(1-.89*(spin?all:0))+bounce-.03*ch;rig.updateMatrixWorld(true)
  }else snap=snapS=0;
  // Marcha: cada pie sigue un camino continuo y la pierna lo persigue. Apoyado, su punto del suelo queda fijo (no patina); en el aire
  // sale con la velocidad que llevaba, se recoge por detrás, pasa por debajo y ya retrocede cuando vuelve a tocar el suelo.
  hipInv.copy(hip.matrixWorld).invert();
  const alto=(.02+.062*r+.028*prisa)*Math.max(stepW,.35*ch),sale=Math.min(2*amp*(1-d)/d,2.6*amp),centro=hip.home.z-.022*r;
  for(let k=0;k<2;k++){
   const {leg,foot,s}=limbs[k],g=gait[k],toca=g.newStance&&!g.stance;
   const x=leg.position.x+foot.home.x+.023*s,z0=centro+leg.position.z+foot.home.z+.12;   // dónde pisa parado
   if(fresh)g.dx=g.dz=0;
   let z,y=0;
   if(g.newStance)z=amp*(1-2*g.u/d);
   else{const v=g.v,q=v*v,c=q*v;z=amp*(4*c*-1+6*q-1)-sale*(2*c-3*q+v);y=alto*Math.sin(PI*Math.pow(v,.8))}
   g.pisa.set(x*lerp(1,.86,r*paseo)+g.dx,y,z0+z+g.dz).applyMatrix4(rig.matrixWorld);
   if(g.newStance&&gw>.6){
    if(toca||!g.locked){if(toca){g.dx=g.dz=0;g.pisa.set(x*lerp(1,.86,r*paseo),0,z0+z).applyMatrix4(rig.matrixWorld);if(stepW>.2)m.step?.(.16+.11*r,k)}g.plant.copy(g.pisa);g.locked=true}
    // si el cuerpo gira o se para, el pie fijo se queda donde pisó hasta que ya no llega
    if(g.plant.distanceTo(g.pisa)>.16*rig.scale.x)g.plant.lerp(g.pisa,1-Math.exp(-dt*9));
    vT.copy(g.plant)
   }else{
    if(g.locked){   // despega desde donde estaba de verdad y se va incorporando a su camino
     g.locked=false;vT.copy(g.plant).applyMatrix4(vMat.copy(rig.matrixWorld).invert());g.dx=vT.x-x*lerp(1,.86,r*paseo);g.dz=vT.z-z0-z
    }
    const e=Math.exp(-dt*11);g.dx*=e;g.dz*=e;vT.copy(g.pisa)
   }
   g.stance=g.newStance;
   // del punto que pisa a la articulación: el pie rueda sobre el talón o sobre los dedos
   const eje=sole(s,g.gira>0?.2:.03);
   vT.applyMatrix4(hipInv).sub(leg.position);
   vT.sub(vS.copy(sole(s)).sub(eje).add(eje.applyQuaternion(qA.setFromAxisAngle(vA.set(1,0,0),g.gira))).applyQuaternion(qB.copy(hip.quaternion).invert()));
   const ratio=Math.min(1.2,Math.max(.5,vT.length()/LEG));
   qT.setFromUnitVectors(vA.copy(foot.home).normalize(),vS.copy(vT).normalize());
   leg.quaternion.copy(poseLeg[k]).slerp(qT,gw);foot.position.copy(foot.home).multiplyScalar(lerp(1,ratio,gw));
   qT.copy(hip.quaternion).multiply(leg.quaternion).invert().multiply(qB.setFromEuler(eu.set(g.gira,s*.071,0)));
   foot.quaternion.copy(poseFoot[k]).slerp(qT,gw)
  }
  const ground=rig.matrixWorld.elements[13];
  // Ningún pie se mete en el suelo, tampoco la punta al despegar
  if(!air&&gw>.35){
   rig.updateMatrixWorld(true);
   for(const {foot,s} of limbs){
    let y=9;for(const f of [.024,.219])y=Math.min(y,sole(s,f).applyMatrix4(foot.matrixWorld).y);
    if(y<ground)foot.position.add(vS.set(0,(ground-y)/Math.hypot(...rig.matrixWorld.elements.slice(0,3)),0).applyQuaternion(qB.copy(hip.quaternion).invert()))
   }
  }
  fresh=false;
  const aperture=jaw.rotation.x;
  palate.position.copy(palate.home);
  palate.position.z-=.102*ramp(aperture,0,.21)+.024*aperture;
  palate.position.y-=.091*Math.sin(aperture);
  // Llama: se inclina contra su propio movimiento (con un poco de rebote) y se estira con la velocidad
  velL.copy(flameVelW).applyQuaternion(qB.copy(rig.getWorldQuaternion(qA)).invert());
  const speedF=Math.min(1.6,velL.length());
  lean.vx+=(90*(Math.max(-.85,Math.min(.85,-.62*velL.z))-lean.x)-4.8*lean.vx)*dt;lean.x+=lean.vx*dt;
  lean.vz+=(90*(Math.max(-.85,Math.min(.85,.62*velL.x))-lean.z)-4.8*lean.vz)*dt;lean.z+=lean.vz*dt;
  const flick=1+ch;
  const rot=hip.quaternion.clone();for(const b of tail)rot.multiply(b.quaternion);
  flame.quaternion.copy(rot.invert()).multiply(Q().setFromEuler(new T.Euler(lean.x+.083*Math.cos(13*t)*flick,.11*Math.sin(9*t)*flick,lean.z+.092*Math.sin(10*t)*flick)));
  tip.rotation.set(.124*Math.cos(t*13.1)*flick,.23*Math.sin(21*t),(.227*Math.sin(t*12.9)+.118*Math.sin(t*23))*flick);
  const heat=(1+.055*Math.sin(t*15.2)*flick+.31*(roar+load)+.154*all)*(1+.2*speedF)*(1+1.25*ch*(.92+.08*Math.sin(t*19)));
  flame.scale.set((1+.09*roar)*(1-.07*speedF)*(1+.55*ch),heat,(1+.07*roar)*(1-.07*speedF)*(1+.55*ch));
  rig.updateMatrixWorld(true);
  // velocidades del mundo para la cola y la llama (se usan en el cuadro siguiente)
  const hw=world(hip),fw=world(flame);
  if(tracked){
   vA.copy(hw).sub(lastHipW).divideScalar(dt);
   vS.copy(vA).sub(hipVelW).divideScalar(dt);hipAccW.lerp(vS,1-Math.exp(-dt*18));hipVelW.copy(vA);
   vT.copy(fw).sub(lastFlameW).divideScalar(dt);flameVelW.lerp(vT,1-Math.exp(-dt*25))
  }
  lastHipW.copy(hw);lastFlameW.copy(fw);tracked=true;
  const u=t%4.37,ey=wave(u,2.027,2.095,2.123,2.226);
  if(makeMaterial&&ey!==lastBlink){
   const attr=geo.attributes.position;
   for(const [i,y,z,base] of blink){let dy=(base-y)*ey*.974;attr.setY(i,y+dy).setZ(i,z-dy*.32)}
   lastBlink=ey;attr.needsUpdate=true
  }
  if(mat.uniforms?.clock)mat.uniforms.clock.value=t
 }
 function world(b,x=0,y=0,z=0){return V(x,y,z).applyMatrix4(b.matrixWorld)}
 function mouth(){return world(head,0,.092-.10*Math.sin(jaw.rotation.x),.355)}
 function fire(){return world(flame,0,.116,0)}
 function contact(a){if(a.i===2)return fire();if(a.i===1)return world(head,0,.2,.27);if(a.id==='upper')return mouth();const j=a.id==='cross'?1:0;return world(limbs[j].hand,j?.067:-.067,-.018,.037)}
 return {rig,hip,bones,obj,geo,limbs,flame,tip,blink,animate,mouth,fire,contact,cadence,flameVel:()=>flameVelW,
  reset(){fresh=true;tracked=false;snap=0;tira=empuje=empujeV=0;hipAccW.set(0,0,0);hipVelW.set(0,0,0);flameVelW.set(0,0,0);lean.x=lean.z=lean.vx=lean.vz=0;tailSpring.forEach(q=>q.x=q.y=q.vx=q.vy=0);gait.forEach(g=>{g.locked=false;g.dx=g.dz=0})},
  feet:()=>limbs.map(l=>world(l.foot))}
}


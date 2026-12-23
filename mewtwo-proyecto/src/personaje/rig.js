function makeRig(bytes,classicRig=false,exportMesh=false){
 const end=new DataView(bytes.buffer,bytes.byteOffset).getUint32(12,true)+20,doc=JSON.parse(new TextDecoder().decode(bytes.subarray(20,end)));
 function read(i){
  const a=doc.accessors[i],v=doc.bufferViews[a.bufferView],t=a.type==='VEC3'?Float32Array:Uint32Array;
  return new t(bytes.buffer,bytes.byteOffset+end+8+v.byteOffset,v.byteLength/4)
 }
 const rig=new T.Group(),bones=[],joints=[],parts=[],paw=[],ankle=[],chain=[];
 const bone=(name,parent,x,y,z)=>{
  const b=new T.Bone();b.name=name;b.i=bones.length;b.rest=vec(x,y,z);b.position.copy(b.rest);
  if(parent)b.position.sub(parent.rest);b.home=b.position.clone();(parent||rig).add(b);bones.push(b);return b
 };
 const root=bone('Pelvis',null,0,.853,0),body=bone('Columna',root,0,1,0),neck=bone('Cabeza',body,0,1.336,.023),plate=bone('Faldon',root,0,.907,.18);
 for(let i=0;i<2;i++){
  let s=i?1:-1,k=i?'I':'D',arm=bone('Hombro_'+k,body,s*.238,1.255,0),pad=bone('Hombrera_'+k,body,s*.238,1.256,0),fore=bone('Codo_'+k,arm,s*.35,1.009,.028),hand=bone('Mano_'+k,fore,s*.45,.778,.186);
  let thigh=bone('Cadera_'+k,root,s*.169,.842,0),calf=bone('Rodilla_'+k,thigh,s*.25,.438,.028),foot=bone('Pie_'+k,calf,s*.292,.236,.057);
  parts.push({arm,pad,fore,hand,thigh,calf,foot,s});paw.push(hand);ankle.push(foot)
 }
 const path=[[0,.67,-.072],[-.066,.626,-.184],[-.272,.64,-.31],[-.524,.714,-.364],[-.688,.868,-.36],[-.716,1.048,-.33],[-.642,1.236,-.31],[-.604,1.398,-.312],[-.67,1.536,-.296],[-.788,1.586,-.254],[-.896,1.56,-.208],[-.978,1.488,-.168],[-1.012,1.411,-.15]];
 for(let p of path)chain.push(bone('Cola_'+chain.length,chain.at(-1)||root,...p))
 let finish=[];
 const surfaces=[[.55,.01,-1],[.453,.035,-1],[.67,.09,0],[.244,.79,0],[.29,.523,0],[.397,.668,0],[.204,.836,0],[.156,.53,.5],[.118,.715,0],[.108,.77,0],[.31,.484,0],[.26,.28,1]];
 const shade=classicRig?null:typeof baked==='undefined'?null:baked;
 const positions=[],normals=[],indices=[],colors=[],ji=[],jw=[];
 const weight=(a,b,t)=>{t=clamp(t);ji.push(a.i,b.i,0,0);jw.push(1-t,t,0,0)}
 for(let id of doc.scenes[0].nodes){
  const group=doc.nodes[id],g=parseInt(group.name);
  if(g>8)continue;
  let {arm,pad,fore,hand,thigh,calf,foot}=parts[group.name.endsWith('I')?1:0];
  for(let k of group.children){
   const node=doc.nodes[k],name=node.name,m=doc.meshes[node.mesh].primitives[0],c=doc.materials[m.material].pbrMetallicRoughness.baseColorFactor,p=read(m.attributes.POSITION),n=read(m.attributes.NORMAL),idx=read(m.indices),off=positions.length/3;
   if(g!==2||exportMesh)for(let j of idx)indices.push(j+off);
   for(let j=0;j<p.length;j+=3){
    let x=p[j],y=p[j+1],z=p[j+2];positions.push(x,y,z);normals.push(n[j],n[j+1],n[j+2]);let [rough,metal,kind]=surfaces[m.material]||surfaces[0],ao=shade?(shade[positions.length/3-1]??255)/255:1;
    
    if(classicRig){
     const eye=g===3&&!/Rostro|Oreja/.test(name);
     rough=eye?.278:g===4?.405:.472;metal=.013;kind=eye?0:(m.material===1?-3:-2);
     if(name.startsWith('Reflejo'))kind=1;
     const ax=Math.abs(x);
     ao=.951;
     if(eye){
      let edge=1-ramp(y,1.441+.71*ax,1.45+.865*ax);
      ao=.624+edge*.372;
      if(name.includes('Iris'))ao*=1.29-.54*ramp(y,1.461,1.507);
     }
     if(!eye){
      if(g===1)ao-=.24*Math.exp(-((y-1.305)**2)/.011)-.01;
      if(g===1&&y<.95)ao-=.23*ramp(ax,.05,.167);
      if(g===8)ao-=.28*(1-ramp(ax,.086,.211))*ramp(y,.451,.628);
      if(g===6)ao-=.21*ramp(y,1.109,1.263);
      if(g===3)ao-=.146*(1-ramp(y,1.355,1.475));
      ao*=.8+.2*ramp(y,0,.099);
     }
    }
    finish.push(rough,metal,ao,kind);let albedo=m.material===8?.064:m.material===9?.19:m.material===3?1.17:m.material===0?.85:1;
    if(classicRig){
      albedo=g===3?1.02:.965;
      if(!/Mirada|Reflejo|Narina|Boca|Pupila|Iris/.test(name)){
       albedo*=1+.013*Math.sin(31*x+13*y)*Math.cos(23*z-12*y)+.009*Math.cos(77*z+38*y+41*x);
       if(exportMesh)albedo*=.52+.48*ao;
      }
    }colors.push(c[0]*albedo,c[1]*albedo,c[2]*albedo);
    let b=root;
    if(g===2){
     let pt=vec(x,y,z),dist=Infinity,which=0,u=0;
     for(let l=0;l<chain.length-1;l++){
      let a=chain[l].rest,v=chain[l+1].rest.clone().sub(a),w=pt.clone().sub(a),f=clamp(w.dot(v)/v.lengthSq()),d=w.addScaledVector(v,-f).lengthSq();
      if(d<dist){which=l;u=f;dist=d}
     }
     weight(chain[which],chain[which+1],u);continue
    }
    if(g===1){
     if(name.includes('occipital')||name==='Cuello'){weight(body,neck,ramp(y,1.27,1.46));continue}
     weight(root,body,ramp(y,.9,1.143));continue
    }
    if(g===3)b=neck;
    if(g===4)b=body;
    if(g===5&&/Faldon/.test(name))b=plate;
    if(classicRig&&g===6){if(y<.84)weight(hand,fore,ramp(y,.759,.825));else weight(arm,fore,1-ramp(y,.951,1.061));continue}
    if(classicRig&&g===8){if(y<.337)weight(foot,calf,ramp(y,.19,.284));else weight(calf,thigh,ramp(y,.366,.516));continue}
    if(g===6){
     if(name.startsWith('Brazo')){weight(arm,fore,1-ramp(y,.96,1.07));continue}
     b=name.startsWith('Hombrera')?pad:arm
    }
    if(g===7)b=/Palma|Dedo|Yema/.test(name)?hand:fore;
    if(g===8){
     if(name.startsWith('Muslo')){weight(calf,thigh,ramp(y,.38,.499));continue}
     b=/Dedo|Pie|Greba/.test(name)?foot:calf
    }
    weight(b,b,0)
   }
  }
 }
 const geo=new T.BufferGeometry();
 for(let [key,arr,dim] of [['position',positions,3],['normal',normals,3],['color',colors,3],['skinIndex',ji,4],['skinWeight',jw,4]])geo.setAttribute(key,key==='skinIndex'?new T.Uint16BufferAttribute(arr,dim):new T.Float32BufferAttribute(arr,dim));
 geo.setAttribute('skinPoint',geo.attributes.position);geo.setIndex(indices);geo.setAttribute('finish',new T.Float32BufferAttribute(finish,4));
 const mat=typeof alloy==='function'?alloy():new T.MeshStandardMaterial({vertexColors:true}),obj=new T.SkinnedMesh(geo,mat);
 obj.castShadow=true;obj.receiveShadow=true;rig.add(obj);rig.updateMatrixWorld(true);obj.bind(new T.Skeleton(bones));obj.frustumCulled=false;
 // Angle and stance memory persists through transitions.
 const buffers=bones.map(b=>({a:b.quaternion.clone(),b:b.quaternion.clone(),last:0}));
 const legs=parts.map(()=>({locked:false,spot:vec(),angle:0}));
 const pelvisTarget=vec(),pelvisFiltered=vec();
 let stepLoad=0,compression=0,hipsDrift=0,headLag=0,driftRate=0,primed=false,followTurn=0,previousMove='',followSpeed=0;
 const Y=vec(0,1,0),X=vec(1,0,0),qPool=Array.from({length:64},()=>new T.Quaternion());let qi=0;const Q=()=>qPool[qi++&63].identity();
 function inertia(b,hz,dt,mix=1){
  const mem=buffers[b.i],f=1-Math.exp(-hz*dt);
  if(!primed){mem.a.copy(b.quaternion);mem.b.copy(b.quaternion)}
  mem.a.slerp(b.quaternion,f);mem.b.slerp(mem.a,f);
  b.quaternion.slerp(mem.b,mix)
 }
 function settle(t,phase,run,flight,lift,land,name,p,wind,hit,push,turn,par){
  const {dt,vel,pace,cadence,face,yawRate,aim}=par;
  let stride=1-flight,locomotion=clamp(run*1.7),active=name!=='',w=pulse(p,0,hit*.63,.71,1);
  const fast=ramp(run,.34,.93),sway=Math.sin(t*.971+.46)*.012+Math.sin(2.02*t)*.009,breath=Math.sin(2.23*t)+.24*Math.sin(4.46*t-.75);
  let attackForce=active?pulse(p,.02,hit,.75,1):0;
  const acc=clamp((pace-followSpeed)*.42,-1,1);
  followSpeed=lerp(followSpeed,pace,1-Math.exp(-dt*6.5));
  followTurn=lerp(followTurn,turn,1-Math.exp(-dt*4.26));
  const move=par.vel,sideSpeed=move.x*Math.cos(face)-move.z*Math.sin(face);
  const transfer=Math.sin(phase-.46)*stride*run;
  const footfall=Math.pow(Math.max(0,Math.cos(2*phase-.39)),3)*stride*run;
  stepLoad=lerp(stepLoad,footfall,1-Math.exp(-dt*23));
  compression=lerp(compression,land+.24*stepLoad,1-Math.exp(-dt*27));
  const desiredLean=clamp(-sideSpeed*.041-turn*.132,-.2,.2);
  driftRate+=((desiredLean-hipsDrift)*124-18*driftRate)*dt;hipsDrift+=driftRate*dt;
  headLag=lerp(headLag,turn,1-Math.exp(-dt*8));
  const release=active?pulse(p,hit-.06,hit+.107,hit+.16,.987):0;
  const recover=active?pulse(p,hit+.04,hit+.22,hit+.26,1):0;
  root.position.x+=transfer*.027+.012*Math.sin(t*1.4+.63)*(1-run);
  root.position.y-=.025*compression+.01*stepLoad;
  body.rotation.z+=hipsDrift-.038*transfer;
  body.rotation.x+=.099*compression-.041*recover;
  neck.rotation.x+=.056*stepLoad-.051*compression+.016*Math.sin(t*3.1+.3);
  neck.rotation.y+=.17*(turn-headLag);
  plate.rotation.x-=.085*compression+.06*Math.sin(phase-.76)*run;
  if(name==='dash'){body.rotation.x+=.177*wind-.13*release;neck.rotation.x-=.24*push;root.position.z+=.095*push}
  if(name==='orb'||name==='ray'){
    const recoil=name==='orb'?release:push*(.52+.09*Math.sin(t*31));
    root.position.z-=.085*recoil;body.rotation.x-=.154*recoil;neck.rotation.x+=.095*recoil;
    body.rotation.y+=.104*recover;root.position.y-=.042*wind
  }
  if(name==='wave'){root.position.y+=.113*push-.041*recover;body.rotation.x+=.174*recover;neck.rotation.x-=.158*push}
  if(name==='tail'){neck.rotation.y+=.47*wind-.42*recover;root.rotation.z+=.096*push}
  let wIdle=(1-run)*(1-flight)*(1-attackForce);
  root.position.x+=sway*wIdle+.006*breath-.018*turn;
  root.position.y+=.006*breath*wIdle-.019*(1-flight)-.033*locomotion+.016*run+.016*land;
  root.position.z+=.012*breath*wIdle+.061*attackForce-.032*wind+.023*acc;
  root.rotation.z+=.019*wIdle*Math.sin(1.31*t)-turn*.048;
  body.rotation.x+=.101*acc+.08*land-.015*breath-.051*clamp(lift/5,-1,1);
  body.rotation.z+=turn*.105*run-sway*.95;
  body.rotation.y+=.155*turn-.07*followTurn+.029*Math.sin(t*1.84);
  body.scale.set(1+.012*breath,1+.007*breath,1+.021*breath);
  neck.rotation.x-=.054*acc-.023*breath;
  neck.rotation.y+=turn*.335+.057*Math.sin(.91*t+.5);
  neck.rotation.z+=.07*followTurn-.081*turn;
  const u=ramp(p,0,.25)*(1-ramp(p,.66,1));
  if(name==='kick'){root.position.x-=.123*u;root.position.z+=.083*u;body.rotation.y-=.32*push;neck.rotation.y-=.46*push}
  if(['jab','cross','upper'].includes(name)){
    const side=name==='cross'?1:-1,returning=pulse(p,hit,hit+.21,hit+.27,.982);
    root.position.x+=side*(.049*wind-.044*push);
    root.position.z+=.067*push;
    body.rotation.y-=side*.094*returning;
    neck.rotation.y+=side*.18*push
  }
  if(name==='tail'){root.position.y+=.153*pulse(p,.19,.463,.62,.89);body.rotation.x+=.21*u}
  for(let [i,{arm,pad,fore,hand,thigh,calf,foot,s}] of parts.entries()){
   const bend=Math.sin(phase-.85)*s*run,breathing=Math.sin(2.23*t-.4-i*.28);
   arm.rotation.z+=s*(.073*compression+.095*flight*Math.sin(t*2.34+.36*i)+.037*breathing);
   arm.rotation.x+=.164*bend-.098*compression+.131*flight*Math.sin(t*2.1+i);
   fore.rotation.x+=.168*bend-.127*compression;
   hand.rotation.x+=.073*breathing+.111*recover;
   if(['jab','cross','upper'].includes(name)){
    let attacker=name==='cross'?1:-1;
    if(s===attacker){arm.rotation.y-=s*.139*release;fore.rotation.x-=.44*recover;hand.rotation.z+=s*.239*push}
    else{fore.rotation.x-=.31*(wind+push);arm.rotation.y-=s*.28*wind}
   }
   if(name==='kick'){arm.rotation.z+=s*.243*push;fore.rotation.x-=.25*recover}
   if(name==='wave'){arm.rotation.x+=.26*recover;hand.rotation.y+=s*.32*push}
   if(name==='ray'||name==='orb'){fore.rotation.x+=.148*release-.227*recover;hand.rotation.x+=.172*release}
   let local=phase+i*PI,lag=Math.sin(local-.37);
   let idle=(1-.87*run)*(1-.77*attackForce);
   arm.rotation.x+=.049*Math.sin(1.94*t+.83*i)*idle+.096*turn*s-.104*lag*run;
   arm.rotation.z+=s*(.046*idle+.139*Math.abs(turn)*run+.052*acc);
   fore.rotation.x+=-.142*idle+.072*Math.sin(t*1.65+i)*idle+.13*lag*run;
   hand.rotation.z+=.092*Math.sin(t*2.06+i*.87)+s*(turn*.093+.129*run);
   hand.rotation.y+=s*(.097*breath+.169*push);
   if(name==='orb'&&i===0){hand.rotation.x-=.37*wind;fore.rotation.x-=.174*wind}
   pad.rotation.x+=.031*breath;
   thigh.rotation.x+=clamp(lift*.055,-.195,.168)*flight+.045*s*Math.sin(t*2.62)*flight;
   calf.rotation.x+=.12*flight*Math.sin(t*2.31+i);
   const drive=active&&p<hit+.09;
   inertia(arm,drive?69:32,dt,.84);inertia(pad,29,dt);
   inertia(fore,drive?57:28,dt,.76);inertia(hand,drive?44:19,dt);
   inertia(thigh,drive?59:42,dt,.76);inertia(calf,49,dt,.81);inertia(foot,38,dt,.82)
  }
  for(let i=0;i<chain.length;i++){
   let f=i/(chain.length-1),b=chain[i],phaseLag=2.7*t-4.26*f;
   b.rotation.z+=.024*compression*Math.cos(3.2*f)+.019*flight*Math.sin(2.42*t-f*4.2);
   b.rotation.y+=.017*Math.sin(t*1.41-5.5*f)+.036*hipsDrift+.027*recover*Math.cos(4*f);
   b.rotation.y-=(turn-followTurn)*(.091+f*.066);
   b.rotation.z+=.038*Math.sin(phaseLag)*(.43+run)-.016*acc+.012*clamp(lift*.36,-1,1);
   if(i===0)b.rotation.z+=.066*acc-.098*land;
   inertia(b,(name==='tail'?64:26)/(1+f*.85),dt,.88)
  }
  inertia(neck,23,dt,.81);inertia(body,active?53:31,dt,.79);inertia(plate,24,dt);inertia(root,name==='tail'?81:43,dt,.75);
  if(!primed)pelvisFiltered.copy(root.position);
  pelvisTarget.copy(root.position);
  pelvisFiltered.lerp(pelvisTarget,1-Math.exp(-dt*32));root.position.lerp(pelvisFiltered,.82);
  rig.updateMatrixWorld(true);
  const forward=pace>.052?vel.clone().normalize():vec();
  let supply=clamp(pace/Math.max(cadence,2.8),0,.32);
  const contactAngle=lerp(1.62,1.006,fast);
  const fullStride=clamp(supply*contactAngle,.011,.343);
  const rotation=Q().setFromAxisAngle(Y,face);
  const facing=vec(0,0,1).applyQuaternion(rotation);
  const walkWeight=ramp(pace,.055,.82);
  for(let i=0;i<2;i++){
   let {thigh,calf,foot,s}=parts[i],leg=legs[i];
   let angle=(phase+(i?0:PI))%TAU,phaseMid=angle-PI,contact=Math.abs(phaseMid)<=contactAngle;
   let center=vec(s*(.292-.043*fast),.236,.057).applyQuaternion(rotation).add(rig.position);
   let goal=center.clone(),toe=0,dirYaw=face;
   let usable=stride*(1-ramp(Math.abs(yawRate),3.6,10));
   if(active){
    if(name==='wave')usable*=1-.84*push;
    if(name==='kick')usable*=i?1-w:.98;
    else if(name==='dash'||name==='tail')usable*=1-ramp(p,.015,.22)*(1-ramp(p,.78,1));
    else usable*=1-u*.41
   }
   leg.w=leg.w===undefined?usable:lerp(leg.w,usable,1-Math.exp(-dt*(usable<leg.w&&active?22:9)));usable=leg.w;
   const plant=contact&&pace>.24&&usable>.68&&!['kick','dash','tail'].includes(name);
   if(plant&&!leg.locked){
    leg.angle=face;
    leg.spot.copy(center).addScaledVector(forward,-phaseMid*supply);
   }
   leg.locked=plant;
   const lockT=plant?ramp(contactAngle-Math.abs(phaseMid),0,.26):0;leg.lw=plant?lockT:(leg.lw||0)*Math.exp(-dt*26);
   if(contact){
    goal.addScaledVector(forward,-supply*phaseMid);
   }else{
    let u=angle<PI?(angle+PI-contactAngle)/(TAU-2*contactAngle):(angle-PI-contactAngle)/(TAU-2*contactAngle);
    let wave=Math.sin(u*PI),step=smooth(u);
    goal.addScaledVector(forward,fullStride*(step*2-1)-.045*Math.sin(u*TAU));
    toe=(.53*fast+.235)*Math.sin(u*TAU)*wave*walkWeight;
    goal.y+=wave*wave*(.091+.159*fast)*walkWeight+Math.max(0,toe)*.164
   }
   if(leg.lw>.001){goal.lerp(leg.spot,leg.lw);dirYaw=lerp(dirYaw,leg.angle,leg.lw)}
   goal.lerp(center,1-walkWeight);
   const hip=vec().setFromMatrixPosition(thigh.matrixWorld);
   let D=goal.clone().sub(hip),length=D.length(),a=calf.home.length(),b=foot.home.length();
   const reach=a+b,softStart=reach*.9,softRange=reach-softStart;let d=Math.max(Math.abs(a-b)+.005,length>softStart?softStart+softRange*(1-Math.exp(-(length-softStart)/softRange)):length);
   D.normalize();
   let front=facing.clone().addScaledVector(vec(s,0,0).applyQuaternion(rotation),.14);
   front.addScaledVector(D,-front.dot(D)).normalize();
   let half=(a*a-b*b+d*d)/(2*d);
   let knee=D.clone().multiplyScalar(half).addScaledVector(front,Math.sqrt(Math.max(0,a*a-half*half)));
   const localDirection=(parent,v)=>v.clone().normalize().applyQuaternion(parent.getWorldQuaternion(Q()).invert());
   let qThigh=Q().setFromUnitVectors(calf.home.clone().normalize(),localDirection(root,knee));
   thigh.quaternion.slerp(qThigh,usable);thigh.updateMatrixWorld(true);
   let qCalf=Q().setFromUnitVectors(foot.home.clone().normalize(),localDirection(thigh,D.multiplyScalar(d).sub(knee)));
   calf.quaternion.slerp(qCalf,usable);calf.updateMatrixWorld(true);
   let fQ=calf.getWorldQuaternion(Q()).invert().multiply(Q().setFromAxisAngle(Y,dirYaw)).multiply(Q().setFromAxisAngle(X,toe));
   foot.quaternion.slerp(fQ,usable);
  }
  rig.updateMatrixWorld(true);primed=true;previousMove=name
 }

 // Cola al volar: se estira hacia atrás y la recorre una onda que crece hacia la punta; en las curvas y al frenar llega tarde.
 const colaMeta=vec(),colaReposo=vec(),colaSuma=new T.Quaternion(),colaInv=new T.Quaternion(),colaQ=new T.Quaternion(),caderaInv=new T.Quaternion();
 function colaVuelo(g){
  const w=g.crucero*.86;if(w<.002)return;
  caderaInv.copy(root.quaternion).invert();colaSuma.identity();
  for(let j=0;j<chain.length-1;j++){
   const f=j/(chain.length-1),onda=g.fase-4.4*f;
   colaMeta.set((.14+.72*f)*Math.sin(onda)+(.25+.9*f)*g.estela+f*g.lado,-.2+.16*f+(.08+.4*f)*Math.cos(onda*.83+.6)+(.3+.8*f)*g.alza,-1-.5*g.frente*f).normalize().applyQuaternion(caderaInv);
   colaReposo.copy(chain[j+1].home).normalize();
   colaMeta.applyQuaternion(colaInv.copy(colaSuma).invert());
   chain[j].quaternion.slerp(colaQ.setFromUnitVectors(colaReposo,colaMeta),w*(.55+.45*Math.min(1,f*4)));
   colaSuma.multiply(chain[j].quaternion)
  }
 }
 const QUIETO={alto:0,crucero:0,cabeceo:0,alabeo:0,frente:0,lado:0,alza:0,estela:0,fase:0,temblor:0,inclina:new T.Quaternion()};
 function pose(t,phase,run,flight,lift,land,name='',p=0,charge=0,turn=0,motion){
  const g=motion?.planeo||QUIETO,cru=g.crucero;
  let sn=Math.sin,cs=Math.cos,breath=sn(t*2.32),a=sn(phase),step=cs(phase),ground=1-flight,v=run*ground;
  let punch=['jab','cross','upper'].includes(name),kick=name==='kick',tail=name==='tail',orb=name==='orb',ray=name==='ray',wave=name==='wave',dash=name==='dash',upper=name==='upper',s=name==='cross'?1:-1;
  let hit=moves[name]?.[1]||.5,wind=pulse(p,0,hit*.65,hit*.69,hit),push=pulse(p,hit*.59,hit,ray?.815:hit+.07,1),load=orb?Math.max(wind,charge*(1-ramp(p,.34,.54))):wind;
  let swing=(punch||kick||tail||orb||ray)?push:0,angle=tail?-TAU*ramp(p,.214,.913):kick?-.55*wind+.62*push:0;
  let twist=punch?s*(.32*wind-.565*push):orb?.52*load-.42*push:ray?-.24*wind+.15*push:tail?.53*wind:kick?-.39*wind:0;
  let crouch=.075*land+.037*wind+.059*(wave?wind:0)+.075*(dash?push:0);
  // Levitación: vaivén lento con dos ritmos, balanceo de cuerpo, brazos que flotan y piernas que cuelgan y se mecen.
  // Al avanzar se inclina y brazos y piernas se van hacia atrás, como si volara. Se apaga durante los golpes.
  const lev=flight,glide=run*flight,calm=1-clamp(wind+push),bob=sn(t*1.8),sway2=sn(t*1.05+.4);
  root.position.copy(root.home);root.position.y+=.004*breath-.026*v-.053*step*step*v-crouch+lev*(.05*bob+.016*sn(t*3.1+1.2));
  root.position.x+=.029*a*v+(kick?-.086*push:0);
  root.rotation.set(.075*run+.07*land+lev*(.035*sn(t*1.8+.9)+.13*glide),angle+.117*a*v+twist*.26+lev*.05*sn(t*.71)*(1-run)*calm,.017*breath-.056*step*v+.03*turn+lev*.045*sway2*(1-run),'YXZ');
  root.position.y+=g.alto*(1-cru)*.03*sn(t*1.27+.8);root.quaternion.premultiply(g.inclina);
  body.rotation.set(.148*run+.078*land+.013*breath+(upper?-.225*push:0)+(punch?.135*push:0)+(dash?.51*push:0)+(wave?.27*wind-.177*push:0)-(kick?.342*push:0),twist-.275*a*v+.085*sn(1.2*t)*(1-run)-.2*turn+lev*.07*sn(t*.83+1.1)*(1-run)*calm,(kick?.319*push:0)+(tail?.18*push:0)+.04*a*v-lev*.03*sway2,'YXZ');
  neck.rotation.set(-.118*run+.04*sn(t*1.43)+.086*wind-.055*swing-lev*(.03*sn(t*1.8+.9)+.08*glide),-twist*.84+.156*a*v+.074*sn(t*1.56)+turn*.38,turn*.065-.033*a*v,'YXZ');
  // Volando: el pecho se arquea y la cabeza mira al frente aunque el cuerpo vaya tumbado; en las curvas, hacia dentro
  body.rotation.x+=-.2*g.cabeceo+.05*cru*sn(g.fase-.3)-.12*g.alza;body.rotation.y-=.22*g.alabeo;body.rotation.z+=.2*g.lado-.12*g.alabeo;
  neck.rotation.x+=-.66*Math.max(0,g.cabeceo)-.3*Math.min(0,g.cabeceo)+.02*g.temblor;neck.rotation.y-=.4*g.alabeo;neck.rotation.z-=.45*g.alabeo;
  plate.rotation.set(-.28*v-.43*flight-.45*(kick?push:0),.12*v*a,.05*v*step);
  for(let i=0;i<2;i++){
   let {arm,pad,fore,hand,thigh,calf,foot,s:d}=parts[i],swingLeg=a*d,cycle=step*d,up=Math.max(0,cycle),moving=v;
   let hip=-.557*swingLeg*moving-.406*up*moving-.606*flight-.163*d*flight-.9*crouch,shin=.855*up*moving+.11*moving+.71*flight+.214*d*flight+1.86*crouch;
   let spread=.006*breath+.034*flight;
   if(v>.001){
    const z=.057+.289*swingLeg,y=.606-.026-.053*step*step-.159*up*up;
    const knee=Math.acos(clamp((z*z+y*y-.405*.405-.204*.204)/(2*.405*.204),-.997,1));
    hip+=v*(-Math.atan2(z,y)-Math.atan2(.204*sn(knee),.405+.204*cs(knee))+.069-.075+.557*swingLeg+.406*up);
    shin+=v*(knee+.074-.855*up-.11)
   }
   hip+=lev*(.24*sn(t*1.5+i*2.3)*(1-.6*run)+.5*glide+.1*glide*sn(t*2.4+i*PI));shin+=lev*(.2*sn(t*1.5+i*2.3+1.1)*(1-.5*run)-.24*glide);spread+=lev*.03*sn(t*1.2+i*1.7);
   // Volando: las piernas se estiran hacia atrás y baten despacio, una más recogida que la otra
   const patea=g.fase*.9-.7-i*2.2;
   hip=lerp(hip,.06+.11*sn(patea)-.14*(1-i),cru);shin=lerp(shin,.2+.34*(1-i)+.17*sn(patea-.9),cru);
   hip-=1.05*g.frente+.55*Math.max(0,g.alza)-.02*g.temblor*d;shin+=.55*Math.max(0,g.frente)+.75*Math.max(0,g.alza);
   if(g.alza<0){hip-=g.alza;shin=Math.max(Math.min(shin,.08),shin+1.3*g.alza)}   // al subir se estiran
   if(kick&&i===1){hip-=.88*wind+1.61*push;shin+=1.19*wind+.126*push;spread-=.135*push}
   if(dash){hip+=d*.734*push;shin+=.42*push}
   if(tail){hip-=.218*d*push;shin+=.194*push}
   thigh.rotation.set(hip,-d*.113*run,d*spread+.6*g.lado-.18*g.alabeo,'ZXY');calf.rotation.set(shin,0,0);
   foot.rotation.set(-(hip+shin+.075*v)*(.995-.745*flight)+.215*up*moving+.38*flight+.34*cru+(kick&&i===1?-.91*push:0),0,-d*spread*.91);
   let ax=.053+.49*d*a*v+.293*flight+.26*run,az=.044+.037*breath+.069*run+.27*flight,ay=-d*.19,ex=-.135-.515*run-.044*breath,ey=-d*.13,wrist=0;
   // Brazos al levitar: se mecen amplio y desfasados, el codo se dobla y estira, la muñeca gira; cada pocos segundos
   // una mano sube por delante con la palma abierta (gesto psíquico), alternando brazos. Al volar se van atrás y ondean.
   const gest=Math.pow(Math.max(0,sn(t*.93+i*PI)),3)*lev*calm*(1-run),fl=lev*calm;
   ax+=fl*(.3*sn(t*1.3+i*2.2)*(1-run)+.6*glide+.16*glide*sn(t*2.6+i*1.3)+.28*turn*d)-.85*gest;
   az+=fl*((.14+.16*sn(t*1.1+i*1.9))*(1-.4*run)+.22*glide)+.14*gest;
   ay+=fl*d*(.2*sn(t*.9+i*1.4)*(1-run)-.12*glide)+d*.25*gest;
   ex+=fl*(.28*sn(t*1.45+i*1.3)-.1-.16*glide)-.55*gest;
   const hx=fl*(.22*sn(t*1.7+i*.9))-.45*gest,hy=d*(fl*.35*sn(t*1.25+i*2)+.4*gest),hz=fl*.2*sn(t*1.05+i*2.6)*d;

   // Volando: brazos atrás, algo abiertos y sueltos; el de dentro de la curva baja y el de fuera se abre
   const rema=g.fase-1.1-i*1.9,fuera=clamp(d*g.alabeo*1.6,-1,1);
   ax=lerp(ax,.5+.1*sn(rema)+.05*g.temblor,cru*.85)-.95*g.frente;az=lerp(az,.3+.07*sn(rema-.8),cru*.85)+.4*Math.max(0,fuera)-.12*Math.min(0,fuera)+.75*Math.max(0,g.alza)+.18*g.lado*d;
   ex=lerp(ex,-.24-.12*sn(rema-1.1),cru*.8)-.35*Math.max(0,g.frente)-.3*Math.max(0,g.alza);

   if(punch){
    if(d===s){ax+=.52*wind-(upper?1.88:1.69)*push;az+=.11*wind-.18*push;ex-=.75*wind+(upper?.64:.01)*push;ay+=d*(.35*wind-.113*push);wrist=.31*push}
    else{ax-=.29*(wind+push);ex-=.904*(wind+push);az+=.08*push}
   }
   if(kick||tail){az+=(kick?.63:.86)*push+.18*wind;ax+=d*(wind*.477-push*.712);ex-=.427*(wind+push)}
   if(orb){
    ax+=d<0?load*.632-push*1.81:-load*.573-push*.58;ex-=d<0?.9*load:.741*load;az+=d<0?.39*load-.136*push:.196*load+.258*push;ay+=d*.11*load
   }
   if(ray){ax-=.64*wind+1.575*push;az-=.17*push;ex-=.943*wind+.15*push;ay-=d*(.36*push+.36*wind)}
   if(wave){ax-=.51*wind+.44*push;ex-=1.245*wind;az+=1.355*push;ay+=d*.186*push}
   if(dash){ax+=.913*push;az+=.36*push}
   arm.rotation.set(ax,ay,d*az,'YXZ');fore.rotation.set(ex,ey,-d*.091);hand.rotation.set(.102+.15*sn(t*2.27+i)+wrist+hx,hy,-d*.12+hz);
   pad.rotation.set(ax*.31,ay*.32,d*(.06+az*.706),'YXZ');
  }
  for(let i=0;i<chain.length;i++){
   let b=chain[i],f=i/(chain.length-1),w=t*2.88-3.7*f;
   let straighten=tail?pulse(p,.04,.33,.67,.965):0;
   const lw=lev*(.065*sn(t*1.5-3.4*f)*(1+.6*run)),lx=lev*(.03*sn(t*1.8-2.2*f)-.05*glide*f);
   b.rotation.set((.046+.018*run)*sn(w)+.013*flight+lx,.053*cs(w)+.023*run*sn(phase-3*f)+(i===0?-.302-.262*run-.22*turn+.602*straighten:0)+lw,(.039*sn(w+.9)+.014*run*cs(phase-4*f))+(i===0?.064*run:0)+straighten*[.04,.12,.24,.37,.406,.363,.178,.215,.326,.379,.17,.122,0][i],'YXZ')
  }
  colaVuelo(g);rig.userData.crucero=cru;
  if(motion){settle(t,phase,run,flight,lift,land,name,p,wind,hit,push,turn,motion);return}
  rig.updateMatrixWorld(true);
  let minY=1;
  for(let {foot,s} of parts){
   for(let x of [-.038,.043])for(let z of [.046,.26]){
    let marker=vec(s*(.119+x+(.21-z)*.45),-.235,z).applyQuaternion(foot.getWorldQuaternion(new T.Quaternion())).add(foot.getWorldPosition(vec()));
    minY=Math.min(minY,marker.y-rig.position.y)
   }
  }
  root.position.y+=clamp(.003-minY,-.143,.14)*(1-flight)*(1-.75*v*ramp(Math.abs(a),.72,1));rig.updateMatrixWorld(true)
 }
 return {parts,rig,pose,obj,geo,bones,paw,ankle,chain,neck,body,root}
}


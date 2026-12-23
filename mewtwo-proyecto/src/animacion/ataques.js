function createCombat(actor){
 const drawTail=tailSurface(actor);
 const {parts,rig,root,body,neck,bones,chain}=actor;
 const q=()=>new T.Quaternion(),up=vec(0,1,0);
 const memory=bones.map(()=>({q:q(),velocity:q(),start:q(),drift:q()}));
 let last=null,age=1,blendTime=.198,primed=false,guard=0,hold=0;
 const lastHip=vec(),hipSpeed=vec(),startHip=vec(),startSpeed=vec();
 const matrixQ=b=>q().setFromRotationMatrix(new T.Matrix4().extractRotation(b.matrixWorld));
 const at=b=>vec().setFromMatrixPosition(b.matrixWorld);
 const localPoint=(x,y,z)=>vec(x,y,z).applyQuaternion(rig.quaternion).add(rig.position);
 const localDir=(x,y,z)=>vec(x,y,z).applyQuaternion(rig.quaternion);
 const curve=(t,a,b,c,d)=>ramp(t,a,b)*(1-ramp(t,c,d));
 function armature(A,B,C,target,pole,w){
  if(w<.0001)return;
  const origin=at(A),dir=target.clone().sub(origin),a=B.home.length(),b=C.home.length();
  const d=clamp(dir.length(),Math.abs(a-b)+.012,a+b-.002);
  dir.normalize();
  pole.addScaledVector(dir,-pole.dot(dir)).normalize();
  let x=(a*a-b*b+d*d)/(2*d);
  let joint=dir.clone().multiplyScalar(x).addScaledVector(pole,Math.sqrt(Math.max(0,a*a-x*x)));
  let aim=joint.clone().applyQuaternion(matrixQ(A.parent).invert()).normalize();
  const q1=q().setFromUnitVectors(B.home.clone().normalize(),aim);
  let absQ=matrixQ(A.parent).multiply(q1);
  const q2=q().setFromUnitVectors(C.home.clone().normalize(),dir.multiplyScalar(d).sub(joint).applyQuaternion(absQ.invert()).normalize());
  A.quaternion.slerp(q1,w);B.quaternion.slerp(q2,w);
  A.updateMatrixWorld(true)
 }
 function animate(a,dt,t,run,flying,lookPitch){
  const name=a?.id||'',p=a?.p||0,h=a?.hit||.5,i=a?.i??-2,s=name==='cross'?1:-1;
  const jab=i===0,kick=i===1,tail=i===2,orb=i===3,ray=i===4,wave=i===5;
  if(jab||kick||tail)hold=1.04;else hold=Math.max(0,hold-dt);
  guard=lerp(guard,(hold>0?1:0)*(1-.8*run)*(1-.58*flying),1-Math.exp(-dt*(hold>0?17:5)));
  const wind=curve(p,0,h*.58,h*.62,h*.95),drive=curve(p,h*.55,h,h+.018,Math.min(.97,h+.356));
  const recoil=curve(p,h,h+.104,h+.114,h+.343);
  const envelope=curve(p,0,.16,.69,1);
  const rush=curve(p,.035,.263,.67,.995);
  const back=curve(p,h+.014,h+.206,h+.24,.987);
  const beam=curve(p,.085,h,.824,.997);
  const release=orb?curve(p,.29,h,.59,.974):0;
  const load=orb?curve(p,0,.251,.285,h):0;
  const hitBack=a?.rebound||0;
  if(last!==a&&primed){
   age=0;blendTime=a?(jab?(last?.i>=3?.149:.118):.164):.198;
   startHip.copy(lastHip);startSpeed.copy(hipSpeed);
   for(let m of memory){m.start.copy(m.q);m.drift.copy(m.velocity)}
  }
  last=a;
  const skew=guard*(1-rush);
  body.rotation.y+=-.205*skew;
  neck.rotation.y+=.153*skew;
  root.position.y-=.033*skew;
  if(jab){
   const low=name==='upper';
   const hips=curve(p,.013,h*.41,h*.54,h*.86);
   root.rotation.y+=s*(.14*hips-.118*drive);
   root.position.y-=low?.086*wind+.028*back:.019*wind;
   body.rotation.x+=(low?.24:.101)*wind-(low?.13:.035)*drive;
   body.rotation.z+=s*(.094*wind-.116*drive);
   neck.rotation.x-=.134*wind;
   neck.rotation.y-=s*.11*back;
  }
  if(kick){
   const pivot=curve(p,.102,.409,.54,.9);
   root.position.x+=.075*pivot;
   body.rotation.z+=.083*pivot;
   neck.rotation.y-=.104*drive
  }
  if(tail){
   root.position.y+=.038*curve(p,.16,.45,.705,.94);
   body.rotation.x+=.155*rush;
   neck.rotation.y+=.305*wind-.28*back
  }
  if(orb||ray){
   neck.rotation.x-=lookPitch*.51*rush;
   body.rotation.x-=lookPitch*.236*rush;
   body.rotation.y+=orb?-.36*release+.074*load:-.15*beam;
   body.rotation.x+=orb?.19*release-.106*recoil:.135*beam;
   root.position.z-=orb?.05*load+.057*recoil:.065*beam;
  }
  if(wave){body.rotation.x+=.125*wind-.123*drive;neck.rotation.x-=.165*drive}
  body.rotation.x-=.126*hitBack;
  rig.updateMatrixWorld(true);
  for(let j=0;j<2;j++){
   const {arm,fore,hand,thigh,calf,foot,s:d}=parts[j];
   const shoulder=at(arm),front=d===s;
   if(jab){
    const brace=envelope*(1-ramp(run,.1,.65))*(1-ramp(flying,.02,.59));
    const leading=d===s;
    const stepTime=leading?ramp(p,.042,h+.012):ramp(p,h*.98,.866);
    const lift=Math.sin(PI*stepTime);
    const travel=(leading?.126:.082)*(2*stepTime-1)*envelope;
    const goal=localPoint(d*.268,.237+.052*lift,.058+travel+(leading?.074:-.07)*envelope);
    armature(thigh,calf,foot,goal,localDir(.12*d,0,1),brace);
    foot.quaternion.slerp(matrixQ(calf).invert().multiply(rig.quaternion).multiply(q().setFromAxisAngle(up,d*(leading?.04:.32)*drive)),brace)
   }
   const arrest=clamp(.97*guard+envelope);
   let goal=localPoint(d*.258,1.218+.049*(j?1:-1)+.012*Math.sin(3.6*t+j),.358+.044*(j?1:-1));
   let w=guard*.91*(1-(rig.userData.crucero||0)),elbow=localDir(d*.62,-1,-.13);
   if(jab){
    w=arrest;
    if(front){
     const upper=name==='upper';
     goal.lerp(localPoint(.396*d,upper?.814:1.084,upper?.14:.116),wind);
     const out=curve(p,h*.48,h+.006,h+.063,.849);
     const rise=upper?(.77+.73*ramp(p,.21,h+.061)):1.293+(name==='cross'?.041:0);
     const target=localPoint(upper?d*.078:d*.037,rise+(lookPitch*.45),upper?.766:.827);
     target.addScaledVector(localDir(0,0,1),-hitBack*.16);
     goal.lerp(target,out);elbow=localDir(d*(.51+.83*drive),-1,-.31);
     hand.rotation.x-=.255*drive;hand.rotation.y+=d*.42*drive;
    }else goal.lerp(localPoint(.194*d,1.326,.29),.63*envelope)
   }
   if(kick){
    w=arrest;
    goal.lerp(localPoint(d*(j?.72:.36),j?1.17:1.364,j?-.214:.423),curve(p,.09,.413,.538,.893));
    if(j===1){
     const chamber=curve(p,.01,.31,.605,.93);
     let tip=localPoint(.314,.768,.433);
     const extend=curve(p,.279,.484,.517,.713);
     tip.lerp(localPoint(.015,1.177+.3*lookPitch,.745-.16*hitBack),extend);
     armature(thigh,calf,foot,tip,localDir(1.2,1.18,.95),chamber);
     const orient=matrixQ(calf).invert().multiply(rig.quaternion).multiply(q().setFromEuler(new T.Euler(.45-1.33*extend,.112,-.29*extend)));
     foot.quaternion.slerp(orient,chamber)
    }else foot.rotation.y+=.38*curve(p,.12,.41,.606,.934)
   }
   if(tail)w*=1-envelope;
   if(orb){
    w=clamp(w+rush);const charge=localPoint(d<0?-.55:.228,1.001+.025*Math.sin(t*5),d<0?.178:.434);
    goal.lerp(charge,load);
    const aim=localPoint(d<0?-.083:.452,d<0?1.269+.51*lookPitch:1.021,d<0?.817:-.126);
    goal.lerp(aim,release);
    hand.rotation.y+=d*load*.57
   }
   if(ray){
    w=clamp(w+rush);
    goal.lerp(localPoint(d*.14,1.147,.321),wind);
    goal.lerp(localPoint(d*.126,1.285+.48*lookPitch,.72-.057*recoil),beam);
    hand.rotation.z-=d*.33*beam
   }
   if(wave){
    w=clamp(w+rush);
    goal.lerp(localPoint(-d*.107,1.168,.385),wind);
    goal.lerp(localPoint(d*.806,1.422+.03*Math.sin(5*t),.071),curve(p,.281,.483,.66,.93))
   }
   if(i===-1)w*=1-rush;
   armature(arm,fore,hand,goal,elbow,w)
  }
  if(tail){
   const advance=q(),ref=q();
   for(let j=0;j<chain.length-1;j++){
    const b=chain[j],f=j/(chain.length-1),w=curve(p,.105+f*.095,.374+f*.102,.553+f*.037,.815+f*.166);
    const swirl=.22-f*.82+.64*Math.sin((p-.49)*9-f*.98);
    let axis=vec(Math.sin(swirl),.103+.19*Math.sin(f*4.34+p*6.6),-Math.cos(swirl)).normalize();
    axis.applyQuaternion(ref.copy(advance).invert());
    const rest=chain[j+1].home.clone().normalize();
    if(j>0)rest.add(chain[j].home.clone().normalize()).normalize();
    const desired=q().setFromUnitVectors(rest,axis);
    b.quaternion.slerp(desired,w);advance.multiply(b.quaternion)
   }
  }
  // Blend angular momentum from the outgoing action into the next one.
  age+=dt;
  let u=clamp(age/blendTime),blend=primed?u*u*u*(10+u*(-15+6*u)):1;
  let horizon=age*Math.exp(-age*13);
  if(blend<1){
   root.position.lerp(startHip.clone().addScaledVector(startSpeed,horizon),1-blend);
  }
  hipSpeed.copy(root.position).sub(lastHip).multiplyScalar(1/dt).clampLength(0,1.6);
  lastHip.copy(root.position);
  for(let j=0;j<bones.length;j++){
   let b=bones[j],m=memory[j];
   if(blend<1){
    const past=m.start.clone().multiply(q().slerp(m.drift,horizon/.02));
    b.quaternion.slerp(past,1-blend)
   }
   const delta=m.q.clone().invert().multiply(b.quaternion);
   m.velocity.identity().slerp(delta,Math.min(.02/dt,.255/Math.max(.00001,delta.angleTo(q()))));
   m.q.copy(b.quaternion)
  }
  primed=true;rig.updateMatrixWorld(true);deflect(tail?a:null);drawTail()
 }
 function deflect(a){
  if(mundo.abierto||Math.max(Math.abs(rig.position.x),Math.abs(rig.position.z))<6.33)return;
  for(let j=0;j<chain.length-1;j++){
   const base=chain[j],origin=at(base),tip=at(chain[j+1]);
   let delta=tip.clone().sub(origin),u=delta.length();
   if(u<.001)continue;
   for(let k of ['x','z']){
    const margin=.047+.067*(1-j/12);
    const sign=Math.sign(tip[k]),limit=8.68-margin;
    if(Math.abs(tip[k])<=limit)continue;
    const n=vec();n[k]=-sign;
    if(a&&!a.touch){let point=tip.clone();point[k]=8.68*sign;a.touch={p:point,n}}
    const d=clamp(sign*(limit-Math.abs(origin[k])),-.96*u,.96*u);
    let bent=delta.clone();bent[k]=0;
    if(bent.lengthSq()<.0001)bent.y=.2;
    bent.setLength(Math.sqrt(u*u-d*d));bent[k]=d;
    const inv=matrixQ(base.parent).invert();
    base.quaternion.premultiply(q().setFromUnitVectors(delta.clone().normalize().applyQuaternion(inv),bent.normalize().applyQuaternion(inv)));
    base.updateMatrixWorld(true);
    break
   }
  }
 }
 function contact(a){
  const limb=a.i===1?actor.ankle[1]:actor.paw[a.id==='cross'?1:0];
  if(a.i===2)return at(chain[chain.length-1]);
  if(a.i===1)return vec(.129,-.152,.193).applyMatrix4(limb.matrixWorld);
  return vec(a.id==='cross'?.019:-.019,-.069,.031).applyMatrix4(limb.matrixWorld)
 }
 return {animate,contact,reset(){hold=guard=0;last=null;primed=false;age=1}}
}


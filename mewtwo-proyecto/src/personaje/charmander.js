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
 function animate(t,phase,run,air,land,a,turn,dt,aim,joy=0){
  const id=a?.id||'',p=a?.p||0,h=a?.hit||.45;
  let strike=id==='jab'||id==='cross',bite=id==='upper',kick=id==='kick',spin=id==='tail',cast=id==='orb',breath=id==='ray',vortex=id==='wave',dash=id==='dash';
  let lead=id==='cross'?1:-1,step=Math.sin(phase),wind=wave(p,0,h*.48,h*.56,h*.95),push=wave(p,h*.51,h,h+.047,h+.38),reach=wave(p,h*.42,h,h+.06,.83),after=wave(p,h,h+.117,h+.181,.98),all=wave(p,0,.205,.718,.995);
  const load=cast?wave(p,0,.22,.308,h):0,roar=breath?wave(p,.125,h,.794,.982):cast?push:vortex?wave(p,.125,.46,.693,.983):0;
  const move=run*(1-.84*all)*(1-air),idle=Math.sin(t*3.25),hop=joy+.42*air;
  hip.position.copy(hip.home);
  hip.position.y+=.005*idle+.027*step*step*move-.066*land-.031*wind+.057*push*(bite||vortex?1:0)+.061*hop+.059*all*(spin?1:0);
  hip.position.z+=.046*push-.031*wind-.037*after;
  hip.rotation.set(.12*move+.046*land,spin?-2*PI*ramp(p,.173,.919):-.115*step*move,kick?-.15*push:-turn*.071+.068*move*step,'YXZ');
  body.rotation.set(.186*move+.193*land+.026*idle+.2*wind-.247*load+(breath?.21*roar:cast?.345*push:bite?.302*push:kick?-.256*push:dash?.63*all:.11*push),strike?lead*(.38*wind-.643*reach):.158*step*move,joy*.115+.049*Math.sin(t*2.13)-.17*turn+(strike?lead*.095*reach:0),'YXZ');
  head.rotation.set(-.187*move-.117*land+.028*Math.sin(t*2.24)+.108*wind-.135*load-.086*joy-(cast||breath?.16*roar+aim*all:bite?-.194*push:0),-.49*body.rotation.y-.16*turn+.098*Math.sin(1.42*t),-.181*joy-.051*Math.sin(1.87*t)-.096*step*move,'YXZ');
  const chirp=!a&&!joy&&run<.13&&air<.01?wave(t%6.29,2.49,2.83,3.01,3.54)*.214:0;
  const mouthOpen=bite?.593*wave(p,0,.245,.335,.49):cast?.144*load+.506*wave(p,.31,h,.672,.904):breath?.606*wave(p,.023,h,.822,.986):vortex?.354*roar:0;
  jaw.rotation.x=Math.max(chirp,.567*joy,mouthOpen);
  for(let {arm,fore,hand,leg,foot,s} of limbs){
   let front=s===lead,sw=s*step*move;
   let lift=-.19+.095*idle+.326*joy+.273*sw-.08*move+.371*air+.35*joy;
   let ext=-.003-.682*sw-.24*joy;
   if(strike){ext+=front?1.202*reach-.44*wind:.503*all;lift+=front?.285*push-.316*wind:-.16*all}
   if(joy)lift+=.614*joy;
   if(bite||dash||cast||breath)ext+=.66*wind-.735*(dash?all:Math.max(push,roar));
   if(spin||vortex||kick)lift+=.55*all;
   if(vortex)ext+=.72*wind-.492*push;
   arm.rotation.set(.106*sw,-s*ext,s*lift,'YZX');
   fore.rotation.set(.192*air,-s*(.136+.22*move+.315*wind-.218*reach-.196*joy),s*(.116+.181*idle+.117*air));
   hand.rotation.set(.106*idle,-s*.128*push,s*(.136*joy+.156*push));
   const raised=s===1?joy:0,extend=s===1&&kick?wave(p,.22,.467,.529,.81):0;
   leg.rotation.set(-.827*sw-.19*air*s+.044*land-1.276*extend-.923*raised, .093*s*move,s*(.081*air+.124*extend+.174*raised));
   foot.rotation.set(-leg.rotation.x*.76+.391*move*Math.max(0,-sw)+.31*air-1.71*extend-1.012*raised, s*.071,0)
  }
  for(let i=0;i<tail.length;i++){
   const u=i/(tail.length-1),w=t*3.07-u*2.76,lash=spin?wave(p,.124+u*.113,.442+u*.083,.608,.919):0;
   tail[i].rotation.set(.063*Math.sin(w)+.064*move*Math.sin(phase-u*3.2)+.107*air-.066*wind,.066*Math.cos(w)+.068*move*Math.cos(phase-u*2.75)-(i===0?.31*turn-.145*joy:0)+lash*(i===0?.28:.03),.034*Math.sin(w+.9)-.132*lash-.034*roar)
  }
  let follow=1-Math.exp(-dt*(a?43:22));
  for(let b of bones){
   if(b===flame||b===tip)continue;
   if(!fresh)b.quaternion.slerp(memory[b.i],1-follow);
   memory[b.i].copy(b.quaternion)
  }
  if(!fresh)hip.position.lerp(prevHip,1-follow);prevHip.copy(hip.position);fresh=false;
  const aperture=jaw.rotation.x;
  palate.position.copy(palate.home);
  palate.position.z-=.102*ramp(aperture,0,.21)+.024*aperture;
  palate.position.y-=.091*Math.sin(aperture);
  const rot=hip.quaternion.clone();for(const b of tail)rot.multiply(b.quaternion);
  flame.quaternion.copy(rot.invert()).multiply(Q().setFromEuler(new T.Euler(-.148*move+.083*Math.cos(13*t),.11*Math.sin(9*t),.092*Math.sin(10*t)-.24*run)));
  tip.rotation.set(.124*Math.cos(t*13.1),.23*Math.sin(21*t),.227*Math.sin(t*12.9)+.118*Math.sin(t*23));
  const heat=1+.055*Math.sin(t*15.2)+.31*(roar+load)+.154*all;
  flame.scale.set(1+.09*roar,heat,1+.07*roar);
  rig.updateMatrixWorld(true);
  if(!air){
   const invScale=1/Math.hypot(...rig.matrixWorld.elements.slice(0,3));let min=9;
   for(const {foot,s} of limbs)for(const f of [.024,.219])min=Math.min(min,V(.023*s,-.12,f).applyMatrix4(foot.matrixWorld).y-rig.matrixWorld.elements[13]);
   hip.position.y+=Math.min(.09,Math.max(-.035,.003-min*invScale))*(1-.89*(spin?all:0));rig.updateMatrixWorld(true)
  }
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
 function contact(a){if(a.i===2)return fire();if(a.i===1)return world(limbs[1].foot,.039,-.094,.244);if(a.id==='upper')return mouth();const j=a.id==='cross'?1:0;return world(limbs[j].hand,j?.067:-.067,-.018,.037)}
 return {rig,hip,bones,obj,geo,limbs,flame,tip,blink,animate,mouth,fire,contact,reset(){fresh=true},feet:()=>limbs.map(l=>world(l.foot))}
}


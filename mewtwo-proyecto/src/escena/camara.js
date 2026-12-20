let cinematic=0,sideShot=1;
function updateCamera(dt){
 if(mobile&&!aim&&!paused&&performance.now()-camTouchAt>1100&&(stick.x||stick.z)&&run>.3){const d=Math.atan2(Math.sin(face-PI-camYaw),Math.cos(face-PI-camYaw));if(Math.abs(d)<2.1){camYaw+=d*Math.min(1,dt*.55*run);camTarget=null}}
 if(!mobile&&!paused&&!document.pointerLockElement&&hoverX!==null&&hoverY>.12&&hoverY<.8){const edge=ramp(hoverX,.08,0)-ramp(hoverX,.92,1);if(edge){camTarget=null;camYaw+=edge*2.4*dt}}
 if(camTarget!==null){let delta=Math.atan2(Math.sin(camTarget-camYaw),Math.cos(camTarget-camYaw));camYaw+=delta*(1-Math.exp(-dt*8));if(Math.abs(delta)<.002)camTarget=null}
 camPitch=lerp(camPitch,pitch,1-Math.exp(-dt*17));
 let k=action?.i,shooting=!aim&&k===5;
 if(shooting&&cinematic<.05)sideShot=Math.sin(face-camYaw)>.13?-1:1;
 cinematic=lerp(cinematic,shooting?1:0,1-Math.exp(-dt*(shooting?6.3:3.84)));
 const portrait=mobile&&cam.aspect<1,angle=camYaw+(portrait?.19:.412)*cinematic*sideShot;
 let s=Math.sin(angle),c=Math.cos(angle),r=(aim?4.35:dist+.69*cinematic)*(portrait?clamp(.72/cam.aspect,1.395,1.94):mobile?1.06:1);
 let goal=pos.clone().add(vec(0,portrait?(aim?.91:.59):aim?1.042:.835+cinematic*.21,0));
 const shift=aim?(portrait?-.41:-.81):cinematic*(portrait?.21:.56)*sideShot*(Math.cos(face-camYaw)<0?1:-1)+(portrait?0:-(.62+.24*camRanged)*(1-cinematic));camRanged=lerp(camRanged,action&&(action.i===3||action.i===4)?1:0,1-Math.exp(-dt*4));
 let bias=portrait&&!aim?-.171*Math.cos(face-camYaw)*(1-cinematic):0;goal.add(vec((shift+bias)*c,0,-(shift+bias)*s));goal.x=clamp(goal.x,-7.91,7.91);goal.z=clamp(goal.z,-7.91,7.91);
 goal.y-=.12*land;const lagH=1-Math.exp(-dt*(aim?18:12)),lagV=1-Math.exp(-dt*(aim?15:6.5));look.x=lerp(look.x,goal.x,lagH);look.z=lerp(look.z,goal.z,lagH);look.y=lerp(look.y,goal.y,lagV);
 const dashing=action?.i===-1?pulse(action.p,0,.12,.45,.9):0,fovGoal=41+3.2*run*(aim?0:1)+2.4*flight+5.5*dashing-(aim?5:0)-(beamGroup.visible?1.4:0)-(action?.id==='orb'?2.2*action.c:0);
 camFov=lerp(camFov,fovGoal,1-Math.exp(-dt*(dashing>.1?14:5)));if(Math.abs(cam.fov-camFov)>.01){cam.fov=camFov;cam.updateProjectionMatrix()}
 let offset=vec(s*Math.cos(camPitch),Math.sin(camPitch),c*Math.cos(camPitch));
 let limit=wallHit(look,offset).dist-.144,radius=Math.min(limit,r);
 cam.position.copy(look).addScaledVector(offset,radius);
 if(radius<r&&!aim)cam.position.y+=Math.min(.81*r,Math.sqrt(Math.max(0,r*r-radius*radius))*.68)*ramp(r-radius,0,1.2);
 cam.position.y=clamp(cam.position.y,.183,6.7);if(aim&&radius<2.07){cam.position.y=Math.min(6.76,cam.position.y+2.75*ramp(2.07-radius,0,1.3))}
 let focus=look.clone();if(shake>.0003)focus.add(vec(Math.sin(simTime*64),Math.cos(simTime*54),Math.sin(simTime*43)).multiplyScalar(shake*.38));shake*=Math.exp(-dt*13);cam.lookAt(focus);camRoll=lerp(camRoll,aim?0:clamp(-yawRate*run*.0065,-.045,.045),1-Math.exp(-dt*5));cam.rotateZ(camRoll);cam.updateMatrixWorld()
}

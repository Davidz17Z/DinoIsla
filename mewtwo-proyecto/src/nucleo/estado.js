const stick={x:0,z:0};let releaseTouch=()=>{};let paused=false,camYaw=.19,dist=4.14,pitch=.123,camPitch=.123,face=-.19,simTime=0,phase=0,energy=100,run=0,flight=0,land=0,vy=0,action=null,dashCD=0,shake=0,nextBeam=0,combo=0,comboTime=0,queue=null,holdQ=false,holdE=false,levitate=false,lastSpace=-1e9,aim=false,drag=false,noticeUntil=0,stepNo=0,turn=0,airTime=0,waitSpace=false,clicked=false,chargeHeld=false,chargeMix=0,wasCharging=false,chargeVoiceAt=0;
const pos=player.position,vel=vec(),fwd=vec(),dir=vec(),temp=vec(),look=vec(0,.85,0),world=o=>o.getWorldPosition(vec());
let jumpHold=false;

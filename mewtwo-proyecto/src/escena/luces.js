const keyLight=sun(-3.6,7.4,3.8,0xffeee2,1.9);
sun(3.8,4,-5,0x91d6ff,1.9);sun(-5,1,-4,0xc39bff,1.46);
scene.add(new T.HemisphereLight(0xe5f2ff,0x7e79a2,.54));
if(gfx.shadows>0){
 renderer.shadowMap.enabled=true;renderer.shadowMap.type=gfx.shadows<2?T.PCFShadowMap:T.PCFSoftShadowMap;
 keyLight.castShadow=true;let sh=keyLight.shadow;
 sh.mapSize.setScalar(gfx.shadows>2?2048:1024);
 Object.assign(sh.camera,{left:-2.44,right:2.44,top:2.44,bottom:-2.44,near:2,far:15});
 sh.camera.updateProjectionMatrix();sh.bias=-.00025;sh.normalBias=.007;scene.add(keyLight.target);
}
function followLighting(){
 psiPoint.value.copy(flash.position);psiLevel.value=Math.min(3.5,flash.intensity);
 const [sx,sy,sz]=mundo.sol;
 const y=mundo.abierto?0:pos.y;   // al aire libre las sombras siguen al suelo, no a quien vuela
 keyLight.position.set(pos.x+sx,sy+y,pos.z+sz);keyLight.target.position.set(pos.x,y,pos.z)
}
ground.material=new T.MeshLambertMaterial({map:deck,color:0xbacde2});
if(!gfx.floor)ground.material=basic(0xd0d9ed,{map:deck});else detailSurface(ground.material);ground.receiveShadow=true;


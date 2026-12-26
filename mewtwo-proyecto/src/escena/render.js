const canvas=$('game'),renderer=new T.WebGLRenderer({canvas,antialias:!!gfx.aa,alpha:false,powerPreference:'high-performance'});
const scene=new T.Scene(),cam=new T.PerspectiveCamera(41,1,.045,65),room=9,high=7;
scene.background=new T.Color(0x283350);scene.fog=new T.FogExp2(0x7991bf,.021);
let renderScale=1;
let viewportDirty=true,lost=false,transitionUntil=0,resizeTimer=0;
const stage=$('stage');
function resize(){
 const w=stage.clientWidth,h=stage.clientHeight;
 if(w<32||h<32||lost)return;
 cam.aspect=w/h;cam.updateProjectionMatrix();
 const cap=gfx.res*1e6;
 const scale=Math.min(Math.max(devicePixelRatio,gfx.ss),3,Math.sqrt(cap/(w*h)))*renderScale;
 const a=Math.max(8,Math.round(w*scale/8)*8),b=Math.max(8,Math.round(h*scale/8)*8);
 if(a!==canvas.width||b!==canvas.height)renderer.setSize(a,b,false);
 viewportDirty=true
}
function scheduleResize(){
 clearTimeout(resizeTimer);resizeTimer=setTimeout(()=>{resize();viewportDirty=true},170)
}
resize();
addEventListener('resize',scheduleResize);new ResizeObserver(scheduleResize).observe(stage);
function settleViewport(e){transitionUntil=performance.now()+1400;if(e?.type==='orientationchange')clearControls();for(const t of [0,120,350,700,1200])setTimeout(()=>{resize();viewportDirty=true},t)}
document.addEventListener('fullscreenchange',settleViewport);document.addEventListener('webkitfullscreenchange',settleViewport);addEventListener('orientationchange',settleViewport);
document.addEventListener('visibilitychange',()=>{if(!document.hidden){viewportDirty=true;scheduleResize()}});
canvas.addEventListener('webglcontextlost',e=>{
 e.preventDefault();lost=true;anotaCorteGPU();clearControls();
 if(!window.alCortarse?.())$('recover').hidden=false   // en la aventura: aventura/cortes.js
});
canvas.addEventListener('webglcontextrestored',()=>{if(!window.alVolverGrafica?.())location.reload()});
$('recover').onclick=()=>location.reload();

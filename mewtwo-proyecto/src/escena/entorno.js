// Prefilter the room lights at startup. Cubemaps stay fixed in world space.
function prefilter(){
 const faces=[(s,t)=>vec(1,-t,-s),(s,t)=>vec(-1,-t,s),(s,t)=>vec(s,1,t),(s,t)=>vec(s,-1,-t),(s,t)=>vec(s,-t,1),(s,t)=>vec(-s,-t,-1)];
 const panes=[
 [-1,.77,.62,.57,.37,8.6,9.2,10],[.62,.54,.64,.15,.54,3.3,5.6,9],
 [.94,.22,-.27,.18,.48,3,5,9],[.2,.94,-.33,.57,.16,6.7,7.4,9],
 [-.67,.22,-.58,.19,.52,4.6,2.6,8],[0,.94,.036,.42,.29,3.7,4,5.2],
 [-.22,.15,.94,.47,.034,3.7,4.3,5.1],[.4,-.37,-.9,.65,.03,1.7,2.6,4.3],
 [.03,-.7,.73,.74,.21,.4,.56,.8]
 ].map(([x,y,z,w,h,...color])=>{
  let n=vec(x,y,z).normalize(),r=n.clone().cross(vec(0,1,0)).normalize(),u=r.clone().cross(n);return {n,r,u,w,h,color}
 });
 function cube(size,blur){
  let imgs=faces.map(dir=>{
   let pixels=new Uint8Array(size*size*4);
   for(let j=0;j<size;j++)for(let i=0;i<size;i++){
    let n=dir((i+.5)*2/size-1,(j+.5)*2/size-1).normalize();
    let q=.064+.13*Math.abs(n.y)+.061*Math.pow(Math.max(0,1-Math.abs(n.y*3)),2),col=[q*.66,q*.79,q];
    for(let panel of panes){
     let f=n.dot(panel.n);if(f<.25)continue;
     let rw=panel.w+blur*.36,rh=panel.h+blur*.36;
     let x=Math.abs(n.dot(panel.r))/f,y=Math.abs(n.dot(panel.u))/f;
     let fall=(1-ramp(x,rw-blur,rw+blur))*(1-ramp(y,rh-blur,rh+blur));
     fall=(fall+.055*Math.exp(-(x*x+y*y)*3.7))*panel.w*panel.h/(rw*rh);
     for(let k=0;k<3;k++)col[k]+=fall*panel.color[k]
    }
    let idx=(j*size+i)*4;
    for(let k=0;k<3;k++)pixels[idx+k]=Math.min(255,Math.sqrt(col[k])*72);
    pixels[idx+3]=255
   }
   return new T.DataTexture(pixels,size,size)
  });
  let cube=new T.CubeTexture(imgs);cube.needsUpdate=true;cube.generateMipmaps=true;cube.magFilter=T.LinearFilter;cube.minFilter=T.LinearMipMapLinearFilter;return cube
 }
 return [cube(128,.083),cube(64,.459)]
}
const envMaps=prefilter(),psiPoint={value:vec()},psiLevel={value:0};

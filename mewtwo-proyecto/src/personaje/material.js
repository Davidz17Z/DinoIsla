// Seamless, seeded grain. One mipmapped texture shared by both skin and tail.
function poreMap(){
 const n=128, data=new Uint8Array(n*n*4);
 let seed=23981;
 const rnd=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296};
 const tiles=[4,8,16,32,64,128].map(m=>Float32Array.from({length:m*m},rnd));
 function noise(u,v,oct){
  const a=tiles[oct],m=Math.sqrt(a.length),i=Math.floor(u*m),j=Math.floor(v*m),fx=smooth(u*m-i),fy=smooth(v*m-j);
  const row=y=>lerp(a[(y%m)*m+i],a[(y%m)*m+(i+1)%m],fx);return lerp(row(j),row(j+1),fy)
 }
 const field=new Float32Array(n*n);
 for(let k=0;k<n*n;k++){
  const u=k%n/n,v=(k/n|0)/n;
  const cloud=.41*noise(u,v,0)+.29*noise(u,v,1)+.19*noise(u,v,2)+.11*noise(u,v,3);
  const h=.52*noise(u,v,4)+.29*noise(u,v,5)+.19*noise(u,v,3);
  field[k]=h;data[4*k+2]=Math.round(255*cloud);data[4*k+3]=Math.round(255*h)
 }
 for(let k=0;k<n*n;k++){
  const row=k-k%n;
  data[4*k]=clamp(128+194*(field[row+(k+1)%n]-field[row+(k+n-1)%n]),0,255);
  data[4*k+1]=clamp(128+194*(field[(k+n)%(n*n)]-field[(k+n*n-n)%(n*n)]),0,255)
 }
 const texture=new T.DataTexture(data,n,n);
 texture.wrapS=texture.wrapT=T.RepeatWrapping;
 texture.minFilter=T.LinearMipmapLinearFilter;texture.magFilter=T.LinearFilter;
 texture.generateMipmaps=true;texture.needsUpdate=true;
 return texture
}
const pores=poreMap();

function alloy(){
 return new T.ShaderMaterial({
  side:T.DoubleSide,vertexColors:true,uniforms:{surface:{value:pores},sharp:{value:envMaps[0]},soft:{value:envMaps[1]},psiPoint,psiLevel},
  vertexShader:`
   attribute vec4 finish;attribute vec3 skinPoint;
   varying vec4 prop;
   varying vec3 N,wp,albedo,localPos;
   #include <common>
   #include <skinning_pars_vertex>
   void main(){
    #include <beginnormal_vertex>
    #include <skinbase_vertex>
    #include <skinnormal_vertex>
    #include <begin_vertex>
    #include <skinning_vertex>
    N=mat3(modelMatrix)*objectNormal;
    wp=(modelMatrix*vec4(transformed,1.)).xyz;
    gl_Position=projectionMatrix*viewMatrix*vec4(wp,1.);
    albedo=color;prop=finish;localPos=skinPoint;
   }`,
  fragmentShader:`
    uniform sampler2D surface;uniform samplerCube sharp,soft;
    uniform vec3 psiPoint;
    uniform float psiLevel;
    varying vec3 N,wp,albedo,localPos;
    varying vec4 prop;
    float glint(vec3 v,vec3 n,vec3 d,float a){
     return pow(max(0.,dot(n,normalize(v+d))),a);
    }
    void main(){
     vec3 n=normalize(N)*(gl_FrontFacing?1.:-1.),v=normalize(cameraPosition-wp);
     vec3 g=fract(floor(localPos*vec3(660.,1510.,740.))*.1031);
     g+=dot(g,g.yzx+31.32);
     float grain=fract((g.x+g.y)*g.z)-.5;
     float metal=prop.y,ao=prop.z,r=prop.x+grain*.034;
     float tint=0.,micro=0.;
     if(prop.w< -1.5){
       vec2 a=localPos.xy+vec2(.47,.58)*localPos.z;
       vec2 b=localPos.zy+vec2(-.67,.76)*localPos.x;
       vec4 p=texture2D(surface,a*1.92);
       vec4 q=texture2D(surface,b*1.29);
       vec2 slopes=p.xy+q.yx-vec2(1.004);
       float strength=prop.w< -2.5?.069:.048;
       n=normalize(n+strength*vec3(slopes.xy,slopes.x*.43-slopes.y*.61));
       tint=(p.z+q.z-1.0);
       micro=p.a+q.a-1.;
       r=clamp(prop.x+.135*micro+.078*tint,.31,.62);
     }
     vec3 reflected=reflect(-v,n);
     vec3 hi=textureCube(sharp,reflected).rgb;
     vec3 lo=textureCube(soft,reflected).rgb;
     vec3 radiance=mix(hi*hi,lo*lo,smoothstep(.11,.395,r))*6.39;
     float f=pow(1.-clamp(dot(n,v),0.,1.),4.);
     vec3 k=normalize(vec3(-3.6,7.4,3.8)),rim=normalize(vec3(3.8,4.,-5.)),side=normalize(vec3(-5.,1.,-4.));
     vec3 light=vec3(.212,.233,.316)+n.y*vec3(.078,.08,.114);
     light+=vec3(.806,.746,.693)*max(0.,dot(k,n));
     light+=vec3(.319,.563,.893)*max(0.,dot(rim,n));
     light+=vec3(.401,.267,.624)*max(0.,dot(side,n));
     vec3 base=albedo*(1.+grain*.035);
     if(prop.w< -1.5)base=albedo*(1.+micro*.105+tint*vec3(.113,.146,.072));
     vec3 F=mix(vec3(.039),base,metal);
     F+=(1.-F)*f*(1.-r)*.61;
     float e=clamp(1.7/(r*r*r*r),18.,540.);
     vec3 spec=radiance+vec3(1.,.97,.91)*glint(v,n,k,e)*2.4+vec3(.37,.73,1.)*glint(v,n,rim,e)*1.95;
     vec3 col=base*light*(1.-metal)*ao+spec*F*ao;
     if(prop.w< -1.5){
       float bounce=pow(1.-abs(dot(n,v)),2.0);
       col+=base*vec3(.087,.043,.067)*bounce*ao;
       col+=vec3(.98,.91,1.)*(glint(v,n,k,39.)*.056+glint(v,n,rim,49.)*.07)*ao;
     }
     if(prop.w<-.5)col+=vec3(.135,.068,.127)*f*ao;
     if(prop.w>.9)col+=vec3(1.25,.65,3.1);
     if(prop.w>.2&&prop.w<.8)col+=vec3(.16,.03,.44)*(.32+f);
     vec3 vLight=psiPoint-wp;
     float d=max(.02,dot(vLight,vLight));
     vec3 l=vLight*inversesqrt(d);
     col+=vec3(.51,.148,1.)*(base*max(0.,dot(n,l))*.28+F*glint(v,n,l,64.))*(psiLevel/(d+.075))*ao;
     col*=1.06;
     vec3 excess=max(col-.365,vec3(0.));
     col=min(vec3(.365),col)+.63*excess/(.63+excess);
     gl_FragColor=vec4(col,1.);
     #include <colorspace_fragment>
    }`
 })
}


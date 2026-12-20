function alloy(){
 return new T.ShaderMaterial({
  side:T.DoubleSide,vertexColors:true,uniforms:{sharp:{value:envMaps[0]},soft:{value:envMaps[1]},psiPoint,psiLevel},
  vertexShader:`
   attribute vec4 finish;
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
    albedo=color;prop=finish;localPos=position;
   }`,
  fragmentShader:`
    uniform samplerCube sharp,soft;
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
     vec3 F=mix(vec3(.039),base,metal);
     F+=(1.-F)*f*(1.-r)*.61;
     float e=clamp(1.7/(r*r*r*r),18.,540.);
     vec3 spec=radiance+vec3(1.,.97,.91)*glint(v,n,k,e)*2.4+vec3(.37,.73,1.)*glint(v,n,rim,e)*1.95;
     vec3 col=base*light*(1.-metal)*ao+spec*F*ao;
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


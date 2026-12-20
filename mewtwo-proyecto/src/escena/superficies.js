function detailSurface(m){
 m.onBeforeCompile=s=>{
  s.vertexShader='varying vec3 surfacePos;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nsurfacePos = (modelMatrix*vec4(position,1.)).xyz;');
  s.fragmentShader='varying vec3 surfacePos;\n'+s.fragmentShader.replace('#include <map_fragment>',`\n   #include <map_fragment>
   vec2 pos=surfacePos.xz;
   vec2 line=abs(fract(pos/1.125+.5)-.5);
   float seam=1.-smoothstep(.002,.008,min(line.x,line.y));
   vec3 pos3=fract(floor(surfacePos*vec3(451.,75.,965.))*.1031);
   pos3+=dot(pos3,pos3.yzx+33.33);
   float dust=fract((pos3.x+pos3.y)*pos3.z);
   
   diffuseColor.rgb*=1.-seam*.43+.062*(dust-.5);
   `).replace('#include <opaque_fragment>',`
    vec3 eye=normalize(cameraPosition-surfacePos);
    vec3 refl=reflect(-eye,vec3(0.,1.,0.));
    vec2 reach=(vec2(8.82)-surfacePos.xz*sign(refl.xz))/max(vec2(.0001),abs(refl.xz));
    float walk=min(reach.x,reach.y);
    vec3 impact=surfacePos+refl*walk;
    float along=reach.x<reach.y?impact.z:impact.x;
    float lane=abs(fract(along/4.5)-.5);
    float shine=(.29+.62*pow(1.-eye.y,3.))*(.8+dust*.24)*(1.-seam*.74);
    float beam=exp(-abs(impact.y-.24)*2.2)*exp(-lane*lane*8.);
    float rail=exp(-abs(impact.y-5.43)*1.6)*exp(-lane*lane*4.);
    float pillar=exp(-abs(along)*2.)*smoothstep(.16,1.3,impact.y)*(1.-smoothstep(3.8,6.7,impact.y));
    outgoingLight*=.9;
    outgoingLight+=shine*vec3(.14,.49,.85)*(beam+rail*.57+pillar*.88);
    #include <opaque_fragment>`)
 }
}

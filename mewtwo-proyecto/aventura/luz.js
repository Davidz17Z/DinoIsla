// El color final de la aventura: niebla que se aclara hacia el sol y se posa en lo bajo, y un ajuste de color como el de una película, para que
// lo que está al sol no se queme. Va dentro de cada material, sin pasadas extra: cuesta casi nada, también en el móvil.
const luz=(()=>{
 const S=vec(...(MAPA.sol||[-.5,.6,-.64])).normalize(),n=x=>x.toFixed(4),C=T.ShaderChunk;
 renderer.toneMapping=T.CustomToneMapping;renderer.toneMappingExposure=1;
 const CURVA=`vec3 CustomToneMapping(vec3 c){
   c=max(c*toneMappingExposure,0.);c*=(c+.055)/(c+.1)*1.09;float l=dot(c,vec3(.2126,.7152,.0722)),ve=clamp((c.g-max(c.r,c.b))/(c.g+.02),0.,1.);
   c=mix(c,vec3(l)*vec3(1.03,1.,.82),ve*.28);   // los verdes, menos chillones
   c*=mix(vec3(.93,1.,1.1),vec3(1.03,1.,.95),smoothstep(.0,.5,l));
   float p=max(c.r,max(c.g,c.b))+1e-5,q=p<.55?p:.55+(p-.55)/(1.+(p-.55)*.85);
   vec3 u=c*(q/p),v=mix(c,.55+(c-.55)/(1.+(c-.55)*.85),step(.55,c));      // por brillo (guarda el tono) y por canal (aclara lo muy brillante)
   return clamp(mix(u,v,.45),0.,1.);
  }`;
 const antes=C.tonemapping_pars_fragment;C.tonemapping_pars_fragment=antes.replace(/vec3 CustomToneMapping\(\s*vec3 color\s*\)\s*\{\s*return color;\s*\}/,CURVA);
 if(C.tonemapping_pars_fragment===antes)console.error('luz.js: no encuentra dónde poner el ajuste de color');
 C.fog_pars_vertex='#ifdef USE_FOG\nvarying vec3 vFogVista;varying float vPiel;\n#endif';C.fog_vertex='#ifdef USE_FOG\nvFogVista=mvPosition.xyz;\n#ifdef USE_SKINNING\nvPiel=1.;\n#else\nvPiel=0.;\n#endif\n#endif';
 C.fog_pars_fragment='#ifdef USE_FOG\nuniform vec3 fogColor;varying vec3 vFogVista;varying float vPiel;\n#ifdef FOG_EXP2\nuniform float fogDensity;\n#else\nuniform float fogNear;uniform float fogFar;\n#endif\n#endif';
 C.fog_fragment='';C.tonemapping_fragment='';
 // La niebla se mezcla con la luz de verdad (lineal) y antes del ajuste de color, igual que en el cielo
 C.colorspace_fragment=`#if defined(USE_FOG)&&defined(FOG_EXP2)
  {float fd=length(vFogVista);vec3 fv=vFogVista/fd,fl=(viewMatrix*vec4(${n(S.x)},${n(S.y)},${n(S.z)},0.)).xyz;
   #if defined(LAMBERT)||defined(STANDARD)
   if(vPiel>.5){float rb=pow(1.-abs(dot(fv,normal)),3.);gl_FragColor.rgb+=(gl_FragColor.rgb*1.4+.03)*rb*(vec3(.30,.40,.50)*(.5+.5*dot(normal,viewMatrix[1].xyz))+vec3(1.5,1.15,.72)*max(dot(normal,fl)+.25,0.));}   // borde de luz de los personajes
   #endif
   float fs=max(dot(fv,fl),0.),fy=dot(viewMatrix[1].xyz,vFogVista)+cameraPosition.y;
   vec3 fc=fogColor;
   #ifdef TONE_MAPPING
   fc*=fc*(fc*.3053+.6822)+.0125;   // de sRGB a lineal
   #endif
   fc*=mix(vec3(.88,.97,1.06),vec3(1.38,1.14,.82),smoothstep(.0,.95,fs));
   float fk=fogDensity*fd;fk=1.-exp(-fk*fk*mix(1.25,.55,smoothstep(-2.,14.,fy)));gl_FragColor.rgb=mix(gl_FragColor.rgb,fc,fk);}
  #endif
  #ifdef TONE_MAPPING
  gl_FragColor.rgb=toneMapping(gl_FragColor.rgb);
  #endif
  gl_FragColor=linearToOutputTexel(gl_FragColor);`;

 // ---- césped visto desde arriba: briznas pintadas una a una, que se repiten sin costuras (gris: el color lo pone el mapa) ----
 const cesped=(()=>{
  const q=mobile?256:512,l=document.createElement('canvas');l.width=l.height=q;const c=l.getContext('2d');let s=7;const az=()=>(s=(s*16807)%2147483647)/2147483647;
  c.fillStyle='rgb(58,58,58)';c.fillRect(0,0,q,q);c.lineCap='round';const total=2600;
  for(let i=0;i<total;i++){
   const f=i/total,x=az()*q,y=az()*q,a=az()*TAU,g=(.045+.05*az())*q,cu=(az()-.5)*g*.7,v=Math.round((66+142*f**1.25)*(.82+.3*az())),dx=Math.cos(a)*g,dy=Math.sin(a)*g;
   c.lineWidth=q/512*(1.6+2.6*az());c.strokeStyle=`rgb(${v},${v},${v})`;
   for(const ox of [-q,0,q])for(const oy of [-q,0,q]){if(x+ox<-g||x+ox>q+g||y+oy<-g||y+oy>q+g)continue;c.beginPath();c.moveTo(x+ox,y+oy);c.quadraticCurveTo(x+ox+dx*.5-dy/g*cu,y+oy+dy*.5+dx/g*cu,x+ox+dx,y+oy+dy);c.stroke()}
  }
  const t=new T.CanvasTexture(l);t.wrapS=t.wrapT=T.RepeatWrapping;t.minFilter=T.LinearMipMapLinearFilter;t.anisotropy=Math.min(gfx.aniso,renderer.capabilities.getMaxAnisotropy());return t
 })();
 terreno.cesped.value=cesped;
 return {cesped}
})();

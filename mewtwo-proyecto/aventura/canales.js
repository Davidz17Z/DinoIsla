// Los canales tallados de unas ruinas (MAPA.canales): la luz corre por ellos desde cada estrella encendida hasta el centro. Se apagan con ella.
(()=>{
 const L=MAPA.canales||[];if(!L.length)return;const W=.055,H=.3,TR=mobile?26:44,pos3=[],ix=[],pb=[],ib=[];
 for(const c of L){   // de la estrella al centro, en trozos iguales
  const s=[...c.puntos].reverse(),d=[0];for(let i=1;i<s.length;i++)d.push(d[i-1]+Math.hypot(s[i][0]-s[i-1][0],s[i][1]-s[i-1][1],s[i][2]-s[i-1][2]));const t=d.at(-1),en=[...new Set([...d,...Array.from({length:TR},(_,i)=>i/(TR-1)*t)])].sort((a,b)=>a-b).filter((v,i,l)=>!i||v-l[i-1]>1e-4);c.n=en.length;c.de=pos3.length/6;c.k=0;c.visto=-1;c.largo=en.map(v=>v/t);
  en.forEach((v,i)=>{let j=1;while(j<d.length-1&&d[j]<v)j++;const u=clamp((v-d[j-1])/Math.max(1e-6,d[j]-d[j-1])),q=[0,1,2].map(e=>lerp(s[j-1][e],s[j][e],u)),[lx,lz]=c.lado,w=(m,y)=>[q[0]+lx*m+c.fuera[0]*y,q[1]+y,q[2]+lz*m+c.fuera[1]*y],a=pos3.length/3,b=pb.length/3;pos3.push(...w(-W,.004),...w(W,.004));pb.push(...w(-H,.012),...w(0,.012),...w(H,.012));if(i<en.length-1){ix.push(a,a+1,a+2,a+1,a+3,a+2);ib.push(b,b+1,b+3,b+1,b+4,b+3,b+1,b+2,b+4,b+2,b+5,b+4)}})
 }
 const malla=(p,i,op,n)=>{const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('color',new T.Float32BufferAttribute(new Float32Array(p.length),3).setUsage(T.DynamicDrawUsage));g.setIndex(i);const m=new T.Mesh(g,new T.MeshBasicMaterial({vertexColors:true,transparent:true,depthWrite:false,side:T.DoubleSide,blending:T.AdditiveBlending,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2,...op}));m.visible=false;m.renderOrder=n;bosque.grupo.add(m);return m};
 const fina=malla(pos3,ix,{},5),halo=malla(pb,ib,{},5),VIVA=[.62,1.05,1.35],HALO=[.05,.17,.3],cf=fina.geometry.attributes.color,ch=halo.geometry.attributes.color;let sellos=null,late=0;
 const dibuja=santuario.actualiza;santuario.actualiza=dt=>{
  dibuja(dt);if(paused||Math.hypot(pos.x-MAPA.RUINAS.x,pos.z-MAPA.RUINAS.z)>70)return;sellos||=L.map(c=>Object.values(ENIGMAS.lista).flatMap(E=>E.sellos).find(v=>Math.hypot(v.x-c.x,v.z-c.z)<.6)||null);late+=dt;let toca=false,algo=false;
  L.forEach((c,i)=>{const v=sellos[i],si=!!v&&v.queda>0;c.k=clamp(c.k+(si?dt/1.15:-dt/.5));algo||=c.k>0;const q=v?clamp(v.k*1.15):0,f=c.k*(.72+.28*q);if(c.k<=0&&c.visto<=0)return;c.visto=c.k;toca=true;
   for(let j=0;j<c.n;j++){const u=c.largo[j],s=smooth(clamp((c.k*1.12-u)/.12)),b=si&&c.k<1?Math.exp(-Math.pow((u-c.k*1.1)*16,2))*1.6:0,o=.78+.22*Math.sin(u*22-late*3.4),w=(s*f*o+b);for(let e=0;e<2;e++)cf.setXYZ((c.de+j)*2+e,VIVA[0]*w,VIVA[1]*w,VIVA[2]*w);ch.setXYZ((c.de+j)*3+1,HALO[0]*w,HALO[1]*w,HALO[2]*w)}});
  fina.visible=halo.visible=algo;if(toca)cf.needsUpdate=ch.needsUpdate=true
 }
})();

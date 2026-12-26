// El bosque de prueba: el primero que se hizo, para probar todo. No es el mapa de la historia (ese es inicial.js). El agua está a 0 en todas partes.
{
 const LUGARES=[
  {id:'claro',nombre:'El claro',x:0,z:0,r:9},
  {id:'vado',nombre:'El vado',x:34,z:20,r:7},
  {id:'laguna',nombre:'La laguna',x:21,z:-44,r:19},
  {id:'mirador',nombre:'El mirador',x:-44,z:-26,r:7},
  {id:'arbol',nombre:'El árbol viejo',x:-34,z:36,r:11},
  {id:'circulo',nombre:'El círculo de piedras',x:56,z:4,r:10}];
 const CAMINOS=[
  [[0,0],[9,7],[18,15],[27,19.5],[34,20],[42,17],[49,10],[56,4]],
  [[0,0],[6,-10],[10,-19],[9,-29],[10,-36]],
  [[0,0],[-10,-3],[-20,-3],[-31,-7],[-38,-15],[-44,-26]],
  [[0,0],[-7,9],[-16,16],[-22,26],[-34,34]],
  [[6,-10],[13,-7],[20.6,-4.6],[31.4,-13.4],[41,-10],[49,-2],[56,4]]];
 const CRATER={x:12,z:-14.8,r:2.5};
 MAPAS['bosque-prueba']={
  id:'bosque-prueba',nombre:'Bosque de prueba',LADO:184,N:160,LUGARES,CAMINOS,CRATER,centro:'El claro',vuelve:'Volver al claro',inicio:[0,0],mitad:[0,0],
  portada:{x:10,z:-35.5,giro:-.95,alza:.13,lejos:3.4},
  rayos:[[-3,-9],[4,-13],[-9,-14],[1,-20],[9,-8],[-15,-6],[-22,24],[-30,29],[-38,31],[13,-31],[22,14],[48,-3],[60,-3],[-33,-12],[-12,12],[17,9]],
  caida:{baja:[.273,-.62,-.733],cara:-.5,aqui:mobile?{x:5,z:-7}:{x:1,z:-1},   // desde donde se ve pasar por encima: cada versión siembra los árboles en otro sitio
   alto:{sitio:[-31,-23],ojo:[-43,-27],suelo:[-44,-26],mira:[.58,.05,.82]},golpe:{sitio:[-8,10],ojo:[-17,22]}},
  forma({fbm}){
   const rioX=z=>27+8*Math.sin(z*.047+.3)+4*Math.sin(z*.113+1);
   const dRio=(x,z)=>{const p=(rioX(z+.5)-rioX(z-.5));return Math.abs(x-rioX(z))/Math.sqrt(1+p*p)};
   const eLaguna=(x,z)=>Math.hypot((x-21)/15,(z+44)/12);
   function altura(x,z){
    let h=2+(fbm(x/34+3,z/34)-.5)*8+(fbm(x/9+40,z/9)-.5)*1.1;
    h=.6+Math.log(1+Math.exp((h-.6)*1.6))/1.6;                       // sin charcos sueltos
    const llano=(cx,cz,r0,r1,y)=>{h=lerp(h,y,1-ramp(Math.hypot(x-cx,z-cz),r0,r1))};
    llano(0,0,6,19,1.5);llano(56,4,8,18,2.5);llano(-34,36,5,18,3.3);llano(-44,-26,4,34,16);
    const r=Math.hypot(x,z),borde=ramp(r,70,78);
    const vado=1-ramp(Math.abs(z-20),1.8,5.5),angosto=1-ramp(Math.abs(z+9),4,11),lecho=lerp(-1.15,-.12,vado);
    h=lerp(h,lecho,(1-ramp(dRio(x,z),2.3-1.1*angosto,9.5-4.7*angosto))*(1-borde));
    const e=eLaguna(x,z);h=lerp(h,-.35-2.1*(1-ramp(e,.1,.95)),1-ramp(e,.72,1.4));
    if(r>68)h+=Math.min(30,((r-68)/10)**2*5.5*(.7+.6*fbm(x/14,z/14,2)));
    return h
   }
   const RADIO=79;
   return {altura,dRio,rioX,eLaguna,
    limite(p){const r=Math.hypot(p.x,p.z);if(r<=RADIO)return null;p.x*=RADIO/r;p.z*=RADIO/r;return [[p.x/RADIO,p.z/RADIO]]},
    pelado:(x,z,n)=>(1-ramp(Math.hypot(x,z)+(n-.5)*5,1.2,4))*.45,monte:(x,z)=>ramp(Math.hypot(x,z),66,74),
    dAgua:(x,z)=>Math.min(dRio(x,z),Math.max(0,eLaguna(x,z)-1)*13)}
  },
  siembra({entre,hue,robles,pinos,abedules,viejo,arbustos,helechos,troncos,puente,rocas,menhires,sombras,capas}){
   const {azar,fbm,altura,gradiente,solido,dCamino,dRio,eLaguna}=terreno;
   const lejosDe=(x,z,id,r)=>{const l=terreno.LUGARES.find(q=>q.id===id);return Math.hypot(x-l.x,z-l.z)>r};
   const vista=(x,z)=>{const dx=x+44,dz=z+26,d=Math.hypot(dx,dz);return d>30||(dx*.96-dz*.27)/(d||1)<.8};   // sin árboles delante del mirador
   const libre=(x,z,r)=>dCamino(x,z)>r+.9&&Math.hypot(x,z)>8+r&&lejosDe(x,z,'circulo',9.5+r)&&lejosDe(x,z,'arbol',13+r)&&lejosDe(x,z,'mirador',6.5+r)&&dRio(x,z)>4.4;
   {
    const paso=4.5,L=92;
    for(let gx=-L;gx<L;gx+=paso)for(let gz=-L;gz<L;gz+=paso){
     const x=gx+azar()*paso*.86,z=gz+azar()*paso*.86,r=Math.hypot(x,z),d=fbm(x/22+9,z/22,2),q=azar();
     if(r>96||!libre(x,z,.9)||!vista(x,z)||q>(r>66?.94:lerp(.3,.98,ramp(d,.3,.62))))continue;
     const h=altura(x,z),g=gradiente(x,z),m=Math.hypot(g.x,g.z);if(h<.5||m>(r>70?3:1.05)||eLaguna(x,z)<1.22)continue;
     const mezcla=fbm(x/30+60,z/30+8,2)+(h>7?.24:0)+(azar()-.5)*.16;
     let tipo,esc;
     if(mezcla>.56){tipo=pinos[azar()*2|0];esc=entre(.78,1.32)}else if(mezcla<.36){tipo=abedules[azar()*2|0];esc=entre(.85,1.25)}else{tipo=robles[azar()*3|0];esc=entre(.82,1.4)}
     tipo.pon(x,h-.05,z,azar()*TAU,esc,hue(.8,1.12),entre(-.04,.04),entre(-.04,.04),esc*entre(.92,1.12));
     if(r<84)solido({x,z,r:.36*esc,tope:h+(pinos.includes(tipo)?9.5:abedules.includes(tipo)?6.5:4.6)*esc});
     sombras.push({x:x+.3,z:z+.5,r:(pinos.includes(tipo)?2.7:3.5)*esc,f:.5})
    }
   }
   {const l=terreno.LUGARES[4],h=altura(l.x-2,l.z+2);viejo.pon(l.x-2,h,l.z+2,1.1,1,new T.Color(1,1,1));solido({x:l.x-2,z:l.z+2,r:1.85,tope:h+9});sombras.push({x:l.x-2,z:l.z+2,r:9.5,f:.55})}
   for(let i=0;i<(mobile?230:420);i++){const x=entre(-80,80),z=entre(-80,80),h=altura(x,z);if(h<.6||!libre(x,z,.2)||fbm(x/9,z/9+30,2)<.47)continue;const e=entre(.65,1.35);arbustos.pon(x,h-.06,z,azar()*TAU,e,hue(.8,1.15));sombras.push({x,z,r:1.2*e,f:.42})}
   for(let i=0;i<(mobile?900:1900);i++){const x=entre(-80,80),z=entre(-80,80),h=altura(x,z);if(h<.35||dCamino(x,z)<1.1||Math.hypot(x,z)<5||fbm(x/7+80,z/7,2)<.5)continue;const g=gradiente(x,z);helechos.pon(x,h-.03,z,azar()*TAU,entre(.6,1.35),hue(.8,1.1),clamp(g.z,-.7,.7)*.7,clamp(-g.x,-.7,.7)*.7)}
   // Rocas: sueltas por el bosque, en la orilla, en el vado y en las cuestas
   function unaRoca(x,z,e,hunde=.12){
    const q=.62*e,h=Math.max(altura(x,z)-Math.max(0,.5-hunde)*e,Math.min(altura(x,z),altura(x+q,z),altura(x-q,z),altura(x,z+q),altura(x,z-q)));rocas[azar()*3|0].pon(x,h-hunde*e,z,azar()*TAU,e,new T.Color().setScalar(entre(.85,1.15)));sombras.push({x,z,r:1.45*e,f:.58});
    if(e>.3)solido({x,z,r:.82*e,alto:h-hunde*e+.6*e})
   }
   for(let i=0;i<330;i++){
    const x=entre(-82,82),z=entre(-82,82),g=gradiente(x,z),m=Math.hypot(g.x,g.z),h=altura(x,z),orilla=Math.abs(h)<.3;
    if(dCamino(x,z)<1.7||Math.hypot(x,z)<4||!lejosDe(x,z,'circulo',9)||Math.abs(z-20)<4&&dRio(x,z)<9||h<-.6||!(orilla||m>.6||azar()<.24))continue;
    unaRoca(x,z,entre(.2,.55)+(azar()<.22?entre(.5,1.3):0),entre(.05,.3))
   }
   for(const [x,z,e] of [[31.4,17.4,.7],[33.2,23.3,.8],[36.3,17,.9],[37.4,22.8,.6],[-46.6,-29,1.5],[-48.6,-25.6,1.2],[-42,-30.5,.9],[4.9,-4.6,1.1],[6.1,-3.6,.55],[-6.6,3.8,.7]])unaRoca(x,z,e);
   // Círculo de piedras
   {
    const l=terreno.LUGARES[5];
    for(let i=0;i<9;i++){
     if(i===4)continue;const a=i/9*TAU+.3,x=l.x+Math.cos(a)*6.4,z=l.z+Math.sin(a)*6.4,h=altura(x,z),e=entre(.9,1.35);if(dCamino(x,z)<1.1)continue;
     menhires[i%2].pon(x,h+e*1.05,z,-a+PI/2+entre(-.2,.2),e,new T.Color(1,1,1.03),entre(-.09,.09),entre(-.09,.09));solido({x,z,r:.52*e,tope:h+2.6*e});sombras.push({x,z,r:1.4*e,f:.45})
    }
    const a=4/9*TAU+.3,x=l.x+Math.cos(a)*6.2,z=l.z+Math.sin(a)*6.2;menhires[0].pon(x,altura(x,z)+.2,z,.4,1.15,new T.Color(1,1,1),0,PI/2-.06);solido({a:[x-1.5*Math.cos(.4),z+1.5*Math.sin(.4)],b:[x+1.5*Math.cos(.4),z-1.5*Math.sin(.4)],r:.5,altoA:altura(x,z)+.62,altoB:altura(x,z)+.62});
    unaRoca(l.x,l.z,1.25,.3)
   }
   // Troncos caídos en el bosque y el que cruza el río
   function caido(k,x,z,giro,largo,r,ya,yb){
    const cx=Math.cos(giro)*largo/2,cz=-Math.sin(giro)*largo/2,a=[x-cx,z-cz],b=[x+cx,z+cz],ha=ya??altura(...a)+r*.55,hb=yb??altura(...b)+r*.55;
    k.pon(x,(ha+hb)/2,z,giro,1,new T.Color(1,1,1),0,Math.atan2(hb-ha,largo));solido({a,b,r:r*.92,altoA:ha+r*.94,altoB:hb+r*.94});sombras.push({x,z,r:largo*.42,f:.25})
   }
   for(const [x,z,g] of [[-14,-7,.5],[13,3,1.9],[-27,-10,2.4],[-12,21,.9],[8,-24,2.8],[45,-12,.7],[42,22,2.2],[-30,24,1.3]])caido(troncos,x,z,g,4.2,.34);
   {  // cruza el río de través, a ras de las dos orillas
    const g=.685,x=terreno.rioX(-9),c=Math.cos(g),n=Math.sin(g),y=s=>Math.max(.1,Math.min(altura(x+s*c*6.6,-9-s*n*6.6),altura(x+s*c*5.8,-9-s*n*5.8))-.24);
    caido(puente,x,-9,g,13,.52,y(-1),y(1))
   }
   {const c=CRATER;terreno.abreCrater();const lejos=(o,d)=>Math.hypot(o.x-c.x,o.z-c.z)>d;for(const k of capas)k.items=k.items.filter(o=>lejos(o,k.arbol||k===rocas[0]||k===rocas[1]||k===rocas[2]?6.6:4.1));
    terreno.pinta(sombras.filter(o=>lejos(o,6.6)))}

  }
 }
}

// Los mapas dibujados fuera del juego: alturas, zonas pintadas y una lista de lugares, convertidos en un archivo con herramientas/importa-mapa.mjs
// (aventura/recursos/mapa-*.bin). Aquí se leen y se visten: cada zona pintada trae su suelo, sus plantas y sus piedras.
// Solo se abre el archivo del mapa en el que se está; los demás quedan apuntados con su nombre para poder elegirlos (viajar allí vuelve a cargar el juego).
for(const nombre of window.SITIOS_AVENTURA||[]){
 if(!nombre.startsWith('mapa-'))continue;const id=nombre.slice(5),bytes=window.DATOS_AVENTURA?.get(nombre);
 MAPAS[id]={id,nombre:id[0].toUpperCase()+id.slice(1).replaceAll('-',' '),cerrado:true};if(!bytes)continue;
 try{
  let u=bytes[0]===31&&bytes[1]===139?descomprimeGzip(bytes):bytes;if(u.byteOffset%4)u=u.slice();window.DATOS_AVENTURA.delete(nombre);
  if(String.fromCharCode(...u.subarray(0,4))!=='MAPA')throw Error('no es un mapa');
  const largo=new DataView(u.buffer,u.byteOffset).getUint32(4,true),cab=JSON.parse(new TextDecoder().decode(u.subarray(8,8+largo))),donde=u.byteOffset+8+largo,{lado:LADO,N,n,C}=cab,V=N+1,trozo=i=>new Uint8Array(u.buffer,donde+cab.bloques[i][0],cab.bloques[i][1]);
  const dif=new Int16Array(u.buffer,donde+cab.bloques[0][0],V*V),ZONA=trozo(1),NIVEL=trozo(2),LEJOS=trozo(3),SUELO=new Float32Array(V*V);
  for(let j=0,primera=0;j<V;j++){let q=j?primera:0;for(let i=0;i<V;i++){q+=dif[j*V+i];if(!i)primera=q;SUELO[j*V+i]=q/200}}
  const Z=Object.fromEntries(cab.zonas.map((q,i)=>[q,i])),celda=(x,z)=>clamp(Math.round((z/LADO+.5)*(n-1)),0,n-1)*n+clamp(Math.round((x/LADO+.5)*(n-1)),0,n-1),zonaEn=(x,z)=>ZONA[celda(x,z)];
  const punto=(x,z)=>clamp(Math.round((z/LADO+.5)*N),0,N)*V+clamp(Math.round((x/LADO+.5)*N),0,N);
  const dAgua=(x,z)=>{const a=clamp((x/LADO+.5)*C,0,C-.001),b=clamp((z/LADO+.5)*C,0,C-.001),i=a|0,j=b|0,f=a-i,g=b-j,k=j*(C+1)+i;return lerp(lerp(LEJOS[k],LEJOS[k+1],f),lerp(LEJOS[k+C+1],LEJOS[k+C+2],f),g)/3};
  const [X0,X1]=cab.jugable.x,[Z0,Z1]=cab.jugable.z,[x0,z0]=cab.inicio,mira=cab.mira||[0,0],giro=Math.atan2(x0-mira[0],z0-mira[1]),CRATER={x:x0,z:z0,r:.1},todos=[...cab.caminos,...cab.sendas];
  MAPAS[id]={
   id,nombre:cab.nombre,grande:LADO>300,LADO,N,M:LADO>300?1024:512,CAMINOS:todos.length?todos:[[[x0,z0,0],[x0+1,z0,0]]],LUGARES:cab.lugares,CRATER,centro:'La entrada',vuelve:'Volver a la entrada',inicio:cab.inicio,mitad:[x0,z0],alto:[Math.floor(cab.alto[0]),Math.ceil(cab.alto[1])],
   area:[X0,X1,Z0,Z1],PELEAS:cab.peleas,pastoAlto:true,niebla:.0036,sinMar:true,rayos:[],
   portada:{x:x0,z:z0,giro,alza:.12,lejos:3.4},caida:{baja:[.27,-.62,-.73],cara:giro+PI,aqui:{x:x0,z:z0},alto:{sitio:[x0,z0],ojo:[x0+6,z0],suelo:[x0+6,z0],mira:[-.5,.05,-.8]},golpe:{sitio:[x0,z0],ojo:[x0+8,z0]}},
   ...cab.niveles.length?{AGUA:cab.niveles}:{},...cab.lejanias?{lejanias:cab.lejanias}:{},
   forma({fbm}){
    // color, tierra, roca, orilla, hojarasca y hierba (hasta ,55, césped; de ahí a 1, pasto alto) de cada zona
    const hex=h=>[h>>16&255,h>>8&255,h&255],COSA={pradera:[0x7a9c45,0,0,0,0,.5],pasto_alto:[0xb3a45a,.05,0,0,.15,1],flores:[0x86a24c,0,0,0,0,.55],arboleda:[0x4f7a3c,.05,0,0,.65,.36],matorral:[0x77803f,.2,0,0,.3,.34],camino:[0xa98359,1,0,0,0,0],barro_seco:[0x94704f,1,0,.25,0,0],agua:[0x5b6a50,.3,0,.8,0,0],orilla:[0xb9a679,.35,0,.95,0,0],roca:[0x8d8c80,0,1,0,0,0],grava:[0xdad6c8,.08,.12,.9,0,0]};
    const T_=cab.zonas.map(q=>{const c=COSA[q];return [...hex(c[0]),...c.slice(1)]}),s=new Float64Array(8),FONDO=[91,106,80];
    return {altura:(x,z)=>SUELO[punto(x,z)],nivel:(x,z)=>{const v=NIVEL[punto(x,z)];return v===255?undefined:cab.niveles[v]},zona:(x,z)=>{const v=NIVEL[punto(x,z)];return v===255?0:v},zonaEn,
     dAgua,dRio:dAgua,pelado:()=>0,monte:()=>0,
     limite(p){const a=clamp(p.x,X0,X1),b=clamp(p.z,Z0,Z1),r=[];if(a!==p.x)r.push([Math.sign(p.x-a),0]);if(b!==p.z)r.push([0,Math.sign(p.z-b)]);p.x=a;p.z=b;return r.length?r:null},
     // El color del suelo: la zona de cada sitio, con los bordes deshechos para que no se note la línea por la que se pintaron
     pinta(x,z,n2,k,color,mezcla,{n1,sombra,cuesta,seco}){
      const a=(n2-.5)*5+(n1-.5)*4,b=(fbm(x/2.3+30,z/2.3+9,2)-.5)*7;s.fill(0);
      for(const [i,j,w] of [[0,0,.34],[1.1,.4,.22],[-.5,1.1,.22],[-.6,-1.1,.22]]){const e=zonaEn(x+i,z+j),fija=e===Z.camino||e===Z.agua||e===Z.roca,q=T_[fija?e:zonaEn(x+i+a,z+j+b)];for(let c=0;c<8;c++)s[c]+=q[c]*w}
      const roca=clamp(Math.max(s[4],ramp(cuesta+(n2-.5)*.4,.82,1.1))),luz=sombra*(.88+.24*n2)*(.94+.12*n1)*(seco<.1?.82:1),fondo=ramp(-seco,0,.8);
      for(let c=0;c<3;c++)color[k+c]=clamp(lerp(lerp(s[c],[141,140,128][c],roca*.8),FONDO[c],fondo)*luz,0,255);
      color[k+3]=255*clamp(s[7]*(1-roca*1.3)*(.5+.5*sombra)*(seco<.12?0:1)*(s[7]>.7?1:.55+.7*ramp(n2,.2,.55)));mezcla[k]=255*clamp(s[3]*(1-roca));mezcla[k+1]=255*roca;mezcla[k+2]=255*clamp(Math.max(s[5],1-ramp(seco,.1,.5))*(1-roca));mezcla[k+3]=255*clamp(Math.max(s[6]*ramp(n2,.3,.6),(1-sombra)*1.4)*(1-roca))
     }}
   },
   // Qué crece en cada zona. Fuera de lo que se puede pisar solo van árboles, para cerrar la vista
   siembra(H){
    const {entre,hue,robles,pinos,abedules,arbustos,helechos,troncos,rocas,menhires,sombras}=H,{azar,fbm,altura,gradiente,solido,dCamino}=terreno,TIPO=robles.map(()=>0),dentro=(x,z,m)=>x>X0-m&&x<X1+m&&z>Z0-m&&z<Z1+m,enPelea=(x,z,m)=>cab.peleas.some(q=>Math.hypot(x-q[0],z-q[1])<q[2]+m),enLugar=(x,z,m)=>cab.lugares.some(l=>Math.hypot(x-l.x,z-l.z)<m),F=mobile?.6:1;
    const nat=naturaleza({...H},77),{margaritas,espigas,hierbaAlta,campanillas,nenufares}=nat.pieza,firme=(x,z)=>{const g=gradiente(x,z);return Math.hypot(g.x,g.z)},recorre=(paso,m,hace)=>{for(let a=X0-m;a<X1+m;a+=paso)for(let b=Z0-m;b<Z1+m;b+=paso)hace(a+azar()*paso*.92,b+azar()*paso*.92,azar())};
    const arbol=(x,z,q)=>{
     const h=altura(x,z),m=fbm(x/38+60,z/38+8,2)+(h>16?.12:0)+(q-.5)*.12;let tipo,esc;
     if(m>.58){tipo=pinos[azar()*2|0];esc=entre(.8,1.3)}else if(m<.4){tipo=abedules[azar()*2|0];esc=entre(.85,1.25)}else{tipo=robles[azar()*3|0];esc=entre(.82,1.4)}
     tipo.pon(x,h-.06,z,azar()*TAU,esc,hue(.82,1.1),entre(-.04,.04),entre(-.04,.04),esc*entre(.92,1.12));solido({x,z,r:.36*esc,tope:h+(pinos.includes(tipo)?9.5:abedules.includes(tipo)?6.5:4.6)*esc});sombras.push({x:x+.3,z:z+.5,r:(pinos.includes(tipo)?2.7:3.5)*esc,f:.5})
    };
    recorre(mobile?5.6:5,34,(x,z,q)=>{const e=zonaEn(x,z),fuera=!dentro(x,z,0);if(e!==Z.arboleda||q>(fuera?.6:.8)||dCamino(x,z)<2.3||enPelea(x,z,1.5)||enLugar(x,z,3.5)||firme(x,z)>1.1||dAgua(x,z)<2.5)return;arbol(x,z,q)});
    recorre(26,0,(x,z,q)=>{const e=zonaEn(x,z);if(e!==Z.pradera&&e!==Z.flores&&e!==Z.pasto_alto||q>.42||dCamino(x,z)<3||enPelea(x,z,3)||enLugar(x,z,5)||firme(x,z)>.6||dAgua(x,z)<3)return;arbol(x,z,q)});   // los árboles sueltos de la llanura
    recorre(mobile?5:3.9,0,(x,z,q)=>{const e=zonaEn(x,z);if(!(e===Z.matorral?q<.62:e===Z.arboleda?q<.12:(e===Z.pradera||e===Z.pasto_alto)&&q<.02)||dCamino(x,z)<1.5||enPelea(x,z,0)||firme(x,z)>1)return;const s=entre(.6,1.35);arbustos.pon(x,altura(x,z)-.06,z,azar()*TAU,s,hue(.85,1.2));sombras.push({x,z,r:1.2*s,f:.36})});
    recorre(mobile?4.4:3.2,0,(x,z,q)=>{if(zonaEn(x,z)!==Z.arboleda||q>.5||dCamino(x,z)<1.1)return;const g=gradiente(x,z);helechos.pon(x,altura(x,z)-.03,z,azar()*TAU,entre(.6,1.3),hue(.8,1.1),clamp(g.z,-.7,.7)*.7,clamp(-g.x,-.7,.7)*.7)});
    recorre(mobile?3.4:2.5,0,(x,z,q)=>{const e=zonaEn(x,z),y=altura(x,z);if(dCamino(x,z)<1||firme(x,z)>.9)return;
     if(e===Z.flores){if(q<.6)(fbm(x/26+5,z/26,2)>.5?margaritas:q<.3?espigas:campanillas).pon(x,y-.02,z,azar()*TAU,entre(.85,1.35))}
     else if(e===Z.pasto_alto&&q<.12)hierbaAlta.pon(x,y-.03,z,azar()*TAU,entre(1.1,1.6),new T.Color(2,1.36,.8));
     else if((e===Z.pradera||e===Z.orilla)&&q<.05)hierbaAlta.pon(x,y-.02,z,azar()*TAU,entre(.8,1.25))});
    const unaRoca=(x,z,e,hunde=.14)=>{const q=.62*e,y=Math.min(altura(x,z),altura(x+q,z),altura(x-q,z),altura(x,z+q),altura(x,z-q))-hunde*e;rocas[azar()*3|0].pon(x,y,z,azar()*TAU,e,new T.Color().setScalar(entre(.88,1.14)));sombras.push({x,z,r:1.45*e,f:.5});if(e>.3)solido({x,z,r:.82*e,alto:y+.6*e})};
    recorre(9,0,(x,z,q)=>{const e=zonaEn(x,z),m=firme(x,z),prob=e===Z.roca?.7:e===Z.barro_seco||e===Z.orilla?.3:e===Z.grava?.42:e===Z.matorral?.1:.03;if(q>prob||e===Z.agua||dCamino(x,z)<1.8||enPelea(x,z,1)||m>1.3)return;unaRoca(x,z,entre(.22,.6)+(azar()<.25?entre(.5,1.4):0),entre(.05,.3))});
    if(nenufares&&cab.niveles.length)for(let i=0,k=0;i<4000&&k<(mobile?26:44);i++){const x=entre(X0,X1),z=entre(Z0,Z1);if(zonaEn(x,z)!==Z.agua||NIVEL[punto(x,z)]!==cab.niveles.length-1||cab.niveles.length<2)continue;const v=cab.niveles.at(-1);if(v-altura(x,z)<.35)continue;nenufares.pon(x,v+.012,z,azar()*TAU,entre(.8,1.3));k++}
    // lo que pide el mapa en su sitio exacto
    for(const p of cab.piezas){const k=menhires[azar()*2|0],e=(p.alto||3)/2.6,y=altura(p.x,p.z);k.pon(p.x,y+e*.95,p.z,(p.giro||0)*PI/180,e,new T.Color(1,1,1.03),entre(-.06,.06),entre(-.06,.06));solido({x:p.x,z:p.z,r:.52*e,tope:y+2.5*e});sombras.push({x:p.x,z:p.z,r:1.5*e,f:.45})}
    for(const p of cab.hallazgos){const {x,z}=p;if(p.que==='tronco'){const g=azar()*TAU,l=4.2,r=.34,cx=Math.cos(g)*l/2,cz=-Math.sin(g)*l/2,a=[x-cx,z-cz],b=[x+cx,z+cz],ha=altura(...a)+r*.55,hb=altura(...b)+r*.55;troncos.pon(x,(ha+hb)/2,z,g,1,new T.Color(1,1,1),0,Math.atan2(hb-ha,l));solido({a,b,r:r*.92,altoA:ha+r*.94,altoB:hb+r*.94});sombras.push({x,z,r:1.7,f:.25})}
     else for(let i=0;i<5;i++)unaRoca(x+entre(-2,2),z+entre(-2,2),i?entre(.3,.7):entre(1.1,1.7))}
    terreno.pinta(sombras)
   }
  }
 }catch(e){console.error('El mapa «'+id+'» no se puede leer:',e)}
}

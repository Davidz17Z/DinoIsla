// La cueva por dentro: un sitio aparte, con su propia carga. La forma, las paredes, el techo, el agua y la luz vienen calculadas en un archivo
// (aventura/recursos/cueva-*.bin, hecho con modelado/cueva a partir de un plano dibujado a mano); aquí se leen y se le dan al juego como a cualquier mapa.
// Si el archivo no se pudo abrir, este mapa no existe y se sigue en el bosque (viajes.js).
{
 const bytes=window.DATOS_AVENTURA?.get('cueva');let D=null;
 if(bytes)try{
  let u=bytes[0]===31&&bytes[1]===139?descomprimeGzip(bytes):bytes;if(u.byteOffset%4)u=u.slice();window.DATOS_AVENTURA.delete('cueva');
  if(String.fromCharCode(...u.subarray(0,4))!=='CUEV')throw Error('no es una cueva');
  const largo=new DataView(u.buffer,u.byteOffset).getUint32(4,true),cab=JSON.parse(new TextDecoder().decode(u.subarray(8,8+largo))),donde=u.byteOffset+8+largo;
  D={cab,u8:([o,n])=>new Uint8Array(u.buffer,donde+o,n),i8:([o,n])=>new Int8Array(u.buffer,donde+o,n),u16:([o,n])=>new Uint16Array(u.buffer,donde+o,n/2)}
 }catch(e){console.error('La cueva no se puede leer:',e);D=null}
 if(D){
  const LADO=150,N=200,{cab}=D,[Y0,Y1]=cab.alto,V=cab.rejilla,F=cab.fino,S=cab.sitios,metros=b=>Float32Array.from(D.u16(b),v=>lerp(Y0,Y1,v/65535)),SUELO=metros(cab.suelo),TECHO=metros(cab.techo),PARED=D.u8(cab.pared),COLOR=D.u8(cab.color),ZONA=D.u8(cab.zona);
  // lee una rejilla de V×V puntos, suavizada
  const lee=(a,x,z)=>{const u=clamp((x/LADO+.5)*N,0,N-.001),v=clamp((z/LADO+.5)*N,0,N-.001),i=u|0,j=v|0,f=u-i,g=v-j,k=j*V+i;return lerp(lerp(a[k],a[k+1],f),lerp(a[k+V],a[k+V+1],f),g)};
  // metros hasta la pared más cercana, a la altura de alguien pequeño (negativo: dentro de la roca)
  const dPared=(x,z)=>{const u=clamp((x/LADO+.5)*F-.5,0,F-1.001),v=clamp((z/LADO+.5)*F-.5,0,F-1.001),i=u|0,j=v|0,f=u-i,g=v-j,k=j*F+i;return lerp(lerp(PARED[k],PARED[k+1],f),lerp(PARED[k+F],PARED[k+F+1],f),g)/255*14-2};
  const zonaDe=(x,z)=>ZONA[(clamp(Math.round((z/LADO+.5)*N),0,N)*V+clamp(Math.round((x/LADO+.5)*N),0,N))*3+2];   // 0 entrada, 1 goteo, 2 puente, 3 columnas, 4 hongos, 5 colores, 6 lo más hondo, 7 pozo, 8 ventana
  const sala=n=>{const s=cab.salas.find(s=>s[0]===n);return {x:s[1],z:s[2],r:Math.max(4,Math.min(s[3],s[4])*.82)}},CAMINOS=Object.values(cab.vias);
  // el agua: cuencas [nivel, x, z, radio x, radio z] y el arroyo [x, z, medio ancho]
  const ARROYO=quebradas([cab.arroyo]),cuenca=(q,x,z)=>(Math.hypot((x-q[1])/q[3],(z-q[2])/q[4])-1)*Math.min(q[3],q[4]),CAE=S.cascada;
  const agua_=(x,z)=>{let d=99,n=S.agua[0];for(const q of cab.cuencas){const e=cuenca(q,x,z);if(e<d&&(q[0]!==S.agua[1]||z>CAE[1]-.2)){d=e;n=q[0]}}const a=ARROYO(x,z)-ARROYO.punto;if(z<CAE[1]+.25&&a<d){d=a;n=S.agua[0]}return [d,n]};
  const [x0,z0]=S.inicio;
  const CRATER={x:x0,z:z0,r:.1};
  MAPAS.cueva={
   id:'cueva',nombre:'La cueva',dentro:'bosque-inicial',LADO,N,M:512,CAMINOS,CRATER,centro:'La entrada',vuelve:'Volver a la entrada',inicio:S.inicio,mitad:[0,0],paredes:true,AGUA:S.agua,
   LUGARES:[
    {id:'c-entrada',nombre:'La entrada',...sala('entrada')},
    {id:'c-goteo',nombre:'La galería del goteo',...sala('goteo')},
    {id:'c-puente',nombre:'El puente de piedra',...sala('puente')},
    {id:'c-columnas',nombre:'La sala de las columnas',...sala('columnas')},
    {id:'c-hongos',nombre:'El jardín sin sol',...sala('hongos')},
    {id:'c-colores',nombre:'Las paredes de colores',...sala('colores')},
    {id:'c-hondo',nombre:'Lo más hondo',...sala('hondo')},
    {id:'c-pozo',nombre:'El pozo callado',...sala('pozo')},
    {id:'c-ventana',nombre:'La ventana',...sala('ventana')}],
   entra:Math.atan2(S.inicio[0]-S.salida[0],S.inicio[1]-S.salida[1]),   // hacia dónde mira quien acaba de entrar
   sol:[.22,.94,.26],   // de dónde viene la luz suave que da forma a los cuerpos
   portada:{x:x0,z:z0,giro:PI,alza:.12,lejos:3.4},rayos:[],caida:{baja:[.2,-.9,.2],cara:0,aqui:{x:x0,z:z0},alto:{sitio:[x0,z0],ojo:[x0,z0],suelo:[x0,z0],mira:[0,0,-1]},golpe:{sitio:[x0,z0],ojo:[x0,z0]}},
   cascadas:[{x:CAE[0],z:CAE[1],ancho:CAE[2],de:S.agua[0],a:S.agua[1]}],
   luces:cab.luces,D,zonaDe,dPared,techoEn:(x,z)=>lee(TECHO,x,z),luzDentro:(()=>{const q=D.u8(cab.luz),n=cab.carta*cab.carta,o=new Uint8Array(n*4);for(let k=0;k<n;k++){o[k*4]=q[k*3];o[k*4+1]=q[k*3+1];o[k*4+2]=q[k*3+2];o[k*4+3]=255}return o})(),
   puertas:[{a:'bosque-inicial',x:S.salida[0],z:S.salida[1],r:1.9}],
   pulso:{...sala('hondo'),alcance:78},   // un sonido grave y lento que se oye desde aquí, más claro cuanto más cerca
   forma({dCamino}){
    const altura=(x,z)=>lee(SUELO,x,z),zonaP=(x,z,c)=>{const k=(clamp(Math.round((z/LADO+.5)*N),0,N)*V+clamp(Math.round((x/LADO+.5)*N),0,N))*3;return ZONA[k+c]/255},raiz=Float32Array.from({length:256},(_,v)=>255*Math.pow((v/255)**2,1/2.2));
    return {altura,nivel(x,z){const [d,n]=agua_(x,z);return d<1.7?n:undefined},dAgua:(x,z)=>agua_(x,z)[0],dRio:ARROYO,zona:(x,z)=>S.agua.indexOf(agua_(x,z)[1]),pelado:()=>1,monte:()=>0,
     // La pared es la de verdad: se resbala por ella. Devuelve hacia dónde queda
     limite(p,r=.34){let n=null;for(let k=0;k<4;k++){const d=dPared(p.x,p.z);if(d>=r)break;const e=.45;let gx=dPared(p.x+e,p.z)-dPared(p.x-e,p.z),gz=dPared(p.x,p.z+e)-dPared(p.x,p.z-e);const l=Math.hypot(gx,gz);if(l<.01){n=n||[[0,0]];break}gx/=l;gz/=l;p.x+=gx*Math.min(1.2,r-d+.01);p.z+=gz*Math.min(1.2,r-d+.01);n=[[-gx,-gz]]}return n},
     // El suelo, con los colores de la roca de alrededor: tierra pisada donde se pasa, arena junto al agua y musgo donde hay humedad
     pinta(x,z,n2,k,color,mezcla){
      const u=clamp((x/LADO+.5)*N,0,N-.001),v=clamp((z/LADO+.5)*N,0,N-.001),i=u|0,j=v|0,f=u-i,g=v-j,q=(j*V+i)*3,W=V*3,w=agua_(x,z)[0],zo=zonaDe(x,z),mus=lerp(lerp(ZONA[q],ZONA[q+3],f),lerp(ZONA[q+W],ZONA[q+W+3],f),g)/255;
      const camino=(1-ramp(dCamino(x,z)+(n2-.5)*1.6,.35,1.5))*[.95,.7,.45,.75,.8,.6,.1,.35,.6][zo],orilla=(1-ramp(w+(n2-.5)*.7,.1,1.1))*.9,tierra=camino*(1-orilla),hondo_=ramp(-w,.1,1);
      const TI=[96,82,64],AR=[128,122,104],FO=[52,62,60];
      for(let c=0;c<3;c++){let s=raiz[lerp(lerp(COLOR[q+c],COLOR[q+3+c],f),lerp(COLOR[q+W+c],COLOR[q+W+3+c],f),g)|0];s=lerp(s,TI[c],tierra*.55);s=lerp(s,AR[c],orilla*.5);s=lerp(s,FO[c],hondo_*.7);color[k+c]=clamp(s*(.9+.2*n2),0,255)}
      color[k+3]=0;mezcla[k]=255*Math.max(tierra,orilla*.7);mezcla[k+1]=255*clamp(1-Math.max(tierra*.9,orilla));mezcla[k+2]=255*orilla;mezcla[k+3]=255*clamp(mus*1.25)
     }}
   },
   siembra({helechos,sombras,hue}){
    for(const s of [...cab.solidos,...cab.puentes])terreno.solido({...s});
    // Helechos solo donde llega el día: en la boca, bajo la abertura grande y en la ventana
    const {azar}=terreno,pon=(cx,cz,R,n,min)=>{for(let i=0;i<n;i++){const a=azar()*TAU,d=min+(R-min)*Math.sqrt(azar()),x=cx+Math.cos(a)*d,z=cz+Math.sin(a)*d,p=dPared(x,z);if(p<.12||terreno.dCamino(x,z)<.9||agua_(x,z)[0]<.35||terreno.cerca(x,z).some(s=>terreno.contacto(s,x,z).d<s.r+.1))continue;const g=terreno.gradiente(x,z);if(Math.hypot(g.x,g.z)>.9)continue;const e=.45+.6*azar()*(p<1.4?1.3:.8);helechos.pon(x,terreno.altura(x,z)-.03,z,azar()*TAU,e,hue(.6,.85),clamp(g.z,-.6,.6)*.6,clamp(-g.x,-.6,.6)*.6)}};
    pon(S.salida[0],S.salida[1]-1,9,mobile?46:90,0);for(const q of cab.rayos)if(q[6]>1)pon(q[3],q[5],q[6]+2.2,mobile?26:54,q[6]*.5)
    terreno.pinta(sombras)
   }
  }
 }
}

// Qué mapa se juega. Cada uno está en aventura/mapas/ y dice su forma, sus caminos, sus lugares y qué crece en él; el resto del juego es igual
// para todos. Se elige al cargar, porque el terreno y las plantas se hacen una sola vez.
const MAPAS={},GUARDA_MAPA='aventura-mapa';
// El mapa elegido va también en la propia página: en un equipo muy ocupado, puede recargarse antes de que el navegador termine de guardarlo
const cambiaMapa=id=>{try{localStorage.setItem(GUARDA_MAPA,id)}catch{}try{history.replaceState({mapa:id},'')}catch{}location.reload()};
// Distancia de un punto a unas líneas quebradas [[x,z,…]…], sin raíces hasta el final: se llama un millón de veces al cargar.
// cerca(x,z) deja en «punto» el valor extra de cada línea (3.er número) en el sitio más cercano
function quebradas(lineas){
 const T_=new Float64Array(lineas.flatMap(c=>c.slice(1).flatMap((b,i)=>{const a=c[i],x=b[0]-a[0],z=b[1]-a[1];return [a[0],a[1],x,z,x*x+z*z,a[2]||0,b[2]||0]})));
 // Casillas de 6 m con los tramos que pueden ser el más cercano desde ellas: el resultado es el mismo y se mira diez veces menos
 const B=6,K=48,cajas=new Array(K*K),todos=Int32Array.from({length:T_.length/7},(_,i)=>i*7),dist=(i,x,z)=>{const px=x-T_[i],pz=z-T_[i+1],t=clamp((px*T_[i+2]+pz*T_[i+3])/T_[i+4]);return Math.hypot(px-T_[i+2]*t,pz-T_[i+3]*t)};
 const caja=(a,b)=>{const x=(a-K/2+.5)*B,z=(b-K/2+.5)*B,d=Array.from(todos,i=>dist(i,x,z)),m=Math.min(...d)+B*1.4143;return cajas[b*K+a]=todos.filter((_,i)=>d[i]<=m)};
 const f=(x,z)=>{
  const a=Math.floor(x/B)+K/2,b=Math.floor(z/B)+K/2,l=a<0||b<0||a>=K||b>=K?todos:cajas[b*K+a]||caja(a,b);
  let m=1e18,mx=0,mz=0,v=0;
  for(let q=0;q<l.length;q++){
   const i=l[q],px=x-T_[i],pz=z-T_[i+1],ux=T_[i+2],uz=T_[i+3];let t=(px*ux+pz*uz)/T_[i+4];t=t<0?0:t>1?1:t;
   const dx=px-ux*t,dz=pz-uz*t,d=dx*dx+dz*dz;if(d<m){m=d;mx=dx;mz=dz;v=T_[i+5]+(T_[i+6]-T_[i+5])*t}
  }
  f.punto=v;return Math.hypot(mx,mz)
 };
 f.punto=0;return f
}

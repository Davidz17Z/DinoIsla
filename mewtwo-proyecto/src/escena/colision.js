function wallHit(p,d){
 let dist=100,n=UP.clone();for(let k of ['x','z','y']){
  if(Math.abs(d[k])<1e-6)continue;
  let x=k==='y'?(d.y>0?6.75:.013):Math.sign(d[k])*8.68,v=(x-p[k])/d[k];
  if(v<dist){dist=Math.max(0,v);n=vec();n[k]=-Math.sign(d[k])}
 }
 return {dist,n,point:p.clone().addScaledVector(d,dist)}
}

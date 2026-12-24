// Cuánto se nota cada cosa según el poder de verdad de quien la hace (escala audiovisual). Una sola cuenta para todo: de 0 (lo más flojo) a 1 (lo más
// fuerte), y de ahí salen la luz, las partículas, el temblor, el sonido… por curvas que se cambian en datos/intensidad.json (o en el laboratorio).
//   INTENSIDAD.de(quién, físico, {crit, R}) → {p, luz, particulas, brio, tamaño, temblor, camara, sonido, tono, polvo, eco} · INTENSIDAD.neutra: como si nada
const INTENSIDAD=(()=>{
 const D=COMBATE.DATOS.intensidad,LISTA=Object.keys(D.curvas),lista=new Map();let clave='';
 // El nivel también se ve: entre dos de nivel 5 todo es más pequeño que entre dos de nivel 90
 function poder(l,fisico=false,{crit=false,R=1}={}){
  if(!l?.at)return D.medio;const b=PELEA.b,n=Math.pow((b?.nivelRef||50)/50,D.nivel),x=(fisico?l.at.fuerza*Math.pow(l.masa/40,D.masa):l.at.emision)*n*Math.pow(clamp(R/2,.15,1.5)*2,.2);
  return clamp(D.medio+D.pendiente*Math.log2(x)+(crit?D.critico:0))
 }
 function curvas(p){
  const c=JSON.stringify(D.curvas);if(c!==clave){clave=c;lista.clear()}const k=Math.round(p*24);let r=lista.get(k);if(r)return r;r={p:k/24};
  for(const q of LISTA){const [a,b,codo]=D.curvas[q];r[q]=a+(b-a)*Math.pow(r.p,codo)}if(mobile)for(const q in D.movil)r[q]*=D.movil[q];lista.set(k,r);return r
 }
 const de=(l,f,x)=>curvas(poder(l,f,x)),neutra=Object.fromEntries([['p',.5],...LISTA.map(q=>[q,q==='eco'?0:1])]);
 return {D,poder,curvas,de,neutra,ataque:o=>o.iv??=o.de?.at?de(o.autor||o.de,(o.fisico??o.mov?.fisico??0)>.5):neutra}
})();

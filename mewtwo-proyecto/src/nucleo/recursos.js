// Recursos incrustados (modelos y sonidos): van en base64 y, si así pesan menos, comprimidos con gzip.
// recurso(texto) devuelve los bytes originales. El compilador comprueba que cada recurso sale idéntico; el editor usa esta función.
function descomprimeGzip(u){
 const n=u.length,sale=new Uint8Array((u[n-4]|u[n-3]<<8|u[n-2]<<16|u[n-1]<<24)>>>0),marcas=u[3];
 let p=10,bits=0,hay=0,o=0;
 if(marcas&4)p+=2+(u[p]|u[p+1]<<8);
 if(marcas&8)while(u[p++]);
 if(marcas&16)while(u[p++]);
 if(marcas&2)p+=2;
 const lee=k=>{while(hay<k){bits|=u[p++]<<hay;hay+=8}const v=bits&(1<<k)-1;bits>>>=k;hay-=k;return v};
 // Tabla directa de un código de Huffman: los próximos bits dan símbolo<<4|longitud
 const tabla=largos=>{
  const cuantos=new Uint16Array(17),sigue=new Uint16Array(17);let max=0;
  for(const l of largos)if(l){cuantos[l]++;if(l>max)max=l}
  for(let i=1;i<=max;i++)sigue[i]=(sigue[i-1]+cuantos[i-1])<<1;
  const t=new Uint16Array(1<<max);
  for(let s=0;s<largos.length;s++){
   const l=largos[s];if(!l)continue;
   let k=sigue[l]++,r=0;for(let i=0;i<l;i++){r=r<<1|k&1;k>>=1}
   for(;r<t.length;r+=1<<l)t[r]=s<<4|l
  }
  return t
 };
 const simbolo=t=>{while(hay<15){bits|=u[p++]<<hay;hay+=8}const e=t[bits&t.length-1],l=e&15;bits>>>=l;hay-=l;return e>>4};
 for(let ultimo=0;!ultimo;){
  ultimo=lee(1);const tipo=lee(2);
  if(tipo===0){
   lee(hay&7);p-=hay>>3;bits=hay=0;
   const largo=u[p]|u[p+1]<<8;p+=4;sale.set(u.subarray(p,p+largo),o);p+=largo;o+=largo;continue
  }
  let letras,saltos;
  if(tipo===1){letras=tabla(Uint8Array.from({length:288},(_,i)=>i<144?8:i<256?9:i<280?7:8));saltos=tabla(new Uint8Array(32).fill(5))}
  else{
   const nl=lee(5)+257,ns=lee(5)+1,nc=lee(4)+4,previos=new Uint8Array(19),largos=new Uint8Array(nl+ns);
   for(let i=0;i<nc;i++)previos[[16,17,18,0,8,7,9,6,10,5,11,4,12,3,13,2,14,1,15][i]]=lee(3);
   const t=tabla(previos);
   for(let i=0;i<nl+ns;){
    const s=simbolo(t);
    if(s<16)largos[i++]=s;
    else{const v=s===16?largos[i-1]:0;let veces=s===16?3+lee(2):s===17?3+lee(3):11+lee(7);while(veces--)largos[i++]=v}
   }
   letras=tabla(largos.subarray(0,nl));saltos=tabla(largos.subarray(nl))
  }
  for(;;){
   const s=simbolo(letras);
   if(s<256){sale[o++]=s;continue}
   if(s===256)break;
   const i=s-257;let e=(i>>2)-1,largo=i<8?i+3:i===28?258:((4+(i&3))<<e)+3+lee(e);
   const j=simbolo(saltos);e=(j>>1)-1;
   let de=o-(j<2?j+1:((2+(j&1))<<e)+1+lee(e));
   while(largo--)sale[o++]=sale[de++]
  }
 }
 return sale
}
function recurso(texto){
 const s=atob(texto),u=new Uint8Array(s.length);
 for(let i=0;i<u.length;i++)u[i]=s.charCodeAt(i);
 return u[0]===31&&u[1]===139?descomprimeGzip(u):u
}

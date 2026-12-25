// Por dónde iba la historia cuando no se puede guardar la partida: a mitad de una escena, de una pelea de la historia o de una conversación larga. Si el
// juego se cierra o se vuelve a abrir ahí, «Continuar» sigue en ese plano y no desde el principio. Vale solo para la partida en la que se apuntó.
//   PUNTO.registra('caida',p=>…) cómo se retoma (p.n: el plano, y lo que se apuntara) · PUNTO.pon('caida',{…}) · PUNTO.quita() · PUNTO.hay · PUNTO.sigue()
const PUNTO=(()=>{
 const CLAVE='aventura-escena-'+MAPA.id,modos={};let ahora=null,dicho='';
 const escribe=()=>{try{localStorage.setItem(CLAVE,JSON.stringify(ahora))}catch{}};
 function pon(cual,x={}){ahora={id:partida.foto().id,cual,n:0,...x};dicho='';escribe()}
 function quita(){ahora=null;try{localStorage.removeItem(CLAVE)}catch{}}
 function lee(){try{const p=JSON.parse(localStorage.getItem(CLAVE));return p&&p.id===partida.foto().id&&modos[p.cual]?p:null}catch{return null}}
 cine.alPasar=n=>{if(ahora&&n>=0&&ahora.n!==n){if(ahora.id!==partida.foto().id){quita();return}ahora.n=n;escribe()}};
 // En una conversación, la frase por la que va
 const dibuja=santuario.actualiza;santuario.actualiza=dt=>{
  dibuja(dt);if(!ahora||!ahora.charla||!dialogo.con)return;const q=dialogo.punto,t=q[0]+'/'+q[1];if(t!==dicho){dicho=t;ahora.charla=q;escribe()}
 };
 return {registra:(cual,f)=>{modos[cual]=f},pon,quita,get hay(){return !!lee()},sigue(){const p=lee();return !!p&&modos[p.cual](p)!==false}}
})();

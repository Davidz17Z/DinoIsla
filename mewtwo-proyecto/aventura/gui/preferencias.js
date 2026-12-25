// Lo que cada jugador elige sobre la interfaz: tamaño de la letra, contraste, movimiento, cuánta información se ve al jugar, volumen de los sonidos de
// los menús y velocidad de los diálogos. Se guarda en el navegador y se aplica al momento.   GUI.cfg · GUI.pon('letra',1.15) · GUI.alCambiar(f)
const GUI=(()=>{
 const GUARDA='aventura-interfaz',BASE={letra:1,contraste:0,calma:0,destellos:1,hud:'normal',brujula:'si',guia:'si',objetivo:1,vol:1,texto:46,cifras:0,version:2};let cfg={...BASE};
 try{const c=JSON.parse(localStorage.getItem(GUARDA))||{};for(const k in BASE)if(typeof c[k]===typeof BASE[k])cfg[k]=c[k];if(!(c.version>=2)&&cfg.brujula==='mueve')cfg.brujula='si';cfg.version=2}catch{}
 const oyen=new Set(),quieto=matchMedia('(prefers-reduced-motion:reduce)');
 // En una pantalla alta (1080p o más) la letra crece un poco, para que no se quede pequeña
 const grande=()=>innerWidth>innerHeight?Math.min(1.24,Math.max(1,innerHeight/860)):1;
 function aplica(k){
  const b=document.body.classList;document.documentElement.style.setProperty('--k',(cfg.letra*grande()).toFixed(3));b.toggle('letra-grande',cfg.letra>1.05);b.toggle('contraste',!!cfg.contraste);b.toggle('calma',!!cfg.calma||quieto.matches);b.toggle('sin-destellos',!cfg.destellos);
  for(const h of ['poca','normal','toda'])b.toggle('hud-'+h,cfg.hud===h);for(const f of oyen)f(k)
 }
 const pon=(k,v)=>{cfg[k]=typeof BASE[k]==='number'?+v:v;try{localStorage.setItem(GUARDA,JSON.stringify(cfg))}catch{}aplica(k)};
 addEventListener('resize',()=>document.documentElement.style.setProperty('--k',(cfg.letra*grande()).toFixed(3)));quieto.addEventListener?.('change',()=>aplica('calma'));aplica();
 return {cfg,BASE,pon,alCambiar:f=>oyen.add(f),get calma(){return !!cfg.calma||quieto.matches}}
})();

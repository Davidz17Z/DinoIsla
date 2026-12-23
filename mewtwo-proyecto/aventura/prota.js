// El protagonista en la historia: cómo se llama en cada momento y qué se puede elegir. Va antes de partida.js, que lo guarda.
// - Nombre: empieza sin ninguno. Se lo pone el guion con «[nombre Lumo]» y «[sin nombre]», y se guarda con la partida.
// - Modo prueba (Menú → Ajustes): deja elegir a todos los personajes y saca a los que en el guion empiezan por «prueba-».
//   Apagado, solo se juega con el protagonista: Astraver no se enseña hasta que la historia lo diga ([recuerda evolucion]).
const prota=(()=>{
 const NOMBRE='nombre-prota',EVOLUCION='evolucion';let prueba=false;
 const esProta=id=>id==='astreo'||id==='astraver';
 // Cómo se llama quien sale en una partida guardada (o en la de ahora). '' si todavía no tiene nombre
 const llama=(id,forma,historia)=>id==='astreo'?String(historia?.[NOMBRE]??''):FICHA(id,forma).nombreForma||FICHA(id,forma).nombre;
 const permite=(id,historia,conPrueba=prueba)=>conPrueba||id==='astreo'||id==='astraver'&&!!historia?.[EVOLUCION];
 const api={
  NOMBRE,esProta,llama,permite,
  get nombre(){return llama(idJugador(),seleccion.forma,{[NOMBRE]:partida.recuerda(NOMBRE)})},
  get prueba(){return prueba},
  // Al abrir una partida: su modo, sin más cambios
  lee(d){if(typeof d.prueba==='boolean')prueba=d.prueba},
  ponPrueba(si){
   prueba=!!si;if(!permite(idJugador(),{[EVOLUCION]:partida.recuerda(EVOLUCION)}))eligePersonaje('astreo',null);
   mundo.alCambiar?.(fichaJugador());partida.guarda()
  },
  bautiza(n){partida.anota(NOMBRE,n||undefined)}
 };
 mundo.fijo=()=>!prueba;mundo.nombre=()=>api.nombre;
 return api
})();

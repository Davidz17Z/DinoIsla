// Ajustes → Interfaz: letra, contraste, movimiento, cuánta información se ve, diálogos. Todo se aplica al momento (gui/preferencias.js).
(()=>{
 const fila=(t,k,l)=>'<label>'+t+'<select data-gui="'+k+'">'+l.map(([v,n])=>'<option value="'+v+'"'+(String(GUI.cfg[k])===String(v)?' selected':'')+'>'+n+'</option>').join('')+'</select></label>',SN=[[1,'Sí'],[0,'No']];
 [...$('gfxBox').querySelectorAll('h3')].at(-1).insertAdjacentHTML('beforebegin','<h3>Interfaz</h3><div class="rows">'+
  fila('Tamaño de la letra','letra',[[.92,'Pequeña'],[1,'Normal'],[1.12,'Grande'],[1.25,'Muy grande']])+fila('Contraste alto','contraste',SN)+fila('Menos movimiento','calma',SN)+fila('Destellos','destellos',SN)+
  fila('Información al jugar','hud',[['poca','La mínima'],['normal','Normal'],['toda','Toda']])+fila('Rumbo (arriba)','brujula',[['si','Siempre'],['mueve','Al girar'],['no','Nunca']])+fila('Guía hasta la meta','guia',[['si','Siempre'],['perdido','Al perderme'],['no','Nunca']])+fila('Recordar la meta','objetivo',SN)+
  fila('Los diálogos se escriben','texto',[[28,'Despacio'],[46,'Normal'],[80,'Deprisa'],[9999,'De golpe']])+'</div>');
 for(const s of $('gfxBox').querySelectorAll('[data-gui]'))s.addEventListener('change',()=>GUI.pon(s.dataset.gui,s.value))
})();

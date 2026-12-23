// Diagnóstico: si algo falla, el juego avisa en vez de quedarse quieto, y junta los datos para saber qué pasó.
// Nada sale del dispositivo: el texto solo se copia con el botón «Copiar diagnóstico» del panel de gráficos.
const diagnostico={errores:[],fps:0,peor:Infinity,cortes:0};
try{diagnostico.cortes=+localStorage.getItem('mewtwoCortesGPU')||0}catch{}
function anotaCorteGPU(){diagnostico.cortes++;try{localStorage.setItem('mewtwoCortesGPU',diagnostico.cortes)}catch{}}
function anotaError(texto){
 texto=String(texto||'error desconocido').slice(0,300);
 if(/ResizeObserver loop/.test(texto)||diagnostico.errores.includes(texto)||diagnostico.errores.length>5)return;   // aviso inofensivo o repetido
 diagnostico.errores.push(texto);
 if($('fallo'))return;
 const caja=document.createElement('div'),aviso=document.createElement('p');caja.id='fallo';caja.setAttribute('role','alert');
 aviso.textContent='Algo falló en el juego: '+texto;caja.append(aviso);
 for(const [nombre,accion] of [['Reiniciar',()=>location.reload()],['Seguir',()=>caja.remove()]]){
  const b=document.createElement('button');b.textContent=nombre;b.onclick=accion;caja.append(b)
 }
 document.body.append(caja)
}
addEventListener('error',e=>{if(e.message)anotaError(e.message+(e.lineno?' (línea '+e.lineno+':'+e.colno+')':''))});
addEventListener('unhandledrejection',e=>anotaError(e.reason?.message||e.reason));
function textoDiagnostico(){
 const gl=renderer.getContext(),ext=gl.getExtension('WEBGL_debug_renderer_info'),e=rival.estado(),info=renderer.info;
 return ['Diagnóstico del juego · '+(mobile?'móvil':'PC'),
  'Navegador: '+navigator.userAgent,
  'Gráfica: '+(ext?gl.getParameter(ext.UNMASKED_RENDERER_WEBGL):'desconocida'),
  'Imagen: '+canvas.width+'×'+canvas.height+' (escala '+renderScale.toFixed(2)+', densidad '+devicePixelRatio+') · calidad '+gfx.preset,
  'FPS: '+Math.round(diagnostico.fps)+' · peor tramo: '+(diagnostico.peor<Infinity?Math.round(diagnostico.peor):'sin datos')+' · pantalla: '+Math.round(1/vsync)+' Hz · límite: '+(gfx.fps||'ninguno'),
  'Ajustes: sombras '+gfx.shadows+', antialiasing '+gfx.aa+', resolución '+gfx.res+' M, dinámica '+gfx.dyn+(mundo.informe?' · '+mundo.informe():''),
  'GPU: '+info.programs.length+' programas, '+info.memory.geometries+' mallas, '+info.memory.textures+' texturas',
  'Personaje: '+idJugador()+(seleccion.forma?' '+seleccion.forma:'')+' · rival: '+(e.activo?e.personaje+' ('+e.nivel+')':'ninguno'),
  'Cortes de la GPU: '+diagnostico.cortes,
  'Errores: '+(diagnostico.errores.join(' | ')||'ninguno')].join('\n')
}

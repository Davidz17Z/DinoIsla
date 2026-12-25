// Solo dentro de las apps (herramientas/app.mjs): la de Android (android/) y el programa de Windows (pc/). Ellas llaman a estas funciones, y aquí se
// usa lo que presta la de Android (AppAndroid). En los HTML sueltos esto no hace nada.
if(window.APP_AVENTURA)(()=>{
 const A=window.AppAndroid;
 // El botón «atrás» del teléfono: pausa, o un menú atrás. Devuelve false en la portada: ahí la app se aparta
 window.appAtras=()=>{const c=document.getElementById('partida');if(c&&!c.hidden&&!partida.activa)return false;ENTRADAS.manda('keydown','Escape');return true};
 // Al salir de la app: se guarda, se pausa y se calla
 window.appFuera=()=>{try{partida.guarda?.()}catch{}try{if(!paused)togglePause(true)}catch{}audio?.suspend().catch(()=>{});return true};
 // La pantalla ha vuelto a su velocidad máxima (lo avisa la app): se vuelve a buscar cuánto da el juego, sin esperar
 window.appPrisa=()=>{try{RENDIMIENTO.despierta()}catch{}};
 if(!A)return;   // en Windows, el botón de salir ya viene puesto en la página, y la pantalla completa (F11 o Alt+Intro) la lleva el programa
 // Copiar y guardar un archivo, por la app: el navegador de dentro no tiene carpeta de descargas
 const manda=document.execCommand.bind(document);document.execCommand=(q,...r)=>{const t=document.activeElement;if(q==='copy'&&t?.value){A.copia(t.value.slice(t.selectionStart,t.selectionEnd)||t.value);return true}return manda(q,...r)};
 window.APP_AVENTURA={guarda:(n,t)=>A.guarda(n,t)};
})();

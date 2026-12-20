// ---- mira del Pokémon (colores y dibujo en MIRA) ----
{const r=$('reticle');r.innerHTML=MIRA.dibujo;r.style.setProperty('--mira',MIRA.color);r.style.setProperty('--mira-brillo',MIRA.brillo);r.style.setProperty('--mira-on',MIRA.apuntando);r.setAttribute('aria-hidden','true')}
// ---- la patada y el coletazo ahora son parte del golpe: sus botones sobran ----
buttons[1].remove();buttons[2].remove();
if(!mobile){
 document.body.classList.add('pc');
 const notes=document.querySelectorAll('#overlay article>p');
 notes[0].textContent='La mira morada marca a dónde salen la Bola Sombra y el Psicorrayo: gira con el ratón y dispara. Mantén el clic derecho para apuntar con precisión. Mantén E y el rayo no se corta.';
 notes[1].textContent='Pulsa J seguido para encadenar puño, puño, gancho, patada y coletazo. Pulsa Espacio dos veces rápido para levitar sin mantenerlo. Con G abres los gráficos.';
}

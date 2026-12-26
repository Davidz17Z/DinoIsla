// Los créditos que se ven en Pausa → Créditos. Las licencias de algunos archivos obligan a enseñarlos: no los quites. El detalle está en
// aventura/recursos/CREDITOS.md. Una ficha con «credito» (el autor de su modelo) se añade sola.
const CREDITOS=[
 ['Sonidos del bosque y de las peleas','Viento, hojas, agua, lluvia, pasos, pájaros, fuego, piedra y golpes: del juego «0 A.D.» (cero A.D.), de Wildfire Games (www.wildfiregames.com), cortados y mezclados para esta aventura. Licencia Creative Commons Reconocimiento-CompartirIgual 3.0: creativecommons.org/licenses/by-sa/3.0'],
 ['Música','Compuesta para este juego. Suena con los instrumentos de MuseScore General, de S. Christian Collins, a partir de FluidR3, de Frank Wen (licencia MIT). Las de los combates finales son del autor del juego; una de ellas usa notas de trompeta de MTG (freesound.org/people/MTG/packs/20232), editadas y afinadas. Licencia Creative Commons Reconocimiento 3.0: creativecommons.org/licenses/by/3.0'],
 ['Letras','Almendra, de Ana Sanfelippo; Alegreya y Alegreya Sans, de Juan Pablo del Peral (Huerta Tipográfica). Licencia SIL Open Font 1.1.'],
 ['Gráficos en 3D','three.js, de sus autores (licencia MIT). Suelo, hojas y corteza, hechos con Blender para este juego.'],
 ...(l=>l.length?[['Modelos',l.join(' ')]]:[])(Object.values(DATOS.pokemon).map(f=>f.credito).filter(Boolean))
];

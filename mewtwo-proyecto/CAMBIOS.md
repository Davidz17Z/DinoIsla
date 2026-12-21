# Historial de cambios

Lo más nuevo arriba. Cada IA que trabaje en el proyecto añade aquí su entrada (ver `PARA-IA.md`).

## 2026-12-21 · Claude · Trabajo compartido entre IA
- `PARA-IA.md`: reglas comunes para Claude y Astra.
- `CAMBIOS.md`: este historial.
- `herramientas/paquete.mjs`: crea `dist/Proyecto-para-IA.zip` con todo lo necesario para trabajar.
- `herramientas/separar.mjs`: acepta un solo HTML (solo PC o solo móvil) y tolera saltos de línea de Windows.

## 2026-12-21 · Claude · Base de datos y editor
- `datos/`: fichas de Charmander y Mewtwo, `combate.json`, modelos y sonidos (antes estaban en `recursos/`).
- El juego lee los números y nombres de `DATOS` (`src/nucleo/datos.js`).
- `editor/` → `dist/Editor-Datos.html`:
  - edita los datos;
  - visor 3D, recolorear, descargar y reemplazar modelos;
  - guarda el juego.

## 2026-12-21 · Claude · Regigigas (fuera del proyecto)
- `otros/Regigigas-Movil.html`:
  - golpes contra objetivos pequeños;
  - golpes bajos;
  - buff de legendario como jugador y como rival.
- Es la versión que hizo Astra editando el HTML directamente. **Todavía no está integrada en `src/`.**

## Antes
- Rival con IA a elegir entre Charmander, Mewtwo clásico y Mewtwo blindado.
- Cámara al hombro.
- Mewtwo siempre levita.
- Controles táctiles que giran la cámara desde los botones.
- Voces, aura y cara de los dos personajes.
- Ver `LEEME.md` y `git log`.

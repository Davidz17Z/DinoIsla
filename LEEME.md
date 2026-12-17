# Dino Isla – proyecto Android

El juego completo está en `app/src/main/assets/index.html` (se ejecuta en un WebView, sin conexión a internet).

## Opción A: GitHub (sin instalar nada)
1. Crea un repositorio nuevo en GitHub y sube TODO el contenido de esta carpeta (incluida la carpeta oculta `.github`).
2. Ve a la pestaña **Actions**: el flujo "Compilar APK" arranca solo (o pulsa *Run workflow*).
3. Cuando termine (~3–5 min), abre la ejecución y descarga el artefacto **DinoIsla-apk** (un .zip con el .apk).
4. Pasa el .apk al móvil e instálalo (permite "instalar apps de origen desconocido").

## Opción B: Android Studio
Abrir la carpeta → Build → Build APK(s).

El APK va firmado con la clave de depuración, así que sirve para instalar directamente, no para la Play Store.

---

## Versión 3D en Unity (en desarrollo)

La carpeta `DinoIslaUnity/` contiene la nueva versión 3D (Unity 6 + URP) del juego.
Instrucciones de montaje en [`DinoIslaUnity/LEEME_UNITY.md`](DinoIslaUnity/LEEME_UNITY.md).
Su APK se compila en la nube con el flujo **"Compilar APK Unity 3D"** (necesita los secretos
`UNITY_USERNAME` y `UNITY_PASSWORD` de tu cuenta gratuita de Unity; ver sección 6 del LEEME_UNITY).
No afecta a la compilación del APK WebView de arriba.

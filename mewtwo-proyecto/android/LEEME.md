# La aventura como app de Android

Es una app distinta de DinoIsla. Lleva el juego dentro, no pide permisos y funciona sin internet.

    export ANDROID_HOME=…            # con «platforms;android-34» y «build-tools;34.0.0»
    node herramientas/app.mjs --numero 46      # → dist/Aventura.apk

- **El número** tiene que subir en cada versión: Android no deja instalar una más vieja encima de otra más nueva.
- **La firma** está en `privado/firma/` (`aventura.jks` y `firma.properties`), que no se sube a GitHub. Android solo actualiza una app si la nueva lleva
  la misma firma; con otra habría que desinstalar, y se perdería la partida. Sin esa carpeta se firma como app de prueba.
- **No se compila en GitHub**: allí falta lo que hay en `privado/`.
- **Los archivos del juego** (`app/src/main/assets/juego`) los fabrica `app.mjs` en cada compilación; no se tocan a mano.
- **El juego se dibuja con Android System WebView**, el motor de Chrome que trae el teléfono. `MainActivity.java` le da los archivos con una dirección
  inventada (`https://appassets.androidplatform.net`) que no sale a internet: así guarda la partida como en una página normal.
- **Cambiar de nombre**: `res/values/textos.xml`. El identificador (`com.aventura.juego`) no se cambia: para Android sería otra app.

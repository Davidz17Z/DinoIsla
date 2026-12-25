# La aventura como programa de Windows

Un solo archivo, `Aventura.exe`, con el juego dentro. Funciona sin internet y sin instalar nada en Windows 10 y 11.

    node herramientas/app.mjs --pc --numero 47      # → dist/Aventura.exe (hace falta el SDK 8 de .NET; también se compila desde Linux)

- **Dibuja con WebView2**, el motor de Edge que Windows ya trae. Si a un PC le falta, el programa lo dice y ofrece abrir la página de Microsoft.
- **La partida** está en `%LOCALAPPDATA%\Aventura-juego`: cambiar el `.exe` por otro más nuevo no la toca.
- **F11 o Alt+Intro** cambian entre pantalla completa y ventana, y se recuerda.
- **No está firmado** (un certificado cuesta dinero): la primera vez Windows avisa, y hay que pulsar «Más información» y «Ejecutar de todas formas».
- **`pc/juego`** lo fabrica `app.mjs` en cada compilación. El que se compila en GitHub es solo para probar: le falta lo que hay en `privado/`.

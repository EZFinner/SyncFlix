# SyncFlix

Extensión experimental de Chrome y Edge para ver el mismo episodio de Netflix entre dos personas. Cada una necesita acceso al título en su navegador. El anfitrión elige control compartido o exclusivo. El audio, los subtítulos y la calidad se eligen por separado.

## Instalación

1. [Descarga la beta](https://github.com/EZFinner/SyncFlix/releases/tag/v0.1.0) desde **Assets → Source code (zip)** o elige **Code → Download ZIP** en GitHub. Extrae el ZIP y conserva la carpeta.
2. Abre `chrome://extensions` o `edge://extensions`. Activa **Modo de desarrollador** y selecciona **Cargar descomprimida**.
3. Selecciona la carpeta **extension** que contiene `manifest.json`. Fija SyncFlix en la barra de extensiones y recarga Netflix. Ambos deben instalarla.

## Primera sesión

1. Abran exactamente el mismo episodio en www.netflix.com, reproduzcan unos segundos y pausen. Usen velocidad 1×.
2. Desde la pestaña del video, abre SyncFlix, elige quién controla la reproducción y pulsa **Crear sala**.
3. Envía el código de 32 caracteres por un medio privado. La otra persona debe abrir SyncFlix en su video, pegarlo y pulsar **Unirme**.
4. Mantengan abiertas las dos ventanas de SyncFlix. Pueden minimizarlas. Cuando aparezca **En línea**, reproduzcan, pausen o salten desde Netflix. El anfitrión envía la posición cada dos segundos para corregir desfases.
5. Para terminar, ambos deben salir de la sala. Crea un código nuevo para la próxima sesión.

## Límites de esta beta

- Sin validar aún con Netflix real ni entre redes distintas. Prueba primero con un episodio sin anuncios. Si el navegador bloquea el inicio, pulsa reproducir manualmente.
- El salto usa una función interna de Netflix si está disponible y como alternativa el elemento de video. Los cambios del sitio, los anuncios, el buffering o varios reproductores pueden causar desfases. Tras cambiar de episodio comprueben que ambos estén en el mismo título.
- El programa intenta reconectar mientras las ventanas sigan abiertas. Si no conecta, vuelve a crear la sala. Algunas redes bloquean WebRTC o requieren TURN. Esta versión no incluye TURN.
- Solo escritorio. Sin chat, cuentas de SyncFlix, transmisión de pantalla ni acceso a las aplicaciones de TV. Proyecto independiente de Netflix.

## Datos y arquitectura

JavaScript nativo y Manifest V3, sin dependencias de ejecución ni compilación. El código aleatorio de sala se usa como clave AES-GCM para cifrar las ofertas y respuestas de WebRTC. La señalización viaja por ntfy.sh con caché y Firebase desactivados en la solicitud. El servicio puede observar IP, tiempos, tamaño y el identificador derivado de sala. Se usa STUN de Google para buscar una ruta directa. Ambos servicios externos pueden aplicar límites o dejar de funcionar.

La otra persona puede conocer tu IP y el identificador del episodio. Comparte el código solo con alguien de confianza. Quien lo tenga puede intentar unirse. La extensión intercambia posición, pausa, estado de carga, modo de control y latencia por un canal de datos WebRTC. No solicita cámara, micrófono ni cookies. No almacena la sala en disco ni incluye analítica propia.

## Pruebas

Con Node.js 22 o posterior ejecuta `node --test tests/core.test.js`. Para probar WebRTC sin Netflix, sirve la raíz del proyecto con `python -m http.server 8274 --bind 127.0.0.1` y abre http://127.0.0.1:8274/tests/rtc.html. Pulsa **Abrir invitado** y comprueba que se indique PASS en ambas pestañas. Esta prueba sustituye ntfy por BroadcastChannel y simula el estado del reproductor.

Para validar en campo usa dos equipos y redes distintas. Comprueba conexión, pausa en ambos sentidos, salto de 30 segundos, corrección de desfase, modo exclusivo, reconexión y rechazo de un episodio diferente.

Licencia MIT.

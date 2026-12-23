# SyncFlix 1.0.0

Extensión independiente para ver Netflix entre dos personas en Chrome y Edge de escritorio. Cada persona usa su propio acceso a Netflix y puede elegir audio y subtítulos. La sala sincroniza el título y la reproducción, sin compartir pantalla.

## Instalación o actualización

1. Descarga [SyncFlix-v1.0.0.zip](https://github.com/EZFinner/SyncFlix/releases/download/v1.0.0/SyncFlix-v1.0.0.zip) y descomprímelo en una ubicación permanente.
2. Entra en `chrome://extensions` o `edge://extensions` y activa el **Modo de desarrollador**. Si usabas la beta, desactívala antes de cargar la nueva carpeta.
3. Selecciona **Cargar descomprimida** y elige la carpeta **extension** que contiene `manifest.json`. Verifica que aparezca 1.0.0. Ambos deben actualizar y recargar Netflix.
4. Abre [Netflix](https://www.netflix.com/browse), elige un perfil y abre la extensión desde esa pestaña.

## Ver juntos

**Anfitrión** — Crea la sala desde el catálogo o desde una película. Elige si ambos pueden controlar la reproducción. Copia el código completo con el botón y envíalo en privado. Si todavía no tenías película, elige una en esa misma pestaña.

**Invitado** — Pega el código desde el catálogo y pulsa **Unirme y abrir la película**. Cuando el anfitrión tenga el video listo, se abrirá en tu pestaña y se ajustará a su posición. Si cambia de título, lo seguirás. Solo el anfitrión selecciona el título, incluso con control compartido.

Mantengan las ventanas de SyncFlix abiertas. Pueden minimizarlas. Para salir, cierren la ventana de la extensión. El código SF1 incluye una comprobación de copia. Un código válido de otra sala no puede detectarse antes de conectar. No lo publiques.

## Me siento con suerte

Selecciona un género y pulsa **Me siento con suerte** antes de crear la sala o como anfitrión. La extensión abre la categoría en tu pestaña, espera a que carguen las tarjetas, elimina duplicados y elige un título aleatorio. Puedes repetir el sorteo. Evita repetir mientras queden opciones nuevas entre los títulos cargados.

Los ocho géneros son acción y aventura, comedia, ciencia ficción y fantasía, drama, romance, suspenso, terror e infantiles y familiares. La selección depende de lo que Netflix muestre al perfil en ese momento. No recorre todo el catálogo ni verifica el catálogo de la otra persona. Las recomendaciones pueden incluir otros formatos.

## Solución de problemas

- Si el título no abre, comprueba que ambos tengan acceso según país, perfil y plan. Después de 18 segundos aparecerá la opción de reintentar. El anfitrión también puede elegir otra película.
- Si el navegador bloquea la reproducción, pulsa reproducir una vez en Netflix. Se recomienda velocidad 1× y contenido sin anuncios. El cambio de posición depende del reproductor de Netflix y puede variar con cambios del sitio.
- Si no conecta, comprueba el código y las ventanas. La extensión reintenta la conexión. Algunas redes requieren TURN, que esta versión no incluye.
- Si el sorteo no encuentra títulos, revisa que estés dentro de tu perfil, recarga Netflix y prueba otra categoría. El reconocimiento depende de las tarjetas que Netflix cargue en la página.

## Datos y arquitectura

JavaScript nativo y Manifest V3, sin dependencias de ejecución ni compilación. El código aleatorio de sala se usa como clave AES-GCM para cifrar las ofertas y respuestas de WebRTC. La señalización viaja por ntfy.sh con caché y Firebase desactivados en la solicitud. El servicio puede observar IP, tiempos, tamaño y el identificador derivado de sala. Se usa STUN de Google para buscar una ruta directa. Ambos servicios externos pueden aplicar límites o dejar de funcionar.

La otra persona puede conocer tu IP y el identificador del episodio. Comparte el código solo con alguien de confianza. Quien lo tenga puede intentar unirse. La extensión intercambia posición, pausa, estado de carga, modo de control y latencia por un canal de datos WebRTC. No solicita cámara, micrófono ni cookies. No almacena la sala en disco ni incluye analítica propia.

## Pruebas

Con Node.js 22 o posterior ejecuta `node --test`. Para probar WebRTC sin Netflix, sirve la raíz del proyecto con `python -m http.server 8274 --bind 127.0.0.1` y abre http://127.0.0.1:8274/tests/rtc.html. Pulsa **Abrir invitado** y comprueba que se indique PASS en ambas pestañas. Esta prueba sustituye ntfy por BroadcastChannel y simula el estado del reproductor.

Para validar en campo usa dos equipos y redes distintas. Comprueba conexión, pausa en ambos sentidos, salto de 30 segundos, corrección de desfase, modo exclusivo, reconexión y cambio automático de título. Prueba también un código mal copiado y el sorteo con ambos perfiles.

Licencia MIT.

Las pruebas automatizadas usan clientes simulados. Las funciones nuevas no han sido verificadas en sesiones reales de Netflix.

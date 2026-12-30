# Cuerdas en el aire

Arpa invisible en el navegador, como en el reel original: las cuerdas
las creas tú y quedan **fijas en la pantalla, donde las pongas**; luego
las tocas atravesándolas con los dedos. No siguen a las manos ni
aparecen solas.

Todo es gratuito y sin claves: HTML/CSS/JS en un solo `index.html`, sin
build (más `lame.min.js`, el codificador MP3, y
`estudio-diffsinger.js`, el modo estudio opcional, como archivos
aparte que solo se cargan cuando se usan). El seguimiento de manos es MediaPipe HandLandmarker (Tasks Vision)
desde el CDN público de jsdelivr, con el modelo oficial de Google. El
vídeo se procesa en tu dispositivo y no sale de él.

## Cómo se toca

1. Pulsa **«Activar cámara y tocar»** y da permiso de cámara, o
   **«Tocar sin cámara»** para dibujar las cuerdas con el dedo o el
   ratón sobre el fondo aurora (escenas, melodía y MP3 funcionan
   igual, sin pedir ningún permiso).
2. **Elige instrumento (y tipo de acorde si quieres)** en el panel de
   controles. La nota **no se preselecciona**: en modo Manos se mide
   con los pulgares (ver paso 3); el selector de nota del panel es
   opcional y solo manda si eliges una concreta:
   en el móvil es una hoja inferior plegable de cristal oscuro
   (cerrada solo se ve Manos/Manual, el resumen de instrumento y
   nota/acorde, y ▴ para desplegar) y en PC un panel lateral derecho
   con todo visible, dejando el resto de la pantalla al escenario.
   Sin terminal ni fps a la vista: el diagnóstico técnico está oculto
   tras el botón discreto «Diagnóstico» del final del panel:
   - *Nota*: **Medir (pulgares)** por defecto en Manos; opcionalmente
     una nota concreta de **todas las cromáticas de Do3 a Si5**
     —teclado de 12 teclas con sostenidos y selector de octava 3/4/5—.
     En Manual, **Auto** por longitud (larga grave Do3, corta aguda
     Si5) o nota concreta.
   - *Acorde*: raíz medida con los pulgares (**Medir raíz**) o
     cromática concreta, y tipo:
     mayor, menor, disminuido, aumentado, sus2, sus4, 6, m6, 7, maj7,
     m7, m7♭5, dim7, 9 y add9. Al elegirlo suena una prueba arpegiada.
   - Instrumento: **49 sintetizados** con filtro por familia (Todos,
     Cuerda, Viento, Tecla, Percusión, Batería, Voces, Electrónico) y
     buscador, en rejilla de iconos con color propio (al elegirlo
     suena una prueba): cuerda —guitarra, eléctrica, ukelele, arpa,
     banjo, mandolina, sitar, violín, viola, chelo, contrabajo y
     bajo—; viento —flauta, oboe, clarinete, fagot, saxofón,
     trompeta, trompa, tuba y armónica—; tecla —piano, órgano y
     acordeón—; percusión —marimba, xilófono, vibráfono, kalimba,
     campana y caja de música—; **batería típica —bombo, caja,
     hi-hat cerrado y abierto, tom grave y agudo, crash, ride,
     palmas y cencerro—**; **coros con voz —coro mixto «aah», coro
     femenino, coro masculino, coro «ooh» etéreo, voz solista, coro
     gospel y voces infantiles—**; electrónicos —piano eléctrico y
     sintetizador—. Los coros se sintetizan por **formantes** de
     vocal (banco de resonadores F1–F4 con polaridad alterna sobre
     fuente glotal con cierre brusco, pre-énfasis y aspiración; no
     armónicos estáticos de órgano) con un conjunto de voces
     desafinadas, vibrato tardío, respiración y ataque lento; cada uno canta en su **rango
     cómodo** y si la nota de la cuerda es extrema se transpone por
     octavas (misma clase de nota) y la etiqueta muestra la nota
     realmente cantada. En las piezas de batería la nota de la cuerda
     **modula el tono** (Do4 es el tono natural: cuerda más grave,
     pieza más grave; más aguda, más aguda) sin que pierda su
     identidad. Cada cuerda guarda su nota y su instrumento y los
     muestra en una etiqueta en un extremo.
3. **Créala con manos o manual** (selector Manos/Manual):
   - *Manos (medir con pulgares)*: junta las puntas de los dos
     pulgares hasta tocarse y sepáralos con los demás dedos recogidos:
     la nota cambia **en vivo** con el largo (larga grave, corta
     aguda, cromática Do3…Si5), se ve en grande junto a la cuerda y
     suena un tick suave cada vez que cruza a otra nota. Cuando oigas
     la que quieres, **abre las manos**: la cuerda queda **anclada
     fija** entre los pulgares con esa nota (en acorde, esa es la
     raíz medida). Respaldo: quedarte quieto 1,2 s también la fija.
     Si las manos se pierden a mitad, la provisional se conserva unos
     segundos con aviso en vez de soltarse en silencio.
   - *Manual*: arrastra el dedo (o el ratón) sobre la pantalla para
     dibujarla y suelta: queda fija donde la dibujaste. En Auto la
     nota también se muestra en vivo según el largo del arrastre.
   Un acorde crea un **grupo de cuerdas paralelas** (la fundamental
   donde la dibujas, las demás desplazadas unos píxeles) con etiqueta
   del acorde, para tocarlas una a una o rasguearlas barriendo.
   Repite sin límite práctico (**64** cuerdas), en cualquier posición
   y orientación.
4. **Tócalas cruzándolas** con cualquier dedo de cualquier mano,
   como en el vídeo; en manual, arrastrando el dedo en pantalla a
   través de ellas. Regla estricta: **un cruce = un sonido**. Solo
   suena cuando un dedo pasa de un lado de la cuerda al otro dentro
   de su tramo (de canto también cuenta, aunque la yema pase fuera;
   el barrido interpolado entre frames no pierde cruces rápidos).
   Rozarla, quedarte encima u oscilar sobre la línea **no** repite la
   nota: tras sonar, basta retirar ese dedo un poco (unos 22 px) y
   volver a cruzarla para que suene otra vez, y un rasgueo con
   varios dedos suena una vez por cuerda. La cuerda se ilumina al
   acercarse un dedo (aviso sin sonido), con destello y el nombre de
   la nota al sonar. Cuanto más rápido el cruce, más fuerte suena,
   con el instrumento de cada cuerda. Las ancladas **no se borran solas**
   (ya no hay borrado por permanencia) y persisten aunque las manos
   salgan de cuadro.
5. **Seleccionar una cuerda**: toca **uno de sus extremos** en
   pantalla (dedo o ratón, en Manos y en Manual; radio generoso) y
   queda resaltada con anillos en las clavijas y una mini-barra de
   acciones: **✥ Mover** (arrastra sobre la pantalla para moverla
   entera), **🗑 Eliminar esta cuerda** (solo esa, sin borrar la
   escena ni el resto de su grupo de acorde) y **✕** cerrar la
   selección. También puedes arrastrar directamente un extremo para
   cambiar su posición, longitud u orientación (conserva nota e
   instrumento), o arrastrar el cuerpo de la seleccionada para
   moverla entera. Tocar fuera deselecciona. **«Deshacer»** revierte
   lo último hecho —crear, mover, eliminar una o borrar todas— y
   **«Borrar»** las retira todas.
6. **Escenas guardadas**: con cuerdas creadas, botón 💾 de la barra
   superior o sección «Escenas guardadas» del panel (hoja plegable en
   móvil, lateral en PC). Escribe un nombre —o deja el «Escena 1»,
   «Escena 2»… por defecto— y pulsa **Guardar**. La lista muestra
   nombre, nº de cuerdas y fecha, y permite **Cargar** (sustituye las
   cuerdas actuales, con confirmación), **renombrar** (✎), **exportar**
   (⬇) y **borrar** (🗑). Las posiciones se guardan relativas a la
   pantalla (0–1), así una escena creada en el móvil se adapta al PC y
   a la rotación, conservando nota, instrumento y grupos de acorde.
   Se guardan en el **localStorage de este dispositivo**, sin cuentas;
   para pasar una escena entre móvil y PC, expórtala como archivo
   **JSON** e impórtala en el otro con «Importar escena (JSON)»
   (al importar se guarda en la lista y se ofrece cargarla).
7. **Melodía de la escena** 🎵: con cuerdas creadas, botón 🎵 de la
   barra superior o «Crear melodía (15 s)» en el panel. Primero
   pregunta **estilo o sentimiento**: 😊 Alegre (saltarina, registro
   agudo), 😢 Triste (lenta, notas largas y descendentes, balada),
   ⚔️ Épico (acordes en bloque, crescendo, toms y crash),
   🌙 Tranquilo (muy suave y espaciosa), 🕵️ Misterioso (huecos,
   registro grave y golpes sueltos), 💖 Romántico (tresillos y
   arpegios dulces), ⚡ Enérgico (rápida, sincopada, hi-hat en
   semicorcheas), 🎷 Jazz (swing, bajo caminando y ride) o
   **🎲 Aleatorio** (elige uno y el reproductor dice cuál tocó);
   también se puede **cancelar** sin componer nada. Cada estilo
   cambia de verdad tempo, ritmo, registro, dinámica, bajo,
   arpegios y patrón de batería, componiendo unos **15 segundos
   solo con las notas e instrumentos de las cuerdas de la escena**
   (frases pregunta/respuesta y resolución final; con 1–2 cuerdas,
   ritmo y octavas de la misma nota). Si hay cuerdas de
   **batería**, no tocan la melodía: hacen de **sección rítmica**
   con el patrón del estilo (rock en alegre, balada suave en
   triste/tranquilo, swing con ride en jazz, toms y crash en
   épico…; solo suenan las piezas que haya). Si **solo hay
   batería**, sale un ritmo de 15 segundos con la estructura del
   estilo. Si hay cuerdas de **coro**, cantan **armonías vocales
   sostenidas y ligadas con respiraciones** entre frases (con
   varias voces forman el acorde y rotan las notas), destacando en
   tranquilo, romántico y épico; si **solo hay coros**, llevan la
   melodía sostenida con el resto de voces en armonía. Suena al crearla iluminando la cuerda de cada nota y el
   reproductor muestra el estilo elegido; tiene **play/pausa**,
   **parar**, barra de progreso con tiempos (tocable para saltar),
   **🎲 Otra melodía** para volver a elegir estilo y componer otra,
   **✕** para cerrar la ventana y descartar la melodía (para el
   audio; no es pausa) y **⬇ Descargar MP3**: renderiza offline con los mismos
   instrumentos y codifica un **MP3 real a 160 kbps** en el propio
   navegador (archivo `cuerdas-melodia-AAAAMMDD-HHMMSS.mp3`).

8. **Texto cantado solo con DiffSinger** 🎙️: en la sección
   **Texto cantado** del panel escribes una frase (hasta 240
   caracteres) y pulsas **Crear melodía** eligiendo estilo. La única
   voz que canta el texto es **DiffSinger** (CHiAKi, modo estudio):
   no hay voces del dispositivo ni voz sintetizada para la letra.
   Si la voz está **descargada en este dispositivo**, la melodía se
   genera ya con la voz cantando tu texto integrada —progreso
   «Componiendo → Cantando con DiffSinger → listo» en el
   reproductor, mezcla en el play y **MP3 con la voz**
   (`cuerdas-diffsinger-chiaki-AAAAMMDD-HHMMSS.mp3`). Si hay texto
   pero la voz **no está descargada**, avisa y ofrece ir a
   descargarla (unos 450 MB, mejor con Wi-Fi) o generar la melodía
   **sin voz** (el MP3 también iría sin voz, etiquetado en claro).
   Sin texto, melodía como siempre. El texto se guarda con la
   escena; escenas antiguas con una voz guardada cargan igual y esa
   voz se ignora. Los coros de la familia Voces siguen como
   instrumentos de armonías sostenidas, no cantan la letra.

9. **Modo estudio · Voz cantante DiffSinger** (opcional): en su
   sección del panel puedes descargar la voz cantante real
   **CHiAKi (DiffSinger) v1.8.3**, que canta tu texto afinado nota a
   nota en este dispositivo y sin enviar el texto a ningún servidor.
   Ojo al peso: es una **descarga única de unos 450 MB** (mejor con
   Wi-Fi y espacio libre), que queda guardada **en este
   dispositivo** (OPFS, no en la caché del service worker) hasta que
   pulses **«Borrar voz»**. Si no la descargas, la app funciona como
   siempre y las melodías con texto te ofrecerán descargarla o ir
   sin voz. Con la voz descargada, el flujo principal es **Crear
   melodía** con texto en el cuadro (arriba); el botón **«Cantar con
   DiffSinger»** de la sección queda como atajo sobre la melodía
   actual o una compuesta con tus cuerdas. Elige calidad
   (**Rápido / Equilibrado / Calidad**: 5, 10 o 20 pasos de
   difusión por etapa; más calidad, más espera). La línea vocal sale
   de la melodía, transpuesta a un rango cómodo (Do4–Do5) y adaptada
   a las sílabas. Generar puede tardar —en el móvil, incluso varios
   minutos, y más sin WebGPU—; al terminar oyes la **mezcla** de la
   voz con el acompañamiento suave de la escena y puedes bajarla en
   MP3 a 160 kbps. Crédito: **Vocal: CHiAKi (DiffSinger) · v1.8.3**;
   términos en https://chiaki.ch/en/character/chiaki#chiaki-terms
   (uso comercial permitido con crédito y versión; no se puede
   redistribuir el voicebank suelto ni cobrar solo por él). Límites
   honestos: necesita un navegador con OPFS (o la caché del propio
   módulo como respaldo, nunca la del service worker) y
   descompresión en el navegador (Chrome/Edge actualizados; si falta
   algo, la sección lo dice y no descarga nada), la voz extraída
   ocupa unos 515 MB por dispositivo y la generación en el móvil
   puede ser lenta o quedarse sin memoria con textos largos en
   Calidad (prueba Rápido o el PC).

Si no oyes nada, usa el botón **«🔊 Probar sonido»** de la pantalla
inicial: toca un arpegio sin cámara y te dice si el audio está activo
(revisa volumen multimedia y modo silencio).

Detalles: el toque de pulgares se mide como distancia normalizada por
el tamaño de la mano y los pulgares se suavizan (EMA) para que el
temblor no haga saltar la nota entre semitonos. La apertura se detecta
por la rectitud media de índice a meñique con histéresis: hay que
haber recogido los dedos midiendo para armar el gesto y abrir del todo
para anclar; abrir con la cuerda aún corta desarma. Longitud mínima
para anclar: 12 % de la diagonal. La nota medida sale de la longitud,
cromática en escala logarítmica de Do3 a Si5, y se fija al abrir; si
eliges una nota concreta en el panel, esa manda sea cual sea la
longitud (al volver a Manos se regresa a Medir). En acorde, la raíz se
mide igual. Si una nota del acorde pasaría de Si5, baja una octava
para seguir en el rango. Mientras creas una cuerda no se pulsan las
demás (separar los pulgares cruzaría cuerdas sin querer) y tras
anclarla hay un breve enfriamiento para que alejar las
manos no la dispare. El cruce acepta pasar cerca cambiando de lado,
sin exigir intersección exacta; enfriamiento de 140 ms por cuerda.
Funciona mejor con buena luz, fondo despejado y las manos a unos
40–70 cm de la cámara.

## Instalar en Android (PWA)

Es una PWA instalable, sin tienda ni coste:

1. Abre https://cuerdas-aire.vercel.app en **Chrome** en tu Android.
2. Menú **⋮** → **«Instalar aplicación»** (o «Añadir a pantalla de
   inicio»).
3. Queda un icono «Cuerdas» en tu pantalla de inicio y se abre a
   pantalla completa, como una app.

La primera vez que la abras instalada te pedirá permiso de cámara,
igual que en el navegador.

Sin conexión: el service worker guarda la app y, tras el primer uso
con red (cuando MediaPipe y su modelo se descargan del CDN), también
esos archivos, así que después puede arrancar y tocar sin red. La
primera apertura sí necesita conexión para descargar MediaPipe. La
voz del modo estudio, si la descargas, vive en OPFS en el
dispositivo (el service worker no cachea ni el zip ni los modelos),
así que también canta sin red.

## Cómo funciona por dentro

- **Vídeo**: `getUserMedia` (cámara frontal, 1280×720 ideal), espejado
  con CSS y `object-fit: cover`; el canvas superpuesto replica el recorte
  de `cover` y el espejo al mapear los landmarks.
- **Manos**: MediaPipe HandLandmarker vía CDN (GPU con caída a CPU),
  2 manos, 21 puntos por mano. Esqueleto rojo/rosa, puntos verdes,
  yemas destacadas. Las manos se ordenan por posición visual para
  emparejar las yemas de forma estable.
- **Crear**: con manos, máquina de estados (espera → midiendo →
  anclada al abrir) sobre la distancia normalizada entre pulgares, la
  nota en vivo por longitud y la extensión de los dedos con
  histéresis (quietud de 1,2 s como respaldo), con gracia de 3,5 s si
  las manos se pierden creando; en
  manual, arrastre con Pointer Events (`touch-action:none`). La cuerda
  anclada guarda extremos, nota e instrumento y ya no depende de las
  manos; solo se retira con Deshacer o Borrar.
- **Pulsación**: solo un cruce real de un dedo (de un lado de la
  línea de la cuerda al otro dentro del tramo, con pequeña extensión
  en los extremos), evaluado con el barrido interpolado de los huesos
  de los dedos entre frames. Un cruce = un sonido: estado por dedo y
  cuerda desarmado tras sonar hasta retirar la yema unos 18-24 px
  (rearme corto adaptativo al tamaño de la mano; de canto manda el
  hueso), bloqueo breve por mano que se rearma al retirar el dedo que
  sonó y ventana de 140 ms por cuerda. La banda de
  proximidad solo ilumina, no suena. Volumen según la velocidad de
  cruce; la cuerda vibra visualmente ~0,6 s.
- **Audio**: todo sintetizado, con buffers generados bajo demanda y
  cacheados por instrumento+nota (no se pre-renderizan las 36×32):
  guitarra/eléctrica (con saturación)/ukelele/arpa/bajo/banjo/
  mandolina (curso doble con trémolo)/sitar (zumbido jawari) con
  Karplus-Strong de distinto carácter, piano eléctrico y campana FM,
  y el resto aditivos con envolventes, vibrato, soplo, desafinación
  de lengüetas (acordeón) y trémolo de motor (vibráfono);
  reverb por convolución con impulso generado. Sin archivos.
- **Escenas**: serialización pura en la lógica (`serializarEscena` /
  `validarEscena` / `deserializarEscena` con posiciones relativas y
  remapeo de grupos de acorde al cargar), persistencia en
  `localStorage` (`cuerdas-escenas-v1`) y exportar/importar JSON con
  validación de notas, instrumentos y coordenadas.
- **Selección** (v19): funciones puras `extremoEnPunto` (radio
  36 px), `eliminarCuerda` (solo una, el grupo queda),
  `moverExtremoCuerda` y `moverCuerdaEntera` (con recorte al
  escenario y longitud mínima) en la lógica; mini-barra flotante de
  cristal sobre la cuerda con Mover/Eliminar esta cuerda/✕, anillos
  en las clavijas y un historial de Deshacer unificado
  (crear/mover/eliminar una/borrar todas en orden; al cargar una
  escena se vacía y Deshacer quita la última o el grupo, como
  siempre). El toque en pantalla selecciona/mueve y el cruce con la
  mano en el aire sigue pulsando; mientras se arrastra una selección
  no se crea ni se pulsa.
- **Melodía** (v18, ✕ cerrar/descartar en v19): generador puro
  `generarMelodia(cuerdas, semilla)`
  en la lógica (6 compases a 96, 7 a 112 u 8 a 128 bpm = 15 s;
  motivo con variación, bajo, arpegios de grupo de acorde, cierre en
  la fundamental; 1–2 cuerdas con octavas de la misma clase).
  Reproducción programada en el AudioContext con pausa/reanudación
  por desplazamiento y la cuerda sonando iluminada; descarga con
  `OfflineAudioContext` (misma reverb) + codificador MP3
  [lamejs](https://github.com/zhuker/lamejs) 1.2.1 (LGPL-3.0, basado
  en LAME, lame.sourceforge.net) enlazado como archivo aparte
  `lame.min.js`, cargado solo al descargar y cacheado por el service
  worker para que la PWA también descargue sin red.
- **Texto solo DiffSinger** (v26): fuera las voces del dispositivo
  y la voz de letra por formantes; Crear melodía con texto comprueba
  si la voz DiffSinger está descargada y, si lo está, genera la
  mezcla cantada en el reproductor principal y en su MP3; si no,
  avisa y ofrece descargar el modo estudio o generar sin voz. Los
  coros quedan como instrumentos.
- **Modo estudio DiffSinger** (v25): sección plegada en el panel;
  `estudio-diffsinger.js` solo se carga al abrirla o al crear una
  melodía con texto (sin texto ni abrirla no se carga ni ese módulo
  ni onnxruntime) y expone
  `window.EstudioDiffSinger` (`estado` / `descargar` / `borrar` /
  `generar`). La descarga de la voz (~450 MB) es explícita, con
  progreso en MB y fase, cancelable si la API acepta señal, y vive
  en OPFS; el service worker (v26) solo cachea el módulo en el
  shell y nunca el zip ni los modelos `.onnx`. La línea vocal se
  extrae monofónica de la melodía actual (línea melódica),
  de una melodía compuesta con las cuerdas o de una frase por
  defecto de ~15 s, transpuesta a Do4–Do5 y adaptada al nº de
  sílabas; la mezcla (voz + acompañamiento atenuado)
  se renderiza con `OfflineAudioContext` reutilizando
  `programarEvento` y se descarga en MP3 con lamejs, con el nombre
  `cuerdas-diffsinger-chiaki-…`. Crédito visible en la sección:
  «Vocal: CHiAKi (DiffSinger) · v1.8.3» con enlace a sus términos.
- **Interfaz** (v16, rediseño completo): fondo oscuro con auroras y
  viñeta cinematográfica sobre el vídeo, paneles de cristal esmerilado,
  acento de color por instrumento, cuerdas con glow y clavijas,
  etiquetas en pastilla y pantalla inicial con los 3 pasos. Móvil con
  barra superior mínima y hoja inferior plegable (rejilla de
  instrumentos 4 columnas con scroll interno, filtros por familia y
  buscador, objetivos táctiles ≥40 px);
  PC (≥900 px) con panel lateral derecho de 332 px y el escenario con
  el resto del ancho. **Sin terminal visible**: fps, motor, manos y
  eventos solo aparecen si se activa el botón «Diagnóstico» del final
  del panel (apagado por defecto).

## Ejecutar en local

La cámara exige contexto seguro: `https` o `localhost`.

```bash
cd cuerdas-aire
python3 -m http.server 8000
# abre http://localhost:8000
```

Para publicarla basta subir los archivos (`index.html`,
`manifest.webmanifest`, `sw.js`, `vercel.json` y `api/icono.js`) a un
alojamiento con https y funciones serverless tipo Vercel. El https
también es requisito para que Chrome ofrezca instalarla como PWA.
Nota: los iconos PNG se sirven desde `api/icono.js` (base64) porque
la vía de subida a GitHub de este proyecto solo acepta texto; si se
suben los `.png` como archivos, se pueden borrar la función y los
rewrites sin tocar el manifest.

## Verificación

En `verificacion/` están las capturas de escritorio y móvil, el test de
la lógica pura (`test-logica.js`: intersección, medir con pulgares y
anclar al abrir con histéresis, nota medida solo al cruzar de nota,
raíz de acorde medida, quietud de respaldo de 1,2 s, nota manual vs
Auto, instrumento por cuerda, persistencia y deshacer, límite de 64,
las 36 notas cromáticas con sus frecuencias, intervalos de los 15
tipos de acorde, grupo paralelo y deshacer grupo, y síntesis de los
49 instrumentos con timbre medible distinto (la batería, por
energía en bandas), escena con instrumento nuevo, antiguo y de
batería conservada, serializar/deserializar escenas con posiciones
relativas y grupo de acorde conservado, validación de importadas,
nombre por defecto y guardar/renombrar/borrar en lista, melodía
con batería en ritmo típico y solo batería, los 8 estilos
de melodía con diferencias medibles y los coros con voz
(formantes medibles, rango vocal con transposición por octavas,
armonías sostenidas con respiraciones y solo coros, silabeo
español, formantes de coro diferenciados, melodía con texto sin
eventos de voz formantes/dispositivo y escena con texto que ignora
la voz antigua);
78 pruebas) y los scripts de navegador con cámara
falsa (`verificar-pulgares.js` es la verificación de la v10: stub de
MediaPipe con manos sintéticas guionizadas —pulgares juntos, midiendo
con la nota en vivo y anclaje al abrir— en móvil y PC, capturas
`pulgares-midiendo-*.png`; `verificar-acordes.js` crea Fa#4 manual,
crea el acorde La m7 de 4 cuerdas, lo rasguea y deshace el grupo;
`verificar-ui.js` es la de la interfaz v9; `verificar-escenas.js` es
la de la v12: crea cuerdas manuales y un acorde en móvil, guarda la
escena con nombre, borra las cuerdas, la carga y comprueba que
vuelven y suenan al tocarlas, exporta el JSON, importa otra escena,
la borra de la lista y repite guardar/cargar en PC;
`verificar-v16.js` es la del rediseño (sin terminal visible, cuerda
de violín guardada y cargada en escena, diagnóstico solo al pedirlo;
su conteo de 16 instrumentos quedó superado por la v17);
`verificar-v17.js` es la de los 32 instrumentos: filtros por familia
(12/9/3/6/2), buscador, cuerda de sitar guardada y cargada en escena,
escena antigua de la v16 (violín) cargando desde localStorage, móvil
390/360 sin desborde y kalimba en PC 1440, capturas `v17-*.png`);
`verificar-melodia.js` es la de la v18 (escena con varias cuerdas e
instrumentos, crear melodía, play con progreso avanzando, pausa,
otra melodía distinta y descarga MP3 capturada y validada por
cabecera de frames y duración, móvil y PC, captura
`melodia-reproductor-movil.png`); `verificar-seleccion.js` es la de
la v19 (crear 3 cuerdas manuales en móvil, seleccionar la del medio
por un extremo, mover el extremo conservando nota/instrumento,
deseleccionar tocando fuera, eliminar solo esa, Deshacer la
recupera y cerrar/descartar la melodía con ✕ parando el audio; en
PC, eliminar una cuerda de un grupo de acorde dejando el resto y
cerrar la melodía; captura `seleccion-cuerda-movil.png`);
`verificar-bateria.js` es la de la v20 (filtro Batería con las 10
piezas en móvil 390/360 sin desborde, crear bombo y caja en manual,
cruzarlas barriendo, guardar/cargar la escena, melodía solo
batería con descarga MP3 validada y melodía con sección rítmica en
PC, capturas `v20-bateria-*.png`); `verificar-estilos.js` es la de
la v21 (🎵 abre el selector, cancelar no compone, Triste genera con
su estilo mostrado, Otra → Aleatorio muestra cuál tocó, descarga
MP3 válida y selector en PC, captura `v21-selector-estilo-movil.png`).
Crear y pulsar con manos reales no se pudo probar en el entorno de
desarrollo (sin cámara física): queda pendiente probarlo con una
cámara de verdad.

`verificar-v22.js` es la del acabado de producto (v22): capturas de
inicio, escenario vacío con guía, cuerdas, hoja de instrumentos,
nota/acorde, escenas con miniatura, selector de estilo, reproductor,
selección y modo sin cámara en móvil 390/360, 768 y PC 1024/1440
(`v22-antes-*.png` y `v22-*.png`), con checks de desborde horizontal,
botones fuera de pantalla, objetivos táctiles y cero errores de
consola. La v22 es solo interfaz: marca y pasos cortos en el inicio,
iconos SVG consistentes en barra/panel/reproductor/selección/escenas,
pista a ancho completo en móvil, hoja con asa arrastrable, guía de
estado vacío, miniaturas de escena, manos en blanco/cian y respeto a
`prefers-reduced-motion`; la lógica de tocar no cambia.

`verificar-v26.js` es la de texto solo DiffSinger (v26): sin
selector de voz del dispositivo, crear melodía con texto y voz
descargada la integra (mezcla y MP3 chiaki), con texto sin descargar
avisa y ofrece descargar o sin voz, y sin texto melodía normal, en
móvil y PC. `verificar-estudio.js` es la del modo estudio (v25): con la API
DiffSinger simulada por un stub servido en lugar de
`estudio-diffsinger.js` (sin descargar los 450 MB reales), comprueba
que el módulo no se pide hasta abrir la sección, los estados sin
descargar / descargando con progreso y cancelación / descargada /
sin soporte / error, la generación simulada con mezcla y MP3
válido con nombre `chiaki`, y borrar la voz, en móvil 390 y PC
1440 sin desborde ni errores de consola (capturas
`estudio-ui-movil.png` y `estudio-ui-pc.png`). La voz de
450 MB y su tiempo de generación en un móvil de verdad quedan
pendientes de probar en el dispositivo.

## Novedades v27: grandes saltos en bucle

- **Canción completa de ~60 s**: selector Melodía 15 s / Canción
  60 s en la sección de melodía. La canción tiene **intro, verso,
  estribillo y final** con el mismo tempo y estilo, progresión de
  acordes **I–V–vi–IV** en el bajo, dinámica por sección (intro
  suave, estribillo con doblaje de octava) y resolución final. Con
  texto y la voz DiffSinger descargada, la letra se repite por
  secciones y la canción sale cantada, también en MP3.
- **Mezclador y efectos**: presets Natural, Sala, Catedral, Estadio
  y Lo-fi, más sliders de volumen por familia (melodía, bajo,
  batería, coro), reverb, eco, graves y agudos, con paneo por rol.
  Se aplica a lo que tocas en directo, a la melodía/canción y a la
  descarga (la misma cadena master en directo y offline), y queda
  guardado en el dispositivo.
- **Grabadora en bucle**: graba lo que tocas cruzando cuerdas,
  se repite en bucle, permite grabar capas encima, cuantiza al
  ritmo (112 bpm) y convierte la grabación en melodía para oírla y
  descargarla.
- **Escenas de fábrica** (Arpa de cristal, Banda rock, Orquesta,
  Coro épico, Jazz club) listas para tocar, y **compartir escena
  por enlace**: la escena viaja codificada en la URL (`#escena=…`)
  y se carga sola al abrirla, sin cuentas ni servidor.
- **Exportaciones pro**: además del MP3, **WAV** sin pérdida y
  **MIDI** estándar de la melodía/canción/grabación desde el
  reproductor.

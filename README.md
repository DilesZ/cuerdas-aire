# Cuerdas en el aire

Arpa invisible en el navegador, como en el reel original: las cuerdas
las creas tú y quedan **fijas en la pantalla, donde las pongas**; luego
las tocas atravesándolas con los dedos. No siguen a las manos ni
aparecen solas.

Todo es gratuito y sin claves: HTML/CSS/JS en un solo `index.html`, sin
build. El seguimiento de manos es MediaPipe HandLandmarker (Tasks Vision)
desde el CDN público de jsdelivr, con el modelo oficial de Google. El
vídeo se procesa en tu dispositivo y no sale de él.

## Cómo se toca

1. Pulsa **«Activar cámara y tocar»** y da permiso de cámara.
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
   - Instrumento: **16 sintetizados** —guitarra, eléctrica, ukelele,
     arpa, piano, piano eléctrico, órgano, violín, chelo, flauta,
     clarinete, trompeta, marimba, campana, bajo y sintetizador— en
     rejilla de iconos con color propio (al elegirlo suena una prueba).
     Cada cuerda guarda su nota y su instrumento y los muestra en una
     etiqueta en un extremo.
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
5. **«Deshacer»** retira la última creada (el grupo entero si era un
   acorde) y **«Borrar»** las retira todas.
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
primera apertura sí necesita conexión para descargar MediaPipe.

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
  cacheados por instrumento+nota (no se pre-renderizan las 36×16):
  guitarra/eléctrica (con saturación)/ukelele/arpa/bajo con
  Karplus-Strong de distinto carácter, piano y marimba aditivos,
  piano eléctrico y campana FM, y órgano/violín/chelo/flauta/
  clarinete/trompeta/sintetizador aditivos con envolventes y vibrato;
  reverb por convolución con impulso generado. Sin archivos.
- **Escenas**: serialización pura en la lógica (`serializarEscena` /
  `validarEscena` / `deserializarEscena` con posiciones relativas y
  remapeo de grupos de acorde al cargar), persistencia en
  `localStorage` (`cuerdas-escenas-v1`) y exportar/importar JSON con
  validación de notas, instrumentos y coordenadas.
- **Interfaz** (v16, rediseño completo): fondo oscuro con auroras y
  viñeta cinematográfica sobre el vídeo, paneles de cristal esmerilado,
  acento de color por instrumento, cuerdas con glow y clavijas,
  etiquetas en pastilla y pantalla inicial con los 3 pasos. Móvil con
  barra superior mínima y hoja inferior plegable (rejilla de
  instrumentos 4×4 con scroll interno, objetivos táctiles ≥40 px);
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
16 instrumentos con timbre medible distinto, serializar/deserializar escenas con posiciones
relativas y grupo de acorde conservado, validación de importadas,
nombre por defecto y guardar/renombrar/borrar en lista; 54 pruebas) y los scripts de navegador con cámara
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
`verificar-v16.js` es la del rediseño: sin terminal visible, 16
instrumentos, cuerda de violín guardada y cargada en escena en móvil
390/360, marimba en PC 1440 y diagnóstico solo al pedirlo, capturas
`v16-antes-*.png` / `v16-despues-*.png`).
Crear y pulsar con manos reales no se pudo probar en el entorno de
desarrollo (sin cámara física): queda pendiente probarlo con una
cámara de verdad.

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
2. **Elige nota o acorde e instrumento** en el panel de controles:
   en el móvil es una hoja inferior plegable (cerrada solo se ve
   Manos/Manual, el resumen de instrumento y nota/acorde, y ▴ para
   desplegar; la terminal queda en una línea de estado que se expande
   tocándola) y en PC un panel lateral derecho con todo visible,
   dejando el resto de la pantalla al escenario:
   - *Nota*: **todas las notas cromáticas de Do3 a Si5** —teclado de
     12 teclas con sostenidos y selector de octava 3/4/5— o **Auto**
     por longitud (larga grave Do3, corta aguda Si5).
   - *Acorde*: raíz cromática (o **Auto raíz** por longitud) y tipo:
     mayor, menor, disminuido, aumentado, sus2, sus4, 6, m6, 7, maj7,
     m7, m7♭5, dim7, 9 y add9. Al elegirlo suena una prueba arpegiada.
   - Instrumento: **guitarra, arpa, piano, bajo o campana** (al
     elegirlo suena una prueba). Cada cuerda guarda su nota y su
     instrumento y los muestra en una etiqueta en un extremo.
3. **Créala con manos o manual** (selector Manos/Manual):
   - *Manos*: junta las puntas de los índices hasta tocarse, separa
     las manos hasta donde quieras la cuerda y quédate quieto un
     instante (~600 ms): queda **anclada fija** ahí. Si las manos se
     pierden a mitad, la provisional se conserva unos segundos con
     aviso en vez de soltarse en silencio.
   - *Manual*: arrastra el dedo (o el ratón) sobre la pantalla para
     dibujarla y suelta: queda fija donde la dibujaste.
   Un acorde crea un **grupo de cuerdas paralelas** (la fundamental
   donde la dibujas, las demás desplazadas unos píxeles) con etiqueta
   del acorde, para tocarlas una a una o rasguearlas barriendo.
   Repite sin límite práctico (**64** cuerdas), en cualquier posición
   y orientación.
4. **Tócalas atravesándolas** con cualquier dedo de cualquier mano,
   como en el vídeo; en manual, tocándolas o barriéndolas con el dedo
   en pantalla. Cuanto más rápido el cruce, más fuerte suena, con el
   instrumento de cada cuerda. Las ancladas **no se borran solas**
   (ya no hay borrado por permanencia) y persisten aunque las manos
   salgan de cuadro.
5. **«Deshacer»** retira la última creada (el grupo entero si era un
   acorde) y **«Borrar»** las retira todas.

Si no oyes nada, usa el botón **«🔊 Probar sonido»** de la pantalla
inicial: toca un arpegio sin cámara y te dice si el audio está activo
(revisa volumen multimedia y modo silencio).

Detalles: el toque de índices se mide como distancia normalizada por
el tamaño de la mano; los índices se suavizan (EMA) y la quietud para
anclar admite el temblor normal del seguimiento, pero moverse reinicia
el temporizador. Longitud mínima para anclar: 12 % de la diagonal. En Auto la
nota sale de la longitud, cromática en escala logarítmica de Do3 a
Si5; si eliges una nota concreta, esa manda sea cual sea la longitud.
En acorde Auto, la raíz sale de la longitud igual. Si una nota del
acorde pasaría de Si5, baja una octava para seguir en el rango. Mientras creas una
cuerda no se pulsan las demás (separar los índices cruzaría cuerdas sin
querer) y tras anclarla hay un breve enfriamiento para que alejar las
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
- **Crear**: con manos, máquina de estados (espera → creando →
  anclada) sobre la distancia normalizada entre índices y la quietud
  de ambos, con gracia de 3,5 s si las manos se pierden creando; en
  manual, arrastre con Pointer Events (`touch-action:none`). La cuerda
  anclada guarda extremos, nota e instrumento y ya no depende de las
  manos; solo se retira con Deshacer o Borrar.
- **Pulsación**: cualquier yema que atraviese una cuerda fija (cruce
  con tolerancia entre su posición anterior y la actual), con velocidad
  mínima y volumen según la velocidad de cruce. La cuerda vibra
  visualmente ~0,6 s.
- **Audio**: todo sintetizado, con buffers generados bajo demanda y
  cacheados por instrumento+nota (no se pre-renderizan las 36×5):
  guitarra/arpa/bajo con Karplus-Strong de distinto carácter (bajo una
  octava abajo y redondeado), piano aditivo con decaimiento y campana
  FM inarmónica; reverb por convolución con impulso generado. Sin
  archivos de sonido.
- **Interfaz**: móvil con barra superior mínima (título, pista en una
  línea, Deshacer/Borrar/Detener como iconos), hoja inferior plegable
  con rejillas sin scroll horizontal y objetivos táctiles ≥40 px, y
  terminal de una línea expandible al tocarla. En PC (≥900 px) panel
  lateral derecho fijo de 320 px con todas las secciones y terminal
  completa abajo a la izquierda; el escenario (vídeo, lienzo y
  coordenadas de cuerdas) ocupa el resto del ancho. Terminal al
  estilo del reel: motor,
  fps, manos, puntos, `strings N`, modo/instrumento, nota o acorde
  elegido, `gap` entre índices, eventos (`fingers touch - pinch`,
  `string anchored manual (Fa#4 piano, len 0.29)`,
  `chord created La m7 x4 piano`, `pluck (Sol5 piano)`,
  `undo chord La m7 (4 strings)`) y la última
  pulsación (cuerda, velocidad y posición 0–1 a lo largo de ella).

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
la lógica pura (`test-logica.js`: intersección, crear cuerdas fijas
por quietud, nota manual vs Auto, instrumento por cuerda, persistencia
y deshacer, límite de 64, las 36 notas cromáticas con sus frecuencias,
intervalos de los 15 tipos de acorde, grupo paralelo y deshacer grupo,
y síntesis de los cinco instrumentos; 33 pruebas) y los scripts de
navegador con cámara falsa (`verificar-acordes.js` crea Fa#4 manual,
crea el acorde La m7 de 4 cuerdas, lo rasguea y deshace el grupo;
`verificar-manual.js` es la verificación de la v7 y
`verificar-ui.js` la de la interfaz v9: capturas 390×844, 360×740,
1440×900 y 1024×768 con panel cerrado/abierto y lateral, sin
desbordes horizontales ni errores, creando una cuerda manual y un
acorde tras el rediseño).
Crear y pulsar con manos reales no se pudo probar en el entorno de
desarrollo (sin cámara física): queda pendiente probarlo con una
cámara de verdad.

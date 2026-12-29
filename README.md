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
2. **Junta las puntas de los índices** de ambas manos hasta tocarse
   (un anillo se cierra sobre cada índice al acercarlos): así empiezas
   una cuerda.
3. **Separa las manos** hasta donde quieras la cuerda —la provisional
   discontinua sigue a tus índices y muestra su nota prevista: larga
   suena grave, corta aguda— y **quédate quieto un instante**
   (~600 ms, con anillo de progreso). La cuerda queda **anclada fija**
   entre esos dos puntos de la pantalla, con clavijas en los extremos,
   y suena su nota de confirmación. Repite para crear hasta **ocho**,
   en cualquier posición y orientación.
4. **Tócalas atravesándolas** con cualquier dedo de cualquier mano,
   como en el vídeo. Cuanto más rápido el cruce, más fuerte suena. Al
   pulsar, la cuerda destella, vibra y aparece el nombre de la nota.
   Las cuerdas fijas persisten aunque las manos salgan de cuadro.
5. **Para borrar una**, mantén una yema quieta sobre ella ~800 ms
   (anillo blanco de progreso; moverte cancela). El botón
   **«Borrar cuerdas»** del escenario las retira todas.

Si no oyes nada, usa el botón **«🔊 Probar sonido»** de la pantalla
inicial: toca un arpegio sin cámara y te dice si el audio está activo
(revisa volumen multimedia y modo silencio).

Detalles: el toque de índices se mide como distancia normalizada por
el tamaño de la mano; los índices se suavizan (EMA) y la quietud para
anclar admite el temblor normal del seguimiento, pero moverse reinicia
el temporizador. Longitud mínima para anclar: 12 % de la diagonal. La
nota sale de la longitud, cuantizada en escala logarítmica a la
pentatónica mayor de Do en dos octavas (Do4…La5). Mientras creas una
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
- **Crear**: máquina de estados (espera → creando → anclada) sobre la
  distancia normalizada entre índices y la quietud de ambos; la cuerda
  anclada guarda sus extremos en píxeles de pantalla y ya no depende
  de las manos. Borrar una: permanencia de una yema sobre ella.
- **Pulsación**: cualquier yema que atraviese una cuerda fija (cruce
  con tolerancia entre su posición anterior y la actual), con velocidad
  mínima y volumen según la velocidad de cruce. La cuerda vibra
  visualmente ~0,6 s.
- **Audio**: síntesis Karplus-Strong con buffers pre-renderizados por
  nota (ruido + filtro paso bajo en realimentación) y reverb por
  convolución con impulso generado. Sin archivos de sonido.
- **Panel**: terminal abajo a la derecha al estilo del reel: motor,
  fps, manos, puntos, `strings N`, `gap` entre índices, eventos
  (`fingers touch - pinch`, `string anchored (Mi4, len 0.42)`,
  `pluck (Mi4)`) y la última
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
por quietud, nota por longitud, límite de 8, borrado por permanencia
y buffer Karplus-Strong; 27 pruebas) y los
scripts de navegador con cámara falsa (`verificar.js`,
`verificar-pulsacion.js`, `verificar-creacion.js`). Crear y pulsar con
manos reales no se pudo probar en el entorno de desarrollo (sin cámara
física): queda pendiente probarlo con una cámara de verdad.

# Cuerdas en el aire

Arpa invisible en el navegador: la cámara sigue tus manos y cinco cuerdas
brillantes unen las yemas correspondientes de ambas manos. Las líneas ya
son las cuerdas: al flexionar un dedo o cruzar una cuerda con otro dedo,
suena una nota de cuerda pulsada.

Todo es gratuito y sin claves: HTML/CSS/JS en un solo `index.html`, sin
build. El seguimiento de manos es MediaPipe HandLandmarker (Tasks Vision)
desde el CDN público de jsdelivr, con el modelo oficial de Google. El
vídeo se procesa en tu dispositivo y no sale de él.

## Cómo se toca

1. Pulsa **«Activar cámara y tocar»** y da permiso de cámara.
2. Muestra las dos manos separadas, con los dedos extendidos. Aparecen
   cinco cuerdas: pulgar–pulgar, índice–índice, medio–medio,
   anular–anular y meñique–meñique, afinadas en pentatónica mayor de Do
   (Do4, Re4, Mi4, Sol4, La4).
3. **Flexiona un dedo** como si pulsaras su cuerda: esa cuerda suena.
   También puedes dejar una mano quieta como «mástil» y atravesar las
   cuerdas con los dedos de la otra. Cuanto más rápido el gesto, más
   fuerte suena la nota. Al pulsar, la cuerda destella, vibra y aparece
   el nombre de la nota.

Si no oyes nada, usa el botón **«🔊 Probar sonido»** de la pantalla
inicial: toca un arpegio sin cámara y te dice si el audio está activo
(revisa volumen multimedia y modo silencio).

Detalles: la flexión se mide como distancia yema–muñeca normalizada por
el tamaño de la mano, así acercar o alejar las manos no dispara notas;
tras disparar, el dedo debe volver a extenderse para rearmarse. El cruce
acepta pasar cerca de la cuerda cambiando de lado, sin exigir la
intersección exacta. Hay un enfriamiento de 140 ms por cuerda. Funciona
mejor con buena luz, fondo despejado y las manos a unos 40–70 cm de la
cámara.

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
- **Pulsación**: intersección de segmentos entre el movimiento de cada
  yema (posición anterior → actual) y el segmento de la cuerda, con
  velocidad mínima y volumen según la velocidad de cruce. La cuerda
  vibra visualmente ~0,6 s.
- **Audio**: síntesis Karplus-Strong con buffers pre-renderizados por
  nota (ruido + filtro paso bajo en realimentación) y reverb por
  convolución con impulso generado. Sin archivos de sonido.
- **Panel**: terminal abajo a la derecha con fps, manos, puntos y la
  última pulsación (cuerda, velocidad y posición 0–1 a lo largo de ella).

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
la lógica pura (`test-logica.js`, intersección de segmentos y buffer
Karplus-Strong) y el script de navegador (`verificar.js`, Playwright con
cámara falsa). La pulsación con manos reales no se pudo probar en el
entorno de desarrollo (sin cámara física): queda pendiente probarla con
una cámara de verdad.

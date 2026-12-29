# Cuerdas en el aire

Arpa invisible en el navegador: la cámara sigue tus manos y cinco cuerdas
brillantes unen las yemas correspondientes de ambas manos. Al cruzar una
cuerda con un dedo, suena una nota de cuerda pulsada.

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
3. Deja una mano quieta como «mástil» y con los dedos de la otra atraviesa
   las cuerdas, como pulsando un arpa. Cuanto más rápido cruces, más
   fuerte suena la nota.

Detalles: cada cuerda ignora sus dos yemas extremas (están siempre sobre
ella); la disparan las demás yemas al cruzarla. Hay un enfriamiento de
120 ms por cuerda para evitar redisparos. Funciona mejor con buena luz,
fondo despejado y las manos a unos 40–70 cm de la cámara.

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

Para publicarla basta subir `index.html` a cualquier alojamiento
estático con https (GitHub Pages, Vercel, Netlify…).

## Verificación

En `verificacion/` están las capturas de escritorio y móvil, el test de
la lógica pura (`test-logica.js`, intersección de segmentos y buffer
Karplus-Strong) y el script de navegador (`verificar.js`, Playwright con
cámara falsa). La pulsación con manos reales no se pudo probar en el
entorno de desarrollo (sin cámara física): queda pendiente probarla con
una cámara de verdad.

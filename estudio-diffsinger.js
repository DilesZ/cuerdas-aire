/*
 * estudio-diffsinger.js — Modo estudio DiffSinger para «Cuerdas en el aire».
 *
 * Vocal: CHiAKi (DiffSinger), voicebank 1.8.3.
 * Términos de la voz: https://chiaki.ch/en/character/chiaki#chiaki-terms
 * (al publicar audio generado hay que acreditar «Vocal: CHiAKi (DiffSinger)»;
 * al integrar la voz hay que mostrar crédito, versión y enlace a los términos,
 * no cobrar aparte por la voz y no modificar los archivos del modelo: aquí se
 * extraen tal cual del zip oficial, verificados por SHA-256 y CRC32.)
 *
 * La lógica de fonemización española, ajuste sílabas-notas y pipeline de
 * inferencia es un puerto a JS de midi2voice 2.0.0 (mathigatti/midi2voice,
 * licencia MIT): spanish.py, melody.py (fit/spread/split_lines) y chiaki.py
 * (phrase/render). Gracias a su autor.
 *
 * Uso (script clásico, cargar solo al abrir el modo estudio):
 *   <script src="estudio-diffsinger.js"></script>
 *   await EstudioDiffSinger.estado()
 *     -> { descargada, bytesOcupados, almacenamiento: 'opfs'|'cache'|null,
 *          soporte: { opfs, descompresion, webgpu, memoriaGB, cache,
 *                     crossOriginIsolated },
 *          estimacion: { uso, cuota } | null, version }
 *   await EstudioDiffSinger.descargar(onProgreso, { signal, forzar })
 *     También acepta descargar({ onProgreso, signal, forzar }).
 *     onProgreso recibe { fase: 'descarga'|'verificacion'|'extraccion',
 *                         hecho, total } en bytes.
 *     Descarga el zip oficial (451.352.979 B) en streaming calculando el
 *     SHA-256 de forma incremental (nunca carga el zip entero en RAM ni en
 *     disco) y extrayendo a la vez SOLO los archivos necesarios (8 modelos
 *     ONNX, fonemas/idiomas, 4 embeds y textos de términos/créditos/licencia
 *     del vocoder; ~515 MB) a OPFS inflando deflate-raw con
 *     DecompressionStream. Para eso primero lee el directorio central del
 *     zip con una petición Range a la cola del archivo (Hugging Face la
 *     soporta) y luego baja el zip una sola vez en orden: los tramos que
 *     pertenecen a archivos necesarios se inflan al vuelo y el resto se
 *     descarta tras hashearlo. La voz solo queda marcada como descargada
 *     (meta.json) si el SHA-256 final coincide y cada archivo pasa su CRC32;
 *     si no, se borra todo. Pico de disco: los ~515 MB extraídos, sin zip
 *     temporal (guardar zip + extraído pediría ~970 MB y reventaría la
 *     cuota típica de 1 GB por origen).
 *     Si el servidor no acepta Range, cae a la vía clásica: zip temporal,
 *     verificación y extracción, borrando el temporal al final (pico
 *     ~970 MB). Si OPFS con createWritable no está disponible, usa Cache
 *     Storage como fallback (mismo layout; más RAM al cerrar cada archivo).
 *     IndexedDB no se usa: Cache Storage cubre los navegadores sin OPFS útil
 *     y guarda Blobs grandes sin serializarlos a mano.
 *     Sin reanudación: cancelar o fallar limpia todo y se empieza de cero.
 *     Si ya está descargada y no se pasa forzar, no vuelve a bajar nada.
 *   await EstudioDiffSinger.borrar()
 *     -> { borrada: true, bytesLiberados } (OPFS y Cache Storage).
 *   await EstudioDiffSinger.generar({ texto, notas, pasos, onProgreso,
 *                                     proveedor, signal })
 *     texto: letra en español, una línea por frase (admite «_» para extender
 *            la sílaba anterior a más notas, como midi2voice).
 *     notas: [{ inicio, fin, midi }] en segundos, línea vocal monofónica
 *            (se ordenan y los solapes se recortan como en melody.py).
 *     pasos: 'rapido' (5/5/5) | 'equilibrado' (10/10/10, el de midi2voice)
 *            | 'calidad' (20/20/20) | { pitch, variance, acoustic }.
 *     proveedor: 'auto' (defecto) | 'webgpu' | 'wasm'. En auto intenta
 *            WebGPU por modelo y cae a WASM si un modelo falla ahí.
 *     onProgreso recibe { fase: 'fonemas'|'duracion'|'pitch'|'variance'|
 *                         'acoustic'|'vocoder'|'mezcla', hecho, total }
 *            con hecho/total en frases.
 *     -> { audio: Float32Array mono normalizado a pico 0,915 (como el WAV
 *          de midi2voice), sampleRate: 44100, duracion (s),
 *          tiempos: { fonemas, cargaRuntime, duracion, pitch, variance,
 *                     acoustic, vocoder, mezcla, total } en milisegundos,
 *          proveedor: 'webgpu'|'wasm' (wasm si algún modelo cayó a WASM),
 *          proveedoresPorEtapa, pasos, frases, credito }
 *     Las sesiones ONNX se crean y liberan (session.release()) una a una:
 *     nunca conviven los ~515 MB de modelos; el mayor (acoustic, 205 MB)
 *     manda en el pico de memoria junto al runtime WASM/WebGPU.
 *     onnxruntime-web se carga perezosamente desde jsDelivr con versión
 *     fijada y wasmPaths al mismo dist/: con adaptador WebGPU usa
 *     ort.webgpu.min.js (~70 KB de JS + .wasm asyncify de ~29 MB, que
 *     también sirve de fallback WASM); sin adaptador, ort.wasm.min.js
 *     (~53 KB + .wasm de ~15 MB).
 *     WASM multihilo exige crossOriginIsolated (cabeceras COOP/COEP en el
 *     servidor); sin eso va a 1 hilo.
 *
 * Pruebas locales: si window.__ESTUDIO_MODELOS_LOCALES__ es una URL base
 * (p. ej. 'http://127.0.0.1:8123/voz/'), descargar() baja Chiaki.zip desde
 * ahí en vez de Hugging Face (si la URL ya acaba en .zip se usa tal cual).
 * El SHA-256 se verifica igual: tiene que ser el zip oficial.
 */
(function () {
  'use strict';

  var VERSION_VOZ = '1.8.3';
  var PESO_BYTES = 451352979;
  var CREDITO = 'Vocal: CHiAKi (DiffSinger)';
  var URL_ZIP = 'https://huggingface.co/chiakic/chiaki-diffsinger/resolve/v' +
    VERSION_VOZ + '/Chiaki.zip';
  var SHA256_ZIP = '2fe632a2b28c7151422da4b1c9d706477717b1d86bbd69615d5c3c33ad6540b3';
  var ORT_VERSION = '1.31.1';
  var ORT_BASE = 'https://cdn.jsdelivr.net/npm/onnxruntime-web@' + ORT_VERSION + '/dist/';
  var SR = 44100, HOP = 512, FPS = SR / HOP, PAD = 0.5, EDGE = 8;
  var NOMBRE_ALMACEN = 'estudio-diffsinger-chiaki-' + VERSION_VOZ;
  var RUTA_META = 'meta.json';
  var RUTA_TEMPORAL = 'chiaki.zip.tmp';

  // destino en el almacén -> origen dentro del zip (sin la carpeta Chiaki/).
  // El vocoder se localiza por patrón porque su nombre lleva versión propia.
  var ARCHIVOS = [
    ['modelos/linguistic-dur.onnx', 'files/linguistic-dur.onnx'],
    ['modelos/dur.onnx', 'files/dur.onnx'],
    ['modelos/linguistic-pitch.onnx', 'files/linguistic-pitch.onnx'],
    ['modelos/pitch.onnx', 'files/pitch.onnx'],
    ['modelos/linguistic-variance.onnx', 'files/linguistic-variance.onnx'],
    ['modelos/variance.onnx', 'files/variance.onnx'],
    ['modelos/acoustic.onnx', 'files/acoustic.onnx'],
    ['modelos/vocoder.onnx', null, /^dsvocoder\/[^/]+\.onnx$/],
    ['datos/phonemes.json', 'files/phonemes.json'],
    ['datos/languages.json', 'files/languages.json'],
    ['embeds/dur.emb', 'dsdur/embeds/chiaki.emb'],
    ['embeds/pitch.emb', 'dspitch/embeds/chiaki.emb'],
    ['embeds/variance.emb', 'dsvariance/embeds/chiaki.emb'],
    ['embeds/acoustic.emb', 'embeds/chiaki.emb'],
    ['terminos.txt', 'terms.txt'],
    ['creditos.txt', 'credits.txt'],
    ['vocoder-LICENSE.txt', 'dsvocoder/LICENSE'],
    ['vocoder-NOTICE.txt', 'dsvocoder/NOTICE.txt']
  ];

  var PRESETS = {
    rapido: { pitch: 5, variance: 5, acoustic: 5 },
    equilibrado: { pitch: 10, variance: 10, acoustic: 10 },
    calidad: { pitch: 20, variance: 20, acoustic: 20 }
  };

  var operacionEnCurso = null; // 'descarga' | 'generacion' | 'borrado'

  function errorAbortado(signal) {
    if (signal && signal.reason) return signal.reason;
    var e = new Error('Operación cancelada');
    e.name = 'AbortError';
    return e;
  }
  function comprobarAbortado(signal) {
    if (signal && signal.aborted) throw errorAbortado(signal);
  }
  function opcionesTuberia(signal) {
    return signal ? { signal: signal } : undefined;
  }
  function emitir(onProgreso, evento) {
    if (typeof onProgreso !== 'function') return;
    try { onProgreso(evento); } catch (e) { /* un fallo de UI no mata la operación */ }
  }

  /* ---------------- SHA-256 incremental (sin cargar el zip en RAM) ---------------- */
  var K256 = [
    0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5,
    0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174,
    0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da,
    0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967,
    0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85,
    0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070,
    0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3,
    0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2
  ];
  function Sha256() {
    this.h = new Int32Array([0x6a09e667, 0xbb67ae85, 0x3c6ef372, 0xa54ff53a,
      0x510e527f, 0x9b05688c, 0x1f83d9ab, 0x5be0cd19]);
    this.resto = new Uint8Array(0);
    this.total = 0;
    this.w = new Int32Array(64);
  }
  Sha256.prototype.bloque = function (datos, pos) {
    var w = this.w, i, t;
    for (i = 0; i < 16; i++) {
      var j = pos + i * 4;
      w[i] = (datos[j] << 24) | (datos[j + 1] << 16) | (datos[j + 2] << 8) | datos[j + 3];
    }
    for (i = 16; i < 64; i++) {
      var x = w[i - 15], y = w[i - 2];
      var s0 = ((x >>> 7) | (x << 25)) ^ ((x >>> 18) | (x << 14)) ^ (x >>> 3);
      var s1 = ((y >>> 17) | (y << 15)) ^ ((y >>> 19) | (y << 13)) ^ (y >>> 10);
      w[i] = (w[i - 16] + s0 + w[i - 7] + s1) | 0;
    }
    var a = this.h[0], b = this.h[1], c = this.h[2], d = this.h[3];
    var e = this.h[4], f = this.h[5], g = this.h[6], hh = this.h[7];
    for (i = 0; i < 64; i++) {
      var S1 = ((e >>> 6) | (e << 26)) ^ ((e >>> 11) | (e << 21)) ^ ((e >>> 25) | (e << 7));
      var ch = (e & f) ^ (~e & g);
      t = (hh + S1 + ch + K256[i] + w[i]) | 0;
      var S0 = ((a >>> 2) | (a << 30)) ^ ((a >>> 13) | (a << 19)) ^ ((a >>> 22) | (a << 10));
      var maj = (a & b) ^ (a & c) ^ (b & c);
      var t2 = (S0 + maj) | 0;
      hh = g; g = f; f = e; e = (d + t) | 0;
      d = c; c = b; b = a; a = (t + t2) | 0;
    }
    this.h[0] = (this.h[0] + a) | 0; this.h[1] = (this.h[1] + b) | 0;
    this.h[2] = (this.h[2] + c) | 0; this.h[3] = (this.h[3] + d) | 0;
    this.h[4] = (this.h[4] + e) | 0; this.h[5] = (this.h[5] + f) | 0;
    this.h[6] = (this.h[6] + g) | 0; this.h[7] = (this.h[7] + hh) | 0;
  };
  Sha256.prototype.update = function (chunk) {
    this.total += chunk.length;
    var datos = chunk;
    if (this.resto.length) {
      datos = new Uint8Array(this.resto.length + chunk.length);
      datos.set(this.resto); datos.set(chunk, this.resto.length);
    }
    var pos = 0;
    while (pos + 64 <= datos.length) { this.bloque(datos, pos); pos += 64; }
    this.resto = datos.slice(pos);
  };
  Sha256.prototype.hex = function () {
    var bits = this.total * 8;
    var cola = new Uint8Array(this.resto.length + 9 +
      ((64 - ((this.resto.length + 9) % 64)) % 64));
    cola.set(this.resto);
    cola[this.resto.length] = 0x80;
    var dv = new DataView(cola.buffer);
    dv.setUint32(cola.length - 4, bits >>> 0);
    dv.setUint32(cola.length - 8, Math.floor(bits / 4294967296));
    for (var pos = 0; pos < cola.length; pos += 64) this.bloque(cola, pos);
    var out = '';
    for (var i = 0; i < 8; i++) {
      out += ('00000000' + (this.h[i] >>> 0).toString(16)).slice(-8);
    }
    return out;
  };

  /* ---------------- CRC32 para verificar cada archivo extraído ---------------- */
  var TABLA_CRC = (function () {
    var tabla = new Int32Array(256);
    for (var n = 0; n < 256; n++) {
      var c = n;
      for (var k = 0; k < 8; k++) c = (c & 1) ? (0xEDB88320 ^ (c >>> 1)) : (c >>> 1);
      tabla[n] = c;
    }
    return tabla;
  })();
  function crc32(crc, chunk) {
    crc = crc ^ -1;
    for (var i = 0; i < chunk.length; i++) {
      crc = TABLA_CRC[(crc ^ chunk[i]) & 0xff] ^ (crc >>> 8);
    }
    return crc ^ -1;
  }

  /* ---------------- Almacenamiento: OPFS con fallback a Cache Storage ---------------- */
  function soporte() {
    return {
      opfs: !!(navigator.storage && navigator.storage.getDirectory &&
        window.FileSystemFileHandle && FileSystemFileHandle.prototype.createWritable),
      descompresion: typeof DecompressionStream !== 'undefined',
      webgpu: !!navigator.gpu,
      memoriaGB: navigator.deviceMemory || null,
      cache: typeof caches !== 'undefined',
      crossOriginIsolated: !!window.crossOriginIsolated
    };
  }

  function almacenOPFS() {
    async function raiz(crear) {
      var base = await navigator.storage.getDirectory();
      return base.getDirectoryHandle(NOMBRE_ALMACEN, { create: !!crear });
    }
    async function archivo(ruta, crear) {
      var dir = await raiz(crear);
      var partes = ruta.split('/');
      for (var i = 0; i < partes.length - 1; i++) {
        dir = await dir.getDirectoryHandle(partes[i], { create: !!crear });
      }
      return dir.getFileHandle(partes[partes.length - 1], { create: !!crear });
    }
    return {
      tipo: 'opfs',
      escribir: async function (ruta) {
        var h = await archivo(ruta, true);
        return h.createWritable();
      },
      leer: async function (ruta) {
        try { return await (await archivo(ruta, false)).getFile(); }
        catch (e) { return null; }
      },
      tamano: async function (ruta) {
        var f = await this.leer(ruta);
        return f ? f.size : null;
      },
      borrar: async function (ruta) {
        try {
          var dir = await raiz(false);
          var partes = ruta.split('/');
          for (var i = 0; i < partes.length - 1; i++) {
            dir = await dir.getDirectoryHandle(partes[i]);
          }
          await dir.removeEntry(partes[partes.length - 1]);
        } catch (e) { /* ya no estaba */ }
      },
      borrarTodo: async function () {
        try {
          var base = await navigator.storage.getDirectory();
          await base.removeEntry(NOMBRE_ALMACEN, { recursive: true });
        } catch (e) { /* ya no estaba */ }
      }
    };
  }

  function almacenCache() {
    function clave(ruta) { return 'https://estudio-diffsinger.invalid/' + ruta; }
    return {
      tipo: 'cache',
      escribir: async function (ruta) {
        var cache = await caches.open(NOMBRE_ALMACEN);
        var trozos = [];
        return new WritableStream({
          write: function (chunk) { trozos.push(new Uint8Array(chunk)); },
          close: async function () {
            await cache.put(clave(ruta), new Response(new Blob(trozos)));
            trozos = [];
          },
          abort: function () { trozos = []; }
        });
      },
      leer: async function (ruta) {
        var cache = await caches.open(NOMBRE_ALMACEN);
        var res = await cache.match(clave(ruta));
        return res ? res.blob() : null;
      },
      tamano: async function (ruta) {
        var b = await this.leer(ruta);
        return b ? b.size : null;
      },
      borrar: async function (ruta) {
        var cache = await caches.open(NOMBRE_ALMACEN);
        await cache.delete(clave(ruta));
      },
      borrarTodo: async function () { await caches.delete(NOMBRE_ALMACEN); }
    };
  }

  function almacenesPosibles() {
    var s = soporte(), lista = [];
    if (s.opfs) lista.push(almacenOPFS());
    if (s.cache) lista.push(almacenCache());
    return lista;
  }

  async function inspeccionar(almacen) {
    var meta = null, bytes = 0, completa = false;
    var blobMeta = await almacen.leer(RUTA_META);
    if (blobMeta) {
      bytes += blobMeta.size;
      try { meta = JSON.parse(await blobMeta.text()); } catch (e) { meta = null; }
    }
    var tamanos = {};
    for (var i = 0; i < ARCHIVOS.length; i++) {
      var t = await almacen.tamano(ARCHIVOS[i][0]);
      tamanos[ARCHIVOS[i][0]] = t;
      if (t) bytes += t;
    }
    if (meta && meta.version === VERSION_VOZ && meta.archivos) {
      completa = ARCHIVOS.every(function (a) {
        return tamanos[a[0]] !== null && tamanos[a[0]] === meta.archivos[a[0]];
      });
    }
    return { almacen: almacen, meta: meta, bytesOcupados: bytes, descargada: completa };
  }

  var promesaAdaptador = null;
  function hayAdaptadorWebGPU() {
    if (!navigator.gpu) return Promise.resolve(false);
    if (!promesaAdaptador) {
      promesaAdaptador = navigator.gpu.requestAdapter()
        .then(function (a) { return !!a; })
        .catch(function () { return false; });
    }
    return promesaAdaptador;
  }

  async function estadoInterno() {
    var lista = almacenesPosibles();
    var mejor = null;
    for (var i = 0; i < lista.length; i++) {
      var info = await inspeccionar(lista[i]);
      if (info.descargada) { mejor = info; break; }
      if (!mejor || info.bytesOcupados > mejor.bytesOcupados) mejor = info;
    }
    var estimacion = null;
    if (navigator.storage && navigator.storage.estimate) {
      try {
        var est = await navigator.storage.estimate();
        estimacion = { uso: est.usage || 0, cuota: est.quota || 0 };
      } catch (e) { estimacion = null; }
    }
    var sop = soporte();
    sop.webgpu = await hayAdaptadorWebGPU(); // API presente no basta: adaptador real
    return {
      descargada: !!(mejor && mejor.descargada),
      bytesOcupados: mejor ? mejor.bytesOcupados : 0,
      almacenamiento: mejor && mejor.bytesOcupados > 0 ? mejor.almacen.tipo : null,
      soporte: sop,
      estimacion: estimacion,
      version: VERSION_VOZ,
      _info: mejor
    };
  }

  async function estado() {
    var e = await estadoInterno();
    delete e._info;
    return e;
  }

  /* ---------------- ZIP: directorio central y extracción selectiva ---------------- */
  // Agrupa trozos pequeños antes de escribir en OPFS: escribir de 64 en
  // 64 KB a createWritable es lentísimo; de 4 en 4 MB va fino.
  function transformadorBuffer(tamano) {
    var acumulado = [], bytes = 0;
    return new TransformStream({
      transform: function (chunk, control) {
        acumulado.push(chunk);
        bytes += chunk.length;
        if (bytes >= tamano) {
          var junto = new Uint8Array(bytes), pos = 0;
          acumulado.forEach(function (c) { junto.set(c, pos); pos += c.length; });
          acumulado = []; bytes = 0;
          control.enqueue(junto);
        }
      },
      flush: function (control) {
        if (!bytes) return;
        var junto = new Uint8Array(bytes), pos = 0;
        acumulado.forEach(function (c) { junto.set(c, pos); pos += c.length; });
        control.enqueue(junto);
      }
    });
  }

  function buscarEocd(cola) {
    var dv = new DataView(cola.buffer, cola.byteOffset, cola.byteLength);
    for (var i = cola.length - 22; i >= 0; i--) {
      if (dv.getUint32(i, true) === 0x06054b50 &&
          i + 22 + dv.getUint16(i + 20, true) === cola.length) {
        var dirTam = dv.getUint32(i + 12, true);
        var dirPos = dv.getUint32(i + 16, true);
        if (dirPos === 0xffffffff || dirTam === 0xffffffff) {
          throw new Error('Zip64 no soportado (no debería pasar con el zip oficial)');
        }
        return { total: dv.getUint16(i + 10, true), dirTam: dirTam, dirPos: dirPos };
      }
    }
    throw new Error('El zip no tiene directorio central válido');
  }

  function analizarDirectorioCentral(dir, total) {
    var dv = new DataView(dir.buffer, dir.byteOffset, dir.byteLength);
    var decodificador = new TextDecoder('utf-8');
    var entradas = [], pos = 0;
    for (var n = 0; n < total; n++) {
      if (dv.getUint32(pos, true) !== 0x02014b50) {
        throw new Error('Directorio central del zip corrupto');
      }
      var nombreTam = dv.getUint16(pos + 28, true);
      var extraTam = dv.getUint16(pos + 30, true);
      var comentarioTam = dv.getUint16(pos + 32, true);
      entradas.push({
        nombre: decodificador.decode(dir.subarray(pos + 46, pos + 46 + nombreTam)),
        metodo: dv.getUint16(pos + 10, true),
        crc: dv.getUint32(pos + 16, true),
        comprimido: dv.getUint32(pos + 20, true),
        sinComprimir: dv.getUint32(pos + 24, true),
        cabeceraLocal: dv.getUint32(pos + 42, true)
      });
      pos += 46 + nombreTam + extraTam + comentarioTam;
    }
    return entradas;
  }

  async function leerEntradasZip(blob) {
    var colaTam = Math.min(blob.size, 65557);
    var cola = new Uint8Array(await blob.slice(blob.size - colaTam).arrayBuffer());
    var eocd = buscarEocd(cola);
    var dir = new Uint8Array(
      await blob.slice(eocd.dirPos, eocd.dirPos + eocd.dirTam).arrayBuffer());
    return analizarDirectorioCentral(dir, eocd.total);
  }

  function planExtraccion(entradas) {
    var plan = ARCHIVOS.map(function (archivo) {
      var entrada = buscarEntrada(entradas, archivo[1], archivo[2]);
      if (!entrada) {
        throw new Error('El zip de la voz no contiene ' + (archivo[1] || archivo[0]));
      }
      return { destino: archivo[0], entrada: entrada };
    });
    plan.sort(function (a, b) {
      return a.entrada.cabeceraLocal - b.entrada.cabeceraLocal;
    });
    return plan;
  }

  function buscarEntrada(entradas, origen, patron) {
    for (var i = 0; i < entradas.length; i++) {
      var nombre = entradas[i].nombre;
      var sinRaiz = nombre.indexOf('/') >= 0 ? nombre.slice(nombre.indexOf('/') + 1) : nombre;
      if (patron ? patron.test(sinRaiz) : sinRaiz === origen) return entradas[i];
    }
    return null;
  }

  async function extraerEntrada(blob, entrada, destino, signal, alAvanzar) {
    var cab = new Uint8Array(await blob.slice(
      entrada.cabeceraLocal, entrada.cabeceraLocal + 30).arrayBuffer());
    var dv = new DataView(cab.buffer, cab.byteOffset, cab.byteLength);
    if (dv.getUint32(0, true) !== 0x04034b50) {
      throw new Error('Cabecera local corrupta en ' + entrada.nombre);
    }
    var inicio = entrada.cabeceraLocal + 30 +
      dv.getUint16(26, true) + dv.getUint16(28, true);
    var fuente = blob.slice(inicio, inicio + entrada.comprimido).stream();
    if (entrada.metodo === 8) {
      if (typeof DecompressionStream === 'undefined') {
        throw new Error('Este navegador no tiene DecompressionStream para inflar el zip');
      }
      fuente = fuente.pipeThrough(new DecompressionStream('deflate-raw'));
    } else if (entrada.metodo !== 0) {
      throw new Error('Método de compresión zip no soportado: ' + entrada.metodo);
    }
    var crc = 0, escritos = 0;
    var contador = new TransformStream({
      transform: function (chunk, control) {
        crc = crc32(crc, chunk);
        escritos += chunk.length;
        alAvanzar(chunk.length);
        control.enqueue(chunk);
      }
    });
    await fuente.pipeThrough(contador)
      .pipeThrough(transformadorBuffer(4194304))
      .pipeTo(destino, opcionesTuberia(signal));
    if (escritos !== entrada.sinComprimir) {
      throw new Error('Tamaño extraído incorrecto en ' + entrada.nombre);
    }
    if ((crc >>> 0) !== entrada.crc) {
      throw new Error('CRC incorrecto al extraer ' + entrada.nombre);
    }
    return escritos;
  }

  /* ---------------- Descarga / borrado ---------------- */
  function urlDescarga() {
    var local = window.__ESTUDIO_MODELOS_LOCALES__;
    if (typeof local === 'string' && local) {
      if (/\.zip($|\?)/.test(local)) return local;
      return local.replace(/\/?$/, '/') + 'Chiaki.zip';
    }
    return URL_ZIP;
  }

  // Lee el directorio central con Range sobre la cola del zip. Devuelve el
  // plan de extracción o null si el servidor no acepta Range.
  async function planRemoto(url, signal) {
    var colaTam = 65557;
    var respuesta;
    try {
      respuesta = await fetch(url, {
        signal: signal,
        headers: { Range: 'bytes=' + (PESO_BYTES - colaTam) + '-' }
      });
    } catch (e) {
      if (signal && signal.aborted) throw e;
      return null;
    }
    if (respuesta.status !== 206) {
      if (respuesta.body) { try { await respuesta.body.cancel(); } catch (e) { /* nada */ } }
      return null;
    }
    var cola = new Uint8Array(await respuesta.arrayBuffer());
    var eocd = buscarEocd(cola);
    var dir;
    var dirEnCola = eocd.dirPos - (PESO_BYTES - cola.length);
    if (dirEnCola >= 0 && dirEnCola + eocd.dirTam <= cola.length) {
      dir = cola.subarray(dirEnCola, dirEnCola + eocd.dirTam);
    } else {
      var resDir = await fetch(url, {
        signal: signal,
        headers: { Range: 'bytes=' + eocd.dirPos + '-' + (eocd.dirPos + eocd.dirTam - 1) }
      });
      if (resDir.status !== 206) return null;
      dir = new Uint8Array(await resDir.arrayBuffer());
    }
    return planExtraccion(analizarDirectorioCentral(dir, eocd.total));
  }

  // Baja el zip una vez en orden, hasheando todo y extrayendo al vuelo los
  // tramos necesarios. Sin zip temporal: el pico de disco es lo extraído.
  async function descargarExtrayendo(url, plan, almacen, onProgreso, signal) {
    var totalExtraccion = plan.reduce(function (s, p) {
      return s + p.entrada.sinComprimir;
    }, 0);
    var respuesta = await fetch(url, { signal: signal });
    if (!respuesta.ok) {
      throw new Error('Descarga de la voz fallida: HTTP ' + respuesta.status);
    }
    if (!respuesta.body) throw new Error('La descarga no llegó en streaming');
    var hash = new Sha256();
    var hecho = 0, extraido = 0, ultimoAviso = -1;
    var posicion = 0; // siguiente byte del zip por procesar
    var indice = 0;   // siguiente archivo del plan
    var actual = null; // extracción en curso
    var cabecera = null; // bytes de cabecera local acumulándose

    async function abrirExtraccion(pieza) {
      var entrada = pieza.entrada;
      if (entrada.metodo !== 8 && entrada.metodo !== 0) {
        throw new Error('Método de compresión zip no soportado: ' + entrada.metodo);
      }
      var destino = await almacen.escribir(pieza.destino);
      var estado = { crc: 0, escritos: 0 };
      var contador = new TransformStream({
        transform: function (chunk, control) {
          estado.crc = crc32(estado.crc, chunk);
          estado.escritos += chunk.length;
          extraido += chunk.length;
          control.enqueue(chunk);
        }
      });
      var inflador = entrada.metodo === 8
        ? new DecompressionStream('deflate-raw')
        : new TransformStream();
      var tuberia = inflador.readable.pipeThrough(contador)
        .pipeThrough(transformadorBuffer(4194304))
        .pipeTo(destino, opcionesTuberia(signal));
      tuberia.catch(function () { /* se relanza al cerrar la pieza */ });
      return {
        pieza: pieza, escritor: inflador.writable.getWriter(),
        tuberia: tuberia, estado: estado,
        quedan: entrada.comprimido, saltar: 0
      };
    }

    async function cerrarExtraccion() {
      await actual.escritor.close();
      await actual.tuberia;
      var entrada = actual.pieza.entrada;
      if (actual.estado.escritos !== entrada.sinComprimir) {
        throw new Error('Tamaño extraído incorrecto en ' + entrada.nombre);
      }
      if ((actual.estado.crc >>> 0) !== entrada.crc) {
        throw new Error('CRC incorrecto al extraer ' + entrada.nombre);
      }
      actual = null;
      indice++;
    }

    var lector = respuesta.body.getReader();
    for (;;) {
      var trozo = await lector.read();
      if (trozo.done) break;
      comprobarAbortado(signal);
      hash.update(trozo.value);
      hecho += trozo.value.length;
      var datos = trozo.value, desplazamiento = 0;
      while (desplazamiento < datos.length) {
        if (!actual && indice >= plan.length) {
          posicion += datos.length - desplazamiento;
          desplazamiento = datos.length;
          break;
        }
        if (!actual) {
          var siguiente = plan[indice].entrada.cabeceraLocal;
          if (posicion < siguiente) {
            var salto = Math.min(siguiente - posicion, datos.length - desplazamiento);
            posicion += salto;
            desplazamiento += salto;
            continue;
          }
          // En la cabecera local: acumula 30 B para saber dónde empiezan
          // los datos (nombre + extra pueden variar respecto al central).
          if (!cabecera) cabecera = new Uint8Array(0);
          var faltaCab = 30 - cabecera.length;
          var tomarCab = Math.min(faltaCab, datos.length - desplazamiento);
          var junta = new Uint8Array(cabecera.length + tomarCab);
          junta.set(cabecera);
          junta.set(datos.subarray(desplazamiento, desplazamiento + tomarCab),
            cabecera.length);
          cabecera = junta;
          posicion += tomarCab;
          desplazamiento += tomarCab;
          if (cabecera.length < 30) break;
          var dv = new DataView(cabecera.buffer);
          if (dv.getUint32(0, true) !== 0x04034b50) {
            throw new Error('Cabecera local corrupta en ' + plan[indice].entrada.nombre);
          }
          actual = await abrirExtraccion(plan[indice]);
          actual.saltar = dv.getUint16(26, true) + dv.getUint16(28, true);
          cabecera = null;
          continue;
        }
        if (actual.saltar > 0) {
          var salto2 = Math.min(actual.saltar, datos.length - desplazamiento);
          actual.saltar -= salto2;
          posicion += salto2;
          desplazamiento += salto2;
          continue;
        }
        var tomar = Math.min(actual.quedan, datos.length - desplazamiento);
        if (tomar > 0) {
          await actual.escritor.write(
            datos.subarray(desplazamiento, desplazamiento + tomar));
          actual.quedan -= tomar;
          posicion += tomar;
          desplazamiento += tomar;
        }
        if (actual.quedan === 0) await cerrarExtraccion();
      }
      if (hecho - ultimoAviso >= 1048576 || hecho === PESO_BYTES) {
        ultimoAviso = hecho;
        emitir(onProgreso, {
          fase: 'descarga', hecho: hecho, total: PESO_BYTES,
          extraido: extraido, totalExtraccion: totalExtraccion
        });
      }
    }
    if (actual || indice < plan.length) {
      throw new Error('La descarga terminó antes de extraer toda la voz');
    }
    return { hecho: hecho, sha: hash.hex(), extraido: extraido,
      totalExtraccion: totalExtraccion };
  }

  async function descargar(a, b) {
    var opciones = (typeof a === 'function')
      ? Object.assign({}, b || {}, { onProgreso: a })
      : (a || {});
    var onProgreso = opciones.onProgreso;
    var signal = opciones.signal || null;
    if (operacionEnCurso) {
      throw new Error('Ya hay una operación en curso: ' + operacionEnCurso);
    }
    var previo = await estadoInterno();
    if (previo.descargada && !opciones.forzar) {
      var ya = await estado();
      ya.yaEstaba = true;
      return ya;
    }
    var lista = almacenesPosibles();
    if (!lista.length) {
      throw new Error('Este navegador no ofrece OPFS ni Cache Storage para guardar la voz');
    }
    if (!soporte().descompresion) {
      throw new Error('Este navegador no tiene DecompressionStream para extraer la voz');
    }
    var almacen = lista[0];
    operacionEnCurso = 'descarga';
    try {
      comprobarAbortado(signal);
      if (navigator.storage && navigator.storage.persist) {
        try { await navigator.storage.persist(); } catch (e) { /* opcional */ }
      }
      await almacen.borrarTodo();
      var url = urlDescarga();
      var sha, tamanos;
      var planPrevio = await planRemoto(url, signal);
      if (planPrevio) {
        // Vía principal: descarga + extracción en streaming, sin temporal.
        var enStreaming = await descargarExtrayendo(
          url, planPrevio, almacen, onProgreso, signal);
        emitir(onProgreso, { fase: 'verificacion', hecho: 0, total: PESO_BYTES });
        comprobarAbortado(signal);
        if (enStreaming.hecho !== PESO_BYTES) {
          throw new Error('La voz descargada pesa ' + enStreaming.hecho +
            ' B y debería pesar ' + PESO_BYTES + ' B');
        }
        sha = enStreaming.sha;
        if (sha !== SHA256_ZIP) {
          throw new Error('SHA-256 de la voz incorrecto; descarga corrupta, inténtalo de nuevo');
        }
        emitir(onProgreso,
          { fase: 'verificacion', hecho: PESO_BYTES, total: PESO_BYTES });
        emitir(onProgreso, { fase: 'extraccion',
          hecho: enStreaming.extraido, total: enStreaming.totalExtraccion });
        tamanos = {};
        planPrevio.forEach(function (p) {
          tamanos[p.destino] = p.entrada.sinComprimir;
        });
      } else {
      // Vía clásica sin Range: temporal, verificación y extracción.
      var respuesta = await fetch(url, { signal: signal });
      if (!respuesta.ok) {
        throw new Error('Descarga de la voz fallida: HTTP ' + respuesta.status);
      }
      if (!respuesta.body) throw new Error('La descarga no llegó en streaming');
      var totalDescarga = Number(respuesta.headers.get('content-length')) || PESO_BYTES;
      var hash = new Sha256();
      var hecho = 0, ultimoAviso = -1;
      var flujoBuffer = transformadorBuffer(4194304);
      var tuberiaTemporal = flujoBuffer.readable.pipeTo(
        await almacen.escribir(RUTA_TEMPORAL), opcionesTuberia(signal));
      tuberiaTemporal.catch(function () { /* se relanza al cerrar */ });
      var escritor = flujoBuffer.writable.getWriter();
      var lector = respuesta.body.getReader();
      try {
        for (;;) {
          var trozo = await lector.read();
          if (trozo.done) break;
          comprobarAbortado(signal);
          hash.update(trozo.value);
          hecho += trozo.value.length;
          await escritor.write(trozo.value);
          if (hecho - ultimoAviso >= 1048576 || hecho === totalDescarga) {
            ultimoAviso = hecho;
            emitir(onProgreso, { fase: 'descarga', hecho: hecho, total: totalDescarga });
          }
        }
        await escritor.close();
        await tuberiaTemporal;
      } catch (e) {
        try { await escritor.abort(e); } catch (e2) { /* ya cerrado */ }
        throw e;
      }
      // 2) Verificación (el hash ya viene calculado de la descarga).
      emitir(onProgreso, { fase: 'verificacion', hecho: 0, total: PESO_BYTES });
      comprobarAbortado(signal);
      if (hecho !== PESO_BYTES) {
        throw new Error('La voz descargada pesa ' + hecho + ' B y debería pesar ' +
          PESO_BYTES + ' B');
      }
      sha = hash.hex();
      if (sha !== SHA256_ZIP) {
        throw new Error('SHA-256 de la voz incorrecto; descarga corrupta, inténtalo de nuevo');
      }
      emitir(onProgreso, { fase: 'verificacion', hecho: PESO_BYTES, total: PESO_BYTES });
      // 3) Extracción selectiva a OPFS/Cache y borrado del temporal.
      var blobZip = await almacen.leer(RUTA_TEMPORAL);
      if (!blobZip) throw new Error('No se pudo releer el zip temporal');
      var entradas = await leerEntradasZip(blobZip);
      var plan = planExtraccion(entradas);
      var totalExtraccion = plan.reduce(function (s, p) {
        return s + p.entrada.sinComprimir;
      }, 0);
      var extraido = 0, ultimoAvisoEx = -1;
      tamanos = {};
      for (var i = 0; i < plan.length; i++) {
        comprobarAbortado(signal);
        var destino = await almacen.escribir(plan[i].destino);
        tamanos[plan[i].destino] = await extraerEntrada(
          blobZip, plan[i].entrada, destino, signal, function (n) {
            extraido += n;
            if (extraido - ultimoAvisoEx >= 1048576 || extraido === totalExtraccion) {
              ultimoAvisoEx = extraido;
              emitir(onProgreso, {
                fase: 'extraccion', hecho: extraido, total: totalExtraccion
              });
            }
          });
      }
      }
      var meta = {
        version: VERSION_VOZ,
        sha256: sha,
        credito: CREDITO,
        descargadoEn: new Date().toISOString(),
        almacenamiento: almacen.tipo,
        archivos: tamanos
      };
      var escritorMeta = (await almacen.escribir(RUTA_META)).getWriter();
      await escritorMeta.write(new TextEncoder().encode(JSON.stringify(meta)));
      await escritorMeta.close();
      await almacen.borrar(RUTA_TEMPORAL);
      var resultado = await estado();
      resultado.yaEstaba = false;
      resultado.sha256 = sha;
      return resultado;
    } catch (e) {
      // Sin reanudación: no dejar cientos de MB huérfanos tras un fallo.
      try { await almacen.borrarTodo(); } catch (e2) { /* limpieza best-effort */ }
      if (e && e.name === 'QuotaExceededError') {
        throw new Error('Sin espacio para la voz: el navegador no concede ' +
          'cuota suficiente para unos 515 MB. Libera espacio o instala la ' +
          'app como PWA y vuelve a intentarlo.');
      }
      throw e;
    } finally {
      operacionEnCurso = null;
    }
  }

  async function borrar() {
    if (operacionEnCurso) {
      throw new Error('Ya hay una operación en curso: ' + operacionEnCurso);
    }
    operacionEnCurso = 'borrado';
    try {
      var previo = await estadoInterno();
      var lista = almacenesPosibles();
      for (var i = 0; i < lista.length; i++) await lista[i].borrarTodo();
      return { borrada: true, bytesLiberados: previo.bytesOcupados };
    } finally {
      operacionEnCurso = null;
    }
  }

  /* ---------------- Español: sílabas, acentos, sinalefa, fonemas ----------------
   * Puerto de spanish.py + melody.py (fit/spread/split_lines) de midi2voice. */
  var SIN_ACENTO = { 'á': 'a', 'é': 'e', 'í': 'i', 'ó': 'o', 'ú': 'u' };
  var FUERTES = 'aeoáéó';
  var VOCALES = 'aeiouáéíóúü';
  var GRUPOS = {};
  'pbcgfkt'.split('').forEach(function (a) {
    'rl'.split('').forEach(function (b) { GRUPOS[a + b] = true; });
  });
  ['dr', 'ch', 'll', 'rr'].forEach(function (g) { GRUPOS[g] = true; });
  var NO_ACENTUADAS = {};
  ('el la los las lo un una de del al a en con por para sin y e o u que porque si ' +
   'como cuando mi tu su mis tus sus me te se le les nos ni pero')
    .split(' ').forEach(function (w) { NO_ACENTUADAS[w] = true; });

  function silabificar(palabra) {
    if (palabra.indexOf('-') >= 0) {
      return palabra.split('-').filter(function (p) { return p; });
    }
    if (palabra === 'y') return ['y'];
    var n = palabra.length, esVocal = [];
    for (var i = 0; i < n; i++) {
      var c = palabra[i];
      var muda = c === 'u' && i > 0 &&
        (palabra[i - 1] === 'q' ||
         (palabra[i - 1] === 'g' && i + 1 < n && 'eiéí'.indexOf(palabra[i + 1]) >= 0));
      var yFinal = c === 'y' && i === n - 1 && i > 0 && VOCALES.indexOf(palabra[i - 1]) >= 0;
      esVocal.push((VOCALES.indexOf(c) >= 0 && !muda) || yFinal);
    }
    var nucleos = [];
    for (i = 0; i < n; i++) {
      if (!esVocal[i]) continue;
      if (nucleos.length && nucleos[nucleos.length - 1][1] === i) {
        var a = palabra[i - 1], b = palabra[i];
        var hiato = (FUERTES.indexOf(a) >= 0 && FUERTES.indexOf(b) >= 0) || a === b ||
          ('íú'.indexOf(a) >= 0 && FUERTES.indexOf(b) >= 0) ||
          ('íú'.indexOf(b) >= 0 && FUERTES.indexOf(a) >= 0);
        if (!hiato) { nucleos[nucleos.length - 1][1] = i + 1; continue; }
      }
      nucleos.push([i, i + 1]);
    }
    if (!nucleos.length) {
      throw new Error('No se puede dividir «' + palabra + '» en sílabas. Escríbela como suena.');
    }
    var cortes = [0];
    for (i = 0; i + 1 < nucleos.length; i++) {
      var fin = nucleos[i][1], inicio = nucleos[i + 1][0];
      var medio = palabra.slice(fin, inicio);
      var pelado = medio.replace(/([qg])u$/, '$1');
      var ataque = !pelado ? 0 : (GRUPOS[pelado.slice(-2)] ? 2 : 1);
      cortes.push(inicio - (medio.length - pelado.length) - ataque);
    }
    cortes.push(n);
    var partes = [];
    for (i = 0; i + 1 < cortes.length; i++) partes.push(palabra.slice(cortes[i], cortes[i + 1]));
    return partes;
  }

  function sinAcentos(texto) {
    return texto.replace(/[áéíóú]/g, function (c) { return SIN_ACENTO[c]; });
  }
  function plano(parte, inicial) {
    parte = parte.replace(/gü(?=[eiéí])/g, 'gw').replace(/ü/g, 'u');
    parte = sinAcentos(parte);
    return (inicial && /^r[aeiou]/.test(parte)) ? 'r' + parte : parte;
  }

  // Una línea -> [{ token, acento, pegamento }] (pegamento = coste de cantar
  // esta sílaba junto a la anterior por sinalefa; null si no se puede).
  function fila(linea) {
    if (/\d/.test(linea)) {
      throw new Error('Escribe los números con palabras: ' + linea.trim());
    }
    var resultado = [], finAbierto = false;
    var palabras = linea.toLowerCase().match(/[a-záéíóúüñ-]+|_/g) || [];
    palabras.forEach(function (palabra) {
      if (palabra === '_') {
        resultado.push({ token: '_', acento: false, pegamento: null });
        finAbierto = false;
        return;
      }
      var partes = palabra.replace(/-/g, '') ? silabificar(palabra) : [];
      if (!partes.length) return;
      var letras = palabra.replace(/-/g, '');
      var marcadas = [];
      partes.forEach(function (p, idx) { if (/[áéíóú]/.test(p)) marcadas.push(idx); });
      var n = partes.length;
      var k = marcadas.length ? marcadas[0]
        : (n === 1 || 'aeiouns'.indexOf(letras[letras.length - 1]) < 0) ? n - 1 : n - 2;
      partes.forEach(function (parte, idx) {
        var acento = idx === k && !NO_ACENTUADAS[letras];
        var empiezaVocal = /^(?:h?[aeiouáéíóúü]|y$)/.test(parte);
        var pegamento = null;
        if (empiezaVocal && idx === 0 && finAbierto && resultado.length) {
          var primera = sinAcentos(parte.replace(/^h+/, '')[0]);
          var anterior = resultado[resultado.length - 1];
          var misma = primera === anterior.token[anterior.token.length - 1];
          pegamento = 0.4 * (acento && anterior.acento ? 1 : 0) +
            0.2 * (acento ? 1 : 0) - 0.1 * (misma ? 1 : 0);
        } else if (empiezaVocal && idx > 0 &&
                   VOCALES.indexOf(partes[idx - 1][partes[idx - 1].length - 1]) >= 0) {
          pegamento = 2;
        }
        resultado.push({ token: plano(parte, idx === 0), acento: acento, pegamento: pegamento });
      });
      finAbierto = (VOCALES + 'y').indexOf(palabra[palabra.length - 1]) >= 0;
    });
    return resultado;
  }

  function unir(a, b) {
    function vocal(s) { return s === 'y' ? 'i' : s.replace(/y$/, 'i'); }
    return vocal(a) + vocal(b).replace(/^h+/, '');
  }

  // Notas largas sobre sílabas acentuadas (spread de melody.py).
  function repartir(acentos, notas) {
    var n = acentos.length, m = notas.length;
    var mejor = [];
    for (var i = 0; i <= n; i++) mejor.push(new Array(m + 1).fill(null));
    mejor[n][m] = { puntuacion: 0, cuentas: [] };
    function compararCuentas(x, y) {
      for (var j = 0; j < Math.min(x.length, y.length); j++) {
        if (x[j] !== y[j]) return x[j] - y[j];
      }
      return x.length - y.length;
    }
    for (i = n - 1; i >= 0; i--) {
      for (var j = i; j <= m - (n - i); j++) {
        var duracion = notas[j][1] - notas[j][0];
        var bonus = (i > 0 && acentos[i - 1]) ? 0.03 : (acentos[i] ? 0.02 : 0);
        var elegida = null;
        for (var k = j + 1; k <= m; k++) {
          if (!mejor[i + 1][k]) continue;
          var opcion = {
            puntuacion: mejor[i + 1][k].puntuacion + bonus * (k - j - 1),
            cuentas: [k - j].concat(mejor[i + 1][k].cuentas)
          };
          if (!elegida || opcion.puntuacion > elegida.puntuacion ||
              (opcion.puntuacion === elegida.puntuacion &&
               compararCuentas(opcion.cuentas, elegida.cuentas) > 0)) {
            elegida = opcion;
          }
        }
        mejor[i][j] = {
          puntuacion: elegida.puntuacion + duracion * (acentos[i] ? 1 : -0.5),
          cuentas: elegida.cuentas
        };
      }
    }
    return mejor[0][0].cuentas;
  }

  // Qué notas van a cada línea, prefiriendo silencios y notas largas como límite.
  function repartirLineas(filas, notas) {
    function limite(j) {
      if (j === notas.length) return 0;
      var fin = notas[j - 1][1], inicio = notas[j - 1][0];
      return -3 * (notas[j][0] - fin > 0.12 ? 1 : 0) - Math.min(2, (fin - inicio) * 3);
    }
    var mejor = { 0: { coste: 0, cortes: [0] } };
    filas.forEach(function (filaActual) {
      var maximo = filaActual.length;
      var minimo = maximo - filaActual.filter(function (s) {
        return s.pegamento !== null;
      }).length;
      var habitual = maximo - filaActual.filter(function (s) {
        return s.pegamento !== null && s.pegamento < 1;
      }).length;
      var paso = {};
      Object.keys(mejor).forEach(function (aTexto) {
        var a = Number(aTexto), base = mejor[aTexto];
        for (var b = a + minimo; b <= notas.length; b++) {
          var k = b - a;
          var c = base.coste + limite(b) +
            (k > maximo ? 0.5 * (k - maximo) : 0.15 * Math.abs(k - habitual));
          if (!(b in paso) || c < paso[b].coste) {
            paso[b] = { coste: c, cortes: base.cortes.concat([b]) };
          }
        }
      });
      mejor = paso;
    });
    if (!(notas.length in mejor)) {
      var minimoTotal = filas.reduce(function (s, f) {
        return s + f.length - f.filter(function (x) { return x.pegamento !== null; }).length;
      }, 0);
      throw new Error('La letra necesita al menos ' + minimoTotal +
        ' notas y la melodía tiene ' + notas.length);
    }
    return mejor[notas.length].cortes;
  }

  // filas + notas -> [{ token, notas: [[inicio, fin, midi], ...] }]
  function ajustar(filas, notas) {
    filas = filas.filter(function (f) { return f.length; });
    if (!filas.length) throw new Error('Letra vacía');
    var cortes = repartirLineas(filas, notas);
    var grupos = [];
    filas.forEach(function (filaActual, indice) {
      var a = cortes[indice], b = cortes[indice + 1];
      var sobran = Math.max(0, filaActual.length - (b - a));
      var pegadas = {};
      filaActual.map(function (s, i) { return { i: i, coste: s.pegamento }; })
        .filter(function (x) { return x.coste !== null; })
        .sort(function (x, y) { return x.coste - y.coste; })
        .slice(0, sobran)
        .forEach(function (x) { pegadas[x.i] = true; });
      var linea = [];
      filaActual.forEach(function (s, i) {
        if (pegadas[i]) {
          var anterior = linea[linea.length - 1];
          linea[linea.length - 1] = {
            token: unir(anterior.token, s.token),
            acento: anterior.acento || s.acento,
            pegamento: null
          };
        } else {
          linea.push(s);
        }
      });
      if (linea[0].token === '_') {
        throw new Error('Una línea no puede empezar por «_»');
      }
      var en = a;
      var cuentas = repartir(linea.map(function (s) { return s.acento; }),
        notas.slice(a, b));
      linea.forEach(function (s, i) {
        var cuenta = cuentas[i];
        if (s.token === '_') {
          grupos[grupos.length - 1].notas =
            grupos[grupos.length - 1].notas.concat(notas.slice(en, en + cuenta));
        } else {
          grupos.push({ token: s.token, notas: notas.slice(en, en + cuenta) });
        }
        en += cuenta;
      });
    });
    return grupos;
  }

  var DIGRAFOS = [['ch', ['ch']], ['ll', ['LL']], ['rr', ['rr']], ['qu', ['k']],
    ['gu', ['g']], ['ñ', ['nJ']], ['x', ['k', 's']]];
  var SIMPLES = { b: 'b', v: 'b', d: 'd', f: 'f', g: 'g', j: 'x', k: 'k', l: 'l',
    m: 'm', n: 'n', p: 'p', r: 'r', s: 's', t: 't', z: 's', w: 'w', y: 'LL' };

  function consonantes(texto, vocal) {
    var salida = [], i = 0;
    while (i < texto.length) {
      var digrafo = null;
      for (var d = 0; d < DIGRAFOS.length; d++) {
        if (texto.startsWith(DIGRAFOS[d][0], i)) { digrafo = DIGRAFOS[d]; break; }
      }
      if (digrafo) {
        salida = salida.concat(digrafo[1]);
        i += digrafo[0].length;
        continue;
      }
      var c = texto[i];
      var siguiente = i + 1 < texto.length ? texto[i + 1] : vocal;
      var suave = siguiente && 'ei'.indexOf(siguiente) >= 0;
      if (c === 'c') salida.push(suave ? 's' : 'k');
      else if (c === 'g' && suave) salida.push('x');
      else if (c !== 'h') {
        if (!(c in SIMPLES)) throw new Error('No sé pronunciar la letra «' + c + '»');
        salida.push(SIMPLES[c]);
      }
      i += 1;
    }
    return salida;
  }

  // Sílaba -> fonemas antes de la vocal principal, la vocal y los de después.
  function dividirSilaba(silaba) {
    var s = silaba === 'y' ? 'i' : silaba;
    var m = /^((?:qu|gu(?=[ei])|[^aeiou])*)([aeiou]+)([^aeiou]*)$/.exec(s);
    if (!m) throw new Error('No sé pronunciar la sílaba «' + silaba + '»');
    var ataque = m[1], nucleo = m[2], coda = m[3];
    if (coda === 'y') { nucleo += 'i'; coda = ''; }
    nucleo = nucleo.replace(/(.)\1+/g, '$1');
    var apertura = { a: 2, e: 1, o: 1, i: 0, u: 0 };
    var tope = Math.max.apply(null, nucleo.split('').map(function (v) { return apertura[v]; }));
    var k = nucleo.split('').findIndex(function (v) { return apertura[v] === tope; });
    if (tope === 0) k = nucleo.length - 1;
    var semivocal = { i: 'y', e: 'y', u: 'w', o: 'w' };
    var cierre = { i: 'I', u: 'U' };
    return {
      antes: consonantes(ataque, nucleo[0]).concat(
        nucleo.slice(0, k).split('').map(function (v) { return semivocal[v]; })),
      vocal: nucleo[k],
      despues: nucleo.slice(k + 1).split('').map(function (v) {
        return cierre[v] || v;
      }).concat(consonantes(coda, ''))
    };
  }

  // grupos [{token, notas}] -> [{antes, vocal, despues, notas}] con fonemas es/*
  function fonemizar(grupos) {
    var resultado = [], ultimo = null, finAnterior = null;
    grupos.forEach(function (grupo) {
      var partes = dividirSilaba(grupo.token);
      var antes = partes.antes, vocal = partes.vocal, despues = partes.despues;
      if (finAnterior === null || grupo.notas[0][0] - finAnterior > 0.05) ultimo = null;
      if (antes.length) {
        var c = antes[0];
        if (c === 'r' && (ultimo === null || 'nls'.indexOf(ultimo) >= 0)) antes[0] = 'rr';
        if ('bdg'.indexOf(c) >= 0 && ultimo !== null && 'mn'.indexOf(ultimo) < 0 &&
            !(c === 'd' && ultimo === 'l')) {
          antes[0] = c.toUpperCase(); // lenición: B, D, G aproximantes
        }
        antes = antes.map(function (p) { return p === 'LL' ? 'sh' : p; }); // yeísmo
      }
      var es = function (lista) {
        return lista.map(function (p) { return 'es/' + p; });
      };
      resultado.push({
        antes: es(antes), vocal: 'es/' + vocal, despues: es(despues),
        notas: grupo.notas
      });
      var cola = despues.length ? despues : [vocal];
      ultimo = cola[cola.length - 1];
      finAnterior = grupo.notas[grupo.notas.length - 1][1];
    });
    return resultado;
  }

  /* ---------------- ONNX Runtime Web (carga perezosa desde CDN fijado) ---------------- */
  var promesaOrt = null;
  async function cargarOrt(proveedorSolicitado) {
    if (window.ort && window.ort.InferenceSession) return window.ort;
    if (promesaOrt) return promesaOrt;
    var usarWebGPU = proveedorSolicitado === 'webgpu' ||
      (proveedorSolicitado !== 'wasm' && await hayAdaptadorWebGPU());
    if (window.ort && window.ort.InferenceSession) return window.ort;
    if (promesaOrt) return promesaOrt;
    promesaOrt = new Promise(function (resolver, rechazar) {
      var script = document.createElement('script');
      script.src = ORT_BASE + (usarWebGPU ? 'ort.webgpu.min.js' : 'ort.wasm.min.js');
      script.async = true;
      script.onload = function () {
        if (window.ort && window.ort.InferenceSession) resolver(window.ort);
        else rechazar(new Error('onnxruntime-web cargó pero no expuso window.ort'));
      };
      script.onerror = function () {
        promesaOrt = null;
        rechazar(new Error('No se pudo cargar onnxruntime-web ' + ORT_VERSION +
          ' desde jsDelivr'));
      };
      document.head.appendChild(script);
    }).then(function (ort) {
      ort.env.wasm.wasmPaths = ORT_BASE;
      // Multihilo WASM solo con aislamiento cross-origin (COOP/COEP).
      ort.env.wasm.numThreads = window.crossOriginIsolated
        ? Math.min(4, navigator.hardwareConcurrency || 1) : 1;
      if (ort.env.webgpu) ort.env.webgpu.powerPreference = 'high-performance';
      return ort;
    });
    return promesaOrt;
  }

  function tensorI64(valores, dims) {
    return { tipo: 'int64', datos: BigInt64Array.from(valores, function (v) {
      return BigInt(Math.round(v));
    }), dims: dims };
  }
  function tensorF32(valores, dims) {
    return { tipo: 'float32',
      datos: valores instanceof Float32Array ? valores : Float32Array.from(valores),
      dims: dims };
  }
  function tensorBool(valores, dims) {
    return { tipo: 'bool', datos: Uint8Array.from(valores, function (v) {
      return v ? 1 : 0;
    }), dims: dims };
  }
  function repetirEmbed(emb, n) {
    var salida = new Float32Array(emb.length * n);
    for (var i = 0; i < n; i++) salida.set(emb, i * emb.length);
    return tensorF32(salida, [1, n, emb.length]);
  }

  // Crea la sesión, ejecuta una vez, copia las salidas a CPU y libera la
  // sesión antes de volver: los modelos nunca conviven en memoria.
  async function ejecutarModelo(ctx, ruta, entradas) {
    comprobarAbortado(ctx.signal);
    var blob = await ctx.almacen.leer(ruta);
    if (!blob) throw new Error('Falta el archivo de la voz ' + ruta + '; vuelve a descargarla');
    var url = URL.createObjectURL(blob);
    var intentos;
    if (ctx.proveedorSolicitado === 'wasm') intentos = ['wasm'];
    else if (ctx.proveedorSolicitado === 'webgpu') intentos = ['webgpu'];
    else intentos = (navigator.gpu && !ctx.sinWebGPU) ? ['webgpu', 'wasm'] : ['wasm'];
    try {
      for (var i = 0; i < intentos.length; i++) {
        var proveedor = intentos[i];
        var sesion = null, tensores = [];
        try {
          sesion = await ctx.ort.InferenceSession.create(url, {
            executionProviders: [proveedor],
            logSeverityLevel: 3
          });
          var feeds = {};
          Object.keys(entradas).forEach(function (nombre) {
            var e = entradas[nombre];
            var t = new ctx.ort.Tensor(e.tipo, e.datos, e.dims);
            tensores.push(t);
            feeds[nombre] = t;
          });
          var salidasCrudas = await sesion.run(feeds);
          var salidas = {};
          var nombres = Object.keys(salidasCrudas);
          for (var j = 0; j < nombres.length; j++) {
            var tensor = salidasCrudas[nombres[j]];
            var datos = await tensor.getData();
            salidas[nombres[j]] = {
              datos: datos.slice ? datos.slice() : datos,
              dims: tensor.dims.slice(),
              tipo: tensor.type
            };
            if (tensor.dispose) tensor.dispose();
          }
          return { salidas: salidas, proveedor: proveedor };
        } catch (e) {
          if (proveedor === 'webgpu' && intentos.length > 1) {
            ctx.sinWebGPU = true;
            if (window.console && console.warn) {
              console.warn('[EstudioDiffSinger] WebGPU falló en ' + ruta +
                ' (' + (e && e.message) + '); sigo con WASM');
            }
            continue;
          }
          throw new Error('Fallo ejecutando ' + ruta + ' con ' + proveedor +
            ': ' + (e && e.message ? e.message : e));
        } finally {
          tensores.forEach(function (t) { if (t.dispose) t.dispose(); });
          if (sesion && sesion.release) {
            try { await sesion.release(); } catch (e) { /* liberar best-effort */ }
          }
        }
      }
      throw new Error('Sin proveedor disponible para ' + ruta);
    } finally {
      URL.revokeObjectURL(url);
    }
  }

  /* ---------------- Pipeline de una frase (phrase() de chiaki.py) ---------------- */
  function framesDe(segundos) {
    var salida = [], acumulado = 0, bordeAnterior = 0;
    segundos.forEach(function (s) {
      acumulado += s;
      var borde = Math.floor(acumulado * FPS + 0.5);
      salida.push(borde - bordeAnterior);
      bordeAnterior = borde;
    });
    return salida;
  }

  async function etapa(ctx, nombre, indiceFrase, totalFrases, trabajo) {
    emitir(ctx.onProgreso, { fase: nombre, hecho: indiceFrase, total: totalFrases });
    var t0 = performance.now();
    var resultado = await trabajo();
    ctx.tiempos[nombre] += performance.now() - t0;
    if (resultado && resultado.proveedor) {
      var previo = ctx.proveedoresPorEtapa[nombre];
      ctx.proveedoresPorEtapa[nombre] =
        (previo && previo !== resultado.proveedor) ? 'wasm' : resultado.proveedor;
    }
    return resultado;
  }

  async function frase(ctx, silabas, pasos, indiceFrase, totalFrases) {
    // Las palabras empiezan en la vocal; las consonantes de ataque van con
    // la palabra anterior (así lo hace midi2voice y así espera el modelo).
    var palabras = [['SP'].concat(silabas[0].antes)];
    silabas.forEach(function (s, i) {
      palabras.push([s.vocal].concat(s.despues,
        i + 1 < silabas.length ? silabas[i + 1].antes : []));
    });
    palabras.push(['SP']);
    var inicios = silabas.map(function (s) { return s.notas[0][0]; });
    var fin = silabas[silabas.length - 1].notas[
      silabas[silabas.length - 1].notas.length - 1][1];
    var origen = inicios[0] - PAD;
    var ataque = silabas[0].antes.length ? 0.03 + 0.08 * silabas[0].antes.length : 0;
    var primera = silabas[0].notas[0];
    inicios[0] += Math.min(Math.max(0, ataque - inicios[0]),
      0.4 * (primera[1] - primera[0]));
    var durPalabra = framesDe(
      [origen].concat(inicios, [fin, fin + PAD])
        .slice(1).map(function (v, i, arr) {
          return v - [origen].concat(inicios, [fin, fin + PAD])[i];
        }));
    var fonemas = [];
    palabras.forEach(function (p) { fonemas = fonemas.concat(p); });
    var tokens = fonemas.map(function (p) {
      if (!(p in ctx.ids)) throw new Error('Fonema no presente en la voz: ' + p);
      return ctx.ids[p];
    });
    var idiomas = fonemas.map(function (p) {
      return p.indexOf('/') >= 0 ? ctx.lang[p.split('/')[0]] : 0;
    });
    var tonos = [silabas[0].notas[0][2]]
      .concat(silabas.map(function (s) { return s.notas[0][2]; }),
        [silabas[silabas.length - 1].notas[
          silabas[silabas.length - 1].notas.length - 1][2]]);
    var division = palabras.map(function (p) { return p.length; });
    var tokensT = tensorI64(tokens, [1, tokens.length]);
    var idiomasT = tensorI64(idiomas, [1, idiomas.length]);

    // --- Duraciones por fonema ---
    var dur = await etapa(ctx, 'duracion', indiceFrase, totalFrases, async function () {
      var ling = await ejecutarModelo(ctx, 'modelos/linguistic-dur.onnx', {
        tokens: tokensT, languages: idiomasT,
        word_div: tensorI64(division, [1, division.length]),
        word_dur: tensorI64(durPalabra, [1, durPalabra.length])
      });
      var phMidi = [];
      tonos.forEach(function (tono, i) {
        for (var j = 0; j < division[i]; j++) phMidi.push(tono);
      });
      var pred = await ejecutarModelo(ctx, 'modelos/dur.onnx', {
        encoder_out: { tipo: 'float32', datos: ling.salidas.encoder_out.datos,
          dims: ling.salidas.encoder_out.dims },
        x_masks: { tipo: 'bool', datos: ling.salidas.x_masks.datos,
          dims: ling.salidas.x_masks.dims },
        ph_midi: tensorI64(phMidi, [1, phMidi.length]),
        spk_embed: repetirEmbed(ctx.emb.dur, fonemas.length)
      });
      return { prediccion: pred.salidas.ph_dur_pred.datos, proveedor: pred.proveedor };
    });
    var phDur = [], pos = 0;
    division.forEach(function (n, k) {
      var total = durPalabra[k], p = [], suma = 0;
      for (var i = 0; i < n; i++) {
        p.push(Math.max(dur.prediccion[pos + i], 1));
        suma += p[i];
      }
      if (k === 0) {
        p[0] = Math.max(1, total - p.slice(1).reduce(function (s, v) { return s + v; }, 0));
        suma = p.reduce(function (s, v) { return s + v; }, 0);
      }
      var acumulado = 0, bordeAnterior = 0;
      p.forEach(function (v) {
        acumulado += v;
        var borde = Math.round(acumulado / suma * total);
        phDur.push(borde - bordeAnterior);
        bordeAnterior = borde;
      });
      pos += n;
    });
    // El modelo de duraciones quiere contexto largo; los demás no.
    var cabeza = Math.max(0, Math.min(phDur[0] - EDGE, Math.round(PAD * FPS) - 1));
    var cola = Math.max(0, phDur[phDur.length - 1] - EDGE);
    phDur[0] -= cabeza;
    phDur[phDur.length - 1] -= cola;
    origen += cabeza / FPS;
    var totalFrames = phDur.reduce(function (s, v) { return s + v; }, 0);
    var phDurT = tensorI64(phDur, [1, phDur.length]);

    // --- Pitch (difusión) ---
    var notasFrase = [];
    silabas.forEach(function (s) { notasFrase = notasFrase.concat(s.notas); });
    var segundosNota = [PAD], midiNota = [notasFrase[0][2]];
    notasFrase.forEach(function (nota, j) {
      var parada = j + 1 < notasFrase.length ? notasFrase[j + 1][0] : nota[1];
      segundosNota.push(parada - nota[0]);
      midiNota.push(nota[2]);
    });
    segundosNota.push(PAD);
    midiNota.push(notasFrase[notasFrase.length - 1][2]);
    var durNota = framesDe(segundosNota);
    durNota[0] -= cabeza;
    durNota[durNota.length - 1] +=
      totalFrames - durNota.reduce(function (s, v) { return s + v; }, 0);

    var pitchRes = await etapa(ctx, 'pitch', indiceFrase, totalFrases, async function () {
      var ling = await ejecutarModelo(ctx, 'modelos/linguistic-pitch.onnx', {
        tokens: tokensT, languages: idiomasT, ph_dur: phDurT
      });
      var plano60 = new Float32Array(totalFrames).fill(60);
      var unos = new Float32Array(totalFrames).fill(1);
      var pred = await ejecutarModelo(ctx, 'modelos/pitch.onnx', {
        encoder_out: { tipo: 'float32', datos: ling.salidas.encoder_out.datos,
          dims: ling.salidas.encoder_out.dims },
        ph_dur: phDurT,
        note_midi: tensorF32(midiNota, [1, midiNota.length]),
        note_dur: tensorI64(durNota, [1, durNota.length]),
        pitch: tensorF32(plano60, [1, totalFrames]),
        expr: tensorF32(unos, [1, totalFrames]),
        retake: tensorBool(new Array(totalFrames).fill(1), [1, totalFrames]),
        spk_embed: repetirEmbed(ctx.emb.pitch, totalFrames),
        steps: tensorI64([pasos.pitch], [])
      });
      return { pitch: pred.salidas.pitch_pred.datos, proveedor: pred.proveedor };
    });
    var pitch = pitchRes.pitch;

    // --- Varianza: respiración y tensión (difusión) ---
    var varianza = await etapa(ctx, 'variance', indiceFrase, totalFrases, async function () {
      var ling = await ejecutarModelo(ctx, 'modelos/linguistic-variance.onnx', {
        tokens: tokensT, languages: idiomasT, ph_dur: phDurT
      });
      var ceros = new Float32Array(totalFrames);
      var pred = await ejecutarModelo(ctx, 'modelos/variance.onnx', {
        encoder_out: { tipo: 'float32', datos: ling.salidas.encoder_out.datos,
          dims: ling.salidas.encoder_out.dims },
        ph_dur: phDurT,
        pitch: tensorF32(pitch, [1, totalFrames]),
        breathiness: tensorF32(ceros, [1, totalFrames]),
        tension: tensorF32(new Float32Array(totalFrames), [1, totalFrames]),
        retake: tensorBool(new Array(totalFrames * 2).fill(1), [1, totalFrames, 2]),
        spk_embed: repetirEmbed(ctx.emb.variance, totalFrames),
        steps: tensorI64([pasos.variance], [])
      });
      return {
        respiracion: pred.salidas.breathiness_pred.datos,
        tension: pred.salidas.tension_pred.datos,
        proveedor: pred.proveedor
      };
    });

    // --- Acústico (difusión, depth 0,3 como midi2voice) -> mel ---
    var f0 = new Float32Array(totalFrames);
    for (var i = 0; i < totalFrames; i++) {
      f0[i] = 440 * Math.pow(2, (pitch[i] - 69) / 12);
    }
    var acustico = await etapa(ctx, 'acoustic', indiceFrase, totalFrases, async function () {
      var pred = await ejecutarModelo(ctx, 'modelos/acoustic.onnx', {
        tokens: tokensT, languages: idiomasT, durations: phDurT,
        f0: tensorF32(f0, [1, totalFrames]),
        tension: tensorF32(varianza.tension, [1, totalFrames]),
        breathiness: tensorF32(varianza.respiracion, [1, totalFrames]),
        gender: tensorF32(new Float32Array(totalFrames), [1, totalFrames]),
        velocity: tensorF32(new Float32Array(totalFrames).fill(1), [1, totalFrames]),
        spk_embed: repetirEmbed(ctx.emb.acoustic, totalFrames),
        depth: tensorF32([0.3], []),
        steps: tensorI64([pasos.acoustic], [])
      });
      return { mel: pred.salidas.mel, proveedor: pred.proveedor };
    });

    // --- Vocoder -> onda ---
    var vocoder = await etapa(ctx, 'vocoder', indiceFrase, totalFrases, async function () {
      var pred = await ejecutarModelo(ctx, 'modelos/vocoder.onnx', {
        mel: { tipo: 'float32', datos: acustico.mel.datos, dims: acustico.mel.dims },
        f0: tensorF32(f0, [1, totalFrames])
      });
      return { onda: pred.salidas.waveform.datos, proveedor: pred.proveedor };
    });
    return { origen: origen, onda: vocoder.onda };
  }

  /* ---------------- Generación completa ---------------- */
  function resolverPasos(pasos) {
    if (!pasos) return Object.assign({}, PRESETS.equilibrado);
    if (typeof pasos === 'string') {
      if (!PRESETS[pasos]) {
        throw new Error('Preset de pasos desconocido: ' + pasos +
          ' (rapido, equilibrado o calidad)');
      }
      return Object.assign({}, PRESETS[pasos]);
    }
    var salida = {};
    ['pitch', 'variance', 'acoustic'].forEach(function (clave) {
      var v = Math.round(Number(pasos[clave]));
      if (!isFinite(v) || v < 1 || v > 100) {
        throw new Error('pasos.' + clave + ' debe ser un entero entre 1 y 100');
      }
      salida[clave] = v;
    });
    return salida;
  }

  function normalizarNotas(notas) {
    if (!Array.isArray(notas) || !notas.length) {
      throw new Error('generar necesita al menos una nota {inicio, fin, midi}');
    }
    var limpias = notas.map(function (n, i) {
      var inicio = Number(n && n.inicio), fin = Number(n && n.fin);
      var midi = Math.round(Number(n && n.midi));
      if (!isFinite(inicio) || !isFinite(fin) || fin <= inicio || inicio < 0) {
        throw new Error('Nota ' + i + ' con tiempos no válidos');
      }
      if (!isFinite(midi) || midi < 0 || midi > 127) {
        throw new Error('Nota ' + i + ' con midi fuera de 0-127');
      }
      return [inicio, fin, midi];
    });
    limpias.sort(function (a, b) { return a[0] - b[0] || b[2] - a[2]; });
    // Una sola voz: recorta solapes y quédate con la nota aguda del acorde.
    var salida = [];
    limpias.forEach(function (nota) {
      var inicio = nota[0], fin = nota[1], midi = nota[2];
      if (salida.length && inicio < salida[salida.length - 1][1]) {
        var anterior = salida[salida.length - 1];
        if (inicio - anterior[0] < 0.03) {
          if (midi > anterior[2]) salida[salida.length - 1] = [anterior[0], fin, midi];
          return;
        }
        salida[salida.length - 1] = [anterior[0], inicio, anterior[2]];
      }
      salida.push([inicio, fin, midi]);
    });
    return salida.filter(function (n) { return n[1] > n[0]; });
  }

  async function generar(opciones) {
    opciones = opciones || {};
    if (operacionEnCurso) {
      throw new Error('Ya hay una operación en curso: ' + operacionEnCurso);
    }
    var pasos = resolverPasos(opciones.pasos);
    var proveedorSolicitado = opciones.proveedor || 'auto';
    if (['auto', 'webgpu', 'wasm'].indexOf(proveedorSolicitado) < 0) {
      throw new Error('proveedor debe ser auto, webgpu o wasm');
    }
    var notas = normalizarNotas(opciones.notas);
    if (typeof opciones.texto !== 'string' || !opciones.texto.trim()) {
      throw new Error('generar necesita el texto a cantar');
    }
    var info = await estadoInterno();
    if (!info.descargada) {
      throw new Error('La voz CHiAKi aún no está descargada; llama antes a descargar()');
    }
    operacionEnCurso = 'generacion';
    var tiempos = { fonemas: 0, cargaRuntime: 0, duracion: 0, pitch: 0,
      variance: 0, acoustic: 0, vocoder: 0, mezcla: 0, total: 0 };
    var tTotal = performance.now();
    try {
      var almacen = info._info.almacen;
      emitir(opciones.onProgreso, { fase: 'fonemas', hecho: 0, total: 1 });
      var t0 = performance.now();
      var filas = opciones.texto.split(/\r?\n/).map(fila);
      var silabas = fonemizar(ajustar(filas, notas));
      var frases = [[silabas[0]]];
      for (var i = 1; i < silabas.length; i++) {
        var hueco = silabas[i].notas[0][0] -
          frases[frases.length - 1][frases[frases.length - 1].length - 1]
            .notas.slice(-1)[0][1];
        if (hueco > 0.05) frases.push([]);
        frases[frases.length - 1].push(silabas[i]);
      }
      tiempos.fonemas = performance.now() - t0;

      var datos = {};
      var rutasDatos = ['datos/phonemes.json', 'datos/languages.json',
        'embeds/dur.emb', 'embeds/pitch.emb', 'embeds/variance.emb',
        'embeds/acoustic.emb'];
      for (i = 0; i < rutasDatos.length; i++) {
        var blob = await almacen.leer(rutasDatos[i]);
        if (!blob) throw new Error('Falta ' + rutasDatos[i] + ' en la voz descargada');
        datos[rutasDatos[i]] = blob;
      }
      var emb = {};
      ['dur', 'pitch', 'variance', 'acoustic'].forEach(function (nombre) {
        emb[nombre] = null;
      });
      for (var nombreEmb in emb) {
        var buffer = await datos['embeds/' + nombreEmb + '.emb'].arrayBuffer();
        emb[nombreEmb] = new Float32Array(buffer.slice(0));
      }

      t0 = performance.now();
      var ort = await cargarOrt(proveedorSolicitado);
      tiempos.cargaRuntime = performance.now() - t0;

      var ctx = {
        ort: ort, almacen: almacen,
        ids: JSON.parse(await datos['datos/phonemes.json'].text()),
        lang: JSON.parse(await datos['datos/languages.json'].text()),
        emb: emb, tiempos: tiempos, proveedoresPorEtapa: {},
        onProgreso: opciones.onProgreso, signal: opciones.signal || null,
        proveedorSolicitado: proveedorSolicitado,
        sinWebGPU: !(await hayAdaptadorWebGPU())
      };

      var duracionTotal = Math.max.apply(null, notas.map(function (n) { return n[1]; }));
      var audio = new Float32Array(Math.round(duracionTotal * SR));
      for (i = 0; i < frases.length; i++) {
        comprobarAbortado(ctx.signal);
        var resultado = await frase(ctx, frases[i], pasos, i, frases.length);
        var tMezcla = performance.now();
        var en = Math.round(resultado.origen * SR);
        var onda = resultado.onda;
        if (en < 0) { onda = onda.subarray(-en); en = 0; }
        var copiar = Math.min(onda.length, audio.length - en);
        for (var j = 0; j < copiar; j++) audio[en + j] += onda[j];
        tiempos.mezcla += performance.now() - tMezcla;
      }
      emitir(opciones.onProgreso,
        { fase: 'mezcla', hecho: frases.length, total: frases.length });
      var pico = 0;
      for (i = 0; i < audio.length; i++) {
        if (!isFinite(audio[i])) throw new Error('La voz generó audio no válido');
        pico = Math.max(pico, Math.abs(audio[i]));
      }
      if (!pico) throw new Error('La voz no generó audio audible');
      var escala = (30000 / 32768) / pico; // mismo pico que el WAV de midi2voice
      for (i = 0; i < audio.length; i++) audio[i] *= escala;
      tiempos.total = performance.now() - tTotal;
      var proveedores = Object.keys(ctx.proveedoresPorEtapa).map(function (k) {
        return ctx.proveedoresPorEtapa[k];
      });
      return {
        audio: audio,
        sampleRate: SR,
        duracion: audio.length / SR,
        tiempos: tiempos,
        proveedor: proveedores.length &&
          proveedores.every(function (p) { return p === 'webgpu'; })
          ? 'webgpu' : 'wasm',
        proveedoresPorEtapa: ctx.proveedoresPorEtapa,
        pasos: pasos,
        frases: frases.length,
        credito: CREDITO
      };
    } finally {
      operacionEnCurso = null;
    }
  }

  window.EstudioDiffSinger = {
    VERSION_VOZ: VERSION_VOZ,
    PESO_BYTES: PESO_BYTES,
    CREDITO: CREDITO,
    ORT_VERSION: ORT_VERSION,
    estado: estado,
    descargar: descargar,
    borrar: borrar,
    generar: generar
  };

  // Solo para la verificación automática; inerte en uso normal.
  if (window.__ESTUDIO_EXPONER_INTERNOS__) {
    window.__ESTUDIO_INTERNOS__ = {
      Sha256: Sha256, crc32: crc32, fila: fila, ajustar: ajustar,
      fonemizar: fonemizar, silabificar: silabificar
    };
  }
})();

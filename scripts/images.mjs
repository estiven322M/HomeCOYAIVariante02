// Genera los derivados optimizados de las imágenes (`pnpm images`). Sharp, devDependency.
//
// Cada trabajo toma un original (`assets-src/` o una imagen ya publicada en `public/`) y escribe uno o varios
// `<salida>-<ancho>.webp` en `public/`. Se auto-orienta con EXIF (`rotate()`), nunca se amplía (`withoutEnlargement`)
// y se descartan los metadatos. Para añadir imágenes (retratos, proyectos…): copia el original a `assets-src/<pagina>/`
// y añade una entrada a JOBS. Los derivados se versionan (Git LFS, como el resto de `.webp`).
//
// Grado de color (`grade`): ver GRADES más abajo (parámetros documentados y reutilizables para futuras imágenes).
//
// Uso: pnpm images            (todo)
//      pnpm images hero       (solo los trabajos cuyo nombre contenga «hero»)
//      pnpm images galeria "<carpeta de originales>"   (o GALERIA_ORIGINALES; solo con este argumento)
import { existsSync, mkdirSync } from 'node:fs'
import { dirname } from 'node:path'
import { stat, writeFile } from 'node:fs/promises'
import sharp from 'sharp'

/**
 * Grados de color. No tocan el original: se aplican al derivado, ya escalado, en este orden:
 *   1. brightness / saturation (`modulate`; 1 = sin cambio).
 *   2. warm: multiplicadores de los canales [R, G, B] (`recomb`); [1.04, 1, 0.94] calienta ligeramente.
 *   3. contrast: pendiente lineal alrededor del gris medio (1 = sin cambio).
 *   4. vignette: oscurecimiento de los bordes, 0 (nada) a 1 (negro); `vignetteStart` es el radio (0-1, desde el centro) donde empieza.
 *   5. vignetteRight: oscurecimiento extra del lado derecho (0 a 1), con degradado desde el centro; sirve para bajar zonas claras de ese lado.
 *
 * - `selva`: para imágenes de FONDO (hero, llamado a la acción) con velo encima: baja luminosidad y saturación, tonos
 *   cálidos, algo más de contraste y viñeta suave, para parecerse al hero de Nosotros. Úsalo en futuras imágenes de fondo.
 * - `rio`: SOLO el hero de Salud. La foto del río es nublada y oscura: con `selva`, bajo los velos del hero, no se
 *   reconocía. Más brillo, viñeta suave y algo de calidez para que el agua no quede gris. Si se cambia, hay que volver a
 *   medir el contraste AA del texto del hero a 1440 y 390.
 * - `serie`: ajuste leve y uniforme para retratos y fotos de contenido: conserva el color natural y las deja como una serie.
 * @type {Record<string, { brightness: number, saturation: number, warm: [number, number, number], contrast: number, vignette: number, vignetteStart: number, vignetteRight?: number }>}
 */
const GRADES = {
  rio: {
    brightness: 0.95,
    saturation: 0.87,
    warm: [1.05, 1, 0.92],
    contrast: 1.18,
    vignette: 0.25,
    vignetteStart: 0.55,
    vignetteRight: 0.1,
  },
  selva: {
    brightness: 0.58,
    saturation: 0.75,
    warm: [1.03, 0.97, 0.95],
    contrast: 1.15,
    vignette: 0.5,
    vignetteStart: 0.5,
    vignetteRight: 0.5,
  },
  serie: { brightness: 1, saturation: 0.93, warm: [1.015, 1, 0.97], contrast: 1, vignette: 0, vignetteStart: 0.6 },
}

/** Aplica un grado de color a un `sharp` ya escalado a (width × height). */
async function applyGrade(img, gradeName, width, height) {
  const g = GRADES[gradeName]
  if (!g) throw new Error(`Grado desconocido: ${gradeName}`)
  img = img.modulate({ brightness: g.brightness, saturation: g.saturation })
  img = img.recomb([
    [g.warm[0], 0, 0],
    [0, g.warm[1], 0],
    [0, 0, g.warm[2]],
  ])
  if (g.contrast !== 1) img = img.linear(g.contrast, -128 * (g.contrast - 1))
  if (g.vignette > 0 || g.vignetteRight) {
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}"><defs><radialGradient id="v" cx="50%" cy="50%" r="75%"><stop offset="${Math.round(g.vignetteStart * 100)}%" stop-color="#000" stop-opacity="0"/><stop offset="100%" stop-color="#000" stop-opacity="${g.vignette}"/></radialGradient><linearGradient id="r" x1="0" x2="1" y1="0" y2="0"><stop offset="35%" stop-color="#000" stop-opacity="0"/><stop offset="100%" stop-color="#000" stop-opacity="${g.vignetteRight ?? 0}"/></linearGradient></defs><rect width="100%" height="100%" fill="url(#v)"/><rect width="100%" height="100%" fill="url(#r)"/></svg>`
    img = sharp(await img.toBuffer()).composite([{ input: Buffer.from(svg) }])
  }
  return img
}

/**
 * @type {{ name: string, src: string, out: string, widths: number[], quality?: number, rotate?: number, tilt?: number, denoise?: number, optional?: boolean, grade?: string, fiel?: boolean,
 *   crop?: { left: number, top: number, width: number, height: number } }[]}
 * `denoise`: tamaño de la ventana del filtro de mediana (3 = suave) tras escalar; para fotos con mucho ruido (teléfono) que, si no, pesan demasiado.
 * `fiel`: solo cambio de tamaño y formato: sin grado, recorte, giro ni filtro, y con el perfil de color (ICC) del original.
 * `tilt`: grados para enderezar (positivo = giro horario); la imagen se gira y `crop` se expresa sobre el lienzo ya girado.
 */
const JOBS = [
  {
    name: 'hero-selva',
    src: 'assets-src/nosotros/hero-selva.webp',
    out: 'public/nosotros/hero-selva',
    widths: [960, 1280, 1920],
    quality: 76,
  },
  {
    name: 'rio-putumayo',
    src: 'assets-src/nosotros/rio-putumayo.webp',
    out: 'public/nosotros/rio-putumayo',
    widths: [640, 1280],
    quality: 78,
  },
  {
    name: 'taita',
    src: 'public/taita/taita_victoriano.webp',
    out: 'public/nosotros/taita',
    widths: [640, 960],
    quality: 78,
  },
  // Junta directiva (retratos en tarjetas 4:5; el encuadre de cada uno, en src/features/nosotros/retratos.ts). El
  // original de María es ya el recorte a medio cuerpo que pidió la organización (444×555): no se amplía.
  ...[
    ['franco', [240, 480, 720]],
    ['juanita', [240, 480, 720]],
    ['maria', [240, 444]],
  ].map(([nombre, widths]) => ({
    name: `junta-${nombre}`,
    src: `assets-src/nosotros/junta/${nombre}`,
    out: `public/nosotros/junta/${nombre}`,
    widths,
    quality: 74,
    grade: 'serie',
  })),
  // Salud (originales que entrega la organización en assets-src/salud/; se omiten mientras falten: `optional`).
  // Tras generarlos, `available: true` en src/features/salud/images.ts. La extensión del original puede ser .webp/.jpg/.png.
  {
    name: 'salud-hero',
    src: 'assets-src/salud/hero',
    out: 'public/salud/hero',
    widths: [960, 1260], // el original mide 1280×960; sin los bordes del giro quedan 1260 px: no se amplía
    quality: 72,
    optional: true,
    grade: 'rio',
    tilt: -1, // endereza el horizonte (la orilla lejana está ~0,5° inclinada; la ribera cercana, más por perspectiva)
    crop: { left: 18, top: 23, width: 1260, height: 936 }, // lo justo para quitar los bordes del giro (lienzo 1297×982)
  },
  {
    // La imagen se publica tal cual la entregó la organización (893×1600, con sus logos): ver «fiel».
    name: 'salud-llamado',
    src: 'assets-src/salud/llamado',
    out: 'public/salud/llamado',
    widths: [480, 893],
    quality: 86,
    optional: true,
    fiel: true,
  },
  {
    name: 'salud-practica-1',
    src: 'assets-src/salud/practica-1-yage',
    out: 'public/salud/practica-1-yage',
    widths: [480, 900],
    quality: 66,
    optional: true,
    grade: 'serie',
  },
  {
    name: 'salud-practica-2',
    src: 'assets-src/salud/practica-2-purgas-banos',
    out: 'public/salud/practica-2-purgas-banos',
    widths: [480, 900],
    quality: 58,
    optional: true,
    grade: 'serie',
  },
  {
    name: 'salud-practica-3',
    src: 'assets-src/salud/practica-3-botanica',
    out: 'public/salud/practica-3-botanica',
    widths: [480, 900],
    quality: 52,
    denoise: 3, // foto de teléfono con ruido: sin esto, a 150 KB aparecen bloques en el follaje
    optional: true,
    grade: 'serie',
  },
  {
    name: 'salud-practica-4',
    src: 'assets-src/salud/practica-4-saberes',
    out: 'public/salud/practica-4-saberes',
    widths: [480, 900],
    quality: 52,
    optional: true,
    grade: 'serie',
  },
  // Proyectos (originales en assets-src/proyectos/; se omiten mientras falten: `optional`). Tras generarlos,
  // `available: true` en src/features/proyectos/images.ts. Hero y fondo del llamado: `selva`; el resto, `serie`.
  {
    name: 'proyectos-hero',
    src: 'assets-src/proyectos/hero',
    out: 'public/proyectos/hero',
    widths: [960, 1280, 1920],
    quality: 72,
    optional: true,
    grade: 'selva',
  },
  {
    // Como salud-llamado: tal cual se entregó.
    name: 'proyectos-retrato',
    src: 'assets-src/proyectos/retrato',
    out: 'public/proyectos/retrato',
    widths: [480, 893],
    quality: 86,
    optional: true,
    fiel: true,
  },
  ...['1-corpus', '2-ia', '3-formacion'].map((n) => ({
    name: `proyectos-frente-${n}`,
    src: `assets-src/proyectos/frente-${n}`,
    out: `public/proyectos/frente-${n}`,
    widths: [480, 960],
    quality: 66,
    optional: true,
    grade: 'serie',
  })),
  {
    name: 'proyectos-llamado',
    src: 'assets-src/proyectos/llamado',
    out: 'public/proyectos/llamado',
    widths: [960, 1280, 1920],
    quality: 72,
    optional: true,
    grade: 'selva',
  },
]

/** El original tal cual o con una de las extensiones habituales (para los trabajos que dan solo el nombre base). */
const resolveSource = (src) =>
  [src, ...['.webp', '.jpg', '.jpeg', '.png'].map((e) => src + e)].find((f) => existsSync(f))

/**
 * Galería: archivo original de cada foto (`archivo` en src/content/galeria.ts). Los originales NO se versionan; están en
 * una carpeta fuera del repositorio (ver docs/ARCHITECTURE.md). Se nombran con su extensión: de algunas fotos hay además
 * una copia .webp retocada que no se usa.
 */
const GALERIA_ORIGINALES = {
  'taita-victoriano': 'Taita Victoriano Piaguaje.webp',
  'rio-canoa': '29a rio con canoa.jpeg',
  'corona-plumas': 'corona_plumas.webp',
  'escena-bajo-cubierta': 'escena_ritual.webp',
  'foto-historica-3': 'foto_historica3.webp',
  'bejuco-vertical': '33a bejuco vertical.jpeg',
  reunion: 'reunion.webp',
  'rio-nublado': '30a rio nublado.jpeg',
  'foto-historica-1': 'foto_historica1.webp',
  'tronco-bejucos': '34a tronco_bejucos.jpeg',
  'foto-historica-2': 'foto_historica2.webp',
}
/** La miniatura mayor no pasa de este peso: en las fotos con mucho detalle se baja la calidad hasta cumplirlo. */
const PRESUPUESTO_MINIATURA = 150 * 1024

async function galeria(carpeta) {
  if (!carpeta || !existsSync(carpeta)) {
    throw new Error(
      'Falta la carpeta de originales de la Galería. Uso: pnpm images galeria "<ruta>\\galeria-originales" (o GALERIA_ORIGINALES).',
    )
  }
  // Node carga el .ts directamente (quita los tipos): el módulo no importa nada.
  const { FOTOS, ANCHOS_MINIATURA, LADO_GRANDE } = await import('../src/content/galeria.ts')
  const errores = []
  let total = 0
  mkdirSync('public/galeria', { recursive: true })
  for (const foto of FOTOS) {
    const nombre = GALERIA_ORIGINALES[foto.archivo]
    const origen = nombre && `${carpeta}/${nombre}`
    if (!origen || !existsSync(origen)) {
      errores.push(`${foto.id}: falta el original (${nombre ?? 'sin entrada en GALERIA_ORIGINALES'})`)
      continue
    }
    const base = await sharp(origen).rotate().toBuffer()
    const derivado = async (sufijo, resize, calidad, tope) => {
      const { data, info } = await sharp(base)
        .resize({ ...resize, withoutEnlargement: true })
        .toBuffer({ resolveWithObject: true })
      const graded = await (await applyGrade(sharp(data), 'serie', info.width, info.height)).png().toBuffer()
      let salida
      for (let q = calidad; ; q -= 6) {
        salida = await sharp(graded).webp({ quality: q, effort: 5 }).toBuffer({ resolveWithObject: true })
        if (!tope || salida.data.length <= tope || q - 6 < 36) break
      }
      const file = `public/galeria/${foto.archivo}-${sufijo}.webp`
      await writeFile(file, salida.data)
      total += salida.data.length
      console.log(`${file}  ${salida.info.width}×${salida.info.height}  ${await kb(file)}`)
      return salida
    }
    for (const ancho of ANCHOS_MINIATURA) {
      await derivado(ancho, { width: ancho }, 62, ancho === ANCHOS_MINIATURA.at(-1) ? PRESUPUESTO_MINIATURA : 0)
    }
    const { info } = await derivado('grande', { width: LADO_GRANDE, height: LADO_GRANDE, fit: 'inside' }, 72)
    if (info.width !== foto.ancho || info.height !== foto.alto) {
      errores.push(
        `${foto.id}: content dice ${foto.ancho}×${foto.alto} y la versión grande mide ${info.width}×${info.height}`,
      )
    }
  }
  console.log(`Galería: ${FOTOS.length} fotos, ${(total / 1024 / 1024).toFixed(1)} MB de derivados`)
  if (errores.length) throw new Error(`Galería:\n  ${errores.join('\n  ')}`)
}

const only = process.argv[2]
const kb = async (f) => `${Math.round((await stat(f)).size / 1024)} KB`

if (only === 'galeria') {
  await galeria(process.argv[3] ?? process.env.GALERIA_ORIGINALES)
  process.exit(0)
}

for (const job of JOBS.filter((j) => !only || j.name.includes(only))) {
  const source = resolveSource(job.src)
  if (!source) {
    if (job.optional) {
      console.log(`(omitido) ${job.name}: falta ${job.src}.{webp,jpg,png}`)
      continue
    }
    throw new Error(`No existe el original de ${job.name}: ${job.src}`)
  }
  job.src = source
  const meta = await sharp(job.src).metadata()
  if (job.fiel) {
    // Directo del original a WebP: los búferes intermedios de abajo volverían a comprimir (en el formato del original) y
    // perderían el perfil de color. `smartSubsample` cuida los bordes de color intenso (los logos).
    for (const width of job.widths) {
      const file = `${job.out}-${width}.webp`
      mkdirSync(dirname(file), { recursive: true })
      const info = await sharp(job.src)
        .rotate() // orientación EXIF
        .resize({ width, withoutEnlargement: true })
        .keepIccProfile()
        .webp({ quality: job.quality, effort: 5, smartSubsample: true })
        .toFile(file)
      console.log(`${file}  ${info.width}×${info.height}  ${await kb(file)}  (origen ${meta.width}×${meta.height})`)
    }
    continue
  }
  // Orientación, enderezado y recorte se hacen una vez (en memoria); después se escala a cada ancho.
  let base = sharp(job.src).rotate(job.rotate) // sin argumento: según EXIF; con `rotate`: grados explícitos
  if (job.tilt) base = sharp(await base.toBuffer()).rotate(job.tilt, { background: '#000' })
  if (job.crop) base = sharp(await base.toBuffer()).extract(job.crop) // píxeles del original ya orientado/enderezado
  const cropped = await base.toBuffer()
  const grade = process.env.IMAGES_NO_GRADE ? undefined : job.grade // IMAGES_NO_GRADE=1: derivados sin retoque (comparaciones)
  for (const width of job.widths) {
    const file = `${job.out}-${width}.webp`
    mkdirSync(dirname(file), { recursive: true })
    const { data, info: size } = await sharp(cropped)
      .resize({ width, withoutEnlargement: true })
      .toBuffer({ resolveWithObject: true })
    let img = sharp(job.denoise ? await sharp(data).median(job.denoise).toBuffer() : data)
    if (grade) img = await applyGrade(img, grade, size.width, size.height)
    const info = await img.webp({ quality: job.quality ?? 78, effort: 5 }).toFile(file)
    console.log(`${file}  ${info.width}×${info.height}  ${await kb(file)}  (origen ${meta.width}×${meta.height})`)
  }
}

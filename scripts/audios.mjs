// Genera los audios de las fichas de «Nuestro compromiso» (`pnpm audios <carpeta>`): MP3 mono a 64 kbps, sin ningún otro
// cambio (misma frecuencia de muestreo, sin filtros). No forma parte del build: se ejecuta a mano y los derivados se
// versionan (Git LFS). LOS ORIGINALES NO SE VERSIONAN:
//   pnpm audios "C:\Users\jhons\OneDrive\Documents\Freelance\Seguimiento\audios"
// Con nombres después de la carpeta, solo esos derivados: pnpm audios <carpeta> ley-1381-es ley-1381-en
import { execFileSync } from 'node:child_process'
import { existsSync, mkdirSync, statSync } from 'node:fs'
import { join } from 'node:path'
import { herramienta } from './ffmpeg.mjs'

/** Qué original da cada derivado. El final del nombre original dice el idioma. («paln» viene así en el original.) */
const AUDIOS = {
  'ley-1381-es': '1-ley-1381-español.mp3',
  'ley-1381-en': '1-ley-1381-ingles.mp3',
  'plan-decenal-es': '2-plan-decenal-español.mp3',
  'plan-decenal-en': '2-paln-decenal-ingles.mp3',
  'convenio-169-es': '3-convenio-169-español.mp3',
  'convenio-169-en': '3-convenio-169-ingles.mp3',
  'decenio-unesco-es': '4-decenio-unesco-español.mp3',
  'decenio-unesco-en': '4-decenio-unesco-ingles.mp3',
}

const SALIDA = 'public/audio/compromiso'

const [carpeta, ...pedidos] = process.argv.slice(2)
if (!carpeta || !existsSync(carpeta)) {
  console.error('Falta la carpeta de los originales. Uso: pnpm audios "<carpeta>" [nombre…]')
  process.exit(1)
}
const desconocido = pedidos.find((n) => !(n in AUDIOS))
if (desconocido) throw new Error(`No hay ningún audio llamado «${desconocido}».`)

const ffmpeg = herramienta('ffmpeg')
mkdirSync(SALIDA, { recursive: true })
let total = 0
for (const nombre of pedidos.length ? pedidos : Object.keys(AUDIOS)) {
  const origen = join(carpeta, AUDIOS[nombre])
  if (!existsSync(origen)) throw new Error(`Falta el original «${AUDIOS[nombre]}» en ${carpeta}.`)
  const destino = join(SALIDA, `${nombre}.mp3`)
  // `-map 0:a` y `-map_metadata -1`: solo el sonido, sin carátulas ni etiquetas del original.
  execFileSync(
    ffmpeg,
    ['-hide_banner', '-v', 'error', '-y', '-i', origen, '-map', '0:a', '-map_metadata', '-1'].concat(
      ['-ac', '1', '-c:a', 'libmp3lame', '-b:a', '64k'],
      destino,
    ),
    { stdio: 'inherit' },
  )
  const bytes = statSync(destino).size
  total += bytes
  console.log(`${AUDIOS[nombre]} -> ${destino} (${bytes} bytes)`)
}
console.log(`Total: ${total} bytes`)

// Localiza ffmpeg y ffprobe para los scripts de medios (`pnpm video`, `pnpm audios`). Se buscan en FFMPEG_DIR, en el
// PATH y en la instalación de Shutter Encoder (Windows).
import { execFileSync } from 'node:child_process'
import { existsSync } from 'node:fs'
import { join } from 'node:path'

export function herramienta(nombre) {
  const exe = process.platform === 'win32' ? `${nombre}.exe` : nombre
  const carpetas = [process.env.FFMPEG_DIR, 'C:\\Program Files\\Shutter Encoder\\app\\Library'].filter(Boolean)
  if (!process.env.FFMPEG_DIR) {
    try {
      execFileSync(nombre, ['-version'], { stdio: 'ignore' })
      return nombre
    } catch {
      /* no está en el PATH */
    }
  }
  const ruta = carpetas.map((c) => join(c, exe)).find((r) => existsSync(r))
  if (!ruta) throw new Error(`No se encontró ${nombre}. Instálalo o define FFMPEG_DIR con la carpeta que lo contiene.`)
  return ruta
}

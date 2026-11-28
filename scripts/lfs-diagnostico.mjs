// TEMPORAL (prueba de GIT_LFS_FETCH_INCLUDE en las previsualizaciones de Netlify): escribe qué archivos de Git LFS
// llegaron reales al build y cuáles quedaron como punteros. Si el filtro «public/**» se aplica, los de assets-src/ deben
// ser punteros y los de public/, reales. No incluye ningún secreto: solo las dos variables de LFS.
// Uso: node scripts/lfs-diagnostico.mjs <salida.json>
import { execFileSync } from 'node:child_process'
import { closeSync, openSync, readSync, writeFileSync } from 'node:fs'

const esPuntero = (archivo) => {
  const cabeza = Buffer.alloc(40)
  const fd = openSync(archivo, 'r')
  readSync(fd, cabeza, 0, cabeza.length, 0)
  closeSync(fd)
  return cabeza.toString().startsWith('version https://git-lfs')
}

const rastreados = execFileSync('git', ['ls-files', 'public', 'assets-src'], { encoding: 'utf8' })
  .split('\n')
  .filter(Boolean)
const enLfs = execFileSync('git', ['check-attr', '--stdin', 'filter'], {
  encoding: 'utf8',
  input: rastreados.join('\n'),
})
  .split('\n')
  .filter((linea) => linea.endsWith(': filter: lfs'))
  .map((linea) => linea.slice(0, -': filter: lfs'.length))

const resumen = (carpeta) => {
  const archivos = enLfs.filter((a) => a.startsWith(`${carpeta}/`))
  const punteros = archivos.filter(esPuntero)
  return { enLfs: archivos.length, punteros: punteros.length, ejemplos: punteros.slice(0, 5) }
}

const informe = {
  variables: {
    GIT_LFS_ENABLED: process.env.GIT_LFS_ENABLED ?? null,
    GIT_LFS_FETCH_INCLUDE: process.env.GIT_LFS_FETCH_INCLUDE ?? null,
  },
  public: resumen('public'),
  assetsSrc: resumen('assets-src'),
}
console.log(JSON.stringify(informe))
if (process.argv[2]) writeFileSync(process.argv[2], JSON.stringify(informe, null, 2))

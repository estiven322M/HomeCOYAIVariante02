// Genera la geometría del mapa del Putumayo (`pnpm mapa`) a partir de `assets-src/mapa/` (fuentes y licencias en su
// README). Escribe `src/features/proyectos/mapa-geo.ts`, que no se edita a mano. Los municipios se simplifican con
// mapshaper (las fronteras compartidas se simplifican una sola vez: no quedan huecos); el río y el contorno de
// Colombia, con Douglas-Peucker. Proyección equirrectangular: el departamento está sobre la línea ecuatorial.
import { execFileSync } from 'node:child_process'
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'

/** Detalle de los municipios: porcentaje de vértices que conserva mapshaper (de ~54 000). */
const DETALLE = '5%'
/** Ancho del departamento en unidades del viewBox. */
const ANCHO = 560
/** Tolerancias de simplificación, en unidades del viewBox. */
const TOLERANCIA = { rio: 0.45, colombia: 0.35, ubicacion: 0.35 }
/** Caja del mapa de ubicación (arriba a la derecha, donde el departamento no llega). */
const UBICACION = { x: 478, y: -14, ancho: 82 }
/** Puntos del río a más de esta distancia (grados, ~2 km) del departamento se descartan: sigue fuera de él. */
const MARGEN_RIO = 0.018

/** Código DIVIPOLA → identificador. */
const IDS = {
  86001: 'mocoa',
  86219: 'colon',
  86320: 'orito',
  86568: 'puerto-asis',
  86569: 'puerto-caicedo',
  86571: 'puerto-guzman',
  86573: 'puerto-leguizamo',
  86749: 'sibundoy',
  86755: 'san-francisco',
  86757: 'san-miguel',
  86760: 'santiago',
  86865: 'valle-del-guamuez',
  86885: 'villagarzon',
}

const leer = (f) => JSON.parse(readFileSync(f, 'utf8'))
const fuente = (f) => join('assets-src/mapa', f)
const require = createRequire(import.meta.url)
const mapshaper = join(dirname(require.resolve('mapshaper/package.json')), 'bin/mapshaper')
const temporal = mkdtempSync(join(tmpdir(), 'mapa-'))
const correr = (nombre, args) => {
  const salida = join(temporal, nombre)
  execFileSync(process.execPath, [mapshaper, ...args, '-o', 'precision=0.00001', 'format=geojson', salida], {
    stdio: 'ignore',
  })
  return leer(salida)
}

const origen = fuente('municipios-putumayo-dane-mgn2025.geojson')
const municipios = correr('municipios.json', [origen, '-clean', '-simplify', 'weighted', 'keep-shapes', DETALLE])
const departamento = correr('departamento.json', [origen, '-clean', '-dissolve'])
rmSync(temporal, { recursive: true, force: true })

const poligonos = (g) => (g.type === 'Polygon' ? [g.coordinates] : g.coordinates)
const anillos = (g) => poligonos(g).flat()
const geometrias = (j) => (j.features ? j.features.map((f) => f.geometry) : j.geometries)
const bordes = geometrias(departamento).flatMap(anillos)
const puntos = bordes.flat()
const [oeste, este] = [Math.min(...puntos.map((p) => p[0])), Math.max(...puntos.map((p) => p[0]))]
const norte = Math.max(...puntos.map((p) => p[1]))
const escala = ANCHO / (este - oeste)
const proyectar = ([x, y]) => [(x - oeste) * escala, (norte - y) * escala]

/** Douglas-Peucker. */
function simplificar(linea, tolerancia) {
  if (linea.length < 3) return linea
  const [a, b] = [linea[0], linea.at(-1)]
  const [dx, dy] = [b[0] - a[0], b[1] - a[1]]
  let peor = 0
  let indice = 0
  for (let i = 1; i < linea.length - 1; i++) {
    const p = linea[i]
    const t = Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / (dx * dx + dy * dy || 1)))
    const d = Math.hypot(p[0] - a[0] - t * dx, p[1] - a[1] - t * dy)
    if (d > peor) [peor, indice] = [d, i]
  }
  if (peor <= tolerancia) return [a, b]
  return [
    ...simplificar(linea.slice(0, indice + 1), tolerancia).slice(0, -1),
    ...simplificar(linea.slice(indice), tolerancia),
  ]
}

/** Trazado SVG compacto: un `M` absoluto y el resto relativo, en décimas (se redondea antes de restar: no acumula). */
function trazado(linea, cerrar) {
  const decimas = linea.map(([x, y]) => [Math.round(x * 10), Math.round(y * 10)])
  const unicos = decimas.filter((p, i) => !i || p[0] !== decimas[i - 1][0] || p[1] !== decimas[i - 1][1])
  if (cerrar && unicos.length > 1 && String(unicos[0]) === String(unicos.at(-1))) unicos.pop()
  if (unicos.length < 2) return ''
  const n = (v) => String(v / 10).replace(/^(-?)0\./, '$1.')
  const unir = (valores) => valores.map((v, i) => (i && !v.startsWith('-') ? ` ${v}` : v)).join('')
  const resto = unicos.slice(1).flatMap((p, i) => [n(p[0] - unicos[i][0]), n(p[1] - unicos[i][1])])
  return `M${unir(unicos[0].map(n))}l${unir(resto)}${cerrar ? 'z' : ''}`
}
const area = (g) => anillos(g).map((r) => trazado(r.map(proyectar), true))

// Municipios.
const formas = municipios.features
  .map((f) => ({ id: IDS[f.properties.MPIO_CDPMP], d: area(f.geometry).join('') }))
  .sort((a, b) => a.id.localeCompare(b.id))
if (formas.length !== 13 || formas.some((f) => !f.id || !f.d)) throw new Error('Se esperaban los 13 municipios')

// Río: une los tramos de OpenStreetMap que comparten extremo, recorta lo que sale del departamento y simplifica.
const tramos = leer(fuente('rio-putumayo-osm.geojson')).features.map((f) => f.geometry.coordinates)
const igual = (a, b) => a[0] === b[0] && a[1] === b[1]
const cadenas = []
while (tramos.length) {
  let cadena = tramos.shift()
  for (let unido = true; unido;) {
    unido = false
    for (let i = 0; i < tramos.length; i++) {
      const t = tramos[i]
      if (igual(cadena.at(-1), t[0])) cadena = [...cadena, ...t.slice(1)]
      else if (igual(cadena[0], t.at(-1))) cadena = [...t, ...cadena.slice(1)]
      else continue
      tramos.splice(i, 1)
      unido = true
      break
    }
  }
  cadenas.push(cadena)
}
const dentro = ([x, y]) => {
  let c = false
  for (const r of bordes)
    for (let i = 0, j = r.length - 1; i < r.length; j = i++)
      if (r[i][1] > y !== r[j][1] > y && x < ((r[j][0] - r[i][0]) * (y - r[i][1])) / (r[j][1] - r[i][1]) + r[i][0])
        c = !c
  return c
}
const cerca = (p) => dentro(p) || puntos.some((q) => Math.hypot(p[0] - q[0], p[1] - q[1]) < MARGEN_RIO)
const rio = cadenas
  .flatMap((cadena) => {
    const partes = [[]]
    for (const p of cadena) {
      if (cerca(p)) partes.at(-1).push(p)
      else if (partes.at(-1).length) partes.push([])
    }
    return partes
  })
  .filter((p) => p.length > 1)
  .map((p) => trazado(simplificar(p.map(proyectar), TOLERANCIA.rio), false))
  .join('')

// Mapa de ubicación: Colombia con el Putumayo encima, ambos en la misma caja.
const paises = leer(fuente('colombia-natural-earth-50m.geojson')).features.flatMap((f) => anillos(f.geometry))
// Solo el territorio continental (los anillos diminutos, islas, no se verían).
const continente = paises.filter((r) => r.length > 20)
const cx = continente.flat()
const [co0, co1] = [Math.min(...cx.map((p) => p[0])), Math.max(...cx.map((p) => p[0]))]
const coNorte = Math.max(...cx.map((p) => p[1]))
const ce = UBICACION.ancho / (co1 - co0)
const enCaja = ([x, y]) => [UBICACION.x + (x - co0) * ce, UBICACION.y + (coNorte - y) * ce]
const reducir = (lista, tolerancia) => lista.map((r) => trazado(simplificar(r.map(enCaja), tolerancia), true)).join('')
/** Un anillo cerrado se parte en dos mitades: Douglas-Peucker necesita extremos distintos. */
const mitades = (r) => [r.slice(0, Math.ceil(r.length / 2) + 1), r.slice(Math.ceil(r.length / 2))]
const colombia = continente
  .map((r) => {
    const [a, b] = mitades(r.map(enCaja))
    return trazado([...simplificar(a, TOLERANCIA.colombia), ...simplificar(b, TOLERANCIA.colombia).slice(1)], true)
  })
  .join('')
const [a, b] = mitades(bordes.reduce((x, y) => (y.length > x.length ? y : x)))
const putumayo = reducir(
  [
    [
      ...simplificar(a.map(enCaja), TOLERANCIA.ubicacion),
      ...simplificar(b.map(enCaja), TOLERANCIA.ubicacion).slice(1),
    ].map(([x, y]) => [(x - UBICACION.x) / ce + co0, coNorte - (y - UBICACION.y) / ce]),
  ],
  0,
)
const finCaja = Math.max(...cx.map((p) => enCaja(p)[1]))

const ts = `// GENERADO por \`pnpm mapa\` (scripts/mapa.mjs) a partir de assets-src/mapa/. No editar a mano.
// Límites: DANE, Marco Geoestadístico Nacional 2025 (CC BY 4.0), simplificados. Río: © colaboradores de OpenStreetMap
// (ODbL). Contorno de Colombia: Natural Earth (dominio público).

import type { MunicipioId } from '@/content/territorio'

export const MAPA_GEO: {
  municipios: { id: MunicipioId; d: string }[]
  rio: string
  ubicacion: { colombia: string; putumayo: string; centro: number; base: number }
} = {
  municipios: [
${formas.map((f) => `    { id: '${f.id}', d: '${f.d}' },`).join('\n')}
  ],
  rio: '${rio}',
  ubicacion: {
    colombia: '${colombia}',
    putumayo: '${putumayo}',
    centro: ${UBICACION.x + UBICACION.ancho / 2},
    base: ${Math.round(finCaja)},
  },
}
`
writeFileSync('src/features/proyectos/mapa-geo.ts', ts)

const kb = (s) => `${(Buffer.byteLength(s) / 1024).toFixed(1)} KB`
console.log(`municipios ${kb(formas.map((f) => f.d).join(''))} · río ${kb(rio)} · ubicación ${kb(colombia + putumayo)}`)

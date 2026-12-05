// Capturas de página completa para el panel de accesibilidad. Usa el build que haya en build/client; no es una suite
// de pruebas (las e2e están en e2e/accesibilidad.e2e.test.ts).
//
// Capturar:  node scripts/capture-a11y.mjs --label antes [--anchos 390,768,1440] [--paginas /,/en/]
//            [--prefs '{"texto":"grande","contraste":true}'] [--ocultar-boton] [--panel]
// Comparar:  node scripts/capture-a11y.mjs --comparar antes despues
//
// Guarda .baseline/a11y/<label>/<página>-<ancho>.png (carpeta ignorada por git). Con movimiento reducido, el intro
// visto y las animaciones de CSS detenidas, así que dos capturas del mismo build son idénticas. `--prefs` guarda esas
// preferencias en localStorage antes de cargar (como si el visitante las hubiera elegido); `--ocultar-boton` oculta el
// botón del panel, que es lo único nuevo con todo en «Normal»; `--ventana` captura solo la ventana y `--panel` además
// abre el panel. `--raton <y>` mueve el ratón a esa altura (guía de lectura) y `--contraste-sistema` emula
// `prefers-contrast: more`.
// La comparación cuenta los píxeles distintos de cada pareja con sharp y falla si alguno difiere, salvo los de las
// DIFERENCIAS_ESPERADAS (cambios aprobados de «Normal», cada uno con su motivo), que se informan aparte.
import { spawn } from 'node:child_process'
import { existsSync, mkdirSync, readdirSync } from 'node:fs'
import sharp from 'sharp'
import { chromium } from 'playwright'

const arg = (nombre) => (process.argv.includes(nombre) ? process.argv[process.argv.indexOf(nombre) + 1] : undefined)
const BASE_DIR = '.baseline/a11y'

/**
 * Cambios intencionales de «Normal» frente a main: en las capturas de ese ancho, los píxeles dentro de la zona
 * (x, y en px de la captura) cuentan como esperados. El encabezado es fijo: en una captura de página completa está
 * solo arriba.
 */
const DIFERENCIAS_ESPERADAS = [
  {
    ancho: 320,
    zona: { x: [80, 250], y: [0, 68] }, // el logotipo
    motivo:
      'fix(header): por debajo de 360 px el logotipo mide 28 px de alto (32 antes) para no montarse sobre el idioma',
  },
]

const comparar = arg('--comparar')
if (comparar) {
  const otra = process.argv[process.argv.indexOf('--comparar') + 2]
  const a = `${BASE_DIR}/${comparar}`
  const b = `${BASE_DIR}/${otra}`
  let distintas = 0
  for (const archivo of readdirSync(a).filter((f) => f.endsWith('.png'))) {
    if (!existsSync(`${b}/${archivo}`)) {
      console.log(`FALTA  ${archivo}`)
      distintas++
      continue
    }
    const [ia, ib] = await Promise.all(
      [a, b].map((d) => sharp(`${d}/${archivo}`).raw().toBuffer({ resolveWithObject: true })),
    )
    if (ia.info.width !== ib.info.width || ia.info.height !== ib.info.height) {
      console.log(`TAMAÑO ${archivo}: ${ia.info.width}x${ia.info.height} → ${ib.info.width}x${ib.info.height}`)
      distintas++
      continue
    }
    const ancho = Number(/-(\d+)\.png$/.exec(archivo)?.[1])
    const esperada = DIFERENCIAS_ESPERADAS.find((d) => d.ancho === ancho)
    let px = 0
    let pxEsperados = 0
    for (let i = 0; i < ia.data.length; i += ia.info.channels) {
      if (ia.data[i] !== ib.data[i] || ia.data[i + 1] !== ib.data[i + 1] || ia.data[i + 2] !== ib.data[i + 2]) {
        const pixel = i / ia.info.channels
        const x = pixel % ia.info.width
        const y = Math.floor(pixel / ia.info.width)
        const { zona } = esperada ?? {}
        if (zona && x >= zona.x[0] && x < zona.x[1] && y >= zona.y[0] && y < zona.y[1]) pxEsperados++
        else px++
      }
    }
    if (pxEsperados > 0) console.log(`ESPERADA ${archivo}: ${pxEsperados} píxeles (${esperada.motivo})`)
    if (px > 0) {
      console.log(`DIFIERE ${archivo}: ${px} píxeles`)
      distintas++
    }
  }
  console.log(distintas === 0 ? 'Idénticas (salvo las diferencias esperadas).' : `${distintas} capturas distintas.`)
  process.exit(distintas === 0 ? 0 : 1)
}

const label = arg('--label')
if (!label) throw new Error('Falta --label (p. ej. antes) o --comparar <a> <b>')

/** Las 20 páginas (es y en) y las dos 404, como en src/shared/i18n/routes.ts. */
const TODAS = [
  '/',
  '/nosotros/',
  '/proyectos/',
  '/salud-y-medicina-tradicional/',
  '/eventos/',
  '/galeria/',
  '/colaborar/',
  '/contacto/',
  '/privacidad/',
  '/gracias/',
  '/no-existe/',
  '/en/',
  '/en/about/',
  '/en/projects/',
  '/en/health-and-traditional-medicine/',
  '/en/events/',
  '/en/gallery/',
  '/en/collaborate/',
  '/en/contact/',
  '/en/privacy/',
  '/en/thank-you/',
  '/en/no-existe/',
]
// Sin la barra inicial también vale (Git Bash convierte «/ruta» en una ruta de Windows): «--paginas ,proyectos/».
const paginas =
  arg('--paginas')
    ?.split(',')
    .map((p) => (p.startsWith('/') ? p : `/${p}`)) ?? TODAS
const anchos = (arg('--anchos') ?? '390,768,1440').split(',').map(Number)
const prefs = arg('--prefs')
const ocultarBoton = process.argv.includes('--ocultar-boton')
const panel = process.argv.includes('--panel')
const raton = arg('--raton')
const ventana = panel || raton !== undefined || process.argv.includes('--ventana')
const contrasteSistema = process.argv.includes('--contraste-sistema')
const nombreDe = (ruta) => (ruta === '/' ? 'inicio' : ruta.replace(/^\/|\/$/g, '').replace(/\//g, '_'))

const OUT = `${BASE_DIR}/${label}`
const PORT = 4181
const BASE = `http://localhost:${PORT}`
mkdirSync(OUT, { recursive: true })

const server = spawn(process.execPath, ['scripts/preview.mjs'], {
  env: { ...process.env, PORT: String(PORT) },
  stdio: 'ignore',
})
try {
  for (let i = 0; i < 50; i++) {
    try {
      if ((await fetch(BASE)).ok) break
    } catch {
      /* aún no escucha */
    }
    await new Promise((r) => setTimeout(r, 200))
  }
  const browser = await chromium.launch()
  for (const width of anchos) {
    const ctx = await browser.newContext({
      viewport: { width, height: 900 },
      reducedMotion: 'reduce',
      contrast: contrasteSistema ? 'more' : 'no-preference',
    })
    await ctx.addInitScript((p) => {
      sessionStorage.setItem('ecoyai-intro-seen', '1')
      if (p) localStorage.setItem('ecoyai-a11y', p)
    }, prefs ?? null)
    const page = await ctx.newPage()
    for (const ruta of paginas) {
      // Sin networkidle: los audios de Salud y los videos piden datos sin parar.
      await page.goto(BASE + ruta, { waitUntil: 'load' })
      await page.waitForLoadState('networkidle', { timeout: 3000 }).catch(() => {})
      await page.evaluate(() => document.fonts.ready)
      // Recorre la página para que carguen las imágenes diferidas y vuelve arriba.
      await page.evaluate(async () => {
        for (let y = 0; y < document.documentElement.scrollHeight; y += innerHeight / 2) {
          scrollTo(0, y)
          await new Promise((r) => setTimeout(r, 60))
        }
        scrollTo(0, 0)
      })
      await page.waitForLoadState('networkidle', { timeout: 3000 }).catch(() => {})
      // Imágenes visibles ya decodificadas; las ocultas (diferidas que nunca cargan) no se esperan.
      await page.evaluate(() =>
        Promise.race([
          Promise.all([...document.images].filter((img) => img.complete).map((img) => img.decode().catch(() => {}))),
          new Promise((r) => setTimeout(r, 3000)),
        ]),
      )
      if (ocultarBoton) await page.addStyleTag({ content: '[data-a11y-boton]{visibility:hidden!important}' })
      const archivo = `${OUT}/${nombreDe(ruta)}-${width}.png`
      if (raton !== undefined) await page.mouse.move(width / 2, Number(raton))
      if (panel) {
        await page.locator('[data-a11y-boton]').click()
        await page.waitForTimeout(200)
      }
      await page.screenshot({ path: archivo, fullPage: !ventana, animations: 'disabled', caret: 'hide' })
      const desborde = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)
      console.log(label, width, ruta, desborde ? `DESBORDE ${desborde}px` : 'ok')
    }
    await ctx.close()
  }
  await browser.close()
} finally {
  server.kill()
}

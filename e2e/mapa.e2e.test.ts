// «Resguardos y cabildos» (Proyectos): vinculación entre el mapa y la lista, rótulos del mapa en el navegador y axe con
// cada panel abierto. El mapa es SVG en el HTML: no depende de ningún archivo de Git LFS.
import { spawn, type ChildProcess } from 'node:child_process'
import AxeBuilder from '@axe-core/playwright'
import { chromium, type Browser, type Page } from 'playwright'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { PRESENCIA } from '@/content/territorio'
import { LANGS, pathFor } from '@/shared/i18n/routes'
import { revisarRotulos } from './rotulos-mapa'

const PORT = 4198
const BASE = `http://localhost:${PORT}`
const MUNICIPIOS = PRESENCIA['lengua-siona']!.map((p) => p.municipio)

let server: ChildProcess
let browser: Browser

beforeAll(async () => {
  server = spawn(process.execPath, ['scripts/preview.mjs'], {
    env: { ...process.env, PORT: String(PORT) },
    stdio: 'ignore',
  })
  for (let i = 0; ; i++) {
    try {
      if ((await fetch(BASE)).ok) break
    } catch {
      if (i > 50) throw new Error('El servidor de preview no arrancó (¿ejecutaste pnpm run build?)')
    }
    await new Promise((r) => setTimeout(r, 200))
  }
  browser = await chromium.launch()
}, 30_000)

afterAll(async () => {
  await browser?.close()
  server?.kill()
})

async function abrir(lang: 'es' | 'en', width: number, height = 900, tactil = false) {
  const ctx = await browser.newContext({
    viewport: { width, height },
    reducedMotion: 'reduce',
    hasTouch: tactil,
    isMobile: tactil,
  })
  const page = await ctx.newPage()
  await page.goto(BASE + pathFor('proyectos', lang), { waitUntil: 'networkidle' })
  return page
}

const abiertos = (page: Page) =>
  page
    .locator('button[id^="municipio-"][aria-expanded="true"]')
    .evaluateAll((bs) => bs.map((b) => b.id.replace(/^municipio-|-btn$/g, '')))

const destacados = (page: Page) =>
  page
    .locator('[data-municipio].fill-chagra-oscura')
    .evaluateAll((fs) => fs.map((f) => f.getAttribute('data-municipio')))

/** Un punto de la pantalla donde lo que está encima es la FORMA del municipio (no su nombre, el río ni otro). */
async function puntoEn(page: Page, id: string) {
  await page.locator('figure svg[role="img"]').evaluate((e) => e.scrollIntoView({ block: 'start' }))
  await page.evaluate(() => window.scrollBy({ top: -120, behavior: 'instant' }))
  const punto = await page.locator(`[data-municipio="${id}"]`).evaluate((forma) => {
    const r = forma.getBoundingClientRect()
    const libres: [number, number][] = []
    for (let i = 1; i < 30; i++)
      for (let j = 1; j < 30; j++) {
        const [x, y] = [r.left + (r.width * i) / 30, r.top + (r.height * j) / 30]
        // Con holgura: el punto y sus vecinos caen en la forma.
        if (
          [
            [0, 0],
            [3, 0],
            [-3, 0],
            [0, 3],
            [0, -3],
          ].every(([dx, dy]) => document.elementFromPoint(x + dx!, y + dy!) === forma)
        )
          libres.push([x, y])
      }
    return libres[Math.floor(libres.length / 2)] ?? null
  })
  if (!punto) throw new Error(`${id}: no hay un punto libre en su forma`)
  return { x: punto[0], y: punto[1] }
}

describe.each(LANGS)('vinculación mapa y lista · %s', (lang) => {
  it('con el ratón: pasar por cada municipio destacado abre su panel y lo resalta; salir no lo cierra', async () => {
    const page = await abrir(lang, 1440)
    for (const id of MUNICIPIOS) {
      const { x, y } = await puntoEn(page, id)
      await page.mouse.move(x, y)
      await expect.poll(() => abiertos(page)).toEqual([id])
      expect(await destacados(page)).toEqual([id])
    }
    await page.mouse.move(2, 2)
    await page.waitForTimeout(400)
    expect(await abiertos(page)).toEqual([MUNICIPIOS.at(-1)])
    await page.context().close()
  })

  it('con el ratón: un clic en la forma o en el nombre abre, y repetirlo no cierra', async () => {
    const page = await abrir(lang, 1440)
    const { x, y } = await puntoEn(page, 'orito')
    await page.mouse.click(x, y)
    await page.mouse.click(x, y)
    expect(await abiertos(page)).toEqual(['orito'])
    await page.locator('text[data-rotulo="mocoa"]:visible').click()
    expect(await abiertos(page)).toEqual(['mocoa'])
    await page.context().close()
  })

  it('en móvil: al tocar el mapa se abre el panel y la página se desplaza lo mínimo hasta verlo', async () => {
    const page = await abrir(lang, 390, 700, true)
    const { x, y } = await puntoEn(page, 'puerto-leguizamo')
    const panel = page.locator('li:has(#municipio-puerto-leguizamo-panel)')
    const abajo = () => panel.evaluate((e) => Math.round(e.getBoundingClientRect().bottom - innerHeight))
    const antes = await page.evaluate(() => scrollY)
    await page.touchscreen.tap(x, y)
    await expect.poll(() => abiertos(page)).toEqual(['puerto-leguizamo'])
    expect(await destacados(page)).toEqual(['puerto-leguizamo'])
    // Lo mínimo: el borde inferior del panel queda en el borde inferior de la pantalla, menos el margen que deja libre la
    // pestaña de accesibilidad (scroll-padding-bottom de <html>).
    const margen = await page.evaluate(() =>
      Math.round(parseFloat(getComputedStyle(document.documentElement).scrollPaddingBottom)),
    )
    expect(margen).toBe(72)
    await expect.poll(abajo).toBeLessThanOrEqual(1 - margen)
    expect(await abajo()).toBeGreaterThanOrEqual(-2 - margen)
    expect(await page.evaluate(() => scrollY)).toBeGreaterThan(antes)
    await page.context().close()
  })

  it('el teclado usa la lista: el mapa no tiene paradas de tabulación y abrir desde ella resalta el municipio', async () => {
    const page = await abrir(lang, 1440)
    expect(
      await page.locator('figure:has(svg[role="img"]) svg :is(a, button, [tabindex], [focusable="true"])').count(),
    ).toBe(0)
    await page.locator(`#municipio-${MUNICIPIOS[0]}-btn`).focus()
    for (const [i, id] of MUNICIPIOS.entries()) {
      await page.keyboard.press('Enter')
      expect(await abiertos(page)).toEqual([id])
      expect(await destacados(page)).toEqual([id])
      if (i < MUNICIPIOS.length - 1) await page.keyboard.press('Tab')
    }
    await page.context().close()
  })
})

describe('rótulos del mapa en el navegador', () => {
  // 1024 es el ancho en que la columna del mapa es estrecha (solo 4 nombres) aun en dos columnas.
  it.each(
    LANGS.flatMap((lang) =>
      (
        [
          [390, 4],
          [768, 13],
          [1024, 4],
          [1440, 13],
        ] as const
      ).map(([width, nombres]) => ({ lang, width, nombres })),
    ),
  )(
    '$lang a $width px: $nombres nombres, cada uno dentro de su municipio o con guía; ninguno cortado ni solapado',
    async ({ lang, width, nombres }) => {
      const page = await abrir(lang, width)
      // Las medidas dependen de las fuentes del sitio: sin ellas la prueba no diría nada.
      const fuentes = await page.evaluate(async () => {
        const pedidas = ['400 20px Fraunces', '400 14px Inter', '500 14px Inter']
        const cargadas = await Promise.all(pedidas.map((f) => document.fonts.load(f)))
        await document.fonts.ready
        return cargadas.every((c) => c.length > 0)
      })
      expect(fuentes, 'no cargaron Fraunces e Inter').toBe(true)
      const { vistos, fallos } = await page.evaluate(revisarRotulos)
      expect(fallos).toEqual([])
      expect(vistos).toHaveLength(nombres)
      await page.context().close()
    },
  )
})

describe('axe con cada panel abierto', () => {
  it.each(LANGS.flatMap((lang) => [1280, 390].map((width) => ({ lang, width }))))(
    '$lang a $width px: sin infracciones nuevas',
    async ({ lang, width }) => {
      const page = await abrir(lang, width)
      const fallos: string[] = []
      for (const id of MUNICIPIOS) {
        await page.locator(`#municipio-${id}-btn`).click()
        const { violations } = await new AxeBuilder({ page })
          .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'])
          .analyze()
        for (const v of violations)
          for (const n of v.nodes)
            // Conocida (ver KNOWN en site.e2e.test.ts): el selector de idioma del encabezado.
            if (!(v.id === 'label-content-name-mismatch' && /hreflang=/.test(n.html)))
              fallos.push(`${id} · ${v.id}: ${n.target.join(' ')}`)
      }
      expect(fallos).toEqual([])
      await page.context().close()
    },
    90_000,
  )
})

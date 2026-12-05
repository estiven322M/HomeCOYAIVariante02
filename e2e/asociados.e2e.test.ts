// Extremo a extremo de la franja de asociados (Playwright + Vitest) contra build/client servido con scripts/preview.mjs.
// Con los datos publicados (1 a 4) comprueba la fila estática; el carrusel solo se prueba contra la demo local:
//   ASOCIADOS_DEMO=1 pnpm build && ASOCIADOS_DEMO=1 pnpm test:e2e e2e/asociados.e2e.test.ts
// (con la variable, vitest.e2e.config.ts lee los mismos datos que ese build). Después, volver a construir sin ella.
import { spawn, type ChildProcess } from 'node:child_process'
import AxeBuilder from '@axe-core/playwright'
import { chromium, type Browser, type BrowserContextOptions, type Locator, type Page } from 'playwright'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { dict } from '@/content'
import { ASOCIADOS } from '@/content/asociados'
import { LANGS, ROUTES, pathFor, type RouteKey } from '@/shared/i18n/routes'

const PORT = 4196
const BASE = `http://localhost:${PORT}`
const ESCRITORIO = { width: 1440, height: 900 }
const MOVIL = { width: 390, height: 844 }
const MIN_CARRUSEL = 5
const N = ASOCIADOS.length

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
      /* aún no escucha */
    }
    if (i === 50) throw new Error('El servidor de preview no arrancó (¿ejecutaste pnpm run build?)')
    await new Promise((r) => setTimeout(r, 200))
  }
  browser = await chromium.launch()
}, 30_000)

afterAll(async () => {
  await browser?.close()
  server?.kill()
})

/** Abre una página con el intro ya visto; por defecto, con movimiento reducido. */
async function abrir(ruta: string, opciones: BrowserContextOptions = {}) {
  const ctx = await browser.newContext({ viewport: ESCRITORIO, reducedMotion: 'reduce', ...opciones })
  if (opciones.javaScriptEnabled !== false) {
    await ctx.addInitScript(() => sessionStorage.setItem('ecoyai-intro-seen', '1'))
  }
  const page = await ctx.newPage()
  await page.goto(BASE + ruta, { waitUntil: 'networkidle' })
  return page
}

/** La franja es la sección inmediatamente anterior al pie. */
const franjaDe = (page: Page) => page.locator('section:has(+ footer)')
const pistaDe = (franja: Locator) => franja.getByRole('list')
const scrollLeft = (pista: Locator) => pista.evaluate((el) => Math.round(el.scrollLeft))
/** Lo que el lector de pantalla oye, sin los espacios que Chromium pone alrededor de las piezas ocultas. */
const nombreEsperado = (lang: 'es' | 'en', nombre: string) => {
  const a = dict[lang].common.asociados
  return `${nombre}: ${a.visit}, ${a.newTab}`
}
const normalizar = (s: string) =>
  s
    .replace(/\s+([:,])/g, '$1')
    .replace(/\s+/g, ' ')
    .trim()

/** Nombre accesible calculado por Chromium (árbol de accesibilidad), no por el DOM. */
async function nombresDeEnlaces(franja: Locator) {
  const snapshot = await franja.ariaSnapshot()
  return [...snapshot.matchAll(/link "([^"]+)"/g)].map((m) => normalizar(m[1]!))
}

describe.skipIf(N === 0)('franja de asociados: en todas las páginas', () => {
  const rutas = LANGS.flatMap((lang) => [
    ...(Object.keys(ROUTES) as RouteKey[]).map((key) => ({ lang, ruta: pathFor(key, lang) })),
    { lang, ruta: lang === 'es' ? '/no-existe/' : '/en/no-existe/' },
  ])

  it.each(rutas)('$ruta: justo encima del pie, un enlace por asociado a pestaña nueva', async ({ lang, ruta }) => {
    const page = await abrir(ruta)
    const franja = franjaDe(page)
    await expect(franja.count()).resolves.toBe(1)
    await expect(franja.getByRole('heading', { level: 2 }).textContent()).resolves.toBe(
      dict[lang].common.asociados.title,
    )
    const enlaces = franja.getByRole('link')
    await expect(enlaces.count()).resolves.toBe(N)
    for (const [i, asociado] of ASOCIADOS.entries()) {
      const enlace = enlaces.nth(i)
      await expect(enlace.getAttribute('href')).resolves.toBe(asociado.url)
      await expect(enlace.getAttribute('target')).resolves.toBe('_blank')
      await expect(enlace.getAttribute('rel')).resolves.toBe('noopener noreferrer')
    }
    await expect(nombresDeEnlaces(franja)).resolves.toEqual(ASOCIADOS.map((a) => nombreEsperado(lang, a.nombre)))
    // Ninguna pieza oculta se escapa de la franja ni ensancha la página.
    await expect(page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).resolves.toBe(0)
    await page.context().close()
  })
})

describe.skipIf(N === 0).each(LANGS)('franja de asociados · %s', (lang) => {
  const ruta = pathFor('home', lang)

  it.each([
    ['escritorio', ESCRITORIO],
    ['móvil', MOVIL],
  ] as const)('axe (WCAG 2.2 A/AA) sin infracciones en %s', async (_, viewport) => {
    const page = await abrir(ruta, { viewport })
    await franjaDe(page).scrollIntoViewIfNeeded()
    const { violations } = await new AxeBuilder({ page })
      .include('section:has(+ footer)')
      .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
      .analyze()
    expect(violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target).join(' ')}`)).toEqual([])
    await page.context().close()
  })

  it('el foco del enlace es visible (contorno achiote)', async () => {
    const page = await abrir(ruta)
    const enlace = franjaDe(page).getByRole('link').first()
    await enlace.focus()
    await page.keyboard.press('Shift+Tab')
    await page.keyboard.press('Tab')
    const contorno = await enlace.evaluate((el) => {
      const s = getComputedStyle(el)
      return `${s.outlineStyle} ${s.outlineWidth} ${s.outlineColor}`
    })
    expect(contorno).toBe('solid 2px rgb(158, 59, 34)')
    await page.context().close()
  })

  it('en móvil, cada enlace y control mide al menos 44 px de alto', async () => {
    const page = await abrir(ruta, { viewport: MOVIL, hasTouch: true })
    const franja = franjaDe(page)
    await franja.scrollIntoViewIfNeeded()
    const pequenos = await franja.evaluate(
      (s) =>
        [...s.querySelectorAll('a, button')]
          .map((el) => el.getBoundingClientRect())
          .filter((r) => r.width > 0 && (r.height < 44 || r.width < 44)).length,
    )
    expect(pequenos).toBe(0)
    await page.context().close()
  })

  it('sin JavaScript, todos los asociados siguen ahí y sin botones', async () => {
    const page = await abrir(ruta, { javaScriptEnabled: false })
    const franja = franjaDe(page)
    await expect(franja.getByRole('link').count()).resolves.toBe(N)
    await expect(franja.getByRole('button').count()).resolves.toBe(0)
    await page.context().close()
  })
})

describe.skipIf(N === 0 || N >= MIN_CARRUSEL)('franja de asociados: fila estática', () => {
  it('no es un carrusel: sin flechas, puntos ni desplazamiento', async () => {
    const page = await abrir(pathFor('home', 'es'))
    const franja = franjaDe(page)
    await expect(franja.getAttribute('aria-roledescription')).resolves.toBeNull()
    await expect(franja.getByRole('button').count()).resolves.toBe(0)
    await page.context().close()
  })
})

describe.skipIf(N < MIN_CARRUSEL).each(LANGS)('carrusel de asociados · %s', (lang) => {
  const a = dict[lang].common.asociados
  const ruta = pathFor('home', lang)
  const visibles = (franja: Locator, nombre: string) =>
    franja.getByRole('button', { name: nombre, exact: true }).filter({ visible: true })
  const puntos = (franja: Locator) =>
    franja.getByRole('group', { name: a.groups }).filter({ visible: true }).getByRole('button')
  const activo = (franja: Locator) =>
    puntos(franja).evaluateAll((bs) => bs.findIndex((b) => b.getAttribute('aria-current') === 'true'))

  it('escritorio: 5 visibles; «siguientes» lleva al final, conserva el foco y se desactiva', async () => {
    const page = await abrir(ruta)
    const franja = franjaDe(page)
    await franja.scrollIntoViewIfNeeded()
    await expect(franja.getAttribute('aria-roledescription')).resolves.toBe(a.carousel)
    await expect(puntos(franja).count()).resolves.toBe(Math.ceil(N / 5))
    const anterior = visibles(franja, a.prev)
    const siguiente = visibles(franja, a.next)
    await expect(anterior.getAttribute('aria-disabled')).resolves.toBe('true')
    await expect(activo(franja)).resolves.toBe(0)

    const pista = pistaDe(franja)
    const max = await pista.evaluate((el) => el.scrollWidth - el.clientWidth)
    expect(max).toBeGreaterThan(0)
    // Hasta el último grupo con el teclado: Enter sobre la flecha enfocada.
    await siguiente.focus()
    for (let i = 1; i < Math.ceil(N / 5); i++) await page.keyboard.press('Enter')
    // Con «reducir movimiento» el salto es inmediato.
    await expect(scrollLeft(pista)).resolves.toBe(max)
    await expect(siguiente.getAttribute('aria-disabled')).resolves.toBe('true')
    await expect(page.evaluate(() => document.activeElement?.getAttribute('aria-label'))).resolves.toBe(a.next)
    await expect(activo(franja)).resolves.toBe(Math.ceil(N / 5) - 1)
    // El último asociado se ve entero dentro de la pista.
    const dentro = await franja
      .getByRole('link')
      .last()
      .evaluate((el) => {
        const r = el.getBoundingClientRect()
        const p = el.closest('ul')!.getBoundingClientRect()
        return r.left >= p.left - 1 && r.right <= p.right + 1
      })
    expect(dentro).toBe(true)
    // «anteriores» vuelve al principio.
    await anterior.click()
    await expect(scrollLeft(pista)).resolves.toBe(0)
    await page.context().close()
  })

  it('sin «reducir movimiento» desliza con suavidad y llega al mismo sitio', async () => {
    const page = await abrir(ruta, { reducedMotion: 'no-preference' })
    const franja = franjaDe(page)
    await franja.scrollIntoViewIfNeeded()
    const pista = pistaDe(franja)
    await puntos(franja).last().click()
    const inmediato = await scrollLeft(pista)
    const max = await pista.evaluate((el) => el.scrollWidth - el.clientWidth)
    expect(inmediato).toBeLessThan(max)
    await expect.poll(() => scrollLeft(pista), { timeout: 3000 }).toBe(max)
    await page.context().close()
  })

  it('tabular hasta un asociado oculto lo trae a la vista y actualiza el punto activo', async () => {
    const page = await abrir(ruta)
    const franja = franjaDe(page)
    await franja.getByRole('link').first().focus()
    for (let i = 1; i < N; i++) await page.keyboard.press('Tab')
    await expect(page.evaluate(() => document.activeElement?.getAttribute('href'))).resolves.toBe(ASOCIADOS.at(-1)!.url)
    await expect.poll(() => activo(franja)).toBe(Math.ceil(N / 5) - 1)
    // Tras el último asociado, el foco sale del carrusel (sin trampa): a los puntos y luego al pie.
    await page.keyboard.press('Tab')
    await expect(page.evaluate(() => document.activeElement?.closest('[role="group"]') !== null)).resolves.toBe(true)
    await page.context().close()
  })

  it('no avanza solo', async () => {
    const page = await abrir(ruta, { reducedMotion: 'no-preference' })
    const pista = pistaDe(franjaDe(page))
    await page.waitForTimeout(4000)
    await expect(scrollLeft(pista)).resolves.toBe(0)
    await page.context().close()
  })

  it('móvil: 2 visibles, se desliza con el dedo y el punto activo lo sigue', async () => {
    const page = await abrir(ruta, { viewport: MOVIL, hasTouch: true, isMobile: true })
    const franja = franjaDe(page)
    await franja.scrollIntoViewIfNeeded()
    await expect(puntos(franja).count()).resolves.toBe(Math.ceil(N / 2))
    await expect(visibles(franja, a.prev).count()).resolves.toBe(1)
    const pista = pistaDe(franja)
    const caja = (await pista.boundingBox())!
    const cdp = await page.context().newCDPSession(page)
    // Un deslizamiento real de derecha a izquierda (eventos táctiles del navegador, no un scrollTo).
    const y = Math.round(caja.y + caja.height / 2)
    const desde = Math.round(caja.x + caja.width * 0.8)
    const hasta = Math.round(caja.x + caja.width * 0.1)
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: desde, y }] })
    for (let i = 1; i <= 10; i++) {
      const x = desde + ((hasta - desde) * i) / 10
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x, y }] })
    }
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] })
    // El imán deja la pista al comienzo de una tarjeta y el punto pasa al grupo siguiente.
    await expect.poll(() => scrollLeft(pista), { timeout: 3000 }).toBeGreaterThan(0)
    await expect.poll(() => activo(franja), { timeout: 3000 }).toBe(1)
    await page.context().close()
  })

  it('axe sin infracciones tras moverse al último grupo (escritorio y móvil)', async () => {
    for (const viewport of [ESCRITORIO, MOVIL]) {
      const page = await abrir(ruta, { viewport })
      const franja = franjaDe(page)
      await franja.scrollIntoViewIfNeeded()
      await puntos(franja).last().click()
      const { violations } = await new AxeBuilder({ page })
        .include('section:has(+ footer)')
        .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
        .analyze()
      expect(violations.map((v) => v.id)).toEqual([])
      await page.context().close()
    }
  })
})

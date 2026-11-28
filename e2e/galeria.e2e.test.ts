// Pruebas de extremo a extremo de la Galería (Playwright + Vitest) contra build/client servido como Netlify.
// CI no descarga Git LFS: aquí las peticiones de /galeria/*.webp se responden con una imagen generada del tamaño
// declarado en content, así que ninguna prueba depende del contenido de los archivos.
import { spawn, type ChildProcess } from 'node:child_process'
import AxeBuilder from '@axe-core/playwright'
import { chromium, type Browser, type BrowserContextOptions, type Page } from 'playwright'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { dict } from '@/content'
import { FOTOS, TEMAS, type FotoGaleria } from '@/content/galeria'
import { LANGS, pathFor } from '@/shared/i18n/routes'

const PORT = 4197
const BASE = `http://localhost:${PORT}`
const ESCRITORIO = { width: 1440, height: 900 }
const MOVIL = { width: 390, height: 844 }

const fotos: readonly FotoGaleria[] = FOTOS
const ids = fotos.map((f) => f.id)
const deTema = (tema: string) => fotos.filter((f) => f.tema === tema).map((f) => f.id)
/** Un tema con varias fotos (para recorrerlo en el visor) y el que menos tiene (el que más acorta la página). */
const porCantidad = TEMAS.filter((t) => deTema(t).length > 0).sort((a, b) => deTema(b).length - deTema(a).length)
const TEMA_MAYOR = porCantidad[0]!
const TEMA_MENOR = porCantidad.at(-1)!
/** Un año sin fotos: lleva al estado vacío. */
const ANIO_VACIO = 1901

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
    if (i > 50) throw new Error('El servidor de preview no arrancó (¿ejecutaste pnpm run build?)')
    await new Promise((r) => setTimeout(r, 200))
  }
  browser = await chromium.launch()
}, 30_000)

afterAll(async () => {
  await browser?.close()
  server?.kill()
})

/** Imagen del tamaño de la foto (SVG), en lugar del derivado. */
const imagenDe = (url: string) => {
  const nombre = /\/galeria\/(.+)-(400|800|grande)\.webp/.exec(url)
  const foto = fotos.find((f) => f.archivo === nombre?.[1])
  const ancho = foto?.ancho ?? 4
  const alto = foto?.alto ?? 3
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${ancho}" height="${alto}"><rect width="100%" height="100%" fill="#4e6b3a"/></svg>`
}

async function abrir(viewport = ESCRITORIO, opciones: BrowserContextOptions = {}) {
  const ctx = await browser.newContext({ viewport, reducedMotion: 'reduce', ...opciones })
  await ctx.route('**/galeria/*.webp', (route) =>
    route.fulfill({ contentType: 'image/svg+xml', body: imagenDe(route.request().url()) }),
  )
  const page = await ctx.newPage()
  const errores: string[] = []
  page.on('console', (m) => m.type() === 'error' && errores.push(m.text()))
  page.on('pageerror', (e) => errores.push(e.message))
  const pedidas: string[] = []
  page.on('request', (r) => pedidas.push(new URL(r.url()).pathname))
  return { ctx, page, errores, pedidas }
}

/** Carga la URL y espera a que React haya hidratado (el mosaico queda colocado). */
async function ir(page: Page, url: string) {
  await page.goto(BASE + url, { waitUntil: 'networkidle' })
  await page.waitForFunction(() => {
    const item = document.querySelector<HTMLElement>('[data-foto]')
    return !item || item.style.position === 'absolute'
  })
}

const mostradas = (page: Page) =>
  page.locator('[data-foto]').evaluateAll((items) => items.map((i) => (i as HTMLElement).dataset.foto))
const activa = (page: Page) =>
  page.evaluate(() => document.activeElement?.closest<HTMLElement>('[data-foto]')?.dataset.foto)
const visibilidad = (page: Page, selector: string) =>
  page
    .locator(selector)
    .first()
    .evaluate((e) => getComputedStyle(e).visibility)

describe.skipIf(fotos.length === 0).each(LANGS)('Galería · %s', (lang) => {
  const t = dict[lang].galeria
  const path = pathFor('galeria', lang)
  const posicion = (n: number, total: number) =>
    t.visor.posicion.replace('{n}', String(n)).replace('{total}', String(total))
  const alt = (id: string) => (t.fotos as Record<string, { alt: string }>)[id]!.alt
  const visor = (page: Page) => page.getByRole('dialog', { name: t.visor.nombre })
  const chip = (page: Page, name: string) =>
    page.getByRole('group', { name: t.filtros.grupo }).getByRole('button', { name, exact: true })
  const miniatura = (page: Page, id: string) => page.locator(`[data-foto="${id}"] a`)
  const fotoDelVisor = (page: Page) => visor(page).getByRole('img').getAttribute('alt')

  it.each([ESCRITORIO, MOVIL])(
    'orden: el visual (de arriba abajo, a la par gana la izquierda) y el de Tab siguen al publicado a $width px',
    async (viewport) => {
      const { ctx, page } = await abrir(viewport)
      await ir(page, path)
      expect(await mostradas(page)).toEqual(ids)
      const cajas = await page.locator('[data-foto]').evaluateAll((items) =>
        items.map((i) => {
          const r = i.getBoundingClientRect()
          return { x: r.left, y: r.top, w: r.width, h: r.height }
        }),
      )
      expect(new Set(cajas.map((c) => Math.round(c.x))).size).toBe(viewport.width >= 1024 ? 3 : 2)
      let masBaja = -Infinity
      for (const [i, c] of cajas.entries()) {
        expect(c.y, ids[i]).toBeGreaterThanOrEqual(masBaja - 25)
        masBaja = Math.max(masBaja, c.y)
        for (const otra of cajas.slice(i + 1)) {
          const solapan =
            c.x < otra.x + otra.w - 1 && otra.x < c.x + c.w - 1 && c.y < otra.y + otra.h - 1 && otra.y < c.y + c.h - 1
          expect(solapan, ids[i]).toBe(false)
        }
      }
      await miniatura(page, ids[0]!).focus()
      for (const id of ids) {
        expect(await activa(page)).toBe(id)
        await page.keyboard.press('Tab')
      }
      await ctx.close()
    },
  )

  it('filtros y URL: sin mover la página ni añadir historial, anunciados y conservados al cambiar de idioma', async () => {
    const { ctx, page, errores } = await abrir()
    await ir(page, `${path}#fotos`)
    const antes = await page.evaluate(() => ({ y: Math.round(scrollY), historial: history.length }))
    await chip(page, t.filtros.temas[TEMA_MAYOR]).focus()
    await page.keyboard.press('Enter')
    await page.waitForURL(`${BASE}${path}?tema=${TEMA_MAYOR}`)
    await expect.poll(() => mostradas(page)).toEqual(deTema(TEMA_MAYOR))
    expect(await page.evaluate(() => ({ y: Math.round(scrollY), historial: history.length }))).toEqual(antes)
    expect(await page.evaluate(() => document.activeElement?.getAttribute('aria-pressed'))).toBe('true')
    const total = String(deTema(TEMA_MAYOR).length)
    const plantilla = deTema(TEMA_MAYOR).length === 1 ? t.conteo.una : t.conteo.varias
    await expect
      .poll(() => page.locator('[data-filtros] [role="status"]').textContent())
      .toBe(plantilla.replace('{visibles}', total).replace('{total}', total))
    const otro = lang === 'es' ? 'en' : 'es'
    await page.locator(`header a[hreflang="${otro}"]`).click()
    await page.waitForURL(`${BASE}${pathFor('galeria', otro)}?tema=${TEMA_MAYOR}`)
    await expect.poll(() => mostradas(page)).toEqual(deTema(TEMA_MAYOR))
    expect(errores).toEqual([])
    await ctx.close()
  })

  it('estado vacío desde la URL y «Ver todas», que deja el foco en «Todo»', async () => {
    const { ctx, page, errores } = await abrir()
    await ir(page, `${path}?anio=${ANIO_VACIO}`)
    await expect.poll(() => page.getByRole('heading', { name: t.sinResultados.title }).isVisible()).toBe(true)
    expect(await page.getByRole('combobox', { name: t.filtros.anio }).inputValue()).toBe(`anio:${ANIO_VACIO}`)
    await page.getByRole('button', { name: t.sinResultados.verTodas }).click()
    await page.waitForURL(BASE + path)
    await expect.poll(() => mostradas(page)).toEqual(ids)
    expect(await page.evaluate(() => document.activeElement?.textContent)).toBe(t.filtros.todo)
    expect(errores).toEqual([])
    await ctx.close()
  })

  describe('entrar con un filtro en la URL: sin salto (CLS < 0,1) ni errores de hidratación', () => {
    const casos = [`?tema=${TEMA_MAYOR}`, `?tema=${TEMA_MENOR}`, `?anio=${ANIO_VACIO}`].flatMap((q) => [
      q,
      `${q}#fotos`,
    ])

    it.each([ESCRITORIO, MOVIL])(
      'a $width px, con y sin movimiento reducido',
      async (viewport) => {
        const resultados: string[] = []
        // Sin movimiento reducido el desplazamiento a #fotos es suave; con él, instantáneo (el caso más exigente).
        for (const reducedMotion of ['reduce', 'no-preference'] as const)
          for (const caso of casos) {
            const { ctx, page, errores } = await abrir(viewport, { reducedMotion })
            await page.addInitScript(() => {
              const w = window as unknown as { __cls: number }
              w.__cls = 0
              new PerformanceObserver((lista) => {
                for (const e of lista.getEntries() as unknown as { value: number; hadRecentInput: boolean }[])
                  if (!e.hadRecentInput) w.__cls += e.value
              }).observe({ type: 'layout-shift', buffered: true })
            })
            await ir(page, path + caso)
            await page.waitForTimeout(600)
            const cls = await page.evaluate(() => (window as unknown as { __cls: number }).__cls)
            if (cls >= 0.1) resultados.push(`${reducedMotion} ${caso}: CLS ${cls.toFixed(3)}`)
            if (errores.length) resultados.push(`${reducedMotion} ${caso}: ${errores.join(' | ')}`)
            expect(await visibilidad(page, 'main [data-espera-filtro]'), caso).toBe('visible')
            await ctx.close()
          }
        expect(resultados).toEqual([])
      },
      90_000,
    )
  })

  it('si React no llega a aplicar el filtro, a los 1,5 s se muestra todo igual', async () => {
    const { ctx, page } = await abrir()
    await ctx.route('**/assets/*.js', (route) => route.abort())
    await page.goto(`${BASE}${path}?tema=${TEMA_MAYOR}`, { waitUntil: 'domcontentloaded' })
    for (const selector of ['main [data-espera-filtro]', 'footer'])
      expect(await visibilidad(page, selector), selector).toBe('hidden')
    await expect.poll(() => visibilidad(page, 'main [data-espera-filtro]'), { timeout: 4_000 }).toBe('visible')
    expect(await visibilidad(page, 'footer')).toBe('visible')
    expect(await mostradas(page)).toEqual(ids)
    await ctx.close()
  })

  it('sin JavaScript: todas las fotos enlazadas a la grande, sin filtros y sin nada oculto', async () => {
    const { ctx, page } = await abrir(MOVIL, { javaScriptEnabled: false })
    await page.goto(`${BASE}${path}?tema=${TEMA_MAYOR}`)
    expect(await mostradas(page)).toEqual(ids)
    expect(await page.locator('[data-filtros]').isVisible()).toBe(false)
    expect(await visibilidad(page, 'footer')).toBe('visible')
    for (const f of fotos) {
      expect(await miniatura(page, f.id).getAttribute('href')).toBe(`/galeria/${f.archivo}-grande.webp`)
      expect(await miniatura(page, f.id).isVisible(), f.id).toBe(true)
    }
    await miniatura(page, ids[0]!).click()
    await page.waitForURL(`${BASE}/galeria/${fotos[0]!.archivo}-grande.webp`)
    await ctx.close()
  })

  it('visor: modal con foco atrapado, flechas en círculo, precarga, Esc y foco de vuelta sin mover la página', async () => {
    const { ctx, page, errores, pedidas } = await abrir()
    await ir(page, `${path}#fotos`)
    const grande = (i: number) => `/galeria/${fotos[(i + fotos.length) % fotos.length]!.archivo}-grande.webp`
    await miniatura(page, ids[2]!).scrollIntoViewIfNeeded()
    const y = await page.evaluate(() => Math.round(scrollY))
    const anchoLista = await page.locator('main ul').evaluate((u) => u.clientWidth)
    expect(pedidas.filter((p) => p.endsWith('-grande.webp'))).toEqual([])
    await miniatura(page, ids[2]!).click()
    await expect.poll(() => visor(page).isVisible()).toBe(true)
    expect(await visor(page).evaluate((d) => d.matches(':modal'))).toBe(true)
    expect(await visor(page).getAttribute('aria-modal')).toBe('true')
    expect(await page.evaluate(() => document.activeElement?.textContent)).toBe(t.visor.cerrar)
    expect(await visor(page).textContent()).toContain(posicion(3, ids.length))
    await expect
      .poll(() => [1, 2, 3].every((i) => pedidas.includes(grande(i))), { message: 'foto y vecinas' })
      .toBe(true)
    expect(pedidas).not.toContain(grande(4))
    for (let i = 0; i < 8; i++) {
      await page.keyboard.press(i < 4 ? 'Tab' : 'Shift+Tab')
      expect(await page.evaluate(() => !!document.activeElement?.closest('dialog'))).toBe(true)
    }
    // Desde la tercera, en círculo: segunda, primera, última y otra vez la primera.
    for (const [tecla, i] of [
      ['ArrowLeft', 1],
      ['ArrowLeft', 0],
      ['ArrowLeft', ids.length - 1],
      ['ArrowRight', 0],
    ] as const) {
      await page.keyboard.press(tecla)
      await expect.poll(() => fotoDelVisor(page)).toBe(alt(ids[i]!))
    }
    // Con movimiento reducido (y en general) el visor no anima nada.
    expect(await visor(page).evaluate((d) => d.getAnimations({ subtree: true }).length)).toBe(0)
    // La foto no se amplía ni se sale de la pantalla.
    const caja = await visor(page)
      .getByRole('img')
      .evaluate((i: HTMLImageElement) => {
        const r = i.getBoundingClientRect()
        return { w: r.width, h: r.height, natural: i.naturalWidth, arriba: r.top, abajo: r.bottom }
      })
    expect(caja.w).toBeLessThanOrEqual(caja.natural + 1)
    expect(caja.arriba).toBeGreaterThanOrEqual(0)
    expect(caja.abajo).toBeLessThanOrEqual(ESCRITORIO.height)
    await page.keyboard.press('Escape')
    await expect.poll(() => visor(page).count()).toBe(0)
    await expect.poll(() => activa(page)).toBe(ids[2])
    expect(await page.evaluate(() => Math.round(scrollY))).toBe(y)
    expect(await page.locator('main ul').evaluate((u) => u.clientWidth)).toBe(anchoLista)
    expect(await page.evaluate(() => document.documentElement.style.overflow)).toBe('')
    expect(errores).toEqual([])
    await ctx.close()
  })

  it('visor y «Atrás»: cierra el visor sin salir de la página; «Adelante» lo reabre', async () => {
    const { ctx, page } = await abrir(MOVIL)
    await ir(page, `${path}?tema=${TEMA_MAYOR}`)
    const url = page.url()
    const historial = await page.evaluate(() => history.length)
    const [primera] = deTema(TEMA_MAYOR)
    await miniatura(page, primera!).click()
    await expect.poll(() => visor(page).isVisible()).toBe(true)
    for (const id of deTema(TEMA_MAYOR).slice(1, 3)) {
      await page.keyboard.press('ArrowRight')
      await expect.poll(() => fotoDelVisor(page)).toBe(alt(id))
    }
    expect(await page.evaluate(() => history.length)).toBe(historial + 1)
    await page.goBack()
    await expect.poll(() => visor(page).count()).toBe(0)
    expect(page.url()).toBe(url)
    await expect.poll(() => activa(page)).toBe(primera)
    await page.goForward()
    await expect.poll(() => visor(page).isVisible()).toBe(true)
    // «Cerrar» retrocede igual.
    await visor(page).getByRole('button', { name: t.visor.cerrar }).click()
    await expect.poll(() => visor(page).count()).toBe(0)
    expect(page.url()).toBe(url)
    await ctx.close()
  })

  it('visor en móvil: deslizar con el dedo cambia de foto; en vertical, no', async () => {
    const { ctx, page } = await abrir(MOVIL, { hasTouch: true, isMobile: true })
    await ir(page, path)
    await miniatura(page, ids[0]!).tap()
    await expect.poll(() => visor(page).isVisible()).toBe(true)
    const cdp = await ctx.newCDPSession(page)
    const deslizar = async (dx: number, dy: number) => {
      const punto = (i: number) => [{ x: 200 + (dx * i) / 8, y: 380 + (dy * i) / 8 }]
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: punto(0) })
      for (let i = 1; i <= 8; i++)
        await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: punto(i) })
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] })
      await page.waitForTimeout(150)
    }
    await deslizar(-140, 5)
    await expect.poll(() => fotoDelVisor(page)).toBe(alt(ids[1]!))
    await deslizar(140, -5)
    await expect.poll(() => fotoDelVisor(page)).toBe(alt(ids[0]!))
    await deslizar(10, 160)
    await expect.poll(() => fotoDelVisor(page)).toBe(alt(ids[0]!))
    // La barra inferior: anterior, cerrar y siguiente, a la vista y de al menos 44 px.
    for (const name of [t.visor.anterior, t.visor.cerrar, t.visor.siguiente]) {
      const b = await visor(page).getByRole('button', { name }).boundingBox()
      expect(b!.y + b!.height, name).toBeLessThanOrEqual(MOVIL.height)
      expect(Math.min(b!.width, b!.height), name).toBeGreaterThanOrEqual(44)
    }
    await ctx.close()
  })

  it('visor con ahorro de datos: no precarga las vecinas', async () => {
    const { ctx, page, pedidas } = await abrir()
    await page.addInitScript(() =>
      Object.defineProperty(navigator, 'connection', { configurable: true, value: { saveData: true } }),
    )
    await ir(page, path)
    await miniatura(page, ids[2]!).click()
    await expect.poll(() => visor(page).isVisible()).toBe(true)
    await page.waitForTimeout(600)
    expect(pedidas.filter((p) => p.endsWith('-grande.webp'))).toEqual([`/galeria/${fotos[2]!.archivo}-grande.webp`])
    await ctx.close()
  })

  it.each([ESCRITORIO, MOVIL])(
    'axe (WCAG A/AA) en la vista filtrada, el estado vacío y el visor a $width px',
    async (viewport) => {
      const { ctx, page } = await abrir(viewport)
      const revisar = async (vista: string) => {
        const { violations } = await new AxeBuilder({ page })
          .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'])
          .analyze()
        // Conocida y ajena a la Galería: el selector de idioma del encabezado (ver site.e2e y known-issues).
        return violations.flatMap((v) =>
          v.nodes
            .filter((n) => !(v.id === 'label-content-name-mismatch' && n.html.includes('hreflang')))
            .map((n) => `${vista} · ${v.id}: ${n.target.join(' ')}`),
        )
      }
      await ir(page, `${path}?tema=${TEMA_MAYOR}`)
      const fallos = await revisar('filtrada')
      await ir(page, `${path}?anio=${ANIO_VACIO}`)
      fallos.push(...(await revisar('vacío')))
      await ir(page, path)
      await miniatura(page, ids[0]!).click()
      await expect.poll(() => visor(page).isVisible()).toBe(true)
      fallos.push(...(await revisar('visor')))
      expect(fallos).toEqual([])
      await ctx.close()
    },
    60_000,
  )
})

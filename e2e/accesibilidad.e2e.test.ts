// Panel de accesibilidad: el panel (teclado, foco, Esc, «Atrás», sin desplazamiento horizontal), la aplicación antes de
// pintar y cada opción en todas las páginas (sin desborde horizontal y axe sin infracciones nuevas).
// Uso: pnpm run build && pnpm run test:e2e e2e/accesibilidad.e2e.test.ts
import { spawn, type ChildProcess } from 'node:child_process'
import { readFileSync } from 'node:fs'
import AxeBuilder from '@axe-core/playwright'
import { chromium, type Browser, type Page } from 'playwright'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { dict } from '@/content'
import { CLAVE, NOMBRES_ATRIBUTOS, type Preferencias } from '@/shared/a11y/preferencias'
import { LANGS, pathFor } from '@/shared/i18n/routes'
import { AXE_PAGES, esConocida } from './axe-conocidas'

const PORT = 4198
const BASE = `http://localhost:${PORT}`

let server: ChildProcess
let browser: Browser

beforeAll(async () => {
  server = spawn(process.execPath, ['scripts/preview.mjs'], {
    env: { ...process.env, PORT: String(PORT) },
    stdio: 'ignore',
  })
  for (let i = 0; i < 50; i++) {
    try {
      if ((await fetch(BASE)).ok) break
    } catch {
      /* aún no escucha */
    }
    await new Promise((r) => setTimeout(r, 200))
  }
  browser = await chromium.launch()
}, 30_000)

afterAll(async () => {
  await browser?.close()
  server?.kill()
})

/** Contexto con el intro visto, movimiento reducido y, si se dan, preferencias ya guardadas. */
async function contexto(
  width: number,
  prefs?: Partial<Preferencias>,
  extra: Parameters<Browser['newContext']>[0] = {},
) {
  const ctx = await browser.newContext({ viewport: { width, height: 900 }, reducedMotion: 'reduce', ...extra })
  await ctx.addInitScript(
    ([clave, p]) => {
      sessionStorage.setItem('ecoyai-intro-seen', '1')
      if (p) localStorage.setItem(clave, p)
    },
    [CLAVE, prefs ? JSON.stringify(prefs) : null] as const,
  )
  return ctx
}

/**
 * Recorre las páginas de 4 en 4, en pestañas simultáneas del mismo contexto: en serie, las ~900 cargas de los barridos
 * de opciones y de héroes no cabían en el tiempo del job de CI. El resultado se ordena: no depende de quién acaba antes.
 */
const SIMULTANEAS = 4
async function enParalelo<T>(items: readonly T[], revisar: (item: T) => Promise<string[]>): Promise<string[]> {
  const cola = [...items]
  const fallos: string[] = []
  await Promise.all(
    Array.from({ length: SIMULTANEAS }, async () => {
      for (let item = cola.shift(); item !== undefined; item = cola.shift()) fallos.push(...(await revisar(item)))
    }),
  )
  return fallos.sort()
}

const atributosDeHtml = (page: Page) =>
  page.evaluate(
    (nombres) =>
      Object.fromEntries(
        nombres
          .filter((n) => document.documentElement.hasAttribute(n))
          .map((n) => [n, document.documentElement.getAttribute(n)]),
      ),
    NOMBRES_ATRIBUTOS,
  )

describe.each(LANGS)('panel · %s', (lang) => {
  const a = dict[lang].common.a11y
  const boton = (page: Page) => page.locator('[data-a11y-boton]')
  const panel = (page: Page) => page.getByRole('dialog', { name: a.titulo })

  it('escritorio: no modal, foco al título, Esc y «Atrás» cierran y el foco vuelve a la pestaña', async () => {
    const ctx = await contexto(1440)
    const page = await ctx.newPage()
    await page.goto(BASE + pathFor('home', lang))
    await boton(page).click()
    await expect.poll(() => page.evaluate(() => document.activeElement?.tagName)).toBe('H2')
    expect(await panel(page).getAttribute('aria-modal')).toBe('false')
    // La página sigue usable al lado: el menú se puede abrir con el panel abierto.
    expect(await page.evaluate(() => document.querySelector('main')?.closest('[inert]'))).toBeNull()
    await page.keyboard.press('Escape')
    await expect.poll(() => panel(page).count()).toBe(0)
    await expect.poll(() => boton(page).evaluate((b) => b === document.activeElement)).toBe(true)

    await boton(page).click()
    await page.goBack()
    await expect.poll(() => panel(page).count()).toBe(0)
    expect(page.url()).toBe(BASE + pathFor('home', lang))
    await expect.poll(() => boton(page).evaluate((b) => b === document.activeElement)).toBe(true)
    await ctx.close()
  })

  it('móvil: hoja modal; «Atrás» la cierra y el foco vuelve a la pestaña', async () => {
    const ctx = await contexto(390)
    const page = await ctx.newPage()
    await page.goto(BASE + pathFor('home', lang))
    await boton(page).click()
    expect(await panel(page).getAttribute('aria-modal')).toBe('true')
    expect(await panel(page).evaluate((d) => d.matches(':modal'))).toBe(true)
    await page.goBack()
    await expect.poll(() => panel(page).count()).toBe(0)
    await expect.poll(() => boton(page).evaluate((b) => b === document.activeElement)).toBe(true)
    await ctx.close()
  })

  it.each([
    [1440, 'normal'],
    [1440, 'muy-grande'],
    [390, 'normal'],
    [390, 'muy-grande'],
    [320, 'muy-grande'],
  ] as const)(
    'a %i px con texto %s: sin desplazamiento horizontal, nada cortado y objetivos de 44 px',
    async (width, texto) => {
      const ctx = await contexto(width, { texto, interletrado: true, negrita: true })
      const page = await ctx.newPage()
      await page.goto(BASE + pathFor('home', lang))
      await boton(page).click()
      const problemas = await panel(page).evaluate((d) => {
        const p: string[] = []
        for (const el of d.querySelectorAll<HTMLElement>('*')) {
          if (el.scrollWidth > el.clientWidth + 1 && getComputedStyle(el).overflowX !== 'visible')
            p.push(`desborde horizontal: ${el.tagName}.${el.className}`)
        }
        if (d.scrollWidth > d.clientWidth + 1) p.push('el panel se desplaza en horizontal')
        for (const b of d.querySelectorAll<HTMLElement>('button')) {
          const r = b.getBoundingClientRect()
          if (r.height < 44 || r.width < 44) p.push(`objetivo pequeño (${r.width}×${r.height}): ${b.textContent}`)
          if (b.scrollHeight > b.clientHeight + 1 || b.scrollWidth > b.clientWidth + 1)
            p.push(`texto cortado: ${b.textContent}`)
        }
        // El título no se parte: una sola línea.
        const titulo = d.querySelector('h2')!
        const rango = document.createRange()
        rango.selectNodeContents(titulo)
        const lineas = new Set([...rango.getClientRects()].map((r) => Math.round(r.top))).size
        if (lineas !== 1) p.push(`el título ocupa ${lineas} líneas`)
        return p
      })
      expect(problemas).toEqual([])
      await ctx.close()
    },
  )
})

describe('preferencias guardadas', () => {
  it('se aplican antes de pintar, sin JavaScript de la app (solo el script de <head>)', async () => {
    const ctx = await contexto(1440, { texto: 'muy-grande', enlaces: true, negrita: true })
    // Sin los módulos de la app: lo que se vea lo puso el script de <head>.
    await ctx.route('**/assets/*.js', (r) => r.abort())
    const page = await ctx.newPage()
    await page.goto(BASE + '/', { waitUntil: 'domcontentloaded' })
    expect(await atributosDeHtml(page)).toEqual({
      'data-a11y-texto': 'muy-grande',
      'data-a11y-enlaces': '',
      'data-a11y-negrita': '',
    })
    expect(await page.evaluate(() => getComputedStyle(document.documentElement).fontSize)).toBe('20.8px')
    expect(await page.locator('#a11y-fuentes-negrita').count()).toBe(1)
    await ctx.close()
  })

  it('sin nada guardado no hay ningún atributo ni se descargan los pesos de negrita', async () => {
    const ctx = await contexto(1440)
    const page = await ctx.newPage()
    const fuentes: string[] = []
    page.on('request', (r) => {
      if (r.url().includes('fonts.')) fuentes.push(r.url())
    })
    await page.goto(BASE + '/', { waitUntil: 'networkidle' })
    expect(await atributosDeHtml(page)).toEqual({})
    expect(fuentes.filter((u) => u.includes('wght@700') || u.includes('9..144,600'))).toEqual([])
    await ctx.close()
  })

  it('el panel guarda la elección y sobrevive a una recarga', async () => {
    const ctx = await contexto(1440)
    const page = await ctx.newPage()
    await page.goto(BASE + '/')
    await page.locator('[data-a11y-boton]').click()
    await page.getByRole('radio', { name: dict.es.common.a11y.tamanos.grande, exact: true }).click()
    await page.getByRole('switch', { name: dict.es.common.a11y.titulos }).click()
    await page.reload()
    expect(await atributosDeHtml(page)).toEqual({ 'data-a11y-texto': 'grande', 'data-a11y-titulos': '' })
    await expect
      .poll(() => page.locator('[data-a11y-boton]').getAttribute('aria-label'))
      .toBe(dict.es.common.a11y.abrirConAjustes.replace('{n}', '2'))
    await ctx.close()
  })
})

/** Cada opción sola y todas juntas. */
const OPCIONES: [string, Partial<Preferencias>][] = [
  ['texto grande', { texto: 'grande' }],
  ['texto muy grande', { texto: 'muy-grande' }],
  ['interlineado', { interlineado: true }],
  ['interletrado', { interletrado: true }],
  ['negrita', { negrita: true }],
  ['enlaces', { enlaces: true }],
  ['títulos', { titulos: true }],
  ['saturación baja', { saturacion: true }],
  ['alto contraste', { contraste: true }],
  ['pausar animaciones', { pausa: true }],
  ['guía de lectura', { guia: true }],
  [
    'todas',
    {
      texto: 'muy-grande',
      interlineado: true,
      interletrado: true,
      negrita: true,
      contraste: true,
      saturacion: true,
      enlaces: true,
      titulos: true,
      guia: true,
      pausa: true,
    },
  ],
]

describe.each(OPCIONES)('opción «%s» en todas las páginas', (_, prefs) => {
  const anchos = prefs.texto ? [390, 1024, 1440] : [390, 1440]
  it.each(anchos)(
    'a %i px: sin desborde horizontal y axe sin infracciones nuevas',
    async (width) => {
      const ctx = await contexto(width, prefs)
      const fallos = await enParalelo(AXE_PAGES, async ({ key, lang, path }) => {
        const propios: string[] = []
        const page = await ctx.newPage()
        await page.goto(BASE + path, { waitUntil: 'load' })
        await page.waitForLoadState('networkidle', { timeout: 3000 }).catch(() => {})
        const desborde = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)
        if (desborde > 0) propios.push(`${path} · desborde horizontal de ${desborde}px`)
        const { violations } = await new AxeBuilder({ page })
          .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'])
          .analyze()
        for (const v of violations)
          for (const node of v.nodes) {
            if (!esConocida(v.id, key, node.html)) propios.push(`${lang} ${path} · ${v.id}: ${node.target.join(' ')}`)
          }
        await page.close()
        return propios
      })
      await ctx.close()
      expect(fallos).toEqual([])
    },
    300_000,
  )
})

/**
 * Revisión de un hero (la primera <section> de <main>) con la página arriba del todo: ningún texto ni control queda
 * bajo el encabezado fijo o fuera del hero, y ninguno se solapa con otro. De los textos se mide el texto mismo (las
 * cajas de línea), no el bloque, que puede ser más ancho; un elemento dentro de otro no cuenta como solape.
 */
function revisarHero(): string[] {
  const hero = document.querySelector('main section')
  const encabezado = document.querySelector('body header')
  if (!hero || !encabezado) return ['sin hero o sin encabezado']
  const bajoEncabezado = encabezado.getBoundingClientRect().bottom
  const caja = hero.getBoundingClientRect()
  const nombre = (el: Element) => `${el.tagName.toLowerCase()} «${(el.textContent ?? '').trim().slice(0, 28)}»`
  const visible = (el: Element) => {
    for (let e: Element | null = el; e; e = e.parentElement) {
      const s = getComputedStyle(e)
      if (s.display === 'none' || s.visibility === 'hidden' || Number(s.opacity) === 0) return false
    }
    const r = el.getBoundingClientRect()
    return r.width > 2 && r.height > 2
  }
  type Pieza = { el: Element; rects: DOMRect[] }
  const piezas: Pieza[] = []
  for (const el of hero.querySelectorAll('a, button, h1, h2, p, span, em, li')) {
    if (!visible(el)) continue
    const control = el.closest('a, button')
    if (control && control !== el) continue // lo mide el control entero
    if (el.matches('a, button')) {
      piezas.push({ el, rects: [el.getBoundingClientRect()] })
      continue
    }
    const rects: DOMRect[] = []
    for (const nodo of el.childNodes) {
      if (nodo.nodeType !== Node.TEXT_NODE || !nodo.textContent?.trim()) continue
      const rango = document.createRange()
      rango.selectNodeContents(nodo)
      rects.push(...[...rango.getClientRects()].filter((r) => r.width > 1 && r.height > 1))
    }
    if (rects.length) piezas.push({ el, rects })
  }
  const problemas: string[] = []
  for (const { el, rects } of piezas) {
    for (const r of rects) {
      // Entero fuera de la ventana no se ve (el texto vertical del hero de Inicio; ver docs/known-issues.md).
      if (r.left >= innerWidth || r.right <= 0) continue
      if (r.top < bajoEncabezado - 0.5) problemas.push(`bajo el encabezado: ${nombre(el)}`)
      if (r.top < caja.top - 0.5 || r.bottom > caja.bottom + 0.5 || r.left < -0.5 || r.right > innerWidth + 0.5)
        problemas.push(`cortado: ${nombre(el)}`)
    }
  }
  const tocan = (a: DOMRect, b: DOMRect) =>
    a.left < b.right - 1 && b.left < a.right - 1 && a.top < b.bottom - 1 && b.top < a.bottom - 1
  const enVentana = (p: Pieza) => p.rects.some((r) => r.left < innerWidth && r.right > 0)
  for (const [i, a] of piezas.filter(enVentana).entries())
    for (const b of piezas.filter(enVentana).slice(i + 1)) {
      if (a.el.contains(b.el) || b.el.contains(a.el)) continue
      if (a.rects.some((ra) => b.rects.some((rb) => tocan(ra, rb))))
        problemas.push(`solape: ${nombre(a.el)} ⟂ ${nombre(b.el)}`)
    }
  // Controles del encabezado (menú, logotipo, idioma): tampoco se solapan entre sí.
  const controles = [...encabezado.querySelectorAll('a, button')].filter(visible)
  for (const [i, a] of controles.entries())
    for (const b of controles.slice(i + 1))
      if (tocan(a.getBoundingClientRect(), b.getBoundingClientRect()))
        problemas.push(`solape en el encabezado: ${nombre(a)} ⟂ ${nombre(b)}`)
  return [...new Set(problemas)]
}

const TODAS: Partial<Preferencias> = {
  texto: 'muy-grande',
  interlineado: true,
  interletrado: true,
  negrita: true,
  contraste: true,
  saturacion: true,
  enlaces: true,
  titulos: true,
  guia: true,
  pausa: true,
}
const HEROES = (['home', 'nosotros', 'proyectos', 'salud', 'eventos'] as const).flatMap((key) =>
  LANGS.map((lang) => pathFor(key, lang)),
)

describe.each([
  ['normal', {}],
  ['texto grande', { texto: 'grande' }],
  ['texto muy grande', { texto: 'muy-grande' }],
  ['espaciado', { interlineado: true, interletrado: true }],
  ['negrita', { negrita: true }],
  ['todas', TODAS],
] as const)('héroes con «%s»', (_, prefs) => {
  it.each([320, 390, 768, 1024, 1440])(
    'a %i px: nada bajo el encabezado, nada cortado y sin solapes',
    async (width) => {
      const ctx = await contexto(width, prefs)
      const fallos = await enParalelo(HEROES, async (path) => {
        const page = await ctx.newPage()
        await page.goto(BASE + path, { waitUntil: 'load' })
        await page.evaluate(() => document.fonts.ready)
        await page.waitForTimeout(300)
        const propios = (await page.evaluate(revisarHero)).map((p) => `${path} · ${p}`)
        await page.close()
        return propios
      })
      await ctx.close()
      expect(fallos).toEqual([])
    },
    120_000,
  )
})

describe('alto contraste del sistema (prefers-contrast: more)', () => {
  it('se activa solo; apagarlo en el panel se guarda y sobrevive a una recarga', async () => {
    const ctx = await contexto(1440, undefined, { contrast: 'more' })
    const page = await ctx.newPage()
    await page.goto(BASE + '/')
    expect(await atributosDeHtml(page)).toEqual({ 'data-a11y-contraste': '' })
    await page.locator('[data-a11y-boton]').click()
    const interruptor = page.getByRole('switch', { name: dict.es.common.a11y.contraste })
    await expect.poll(() => interruptor.getAttribute('aria-checked')).toBe('true')
    await interruptor.click()
    await page.reload()
    expect(await atributosDeHtml(page)).toEqual({})
    expect(await page.evaluate((k) => localStorage.getItem(k), CLAVE)).toBe('{"contraste":false}')
    await ctx.close()
  })
})

// Video mínimo versionado (ver site.e2e.test.ts): los de public/ están en Git LFS y CI no los descarga.
const VIDEO_PRUEBA = readFileSync(new URL('./fixtures/video-prueba.webm', import.meta.url))

describe('pausar animaciones', () => {
  async function abrir(path: string, prefs?: Partial<Preferencias>, opciones: { introVisto?: boolean } = {}) {
    const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 }, reducedMotion: 'no-preference' })
    await ctx.addInitScript(
      ([clave, p, visto]) => {
        if (visto) sessionStorage.setItem('ecoyai-intro-seen', '1')
        if (p) localStorage.setItem(clave, p)
        Object.defineProperty(navigator, 'connection', { value: { saveData: false, effectiveType: '4g' } })
      },
      [CLAVE, prefs ? JSON.stringify(prefs) : null, opciones.introVisto ?? true] as const,
    )
    await ctx.route('**/video/*.{webm,mp4}', (r) => r.fulfill({ body: VIDEO_PRUEBA, contentType: 'video/webm' }))
    const page = await ctx.newPage()
    const videos: string[] = []
    page.on('request', (r) => {
      if (/\.(webm|mp4)$/.test(r.url())) videos.push(r.url())
    })
    await page.goto(BASE + path, { waitUntil: 'load' })
    return { ctx, page, videos }
  }

  it('sin intro al empezar en la portada', async () => {
    const { ctx, page } = await abrir('/', { pausa: true }, { introVisto: false })
    expect(await page.evaluate(() => document.documentElement.getAttribute('data-intro'))).not.toBe('active')
    await ctx.close()
  })

  it.each([pathFor('home', 'es'), pathFor('eventos', 'es')])(
    'en %s el video no arranca ni se descarga hasta que se pide',
    async (path) => {
      const { ctx, page, videos } = await abrir(path, { pausa: true })
      await page.waitForTimeout(800)
      expect(videos).toEqual([])
      await page.getByRole('button', { name: dict.es.common.video.playAria }).click()
      await expect.poll(() => videos.length).toBeGreaterThan(0)
      await ctx.close()
    },
  )

  it('activada con el video en marcha, lo pausa en el momento', async () => {
    const { ctx, page } = await abrir('/')
    const tiempo = () => page.locator('main video').evaluate((v: HTMLVideoElement) => v.currentTime)
    await expect.poll(tiempo).toBeGreaterThan(0)
    await page.locator('[data-a11y-boton]').click()
    await page.getByRole('switch', { name: dict.es.common.a11y.pausa }).click()
    expect(await page.locator('main video').evaluate((v: HTMLVideoElement) => v.paused)).toBe(true)
    await ctx.close()
  })

  it('sin transiciones ni animaciones de CSS', async () => {
    const { ctx, page } = await abrir('/', { pausa: true })
    const duraciones = await page.evaluate(() =>
      [...document.querySelectorAll('body *')].flatMap((el) => {
        const s = getComputedStyle(el)
        return [s.transitionDuration, s.animationDuration]
          .flatMap((d) => d.split(', '))
          .map((d) => parseFloat(d) * (d.endsWith('ms') ? 1 : 1000))
      }),
    )
    expect(Math.max(...duraciones)).toBeLessThanOrEqual(0.01)
    await ctx.close()
  })
})

describe('guía de lectura', () => {
  it('con ratón sigue al puntero sin capturar clics', async () => {
    const ctx = await contexto(1440, { guia: true })
    const page = await ctx.newPage()
    await page.goto(BASE + '/')
    const banda = page.locator('[data-a11y-guia-banda]')
    // El ratón se mueve en cada intento: un movimiento anterior a la hidratación no llega al oyente (en CI, más lento).
    let y = 300
    await expect
      .poll(async () => {
        await page.mouse.move(400, (y = y === 300 ? 301 : 300))
        return (await banda.evaluate((b) => Math.round(b.getBoundingClientRect().top))) - (y - 300)
      })
      .toBe(278)
    expect(await banda.evaluate((b) => getComputedStyle(b).pointerEvents)).toBe('none')
    expect(await banda.getAttribute('aria-hidden')).toBe('true')
    await ctx.close()
  })

  it('en táctil no se ofrece ni se aplica aunque esté guardada', async () => {
    const ctx = await contexto(390, { guia: true }, { hasTouch: true, isMobile: true })
    const page = await ctx.newPage()
    await page.goto(BASE + '/')
    expect(await atributosDeHtml(page)).toEqual({})
    expect(await page.locator('[data-a11y-guia-banda]').count()).toBe(0)
    await page.locator('[data-a11y-boton]').click()
    expect(await page.getByRole('switch', { name: dict.es.common.a11y.guia }).count()).toBe(0)
    await ctx.close()
  })
})

// Pruebas de extremo a extremo (Playwright + Vitest). Sirven build/client con scripts/preview.mjs, que imita a Netlify
// (404 real, sin fallback SPA). Uso: pnpm run build && pnpm run test:e2e
import { spawn, type ChildProcess } from 'node:child_process'
import { readFileSync } from 'node:fs'
import AxeBuilder from '@axe-core/playwright'
import { chromium, type Browser, type BrowserContext, type Page } from 'playwright'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { dict } from '@/content'
import { LANGS, NAV_KEYS, NOT_FOUND, ROUTES, pathFor, type RouteKey } from '@/shared/i18n/routes'

const PORT = 4199
const BASE = `http://localhost:${PORT}`
const SEEN = 'ecoyai-intro-seen'

let server: ChildProcess
let browser: Browser

async function waitForServer() {
  for (let i = 0; i < 50; i++) {
    try {
      if ((await fetch(BASE)).ok) return
    } catch {
      /* aún no escucha */
    }
    await new Promise((r) => setTimeout(r, 200))
  }
  throw new Error('El servidor de preview no arrancó (¿ejecutaste pnpm run build?)')
}

beforeAll(async () => {
  server = spawn(process.execPath, ['scripts/preview.mjs'], {
    env: { ...process.env, PORT: String(PORT) },
    stdio: 'ignore',
  })
  await waitForServer()
  browser = await chromium.launch()
}, 30_000)

afterAll(async () => {
  await browser?.close()
  server?.kill()
})

/** Contexto con el intro ya visto (salvo que se pida lo contrario) para que las pruebas no esperen la animación. */
async function context(opts: { seen?: boolean } = {}): Promise<BrowserContext> {
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 } })
  if (opts.seen ?? true) await ctx.addInitScript((k) => sessionStorage.setItem(k, '1'), SEEN)
  return ctx
}

const T = { es: dict.es, en: dict.en }

describe.each(['es', 'en'] as const)('menú · %s', (lang) => {
  it('recorre todas las páginas del menú, con aria-current y foco en el h1', async () => {
    const page = await (await context()).newPage()
    await page.goto(BASE + pathFor('home', lang))
    for (const [i, key] of NAV_KEYS.entries()) {
      await page.getByRole('button', { name: T[lang].common.sideNav.menu }).click()
      const link = page.getByRole('navigation', { name: T[lang].common.sideNav.aria }).getByRole('link').nth(i)
      await link.click()
      await page.waitForURL(BASE + pathFor(key, lang))
      // Navegación en cliente: el documento no se recargó, y el foco quedó en el h1 de la nueva página.
      await expect.poll(() => page.evaluate(() => document.activeElement?.tagName)).toBe('H1')
      expect(await page.evaluate(() => document.documentElement.lang)).toBe(lang)
      await page.getByRole('button', { name: T[lang].common.sideNav.menu }).click()
      expect(
        await page
          .getByRole('navigation', { name: T[lang].common.sideNav.aria })
          .locator('[aria-current="page"]')
          .count(),
      ).toBe(1)
      await page.keyboard.press('Escape')
    }
    await page.context().close()
  }, 60_000)
})

describe('menú lateral con 7 entradas', () => {
  const menuOf = (page: Page, lang: 'es' | 'en') => page.getByRole('navigation', { name: T[lang].common.sideNav.aria })

  it.each(['es', 'en'] as const)('cabe sin scroll en 1280×720 (%s)', async (lang) => {
    const ctx = await browser.newContext({ viewport: { width: 1280, height: 720 } })
    await ctx.addInitScript((k) => sessionStorage.setItem(k, '1'), SEEN)
    const page = await ctx.newPage()
    await page.goto(BASE + pathFor('home', lang))
    await page.getByRole('button', { name: T[lang].common.sideNav.menu }).click()
    const menu = menuOf(page, lang)
    await expect.poll(() => menu.getByRole('link').count()).toBe(NAV_KEYS.length + 1) // 7 páginas + «Colaborar»
    const { scroll, client } = await menu.evaluate((n) => ({ scroll: n.scrollHeight, client: n.clientHeight }))
    expect(scroll, 'sin scroll vertical').toBeLessThanOrEqual(client)
    await ctx.close()
  })

  it.each(['es', 'en'] as const)(
    'en un móvil bajo (390×568) se desplaza y se llega a la última entrada (%s)',
    async (lang) => {
      const ctx = await browser.newContext({ viewport: { width: 390, height: 568 } })
      await ctx.addInitScript((k) => sessionStorage.setItem(k, '1'), SEEN)
      const page = await ctx.newPage()
      await page.goto(BASE + pathFor('home', lang))
      await page.getByRole('button', { name: T[lang].common.sideNav.menu }).click()
      const menu = menuOf(page, lang)
      const last = menu.getByRole('link', { name: T[lang].common.nav[NAV_KEYS.length - 1]?.label ?? '', exact: true })
      await last.scrollIntoViewIfNeeded()
      const box = await last.boundingBox()
      expect(box && box.y + box.height <= 568 && box.y >= 0).toBe(true)
      await last.click()
      await page.waitForURL(BASE + pathFor('contacto', lang))
      await ctx.close()
    },
  )
})

describe('selector de idioma', () => {
  it('lleva a la misma página en el otro idioma y conserva el hash', async () => {
    const page = await (await context()).newPage()
    await page.goto(`${BASE}${pathFor('nosotros', 'es')}#equipo`)
    await page.getByRole('link', { name: T.es.common.switchLabel }).click()
    await page.waitForURL(`${BASE}${pathFor('nosotros', 'en')}#equipo`)
    await expect.poll(() => page.locator('h1').innerText()).toBe(T.en.common.nav[0]?.label)
    await page.getByRole('link', { name: T.en.common.switchLabel }).click()
    await page.waitForURL(`${BASE}${pathFor('nosotros', 'es')}#equipo`)
    await page.context().close()
  })

  it('Atrás y Adelante recorren el historial', async () => {
    const page = await (await context()).newPage()
    await page.goto(BASE + '/')
    await page.locator('footer nav a').first().click()
    await page.waitForURL(BASE + pathFor('nosotros', 'es'))
    await page.goBack()
    await page.waitForURL(BASE + '/')
    await page.goForward()
    await page.waitForURL(BASE + pathFor('nosotros', 'es'))
    await page.context().close()
  })
})

describe('404', () => {
  it.each([
    ['/no-existe/', 'es'],
    ['/nosotros/no-existe/', 'es'],
    [NOT_FOUND.es, 'es'],
    ['/en/no-existe/', 'en'],
    [NOT_FOUND.en, 'en'],
  ] as const)('%s responde 404 con la página «no encontrada» en %s', async (path, lang) => {
    const page = await (await context()).newPage()
    const res = await page.goto(BASE + path)
    expect(res?.status()).toBe(404)
    expect(await page.locator('h1').innerText()).toBe(T[lang].common.notFound.title)
    expect(await page.evaluate(() => document.documentElement.lang)).toBe(lang)
    // Enlaces a la portada y a la versión en el otro idioma.
    expect(await page.locator('main a[href="' + pathFor('home', lang) + '"]').count()).toBe(1)
    await page.context().close()
  })

  it('las páginas que existen responden 200 y /en sin barra redirige a /en/', async () => {
    const ok = await fetch(BASE + pathFor('contacto', 'en'))
    expect(ok.status).toBe(200)
    const redirect = await fetch(BASE + '/en', { redirect: 'manual' })
    expect(redirect.status).toBe(301)
    expect(redirect.headers.get('location')).toBe('/en/')
  })

  it('en la 404, el enlace al otro idioma y el selector ES/EN llevan a la portada del otro idioma', async () => {
    const page = await (await context()).newPage()
    await page.goto(BASE + '/no-existe/')
    await page.getByRole('link', { name: T.es.common.notFound.otherLang }).click()
    await page.waitForURL(BASE + '/en/')
    await page.goto(BASE + '/no-existe/')
    await page.getByRole('link', { name: T.es.common.switchLabel }).click()
    await page.waitForURL(BASE + '/en/')
    await page.goto(BASE + '/en/no-existe/')
    await page.getByRole('link', { name: T.en.common.switchLabel }).click()
    await page.waitForURL(BASE + '/')
    await page.context().close()
  })

  it('desde una 404 se llega a la portada (cliente)', async () => {
    const page = await (await context()).newPage()
    await page.goto(BASE + '/no-existe/')
    await page.locator('main a[href="/"]').click()
    await page.waitForURL(BASE + '/')
    await expect.poll(() => page.locator('h1').innerText()).toContain(T.es.home.hero.title)
    await page.context().close()
  })
})

describe('intro: solo si la sesión empieza en la portada', () => {
  const overlayVisible = (page: import('playwright').Page) =>
    page.evaluate(() => {
      const el = document.querySelector('.intro-root')
      return el ? getComputedStyle(el).display !== 'none' : false
    })

  it('empezar en la portada lo muestra', async () => {
    const page = await (await context({ seen: false })).newPage()
    await page.goto(BASE + '/', { waitUntil: 'domcontentloaded' })
    expect(await page.evaluate(() => document.documentElement.dataset.intro)).toBe('active')
    expect(await overlayVisible(page)).toBe(true)
    await page.context().close()
  })

  it('empezar en /nosotros/ no lo muestra, ni al ir luego a la portada', async () => {
    const page = await (await context({ seen: false })).newPage()
    await page.goto(BASE + pathFor('nosotros', 'es'), { waitUntil: 'domcontentloaded' })
    expect(await page.evaluate(() => document.documentElement.dataset.intro)).not.toBe('active')
    expect(await overlayVisible(page)).toBe(false)
    // Ir a la portada: navegación en cliente y también recarga completa (sessionStorage).
    await page.locator('header a[aria-label]').first().click()
    await page.waitForURL(BASE + '/')
    expect(await overlayVisible(page)).toBe(false)
    await page.reload({ waitUntil: 'domcontentloaded' })
    expect(await page.evaluate(() => document.documentElement.dataset.intro)).not.toBe('active')
    expect(await overlayVisible(page)).toBe(false)
    await page.context().close()
  })

  /** Marca en qué instante (performance.now) cada fase de <html data-intro> aparece por primera vez. */
  const trackIntro = (ctx: BrowserContext) =>
    ctx.addInitScript(() => {
      const w = window as unknown as { __t: Record<string, number> }
      w.__t = {}
      const mark = () => {
        const v = document.documentElement.dataset.intro
        if (v && !(v in w.__t)) w.__t[v] = Math.round(performance.now())
      }
      new MutationObserver(mark).observe(document, { attributes: true, subtree: true, attributeFilter: ['data-intro'] })
      document.addEventListener('DOMContentLoaded', mark)
    })
  const phases = (page: import('playwright').Page) =>
    page.evaluate(() => (window as unknown as { __t: Record<string, number> }).__t)

  // El velo no puede pasar de 4 s desde el primer pintado, ni con la red limitada (tolerancia de 150 ms por los
  // temporizadores del navegador). Se fuerza effectiveType «4g» para que la conexión simulada no desactive el intro.
  const LIMIT_MS = 4000 + 150
  const connection4g = (ctx: BrowserContext) =>
    ctx.addInitScript(() =>
      Object.defineProperty(navigator, 'connection', {
        value: { effectiveType: '4g', saveData: false },
        configurable: true,
      }),
    )

  it('con Slow 4G (1,6 Mbps, 150 ms) el velo dura como máximo 4 s desde el primer pintado', async () => {
    const ctx = await context({ seen: false })
    await connection4g(ctx)
    await trackIntro(ctx)
    const page = await ctx.newPage()
    const cdp = await ctx.newCDPSession(page)
    await cdp.send('Network.emulateNetworkConditions', {
      offline: false,
      latency: 150,
      downloadThroughput: (1.6 * 1024 * 1024) / 8,
      uploadThroughput: (750 * 1024) / 8,
    })
    await page.goto(BASE + '/', { waitUntil: 'commit' })
    await page.waitForFunction(() => (window as unknown as { __t?: Record<string, number> }).__t?.done, null, {
      timeout: 40_000,
    })
    const t = await phases(page)
    expect(t.leaving! - t.active!).toBeLessThanOrEqual(LIMIT_MS)
    expect(await page.evaluate(() => sessionStorage.getItem('ecoyai-intro-seen'))).toBe('1')
    await ctx.close()
  }, 60_000)

  it('si el JavaScript tarda en llegar (React no hidrata), el script de <head> cierra el intro a los 4 s sin parpadeos', async () => {
    const ctx = await context({ seen: false })
    await trackIntro(ctx)
    const page = await ctx.newPage()
    // Los scripts del bundle se retienen 9 s: durante ese tiempo solo trabaja el script de <head>.
    await page.route(/\/assets\/.*\.js$/, async (route) => {
      await new Promise((r) => setTimeout(r, 9000))
      await route.continue()
    })
    await page.goto(BASE + '/', { waitUntil: 'domcontentloaded' })
    await page.waitForFunction(() => (window as unknown as { __t?: Record<string, number> }).__t?.done, null, {
      timeout: 20_000,
    })
    const t = await phases(page)
    expect(t.leaving! - t.active!).toBeLessThanOrEqual(LIMIT_MS)
    expect(t.done! - t.leaving!).toBeGreaterThanOrEqual(1900) // leaving 0,5 s + reveal 1,5 s
    // Tras hidratar (llegan los scripts retenidos) no vuelve a aparecer: el estado final es «done».
    await expect
      .poll(() => page.evaluate(() => document.documentElement.dataset.intro), { timeout: 20_000 })
      .toBe('done')
    await page.waitForTimeout(1500)
    const after = await phases(page)
    expect(Object.keys(after)).toEqual(['active', 'leaving', 'reveal', 'done'])
    expect(await overlayVisible(page)).toBe(false)
    await ctx.close()
  }, 60_000)

  it.each([
    ['ahorro de datos', { saveData: true, effectiveType: '4g' }],
    ['conexión 3g', { saveData: false, effectiveType: '3g' }],
    ['conexión 2g', { saveData: false, effectiveType: '2g' }],
  ])('con %s no hay intro', async (_name, conn) => {
    const ctx = await context({ seen: false })
    await ctx.addInitScript(
      (c) => Object.defineProperty(navigator, 'connection', { value: c, configurable: true }),
      conn,
    )
    const page = await ctx.newPage()
    await page.goto(BASE + '/', { waitUntil: 'domcontentloaded' })
    expect(await page.evaluate(() => document.documentElement.dataset.intro)).not.toBe('active')
    expect(await overlayVisible(page)).toBe(false)
    await ctx.close()
  })

  it('empezar en una 404 tampoco lo muestra', async () => {
    const page = await (await context({ seen: false })).newPage()
    await page.goto(BASE + '/no-existe/', { waitUntil: 'domcontentloaded' })
    expect(await overlayVisible(page)).toBe(false)
    await page.context().close()
  })
})

// Los videos de public/ están en Git LFS y CI no los descarga (cuota): allí solo existe el puntero. Estas pruebas
// comprueban el comportamiento, así que Playwright responde a /video/* con un video mínimo versionado en git normal
// (64×36, 10 s; `ffmpeg -f lavfi -i testsrc=size=64x36:rate=5:duration=10 -c:v libvpx-vp9 -crf 55`).
const VIDEO_PRUEBA = readFileSync(new URL('./fixtures/video-prueba.webm', import.meta.url))

describe.each([
  ['la portada', pathFor('home', 'es')],
  ['Eventos', pathFor('eventos', 'es')],
])('video de fondo de %s', (_page, path) => {
  async function open(
    opts: { width?: number; height?: number; reducedMotion?: boolean; connection?: object; js?: boolean } = {},
  ) {
    const ctx = await browser.newContext({
      viewport: { width: opts.width ?? 1280, height: opts.height ?? 800 },
      reducedMotion: opts.reducedMotion ? 'reduce' : 'no-preference',
      javaScriptEnabled: opts.js ?? true,
    })
    await ctx.addInitScript((k) => sessionStorage.setItem(k, '1'), SEEN)
    await ctx.addInitScript(
      (c) => Object.defineProperty(navigator, 'connection', { value: c, configurable: true }),
      opts.connection ?? { saveData: false, effectiveType: '4g' },
    )
    await ctx.route('**/video/*.{webm,mp4}', (route) =>
      route.fulfill({ body: VIDEO_PRUEBA, contentType: 'video/webm' }),
    )
    const page = await ctx.newPage()
    const requests: string[] = []
    page.on('request', (r) => {
      if (/\.(webm|mp4)$/.test(r.url())) requests.push(r.url())
    })
    await page.goto(BASE + path, { waitUntil: 'networkidle' })
    const state = () =>
      page.locator('main video').evaluate((v: HTMLVideoElement) => ({ paused: v.paused, time: v.currentTime }))
    return { ctx, page, requests, state }
  }
  const names = T.es.common.video

  it('se reproduce solo y el botón lo pausa y lo reanuda', async () => {
    const { ctx, page, state } = await open()
    await expect.poll(async () => (await state()).time).toBeGreaterThan(0)
    // Es el video de prueba: si la intercepción dejara de aplicarse, en local pasaría con el real y en CI fallaría.
    expect(await page.locator('main video').evaluate((v: HTMLVideoElement) => v.videoWidth)).toBe(64)
    await page.getByRole('button', { name: names.pauseAria }).click()
    expect((await state()).paused).toBe(true)
    const { time } = await state()
    await page.waitForTimeout(500)
    expect((await state()).time).toBe(time)
    await page.getByRole('button', { name: names.playAria }).click()
    await expect.poll(async () => (await state()).time).toBeGreaterThan(time)
    await ctx.close()
  })

  it.each([
    ['movimiento reducido', { reducedMotion: true }],
    ['ahorro de datos', { connection: { saveData: true, effectiveType: '4g' } }],
    ['conexión 2g', { connection: { effectiveType: '2g' } }],
    ['conexión 3g', { connection: { effectiveType: '3g' } }],
  ])('con %s no descarga el video hasta que se pide', async (_name, opts) => {
    const { ctx, page, requests, state } = await open(opts)
    expect(requests).toEqual([])
    await page.getByRole('button', { name: names.playAria }).click()
    await expect.poll(async () => (await state()).time).toBeGreaterThan(0)
    expect(requests.length).toBeGreaterThan(0)
    await ctx.close()
  })

  it('sin JavaScript queda el póster: no descarga el video ni muestra el botón', async () => {
    const { ctx, page, requests } = await open({ js: false })
    expect(requests).toEqual([])
    expect(await page.locator('main video').getAttribute('poster')).toBeTruthy()
    expect(await page.locator('.video-toggle').count()).toBe(0)
    await ctx.close()
  })

  // «Pausar» y «Reproducir» no miden lo mismo: se comprueban los dos estados.
  it.each([
    [320, 640],
    [390, 844],
    [390, 600],
    [768, 1024],
    [1024, 768],
    [1280, 720],
    [1440, 900],
  ])('a %i×%i el botón mide al menos 44 px y no choca con nada, pausado o reproduciendo', async (width, height) => {
    const { ctx, page } = await open({ width, height })
    const check = async (name: string) => {
      const button = page.getByRole('button', { name })
      await button.waitFor()
      const result = await button.evaluate((b) => {
        const box = b.getBoundingClientRect()
        const overlaps = [...document.querySelectorAll('main h1, main p, main a, header a, header button')]
          .filter((el) => {
            const r = el.getBoundingClientRect()
            return r.width > 0 && box.left < r.right && box.right > r.left && box.top < r.bottom && box.bottom > r.top
          })
          .map((el) => el.textContent?.trim().slice(0, 30))
        const inside = box.left >= 0 && box.right <= window.innerWidth && box.bottom <= window.innerHeight
        // Nada lo tapa: en su centro está el propio botón.
        const top = document.elementFromPoint(box.left + box.width / 2, box.top + box.height / 2)
        return { height: box.height, overlaps, inside, onTop: b.contains(top) }
      })
      expect(result.height, name).toBeGreaterThanOrEqual(44)
      expect(result.overlaps, name).toEqual([])
      expect(result.inside, name).toBe(true)
      expect(result.onTop, name).toBe(true)
    }
    await check(names.pauseAria)
    await page.getByRole('button', { name: names.pauseAria }).click()
    await check(names.playAria)
    await ctx.close()
  })
})

// La cámara se mueve: durante el bucle, las bailarinas ocupan del 6 % al 89 % del ancho del video de Eventos (medido
// cada 0,5 s). La caja debe enseñar esa franja en cualquier ancho (con 1 punto de margen) y ningún texto va encima.
describe('Eventos · encuadre del hero', () => {
  it.each([
    [320, 640],
    [390, 844],
    [768, 1024],
    [1024, 768],
    [1280, 800],
    [1440, 900],
    [1920, 1080],
  ])('a %i×%i se ven las bailarinas y el texto no pisa el video', async (width, height) => {
    const ctx = await browser.newContext({ viewport: { width, height }, reducedMotion: 'reduce' })
    const page = await ctx.newPage()
    await page.goto(BASE + pathFor('eventos', 'es'), { waitUntil: 'networkidle' })
    const r = await page.locator('main video').evaluate((v) => {
      const box = v.getBoundingClientRect()
      const x = parseFloat(getComputedStyle(v).objectPosition) / 100
      // object-fit: cover de un video 16:9.
      const shown = Math.min(1, box.width / box.height / (16 / 9))
      const hero = v.closest('section')!
      const texts = [...hero.querySelectorAll('h1, p')]
        .filter((el) => {
          const t = el.getBoundingClientRect()
          return t.left < box.right && t.right > box.left && t.top < box.bottom && t.bottom > box.top
        })
        .map((el) => el.textContent)
      const button = hero.querySelector('.video-toggle')!.getBoundingClientRect()
      return {
        buttonTop: button.top,
        videoBottom: box.bottom,
        left: x * (1 - shown),
        right: x * (1 - shown) + shown,
        texts,
        scroll: document.documentElement.scrollWidth - window.innerWidth,
        heroBottom: hero.getBoundingClientRect().bottom,
        subtitleBottom: hero.querySelector('h1 + p')!.getBoundingClientRect().bottom,
      }
    })
    expect(r.left).toBeLessThanOrEqual(0.07)
    expect(r.right).toBeGreaterThanOrEqual(0.88)
    expect(r.texts).toEqual([])
    // Hasta xl, el botón tampoco va sobre el video.
    if (width < 1280) expect(r.buttonTop).toBeGreaterThanOrEqual(r.videoBottom)
    expect(r.scroll).toBeLessThanOrEqual(0)
    expect(r.subtitleBottom).toBeLessThan(r.heroBottom)
    await ctx.close()
  })
})

// Marca de agua del tigre: solo desde 1440 px (por debajo ni se ve ni se descarga), decorativa y sin tocar el texto.
describe('Eventos · marca de agua del tigre', () => {
  it.each([
    [390, false],
    [1280, false],
    [1439, false],
    [1440, true],
    [1600, true],
    [1920, true],
    [2560, true],
  ])('a %i px: visible y descargada = %s', async (width, shown) => {
    const ctx = await browser.newContext({ viewport: { width, height: 900 }, reducedMotion: 'reduce' })
    const page = await ctx.newPage()
    const requests: string[] = []
    page.on('request', (r) => {
      if (r.url().includes('tigre-marca')) requests.push(r.url())
    })
    await page.goto(BASE + pathFor('eventos', 'es'), { waitUntil: 'networkidle' })
    const mark = page.locator('.eventos-tigre')
    expect(await mark.getAttribute('aria-hidden')).toBe('true')
    expect(await mark.isVisible()).toBe(shown)
    // Si Vite la incrustara en el CSS no habría petición; hoy es un archivo aparte (más de 4 KB).
    expect(requests.length).toBe(shown ? 1 : 0)
    if (shown) {
      const gap = await mark.evaluate((el) => {
        const range = document.createRange()
        const lines = [...document.querySelectorAll('main section:first-of-type :is(h1, p)')].flatMap((t) => {
          range.selectNodeContents(t)
          return [...range.getClientRects()]
        })
        return Math.min(...lines.map((l) => l.left)) - el.getBoundingClientRect().right
      })
      expect(gap).toBeGreaterThanOrEqual(15)
    }
    await ctx.close()
  })
})

describe.each(['es', 'en'] as const)('Eventos · agenda publicada (%s)', (lang) => {
  const a = T[lang].eventos.agenda

  it('estado vacío, sin errores de hidratación aunque el día no sea el del build', async () => {
    const page = await (await context()).newPage()
    const errors: string[] = []
    page.on('pageerror', (err) => errors.push(err.message))
    page.on('console', (msg) => {
      if (msg.type() === 'error') errors.push(msg.text())
    })
    await page.clock.setFixedTime(new Date('2031-06-01T12:00:00Z'))
    await page.goto(BASE + pathFor('eventos', lang), { waitUntil: 'networkidle' })
    await page.getByRole('heading', { level: 2, name: a.title }).waitFor()
    expect(await page.getByText(a.empty.title).isVisible()).toBe(true)
    expect(await page.locator('main article').count()).toBe(0)
    expect(errors).toEqual([])
    await page.context().close()
  })

  it('página completa: sin memoria ni aviso provisional; el llamado lleva a Colaborar y a Contacto', async () => {
    const page = await (await context()).newPage()
    await page.goto(BASE + pathFor('eventos', lang))
    const main = page.locator('main')
    expect(await main.getByRole('heading', { level: 2 }).allInnerTexts()).toEqual([
      a.title,
      T[lang].eventos.llamado.title,
    ])
    expect(await main.getByText(T[lang].common.soon).count()).toBe(0)
    const cta = page.locator('section[aria-labelledby="eventos-participa"]')
    expect(await cta.getByRole('link').evaluateAll((els) => els.map((el) => el.getAttribute('href')))).toEqual([
      pathFor('colaborar', lang),
      pathFor('contacto', lang),
    ])
    await page.context().close()
  })

  it('llamado: foco crema y, al pasar el cursor, texto con contraste AA en los dos botones', async () => {
    const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, reducedMotion: 'reduce' })
    await ctx.addInitScript((k) => sessionStorage.setItem(k, '1'), SEEN)
    const page = await ctx.newPage()
    await page.goto(BASE + pathFor('eventos', lang))
    const links = page.locator('section[aria-labelledby="eventos-participa"] a')
    /** Contraste del texto contra el fondo ya compuesto (el del botón sobre el de la sección). */
    const contrast = (i: number) =>
      links.nth(i).evaluate((el) => {
        const g = document.createElement('canvas').getContext('2d', { willReadFrequently: true })!
        const paint = (...colors: string[]) => {
          g.clearRect(0, 0, 1, 1)
          for (const c of colors) {
            g.fillStyle = c
            g.fillRect(0, 0, 1, 1)
          }
          return [...g.getImageData(0, 0, 1, 1).data].slice(0, 3)
        }
        const lum = (c: number[]) => {
          const f = (v: number) => ((v /= 255) <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)
          return 0.2126 * f(c[0]!) + 0.7152 * f(c[1]!) + 0.0722 * f(c[2]!)
        }
        const section = getComputedStyle(el.closest('section')!).backgroundColor
        const background = paint(section, getComputedStyle(el).backgroundColor)
        const text = paint(getComputedStyle(el).color)
        const [hi, lo] = [lum(text), lum(background)].sort((x, y) => y - x) as [number, number]
        return (hi + 0.05) / (lo + 0.05)
      })
    for (const i of [0, 1]) {
      expect(await contrast(i), `reposo ${i}`).toBeGreaterThanOrEqual(4.5)
      await links.nth(i).hover()
      await page.waitForTimeout(600)
      expect(await contrast(i), `hover ${i}`).toBeGreaterThanOrEqual(4.5)
      await links.nth(i).focus()
      await page.keyboard.press('Shift+Tab')
      await page.keyboard.press('Tab')
      // El contorno entra con la misma transición de colores del botón (0,5 s): se espera su valor final.
      await expect
        .poll(() => links.nth(i).evaluate((el) => getComputedStyle(el).outlineColor))
        .toBe('rgb(245, 239, 227)')
    }
    await ctx.close()
  })

  it('sin introducción, una fila de rombos separa el hero de la agenda', async () => {
    const page = await (await context()).newPage()
    await page.goto(BASE + pathFor('eventos', lang))
    const row = page.locator('.eventos-separador .rombos-separador')
    expect(await row.isVisible()).toBe(true)
    const box = (selector: string) => page.locator(selector).evaluate((el) => el.getBoundingClientRect().toJSON())
    const separator = await box('.eventos-separador .rombos-separador')
    expect(separator.top).toBeGreaterThanOrEqual((await box('main > section:first-of-type')).bottom)
    expect(separator.bottom).toBeLessThanOrEqual((await box('#eventos-proximos')).top)
    expect(Math.abs(separator.left - (await box('main h1')).left)).toBeLessThanOrEqual(1)
    await page.context().close()
  })

  it.each([320, 390, 1024, 1440, 1920])(
    'a %i px los textos de la agenda empiezan en la columna del hero y no hay scroll horizontal',
    async (width) => {
      const ctx = await browser.newContext({ viewport: { width, height: 800 }, reducedMotion: 'reduce' })
      const page = await ctx.newPage()
      await page.goto(BASE + pathFor('eventos', lang), { waitUntil: 'networkidle' })
      const left = (selector: string) => page.locator(selector).evaluate((el) => el.getBoundingClientRect().left)
      const hero = await left('main h1')
      expect(Math.abs((await left('#eventos-proximos')) - hero)).toBeLessThanOrEqual(1)
      expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)).toBeLessThanOrEqual(0)
      await ctx.close()
    },
  )
})

describe('encabezado y anclas', () => {
  it('transparente sobre el hero de la portada y sólido en las demás páginas', async () => {
    const page = await (await context()).newPage()
    await page.goto(BASE + '/')
    const bg = () =>
      page
        .locator('header')
        .first()
        .evaluate((el) => getComputedStyle(el).backgroundColor)
    expect(await bg()).toMatch(/rgba\(0, 0, 0, 0\)|transparent/)
    await page.goto(BASE + pathFor('contacto', 'es'))
    expect(await bg()).not.toMatch(/rgba\(0, 0, 0, 0\)|transparent/)
    await page.context().close()
  })

  it('un enlace con #ancla deja el destino por debajo del encabezado fijo', async () => {
    const page = await (await context()).newPage()
    await page.goto(BASE + '/')
    await page.locator('#origen').scrollIntoViewIfNeeded()
    await page.goto(BASE + pathFor('nosotros', 'es') + '#equipo')
    // El desplazamiento es suave (scroll-behavior) y el diseño se asienta tras cargar: se espera a que el destino
    // quede justo bajo el encabezado fijo (ni tapado por él ni demasiado abajo).
    const measure = () =>
      page.evaluate(() => ({
        top: document.getElementById('equipo')?.getBoundingClientRect().top ?? -1,
        // Encabezado fijo + barra interna de Nosotros (también fija desde md).
        header:
          (document.querySelector('header')?.getBoundingClientRect().height ?? 0) +
          (document.querySelector('main nav')?.getBoundingClientRect().height ?? 0),
      }))
    await expect
      .poll(
        async () => {
          const { top, header } = await measure()
          return top >= header - 1 && top < header + 120
        },
        { timeout: 8000 },
      )
      .toBe(true)
    await page.context().close()
  })

  it('el salto de contenido lleva a <main id="contenido"> en todas las páginas', async () => {
    const page = await (await context()).newPage()
    for (const key of NAV_KEYS) {
      await page.goto(BASE + pathFor(key, 'es'))
      expect(await page.locator('main#contenido').count()).toBe(1)
    }
    await page.context().close()
  })
})

describe('Nosotros', () => {
  const T = dict

  it.each(['es', 'en'] as const)(
    'hero (%s): imagen principal con prioridad, sin lazy y descargada una sola vez',
    async (lang) => {
      const page = await (await context()).newPage()
      const downloads: string[] = []
      page.on('request', (r) => r.url().includes('hero-selva') && downloads.push(r.url()))
      await page.goto(BASE + pathFor('nosotros', lang), { waitUntil: 'networkidle' })
      const img = page.locator('main section img').first()
      expect(await img.getAttribute('fetchpriority')).toBe('high')
      expect(await img.getAttribute('loading')).toBeNull()
      expect(await img.getAttribute('alt')).toBe('')
      expect(await page.locator('head link[rel="preload"][imagesrcset*="hero-selva"]').count()).toBe(1)
      expect(downloads).toHaveLength(1)
      await page.context().close()
    },
  )

  it.each(['es', 'en'] as const)('a 390 px no hay scroll horizontal (%s)', async (lang) => {
    const ctx = await browser.newContext({ viewport: { width: 390, height: 844 } })
    await ctx.addInitScript((k) => sessionStorage.setItem(k, '1'), SEEN)
    const page = await ctx.newPage()
    await page.goto(BASE + pathFor('nosotros', lang), { waitUntil: 'networkidle' })
    const { scroll, inner } = await page.evaluate(() => ({
      scroll: document.documentElement.scrollWidth,
      inner: window.innerWidth,
    }))
    expect(scroll).toBeLessThanOrEqual(inner)
    await ctx.close()
  })

  it('la barra interna marca la sección actual con aria-current al desplazarse', async () => {
    const page = await (await context()).newPage()
    await page.goto(BASE + pathFor('nosotros', 'es'))
    const nav = page.getByRole('navigation', { name: T.es.nosotros.navAria })
    expect(await nav.locator('[aria-current]').count()).toBe(0)
    await nav.getByRole('link', { name: T.es.nosotros.mision.label }).click()
    await expect
      .poll(() => nav.locator('[aria-current="location"]').innerText(), { timeout: 8000 })
      .toContain(T.es.nosotros.mision.label)
    expect(await nav.locator('[aria-current]').count()).toBe(1)
    await page.context().close()
  })

  it('en móvil la barra interna se desliza y el velo del borde derecho se apaga al llegar al final', async () => {
    const ctx = await browser.newContext({ viewport: { width: 390, height: 844 } })
    await ctx.addInitScript((k) => sessionStorage.setItem(k, '1'), SEEN)
    const page = await ctx.newPage()
    await page.goto(BASE + pathFor('nosotros', 'es'), { waitUntil: 'networkidle' })
    const nav = page.getByRole('navigation', { name: T.es.nosotros.navAria })
    const veil = nav.locator('span[aria-hidden]')
    const scrollable = await nav.locator('ul').evaluate((ul) => ul.scrollWidth > ul.clientWidth)
    expect(scrollable).toBe(true)
    await expect.poll(() => veil.evaluate((v) => getComputedStyle(v).opacity)).toBe('1')
    expect(await veil.evaluate((v) => getComputedStyle(v).pointerEvents)).toBe('none')
    await nav.locator('ul').evaluate((ul) => ul.scrollTo({ left: ul.scrollWidth }))
    await expect.poll(() => veil.evaluate((v) => getComputedStyle(v).opacity)).toBe('0')
    // No es fija en móvil: queda en el flujo.
    expect(await nav.evaluate((n) => getComputedStyle(n).position)).toBe('relative')
    await ctx.close()
  })
})

// Patrón lateral (shared/ui/PatternZone): solo en zonas claras, desde 1280 px, sin tapar nada.
describe('patrón lateral', () => {
  /**
   * Páginas con al menos una zona clara. No llevan patrón la 404 (toda oscura) ni, por ahora, Eventos: su introducción y
   * su memoria, las zonas claras, no se muestran hasta tener textos y fotos.
   */
  const WITH_PATTERN: RouteKey[] = [
    'home',
    'nosotros',
    'proyectos',
    'salud',
    'galeria',
    'colaborar',
    'contacto',
    'privacidad',
    'gracias',
  ]
  const PAGES = [
    ...WITH_PATTERN.flatMap((key) =>
      LANGS.map((lang) => ({ name: `${key} ${lang}`, path: pathFor(key, lang), has: true })),
    ),
    ...LANGS.map((lang) => ({ name: `eventos ${lang}`, path: pathFor('eventos', lang), has: false })),
    ...LANGS.map((lang) => ({
      name: `404 ${lang}`,
      path: lang === 'es' ? '/no-existe/' : '/en/no-existe/',
      has: false,
    })),
  ]

  it('no aparece por debajo de 1280 px', async () => {
    const ctx = await browser.newContext({ viewport: { width: 1279, height: 800 } })
    await ctx.addInitScript((k) => sessionStorage.setItem(k, '1'), SEEN)
    const page = await ctx.newPage()
    for (const { path } of PAGES) {
      await page.goto(BASE + path)
      const shown = await page
        .locator('.patron-lateral')
        .evaluateAll((els) => els.filter((e) => e.getBoundingClientRect().width > 0).length)
      expect(shown, path).toBe(0)
    }
    await ctx.close()
  })

  it.each([1280, 1440, 1920])(
    'a %i px va solo sobre fondos claros, cubre cada zona entera y no tapa contenido, foco ni la barra fija',
    async (width) => {
      const ctx = await browser.newContext({ viewport: { width, height: 900 }, reducedMotion: 'reduce' })
      await ctx.addInitScript((k) => sessionStorage.setItem(k, '1'), SEEN)
      const page = await ctx.newPage()
      const problems: string[] = []
      for (const { name, path, has } of PAGES) {
        await page.goto(BASE + path, { waitUntil: 'networkidle' })
        const r = await page.evaluate(() => {
          const lum = (c: number[]) => {
            const f = (v: number) => ((v /= 255) <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)
            return 0.2126 * f(c[0] ?? 0) + 0.7152 * f(c[1] ?? 0) + 0.0722 * f(c[2] ?? 0)
          }
          // Chrome devuelve algunos fondos con alfa como oklab(…): se pasan a RGBA por un canvas de 1×1.
          const canvas = document.createElement('canvas')
          canvas.width = canvas.height = 1
          const g = canvas.getContext('2d', { willReadFrequently: true })
          const rgba = (el: Element): number[] => {
            if (!g) return [0, 0, 0, 0]
            g.clearRect(0, 0, 1, 1)
            g.fillStyle = getComputedStyle(el).backgroundColor
            g.fillRect(0, 0, 1, 1)
            const d = g.getImageData(0, 0, 1, 1).data
            return [d[0] ?? 0, d[1] ?? 0, d[2] ?? 0, (d[3] ?? 0) / 255]
          }
          /** Primer fondo con opacidad suficiente subiendo por los ancestros (el del <body> si no hay otro). */
          const bgOf = (el: Element | null): number[] => {
            for (let e = el; e; e = e.parentElement) {
              const c = rgba(e)
              if ((c[3] ?? 1) >= 0.5) return c
            }
            return [255, 255, 255]
          }
          const strips = [...document.querySelectorAll('.patron-lateral')]
            .map((e) => ({ el: e, box: e.getBoundingClientRect() }))
            .filter((s) => s.box.width > 0)
          const out = {
            strips: strips.length,
            dark: [] as string[],
            short: [] as string[],
            covered: [] as string[],
            navCovered: false,
          }
          for (const { el, box } of strips) {
            const zone = el.parentElement?.parentElement as HTMLElement
            const zb = zone.getBoundingClientRect()
            // Cubre la zona entera (sin fundido): misma altura que su contenedor.
            if (Math.abs(box.height - zb.height) > 1 || Math.abs(box.top - zb.top) > 1)
              out.short.push(zone.className.slice(0, 40))
            // Fondo claro: el de la zona o, si no tiene, el de cada hijo directo (secciones consecutivas con fondos distintos).
            const own = rgba(zone)
            const bgs =
              (own[3] ?? 1) >= 0.3
                ? [own]
                : [...zone.children].filter((c) => !c.hasAttribute('aria-hidden')).map((c) => bgOf(c))
            for (const bg of bgs) if (lum(bg) < 0.6) out.dark.push(zone.className.slice(0, 40) + ' ' + bg.join(','))
          }
          const strip = (r: DOMRect) =>
            strips.some(
              (s) =>
                r.left < s.box.right + 6 &&
                r.right > s.box.left - 6 &&
                r.top < s.box.bottom + 6 &&
                r.bottom > s.box.top - 6,
            )
          for (const el of document.querySelectorAll(
            'main a[href], main button, main input, main [tabindex]:not([tabindex="-1"]), footer a[href]',
          )) {
            const r = el.getBoundingClientRect()
            if (r.width > 0 && strip(r)) out.covered.push((el.textContent ?? '').trim().slice(0, 30) || el.tagName)
          }
          return out
        })
        if (r.dark.length) problems.push(`${name}: sobre fondo oscuro ${r.dark.join(' | ')}`)
        if (r.short.length) problems.push(`${name}: no cubre la zona entera ${r.short.join(' | ')}`)
        if (r.covered.length) problems.push(`${name}: tapa ${r.covered.join(', ')}`)
        if (has !== r.strips > 0) problems.push(`${name}: franjas ${r.strips} (esperadas: ${has})`)
      }
      // Barra interna fija de Nosotros: con una zona clara pasando por debajo, el patrón no la tapa.
      await page.goto(BASE + pathFor('nosotros', 'es'), { waitUntil: 'networkidle' })
      await page.evaluate(() => document.getElementById('valores')?.scrollIntoView())
      await page.waitForTimeout(400)
      const navOnTop = await page.evaluate(() => {
        const nav = document.querySelector('main nav')?.getBoundingClientRect()
        if (!nav) return false
        const y = nav.top + nav.height / 2
        return [10, 20, 30, window.innerWidth - 20].every(
          (x) => document.elementFromPoint(x, y)?.closest('nav') !== null,
        )
      })
      if (!navOnTop) problems.push('la barra interna queda bajo el patrón')
      await ctx.close()
      expect(problems).toEqual([])
    },
    180_000,
  )
})

// Accesibilidad automática (axe-core): todas las páginas en es y en, a 1280 y 390 px, con el intro ya visto y movimiento
// reducido (las animaciones de aparición no dejan texto a medias). Reglas WCAG 2.0/2.1 A y AA, incluido el contraste.
//
// La lista KNOWN recoge infracciones que YA existían en otras páginas, el encabezado y el pie y que no se corrigen en la
// Fase 3 (están en docs/known-issues.md, «Accesibilidad detectada por axe»). Cualquier otra infracción hace fallar la
// prueba, y Nosotros no tiene ninguna propia. Al corregir una, quítala de aquí.
type Known = { rule: string; page?: RouteKey | 'notFound'; html?: RegExp }
const KNOWN: Known[] = [
  // Selector de idioma del encabezado (aria-label sin el texto visible). El del pie no lleva aria-label: no queda exento.
  { rule: 'label-content-name-mismatch', html: /^(?=.*aria-label=)(?=.*hreflang=)/ },
  { rule: 'color-contrast', page: 'home', html: /text-carbon\/60|text-\[11px\]/ }, // eyebrow y descripciones de «Explora»
  { rule: 'list', page: 'home' }, // la lista de «Explora» contiene <div> (Reveal) entre <ul> y <li>
  { rule: 'listitem', page: 'home' },
]

const AXE_PAGES = [
  ...(Object.keys(ROUTES) as RouteKey[]).flatMap((key) =>
    LANGS.map((lang) => ({ key: key as RouteKey | 'notFound', lang, path: pathFor(key, lang) })),
  ),
  ...LANGS.map((lang) => ({ key: 'notFound' as const, lang, path: lang === 'es' ? '/no-existe/' : '/en/no-existe/' })),
]

describe('accesibilidad (axe, WCAG A/AA)', () => {
  it.each([1280, 390])(
    'ninguna página tiene infracciones nuevas a %i px',
    async (width) => {
      const ctx = await browser.newContext({ viewport: { width, height: 800 }, reducedMotion: 'reduce' })
      await ctx.addInitScript((k) => sessionStorage.setItem(k, '1'), SEEN)
      const failures: string[] = []
      for (const { key, lang, path } of AXE_PAGES) {
        const page = await ctx.newPage()
        await page.goto(BASE + path, { waitUntil: 'networkidle' })
        const { violations } = await new AxeBuilder({ page })
          .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'])
          .analyze()
        for (const v of violations)
          for (const node of v.nodes) {
            const known = KNOWN.some(
              (k) => k.rule === v.id && (!k.page || k.page === key) && (!k.html || k.html.test(node.html)),
            )
            if (!known) failures.push(`${lang} ${path} · ${v.id}: ${node.target.join(' ')}`)
          }
        await page.close()
      }
      await ctx.close()
      expect(failures).toEqual([])
    },
    180_000,
  )
})

// Foto con el logo oficial (Salud «El llamado» y Proyectos «¿Por qué…?»). La caja es 4:5 por CSS y los logos son SVG
// versionados en git: las medidas no dependen de la foto (en CI, un puntero de Git LFS).
describe('logo oficial sobre la foto', () => {
  const medir = (page: Page) =>
    page.locator('[data-marca]').evaluate((marca) => {
      const caja = marca.parentElement!.getBoundingClientRect()
      const [tigre, titulo] = [...marca.querySelectorAll('img')].map((i) => {
        const r = i.getBoundingClientRect()
        return {
          ancho: r.width,
          izquierda: (r.left - caja.left) / caja.width,
          derecha: (r.right - caja.left) / caja.width,
          arriba: (r.top - caja.top) / caja.height,
          abajo: (r.bottom - caja.top) / caja.height,
          cargado: (i as HTMLImageElement).naturalWidth > 0,
        }
      })
      return { proporcion: caja.width / caja.height, tigre: tigre!, titulo: titulo! }
    })

  it.each(['salud', 'proyectos'] as const)(
    '%s: tigre arriba a la derecha y logotipo centrado abajo, sin pisar la escena, más pequeños en móvil',
    async (pagina) => {
      const anchos: number[][] = []
      for (const viewport of [
        { width: 1440, height: 900 },
        { width: 390, height: 844 },
      ]) {
        const ctx = await browser.newContext({ viewport, reducedMotion: 'reduce' })
        const page = await ctx.newPage()
        await page.goto(BASE + pathFor(pagina, 'es'), { waitUntil: 'networkidle' })
        await page.locator('[data-marca]').scrollIntoViewIfNeeded()
        await expect.poll(async () => Object.values(await medir(page)).length).toBe(3)
        await expect
          .poll(async () => (await medir(page)).titulo.cargado && (await medir(page)).tigre.cargado)
          .toBe(true)
        const { proporcion, tigre, titulo } = await medir(page)
        expect(proporcion).toBeCloseTo(0.8, 2)
        // Margen cómodo y esquina superior derecha.
        expect(1 - tigre.derecha).toBeGreaterThan(0.03)
        expect(tigre.arriba).toBeGreaterThan(0.02)
        expect(tigre.izquierda).toBeGreaterThan(0.75)
        expect(tigre.abajo).toBeLessThan(0.2)
        // Centrado, y dentro de la franja que las dos fotos dejan libre (de 1/3 a 2/3 del ancho, bajo el 90 %).
        expect((titulo.izquierda + titulo.derecha) / 2).toBeCloseTo(0.5, 2)
        expect(titulo.izquierda).toBeGreaterThanOrEqual(0.33)
        expect(titulo.derecha).toBeLessThanOrEqual(0.67)
        expect(titulo.arriba).toBeGreaterThanOrEqual(0.9)
        expect(titulo.abajo).toBeLessThan(0.99)
        anchos.push([tigre.ancho, titulo.ancho])
        await ctx.close()
      }
      for (const i of [0, 1]) expect(anchos[1]![i]!).toBeLessThan(anchos[0]![i]!)
    },
  )
})

// Retratos de la junta. CI no descarga Git LFS: las fotos se responden con una imagen generada (o se cortan, para ver
// el respaldo), así que nada depende de los archivos.
describe('Nosotros · retratos de la junta', () => {
  const foto =
    '<svg xmlns="http://www.w3.org/2000/svg" width="480" height="600"><rect width="100%" height="100%" fill="#4e6b3a"/></svg>'

  const medir = (page: Page) =>
    page.locator('#equipo ul > li > [aria-hidden]').evaluateAll((cajas) =>
      cajas.map((caja) => {
        const r = caja.getBoundingClientRect()
        const img = caja.querySelector('img')!
        const i = img.getBoundingClientRect()
        return {
          ancho: Math.round(r.width),
          proporcion: r.width / r.height,
          cubre: Math.abs(i.width - r.width) < 1 && Math.abs(i.height - r.height) < 1,
          cargada: img.naturalWidth > 0,
          iniciales: (caja.querySelector('span') as HTMLElement).getBoundingClientRect().width > 0,
        }
      }),
    )

  it.each([
    { width: 1280, height: 800 },
    { width: 390, height: 844 },
  ])('tres cajas 4:5 iguales, cubiertas por su foto, a $width px', async (viewport) => {
    const ctx = await browser.newContext({ viewport, reducedMotion: 'reduce' })
    await ctx.route('**/nosotros/junta/*.webp', (route) => route.fulfill({ contentType: 'image/svg+xml', body: foto }))
    const page = await ctx.newPage()
    await page.goto(BASE + pathFor('nosotros', 'es'), { waitUntil: 'networkidle' })
    await page.locator('#equipo ul').scrollIntoViewIfNeeded()
    await expect.poll(async () => (await medir(page)).every((c) => c.cargada)).toBe(true)
    const cajas = await medir(page)
    expect(cajas).toHaveLength(3)
    expect(new Set(cajas.map((c) => c.ancho)).size).toBe(1)
    if (viewport.width < 768) expect(cajas[0]!.ancho).toBe(72)
    for (const c of cajas) {
      expect(c.proporcion).toBeCloseTo(0.8, 2)
      expect(c.cubre).toBe(true)
    }
    await ctx.close()
  })

  it('si una foto no llega, la caja conserva su tamaño y muestra las iniciales', async () => {
    const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 }, reducedMotion: 'reduce' })
    await ctx.route('**/nosotros/junta/*.webp', (route) => route.abort())
    const page = await ctx.newPage()
    await page.goto(BASE + pathFor('nosotros', 'es'), { waitUntil: 'networkidle' })
    await page.locator('#equipo ul').scrollIntoViewIfNeeded()
    await page.waitForTimeout(500)
    for (const c of await medir(page)) {
      expect(c.cargada).toBe(false)
      expect(c.iniciales).toBe(true)
      expect(c.proporcion).toBeCloseTo(0.8, 2)
    }
    await ctx.close()
  })
})

// Salud y medicina tradicional: acordeón en el navegador, sin JavaScript y formulario (si el build lo trae encendido).
describe.each([
  ['es', pathFor('salud', 'es')],
  ['en', pathFor('salud', 'en')],
] as const)('Salud · %s', (lang, path) => {
  const items = dict[lang].salud.encuentros.items
  const buttons = (page: Page) => page.locator('main button[id^="practica-"]')

  it('escritorio: la primera abierta al cargar, una sola abierta, la imagen y el pie siguen a la práctica abierta', async () => {
    const page = await (await context()).newPage()
    await page.goto(BASE + path, { waitUntil: 'networkidle' })
    await expect.poll(() => buttons(page).first().getAttribute('aria-expanded')).toBe('true')
    const caption = (i: number) => page.locator('figcaption').filter({ hasText: items[i]?.title ?? '' })
    await expect.poll(() => caption(0).isVisible()).toBe(true)
    await buttons(page).nth(2).click()
    expect(await page.locator('main button[id^="practica-"][aria-expanded="true"]').count()).toBe(1)
    await expect.poll(() => caption(2).isVisible()).toBe(true)
    // La abierta no se puede cerrar.
    await buttons(page).nth(2).click({ force: true })
    expect(await buttons(page).nth(2).getAttribute('aria-expanded')).toBe('true')
    // Solo el panel abierto es visible.
    expect(await page.getByText(items[1]?.text ?? '').isVisible()).toBe(false)
    expect(await page.getByText(items[2]?.text ?? '').isVisible()).toBe(true)
    await page.context().close()
  })

  it('móvil: la imagen va dentro del panel abierto y no hay figura lateral', async () => {
    const ctx = await browser.newContext({ viewport: { width: 390, height: 844 } })
    await ctx.addInitScript((k) => sessionStorage.setItem(k, '1'), SEEN)
    const page = await ctx.newPage()
    await page.goto(BASE + path, { waitUntil: 'networkidle' })
    const panel = page.locator('#practica-1-panel')
    await expect.poll(() => panel.isVisible()).toBe(true)
    expect(await panel.locator('figure').isVisible()).toBe(true)
    expect(await page.locator('#practica-2-panel').isVisible()).toBe(false)
    expect(
      await page
        .locator('figcaption')
        .filter({ hasText: items[0]?.title ?? '' })
        .isVisible(),
    ).toBe(false)
    await buttons(page).nth(3).click()
    expect(await page.locator('#practica-4-panel figure').isVisible()).toBe(true)
    expect(await panel.isVisible()).toBe(false)
    await ctx.close()
  })

  it('con teclado: una práctica enfocada se abre con Enter', async () => {
    const page = await (await context()).newPage()
    await page.goto(BASE + path, { waitUntil: 'networkidle' })
    await buttons(page).nth(1).focus()
    await page.keyboard.press('Enter')
    expect(await buttons(page).nth(1).getAttribute('aria-expanded')).toBe('true')
    expect(await buttons(page).first().getAttribute('aria-expanded')).toBe('false')
    await page.context().close()
  })

  it('sin JavaScript todas las prácticas y el protocolo se ven con su texto', async () => {
    const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 }, javaScriptEnabled: false })
    const page = await ctx.newPage()
    await page.goto(BASE + path)
    for (const item of items) expect(await page.getByText(item.text).isVisible(), item.title).toBe(true)
    for (const point of dict[lang].salud.protocolo.points) expect(await page.getByText(point).isVisible()).toBe(true)
    await ctx.close()
  })

  it('formulario: con el interruptor encendido valida y envía; apagado, muestra el botón a Contacto', async () => {
    const page = await (await context()).newPage()
    await page.goto(BASE + path, { waitUntil: 'networkidle' })
    const f = dict[lang].salud.solicitar.form
    if ((await page.locator('form[data-netlify]').count()) === 0) {
      expect(await page.getByRole('link', { name: new RegExp(dict[lang].salud.solicitar.off.cta) }).count()).toBe(1)
      await page.context().close()
      return
    }
    let posted = ''
    await page.route(BASE + '/', async (route) => {
      if (route.request().method() === 'POST') {
        posted = route.request().postData() ?? ''
        await route.fulfill({ status: 200, body: 'ok' })
      } else await route.continue()
    })
    await page.getByRole('button', { name: new RegExp(f.submit) }).click()
    const summary = page.getByRole('group', { name: f.summary })
    await expect.poll(() => summary.evaluate((e) => e === document.activeElement)).toBe(true)
    expect(await page.getByLabel(new RegExp(f.name)).getAttribute('aria-invalid')).toBe('true')
    await page.getByLabel(new RegExp(f.name)).fill('Ana Prueba')
    await page.getByLabel(new RegExp(f.country)).fill('Chile')
    await page.getByLabel(new RegExp(f.contact)).fill('ana@ejemplo.org')
    await page.getByLabel(new RegExp(f.motivation)).fill('Quiero conocer los encuentros')
    await page.getByRole('checkbox').check()
    await page.getByRole('button', { name: new RegExp(f.submit) }).click()
    await expect.poll(() => page.getByRole('status').innerText()).toContain(f.success)
    expect(posted).toContain('form-name=solicitud-encuentros')
    expect(posted).toContain(`idioma=${lang}`)
    await page.context().close()
  })
})

// Proyectos: desplegable de resguardos (abierto al cargar, con teclado, sin JavaScript), mapa con descripción, «Zio Bain»
// sin partir en el título, sin scroll horizontal a 390 px y el llamado a la acción que lleva a Donaciones / Alianzas.
describe.each([
  ['es', pathFor('proyectos', 'es')],
  ['en', pathFor('proyectos', 'en')],
] as const)('Proyectos · %s', (lang, path) => {
  const p = dict[lang].proyectos.items[0]
  const toggle = (page: Page) => page.getByRole('button', { name: p.resguardos.disclosure })

  it('el desplegable de resguardos está abierto al cargar y se opera con el teclado', async () => {
    const page = await (await context()).newPage()
    await page.goto(BASE + path, { waitUntil: 'networkidle' })
    expect(await toggle(page).getAttribute('aria-expanded')).toBe('true')
    expect(await page.locator('#resguardos-panel').isVisible()).toBe(true)
    await toggle(page).focus()
    await page.keyboard.press('Enter')
    expect(await toggle(page).getAttribute('aria-expanded')).toBe('false')
    expect(await page.locator('#resguardos-panel').isVisible()).toBe(false)
    await page.keyboard.press('Space')
    expect(await page.locator('#resguardos-panel').isVisible()).toBe(true)
    await page.context().close()
  })

  it('sin JavaScript el desplegable está abierto con la lista de resguardos', async () => {
    const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 }, javaScriptEnabled: false })
    const page = await ctx.newPage()
    await page.goto(BASE + path)
    expect(await page.locator('#resguardos-panel').isVisible()).toBe(true)
    for (const name of ['Buenavista', 'Piñuña Blanco', 'El Hacha', 'Santa Cruz de Piñuña Blanco'])
      expect(await page.locator('#resguardos-panel').getByText(name, { exact: true }).isVisible(), name).toBe(true)
    await ctx.close()
  })

  it('el mapa es una imagen con su descripción accesible', async () => {
    const page = await (await context()).newPage()
    await page.goto(BASE + path, { waitUntil: 'networkidle' })
    const map = page.getByRole('img', { name: p.resguardos.mapa.desc })
    expect(await map.count()).toBe(1)
    expect(await map.evaluate((e) => e.tagName.toLowerCase())).toBe('svg')
    await page.context().close()
  })

  it('a 390 px: sin scroll horizontal, «Zio Bain» no se parte en el h1 y no hay textos entre corchetes', async () => {
    const ctx = await browser.newContext({ viewport: { width: 390, height: 844 } })
    const page = await ctx.newPage()
    await page.goto(BASE + path, { waitUntil: 'networkidle' })
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
    const lines = await page.evaluate(() => {
      const t = document.querySelector('h1')?.firstChild
      const i = t?.textContent?.indexOf('Zio') ?? -1
      if (!t || i < 0) return -1
      const r = document.createRange()
      r.setStart(t, i)
      r.setEnd(t, i + 8)
      return r.getClientRects().length
    })
    expect(lines).toBe(1)
    expect(await page.evaluate(() => /\[[^\]]+\]/.test(document.body.innerText))).toBe(false)
    await ctx.close()
  })

  it('el botón del llamado a la acción lleva a Donaciones / Alianzas en el mismo idioma', async () => {
    const page = await (await context()).newPage()
    await page.goto(BASE + path, { waitUntil: 'networkidle' })
    await page.getByRole('link', { name: new RegExp(p.cta.button) }).click()
    await page.waitForURL(BASE + pathFor('colaborar', lang))
    expect(await page.locator('h1').count()).toBe(1)
    await page.context().close()
  })
})

// «Nuestro compromiso» (Proyectos): las fichas en el navegador —diálogo modal, foco, Esc, «Atrás», hoja inferior en
// móvil, audio y axe con cada ficha abierta—. Los audios van por Git LFS y CI no los descarga: se sirve en su lugar un
// MP3 mínimo (e2e/fixtures). Los enlaces externos NO se visitan.
import { spawn, type ChildProcess } from 'node:child_process'
import { readFileSync } from 'node:fs'
import AxeBuilder from '@axe-core/playwright'
import { chromium, type Browser, type Page } from 'playwright'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { dict } from '@/content'
import { LANGS, pathFor } from '@/shared/i18n/routes'

const PORT = 4199
const BASE = `http://localhost:${PORT}`
const AUDIO_PRUEBA = readFileSync(new URL('./fixtures/audio-prueba.mp3', import.meta.url))
const ANCHOS = { escritorio: [1440, 900], movil: [390, 844] } as const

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

async function abrir(
  lang: 'es' | 'en',
  tamano: keyof typeof ANCHOS = 'escritorio',
  { movimiento = 'reduce' as 'reduce' | 'no-preference' } = {},
) {
  const [width, height] = ANCHOS[tamano]
  const movil = tamano === 'movil'
  const ctx = await browser.newContext({
    viewport: { width, height },
    reducedMotion: movimiento,
    hasTouch: movil,
    isMobile: movil,
  })
  const page = await ctx.newPage()
  const audios: string[] = []
  await page.route('**/audio/compromiso/*.mp3', (ruta) => {
    audios.push(new URL(ruta.request().url()).pathname)
    return ruta.fulfill({ contentType: 'audio/mpeg', body: AUDIO_PRUEBA })
  })
  await page.goto(BASE + pathFor('proyectos', lang), { waitUntil: 'networkidle' })
  return { page, audios }
}

const refsDe = (lang: 'es' | 'en') => dict[lang].proyectos.items[0].compromiso.refs
const tarjeta = (page: Page, id: string) => page.locator(`li[data-ficha="${id}"] > button`)
const ficha = (page: Page) => page.getByRole('dialog')
const enfocada = (page: Page) =>
  page.evaluate(() => document.activeElement?.closest('[data-ficha]')?.getAttribute('data-ficha') ?? null)

/** Deja la tarjeta a la vista y la pulsa; devuelve cuánto estaba desplazada la página. */
async function abrirFicha(page: Page, id: string) {
  await tarjeta(page, id).evaluate((e) => e.scrollIntoView({ block: 'center', behavior: 'instant' }))
  const y = await page.evaluate(() => window.scrollY)
  await tarjeta(page, id).click()
  await ficha(page).waitFor()
  return y
}

/** Reproduce y espera a que avance; deja el elemento a mano, porque al cerrar sale del documento. */
async function reproducir(page: Page) {
  await ficha(page)
    .locator('audio')
    .evaluate(async (a: HTMLAudioElement) => {
      Object.assign(window, { audioDeLaFicha: a })
      await a.play()
    })
  await expect
    .poll(() =>
      page.evaluate(() => (window as unknown as { audioDeLaFicha: HTMLAudioElement }).audioDeLaFicha.currentTime),
    )
    .toBeGreaterThan(0)
}
const pausado = (page: Page) =>
  page.evaluate(() => (window as unknown as { audioDeLaFicha: HTMLAudioElement }).audioDeLaFicha.paused)

describe.each(LANGS)('fichas del compromiso (%s)', (lang) => {
  const c = dict[lang].proyectos.fichas
  const refs = refsDe(lang)
  const ruta = pathFor('proyectos', lang)

  it('tarjeta con nombre propio; modal con el foco atrapado; Esc lo devuelve sin mover la página', async () => {
    const { page } = await abrir(lang)
    const r = refs[0]!
    // En el navegador el título y el rótulo van separados en el nombre accesible.
    expect(await page.getByRole('button', { name: `${r.title} ${c.ver}`, exact: true }).count()).toBe(1)

    await tarjeta(page, r.id).evaluate((e) => e.scrollIntoView({ block: 'center', behavior: 'instant' }))
    const y = await page.evaluate(() => window.scrollY)
    await tarjeta(page, r.id).focus()
    await page.keyboard.press('Enter')
    await ficha(page).waitFor()
    expect(await ficha(page).evaluate((d) => d.matches(':modal'))).toBe(true)
    expect(await page.evaluate(() => document.activeElement?.textContent)).toBe(c.cerrar)
    expect(await page.evaluate(() => document.documentElement.style.overflow)).toBe('hidden')

    const recorrido: string[] = []
    for (const tecla of [...Array<string>(14).fill('Tab'), ...Array<string>(8).fill('Shift+Tab')]) {
      await page.keyboard.press(tecla)
      recorrido.push(
        await page.evaluate(() =>
          document.activeElement?.closest('dialog') ? document.activeElement.tagName : 'FUERA',
        ),
      )
    }
    expect(new Set(recorrido)).toEqual(new Set(['BUTTON', 'AUDIO', 'SUMMARY', 'A']))

    await page.keyboard.press('Escape')
    await ficha(page).waitFor({ state: 'detached' })
    await expect.poll(() => enfocada(page)).toBe(r.id)
    expect(await page.evaluate(() => window.scrollY)).toBe(y)
    expect(await page.evaluate(() => document.documentElement.style.overflow)).toBe('')
    await page.context().close()
  })

  it('«Atrás» cierra sin salir de la página y «Adelante» la reabre; también con un #ancla en la URL', async () => {
    const { page } = await abrir(lang, 'movil')
    await page.evaluate(() => history.replaceState(history.state, '', `${location.pathname}#contenido`))
    const r = refs[2]!
    await abrirFicha(page, r.id)
    await page.goBack()
    await ficha(page).waitFor({ state: 'detached' })
    expect(new URL(page.url()).pathname).toBe(ruta)
    await expect.poll(() => enfocada(page)).toBe(r.id)
    await page.goForward()
    await ficha(page).waitFor()
    expect(await ficha(page).getByRole('heading', { level: 2 }).textContent()).toBe(r.title)
    await ficha(page).getByRole('button', { name: c.cerrar }).click()
    await ficha(page).waitFor({ state: 'detached' })
    expect(new URL(page.url()).pathname).toBe(ruta)
    await page.context().close()
  })

  it('el audio no se pide hasta reproducirlo, no arranca silenciado y se pausa al cerrar de cualquier forma', async () => {
    const { page, audios } = await abrir(lang)
    const r = refs[1]!
    const cierres: Record<string, () => Promise<unknown>> = {
      boton: () => ficha(page).getByRole('button', { name: c.cerrar }).click(),
      esc: () => page.keyboard.press('Escape'),
      atras: () => page.goBack(),
      fondo: () => page.mouse.click(40, 450),
    }
    for (const [como, cerrar] of Object.entries(cierres)) {
      await abrirFicha(page, r.id)
      const audio = ficha(page).locator('audio')
      if (como === 'boton') expect(audios).toEqual([])
      expect(
        await audio.evaluate((a: HTMLAudioElement) => ({
          paused: a.paused,
          muted: a.muted,
          volume: a.volume,
          preload: a.preload,
        })),
      ).toEqual({ paused: true, muted: false, volume: 1, preload: 'none' })
      await reproducir(page)
      expect(await pausado(page), como).toBe(false)
      await cerrar()
      await ficha(page).waitFor({ state: 'detached' })
      await expect.poll(() => pausado(page), { message: como }).toBe(true)
    }
    expect(new Set(audios)).toEqual(new Set([r.ficha.audio]))
    await page.context().close()
  }, 60_000)

  it.each(Object.keys(ANCHOS) as (keyof typeof ANCHOS)[])(
    'cada ficha en %s: forma, áreas táctiles, letra mínima, transcripción y axe',
    async (tamano) => {
      const { page } = await abrir(lang, tamano)
      const [width, height] = ANCHOS[tamano]
      for (const r of refs) {
        await abrirFicha(page, r.id)
        const d = ficha(page)
        const caja = (await d.boundingBox())!
        const cerrar = (await d.getByRole('button', { name: c.cerrar }).boundingBox())!
        if (tamano === 'movil') {
          // Hoja inferior casi a pantalla completa, con «Cerrar» abajo.
          expect({ x: caja.x, ancho: caja.width, abajo: Math.round(caja.y + caja.height) }).toEqual({
            x: 0,
            ancho: width,
            abajo: height,
          })
          expect(caja.height).toBeGreaterThan(height * 0.9)
          expect(height - (cerrar.y + cerrar.height)).toBeLessThan(32)
        } else {
          // Ventana de 640 px, centrada (en el ancho sin la barra de desplazamiento).
          expect(caja.width).toBe(640)
          expect(Math.abs(caja.x + caja.width / 2 - width / 2)).toBeLessThanOrEqual(10)
          expect(Math.abs(caja.y - (height - caja.y - caja.height))).toBeLessThanOrEqual(2)
          expect(cerrar.y - caja.y).toBeLessThan(32)
        }

        for (const abierta of [false, true]) {
          if (abierta) await d.locator('summary').click()
          expect(await d.locator('details p').isVisible()).toBe(abierta)
          const bajos = await d
            .locator('button, a, summary, audio')
            .evaluateAll((es) => es.map((e) => e.getBoundingClientRect().height).filter((h) => h < 44))
          expect(bajos, r.id).toEqual([])
          const { violations } = await new AxeBuilder({ page })
            .include('dialog')
            .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'])
            .analyze()
          expect(
            violations.map((v) => v.id),
            `${r.id}, transcripción ${abierta}`,
          ).toEqual([])
        }

        // La nota de la voz y los avisos de idioma miden al menos 12 px.
        const menores = await d
          .locator('p, a, summary, button')
          .evaluateAll((es) => es.map((e) => parseFloat(getComputedStyle(e).fontSize)).filter((px) => px < 12))
        expect(menores).toEqual([])
        expect(await d.getByText(c.notaVoz, { exact: true }).evaluate((e) => getComputedStyle(e).fontSize)).toBe('12px')

        // «Cerrar» sigue a la vista al llegar al final, sin tapar el texto que se desplaza.
        const solapa = await d.evaluate((dialogo) => {
          const zona = dialogo.querySelector('h2')!.parentElement!
          zona.scrollTop = zona.scrollHeight
          const z = zona.getBoundingClientRect()
          const b = dialogo.querySelector('button')!.getBoundingClientRect()
          return b.top < z.bottom && b.bottom > z.top && b.left < z.right && b.right > z.left
        })
        expect(solapa, r.id).toBe(false)
        expect(await d.evaluate((e) => e.getAnimations({ subtree: true }).length)).toBe(0)

        await page.keyboard.press('Escape')
        await d.waitFor({ state: 'detached' })
      }
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width)
      await page.context().close()
    },
    90_000,
  )

  it('sin movimiento reducido la ficha tampoco tiene animaciones', async () => {
    const { page } = await abrir(lang, 'escritorio', { movimiento: 'no-preference' })
    await abrirFicha(page, refs[0]!.id)
    expect(await ficha(page).evaluate((d) => getComputedStyle(d).animationName)).toBe('none')
    await page.context().close()
  })

  it('sin JavaScript cada tarjeta es un enlace a su PDF', async () => {
    const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, javaScriptEnabled: false })
    const page = await ctx.newPage()
    await page.goto(BASE + ruta)
    const enlaces = page.locator('li[data-ficha] > a')
    expect(await enlaces.evaluateAll((as) => as.map((a) => a.getAttribute('href')))).toEqual(
      refs.map((r) => r.ficha.pdf.href),
    )
    for (const enlace of await enlaces.all()) expect(await enlace.isVisible()).toBe(true)
    expect(await page.locator('li[data-ficha] button, dialog, audio').count()).toBe(0)
    await ctx.close()
  })
})

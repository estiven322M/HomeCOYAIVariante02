// Capturas y medidas de la franja de asociados para revisarla. Usa el build que haya en build/client y no es una suite
// de pruebas. Uso: node scripts/capture-asociados.mjs --label 1-asociado [--paginas home,proyectos,404]
// Para el carrusel con 6 asociados ficticios (solo en local), construir antes con ASOCIADOS_DEMO=1.
// Guarda en .baseline/asociados/<label>/ (carpeta ignorada por git):
//   franja-<página>-<es|en>-<ancho>.png   solo la franja
//   final-<página>-<es|en>-<ancho>.png    el final real de la página: última sección, franja y comienzo del pie
//   grupo2-…                              con --grupo2, el carrusel tras pulsar «siguientes»
import { spawn } from 'node:child_process'
import { mkdirSync } from 'node:fs'
import AxeBuilder from '@axe-core/playwright'
import { chromium } from 'playwright'

const arg = (nombre) => (process.argv.includes(nombre) ? process.argv[process.argv.indexOf(nombre) + 1] : undefined)
const label = arg('--label')
if (!label) throw new Error('Falta --label (p. ej. 1-asociado)')

const RUTAS = {
  home: { es: '/', en: '/en/' },
  proyectos: { es: '/proyectos/', en: '/en/projects/' },
  404: { es: '/404/', en: '/en/404/' },
  eventos: { es: '/eventos/', en: '/en/events/' },
}
const paginas = (arg('--paginas') ?? 'home,proyectos,404').split(',')
const anchos = (arg('--anchos') ?? '390,768,1440').split(',').map(Number)
const grupo2 = process.argv.includes('--grupo2')

const OUT = `.baseline/asociados/${label}`
const PORT = 4178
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
  for (const pagina of paginas) {
    for (const lang of ['es', 'en']) {
      for (const width of anchos) {
        const ctx = await browser.newContext({
          viewport: { width, height: 900 },
          reducedMotion: 'reduce',
          hasTouch: width < 768,
        })
        await ctx.addInitScript(() => sessionStorage.setItem('ecoyai-intro-seen', '1'))
        const page = await ctx.newPage()
        await page.goto(BASE + RUTAS[pagina][lang], { waitUntil: 'networkidle' })
        await page.addStyleTag({ content: 'header{display:none!important}' })
        await page.evaluate(() => document.fonts.ready)
        const franja = page.locator('section:has(+ footer)')
        await franja.scrollIntoViewIfNeeded()
        await page.waitForTimeout(300)
        const nombre = (tipo) => `${OUT}/${tipo}-${pagina}-${lang}-${width}.png`
        await franja.screenshot({ path: nombre('franja') })
        const caja = await franja.boundingBox()
        const total = await page.evaluate(() => document.documentElement.scrollHeight)
        const arriba = Math.max(0, caja.y - 320 + (await page.evaluate(() => scrollY)))
        await page.screenshot({
          path: nombre('final'),
          fullPage: true,
          clip: { x: 0, y: arriba, width, height: Math.min(total - arriba, caja.height + 320 + 260) },
        })
        const medidas = await franja.evaluate((s) => {
          const r = (el) => el.getBoundingClientRect()
          const minimo = innerWidth < 768 ? 44 : 24
          const controles = [...s.querySelectorAll('a, button')].filter((el) => r(el).width > 0)
          return {
            alto: Math.round(r(s).height),
            desborde: document.documentElement.scrollWidth - innerWidth,
            enlaces: s.querySelectorAll('a').length,
            botones: s.querySelectorAll('button').length,
            pequenos: controles
              .filter((el) => r(el).height < minimo || r(el).width < minimo)
              .map((el) => `${el.ariaLabel ?? el.textContent} ${Math.round(r(el).width)}x${Math.round(r(el).height)}`),
          }
        })
        const { violations } = await new AxeBuilder({ page })
          .include('section:has(+ footer)')
          .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
          .analyze()
        if (grupo2) {
          await franja.locator('[role=group] button:visible').nth(1).click()
          await page.waitForTimeout(300)
          await franja.screenshot({ path: nombre('grupo2') })
        }
        const enlaces = await franja.getByRole('link').evaluateAll((as) => as.length)
        const nombres = enlaces ? await franja.getByRole('link').first().ariaSnapshot() : ''
        console.log(
          label,
          pagina,
          lang,
          width,
          JSON.stringify({ ...medidas, axe: violations.map((v) => v.id), nombres }),
        )
        await ctx.close()
      }
    }
  }
  await browser.close()
} finally {
  server.kill()
}

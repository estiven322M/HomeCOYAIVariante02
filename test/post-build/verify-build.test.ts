// Verificación POSTERIOR AL BUILD: comprueba el HTML estático realmente generado en build/client.
// Se ejecuta con `pnpm run verify:build` (después de `pnpm run build`); no forma parte de `pnpm test`.
import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { dict } from '@/content'
import { ANCHOS_MINIATURA, FOTOS, type FotoGaleria } from '@/content/galeria'
import { ASOCIADOS } from '@/content/asociados'
import { MUNICIPIOS, PRESENCIA } from '@/content/territorio'
import { ATRIBUTO_PENDIENTE, FILTRO_BOOT_SCRIPT } from '@/shared/lib/galeria-boot'
import {
  LANGS,
  NAV_KEYS,
  NOINDEX_ROUTES,
  NOT_FOUND,
  PRIVACIDAD_EN_PIE,
  ROUTES,
  pathFor,
  type RouteKey,
} from '@/shared/i18n/routes'
import { RETRATOS } from '@/features/nosotros/retratos'

const BUILD = join(import.meta.dirname, '..', '..', 'build', 'client')

/** `/` → index.html · `/en/` → en/index.html (la URL que sirve Netlify, con barra final). */
const fileFor = (urlPath: string) => join(BUILD, urlPath, 'index.html')
const parse = (file: string) => new DOMParser().parseFromString(readFileSync(file, 'utf8'), 'text/html')
const read = (urlPath: string) => parse(fileFor(urlPath))

const pages = (Object.keys(ROUTES) as RouteKey[]).flatMap((key) => LANGS.map((lang) => ({ key, lang })))

/** Texto que debe contener el h1 de cada página. */
const h1Of = (key: RouteKey, lang: 'es' | 'en') => {
  const t = dict[lang]
  if (key === 'home') return t.home.hero.title
  if (key === 'proyectos') return t.proyectos.items[0].hero.title
  if (key === 'colaborar') return t.home.colaborar.title
  if (key === 'salud') return t.salud.hero.title
  if (key === 'privacidad') return t.common.privacy.title
  if (key === 'gracias') return t.salud.solicitar.gracias.title
  return t.common.nav[(NAV_KEYS as readonly RouteKey[]).indexOf(key)]?.label
}

/**
 * Peso real de un medio. CI no descarga Git LFS: allí el archivo es el puntero, que declara el tamaño en su línea
 * `size`; en local es el archivo real.
 */
function mediaSize(file: string) {
  const data = readFileSync(file)
  const pointer = /^version https:\/\/git-lfs[^\n]*\noid sha256:[0-9a-f]{64}\nsize (\d+)\n/.exec(
    data.subarray(0, 200).toString(),
  )
  return pointer ? Number(pointer[1]) : data.length
}

describe('Eventos: video del hero', () => {
  const media = ['video/eventos-hero.webm', 'video/eventos-hero.mp4', 'video/eventos-poster.jpg']

  it('los tres medios existen y juntos pesan menos de 3 000 000 bytes', () => {
    const sizes = media.map((f) => mediaSize(join(BUILD, f)))
    for (const size of sizes) expect(size).toBeGreaterThan(10_000)
    expect(sizes.reduce((a, b) => a + b, 0)).toBeLessThan(3_000_000)
  })

  it.each(LANGS)('el HTML lleva solo el póster: sin fuentes, autoplay ni botón (%s)', (lang) => {
    const doc = read(pathFor('eventos', lang))
    const video = doc.querySelector('main video')
    expect(video?.getAttribute('poster')).toBe('/video/eventos-poster.jpg')
    expect(video?.getAttribute('preload')).toBe('none')
    expect(video?.hasAttribute('autoplay')).toBe(false)
    expect(video?.querySelector('source')).toBeNull()
    expect(doc.querySelector('.video-toggle')).toBeNull()
    const preloads = [...doc.head.querySelectorAll('link[rel="preload"][as="image"]')]
    expect(preloads.map((l) => l.getAttribute('href'))).toContain('/video/eventos-poster.jpg')
  })

  it.each(LANGS)('la página publicada no tiene marcadores de ejemplo (%s)', (lang) => {
    expect(readFileSync(fileFor(pathFor('eventos', lang)), 'utf8')).not.toMatch(
      /\[(EJEMPLO|PENDIENTE|EXAMPLE|PENDING)/i,
    )
  })
})

describe('Eventos: agenda publicada', () => {
  it.each(LANGS)('hoy no hay eventos: el HTML trae el estado vacío con enlace a Contacto (%s)', (lang) => {
    const doc = read(pathFor('eventos', lang))
    const empty = dict[lang].eventos.agenda.empty
    expect(doc.querySelector('main')?.textContent).toContain(empty.title)
    const cta = [...doc.querySelectorAll('main a')].find((a) => a.textContent?.includes(empty.cta))
    expect(cta?.getAttribute('href')).toBe(pathFor('contacto', lang))
  })

  it.each(LANGS)('sin fotos no hay memoria ni aviso provisional; el llamado está completo (%s)', (lang) => {
    const main = read(pathFor('eventos', lang)).querySelector('main')
    const t = dict[lang].eventos
    const titles = [...(main?.querySelectorAll('h2') ?? [])].map((h) => h.textContent)
    expect(titles).toEqual([t.agenda.title, t.llamado.title])
    expect(main?.textContent).not.toContain(dict[lang].common.soon)
    expect(main?.querySelector('.eventos-separador')).not.toBeNull()
  })

  it('ningún archivo publicado contiene datos de ejemplo (el build de demostración es solo local)', () => {
    const files = readdirSync(BUILD, { recursive: true, encoding: 'utf8' }).filter((f) =>
      /\.(html|js|data|json|css)$/.test(f),
    )
    expect(files.length).toBeGreaterThan(20)
    const dirty = files.filter((f) => /\[(EJEMPLO|EXAMPLE)\]/.test(readFileSync(join(BUILD, f), 'utf8')))
    expect(dirty).toEqual([])
  })
})

/** Sin el tipo literal: la lista puede estar vacía o no. */
const LISTA: readonly FotoGaleria[] = FOTOS
const PUBLICADAS = LISTA.length

describe.skipIf(PUBLICADAS > 0)('Galería: sin fotos publicadas', () => {
  it.each(LANGS)('el HTML trae el aviso con enlace a Eventos y el llamado, sin pendientes (%s)', (lang) => {
    const main = read(pathFor('galeria', lang)).querySelector('main')
    const t = dict[lang].galeria
    const titles = [...(main?.querySelectorAll('h2') ?? [])].map((h) => h.textContent)
    expect(titles).toEqual([t.sinFotos.title, t.llamado.title])
    const links = [...(main?.querySelectorAll('a') ?? [])].map((a) => a.getAttribute('href'))
    expect(links).toEqual([pathFor('eventos', lang), pathFor('eventos', lang), pathFor('colaborar', lang)])
    expect(main?.querySelector('img, dialog, button, select')).toBeNull()
    expect(main?.textContent).not.toContain(dict[lang].common.soon)
    expect(readFileSync(fileFor(pathFor('galeria', lang)), 'utf8')).not.toMatch(
      /\[(EJEMPLO|PENDIENTE|EXAMPLE|PENDING)/i,
    )
  })
})

describe.skipIf(PUBLICADAS === 0)('Galería: con fotos', () => {
  const grandes = LISTA.map((f) => `/galeria/${f.archivo}-grande.webp`)

  it.each(LANGS)('el HTML trae todas las fotos en orden, enlazadas a la grande, sin botones ni visor (%s)', (lang) => {
    const main = read(pathFor('galeria', lang)).querySelector('main')
    const enlaces = [...(main?.querySelectorAll('[data-foto] a') ?? [])]
    expect(enlaces.map((a) => a.getAttribute('href'))).toEqual(grandes)
    for (const a of enlaces) {
      const img = a.querySelector('img')
      expect(img?.getAttribute('alt')?.length, a.getAttribute('href') ?? '').toBeGreaterThan(20)
      expect(Number(img?.getAttribute('width'))).toBeGreaterThan(0)
      expect(Number(img?.getAttribute('height'))).toBeGreaterThan(0)
    }
    // Los chips van en el HTML (ocultos sin JavaScript); el visor y «Cargar más» solo existen tras hidratar.
    expect(main?.querySelector('dialog')).toBeNull()
    expect(main?.textContent).not.toContain(dict[lang].galeria.mas)
    expect(main?.querySelectorAll('[data-filtros] [aria-pressed="true"]')).toHaveLength(1)
    expect(main?.querySelector('noscript')).not.toBeNull()
    expect(main?.textContent).not.toContain(dict[lang].galeria.sinFotos.title)
    expect(readFileSync(fileFor(pathFor('galeria', lang)), 'utf8')).not.toMatch(
      /\[(EJEMPLO|PENDIENTE|EXAMPLE|PENDING)/i,
    )
  })

  it.each(LANGS)('el <head> trae el script que evita el salto, y el HTML no oculta nada por sí mismo (%s)', (lang) => {
    const doc = read(pathFor('galeria', lang))
    const scripts = [...doc.head.querySelectorAll('script')].map((s) => s.textContent)
    expect(scripts).toContain(FILTRO_BOOT_SCRIPT)
    expect(doc.documentElement.hasAttribute(ATRIBUTO_PENDIENTE)).toBe(false)
    expect(doc.querySelectorAll('main [data-espera-filtro]')).toHaveLength(3) // contador, cuadrícula y llamado
  })

  it('todos los derivados existen y las miniaturas mayores respetan su presupuesto', () => {
    for (const { archivo } of LISTA) {
      for (const sufijo of [...ANCHOS_MINIATURA, 'grande']) {
        const size = mediaSize(join(BUILD, 'galeria', `${archivo}-${sufijo}.webp`))
        expect(size, `${archivo}-${sufijo}`).toBeGreaterThan(1_000)
        if (sufijo === ANCHOS_MINIATURA[1]) expect(size, archivo).toBeLessThanOrEqual(150 * 1024)
      }
    }
  })
})

describe('Salud y Proyectos: foto vertical con sus logos', () => {
  const CASOS = [
    { pagina: 'salud', base: 'salud/llamado', alt: (l: 'es' | 'en') => dict[l].salud.llamado.imageAlt },
    {
      pagina: 'proyectos',
      base: 'proyectos/retrato',
      alt: (l: 'es' | 'en') => dict[l].proyectos.items[0].porQue.retratoAlt,
    },
  ] as const

  it.each(CASOS)('$base: se publican sus derivados', ({ base }) => {
    for (const ancho of [480, 893]) expect(mediaSize(join(BUILD, `${base}-${ancho}.webp`))).toBeGreaterThan(10_000)
  })

  it.each(CASOS.flatMap((c) => LANGS.map((lang) => ({ ...c, lang }))))(
    '$pagina · $lang: la foto va en el HTML con su texto y sin nada superpuesto',
    ({ pagina, base, alt, lang }) => {
      const doc = read(pathFor(pagina, lang))
      const foto = doc.querySelector(`main img[src="/${base}-893.webp"]`)
      expect(foto?.getAttribute('alt')).toBe(alt(lang))
      expect(foto?.parentElement?.children).toHaveLength(1)
    },
  )
})

describe.each(LANGS)('Proyectos: resguardos, cabildos y mapa (%s)', (lang) => {
  const html = readFileSync(fileFor(pathFor('proyectos', lang)), 'utf8')
  const doc = read(pathFor('proyectos', lang))
  const svg = html.match(/<svg[^>]*aria-labelledby="mapa-putumayo-titulo"[\s\S]*?<\/svg>/)?.[0] ?? ''
  const m = dict[lang].proyectos.items[0].resguardos.mapa

  it('el SVG completo del mapa va en el HTML y pesa menos de 26 000 bytes', () => {
    expect(svg).toContain(`<title id="mapa-putumayo-titulo">${m.titulo}</title>`)
    expect(Buffer.byteLength(svg)).toBeLessThan(26_000)
    const formas = [...doc.querySelectorAll('main [data-municipio]')].map((e) => e.getAttribute('data-municipio'))
    expect(formas.sort()).toEqual(Object.keys(MUNICIPIOS).sort())
  })

  it('sin JavaScript: los cuatro paneles visibles, con todos sus resguardos y cabildos', () => {
    for (const p of PRESENCIA['lengua-siona']!) {
      const panel = doc.getElementById(`municipio-${p.municipio}-panel`)!
      expect(panel.hasAttribute('hidden')).toBe(false)
      expect([...panel.querySelectorAll('li')].map((li) => li.textContent)).toEqual([...p.resguardos, ...p.cabildos])
    }
  })

  it('leyenda y crédito con sus enlaces; sin «Mapa de referencia» ni resguardos anteriores', () => {
    const figura = doc.querySelector('main figure:has([data-credito])')!
    for (const t of Object.values(m.leyenda)) expect(figura.textContent).toContain(t)
    expect([...figura.querySelectorAll('[data-credito] a')].map((e) => e.getAttribute('href'))).toEqual([
      'https://www.dane.gov.co',
      'https://creativecommons.org/licenses/by/4.0/',
      'https://www.openstreetmap.org/copyright',
    ])
    const texto = doc.querySelector('main')!.textContent
    expect(texto).not.toMatch(/Mapa de referencia|Reference map|Santa Cruz de Piñuña|El Hacha/i)
  })
})

describe('build/client', () => {
  it('existe el build (ejecuta pnpm run build antes)', () => {
    expect(existsSync(BUILD)).toBe(true)
  })

  it('genera una página por ruta e idioma y nunca /es', () => {
    for (const { key, lang } of pages) expect(existsSync(fileFor(pathFor(key, lang))), `${key} ${lang}`).toBe(true)
    expect(existsSync(join(BUILD, 'es'))).toBe(false)
  })

  describe.each(pages)('$key · $lang', ({ key, lang }) => {
    const urlPath = pathFor(key, lang)
    const c = dict[lang]
    const doc = read(urlPath)
    const attr = (selector: string, name: string) => doc.querySelector(selector)?.getAttribute(name)

    it('<html lang> correcto', () => {
      expect(doc.documentElement.getAttribute('lang')).toBe(lang)
    })

    it('título y descripción del idioma (descripción ≤ 160 caracteres)', () => {
      expect(doc.title).toBe(c.meta.pages[key].title)
      const description = attr('meta[name="description"]', 'content') ?? ''
      expect(description).toBe(c.meta.pages[key].description)
      expect(description.length).toBeGreaterThan(0)
      expect(description.length).toBeLessThanOrEqual(160)
    })

    it('un solo h1, el de la página', () => {
      expect(doc.querySelectorAll('h1')).toHaveLength(1)
      expect(doc.querySelector('h1')?.textContent).toContain(h1Of(key, lang))
    })

    it('canonical y hreflang usan exactamente la URL que se sirve', () => {
      expect(attr('link[rel="canonical"]', 'href')).toBe(urlPath)
      for (const l of LANGS) expect(attr(`link[rel="alternate"][hreflang="${l}"]`, 'href')).toBe(pathFor(key, l))
      expect(attr('link[rel="alternate"][hreflang="x-default"]', 'href')).toBe(pathFor(key, 'es'))
      expect(attr('meta[property="og:locale"]', 'content')).toBe(c.meta.ogLocale)
    })

    it('el pie no lleva datos de demostración ni marcadores pendientes', () => {
      const pie = doc.querySelector('footer')?.outerHTML ?? ''
      expect(pie).not.toBe('')
      // Los de content/contacto.demo*.ts (FOOTER_DEMO, solo local).
      expect(pie).not.toMatch(/example\.org|000 000 0000|57000000|PENDIENTE|PENDING/i)
    })

    it('una sola <main id="contenido"> (destino del salto de contenido) y un pie con la navegación', () => {
      expect(doc.querySelectorAll('main')).toHaveLength(1)
      expect(doc.querySelector('main')?.getAttribute('id')).toBe('contenido')
      const footerLinks = [...doc.querySelectorAll('footer nav a')].map((a) => a.getAttribute('href'))
      for (const k of NAV_KEYS) {
        expect(footerLinks).toContain(pathFor(k, lang))
      }
    })

    it('el contenido no sale inert ni aria-hidden (usable sin JavaScript)', () => {
      expect(doc.querySelector('main')?.closest('[inert], [aria-hidden="true"]')).toBeNull()
    })

    it('el overlay del intro viene en el HTML y el script de arranque está en <head>', () => {
      expect(doc.querySelector('.intro-root')).not.toBeNull()
      const inline = [...doc.head.querySelectorAll('script:not([src]):not([type])')].map((s) => s.textContent ?? '')
      const intro = inline.findIndex((s) => s.includes('data-intro'))
      expect(intro).toBeGreaterThanOrEqual(0)
      // El del panel de accesibilidad va antes: el del intro lee data-a11y-pausa.
      const a11y = inline.findIndex((s) => s.includes('ecoyai-a11y'))
      expect(a11y).toBeGreaterThanOrEqual(0)
      expect(a11y).toBeLessThan(intro)
    })

    it('no precarga las diapositivas diferidas del carrusel', () => {
      const sliderPreloads = [...doc.head.querySelectorAll('link[rel="preload"][as="image"]')].filter((l) =>
        l.getAttribute('href')?.includes('/slider/'),
      )
      expect(sliderPreloads.length).toBeLessThanOrEqual(1)
      expect(doc.head.querySelectorAll('link[rel="preload"][as="image"]').length).toBeLessThanOrEqual(6)
    })
  })

  // El pie prerenderizado, en cada página y en las dos 404: el paisaje viene ya en el HTML (alto reservado, sin saltos).
  describe('pie en el HTML estático', () => {
    const archivos = [
      ...pages.map(({ key, lang }) => fileFor(pathFor(key, lang))),
      join(BUILD, '404.html'),
      join(BUILD, 'en/404.html'),
    ]

    it.each(archivos)('%s: un solo pie, con el paisaje decorativo de menos de 15 KB', (file) => {
      const doc = parse(file)
      expect(doc.querySelectorAll('footer')).toHaveLength(1)
      expect(doc.querySelector('footer')?.closest('main, [inert], [aria-hidden="true"]')).toBeNull()
      const paisaje = doc.querySelector('footer')!.firstElementChild!
      expect(paisaje.getAttribute('aria-hidden')).toBe('true')
      expect(paisaje.getAttribute('class')).toContain('h-[120px]')
      expect(paisaje.querySelectorAll('pattern')).toHaveLength(3)
      expect(paisaje.querySelector('a, button, title, [tabindex]')).toBeNull()
      // Lo que ocupa de verdad en el archivo: desde su etiqueta hasta la rejilla del pie.
      const html = readFileSync(file, 'utf8')
      const inicio = html.indexOf('>', html.indexOf('<footer')) + 1
      const fin = html.indexOf('<div class="mx-auto grid', inicio)
      expect(fin).toBeGreaterThan(inicio)
      expect(Buffer.byteLength(html.slice(inicio, fin))).toBeLessThan(15 * 1024)
    })
  })

  // La franja de asociados (ASOCIADOS_DEMO=1 es solo local): justo antes del pie, con exactamente los datos reales.
  describe('franja de asociados en el HTML estático', () => {
    const archivos = [
      ...pages.map(({ key, lang }) => fileFor(pathFor(key, lang))),
      join(BUILD, '404.html'),
      join(BUILD, 'en/404.html'),
    ]

    it.each(archivos)('%s: los asociados publicados, fuera de <main> y sin datos de demostración', (file) => {
      const doc = parse(file)
      const franja = doc.querySelector('footer')?.previousElementSibling
      if (ASOCIADOS.length === 0) {
        expect(franja?.tagName).toBe('MAIN')
        return
      }
      expect(franja?.tagName).toBe('SECTION')
      expect(franja!.closest('main, [inert], [aria-hidden="true"]')).toBeNull()
      expect(franja!.querySelector('h2')).not.toBeNull()
      const enlaces = [...franja!.querySelectorAll('a')]
      expect(enlaces.map((a) => a.getAttribute('href'))).toEqual(ASOCIADOS.map((a) => a.url))
      for (const a of enlaces) {
        expect(a.getAttribute('target')).toBe('_blank')
        expect(a.getAttribute('rel')).toBe('noopener noreferrer')
      }
      expect(franja!.outerHTML).not.toMatch(/example\.org|\[(EJEMPLO|EXAMPLE)\]/)
      // Con menos de 5 no hay carrusel; con 5 o más, sus controles solo existen tras hidratar.
      expect(franja!.querySelector('button')).toBeNull()
    })
  })

  describe.each(LANGS)('404 · %s', (lang) => {
    // 404.html y en/404.html (la regla de Netlify /en/* → en/404.html las sirve con estado 404).
    const file = join(BUILD, lang === 'es' ? '404.html' : 'en/404.html')
    const doc = existsSync(file) ? parse(file) : null
    const c = dict[lang]

    it('existe como archivo 404.html y no como carpeta (la URL /404/ no debe responder 200)', () => {
      expect(existsSync(file)).toBe(true)
      expect(existsSync(join(BUILD, NOT_FOUND[lang], 'index.html'))).toBe(false)
    })

    it('tiene idioma, título, h1 y noindex; sin canonical ni hreflang', () => {
      expect(doc?.documentElement.getAttribute('lang')).toBe(lang)
      expect(doc?.title).toBe(c.meta.notFound.title)
      expect(doc?.querySelectorAll('h1')).toHaveLength(1)
      expect(doc?.querySelector('h1')?.textContent).toBe(c.common.notFound.title)
      expect(doc?.querySelector('meta[name="robots"]')?.getAttribute('content')).toContain('noindex')
      expect(doc?.querySelector('link[rel="canonical"]')).toBeNull()
      expect(doc?.querySelector('link[hreflang]')).toBeNull()
    })

    it('su contenido enlaza solo a la portada y a la versión en el otro idioma; las páginas van en el pie', () => {
      const hrefs = [...(doc?.querySelectorAll('main a') ?? [])].map((a) => a.getAttribute('href'))
      const other = lang === 'es' ? 'en' : 'es'
      // El enlace al otro idioma lleva a su portada, no a su 404.
      expect(hrefs).toEqual([pathFor('home', lang), pathFor('home', other)])
      expect(doc?.querySelector('main nav')).toBeNull()
      const footer = [...(doc?.querySelectorAll('footer nav a') ?? [])].map((a) => a.getAttribute('href'))
      expect(footer).toEqual(NAV_KEYS.map((key) => pathFor(key, lang)))
    })
  })

  describe.each(LANGS)('Nosotros · %s', (lang) => {
    const doc = read(pathFor('nosotros', lang))
    const n = dict[lang].nosotros

    it('tiene las cuatro anclas de la barra interna, con los mismos ids en los dos idiomas', () => {
      const nav = doc.querySelector(`nav[aria-label="${n.navAria}"]`)
      const ids = [...(nav?.querySelectorAll('a') ?? [])].map((a) => a.getAttribute('href')?.slice(1))
      expect(ids).toEqual(['historia', 'mision', 'valores', 'equipo'])
      for (const id of ids) expect(doc.getElementById(id ?? ''), id).not.toBeNull()
      expect(nav?.querySelector('[aria-current]')).toBeNull()
    })

    it('encabezados sin saltos: un h1, h2 por sección y h3/h4 debajo', () => {
      const levels = [...doc.querySelectorAll('main h1, main h2, main h3, main h4')].map((h) => Number(h.tagName[1]))
      expect(levels.filter((l) => l === 1)).toHaveLength(1)
      expect(levels[0]).toBe(1)
      levels.forEach((l, i) => i > 0 && expect(l - (levels[i - 1] ?? 0)).toBeLessThanOrEqual(1))
      expect(levels.filter((l) => l === 2)).toHaveLength(4) // 4 secciones
    })

    it('la foto del hero se precarga una sola vez con los mismos srcset y sizes que el <img>', () => {
      const img = doc.querySelector('main img')
      const preloads = [...doc.querySelectorAll('link[rel="preload"][as="image"]')].filter((l) =>
        l.getAttribute('imagesrcset')?.includes('hero-selva'),
      )
      expect(preloads).toHaveLength(1)
      expect(preloads[0]?.getAttribute('imagesrcset')).toBe(img?.getAttribute('srcset'))
      expect(preloads[0]?.getAttribute('imagesizes')).toBe(img?.getAttribute('sizes'))
      expect(img?.getAttribute('fetchpriority')).toBe('high')
      expect(img?.hasAttribute('loading')).toBe(false)
      expect(img?.getAttribute('alt')).toBe('')
    })

    it('las demás imágenes son diferidas y llevan alt (vacío solo las decorativas); sin corchetes ni PDF falsos', () => {
      const rest = [...doc.querySelectorAll('main img')].slice(1)
      expect(rest.length).toBeGreaterThan(0)
      for (const img of rest) {
        expect(img.getAttribute('loading')).toBe('lazy')
        // Los retratos de la junta son decorativos: el nombre va justo al lado.
        if (img.closest('[aria-hidden]')) expect(img.getAttribute('alt')).toBe('')
        else expect(img.getAttribute('alt')?.length).toBeGreaterThan(0)
      }
      const text = doc.querySelector('main')?.textContent ?? ''
      expect(text).not.toMatch(/\[[^\]]+\]/)
      expect(text).not.toContain('PDF')
    })

    it('la cita del propósito es <figure><blockquote> con <figcaption>', () => {
      const fig = [...doc.querySelectorAll('figure')].find((f) => f.querySelector('blockquote'))
      expect(fig?.querySelector('blockquote')?.textContent).toBe(n.mision.purpose.quote)
      expect(fig?.querySelector('figcaption')?.textContent).toBe(n.mision.purpose.cite)
    })

    it('no queda rastro del marco legal ni de /transparencia/', () => {
      expect(doc.body.textContent).not.toMatch(/marco legal|legal framework/i)
      expect([...doc.querySelectorAll('a')].some((a) => /transparen/.test(a.getAttribute('href') ?? ''))).toBe(false)
    })
  })

  it('robots.txt y la meta robots siguen el mismo interruptor', () => {
    const robotsTxt = existsSync(join(BUILD, 'robots.txt')) ? readFileSync(join(BUILD, 'robots.txt'), 'utf8') : ''
    const blocked = robotsTxt.includes('Disallow: /')
    for (const { key, lang } of pages) {
      const hasNoindex = read(pathFor(key, lang)).querySelector('meta[name="robots"]') !== null
      // Las páginas de NOINDEX_ROUTES (agradecimiento, privacidad provisional) siempre llevan noindex.
      expect(hasNoindex).toBe(blocked || NOINDEX_ROUTES.includes(key))
    }
  })

  describe.each(LANGS)('agradecimiento y privacidad · %s', (lang) => {
    it('la página de agradecimiento existe, lleva noindex y no está en el menú ni en el pie', () => {
      const doc = read(pathFor('gracias', lang))
      expect(doc.querySelector('meta[name="robots"]')?.getAttribute('content')).toContain('noindex')
      expect(doc.querySelector('h1')?.textContent).toBe(dict[lang].salud.solicitar.gracias.title)
      const home = read(pathFor('home', lang))
      const hrefs = [...home.querySelectorAll('footer a, nav a')].map((a) => a.getAttribute('href'))
      expect(hrefs).not.toContain(pathFor('gracias', lang))
      // Con PRIVACIDAD_EN_PIE apagado (política provisional), ni el menú ni el pie pueden enlazarla.
      expect(hrefs.includes(pathFor('privacidad', lang))).toBe(PRIVACIDAD_EN_PIE)
    })

    it('la política de privacidad provisional existe y lleva noindex', () => {
      const doc = read(pathFor('privacidad', lang))
      expect(doc.querySelector('meta[name="robots"]')?.getAttribute('content')).toContain('noindex')
      expect(doc.querySelector('h1')?.textContent).toBe(dict[lang].common.privacy.title)
    })
  })
})

// Salud y medicina tradicional: el HTML estático debe verse completo sin JavaScript y, con el interruptor de formularios
// encendido (VITE_FORMS_ENABLED=true al construir; así lo hacen CI y las previsualizaciones), llevar el formulario de Netlify.
const FORMS_ON = process.env.VITE_FORMS_ENABLED === 'true'

describe.each(LANGS)('Salud · %s', (lang) => {
  const doc = read(pathFor('salud', lang))
  const s = dict[lang].salud
  const html = readFileSync(fileFor(pathFor('salud', lang)), 'utf8')

  it('título, descripción (el subtítulo del hero) y un solo h1', () => {
    expect(doc.title).toBe(dict[lang].meta.pages.salud.title)
    expect(doc.querySelector('meta[name="description"]')?.getAttribute('content')).toBe(s.hero.subtitle)
    expect(doc.querySelectorAll('h1')).toHaveLength(1)
    expect(doc.querySelector('h1')?.textContent).toBe(s.hero.title)
  })

  it('encabezados sin saltos: h1, h2 por sección (llamado, encuentros, cuidado, protocolo, solicitar) y h3 debajo', () => {
    const levels = [...doc.querySelectorAll('main h1, main h2, main h3, main h4')].map((h) => Number(h.tagName[1]))
    expect(levels[0]).toBe(1)
    levels.forEach((l, i) => i > 0 && expect(l - (levels[i - 1] ?? 0)).toBeLessThanOrEqual(1))
    expect(levels.filter((l) => l === 2)).toHaveLength(5)
    expect(levels.filter((l) => l === 3)).toHaveLength(7) // 4 prácticas + 3 tarjetas
  })

  it('sin JavaScript todas las prácticas y el protocolo salen abiertos con su texto', () => {
    for (const item of s.encuentros.items) expect(doc.body.textContent).toContain(item.text)
    for (const point of s.protocolo.points) expect(doc.body.textContent).toContain(point)
    const buttons = [...doc.querySelectorAll('main button[aria-controls]')]
    expect(buttons).toHaveLength(5)
    for (const b of buttons) {
      expect(b.getAttribute('aria-expanded')).toBe('true')
      expect(doc.getElementById(b.getAttribute('aria-controls') ?? '')?.hasAttribute('hidden')).toBe(false)
    }
  })

  it('el justificado solo está en los dos párrafos de El llamado y no hay textos entre corchetes', () => {
    expect(doc.querySelectorAll('.justificado')).toHaveLength(2)
    expect(doc.querySelector('main')?.textContent).not.toMatch(/\[[^\]]+\]/)
  })

  if (FORMS_ON) {
    it('el formulario está prerenderizado para Netlify: data-netlify, form-name, honeypot y action a /gracias/', () => {
      const form = doc.querySelector('form[data-netlify="true"]')
      expect(form).not.toBeNull()
      expect(form?.getAttribute('name')).toBe('solicitud-encuentros')
      expect(form?.getAttribute('method')?.toUpperCase()).toBe('POST')
      expect(form?.getAttribute('action')).toBe(pathFor('gracias', lang))
      expect(form?.getAttribute('netlify-honeypot')).toBe('bot-field')
      expect(form?.querySelector('input[name="form-name"]')?.getAttribute('value')).toBe('solicitud-encuentros')
      expect(form?.querySelector('input[name="idioma"]')?.getAttribute('value')).toBe(lang)
      for (const n of ['nombre', 'pais', 'contacto', 'motivacion', 'datos', 'bot-field'])
        expect(form?.querySelector(`[name="${n}"]`), n).not.toBeNull()
      expect(form?.querySelector('input[name="datos"]')?.hasAttribute('checked')).toBe(false)
      expect(doc.querySelectorAll('form')).toHaveLength(1)
    })
  } else {
    it('con el formulario apagado no hay <form> ni data-netlify, y la sección lleva un botón a Contacto', () => {
      expect(html).not.toContain('data-netlify')
      expect(doc.querySelector('form')).toBeNull()
      const hrefs = [...doc.querySelectorAll('main a')].map((a) => a.getAttribute('href'))
      expect(hrefs).toContain(pathFor('contacto', lang))
    })
  }
})

describe('Nosotros: retratos de la junta', () => {
  it('los derivados que pide cada retrato se publican', () => {
    for (const retrato of Object.values(RETRATOS)) {
      if (!retrato?.available) continue
      for (const ancho of retrato.widths) {
        expect(mediaSize(join(BUILD, `${retrato.base}-${ancho}.webp`)), `${retrato.base}-${ancho}`).toBeGreaterThan(
          1_000,
        )
      }
    }
  })

  it.each(LANGS)('el HTML trae las tres fotos, decorativas, sobre sus iniciales (%s)', (lang) => {
    const cajas = [...read(pathFor('nosotros', lang)).querySelectorAll('#equipo ul > li > [aria-hidden]')]
    expect(cajas.map((c) => c.textContent)).toEqual(dict[lang].nosotros.equipo.junta.members.map((m) => m.initials))
    for (const caja of cajas) expect(caja.querySelector('img')?.getAttribute('alt')).toBe('')
  })
})

describe.each(LANGS)('Proyectos: fichas de «Nuestro compromiso» (%s)', (lang) => {
  const html = readFileSync(fileFor(pathFor('proyectos', lang)), 'utf8')
  const doc = read(pathFor('proyectos', lang))
  const refs = dict[lang].proyectos.items[0].compromiso.refs

  it('sin JavaScript: cada tarjeta es un enlace directo a su PDF; ni diálogo ni audio en el HTML', () => {
    const tarjetas = [...doc.querySelectorAll('main li[data-ficha] > a')]
    expect(tarjetas.map((a) => a.getAttribute('href'))).toEqual(refs.map((r) => r.ficha.pdf.href))
    expect(doc.querySelector('main li[data-ficha] button, main dialog, main audio')).toBeNull()
    expect(html).not.toContain(`<audio`)
  })

  it('los audios de este idioma se publican', () => {
    for (const r of refs) {
      expect(r.ficha.audio.endsWith(`-${lang}.mp3`), r.id).toBe(true)
      expect(mediaSize(join(BUILD, r.ficha.audio)), r.id).toBeGreaterThan(100_000)
    }
  })
})

it('Proyectos: los ocho audios juntos pesan menos de 4 000 000 bytes', () => {
  const rutas = LANGS.flatMap((lang) => dict[lang].proyectos.items[0].compromiso.refs.map((r) => r.ficha.audio))
  expect(new Set(rutas).size).toBe(8)
  expect(rutas.reduce((suma, ruta) => suma + mediaSize(join(BUILD, ruta)), 0)).toBeLessThan(4_000_000)
})

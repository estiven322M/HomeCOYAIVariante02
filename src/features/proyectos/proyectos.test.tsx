import { act, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { renderToString } from 'react-dom/server'
import { MemoryRouter } from 'react-router'
import { describe, expect, it, vi } from 'vitest'
import { renderAt } from '@test/render'
import { dict } from '@/content'
import { NBSP, type Proyecto } from '@/content/es/proyectos'
import { MUNICIPIOS } from '@/content/territorio'
import { LangFromUrl } from '@/shared/i18n'
import { pathFor } from '@/shared/i18n/routes'
import { Proyectos } from './components/Proyectos'
import { ESPERA_CURSOR } from './usePunteroMapa'

const langs = [
  ['es', '/proyectos/'],
  ['en', '/en/projects/'],
] as const

/** La página tal como la monta ProyectosPage: el primer proyecto del idioma. */
const Pagina = ({ lang }: { lang: 'es' | 'en' }) => <Proyectos project={dict[lang].proyectos.items[0]} />

/** El espacio de no separación (que evita partir «Zio Bain») cuenta como espacio al comparar textos. */
const plain = (s: string) => s.split(NBSP).join(' ')

describe('feature proyectos', () => {
  it.each(langs)('un solo h1 con el título del proyecto, sin corchetes (%s)', (lang, path) => {
    const { container } = renderAt(<Pagina lang={lang} />, path)
    const h1 = screen.getAllByRole('heading', { level: 1 })
    expect(h1).toHaveLength(1)
    expect(plain(h1[0]?.textContent ?? '')).toBe(plain(dict[lang].proyectos.items[0].hero.title))
    expect(container.textContent).not.toMatch(/\[[^\]]+\]/)
  })

  it.each(langs)(
    '«Zio Bain» del título no se parte (espacio de no separación) pero el <title> SEO es texto plano (%s)',
    (lang) => {
      const p = dict[lang].proyectos.items[0]
      expect(p.hero.title).toContain(`Zio${NBSP}Bain`)
      expect(p.meta.title).not.toContain(NBSP)
      expect(p.meta.description).not.toContain(NBSP)
    },
  )

  it.each(langs)('los encabezados no saltan niveles (%s)', (lang, path) => {
    renderAt(<Pagina lang={lang} />, path)
    const levels = screen.getAllByRole('heading').map((h) => Number(h.tagName[1]))
    levels.forEach((l, i) => {
      if (i > 0) expect(l - (levels[i - 1] ?? 1)).toBeLessThanOrEqual(1)
    })
  })

  it.each(langs)('justificados solo los párrafos de «por qué» y la entradilla del compromiso (%s)', (lang, path) => {
    const { container } = renderAt(<Pagina lang={lang} />, path)
    const p = dict[lang].proyectos.items[0]
    const justified = [...container.querySelectorAll('p.justificado')].map((x) => x.textContent)
    expect(justified).toEqual([...p.porQue.paragraphs, p.compromiso.intro])
    expect(container.querySelector('dl')?.closest('.justificado')).toBeNull()
  })

  it.each(langs)('ficha de la lengua como lista de definiciones (%s)', (lang, path) => {
    renderAt(<Pagina lang={lang} />, path)
    const f = dict[lang].proyectos.items[0].porQue.ficha
    const ficha = screen.getByRole('region', { name: f.title })
    for (const row of f.rows) {
      expect(within(ficha).getByText(row.label)).toBeInTheDocument()
      expect(within(ficha).getByText(row.value)).toBeInTheDocument()
    }
  })

  it.each(langs)('tres tarjetas con h3 e iconos decorativos (%s)', (lang, path) => {
    const { container } = renderAt(<Pagina lang={lang} />, path)
    const frentes = dict[lang].proyectos.items[0].iniciativa.frentes
    for (const f of frentes) expect(screen.getByRole('heading', { level: 3, name: f.title })).toBeInTheDocument()
    const icons = container.querySelectorAll('ol svg')
    expect(icons).toHaveLength(3)
    for (const svg of icons) expect(svg).toHaveAttribute('aria-hidden', 'true')
  })

  it.each(langs)(
    'solo hay foto en «por qué», entera y sin nada superpuesto; lo demás son marcadores sin texto (%s)',
    (lang, path) => {
      const { container } = renderAt(<Pagina lang={lang} />, path)
      const fotos = [...container.querySelectorAll('img')]
      expect(fotos).toHaveLength(1)
      expect(fotos[0]).toHaveAttribute('alt', dict[lang].proyectos.items[0].porQue.retratoAlt)
      expect(fotos[0]).toHaveAttribute('src', '/proyectos/retrato-893.webp')
      expect(fotos[0]).toHaveAttribute('height', '1600')
      expect(fotos[0]!.parentElement!.children).toHaveLength(1)
    },
  )

  it.each(langs)('la línea de estado está oculta por defecto y sale si el contenido lo activa (%s)', (lang, path) => {
    const base = dict[lang].proyectos.items[0]
    expect(base.hero.estado.visible).toBe(false)
    const hidden = renderAt(<Proyectos project={base} />, path)
    expect(hidden.container.textContent).not.toContain(base.hero.estado.label)
    hidden.unmount()

    const shown: Proyecto = { ...base, hero: { ...base.hero, estado: { ...base.hero.estado, visible: true } } }
    const { container } = renderAt(<Proyectos project={shown} />, path)
    expect(container.textContent).toContain(base.hero.estado.label)
    for (const item of base.hero.estado.items) expect(container.textContent).toContain(item.value)
  })
})

describe('resguardos y cabildos: lista por municipio', () => {
  // Nombres escritos aquí a propósito: fijan la grafía (ë y ’) y el orden aprobados.
  const ESPERADO = [
    ['Puerto Asís', ['Suiya', 'Gonzaya (Buenavista)', 'Yocorob\u00eb', 'Po Piyuya'], ['Sitara', 'Nuevo Amanecer']],
    ['Puerto Leguízamo', ['To\u2019ntoya', 'Zu\u2019uña', 'Gonza Cunti'], ['Gaoya']],
    ['Orito', [], ['T\u00ebnt\u00ebya']],
    ['Mocoa', [], ['Jai Ziaya Bain']],
  ] as const
  const CONTEOS = ['4 resguardos · 2 cabildos', '3 resguardos · 1 cabildo', '1 cabildo', '1 cabildo']
  const botones = () => ESPERADO.map(([m]) => screen.getByRole('button', { name: new RegExp(`^${m}`) }))

  it.each(langs)('cuatro municipios en orden, con sus conteos y todos cerrados (%s)', (lang, path) => {
    renderAt(<Pagina lang={lang} />, path)
    const d = dict[lang].proyectos.items[0].resguardos
    expect(screen.getByRole('heading', { level: 2, name: d.title })).toBeInTheDocument()
    botones().forEach((b, i) => {
      expect(b).toHaveAttribute('aria-expanded', 'false')
      expect(b).toHaveTextContent(`${ESPERADO[i]![0]}${CONTEOS[i]}`)
    })
    expect(botones().map((b) => b.id)).toEqual(
      [...document.querySelectorAll('button[id^="municipio-"]')].map((b) => b.id),
    )
  })

  it.each(langs)(
    'al abrir salen sus grupos (solo los que existen) y solo queda uno abierto (%s)',
    async (lang, path) => {
      const user = userEvent.setup()
      renderAt(<Pagina lang={lang} />, path)
      const { grupos } = dict[lang].proyectos.items[0].resguardos
      for (const [i, [municipio, resguardos, cabildos]] of ESPERADO.entries()) {
        const boton = botones()[i]!
        boton.focus()
        await user.keyboard('{Enter}')
        expect(botones().map((b) => b.getAttribute('aria-expanded'))).toEqual(ESPERADO.map((_, j) => String(i === j)))
        const panel = screen.getByRole('region', { name: new RegExp(`^${municipio}`) })
        const titulos = within(panel).getAllByRole('heading', { level: 4 })
        expect(titulos.map((h) => h.textContent)).toEqual(
          resguardos.length ? [grupos.resguardos, grupos.cabildos] : [grupos.cabildos],
        )
        expect(
          within(panel)
            .getAllByRole('listitem')
            .map((li) => li.textContent),
        ).toEqual([...resguardos, ...cabildos])
      }
      await user.keyboard(' ')
      expect(botones().map((b) => b.getAttribute('aria-expanded'))).toEqual(ESPERADO.map(() => 'false'))
    },
  )

  it('sin JavaScript (HTML del servidor) todos los paneles salen abiertos', () => {
    const html = renderToString(
      <MemoryRouter initialEntries={['/proyectos/']}>
        <LangFromUrl>
          <Pagina lang="es" />
        </LangFromUrl>
      </MemoryRouter>,
    )
    expect(html.match(/aria-controls="municipio-[a-z-]+-panel"/g)).toHaveLength(4)
    expect(html).not.toMatch(/id="municipio-[a-z-]+-panel"[^>]*hidden/)
    for (const [, resguardos, cabildos] of ESPERADO)
      for (const n of [...resguardos, ...cabildos]) expect(html).toContain(n)
  })

  it('la ficha de la lengua nombra los cuatro municipios y no quedan los resguardos anteriores', () => {
    for (const lang of ['es', 'en'] as const) {
      const p = dict[lang].proyectos.items[0]
      const fila = p.porQue.ficha.rows.find((r) => r.value.startsWith('Puerto'))!
      for (const [m] of ESPERADO) expect(fila.value).toContain(m)
    }
    const { container } = renderAt(<Pagina lang="es" />, '/proyectos/')
    for (const n of ['Santa Cruz de Piñuña Blanco', 'El Hacha']) expect(container.textContent).not.toContain(n)
  })
})

describe('resguardos y cabildos: mapa del Putumayo', () => {
  it.each(langs)('es una imagen con nombre y descripción, sin nada enfocable (%s)', (lang, path) => {
    renderAt(<Pagina lang={lang} />, path)
    const m = dict[lang].proyectos.items[0].resguardos.mapa
    const svg = screen.getByRole('img', { name: m.titulo })
    expect(svg).toHaveAccessibleDescription(m.desc)
    for (const n of ['Puerto Asís', 'Puerto Leguízamo', 'Orito', 'Mocoa']) expect(m.desc).toContain(n)
    expect(svg.querySelectorAll('a, button, [tabindex]')).toHaveLength(0)
    expect(svg.textContent).toContain(m.rio)
  })

  it.each(langs)(
    'los 13 municipios, con los 4 destacados en chagra; los 13 nombres y los 4 solos (%s)',
    (lang, path) => {
      const { container } = renderAt(<Pagina lang={lang} />, path)
      const formas = [...container.querySelectorAll('[data-municipio]')]
      expect(formas.map((f) => f.getAttribute('data-municipio')).sort()).toEqual(Object.keys(MUNICIPIOS).sort())
      expect(
        formas.filter((f) => f.classList.contains('fill-chagra')).map((f) => f.getAttribute('data-municipio')),
      ).toEqual(['mocoa', 'orito', 'puerto-asis', 'puerto-leguizamo'])
      const nombres = [...container.querySelectorAll('text[data-rotulo]')].map((t) => t.getAttribute('data-rotulo'))
      expect(nombres).toHaveLength(4 + 13 + 1) // disposición estrecha + amplia + río (el CSS muestra una de las dos)
    },
  )

  it.each(langs)('leyenda de dos colores y crédito con enlaces; sin «Mapa de referencia» (%s)', (lang, path) => {
    const { container } = renderAt(<Pagina lang={lang} />, path)
    const m = dict[lang].proyectos.items[0].resguardos.mapa
    for (const t of Object.values(m.leyenda)) expect(screen.getByText(t)).toBeInTheDocument()
    const credito = container.querySelector('[data-credito]')!
    expect(credito.textContent).toContain('Departamento Administrativo Nacional de Estadística - DANE: www.dane.gov.co')
    expect(credito.textContent).toContain(m.credito.adaptacion)
    expect([...credito.querySelectorAll('a')].map((a) => a.getAttribute('href'))).toEqual([
      'https://www.dane.gov.co',
      'https://creativecommons.org/licenses/by/4.0/',
      'https://www.openstreetmap.org/copyright',
    ])
    expect(container.textContent).not.toMatch(/Mapa de referencia|Reference map/i)
  })

  it('el municipio del panel abierto se destaca; al cerrar, ninguno', async () => {
    const user = userEvent.setup()
    const { container } = renderAt(<Pagina lang="es" />, '/proyectos/')
    const oscuros = () =>
      [...container.querySelectorAll('[data-municipio].fill-chagra-oscura')].map((f) =>
        f.getAttribute('data-municipio'),
      )
    expect(oscuros()).toEqual([])
    const orito = screen.getByRole('button', { name: /^Orito/ })
    await user.click(orito)
    expect(oscuros()).toEqual(['orito'])
    expect(container.querySelector('use.stroke-ocre')).toHaveAttribute('href', '#mun-orito')
    await user.click(orito)
    expect(oscuros()).toEqual([])
    expect(container.querySelector('use.stroke-ocre')).toBeNull()
  })
})

describe('resguardos y cabildos: vinculación del mapa con la lista', () => {
  const montar = () => {
    const user = userEvent.setup()
    const { container } = renderAt(<Pagina lang="es" />, '/proyectos/')
    const forma = (id: string) => container.querySelector(`[data-municipio="${id}"]`)!
    const abiertos = () =>
      [...container.querySelectorAll('button[id^="municipio-"][aria-expanded="true"]')].map((b) =>
        b.id.replace(/^municipio-|-btn$/g, ''),
      )
    return { user, container, forma, abiertos }
  }
  const pausa = (ms: number) => act(() => new Promise((r) => setTimeout(r, ms)))

  it('pasar el ratón abre tras una breve espera; cruzar sin detenerse no abre; salir no cierra', async () => {
    const { user, forma, abiertos } = montar()
    await user.hover(forma('orito'))
    await user.unhover(forma('orito'))
    await pausa(ESPERA_CURSOR + 60)
    expect(abiertos()).toEqual([])
    await user.hover(forma('orito'))
    expect(abiertos()).toEqual([])
    await pausa(ESPERA_CURSOR + 60)
    expect(abiertos()).toEqual(['orito'])
    await user.unhover(forma('orito'))
    await pausa(ESPERA_CURSOR + 60)
    expect(abiertos()).toEqual(['orito'])
  })

  it('el clic en la forma o en el nombre abre uno solo, desplaza lo mínimo y no cierra al repetirlo', async () => {
    const desplazar = vi.fn()
    Element.prototype.scrollIntoView = desplazar
    const { user, container, forma, abiertos } = montar()
    await user.click(forma('mocoa'))
    expect(abiertos()).toEqual(['mocoa'])
    await user.click(forma('mocoa'))
    expect(abiertos()).toEqual(['mocoa'])
    await user.click(container.querySelector('text[data-rotulo="puerto-asis"] tspan')!)
    expect(abiertos()).toEqual(['puerto-asis'])
    expect(desplazar).toHaveBeenLastCalledWith(expect.objectContaining({ block: 'nearest' }))
    expect(desplazar.mock.contexts.at(-1)).toBe(container.querySelector('#municipio-puerto-asis-btn')!.closest('li'))
    Reflect.deleteProperty(Element.prototype, 'scrollIntoView')
  })

  it('el toque abre sin esperar y los otros nueve municipios no hacen nada', async () => {
    const { user, forma, abiertos } = montar()
    await user.pointer({ keys: '[TouchA]', target: forma('puerto-leguizamo') })
    expect(abiertos()).toEqual(['puerto-leguizamo'])
    await user.click(forma('puerto-guzman'))
    await pausa(ESPERA_CURSOR + 60)
    expect(abiertos()).toEqual(['puerto-leguizamo'])
  })
})

describe('compromiso y llamado a la acción', () => {
  it.each(langs)('cuatro referencias con iconos decorativos (%s)', (lang, path) => {
    const { container } = renderAt(<Pagina lang={lang} />, path)
    const refs = dict[lang].proyectos.items[0].compromiso.refs
    expect(refs).toHaveLength(4)
    const textos = [...container.querySelectorAll('ul li[data-ficha] .font-serif')].map((x) => x.textContent)
    for (const r of refs) expect(textos).toContain(r.title)
    // Los rangos de años («2022–2032») no se parten: van en un span con white-space: nowrap.
    const rangos = [...container.querySelectorAll('ul li .font-serif span.whitespace-nowrap')].map((x) => x.textContent)
    const conRango = refs.filter((r) => /\d{4}–\d{4}/.test(r.title))
    expect(conRango.length).toBeGreaterThan(0) // la prueba no puede pasar en vacío
    expect(rangos).toHaveLength(conRango.length)
    for (const r of rangos) expect(r).toMatch(/^\d{4}–\d{4}$/)
    const icons = container.querySelectorAll('li[data-ficha] svg')
    expect(icons).toHaveLength(4)
    for (const svg of icons) expect(svg).toHaveAttribute('aria-hidden', 'true')
  })

  it.each(langs)('el botón del llamado lleva a Donaciones / Alianzas en el idioma de la página (%s)', (lang, path) => {
    renderAt(<Pagina lang={lang} />, path)
    const cta = dict[lang].proyectos.items[0].cta
    const link = screen.getByRole('link', { name: new RegExp(cta.button) })
    expect(link).toHaveAttribute('href', pathFor('colaborar', lang))
    expect(screen.getByRole('heading', { level: 2, name: cta.title })).toBeInTheDocument()
  })
})

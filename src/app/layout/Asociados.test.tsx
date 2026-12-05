import { act, fireEvent, screen, waitFor, within } from '@testing-library/react'
import { renderToString } from 'react-dom/server'
import { MemoryRouter } from 'react-router'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { renderAt } from '@test/render'
import { dict } from '@/content'
import { ASOCIADOS, type Asociado } from '@/content/asociados'
import { LangFromUrl } from '@/shared/i18n'
import { LANGS, pathFor } from '@/shared/i18n/routes'
import { Asociados, MIN_CARRUSEL } from './Asociados'

// Datos ficticios: solo para las pruebas.
const lista = (n: number): Asociado[] =>
  Array.from({ length: n }, (_, i) => ({
    id: `a${i + 1}`,
    nombre: `Asociado ${i + 1}`,
    url: `https://example.org/${i + 1}`,
  }))

const franja = () => screen.getByRole('region')

describe.each(LANGS)('franja de asociados · %s', (lang) => {
  const a = dict[lang].common.asociados
  const nombre = (n: string) => `${n}: ${a.visit}, ${a.newTab}`

  it('sin asociados no existe', () => {
    const { container } = renderAt(<Asociados asociados={[]} />, pathFor('home', lang))
    expect(container).toBeEmptyDOMElement()
  })

  it('con los datos publicados: región con nombre, antetítulo en <p> y título <h2>', () => {
    renderAt(<Asociados />, pathFor('home', lang))
    expect(screen.getByRole('region', { name: a.title })).toBeInTheDocument()
    expect(
      within(franja())
        .getAllByRole('heading')
        .map((h) => `${h.tagName} ${h.textContent}`),
    ).toEqual([`H2 ${a.title}`])
    expect(franja()).toHaveTextContent(a.eyebrow)
    expect(within(franja()).getAllByRole('link')).toHaveLength(ASOCIADOS.length)
  })

  it('con 1 asociado: un solo enlace (logo y «Visitar sitio» juntos) a pestaña nueva, con su nombre accesible', () => {
    renderAt(<Asociados asociados={lista(1)} />, pathFor('home', lang))
    const enlaces = within(franja()).getAllByRole('link')
    expect(enlaces).toHaveLength(1)
    const enlace = screen.getByRole('link', { name: nombre('Asociado 1') })
    expect(enlace).toHaveAttribute('href', 'https://example.org/1')
    expect(enlace).toHaveAttribute('target', '_blank')
    expect(enlace).toHaveAttribute('rel', 'noopener noreferrer')
    expect(enlace).toHaveTextContent(a.visit)
    // El nombre sale del contenido (sin aria-label), así que contiene el texto visible (WCAG 2.5.3).
    expect(enlace).not.toHaveAttribute('aria-label')
    // No es una lista ni un carrusel.
    expect(within(franja()).queryByRole('list')).not.toBeInTheDocument()
    expect(within(franja()).queryByRole('button')).not.toBeInTheDocument()
  })

  it('sin logo muestra el nombre; con logo, la imagen con alt vacío en su lugar', () => {
    const [sin] = lista(1)
    const con: Asociado = { ...sin!, logo: { src: '/asociados/a1.svg', ancho: 200, alto: 60 } }
    const { unmount } = renderAt(<Asociados asociados={[sin!]} />, pathFor('home', lang))
    expect(within(franja()).getByText('Asociado 1')).not.toHaveClass('sr-only')
    expect(franja().querySelector('img')).toBeNull()
    unmount()

    renderAt(<Asociados asociados={[con]} />, pathFor('home', lang))
    const img = franja().querySelector('img')!
    expect(img).toHaveAttribute('src', '/asociados/a1.svg')
    expect(img).toHaveAttribute('alt', '')
    expect(img).toHaveAttribute('width', '200')
    expect(img).toHaveAttribute('height', '60')
    // El nombre sigue en el enlace, solo para lectores de pantalla.
    expect(within(franja()).getByRole('link')).toHaveAccessibleName(nombre('Asociado 1'))
    expect(within(franja()).getByText('Asociado 1')).toHaveClass('sr-only')
  })

  it.each([2, 4])('con %i asociados: fila estática en lista, un enlace por asociado y sin controles', (n) => {
    renderAt(<Asociados asociados={lista(n)} />, pathFor('home', lang))
    const items = within(within(franja()).getByRole('list')).getAllByRole('listitem')
    expect(items).toHaveLength(n)
    for (const [i, item] of items.entries()) {
      expect(within(item).getAllByRole('link')).toHaveLength(1)
      expect(within(item).getByRole('link')).toHaveAccessibleName(nombre(`Asociado ${i + 1}`))
    }
    expect(within(franja()).queryByRole('button')).not.toBeInTheDocument()
    expect(franja()).not.toHaveAttribute('aria-roledescription')
  })
})

/**
 * jsdom no maqueta: se simula una pista de `ANCHO` px con tarjetas cada `PASO` px (5 visibles, como desde lg) y un
 * desplazamiento que `scrollTo` mueve al instante y notifica con el evento «scroll».
 */
const PASO = 200
const ANCHO = 1000
const desplazado = new WeakMap<Element, number>()
const scrollTo = vi.fn(function (this: HTMLElement, opciones: ScrollToOptions) {
  desplazado.set(this, opciones.left ?? 0)
  this.dispatchEvent(new Event('scroll'))
})

function simularMaqueta() {
  const proto = HTMLElement.prototype
  const esLi = (el: HTMLElement) => el.tagName === 'LI'
  const esUl = (el: HTMLElement) => el.tagName === 'UL'
  vi.spyOn(proto, 'offsetLeft', 'get').mockImplementation(function (this: HTMLElement) {
    return esLi(this) ? [...this.parentElement!.children].indexOf(this) * PASO : 0
  })
  vi.spyOn(proto, 'clientWidth', 'get').mockImplementation(function (this: HTMLElement) {
    return esUl(this) ? ANCHO : 0
  })
  vi.spyOn(proto, 'scrollWidth', 'get').mockImplementation(function (this: HTMLElement) {
    return esUl(this) ? this.children.length * PASO : 0
  })
  vi.spyOn(proto, 'scrollLeft', 'get').mockImplementation(function (this: HTMLElement) {
    return desplazado.get(this) ?? 0
  })
  proto.scrollTo = scrollTo as unknown as typeof proto.scrollTo
}

describe.each(LANGS)('carrusel de asociados · %s', (lang) => {
  const a = dict[lang].common.asociados
  const grupo = (n: number, total: number) => a.group.replace('{n}', String(n)).replace('{total}', String(total))

  beforeEach(simularMaqueta)
  afterEach(() => {
    vi.restoreAllMocks()
    scrollTo.mockClear()
  })

  it(`desde ${MIN_CARRUSEL} asociados es un carrusel: lista con un enlace por asociado`, () => {
    renderAt(<Asociados asociados={lista(MIN_CARRUSEL + 1)} />, pathFor('home', lang))
    expect(franja()).toHaveAttribute('aria-roledescription', a.carousel)
    expect(franja()).toHaveAccessibleName(a.title)
    const items = within(within(franja()).getByRole('list')).getAllByRole('listitem')
    expect(items).toHaveLength(MIN_CARRUSEL + 1)
    for (const item of items) expect(within(item).getAllByRole('link')).toHaveLength(1)
  })

  it('el HTML prerenderizado no trae flechas ni puntos (sin JavaScript la pista se desplaza sola)', () => {
    const html = renderToString(
      <MemoryRouter initialEntries={[pathFor('home', lang)]}>
        <LangFromUrl>
          <Asociados asociados={lista(6)} />
        </LangFromUrl>
      </MemoryRouter>,
    )
    expect(html).toContain('aria-roledescription')
    expect(html).not.toContain('<button')
    expect(html.match(/<a /g)).toHaveLength(6)
  })

  it('con 6 asociados y 5 visibles: dos grupos, flechas con nombre y el primero activo', async () => {
    renderAt(<Asociados asociados={lista(6)} />, pathFor('home', lang))
    const anterior = await screen.findAllByRole('button', { name: a.prev })
    const siguiente = screen.getAllByRole('button', { name: a.next })
    // Una pareja para escritorio y otra para móvil; el CSS oculta la que no toca.
    expect(anterior).toHaveLength(2)
    for (const b of anterior) expect(b).toHaveAttribute('aria-disabled', 'true')
    for (const b of siguiente) expect(b).toHaveAttribute('aria-disabled', 'false')
    const [puntos] = screen.getAllByRole('group', { name: a.groups })
    const botones = within(puntos!).getAllByRole('button')
    expect(botones.map((b) => b.getAttribute('aria-label'))).toEqual([grupo(1, 2), grupo(2, 2)])
    expect(botones.map((b) => b.getAttribute('aria-current'))).toEqual(['true', null])
  })

  it('«siguientes» lleva al último grupo (alineado al final), con deslizamiento suave, y se desactiva', async () => {
    renderAt(<Asociados asociados={lista(6)} />, pathFor('home', lang))
    const [siguiente] = await screen.findAllByRole('button', { name: a.next })
    fireEvent.click(siguiente!)
    expect(scrollTo).toHaveBeenLastCalledWith({ left: 200, behavior: 'smooth' })
    await waitFor(() => expect(siguiente).toHaveAttribute('aria-disabled', 'true'))
    const [puntos] = screen.getAllByRole('group', { name: a.groups })
    expect(within(puntos!).getByRole('button', { name: grupo(2, 2) })).toHaveAttribute('aria-current', 'true')
    // En el extremo no hace nada (y no pierde el foco: no es `disabled`).
    scrollTo.mockClear()
    fireEvent.click(siguiente!)
    expect(scrollTo).not.toHaveBeenCalled()
    expect(siguiente).not.toBeDisabled()
  })

  it('los puntos llevan a su grupo; con «reducir movimiento» el salto es instantáneo', async () => {
    vi.spyOn(window, 'matchMedia').mockImplementation(
      (q) => ({ matches: q.includes('reduce'), media: q }) as MediaQueryList,
    )
    renderAt(<Asociados asociados={lista(11)} />, pathFor('home', lang))
    const [puntos] = await screen.findAllByRole('group', { name: a.groups })
    const botones = within(puntos!).getAllByRole('button')
    expect(botones).toHaveLength(3)
    fireEvent.click(botones[1]!)
    expect(scrollTo).toHaveBeenLastCalledWith({ left: 1000, behavior: 'auto' })
    fireEvent.click(botones[2]!)
    // El último grupo no pasa del final: 11 tarjetas × 200 − 1000 de ancho.
    expect(scrollTo).toHaveBeenLastCalledWith({ left: 1200, behavior: 'auto' })
  })

  it('al desplazarse con el dedo, la rueda o el tabulador, el punto activo sigue a la pista', async () => {
    renderAt(<Asociados asociados={lista(6)} />, pathFor('home', lang))
    const lista_ = within(franja()).getByRole('list')
    const [puntos] = await screen.findAllByRole('group', { name: a.groups })
    act(() => {
      desplazado.set(lista_, 200)
      lista_.dispatchEvent(new Event('scroll'))
    })
    await waitFor(() =>
      expect(within(puntos!).getByRole('button', { name: grupo(2, 2) })).toHaveAttribute('aria-current', 'true'),
    )
  })

  it('si todas caben (un solo grupo), no hay controles', async () => {
    renderAt(<Asociados asociados={lista(MIN_CARRUSEL)} />, pathFor('home', lang))
    await act(() => new Promise((r) => requestAnimationFrame(r)))
    expect(within(franja()).queryByRole('button')).not.toBeInTheDocument()
  })
})

import { screen, within } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { renderAt } from '@test/render'
import { dict } from '@/content'
import { ASOCIADOS, type Asociado } from '@/content/asociados'
import { LANGS, pathFor } from '@/shared/i18n/routes'
import { Asociados } from './Asociados'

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

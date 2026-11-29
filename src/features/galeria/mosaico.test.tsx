import { screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { renderToString } from 'react-dom/server'
import { MemoryRouter } from 'react-router'
import { describe, expect, it } from 'vitest'
import { renderAt } from '@test/render'
import { dict } from '@/content'
import { LangFromUrl } from '@/shared/i18n'
import { Fotos, TANDA } from './components/Fotos'
import { publicarFoto, type FotoPublicada } from './fotos'
import { repartir, TOLERANCIA } from './mosaico'

describe('repartir', () => {
  // Alturas variadas y fijas: horizontales, verticales y casi iguales.
  const alturas = Array.from({ length: 60 }, (_, i) => [260, 480, 270, 255, 330, 500, 262][i % 7]! + (i % 5))

  it('llena la primera fila de izquierda a derecha y sigue por la columna más corta', () => {
    const { posiciones } = repartir([300, 500, 200, 100, 100], 3, 32)
    expect(posiciones).toEqual([
      { columna: 0, y: 0 },
      { columna: 1, y: 0 },
      { columna: 2, y: 0 },
      { columna: 2, y: 232 },
      { columna: 0, y: 332 },
    ])
  })

  it('con alturas casi iguales gana la columna de la izquierda', () => {
    expect(repartir([300, 290, 100], 2, 20).posiciones[2]).toEqual({ columna: 0, y: 320 })
    expect(repartir([300, 200, 100], 2, 20).posiciones[2]).toEqual({ columna: 1, y: 220 })
  })

  it.each([2, 3])('el orden visual sigue al de la lista, de arriba abajo (%i columnas)', (columnas) => {
    const { posiciones } = repartir(alturas, columnas, 32)
    let masBaja = 0
    for (const { y } of posiciones) {
      expect(y).toBeGreaterThanOrEqual(masBaja - TOLERANCIA)
      masBaja = Math.max(masBaja, y)
    }
  })

  it.each([2, 3])('sin solapes, y el alto llega hasta la pieza más baja (%i columnas)', (columnas) => {
    const { posiciones, alto } = repartir(alturas, columnas, 32)
    for (let c = 0; c < columnas; c++) {
      let fondo = -32
      for (const [i, p] of posiciones.entries()) {
        if (p.columna !== c) continue
        expect(p.y).toBeGreaterThanOrEqual(fondo + 32)
        fondo = p.y + alturas[i]!
      }
    }
    expect(alto).toBe(Math.max(...posiciones.map((p, i) => p.y + alturas[i]!)))
  })

  it.each([2, 3])('añadir una tanda no mueve las anteriores (%i columnas)', (columnas) => {
    const antes = repartir(alturas.slice(0, TANDA), columnas, 32).posiciones
    expect(repartir(alturas, columnas, 32).posiciones.slice(0, TANDA)).toEqual(antes)
  })

  it('sin piezas no tiene altura', () => {
    expect(repartir([], 3, 32)).toEqual({ posiciones: [], alto: 0 })
  })
})

const muchas = (n: number): FotoPublicada[] =>
  Array.from({ length: n }, (_, i) =>
    publicarFoto(
      { id: `f${i}`, archivo: `f${i}`, tema: 'territorio', anio: 2025, ancho: 1280, alto: 960 },
      { alt: `Foto número ${i}` },
    ),
  )

const enlaces = () => [...document.querySelectorAll<HTMLAnchorElement>('[data-foto] a')]

describe.each([
  ['es', '/galeria/'],
  ['en', '/en/gallery/'],
] as const)('Galería · cuadrícula (%s)', (lang, path) => {
  const t = dict[lang].galeria

  it('el HTML prerenderizado trae todas las fotos, enlazadas a la grande, sin botón', () => {
    const html = renderToString(
      <MemoryRouter initialEntries={[path]}>
        <LangFromUrl>
          <Fotos fotos={muchas(19)} />
        </LangFromUrl>
      </MemoryRouter>,
    )
    const doc = new DOMParser().parseFromString(html, 'text/html')
    expect([...doc.querySelectorAll('[data-foto] a')].map((a) => a.getAttribute('href'))).toEqual(
      muchas(19).map((f) => f.grande.src),
    )
    expect(doc.body.textContent).not.toContain(t.mas)
  })

  it('cada miniatura declara su tamaño, su texto alternativo y carga diferida', () => {
    renderAt(<Fotos fotos={muchas(2)} />, path)
    const imagen = screen.getByRole('img', { name: 'Foto número 0' })
    expect(imagen).toHaveAttribute('width', '1280')
    expect(imagen).toHaveAttribute('height', '960')
    expect(imagen).toHaveAttribute('loading', 'lazy')
    expect(imagen.getAttribute('srcset')).toBe('/galeria/f0-400.webp 400w, /galeria/f0-800.webp 800w')
    expect(enlaces()[0]).toContainElement(imagen)
  })

  it('con una tanda o menos no hay botón', () => {
    renderAt(<Fotos fotos={muchas(TANDA)} />, path)
    expect(enlaces()).toHaveLength(TANDA)
    expect(screen.queryByRole('button', { name: t.mas })).toBeNull()
  })

  it('carga por tandas, al final y en orden; el foco se queda en el botón', async () => {
    renderAt(<Fotos fotos={muchas(30)} />, path)
    expect(enlaces()).toHaveLength(TANDA)
    const primeras = enlaces()
    const boton = screen.getByRole('button', { name: t.mas })
    await userEvent.click(boton)
    expect(enlaces()).toHaveLength(TANDA * 2)
    expect(enlaces().slice(0, TANDA)).toEqual(primeras) // los mismos elementos: no se rehacen
    expect(boton).toHaveFocus()
  })

  it('tras la última tanda el botón desaparece y el foco pasa a la primera foto nueva', async () => {
    renderAt(<Fotos fotos={muchas(19)} />, path)
    await userEvent.click(screen.getByRole('button', { name: t.mas }))
    expect(enlaces()).toHaveLength(19)
    expect(screen.queryByRole('button', { name: t.mas })).toBeNull()
    expect(enlaces()[TANDA]).toHaveFocus()
  })

  it('el pie y los datos que falten se omiten', () => {
    const [completa, minima] = muchas(2)
    renderAt(
      <Fotos
        fotos={[
          { ...completa!, pie: 'Un pie', lugar: 'Un lugar' },
          { ...minima!, anio: undefined },
        ]}
      />,
      path,
    )
    const [una, otra] = [...document.querySelectorAll('figcaption')]
    const tema = t.filtros.temas.territorio
    expect(within(una!).getByText('Un pie')).toBeInTheDocument()
    expect(within(una!).getByText(`${tema} · Un lugar · 2025`)).toBeInTheDocument()
    expect(otra!.querySelectorAll('p')).toHaveLength(1)
    expect(otra).toHaveTextContent(tema)
    expect(otra).toHaveClass('max-md:hidden') // sin pie, en móvil no hay nada bajo la foto
  })
})

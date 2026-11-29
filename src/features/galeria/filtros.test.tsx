import { screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { renderToString } from 'react-dom/server'
import { MemoryRouter, useLocation } from 'react-router'
import { describe, expect, it } from 'vitest'
import { renderAt } from '@test/render'
import { dict } from '@/content'
import { TEMAS, type Tema } from '@/content/galeria'
import { LangFromUrl } from '@/shared/i18n'
import { consultaDe, enlaceGaleria, leerFiltro } from '@/shared/lib/galeria-url'
import { Fotos, TANDA } from './components/Fotos'
import { fechaDeValor, filtrar, opcionesDeFecha, valorDeFecha } from './filtros'
import type { FotoPublicada } from './fotos'

const foto = (id: string, tema: Tema, fecha?: number | 'minga'): FotoPublicada => ({
  id,
  tema,
  anio: typeof fecha === 'number' ? fecha : undefined,
  evento: fecha === 'minga' ? { id: 'minga', nombre: 'Minga' } : undefined,
  alt: `Foto ${id}`,
  miniaturas: [{ src: `/galeria/${id}-400.webp`, ancho: 400 }],
  grande: { src: `/galeria/${id}-grande.webp`, ancho: 1280, alto: 960 },
})

// 15 de territorio (más de una tanda), una de lengua de 2024 y una de comunidad de un evento.
const FOTOS = [
  ...Array.from({ length: 15 }, (_, i) => foto(`t${i}`, 'territorio', 2025)),
  foto('lengua', 'lengua', 2024),
  foto('evento', 'comunidad', 'minga'),
]
const SIN_FECHAS = [foto('a', 'territorio'), foto('b', 'lengua')]

const conocidos = { temas: TEMAS, eventos: ['minga'] }

describe('filtros en la URL', () => {
  it.each([
    ['', {}],
    ['?tema=territorio&anio=2025', { tema: 'territorio', anio: 2025 }],
    ['?evento=minga&anio=2025', { evento: 'minga' }], // gana el evento
    ['?evento=otro&anio=2025', { anio: 2025 }], // un evento desconocido se ignora
    ['?tema=selva', {}],
    ['?anio=1999', { anio: 1999 }], // un año sin fotos vale: se verá el estado vacío
    ['?anio=25', {}],
    ['?anio=dos mil', {}],
    ['?utm_source=x', {}],
  ])('lee «%s»', (search, esperado) => {
    expect(leerFiltro(search, conocidos)).toEqual(esperado)
  })

  it('escribe la consulta y el enlace, directo a las fotos, igual en los dos idiomas', () => {
    expect(consultaDe({})).toBe('')
    expect(consultaDe({ tema: 'territorio', anio: 2025 })).toBe('?tema=territorio&anio=2025')
    expect(consultaDe({ anio: 2025, evento: 'minga' })).toBe('?evento=minga')
    expect(enlaceGaleria('es', { anio: 2025 })).toBe('/galeria/?anio=2025#fotos')
    expect(enlaceGaleria('en', { tema: 'lengua' })).toBe('/en/gallery/?tema=lengua#fotos')
    expect(enlaceGaleria('es', {})).toBe('/galeria/')
  })

  it('filtra por tema, año y evento a la vez', () => {
    expect(filtrar(FOTOS, { tema: 'territorio', anio: 2025 })).toHaveLength(15)
    expect(filtrar(FOTOS, { tema: 'lengua', anio: 2025 })).toHaveLength(0)
    expect(filtrar(FOTOS, { evento: 'minga' }).map((f) => f.id)).toEqual(['evento'])
  })

  it('el selector ofrece años (del más reciente) y eventos, y el año pedido aunque no tenga fotos', () => {
    expect(opcionesDeFecha(FOTOS, {}).map((o) => o.nombre)).toEqual(['2025', '2024', 'Minga'])
    expect(opcionesDeFecha(SIN_FECHAS, {})).toEqual([])
    expect(opcionesDeFecha(SIN_FECHAS, { anio: 1999 })).toEqual([{ valor: 'anio:1999', nombre: '1999' }])
    for (const filtro of [{}, { anio: 2025 }, { evento: 'minga' }]) {
      expect(fechaDeValor(valorDeFecha(filtro))).toEqual(filtro)
    }
  })
})

function Sonda() {
  const { pathname, search, hash, state } = useLocation()
  return (
    <pre data-testid="url" data-state={JSON.stringify(state)}>
      {pathname + search + hash}
    </pre>
  )
}

describe.each([
  ['es', '/galeria/'],
  ['en', '/en/gallery/'],
] as const)('Galería · filtros (%s)', (lang, path) => {
  const t = dict[lang].galeria

  const montar = (sufijo = '', fotos = FOTOS) =>
    renderAt(
      <>
        <Fotos fotos={fotos} />
        <Sonda />
      </>,
      path + sufijo,
    )
  const url = () => screen.getByTestId('url').textContent
  const mostradas = () => [...document.querySelectorAll('[data-foto]')].map((li) => li.getAttribute('data-foto'))
  const chip = (name: string) =>
    within(screen.getByRole('group', { name: t.filtros.grupo })).getByRole('button', { name })
  const conteo = (plantilla: string, visibles: number, total: number) =>
    plantilla.replace('{visibles}', String(visibles)).replace('{total}', String(total))
  const anuncio = () => screen.getByRole('status')

  it('sin filtro: «Todo» marcado, contador por tandas y nada anunciado al cargar', () => {
    montar()
    expect(chip(t.filtros.todo)).toHaveAttribute('aria-pressed', 'true')
    expect(chip(t.filtros.temas.territorio)).toHaveAttribute('aria-pressed', 'false')
    expect(screen.getByText(conteo(t.conteo.varias, TANDA, FOTOS.length))).toBeInTheDocument()
    expect(anuncio()).toBeEmptyDOMElement()
  })

  it('un chip filtra, escribe la URL sin ancla, la marca como cambio de interfaz y anuncia el contador', async () => {
    montar('#fotos')
    await userEvent.click(chip(t.filtros.temas.lengua))
    expect(url()).toBe(`${path}?tema=lengua`)
    expect(screen.getByTestId('url')).toHaveAttribute('data-state', JSON.stringify({ enSitio: true }))
    expect(mostradas()).toEqual(['lengua'])
    expect(anuncio()).toHaveTextContent(conteo(t.conteo.una, 1, 1))
    expect(chip(t.filtros.temas.lengua)).toHaveFocus()
    await userEvent.click(chip(t.filtros.todo))
    expect(url()).toBe(path)
  })

  it('el selector se combina con el tema', async () => {
    montar('?tema=territorio')
    const selector = screen.getByRole('combobox', { name: t.filtros.anio })
    await userEvent.selectOptions(selector, '2025')
    expect(url()).toBe(`${path}?tema=territorio&anio=2025`)
    await userEvent.selectOptions(selector, 'Minga')
    expect(url()).toBe(`${path}?tema=territorio&evento=minga`)
    await userEvent.selectOptions(selector, t.filtros.todos)
    expect(url()).toBe(`${path}?tema=territorio`)
  })

  it('aplica el filtro con el que llega la URL y descubre lo que el script de <head> había ocultado', () => {
    document.documentElement.setAttribute('data-filtro-pendiente', '')
    montar('?evento=minga#fotos')
    expect(document.documentElement).not.toHaveAttribute('data-filtro-pendiente')
    for (const oculto of document.querySelectorAll('[data-espera-filtro]')) expect(oculto).toBeVisible()
    expect(document.querySelectorAll('[data-espera-filtro]')).toHaveLength(2) // contador y cuadrícula
    expect(mostradas()).toEqual(['evento'])
    expect(chip(t.filtros.todo)).toHaveAttribute('aria-pressed', 'true')
    expect(screen.getByRole('combobox', { name: t.filtros.anio })).toHaveValue('evento:minga')
  })

  it('sin años ni eventos no hay selector', () => {
    montar('', SIN_FECHAS)
    expect(screen.queryByRole('combobox')).toBeNull()
  })

  it('cambiar de filtro vuelve a la primera tanda', async () => {
    montar()
    await userEvent.click(screen.getByRole('button', { name: t.mas }))
    expect(mostradas()).toHaveLength(FOTOS.length)
    await userEvent.click(chip(t.filtros.temas.territorio))
    expect(mostradas()).toHaveLength(TANDA)
    await userEvent.click(chip(t.filtros.todo))
    expect(mostradas()).toHaveLength(TANDA)
  })

  it('sin resultados: aviso, contador y «Ver todas», que limpia y deja el foco en «Todo»', async () => {
    montar('?tema=medicina&anio=1999')
    expect(screen.getByRole('heading', { level: 2 })).toHaveTextContent(t.sinResultados.title)
    expect(screen.getByText(t.conteo.ninguna)).toBeInTheDocument()
    expect(screen.getByRole('combobox')).toHaveValue('anio:1999')
    expect(screen.getByRole('link', { name: t.sinResultados.eventos })).toHaveAttribute(
      'href',
      lang === 'es' ? '/eventos/' : '/en/events/',
    )
    await userEvent.click(screen.getByRole('button', { name: t.sinResultados.verTodas }))
    expect(url()).toBe(path)
    expect(mostradas()).toHaveLength(TANDA)
    expect(chip(t.filtros.todo)).toHaveFocus()
  })

  it('el HTML prerenderizado muestra todo aunque la URL traiga un filtro', () => {
    const html = renderToString(
      <MemoryRouter initialEntries={[`${path}?tema=lengua`]}>
        <LangFromUrl>
          <Fotos fotos={FOTOS} />
        </LangFromUrl>
      </MemoryRouter>,
    )
    const doc = new DOMParser().parseFromString(html, 'text/html')
    expect(doc.querySelectorAll('[data-foto]')).toHaveLength(FOTOS.length)
    expect(doc.querySelector('[aria-pressed="true"]')?.textContent).toBe(t.filtros.todo)
    expect(doc.querySelector('noscript')?.innerHTML).toContain('[data-filtros]')
  })
})

import { fireEvent, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { useLocation, useNavigate } from 'react-router'
import { afterEach, describe, expect, it } from 'vitest'
import { renderAt } from '@test/render'
import { dict } from '@/content'
import { Fotos, TANDA } from './components/Fotos'
import type { FotoPublicada } from './fotos'

const FOTOS: FotoPublicada[] = Array.from({ length: 15 }, (_, i) => ({
  id: `f${i}`,
  tema: i === 14 ? 'lengua' : 'territorio',
  anio: 2025,
  alt: `Foto número ${i}`,
  pie: i === 0 ? 'Un pie' : undefined,
  lugar: i === 0 ? 'Un lugar' : undefined,
  miniaturas: [{ src: `/galeria/f${i}-400.webp`, ancho: 400 }],
  grande: { src: `/galeria/f${i}-grande.webp`, ancho: 1280, alto: 960 },
}))

function Sonda() {
  const { search, hash } = useLocation()
  const navigate = useNavigate()
  return (
    <>
      <pre data-testid="url">{search + hash}</pre>
      <button type="button" onClick={() => navigate(-1)}>
        atrás del sistema
      </button>
    </>
  )
}

const precargadas: string[] = []
const ImagenReal = window.Image
const imagenFalsa = () => {
  window.Image = ImagenFalsa as unknown as typeof Image
}
class ImagenFalsa {
  set src(valor: string) {
    precargadas.push(valor)
  }
}

afterEach(() => {
  precargadas.length = 0
  window.Image = ImagenReal
  Reflect.deleteProperty(navigator, 'connection')
})

describe.each([
  ['es', '/galeria/'],
  ['en', '/en/gallery/'],
] as const)('Galería · visor (%s)', (lang, path) => {
  const t = dict[lang].galeria
  const c = t.visor

  const montar = (sufijo = '') =>
    renderAt(
      <>
        <Fotos fotos={FOTOS} />
        <Sonda />
      </>,
      path + sufijo,
    )
  const miniatura = (i: number) => document.querySelector<HTMLAnchorElement>(`[data-foto="f${i}"] a`)!
  const visor = () => screen.queryByRole('dialog', { name: c.nombre })
  const abrir = async (i: number) => {
    await userEvent.click(miniatura(i))
    return screen.getByRole('dialog', { name: c.nombre })
  }
  const posicion = (n: number, total: number) => c.posicion.replace('{n}', String(n)).replace('{total}', String(total))
  const enVisor = () => within(visor()!).getByRole('img')
  const boton = (name: string) => within(visor()!).getByRole('button', { name })

  it('abre un diálogo modal con la foto, su pie, tema, lugar y año, y el foco en «Cerrar»', async () => {
    montar()
    expect(visor()).toBeNull()
    const d = await abrir(0)
    expect(d).toHaveAttribute('aria-modal', 'true')
    expect(enVisor()).toHaveAttribute('src', '/galeria/f0-grande.webp')
    expect(enVisor()).toHaveAccessibleName('Foto número 0')
    expect(d).toHaveTextContent(posicion(1, FOTOS.length))
    expect(d).toHaveTextContent('Un pie')
    expect(d).toHaveTextContent(`${t.filtros.temas.territorio} · Un lugar · 2025`)
    expect(boton(c.cerrar)).toHaveFocus()
    expect(within(d).getByRole('status')).toBeEmptyDOMElement()
    expect(document.documentElement.style.overflow).toBe('hidden')
  })

  it('con ← → y los botones recorre en círculo todas, también las que no se han cargado, y anuncia el cambio', async () => {
    montar()
    await abrir(0)
    await userEvent.keyboard('{ArrowLeft}')
    expect(enVisor()).toHaveAccessibleName('Foto número 14')
    expect(visor()).toHaveTextContent(posicion(15, 15))
    expect(within(visor()!).getByRole('status')).toHaveTextContent(`${posicion(15, 15)}. Foto número 14`)
    await userEvent.keyboard('{ArrowRight}')
    expect(enVisor()).toHaveAccessibleName('Foto número 0')
    await userEvent.click(boton(c.siguiente))
    await userEvent.click(boton(c.siguiente))
    expect(enVisor()).toHaveAccessibleName('Foto número 2')
    await userEvent.click(boton(c.anterior))
    expect(enVisor()).toHaveAccessibleName('Foto número 1')
    expect(document.querySelectorAll('[data-foto]')).toHaveLength(TANDA)
  })

  it.each([
    ['«Cerrar»', () => userEvent.click(boton(c.cerrar))],
    // Esc llega al diálogo como «cancel».
    ['Esc', () => fireEvent(visor()!, new Event('cancel', { cancelable: true }))],
    ['el cierre del navegador sin «cancel»', () => fireEvent(visor()!, new Event('close'))],
    ['el «Atrás» del sistema', () => userEvent.click(screen.getByText('atrás del sistema'))],
  ])('se cierra con %s y el foco vuelve a la miniatura que lo abrió', async (_nombre, cerrarlo) => {
    montar('?tema=territorio')
    await abrir(2)
    await userEvent.keyboard('{ArrowRight}{ArrowRight}')
    await cerrarlo()
    expect(visor()).toBeNull()
    expect(miniatura(2)).toHaveFocus()
    expect(screen.getByTestId('url')).toHaveTextContent('?tema=territorio')
    expect(document.documentElement.style.overflow).toBe('')
  })

  it('cambiar de foto no añade entradas: un solo «Atrás» basta, también si la URL traía ancla', async () => {
    montar('#fotos')
    await abrir(1)
    await userEvent.keyboard('{ArrowRight}{ArrowRight}{ArrowRight}')
    await userEvent.click(screen.getByText('atrás del sistema'))
    expect(visor()).toBeNull()
    expect(screen.getByTestId('url')).toHaveTextContent('#fotos')
  })

  it('recorre solo las fotos del filtro; con una, sin flechas ni ayudas', async () => {
    montar('?tema=lengua')
    const d = await abrir(14)
    expect(d).toHaveTextContent(posicion(1, 1))
    expect(within(d).getAllByRole('button')).toHaveLength(1)
    expect(d).not.toHaveTextContent(c.ayudaTeclado)
    expect(d).not.toHaveTextContent(c.ayudaTactil)
  })

  it('Tab da la vuelta dentro del diálogo', async () => {
    montar()
    await abrir(0)
    boton(c.siguiente).focus()
    await userEvent.tab()
    expect(boton(c.anterior)).toHaveFocus()
    await userEvent.tab({ shift: true })
    expect(boton(c.siguiente)).toHaveFocus()
  })

  it('desliza con un dedo; ignora el ratón, los recorridos cortos o verticales y dos dedos', async () => {
    montar()
    await abrir(5)
    const gesto = (dx: number, dy = 0, pointerType = 'touch') => {
      const zona = enVisor().parentElement!
      fireEvent.pointerDown(zona, { pointerId: 1, pointerType, clientX: 200, clientY: 200 })
      fireEvent.pointerUp(zona, { pointerId: 1, pointerType, clientX: 200 + dx, clientY: 200 + dy })
    }
    gesto(-80)
    expect(enVisor()).toHaveAccessibleName('Foto número 6')
    gesto(80)
    expect(enVisor()).toHaveAccessibleName('Foto número 5')
    gesto(-30)
    gesto(-80, 70)
    gesto(-80, 0, 'mouse')
    const zona = enVisor().parentElement!
    fireEvent.pointerDown(zona, { pointerId: 1, pointerType: 'touch', clientX: 200, clientY: 200 })
    fireEvent.pointerDown(zona, { pointerId: 2, pointerType: 'touch', clientX: 250, clientY: 200 })
    fireEvent.pointerUp(zona, { pointerId: 1, pointerType: 'touch', clientX: 60, clientY: 200 })
    expect(enVisor()).toHaveAccessibleName('Foto número 5')
  })

  it('precarga la anterior y la siguiente', async () => {
    imagenFalsa()
    montar()
    await abrir(0)
    expect(precargadas).toEqual(['/galeria/f14-grande.webp', '/galeria/f1-grande.webp'])
  })

  it.each([{ saveData: true }, { effectiveType: '3g' }])('sin precarga con %o', async (connection) => {
    imagenFalsa()
    Object.defineProperty(navigator, 'connection', { configurable: true, value: connection })
    montar()
    await abrir(0)
    expect(precargadas).toEqual([])
  })

  it('el clic con Ctrl sigue siendo un enlace', () => {
    montar()
    const evento = new MouseEvent('click', { bubbles: true, cancelable: true, button: 0, ctrlKey: true })
    // jsdom no navega; basta con comprobar que nadie lo cancela.
    expect(fireEvent(miniatura(0), evento)).toBe(true)
    expect(visor()).toBeNull()
  })
})

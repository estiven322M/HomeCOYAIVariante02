import { screen, within } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { renderAt } from '@test/render'
import { dict } from '@/content'
import { Fotos } from './components/Fotos'
import { GaleriaHero } from './components/GaleriaHero'
import { Llamado } from './components/Llamado'
import { publicarFoto } from './fotos'

const fotos = ['a', 'b', 'c', 'd', 'e'].map((id) =>
  publicarFoto({ id, archivo: id, tema: 'territorio', ancho: 1280, alto: 960 }, { alt: `Foto ${id}` }),
)
const cinco = fotos.map((f) => f.id)

describe.each([
  ['es', '/galeria/', '/eventos/', '/colaborar/'],
  ['en', '/en/gallery/', '/en/events/', '/en/collaborate/'],
] as const)('Galería · estructura (%s)', (lang, path, eventos, colaborar) => {
  const t = dict[lang].galeria

  it('sin fotos publicadas: cabecera sin collage y aviso con enlace a Eventos', () => {
    renderAt(
      <>
        <GaleriaHero fotos={[]} />
        <Fotos fotos={[]} />
      </>,
      path,
    )
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent(t.hero.title)
    expect(document.querySelector('img')).toBeNull()
    expect(screen.getByRole('heading', { level: 2 })).toHaveTextContent(t.sinFotos.title)
    expect(screen.getByRole('link', { name: t.sinFotos.eventos })).toHaveAttribute('href', eventos)
    expect(screen.queryByRole('button')).toBeNull()
  })

  it('con fotos no aparece el aviso', () => {
    renderAt(<Fotos fotos={fotos} />, path)
    expect(screen.queryByText(t.sinFotos.title)).toBeNull()
  })

  it('el collage necesita sus cinco fotos y es decorativo, sin enlaces', () => {
    renderAt(<GaleriaHero fotos={fotos} collage={cinco} />, path)
    const imagenes = [...document.querySelectorAll('[data-collage] img')]
    expect(imagenes).toHaveLength(5)
    for (const img of imagenes) expect(img).toHaveAttribute('alt', '')
    expect(screen.queryByRole('link')).toBeNull()
  })

  it('con una foto del collage ausente no hay collage', () => {
    renderAt(<GaleriaHero fotos={fotos.slice(1)} collage={cinco} />, path)
    expect(document.querySelector('[data-collage]')).toBeNull()
  })

  it('la bajada pendiente no se muestra; cuando exista, sí', () => {
    const { unmount } = renderAt(<GaleriaHero fotos={[]} />, path)
    expect(document.querySelectorAll('section p')).toHaveLength(1) // solo el rótulo
    unmount()
    renderAt(<GaleriaHero fotos={[]} bajada="Una bajada." />, path)
    expect(screen.getByText('Una bajada.')).toBeInTheDocument()
  })

  it('el llamado enlaza a Eventos y a Colaborar, y oculta la frase pendiente', () => {
    const { unmount } = renderAt(<Llamado />, path)
    const llamado = screen.getByRole('region', { name: t.llamado.title })
    expect(within(llamado).getByRole('link', { name: t.llamado.eventos })).toHaveAttribute('href', eventos)
    expect(within(llamado).getByRole('link', { name: t.llamado.colaborar })).toHaveAttribute('href', colaborar)
    expect(llamado.querySelectorAll('p')).toHaveLength(1)
    unmount()
    renderAt(<Llamado frase="Una frase." />, path)
    expect(screen.getByText('Una frase.')).toBeInTheDocument()
  })
})

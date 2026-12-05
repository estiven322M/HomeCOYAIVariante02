import { act, fireEvent, screen, within } from '@testing-library/react'
import { renderToString } from 'react-dom/server'
import { MemoryRouter } from 'react-router'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { renderAt } from '@test/render'
import { dict } from '@/content'
import { CLAVE, NOMBRES_ATRIBUTOS } from '@/shared/a11y/preferencias'
import { reiniciarParaPruebas } from '@/shared/a11y/store'
import { LangFromUrl } from '@/shared/i18n'
import { LANGS, pathFor } from '@/shared/i18n/routes'
import { PanelAccesibilidad } from './PanelAccesibilidad'

const html = () => document.documentElement

/** matchMedia: escritorio con ratón salvo que se indique otra cosa. */
function simularMedios(consultas = ['(min-width: 48rem)', '(hover: hover) and (pointer: fine)']) {
  vi.spyOn(window, 'matchMedia').mockImplementation(
    (q) => ({ matches: consultas.includes(q), media: q, addEventListener() {}, removeEventListener() {} }) as never,
  )
}

beforeEach(() => {
  window.HTMLDialogElement.prototype.show ??= function (this: HTMLDialogElement) {
    this.setAttribute('open', '')
  }
  simularMedios()
})
afterEach(() => {
  vi.restoreAllMocks()
  for (const n of NOMBRES_ATRIBUTOS) html().removeAttribute(n)
  reiniciarParaPruebas()
})

describe.each(LANGS)('panel de accesibilidad · %s', (lang) => {
  const a = dict[lang].common.a11y
  const abrir = () => fireEvent.click(screen.getByRole('button', { name: a.abrir }))
  const panel = () => screen.getByRole('dialog', { name: a.titulo })

  it('no está en el HTML prerenderizado (solo existe con JavaScript)', () => {
    const html = renderToString(
      <MemoryRouter initialEntries={[pathFor('home', lang)]}>
        <LangFromUrl>
          <PanelAccesibilidad />
        </LangFromUrl>
      </MemoryRouter>,
    )
    expect(html).toBe('')
  })

  it('botón cerrado: nombre, estado y sin contador', () => {
    renderAt(<PanelAccesibilidad />, pathFor('home', lang))
    const boton = screen.getByRole('button', { name: a.abrir })
    expect(boton).toHaveAttribute('aria-expanded', 'false')
    expect(boton).toHaveAttribute('aria-haspopup', 'dialog')
    expect(boton).toHaveTextContent('')
  })

  it('abre un diálogo no modal en escritorio con el foco en el título; Cerrar devuelve el foco', () => {
    renderAt(<PanelAccesibilidad />, pathFor('home', lang))
    abrir()
    expect(panel()).not.toHaveAttribute('aria-modal', 'true')
    expect(screen.getByRole('heading', { level: 2, name: a.titulo })).toHaveFocus()
    expect(screen.getByRole('button', { name: a.abrir })).toHaveAttribute('aria-expanded', 'true')
    fireEvent.click(within(panel()).getByRole('button', { name: a.cerrar }))
    expect(screen.queryByRole('dialog')).toBeNull()
    expect(screen.getByRole('button', { name: a.abrir })).toHaveFocus()
  })

  it('Esc lo cierra', () => {
    renderAt(<PanelAccesibilidad />, pathFor('home', lang))
    abrir()
    fireEvent.keyDown(panel(), { key: 'Escape' })
    expect(screen.queryByRole('dialog')).toBeNull()
  })

  it('en móvil es modal y tiene un segundo «Cerrar» al pie', () => {
    simularMedios(['(hover: hover) and (pointer: fine)'])
    renderAt(<PanelAccesibilidad />, pathFor('home', lang))
    abrir()
    expect(panel()).toHaveAttribute('aria-modal', 'true')
    expect(within(panel()).getAllByRole('button', { name: new RegExp(a.cerrar) })).toHaveLength(2)
  })

  it('cada opción cambia <html>, se guarda y suma al contador; Restablecer lo deja todo como estaba', () => {
    renderAt(<PanelAccesibilidad />, pathFor('home', lang))
    abrir()
    const p = within(panel())
    fireEvent.click(p.getByRole('radio', { name: a.tamanos['muy-grande'] }))
    expect(html()).toHaveAttribute('data-a11y-texto', 'muy-grande')
    for (const [grupo, opcion, atributo] of [
      [a.interlineado, a.amplio, 'data-a11y-interlineado'],
      [a.interletrado, a.amplio, 'data-a11y-interletrado'],
      [a.saturacion, a.baja, 'data-a11y-saturacion'],
    ] as const) {
      fireEvent.click(within(p.getByRole('radiogroup', { name: grupo })).getByRole('radio', { name: opcion }))
      expect(html(), atributo).toHaveAttribute(atributo)
    }
    for (const [nombre, atributo] of [
      [a.negrita, 'data-a11y-negrita'],
      [a.contraste, 'data-a11y-contraste'],
      [a.enlaces, 'data-a11y-enlaces'],
      [a.titulos, 'data-a11y-titulos'],
      [a.guia, 'data-a11y-guia'],
      [a.pausa, 'data-a11y-pausa'],
    ] as const) {
      const interruptor = p.getByRole('switch', { name: nombre })
      fireEvent.click(interruptor)
      expect(interruptor, nombre).toHaveAttribute('aria-checked', 'true')
      expect(html(), atributo).toHaveAttribute(atributo)
    }
    expect(p.getByRole('status')).toHaveTextContent(a.varios.replace('{n}', '10'))
    expect(screen.getByRole('button', { name: a.abrirConAjustes.replace('{n}', '10') })).toHaveTextContent('10')
    expect(JSON.parse(localStorage.getItem(CLAVE)!)).toMatchObject({ texto: 'muy-grande', pausa: true })

    fireEvent.click(p.getByRole('button', { name: a.restablecer }))
    expect(NOMBRES_ATRIBUTOS.filter((n) => html().hasAttribute(n))).toEqual([])
    expect(localStorage.getItem(CLAVE)).toBeNull()
    expect(p.getByRole('status')).toHaveTextContent(a.ninguno)
  })

  it('un ajuste: singular en el pie y en el nombre del botón', () => {
    renderAt(<PanelAccesibilidad />, pathFor('home', lang))
    abrir()
    fireEvent.click(within(panel()).getByRole('switch', { name: a.enlaces }))
    expect(within(panel()).getByRole('status')).toHaveTextContent(a.uno)
    expect(screen.getByRole('button', { name: a.abrirConUnAjuste })).toBeInTheDocument()
  })

  it('las flechas mueven la elección en un grupo', () => {
    renderAt(<PanelAccesibilidad />, pathFor('home', lang))
    abrir()
    const grupo = within(panel()).getByRole('radiogroup', { name: a.tamano })
    const normal = within(grupo).getByRole('radio', { name: a.tamanos.normal })
    expect(normal).toHaveAttribute('tabindex', '0')
    fireEvent.keyDown(normal, { key: 'ArrowRight' })
    const grande = within(grupo).getByRole('radio', { name: a.tamanos.grande })
    expect(grande).toHaveAttribute('aria-checked', 'true')
    expect(grande).toHaveFocus()
    fireEvent.keyDown(grande, { key: 'ArrowLeft' })
    fireEvent.keyDown(within(grupo).getByRole('radio', { name: a.tamanos.normal }), { key: 'ArrowLeft' })
    expect(within(grupo).getByRole('radio', { name: a.tamanos['muy-grande'] })).toHaveAttribute('aria-checked', 'true')
  })

  it('la guía de lectura no se ofrece en táctil', () => {
    simularMedios(['(min-width: 48rem)'])
    renderAt(<PanelAccesibilidad />, pathFor('home', lang))
    abrir()
    expect(within(panel()).queryByRole('switch', { name: a.guia })).toBeNull()
  })

  it('alto contraste del sistema: activado y explicado; apagarlo se guarda', () => {
    simularMedios(['(min-width: 48rem)', '(prefers-contrast: more)'])
    renderAt(<PanelAccesibilidad />, pathFor('home', lang))
    // Ya cuenta como un ajuste activo.
    fireEvent.click(screen.getByRole('button', { name: a.abrirConUnAjuste }))
    const interruptor = within(panel()).getByRole('switch', { name: a.contraste })
    expect(interruptor).toHaveAttribute('aria-checked', 'true')
    expect(interruptor).toHaveTextContent(a.contrasteSistema)
    act(() => interruptor.click())
    expect(html()).not.toHaveAttribute('data-a11y-contraste')
    expect(localStorage.getItem(CLAVE)).toBe('{"contraste":false}')
  })
})

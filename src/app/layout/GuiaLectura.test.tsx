import { act, render } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { CLAVE, NOMBRES_ATRIBUTOS } from '@/shared/a11y/preferencias'
import { reiniciarParaPruebas } from '@/shared/a11y/store'
import { GuiaLectura } from './GuiaLectura'

function simularMedios(consultas: string[]) {
  vi.spyOn(window, 'matchMedia').mockImplementation(
    (q) => ({ matches: consultas.includes(q), media: q, addEventListener() {}, removeEventListener() {} }) as never,
  )
}
const banda = () => document.querySelector<HTMLElement>('[data-a11y-guia-banda]')
const mover = (clientY: number, pointerType = 'mouse') =>
  act(() => {
    const e = new MouseEvent('pointermove', { clientY, bubbles: true }) as MouseEvent & { pointerType: string }
    Object.defineProperty(e, 'pointerType', { value: pointerType })
    window.dispatchEvent(e)
  })

afterEach(() => {
  vi.restoreAllMocks()
  for (const n of NOMBRES_ATRIBUTOS) document.documentElement.removeAttribute(n)
  reiniciarParaPruebas()
})

describe('guía de lectura', () => {
  it('sin la opción no existe', () => {
    simularMedios(['(hover: hover) and (pointer: fine)'])
    render(<GuiaLectura />)
    expect(banda()).toBeNull()
  })

  it('con ratón: banda decorativa que sigue al puntero y no captura clics', () => {
    simularMedios(['(hover: hover) and (pointer: fine)'])
    localStorage.setItem(CLAVE, '{"guia":true}')
    render(<GuiaLectura />)
    expect(banda()).toHaveAttribute('aria-hidden', 'true')
    expect(banda()).toHaveClass('pointer-events-none', 'invisible')
    mover(300)
    expect(banda()).not.toHaveClass('invisible')
    expect(banda()!.style.transform).toBe('translateY(278px)')
  })

  it('en táctil no existe aunque esté guardada', () => {
    simularMedios([])
    localStorage.setItem(CLAVE, '{"guia":true}')
    render(<GuiaLectura />)
    expect(banda()).toBeNull()
  })

  it('un toque en un dispositivo con ratón no la mueve', () => {
    simularMedios(['(hover: hover) and (pointer: fine)'])
    localStorage.setItem(CLAVE, '{"guia":true}')
    render(<GuiaLectura />)
    mover(300, 'touch')
    expect(banda()).toHaveClass('invisible')
  })
})

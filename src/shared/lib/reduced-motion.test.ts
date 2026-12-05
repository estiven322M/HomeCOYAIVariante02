import { afterEach, describe, expect, it, vi } from 'vitest'
import { alCambiarPausa, prefersReducedMotion } from './reduced-motion'

const html = document.documentElement

afterEach(() => {
  vi.restoreAllMocks()
  html.removeAttribute('data-a11y-pausa')
})

describe('movimiento reducido', () => {
  it('lo pide el sistema o «Pausar animaciones» del panel', () => {
    expect(prefersReducedMotion()).toBe(false)
    html.setAttribute('data-a11y-pausa', '')
    expect(prefersReducedMotion()).toBe(true)
    html.removeAttribute('data-a11y-pausa')
    vi.spyOn(window, 'matchMedia').mockReturnValue({ matches: true } as MediaQueryList)
    expect(prefersReducedMotion()).toBe(true)
  })

  it('avisa al activar y desactivar la pausa con la página abierta, hasta dejar de escuchar', async () => {
    const avisar = vi.fn()
    const dejar = alCambiarPausa(avisar)
    html.setAttribute('data-a11y-pausa', '')
    await Promise.resolve()
    expect(avisar).toHaveBeenLastCalledWith(true)
    html.removeAttribute('data-a11y-pausa')
    await Promise.resolve()
    expect(avisar).toHaveBeenLastCalledWith(false)
    dejar()
    html.setAttribute('data-a11y-pausa', '')
    await Promise.resolve()
    expect(avisar).toHaveBeenCalledTimes(2)
  })
})

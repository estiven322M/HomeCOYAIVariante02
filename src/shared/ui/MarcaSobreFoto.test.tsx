import { render } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { MarcaSobreFoto } from './MarcaSobreFoto'

describe('MarcaSobreFoto', () => {
  it('es decorativa: oculta a lectores de pantalla, sin textos alternativos ni nada enfocable', () => {
    const { container } = render(<MarcaSobreFoto />)
    const marca = container.firstElementChild!
    expect(marca).toHaveAttribute('aria-hidden', 'true')
    expect(marca).toHaveClass('pointer-events-none')
    expect(marca.textContent).toBe('')
    expect(marca.querySelector('a, button, [tabindex]')).toBeNull()
  })

  it('usa los SVG oficiales: el tigre del favicon y el logotipo claro del encabezado', () => {
    const { container } = render(<MarcaSobreFoto />)
    const logos = [...container.querySelectorAll('img')]
    expect(logos.map((i) => i.getAttribute('src'))).toEqual(['/favicon.svg', '/branding/ecoyai_titulo_claro.svg'])
    for (const logo of logos) expect(logo).toHaveAttribute('alt', '')
  })
})

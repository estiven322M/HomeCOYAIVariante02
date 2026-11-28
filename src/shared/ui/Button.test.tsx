import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { renderAt } from '@test/render'
import { Button } from './Button'

describe('Button', () => {
  it('con href es un enlace con flecha decorativa', () => {
    renderAt(<Button href="/eventos/">Ir</Button>)
    const link = screen.getByRole('link', { name: 'Ir' })
    expect(link).toHaveAttribute('href', '/eventos/')
    expect(link).toHaveTextContent('→')
  })

  it('con onClick es un botón que no envía formularios y puede ir sin flecha', async () => {
    const onClick = vi.fn()
    renderAt(
      <Button onClick={onClick} arrow={false}>
        Cargar
      </Button>,
    )
    const button = screen.getByRole('button', { name: 'Cargar' })
    expect(button).toHaveAttribute('type', 'button')
    expect(button).not.toHaveTextContent('→')
    await userEvent.click(button)
    expect(onClick).toHaveBeenCalledOnce()
  })
})

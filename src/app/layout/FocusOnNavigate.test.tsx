import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { useNavigate, type NavigateOptions } from 'react-router'
import { describe, expect, it } from 'vitest'
import { renderAt } from '@test/render'
import { FocusOnNavigate } from './FocusOnNavigate'

type Paso = [nombre: string, destino: string | number, opciones?: NavigateOptions]

const PASOS: Paso[] = [
  ['filtrar', '/galeria/?tema=territorio', { replace: true, state: { enSitio: true } }],
  ['abrir visor', '/galeria/?tema=territorio', { state: { enSitio: true, dialogo: 'a' } }],
  ['atrás', -1],
  ['misma página', '/galeria/'],
  ['otra página', '/eventos/'],
  ['marca en otra página', '/contacto/', { state: { enSitio: true } }],
]

function Prueba() {
  const navigate = useNavigate()
  return (
    <main id="contenido">
      <h1>Título</h1>
      <FocusOnNavigate />
      {PASOS.map(([nombre, destino, opciones]) => (
        <button
          key={nombre}
          type="button"
          onClick={() => (typeof destino === 'number' ? navigate(destino) : navigate(destino, opciones))}
        >
          {nombre}
        </button>
      ))}
    </main>
  )
}

const pulsar = async (nombre: string) => {
  const boton = screen.getByRole('button', { name: nombre })
  await userEvent.click(boton)
  return boton
}

describe('FocusOnNavigate', () => {
  it('no mueve el foco al filtrar ni al abrir o cerrar el visor', async () => {
    renderAt(<Prueba />, '/galeria/')
    for (const nombre of ['filtrar', 'abrir visor', 'atrás']) {
      const boton = await pulsar(nombre)
      expect(boton, nombre).toHaveFocus()
    }
  })

  it('tampoco al filtrar o abrir el visor cuando la URL traía un ancla, que se quita', async () => {
    renderAt(<Prueba />, '/galeria/?anio=2025#fotos')
    for (const nombre of ['filtrar', 'abrir visor', 'atrás']) {
      const boton = await pulsar(nombre)
      expect(boton, nombre).toHaveFocus()
    }
  })

  it.each(['misma página', 'otra página', 'marca en otra página'])('lleva el foco al h1: %s', async (nombre) => {
    renderAt(<Prueba />, '/galeria/')
    await pulsar(nombre)
    expect(screen.getByRole('heading', { level: 1 })).toHaveFocus()
  })
})

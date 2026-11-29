import { useEffect, useRef, type MouseEvent, type PointerEvent } from 'react'
import { DESTACADOS, type Destacado } from '@/features/proyectos/mapa-rotulos'

/** Espera antes de abrir al pasar el cursor: evita aperturas al cruzar el mapa. */
export const ESPERA_CURSOR = 150

/** El municipio destacado bajo el puntero (su forma o su nombre), o `null`. */
function destacadoBajo(destino: EventTarget): Destacado | null {
  const el = (destino as Element).closest('[data-municipio], [data-rotulo]')
  const id = el?.getAttribute('data-municipio') ?? el?.getAttribute('data-rotulo')
  return DESTACADOS.find((d) => d === id) ?? null
}

/**
 * Atajo de puntero del mapa: pasar el ratón (tras una breve espera), hacer clic o tocar uno de los municipios
 * destacados lo elige. Salir del mapa no deshace nada. Es redundante con la lista, que es la vía de teclado.
 */
export function usePunteroMapa(alElegir?: (id: Destacado, medio: 'cursor' | 'clic') => void) {
  const espera = useRef<{ id: Destacado | null; reloj?: ReturnType<typeof setTimeout> }>({ id: null })
  const cancelar = () => {
    clearTimeout(espera.current.reloj)
    espera.current = { id: null }
  }
  useEffect(() => () => clearTimeout(espera.current.reloj), [])
  return {
    onPointerOver(e: PointerEvent) {
      // En táctil no hay «pasar el cursor»: solo cuenta el toque (clic).
      if (e.pointerType !== 'mouse' || !alElegir) return
      const id = destacadoBajo(e.target)
      if (id === espera.current.id) return
      cancelar()
      if (id) espera.current = { id, reloj: setTimeout(() => alElegir(id, 'cursor'), ESPERA_CURSOR) }
    },
    onPointerLeave: cancelar,
    onClick(e: MouseEvent) {
      const id = destacadoBajo(e.target)
      if (!id || !alElegir) return
      cancelar()
      alElegir(id, 'clic')
    },
  }
}

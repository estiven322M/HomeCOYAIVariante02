import { useEffect, useRef, useState } from 'react'
import { useAccesibilidad } from '@/shared/a11y/store'
import { guiaEfectiva } from '@/shared/a11y/preferencias'

/** Alto de la banda (px): una línea de texto grande con aire. */
const ALTO = 44

/**
 * Guía de lectura: una banda horizontal que sigue al puntero para no perder la línea. Solo con ratón o lápiz (en
 * táctil no se ofrece: una banda que se arrastra con el dedo chocaría con el desplazamiento). Es decorativa
 * (`aria-hidden`), no captura clics y queda por debajo del panel. Se oculta cuando el puntero sale de la ventana.
 */
export function GuiaLectura() {
  const { prefs, entorno } = useAccesibilidad()
  const activa = guiaEfectiva(prefs, entorno)
  const banda = useRef<HTMLDivElement>(null)
  const [visible, setVisible] = useState(false)

  useEffect(() => {
    if (!activa) return
    const mover = (e: PointerEvent) => {
      if (e.pointerType === 'touch') return
      banda.current?.style.setProperty('transform', `translateY(${Math.round(e.clientY - ALTO / 2)}px)`)
      setVisible(true)
    }
    const salir = (e: PointerEvent) => {
      if (!e.relatedTarget) setVisible(false)
    }
    window.addEventListener('pointermove', mover, { passive: true })
    document.addEventListener('pointerout', salir)
    return () => {
      window.removeEventListener('pointermove', mover)
      document.removeEventListener('pointerout', salir)
      setVisible(false)
    }
  }, [activa])

  if (!activa) return null
  return (
    <div
      ref={banda}
      aria-hidden
      data-a11y-guia-banda=""
      className={`pointer-events-none fixed inset-x-0 top-0 z-[55] border-y-2 border-huito bg-ocre/15 shadow-[0_0_0_1px_var(--color-arena-clara)] ${visible ? '' : 'invisible'}`}
      style={{ height: ALTO }}
    />
  )
}

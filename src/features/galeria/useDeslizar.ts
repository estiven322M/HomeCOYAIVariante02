import { useEffect, useRef, useState, type PointerEvent } from 'react'

/** Recorrido horizontal mínimo (px) para cambiar de foto. */
const MINIMO = 50

/**
 * Deslizar con un dedo (o lápiz) en horizontal. No estorba a la ampliación: se ignora con dos dedos y con la página
 * ampliada, y entonces el navegador recupera todos los gestos.
 */
export function useDeslizar(alDeslizar: (paso: 1 | -1) => void) {
  const dedos = useRef(new Set<number>())
  const inicio = useRef<{ id: number; x: number; y: number } | null>(null)
  const [ampliada, setAmpliada] = useState(false)

  useEffect(() => {
    const vista = window.visualViewport
    if (!vista) return
    const medir = () => setAmpliada(vista.scale > 1.01)
    medir()
    vista.addEventListener('resize', medir)
    return () => vista.removeEventListener('resize', medir)
  }, [])

  const soltar = (e: PointerEvent) => {
    dedos.current.delete(e.pointerId)
    const desde = inicio.current
    inicio.current = null
    return desde?.id === e.pointerId ? desde : null
  }

  return {
    style: { touchAction: ampliada ? 'auto' : 'pan-y pinch-zoom' },
    onPointerDown: (e: PointerEvent) => {
      if (e.pointerType === 'mouse') return
      dedos.current.add(e.pointerId)
      inicio.current = dedos.current.size === 1 ? { id: e.pointerId, x: e.clientX, y: e.clientY } : null
    },
    onPointerUp: (e: PointerEvent) => {
      const desde = soltar(e)
      if (!desde || ampliada) return
      const dx = e.clientX - desde.x
      const dy = e.clientY - desde.y
      if (Math.abs(dx) >= MINIMO && Math.abs(dx) > 1.5 * Math.abs(dy)) alDeslizar(dx < 0 ? 1 : -1)
    },
    onPointerCancel: (e: PointerEvent) => void soltar(e),
  }
}

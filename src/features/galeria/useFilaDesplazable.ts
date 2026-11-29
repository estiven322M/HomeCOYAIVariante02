import { useEffect, useRef } from 'react'

/** Ancho del degradado (px) más un margen: el chip enfocado o activo debe quedar fuera de él. Ver `.galeria-chips`. */
const MARGEN = 48

/**
 * La fila de chips que se desplaza en móvil. Marca en qué lados queda contenido (`data-mas-antes`, `data-mas-despues`,
 * que dibujan el degradado) y desplaza la fila —nunca la página— para que se vean enteros el chip que recibe el foco y,
 * al llegar o cambiar el filtro, el activo.
 */
export function useFilaDesplazable() {
  const ref = useRef<HTMLDivElement>(null)

  const mostrar = (fila: HTMLElement, chip: Element | null) => {
    if (!chip) return
    const f = fila.getBoundingClientRect()
    const c = chip.getBoundingClientRect()
    if (c.left < f.left + MARGEN) fila.scrollLeft -= f.left + MARGEN - c.left
    else if (c.right > f.right - MARGEN) fila.scrollLeft += c.right - (f.right - MARGEN)
  }

  useEffect(() => {
    const fila = ref.current
    if (!fila) return
    const marcar = () => {
      fila.setAttribute('data-listo', '')
      fila.toggleAttribute('data-mas-antes', fila.scrollLeft > 1)
      fila.toggleAttribute('data-mas-despues', fila.scrollLeft + fila.clientWidth < fila.scrollWidth - 1)
    }
    const alEnfocar = (e: FocusEvent) => mostrar(fila, e.target as Element)
    marcar()
    const observador = new ResizeObserver(marcar)
    observador.observe(fila)
    fila.addEventListener('scroll', marcar, { passive: true })
    fila.addEventListener('focusin', alEnfocar)
    return () => {
      observador.disconnect()
      fila.removeEventListener('scroll', marcar)
      fila.removeEventListener('focusin', alEnfocar)
    }
  }, [])

  // En cada render: el activo cambia con el filtro (también el que llega por la URL).
  const activo = useRef<Element | null>(null)
  useEffect(() => {
    const fila = ref.current
    const chip = fila?.querySelector('[aria-pressed="true"]') ?? null
    if (fila && chip !== activo.current) mostrar(fila, chip)
    activo.current = chip
  })

  return ref
}

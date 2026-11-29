import { useLayoutEffect, type RefObject } from 'react'
import { repartir } from '@/features/galeria/mosaico'

/**
 * Coloca como mosaico las piezas de una lista que ya es una rejilla CSS (que es lo que se ve sin JavaScript). Toma de
 * ella el número de columnas y las separaciones, mide cada pieza y la sitúa con posición absoluta, sin cambiar el orden
 * del DOM. Se recalcula si cambian las piezas, el ancho o la altura de alguna (p. ej. al llegar las fuentes).
 * `piezas` es la clave de lo que hay en la lista.
 */
export function useMosaico(ref: RefObject<HTMLUListElement | null>, piezas: string) {
  useLayoutEffect(() => {
    const lista = ref.current
    if (!lista) return
    const items = [...lista.children] as HTMLElement[]

    const acomodar = () => {
      const estilo = getComputedStyle(lista)
      const columnas = estilo.gridTemplateColumns.split(' ').filter((v) => v.endsWith('px')).length
      if (columnas < 2) return // sin maquetación (p. ej. en pruebas sin navegador): se queda la rejilla
      const entreColumnas = parseFloat(estilo.columnGap) || 0
      const entreFilas = parseFloat(estilo.rowGap) || 0
      const ancho = (lista.clientWidth - entreColumnas * (columnas - 1)) / columnas
      for (const item of items) {
        item.style.position = 'absolute'
        item.style.width = `${ancho}px`
      }
      const { posiciones, alto } = repartir(
        items.map((item) => item.offsetHeight),
        columnas,
        entreFilas,
      )
      posiciones.forEach(({ columna, y }, i) => {
        items[i]!.style.left = `${columna * (ancho + entreColumnas)}px`
        items[i]!.style.top = `${y}px`
      })
      lista.style.height = `${alto}px`
    }

    acomodar()
    // El observador también avisa al empezar; repetir el cálculo con las mismas medidas no mueve nada.
    const observador = new ResizeObserver(acomodar)
    observador.observe(lista)
    for (const item of items) observador.observe(item)
    return () => observador.disconnect()
  }, [ref, piezas])
}

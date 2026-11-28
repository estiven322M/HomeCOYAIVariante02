// Reparto del mosaico: cada foto, en el orden de publicación, va a la columna más corta. Así el orden del DOM (lectura
// y tabulación) coincide con el visual de arriba abajo, y las fotos que se añaden al final no mueven las anteriores.

/** Columnas cuya altura difiere esto o menos (px) se consideran a la par: gana la de más a la izquierda. */
export const TOLERANCIA = 24

export type Posicion = { columna: number; y: number }

/**
 * `alturas` son las de cada pieza (foto y pie), medidas. Ninguna pieza empieza más de `tolerancia` píxeles por encima
 * de la anterior, y el resultado de un prefijo no cambia al añadir piezas.
 */
export function repartir(
  alturas: readonly number[],
  columnas: number,
  separacion: number,
  tolerancia = TOLERANCIA,
): { posiciones: Posicion[]; alto: number } {
  const fondos = new Array<number>(columnas).fill(0)
  const posiciones = alturas.map((altura) => {
    const limite = Math.min(...fondos) + tolerancia
    const columna = fondos.findIndex((fondo) => fondo <= limite)
    const y = fondos[columna]!
    fondos[columna] = y + altura + separacion
    return { columna, y }
  })
  return { posiciones, alto: alturas.length ? Math.max(...fondos) - separacion : 0 }
}

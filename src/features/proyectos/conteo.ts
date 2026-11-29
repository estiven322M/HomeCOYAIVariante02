import type { Proyecto } from '@/content/es/proyectos'
import type { Presencia } from '@/content/territorio'

/** «4 resguardos · 2 cabildos», calculado de los datos; omite lo que el municipio no tiene. */
export function conteo(p: Presencia, palabras: Proyecto['resguardos']['conteo']) {
  return (['resguardos', 'cabildos'] as const)
    .filter((tipo) => p[tipo].length)
    .map((tipo) => `${p[tipo].length} ${p[tipo].length === 1 ? palabras[tipo].uno : palabras[tipo].varios}`)
    .join(' · ')
}

// Qué fotos muestra un filtro y qué ofrece el selector de año o evento.
import type { Tema } from '@/content/galeria'
import type { FiltroGaleria } from '@/shared/lib/galeria-url'
import type { FotoPublicada } from '@/features/galeria/fotos'

export type Filtro = FiltroGaleria<Tema>

export const filtrar = (fotos: readonly FotoPublicada[], { tema, anio, evento }: Filtro) =>
  fotos.filter((f) => (!tema || f.tema === tema) && (!anio || f.anio === anio) && (!evento || f.evento?.id === evento))

export const eventosDe = (fotos: readonly FotoPublicada[]) => [
  ...new Map(fotos.flatMap((f) => (f.evento ? [[f.evento.id, f.evento.nombre] as const] : []))),
]

/** Valor de la opción del selector: `anio:2025`, `evento:<id>` o vacío (todos). */
export const valorDeFecha = ({ anio, evento }: Filtro) => (evento ? `evento:${evento}` : anio ? `anio:${anio}` : '')

export function fechaDeValor(valor: string): Pick<Filtro, 'anio' | 'evento'> {
  const [tipo, ...resto] = valor.split(':')
  const dato = resto.join(':')
  if (tipo === 'anio') return { anio: Number(dato) }
  return tipo === 'evento' ? { evento: dato } : {}
}

/**
 * Opciones del selector: los años con fotos (del más reciente al más antiguo) y los eventos. Si la URL pide un año sin
 * fotos, se añade, para que el selector diga lo que se está filtrando. Vacía = no hay selector.
 */
export function opcionesDeFecha(fotos: readonly FotoPublicada[], filtro: Filtro) {
  const anios = new Set(fotos.flatMap((f) => f.anio ?? []))
  if (filtro.anio) anios.add(filtro.anio)
  return [
    ...[...anios].sort((a, b) => b - a).map((anio) => ({ valor: `anio:${anio}`, nombre: String(anio) })),
    ...eventosDe(fotos).map(([id, nombre]) => ({ valor: `evento:${id}`, nombre })),
  ]
}

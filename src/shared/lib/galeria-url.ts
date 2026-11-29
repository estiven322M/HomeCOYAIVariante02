// Los filtros de la Galería en la URL. Los parámetros y sus valores son los mismos en español e inglés (así el selector
// de idioma conserva el filtro). Está en shared para que otras páginas (p. ej. Eventos) puedan enlazar a la Galería
// filtrada sin importar su feature.
import { pathFor } from '@/shared/i18n/routes'

/** Los parámetros de filtro. El script de <head> (galeria-boot.ts) y `leerFiltro` leen estos mismos. */
export const PARAMETROS_FILTRO = ['tema', 'anio', 'evento'] as const
const [TEMA, ANIO, EVENTO] = PARAMETROS_FILTRO

/** `anio` y `evento` son excluyentes: es un solo selector. */
export type FiltroGaleria<Tema extends string = string> = { tema?: Tema; anio?: number; evento?: string }

/** `?tema=territorio&anio=2025`, o una cadena vacía sin filtros. Con evento, el año no se escribe. */
export function consultaDe({ tema, anio, evento }: FiltroGaleria): string {
  const params = new URLSearchParams()
  if (tema) params.set(TEMA, tema)
  if (evento) params.set(EVENTO, evento)
  else if (anio) params.set(ANIO, String(anio))
  const consulta = params.toString()
  return consulta ? `?${consulta}` : ''
}

/** Enlace a la Galería filtrada; con filtro, directo a las fotos (`#fotos`). */
export function enlaceGaleria(lang: Parameters<typeof pathFor>[1], filtro: FiltroGaleria): string {
  const consulta = consultaDe(filtro)
  return pathFor('galeria', lang) + (consulta ? `${consulta}#fotos` : '')
}

/**
 * El filtro de una URL. Un tema o un evento desconocidos se ignoran. Cualquier año de cuatro cifras vale, aunque no
 * tenga fotos (se verá el estado vacío). Con evento conocido, el año se ignora.
 */
export function leerFiltro<Tema extends string>(
  search: string,
  conocidos: { temas: readonly Tema[]; eventos: readonly string[] },
): FiltroGaleria<Tema> {
  const params = new URLSearchParams(search)
  const tema = conocidos.temas.find((t) => t === params.get(TEMA))
  const evento = conocidos.eventos.find((e) => e === params.get(EVENTO))
  const anio = params.get(ANIO) ?? ''
  return {
    ...(tema && { tema }),
    ...(evento ? { evento } : /^[1-9]\d{3}$/.test(anio) && { anio: Number(anio) }),
  }
}

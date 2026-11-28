// Fotos de la Galería: los datos que NO dependen del idioma (archivo, tema, año o evento y tamaño), una sola vez para
// que español e inglés no se desincronicen. El texto alternativo, el pie y el lugar de cada `id` van en
// content/{es,en}/galeria.ts; el typecheck exige que estén en los dos. Hoy no hay fotos elegidas: la lista está vacía y
// la página lo contempla.
// Este módulo no importa nada: también puede cargarlo Node fuera de Vite (`pnpm images galeria`).

/** Temas de los filtros, en el orden de los chips. El valor es el de `?tema=` en los dos idiomas. */
export const TEMAS = ['territorio', 'encuentros', 'medicina', 'lengua', 'comunidad'] as const
export type Tema = (typeof TEMAS)[number]

/** Anchos de las miniaturas de la cuadrícula (px). Nunca se amplía: un original más angosto da su propio ancho. */
export const ANCHOS_MINIATURA = [400, 800] as const
/** Lado mayor máximo de la versión grande, la del visor (px). */
export const LADO_GRANDE = 1600

export type FotoGaleria = {
  id: string
  /** Nombre base de los derivados: `public/galeria/<archivo>-400.webp`, `-800.webp` y `-grande.webp`. */
  archivo: string
  tema: Tema
  /** Año de la foto, si se sabe. */
  anio?: number
  /** Id del evento, si es de uno; su nombre va en content/{es,en}/galeria.ts. */
  evento?: string
  /** Tamaño de la versión grande (px): da la proporción real. */
  ancho: number
  alto: number
}

/** En el orden en que se publican. */
export const FOTOS = [] as const satisfies readonly FotoGaleria[]

export type FotoId = (typeof FOTOS)[number]['id']
type EventoDe<F> = F extends { evento: infer E extends string } ? E : never
export type EventoGaleriaId = EventoDe<(typeof FOTOS)[number]>

/** Las cinco fotos del collage de la cabecera, por columnas (1 + 2 + 2). Con menos de cinco no hay collage. */
export const COLLAGE = [] as const satisfies readonly FotoId[]

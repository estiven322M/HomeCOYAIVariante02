// Forma de una foto lista para mostrar, y cómo se arma a partir de los datos y los textos de `content`.
import { ANCHOS_MINIATURA, type FotoGaleria, type Tema } from '@/content/galeria'
import type { TextoFotoGaleria } from '@/content/es/galeria'

export type FotoPublicada = TextoFotoGaleria & {
  id: string
  tema: Tema
  anio?: number
  evento?: { id: string; nombre: string }
  /** De menor a mayor; `ancho` es el real del archivo (el descriptor `w` del srcset). */
  miniaturas: readonly { src: string; ancho: number }[]
  /** La del visor y la del enlace sin JavaScript. */
  grande: { src: string; ancho: number; alto: number }
}

export function publicarFoto(foto: FotoGaleria, texto: TextoFotoGaleria, nombreEvento?: string): FotoPublicada {
  const base = `/galeria/${foto.archivo}`
  const miniaturas: { src: string; ancho: number }[] = []
  for (const max of ANCHOS_MINIATURA) {
    const ancho = Math.min(max, foto.ancho)
    if (!miniaturas.some((m) => m.ancho === ancho)) miniaturas.push({ src: `${base}-${max}.webp`, ancho })
  }
  return {
    ...texto,
    id: foto.id,
    tema: foto.tema,
    anio: foto.anio,
    evento: foto.evento && nombreEvento ? { id: foto.evento, nombre: nombreEvento } : undefined,
    miniaturas,
    grande: { src: `${base}-grande.webp`, ancho: foto.ancho, alto: foto.alto },
  }
}

export const srcSetDe = (foto: FotoPublicada) => foto.miniaturas.map((m) => `${m.src} ${m.ancho}w`).join(', ')

/** «tema · lugar · año o evento»; lo que falte se omite. */
export const metaDe = (foto: FotoPublicada, tema: string) =>
  [tema, foto.lugar, foto.evento?.nombre ?? foto.anio].filter(Boolean).join(' · ')

// De dónde salen los datos de la Galería: el contenido publicado. El build de demostración (solo local) sustituye este
// módulo por fuente.demo.ts (ver vite.config.ts). Impórtalo siempre como `@/features/galeria/fuente`.
import { COLLAGE, FOTOS, type FotoGaleria } from '@/content/galeria'
import type { TextoFotoGaleria } from '@/content/es/galeria'
import { useLang } from '@/shared/i18n'
import { publicarFoto, type FotoPublicada } from '@/features/galeria/fotos'

/** Las fotos con sus textos en el idioma actual, en el orden de publicación. */
export function useFotos(): FotoPublicada[] {
  const { galeria } = useLang().t
  const textos: Record<string, TextoFotoGaleria | undefined> = galeria.fotos
  const eventos: Record<string, string | undefined> = galeria.eventos
  // El typecheck exige textos para cada id en los dos idiomas.
  return (FOTOS as readonly FotoGaleria[]).flatMap((foto) => {
    const texto = textos[foto.id]
    return texto ? [publicarFoto(foto, texto, foto.evento ? eventos[foto.evento] : undefined)] : []
  })
}

/** Ids de las fotos del collage de la cabecera. */
export function useCollage(): readonly string[] {
  return COLLAGE
}

/** Pendientes de la organización: vacías, no se muestran. */
export function useBajada(): string {
  return useLang().t.galeria.hero.lead
}

export function useFraseLlamado(): string {
  return useLang().t.galeria.llamado.text
}

import { useRef } from 'react'
import { useLang } from '@/shared/i18n'
import { metaDe, srcSetDe, type FotoPublicada } from '@/features/galeria/fotos'
import { useMosaico } from '@/features/galeria/useMosaico'

/**
 * La cuadrícula: dos columnas, tres desde `lg`, con la proporción real de cada foto. Cada miniatura es un enlace a la
 * versión grande (un archivo, no una página): sin JavaScript se abre sola; con él, un clic abre el visor. En móvil, bajo la foto solo va el pie corto.
 */
export function Mosaico({ fotos, onAbrir }: { fotos: readonly FotoPublicada[]; onAbrir?: (id: string) => void }) {
  const temas = useLang().t.galeria.filtros.temas
  const ref = useRef<HTMLUListElement>(null)
  useMosaico(ref, fotos.map((f) => f.id).join(' '))

  return (
    <ul
      ref={ref}
      className="relative grid grid-cols-2 items-start gap-x-3 gap-y-5 md:gap-x-6 md:gap-y-8 lg:grid-cols-3"
    >
      {fotos.map((foto) => (
        <li key={foto.id} data-foto={foto.id}>
          <figure className="group">
            <a
              href={foto.grande.src}
              onClick={(e) => {
                // El clic con otro botón o con teclas sigue siendo un enlace (otra pestaña, descargar…).
                if (!onAbrir || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return
                e.preventDefault()
                onAbrir(foto.id)
              }}
              className="block bg-tierra-suave"
            >
              <img
                src={foto.miniaturas[0]?.src}
                srcSet={srcSetDe(foto)}
                sizes="(min-width: 1152px) 352px, (min-width: 1024px) 31vw, 50vw"
                width={foto.grande.ancho}
                height={foto.grande.alto}
                alt={foto.alt}
                loading="lazy"
                decoding="async"
                // La proporción también vale si la imagen no llega: el mosaico no depende de que cargue.
                style={{ aspectRatio: `${foto.grande.ancho} / ${foto.grande.alto}` }}
                className="h-auto w-full transition-opacity group-hover:opacity-90 motion-reduce:transition-none"
              />
            </a>
            <figcaption className={`mt-2 md:mt-3 ${foto.pie ? '' : 'max-md:hidden'}`}>
              {foto.pie && (
                <p className="font-serif text-body-sm font-light leading-[1.35] underline-offset-4 group-hover:underline md:text-body md:leading-[1.35]">
                  {foto.pie}
                </p>
              )}
              <p className="mt-1 text-caption tracking-[0.04em] text-carbon/78 max-md:hidden">
                {metaDe(foto, temas[foto.tema])}
              </p>
            </figcaption>
          </figure>
        </li>
      ))}
    </ul>
  )
}

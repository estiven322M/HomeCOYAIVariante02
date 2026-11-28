import { useLang } from '@/shared/i18n'
import { SubTitle } from '@/shared/ui/SubTitle'
import { srcSetDe, type FotoPublicada } from '@/features/galeria/fotos'
import { useBajada, useCollage, useFotos } from '@/features/galeria/fuente'

/** Columnas del collage: cuántas fotos lleva cada una. La tercera solo se ve en escritorio. */
const COLUMNAS = [
  { desde: 0, hasta: 1, clase: 'lg:pt-12' },
  { desde: 1, hasta: 3, clase: '' },
  { desde: 3, hasta: 5, clase: 'max-lg:hidden lg:pt-6' },
]

/**
 * Cabecera: título y, si hay cinco fotos para él, el collage. Las fotos del collage son decorativas (`alt=""`) y no son
 * enlaces: todas están en la cuadrícula. La bajada depende de la organización y, vacía, no se muestra. Las props
 * permiten probarla.
 */
export function GaleriaHero(props: { fotos?: readonly FotoPublicada[]; collage?: readonly string[]; bajada?: string }) {
  const c = useLang().t.galeria.hero
  const publicadas = useFotos()
  const ids = useCollage()
  const publicada = useBajada()
  const fotos = props.fotos ?? publicadas
  const bajada = props.bajada ?? publicada
  const elegidas = (props.collage ?? ids).flatMap((id) => fotos.find((f) => f.id === id) ?? [])
  const collage = elegidas.length === 5 ? elegidas : null

  return (
    <section className="bg-arena pb-12 pt-28 lg:pb-24 lg:pt-40">
      <div
        className={`mx-auto grid max-w-6xl gap-8 px-6 ${collage ? 'lg:grid-cols-[5fr_7fr] lg:items-center lg:gap-16' : ''}`}
      >
        <div>
          <SubTitle label={c.eyebrow} />
          <h1 className="mt-5 font-serif text-display-sm font-light leading-none tracking-[-0.025em] md:text-display md:leading-none">
            {c.title}
          </h1>
          {bajada && (
            <p className="mt-5 max-w-md font-serif text-lead-sm font-light italic leading-[1.4] text-carbon/85 md:text-lead md:leading-[1.4]">
              {bajada}
            </p>
          )}
        </div>
        {collage && (
          <div data-collage className="grid grid-cols-2 items-start gap-2.5 lg:grid-cols-[1fr_1.25fr_0.9fr] lg:gap-4">
            {COLUMNAS.map(({ desde, hasta, clase }) => (
              <div key={desde} className={`flex flex-col gap-2.5 lg:gap-4 ${clase}`}>
                {collage.slice(desde, hasta).map((foto) => (
                  <img
                    key={foto.id}
                    src={foto.miniaturas[foto.miniaturas.length - 1]?.src}
                    srcSet={srcSetDe(foto)}
                    sizes="(min-width: 1024px) 240px, 50vw"
                    width={foto.grande.ancho}
                    height={foto.grande.alto}
                    alt=""
                    // La columna oculta en móvil no se descarga allí.
                    loading={desde === 3 ? 'lazy' : undefined}
                    decoding="async"
                    className="h-auto w-full bg-tierra-suave"
                  />
                ))}
              </div>
            ))}
          </div>
        )}
      </div>
    </section>
  )
}

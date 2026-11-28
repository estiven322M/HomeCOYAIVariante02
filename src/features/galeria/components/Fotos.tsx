import { useLang, usePathFor } from '@/shared/i18n'
import { Button } from '@/shared/ui/Button'
import { Aviso } from '@/features/galeria/components/Aviso'
import type { FotoPublicada } from '@/features/galeria/fotos'
import { useFotos } from '@/features/galeria/fuente'

/** La sección de las fotos. Sin ninguna publicada, un aviso que lleva a Eventos. `fotos` permite probarla. */
export function Fotos({ fotos }: { fotos?: readonly FotoPublicada[] }) {
  const { t } = useLang()
  const pathFor = usePathFor()
  const publicadas = useFotos()
  if ((fotos ?? publicadas).length > 0) return null
  const c = t.galeria.sinFotos

  return (
    <div className="bg-arena-clara py-14 lg:py-24">
      <div className="mx-auto max-w-6xl px-6">
        <Aviso title={c.title} text={c.text}>
          <Button href={pathFor('eventos')} variant="dark">
            {c.eventos}
          </Button>
        </Aviso>
      </div>
    </div>
  )
}

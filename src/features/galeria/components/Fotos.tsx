import { useEffect, useRef, useState } from 'react'
import { useHydrated } from '@/shared/hooks/useHydrated'
import { useLang, usePathFor } from '@/shared/i18n'
import { Button } from '@/shared/ui/Button'
import { Aviso } from '@/features/galeria/components/Aviso'
import { Mosaico } from '@/features/galeria/components/Mosaico'
import type { FotoPublicada } from '@/features/galeria/fotos'
import { useFotos } from '@/features/galeria/fuente'

/** Fotos por tanda: completa filas parejas con dos y con tres columnas. */
export const TANDA = 12

/**
 * La sección de las fotos. El HTML prerenderizado las trae todas (sin JavaScript se ven todas); tras hidratar se
 * muestran por tandas. Sin ninguna publicada, un aviso que lleva a Eventos. `fotos` permite probarla.
 */
export function Fotos(props: { fotos?: readonly FotoPublicada[] }) {
  const { t } = useLang()
  const pathFor = usePathFor()
  const publicadas = useFotos()
  const fotos = props.fotos ?? publicadas
  const hydrated = useHydrated()
  const [limite, setLimite] = useState(TANDA)
  const raiz = useRef<HTMLDivElement>(null)
  /** Posición de la primera foto de la última tanda, si el foco debe ir a ella porque el botón desaparece. */
  const enfocar = useRef<number | null>(null)

  useEffect(() => {
    if (enfocar.current === null) return
    raiz.current?.querySelectorAll<HTMLElement>('[data-foto] a')[enfocar.current]?.focus()
    enfocar.current = null
  }, [limite])

  if (fotos.length === 0) {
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

  const visibles = hydrated ? fotos.slice(0, limite) : fotos
  const cargarMas = () => {
    if (limite + TANDA >= fotos.length) enfocar.current = visibles.length
    setLimite(limite + TANDA)
  }

  return (
    <div id="fotos" ref={raiz} className="anchor-section bg-arena-clara pb-12 pt-8 lg:pb-28 lg:pt-18">
      <div className="mx-auto max-w-6xl px-6">
        <Mosaico fotos={visibles} />
        {visibles.length < fotos.length && (
          // Sin anclaje de desplazamiento: al añadir fotos, la página no se mueve para seguir al botón.
          <div className="mt-8 flex items-center gap-6 [overflow-anchor:none] md:mt-12">
            <div aria-hidden className="rombos-separador w-20 opacity-100 max-md:hidden" />
            <div className="flex flex-col max-md:w-full">
              <Button onClick={cargarMas} variant="outline" arrow={false}>
                {t.galeria.mas}
              </Button>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}

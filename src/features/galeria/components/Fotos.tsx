import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { useLocation, useNavigate } from 'react-router'
import { TEMAS } from '@/content/galeria'
import { useHydrated } from '@/shared/hooks/useHydrated'
import { useLang, usePathFor } from '@/shared/i18n'
import { descubrirFiltrado } from '@/shared/lib/galeria-boot'
import { consultaDe, leerFiltro } from '@/shared/lib/galeria-url'
import type { EstadoInterfaz } from '@/shared/lib/navegacion'
import { Button } from '@/shared/ui/Button'
import { Aviso } from '@/features/galeria/components/Aviso'
import { Filtros } from '@/features/galeria/components/Filtros'
import { Mosaico } from '@/features/galeria/components/Mosaico'
import { SinResultados } from '@/features/galeria/components/SinResultados'
import { Visor } from '@/features/galeria/components/Visor'
import { eventosDe, filtrar, opcionesDeFecha, type Filtro } from '@/features/galeria/filtros'
import type { FotoPublicada } from '@/features/galeria/fotos'
import { useFotos } from '@/features/galeria/fuente'
import { useVisor } from '@/features/galeria/useVisor'

/** Fotos por tanda: completa filas parejas con dos y con tres columnas. */
export const TANDA = 12

/** Sin JavaScript los filtros no harían nada: no se muestran (se ven todas las fotos). */
const SIN_JAVASCRIPT = '<style>[data-filtros]{display:none}</style>'

/**
 * La sección de las fotos: filtros (en la URL), contador y cuadrícula por tandas. El HTML prerenderizado trae todas las
 * fotos y no conoce la URL: los filtros y las tandas se aplican después de hidratar. Sin ninguna foto publicada, un
 * aviso que lleva a Eventos. `fotos` permite probarla.
 */
export function Fotos(props: { fotos?: readonly FotoPublicada[] }) {
  const { t } = useLang()
  const pathFor = usePathFor()
  const publicadas = useFotos()
  const fotos = props.fotos ?? publicadas
  const hydrated = useHydrated()
  const { pathname, search } = useLocation()
  const navigate = useNavigate()

  const filtro: Filtro = hydrated
    ? leerFiltro(search, { temas: TEMAS, eventos: eventosDe(fotos).map(([id]) => id) })
    : {}
  const clave = consultaDe(filtro)
  const filtradas = filtrar(fotos, filtro)

  const [tanda, setTanda] = useState({ clave, limite: TANDA })
  const limite = tanda.clave === clave ? tanda.limite : TANDA
  /** El contador se anuncia solo tras una acción del visitante, no al cargar. */
  const [anunciar, setAnunciar] = useState(false)
  const raiz = useRef<HTMLDivElement>(null)
  const todo = useRef<HTMLButtonElement>(null)
  /** Posición de la primera foto de la última tanda, si el foco debe ir a ella porque el botón desaparece. */
  const enfocar = useRef<number | null>(null)
  /** Recorre todas las fotos del filtro, también las de tandas sin cargar. */
  const visor = useVisor(filtradas, raiz)

  // Antes del pintado y con la cuadrícula ya filtrada y colocada (los efectos de Mosaico van antes).
  useLayoutEffect(() => {
    if (hydrated) descubrirFiltrado()
  }, [hydrated])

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

  const visibles = hydrated ? filtradas.slice(0, limite) : filtradas
  const { conteo } = t.galeria
  const plantilla = filtradas.length === 0 ? conteo.ninguna : filtradas.length === 1 ? conteo.una : conteo.varias
  const contador = plantilla.replace('{visibles}', String(visibles.length)).replace('{total}', String(filtradas.length))

  /** Filtrar reemplaza la entrada del historial, sin mover la página ni el foco (ver shared/lib/navegacion.ts). */
  const aplicar = (nuevo: Filtro) => {
    setAnunciar(true)
    setTanda({ clave: consultaDe(nuevo), limite: TANDA })
    const state: EstadoInterfaz = { enSitio: true }
    void navigate({ pathname, search: consultaDe(nuevo) }, { replace: true, preventScrollReset: true, state })
  }
  const verTodas = () => {
    aplicar({})
    todo.current?.focus() // este botón desaparece: el foco pasa al chip «Todo»
  }
  const cargarMas = () => {
    setAnunciar(true)
    if (limite + TANDA >= filtradas.length) enfocar.current = visibles.length
    setTanda({ clave, limite: limite + TANDA })
  }

  return (
    <div id="fotos" ref={raiz} className="scroll-mt-(--header-h) bg-arena-clara pb-12 pt-8 lg:pb-28 lg:pt-18">
      <noscript dangerouslySetInnerHTML={{ __html: SIN_JAVASCRIPT }} />
      <div className="mx-auto max-w-6xl px-6">
        <div data-filtros className="mb-5 md:mb-10">
          <Filtros filtro={filtro} opciones={opcionesDeFecha(fotos, filtro)} onChange={aplicar} todoRef={todo} />
          <p data-espera-filtro className="mt-4 text-[0.8125rem] text-carbon/78 md:mt-5">
            {contador}
          </p>
          <p role="status" className="sr-only">
            {anunciar ? contador : ''}
          </p>
        </div>
        <div data-espera-filtro>
          {filtradas.length === 0 ? (
            <SinResultados onVerTodas={verTodas} />
          ) : (
            <Mosaico fotos={visibles} onAbrir={visor.abrir} />
          )}
          {visibles.length < filtradas.length && (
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
      {visor.abierta && (
        <Visor fotos={filtradas} foto={visor.abierta} onCambiar={visor.cambiar} onCerrar={visor.cerrar} />
      )}
    </div>
  )
}

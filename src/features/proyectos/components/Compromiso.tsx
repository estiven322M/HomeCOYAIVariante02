import { useRef } from 'react'
import type { Proyecto } from '@/content/es/proyectos'
import { useDialogoEnHistorial } from '@/shared/hooks/useDialogoEnHistorial'
import { useHydrated } from '@/shared/hooks/useHydrated'
import { useLang } from '@/shared/i18n'
import { SubTitle } from '@/shared/ui/SubTitle'
import { TextoCorrido } from '@/shared/ui/TextoCorrido'
import { FichaDialogo } from './FichaDialogo'
import { IconoReferencia } from './iconos'
import { sinCortarRangos } from './rangos'

type Referencia = Proyecto['compromiso']['refs'][number]

const TARJETA =
  'group flex h-full w-full cursor-pointer flex-col items-start border border-huito/15 bg-arena-clara p-4 text-left transition-colors hover:border-huito/60 hover:bg-calido focus-visible:border-huito/60 focus-visible:outline-huito motion-reduce:transition-none sm:p-6'

/** Icono, título y el rótulo que dice qué abre la tarjeta. Solo elementos de línea: va dentro de un botón. */
function Contenido({ referencia, accion }: { referencia: Referencia; accion: string }) {
  return (
    <>
      <span className="block text-chagra">
        <IconoReferencia name={referencia.icon} />
      </span>
      <span className="mt-5 block font-serif text-body text-huito sm:text-lead-sm">
        {sinCortarRangos(referencia.title)}
      </span>
      <span className="mt-auto block pt-5 text-ui font-medium text-chagra-oscura underline-offset-4 group-hover:underline group-focus-visible:underline">
        {accion}{' '}
        <span
          aria-hidden
          className="inline-block transition-transform group-hover:translate-x-1 motion-reduce:transition-none"
        >
          →
        </span>
      </span>
    </>
  )
}

/**
 * Una tarjeta del marco de protección: toda ella es un botón que abre su ficha. En el HTML prerenderizado (y por tanto
 * sin JavaScript) es un enlace directo al PDF.
 */
function Tarjeta({ referencia, onAbrir }: { referencia: Referencia; onAbrir: (id: string) => void }) {
  const c = useLang().t.proyectos.fichas
  const hydrated = useHydrated()
  if (!hydrated) {
    const { href, enEspanol, texto = c.leerPdf } = referencia.ficha.pdf
    return (
      <a href={href} className={TARJETA}>
        <Contenido referencia={referencia} accion={enEspanol ? `${texto}, ${c.enEspanol}` : texto} />
      </a>
    )
  }
  return (
    <button type="button" aria-haspopup="dialog" onClick={() => onAbrir(referencia.id)} className={TARJETA}>
      <Contenido referencia={referencia} accion={c.ver} />
    </button>
  )
}

/**
 * «Nuestro compromiso»: la entradilla es texto corrido (justificado) y las referencias del marco de protección van a
 * la izquierda, con iconos decorativos; cada una abre su ficha. Zona clara con el patrón lateral (la envuelve
 * `Proyectos`).
 */
export function Compromiso({ data }: { data: Proyecto['compromiso'] }) {
  const lista = useRef<HTMLUListElement>(null)
  const ficha = useDialogoEnHistorial(data.refs, (id) =>
    lista.current?.querySelector<HTMLElement>(`[data-ficha="${id}"] button`),
  )

  return (
    <section className="px-6 pb-28 pt-12">
      <div className="mx-auto max-w-6xl">
        <SubTitle label={data.label} />
        <h2 className="mt-8 font-serif text-title-sm font-light text-huito md:text-title">{data.title}</h2>
        <TextoCorrido className="mt-8 max-w-3xl text-body text-huito/80">{data.intro}</TextoCorrido>
        <ul ref={lista} className="mt-12 grid grid-cols-2 gap-4 lg:grid-cols-4">
          {data.refs.map((r) => (
            <li key={r.id} data-ficha={r.id}>
              <Tarjeta referencia={r} onAbrir={ficha.abrir} />
            </li>
          ))}
        </ul>
      </div>
      {ficha.abierto && (
        <FichaDialogo titulo={ficha.abierto.title} ficha={ficha.abierto.ficha} onCerrar={ficha.cerrar} />
      )}
    </section>
  )
}

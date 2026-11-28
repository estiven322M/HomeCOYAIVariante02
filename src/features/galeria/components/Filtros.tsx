import { useId, type Ref } from 'react'
import { TEMAS, type Tema } from '@/content/galeria'
import { useLang } from '@/shared/i18n'
import { Diamond } from '@/shared/ui/Diamond'
import { fechaDeValor, valorDeFecha, type Filtro } from '@/features/galeria/filtros'
import { useFilaDesplazable } from '@/features/galeria/useFilaDesplazable'

/**
 * Chips de tema y selector de año o evento (sin opciones, no hay selector). En móvil los chips van en una fila que se
 * desplaza, con un degradado en el lado donde quedan más. `todoRef` permite devolver el foco al chip «Todo».
 */
export function Filtros({
  filtro,
  opciones,
  onChange,
  todoRef,
}: {
  filtro: Filtro
  opciones: readonly { valor: string; nombre: string }[]
  onChange: (filtro: Filtro) => void
  todoRef?: Ref<HTMLButtonElement>
}) {
  const c = useLang().t.galeria.filtros
  const id = useId()
  const fila = useFilaDesplazable()
  const chips: { tema: Tema | undefined; nombre: string }[] = [
    { tema: undefined, nombre: c.todo },
    ...TEMAS.map((tema) => ({ tema, nombre: c.temas[tema] })),
  ]

  return (
    <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between md:gap-8">
      <div className="min-w-0">
        <p aria-hidden className="mb-2.5 text-caption uppercase tracking-[0.15em] text-carbon/78 max-md:hidden">
          {c.tema}
        </p>
        <div ref={fila} role="group" aria-label={c.grupo} className="galeria-chips flex gap-2 md:flex-wrap">
          {chips.map(({ tema, nombre }) => {
            const activo = filtro.tema === tema
            return (
              <button
                key={tema ?? 'todo'}
                ref={tema ? undefined : todoRef}
                type="button"
                aria-pressed={activo}
                onClick={() => onChange({ ...filtro, tema })}
                className={`inline-flex min-h-11 shrink-0 cursor-pointer items-center whitespace-nowrap rounded-full border px-[18px] text-ui font-medium ${
                  activo
                    ? 'border-huito bg-huito text-calido'
                    : 'border-carbon/35 text-carbon hover:border-carbon hover:bg-carbon/5'
                }`}
              >
                {activo && <Diamond className="mr-2.5 size-[7px] bg-ocre" />}
                {nombre}
              </button>
            )
          })}
        </div>
      </div>
      {opciones.length > 0 && (
        <div className="flex flex-col gap-1.5 md:w-60 md:shrink-0">
          <label htmlFor={id} className="text-caption uppercase tracking-[0.15em] text-carbon/78">
            {c.anio}
          </label>
          <div className="relative">
            <select
              id={id}
              value={valorDeFecha(filtro)}
              onChange={(e) => onChange({ tema: filtro.tema, ...fechaDeValor(e.target.value) })}
              className="min-h-11 w-full cursor-pointer appearance-none rounded border border-carbon/35 bg-calido pl-3.5 pr-10 text-ui text-carbon"
            >
              <option value="">{c.todos}</option>
              {opciones.map((o) => (
                <option key={o.valor} value={o.valor}>
                  {o.nombre}
                </option>
              ))}
            </select>
            <svg
              aria-hidden
              viewBox="0 0 12 8"
              className="pointer-events-none absolute right-3.5 top-1/2 h-2 w-3 -translate-y-1/2"
            >
              <path d="M1 1l5 5 5-5" fill="none" stroke="currentColor" strokeWidth="1.5" />
            </svg>
          </div>
        </div>
      )}
    </div>
  )
}

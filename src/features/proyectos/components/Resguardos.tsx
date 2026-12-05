import { useLayoutEffect, useState } from 'react'
import { flushSync } from 'react-dom'
import type { Proyecto } from '@/content/es/proyectos'
import { MUNICIPIOS, PRESENCIA, type Presencia } from '@/content/territorio'
import { LeyendaMapa } from '@/features/proyectos/components/LeyendaMapa'
import { MapaPutumayo } from '@/features/proyectos/components/MapaPutumayo'
import { conteo } from '@/features/proyectos/conteo'
import { Diamond } from '@/shared/ui/Diamond'
import { Disclosure, PlusMinus } from '@/shared/ui/Disclosure'
import { prefersReducedMotion } from '@/shared/lib/reduced-motion'
import { SubTitle } from '@/shared/ui/SubTitle'

type Textos = Proyecto['resguardos']

/**
 * «Resguardos y cabildos»: lista y mapa en paralelo (en una columna, el mapa arriba). La lista es un acordeón por
 * municipio, con uno solo abierto a la vez y todos cerrados al cargar; el mapa destaca el municipio abierto. El HTML
 * del servidor (y el primer render del cliente) sale con TODOS abiertos: sin JavaScript se ve la lista completa. Tras
 * hidratar, antes de pintar, se cierran. Va en la zona clara con el patrón lateral (la envuelve `Proyectos`).
 */
export function Resguardos({ slug, data }: { slug: string; data: Textos }) {
  const [abierto, setAbierto] = useState<Presencia['municipio'] | 'todos' | null>('todos')
  // Decisión «solo de cliente tras hidratar»: el HTML estático muestra la lista completa.
  // eslint-disable-next-line react-hooks/set-state-in-effect
  useLayoutEffect(() => setAbierto(null), [])
  const presencia = PRESENCIA[slug]
  if (!presencia) return null

  /** Desde el mapa solo se abre. Con clic o toque, además, se desplaza lo mínimo para que se vea el panel. */
  const elegirEnMapa = (id: Presencia['municipio'], medio: 'cursor' | 'clic') => {
    flushSync(() => setAbierto(id))
    if (medio !== 'clic') return
    document
      .getElementById(`municipio-${id}-panel`)
      ?.closest('li')
      ?.scrollIntoView?.({ block: 'nearest', behavior: prefersReducedMotion() ? 'instant' : 'smooth' })
  }
  return (
    <section className="px-6 py-24">
      <div className="mx-auto max-w-6xl">
        <SubTitle label={data.label} />
        <h2 className="mt-8 font-serif text-title-sm font-light text-huito md:text-title">{data.title}</h2>
        <div className="mt-12 grid items-start gap-10 lg:grid-cols-[5fr_7fr] lg:gap-16">
          {/* El mapa va antes en el HTML (en una columna se ve arriba) y no tiene nada enfocable. */}
          <figure className="-mx-6 border-y border-huito/15 bg-arena-clara px-2 py-4 lg:order-2 lg:mx-0 lg:border lg:p-7">
            <div className="mx-auto max-w-[640px]">
              <MapaPutumayo
                titulo={data.mapa.titulo}
                descripcion={data.mapa.desc}
                rio={data.mapa.rio}
                pais={data.mapa.pais}
                seleccionado={abierto === 'todos' ? null : abierto}
                alElegir={elegirEnMapa}
              />
            </div>
            <LeyendaMapa data={data.mapa} />
          </figure>
          <ul className="border-b border-huito/20 lg:order-1">
            {presencia.map((p) => {
              const open = abierto === 'todos' || abierto === p.municipio
              return (
                <li key={p.municipio} className="scroll-mt-24 border-t border-huito/20">
                  <Disclosure
                    id={`municipio-${p.municipio}`}
                    level={3}
                    open={open}
                    onToggle={() => setAbierto(open ? null : p.municipio)}
                    buttonClassName="gap-5 py-4 pr-1 text-huito"
                    header={
                      <>
                        <Diamond className="ml-1 size-3 flex-none bg-chagra" />
                        <span className="block">
                          <span className="block font-serif text-lead font-light md:text-heading">
                            {MUNICIPIOS[p.municipio]}
                          </span>
                          <span className="mt-1 block text-ui text-huito/70">{conteo(p, data.conteo)}</span>
                        </span>
                      </>
                    }
                    indicator={<PlusMinus open={open} redondo />}
                  >
                    <div className="space-y-5 pt-1 pb-6 pl-12">
                      <Grupo titulo={data.grupos.resguardos} nombres={p.resguardos} />
                      <Grupo titulo={data.grupos.cabildos} nombres={p.cabildos} />
                    </div>
                  </Disclosure>
                </li>
              )
            })}
          </ul>
        </div>
      </div>
    </section>
  )
}

/** Un grupo rotulado dentro del panel de un municipio; si no tiene nombres, no sale. */
function Grupo({ titulo, nombres }: { titulo: string; nombres: string[] }) {
  if (!nombres.length) return null
  return (
    <div>
      <h4 className="text-caption uppercase tracking-[0.3em] text-tierra">{titulo}</h4>
      <ul className="mt-2 space-y-1">
        {nombres.map((n) => (
          <li key={n} className="font-serif text-lead-sm text-huito">
            {n}
          </li>
        ))}
      </ul>
    </div>
  )
}

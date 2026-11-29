import { useLayoutEffect, useState } from 'react'
import type { Proyecto } from '@/content/es/proyectos'
import { MUNICIPIOS, PRESENCIA, type Presencia } from '@/content/territorio'
import { conteo } from '@/features/proyectos/conteo'
import { Diamond } from '@/shared/ui/Diamond'
import { Disclosure, PlusMinus } from '@/shared/ui/Disclosure'
import { SubTitle } from '@/shared/ui/SubTitle'

type Textos = Proyecto['resguardos']

/**
 * «Resguardos y cabildos»: un acordeón por municipio, con uno solo abierto a la vez y todos cerrados al cargar. El HTML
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
  return (
    <section className="px-6 py-24">
      <div className="mx-auto max-w-6xl">
        <SubTitle label={data.label} />
        <h2 className="mt-8 font-serif text-title-sm font-light text-huito md:text-title">{data.title}</h2>
        <ul className="mt-12 border-b border-huito/20">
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

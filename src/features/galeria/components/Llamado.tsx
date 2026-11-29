import { useLang, usePathFor } from '@/shared/i18n'
import { Button } from '@/shared/ui/Button'
import { SubTitle } from '@/shared/ui/SubTitle'
import { useFraseLlamado } from '@/features/galeria/fuente'

/** Llamado final sobre huito. La frase depende de la organización y, vacía, no se muestra. `frase` permite probarla. */
export function Llamado({ frase }: { frase?: string }) {
  const c = useLang().t.galeria.llamado
  const pathFor = usePathFor()
  const publicada = useFraseLlamado()
  const texto = frase ?? publicada

  return (
    <section
      data-espera-filtro
      aria-labelledby="galeria-llamado"
      className="sobre-huito bg-huito py-20 text-calido lg:pb-28 lg:pt-26"
    >
      <div className="mx-auto max-w-6xl px-6">
        <div aria-hidden className="rombos-separador mb-7 w-[100px] opacity-100" />
        <SubTitle label={c.label} light />
        <h2
          id="galeria-llamado"
          className="mt-5 max-w-[40rem] font-serif text-title-sm font-light md:text-[3.25rem] md:leading-[1.08]"
        >
          {c.title}
        </h2>
        {texto && <p className="mt-5 max-w-[34rem] text-body text-calido/85">{texto}</p>}
        <div className="mt-9 flex flex-col gap-3 sm:flex-row">
          <Button href={pathFor('eventos')}>{c.eventos}</Button>
          <Button href={pathFor('colaborar')} variant="ghost">
            {c.colaborar}
          </Button>
        </div>
      </div>
    </section>
  )
}

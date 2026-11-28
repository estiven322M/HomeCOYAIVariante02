import { useLang, usePathFor } from '@/shared/i18n'
import { Button } from '@/shared/ui/Button'
import { Aviso } from '@/features/galeria/components/Aviso'

/** Ninguna foto cumple los filtros. */
export function SinResultados({ onVerTodas }: { onVerTodas: () => void }) {
  const c = useLang().t.galeria.sinResultados
  const pathFor = usePathFor()
  return (
    <Aviso title={c.title} text={c.text}>
      <Button onClick={onVerTodas} variant="dark" arrow={false}>
        {c.verTodas}
      </Button>
      <Button href={pathFor('eventos')} variant="outline">
        {c.eventos}
      </Button>
    </Aviso>
  )
}

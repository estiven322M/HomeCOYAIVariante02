import { Fotos } from '@/features/galeria/components/Fotos'
import { GaleriaHero } from '@/features/galeria/components/GaleriaHero'
import { Llamado } from '@/features/galeria/components/Llamado'
import { PatternZone } from '@/shared/ui/PatternZone'

/** /galeria/ */
export function GaleriaPage() {
  return (
    <>
      <PatternZone>
        <GaleriaHero />
        <Fotos />
      </PatternZone>
      <Llamado />
    </>
  )
}

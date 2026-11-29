// Retratos de la junta directiva, por el `id` de cada integrante (content/{es,en}/nosotros.ts). Derivados de
// `pnpm images junta`. `posicion` es el punto focal dentro de la tarjeta 4:5 (object-position): centra el rostro sin
// cortar la cabeza ni la frente. Con `available: false` la tarjeta muestra las iniciales.
import type { ImageSpec } from '@/shared/ui/FillImage'

export type Retrato = ImageSpec & { posicion: string }

const retrato = (nombre: string, widths: number[], width: number, height: number, posicion: string): Retrato => ({
  available: true,
  base: `/nosotros/junta/${nombre}`,
  widths,
  width,
  height,
  posicion,
})

export const RETRATOS: Record<string, Retrato | undefined> = {
  // Original casi 9:10: sobra a los lados; el rostro está a la izquierda del centro.
  franco: retrato('franco', [240, 480, 720], 720, 789, '28% 50%'),
  // El original ya es el recorte 4:5 a medio cuerpo.
  maria: retrato('maria', [240, 444], 444, 555, '50% 0%'),
  // Original 9:16 con el rostro muy cerca: sobra arriba y abajo; se conserva todo el cabello.
  juanita: retrato('juanita', [240, 480, 720], 720, 1280, '50% 10%'),
}

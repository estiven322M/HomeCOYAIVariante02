// DATOS FICTICIOS para revisar el carrusel de asociados. Solo entran en el build de demostración local
// (`ASOCIADOS_DEMO=1 pnpm build`); `pnpm verify:build` falla si alguno llega al build publicado. No son asociados de la
// organización: el primero es el real y los demás llevan «[EJEMPLO]». Uno tiene un nombre largo (comprueba el ajuste
// en dos líneas) y otro un logo, el título de ÉCOYAI (comprueba que el logo sustituye al nombre sin cambiar la caja).
import type { Asociado } from './asociados'

const ejemplo = (n: number, nombre: string): Asociado => ({
  id: `ejemplo-${n}`,
  nombre: `[EJEMPLO] ${nombre}`,
  url: `https://example.org/asociado-${n}`,
})

export const ASOCIADOS: readonly Asociado[] = [
  { id: 'tao-zen-family', nombre: 'Tao Zen Family', url: 'https://www.taozenfamily.com' },
  ejemplo(2, 'Fundación con un nombre bastante largo'),
  { ...ejemplo(3, 'Con logo'), logo: { src: '/branding/ecoyai_titulo.svg', ancho: 4693, alto: 1040 } },
  ejemplo(4, 'Asociado cuatro'),
  ejemplo(5, 'Asociado cinco'),
  ejemplo(6, 'Asociado seis'),
]

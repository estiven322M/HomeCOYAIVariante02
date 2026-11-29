// DATOS DE EJEMPLO para revisar el diseño. Solo entran en el build de demostración local (`GALERIA_DEMO=1 pnpm build`);
// `pnpm verify:build` falla si un «[EJEMPLO]» llega al build publicado. Los temas, años, lugares y pies son ficticios.
// No añade archivos: usa imágenes que el sitio ya publica en public/.
import type { Tema } from '@/content/galeria'
import { useLang, type Lang } from '@/shared/i18n'
import type { FotoPublicada } from '@/features/galeria/fotos'

type Imagen = { archivos: [src: string, ancho: number][]; alto: number }

/** `<base>-480.webp` y `<base>-900.webp`, en 4:5. */
const salud = (nombre: string): Imagen => ({
  archivos: [
    [`/salud/${nombre}-480.webp`, 480],
    [`/salud/${nombre}-900.webp`, 900],
  ],
  alto: 1125,
})
const unica = (src: string, ancho: number, alto: number): Imagen => ({ archivos: [[src, ancho]], alto })
const slider = (n: number, ancho: number, alto: number) => unica(`/slider/slider${n}.webp`, ancho, alto)

/**
 * [id, imagen, tema, año o 'evento' (sin él, la foto no tiene ninguno), descripción es, descripción en, extras].
 * En `extras`, `P` quita el pie y `L` el lugar: así se ve cómo se omiten.
 */
const DEMO: [string, Imagen, Tema, number | 'evento' | undefined, string, string, string?][] = [
  [
    'baile',
    unica('/video/eventos-poster.jpg', 1024, 576),
    'encuentros',
    2025,
    'Baile bajo una cubierta',
    'Dance under a roof',
  ],
  [
    'retrato',
    {
      archivos: [
        ['/nosotros/junta/franco-480.webp', 480],
        ['/nosotros/junta/franco-720.webp', 720],
      ],
      alto: 789,
    },
    'medicina',
    2025,
    'Retrato de un hombre con collares',
    'Portrait of a man wearing necklaces',
  ],
  [
    'canoa',
    {
      archivos: [
        ['/nosotros/rio-putumayo-640.webp', 640],
        ['/nosotros/rio-putumayo-1280.webp', 1280],
      ],
      alto: 960,
    },
    'territorio',
    2024,
    'Canoa en un río ancho',
    'Canoe on a wide river',
  ],
  ['grupo', slider(2, 1280, 958), 'encuentros', 'evento', 'Grupo reunido bajo un techo', 'Group gathered under a roof'],
  ['corona', slider(9, 960, 1280), 'lengua', 2024, 'Corona de plumas', 'Feather crown'],
  ['arbol', slider(1, 1280, 954), 'comunidad', 2025, 'Grupo junto a un árbol grande', 'Group beside a large tree', 'L'],
  ['olla', salud('practica-1-yage'), 'medicina', 'evento', 'Olla con plantas al fuego', 'Pot of plants over a fire'],
  ['reunion', slider(6, 1280, 960), 'encuentros', 2023, 'Reunión bajo una cubierta', 'Meeting under a roof'],
  [
    'bejuco',
    {
      archivos: [
        ['/nosotros/hero-selva-960.webp', 960],
        ['/nosotros/hero-selva-1920.webp', 1920],
      ],
      alto: 1081,
    },
    'territorio',
    undefined,
    'Bejuco junto a un tronco',
    'Vine beside a tree trunk',
    'PL',
  ],
  ['mayores', slider(5, 927, 682), 'lengua', 2025, 'Dos hombres con collares', 'Two men wearing necklaces'],
  ['pancarta', salud('practica-4-saberes'), 'encuentros', 'evento', 'Mujeres bailando', 'Women dancing', 'P'],
  ['cuatro', slider(3, 1280, 954), 'comunidad', 2024, 'Cuatro hombres de pie', 'Four men standing'],
  ['prado', slider(4, 1280, 959), 'comunidad', 2023, 'Grupo en un prado', 'Group on a lawn'],
  ['escuela', slider(7, 1280, 960), 'territorio', 2023, 'Casa rodeada de vegetación', 'House surrounded by greenery'],
  ['futbol', slider(8, 1280, 960), 'comunidad', 2024, 'Niños jugando fútbol', 'Children playing football'],
  [
    'sanacion',
    salud('practica-2-purgas-banos'),
    'medicina',
    2025,
    'Personas reunidas bajo un techo',
    'People gathered under a roof',
  ],
  [
    'caminata',
    salud('practica-3-botanica'),
    'medicina',
    2024,
    'Personas caminando por la selva',
    'People walking through the forest',
  ],
  [
    'nublado',
    unica('/salud/hero-1260.webp', 1260, 936),
    'territorio',
    2025,
    'Río bajo un cielo nublado',
    'River under a cloudy sky',
  ],
  [
    'sentado',
    {
      archivos: [
        ['/nosotros/taita-640.webp', 640],
        ['/nosotros/taita-960.webp', 960],
      ],
      alto: 720,
    },
    'lengua',
    2023,
    'Hombre sentado en una banca',
    'Man sitting on a bench',
  ],
]

const TEXTOS = {
  es: {
    marca: '[EJEMPLO]',
    pie: 'Pie de foto breve',
    lugar: 'Lugar',
    evento: 'Nombre de un evento',
    bajada: 'Una o dos líneas sobre lo que guarda esta memoria visual de ÉCOYAI.',
    frase: 'Una línea que invite a participar en los eventos o a apoyar el trabajo de ÉCOYAI.',
  },
  en: {
    marca: '[EXAMPLE]',
    pie: 'Short photo caption',
    lugar: 'Location',
    evento: 'Name of an event',
    bajada: 'One or two lines about what this visual memory of ÉCOYAI holds.',
    frase: 'A line inviting people to join the events or support the work of ÉCOYAI.',
  },
} satisfies Record<Lang, Record<string, string>>

function fotosDemo(lang: Lang): FotoPublicada[] {
  const c = TEXTOS[lang]
  return DEMO.map(([id, imagen, tema, fecha, es, en, sin = '']) => {
    const [src, ancho] = imagen.archivos[imagen.archivos.length - 1]!
    return {
      id,
      tema,
      anio: typeof fecha === 'number' ? fecha : undefined,
      evento: fecha === 'evento' ? { id: 'ejemplo', nombre: `${c.marca} ${c.evento}` } : undefined,
      alt: `${c.marca} ${lang === 'es' ? es : en}`,
      pie: sin.includes('P') ? undefined : `${c.marca} ${c.pie}`,
      lugar: sin.includes('L') ? undefined : `${c.marca} ${c.lugar}`,
      miniaturas: imagen.archivos.map(([s, a]) => ({ src: s, ancho: a })),
      grande: { src, ancho, alto: imagen.alto },
    }
  })
}

export function useFotos(): FotoPublicada[] {
  return fotosDemo(useLang().lang)
}

export function useCollage(): readonly string[] {
  return ['retrato', 'baile', 'grupo', 'corona', 'canoa']
}

export function useBajada(): string {
  const c = TEXTOS[useLang().lang]
  return `${c.marca} ${c.bajada}`
}

export function useFraseLlamado(): string {
  const c = TEXTOS[useLang().lang]
  return `${c.marca} ${c.frase}`
}

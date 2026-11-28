// Contenido en español (fuente de verdad: define el tipo que debe cumplir el inglés).
// Página «Galería» (/galeria/). Los textos de interfaz están aprobados. La bajada de la cabecera y la frase del llamado
// quedan VACÍAS hasta tenerlas: no se muestran. No inventar pies ni lugares.
import type { EventoGaleriaId, FotoId, Tema } from '@/content/galeria'

/** `pie` es el título corto de la foto; `pie` y `lugar` solo si la organización los entrega. */
export type TextoFotoGaleria = { alt: string; pie?: string; lugar?: string }

export const galeria = {
  hero: {
    eyebrow: 'Memoria visual',
    title: 'Galería',
    /** Pendiente de la organización. */
    lead: '',
  },
  filtros: {
    tema: 'Tema',
    grupo: 'Filtrar fotos por tema',
    todo: 'Todo',
    temas: {
      territorio: 'Territorio',
      encuentros: 'Encuentros y celebraciones',
      medicina: 'Medicina tradicional',
      lengua: 'Lengua y saberes',
      comunidad: 'Comunidad',
    } satisfies Record<Tema, string>,
    anio: 'Año o evento',
    todos: 'Todos los años y eventos',
  },
  /** `{visibles}` y `{total}` se sustituyen por los números. */
  conteo: {
    varias: 'Mostrando {visibles} de {total} fotos',
    una: 'Mostrando {visibles} de {total} foto',
    ninguna: 'Ninguna foto coincide con los filtros elegidos',
  },
  mas: 'Cargar más fotos',
  sinResultados: {
    title: 'Aún no hay fotos con estos filtros.',
    text: 'Prueba con otro tema o con otro año. También puedes ver toda la galería o conocer los próximos encuentros.',
    verTodas: 'Ver todas las fotos',
    eventos: 'Ir a Eventos',
  },
  sinFotos: {
    title: 'Pronto compartiremos las fotos.',
    text: 'Mientras tanto, puedes conocer los eventos.',
    eventos: 'Ir a Eventos',
  },
  visor: {
    nombre: 'Visor de fotos',
    posicion: 'Foto {n} de {total}',
    cerrar: 'Cerrar',
    anterior: 'Foto anterior',
    siguiente: 'Foto siguiente',
    ayudaTeclado: 'Usa ← → para cambiar de foto · Esc para cerrar',
    ayudaTactil: 'Desliza para ver más',
  },
  llamado: {
    label: 'Seguir caminando juntos',
    title: 'Acompaña los próximos encuentros',
    /** Pendiente de la organización. */
    text: '',
    eventos: 'Ver eventos',
    colaborar: 'Colaborar',
  },
  fotos: {} satisfies Record<FotoId, TextoFotoGaleria>,
  /** Nombre de cada evento con fotos. */
  eventos: {} satisfies Record<EventoGaleriaId, string>,
}

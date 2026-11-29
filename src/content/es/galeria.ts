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
  fotos: {
    'taita-victoriano': {
      pie: 'Taita Victoriano Piaguaje',
      alt: 'Hombre con corona de plumas y collares, sentado en una banca de madera bajo un techo de láminas, con un manojo de hojas secas en la mano.',
    },
    'rio-canoa': {
      alt: 'Canoa con varias personas en un río ancho de agua café, bajo un cielo nublado, con selva en las orillas.',
    },
    'corona-plumas': {
      alt: 'Corona de plumas verdes, amarillas, rosadas y moradas, con una banda tejida de colores; detrás, una tela azul y cuerdas.',
    },
    'escena-bajo-cubierta': {
      alt: 'Bajo una cubierta, un hombre con atuendo azul y tocado de plumas, sentado en una silla, acerca un manojo de hojas a la cabeza de un hombre mayor sin camisa. Detrás hay otras personas, humo y hamacas.',
    },
    'foto-historica-3': {
      pie: 'Sesión de yagé en el río Orito (fotografía histórica)',
      alt: 'Fotografía antigua en tono sepia: varias personas descalzas con túnicas, algunas con collares y tocados de plumas altas, frente a una construcción con techo de palma. Abajo hay una leyenda escrita a mano.',
    },
    'bejuco-vertical': {
      alt: 'Bejuco grueso y retorcido que sube junto al tronco de un árbol, entre la vegetación de la selva.',
    },
    reunion: {
      alt: 'De noche, varios hombres con collares están sentados en fila bajo una cubierta; uno lleva una corona con plumas largas. Detrás hay otros hombres de pie y hamacas.',
    },
    'rio-nublado': {
      alt: 'Río ancho bajo un cielo cubierto de nubes, con una orilla de hierba en primer plano y una franja de árboles al fondo.',
    },
    'foto-historica-1': {
      alt: 'Fotografía antigua en blanco y negro: una persona de espaldas, con una corona en la cabeza y un atuendo cubierto de hojas largas y sartas de cuentas.',
    },
    'tronco-bejucos': {
      alt: 'Tronco cubierto de bejucos y plantas, visto desde abajo, entre las copas de los árboles y con el cielo claro detrás.',
    },
    'foto-historica-2': {
      alt: 'Fotografía antigua en tono sepia: un grupo de adultos y niños con túnicas y collares posa frente a una pared de cañas; un hombre lleva un tocado de plumas y sostiene una vara larga.',
    },
  } satisfies Record<FotoId, TextoFotoGaleria>,
  /** Nombre de cada evento con fotos. */
  eventos: {} satisfies Record<EventoGaleriaId, string>,
}

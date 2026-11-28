import type { galeria as esGaleria } from '@/content/es/galeria'

// Contenido en inglés: debe satisfacer exactamente el tipo del español.
export const galeria = {
  hero: {
    eyebrow: 'Visual memory',
    title: 'Gallery',
    lead: '',
  },
  filtros: {
    tema: 'Theme',
    grupo: 'Filter photos by theme',
    todo: 'All',
    temas: {
      territorio: 'Territory',
      encuentros: 'Gatherings and celebrations',
      medicina: 'Traditional medicine',
      lengua: 'Language and knowledge',
      comunidad: 'Community',
    },
    anio: 'Year or event',
    todos: 'All years and events',
  },
  conteo: {
    varias: 'Showing {visibles} of {total} photos',
    una: 'Showing {visibles} of {total} photo',
    ninguna: 'No photos match the selected filters',
  },
  mas: 'Load more photos',
  sinResultados: {
    title: 'There are no photos with these filters yet.',
    text: 'Try another theme or year. You can also view the whole gallery or see upcoming gatherings.',
    verTodas: 'View all photos',
    eventos: 'Go to Events',
  },
  sinFotos: {
    title: 'We will share the photos soon.',
    text: 'Meanwhile, you can explore our events.',
    eventos: 'Go to Events',
  },
  visor: {
    nombre: 'Photo viewer',
    posicion: 'Photo {n} of {total}',
    cerrar: 'Close',
    anterior: 'Previous photo',
    siguiente: 'Next photo',
    ayudaTeclado: 'Use ← → to change photos · Esc to close',
    ayudaTactil: 'Swipe to see more',
  },
  llamado: {
    label: 'Keep walking together',
    title: 'Join us at upcoming gatherings',
    text: '',
    eventos: 'View events',
    colaborar: 'Collaborate',
  },
  fotos: {},
  eventos: {},
} satisfies typeof esGaleria

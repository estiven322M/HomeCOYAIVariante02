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
  fotos: {
    'taita-victoriano': {
      pie: 'Taita Victoriano Piaguaje',
      alt: 'A man wearing a feather crown and necklaces sits on a wooden bench under a corrugated roof, holding a bunch of dry leaves.',
    },
    'rio-canoa': {
      alt: 'A canoe carrying several people on a wide brown river under a cloudy sky, with forest along the banks.',
    },
    'corona-plumas': {
      alt: 'A crown of green, yellow, pink and purple feathers with a colorful woven band; behind it, blue fabric and cords.',
    },
    'escena-bajo-cubierta': {
      alt: 'Under a roof, a seated man in blue clothing and a feather headdress holds a bunch of leaves near the head of an older shirtless man. Behind them are other people, smoke and hammocks.',
    },
    'foto-historica-3': {
      pie: 'Yagé session on the Orito River (historical photograph)',
      alt: 'Old sepia photograph: several barefoot people in tunics, some wearing necklaces and tall feather headdresses, in front of a building with a palm-thatched roof. A handwritten caption runs along the bottom.',
    },
    'bejuco-vertical': {
      alt: 'A thick twisted vine climbing beside a tree trunk among the forest vegetation.',
    },
    reunion: {
      alt: 'At night, several men wearing necklaces sit in a row under a roof; one wears a crown with long feathers. Behind them are other men standing and some hammocks.',
    },
    'rio-nublado': {
      alt: 'A wide river under an overcast sky, with a grassy bank in the foreground and a line of trees in the distance.',
    },
    'foto-historica-1': {
      alt: 'Old black-and-white photograph: a person seen from behind, wearing a crown and a garment covered in long leaves and strings of beads.',
    },
    'tronco-bejucos': {
      alt: 'A tree trunk covered in vines and plants, seen from below among the treetops, with a pale sky behind.',
    },
    'foto-historica-2': {
      alt: 'Old sepia photograph: a group of adults and children in tunics and necklaces pose in front of a cane wall; one man wears a feather headdress and holds a long staff.',
    },
  },
  eventos: {},
} satisfies typeof esGaleria

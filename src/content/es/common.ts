// Contenido en español (fuente de verdad: define el tipo que debe cumplir el inglés).
export const common = {
  skip: 'Saltar al contenido',
  switchLabel: 'Cambiar idioma a inglés',
  logoAria: 'ÉCOYAI, inicio',
  nav: [
    { label: 'Nosotros', desc: 'Origen, propósito y equipo de ÉCOYAI.' },
    { label: 'Proyectos', desc: 'Iniciativas en torno a la lengua Siona, el territorio y los saberes.' },
    { label: 'Salud y medicina tradicional', desc: 'La medicina tradicional del pueblo Siona y su salvaguarda.' },
    { label: 'Eventos', desc: 'Encuentros, actividades y fechas de ÉCOYAI.' },
    { label: 'Galería', desc: 'Imágenes del territorio, la comunidad y los saberes.' },
    { label: 'Donaciones / Alianzas', desc: 'Formas de acompañar y fortalecer el trabajo de ÉCOYAI.' },
    { label: 'Contacto', desc: 'Escríbenos para conversar, colaborar o conocer más.' },
  ],
  sideNav: { aria: 'Principal', collaborate: 'Colaborar', menu: 'Menú', close: 'Cerrar', place: 'Putumayo · Colombia' },
  intro: {
    phrase: 'Desde el territorio, hacia el futuro.',
    loading: 'Cargando el territorio',
    skip: 'Saltar',
    aria: 'Pantalla de bienvenida',
    tigerAlt: 'Jaguar, isotipo de ÉCOYAI',
  },
  footer: {
    tagline: 'Desde el territorio, hacia el futuro.',
    navAria: 'Pie de página',
    // Rótulos de las columnas. Los datos de contacto y redes están en content/contacto.ts.
    explore: 'Explora',
    contact: 'Contacto',
    social: 'Redes sociales',
    language: 'Idioma',
    rights: 'Todos los derechos reservados.',
  },
  /**
   * Panel de accesibilidad (shared/a11y y app/layout/PanelAccesibilidad). `{n}` es el número de ajustes activos.
   * El nombre del botón cerrado empieza por su texto visible para el control por voz (aquí solo hay icono).
   */
  a11y: {
    abrir: 'Accesibilidad',
    abrirConAjustes: 'Accesibilidad, {n} ajustes activos',
    abrirConUnAjuste: 'Accesibilidad, 1 ajuste activo',
    titulo: 'Accesibilidad',
    subtitulo: 'Ajusta la página a tu manera',
    cerrar: 'Cerrar',
    cerrarAria: 'Cerrar el panel de accesibilidad',
    secciones: { texto: 'Texto', color: 'Color', lectura: 'Lectura y movimiento' },
    tamano: 'Tamaño del texto',
    tamanos: { normal: 'Normal', grande: 'Grande', 'muy-grande': 'Muy grande' },
    interlineado: 'Interlineado',
    interletrado: 'Interletrado',
    normal: 'Normal',
    amplio: 'Amplio',
    saturacion: 'Saturación',
    baja: 'Baja',
    negrita: 'Texto en negrita',
    contraste: 'Alto contraste',
    contrasteSistema: 'Según tu sistema',
    enlaces: 'Resaltar enlaces',
    titulos: 'Resaltar títulos',
    guia: 'Guía de lectura',
    pausa: 'Pausar animaciones',
    activado: 'Activado',
    desactivado: 'Desactivado',
    ninguno: 'Sin ajustes activos.',
    uno: '1 ajuste activo.',
    varios: '{n} ajustes activos.',
    restablecer: 'Restablecer configuración',
  },
  /**
   * Franja de asociados sobre el pie (datos en content/asociados.ts). El nombre accesible de cada enlace es
   * «<nombre>: <visit>, <newTab>» (sin aria-label: incluye el texto visible). `{n}` y `{total}` se sustituyen por números.
   */
  asociados: {
    eyebrow: 'Alianzas',
    title: 'En alianza con',
    visit: 'Visitar sitio',
    newTab: 'abre en una pestaña nueva',
    carousel: 'carrusel',
    prev: 'Asociados anteriores',
    next: 'Asociados siguientes',
    groups: 'Elegir grupo de asociados',
    group: 'Grupo {n} de {total}',
  },
  /** Página provisional de la política de datos (/privacidad/) hasta que exista la política real. */
  privacy: { title: 'Política de privacidad', description: 'Política de tratamiento de datos personales de ÉCOYAI.' },
  soon: 'Esta sección estará disponible pronto',
  backHome: 'Volver al inicio',
  /** Botón de pausa de los videos de fondo. El nombre accesible empieza por el texto visible. */
  video: {
    pause: 'Pausar',
    play: 'Reproducir',
    pauseAria: 'Pausar el video de fondo',
    playAria: 'Reproducir el video de fondo',
  },
  notFound: {
    title: 'Página no encontrada',
    text: 'La dirección no existe o fue movida.',
    otherLang: 'Read in English',
  },
  errorBoundary: {
    title: 'Algo salió mal',
    text: 'La página tuvo un problema inesperado. Puedes intentar cargarla de nuevo.',
    reload: 'Recargar la página',
  },
}

// Contenido en español (fuente de verdad: define el tipo que debe cumplir el inglés).
// Página «Proyectos» (/proyectos/). El contenido es una LISTA de proyectos (cada uno con su `slug`): hoy la página
// muestra el único proyecto; cuando llegue otro, /proyectos/ podrá ser un índice y cada proyecto tendrá su ruta
// sin reescribir componentes. Los nombres de municipios, resguardos y cabildos no dependen del idioma: están en
// `content/territorio.ts`.

/**
 * Espacio de no separación: une «Zio» y «Bain» en los títulos para que el nombre no se parta entre dos líneas. Solo en
 * títulos de la página; el <title> y la descripción para buscadores van en texto plano (con espacio normal).
 * (Nota: oxfmt convierte la secuencia de escape en el carácter literal; por eso va en una constante con nombre.)
 */
export const NBSP = ' '

/** La ficha de una referencia del marco de protección, que se abre en un diálogo. */
export type Ficha = {
  /** «Tipo · entidad · año». */
  linea: string
  resumen: string
  /** Ruta del MP3 en este idioma (`pnpm audios`). */
  audio: string
  /** El guion del audio. */
  transcripcion: string
  /** Documentos externos. `enEspanol`: solo en inglés, para avisar de que el documento está en español. */
  /** `texto` sustituye el rótulo común del botón (p. ej. versión resumida, o un enlace que no es un PDF directo). */
  pdf: { href: string; enEspanol?: boolean; texto?: string }
  fuente?: { href: string; enEspanol?: boolean }
}

/** Rótulos comunes de las fichas. */
export type TextosFichas = {
  ver: string
  cerrar: string
  /** Nombre accesible del reproductor; `{titulo}` es el de la ficha. */
  audio: string
  notaVoz: string
  transcripcion: string
  leerPdf: string
  fuente: string
  /** Solo para lectores de pantalla, tras el texto de cada enlace. */
  nuevaPestana: string
  /** Aviso junto a un documento que está en español. */
  enEspanol: string
}

export type Proyecto = {
  slug: string
  /** Título y descripción para buscadores (≤ 160 caracteres la descripción). */
  meta: { title: string; description: string }
  hero: {
    eyebrow: string
    title: string
    subtitle: string
    /** Línea de estado. `visible: false` la oculta entera (mientras los estados no estén confirmados). */
    estado: { visible: boolean; label: string; items: { label: string; value: string }[] }
  }
  porQue: {
    label: string
    title: string
    paragraphs: string[]
    quote: string
    /** Texto alternativo del retrato; vacío mientras la foto no exista (el marcador es decorativo). */
    retratoAlt: string
    ficha: { title: string; rows: { label: string; value: string; destacado?: boolean }[] }
  }
  iniciativa: {
    label: string
    title: string
    intro: string
    frentes: { icon: 'voz' | 'ia' | 'libro'; title: string; text: string; imageAlt: string }[]
  }
  resguardos: {
    label: string
    title: string
    /** Rótulos de los dos grupos de cada municipio. */
    grupos: { resguardos: string; cabildos: string }
    /** Palabra de cada conteo («4 resguardos · 1 cabildo»): singular y plural. */
    conteo: { resguardos: { uno: string; varios: string }; cabildos: { uno: string; varios: string } }
    mapa: {
      /** Nombre y descripción accesibles del mapa. */
      titulo: string
      desc: string
      rio: string
      /** Rótulo del mapa de ubicación. */
      pais: string
      leyenda: { destacados: string; otros: string }
      /** Partes traducibles del crédito de las fuentes (la cita del DANE y las licencias van en el componente). */
      credito: { limites: string; adaptacion: string; rio: string; osm: string }
    }
  }
  compromiso: {
    label: string
    title: string
    intro: string
    refs: { id: string; icon: 'documento' | 'calendario' | 'escudo' | 'globo'; title: string; ficha: Ficha }[]
  }
  cta: { label: string; title: string; button: string }
}

export const proyectos: { fichas: TextosFichas; items: [Proyecto, ...Proyecto[]] } = {
  fichas: {
    ver: 'Ver ficha',
    cerrar: 'Cerrar',
    audio: 'Audio: {titulo}',
    notaVoz: 'Voz generada con IA',
    transcripcion: 'Ver transcripción',
    leerPdf: 'Leer el documento (PDF)',
    fuente: 'Ver en la fuente oficial',
    nuevaPestana: 'se abre en una pestaña nueva',
    enEspanol: 'en español',
  },
  items: [
    {
      slug: 'lengua-siona',
      meta: {
        title: 'Proyectos: lengua Siona — ÉCOYAI',
        description:
          'Proyecto de preservación de la lengua Siona (Zio Bain): corpus oral, inteligencia artificial y formación comunitaria con los mayores del Putumayo.',
      },
      hero: {
        eyebrow: 'Saberes ancestrales y lengua materna',
        title: `Preservación y revitalización de la lengua Siona (Zio${NBSP}Bain)`,
        subtitle:
          'Articulando la sabiduría ancestral de los mayores en los resguardos del Putumayo con herramientas educativas y de inteligencia artificial para mantener viva la voz de la «Gente de la Chagra» en las nuevas generaciones.',
        // Oculta hasta que la organización confirme los estados (ver known-issues).
        estado: {
          visible: false,
          label: 'Estado del proyecto:',
          items: [
            { label: 'Corpus oral', value: 'en construcción' },
            { label: 'Modelo de IA', value: 'en desarrollo' },
            { label: 'Aplicación', value: 'en diseño' },
          ],
        },
      },
      porQue: {
        label: 'Lengua viva',
        title: '¿Por qué es importante proteger la lengua Siona?',
        paragraphs: [
          'El pueblo indígena Siona —que se autodenomina Zio Bain («la gente de la chagra»)— habita en sus distintos resguardos ubicados principalmente en el departamento del Putumayo, en los municipios de Puerto Asís y Puerto Leguízamo, a orillas de los ríos Putumayo, Piñuña Blanco y Cuehembí. Su idioma nativo, perteneciente a la familia lingüística Tukano Occidental, es el vehículo vivo de su cosmovisión, su medicina tradicional, sus relatos sagrados y su relación espiritual con la selva amazónica.',
          'Hoy, esta lengua enfrenta un riesgo crítico de desaparición. La disminución de hablantes activos —concentrados en su mayoría en los adultos mayores— y las limitaciones en los procesos de enseñanza formal han debilitado su transmisión hacia niños y jóvenes en los diferentes resguardos. Proteger la lengua Siona es salvaguardar todo un sistema de pensamiento y el patrimonio cultural inmaterial de la humanidad.',
        ],
        quote: '«Proteger la lengua Siona es salvaguardar todo un sistema de pensamiento.»',
        retratoAlt:
          'Un hombre mayor y una niña conversan sentados en una estera dentro de una maloca; junto a ellos hay un cuaderno y una tableta.',
        ficha: {
          title: 'Ficha de la lengua',
          rows: [
            { label: 'Familia lingüística', value: 'Tukano Occidental' },
            { label: 'Municipios', value: 'Puerto Asís, Puerto Leguízamo, Orito y Mocoa' },
            { label: 'Ríos', value: 'Putumayo, Piñuña Blanco y Cuehembí' },
            { label: 'Estado', value: 'Riesgo crítico de desaparición', destacado: true },
          ],
        },
      },
      iniciativa: {
        label: 'Nuestra iniciativa',
        title: '¿En qué consiste nuestra iniciativa?',
        intro:
          'Desde la Asociación ÉCOYAI, impulsamos una estrategia integral y participativa junto a sabedores tradicionales e instructores comunitarios para revitalizar el uso cotidiano del idioma Siona en los resguardos. Nuestro trabajo se articula en tres frentes principales:',
        frentes: [
          {
            icon: 'voz',
            title: 'Construcción de un corpus oral digital',
            text: 'Recopilación, documentación y digitalización respetuosa de relatos míticos, vocabulario, expresiones y narraciones orales directamente de la voz de los hablantes nativos y mayores de los resguardos Siona.',
            imageAlt: '',
          },
          {
            icon: 'ia',
            title: 'Inteligencia artificial y aplicación móvil y web',
            text: 'Desarrollo de un modelo de inteligencia artificial aplicado a la transcripción y traducción Siona–español, integrado en una aplicación móvil y web que facilitará el aprendizaje autónomo y acercará el idioma a los entornos digitales de niños, jóvenes e investigadores.',
            imageAlt: '',
          },
          {
            icon: 'libro',
            title: 'Formación comunitaria intergeneracional',
            text: 'Implementación de cursos y materiales pedagógicos orientados por sabedores e instructores locales para fortalecer en la comunidad las habilidades de escuchar, hablar, leer y escribir en su lengua propia.',
            imageAlt: '',
          },
        ],
      },
      resguardos: {
        label: 'Territorio',
        title: 'Resguardos y cabildos',
        grupos: { resguardos: 'Resguardos', cabildos: 'Cabildos' },
        conteo: {
          resguardos: { uno: 'resguardo', varios: 'resguardos' },
          cabildos: { uno: 'cabildo', varios: 'cabildos' },
        },
        mapa: {
          titulo: 'Mapa de los municipios del Putumayo',
          desc: 'Trece municipios, con Puerto Asís, Puerto Leguízamo, Orito y Mocoa destacados; el río Putumayo y la ubicación del departamento en Colombia. La lista detalla sus resguardos y cabildos.',
          rio: 'Río Putumayo',
          pais: 'Colombia',
          leyenda: { destacados: 'Municipios donde opera ÉCOYAI', otros: 'Otros municipios del Putumayo' },
          credito: {
            limites: 'Límites:',
            adaptacion: 'simplificados',
            rio: 'Río:',
            osm: '© colaboradores de OpenStreetMap',
          },
        },
      },
      compromiso: {
        label: 'Marco de protección',
        title: 'Nuestro compromiso',
        intro:
          'Esta iniciativa se desarrolla en armonía con el marco nacional e internacional de protección de las lenguas nativas, garantizando que las comunidades de los resguardos sean protagonistas y guardianas de su propio conocimiento.',
        refs: [
          {
            id: 'ley-1381',
            icon: 'documento',
            title: 'Ley 1381 de 2010',
            ficha: {
              linea: 'Ley de la República · Congreso de Colombia · 2010',
              resumen:
                'Conocida como la Ley de Lenguas Nativas, reconoce y protege las lenguas de los pueblos indígenas, afrodescendientes y rrom de Colombia, y los derechos de quienes las hablan. Para la lengua Siona, es el respaldo legal para hablarla, enseñarla y usarla en todos los espacios.',
              audio: '/audio/compromiso/ley-1381-es.mp3',
              transcripcion:
                'La Ley 1381 de 2010, conocida como la Ley de Lenguas Nativas, fue expedida por el Congreso de Colombia para reconocer, proteger y fortalecer las lenguas de los pueblos étnicos del país. Esta ley establece que quienes hablan una lengua nativa tienen derecho a usarla en su vida diaria, en su comunidad y también ante las instituciones del Estado. Reconoce además el derecho a una educación que respete y fortalezca la lengua propia, y le asigna al Estado la tarea de apoyar su preservación. Para el pueblo Siona, esta ley es un respaldo fundamental: reconoce que el Zio Bain no es solo una forma de comunicarse, sino el corazón de una cultura, de una memoria y de una forma de entender el mundo. Proteger la lengua es un derecho, y también una responsabilidad compartida.',
              pdf: { href: 'https://www1.funcionpublica.gov.co/eva/gestornormativo/norma_pdf.php?i=38741' },
              fuente: { href: 'https://www1.funcionpublica.gov.co/eva/gestornormativo/norma.php?i=38741' },
            },
          },
          {
            id: 'plan-decenal',
            icon: 'calendario',
            title: 'Plan Decenal de Lenguas Nativas 2022–2032',
            ficha: {
              linea: 'Plan nacional · Ministerio de Cultura (Resolución DM 0063 de 2022) · 2022',
              resumen:
                'Es la hoja de ruta de Colombia para proteger y revitalizar las lenguas nativas durante diez años, construida con los pueblos que las hablan. Orienta el trabajo de instituciones y comunidades, y da marco a iniciativas como la de ÉCOYAI con la lengua Siona.',
              audio: '/audio/compromiso/plan-decenal-es.mp3',
              transcripcion:
                'El Plan Decenal de Lenguas Nativas de Colombia, adoptado por el Ministerio de Cultura en 2022, es la primera hoja de ruta del país dedicada a proteger las lenguas de sus pueblos durante una década, de 2022 a 2032. El plan se construyó con la participación de los pueblos que hablan estas lenguas, y propone acciones para que se sigan transmitiendo de generación en generación: en la familia, en la escuela, en los medios y en los espacios públicos. Su mensaje es claro: una lengua se mantiene viva cuando se habla, se enseña y se valora. Iniciativas como la de ÉCOYAI, que reúne la palabra de los mayores, la enseñanza comunitaria y nuevas herramientas digitales para la lengua Siona, caminan en la misma dirección que este plan nacional.',
              pdf: {
                href: 'https://sidn.ramajudicial.gov.co/SIDN/NORMATIVA/TEXTOS_COMPLETOS/8_RESOLUCIONES/RESOLUCIONES%202022/MC%20Resoluci%C3%B3n%20DM%200063%20de%202022%20(Plan%20Decenal%20de%20Lenguas%20Nativas%20de%20Colombia).pdf',
              },
              fuente: {
                href: 'https://mng.mincultura.gov.co/areas/poblaciones/APP-de-lenguas-nativas/Paginas/plan-decenal-de-lenguas-nativas-2022--2032.aspx',
              },
            },
          },
          {
            id: 'convenio-169',
            icon: 'escudo',
            title: 'Convenio 169 de la OIT',
            ficha: {
              linea:
                'Tratado internacional · Organización Internacional del Trabajo (OIT) · 1989 (aprobado en Colombia por la Ley 21 de 1991)',
              resumen:
                'Es el principal tratado internacional sobre los derechos de los pueblos indígenas. Reconoce su derecho a decidir sobre su propio desarrollo, a ser consultados y a conservar su cultura. Incluye el derecho de los niños a aprender a leer y escribir en su propia lengua.',
              audio: '/audio/compromiso/convenio-169-es.mp3',
              transcripcion:
                'El Convenio 169 de la Organización Internacional del Trabajo, adoptado en 1989, es el principal tratado internacional sobre los derechos de los pueblos indígenas y tribales. Colombia lo aprobó en 1991, mediante la Ley 21. El Convenio reconoce que los pueblos indígenas tienen derecho a conservar sus propias instituciones, su cultura y su forma de vida, y a ser consultados sobre las decisiones que los afectan. En materia de lengua, establece que, siempre que sea posible, los niños y niñas indígenas deben aprender a leer y escribir en su propia lengua, y que los Estados deben tomar medidas para preservarla y promover su uso. Para el pueblo Siona, este convenio respalda algo esencial: que la enseñanza del Zio Bain a las nuevas generaciones es un derecho reconocido en el mundo entero.',
              pdf: { href: 'https://www.funcionpublica.gov.co/eva/gestornormativo/norma_pdf.php?i=37032' },
              fuente: { href: 'https://www.funcionpublica.gov.co/eva/gestornormativo/norma.php?i=37032' },
            },
          },
          {
            id: 'decenio-unesco',
            icon: 'globo',
            title: 'Decenio Internacional de las Lenguas Indígenas 2022–2032 (UNESCO)',
            ficha: {
              linea:
                'Iniciativa internacional · Asamblea General de las Naciones Unidas, coordinada por UNESCO · 2022–2032',
              resumen:
                'Las Naciones Unidas dedicaron la década 2022–2032 a las lenguas indígenas, para llamar la atención sobre el riesgo de que desaparezcan y apoyar a los pueblos que trabajan por preservarlas. Su principio es «nada para nosotros sin nosotros»: los propios pueblos al centro.',
              audio: '/audio/compromiso/decenio-unesco-es.mp3',
              transcripcion:
                'Las Naciones Unidas proclamaron el periodo de 2022 a 2032 como el Decenio Internacional de las Lenguas Indígenas, y encargaron a la UNESCO coordinar su desarrollo. El objetivo es llamar la atención del mundo sobre la pérdida acelerada de lenguas indígenas y movilizar apoyo para preservarlas, revitalizarlas y promoverlas. El Decenio se guía por un principio que nace de los mismos pueblos indígenas: «nada para nosotros sin nosotros». Es decir, son las comunidades las que deben estar al centro de las decisiones sobre sus lenguas. El trabajo de ÉCOYAI con la lengua Siona es parte de este esfuerzo mundial: una comunidad que, desde el Putumayo, cuida su palabra para que siga viva en las próximas generaciones.',
              pdf: {
                href: 'https://filac.org/wp-content/uploads/2022/12/PlanAccionDecenio_spa.pdf',
                texto: 'Leer el Plan de Acción (PDF, versión resumida)',
              },
              fuente: { href: 'https://unesdoc.unesco.org/ark:/48223/pf0000379853' },
            },
          },
        ],
      },
      cta: {
        label: 'Donaciones y alianzas',
        title: 'Conoce cómo apoyar esta iniciativa',
        button: 'Apoyar la iniciativa',
      },
    },
  ],
}

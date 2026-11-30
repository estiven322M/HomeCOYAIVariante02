import { NBSP, type Proyecto, type TextosFichas } from '@/content/es/proyectos'

// Contenido en inglés: debe satisfacer exactamente el tipo del español. Nombres propios (Zio Bain, Putumayo, Puerto Asís,
// Puerto Leguízamo, Piñuña Blanco, Cuehembí y los resguardos) sin traducir; «chagra» y «resguardos» llevan glosa en su
// primera aparición en el cuerpo (párrafo 1 de `porQue`).
export const proyectos: { fichas: TextosFichas; items: [Proyecto, ...Proyecto[]] } = {
  fichas: {
    ver: 'View details',
    cerrar: 'Close',
    audio: 'Audio: {titulo}',
    notaVoz: 'AI-generated voice',
    transcripcion: 'Show transcript',
    leerPdf: 'Read the document (PDF)',
    fuente: 'View official source',
    nuevaPestana: 'opens in a new tab',
    enEspanol: 'in Spanish',
  },
  items: [
    {
      slug: 'lengua-siona',
      meta: {
        title: 'Projects: the Siona language — ÉCOYAI',
        description:
          'Project to preserve the Siona language (Zio Bain): an oral corpus, artificial intelligence and community training with the elders of Putumayo.',
      },
      hero: {
        eyebrow: 'Ancestral knowledge and mother tongue',
        title: `Preserving and revitalizing the Siona language (Zio${NBSP}Bain)`,
        subtitle:
          'Bringing together the ancestral wisdom of the elders in the Putumayo resguardos with educational and artificial intelligence tools, to keep the voice of the “People of the Chagra” alive for new generations.',
        estado: {
          visible: false,
          label: 'Project status:',
          items: [
            { label: 'Oral corpus', value: 'under construction' },
            { label: 'AI model', value: 'in development' },
            { label: 'App', value: 'in design' },
          ],
        },
      },
      porQue: {
        label: 'Living language',
        title: 'Why does protecting the Siona language matter?',
        paragraphs: [
          'The Siona Indigenous people —who call themselves Zio Bain, the people of the chagra (the traditional Amazonian garden plot)— live in several resguardos (collectively owned Indigenous territories) located mainly in the department of Putumayo, in the municipalities of Puerto Asís and Puerto Leguízamo, along the Putumayo, Piñuña Blanco and Cuehembí rivers. Their native language, part of the Western Tukanoan family, is the living vehicle of their worldview, their traditional medicine, their sacred stories and their spiritual relationship with the Amazon rainforest.',
          'Today, this language faces a critical risk of disappearing. The decline in active speakers —mostly elderly adults— and the limits of formal teaching have weakened its transmission to children and young people in the different resguardos. Protecting the Siona language means safeguarding an entire system of thought and the intangible cultural heritage of humanity.',
        ],
        quote: '“Protecting the Siona language means safeguarding an entire system of thought.”',
        retratoAlt:
          'An older man and a girl sit talking on a woven mat inside a maloca; beside them are a notebook and a tablet.',
        ficha: {
          title: 'Language profile',
          rows: [
            { label: 'Language family', value: 'Western Tukanoan' },
            { label: 'Municipalities', value: 'Puerto Asís, Puerto Leguízamo, Orito and Mocoa' },
            { label: 'Rivers', value: 'Putumayo, Piñuña Blanco and Cuehembí' },
            { label: 'Status', value: 'At critical risk of disappearing', destacado: true },
          ],
        },
      },
      iniciativa: {
        label: 'Our initiative',
        title: 'What does our initiative involve?',
        intro:
          'From the ÉCOYAI Association, we are advancing a comprehensive, participatory strategy together with traditional knowledge keepers and community instructors to revitalize everyday use of the Siona language in the resguardos. Our work is organized around three main areas:',
        frentes: [
          {
            icon: 'voz',
            title: 'Building a digital oral corpus',
            text: 'Respectful collection, documentation and digitization of myths, vocabulary, expressions and oral narratives, recorded directly from the voices of native speakers and elders in the Siona resguardos.',
            imageAlt: '',
          },
          {
            icon: 'ia',
            title: 'Artificial intelligence and a mobile and web app',
            text: 'Development of an artificial intelligence model for Siona–Spanish transcription and translation, built into a mobile and web app that will support self-directed learning and bring the language closer to the digital worlds of children, young people and researchers.',
            imageAlt: '',
          },
          {
            icon: 'libro',
            title: 'Intergenerational community training',
            text: 'Courses and teaching materials led by local knowledge keepers and instructors, to strengthen the community’s skills in listening, speaking, reading and writing its own language.',
            imageAlt: '',
          },
        ],
      },
      resguardos: {
        label: 'Territory',
        title: 'Resguardos and cabildos',
        grupos: { resguardos: 'Resguardos', cabildos: 'Cabildos' },
        conteo: {
          resguardos: { uno: 'resguardo', varios: 'resguardos' },
          cabildos: { uno: 'cabildo', varios: 'cabildos' },
        },
        mapa: {
          titulo: 'Map of the municipalities of Putumayo',
          desc: 'Thirteen municipalities, with Puerto Asís, Puerto Leguízamo, Orito and Mocoa highlighted; the Putumayo River and the location of the department in Colombia. The list details their resguardos and cabildos.',
          rio: 'Putumayo River',
          pais: 'Colombia',
          leyenda: { destacados: 'Municipalities where ÉCOYAI operates', otros: 'Other municipalities in Putumayo' },
          credito: {
            limites: 'Boundaries:',
            adaptacion: 'simplified',
            rio: 'River:',
            osm: '© OpenStreetMap contributors',
          },
        },
      },
      compromiso: {
        label: 'Protection framework',
        title: 'Our commitment',
        intro:
          'This initiative is carried out in harmony with the national and international framework for protecting native languages, ensuring that the communities of the resguardos are the protagonists and guardians of their own knowledge.',
        refs: [
          {
            id: 'ley-1381',
            icon: 'documento',
            title: 'Law 1381 of 2010',
            ficha: {
              linea: 'Law of the Republic · Congress of Colombia · 2010',
              resumen:
                "Known as the Native Languages Law, it recognizes and protects the languages of Colombia's Indigenous, Afro-descendant and Rrom peoples, and the rights of those who speak them. For the Siona language, it is the legal basis to speak it, teach it and use it in every sphere of life.",
              audio: '/audio/compromiso/ley-1381-en.mp3',
              transcripcion:
                "Law 1381 of 2010, known as the Native Languages Law, was passed by the Congress of Colombia to recognize, protect and strengthen the languages of the country's ethnic peoples. The law establishes that speakers of a native language have the right to use it in their daily lives, in their communities, and also before State institutions. It also recognizes the right to an education that respects and strengthens one's own language, and it gives the State the task of supporting its preservation. For the Siona people, this law is fundamental: it recognizes that Zio Bain is not just a way of communicating, but the heart of a culture, a memory and a way of understanding the world. Protecting a language is a right, and also a shared responsibility.",
              pdf: {
                href: 'https://www1.funcionpublica.gov.co/eva/gestornormativo/norma_pdf.php?i=38741',
                enEspanol: true,
              },
              fuente: {
                href: 'https://www1.funcionpublica.gov.co/eva/gestornormativo/norma.php?i=38741',
                enEspanol: true,
              },
            },
          },
          {
            id: 'plan-decenal',
            icon: 'calendario',
            title: 'Ten-Year Plan for Native Languages 2022–2032',
            ficha: {
              linea: 'National plan · Ministry of Culture of Colombia (Resolution DM 0063 of 2022) · 2022',
              resumen:
                "Colombia's roadmap to protect and revitalize native languages over ten years, built together with the peoples who speak them. It guides the work of institutions and communities, and provides a framework for initiatives like ÉCOYAI's work with the Siona language.",
              audio: '/audio/compromiso/plan-decenal-en.mp3',
              transcripcion:
                "Colombia's Ten-Year Plan for Native Languages, adopted by the Ministry of Culture in 2022, is the country's first roadmap dedicated to protecting the languages of its peoples over a full decade, from 2022 to 2032. The plan was built with the participation of the peoples who speak these languages, and it proposes actions so that they continue to be passed down from one generation to the next: in the family, at school, in the media and in public life. Its message is clear: a language stays alive when it is spoken, taught and valued. Initiatives like ÉCOYAI's, which bring together the words of the elders, community teaching and new digital tools for the Siona language, move in the same direction as this national plan.",
              pdf: {
                href: 'https://sidn.ramajudicial.gov.co/SIDN/NORMATIVA/TEXTOS_COMPLETOS/8_RESOLUCIONES/RESOLUCIONES%202022/MC%20Resoluci%C3%B3n%20DM%200063%20de%202022%20(Plan%20Decenal%20de%20Lenguas%20Nativas%20de%20Colombia).pdf',
                enEspanol: true,
              },
              fuente: {
                href: 'https://mng.mincultura.gov.co/areas/poblaciones/APP-de-lenguas-nativas/Paginas/plan-decenal-de-lenguas-nativas-2022--2032.aspx',
                enEspanol: true,
              },
            },
          },
          {
            id: 'convenio-169',
            icon: 'escudo',
            title: 'ILO Convention 169',
            ficha: {
              linea:
                'International treaty · International Labour Organization (ILO) · 1989 (approved in Colombia by Law 21 of 1991)',
              resumen:
                'The main international treaty on the rights of Indigenous peoples. It recognizes their right to decide on their own development, to be consulted, and to preserve their culture, including the right of children to learn to read and write in their own language.',
              audio: '/audio/compromiso/convenio-169-en.mp3',
              transcripcion:
                'Convention 169 of the International Labour Organization, adopted in 1989, is the main international treaty on the rights of Indigenous and tribal peoples. Colombia approved it in 1991, through Law 21. The Convention recognizes that Indigenous peoples have the right to maintain their own institutions, culture and way of life, and to be consulted on decisions that affect them. On language, it establishes that, wherever possible, Indigenous children should be taught to read and write in their own language, and that States should take measures to preserve it and promote its use. For the Siona people, this convention supports something essential: teaching Zio Bain to new generations is a right recognized around the world.',
              pdf: {
                href: 'https://www.funcionpublica.gov.co/eva/gestornormativo/norma_pdf.php?i=37032',
                enEspanol: true,
              },
              fuente: {
                href: 'https://normlex.ilo.org/dyn/nrmlx_en/f?p=NORMLEXPUB%3A12100%3A0%3A%3ANO%3A%3AP12100_INSTRUMENT_ID%3A312314',
              },
            },
          },
          {
            id: 'decenio-unesco',
            icon: 'globo',
            title: 'International Decade of Indigenous Languages 2022–2032 (UNESCO)',
            ficha: {
              linea: 'International initiative · United Nations General Assembly, coordinated by UNESCO · 2022–2032',
              resumen:
                'The United Nations dedicated 2022–2032 to Indigenous languages, to raise awareness of the risk of their disappearance and to support the peoples working to preserve them. Its guiding principle is "nothing for us without us": Indigenous peoples at the center.',
              audio: '/audio/compromiso/decenio-unesco-en.mp3',
              transcripcion:
                'The United Nations proclaimed the period from 2022 to 2032 as the International Decade of Indigenous Languages, and asked UNESCO to coordinate it. Its goal is to draw the world\'s attention to the rapid loss of Indigenous languages and to mobilize support to preserve, revitalize and promote them. The Decade is guided by a principle that comes from Indigenous peoples themselves: "nothing for us without us." In other words, communities must be at the center of decisions about their own languages. ÉCOYAI\'s work with the Siona language is part of this global effort: a community in the Putumayo region caring for its words so they remain alive for generations to come.',
              // La página de UNESDOC trae un visor con el documento completo: un solo botón, y no es un PDF directo.
              pdf: { href: 'https://unesdoc.unesco.org/ark:/48223/pf0000379853', texto: 'Read the document' },
            },
          },
        ],
      },
      cta: {
        label: 'Donations and partnerships',
        title: 'Find out how to support this initiative',
        button: 'Support the initiative',
      },
    },
  ],
}

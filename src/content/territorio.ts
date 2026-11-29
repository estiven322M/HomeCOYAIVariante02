// Datos del territorio que no dependen del idioma (nombres propios): van una sola vez. Los rótulos y textos traducibles
// están en `content/{es,en}/proyectos.ts`.

/** Los 13 municipios del Putumayo. La geometría de cada uno la genera `pnpm mapa` (features/proyectos/mapa-geo.ts). */
export const MUNICIPIOS = {
  colon: 'Colón',
  mocoa: 'Mocoa',
  orito: 'Orito',
  'puerto-asis': 'Puerto Asís',
  'puerto-caicedo': 'Puerto Caicedo',
  'puerto-guzman': 'Puerto Guzmán',
  'puerto-leguizamo': 'Puerto Leguízamo',
  'san-francisco': 'San Francisco',
  'san-miguel': 'San Miguel',
  santiago: 'Santiago',
  sibundoy: 'Sibundoy',
  'valle-del-guamuez': 'Valle del Guamuez',
  villagarzon: 'Villagarzón',
} as const

export type MunicipioId = keyof typeof MUNICIPIOS

/** Los cuatro municipios donde opera ÉCOYAI, con sus resguardos y cabildos. */
export type Presencia = {
  municipio: 'puerto-asis' | 'puerto-leguizamo' | 'orito' | 'mocoa'
  resguardos: string[]
  cabildos: string[]
}

/** Presencia de cada proyecto, por `slug`, en el orden en que se muestra. Nombres propios: no se traducen. */
export const PRESENCIA: Record<string, Presencia[]> = {
  'lengua-siona': [
    {
      municipio: 'puerto-asis',
      resguardos: ['Suiya', 'Gonzaya (Buenavista)', 'Yocorobë', 'Po Piyuya'],
      cabildos: ['Sitara', 'Nuevo Amanecer'],
    },
    { municipio: 'puerto-leguizamo', resguardos: ['To’ntoya', 'Zu’uña', 'Gonza Cunti'], cabildos: ['Gaoya'] },
    { municipio: 'orito', resguardos: [], cabildos: ['Tëntëya'] },
    { municipio: 'mocoa', resguardos: [], cabildos: ['Jai Ziaya Bain'] },
  ],
}

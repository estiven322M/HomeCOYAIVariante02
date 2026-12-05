/**
 * Preferencias del panel de accesibilidad: modelo, lectura y escritura en localStorage y su traducción a atributos de
 * <html>. Todo lo visual cuelga de esos atributos (shared/styles/index.css, «Panel de accesibilidad»): con las
 * preferencias por defecto no se pone ninguno y el sitio se ve igual que sin panel.
 *
 * `boot-script.ts` repite esta lógica en un script autónomo para el <head> (antes de pintar); `preferencias.test.ts`
 * comprueba que los dos den los mismos atributos.
 */

export const CLAVE = 'ecoyai-a11y'

export type Texto = 'normal' | 'grande' | 'muy-grande'

export type Preferencias = {
  texto: Texto
  interlineado: boolean
  interletrado: boolean
  negrita: boolean
  /** `null`: sigue al sistema (`prefers-contrast: more`). `true`/`false`: lo eligió el visitante y se guarda. */
  contraste: boolean | null
  /** Saturación baja. */
  saturacion: boolean
  enlaces: boolean
  titulos: boolean
  guia: boolean
  pausa: boolean
}

export const POR_DEFECTO: Preferencias = {
  texto: 'normal',
  interlineado: false,
  interletrado: false,
  negrita: false,
  contraste: null,
  saturacion: false,
  enlaces: false,
  titulos: false,
  guia: false,
  pausa: false,
}

/** Interruptores sí/no (todo salvo `texto` y `contraste`, que tienen su propio tratamiento). */
export const INTERRUPTORES = [
  'interlineado',
  'interletrado',
  'negrita',
  'saturacion',
  'enlaces',
  'titulos',
  'guia',
  'pausa',
] as const satisfies readonly (keyof Preferencias)[]

const TEXTOS: readonly Texto[] = ['normal', 'grande', 'muy-grande']

/** Lo guardado, validado campo a campo: lo desconocido o mal formado vuelve a su valor por defecto. */
export function desdeJson(json: string | null): Preferencias {
  let crudo: unknown
  try {
    crudo = json ? JSON.parse(json) : null
  } catch {
    crudo = null
  }
  const o = (crudo && typeof crudo === 'object' ? crudo : {}) as Record<string, unknown>
  const p: Preferencias = { ...POR_DEFECTO }
  if (TEXTOS.includes(o.texto as Texto)) p.texto = o.texto as Texto
  if (typeof o.contraste === 'boolean') p.contraste = o.contraste
  for (const k of INTERRUPTORES) if (typeof o[k] === 'boolean') p[k] = o[k]
  return p
}

/** Solo lo que difiere del valor por defecto: con todo en «Normal» se guarda `{}` (o se borra la clave). */
export function aJson(p: Preferencias): string {
  const o: Partial<Preferencias> = {}
  if (p.texto !== 'normal') o.texto = p.texto
  if (p.contraste !== null) o.contraste = p.contraste
  for (const k of INTERRUPTORES) if (p[k]) o[k] = true
  return JSON.stringify(o)
}

/** Lo que el navegador permite saber del entorno (en el servidor, todo falso). */
export type Entorno = { contrasteSistema: boolean; punteroFino: boolean }

export const contrasteEfectivo = (p: Preferencias, e: Entorno) => p.contraste ?? e.contrasteSistema
/** La guía de lectura solo existe con un puntero fino (ratón o lápiz): en táctil no se ofrece ni cuenta. */
export const guiaEfectiva = (p: Preferencias, e: Entorno) => p.guia && e.punteroFino

/** Atributos de <html> (`data-a11y-*`) para estas preferencias; los ausentes se quitan. */
export function atributos(p: Preferencias, e: Entorno): Record<string, string> {
  const a: Record<string, string> = {}
  if (p.texto !== 'normal') a['data-a11y-texto'] = p.texto
  if (contrasteEfectivo(p, e)) a['data-a11y-contraste'] = ''
  for (const k of INTERRUPTORES) {
    if (k === 'guia' ? guiaEfectiva(p, e) : p[k]) a[`data-a11y-${k}`] = ''
  }
  return a
}

export const NOMBRES_ATRIBUTOS = [
  'data-a11y-texto',
  'data-a11y-contraste',
  ...INTERRUPTORES.map((k) => `data-a11y-${k}`),
]

/** Ajustes activos (el número del botón y del pie del panel). Cuenta el contraste del sistema y no la guía en táctil. */
export const activos = (p: Preferencias, e: Entorno) => Object.keys(atributos(p, e)).length

/** Pesos extra para «Texto en negrita»: se cargan SOLO con esa opción (un <link> que añaden el script y el panel). */
export const FUENTES_NEGRITA =
  'https://fonts.googleapis.com/css2?family=Fraunces:opsz,wght@9..144,600&family=Inter:wght@700&display=swap'
export const ID_FUENTES_NEGRITA = 'a11y-fuentes-negrita'

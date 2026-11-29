/**
 * Dónde va cada nombre en el mapa, en unidades del viewBox. Un nombre va DENTRO de su municipio o fuera de todos ellos
 * con una línea guía (`guia`: del municipio al rótulo). Hay dos disposiciones según el ancho del mapa: `amplio` (los 13
 * nombres) y `estrecho` (solo los cuatro destacados). `x`, `y` son el CENTRO vertical del bloque de texto; `ancla` es la
 * alineación horizontal respecto a `x`. Si se regenera la geometría, la e2e comprueba que cada nombre siga en su sitio.
 */
import type { MunicipioId } from '@/content/territorio'

export type Rotulo = {
  x: number
  y: number
  ancla?: 'start' | 'end'
  /** Nombre partido en varias líneas. */
  lineas?: string[]
  guia?: [x1: number, y1: number, x2: number, y2: number]
}

export const DESTACADOS = ['puerto-asis', 'puerto-leguizamo', 'orito', 'mocoa'] as const satisfies MunicipioId[]

export type Destacado = (typeof DESTACADOS)[number]

export const ROTULOS_AMPLIO: Record<MunicipioId, Rotulo> = {
  mocoa: { x: 148, y: 20, ancla: 'start', guia: [98, 29, 144, 20] },
  'san-francisco': { x: 12, y: -18, guia: [57, 56, 30, -9] },
  sibundoy: { x: -10, y: 9, ancla: 'end', guia: [45, 40, -6, 9] },
  colon: { x: -10, y: 32, ancla: 'end', guia: [34, 43, -6, 32] },
  santiago: { x: -10, y: 58, ancla: 'end', guia: [25, 66, -6, 58] },
  villagarzon: { x: -10, y: 82, ancla: 'end', guia: [38, 91, -6, 82] },
  orito: { x: 44, y: 139 },
  'valle-del-guamuez': { x: -10, y: 171, ancla: 'end', lineas: ['Valle del', 'Guamuez'], guia: [30, 175, -6, 171] },
  'san-miguel': { x: 34, y: 229, guia: [55, 197, 44, 220] },
  'puerto-caicedo': { x: 148, y: 48, ancla: 'start', guia: [127, 121, 152, 57] },
  'puerto-guzman': { x: 222, y: 114 },
  'puerto-asis': { x: 128, y: 246, guia: [114, 198, 124, 233] },
  'puerto-leguizamo': { x: 322, y: 222 },
}

export const ROTULOS_ESTRECHO: Record<Destacado, Rotulo> = {
  mocoa: { x: 146, y: 20, ancla: 'start', guia: [98, 29, 142, 20] },
  orito: { x: 44, y: 139 },
  'puerto-asis': { x: 82, y: 250, guia: [111, 198, 92, 236] },
  'puerto-leguizamo': { x: 312, y: 210, lineas: ['Puerto', 'Leguízamo'] },
}

/** Rótulo del río (solo en el mapa amplio): bajo el cauce, girado según su dirección. */
export const ROTULO_RIO = { x: 292, y: 281, giro: 24 }

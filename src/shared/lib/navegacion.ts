/**
 * Estado que una página guarda en el historial cuando cambia la URL o añade una entrada SIN ser una navegación para el
 * visitante: filtros en la URL, visor de fotos abierto.
 *
 * Esas navegaciones van con `preventScrollReset` y SIN ancla: React Router desplaza hasta el #ancla de la URL antes de
 * mirar `preventScrollReset`, así que conservarla movería la página.
 */
export type EstadoInterfaz = {
  /** La navegación que llega es un cambio de la interfaz: el foco se queda donde está. */
  enSitio?: boolean
  /** Visor abierto en esta entrada (id de la foto). Al salir de ella tampoco se mueve el foco. */
  visor?: string
  /** Id de la miniatura que abrió el visor: a ella vuelve el foco. */
  desde?: string
}

type Ubicacion = { pathname: string; search: string; state: unknown }

const estadoDe = (u: Ubicacion) => (u.state ?? {}) as EstadoInterfaz

/** ¿El paso de `antes` a `ahora` es solo de la interfaz? La misma página, y marcado como tal o al cerrar el visor. */
export function esCambioDeInterfaz(antes: Ubicacion, ahora: Ubicacion): boolean {
  if (antes.pathname !== ahora.pathname) return false
  if (estadoDe(ahora).enSitio) return true
  return Boolean(estadoDe(antes).visor) && antes.search === ahora.search
}

/**
 * Estado que una página guarda en el historial cuando cambia la URL o añade una entrada SIN ser una navegación para el
 * visitante: filtros en la URL, visor de fotos abierto.
 */
export type EstadoInterfaz = {
  /** La navegación que llega es un cambio de la interfaz: el foco se queda donde está. */
  enSitio?: boolean
  /** Visor abierto en esta entrada (id de la foto). Al salir de ella tampoco se mueve el foco. */
  visor?: string
}

type Ubicacion = { pathname: string; hash: string; state: unknown }

const estadoDe = (u: Ubicacion) => (u.state ?? {}) as EstadoInterfaz

/** ¿El paso de `antes` a `ahora` es solo de la interfaz? Misma página y ancla, y marcado como tal. */
export function esCambioDeInterfaz(antes: Ubicacion, ahora: Ubicacion): boolean {
  if (antes.pathname !== ahora.pathname || antes.hash !== ahora.hash) return false
  return Boolean(estadoDe(ahora).enSitio || estadoDe(antes).visor)
}
